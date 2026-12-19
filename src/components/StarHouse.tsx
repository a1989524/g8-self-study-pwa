import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Compass,
  Gift,
  Home,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import type {
  AppStateV1,
  CabinSlotId,
  DollOutfitState,
  GachaStarTier,
  QuestSubjectTab,
  StarCabinState,
  TownPlacement,
  V6Placement,
} from '../core/types';
import type { AppIconName } from '../data/iconManifest';
import { ALL_LEVEL_NODES, computeSubjectMastery } from '../data/levelMap';
import {
  CABIN_CATALOG,
  CABIN_ITEM_BY_ID,
  CABIN_SLOTS_META,
  cloneDefaultTownPlacements,
  DEFAULT_STAR_CABIN,
  STARTER_CABIN_ITEM_IDS,
  type MigaRoomId,
} from '../data/cabinCatalog';
import {
  ACHIEVEMENT_DIMENSIONS,
  computeFullStreakDays,
  evaluateAchievements,
  type AchievementDimension,
  type AchievementProgress,
} from '../data/achievements';
import {
  DOLL_CHARACTER_BY_ID,
  equipDollLayer,
  getDollOutfitForCharacter,
  type DollLayerSlot,
} from '../core/dollRig';
import { isCabinDecorUnlocked } from '../core/rewardEngine';
import {
  clampV6PlacementCoords,
  inferV6LayerForItem,
  migrateStarCabinToV6,
  resolveV6ItemDef,
} from '../core/v6HouseMigration';
import { resolveV6AssetEntry } from '../data/v6AssetManifest';
import { fireStarConfetti } from '../core/confettiCanvas';
import {
  playAchievementUnlock,
  playPlaceFurniture,
  playTap,
} from '../core/soundEngine';
import { AppIcon } from './AppIcon';
import { CabinShopModal } from './CabinShopModal';
import { MigaTownHouse } from './cabin/MigaTownHouse';
import { V6PanoramicHouse } from './cabin/V6PanoramicHouse';
import { WardrobeModal } from './cabin/WardrobeModal';

export interface StarHouseProps {
  state: AppStateV1;
  dateKey: string;
  onSubmitWishRequest: (wishId: string) => void;
  onBuyCabinItem: (itemId: string) => { ok: boolean; reason?: string };
  onRollCabinGacha: () => {
    ok: boolean;
    itemId?: string;
    starTier?: GachaStarTier;
    reason?: string;
  };
  onEquipCabinItem: (
    slot: CabinSlotId,
    itemId: string | null
  ) => { ok: boolean; reason?: string };
  onToggleCabinLamp: () => void;
  notice?: string | null;
  onUpdateTownPlacements?: (placements: TownPlacement[]) => void;
  onUpdateStarCabin?: (updater: (prev: StarCabinState) => StarCabinState) => void;
  onUpdateDollOutfit?: (
    dollId: string,
    outfit: DollOutfitState,
    options?: { preserveActiveDoll?: boolean }
  ) => void;
  onBuyWardrobeItem?: (
    itemId: string,
    priceCoins: number
  ) => { ok: boolean; reason?: string };
  onUnlockDollCharacter?: (
    dollId: string,
    priceCoins: number
  ) => { ok: boolean; reason?: string };
  onClaimAchievement?: (achievementId: string) => { ok: boolean; reason?: string };
  onSwitchToMap?: () => void;
  isLocked?: boolean;
  initialSubTab?: StarHouseSubTab;
  subTabSignal?: number;
}

export type StarHouseSubTab = 'house' | 'achievements' | 'wishes';

export const V6_HOUSE_STORAGE_KEY = 'g8_v6_house_preview_v1';

/**
 * Resolve C-V6-HOUSE feature flag with deterministic priority:
 * 1) URL `?v6house=0` -> false (force V5 fallback); `?v6house=1` -> true (force V6)
 * 2) localStorage['g8_v6_house_preview_v1'] === '0' -> false; '1' -> true
 * 3) Default -> true (V6 4-floor 3D panoramic house live cutover)
 */
export function resolveV6HouseEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const params = new URLSearchParams(window.location.search);
    const queryFlag = params.get('v6house');
    if (queryFlag === '0') return false;
    if (queryFlag === '1') return true;
  } catch {
    // ignore malformed URL query
  }
  try {
    const stored = window.localStorage.getItem(V6_HOUSE_STORAGE_KEY);
    if (stored === '0') return false;
    if (stored === '1') return true;
  } catch {
    // ignore private storage mode errors
  }
  return true;
}

export function writeV6HouseEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(V6_HOUSE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore private storage mode errors
  }
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('v6house')) {
      url.searchParams.delete('v6house');
      const nextSearch = url.searchParams.toString();
      const nextUrl = `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash}`;
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  } catch {
    // ignore restricted history API / non-standard URL errors
  }
}

const STAGE_FURNITURE_SLOTS: readonly CabinSlotId[] = [
  'window',
  'wall',
  'rug',
  'desk',
  'bed',
  'lamp',
  'pet',
];

const SUBJECT_RING_META: Array<{
  key: QuestSubjectTab;
  icon: AppIconName;
  label: string;
  color: string;
}> = [
  { key: 'bio', icon: 'subj-bio', label: '生物', color: '#0F766E' },
  { key: 'geo', icon: 'subj-geo', label: '地理', color: '#0284C7' },
  { key: 'history', icon: 'subj-history', label: '历史', color: '#9A3412' },
  { key: 'physics', icon: 'subj-physics', label: '物理', color: '#1E40AF' },
  { key: 'english', icon: 'subj-english', label: '英语', color: '#7C3AED' },
  { key: 'chinese', icon: 'subj-chinese', label: '语文', color: '#D97706' },
  { key: 'math', icon: 'subj-math', label: '数学', color: '#1D4ED8' },
];

const TIER_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: '一阶',
  2: '二阶',
  3: '三阶',
  4: '终阶 · 5 星限定',
};

const RING_RADIUS = 36;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function buildRecentSevenDays(
  endDateKey: string
): Array<{ dateKey: string; shortLabel: string; weekday: string; isToday: boolean }> {
  const parts = endDateKey.split('-').map(Number);
  const now = new Date();
  const y = parts[0] && parts[0] > 2000 ? parts[0] : now.getFullYear();
  const m = parts[1] && parts[1] >= 1 && parts[1] <= 12 ? parts[1] - 1 : now.getMonth();
  const d = parts[2] && parts[2] >= 1 && parts[2] <= 31 ? parts[2] : now.getDate();
  const base = new Date(y, m, d);
  const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'] as const;

  const days: Array<{
    dateKey: string;
    shortLabel: string;
    weekday: string;
    isToday: boolean;
  }> = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;
    days.push({
      dateKey: key,
      shortLabel: `${dt.getMonth() + 1}/${dt.getDate()}`,
      weekday: `周${WEEKDAYS[dt.getDay()] ?? ''}`,
      isToday: offset === 0,
    });
  }
  return days;
}

function getMasteryStageLabel(
  pct: number
): { text: string; tone: 'explore' | 'familiar' | 'solid' } {
  if (pct >= 75) return { text: '稳固', tone: 'solid' };
  if (pct >= 30) return { text: '熟悉', tone: 'familiar' };
  return { text: '探索中', tone: 'explore' };
}

function pickDefaultRoomForItem(itemId: string): MigaRoomId {
  const item = CABIN_ITEM_BY_ID[itemId];
  if (!item) return 'room-living';
  if (item.category === 'pet' || item.shopCategoryId === 'cat-garden') return 'room-garden';
  if (item.interactionKind === 'dressup' || item.shopCategoryId === 'cat-vanity') {
    return 'room-closet';
  }
  if (item.interactionKind === 'music' || item.shopCategoryId === 'cat-hobby') {
    return 'room-studio';
  }
  if (item.shopCategoryId === 'cat-dessert') return 'room-bakery';
  if (item.id === 'crystal-orrery' || item.id === 'bed-star' || item.id === 'lamp-planet') {
    return 'room-observatory';
  }
  if (item.slot === 'bed' || item.shopCategoryId === 'cat-bed') return 'room-bedroom';
  if (
    item.slot === 'desk' ||
    item.interactionKind === 'study' ||
    item.interactionKind === 'trophy' ||
    item.shopCategoryId === 'cat-desk'
  ) {
    return 'room-study';
  }
  return 'room-living';
}

export const StarHouse: React.FC<StarHouseProps> = ({
  state,
  dateKey,
  onSubmitWishRequest,
  onBuyCabinItem,
  onRollCabinGacha,
  onEquipCabinItem,
  onToggleCabinLamp,
  notice,
  onUpdateTownPlacements,
  onUpdateStarCabin,
  onUpdateDollOutfit,
  onBuyWardrobeItem,
  onUnlockDollCharacter,
  onClaimAchievement,
  onSwitchToMap,
  isLocked = false,
  initialSubTab,
  subTabSignal,
}) => {
  const cabin = state.starCabin ?? DEFAULT_STAR_CABIN;
  const equipped = cabin.equipped ?? DEFAULT_STAR_CABIN.equipped;
  const soundEnabled = state.settings.soundEnabled;
  const gachaTokens = state.wallet.gachaTokens ?? 0;
  const unlockInfo = isCabinDecorUnlocked(state, dateKey);

  const [activeSubTab, setActiveSubTab] = useState<StarHouseSubTab>(initialSubTab ?? 'house');

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab, subTabSignal]);
  const [shopModalTab, setShopModalTab] = useState<'gacha' | 'shop' | null>(null);
  const [wardrobeOpen, setWardrobeOpen] = useState<boolean>(false);

  // Feature Flag C-V6-HOUSE: defaults ON (V6 4-floor 3D panoramic house) with instant V5 rollback
  const [v6PreviewEnabled, setV6PreviewEnabled] = useState<boolean>(() => resolveV6HouseEnabled());

  const toggleV6Preview = useCallback((next: boolean) => {
    setV6PreviewEnabled(next);
    writeV6HouseEnabled(next);
  }, []);

  const [localCabinOverride, setLocalCabinOverride] = useState<StarCabinState | null>(null);
  const handleUpdateStarCabinSynced = useCallback(
    (updater: (prev: StarCabinState) => StarCabinState) => {
      if (onUpdateStarCabin) {
        onUpdateStarCabin(updater);
      } else {
        setLocalCabinOverride((prev) => updater(prev ?? cabin));
      }
    },
    [onUpdateStarCabin, cabin]
  );

  // Immediately close interactive child modals when Time Bank reaches 00:00 lock
  useEffect(() => {
    if (isLocked) {
      setShopModalTab(null);
      setWardrobeOpen(false);
    }
  }, [isLocked]);

  // Legacy slot DOM compatibility state (visually hidden; preserves classic data-testid hooks)
  const [classicBarExpanded, setClassicBarExpanded] = useState<boolean>(false);
  const [activeClassicSlot, setActiveClassicSlot] = useState<CabinSlotId | null>(null);

  // Achievement tab state
  const [achDimFilter, setAchDimFilter] = useState<'all' | AchievementDimension>('all');
  const [achievementFeedback, setAchievementFeedback] = useState<string | null>(null);

  // Gentle anti-addiction soft limit reminder dismissal
  const [softLimitDismissed, setSoftLimitDismissed] = useState<boolean>(false);
  const softLimitMins = state.settings.cabinDailySoftLimitMins ?? 0;
  const todayCabinMins = state.dailyCabinMinutes?.[dateKey] ?? 0;
  const showSoftLimitReminder =
    softLimitMins > 0 && todayCabinMins >= softLimitMins && !softLimitDismissed;

  useEffect(() => {
    setSoftLimitDismissed(false);
  }, [dateKey, softLimitMins]);

  // Local optimistic fallback for doll outfit & active doll selection when parent callback is optional
  const [localActiveDollId, setLocalActiveDollId] = useState<string>(
    cabin.activeDollId ?? 'berry'
  );
  const [localDollOutfits, setLocalDollOutfits] = useState<Record<string, DollOutfitState>>(
    () => ({ ...(cabin.dollOutfits ?? {}) })
  );

  useEffect(() => {
    if (cabin.activeDollId) {
      setLocalActiveDollId(cabin.activeDollId);
    }
  }, [cabin.activeDollId]);

  useEffect(() => {
    if (cabin.dollOutfits) {
      setLocalDollOutfits({ ...cabin.dollOutfits });
    }
  }, [cabin.dollOutfits]);

  const effectiveState: AppStateV1 = useMemo(() => {
    const baseCabin = localCabinOverride ?? cabin;
    const mergedCabin = {
      ...baseCabin,
      activeDollId: localActiveDollId,
      dollOutfits: {
        ...(baseCabin.dollOutfits ?? {}),
        ...localDollOutfits,
      },
    };
    return {
      ...state,
      starCabin: mergedCabin,
    };
  }, [cabin, localCabinOverride, localActiveDollId, localDollOutfits, state]);

  const handleCloseShopModal = useCallback(() => setShopModalTab(null), []);

  const handleUpdateDollOutfit = useCallback(
    (dollId: string, nextOutfit: DollOutfitState) => {
      setLocalDollOutfits((prev) => ({ ...prev, [dollId]: nextOutfit }));
      onUpdateDollOutfit?.(dollId, nextOutfit);
    },
    [onUpdateDollOutfit]
  );

  const handleWardrobePurchase = useCallback(
    (itemId: string, priceCoins: number): { ok: boolean; reason?: string } => {
      if (DOLL_CHARACTER_BY_ID[itemId]) {
        if (onUnlockDollCharacter) {
          return onUnlockDollCharacter(itemId, priceCoins);
        }
        if (onBuyWardrobeItem) {
          return onBuyWardrobeItem(itemId, priceCoins);
        }
        return { ok: false, reason: '角色解锁通道尚未连接，当前可自由预览试穿。' };
      }
      if (onBuyWardrobeItem) {
        return onBuyWardrobeItem(itemId, priceCoins);
      }
      return { ok: false, reason: '衣橱直购尚未连接，可前往好物商店或扭蛋机获取。' };
    },
    [onBuyWardrobeItem, onUnlockDollCharacter]
  );

  const handleSelectActiveDoll = useCallback(
    (dollId: string) => {
      if (!DOLL_CHARACTER_BY_ID[dollId]) return;
      setLocalActiveDollId(dollId);
      // Persist activeDollId into AppStateV1 via onUpdateDollOutfit so page reload keeps chosen doll
      if (onUpdateDollOutfit) {
        const current = getDollOutfitForCharacter(effectiveState.starCabin?.dollOutfits, dollId);
        onUpdateDollOutfit(dollId, current);
      }
    },
    [effectiveState.starCabin?.dollOutfits, onUpdateDollOutfit]
  );

  const handleEquipWardrobeFromShop = useCallback(
    (slot: DollLayerSlot, itemId: string): { ok: boolean; reason?: string } => {
      const targetDollId = DOLL_CHARACTER_BY_ID[localActiveDollId]
        ? localActiveDollId
        : 'berry';
      const charDef = DOLL_CHARACTER_BY_ID[targetDollId]!;
      if (!charDef.supportedSlots.includes(slot)) {
        // Equip onto berry without hijacking the user's currently selected mascot, and explain clearly
        const berryOutfit = getDollOutfitForCharacter(effectiveState.starCabin?.dollOutfits, 'berry');
        const nextBerry = equipDollLayer(berryOutfit, itemId, slot);
        setLocalDollOutfits((prev) => ({ ...prev, berry: nextBerry }));
        onUpdateDollOutfit?.('berry', nextBerry, { preserveActiveDoll: true });
        return {
          ok: true,
          reason: `已为「紫莓酱」穿戴该单品（${charDef.name}暂不支持此部位服饰）`,
        };
      }
      const current = getDollOutfitForCharacter(
        effectiveState.starCabin?.dollOutfits,
        targetDollId
      );
      const next = equipDollLayer(current, itemId, slot);
      handleUpdateDollOutfit(targetDollId, next);
      return { ok: true };
    },
    [effectiveState.starCabin?.dollOutfits, handleUpdateDollOutfit, localActiveDollId, onUpdateDollOutfit]
  );

  const handleEquipCabinItemSynced = useCallback(
    (slot: CabinSlotId, itemId: string | null): { ok: boolean; reason?: string } => {
      const res = onEquipCabinItem(slot, itemId);
      if (res.ok && itemId) {
        const item = resolveV6ItemDef(itemId) ?? CABIN_ITEM_BY_ID[itemId];
        if (item && item.slot !== 'room' && item.category !== 'outfit' && item.slot !== 'hat') {
          if (onUpdateTownPlacements) {
            const basePlacements =
              cabin.placements !== undefined
                ? cabin.placements
                : cloneDefaultTownPlacements();
            const alreadyPlaced = basePlacements.some((p) => p.itemId === item.id);
            if (!alreadyPlaced) {
              const targetRoom = pickDefaultRoomForItem(item.id);
              const zone = item.roomZone ?? 'floor';
              const nextPlacement: TownPlacement = {
                instanceId: `plc-${item.id}-${Date.now()}`,
                itemId: item.id,
                roomId: targetRoom,
                xPct: 38 + ((basePlacements.length * 13) % 34),
                yPct: zone === 'wall' ? 44 : zone === 'rug' ? 90 : 85,
                scale: 1,
              };
              onUpdateTownPlacements([...basePlacements, nextPlacement]);
            }
          }

          if (v6PreviewEnabled && resolveV6AssetEntry(item.assetPath)) {
            handleUpdateStarCabinSynced((prev) => {
              const migrated = migrateStarCabinToV6(prev);
              const activeFloor = migrated.v6ActiveFloorId ?? 'floor-3';
              const existingAll = migrated.v6Placements ?? [];
              const alreadyOnActiveFloor = existingAll.some(
                (p) => p.floorId === activeFloor && p.itemId === item.id
              );
              if (alreadyOnActiveFloor) return migrated;
              const floorCount = existingAll.filter((p) => p.floorId === activeFloor).length;
              const layer = inferV6LayerForItem(item.id);
              const rawX = 22 + ((floorCount * 13) % 58);
              const rawY =
                layer === 'wall'
                  ? 34
                  : layer === 'ceiling'
                    ? 6
                    : layer === 'rug'
                      ? 88
                      : 74 + (floorCount % 4) * 5;
              const clamped = clampV6PlacementCoords(layer, rawX, rawY);
              const nextV6: V6Placement = {
                instanceId: `v6-shop-${item.id}-${Date.now()}`,
                itemId: item.id,
                floorId: activeFloor,
                xPct: clamped.xPct,
                yPct: clamped.yPct,
                layer,
                scale: 1,
              };
              return {
                ...migrated,
                v6Placements: [...existingAll, nextV6],
              };
            });
          }
        }
      }
      return res;
    },
    [
      cabin.placements,
      handleUpdateStarCabinSynced,
      onEquipCabinItem,
      onUpdateTownPlacements,
      v6PreviewEnabled,
    ]
  );

  const dailyTarget = Math.max(1, state.settings.dailyLevelTarget ?? 6);
  const recentDays = useMemo(() => buildRecentSevenDays(dateKey), [dateKey]);
  const fullStreakDays = useMemo(
    () => computeFullStreakDays(state, dateKey),
    [state, dateKey]
  );

  const subjectMasteries = useMemo(
    () =>
      SUBJECT_RING_META.map((meta) => ({
        ...meta,
        summary: computeSubjectMastery(state, meta.key),
      })),
    [state]
  );

  const standardStats = useMemo(() => {
    const lp = state.levelProgress ?? {};
    const standardCleared = ALL_LEVEL_NODES.filter(
      (lvl) => (lp[lvl.id]?.completedCount ?? 0) > 0
    ).length;
    return {
      standardCleared,
      totalStandard: ALL_LEVEL_NODES.length,
    };
  }, [state.levelProgress]);

  const ownedSet = useMemo(
    () =>
      new Set([
        ...STARTER_CABIN_ITEM_IDS,
        ...(cabin.ownedItemIds ?? []).filter((id) => Boolean(CABIN_ITEM_BY_ID[id])),
      ]),
    [cabin.ownedItemIds]
  );

  // Evaluate all 24 tiered achievements
  const achievementProgressList = useMemo(
    () => evaluateAchievements(state, dateKey),
    [state, dateKey]
  );

  const unlockedAchievementCount = useMemo(
    () => achievementProgressList.filter((a) => a.unlocked).length,
    [achievementProgressList]
  );
  const claimableAchievementCount = useMemo(
    () => achievementProgressList.filter((a) => a.canClaim).length,
    [achievementProgressList]
  );

  const achievementGroups = useMemo(() => {
    const dims =
      achDimFilter === 'all'
        ? ACHIEVEMENT_DIMENSIONS
        : ACHIEVEMENT_DIMENSIONS.filter((d) => d.key === achDimFilter);
    return dims.map((dim) => {
      const items = achievementProgressList.filter((a) => a.def.dimension === dim.key);
      const unlockedInDim = items.filter((a) => a.unlocked).length;
      return {
        dim,
        items,
        unlockedInDim,
      };
    });
  }, [achDimFilter, achievementProgressList]);

  const pendingWishIds = useMemo(() => {
    const set = new Set<string>();
    for (const req of state.wishRequests ?? []) {
      if (req.status === 'pending') set.add(req.wishId);
    }
    return set;
  }, [state.wishRequests]);

  const affordableWishCount = useMemo(
    () =>
      state.wishlist.filter(
        (w) =>
          !pendingWishIds.has(w.id) &&
          state.wallet.goldStars >= w.costStars &&
          state.wallet.coins >= w.costCoins
      ).length,
    [pendingWishIds, state.wallet.coins, state.wallet.goldStars, state.wishlist]
  );

  const activeClassicSlotMeta = activeClassicSlot
    ? CABIN_SLOTS_META.find((meta) => meta.slot === activeClassicSlot)
    : undefined;
  const activeClassicOwnedItems = useMemo(() => {
    if (!activeClassicSlot) return [];
    return CABIN_CATALOG.filter(
      (item) => item.slot === activeClassicSlot && ownedSet.has(item.id)
    );
  }, [activeClassicSlot, ownedSet]);

  const handleClassicEquipClick = (slot: CabinSlotId, itemId: string | null) => {
    if (!unlockInfo.unlocked) return;
    const res = handleEquipCabinItemSynced(slot, itemId);
    if (!res.ok) return;
    if (itemId) {
      playPlaceFurniture(soundEnabled);
    } else {
      playTap(soundEnabled);
    }
  };

  const handleClaimAchievementClick = (entry: AchievementProgress) => {
    if (!entry.canClaim) return;
    if (!onClaimAchievement) {
      playTap(soundEnabled);
      setAchievementFeedback(`「${entry.def.title}」已达成，等待领奖服务连接后即可领取。`);
      return;
    }
    const res = onClaimAchievement(entry.def.id);
    if (!res.ok) {
      setAchievementFeedback(res.reason ?? '该成就奖励暂时无法领取。');
      return;
    }
    playAchievementUnlock(soundEnabled);
    fireStarConfetti(entry.def.tier === 4 ? 5 : 'celebrate');
    const parts: string[] = [];
    if (entry.def.rewardCoins > 0) parts.push(`+${entry.def.rewardCoins} 能量币`);
    if (entry.def.rewardGachaTokens > 0) parts.push(`+${entry.def.rewardGachaTokens} 扭蛋币`);
    if (entry.def.unlockItemName) parts.push(`解锁 5 星限定「${entry.def.unlockItemName}」`);
    setAchievementFeedback(`已领取「${entry.def.title}」奖励：${parts.join(' · ')}！`);
  };

  const buildClaimButtonLabel = (entry: AchievementProgress): string => {
    const parts: string[] = [];
    if (entry.def.rewardCoins > 0) parts.push(`+${entry.def.rewardCoins} 币`);
    if (entry.def.rewardGachaTokens > 0) parts.push(`+${entry.def.rewardGachaTokens} 扭蛋币`);
    if (entry.def.unlockItemName) parts.push('+5 星限定奖杯');
    return `领奖 ${parts.join(' ')}`;
  };

  const equippedStageSlots = useMemo(
    () =>
      STAGE_FURNITURE_SLOTS.map((slot) => {
        const itemId = equipped[slot];
        const item = itemId ? CABIN_ITEM_BY_ID[itemId] : undefined;
        if (!item || item.slot !== slot) return null;
        return { slot, item };
      }).filter((x): x is { slot: CabinSlotId; item: (typeof CABIN_CATALOG)[number] } =>
        Boolean(x)
      ),
    [equipped]
  );

  return (
    <div className="star-house" data-testid="star-house">
      <style>{`
        .sh2-subtabs {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
          padding: 6px;
          border-radius: 18px;
          background: linear-gradient(135deg, #FAF5FF 0%, #FFFDF9 55%, #FDF2F8 100%);
          border: 1.5px solid #DDD6FE;
          box-shadow: 0 4px 14px rgba(109, 40, 217, 0.06);
        }
        .sh2-subtab-btn {
          min-height: 46px;
          padding: 8px 12px;
          border-radius: 13px;
          border: 1.5px solid transparent;
          background: transparent;
          color: #475569;
          font-size: 0.92rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          cursor: pointer;
          transition: background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
        }
        .sh2-subtab-btn:hover:not(.active) {
          background: rgba(255, 255, 255, 0.85);
          color: #1E1B2E;
        }
        .sh2-subtab-btn.active {
          background: linear-gradient(135deg, #1E1B2E 0%, #6D28D9 65%, #9333EA 100%);
          color: #FFFDF9;
          border-color: #C084FC;
          box-shadow: 0 5px 14px rgba(109, 40, 217, 0.24);
        }
        .sh2-subtab-badge {
          padding: 2px 7px;
          border-radius: 999px;
          font-size: 0.72rem;
          font-weight: 800;
          background: rgba(168, 85, 247, 0.14);
          color: #6B21A8;
          white-space: nowrap;
        }
        .sh2-subtab-btn.active .sh2-subtab-badge {
          background: rgba(253, 230, 138, 0.24);
          color: #FEF3C7;
        }
        .sh2-subtab-badge.alert {
          background: #F59E0B;
          color: #FFFFFF;
        }
        .sh2-tabpanel {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .sh2-tabpanel[hidden] {
          display: none !important;
        }
        .sh2-soft-limit-bubble {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 12px 15px;
          border-radius: 16px;
          background: linear-gradient(135deg, #FEFCE8 0%, #FAF5FF 65%, #F0FDFA 100%);
          border: 1.5px solid #FCD34D;
          color: #1E1B2E;
          box-shadow: 0 6px 18px rgba(245, 158, 11, 0.12);
        }
        .sh2-soft-limit-left {
          display: flex;
          align-items: center;
          gap: 10px;
          flex: 1 1 280px;
          font-size: 0.86rem;
          line-height: 1.48;
          font-weight: 700;
        }
        .sh2-soft-limit-icon {
          width: 36px;
          height: 36px;
          border-radius: 12px;
          background: linear-gradient(135deg, #F59E0B 0%, #A855F7 100%);
          color: #FFFDF9;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .sh2-soft-limit-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .sh2-stage-shell {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .sh2-ach-summary {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .sh2-ach-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .sh2-ach-filter-pill {
          min-height: 36px;
          padding: 5px 11px;
          border-radius: 999px;
          border: 1.5px solid #E2E8F0;
          background: #FFFFFF;
          color: #475569;
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
        }
        .sh2-ach-filter-pill.active {
          background: linear-gradient(135deg, #4C1D95 0%, #7C3AED 100%);
          border-color: #7C3AED;
          color: #FFFDF9;
        }
        .sh2-ach-group {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .sh2-ach-group-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding-bottom: 6px;
          border-bottom: 1.5px solid #F1F5F9;
        }
        .sh2-ach-group-title {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 0.98rem;
          font-weight: 800;
          color: #1E1B2E;
        }
        .sh2-ach-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
          gap: 10px;
        }
        .sh2-ach-card {
          position: relative;
          border-radius: 16px;
          padding: 12px;
          border: 1.5px solid #E2E8F0;
          background: #FFFFFF;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .sh2-ach-card.is-claimable {
          border-color: #F59E0B;
          background: linear-gradient(160deg, #FFFBEB 0%, #FAF5FF 100%);
          box-shadow: 0 6px 18px rgba(245, 158, 11, 0.16);
        }
        .sh2-ach-card.is-claimed {
          border-color: #C4B5FD;
          background: linear-gradient(180deg, #FAF5FF 0%, #FFFFFF 100%);
        }
        .sh2-ach-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }
        .sh2-ach-tier {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 8px;
          border-radius: 999px;
          font-size: 0.72rem;
          font-weight: 800;
          background: #F1F5F9;
          color: #475569;
        }
        .sh2-ach-tier.tier4 {
          background: linear-gradient(135deg, #FEF3C7 0%, #FBCFE8 100%);
          color: #9A3412;
          border: 1px solid #F59E0B;
        }
        .sh2-ach-stamp {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 2px 8px;
          border-radius: 8px;
          border: 1.5px solid #10B981;
          background: #ECFDF5;
          color: #047857;
          font-size: 0.72rem;
          font-weight: 800;
          transform: rotate(-3deg);
        }
        .sh2-ach-title-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .sh2-ach-title {
          font-size: 0.94rem;
          font-weight: 800;
          color: #1E1B2E;
        }
        .sh2-ach-desc {
          font-size: 0.78rem;
          color: #64748B;
          line-height: 1.4;
          flex: 1 1 auto;
        }
        .sh2-ach-prog-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 0.75rem;
          font-weight: 700;
          color: #475569;
        }
        .sh2-ach-track {
          height: 7px;
          border-radius: 999px;
          background: #E2E8F0;
          overflow: hidden;
        }
        .sh2-ach-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #6366F1 0%, #A855F7 100%);
        }
        .sh2-ach-fill.done {
          background: linear-gradient(90deg, #F59E0B 0%, #EC4899 100%);
        }
        .sh2-ach-rewards {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
        }
        .sh2-reward-chip {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 2px 7px;
          border-radius: 8px;
          background: #FEF3C7;
          color: #92400E;
          font-size: 0.72rem;
          font-weight: 800;
        }
        .sh2-reward-chip.gacha {
          background: #F3E8FF;
          color: #6B21A8;
        }
        .sh2-reward-chip.trophy {
          background: linear-gradient(135deg, #FEF3C7 0%, #FCE7F3 100%);
          color: #9D174D;
        }
        .sh2-claim-btn {
          min-height: 40px;
          width: 100%;
          padding: 7px 10px;
          border-radius: 12px;
          border: 1.5px solid #FDE68A;
          background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%);
          color: #FFFDF9;
          font-size: 0.82rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(217, 119, 6, 0.24);
        }
        .sh2-claim-btn:hover {
          filter: brightness(1.04);
        }
        .sh2-ach-hint {
          font-size: 0.75rem;
          font-weight: 700;
          color: #64748B;
          text-align: center;
          padding: 5px 0 2px;
        }
        @media (max-width: 640px) {
          .sh2-subtabs {
            gap: 5px;
            padding: 5px;
          }
          .sh2-subtab-btn {
            font-size: 0.8rem;
            padding: 7px 6px;
            flex-direction: column;
            gap: 3px;
          }
        }
      `}</style>

      {/* Compact Wallet & Exploration Overview */}
      {/* Compact Hero Strip on House Tab (frees ~190px for 4-Floor 8-Room Mansion!) / Full Card on Achievements & Wishes */}
      {activeSubTab === 'house' ? (
        <div
          className="card"
          style={{
            padding: '10px 16px',
            borderRadius: 16,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            background: 'linear-gradient(135deg, #fffdf8 0%, #f5f3ff 65%, #fdf2f8 100%)',
            border: '1.5px solid #e9d5ff',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <AppIcon name="cabin" size={20} />
            <strong style={{ fontSize: '0.96em', color: '#1e1b2e' }}>四层八房探险大洋房</strong>
            <span style={{ fontSize: '0.82em', color: '#64748b', fontWeight: 700 }}>
              已攻克 {standardStats.standardCleared} / {standardStats.totalStandard} 个微关 · 连续 {fullStreakDays} 天
            </span>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {!v6PreviewEnabled && (
              <button
                type="button"
                className="btn btn-ghost"
                data-testid="v5-btn-return-to-v6"
                style={{
                  minHeight: 32,
                  padding: '4px 10px',
                  fontSize: '0.78em',
                  borderRadius: 999,
                  border: '1px solid #d8b4fe',
                  background: 'rgba(255, 255, 255, 0.88)',
                  color: '#6d28d9',
                }}
                onClick={() => {
                  playTap(soundEnabled);
                  toggleV6Preview(true);
                }}
              >
                <Sparkles size={13} />
                <span>返回 3D 全景新版</span>
              </button>
            )}
            <span className="wallet-chip coins"><AppIcon name="coin" size={16} /> {state.wallet.coins} 币</span>
            <span className="wallet-chip stars"><AppIcon name="star" size={16} /> {state.wallet.goldStars} 星</span>
            <span className="wallet-chip" style={{ background: '#f0fdfa', borderColor: '#99f6e4', color: '#0f766e' }}>
              <AppIcon name="gacha" size={16} /> {gachaTokens} 蛋
            </span>
          </div>
        </div>
      ) : (
        <section className="card star-hero-card">
          <div className="star-hero-top">
            <div>
              <div className="star-eyebrow">
                <AppIcon name="cabin" size={18} />
                <span>我的探险星屋</span>
              </div>
              <h2 className="star-hero-title">
                已攻克 {standardStats.standardCleared} / {standardStats.totalStandard} 个微关
              </h2>
              <p className="star-hero-sub">
                历史累计赚取 {state.wallet.lifetimeCoins} 能量币 · {state.wallet.lifetimeStars} 颗真懂金星 · 连续打卡 {fullStreakDays} 天
              </p>
            </div>
            <div className="star-wallet-pills">
              <div className="star-wallet-chip coins">
                <span className="star-wallet-num">
                  <AppIcon name="coin" size={20} />
                  <span>{state.wallet.coins}</span>
                </span>
                <span className="star-wallet-lbl">当前能量币</span>
              </div>
              <div className="star-wallet-chip stars">
                <span className="star-wallet-num">
                  <AppIcon name="star" size={20} />
                  <span>{state.wallet.goldStars}</span>
                </span>
                <span className="star-wallet-lbl">当前真懂金星</span>
              </div>
              <div className="star-wallet-chip gacha">
                <span className="star-wallet-num">
                  <AppIcon name="gacha" size={20} />
                  <span>{gachaTokens}</span>
                </span>
                <span className="star-wallet-lbl">当前扭蛋币</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Clean 3-Subtab Navigation Bar (eliminates long waterfall scroll bloat) */}
      <nav
        className="sh2-subtabs"
        role="tablist"
        aria-label="星屋三大分区"
        data-testid="starhouse-subtabs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'house'}
          aria-controls="starhouse-panel-house"
          className={`sh2-subtab-btn ${activeSubTab === 'house' ? 'active' : ''}`}
          data-testid="starhouse-subtab-house"
          onClick={() => {
            playTap(soundEnabled);
            setActiveSubTab('house');
          }}
        >
          <Home size={16} />
          <span>{v6PreviewEnabled ? '四层 3D 星屋' : '四层星屋'}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'achievements'}
          aria-controls="starhouse-panel-achievements"
          className={`sh2-subtab-btn ${activeSubTab === 'achievements' ? 'active' : ''}`}
          data-testid="starhouse-subtab-achievements"
          onClick={() => {
            playTap(soundEnabled);
            setActiveSubTab('achievements');
          }}
        >
          <Trophy size={16} />
          <span>成就与战绩馆</span>
          <span
            className={`sh2-subtab-badge ${claimableAchievementCount > 0 ? 'alert' : ''}`}
          >
            {claimableAchievementCount > 0
              ? `${claimableAchievementCount} 待领`
              : `${unlockedAchievementCount}/${achievementProgressList.length}`}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'wishes'}
          aria-controls="starhouse-panel-wishes"
          className={`sh2-subtab-btn ${activeSubTab === 'wishes' ? 'active' : ''}`}
          data-testid="starhouse-subtab-wishes"
          onClick={() => {
            playTap(soundEnabled);
            setActiveSubTab('wishes');
          }}
        >
          <Gift size={16} />
          <span>心愿兑换柜</span>
          {pendingWishIds.size > 0 ? (
            <span className="sh2-subtab-badge">{pendingWishIds.size} 待验收</span>
          ) : affordableWishCount > 0 ? (
            <span className="sh2-subtab-badge alert">{affordableWishCount} 可申请</span>
          ) : null}
        </button>
      </nav>

      {/* ==================== TAB 1: 三层星屋（默认） ==================== */}
      <div
        id="starhouse-panel-house"
        role="tabpanel"
        className="sh2-tabpanel"
        data-testid="starhouse-panel-house"
        hidden={activeSubTab !== 'house'}
      >
        {/* Gentle Parent Anti-Addiction Soft Limit Reminder Bubble */}
        {showSoftLimitReminder && (
          <div
            className="sh2-soft-limit-bubble"
            data-testid="cabin-soft-limit-banner"
            role="status"
            aria-live="polite"
          >
            <div className="sh2-soft-limit-left">
              <span className="sh2-soft-limit-icon" aria-hidden="true">
                <Clock size={18} />
              </span>
              <span>
                星屋畅玩小提醒：今天已经在三层星屋放松了 {todayCabinMins} 分钟（家长温和提醒线 {softLimitMins} 分钟）啦！先回闯关地图拿几颗新星星和扭蛋币，一会儿再来装扮吧。
              </span>
            </div>
            <div className="sh2-soft-limit-actions">
              {onSwitchToMap && (
                <button
                  type="button"
                  className="quest-btn-3d primary sm"
                  data-testid="btn-soft-limit-to-map"
                  onClick={() => {
                    playTap(soundEnabled);
                    onSwitchToMap();
                  }}
                >
                  <Compass size={15} />
                  <span>回到闯关地图</span>
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost"
                data-testid="btn-dismiss-soft-limit"
                onClick={() => {
                  playTap(soundEnabled);
                  setSoftLimitDismissed(true);
                }}
              >
                我知道啦
              </button>
            </div>
          </div>
        )}

        {/* 4-Floor 3D Panoramic House (default C-V6-HOUSE) or V5 8-Room Mansion fallback */}
        <div className="sh2-stage-shell" data-testid="star-cabin-stage">
          {v6PreviewEnabled ? (
            <V6PanoramicHouse
              state={effectiveState}
              dateKey={dateKey}
              isLocked={isLocked}
              onUpdateStarCabin={handleUpdateStarCabinSynced}
              onToggleCabinLamp={onToggleCabinLamp}
              onOpenShop={(tab) => setShopModalTab(tab)}
              onOpenWardrobe={() => {
                if (!unlockInfo.unlocked) return;
                setWardrobeOpen(true);
              }}
              onSelectDoll={handleSelectActiveDoll}
              onOpenGrowthHub={() => setActiveSubTab('achievements')}
              growthHubBadgeCount={claimableAchievementCount}
              onExitToV5={() => toggleV6Preview(false)}
              onSwitchToMap={onSwitchToMap}
            />
          ) : (
            <MigaTownHouse
              state={effectiveState}
              dateKey={dateKey}
              onUpdatePlacements={onUpdateTownPlacements}
              onEquipCabinItem={handleEquipCabinItemSynced}
              onSelectDoll={handleSelectActiveDoll}
              onChangeDollOutfit={handleUpdateDollOutfit}
              onToggleCabinLamp={onToggleCabinLamp}
              onOpenShop={(tab) => setShopModalTab(tab)}
              onOpenWardrobe={() => {
                if (!unlockInfo.unlocked) return;
                setWardrobeOpen(true);
              }}
              onOpenAchievements={() => setActiveSubTab('achievements')}
            />
          )}

          {/* Zero-height hidden compatibility slot controls (preserves legacy data-testid hooks without taking screen space) */}
          <div hidden aria-hidden="true" data-testid="cabin-slot-bar">
            {equippedStageSlots.map(({ slot, item }) => (
              <button
                key={slot}
                type="button"
                data-testid={`cabin-stage-item-${slot}`}
                onClick={() => {
                  if (slot === 'lamp') {
                    playTap(soundEnabled);
                    onToggleCabinLamp();
                    return;
                  }
                  if (!unlockInfo.unlocked) return;
                  setClassicBarExpanded(true);
                  setActiveClassicSlot((prev) => (prev === slot ? null : slot));
                }}
              >
                {item.name}
              </button>
            ))}
            <button
              type="button"
              data-testid="btn-toggle-classic-slot-bar"
              aria-expanded={classicBarExpanded}
              onClick={() => setClassicBarExpanded((v) => !v)}
            >
              {classicBarExpanded ? '收起槽位' : '展开槽位'}
            </button>
            {CABIN_SLOTS_META.map((meta) => (
              <button
                key={meta.slot}
                type="button"
                data-testid={`cabin-slot-tab-${meta.slot}`}
                disabled={!unlockInfo.unlocked}
                onClick={() => {
                  if (!unlockInfo.unlocked) return;
                  setClassicBarExpanded(true);
                  setActiveClassicSlot((prev) => (prev === meta.slot ? null : meta.slot));
                }}
              >
                {meta.label}
              </button>
            ))}
            {unlockInfo.unlocked && activeClassicSlot !== null && (
              <div data-testid={`cabin-slot-tray-${activeClassicSlot}`}>
                <span>{activeClassicSlotMeta?.label ?? '当前槽位'}</span>
                <button
                  type="button"
                  data-testid="btn-close-slot-tray"
                  onClick={() => setActiveClassicSlot(null)}
                >
                  收起
                </button>
                {activeClassicOwnedItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`cabin-equip-chip-${item.id}`}
                    onClick={() => handleClassicEquipClick(activeClassicSlot, item.id)}
                  >
                    {item.name}
                  </button>
                ))}
                {activeClassicSlot !== 'room' && (
                  <button
                    type="button"
                    data-testid={`cabin-unequip-${activeClassicSlot}`}
                    disabled={!equipped[activeClassicSlot]}
                    onClick={() => handleClassicEquipClick(activeClassicSlot, null)}
                  >
                    卸下
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== TAB 2: 成就与战绩馆 ==================== */}
      <div
        id="starhouse-panel-achievements"
        role="tabpanel"
        className="sh2-tabpanel"
        data-testid="starhouse-panel-achievements"
        hidden={activeSubTab !== 'achievements'}
      >
        {/* 24 Tiered Achievements Wall (6 Dimensions x 4 Tiers) */}
        <section className="card" data-testid="achievements-section">
          <div className="sh2-ach-summary">
            <div>
              <h3 className="star-section-title" style={{ margin: 0 }}>
                <AppIcon name="trophy" size={20} /> 24 项成长阶梯成就馆
              </h3>
              <span className="star-section-meta">
                已点亮 {unlockedAchievementCount} / {achievementProgressList.length} 项 · 达成终阶免费解锁 5 星限定奖杯
              </span>
            </div>
            {claimableAchievementCount > 0 && (
              <span className="sh2-subtab-badge alert">
                {claimableAchievementCount} 项奖励待一键领取
              </span>
            )}
          </div>

          {achievementFeedback && (
            <div
              className="feedback-banner info"
              style={{ marginTop: 10, marginBottom: 4 }}
              role="status"
            >
              {achievementFeedback}
            </div>
          )}

          <div
            className="sh2-ach-filters"
            role="group"
            aria-label="成就维度筛选"
            style={{ marginTop: 12, marginBottom: 14 }}
          >
            <button
              type="button"
              className={`sh2-ach-filter-pill ${achDimFilter === 'all' ? 'active' : ''}`}
              data-testid="ach-filter-all"
              onClick={() => {
                playTap(soundEnabled);
                setAchDimFilter('all');
              }}
            >
              全部 6 维 ({achievementProgressList.length})
            </button>
            {ACHIEVEMENT_DIMENSIONS.map((dim) => (
              <button
                key={dim.key}
                type="button"
                className={`sh2-ach-filter-pill ${achDimFilter === dim.key ? 'active' : ''}`}
                data-testid={`ach-filter-${dim.key}`}
                onClick={() => {
                  playTap(soundEnabled);
                  setAchDimFilter(dim.key);
                }}
              >
                {dim.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {achievementGroups.map(({ dim, items, unlockedInDim }) => (
              <div
                key={dim.key}
                className="sh2-ach-group"
                data-testid={`achievement-group-${dim.key}`}
              >
                <div className="sh2-ach-group-head">
                  <span className="sh2-ach-group-title">
                    <AppIcon name={dim.icon} size={20} />
                    <span>{dim.label}</span>
                  </span>
                  <span className="star-section-meta">
                    已点亮 {unlockedInDim} / {items.length}
                  </span>
                </div>

                <div className="sh2-ach-grid">
                  {items.map((entry) => {
                    const { def } = entry;
                    return (
                      <div
                        key={def.id}
                        className={`sh2-ach-card ${
                          entry.canClaim
                            ? 'is-claimable'
                            : entry.claimed
                              ? 'is-claimed'
                              : ''
                        }`}
                        data-testid={`achievement-card-${def.id}`}
                      >
                        <div className="sh2-ach-top">
                          <span
                            className={`sh2-ach-tier ${def.tier === 4 ? 'tier4' : ''}`}
                          >
                            {def.tier === 4 ? (
                              <Award size={12} />
                            ) : (
                              <Star size={11} />
                            )}
                            <span>{TIER_LABELS[def.tier]}</span>
                          </span>

                          {entry.claimed ? (
                            <span
                              className="sh2-ach-stamp"
                              data-testid={`achievement-claimed-stamp-${def.id}`}
                            >
                              <Check size={12} />
                              <span>已领奖</span>
                            </span>
                          ) : entry.canClaim ? (
                            <span className="sh2-subtab-badge alert">已达成</span>
                          ) : (
                            <span className="star-section-meta">{entry.pct}%</span>
                          )}
                        </div>

                        <div className="sh2-ach-title-row">
                          <AppIcon name={def.icon} size={28} />
                          <div className="sh2-ach-title">{def.title}</div>
                        </div>

                        <div className="sh2-ach-desc">{def.desc}</div>

                        <div className="sh2-ach-prog-row">
                          <span>进度</span>
                          <span>
                            {Math.min(entry.current, entry.target)} / {entry.target}{' '}
                            {def.unit}
                          </span>
                        </div>
                        <div className="sh2-ach-track">
                          <div
                            className={`sh2-ach-fill ${entry.unlocked ? 'done' : ''}`}
                            style={{ width: `${entry.pct}%` }}
                          />
                        </div>

                        <div className="sh2-ach-rewards">
                          {def.rewardCoins > 0 && (
                            <span className="sh2-reward-chip">
                              +{def.rewardCoins} 能量币
                            </span>
                          )}
                          {def.rewardGachaTokens > 0 && (
                            <span className="sh2-reward-chip gacha">
                              +{def.rewardGachaTokens} 扭蛋币
                            </span>
                          )}
                          {def.unlockItemName && (
                            <span className="sh2-reward-chip trophy">
                              5 星限定：{def.unlockItemName}
                            </span>
                          )}
                        </div>

                        {entry.canClaim ? (
                          <button
                            type="button"
                            className="sh2-claim-btn"
                            data-testid={`btn-claim-achievement-${def.id}`}
                            onClick={() => handleClaimAchievementClick(entry)}
                          >
                            <Sparkles size={15} />
                            <span>{buildClaimButtonLabel(entry)}</span>
                          </button>
                        ) : entry.claimed ? (
                          <div
                            className="sh2-ach-hint"
                            style={{ color: '#047857' }}
                          >
                            奖励已收入星屋钱包
                          </div>
                        ) : (
                          <div className="sh2-ach-hint">
                            还差 {Math.max(0, entry.target - entry.current)} {def.unit}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 7-Subject 4-Tier Mastery Star Rings */}
        <section className="card">
          <div className="star-section-head">
            <h3 className="star-section-title">
              <AppIcon name="star" size={20} /> 7 科四阶熟练度星环
            </h3>
            <span className="star-section-meta">探索中 · 熟悉 · 稳固</span>
          </div>

          <div className="mastery-grid">
            {subjectMasteries.map(({ key, icon, label, color, summary }) => {
              const stage = getMasteryStageLabel(summary.pct);
              const dashOffset =
                RING_CIRCUMFERENCE * (1 - Math.min(100, summary.pct) / 100);
              return (
                <div
                  key={key}
                  className="mastery-ring-card"
                  data-testid={`mastery-ring-${key}`}
                >
                  <div className="mastery-ring-wrap">
                    <svg
                      className="mastery-ring"
                      viewBox="0 0 96 96"
                      width="86"
                      height="86"
                      role="img"
                      aria-label={`${label}熟练度 ${summary.pct}%`}
                    >
                      <circle
                        cx="48"
                        cy="48"
                        r={RING_RADIUS}
                        fill="none"
                        stroke="#ebe5d8"
                        strokeWidth="9"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r={RING_RADIUS}
                        fill="none"
                        stroke={color}
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={RING_CIRCUMFERENCE}
                        strokeDashoffset={dashOffset}
                        transform="rotate(-90 48 48)"
                      />
                    </svg>
                    <div className="mastery-ring-center">
                      <span className="mastery-ring-pct">{summary.pct}%</span>
                    </div>
                  </div>

                  <div className="mastery-ring-info">
                    <div className="mastery-ring-head">
                      <span className="mastery-ring-name">
                        <AppIcon name={icon} size={22} />
                        <span>{label}</span>
                      </span>
                      <span className={`mastery-stage-tag ${stage.tone}`}>
                        {stage.text}
                      </span>
                    </div>
                    <div className="mastery-ring-counts">
                      <span style={{ whiteSpace: 'nowrap' }}>
                        稳固 {summary.mastered}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span style={{ whiteSpace: 'nowrap' }}>
                        熟悉 {summary.familiar}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span style={{ whiteSpace: 'nowrap' }}>
                        探索 {summary.learning}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Real Full-History Streak & Last 7 Days Footprint Calendar */}
        <section className="card">
          <div className="star-section-head">
            <h3 className="star-section-title">
              <AppIcon name="calendar" size={20} /> 最近 7 天探险足迹
            </h3>
            <span className="star-streak-pill" data-testid="full-streak-pill">
              <AppIcon name="flame" size={16} /> 连续打卡 {fullStreakDays} 天（全历史）
            </span>
          </div>

          <div className="streak-calendar" data-testid="streak-calendar">
            {recentDays.map((day) => {
              const count = state.dailyLevelsCleared?.[day.dateKey]?.length ?? 0;
              const shielded = Boolean(state.dailyRecords[day.dateKey]?.usedWeeklyShield);
              const metTarget = count >= dailyTarget || shielded;
              return (
                <div
                  key={day.dateKey}
                  className={`streak-day ${
                    count > 0 || shielded
                      ? metTarget
                        ? 'active gold'
                        : 'active flame'
                      : ''
                  } ${day.isToday ? 'today' : ''}`}
                >
                  <span className="streak-weekday">
                    {day.isToday ? '今天' : day.weekday}
                  </span>
                  <span className="streak-circle">
                    {metTarget ? (
                      <AppIcon name="star" size={19} />
                    ) : count > 0 ? (
                      <AppIcon name="flame" size={18} />
                    ) : (
                      '·'
                    )}
                  </span>
                  <span className="streak-count">
                    {count > 0 ? `${count} 关` : shielded ? '护航' : day.shortLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* ==================== TAB 3: 心愿兑换柜 ==================== */}
      <div
        id="starhouse-panel-wishes"
        role="tabpanel"
        className="sh2-tabpanel"
        data-testid="starhouse-panel-wishes"
        hidden={activeSubTab !== 'wishes'}
      >
        <section className="card" data-testid="star-house-wishlist">
          <div className="star-section-head">
            <h3 className="star-section-title">
              <AppIcon name="chest" size={20} /> 心愿兑换柜
            </h3>
            <span className="star-section-meta">
              达标后 0 扣币提交申请，由家长晚间在家长中心验收核销
            </span>
          </div>

          {notice && (
            <div
              className="feedback-banner info"
              style={{ marginTop: 0, marginBottom: 14 }}
            >
              {notice}
            </div>
          )}

          <div className="wish-progress-list">
            {state.wishlist.map((wish) => {
              const isPending = pendingWishIds.has(wish.id);
              const starNeed = wish.costStars;
              const coinNeed = wish.costCoins;
              const starPct =
                starNeed > 0
                  ? Math.min(100, Math.round((state.wallet.goldStars / starNeed) * 100))
                  : 100;
              const coinPct =
                coinNeed > 0
                  ? Math.min(100, Math.round((state.wallet.coins / coinNeed) * 100))
                  : 100;
              const overallPct =
                starNeed > 0 && coinNeed > 0
                  ? Math.round((starPct + coinPct) / 2)
                  : starNeed > 0
                    ? starPct
                    : coinPct;

              const canAfford =
                state.wallet.goldStars >= starNeed && state.wallet.coins >= coinNeed;
              const starLack = Math.max(0, starNeed - state.wallet.goldStars);
              const coinLack = Math.max(0, coinNeed - state.wallet.coins);

              return (
                <div key={wish.id} className="wish-progress-card">
                  <div className="wish-progress-top">
                    <div className="wish-progress-info">
                      <div className="wish-progress-title">{wish.title}</div>
                      <div className="wish-progress-req">
                        {starNeed > 0 && (
                          <span className="wish-inline-cost">
                            <AppIcon name="star" size={14} /> {starNeed} 金星
                          </span>
                        )}
                        {coinNeed > 0 && (
                          <span className="wish-inline-cost">
                            <AppIcon name="coin" size={14} /> {coinNeed} 能量币
                          </span>
                        )}
                        {wish.note && (
                          <span className="wish-progress-note">· {wish.note}</span>
                        )}
                      </div>
                    </div>

                    <div className="wish-progress-action">
                      {isPending ? (
                        <span
                          className="wish-pending-pill"
                          data-testid={`wish-pending-${wish.id}`}
                        >
                          <AppIcon name="hourglass" size={15} />
                          <span>已申请，等家长今晚验收核销</span>
                        </span>
                      ) : canAfford ? (
                        <button
                          type="button"
                          className="quest-btn-3d amber sm"
                          data-testid={`btn-request-wish-${wish.id}`}
                          onClick={() => {
                            playTap(soundEnabled);
                            onSubmitWishRequest(wish.id);
                          }}
                        >
                          <AppIcon name="sparkle" size={16} />
                          <span>申请今晚兑现</span>
                        </button>
                      ) : (
                        <span className="wish-lack-pill">
                          <span>还差</span>
                          {starLack > 0 && (
                            <span className="wish-inline-cost">
                              <AppIcon name="star" size={14} /> {starLack} 金星
                            </span>
                          )}
                          {starLack > 0 && coinLack > 0 && (
                            <span aria-hidden="true">/</span>
                          )}
                          {coinLack > 0 && (
                            <span className="wish-inline-cost">
                              <AppIcon name="coin" size={14} /> {coinLack} 币
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="progress-track wish-bar-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${overallPct}%`,
                        background: canAfford ? '#d97706' : '#0f766e',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {state.redemptions.length > 0 && (
            <div className="wish-history-box">
              <div className="wish-history-title">最近已兑现的心愿</div>
              {state.redemptions.slice(0, 5).map((r) => (
                <div key={r.id} className="wish-history-row">
                  <span className="wish-inline-cost">
                    <AppIcon name="check" size={14} />
                    <span>
                      {r.dateKey} · <strong>{r.rewardTitle}</strong>
                    </span>
                  </span>
                  <span className="wish-history-cost">
                    {r.costStars > 0 && (
                      <span className="wish-inline-cost">
                        <AppIcon name="star" size={14} />
                        <span>{r.costStars}</span>
                      </span>
                    )}
                    {r.costCoins > 0 && (
                      <span className="wish-inline-cost">
                        <AppIcon name="coin" size={14} />
                        <span>{r.costCoins}</span>
                      </span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Mounted 14-Layer Sweet-Cool Wardrobe Modal */}
      {!isLocked && wardrobeOpen && (
        <WardrobeModal
          coins={state.wallet.coins}
          ownedItemIds={cabin.ownedItemIds ?? [...STARTER_CABIN_ITEM_IDS]}
          activeDollId={localActiveDollId}
          dollOutfits={effectiveState.starCabin?.dollOutfits}
          soundEnabled={soundEnabled}
          onSelectDoll={handleSelectActiveDoll}
          onChangeOutfit={handleUpdateDollOutfit}
          onBuyWardrobeItem={
            onBuyWardrobeItem || onUnlockDollCharacter
              ? handleWardrobePurchase
              : undefined
          }
          onOpenGacha={() => {
            setWardrobeOpen(false);
            setShopModalTab('gacha');
          }}
          onClose={() => setWardrobeOpen(false)}
        />
      )}

      {/* Mounted 3/4/5-Star Gacha & 20-Category 600-Item Department Store Modal */}
      {!isLocked && shopModalTab !== null && (
        <CabinShopModal
          state={effectiveState}
          initialTab={shopModalTab}
          activeDollId={localActiveDollId}
          onBuyCabinItem={onBuyCabinItem}
          onRollCabinGacha={onRollCabinGacha}
          onEquipCabinItem={handleEquipCabinItemSynced}
          onBuyWardrobeItem={
            onBuyWardrobeItem || onUnlockDollCharacter
              ? handleWardrobePurchase
              : undefined
          }
          onEquipWardrobeItem={handleEquipWardrobeFromShop}
          onOpenWardrobe={() => {
            if (!unlockInfo.unlocked) return;
            setShopModalTab(null);
            setWardrobeOpen(true);
          }}
          onOpenAchievements={() => {
            setShopModalTab(null);
            setActiveSubTab('achievements');
          }}
          onClose={handleCloseShopModal}
        />
      )}
    </div>
  );
};
