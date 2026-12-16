import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Flag,
  Gift,
  Info,
  Lock,
  MapPin,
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
  type BiomePanorama,
  type FairytaleMapTheme,
  getBiomeForChapter,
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

const CANVAS_HEIGHT = 470;
const MID_Y = 270;
const WAVE_AMPLITUDE = 56;
const WAVE_FREQ = 0.85;
const STEP_LEVEL_X = 164;
const STEP_CHEST_X = 132;
const STEP_MILESTONE_X = 210;
const START_OFFSET_X = 104;
const RIGHT_END_PAD = 176;
const EDGE_GUARD_PX = 24;
const NARROW_BREAKPOINT_PX = 820;
const BIOME_PANEL_WIDTH = 860;
const BIOME_FEATHER_HALF = 110;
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
  biome: BiomePanorama;
  biomeIndex: number;
}

interface BiomeBand {
  key: string;
  biomeIndex: number;
  biome: BiomePanorama;
  rawStartX: number;
  rawEndX: number;
  renderStartX: number;
  renderEndX: number;
  hasLeftNeighbor: boolean;
  hasRightNeighbor: boolean;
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
  biomeBands: BiomeBand[];
  trailItems: TrailItem[];
  stationAnchorX: Record<string, number>;
  levelXById: Record<string, number>;
}

function computeHorizontalLayout(
  stations: StationGroup[],
  theme: FairytaleMapTheme
): ComputedMapLayout {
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
    const zoneStartX = Math.max(0, signpostX - 88);
    stationAnchorX[station.id] = signpostX;

    const chestByAfterId = new Map<string, MilestoneChest>();
    for (const chest of station.chests) {
      chestByAfterId.set(chest.afterLevelId, chest);
    }

    // Advance from chapter entrance landmark into station's first node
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

    const zoneEndX = cursorX + 104;
    const { biome, biomeIndex } = getBiomeForChapter(theme, stationIndex, stations.length);
    chapters.push({
      kind: 'chapter',
      id: `signpost-${station.id}`,
      station,
      stationIndex,
      x: signpostX,
      y: 54,
      zoneStartX,
      zoneEndX,
      biome,
      biomeIndex,
    });
  });

  const canvasWidth = Math.max(960, cursorX + RIGHT_END_PAD);

  // Merge consecutive chapters sharing the same biome into seamless panorama bands
  const groupedBands: Array<{
    biomeIndex: number;
    biome: BiomePanorama;
    firstChapter: ChapterSignpostItem;
    lastChapter: ChapterSignpostItem;
  }> = [];

  for (const ch of chapters) {
    const prev = groupedBands[groupedBands.length - 1];
    if (prev && prev.biomeIndex === ch.biomeIndex) {
      prev.lastChapter = ch;
    } else {
      groupedBands.push({
        biomeIndex: ch.biomeIndex,
        biome: ch.biome,
        firstChapter: ch,
        lastChapter: ch,
      });
    }
  }

  const biomeBands: BiomeBand[] = groupedBands.map((band, idx) => {
    const hasLeftNeighbor = idx > 0;
    const hasRightNeighbor = idx < groupedBands.length - 1;
    const prevBand = idx > 0 ? groupedBands[idx - 1]! : null;
    const nextBand = idx < groupedBands.length - 1 ? groupedBands[idx + 1]! : null;

    const rawStartX = prevBand
      ? Math.round((prevBand.lastChapter.zoneEndX + band.firstChapter.zoneStartX) / 2)
      : 0;
    const rawEndX = nextBand
      ? Math.round((band.lastChapter.zoneEndX + nextBand.firstChapter.zoneStartX) / 2)
      : canvasWidth;

    const renderStartX = hasLeftNeighbor ? Math.max(0, rawStartX - BIOME_FEATHER_HALF) : 0;
    const renderEndX = hasRightNeighbor
      ? Math.min(canvasWidth, rawEndX + BIOME_FEATHER_HALF)
      : canvasWidth;

    return {
      key: `biome-band-${theme.subject}-${band.biomeIndex}-${idx}`,
      biomeIndex: band.biomeIndex,
      biome: band.biome,
      rawStartX,
      rawEndX,
      renderStartX,
      renderEndX,
      hasLeftNeighbor,
      hasRightNeighbor,
    };
  });

  if (biomeBands.length === 0 && theme.biomePanoramas[0]) {
    biomeBands.push({
      key: `biome-band-${theme.subject}-fallback`,
      biomeIndex: 0,
      biome: theme.biomePanoramas[0],
      rawStartX: 0,
      rawEndX: canvasWidth,
      renderStartX: 0,
      renderEndX: canvasWidth,
      hasLeftNeighbor: false,
      hasRightNeighbor: false,
    });
  }

  return {
    canvasWidth,
    chapters,
    biomeBands,
    trailItems,
    stationAnchorX,
    levelXById,
  };
}

function buildBiomeBandMask(hasLeft: boolean, hasRight: boolean, bandWidth: number): string | undefined {
  if (!hasLeft && !hasRight) return undefined;
  const fadePx = Math.min(180, Math.max(72, Math.round(bandWidth * 0.22)));
  if (hasLeft && hasRight) {
    return `linear-gradient(to right, transparent 0px, #000000 ${fadePx}px, #000000 calc(100% - ${fadePx}px), transparent 100%)`;
  }
  if (hasRight) {
    return `linear-gradient(to right, #000000 0px, #000000 calc(100% - ${fadePx}px), transparent 100%)`;
  }
  return `linear-gradient(to right, transparent 0px, #000000 ${fadePx}px, #000000 100%)`;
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

function detectNarrowViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window.innerWidth;
  return typeof w === 'number' && w > 0 && w < NARROW_BREAKPOINT_PX;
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
  const layout = useMemo(
    () => computeHorizontalLayout(stations, theme),
    [stations, theme]
  );

  const claimedChestsSet = useMemo(
    () => new Set(state.claimedChests ?? []),
    [state.claimedChests]
  );

  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const verticalCardRefs = useRef<Record<string, HTMLElement | null>>({});
  const dragStateRef = useRef<{
    active: boolean;
    startClientX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ active: false, startClientX: 0, startScrollLeft: 0, moved: false });
  const suppressClickRef = useRef(false);
  const burstTimerRef = useRef<number | null>(null);
  const mountedSubjectRef = useRef<QuestSubjectTab | null>(null);

  const [isNarrowViewport, setIsNarrowViewport] = useState<boolean>(detectNarrowViewport);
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

  // Track responsive viewport breakpoint (< 820px renders vertical storybook chapter cards)
  useEffect(() => {
    const handleResize = () => {
      setIsNarrowViewport(detectNarrowViewport());
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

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
      if (isNarrowViewport) {
        const card = verticalCardRefs.current[recommended.stationId];
        if (card && typeof card.scrollIntoView === 'function') {
          try {
            card.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'nearest' });
          } catch (err) {
            console.warn('scrollIntoView fallback:', err);
          }
        }
        setActiveStationId(recommended.stationId);
        return;
      }
      const recX = layout.levelXById[recommended.id];
      if (typeof recX === 'number') {
        scrollToCanvasX(recX, smooth);
      }
      setActiveStationId(recommended.stationId);
    },
    [isNarrowViewport, layout.levelXById, recommended.id, recommended.stationId, scrollToCanvasX]
  );

  // Auto-center on recommended level when mounting or switching subject
  useEffect(() => {
    const isSubjectSwitch = mountedSubjectRef.current !== activeSubject;
    mountedSubjectRef.current = activeSubject;
    if (!isNarrowViewport) {
      scrollToRecommended(!isSubjectSwitch);
    }
  }, [activeSubject, recommended.id, isNarrowViewport, scrollToRecommended]);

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
    if (!isNarrowViewport) {
      syncScrollIndicators();
    }
  }, [syncScrollIndicators, activeSubject, layout.canvasWidth, isNarrowViewport]);

  // iPadOS Safari left/right 24px edge-swipe back navigation guard
  useEffect(() => {
    if (isNarrowViewport) return;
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
  }, [isNarrowViewport]);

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

  const handleViewportKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollByPage(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollByPage(1);
    }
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

  // Clicking unlocked node medallion jumps straight into level (1-tap zero friction + full test compat);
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
      onNotify?.(`${chest.title} 已开启过啦（+${chest.coins} 能量币已入账）`, 'info');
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
    onNotify?.(`能量宝箱开启！获得 +${chest.coins} 能量币`, 'gold');
  };

  const handleClosePopover = useCallback(() => {
    setPopoverState(null);
  }, []);

  const handleJumpToStation = (station: StationGroup) => {
    playTap(soundEnabled);
    if (isNarrowViewport) {
      const card = verticalCardRefs.current[station.id];
      if (card && typeof card.scrollIntoView === 'function') {
        try {
          card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch (err) {
          console.warn('scrollIntoView fallback:', err);
        }
      }
      setActiveStationId(station.id);
      return;
    }
    const anchorX = layout.stationAnchorX[station.id];
    if (typeof anchorX === 'number') {
      const viewport = scrollViewportRef.current;
      if (viewport) {
        safeScrollElementTo(viewport, Math.max(0, anchorX - 68), true);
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

  // Identify currently viewed biome zone for the top storybook indicator
  const activeBiome = useMemo(() => {
    const found = layout.chapters.find((ch) => ch.station.id === activeStationId);
    return found?.biome ?? theme.biomePanoramas[0]!;
  }, [layout.chapters, activeStationId, theme.biomePanoramas]);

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
        boxShadow: '0 14px 38px rgba(15, 23, 42, 0.12)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Inline keyframes scoped cleanly for gentle mascot bobbing, 3D landmark float, starlight stream & node pulse */}
      <style>{`
        @keyframes fairytale-pulse-halo {
          0%, 100% { box-shadow: 0 6px 0 rgba(15, 23, 42, 0.28), 0 0 0 6px ${theme.nodeActiveGlow}; }
          50% { box-shadow: 0 6px 0 rgba(15, 23, 42, 0.28), 0 0 0 14px rgba(255, 250, 224, 0.72); }
        }
        @keyframes fairytale-mascot-bob {
          0%, 100% { transform: translate(-50%, 0px); }
          50% { transform: translate(-50%, -5px); }
        }
        @keyframes fairytale-landmark-float {
          0%, 100% { transform: translate(-50%, 0px); }
          50% { transform: translate(-50%, -6px); }
        }
        @keyframes fairytale-castle-hover {
          0%, 100% { transform: translate(-50%, 0px); }
          50% { transform: translate(-50%, -4px); }
        }
        @keyframes fairytale-starlight-flow {
          0% { stroke-dashoffset: 40; }
          100% { stroke-dashoffset: 0; }
        }
        .fairytale-starlight-stream {
          animation: fairytale-starlight-flow 2.8s linear infinite;
        }
        .fairytale-landmark-float {
          animation: fairytale-landmark-float 4.2s ease-in-out infinite;
          will-change: transform;
        }
        .fairytale-castle-float {
          animation: fairytale-castle-hover 4.8s ease-in-out infinite;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .fairytale-map-node,
          .fairytale-mascot-bob-target,
          .fairytale-landmark-float,
          .fairytale-castle-float,
          .fairytale-starlight-stream {
            animation: none !important;
          }
        }
      `}</style>

      {/* Top Overlay: Realm Poetic Nameplate + Active Biome Pill + Quick Recommended Launch Capsule */}
      <div
        className="fairytale-map-overlay-bar"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '10px 14px',
          background: 'rgba(255, 253, 248, 0.86)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          borderBottom: `1px solid ${theme.accentBorder}`,
          zIndex: 6,
        }}
      >
        {/* Realm poetic title, active biome indicator & subject summary */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            minWidth: 0,
            flex: '1 1 240px',
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 13,
              background: theme.accentSoft,
              border: `1.5px solid ${theme.accentBorder}`,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.06)',
            }}
          >
            <AppIcon name={theme.icon} size={25} />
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
                data-testid="fairytale-active-biome"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '2px 9px',
                  borderRadius: 999,
                  background: theme.accentSoft,
                  border: `1px solid ${theme.accentBorder}`,
                  fontSize: '0.73em',
                  fontWeight: 800,
                  color: theme.accentDeep,
                  whiteSpace: 'nowrap',
                }}
              >
                <MapPin size={11} />
                <span>{activeBiome.zoneTitle}</span>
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
              {activeBiome.zoneSubtitle || theme.realmTagline}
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

      {/* Responsive Body: Horizontal Storybook Panorama (<>= 820px) OR Vertical Biome Chapter Cards (< 820px) */}
      {isNarrowViewport ? (
        <div
          className="fairytale-vertical-cards"
          data-testid="fairytale-vertical-cards"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            padding: '12px 10px 14px',
            background: theme.skyGradient,
          }}
        >
          {stations.map((station, stationIndex) => {
            const { biome } = getBiomeForChapter(theme, stationIndex, stations.length);
            const clearedInStation = station.levels.filter(
              (lvl) => (state.levelProgress?.[lvl.id]?.completedCount ?? 0) > 0
            ).length;
            const bossCleared = Boolean(
              station.bossLevel &&
                (state.levelProgress?.[station.bossLevel.id]?.completedCount ?? 0) > 0
            );
            const chestByAfterId = new Map<string, MilestoneChest>();
            for (const c of station.chests) {
              chestByAfterId.set(c.afterLevelId, c);
            }

            return (
              <article
                key={station.id}
                ref={(el) => {
                  verticalCardRefs.current[station.id] = el;
                }}
                style={{
                  borderRadius: 20,
                  overflow: 'hidden',
                  background: 'rgba(255, 253, 249, 0.96)',
                  border: `1.5px solid ${theme.accentBorder}`,
                  boxShadow: '0 8px 22px rgba(15, 23, 42, 0.1)',
                }}
              >
                {/* Narrow-Screen Chapter Top Fairytale Biome Banner + 3D Landmark Corner Badge */}
                <div
                  data-testid={`chapter-signpost-${station.id}`}
                  style={{
                    position: 'relative',
                    height: 124,
                    width: '100%',
                    overflow: 'hidden',
                    background: theme.skyGradient,
                  }}
                >
                  <img
                    src={biome.imagePath}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                  {/* Bottom scrim for crisp storybook legibility */}
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg, rgba(15, 23, 42, 0.12) 0%, rgba(15, 23, 42, 0.24) 45%, rgba(15, 23, 42, 0.72) 100%)',
                    }}
                  />

                  {/* Top-left Biome Pill */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '3px 10px',
                      borderRadius: 999,
                      background: 'rgba(255, 253, 247, 0.92)',
                      backdropFilter: 'blur(8px)',
                      border: `1px solid ${theme.bannerBorder}`,
                      color: theme.accentDeep,
                      fontSize: '0.73em',
                      fontWeight: 900,
                      boxShadow: '0 3px 10px rgba(15, 23, 42, 0.18)',
                    }}
                  >
                    <Flag size={11} />
                    <span>
                      第 {station.order} 章 · {biome.zoneTitle}
                    </span>
                    {bossCleared && <AppIcon name="boss-shield" size={12} />}
                  </div>

                  {/* Bottom-left Station Name & Progress */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 12,
                      right: 92,
                      bottom: 10,
                      color: '#ffffff',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.96em',
                        fontWeight: 900,
                        lineHeight: 1.25,
                        textShadow: '0 2px 6px rgba(15, 23, 42, 0.65)',
                      }}
                    >
                      {compactStationShortTitle(station)}
                    </div>
                    <div
                      style={{
                        marginTop: 2,
                        fontSize: '0.73em',
                        fontWeight: 700,
                        color: 'rgba(255, 255, 255, 0.92)',
                        textShadow: '0 1px 4px rgba(15, 23, 42, 0.65)',
                      }}
                    >
                      已通 {clearedInStation} / {station.levels.length} 关 · {biome.zoneSubtitle}
                    </div>
                  </div>

                  {/* 3D Landmark Corner Badge */}
                  <div
                    data-testid={`chapter-landmark-${station.id}`}
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      right: 10,
                      bottom: 8,
                      width: 72,
                      height: 72,
                      borderRadius: 18,
                      background: 'rgba(255, 253, 247, 0.88)',
                      backdropFilter: 'blur(8px)',
                      border: `2px solid ${theme.bannerBorder}`,
                      boxShadow: '0 6px 16px rgba(15, 23, 42, 0.28)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 4,
                    }}
                  >
                    <img
                      src={theme.landmarkImage}
                      alt=""
                      width={62}
                      height={62}
                      draggable={false}
                      style={{
                        width: 62,
                        height: 62,
                        objectFit: 'contain',
                        filter: 'drop-shadow(0 4px 6px rgba(15, 23, 42, 0.22))',
                      }}
                    />
                  </div>
                </div>

                {/* Vertical Chapter Nodes Grid */}
                <div
                  style={{
                    padding: '12px 10px 14px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(134px, 1fr))',
                    gap: 10,
                  }}
                >
                  {station.levels.map((lvl) => {
                    const progress = state.levelProgress?.[lvl.id];
                    const isCleared = (progress?.completedCount ?? 0) > 0;
                    const stars = progress?.stars ?? 0;
                    const unlocked = isLevelUnlocked(lvl.id, state);
                    const isRecommended = lvl.id === recommended.id;
                    const mistakeCount = mistakeSummaryByLevel[lvl.id]?.total ?? 0;
                    const afterChest = chestByAfterId.get(lvl.id);

                    let stateClass = 'quest-node-locked';
                    if (isRecommended) stateClass = 'quest-node-active';
                    else if (isCleared) stateClass = 'quest-node-cleared';
                    else if (unlocked) stateClass = 'quest-node-unlocked';

                    const chestClaimed = afterChest ? claimedChestsSet.has(afterChest.id) : false;
                    const chestReady =
                      Boolean(afterChest) &&
                      !chestClaimed &&
                      afterChest!.requiredLevelIds.every(
                        (id) => (state.levelProgress?.[id]?.completedCount ?? 0) > 0
                      );

                    return (
                      <React.Fragment key={lvl.id}>
                        <div
                          style={{
                            position: 'relative',
                            padding: '10px 8px',
                            borderRadius: 16,
                            background: isRecommended ? theme.accentSoft : '#ffffff',
                            border: isRecommended
                              ? `2px solid ${theme.accent}`
                              : `1px solid ${theme.accentBorder}`,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          {isRecommended && (
                            <span
                              data-testid="recommended-mascot-marker"
                              style={{
                                position: 'absolute',
                                top: -9,
                                left: '50%',
                                transform: 'translateX(-50%)',
                                padding: '1px 8px',
                                borderRadius: 999,
                                background: theme.accent,
                                color: '#ffffff',
                                fontSize: '0.64em',
                                fontWeight: 900,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              主线这里
                            </span>
                          )}
                          <div style={{ display: 'inline-flex', gap: 2 }}>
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
                          <div style={{ position: 'relative', display: 'inline-flex' }}>
                            <button
                              type="button"
                              className={`quest-node fairytale-map-node ${stateClass}`}
                              data-testid={`level-node-${lvl.id}`}
                              aria-label={`${lvl.title}${
                                isCleared ? `，已通关 ${stars} 星` : unlocked ? '，可挑战' : '，未解锁'
                              }`}
                              onClick={(event) => handleNodeCircleClick(lvl, event)}
                              style={{
                                width: 54,
                                height: 54,
                                minWidth: 52,
                                minHeight: 52,
                                borderRadius: '50%',
                                border: `3px solid ${
                                  isRecommended
                                    ? '#ffffff'
                                    : isCleared
                                      ? '#f59e0b'
                                      : unlocked
                                        ? theme.accent
                                        : '#d6cfc0'
                                }`,
                                background: isRecommended
                                  ? theme.accent
                                  : isCleared
                                    ? '#fef3c7'
                                    : unlocked
                                      ? '#ffffff'
                                      : '#ebe6db',
                                color: isRecommended
                                  ? '#ffffff'
                                  : isCleared
                                    ? '#92400e'
                                    : unlocked
                                      ? theme.accent
                                      : '#94a3b8',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 900,
                                cursor: 'pointer',
                                boxShadow: '0 4px 10px rgba(15, 23, 42, 0.14)',
                              }}
                            >
                              {!unlocked ? (
                                <Lock size={19} strokeWidth={2.3} />
                              ) : isCleared ? (
                                <span className="quest-node-num">{lvl.indexInStation}</span>
                              ) : (
                                <Play size={21} fill="currentColor" strokeWidth={2} />
                              )}
                            </button>
                            {mistakeCount > 0 && (
                              <button
                                type="button"
                                data-testid={`level-mistake-badge-${lvl.id}`}
                                aria-label={`${lvl.title} 有 ${mistakeCount} 道未清零错题，点击查看`}
                                onClick={(event) => handleNodeInfoClick(lvl, event)}
                                style={{
                                  position: 'absolute',
                                  top: -5,
                                  right: -7,
                                  minWidth: 22,
                                  height: 22,
                                  padding: '0 5px',
                                  borderRadius: 999,
                                  border: '2px solid #ffffff',
                                  background: '#ef4444',
                                  color: '#ffffff',
                                  fontSize: '0.7em',
                                  fontWeight: 900,
                                  cursor: 'pointer',
                                }}
                              >
                                {mistakeCount}
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            data-testid={`level-info-${lvl.id}`}
                            aria-label={`查看 ${lvl.title} 详情、星级规则与错题`}
                            onClick={(event) => handleNodeInfoClick(lvl, event)}
                            style={{
                              width: '100%',
                              padding: '4px 6px',
                              borderRadius: 10,
                              border: '1px solid rgba(148, 163, 184, 0.28)',
                              background: 'rgba(255, 255, 255, 0.92)',
                              color: '#0f172a',
                              fontSize: '0.74em',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            {lvl.indexInStation}. {compactNodeTitle(lvl)}
                          </button>
                        </div>

                        {afterChest && (
                          <div
                            style={{
                              padding: '10px 8px',
                              borderRadius: 16,
                              background: chestReady
                                ? 'linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%)'
                                : '#fafaf9',
                              border: `1.5px solid ${
                                chestReady ? '#f59e0b' : chestClaimed ? '#6ee7b7' : '#e2e8f0'
                              }`,
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 5,
                            }}
                          >
                            <img
                              src={theme.shrineImage}
                              alt=""
                              aria-hidden="true"
                              width={48}
                              height={48}
                              draggable={false}
                              style={{ objectFit: 'contain' }}
                            />
                            <button
                              type="button"
                              data-testid={`chest-node-${afterChest.id}`}
                              aria-label={`${afterChest.title}${
                                chestReady ? '，可领取' : chestClaimed ? '，已领取' : '，未解锁'
                              }`}
                              onClick={() =>
                                handleChestClick(afterChest, chestReady, chestClaimed)
                              }
                              style={{
                                minHeight: 34,
                                padding: '4px 10px',
                                borderRadius: 999,
                                border: `1.5px solid ${
                                  chestReady ? '#d97706' : chestClaimed ? '#10b981' : '#cbd5e1'
                                }`,
                                background: chestReady
                                  ? '#f59e0b'
                                  : chestClaimed
                                    ? '#ecfdf5'
                                    : '#ffffff',
                                color: chestReady
                                  ? '#ffffff'
                                  : chestClaimed
                                    ? '#065f46'
                                    : '#64748b',
                                fontSize: '0.72em',
                                fontWeight: 900,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <Gift size={13} />
                              <span>
                                {chestReady
                                  ? `领 +${afterChest.coins} 币`
                                  : chestClaimed
                                    ? '宝箱已开'
                                    : '奇境宝箱'}
                              </span>
                            </button>
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}

                  {/* Narrow-Screen Boss Crown Castle Stage */}
                  {station.bossLevel && (() => {
                    const boss = station.bossLevel;
                    const bossProg = state.levelProgress?.[boss.id];
                    const bossClearedFlag = (bossProg?.completedCount ?? 0) > 0;
                    const bossStars = bossProg?.stars ?? 0;
                    const bossUnlocked = isLevelUnlocked(boss.id, state);
                    const bossRec = boss.id === recommended.id;
                    const bossMistakes = mistakeSummaryByLevel[boss.id]?.total ?? 0;

                    return (
                      <div
                        style={{
                          gridColumn: '1 / -1',
                          padding: '10px 12px',
                          borderRadius: 16,
                          background:
                            'linear-gradient(135deg, rgba(245, 243, 255, 0.96) 0%, rgba(254, 243, 199, 0.92) 100%)',
                          border: `2px solid ${bossRec ? theme.accent : '#c4b5fd'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img
                            src={theme.bossCastleImage}
                            data-testid={`boss-castle-${boss.id}`}
                            alt=""
                            aria-hidden="true"
                            width={58}
                            height={58}
                            draggable={false}
                            style={{
                              objectFit: 'contain',
                              filter: 'drop-shadow(0 4px 8px rgba(91, 33, 182, 0.25))',
                              flexShrink: 0,
                            }}
                          />
                          <div>
                            <div
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: '0.86em',
                                fontWeight: 900,
                                color: '#5b21b6',
                              }}
                            >
                              <AppIcon name="boss-shield" size={14} />
                              <span>守关 Boss 皇冠城堡</span>
                              {bossMistakes > 0 && (
                                <span
                                  data-testid={`level-mistake-badge-${boss.id}`}
                                  style={{
                                    padding: '1px 7px',
                                    borderRadius: 999,
                                    background: '#dc2626',
                                    color: '#ffffff',
                                    fontSize: '0.78em',
                                    fontWeight: 900,
                                  }}
                                >
                                  {bossMistakes} 错
                                </span>
                              )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 3, marginTop: 3 }}>
                              {[1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  size={12}
                                  fill={n <= bossStars ? '#f59e0b' : 'none'}
                                  color={n <= bossStars ? '#d97706' : '#cbd5e1'}
                                />
                              ))}
                              <span style={{ fontSize: '0.72em', fontWeight: 700, color: '#64748b', marginLeft: 4 }}>
                                约 {boss.estMinutes} 分钟
                              </span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            data-testid={`level-info-${boss.id}`}
                            aria-label={`查看 ${boss.title} 详情、星级规则与错题`}
                            onClick={(event) => handleNodeInfoClick(boss, event)}
                            style={{
                              minHeight: 38,
                              padding: '6px 10px',
                              borderRadius: 12,
                              border: '1px solid #c4b5fd',
                              background: '#ffffff',
                              color: '#5b21b6',
                              fontSize: '0.76em',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            详情
                          </button>
                          <button
                            type="button"
                            className={`quest-node quest-node-boss fairytale-map-node ${
                              bossRec
                                ? 'quest-node-active'
                                : bossClearedFlag
                                  ? 'quest-node-cleared'
                                  : bossUnlocked
                                    ? 'quest-node-unlocked'
                                    : 'quest-node-locked'
                            }`}
                            data-testid={`level-node-${boss.id}`}
                            aria-label={`${boss.title}${
                              bossClearedFlag
                                ? `，已通关 ${bossStars} 星`
                                : bossUnlocked
                                  ? '，可挑战'
                                  : '，未解锁'
                            }`}
                            onClick={(event) => handleNodeCircleClick(boss, event)}
                            style={{
                              minHeight: 40,
                              padding: '7px 12px',
                              borderRadius: 12,
                              border: 'none',
                              background: bossUnlocked ? '#7c3aed' : '#cbd5e1',
                              color: '#ffffff',
                              fontSize: '0.8em',
                              fontWeight: 900,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                            }}
                          >
                            <Shield size={15} />
                            <span>{bossUnlocked ? '挑战' : '待解锁'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Main Horizontal Scrollable 470px Fairytale Storybook Panorama Viewport */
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
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              zIndex: 9,
              width: 42,
              height: 42,
              borderRadius: '50%',
              border: '2px solid rgba(255, 255, 255, 0.92)',
              background: 'rgba(255, 253, 248, 0.92)',
              backdropFilter: 'blur(8px)',
              color: theme.accentDeep,
              boxShadow: '0 6px 18px rgba(15, 23, 42, 0.24)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: scrollHints.canLeft ? 0.96 : 0.36,
              transition: 'opacity 0.16s ease',
            }}
          >
            <ChevronLeft size={22} strokeWidth={2.6} />
          </button>

          {/* Right lightweight page-scroll arrow */}
          <button
            type="button"
            data-testid="map-scroll-right"
            aria-label="向右浏览地图"
            onClick={() => scrollByPage(1)}
            style={{
              position: 'absolute',
              right: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              zIndex: 9,
              width: 42,
              height: 42,
              borderRadius: '50%',
              border: '2px solid rgba(255, 255, 255, 0.92)',
              background: 'rgba(255, 253, 248, 0.92)',
              backdropFilter: 'blur(8px)',
              color: theme.accentDeep,
              boxShadow: '0 6px 18px rgba(15, 23, 42, 0.24)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: scrollHints.canRight ? 0.96 : 0.36,
              transition: 'opacity 0.16s ease',
            }}
          >
            <ChevronRight size={22} strokeWidth={2.6} />
          </button>

          {/* Scroll Container: 36px left/right safe margin + overscrollBehaviorX: contain + keyboard scroll */}
          <div
            ref={scrollViewportRef}
            className="fairytale-map-scroller"
            data-testid="fairytale-map-scroller"
            role="region"
            tabIndex={0}
            aria-label={`${theme.realmName} 可横向滚动童话长卷，可用左右方向键或拖拽浏览`}
            onScroll={syncScrollIndicators}
            onMouseDown={handleViewportMouseDown}
            onKeyDown={handleViewportKeyDown}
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
              outline: 'none',
            }}
          >
            <div
              className="fairytale-map-canvas"
              style={{
                position: 'relative',
                width: layout.canvasWidth,
                height: CANVAS_HEIGHT,
                flexShrink: 0,
                borderRadius: 16,
                overflow: 'hidden',
                background: theme.skyGradient,
              }}
            >
              {/* Layer 0: Seamless Multi-Biome Hand-Painted Fairytale Panorama Scroll (1200x675 WebP with Feathered Mask Crossfades) */}
              <div
                data-testid="biome-panorama-layer"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  zIndex: 0,
                  overflow: 'hidden',
                }}
              >
                {layout.biomeBands.map((band, bandIdx) => {
                  const bandWidth = Math.max(320, band.renderEndX - band.renderStartX);
                  const panelCount = Math.max(1, Math.ceil(bandWidth / BIOME_PANEL_WIDTH));
                  const exactPanelW = Math.ceil(bandWidth / panelCount);
                  const maskCss = buildBiomeBandMask(
                    band.hasLeftNeighbor,
                    band.hasRightNeighbor,
                    bandWidth
                  );

                  return (
                    <div
                      key={band.key}
                      data-testid={`biome-band-${bandIdx}`}
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: band.renderStartX,
                        width: bandWidth,
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'row',
                        zIndex: bandIdx + 1,
                        maskImage: maskCss,
                        WebkitMaskImage: maskCss,
                      }}
                    >
                      {Array.from({ length: panelCount }).map((_, panelIdx) => {
                        const isMirrored = panelIdx % 2 === 1;
                        return (
                          <div
                            key={`${band.key}-p-${panelIdx}`}
                            style={{
                              width: exactPanelW,
                              height: CANVAS_HEIGHT,
                              flexShrink: 0,
                              overflow: 'hidden',
                            }}
                          >
                            <img
                              src={band.biome.imagePath}
                              alt=""
                              draggable={false}
                              decoding="async"
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                objectPosition: 'center center',
                                display: 'block',
                                transform: isMirrored ? 'scaleX(-1)' : undefined,
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  );
                })}

                {/* Soft Sunlit Mist Portal Veils at Biome Transition Seams */}
                {layout.biomeBands.slice(1).map((band) => (
                  <div
                    key={`mist-${band.key}`}
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: band.rawStartX - 88,
                      width: 176,
                      zIndex: 10,
                      background:
                        'radial-gradient(ellipse 52% 68% at 50% 48%, rgba(255, 253, 245, 0.34) 0%, rgba(255, 253, 245, 0.12) 52%, rgba(255, 253, 245, 0) 100%)',
                    }}
                  />
                ))}

                {/* Subtle Storybook Atmospheric Readability Glaze (keeps art luminous while ensuring crisp node contrast) */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 11,
                    background:
                      'linear-gradient(180deg, rgba(255, 252, 246, 0.14) 0%, rgba(255, 252, 246, 0.02) 34%, rgba(15, 23, 42, 0.06) 72%, rgba(15, 23, 42, 0.22) 100%)',
                  }}
                />
              </div>

              {/* Layer 1: Unified Same-Coordinate SVG Layer — Glowing Starlight Cobblestone Bézier Road */}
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
                  zIndex: 2,
                }}
              >
                <defs>
                  {/* Luminous Golden-Emerald / Purple-Gold Flowing Lit Path Gradient */}
                  <linearGradient
                    id={`fairytale-lit-grad-${activeSubject}`}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor="#FBBF24" />
                    <stop offset="48%" stopColor={theme.pathLitStart} />
                    <stop offset="100%" stopColor={theme.pathLitEnd} />
                  </linearGradient>

                  <linearGradient
                    id={`fairytale-beam-grad-${activeSubject}`}
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="rgba(255, 251, 235, 0.72)" />
                    <stop offset="55%" stopColor={theme.bannerBorder} stopOpacity={0.5} />
                    <stop offset="100%" stopColor="rgba(255, 251, 235, 0)" />
                  </linearGradient>
                </defs>

                {/* Subtle Golden Lantern Guide Beams Anchoring Each Chapter Signpost */}
                {layout.chapters.map((ch) => (
                  <line
                    key={`beam-${ch.id}`}
                    x1={ch.x}
                    y1={96}
                    x2={ch.x}
                    y2={CANVAS_HEIGHT - 34}
                    stroke={`url(#fairytale-beam-grad-${activeSubject})`}
                    strokeWidth={2.5}
                    strokeDasharray="6 9"
                  />
                ))}

                {/* Glowing Starlight Cobblestone Base Trail (Dark Ground Shadow + Cream Rim + Stone Core + Stepping Dots) */}
                {pathSegments.map((seg) => (
                  <g key={`base-${seg.key}`}>
                    <path
                      d={seg.d}
                      fill="none"
                      stroke="rgba(15, 23, 42, 0.3)"
                      strokeWidth={22}
                      strokeLinecap="round"
                    />
                    <path
                      d={seg.d}
                      fill="none"
                      stroke="rgba(255, 251, 240, 0.94)"
                      strokeWidth={17}
                      strokeLinecap="round"
                    />
                    <path
                      d={seg.d}
                      fill="none"
                      stroke={theme.pathBaseStroke}
                      strokeWidth={11}
                      strokeLinecap="round"
                    />
                    <path
                      d={seg.d}
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.78)"
                      strokeWidth={3.6}
                      strokeDasharray="2 13"
                      strokeLinecap="round"
                    />
                  </g>
                ))}

                {/* Real-Time Lit Starlight Progress Path (Aura + Cream-Gold Rim + Radiant Gradient + Animated Sparkle Stream) */}
                {pathSegments
                  .filter((seg) => seg.lit)
                  .map((seg) => (
                    <g key={`lit-${seg.key}`}>
                      <path
                        d={seg.d}
                        fill="none"
                        stroke={theme.pathGlow}
                        strokeWidth={26}
                        strokeLinecap="round"
                      />
                      <path
                        d={seg.d}
                        fill="none"
                        stroke="rgba(255, 249, 224, 0.96)"
                        strokeWidth={16}
                        strokeLinecap="round"
                      />
                      <path
                        d={seg.d}
                        fill="none"
                        stroke={`url(#fairytale-lit-grad-${activeSubject})`}
                        strokeWidth={10}
                        strokeLinecap="round"
                      />
                      <path
                        d={seg.d}
                        className="fairytale-starlight-stream"
                        fill="none"
                        stroke="rgba(255, 255, 255, 0.94)"
                        strokeWidth={3.2}
                        strokeDasharray="4 16"
                        strokeLinecap="round"
                      />
                    </g>
                  ))}
              </svg>

              {/* Layer 2: Chapter Entrance 3D Subject Landmarks + Storybook Scroll Biome Road Signs */}
              {layout.chapters.map((ch) => {
                const clearedInStation = ch.station.levels.filter(
                  (lvl) => (state.levelProgress?.[lvl.id]?.completedCount ?? 0) > 0
                ).length;
                const bossCleared = Boolean(
                  ch.station.bossLevel &&
                    (state.levelProgress?.[ch.station.bossLevel.id]?.completedCount ?? 0) > 0
                );

                return (
                  <React.Fragment key={ch.id}>
                    {/* Floating Transparent 3D Subject Fairytale Landmark Building */}
                    <div
                      className="fairytale-landmark-float"
                      data-testid={`chapter-landmark-${ch.station.id}`}
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: ch.x,
                        top: 112,
                        transform: 'translateX(-50%)',
                        width: 116,
                        height: 116,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        pointerEvents: 'none',
                        zIndex: 2,
                      }}
                    >
                      {/* Soft sunlight halo behind 3D landmark */}
                      <div
                        style={{
                          position: 'absolute',
                          inset: 8,
                          borderRadius: '50%',
                          background:
                            'radial-gradient(circle, rgba(255, 252, 240, 0.62) 0%, rgba(255, 252, 240, 0) 72%)',
                        }}
                      />
                      {/* Ground contact float shadow */}
                      <div
                        style={{
                          position: 'absolute',
                          bottom: 2,
                          left: '50%',
                          transform: 'translateX(-50%)',
                          width: 74,
                          height: 14,
                          borderRadius: '50%',
                          background: 'rgba(15, 23, 42, 0.24)',
                          filter: 'blur(5px)',
                        }}
                      />
                      <img
                        src={theme.landmarkImage}
                        alt=""
                        width={110}
                        height={110}
                        draggable={false}
                        decoding="async"
                        style={{
                          position: 'relative',
                          width: 110,
                          height: 110,
                          objectFit: 'contain',
                          filter: 'drop-shadow(0 8px 14px rgba(15, 23, 42, 0.28))',
                        }}
                      />
                    </div>

                    {/* Illustrated Storybook Scroll Biome Road Sign */}
                    <div
                      className="fairytale-chapter-signpost"
                      data-testid={`chapter-signpost-${ch.station.id}`}
                      style={{
                        position: 'absolute',
                        left: ch.x,
                        top: 12,
                        transform: 'translateX(-50%)',
                        width: 186,
                        padding: '7px 12px 8px',
                        borderRadius: 16,
                        background:
                          'linear-gradient(180deg, rgba(255, 253, 246, 0.96) 0%, rgba(255, 248, 234, 0.93) 100%)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        border: `2px solid ${theme.bannerBorder}`,
                        boxShadow:
                          '0 8px 20px rgba(15, 23, 42, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
                        textAlign: 'center',
                        zIndex: 4,
                        pointerEvents: 'none',
                      }}
                    >
                      {/* Decorative left & right golden scroll end-caps */}
                      <span
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: -6,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          width: 10,
                          height: 28,
                          borderRadius: 6,
                          background: `linear-gradient(180deg, #fef3c7 0%, ${theme.bannerBorder} 100%)`,
                          border: `1.5px solid ${theme.accent}`,
                          boxShadow: '0 2px 6px rgba(15, 23, 42, 0.16)',
                        }}
                      />
                      <span
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          right: -6,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          width: 10,
                          height: 28,
                          borderRadius: 6,
                          background: `linear-gradient(180deg, #fef3c7 0%, ${theme.bannerBorder} 100%)`,
                          border: `1.5px solid ${theme.accent}`,
                          boxShadow: '0 2px 6px rgba(15, 23, 42, 0.16)',
                        }}
                      />

                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          padding: '1px 8px',
                          borderRadius: 999,
                          background: theme.accentSoft,
                          border: `1px solid ${theme.accentBorder}`,
                          fontSize: '0.67em',
                          fontWeight: 900,
                          color: theme.accentDeep,
                          marginBottom: 3,
                          maxWidth: '100%',
                        }}
                      >
                        <Flag size={10} style={{ flexShrink: 0 }} />
                        <span
                          style={{
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          第 {ch.station.order} 章 · {ch.biome.zoneTitle}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '0.8em',
                          fontWeight: 900,
                          color: '#0f172a',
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
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          fontSize: '0.68em',
                          fontWeight: 800,
                          color: '#475569',
                        }}
                      >
                        <span>
                          已通 {clearedInStation} / {ch.station.levels.length} 关
                        </span>
                        {bossCleared && <AppIcon name="boss-shield" size={12} />}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}

              {/* Layer 3: Continuous Horizontal Interactive Trail — Level Medallions, Shrine Chests & Boss Crown Castles */}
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
                        zIndex: 4,
                      }}
                    >
                      {/* 3D Fairytale Crystal Treasure Shrine Backdrop */}
                      <div
                        className="fairytale-castle-float"
                        data-testid={`chest-shrine-${chest.id}`}
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: '50%',
                          top: -66,
                          transform: 'translateX(-50%)',
                          width: 90,
                          height: 90,
                          pointerEvents: 'none',
                          zIndex: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <img
                          src={theme.shrineImage}
                          alt=""
                          width={86}
                          height={86}
                          draggable={false}
                          decoding="async"
                          style={{
                            width: 86,
                            height: 86,
                            objectFit: 'contain',
                            opacity: isReady ? 1 : isClaimed ? 0.95 : 0.82,
                            filter: isReady
                              ? 'drop-shadow(0 6px 14px rgba(245, 158, 11, 0.55))'
                              : 'drop-shadow(0 6px 12px rgba(15, 23, 42, 0.28))',
                          }}
                        />
                      </div>

                      <div className="quest-chest-anchor" style={{ position: 'relative', zIndex: 2 }}>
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
                            borderRadius: 17,
                            border: `3px solid ${
                              isReady ? '#fef3c7' : isClaimed ? '#6ee7b7' : '#ffffff'
                            }`,
                            background: isReady
                              ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
                              : isClaimed
                                ? 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)'
                                : 'rgba(248, 245, 237, 0.94)',
                            color: isReady ? '#ffffff' : isClaimed ? '#047857' : '#64748b',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: isReady
                              ? '0 6px 0 #b45309, 0 10px 22px rgba(245, 158, 11, 0.45)'
                              : '0 5px 0 rgba(15, 23, 42, 0.2), 0 8px 16px rgba(15, 23, 42, 0.22)',
                          }}
                        >
                          <Gift size={23} strokeWidth={2.3} />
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
                          position: 'relative',
                          zIndex: 2,
                          marginTop: 7,
                          padding: '3px 10px',
                          borderRadius: 999,
                          background: isReady
                            ? 'rgba(254, 243, 199, 0.96)'
                            : isClaimed
                              ? 'rgba(236, 253, 245, 0.95)'
                              : 'rgba(255, 253, 248, 0.92)',
                          backdropFilter: 'blur(8px)',
                          WebkitBackdropFilter: 'blur(8px)',
                          border: `1.5px solid ${
                            isReady ? '#f59e0b' : isClaimed ? '#34d399' : 'rgba(255, 255, 255, 0.9)'
                          }`,
                          fontSize: '0.72em',
                          fontWeight: 900,
                          color: isReady ? '#92400e' : isClaimed ? '#065f46' : '#334155',
                          whiteSpace: 'nowrap',
                          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)',
                        }}
                      >
                        {isReady ? `领 +${chest.coins} 币` : isClaimed ? '宝箱已开' : '奇境圣坛'}
                      </div>
                    </div>
                  );
                }

                // Standard Lesson or Station Boss Crown Castle Node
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
                  : isBoss && unlocked
                    ? 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)'
                    : isCleared
                      ? 'linear-gradient(180deg, #fffbeb 0%, #fde68a 100%)'
                      : unlocked
                        ? '#ffffff'
                        : 'rgba(241, 237, 228, 0.94)';
                const nodeBorderColor = isRecommended
                  ? '#ffffff'
                  : isBoss
                    ? '#fde047'
                    : isCleared
                      ? '#f59e0b'
                      : unlocked
                        ? theme.accent
                        : 'rgba(255, 255, 255, 0.88)';
                const nodeColor = isRecommended
                  ? '#ffffff'
                  : isBoss && unlocked
                    ? '#ffffff'
                    : isCleared
                      ? '#92400e'
                      : unlocked
                        ? theme.accent
                        : '#64748b';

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
                      zIndex: isRecommended ? 6 : isBoss ? 5 : 4,
                    }}
                  >
                    {/* 3D Boss Crown Castle Towering Behind Every Boss Node */}
                    {isBoss && (
                      <div
                        className="fairytale-castle-float"
                        data-testid={`boss-castle-${node.id}`}
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: '50%',
                          top: -86,
                          transform: 'translateX(-50%)',
                          width: 114,
                          height: 114,
                          pointerEvents: 'none',
                          zIndex: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            inset: 8,
                            borderRadius: '50%',
                            background:
                              'radial-gradient(circle, rgba(253, 224, 71, 0.42) 0%, rgba(167, 139, 250, 0.22) 50%, rgba(167, 139, 250, 0) 75%)',
                          }}
                        />
                        <img
                          src={theme.bossCastleImage}
                          alt=""
                          width={110}
                          height={110}
                          draggable={false}
                          decoding="async"
                          style={{
                            position: 'relative',
                            width: 110,
                            height: 110,
                            objectFit: 'contain',
                            filter: 'drop-shadow(0 8px 16px rgba(76, 29, 149, 0.36))',
                          }}
                        />
                      </div>
                    )}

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
                          transform: 'translateX(-50%)',
                          marginBottom: isBoss ? 48 : 20,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          pointerEvents: 'none',
                          zIndex: 3,
                          animation: 'fairytale-mascot-bob 2.2s ease-in-out infinite',
                        }}
                      >
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: theme.accent,
                            border: '1.5px solid #ffffff',
                            color: '#ffffff',
                            fontSize: '0.67em',
                            fontWeight: 900,
                            whiteSpace: 'nowrap',
                            marginBottom: 2,
                            boxShadow: '0 4px 10px rgba(15, 23, 42, 0.28)',
                          }}
                        >
                          主线这里
                        </span>
                        <img
                          src={MASCOT_PATHS.wave}
                          width={38}
                          height={38}
                          alt=""
                          draggable={false}
                          style={{
                            borderRadius: '50%',
                            background: '#ffffff',
                            border: `2.5px solid ${theme.accent}`,
                            boxShadow: '0 5px 12px rgba(15, 23, 42, 0.28)',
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
                        position: 'relative',
                        zIndex: 2,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 2,
                        marginBottom: 5,
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: 'rgba(255, 253, 248, 0.94)',
                        backdropFilter: 'blur(6px)',
                        border: '1px solid rgba(255, 255, 255, 0.95)',
                        boxShadow: '0 3px 10px rgba(15, 23, 42, 0.2)',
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
                    <div style={{ position: 'relative', zIndex: 2, display: 'inline-flex' }}>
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
                            borderRadius: isBoss ? 22 : '50%',
                            border: `3.5px solid ${nodeBorderColor}`,
                            background: nodeBg,
                            color: nodeColor,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 900,
                            fontSize: '1.16em',
                            cursor: 'pointer',
                            boxShadow: isRecommended
                              ? undefined
                              : isBoss
                                ? '0 6px 0 #4c1d95, 0 10px 24px rgba(76, 29, 149, 0.4)'
                                : isCleared
                                  ? '0 5px 0 #d97706, 0 8px 18px rgba(15, 23, 42, 0.24)'
                                  : unlocked
                                    ? `0 5px 0 ${theme.accentBorder}, 0 8px 18px rgba(15, 23, 42, 0.24)`
                                    : '0 4px 0 #b8b09e, 0 6px 14px rgba(15, 23, 42, 0.2)',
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
                            boxShadow: '0 3px 10px rgba(239, 68, 68, 0.5)',
                          }}
                        >
                          {mistakeCount}
                        </button>
                      )}
                    </div>

                    {/* High-Contrast Frosted Glassmorphic Storybook Badge Plaque */}
                    <button
                      type="button"
                      className="fairytale-node-plaque"
                      data-testid={`level-info-${node.id}`}
                      aria-label={`查看 ${node.title} 详情、星级规则与错题`}
                      onClick={(event) => handleNodeInfoClick(node, event)}
                      style={{
                        position: 'relative',
                        zIndex: 2,
                        marginTop: 8,
                        maxWidth: 146,
                        minHeight: 38,
                        padding: '5px 10px',
                        borderRadius: 12,
                        border: isRecommended
                          ? `2px solid ${theme.accent}`
                          : isBoss
                            ? '1.5px solid #c4b5fd'
                            : '1.5px solid rgba(255, 255, 255, 0.95)',
                        background: isRecommended
                          ? 'rgba(255, 255, 255, 0.97)'
                          : isBoss
                            ? 'rgba(250, 245, 255, 0.94)'
                            : 'rgba(255, 253, 248, 0.92)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        color: '#0f172a',
                        cursor: 'pointer',
                        textAlign: 'center',
                        boxShadow:
                          '0 6px 16px rgba(15, 23, 42, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 1,
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.76em',
                          fontWeight: 900,
                          lineHeight: 1.25,
                          color: isRecommended
                            ? theme.accentDeep
                            : isBoss
                              ? '#5b21b6'
                              : '#0f172a',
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
                          fontSize: '0.66em',
                          fontWeight: 800,
                          color:
                            mistakeCount > 0
                              ? '#dc2626'
                              : isCleared && stars < 3
                                ? '#b45309'
                                : '#475569',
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
      )}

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
          background: 'rgba(255, 253, 248, 0.9)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          borderTop: `1px solid ${theme.accentBorder}`,
          zIndex: 6,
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
          {stations.map((station, stationIndex) => {
            const { biome } = getBiomeForChapter(theme, stationIndex, stations.length);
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
                title={`${station.title} · ${biome.zoneTitle}`}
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
