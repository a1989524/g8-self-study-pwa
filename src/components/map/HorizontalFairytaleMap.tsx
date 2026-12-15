import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Flag,
  Gift,
  Info,
  Lock,
  Play,
  Shield,
  Sparkles,
  Star,
} from 'lucide-react';
import type {
  AppStateV1,
  LevelNode,
  MilestoneChest,
  QuestSubjectTab,
  StationGroup,
  SubjectTier,
} from '../../core/types';
import { isLevelUnlocked } from '../../data/levelMap';
import { MASCOT_PATHS } from '../../data/iconManifest';
import { playChestOpen, playTap } from '../../core/soundEngine';
import { AppIcon } from '../AppIcon';
import {
  type FairytaleMapTheme,
  type ScenicShape,
  buildRealmScenicBackdrop,
  getFairytaleMapTheme,
} from './mapThemes';
import { type AnchorBox, MapNodePopover } from './MapNodePopover';

export interface LevelMistakeSummary {
  total: number;
  mathPinned: number;
}

export interface HorizontalFairytaleMapProps {
  state: AppStateV1;
  activeSubject: QuestSubjectTab;
  stations: StationGroup[];
  recommended: LevelNode;
  activeTier?: SubjectTier;
  mistakeSummaryByLevel: Record<string, LevelMistakeSummary>;
  onStartLevel: (levelId: string) => void;
  onClaimChest: (chest: MilestoneChest) => void;
  onOpenLevelMistakes?: (levelId: string) => void;
  onNotify?: (text: string, tone: 'info' | 'gold') => void;
}

const CANVAS_HEIGHT = 408;
const MID_Y = 204;
const WAVE_AMPLITUDE = 62;
const WAVE_FREQ = 0.85;
const STEP_LEVEL_X = 156;
const STEP_CHEST_X = 118;
const STEP_MILESTONE_X = 176;
const START_OFFSET_X = 88;
const RIGHT_END_PAD = 148;
const EDGE_GUARD_PX = 24;
const SPARKLE_RAYS = [0, 45, 90, 135, 180, 225, 270, 315] as const;

interface ChapterSignpostItem {
  kind: 'chapter';
  id: string;
  station: StationGroup;
  stationIndex: number;
  x: number;
  y: number;
  zoneStartX: number;
  zoneEndX: number;
}

interface LevelMapItem {
  kind: 'level';
  id: string;
  node: LevelNode;
  station: StationGroup;
  x: number;
  y: number;
  waveIndex: number;
  isBoss: boolean;
}

interface ChestMapItem {
  kind: 'chest';
  id: string;
  chest: MilestoneChest;
  station: StationGroup;
  x: number;
  y: number;
  waveIndex: number;
}

type TrailItem = LevelMapItem | ChestMapItem;

interface ComputedMapLayout {
  canvasWidth: number;
  chapters: ChapterSignpostItem[];
  trailItems: TrailItem[];
  stationAnchorX: Record<string, number>;
  levelXById: Record<string, number>;
}

function computeHorizontalLayout(stations: StationGroup[]): ComputedMapLayout {
  const chapters: ChapterSignpostItem[] = [];
  const trailItems: TrailItem[] = [];
  const stationAnchorX: Record<string, number> = {};
  const levelXById: Record<string, number> = {};

  let cursorX = START_OFFSET_X;
  let waveIdx = 0;

  stations.forEach((station, stationIndex) => {
    if (stationIndex > 0) {
      cursorX += STEP_MILESTONE_X;
    }

    const signpostX = cursorX;
    const zoneStartX = Math.max(0, signpostX - 68);
    stationAnchorX[station.id] = signpostX;

    const chestByAfterId = new Map<string, MilestoneChest>();
    for (const chest of station.chests) {
      chestByAfterId.set(chest.afterLevelId, chest);
    }

    // Advance from signpost into station's first node
    cursorX += STEP_LEVEL_X;

    station.levels.forEach((lvl, lvlIdx) => {
      if (lvlIdx > 0) {
        const prevItem = trailItems[trailItems.length - 1];
        cursorX += prevItem?.kind === 'chest' ? STEP_CHEST_X : STEP_LEVEL_X;
      }

      const y = Math.round(MID_Y + WAVE_AMPLITUDE * Math.sin(waveIdx * WAVE_FREQ));
      trailItems.push({
        kind: 'level',
        id: lvl.id,
        node: lvl,
        station,
        x: cursorX,
        y,
        waveIndex: waveIdx,
        isBoss: false,
      });
      levelXById[lvl.id] = cursorX;
      waveIdx += 1;

      const afterChest = chestByAfterId.get(lvl.id);
      if (afterChest) {
        cursorX += STEP_CHEST_X;
        const chestY = Math.round(MID_Y + WAVE_AMPLITUDE * Math.sin(waveIdx * WAVE_FREQ));
        trailItems.push({
          kind: 'chest',
          id: afterChest.id,
          chest: afterChest,
          station,
          x: cursorX,
          y: chestY,
          waveIndex: waveIdx,
        });
        waveIdx += 1;
      }
    });

    if (station.bossLevel) {
      if (station.levels.length > 0) {
        const prevItem = trailItems[trailItems.length - 1];
        cursorX += prevItem?.kind === 'chest' ? STEP_CHEST_X : STEP_LEVEL_X;
      }
      const bossY = Math.round(MID_Y + WAVE_AMPLITUDE * Math.sin(waveIdx * WAVE_FREQ));
      trailItems.push({
        kind: 'level',
        id: station.bossLevel.id,
        node: station.bossLevel,
        station,
        x: cursorX,
        y: bossY,
        waveIndex: waveIdx,
        isBoss: true,
      });
      levelXById[station.bossLevel.id] = cursorX;
      waveIdx += 1;
    }

    const zoneEndX = cursorX + 86;
    chapters.push({
      kind: 'chapter',
      id: `signpost-${station.id}`,
      station,
      stationIndex,
      x: signpostX,
      y: 54,
      zoneStartX,
      zoneEndX,
    });
  });

  const canvasWidth = Math.max(920, cursorX + RIGHT_END_PAD);

  return {
    canvasWidth,
    chapters,
    trailItems,
    stationAnchorX,
    levelXById,
  };
}

function renderScenicShape(shape: ScenicShape, key: string): React.ReactNode {
  switch (shape.kind) {
    case 'path':
      return (
        <path
          key={key}
          d={shape.d}
          fill={shape.fill ?? 'none'}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          strokeDasharray={shape.strokeDasharray}
          opacity={shape.opacity}
        />
      );
    case 'circle':
      return (
        <circle
          key={key}
          cx={shape.cx}
          cy={shape.cy}
          r={shape.r}
          fill={shape.fill ?? 'none'}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          opacity={shape.opacity}
        />
      );
    case 'ellipse':
      return (
        <ellipse
          key={key}
          cx={shape.cx}
          cy={shape.cy}
          rx={shape.rx}
          ry={shape.ry}
          fill={shape.fill ?? 'none'}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          opacity={shape.opacity}
          transform={shape.transform}
        />
      );
    case 'rect':
      return (
        <rect
          key={key}
          x={shape.x}
          y={shape.y}
          width={shape.width}
          height={shape.height}
          rx={shape.rx}
          fill={shape.fill ?? 'none'}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          opacity={shape.opacity}
        />
      );
    case 'polygon':
      return (
        <polygon
          key={key}
          points={shape.points}
          fill={shape.fill ?? 'none'}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          opacity={shape.opacity}
        />
      );
    case 'line':
      return (
        <line
          key={key}
          x1={shape.x1}
          y1={shape.y1}
          x2={shape.x2}
          y2={shape.y2}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          strokeDasharray={shape.strokeDasharray}
          opacity={shape.opacity}
        />
      );
  }
}

function buildCubicBezier(p0: { x: number; y: number }, p1: { x: number; y: number }): string {
  const dx = (p1.x - p0.x) * 0.45;
  return `M ${p0.x} ${p0.y} C ${(p0.x + dx).toFixed(1)} ${p0.y}, ${(p1.x - dx).toFixed(1)} ${p1.y}, ${p1.x} ${p1.y}`;
}

function safeScrollElementTo(el: HTMLElement | null, left: number, smooth: boolean): void {
  if (!el) return;
  const clamped = Math.max(0, Math.round(left));
  if (typeof el.scrollTo === 'function') {
    try {
      el.scrollTo({
        left: clamped,
        behavior: smooth ? 'smooth' : 'auto',
      });
      return;
    } catch {
      el.scrollLeft = clamped;
      return;
    }
  }
  el.scrollLeft = clamped;
}

function compactStationShortTitle(station: StationGroup): string {
  const stripped = station.title.replace(/^第\s*\d+\s*站\s*·\s*/, '').trim();
  return stripped.length > 10 ? `${stripped.slice(0, 10)}…` : stripped;
}

function compactNodeTitle(node: LevelNode): string {
  if (node.kind === 'boss') {
    return '守关 Boss';
  }
  const clean = node.title.trim();
  return clean.length > 11 ? `${clean.slice(0, 11)}…` : clean;
}

export const HorizontalFairytaleMap: React.FC<HorizontalFairytaleMapProps> = ({
  state,
  activeSubject,
  stations,
  recommended,
  activeTier,
  mistakeSummaryByLevel,
  onStartLevel,
  onClaimChest,
  onOpenLevelMistakes,
  onNotify,
}) => {
  const soundEnabled = state.settings.soundEnabled;
  const theme: FairytaleMapTheme = useMemo(
    () => getFairytaleMapTheme(activeSubject),
    [activeSubject]
  );
  const layout = useMemo(() => computeHorizontalLayout(stations), [stations]);
  const backdrop = useMemo(
    () => buildRealmScenicBackdrop(activeSubject, layout.canvasWidth, CANVAS_HEIGHT),
    [activeSubject, layout.canvasWidth]
  );

  const claimedChestsSet = useMemo(
    () => new Set(state.claimedChests ?? []),
    [state.claimedChests]
  );

  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startClientX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ active: false, startClientX: 0, startScrollLeft: 0, moved: false });
  const suppressClickRef = useRef(false);
  const burstTimerRef = useRef<number | null>(null);
  const mountedSubjectRef = useRef<QuestSubjectTab | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [activeStationId, setActiveStationId] = useState<string>(recommended.stationId);
  const [popoverState, setPopoverState] = useState<{
    node: LevelNode;
    anchorRect: AnchorBox | null;
  } | null>(null);
  const [burstChestId, setBurstChestId] = useState<string | null>(null);
  const [scrollHints, setScrollHints] = useState<{ canLeft: boolean; canRight: boolean }>({
    canLeft: false,
    canRight: true,
  });

  // Close popover & reset active station when switching subject
  useEffect(() => {
    setPopoverState(null);
    setActiveStationId(recommended.stationId);
  }, [activeSubject, recommended.stationId]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
    };
  }, []);

  const scrollToCanvasX = useCallback((targetX: number, smooth: boolean) => {
    const viewport = scrollViewportRef.current;
    if (!viewport) return;
    const viewportW = viewport.clientWidth || 760;
    // Account for 36px left safe padding inside scroll viewport
    const desiredLeft = targetX + 36 - viewportW * 0.48;
    safeScrollElementTo(viewport, desiredLeft, smooth);
  }, []);

  const scrollToRecommended = useCallback(
    (smooth: boolean) => {
      const recX = layout.levelXById[recommended.id];
      if (typeof recX === 'number') {
        scrollToCanvasX(recX, smooth);
      }
      setActiveStationId(recommended.stationId);
    },
    [layout.levelXById, recommended.id, recommended.stationId, scrollToCanvasX]
  );

  // Auto-center on recommended level when mounting or switching subject
  useEffect(() => {
    const isSubjectSwitch = mountedSubjectRef.current !== activeSubject;
    mountedSubjectRef.current = activeSubject;
    scrollToRecommended(!isSubjectSwitch);
  }, [activeSubject, recommended.id, scrollToRecommended]);

  // Update active chapter & left/right scroll arrow visibility on scroll
  const syncScrollIndicators = useCallback(() => {
    const viewport = scrollViewportRef.current;
    if (!viewport) return;
    const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    setScrollHints({
      canLeft: viewport.scrollLeft > 16,
      canRight: maxScroll > 16 && viewport.scrollLeft < maxScroll - 16,
    });

    const centerCanvasX = viewport.scrollLeft + (viewport.clientWidth || 760) * 0.42 - 36;
    let closestStation = stations[0]?.id ?? '';
    for (const ch of layout.chapters) {
      if (centerCanvasX >= ch.zoneStartX) {
        closestStation = ch.station.id;
      }
    }
    if (closestStation) {
      setActiveStationId(closestStation);
    }
  }, [layout.chapters, stations]);

  useEffect(() => {
    syncScrollIndicators();
  }, [syncScrollIndicators, activeSubject, layout.canvasWidth]);

  // iPadOS Safari left/right 24px edge-swipe back navigation guard
  useEffect(() => {
    const viewport = scrollViewportRef.current;
    if (!viewport) return;

    const handleEdgeTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      if (!touch) return;
      const winW = window.innerWidth || 1024;
      const nearEdge = touch.clientX <= EDGE_GUARD_PX || touch.clientX >= winW - EDGE_GUARD_PX;
      if (!nearEdge) return;
      const target = event.target;
      const isInteractive =
        target instanceof Element &&
        Boolean(target.closest('button, a, input, select, textarea, [role="button"]'));
      if (!isInteractive && event.cancelable) {
        event.preventDefault();
      }
    };

    viewport.addEventListener('touchstart', handleEdgeTouchStart, { passive: false });
    return () => {
      viewport.removeEventListener('touchstart', handleEdgeTouchStart);
    };
  }, []);

  // Desktop click-and-drag horizontal panning
  useEffect(() => {
    const handleWindowMouseMove = (event: MouseEvent) => {
      const drag = dragStateRef.current;
      if (!drag.active) return;
      const viewport = scrollViewportRef.current;
      if (!viewport) return;
      const dx = event.clientX - drag.startClientX;
      if (Math.abs(dx) > 6) {
        drag.moved = true;
        setIsDragging(true);
      }
      if (drag.moved) {
        viewport.scrollLeft = drag.startScrollLeft - dx;
      }
    };

    const handleWindowMouseUp = () => {
      const drag = dragStateRef.current;
      if (!drag.active) return;
      if (drag.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 60);
      }
      drag.active = false;
      drag.moved = false;
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, []);

  const handleViewportMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const viewport = scrollViewportRef.current;
    if (!viewport) return;
    dragStateRef.current = {
      active: true,
      startClientX: event.clientX,
      startScrollLeft: viewport.scrollLeft,
      moved: false,
    };
  };

  const scrollByPage = (direction: -1 | 1) => {
    playTap(soundEnabled);
    const viewport = scrollViewportRef.current;
    if (!viewport) return;
    const step = Math.max(320, Math.round((viewport.clientWidth || 760) * 0.65));
    safeScrollElementTo(viewport, viewport.scrollLeft + direction * step, true);
  };

  const openPopoverForNode = (node: LevelNode, anchorEl?: HTMLElement | null) => {
    let anchorRect: AnchorBox | null = null;
    if (anchorEl && typeof anchorEl.getBoundingClientRect === 'function') {
      const rect = anchorEl.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        anchorRect = {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        };
      }
    }
    setPopoverState({ node, anchorRect });
  };

  // Plan A (#128): Clicking unlocked node medallion jumps straight into level (1-tap zero friction + 100% test compat);
  // locked nodes open MapNodePopover with clear unlock guidance & star rules.
  const handleNodeCircleClick = (
    node: LevelNode,
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (suppressClickRef.current) return;
    const unlocked = isLevelUnlocked(node.id, state);
    playTap(soundEnabled);
    if (!unlocked) {
      openPopoverForNode(node, event.currentTarget);
      onNotify?.(
        node.kind === 'boss'
          ? '先通关本站全部标准微关即可解锁守关 Boss（或请家长开启自由跳关）'
          : '先通关上一关即可解锁本关（或请家长开启自由跳关）',
        'info'
      );
      return;
    }
    onStartLevel(node.id);
  };

  const handleNodeInfoClick = (
    node: LevelNode,
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (suppressClickRef.current) return;
    event.stopPropagation();
    playTap(soundEnabled);
    openPopoverForNode(node, event.currentTarget);
  };

  const handleChestClick = (chest: MilestoneChest, isReady: boolean, isClaimed: boolean) => {
    if (suppressClickRef.current) return;
    if (isClaimed) {
      playTap(soundEnabled);
      onNotify?.(`${chest.title} 已开启过啦（+${chest.coins} 能量币 +1 扭蛋币已入账）`, 'info');
      return;
    }
    if (!isReady) {
      playTap(soundEnabled);
      onNotify?.('先通关本阶段前面 3 关即可解锁这个能量宝箱', 'info');
      return;
    }
    playChestOpen(soundEnabled);
    onClaimChest(chest);
    setBurstChestId(chest.id);
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
    }
    burstTimerRef.current = window.setTimeout(() => {
      setBurstChestId(null);
    }, 1050);
    onNotify?.(`能量宝箱开启！获得 +${chest.coins} 能量币 +1 扭蛋币`, 'gold');
  };

  const handleClosePopover = useCallback(() => {
    setPopoverState(null);
  }, []);

  const handleJumpToStation = (station: StationGroup) => {
    playTap(soundEnabled);
    const anchorX = layout.stationAnchorX[station.id];
    if (typeof anchorX === 'number') {
      const viewport = scrollViewportRef.current;
      if (viewport) {
        safeScrollElementTo(viewport, Math.max(0, anchorX - 56), true);
      }
    }
    setActiveStationId(station.id);
  };

  // Precompute subject-level progress stats for the realm header badge
  const subjectStats = useMemo(() => {
    let totalLevels = 0;
    let clearedLevels = 0;
    let earnedStars = 0;
    for (const st of stations) {
      for (const lvl of st.levels) {
        totalLevels += 1;
        const rec = state.levelProgress?.[lvl.id];
        if ((rec?.completedCount ?? 0) > 0) {
          clearedLevels += 1;
          earnedStars += rec?.stars ?? 0;
        }
      }
    }
    return { totalLevels, clearedLevels, earnedStars };
  }, [stations, state.levelProgress]);

  // Compute Bézier segments along continuous trailItems
  const pathSegments = useMemo(() => {
    const segs: Array<{ key: string; d: string; lit: boolean }> = [];
    const isItemCleared = (item: TrailItem): boolean => {
      if (item.kind === 'level') {
        return (state.levelProgress?.[item.node.id]?.completedCount ?? 0) > 0;
      }
      return (
        claimedChestsSet.has(item.chest.id) ||
        item.chest.requiredLevelIds.every(
          (id) => (state.levelProgress?.[id]?.completedCount ?? 0) > 0
        )
      );
    };

    const isItemUnlocked = (item: TrailItem): boolean => {
      if (item.kind === 'level') {
        return isLevelUnlocked(item.node.id, state);
      }
      return isItemCleared(item);
    };

    for (let i = 0; i < layout.trailItems.length - 1; i++) {
      const curr = layout.trailItems[i]!;
      const next = layout.trailItems[i + 1]!;
      const currCleared = isItemCleared(curr);
      const nextReached = isItemCleared(next) || isItemUnlocked(next);
      segs.push({
        key: `seg-${curr.id}-${next.id}`,
        d: buildCubicBezier(curr, next),
        lit: currCleared && nextReached,
      });
    }
    return segs;
  }, [layout.trailItems, state, claimedChestsSet]);

  const popoverIsRecommended = Boolean(popoverState && popoverState.node.id === recommended.id);
  const recProgress = state.levelProgress?.[recommended.id];
  const recMistakeInfo = mistakeSummaryByLevel[recommended.id];

  return (
    <section
      className="fairytale-map-stage"
      data-testid="horizontal-fairytale-map"
      aria-label={`${theme.realmName} 横向闯关地图`}
      style={{
        position: 'relative',
        width: '100%',
        borderRadius: 24,
        border: `2px solid ${theme.accentBorder}`,
        background: theme.skyGradient,
        boxShadow: '0 12px 34px rgba(15, 23, 42, 0.08)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Inline keyframes scoped cleanly for gentle mascot bobbing & node pulse */}
      <style>{`
        @keyframes fairytale-pulse-halo {
          0%, 100% { box-shadow: 0 5px 0 rgba(15, 23, 42, 0.24), 0 0 0 6px ${theme.nodeActiveGlow}; }
          50% { box-shadow: 0 5px 0 rgba(15, 23, 42, 0.24), 0 0 0 13px rgba(255, 255, 255, 0.55); }
        }
        @keyframes fairytale-mascot-bob {
          0%, 100% { transform: translate(-50%, 0px); }
          50% { transform: translate(-50%, -4px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .fairytale-map-node,
          .fairytale-mascot-bob-target {
            animation: none !important;
          }
        }
      `}</style>

      {/* Top Overlay: Realm Poetic Nameplate + Quick Recommended Launch Capsule */}
      <div
        className="fairytale-map-overlay-bar"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '10px 14px',
          background: 'rgba(255, 255, 255, 0.72)',
          backdropFilter: 'blur(8px)',
          borderBottom: `1px solid ${theme.accentBorder}`,
          zIndex: 5,
        }}
      >
        {/* Realm poetic title & subject summary */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            minWidth: 0,
            flex: '1 1 220px',
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: theme.accentSoft,
              border: `1.5px solid ${theme.accentBorder}`,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <AppIcon name={theme.icon} size={24} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <span
                data-testid="fairytale-realm-name"
                style={{
                  fontSize: '0.98em',
                  fontWeight: 900,
                  color: theme.accentDeep,
                  lineHeight: 1.25,
                }}
              >
                {theme.realmName}
              </span>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: '#ffffff',
                  border: `1px solid ${theme.accentBorder}`,
                  fontSize: '0.73em',
                  fontWeight: 800,
                  color: theme.accent,
                  whiteSpace: 'nowrap',
                }}
              >
                已通 {subjectStats.clearedLevels}/{subjectStats.totalLevels} 关 · 获{' '}
                {subjectStats.earnedStars} 星
              </span>
            </div>
            <div
              style={{
                fontSize: '0.74em',
                color: '#64748b',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {theme.realmTagline}
            </div>
          </div>
        </div>

        {/* Immediate 1-tap Recommended Mainline Quick-Launch Capsule */}
        <div
          className="fairytale-recommended-capsule"
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            className="quest-btn-3d primary fairytale-quick-start-btn"
            data-testid={popoverIsRecommended ? 'btn-quick-start-bg' : 'btn-start-recommended'}
            onClick={() => {
              playTap(soundEnabled);
              onStartLevel(recommended.id);
            }}
            style={{
              minHeight: 42,
              padding: '7px 14px',
              borderRadius: 999,
              border: 'none',
              borderBottom: `3px solid ${theme.accentDeep}`,
              background: theme.accent,
              color: '#ffffff',
              fontWeight: 900,
              fontSize: '0.86em',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: `0 4px 12px ${theme.nodeActiveGlow}`,
            }}
          >
            <Play size={15} fill="currentColor" />
            <span>
              {recommended.kind === 'boss'
                ? `挑战守关 Boss · 约 ${recommended.estMinutes} 分钟`
                : `继续主线：第 ${recommended.indexInStation} 关 · ${compactNodeTitle(recommended)}`}
            </span>
          </button>

          <button
            type="button"
            data-testid="btn-recommended-details"
            aria-label="查看当前主线关卡星级规则与详情"
            onClick={(event) => {
              playTap(soundEnabled);
              openPopoverForNode(recommended, event.currentTarget);
            }}
            style={{
              minHeight: 40,
              padding: '6px 11px',
              borderRadius: 999,
              border: `1.5px solid ${theme.accentBorder}`,
              background: '#ffffff',
              color: theme.accentDeep,
              fontWeight: 800,
              fontSize: '0.78em',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Info size={14} />
            <span>
              星级规则
              {(recMistakeInfo?.total ?? 0) > 0 ? ` · ${recMistakeInfo!.total}错` : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Main Horizontal Scrollable Fairytale World Viewport */}
      <div
        style={{
          position: 'relative',
          width: '100%',
        }}
      >
        {/* Left lightweight page-scroll arrow */}
        <button
          type="button"
          data-testid="map-scroll-left"
          aria-label="向左浏览地图"
          onClick={() => scrollByPage(-1)}
          style={{
            position: 'absolute',
            left: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 8,
            width: 40,
            height: 40,
            borderRadius: '50%',
            border: `1.5px solid ${theme.accentBorder}`,
            background: 'rgba(255, 255, 255, 0.9)',
            color: theme.accentDeep,
            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.14)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: scrollHints.canLeft ? 0.95 : 0.38,
            transition: 'opacity 0.16s ease',
          }}
        >
          <ChevronLeft size={21} strokeWidth={2.6} />
        </button>

        {/* Right lightweight page-scroll arrow */}
        <button
          type="button"
          data-testid="map-scroll-right"
          aria-label="向右浏览地图"
          onClick={() => scrollByPage(1)}
          style={{
            position: 'absolute',
            right: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 8,
            width: 40,
            height: 40,
            borderRadius: '50%',
            border: `1.5px solid ${theme.accentBorder}`,
            background: 'rgba(255, 255, 255, 0.9)',
            color: theme.accentDeep,
            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.14)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: scrollHints.canRight ? 0.95 : 0.38,
            transition: 'opacity 0.16s ease',
          }}
        >
          <ChevronRight size={21} strokeWidth={2.6} />
        </button>

        {/* Scroll Container: 36px left/right safe margin + overscrollBehaviorX: contain */}
        <div
          ref={scrollViewportRef}
          className="fairytale-map-scroller"
          data-testid="fairytale-map-scroller"
          onScroll={syncScrollIndicators}
          onMouseDown={handleViewportMouseDown}
          onDragStart={(event) => event.preventDefault()}
          style={{
            width: '100%',
            overflowX: 'auto',
            overflowY: 'hidden',
            overscrollBehaviorX: 'contain',
            touchAction: 'pan-x pinch-zoom',
            paddingLeft: 36,
            paddingRight: 36,
            cursor: isDragging ? 'grabbing' : 'grab',
            userSelect: isDragging ? 'none' : 'auto',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          <div
            className="fairytale-map-canvas"
            style={{
              position: 'relative',
              width: layout.canvasWidth,
              height: CANVAS_HEIGHT,
              flexShrink: 0,
            }}
          >
            {/* Unified Same-Coordinate SVG Layer: Sky, Chapter Aura Transitions, Hills, Landmarks & Dual-Layer Cubic Bézier Path */}
            <svg
              width={layout.canvasWidth}
              height={CANVAS_HEIGHT}
              viewBox={`0 0 ${layout.canvasWidth} ${CANVAS_HEIGHT}`}
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                display: 'block',
              }}
            >
              <defs>
                <linearGradient
                  id={`fairytale-sky-${activeSubject}`}
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={theme.skyTop} />
                  <stop offset="52%" stopColor={theme.skyMid} />
                  <stop offset="100%" stopColor={theme.skyBottom} />
                </linearGradient>

                <linearGradient
                  id={`fairytale-lit-grad-${activeSubject}`}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor={theme.pathLitStart} />
                  <stop offset="100%" stopColor={theme.pathLitEnd} />
                </linearGradient>

                {layout.chapters.map((ch) => {
                  const tint = theme.chapterTints[ch.stationIndex % theme.chapterTints.length]!;
                  return (
                    <radialGradient
                      key={`grad-${ch.id}`}
                      id={`fairytale-ch-aura-${activeSubject}-${ch.stationIndex}`}
                      cx="50%"
                      cy="45%"
                      r="55%"
                    >
                      <stop offset="0%" stopColor={tint} />
                      <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                    </radialGradient>
                  );
                })}
              </defs>

              {/* Soft Sky Canvas */}
              <rect
                x={0}
                y={0}
                width={layout.canvasWidth}
                height={CANVAS_HEIGHT}
                fill={`url(#fairytale-sky-${activeSubject})`}
              />

              {/* Seamless Per-Chapter Atmospheric Aura Blending (zero box dividers!) */}
              {layout.chapters.map((ch) => (
                <ellipse
                  key={`aura-${ch.id}`}
                  cx={Math.round((ch.zoneStartX + ch.zoneEndX) / 2)}
                  cy={Math.round(CANVAS_HEIGHT * 0.48)}
                  rx={Math.max(220, Math.round((ch.zoneEndX - ch.zoneStartX) * 0.62))}
                  ry={Math.round(CANVAS_HEIGHT * 0.56)}
                  fill={`url(#fairytale-ch-aura-${activeSubject}-${ch.stationIndex})`}
                />
              ))}

              {/* Far Rolling Hills */}
              <path d={backdrop.farHillPath} fill={theme.farHillColor} opacity={0.62} />

              {/* Subject-Specific Far-Horizon Fairytale Landmark Silhouettes */}
              {backdrop.landmarks.map((shape, idx) =>
                renderScenicShape(shape, `lm-${activeSubject}-${idx}`)
              )}

              {/* Mid Hills */}
              <path d={backdrop.midHillPath} fill={theme.midHillColor} opacity={0.55} />

              {/* Winding Storybook River Ribbon */}
              <path
                d={backdrop.riverPath}
                fill="none"
                stroke={theme.riverColor}
                strokeWidth={22}
                strokeLinecap="round"
                opacity={0.28}
              />
              <path
                d={backdrop.riverPath}
                fill="none"
                stroke={theme.riverHighlight}
                strokeWidth={5}
                strokeDasharray="18 22"
                strokeLinecap="round"
                opacity={0.7}
              />

              {/* Near Foreground Meadow */}
              <path d={backdrop.nearHillPath} fill={theme.nearHillColor} opacity={0.34} />

              {/* Subtle Chapter Boundary Stele Guide Beams */}
              {layout.chapters.map((ch) => (
                <line
                  key={`beam-${ch.id}`}
                  x1={ch.x}
                  y1={84}
                  x2={ch.x}
                  y2={CANVAS_HEIGHT - 28}
                  stroke={theme.accent}
                  strokeWidth={2}
                  strokeDasharray="6 8"
                  opacity={0.22}
                />
              ))}

              {/* Dual-Layer Cubic Bézier Trail — Layer 1: Misty Cobblestone Dashed Base */}
              {pathSegments.map((seg) => (
                <g key={`base-${seg.key}`}>
                  <path
                    d={seg.d}
                    fill="none"
                    stroke={theme.pathBaseEdge}
                    strokeWidth={14}
                    strokeLinecap="round"
                    opacity={0.38}
                  />
                  <path
                    d={seg.d}
                    fill="none"
                    stroke={theme.pathBaseStroke}
                    strokeWidth={8}
                    strokeDasharray="11 9"
                    strokeLinecap="round"
                    opacity={0.95}
                  />
                </g>
              ))}

              {/* Dual-Layer Cubic Bézier Trail — Layer 2: Real-Time Lit Progress Path */}
              {pathSegments
                .filter((seg) => seg.lit)
                .map((seg) => (
                  <g key={`lit-${seg.key}`}>
                    <path
                      d={seg.d}
                      fill="none"
                      stroke={theme.pathGlow}
                      strokeWidth={18}
                      strokeLinecap="round"
                    />
                    <path
                      d={seg.d}
                      fill="none"
                      stroke={`url(#fairytale-lit-grad-${activeSubject})`}
                      strokeWidth={8}
                      strokeLinecap="round"
                    />
                    <path
                      d={seg.d}
                      fill="none"
                      stroke="rgba(255,255,255,0.58)"
                      strokeWidth={2.4}
                      strokeDasharray="4 14"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
            </svg>

            {/* Inter-Chapter Fairytale Milestone Signposts (Floating Terrain Flags) */}
            {layout.chapters.map((ch) => {
              const clearedInStation = ch.station.levels.filter(
                (lvl) => (state.levelProgress?.[lvl.id]?.completedCount ?? 0) > 0
              ).length;
              const bossCleared = Boolean(
                ch.station.bossLevel &&
                  (state.levelProgress?.[ch.station.bossLevel.id]?.completedCount ?? 0) > 0
              );

              return (
                <div
                  key={ch.id}
                  className="fairytale-chapter-signpost"
                  data-testid={`chapter-signpost-${ch.station.id}`}
                  style={{
                    position: 'absolute',
                    left: ch.x,
                    top: 18,
                    transform: 'translateX(-50%)',
                    width: 152,
                    padding: '7px 10px',
                    borderRadius: 14,
                    background: theme.bannerBg,
                    border: `1.5px solid ${theme.bannerBorder}`,
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                    textAlign: 'center',
                    zIndex: 2,
                    pointerEvents: 'none',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                      fontSize: '0.72em',
                      fontWeight: 900,
                      color: theme.accent,
                      marginBottom: 2,
                    }}
                  >
                    <Flag size={12} />
                    <span>第 {ch.station.order} 章</span>
                    {bossCleared && <AppIcon name="boss-shield" size={13} />}
                  </div>
                  <div
                    style={{
                      fontSize: '0.77em',
                      fontWeight: 800,
                      color: theme.bannerInk,
                      lineHeight: 1.25,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={ch.station.title}
                  >
                    {compactStationShortTitle(ch.station)}
                  </div>
                  <div
                    style={{
                      marginTop: 2,
                      fontSize: '0.68em',
                      fontWeight: 700,
                      color: '#64748b',
                    }}
                  >
                    已通 {clearedInStation} / {ch.station.levels.length} 关
                  </div>
                </div>
              );
            })}

            {/* Continuous Horizontal Nodes: Level Stops, Milestone Chests & Boss Castles */}
            {layout.trailItems.map((item) => {
              if (item.kind === 'chest') {
                const { chest } = item;
                const isClaimed = claimedChestsSet.has(chest.id);
                const isReady =
                  !isClaimed &&
                  chest.requiredLevelIds.every(
                    (id) => (state.levelProgress?.[id]?.completedCount ?? 0) > 0
                  );
                const isBursting = burstChestId === chest.id;

                return (
                  <div
                    key={chest.id}
                    className="fairytale-map-node-wrap fairytale-chest-wrap"
                    style={{
                      position: 'absolute',
                      left: item.x,
                      top: item.y,
                      transform: 'translate(-50%, -50%)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      zIndex: 3,
                    }}
                  >
                    <div className="quest-chest-anchor" style={{ position: 'relative' }}>
                      <button
                        type="button"
                        className={`quest-node quest-node-chest fairytale-chest-btn ${
                          isReady
                            ? 'quest-chest-ready'
                            : isClaimed
                              ? 'quest-chest-claimed'
                              : 'quest-chest-locked'
                        }`}
                        data-testid={`chest-node-${chest.id}`}
                        aria-label={`${chest.title}${
                          isReady ? '，可领取' : isClaimed ? '，已领取' : '，未解锁'
                        }`}
                        onClick={() => handleChestClick(chest, isReady, isClaimed)}
                        style={{
                          width: 58,
                          height: 58,
                          minWidth: 56,
                          minHeight: 56,
                          borderRadius: 16,
                          border: `3px solid ${
                            isReady ? '#fef3c7' : isClaimed ? '#6ee7b7' : '#d6cfc0'
                          }`,
                          background: isReady
                            ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
                            : isClaimed
                              ? '#ecfdf5'
                              : '#f3efe6',
                          color: isReady ? '#ffffff' : isClaimed ? '#059669' : '#94a3b8',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <Gift size={23} strokeWidth={2.2} />
                      </button>

                      {isBursting && (
                        <div className="sparkle-burst" aria-hidden="true">
                          {SPARKLE_RAYS.map((deg) => (
                            <span
                              key={deg}
                              className="sparkle-dot"
                              style={{ '--sparkle-angle': `${deg}deg` } as React.CSSProperties}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        marginTop: 6,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: isReady
                          ? '#fef3c7'
                          : isClaimed
                            ? '#ecfdf5'
                            : 'rgba(255, 255, 255, 0.85)',
                        border: `1px solid ${
                          isReady ? '#f59e0b' : isClaimed ? '#6ee7b7' : '#e2e8f0'
                        }`,
                        fontSize: '0.7em',
                        fontWeight: 800,
                        color: isReady ? '#92400e' : isClaimed ? '#065f46' : '#64748b',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 2px 6px rgba(15, 23, 42, 0.06)',
                      }}
                    >
                      {isReady ? `领 +${chest.coins} 币` : isClaimed ? '宝箱已开' : '能量宝箱'}
                    </div>
                  </div>
                );
              }

              // Standard Lesson or Station Boss Node
              const { node, isBoss } = item;
              const progress = state.levelProgress?.[node.id];
              const isCleared = (progress?.completedCount ?? 0) > 0;
              const stars = progress?.stars ?? 0;
              const unlocked = isLevelUnlocked(node.id, state);
              const isRecommended = node.id === recommended.id;
              const mistakeInfo = mistakeSummaryByLevel[node.id];
              const mistakeCount = mistakeInfo?.total ?? 0;

              let stateClass = 'quest-node-locked';
              if (isRecommended) {
                stateClass = 'quest-node-active';
              } else if (isCleared) {
                stateClass = 'quest-node-cleared';
              } else if (unlocked) {
                stateClass = 'quest-node-unlocked';
              }

              const nodeSize = isBoss ? 72 : 64;
              const nodeBg = isRecommended
                ? theme.accent
                : isCleared
                  ? '#fef3c7'
                  : unlocked
                    ? '#ffffff'
                    : '#ebe6db';
              const nodeBorderColor = isRecommended
                ? '#ffffff'
                : isCleared
                  ? '#f59e0b'
                  : unlocked
                    ? theme.accent
                    : '#d6cfc0';
              const nodeColor = isRecommended
                ? '#ffffff'
                : isCleared
                  ? '#92400e'
                  : unlocked
                    ? theme.accent
                    : '#94a3b8';

              return (
                <div
                  key={node.id}
                  className="fairytale-map-node-wrap"
                  style={{
                    position: 'absolute',
                    left: item.x,
                    top: item.y,
                    transform: 'translate(-50%, -50%)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    zIndex: isRecommended ? 5 : 3,
                  }}
                >
                  {/* Mascot Stationing Indicator on Current Mainline Recommended Node */}
                  {isRecommended && (
                    <div
                      className="fairytale-mascot-bob-target"
                      data-testid="recommended-mascot-marker"
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        bottom: '100%',
                        left: '50%',
                        marginBottom: 22,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        pointerEvents: 'none',
                        animation: 'fairytale-mascot-bob 2.2s ease-in-out infinite',
                      }}
                    >
                      <span
                        style={{
                          padding: '1px 7px',
                          borderRadius: 999,
                          background: theme.accent,
                          color: '#ffffff',
                          fontSize: '0.66em',
                          fontWeight: 900,
                          whiteSpace: 'nowrap',
                          marginBottom: 2,
                          boxShadow: '0 2px 6px rgba(15, 23, 42, 0.16)',
                        }}
                      >
                        主线这里
                      </span>
                      <img
                        src={MASCOT_PATHS.wave}
                        width={36}
                        height={36}
                        alt=""
                        draggable={false}
                        style={{
                          borderRadius: '50%',
                          background: '#ffffff',
                          border: `2px solid ${theme.accent}`,
                          boxShadow: '0 4px 10px rgba(15, 23, 42, 0.16)',
                          objectFit: 'contain',
                        }}
                      />
                    </div>
                  )}

                  {/* 1-3 Stars Row Above Node */}
                  <div
                    className="quest-node-stars"
                    aria-label={isCleared ? `已获 ${stars} 颗星` : '待摘星'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 2,
                      marginBottom: 5,
                      padding: '1px 6px',
                      borderRadius: 999,
                      background: 'rgba(255, 255, 255, 0.84)',
                      boxShadow: '0 1px 4px rgba(15, 23, 42, 0.08)',
                    }}
                  >
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        size={12}
                        fill={n <= stars ? '#f59e0b' : 'none'}
                        color={n <= stars ? '#d97706' : '#cbd5e1'}
                        strokeWidth={2.3}
                      />
                    ))}
                  </div>

                  {/* Interactive Medallion + Mistake Red Dot */}
                  <div style={{ position: 'relative', display: 'inline-flex' }}>
                    <button
                      type="button"
                      className={`quest-node fairytale-map-node ${stateClass} ${
                        isBoss ? 'quest-node-boss' : ''
                      }`}
                      data-testid={`level-node-${node.id}`}
                      aria-label={`${node.title}${
                        isCleared ? `，已通关 ${stars} 星` : unlocked ? '，可挑战' : '，未解锁'
                      }`}
                      onClick={(event) => handleNodeCircleClick(node, event)}
                      style={
                        {
                          '--station-accent': item.station.accent,
                          width: nodeSize,
                          height: nodeSize,
                          minWidth: 56,
                          minHeight: 56,
                          borderRadius: isBoss ? 20 : '50%',
                          border: `3px solid ${nodeBorderColor}`,
                          background: nodeBg,
                          color: nodeColor,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 900,
                          fontSize: '1.15em',
                          cursor: 'pointer',
                          boxShadow: isRecommended
                            ? undefined
                            : isCleared
                              ? '0 5px 0 #d97706'
                              : unlocked
                                ? `0 5px 0 ${theme.accentBorder}`
                                : '0 4px 0 #cfc7b6',
                          animation: isRecommended
                            ? 'fairytale-pulse-halo 2.2s ease-in-out infinite'
                            : undefined,
                        } as React.CSSProperties
                      }
                    >
                      {isBoss ? (
                        <Shield size={28} strokeWidth={2.3} />
                      ) : !unlocked ? (
                        <Lock size={21} strokeWidth={2.3} />
                      ) : isCleared ? (
                        <span className="quest-node-num">{node.indexInStation}</span>
                      ) : (
                        <Play size={24} fill="currentColor" strokeWidth={2} />
                      )}
                    </button>

                    {/* Active Mistake / Math Red-Flag Dot Badge */}
                    {mistakeCount > 0 && (
                      <button
                        type="button"
                        data-testid={`level-mistake-badge-${node.id}`}
                        aria-label={`${node.title} 有 ${mistakeCount} 道未清零错题，点击查看`}
                        onClick={(event) => handleNodeInfoClick(node, event)}
                        style={{
                          position: 'absolute',
                          top: -6,
                          right: -8,
                          minWidth: 24,
                          height: 24,
                          padding: '0 6px',
                          borderRadius: 999,
                          border: '2px solid #ffffff',
                          background: '#ef4444',
                          color: '#ffffff',
                          fontSize: '0.72em',
                          fontWeight: 900,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 3px 8px rgba(239, 68, 68, 0.42)',
                        }}
                      >
                        {mistakeCount}
                      </button>
                    )}
                  </div>

                  {/* Clickable Title & Info Plaque (Opens MapNodePopover for ANY node) */}
                  <button
                    type="button"
                    className="fairytale-node-plaque"
                    data-testid={`level-info-${node.id}`}
                    aria-label={`查看 ${node.title} 详情、星级规则与错题`}
                    onClick={(event) => handleNodeInfoClick(node, event)}
                    style={{
                      marginTop: 7,
                      maxWidth: 138,
                      minHeight: 36,
                      padding: '4px 9px',
                      borderRadius: 11,
                      border: isRecommended
                        ? `1.5px solid ${theme.accent}`
                        : '1px solid rgba(148, 163, 184, 0.35)',
                      background: isRecommended
                        ? '#ffffff'
                        : 'rgba(255, 255, 255, 0.88)',
                      color: '#1e293b',
                      cursor: 'pointer',
                      textAlign: 'center',
                      boxShadow: '0 3px 9px rgba(15, 23, 42, 0.08)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 1,
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.75em',
                        fontWeight: 800,
                        lineHeight: 1.25,
                        color: isRecommended ? theme.accentDeep : '#1e293b',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      {isBoss ? (
                        <>
                          <AppIcon name="boss-shield" size={13} />
                          <span>守关 Boss</span>
                        </>
                      ) : (
                        <span>
                          {node.indexInStation}. {compactNodeTitle(node)}
                        </span>
                      )}
                    </span>
                    <span
                      style={{
                        fontSize: '0.65em',
                        fontWeight: 700,
                        color:
                          mistakeCount > 0
                            ? '#dc2626'
                            : isCleared && stars < 3
                              ? '#d97706'
                              : '#64748b',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      {mistakeCount > 0 ? (
                        <span>{mistakeCount} 题待复盘</span>
                      ) : isCleared && stars < 3 ? (
                        <>
                          <Sparkles size={10} />
                          <span>冲 3 星 +4 币</span>
                        </>
                      ) : (
                        <span>约 {node.estMinutes} 分钟 · 详情</span>
                      )}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Floating Chapter Minimap Strip + One-Tap Recenter to Mainline */}
      <div
        className="fairytale-chapter-minimap"
        data-testid="map-chapter-minimap"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '9px 12px',
          background: 'rgba(255, 255, 255, 0.86)',
          backdropFilter: 'blur(8px)',
          borderTop: `1px solid ${theme.accentBorder}`,
          zIndex: 5,
        }}
      >
        <div
          role="navigation"
          aria-label="章节快速定位条"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            overflowX: 'auto',
            overflowY: 'hidden',
            flex: '1 1 auto',
            paddingBottom: 2,
            scrollbarWidth: 'thin',
          }}
        >
          {stations.map((station) => {
            const clearedInStation = station.levels.filter(
              (lvl) => (state.levelProgress?.[lvl.id]?.completedCount ?? 0) > 0
            ).length;
            const bossCleared = Boolean(
              station.bossLevel &&
                (state.levelProgress?.[station.bossLevel.id]?.completedCount ?? 0) > 0
            );
            const isCurrentView = activeStationId === station.id;
            const hasRecommended = recommended.stationId === station.id;

            return (
              <button
                key={station.id}
                type="button"
                className={`fairytale-minimap-pill ${isCurrentView ? 'active' : ''}`}
                data-testid={`station-banner-${station.id}`}
                aria-current={isCurrentView ? 'location' : undefined}
                onClick={() => handleJumpToStation(station)}
                style={{
                  flexShrink: 0,
                  minHeight: 36,
                  padding: '5px 11px',
                  borderRadius: 999,
                  border: isCurrentView
                    ? `1.5px solid ${theme.accent}`
                    : `1px solid ${theme.accentBorder}`,
                  background: isCurrentView ? theme.accent : '#ffffff',
                  color: isCurrentView ? '#ffffff' : '#334155',
                  fontSize: '0.78em',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                  boxShadow: isCurrentView ? `0 3px 10px ${theme.nodeActiveGlow}` : 'none',
                }}
              >
                <span>
                  第{station.order}章 · {compactStationShortTitle(station)}
                </span>
                <span
                  style={{
                    padding: '1px 6px',
                    borderRadius: 999,
                    fontSize: '0.86em',
                    background: isCurrentView
                      ? 'rgba(255, 255, 255, 0.24)'
                      : theme.accentSoft,
                    color: isCurrentView ? '#ffffff' : theme.accentDeep,
                  }}
                >
                  {clearedInStation}/{station.levels.length}
                </span>
                {bossCleared && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 2,
                      padding: '1px 5px',
                      borderRadius: 999,
                      background: '#fef3c7',
                      color: '#92400e',
                      fontSize: '0.82em',
                    }}
                  >
                    <AppIcon name="boss-shield" size={12} />
                    <span>金章</span>
                  </span>
                )}
                {hasRecommended && !bossCleared && (
                  <span
                    aria-hidden="true"
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      background: isCurrentView ? '#fde047' : theme.accent,
                      display: 'inline-block',
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="fairytale-recenter-btn"
          data-testid="btn-recenter-mainline"
          onClick={() => {
            playTap(soundEnabled);
            scrollToRecommended(true);
          }}
          style={{
            flexShrink: 0,
            minHeight: 36,
            padding: '5px 12px',
            borderRadius: 999,
            border: `1.5px solid ${theme.accent}`,
            background: theme.accentSoft,
            color: theme.accentDeep,
            fontSize: '0.78em',
            fontWeight: 900,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            whiteSpace: 'nowrap',
          }}
        >
          <Compass size={14} />
          <span>回到当前主线</span>
        </button>
      </div>

      {/* Lightweight Interactive Node Popover */}
      {popoverState && (
        <MapNodePopover
          node={popoverState.node}
          theme={theme}
          progress={
            popoverState.node.id === recommended.id
              ? recProgress
              : state.levelProgress?.[popoverState.node.id]
          }
          unlocked={isLevelUnlocked(popoverState.node.id, state)}
          isRecommended={popoverState.node.id === recommended.id}
          activeTier={activeTier}
          mistakeCount={mistakeSummaryByLevel[popoverState.node.id]?.total ?? 0}
          mathPinnedCount={mistakeSummaryByLevel[popoverState.node.id]?.mathPinned ?? 0}
          anchorRect={popoverState.anchorRect}
          attachRecommendedTestId={true}
          soundEnabled={soundEnabled}
          onStartLevel={(levelId) => {
            setPopoverState(null);
            onStartLevel(levelId);
          }}
          onOpenLevelMistakes={(levelId) => {
            setPopoverState(null);
            onOpenLevelMistakes?.(levelId);
          }}
          onClose={handleClosePopover}
        />
      )}
    </section>
  );
};
