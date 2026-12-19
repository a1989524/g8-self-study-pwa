import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Armchair,
  ArrowLeft,
  ArrowUpDown,
  Clock,
  Coins,
  FlipHorizontal2,
  Lamp,
  LayoutGrid,
  Lock,
  Moon,
  RotateCcw,
  Shirt,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import type {
  AppStateV1,
  CabinItemDef,
  DollOutfitState,
  StarCabinState,
  V6FloorId,
  V6FloorSurfaceTheme,
  V6Placement,
} from '../../core/types';
import {
  CABIN_CATALOG,
  STARTER_CABIN_ITEM_IDS,
  type ExpandedCabinItemDef,
} from '../../data/cabinCatalog';
import { resolveV6AssetEntry } from '../../data/v6AssetManifest';
import {
  DOLL_CHARACTERS,
  getDollOutfitForCharacter,
  isDollCharacterUnlocked,
} from '../../core/dollRig';
import { isCabinDecorUnlocked } from '../../core/rewardEngine';
import {
  V6_AMBIENT_NONE_ID,
  V6_AMBIENT_TINTS,
  V6_BACKDROP_OBJECT_POSITION,
  V6_BACKDROP_THEMES,
  V6_BUNDLED_ITEM_DEFS,
  V6_FLOOR_DEFS,
  V6_FLOOR_DEF_BY_ID,
  V6_FLOOR_HORIZON_Y_PCT,
  V6_WORLD_HEIGHT,
  V6_WORLD_WIDTH,
  buildFloorResetPlacements,
  clampV6PlacementCoords,
  getV6FloorReadyPreset,
  inferV6LayerForItem,
  isV6BundledItemId,
  migrateStarCabinToV6,
  movePlacementToFloor,
  resolveV6FloorTheme,
  resolveV6ItemDef,
} from '../../core/v6HouseMigration';
import {
  computeV6DollZIndex,
  computeV6PlacementZIndex,
  computeV6ShadowFootprints,
  findBestSurfaceSlotHit,
  getV6ItemFoleyMaterial,
  getV6ParentTopWorldY,
  getV6PlacementRenderBoxPx,
  isV6ItemStackable,
  resolveV6PlacementWorldPct,
  type SurfaceSlotHitResult,
} from '../../core/v6Physics';
import {
  playElevatorChime,
  playInstantLift,
  playMaterialSettle,
  playSurfaceSnap,
  playTap,
} from '../../core/soundEngine';
import {
  ensureTodayTimeBank,
  formatCountdownMmSs,
  normalizePlayTimeRatio,
} from '../../core/timeBank';
import { PaperDollRenderer } from './PaperDollRenderer';
import '../../styles/v6-house.css';

export interface V6PanoramicHouseProps {
  state: AppStateV1;
  dateKey: string;
  onUpdateStarCabin: (updater: (prev: StarCabinState) => StarCabinState) => void;
  onToggleCabinLamp: () => void;
  onOpenShop: (tab: 'shop' | 'gacha') => void;
  onOpenWardrobe: () => void;
  onSelectDoll?: (dollId: string) => void;
  onOpenGrowthHub?: () => void;
  growthHubBadgeCount?: number;
  onExitToV5: () => void;
  onSwitchToMap?: () => void;
  isLocked?: boolean;
}

interface ActiveEntityDrag {
  kind: 'placement' | 'doll' | 'drawer-new';
  id: string;
  itemId: string;
  originFloorId: V6FloorId;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  moved: boolean;
  /** True when horizontal swipe in bottom drawer wins native scroll intent (cancels drag-out) */
  abortedToScroll: boolean;
  worldX: number;
  worldY: number;
  /** Offset from entity ground anchor to initial pointer hit (prevents tall-furniture jump!) */
  grabOffsetX: number;
  grabOffsetY: number;
  exitedDrawer: boolean;
}

interface DollFloorPos {
  dollId: string;
  floorId: V6FloorId;
  xPct: number;
  yPct: number;
}

interface ElevatorTransitionState {
  key: number;
  targetShortLabel: string;
  targetName: string;
  direction: 'up' | 'down';
}

type DrawerTab = 'furniture' | 'surfaces' | 'presets';

const DEFAULT_DOLL_POSITIONS: readonly DollFloorPos[] = [
  { dollId: 'berry', floorId: 'floor-3', xPct: 47, yPct: 84 },
  { dollId: 'dango', floorId: 'floor-3', xPct: 77, yPct: 87 },
  { dollId: 'yuzu', floorId: 'floor-2', xPct: 50, yPct: 85 },
  { dollId: 'nightcat', floorId: 'floor-4', xPct: 52, yPct: 86 },
];

const ELEVATOR_FLOOR_BUTTON_ORDER: readonly V6FloorId[] = [
  'floor-1',
  'floor-2',
  'floor-3',
  'floor-4',
];

const DRAG_THRESHOLD_PX = 5;
const DRAWER_UPWARD_PULL_PX = 10;

/** Strip any drop-shadow() from expanded color-swatch visualFilter so floor sprites stay 100% shadow-free. */
function sanitizeVisualFilter(rawFilter?: string): string | undefined {
  if (!rawFilter) return undefined;
  const cleaned = rawFilter.replace(/drop-shadow\([^)]*\)/gi, '').trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

function isPetPlacement(def: CabinItemDef | undefined, itemId: string): boolean {
  if (!def) return itemId.startsWith('pet-');
  return (
    def.category === 'pet' ||
    def.slot === 'pet' ||
    def.roomZone === 'pet' ||
    def.interactionKind === 'pet_play' ||
    itemId.startsWith('pet-')
  );
}

export const V6PanoramicHouse: React.FC<V6PanoramicHouseProps> = ({
  state,
  dateKey,
  onUpdateStarCabin,
  onToggleCabinLamp,
  onOpenShop,
  onOpenWardrobe,
  onSelectDoll,
  onOpenGrowthHub,
  growthHubBadgeCount = 0,
  onExitToV5,
  onSwitchToMap,
  isLocked = false,
}) => {
  const soundEnabled = state.settings.soundEnabled;
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  // Enforce parent daily-level decor/shop unlock gate (zero bypass!)
  const unlockInfo = isCabinDecorUnlocked(state, dateKey);
  const canEditHouse = !isLocked && unlockInfo.unlocked;

  // Idempotent V5 -> V6 migration (explicitly allows legitimate empty `v6Placements: []`)
  useEffect(() => {
    const cabin = state.starCabin;
    if (
      !cabin ||
      !Array.isArray(cabin.v6Placements) ||
      !Array.isArray(cabin.legacyPlacementsV5Backup)
    ) {
      onUpdateStarCabin((prev) => migrateStarCabinToV6(prev));
    }
  }, [state.starCabin, onUpdateStarCabin]);

  const activeFloorId: V6FloorId = state.starCabin?.v6ActiveFloorId ?? 'floor-3';
  const floorDef = V6_FLOOR_DEF_BY_ID[activeFloorId] ?? V6_FLOOR_DEF_BY_ID['floor-3'];
  const resolvedTheme = useMemo(
    () => resolveV6FloorTheme(state.starCabin?.v6FloorThemes?.[activeFloorId], activeFloorId),
    [state.starCabin?.v6FloorThemes, activeFloorId]
  );
  const isNight = !(state.starCabin?.lampOn ?? true);

  const [stageScale, setStageScale] = useState<number>(1);
  const [activeZoneIdx, setActiveZoneIdx] = useState<number>(0);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('furniture');
  const [overviewOpen, setOverviewOpen] = useState<boolean>(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDollId, setSelectedDollId] = useState<string | null>(null);
  const [justSettledId, setJustSettledId] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [elevatorTransition, setElevatorTransition] = useState<ElevatorTransitionState | null>(
    null
  );
  const [dollPositions, setDollPositions] = useState<DollFloorPos[]>(() =>
    DEFAULT_DOLL_POSITIONS.map((d) => ({ ...d }))
  );
  const [dragState, setDragState] = useState<ActiveEntityDrag | null>(null);
  const dragStateRef = useRef<ActiveEntityDrag | null>(null);
  dragStateRef.current = dragState;
  const detachDragListenersRef = useRef<(() => void) | null>(null);

  const [hoveredSlotHit, setHoveredSlotHit] = useState<SurfaceSlotHitResult | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
  }, []);

  const endDragSession = useCallback(() => {
    detachDragListenersRef.current?.();
    detachDragListenersRef.current = null;
    dragStateRef.current = null;
    setDragState(null);
    setHoveredSlotHit(null);
  }, []);

  useEffect(() => {
    if (!canEditHouse) {
      endDragSession();
      setDrawerOpen(false);
      setSelectedId(null);
      setSelectedDollId(null);
    }
  }, [canEditHouse, endDragSession]);

  useEffect(() => {
    if (isLocked) {
      endDragSession();
      setOverviewOpen(false);
      setDrawerOpen(false);
      setSelectedId(null);
      setSelectedDollId(null);
    }
  }, [isLocked, endDragSession]);

  useEffect(() => {
    endDragSession();
  }, [activeFloorId, endDragSession]);

  useEffect(() => {
    if (!toastText) return;
    const timer = window.setTimeout(() => setToastText(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toastText]);

  useEffect(() => {
    if (!justSettledId) return;
    const timer = window.setTimeout(() => setJustSettledId(null), 200);
    return () => window.clearTimeout(timer);
  }, [justSettledId]);

  useEffect(() => {
    if (!elevatorTransition) return;
    const timer = window.setTimeout(() => setElevatorTransition(null), 460);
    return () => window.clearTimeout(timer);
  }, [elevatorTransition]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const updateScale = () => {
      const h = el.clientHeight || window.innerHeight || V6_WORLD_HEIGHT;
      setStageScale(Math.max(0.55, h / V6_WORLD_HEIGHT));
    };
    updateScale();
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(updateScale);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  // All persisted placements across all 4 floors (respecting legitimate empty array `[]`!)
  const allPlacements = useMemo(() => {
    if (state.starCabin?.v6Placements !== undefined) {
      return state.starCabin.v6Placements;
    }
    return getV6FloorReadyPreset(activeFloorId);
  }, [state.starCabin?.v6Placements, activeFloorId]);

  const floorPlacements = useMemo(
    () => allPlacements.filter((p) => p.floorId === activeFloorId),
    [allPlacements, activeFloorId]
  );

  const floorPlacementsRef = useRef(floorPlacements);
  floorPlacementsRef.current = floorPlacements;

  const placementById = useMemo(() => {
    const map: Record<string, V6Placement> = {};
    for (const p of floorPlacements) {
      map[p.instanceId] = p;
    }
    return map;
  }, [floorPlacements]);

  const placementByIdRef = useRef(placementById);
  placementByIdRef.current = placementById;

  const unlockedDolls = useMemo(() => {
    const owned = state.starCabin?.ownedItemIds ?? [];
    return dollPositions.filter((dp) => isDollCharacterUnlocked(dp.dollId, owned));
  }, [dollPositions, state.starCabin?.ownedItemIds]);

  const visibleDolls = useMemo(
    () => unlockedDolls.filter((dp) => dp.floorId === activeFloorId),
    [unlockedDolls, activeFloorId]
  );

  const drawerItems = useMemo(() => {
    const ownedSet = new Set<string>([
      ...STARTER_CABIN_ITEM_IDS,
      ...(state.starCabin?.ownedItemIds ?? []),
    ]);
    const sortPriorityIds = [
      'win-observatory',
      'win-garden',
      'win-moon',
      'win-sunny',
      'lamp-planet',
      'lamp-mushroom',
      'crystal-orrery',
      'desk-nebula',
      'desk-oak',
      'vanity-berry',
      'bed-devil-lace',
      'bed-cream',
      'wardrobe-starry',
      'table-dessert',
      'rug-daisy',
      'rug-galaxy',
      'wall-shelf',
      'plant-monstera',
      'pet-cat',
      'pet-batcat',
      'pet-bunny',
      'fireplace-cozy',
    ];
    const combinedCatalog: CabinItemDef[] = [...V6_BUNDLED_ITEM_DEFS, ...CABIN_CATALOG];
    const seen = new Set<string>();
    const items = combinedCatalog.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      const isOwnedOrBundled = isV6BundledItemId(item.id) || ownedSet.has(item.id);
      return (
        isOwnedOrBundled &&
        item.slot !== 'room' &&
        item.category !== 'outfit' &&
        Boolean(resolveV6AssetEntry(item.assetPath))
      );
    });
    return items.sort((a, b) => {
      const aPri = sortPriorityIds.indexOf(a.id);
      const bPri = sortPriorityIds.indexOf(b.id);
      if (aPri !== -1 && bPri !== -1) return aPri - bPri;
      if (aPri !== -1) return -1;
      if (bPri !== -1) return 1;
      return a.name.localeCompare(b.name, 'zh');
    });
  }, [state.starCabin?.ownedItemIds]);

  const stageScaleRef = useRef(stageScale);
  stageScaleRef.current = stageScale;

  const clientToWorld = useCallback(
    (clientX: number, clientY: number): { worldX: number; worldY: number } => {
      const scroller = scrollerRef.current;
      const scale = stageScaleRef.current;
      if (!scroller) return { worldX: 500, worldY: 500 };
      const rect = scroller.getBoundingClientRect();
      const scrollLeft = scroller.scrollLeft;
      const worldX = (clientX - rect.left + scrollLeft) / scale;
      const worldY = (clientY - rect.top) / scale;
      return { worldX, worldY };
    },
    []
  );

  const handleScrollerScroll = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const centerWorldX = (scroller.scrollLeft + scroller.clientWidth / 2) / stageScaleRef.current;
    const centerPct = (centerWorldX / V6_WORLD_WIDTH) * 100;
    const idx = centerPct < 50 ? 0 : 1;
    setActiveZoneIdx(idx);
  }, []);

  const jumpToZone = useCallback(
    (zoneIdx: number) => {
      const scroller = scrollerRef.current;
      const anchor = floorDef.anchors[zoneIdx] ?? floorDef.anchors[0];
      if (!scroller || !anchor) return;
      playTap(soundEnabled);
      const targetCenterWorldX = (anchor.centerXPct / 100) * V6_WORLD_WIDTH;
      const targetScroll = Math.max(
        0,
        targetCenterWorldX * stageScaleRef.current - scroller.clientWidth / 2
      );
      if (typeof scroller.scrollTo === 'function') {
        scroller.scrollTo({ left: targetScroll, behavior: 'smooth' });
      } else {
        scroller.scrollLeft = targetScroll;
      }
      setActiveZoneIdx(zoneIdx);
    },
    [floorDef.anchors, soundEnabled]
  );

  const switchToFloor = useCallback(
    (targetFloorId: V6FloorId, customToast?: string) => {
      if (isLocked) return;
      endDragSession();
      const targetDef = V6_FLOOR_DEF_BY_ID[targetFloorId];
      if (!targetDef) return;
      setOverviewOpen(false);
      setSelectedId(null);
      setSelectedDollId(null);

      if (targetFloorId === activeFloorId) {
        if (customToast) showToast(customToast);
        return;
      }

      const direction: 'up' | 'down' =
        targetDef.floorNumber > floorDef.floorNumber ? 'up' : 'down';
      playElevatorChime(soundEnabled, direction);
      setElevatorTransition({
        key: Date.now(),
        targetShortLabel: targetDef.shortLabel,
        targetName: targetDef.name,
        direction,
      });

      onUpdateStarCabin((prev) => {
        const migrated = migrateStarCabinToV6(prev);
        return {
          ...migrated,
          v6ActiveFloorId: targetFloorId,
        };
      });

      setActiveZoneIdx(0);
      const scroller = scrollerRef.current;
      if (scroller) {
        if (typeof scroller.scrollTo === 'function') {
          scroller.scrollTo({ left: 0, behavior: 'auto' });
        } else {
          scroller.scrollLeft = 0;
        }
      }

      showToast(customToast ?? `星月电梯抵达 ${targetDef.shortLabel} · ${targetDef.name}`);
    },
    [
      isLocked,
      endDragSession,
      activeFloorId,
      floorDef.floorNumber,
      soundEnabled,
      onUpdateStarCabin,
      showToast,
    ]
  );

  const handleSendDollToFloor = useCallback(
    (dollId: string, targetFloorId: V6FloorId) => {
      if (isLocked || targetFloorId === activeFloorId) return;
      const targetDef = V6_FLOOR_DEF_BY_ID[targetFloorId];
      const charDef = DOLL_CHARACTERS.find((d) => d.id === dollId);
      setDollPositions((prev) =>
        prev.map((d) =>
          d.dollId === dollId ? { ...d, floorId: targetFloorId, xPct: 48, yPct: 85 } : d
        )
      );
      switchToFloor(
        targetFloorId,
        `已带「${charDef?.name ?? '小伙伴'}」坐电梯来到 ${targetDef.shortLabel} · ${targetDef.name}！`
      );
    },
    [isLocked, activeFloorId, switchToFloor]
  );

  const handleSendPlacementToFloor = useCallback(
    (placement: V6Placement, targetFloorId: V6FloorId) => {
      if (!canEditHouse || targetFloorId === activeFloorId) return;
      endDragSession();
      const targetDef = V6_FLOOR_DEF_BY_ID[targetFloorId];
      if (!targetDef) return;
      const def = resolveV6ItemDef(placement.itemId);
      const direction: 'up' | 'down' =
        targetDef.floorNumber > floorDef.floorNumber ? 'up' : 'down';

      const previewMoved = movePlacementToFloor(allPlacements, placement.instanceId, targetFloorId);
      const landed = previewMoved.find((p) => p.instanceId === placement.instanceId);
      const landingXPct = landed?.xPct ?? 28;

      playElevatorChime(soundEnabled, direction);
      setElevatorTransition({
        key: Date.now(),
        targetShortLabel: targetDef.shortLabel,
        targetName: targetDef.name,
        direction,
      });

      onUpdateStarCabin((prev) => {
        const migrated = migrateStarCabinToV6(prev);
        const moved = movePlacementToFloor(
          migrated.v6Placements ?? [],
          placement.instanceId,
          targetFloorId
        );
        return {
          ...migrated,
          v6Placements: moved,
          v6ActiveFloorId: targetFloorId,
        };
      });

      setOverviewOpen(false);
      setSelectedId(null);
      setSelectedDollId(null);
      setActiveZoneIdx(landingXPct < 50 ? 0 : 1);
      const scroller = scrollerRef.current;
      if (scroller) {
        const targetScroll = Math.max(
          0,
          (landingXPct / 100) * V6_WORLD_WIDTH * stageScaleRef.current - scroller.clientWidth / 2
        );
        if (typeof scroller.scrollTo === 'function') {
          scroller.scrollTo({ left: targetScroll, behavior: 'auto' });
        } else {
          scroller.scrollLeft = targetScroll;
        }
      }
      showToast(`已带「${def?.name ?? '萌宠'}」坐电梯来到 ${targetDef.shortLabel} · ${targetDef.name}！`);
    },
    [
      canEditHouse,
      activeFloorId,
      endDragSession,
      allPlacements,
      floorDef.floorNumber,
      soundEnabled,
      onUpdateStarCabin,
      showToast,
    ]
  );

  const commitFloorPlacements = useCallback(
    (updater: (prevFloor: V6Placement[]) => V6Placement[]) => {
      onUpdateStarCabin((prev) => {
        const migrated = migrateStarCabinToV6(prev);
        const existingAll = migrated.v6Placements ?? [];
        const otherFloors = existingAll.filter((p) => p.floorId !== activeFloorId);
        const currentFloor = existingAll.filter((p) => p.floorId === activeFloorId);
        return {
          ...migrated,
          v6Placements: [...otherFloors, ...updater(currentFloor)],
        };
      });
    },
    [onUpdateStarCabin, activeFloorId]
  );

  const updateFloorTheme = useCallback(
    (patch: Partial<V6FloorSurfaceTheme>) => {
      if (!canEditHouse) return;
      playTap(soundEnabled);
      onUpdateStarCabin((prev) => {
        const migrated = migrateStarCabinToV6(prev);
        const prevTheme = migrated.v6FloorThemes?.[activeFloorId] ?? floorDef.defaultTheme;
        return {
          ...migrated,
          v6FloorThemes: {
            ...(migrated.v6FloorThemes ?? {}),
            [activeFloorId]: { ...prevTheme, ...patch },
          },
        };
      });
    },
    [canEditHouse, onUpdateStarCabin, activeFloorId, floorDef.defaultTheme, soundEnabled]
  );

  const dragCallbacksRef = useRef({
    soundEnabled,
    activeFloorId,
    isLocked,
    canEditHouse,
    commitFloorPlacements,
    onSelectDoll,
    showToast,
  });
  dragCallbacksRef.current = {
    soundEnabled,
    activeFloorId,
    isLocked,
    canEditHouse,
    commitFloorPlacements,
    onSelectDoll,
    showToast,
  };

  useEffect(() => {
    return () => {
      detachDragListenersRef.current?.();
      detachDragListenersRef.current = null;
    };
  }, []);

  // Synchronously bind window pointer listeners the instant a pointerdown starts so rapid taps never drop
  const beginDragSession = useCallback(
    (nextDrag: ActiveEntityDrag) => {
      detachDragListenersRef.current?.();
      dragStateRef.current = nextDrag;
      setDragState(nextDrag);

      const handleMove = (e: PointerEvent) => {
        const cur = dragStateRef.current;
        if (!cur || e.pointerId !== cur.pointerId || cur.abortedToScroll) return;
        const {
          isLocked: lockedNow,
          canEditHouse: editableNow,
          activeFloorId: floorNow,
        } = dragCallbacksRef.current;
        if (
          lockedNow ||
          cur.originFloorId !== floorNow ||
          (cur.kind !== 'doll' && !editableNow)
        ) {
          endDragSession();
          return;
        }

        const dx = e.clientX - cur.startClientX;
        const dy = e.clientY - cur.startClientY;
        const dist = Math.hypot(dx, dy);

        // Directional intent arbitration for bottom drawer cards:
        // horizontal swipe -> yield to native `.v6-drawer-strip` scrolling; upward pull -> lift into room!
        if (cur.kind === 'drawer-new' && !cur.moved) {
          if (Math.abs(dx) >= 8 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            endDragSession();
            return;
          }
          if (dy > -DRAWER_UPWARD_PULL_PX || Math.abs(dy) <= Math.abs(dx)) {
            return;
          }
        }

        const moved = cur.moved || dist >= DRAG_THRESHOLD_PX;
        if (!moved) return;

        if (!cur.moved) {
          playInstantLift(dragCallbacksRef.current.soundEnabled);
          setSelectedId(null);
          setSelectedDollId(null);
        }

        const rawPointer = clientToWorld(e.clientX, e.clientY);
        const worldX = rawPointer.worldX - cur.grabOffsetX;
        const worldY = rawPointer.worldY - cur.grabOffsetY;

        const scroller = scrollerRef.current;
        if (scroller) {
          const rect = scroller.getBoundingClientRect();
          if (e.clientX < rect.left + 54) {
            scroller.scrollLeft = Math.max(0, scroller.scrollLeft - 14);
          } else if (e.clientX > rect.right - 54) {
            scroller.scrollLeft += 14;
          }
        }

        const exitedDrawer =
          cur.exitedDrawer || e.clientY < (window.innerHeight || V6_WORLD_HEIGHT) - 210;

        if (cur.kind !== 'doll' && isV6ItemStackable(cur.itemId)) {
          const hit = findBestSurfaceSlotHit(
            cur.itemId,
            worldX,
            worldY,
            floorPlacementsRef.current,
            cur.kind === 'placement' ? cur.id : undefined
          );
          setHoveredSlotHit(hit);
        } else {
          setHoveredSlotHit(null);
        }

        const updated: ActiveEntityDrag = {
          ...cur,
          moved: true,
          worldX,
          worldY,
          exitedDrawer,
        };
        dragStateRef.current = updated;
        setDragState(updated);
      };

      const handleUp = (e: PointerEvent) => {
        const cur = dragStateRef.current;
        if (!cur || e.pointerId !== cur.pointerId) return;

        const {
          soundEnabled: sfx,
          activeFloorId: floorIdNow,
          isLocked: lockedNow,
          canEditHouse: editableNow,
          commitFloorPlacements: commitFloor,
          onSelectDoll: notifySelectDoll,
          showToast: toast,
        } = dragCallbacksRef.current;

        if (
          lockedNow ||
          cur.originFloorId !== floorIdNow ||
          (cur.kind !== 'doll' && !editableNow)
        ) {
          endDragSession();
          return;
        }

        const rawPointer = clientToWorld(e.clientX, e.clientY);
        const finalWorldX = cur.moved ? rawPointer.worldX - cur.grabOffsetX : cur.worldX;
        const finalWorldY = cur.moved ? rawPointer.worldY - cur.grabOffsetY : cur.worldY;
        const finalExitedDrawer =
          cur.exitedDrawer || e.clientY < (window.innerHeight || V6_WORLD_HEIGHT) - 210;

        if (!cur.moved) {
          if (cur.kind === 'placement') {
            playTap(sfx);
            setSelectedDollId(null);
            setSelectedId((prev) => (prev === cur.id ? null : cur.id));
          } else if (cur.kind === 'doll') {
            playTap(sfx);
            notifySelectDoll?.(cur.id);
            setSelectedId(null);
            setSelectedDollId((prev) => (prev === cur.id ? null : cur.id));
          } else if (cur.kind === 'drawer-new') {
            const scroller = scrollerRef.current;
            const centerWX = scroller
              ? (scroller.scrollLeft + scroller.clientWidth / 2) / stageScaleRef.current
              : V6_WORLD_WIDTH / 2;
            const layer = inferV6LayerForItem(cur.itemId);
            const defaultY =
              layer === 'wall' ? 42 : layer === 'ceiling' ? 6 : layer === 'rug' ? 88 : 82;
            const clamped = clampV6PlacementCoords(
              layer,
              (centerWX / V6_WORLD_WIDTH) * 100,
              defaultY
            );
            const newInst: V6Placement = {
              instanceId: cur.id,
              itemId: cur.itemId,
              floorId: floorIdNow,
              xPct: clamped.xPct,
              yPct: clamped.yPct,
              layer,
              scale: 1.0,
            };
            commitFloor((prev) => [...prev, newInst]);
            setJustSettledId(newInst.instanceId);
            playMaterialSettle(sfx, getV6ItemFoleyMaterial(cur.itemId), 'wood');
            const def = resolveV6ItemDef(cur.itemId);
            toast(`已将「${def?.name ?? '新摆件'}」稳稳放进当前视野！`);
          }
          endDragSession();
          return;
        }

        const rawXPct = (finalWorldX / V6_WORLD_WIDTH) * 100;
        const rawYPct = (finalWorldY / V6_WORLD_HEIGHT) * 100;

        if (cur.kind === 'doll') {
          const clamped = clampV6PlacementCoords('floor', rawXPct, rawYPct);
          setDollPositions((prev) =>
            prev.map((d) =>
              d.dollId === cur.id ? { ...d, xPct: clamped.xPct, yPct: clamped.yPct } : d
            )
          );
          playMaterialSettle(sfx, 'plush', 'wood');

          const nearItem = floorPlacementsRef.current.find((p) => {
            const pos = resolveV6PlacementWorldPct(p, placementByIdRef.current);
            return Math.abs(pos.xPct - clamped.xPct) < 6 && Math.abs(pos.yPct - clamped.yPct) < 16;
          });
          if (nearItem) {
            const def = resolveV6ItemDef(nearItem.itemId);
            if (def?.interactionKind === 'dressup') {
              toast('站在魔镜前啦！点击右下紫色换装钮即可自由混搭 12 槽穿搭');
            } else if (def?.interactionKind === 'sleep') {
              toast('软绵绵的蕾丝大床，学习累了来小憩一会儿吧');
            } else if (def?.interactionKind === 'study') {
              toast('坐到星光书桌前，摆上台灯和星轨仪最有仪式感啦');
            }
          }
        } else {
          const hit = isV6ItemStackable(cur.itemId)
            ? findBestSurfaceSlotHit(
                cur.itemId,
                finalWorldX,
                finalWorldY,
                floorPlacementsRef.current,
                cur.kind === 'placement' ? cur.id : undefined
              )
            : null;

          if (hit) {
            const nextPlacement: V6Placement = {
              instanceId: cur.id,
              itemId: cur.itemId,
              floorId: floorIdNow,
              xPct: hit.snapXPct,
              yPct: hit.snapYPct,
              layer: 'surface',
              scale: 0.78,
              parentInstanceId: hit.parentInstanceId,
              surfaceSlotId: hit.slot.id,
              surfaceU: hit.surfaceU,
            };
            commitFloor((prev) => {
              const exists = prev.some((p) => p.instanceId === cur.id);
              return exists
                ? prev.map((p) => (p.instanceId === cur.id ? { ...p, ...nextPlacement } : p))
                : [...prev, nextPlacement];
            });
            setJustSettledId(cur.id);
            playSurfaceSnap(sfx);
            playMaterialSettle(
              sfx,
              getV6ItemFoleyMaterial(cur.itemId),
              hit.slot.surfaceMaterial
            );
            toast(`已稳稳吸附到「${hit.slot.label}」（拖动底座会联动移动）`);
          } else {
            if (cur.kind === 'drawer-new' && !finalExitedDrawer) {
              endDragSession();
              return;
            }
            const baseLayer = inferV6LayerForItem(cur.itemId);
            const clamped = clampV6PlacementCoords(baseLayer, rawXPct, rawYPct);
            commitFloor((prev) => {
              const exists = prev.some((p) => p.instanceId === cur.id);
              const updated: V6Placement = {
                instanceId: cur.id,
                itemId: cur.itemId,
                floorId: floorIdNow,
                xPct: clamped.xPct,
                yPct: clamped.yPct,
                layer: baseLayer,
                scale: 1.0,
              };
              if (!exists) {
                return [...prev, updated];
              }
              return prev.map((p) => {
                if (p.instanceId === cur.id) {
                  return {
                    ...p,
                    xPct: clamped.xPct,
                    yPct: clamped.yPct,
                    layer: baseLayer,
                    scale: p.layer === 'surface' ? 1.0 : p.scale,
                    parentInstanceId: undefined,
                    surfaceSlotId: undefined,
                    surfaceU: undefined,
                  };
                }
                return p;
              });
            });
            setJustSettledId(cur.id);
            playMaterialSettle(sfx, getV6ItemFoleyMaterial(cur.itemId), 'wood');
          }
        }

        endDragSession();
      };

      const handleCancel = (e: PointerEvent) => {
        const cur = dragStateRef.current;
        if (!cur || e.pointerId !== cur.pointerId) return;
        endDragSession();
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
      window.addEventListener('pointercancel', handleCancel);
      detachDragListenersRef.current = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        window.removeEventListener('pointercancel', handleCancel);
      };
    },
    [clientToWorld, endDragSession]
  );

  // Start dragging an existing placed item (records grabOffset so tall items NEVER jump to fingertip)
  const handleEntityPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>, placement: V6Placement) => {
      if (!canEditHouse) {
        if (!unlockInfo.unlocked) {
          showToast(`今天再通 ${unlockInfo.remainingLevels} 关就能解锁自由装修啦！`);
        }
        return;
      }
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.stopPropagation();
      const resolved = resolveV6PlacementWorldPct(placement, placementByIdRef.current);
      const originWorldX = (resolved.xPct / 100) * V6_WORLD_WIDTH;
      const originWorldY = (resolved.yPct / 100) * V6_WORLD_HEIGHT;
      const pointerWorld = clientToWorld(e.clientX, e.clientY);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // jsdom / synthetic pointer events may not support capture
      }
      beginDragSession({
        kind: 'placement',
        id: placement.instanceId,
        itemId: placement.itemId,
        originFloorId: activeFloorId,
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        moved: false,
        abortedToScroll: false,
        worldX: originWorldX,
        worldY: originWorldY,
        grabOffsetX: pointerWorld.worldX - originWorldX,
        grabOffsetY: pointerWorld.worldY - originWorldY,
        exitedDrawer: true,
      });
    },
    [
      canEditHouse,
      activeFloorId,
      unlockInfo.unlocked,
      unlockInfo.remainingLevels,
      clientToWorld,
      showToast,
      beginDragSession,
    ]
  );

  // Start dragging a 3D character doll (with grabOffset compensation)
  const handleDollPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>, doll: DollFloorPos) => {
      if (isLocked) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.stopPropagation();
      const originWorldX = (doll.xPct / 100) * V6_WORLD_WIDTH;
      const originWorldY = (doll.yPct / 100) * V6_WORLD_HEIGHT;
      const pointerWorld = clientToWorld(e.clientX, e.clientY);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore in jsdom
      }
      beginDragSession({
        kind: 'doll',
        id: doll.dollId,
        itemId: doll.dollId,
        originFloorId: activeFloorId,
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        moved: false,
        abortedToScroll: false,
        worldX: originWorldX,
        worldY: originWorldY,
        grabOffsetX: pointerWorld.worldX - originWorldX,
        grabOffsetY: pointerWorld.worldY - originWorldY,
        exitedDrawer: true,
      });
    },
    [isLocked, activeFloorId, clientToWorld, beginDragSession]
  );

  // Drawer card pointerdown: do NOT capture immediately so horizontal swipe scrolls `.v6-drawer-strip` natively!
  const handleDrawerItemPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>, itemId: string) => {
      if (!canEditHouse) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.stopPropagation();
      const { worldX, worldY } = clientToWorld(e.clientX, e.clientY);
      beginDragSession({
        kind: 'drawer-new',
        id: `v6-new-${itemId}-${Date.now()}`,
        itemId,
        originFloorId: activeFloorId,
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        moved: false,
        abortedToScroll: false,
        worldX,
        worldY,
        grabOffsetX: 0,
        grabOffsetY: 0,
        exitedDrawer: false,
      });
    },
    [canEditHouse, activeFloorId, clientToWorld, beginDragSession]
  );

  // Build live visual placements (reflecting active drag position & real-time parent-child lockstep!)
  const livePlacementById = useMemo(() => {
    const map: Record<string, V6Placement> = {};
    for (const p of floorPlacements) {
      if (
        dragState &&
        dragState.moved &&
        dragState.kind === 'placement' &&
        dragState.id === p.instanceId
      ) {
        const nextLayer = p.layer === 'surface' ? 'floor' : p.layer;
        map[p.instanceId] = {
          ...p,
          xPct: (dragState.worldX / V6_WORLD_WIDTH) * 100,
          yPct: (dragState.worldY / V6_WORLD_HEIGHT) * 100,
          parentInstanceId: undefined,
          surfaceSlotId: undefined,
          layer: nextLayer,
        };
      } else {
        map[p.instanceId] = p;
      }
    }
    return map;
  }, [floorPlacements, dragState]);

  const timeBank = ensureTodayTimeBank(state.playTimeBank, dateKey);
  const earnRatio = normalizePlayTimeRatio(state.settings.playTimeEarnRatio);
  const timeBankLabel =
    earnRatio === 0 ? '畅玩模式' : formatCountdownMmSs(timeBank.remainingPlaySec);

  const litLampPositions = useMemo(() => {
    if (!isNight) return [];
    return floorPlacements
      .filter((p) => {
        const def = resolveV6ItemDef(p.itemId);
        return def?.interactionKind === 'lamp' || def?.slot === 'lamp';
      })
      .map((p) => ({
        id: p.instanceId,
        ...resolveV6PlacementWorldPct(livePlacementById[p.instanceId] ?? p, livePlacementById),
      }));
  }, [isNight, floorPlacements, livePlacementById]);

  const hoveredSlotBox = useMemo(() => {
    if (!hoveredSlotHit) return null;
    const parent = livePlacementById[hoveredSlotHit.parentInstanceId];
    if (!parent) return null;
    const parentDef = resolveV6ItemDef(parent.itemId);
    const parentManifest = parentDef ? resolveV6AssetEntry(parentDef.assetPath) : undefined;
    const box = getV6PlacementRenderBoxPx(parent, parentDef, parentManifest);
    const parentCenterX = (parent.xPct / 100) * V6_WORLD_WIDTH;
    const parentLeft = parentCenterX - box.widthPx / 2;
    const parentTop = getV6ParentTopWorldY(parent, box, V6_WORLD_HEIGHT);
    const left = parentLeft + hoveredSlotHit.slot.uMin * box.widthPx;
    const width = (hoveredSlotHit.slot.uMax - hoveredSlotHit.slot.uMin) * box.widthPx;
    const top = parentTop + hoveredSlotHit.slot.topYPct * box.heightPx - 8;
    return { left, top, width, label: hoveredSlotHit.slot.label };
  }, [hoveredSlotHit, livePlacementById]);

  // Hoisted top-level popover anchor for currently selected placement (never trapped behind foreground!)
  const selectedPopoverData = useMemo(() => {
    if (!selectedId || (dragState && dragState.moved)) return null;
    const live = livePlacementById[selectedId];
    if (!live) return null;
    const def = resolveV6ItemDef(live.itemId);
    if (!def) return null;
    const manifest = resolveV6AssetEntry(def.assetPath);
    const box = getV6PlacementRenderBoxPx(live, def, manifest);
    const pos = resolveV6PlacementWorldPct(live, livePlacementById);
    const topPx =
      live.layer === 'ceiling'
        ? Math.max(78, (pos.yPct / 100) * V6_WORLD_HEIGHT + box.heightPx + 54)
        : Math.max(84, (pos.yPct / 100) * V6_WORLD_HEIGHT - box.heightPx - 10);
    return {
      placement: live,
      def,
      isPet: isPetPlacement(def, live.itemId),
      leftPct: Math.max(12, Math.min(88, pos.xPct)),
      topPx,
    };
  }, [selectedId, dragState, livePlacementById]);

  // Hoisted top-level popover anchor for currently selected 3D doll (cross-floor elevator + wardrobe!)
  const selectedDollPopoverData = useMemo(() => {
    if (!selectedDollId || (dragState && dragState.moved)) return null;
    const doll = visibleDolls.find((d) => d.dollId === selectedDollId);
    if (!doll) return null;
    const charDef = DOLL_CHARACTERS.find((c) => c.id === doll.dollId);
    if (!charDef) return null;
    const topPx = Math.max(88, (doll.yPct / 100) * V6_WORLD_HEIGHT - 210);
    return {
      doll,
      charDef,
      leftPct: Math.max(12, Math.min(88, doll.xPct)),
      topPx,
    };
  }, [selectedDollId, dragState, visibleDolls]);

  const handleFlipPlacement = useCallback(
    (instanceId: string) => {
      if (!canEditHouse) return;
      playTap(soundEnabled);
      commitFloorPlacements((prev) =>
        prev.map((p) => (p.instanceId === instanceId ? { ...p, flipped: !p.flipped } : p))
      );
    },
    [canEditHouse, commitFloorPlacements, soundEnabled]
  );

  // Resolve real world coordinates of attached children BEFORE removing parent (zero cross-zone teleport!)
  const handleRemovePlacement = useCallback(
    (instanceId: string) => {
      if (!canEditHouse) return;
      playTap(soundEnabled);
      commitFloorPlacements((prev) => {
        const byId: Record<string, V6Placement> = Object.fromEntries(
          prev.map((p) => [p.instanceId, p])
        );
        return prev
          .filter((p) => p.instanceId !== instanceId)
          .map((p) => {
            if (p.parentInstanceId !== instanceId) return p;
            const resolved = resolveV6PlacementWorldPct(p, byId);
            const grounded = clampV6PlacementCoords(
              'floor',
              resolved.xPct,
              Math.max(76, resolved.yPct + 14)
            );
            return {
              ...p,
              layer: 'floor' as const,
              xPct: grounded.xPct,
              yPct: grounded.yPct,
              scale: 1.0,
              parentInstanceId: undefined,
              surfaceSlotId: undefined,
              surfaceU: undefined,
            };
          });
      });
      setSelectedId(null);
      showToast('已收回装修抽屉，桌面小物已原地轻放地板！');
    },
    [canEditHouse, commitFloorPlacements, soundEnabled, showToast]
  );

  const handleInteractPlacement = useCallback(
    (placement: V6Placement) => {
      const def = resolveV6ItemDef(placement.itemId);
      if (!def) return;
      playTap(soundEnabled);
      if (def.interactionKind === 'dressup') {
        if (!canEditHouse) {
          showToast(`今天再通 ${unlockInfo.remainingLevels} 关就能解锁换装魔镜啦！`);
          return;
        }
        onOpenWardrobe();
        return;
      }
      if (def.interactionKind === 'lamp' || def.slot === 'lamp') {
        onToggleCabinLamp();
        showToast(isNight ? '已切回明媚日光模式' : '已点亮柔暖夜灯氛围（不遮挡前景人偶）');
        return;
      }
      showToast(def.interactQuote);
    },
    [
      soundEnabled,
      canEditHouse,
      unlockInfo.remainingLevels,
      onOpenWardrobe,
      onToggleCabinLamp,
      isNight,
      showToast,
    ]
  );

  const handleResetReadyToPlay = useCallback(() => {
    if (!canEditHouse) return;
    endDragSession();
    playTap(soundEnabled);
    onUpdateStarCabin((prev) => {
      const migrated = migrateStarCabinToV6(prev);
      return {
        ...migrated,
        v6Placements: buildFloorResetPlacements(
          migrated.v6Placements ?? [],
          activeFloorId,
          'ready'
        ),
      };
    });
    setSelectedId(null);
    showToast(`已恢复 ${floorDef.shortLabel}「梦幻满屋（Ready to Play）」推荐布置！`);
  }, [
    canEditHouse,
    endDragSession,
    soundEnabled,
    onUpdateStarCabin,
    activeFloorId,
    floorDef.shortLabel,
    showToast,
  ]);

  const handleClearFloorForCreative = useCallback(() => {
    if (!canEditHouse) return;
    endDragSession();
    playTap(soundEnabled);
    onUpdateStarCabin((prev) => {
      const migrated = migrateStarCabinToV6(prev);
      return {
        ...migrated,
        v6Placements: buildFloorResetPlacements(
          migrated.v6Placements ?? [],
          activeFloorId,
          'empty'
        ),
      };
    });
    setSelectedId(null);
    showToast(`已清空 ${floorDef.shortLabel}，100% 留白交给你自由拼搭！`);
  }, [
    canEditHouse,
    endDragSession,
    soundEnabled,
    onUpdateStarCabin,
    activeFloorId,
    floorDef.shortLabel,
    showToast,
  ]);

  // Overview minimap summary per floor (real 3D backdrop thumbnail + item count + doll/pet badges)
  const overviewCards = useMemo(() => {
    return V6_FLOOR_DEFS.map((fl) => {
      const theme = resolveV6FloorTheme(state.starCabin?.v6FloorThemes?.[fl.id], fl.id);
      const itemsOnFloor = allPlacements.filter((p) => p.floorId === fl.id);
      const dollsOnFloor = unlockedDolls
        .filter((d) => d.floorId === fl.id)
        .map((d) => {
          const def = DOLL_CHARACTERS.find((c) => c.id === d.dollId);
          return { id: d.dollId, name: def?.name ?? d.dollId };
        });
      const petsOnFloor = itemsOnFloor
        .filter((p) => isPetPlacement(resolveV6ItemDef(p.itemId), p.itemId))
        .map((p) => ({
          id: p.instanceId,
          name: resolveV6ItemDef(p.itemId)?.name ?? '萌宠',
        }));
      return {
        floor: fl,
        backdrop: theme.backdrop,
        itemCount: itemsOnFloor.length,
        dollsOnFloor,
        petsOnFloor,
      };
    });
  }, [state.starCabin?.v6FloorThemes, allPlacements, unlockedDolls]);

  return (
    <div
      ref={rootRef}
      className={`v6-house-root ${isNight ? 'is-night' : ''}`}
      data-testid="v6-panoramic-house"
      data-active-floor={activeFloorId}
    >
      {/* ==================== Unified Full-Width Top HUD Bar (Bottom <= 56px, Zero Overlap) ==================== */}
      <div className="v6-hud-top-bar" data-testid="v6-hud-top-bar">
        <div className="v6-hud-top-left" data-testid="v6-hud-top-left">
          {onSwitchToMap && (
            <button
              type="button"
              className="v6-glass-pill"
              data-testid="v6-btn-back-map"
              onClick={() => {
                playTap(soundEnabled);
                onSwitchToMap();
              }}
            >
              <ArrowLeft size={14} />
              <span>返回地图</span>
            </button>
          )}

          {onOpenGrowthHub && (
            <button
              type="button"
              className="v6-glass-pill"
              data-testid="v6-btn-growth-hub"
              disabled={isLocked}
              onClick={() => {
                if (isLocked) return;
                playTap(soundEnabled);
                onOpenGrowthHub();
              }}
            >
              <Trophy size={14} color="#D97706" />
              <span>成就·心愿</span>
              {growthHubBadgeCount > 0 && (
                <span className="v6-pill-badge" data-testid="v6-growth-hub-badge">
                  {growthHubBadgeCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            className={`v6-glass-pill ${overviewOpen ? 'active' : ''}`}
            data-testid="v6-btn-overview"
            aria-expanded={overviewOpen}
            disabled={isLocked}
            onClick={() => {
              if (isLocked) return;
              playTap(soundEnabled);
              setOverviewOpen((v) => !v);
            }}
          >
            <LayoutGrid size={14} />
            <span>{floorDef.shortLabel} 总览</span>
          </button>

          <div
            className="v6-zone-jump-group"
            role="tablist"
            aria-label={`${floorDef.shortLabel} 两大功能分区`}
          >
            {floorDef.anchors.map((anchor, idx) => (
              <button
                key={anchor.id}
                type="button"
                role="tab"
                aria-selected={activeZoneIdx === idx}
                className={`v6-zone-jump-btn ${activeZoneIdx === idx ? 'active' : ''}`}
                data-testid={`v6-zone-jump-${idx}`}
                onClick={() => jumpToZone(idx)}
              >
                {anchor.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="v6-glass-pill is-subtle"
            data-testid="v6-btn-exit-to-v5"
            onClick={() => {
              playTap(soundEnabled);
              onExitToV5();
            }}
          >
            <span>旧版 V5</span>
          </button>
        </div>

        <div className="v6-hud-top-right" data-testid="v6-hud-top-right">
          {!unlockInfo.unlocked &&
            (onSwitchToMap ? (
              <button
                type="button"
                className="v6-glass-pill"
                data-testid="v6-level-gate-pill"
                onClick={() => {
                  playTap(soundEnabled);
                  onSwitchToMap();
                }}
              >
                <Lock size={14} color="#7C3AED" />
                <span>再通 {unlockInfo.remainingLevels} 关解锁装修</span>
              </button>
            ) : (
              <div className="v6-glass-pill static" data-testid="v6-level-gate-pill">
                <Lock size={14} color="#7C3AED" />
                <span>再通 {unlockInfo.remainingLevels} 关解锁装修</span>
              </div>
            ))}
          <div className="v6-glass-pill static" data-testid="v6-timebank-pill">
            <Clock size={14} color="#0D9488" />
            <span>{timeBankLabel}</span>
          </div>
          <div className="v6-glass-pill static" data-testid="v6-coins-pill">
            <Coins size={14} color="#D97706" />
            <span>{state.wallet.coins} 币</span>
          </div>
        </div>
      </div>

      {toastText && (
        <div className="v6-toast-pill" role="status" data-testid="v6-toast">
          {toastText}
        </div>
      )}

      {/* ==================== Full-Height Single-Floor 3D Clay Panoramic Stage ==================== */}
      <div
        ref={scrollerRef}
        className="v6-pan-scroller"
        data-testid="v6-pan-scroller"
        onScroll={handleScrollerScroll}
        onClick={() => {
          setSelectedId(null);
          setSelectedDollId(null);
        }}
      >
        <div
          className="v6-world-sizer"
          style={{ width: `${Math.round(V6_WORLD_WIDTH * stageScale)}px` }}
        >
          <div
            className="v6-world-stage"
            data-testid="v6-world-stage"
            data-horizon-y={V6_FLOOR_HORIZON_Y_PCT}
            style={{
              width: `${V6_WORLD_WIDTH}px`,
              height: `${V6_WORLD_HEIGHT}px`,
              transform: `scale(${stageScale})`,
            }}
          >
            {/* 1. Real 3D Clay Panoramic Room Backdrop (1920x768 2.5:1, 0% stretch, y=60% baseboard) */}
            <img
              className="v6-backdrop-img"
              data-testid="v6-backdrop-img"
              data-backdrop-id={resolvedTheme.backdrop.id}
              src={resolvedTheme.backdrop.imagePath}
              alt={resolvedTheme.backdrop.name}
              draggable={false}
              style={{ objectPosition: V6_BACKDROP_OBJECT_POSITION }}
            />

            {/* 2. Optional Soft Atmospheric Lighting Wash (never flattens 3D clay depth) */}
            {resolvedTheme.ambient && (
              <div
                className="v6-ambient-tint"
                data-testid="v6-ambient-tint"
                data-ambient-id={resolvedTheme.ambient.id}
                style={{
                  backgroundColor: resolvedTheme.ambient.color,
                  opacity: resolvedTheme.ambient.opacity,
                  mixBlendMode: resolvedTheme.ambient.blend,
                }}
              />
            )}

            {/* 3. Multi-Foot Ground Contact Shadow Layer (z = 180, strictly ABOVE rugs & BELOW floor furniture) */}
            <div className="v6-shadow-layer" data-testid="v6-shadow-layer">
              {floorPlacements.map((p) => {
                const live = livePlacementById[p.instanceId] ?? p;
                if (live.layer !== 'floor') return null;
                const def = resolveV6ItemDef(live.itemId);
                const manifest = def ? resolveV6AssetEntry(def.assetPath) : undefined;
                const box = getV6PlacementRenderBoxPx(live, def, manifest);
                const ellipses = computeV6ShadowFootprints(live, manifest, box);
                if (ellipses.length === 0) return null;

                const isLifted =
                  dragState?.moved === true &&
                  dragState.kind === 'placement' &&
                  dragState.id === live.instanceId;
                const clampedShadowY = Math.max(
                  V6_FLOOR_HORIZON_Y_PCT + 4,
                  Math.min(96, live.yPct)
                );
                const boxLeftPx = (live.xPct / 100) * V6_WORLD_WIDTH - box.widthPx / 2;
                const boxTopPx = (clampedShadowY / 100) * V6_WORLD_HEIGHT - box.heightPx;

                return (
                  <div
                    key={`sh-${live.instanceId}`}
                    className={`v6-contact-shadow-group ${isLifted ? 'is-lifted' : ''}`}
                    data-testid={`v6-shadow-${live.instanceId}`}
                    data-footprint-mode={manifest?.footprintMode ?? 'oval'}
                    data-footprint-count={ellipses.length}
                    style={{
                      left: `${boxLeftPx}px`,
                      top: `${boxTopPx}px`,
                      width: `${box.widthPx}px`,
                      height: `${box.heightPx}px`,
                    }}
                  >
                    {ellipses.map((el) => {
                      const cx = live.flipped ? box.widthPx - el.cxPx : el.cxPx;
                      const w = Math.max(8, Math.round(el.rxPx * 2));
                      const h = Math.max(6, Math.round(el.ryPx * 2));
                      return (
                        <div
                          key={el.id}
                          className={`v6-shadow-ellipse is-${el.kind}`}
                          data-shadow-kind={el.kind}
                          style={{
                            left: `${cx}px`,
                            top: `${el.cyPx}px`,
                            width: `${w}px`,
                            height: `${h}px`,
                            opacity: isLifted ? el.opacity * 0.48 : el.opacity,
                            filter: el.blurPx > 0 ? `blur(${el.blurPx}px)` : undefined,
                            background:
                              el.kind === 'foot'
                                ? 'radial-gradient(ellipse at center, rgba(48, 30, 20, 0.78) 0%, rgba(48, 30, 20, 0.36) 54%, rgba(48, 30, 20, 0) 82%)'
                                : 'radial-gradient(ellipse at center, rgba(64, 42, 28, 0.54) 0%, rgba(64, 42, 28, 0.16) 56%, rgba(64, 42, 28, 0) 84%)',
                          }}
                        />
                      );
                    })}
                  </div>
                );
              })}

              {visibleDolls.map((doll) => {
                const isDragging =
                  dragState?.moved === true &&
                  dragState.kind === 'doll' &&
                  dragState.id === doll.dollId;
                const xPct = isDragging
                  ? (dragState.worldX / V6_WORLD_WIDTH) * 100
                  : doll.xPct;
                const rawYPct = isDragging
                  ? (dragState.worldY / V6_WORLD_HEIGHT) * 100
                  : doll.yPct;
                const clampedShadowY = Math.max(
                  V6_FLOOR_HORIZON_Y_PCT + 4,
                  Math.min(96, rawYPct)
                );
                const dollW = 158;
                const dollH = 200;
                const boxLeftPx = (xPct / 100) * V6_WORLD_WIDTH - dollW / 2;
                const boxTopPx = (clampedShadowY / 100) * V6_WORLD_HEIGHT - dollH;
                return (
                  <div
                    key={`sh-doll-${doll.dollId}`}
                    className={`v6-contact-shadow-group ${isDragging ? 'is-lifted' : ''}`}
                    data-testid={`v6-doll-shadow-${doll.dollId}`}
                    style={{
                      left: `${boxLeftPx}px`,
                      top: `${boxTopPx}px`,
                      width: `${dollW}px`,
                      height: `${dollH}px`,
                    }}
                  >
                    <div
                      className="v6-shadow-ellipse is-body"
                      style={{
                        left: `${dollW / 2}px`,
                        top: `${dollH - 2}px`,
                        width: '96px',
                        height: '20px',
                        opacity: isDragging ? 0.12 : 0.22,
                        filter: 'blur(5px)',
                        background:
                          'radial-gradient(ellipse at center, rgba(56, 36, 26, 0.6) 0%, rgba(56, 36, 26, 0) 80%)',
                      }}
                    />
                    <div
                      className="v6-shadow-ellipse is-foot"
                      style={{
                        left: `${dollW / 2 - 20}px`,
                        top: `${dollH - 1}px`,
                        width: '32px',
                        height: '11px',
                        opacity: isDragging ? 0.16 : 0.38,
                        filter: 'blur(2px)',
                        background:
                          'radial-gradient(ellipse at center, rgba(44, 28, 20, 0.78) 0%, rgba(44, 28, 20, 0) 80%)',
                      }}
                    />
                    <div
                      className="v6-shadow-ellipse is-foot"
                      style={{
                        left: `${dollW / 2 + 20}px`,
                        top: `${dollH - 1}px`,
                        width: '32px',
                        height: '11px',
                        opacity: isDragging ? 0.16 : 0.38,
                        filter: 'blur(2px)',
                        background:
                          'radial-gradient(ellipse at center, rgba(44, 28, 20, 0.78) 0%, rgba(44, 28, 20, 0) 80%)',
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {/* 4. Interactive 3D Clay Furniture, Real 3D Windows, Rugs & Stacked Surface Props */}
            {floorPlacements.map((p) => {
              const live = livePlacementById[p.instanceId] ?? p;
              const def = resolveV6ItemDef(live.itemId) as ExpandedCabinItemDef | undefined;
              if (!def) return null;
              const manifest = resolveV6AssetEntry(def.assetPath);
              const imgSrc = manifest?.v6AssetPath ?? def.assetPath;
              const box = getV6PlacementRenderBoxPx(live, def, manifest);
              const resolvedPos = resolveV6PlacementWorldPct(live, livePlacementById);
              const isDragging =
                dragState?.moved === true &&
                dragState.kind === 'placement' &&
                dragState.id === live.instanceId;
              const isParentDragging =
                dragState?.moved === true &&
                dragState.kind === 'placement' &&
                Boolean(live.parentInstanceId) &&
                dragState.id === live.parentInstanceId;
              const baseZ = computeV6PlacementZIndex(live, livePlacementById);
              const effectiveZ = isParentDragging
                ? 1604 + Math.round((live.surfaceU ?? 0.5) * 4)
                : baseZ;
              const isSelected = selectedId === live.instanceId && !isDragging;
              const isSettled = justSettledId === live.instanceId;
              const safeFilter = sanitizeVisualFilter(def.visualFilter);

              return (
                <div
                  key={live.instanceId}
                  className={[
                    'v6-entity',
                    `is-${live.layer}`,
                    isDragging ? 'is-dragging' : '',
                    isParentDragging ? 'is-parent-dragging' : '',
                    isSelected ? 'is-selected' : '',
                    isSettled ? 'is-just-settled' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  data-testid={`v6-entity-${live.instanceId}`}
                  data-item-id={live.itemId}
                  data-layer={live.layer}
                  data-parent-id={live.parentInstanceId ?? ''}
                  data-x-pct={resolvedPos.xPct}
                  data-y-pct={resolvedPos.yPct}
                  style={{
                    left: `${resolvedPos.xPct}%`,
                    top: `${resolvedPos.yPct}%`,
                    width: `${box.widthPx}px`,
                    height: `${box.heightPx}px`,
                    zIndex: effectiveZ,
                  }}
                  onPointerDown={(e) => handleEntityPointerDown(e, live)}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="v6-entity-visual">
                    {live.layer === 'surface' && (
                      <div className="v6-surface-child-shadow" aria-hidden="true" />
                    )}
                    <img
                      src={imgSrc}
                      alt={def.name}
                      className="v6-entity-img"
                      decoding="async"
                      draggable={false}
                      style={{
                        ...(live.flipped ? { transform: 'scaleX(-1)' } : {}),
                        ...(safeFilter ? { filter: safeFilter } : {}),
                      }}
                    />
                  </div>
                </div>
              );
            })}

            {/* Ghost preview when dragging a brand-new item out of the bottom drawer */}
            {dragState &&
              dragState.kind === 'drawer-new' &&
              dragState.moved &&
              (() => {
                const def = resolveV6ItemDef(dragState.itemId) as
                  | ExpandedCabinItemDef
                  | undefined;
                if (!def) return null;
                const manifest = resolveV6AssetEntry(def.assetPath);
                const safeFilter = sanitizeVisualFilter(def.visualFilter);
                const tempPlacement: V6Placement = {
                  instanceId: dragState.id,
                  itemId: dragState.itemId,
                  floorId: activeFloorId,
                  xPct: (dragState.worldX / V6_WORLD_WIDTH) * 100,
                  yPct: (dragState.worldY / V6_WORLD_HEIGHT) * 100,
                  layer: hoveredSlotHit ? 'surface' : inferV6LayerForItem(dragState.itemId),
                  scale: hoveredSlotHit ? 0.78 : 1.0,
                };
                const box = getV6PlacementRenderBoxPx(tempPlacement, def, manifest);
                return (
                  <div
                    className="v6-entity is-dragging"
                    style={{
                      left: `${tempPlacement.xPct}%`,
                      top: `${tempPlacement.yPct}%`,
                      width: `${box.widthPx}px`,
                      height: `${box.heightPx}px`,
                      pointerEvents: 'none',
                    }}
                  >
                    <div className="v6-entity-visual">
                      <img
                        src={manifest?.v6AssetPath ?? def.assetPath}
                        alt={def.name}
                        className="v6-entity-img"
                        draggable={false}
                        style={safeFilter ? { filter: safeFilter } : undefined}
                      />
                    </div>
                  </div>
                );
              })()}

            {/* Valid receiving surface highlight halo */}
            {hoveredSlotBox && (
              <div
                className="v6-surface-drop-glow"
                data-testid="v6-surface-drop-glow"
                style={{
                  left: `${hoveredSlotBox.left}px`,
                  top: `${hoveredSlotBox.top}px`,
                  width: `${hoveredSlotBox.width}px`,
                  height: '18px',
                }}
              >
                <span className="v6-surface-drop-label">放上「{hoveredSlotBox.label}」</span>
              </div>
            )}

            {/* 5. Playable 3D Clay Dolls on Active Floor */}
            {visibleDolls.map((doll) => {
              const charDef = DOLL_CHARACTERS.find((d) => d.id === doll.dollId);
              if (!charDef) return null;
              const outfit: DollOutfitState = getDollOutfitForCharacter(
                state.starCabin?.dollOutfits,
                doll.dollId
              );
              const isDragging =
                dragState?.moved === true &&
                dragState.kind === 'doll' &&
                dragState.id === doll.dollId;
              const isSelected = selectedDollId === doll.dollId && !isDragging;
              const xPct = isDragging
                ? (dragState.worldX / V6_WORLD_WIDTH) * 100
                : doll.xPct;
              const yPct = isDragging
                ? (dragState.worldY / V6_WORLD_HEIGHT) * 100
                : doll.yPct;

              return (
                <div
                  key={doll.dollId}
                  className={[
                    'v6-doll-entity',
                    isDragging ? 'is-dragging' : '',
                    isSelected ? 'is-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  data-testid={`v6-doll-${doll.dollId}`}
                  style={{
                    left: `${xPct}%`,
                    top: `${yPct}%`,
                    width: '158px',
                    height: '200px',
                    zIndex: computeV6DollZIndex(yPct),
                  }}
                  onPointerDown={(e) => handleDollPointerDown(e, doll)}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="v6-doll-inner">
                    <PaperDollRenderer
                      dollId={doll.dollId}
                      outfit={outfit}
                      size={188}
                      isHeld={isDragging}
                      showShadow={false}
                      animateIdle={!isDragging}
                    />
                  </div>
                  <span className="v6-doll-nameplate">{charDef.name}</span>
                </div>
              );
            })}

            {/* 6. Separate Night Mood Veil + Screen-Blended Warm Lamp Glow Overlay */}
            {isNight && (
              <>
                <div className="v6-night-veil" data-testid="v6-night-veil" />
                <div className="v6-lamp-glow-layer" data-testid="v6-lamp-glow-layer">
                  {litLampPositions.map((lp) => (
                    <div
                      key={lp.id}
                      className="v6-lamp-glow-pool"
                      style={{ left: `${lp.xPct}%`, top: `${lp.yPct}%` }}
                    />
                  ))}
                </div>
              </>
            )}

            {/* 7. World-Level Hoisted Contextual Item Popover (with Pet Cross-Floor Elevator!) */}
            {selectedPopoverData && (
              <div
                className="v6-item-popover"
                data-testid={`v6-popover-${selectedPopoverData.placement.instanceId}`}
                style={{
                  left: `${selectedPopoverData.leftPct}%`,
                  top: `${selectedPopoverData.topPx}px`,
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="v6-popover-row">
                  <button
                    type="button"
                    className="v6-popover-btn"
                    onClick={() => handleInteractPlacement(selectedPopoverData.placement)}
                  >
                    <Sparkles size={13} />
                    <span>互动</span>
                  </button>
                  {canEditHouse && (
                    <>
                      <button
                        type="button"
                        className="v6-popover-btn"
                        onClick={() =>
                          handleFlipPlacement(selectedPopoverData.placement.instanceId)
                        }
                      >
                        <FlipHorizontal2 size={13} />
                        <span>翻转</span>
                      </button>
                      <button
                        type="button"
                        className="v6-popover-btn danger"
                        onClick={() =>
                          handleRemovePlacement(selectedPopoverData.placement.instanceId)
                        }
                      >
                        <Trash2 size={13} />
                        <span>收回</span>
                      </button>
                    </>
                  )}
                </div>

                {selectedPopoverData.isPet && canEditHouse && (
                  <div
                    className="v6-popover-elevator-row"
                    data-testid={`v6-pet-elevator-row-${selectedPopoverData.placement.instanceId}`}
                  >
                    <span className="v6-popover-elevator-label">
                      <ArrowUpDown size={11} />
                      <span>坐电梯去：</span>
                    </span>
                    {ELEVATOR_FLOOR_BUTTON_ORDER.map((fid) => {
                      const fDef = V6_FLOOR_DEF_BY_ID[fid];
                      const isCurrent = fid === activeFloorId;
                      return (
                        <button
                          key={fid}
                          type="button"
                          disabled={isCurrent}
                          className={`v6-popover-floor-btn ${isCurrent ? 'is-current' : ''}`}
                          data-testid={`v6-placement-elevator-${selectedPopoverData.placement.instanceId}-${fid}`}
                          onClick={() =>
                            handleSendPlacementToFloor(selectedPopoverData.placement, fid)
                          }
                        >
                          {fDef.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 8. World-Level Hoisted 3D Doll Popover (Cross-Floor Elevator + Wardrobe!) */}
            {selectedDollPopoverData && (
              <div
                className="v6-item-popover"
                data-testid={`v6-doll-popover-${selectedDollPopoverData.doll.dollId}`}
                style={{
                  left: `${selectedDollPopoverData.leftPct}%`,
                  top: `${selectedDollPopoverData.topPx}px`,
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="v6-popover-row">
                  <button
                    type="button"
                    className="v6-popover-btn"
                    onClick={() => {
                      playTap(soundEnabled);
                      showToast(
                        `${selectedDollPopoverData.charDef.name}开心地转了个圈：拖我去床边、书桌或乘电梯逛逛吧！`
                      );
                    }}
                  >
                    <Sparkles size={13} />
                    <span>{selectedDollPopoverData.charDef.name}</span>
                  </button>
                  {canEditHouse && (
                    <button
                      type="button"
                      className="v6-popover-btn"
                      onClick={() => {
                        playTap(soundEnabled);
                        onOpenWardrobe();
                      }}
                    >
                      <Shirt size={13} />
                      <span>换装</span>
                    </button>
                  )}
                </div>

                {!isLocked && (
                  <div
                    className="v6-popover-elevator-row"
                    data-testid={`v6-doll-elevator-row-${selectedDollPopoverData.doll.dollId}`}
                  >
                    <span className="v6-popover-elevator-label">
                      <ArrowUpDown size={11} />
                      <span>坐电梯去：</span>
                    </span>
                    {ELEVATOR_FLOOR_BUTTON_ORDER.map((fid) => {
                      const fDef = V6_FLOOR_DEF_BY_ID[fid];
                      const isCurrent = fid === activeFloorId;
                      return (
                        <button
                          key={fid}
                          type="button"
                          disabled={isCurrent}
                          className={`v6-popover-floor-btn ${isCurrent ? 'is-current' : ''}`}
                          data-testid={`v6-doll-elevator-${selectedDollPopoverData.doll.dollId}-${fid}`}
                          onClick={() =>
                            handleSendDollToFloor(selectedDollPopoverData.doll.dollId, fid)
                          }
                        >
                          {fDef.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== Right-Edge Starry-Moon Glass Elevator Switcher (width <= 56px) ==================== */}
      <nav
        className={`v6-elevator-rail ${drawerOpen ? 'drawer-open' : ''}`}
        data-testid="v6-elevator-rail"
        aria-label="星月玻璃电梯切层器"
      >
        <div className="v6-elevator-crest" aria-hidden="true">
          <Sparkles size={12} />
        </div>
        {V6_FLOOR_DEFS.map((fl) => {
          const isActive = fl.id === activeFloorId;
          return (
            <button
              key={fl.id}
              type="button"
              className={`v6-elevator-btn ${isActive ? 'active' : ''}`}
              data-testid={`v6-elevator-btn-${fl.id}`}
              aria-label={`乘星月电梯前往 ${fl.title}`}
              aria-current={isActive ? 'page' : undefined}
              title={fl.title}
              disabled={isLocked}
              onClick={() => switchToFloor(fl.id)}
            >
              {fl.shortLabel}
            </button>
          );
        })}
      </nav>

      {/* ==================== Frosted-Glass Elevator Door Transition ==================== */}
      {elevatorTransition && (
        <div
          key={elevatorTransition.key}
          className="v6-elevator-transition"
          data-testid="v6-elevator-transition"
          data-direction={elevatorTransition.direction}
          aria-hidden="true"
        >
          <div className="v6-elevator-door left" />
          <div className="v6-elevator-door right" />
          <div className="v6-elevator-badge">
            <Sparkles size={16} />
            <span>
              {elevatorTransition.targetShortLabel} · {elevatorTransition.targetName}
            </span>
          </div>
        </div>
      )}

      {/* ==================== 4-Floor Overview Minimap Modal ==================== */}
      {overviewOpen && (
        <div
          className="v6-overview-backdrop"
          data-testid="v6-overview-backdrop"
          onClick={() => setOverviewOpen(false)}
        >
          <div
            className="v6-overview-modal"
            role="dialog"
            aria-modal="true"
            aria-label="四层全景星屋总览小地图"
            data-testid="v6-overview-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="v6-overview-header">
              <h2 className="v6-overview-title">
                <LayoutGrid size={18} color="#7C3AED" />
                <span>四层星月全景大屋总览</span>
              </h2>
              <button
                type="button"
                className="v6-overview-close"
                data-testid="v6-overview-close"
                aria-label="关闭总览"
                onClick={() => {
                  playTap(soundEnabled);
                  setOverviewOpen(false);
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="v6-overview-grid">
              {overviewCards.map((card) => {
                const isCurrent = card.floor.id === activeFloorId;
                return (
                  <button
                    key={card.floor.id}
                    type="button"
                    className={`v6-overview-card ${isCurrent ? 'active' : ''}`}
                    data-testid={`v6-overview-floor-${card.floor.id}`}
                    onClick={() => switchToFloor(card.floor.id)}
                  >
                    <div className="v6-overview-thumb-wrap">
                      <img
                        src={card.backdrop.imagePath}
                        alt={card.floor.title}
                        className="v6-overview-thumb"
                        draggable={false}
                      />
                      <span className="v6-overview-floor-tag">{card.floor.shortLabel}</span>
                      {isCurrent && <span className="v6-overview-current-tag">当前楼层</span>}
                    </div>
                    <div className="v6-overview-body">
                      <div className="v6-overview-row">
                        <span className="v6-overview-name">{card.floor.name}</span>
                        <span
                          className="v6-overview-count"
                          data-testid={`v6-overview-count-${card.floor.id}`}
                        >
                          {card.itemCount} 件物品
                        </span>
                      </div>
                      <div className="v6-overview-badges">
                        {card.dollsOnFloor.map((d) => (
                          <span key={d.id} className="v6-overview-char-badge">
                            {d.name}
                          </span>
                        ))}
                        {card.petsOnFloor.map((pet) => (
                          <span key={pet.id} className="v6-overview-char-badge is-pet">
                            {pet.name}
                          </span>
                        ))}
                        {card.dollsOnFloor.length === 0 && card.petsOnFloor.length === 0 && (
                          <span className="v6-overview-char-badge is-empty">
                            可邀小伙伴坐电梯来玩
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== Bottom-Right Minimal Floating Action Dock ==================== */}
      <div
        className={`v6-fab-dock ${drawerOpen ? 'drawer-open' : ''}`}
        data-testid="v6-fab-dock"
      >
        <button
          type="button"
          className={`v6-fab-btn mood ${isNight ? 'is-night' : ''}`}
          data-testid="v6-fab-mood"
          aria-label={isNight ? '切回明媚日光' : '切换星夜柔灯'}
          onClick={() => {
            playTap(soundEnabled);
            onToggleCabinLamp();
          }}
        >
          {isNight ? <Sun size={20} /> : <Moon size={20} />}
          <span>{isNight ? '日光' : '夜灯'}</span>
        </button>

        <button
          type="button"
          className="v6-fab-btn shop"
          data-testid="v6-fab-shop"
          aria-label="打开好物商店"
          disabled={!canEditHouse}
          style={!canEditHouse ? { opacity: 0.45 } : undefined}
          onClick={() => {
            if (!canEditHouse) return;
            playTap(soundEnabled);
            onOpenShop('shop');
          }}
        >
          <ShoppingBag size={20} />
          <span>商店</span>
        </button>

        <button
          type="button"
          className="v6-fab-btn wardrobe"
          data-testid="v6-fab-wardrobe"
          aria-label="打开魔法换装间"
          disabled={!canEditHouse}
          style={!canEditHouse ? { opacity: 0.45 } : undefined}
          onClick={() => {
            if (!canEditHouse) return;
            playTap(soundEnabled);
            onOpenWardrobe();
          }}
        >
          <Shirt size={20} />
          <span>换装</span>
        </button>

        <button
          type="button"
          className={`v6-fab-btn decorate ${drawerOpen ? 'active' : ''}`}
          data-testid="v6-fab-decorate"
          aria-expanded={drawerOpen}
          aria-label="展开或收起装修抽屉"
          disabled={!canEditHouse}
          style={!canEditHouse ? { opacity: 0.45 } : undefined}
          onClick={() => {
            if (!canEditHouse) return;
            playTap(soundEnabled);
            setDrawerOpen((v) => !v);
          }}
        >
          <Armchair size={21} />
          <span>装修</span>
        </button>
      </div>

      {/* ==================== Nonmodal Collapsible Bottom Decorate Drawer ==================== */}
      <aside
        className={[
          'v6-drawer',
          !drawerOpen ? 'is-collapsed' : '',
          dragState?.moved && dragState.exitedDrawer ? 'is-auto-retracted' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        data-testid="v6-decorate-drawer"
        aria-label="星屋装修抽屉"
      >
        <div className="v6-drawer-grabber" />
        <div className="v6-drawer-header">
          <div className="v6-drawer-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={drawerTab === 'furniture'}
              className={`v6-drawer-tab ${drawerTab === 'furniture' ? 'active' : ''}`}
              data-testid="v6-drawer-tab-furniture"
              onClick={() => {
                playTap(soundEnabled);
                setDrawerTab('furniture');
              }}
            >
              家具与 3D 窗 ({drawerItems.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={drawerTab === 'surfaces'}
              className={`v6-drawer-tab ${drawerTab === 'surfaces' ? 'active' : ''}`}
              data-testid="v6-drawer-tab-surfaces"
              onClick={() => {
                playTap(soundEnabled);
                setDrawerTab('surfaces');
              }}
            >
              壁纸与氛围
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={drawerTab === 'presets'}
              className={`v6-drawer-tab ${drawerTab === 'presets' ? 'active' : ''}`}
              data-testid="v6-drawer-tab-presets"
              onClick={() => {
                playTap(soundEnabled);
                setDrawerTab('presets');
              }}
            >
              一键预设
            </button>
          </div>

          <button
            type="button"
            className="v6-drawer-tab"
            data-testid="v6-btn-close-drawer"
            onClick={() => {
              playTap(soundEnabled);
              setDrawerOpen(false);
            }}
          >
            <X size={14} />
          </button>
        </div>

        {drawerTab === 'furniture' && (
          <div className="v6-drawer-strip" data-testid="v6-drawer-furniture-strip">
            {drawerItems.map((item) => {
              const expItem = item as ExpandedCabinItemDef;
              const manifest = resolveV6AssetEntry(item.assetPath);
              const safeFilter = sanitizeVisualFilter(expItem.visualFilter);
              return (
                <div
                  key={item.id}
                  className="v6-drawer-card"
                  data-testid={`v6-drawer-item-${item.id}`}
                  onPointerDown={(e) => handleDrawerItemPointerDown(e, item.id)}
                >
                  <img
                    src={manifest?.v6AssetPath ?? item.assetPath}
                    alt={item.name}
                    decoding="async"
                    draggable={false}
                    style={safeFilter ? { filter: safeFilter } : undefined}
                  />
                  <span className="v6-drawer-card-name">{item.name}</span>
                </div>
              );
            })}
          </div>
        )}

        {drawerTab === 'surfaces' && (
          <div className="v6-drawer-strip" data-testid="v6-drawer-surfaces-strip">
            {V6_BACKDROP_THEMES.map((bd) => (
              <button
                key={bd.id}
                type="button"
                className={`v6-swatch-card ${resolvedTheme.backdropId === bd.id ? 'active' : ''}`}
                data-testid={`v6-backdrop-${bd.id}`}
                onClick={() => updateFloorTheme({ wallpaperId: bd.id })}
              >
                <div className="v6-swatch-preview">
                  <img
                    src={bd.imagePath}
                    alt={bd.name}
                    className="v6-backdrop-swatch-img"
                    draggable={false}
                  />
                </div>
                <span className="v6-drawer-card-name">实景 · {bd.name}</span>
              </button>
            ))}

            <div className="v6-drawer-divider" aria-hidden="true" />

            <button
              type="button"
              className={`v6-swatch-card is-ambient ${
                resolvedTheme.ambientId === V6_AMBIENT_NONE_ID ? 'active' : ''
              }`}
              data-testid={`v6-ambient-${V6_AMBIENT_NONE_ID}`}
              onClick={() => updateFloorTheme({ flooringId: V6_AMBIENT_NONE_ID })}
            >
              <div
                className="v6-swatch-preview"
                style={{
                  background: 'linear-gradient(135deg, #FFFDF9 0%, #F3EFFA 100%)',
                }}
              >
                <div className="v6-ambient-swatch-orb">原味实景</div>
              </div>
              <span className="v6-drawer-card-name">原味自然光</span>
            </button>

            {V6_AMBIENT_TINTS.map((tint) => (
              <button
                key={tint.id}
                type="button"
                className={`v6-swatch-card is-ambient ${
                  resolvedTheme.ambientId === tint.id ? 'active' : ''
                }`}
                data-testid={`v6-ambient-${tint.id}`}
                onClick={() => updateFloorTheme({ flooringId: tint.id })}
              >
                <div
                  className="v6-swatch-preview"
                  style={{
                    background: `radial-gradient(circle at 38% 35%, #FFFFFF 0%, ${tint.color} 72%)`,
                  }}
                >
                  <div className="v6-ambient-swatch-orb">{tint.name}</div>
                </div>
                <span className="v6-drawer-card-name">氛围 · {tint.name}</span>
              </button>
            ))}
          </div>
        )}

        {drawerTab === 'presets' && (
          <div className="v6-drawer-strip" data-testid="v6-drawer-presets-strip">
            <button
              type="button"
              className="v6-swatch-card"
              data-testid="v6-preset-ready-to-play"
              onClick={handleResetReadyToPlay}
            >
              <div
                className="v6-swatch-preview"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'linear-gradient(135deg, #EDE9FE 0%, #FCE7F3 100%)',
                  color: '#6D28D9',
                }}
              >
                <Sparkles size={26} />
              </div>
              <span className="v6-drawer-card-name">恢复本层梦幻满屋</span>
            </button>

            <button
              type="button"
              className="v6-swatch-card"
              data-testid="v6-preset-empty-room"
              onClick={handleClearFloorForCreative}
            >
              <div
                className="v6-swatch-preview"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 100%)',
                  color: '#475569',
                }}
              >
                <RotateCcw size={24} />
              </div>
              <span className="v6-drawer-card-name">清空本层自由拼搭</span>
            </button>

            <button
              type="button"
              className="v6-swatch-card"
              data-testid="v6-preset-lamp-check"
              onClick={() => {
                playTap(soundEnabled);
                onToggleCabinLamp();
              }}
            >
              <div
                className="v6-swatch-preview"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'linear-gradient(135deg, #FEF3C7 0%, #E0E7FF 100%)',
                  color: '#B45309',
                }}
              >
                <Lamp size={24} />
              </div>
              <span className="v6-drawer-card-name">切换日光 / 柔暖夜灯</span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
