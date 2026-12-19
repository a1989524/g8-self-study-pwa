import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Filter,
  Gift,
  Home,
  Layers,
  LayoutGrid,
  Palette,
  Play,
  Search,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import {
  CABIN_CATALOG,
  CABIN_ITEM_BY_ID,
  CABIN_SLOTS_META,
  DEFAULT_STAR_CABIN,
  SHOP_20_CATEGORIES,
  SHOP_CATEGORY_BY_ID,
  STARTER_CABIN_ITEM_IDS,
  type ExpandedCabinItemDef,
  type ShopCategoryId,
} from '../data/cabinCatalog';
import {
  DOLL_CHARACTER_BY_ID,
  DOLL_SLOT_META_BY_ID,
  DOLL_WARDROBE_BY_ID,
  DOLL_WARDROBE_CATALOG,
  getDollOutfitForCharacter,
  getStarterWardrobeIds,
  LEGACY_MASCOT_TO_WARDROBE_MAP,
  mapLegacyMascotItemsToWardrobe,
  type DollLayerSlot,
  type DollWardrobeItemDef,
} from '../core/dollRig';
import { GACHA_COIN_COST } from '../core/rewardEngine';
import {
  playGachaShake,
  playPlaceFurniture,
  playTap,
} from '../core/soundEngine';
import type {
  AppStateV1,
  CabinItemDef,
  CabinRarity,
  CabinSlotId,
  GachaStarTier,
} from '../core/types';
import { AppIcon } from './AppIcon';
import { GachaCinemaOverlay } from './cabin/GachaCinemaOverlay';
import { WardrobeItemSwatch } from './cabin/PaperDollRenderer';
import {
  buildAllShopSwatchGroups,
  isV6ShopSwatchEnabled,
  resolveCabinPreviewAssetPath,
  type ShopSwatchGroup,
  type ShopSwatchVariant,
} from '../data/v6ShopSwatches';
import '../styles/v6-shop-swatch.css';

export interface CabinShopModalProps {
  state: AppStateV1;
  initialTab: 'gacha' | 'shop';
  activeDollId?: string;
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
  onBuyWardrobeItem?: (
    itemId: string,
    priceCoins: number
  ) => { ok: boolean; reason?: string };
  onEquipWardrobeItem?: (
    slot: DollLayerSlot,
    itemId: string
  ) => { ok: boolean; reason?: string };
  onClose: () => void;
  onOpenWardrobe?: () => void;
  onOpenAchievements?: () => void;
}

type ShopGroupKey = 'all' | 'cabin' | 'wardrobe' | 'achievement';
type StarFilterKey = 'all' | 3 | 4 | 5;

type UnifiedShopEntry =
  | {
      kind: 'cabin';
      id: string;
      name: string;
      description: string;
      priceCoins: number;
      starTier: GachaStarTier;
      shopCategoryId: ShopCategoryId;
      isAchievementExclusive: boolean;
      cabinItem: ExpandedCabinItemDef;
    }
  | {
      kind: 'wardrobe';
      id: string;
      name: string;
      description: string;
      priceCoins: number;
      starTier: GachaStarTier;
      shopCategoryId: ShopCategoryId;
      isAchievementExclusive: boolean;
      wardrobeItem: DollWardrobeItemDef;
    };

const RARITY_LABELS: Record<CabinRarity, string> = {
  starter: '初始珍藏',
  cozy: '暖心好物',
  rare: '星光稀有',
};

const SLOT_LABELS: Record<CabinSlotId, string> = Object.fromEntries(
  CABIN_SLOTS_META.map((meta) => [meta.slot, meta.label])
) as Record<CabinSlotId, string>;

const INITIAL_ALL_RENDER_LIMIT = 60;

function resolveItemStarTier(item: CabinItemDef): GachaStarTier {
  if (item.starTier === 3 || item.starTier === 4 || item.starTier === 5) {
    return item.starTier;
  }
  if (item.rarity === 'rare') {
    return item.priceCoins >= 50 ? 5 : 4;
  }
  return 3;
}

function getStarTierStyle(tier: GachaStarTier): {
  label: string;
  bg: string;
  color: string;
  border: string;
} {
  if (tier === 5) {
    return {
      label: '5 星',
      bg: 'linear-gradient(135deg, #FEF3C7 0%, #FBCFE8 60%, #E9D5FF 100%)',
      color: '#9A3412',
      border: '#F59E0B',
    };
  }
  if (tier === 4) {
    return {
      label: '4 星',
      bg: 'linear-gradient(135deg, #F3E8FF 0%, #FCE7F3 100%)',
      color: '#6B21A8',
      border: '#A855F7',
    };
  }
  return {
    label: '3 星',
    bg: 'linear-gradient(135deg, #E0F2FE 0%, #DBEAFE 100%)',
    color: '#0369A1',
    border: '#38BDF8',
  };
}

export const CabinShopModal: React.FC<CabinShopModalProps> = ({
  state,
  initialTab,
  activeDollId,
  onBuyCabinItem,
  onRollCabinGacha,
  onEquipCabinItem,
  onBuyWardrobeItem,
  onEquipWardrobeItem,
  onClose,
  onOpenWardrobe,
  onOpenAchievements,
}) => {
  const [activeTab, setActiveTab] = useState<'gacha' | 'shop'>(initialTab);
  const [activeGroup, setActiveGroup] = useState<ShopGroupKey>('all');
  const [activeCategoryId, setActiveCategoryId] = useState<ShopCategoryId | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [starFilter, setStarFilter] = useState<StarFilterKey>('all');
  const [onlyUnowned, setOnlyUnowned] = useState<boolean>(false);
  const [renderLimit, setRenderLimit] = useState<number>(INITIAL_ALL_RENDER_LIMIT);
  const [viewMode, setViewMode] = useState<'swatch' | 'flat'>(() =>
    isV6ShopSwatchEnabled() ? 'swatch' : 'flat'
  );
  const [selectedSwatchByGroup, setSelectedSwatchByGroup] = useState<Record<string, string>>({});
  const [manualOverrideQuery, setManualOverrideQuery] = useState<Record<string, string>>({});

  const [wonItem, setWonItem] = useState<ExpandedCabinItemDef | null>(null);
  const [wonStarTier, setWonStarTier] = useState<GachaStarTier>(3);
  const [revealSeq, setRevealSeq] = useState(0);
  const [showCinema, setShowCinema] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const shakeTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const showCinemaRef = useRef(showCinema);
  showCinemaRef.current = showCinema;

  const cabin = state.starCabin ?? DEFAULT_STAR_CABIN;
  const equipped = cabin.equipped ?? DEFAULT_STAR_CABIN.equipped;
  const soundEnabled = state.settings.soundEnabled;
  const gachaTokens = state.wallet.gachaTokens ?? 0;

  const resolvedDollId =
    activeDollId && DOLL_CHARACTER_BY_ID[activeDollId]
      ? activeDollId
      : cabin.activeDollId && DOLL_CHARACTER_BY_ID[cabin.activeDollId]
        ? cabin.activeDollId
        : 'berry';
  const activeDollOutfit = useMemo(
    () => getDollOutfitForCharacter(cabin.dollOutfits, resolvedDollId),
    [cabin.dollOutfits, resolvedDollId]
  );

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setRenderLimit(INITIAL_ALL_RENDER_LIMIT);
  }, [activeGroup, activeCategoryId, searchQuery, starFilter, onlyUnowned]);

  useEffect(() => {
    setManualOverrideQuery({});
  }, [searchQuery]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showCinemaRef.current) {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  const ownedWardrobeSet = useMemo(
    () =>
      new Set([
        ...getStarterWardrobeIds(),
        ...mapLegacyMascotItemsToWardrobe(cabin.ownedItemIds ?? []),
      ]),
    [cabin.ownedItemIds]
  );

  const ownedCabinSet = useMemo(() => {
    const base = new Set([
      ...STARTER_CABIN_ITEM_IDS,
      ...(cabin.ownedItemIds ?? []).filter((id) => Boolean(CABIN_ITEM_BY_ID[id])),
    ]);
    // Sync legacy acc-* items with their dw-* wardrobe twins so users never double-buy
    for (const [legacyId, dwId] of Object.entries(LEGACY_MASCOT_TO_WARDROBE_MAP)) {
      if (ownedWardrobeSet.has(dwId) && CABIN_ITEM_BY_ID[legacyId]) {
        base.add(legacyId);
      }
    }
    return base;
  }, [cabin.ownedItemIds, ownedWardrobeSet]);

  // Unified 600-item master catalog (360 cabin + 240 wardrobe)
  const allUnifiedItems = useMemo<UnifiedShopEntry[]>(() => {
    const cabinEntries: UnifiedShopEntry[] = CABIN_CATALOG.map((item) => ({
      kind: 'cabin',
      id: item.id,
      name: item.name,
      description: item.description,
      priceCoins: item.priceCoins,
      starTier: resolveItemStarTier(item),
      shopCategoryId: item.shopCategoryId ?? 'cat-decor',
      isAchievementExclusive: item.acquireMode === 'achievement',
      cabinItem: item,
    }));
    const wardrobeEntries: UnifiedShopEntry[] = DOLL_WARDROBE_CATALOG.map((item) => ({
      kind: 'wardrobe',
      id: item.id,
      name: item.name,
      description: item.description,
      priceCoins: item.priceCoins,
      starTier: item.starTier,
      shopCategoryId: item.shopCategoryId ?? 'cat-headwear',
      isAchievementExclusive: item.acquireMode === 'achievement',
      wardrobeItem: item,
    }));
    return [...cabinEntries, ...wardrobeEntries];
  }, []);

  const totalOwned600 = useMemo(() => {
    let count = 0;
    for (const entry of allUnifiedItems) {
      if (entry.kind === 'cabin' ? ownedCabinSet.has(entry.id) : ownedWardrobeSet.has(entry.id)) {
        count += 1;
      }
    }
    return count;
  }, [allUnifiedItems, ownedCabinSet, ownedWardrobeSet]);

  const ownedCountByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const entry of allUnifiedItems) {
      const owned =
        entry.kind === 'cabin' ? ownedCabinSet.has(entry.id) : ownedWardrobeSet.has(entry.id);
      if (owned) {
        counts[entry.shopCategoryId] = (counts[entry.shopCategoryId] ?? 0) + 1;
      }
    }
    return counts;
  }, [allUnifiedItems, ownedCabinSet, ownedWardrobeSet]);

  const visibleCategoryMetas = useMemo(() => {
    if (activeGroup === 'cabin') {
      return SHOP_20_CATEGORIES.filter((c) => c.group === 'cabin');
    }
    if (activeGroup === 'wardrobe') {
      return SHOP_20_CATEGORIES.filter((c) => c.group === 'wardrobe');
    }
    return SHOP_20_CATEGORIES;
  }, [activeGroup]);

  // Gacha pool excludes starter items and achievement-exclusive trophies (aligned with rewardEngine.rollCabinGacha)
  const gachaPoolItems = useMemo(
    () =>
      CABIN_CATALOG.filter(
        (item) => item.acquireMode !== 'achievement' && item.acquireMode !== 'starter'
      ),
    []
  );

  const unownedGachaItems = useMemo(
    () => gachaPoolItems.filter((item) => !ownedCabinSet.has(item.id)),
    [gachaPoolItems, ownedCabinSet]
  );

  const remainingTierCounts = useMemo(() => {
    let t3 = 0;
    let t4 = 0;
    let t5 = 0;
    for (const item of unownedGachaItems) {
      const tier = resolveItemStarTier(item);
      if (tier === 5) t5 += 1;
      else if (tier === 4) t4 += 1;
      else t3 += 1;
    }
    return { t3, t4, t5 };
  }, [unownedGachaItems]);

  const filteredShopItems = useMemo(() => {
    const kw = searchQuery.trim().toLowerCase();
    return allUnifiedItems.filter((entry) => {
      if (activeGroup === 'achievement') {
        if (!entry.isAchievementExclusive) return false;
      } else if (activeGroup === 'cabin') {
        if (entry.kind !== 'cabin') return false;
      } else if (activeGroup === 'wardrobe') {
        if (entry.kind !== 'wardrobe') return false;
      }

      if (activeCategoryId && entry.shopCategoryId !== activeCategoryId) {
        return false;
      }

      if (starFilter !== 'all' && entry.starTier !== starFilter) {
        return false;
      }

      if (onlyUnowned) {
        const owned =
          entry.kind === 'cabin'
            ? ownedCabinSet.has(entry.id)
            : ownedWardrobeSet.has(entry.id);
        if (owned) return false;
      }

      if (kw.length > 0) {
        const catLabel = SHOP_CATEGORY_BY_ID[entry.shopCategoryId]?.label ?? '';
        const haystack = `${entry.name} ${entry.description} ${catLabel}`.toLowerCase();
        if (!haystack.includes(kw)) return false;
      }

      return true;
    });
  }, [
    activeCategoryId,
    activeGroup,
    allUnifiedItems,
    onlyUnowned,
    ownedCabinSet,
    ownedWardrobeSet,
    searchQuery,
    starFilter,
  ]);

  const shouldSliceList =
    activeCategoryId === null &&
    searchQuery.trim().length === 0 &&
    filteredShopItems.length > renderLimit;
  const displayedShopItems = shouldSliceList
    ? filteredShopItems.slice(0, renderLimit)
    : filteredShopItems;

  const allSwatchGroups = useMemo<ShopSwatchGroup[]>(() => buildAllShopSwatchGroups(), []);

  interface ResolvedSwatchCard {
    group: ShopSwatchGroup;
    visibleVariants: readonly ShopSwatchVariant[];
    activeVariant: ShopSwatchVariant;
    ownedInGroup: number;
    searchHitIds: ReadonlySet<string>;
  }

  const filteredSwatchCards = useMemo<ResolvedSwatchCard[]>(() => {
    const kw = searchQuery.trim().toLowerCase();
    const narrowedByAttribute =
      starFilter !== 'all' || onlyUnowned || activeGroup === 'achievement';

    const result: ResolvedSwatchCard[] = [];
    for (const group of allSwatchGroups) {
      if (activeGroup === 'cabin' && group.kind !== 'cabin') continue;
      if (activeGroup === 'wardrobe' && group.kind !== 'wardrobe') continue;
      if (activeCategoryId && group.shopCategoryId !== activeCategoryId) continue;

      const isVariantOwned = (v: ShopSwatchVariant): boolean =>
        v.kind === 'cabin' ? ownedCabinSet.has(v.id) : ownedWardrobeSet.has(v.id);

      const eligibleVariants = group.variants.filter((v) => {
        if (activeGroup === 'achievement' && !v.isAchievementExclusive) return false;
        if (starFilter !== 'all' && v.starTier !== starFilter) return false;
        if (onlyUnowned && isVariantOwned(v)) return false;
        return true;
      });
      if (eligibleVariants.length === 0) continue;

      const catLabel = SHOP_CATEGORY_BY_ID[group.shopCategoryId]?.label ?? '';
      const groupMetaHaystack = `${group.baseTitle} ${catLabel}`.toLowerCase();
      const groupMetaMatched = kw.length > 0 && groupMetaHaystack.includes(kw);

      const searchHitIds = new Set<string>();
      if (kw.length > 0) {
        for (const v of eligibleVariants) {
          const vHaystack = `${v.name} ${v.description} ${v.swatchLabel} ${v.id}`.toLowerCase();
          if (vHaystack.includes(kw)) {
            searchHitIds.add(v.id);
          }
        }
        if (searchHitIds.size === 0 && !groupMetaMatched) {
          continue;
        }
      }

      const visibleVariants = narrowedByAttribute ? eligibleVariants : group.variants;

      const pickedId = selectedSwatchByGroup[group.groupId];
      const pickStillValidForSearch =
        kw.length === 0 || manualOverrideQuery[group.groupId] === kw;
      const pickedVariant =
        pickedId && pickStillValidForSearch
          ? visibleVariants.find((v) => v.id === pickedId)
          : undefined;

      let activeVariant: ShopSwatchVariant;
      if (pickedVariant) {
        activeVariant = pickedVariant;
      } else if (kw.length > 0 && searchHitIds.size > 0) {
        activeVariant =
          visibleVariants.find((v) => searchHitIds.has(v.id)) ?? visibleVariants[0]!;
      } else {
        activeVariant =
          visibleVariants.find((v) => v.id === group.defaultVariantId) ?? visibleVariants[0]!;
      }

      let ownedInGroup = 0;
      for (const v of group.variants) {
        if (isVariantOwned(v)) ownedInGroup += 1;
      }

      result.push({
        group,
        visibleVariants,
        activeVariant,
        ownedInGroup,
        searchHitIds,
      });
    }
    return result;
  }, [
    activeCategoryId,
    activeGroup,
    allSwatchGroups,
    manualOverrideQuery,
    onlyUnowned,
    ownedCabinSet,
    ownedWardrobeSet,
    searchQuery,
    selectedSwatchByGroup,
    starFilter,
  ]);

  const handleSelectSwatchVariant = useCallback(
    (groupId: string, variantId: string) => {
      playTap(soundEnabled);
      const kw = searchQuery.trim().toLowerCase();
      setSelectedSwatchByGroup((prev) =>
        prev[groupId] === variantId ? prev : { ...prev, [groupId]: variantId }
      );
      if (kw.length > 0) {
        setManualOverrideQuery((prev) => ({ ...prev, [groupId]: kw }));
      }
    },
    [searchQuery, soundEnabled]
  );

  const canRollWithToken = gachaTokens >= 1;
  const canRollWithCoins = !canRollWithToken && state.wallet.coins >= GACHA_COIN_COST;
  const canRollGacha = unownedGachaItems.length > 0 && (canRollWithToken || canRollWithCoins);

  const handleRollGacha = useCallback(() => {
    if (!canRollGacha) {
      return;
    }
    const res = onRollCabinGacha();
    if (!res.ok) {
      setFeedbackMsg(res.reason ?? '暂时无法开启扭蛋，请稍后再试。');
      return;
    }
    const item = res.itemId ? CABIN_ITEM_BY_ID[res.itemId] ?? null : null;
    const resolvedTier: GachaStarTier =
      res.starTier ?? (item ? resolveItemStarTier(item) : 3);
    setWonItem(item);
    setWonStarTier(resolvedTier);
    setRevealSeq((n) => n + 1);
    setShowCinema(Boolean(item));
    setFeedbackMsg(null);
    setIsShaking(true);
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(() => {
      setIsShaking(false);
      shakeTimerRef.current = null;
    }, 320);
  }, [canRollGacha, onRollCabinGacha]);

  const handleEquipWonItem = useCallback(() => {
    if (!wonItem) return;
    const res = onEquipCabinItem(wonItem.slot, wonItem.id);
    if (res.ok) {
      playPlaceFurniture(soundEnabled);
      setFeedbackMsg(`已把「${wonItem.name}」摆进大房子啦！`);
    } else if (res.reason) {
      setFeedbackMsg(res.reason);
    }
  }, [onEquipCabinItem, soundEnabled, wonItem]);

  const equipLegacyTwinIfPresent = useCallback(
    (itemId: string) => {
      const twinDwId = LEGACY_MASCOT_TO_WARDROBE_MAP[itemId];
      const twinDef = twinDwId ? DOLL_WARDROBE_BY_ID[twinDwId] : undefined;
      if (twinDef && onEquipWardrobeItem) {
        onEquipWardrobeItem(twinDef.slot, twinDef.id);
      }
    },
    [onEquipWardrobeItem]
  );

  const handleShopBuyAndEquipCabin = (item: ExpandedCabinItemDef) => {
    if (item.acquireMode === 'achievement') {
      setFeedbackMsg('该 5 星限定奖杯由成就馆达成免费解锁，商店不售。');
      return;
    }
    const buyRes = onBuyCabinItem(item.id);
    if (!buyRes.ok) {
      setFeedbackMsg(buyRes.reason ?? '能量币不足，继续闯关再来买吧。');
      return;
    }
    const equipRes = onEquipCabinItem(item.slot, item.id);
    equipLegacyTwinIfPresent(item.id);
    playPlaceFurniture(soundEnabled);
    if (equipRes.ok) {
      setFeedbackMsg(`已买下并摆上「${item.name}」！`);
    } else {
      setFeedbackMsg(`已买下「${item.name}」！`);
    }
  };

  const handleShopEquipCabin = (item: ExpandedCabinItemDef) => {
    const res = onEquipCabinItem(item.slot, item.id);
    equipLegacyTwinIfPresent(item.id);
    if (res.ok) {
      playPlaceFurniture(soundEnabled);
      setFeedbackMsg(`已为星屋换上「${item.name}」！`);
    } else if (res.reason) {
      setFeedbackMsg(res.reason);
    }
  };

  const handleShopBuyAndWearWardrobe = (item: DollWardrobeItemDef) => {
    if (item.acquireMode === 'achievement') {
      setFeedbackMsg('该 5 星限定穿搭由成就馆达成免费解锁，商店不售。');
      return;
    }
    if (!onBuyWardrobeItem) {
      setFeedbackMsg('穿搭直购通道暂未开启，可前往魔法换装间试穿。');
      return;
    }
    const buyRes = onBuyWardrobeItem(item.id, item.priceCoins);
    if (!buyRes.ok) {
      setFeedbackMsg(buyRes.reason ?? '能量币不足，继续闯关再来买吧。');
      return;
    }
    playPlaceFurniture(soundEnabled);
    if (onEquipWardrobeItem) {
      const equipRes = onEquipWardrobeItem(item.slot, item.id);
      setFeedbackMsg(equipRes.reason ?? `已买下并穿戴「${item.name}」！`);
    } else {
      setFeedbackMsg(`已买下「${item.name}」，可前往魔法换装间换上！`);
    }
  };

  const handleShopWearWardrobe = (item: DollWardrobeItemDef) => {
    if (onEquipWardrobeItem) {
      const equipRes = onEquipWardrobeItem(item.slot, item.id);
      playPlaceFurniture(soundEnabled);
      setFeedbackMsg(equipRes.reason ?? `已为小伙伴穿戴「${item.name}」！`);
    } else if (onOpenWardrobe) {
      onOpenWardrobe();
    }
  };

  const handleCloseModal = () => {
    setShowCinema(false);
    onClose();
  };

  const allCollected = unownedGachaItems.length === 0;
  const wonItemEquipped = wonItem ? equipped[wonItem.slot] === wonItem.id : false;

  const pity4 = Math.min(4, Math.max(0, Math.floor(cabin.gachaPity4 ?? 0)));
  const pity5 = Math.min(9, Math.max(0, Math.floor(cabin.gachaPity5 ?? 0)));
  const pity4Remain = Math.max(1, 5 - pity4);
  const pity5Remain = Math.max(1, 10 - pity5);
  const pity4Pct = Math.min(100, Math.round((pity4 / 5) * 100));
  const pity5Pct = Math.min(100, Math.round((pity5 / 10) * 100));

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="星屋扭蛋机与 20 大类百货商店"
      data-testid="cabin-shop-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget && !showCinema) handleCloseModal();
      }}
    >
      <style>{`
        .csm-economy-guide {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 7px 12px;
          border-radius: 12px;
          background: linear-gradient(135deg, #FEFCE8 0%, #FAF5FF 60%, #F0FDFA 100%);
          border: 1px solid #E9D5FF;
          color: #4C1D95;
          font-size: 0.76rem;
          font-weight: 700;
          line-height: 1.4;
          text-align: center;
        }
        .csm-pity-card {
          border-radius: 16px;
          padding: 12px 14px;
          background: linear-gradient(145deg, #FAF5FF 0%, #FFFDF9 55%, #FDF2F8 100%);
          border: 1.5px solid #DDD6FE;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .csm-odds-row {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
        }
        .csm-odd-pill {
          border-radius: 12px;
          padding: 7px 9px;
          border: 1.5px solid transparent;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .csm-odd-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 4px;
          font-size: 0.8rem;
          font-weight: 800;
        }
        .csm-odd-title {
          display: inline-flex;
          align-items: center;
          gap: 3px;
        }
        .csm-odd-sub {
          font-size: 0.72rem;
          font-weight: 700;
          opacity: 0.88;
        }
        .csm-pity-bars {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }
        .csm-pity-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .csm-pity-label {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          font-size: 0.76rem;
          font-weight: 800;
          color: #334155;
        }
        .csm-pity-track {
          height: 8px;
          border-radius: 999px;
          background: #E2E8F0;
          overflow: hidden;
        }
        .csm-pity-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 0.25s ease;
        }
        .csm-pity-fill.tier4 {
          background: linear-gradient(90deg, #8B5CF6 0%, #EC4899 100%);
        }
        .csm-pity-fill.tier5 {
          background: linear-gradient(90deg, #F59E0B 0%, #EC4899 65%, #A855F7 100%);
        }
        .csm-tier-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 2px 8px;
          border-radius: 999px;
          font-size: 0.73rem;
          font-weight: 800;
          border: 1px solid transparent;
          white-space: nowrap;
        }
        .csm-reveal-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 2px;
        }
        .csm-replay-btn {
          min-height: 38px;
          padding: 6px 11px;
          border-radius: 12px;
          border: 1.5px solid #DDD6FE;
          background: #FAF5FF;
          color: #6D28D9;
          font-size: 0.78rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
        }
        .csm-replay-btn:hover {
          background: #F3E8FF;
        }
        .csm-dept-summary {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 9px 12px;
          border-radius: 14px;
          background: linear-gradient(135deg, #FAF5FF 0%, #FFFDF9 55%, #FDF2F8 100%);
          border: 1.5px solid #DDD6FE;
        }
        .csm-dept-count {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.84rem;
          font-weight: 800;
          color: #4C1D95;
        }
        .csm-cat-scroll {
          display: flex;
          flex-wrap: nowrap;
          overflow-x: auto;
          gap: 6px;
          padding: 2px 2px 6px;
          scrollbar-width: thin;
          -webkit-overflow-scrolling: touch;
        }
        .csm-cat-pill {
          flex: 0 0 auto;
          min-height: 34px;
          padding: 5px 11px;
          border-radius: 999px;
          border: 1.5px solid #E2E8F0;
          background: #FFFFFF;
          color: #475569;
          font-size: 0.76rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.14s ease;
        }
        .csm-cat-pill:hover {
          border-color: #C084FC;
          color: #6D28D9;
        }
        .csm-cat-pill.active {
          background: linear-gradient(135deg, #6D28D9 0%, #EC4899 100%);
          border-color: #7C3AED;
          color: #FFFDF9;
        }
        .csm-cat-pill-cnt {
          padding: 1px 6px;
          border-radius: 999px;
          font-size: 0.68rem;
          font-weight: 800;
          background: rgba(109, 40, 217, 0.1);
          color: #6D28D9;
        }
        .csm-cat-pill.active .csm-cat-pill-cnt {
          background: rgba(255, 255, 255, 0.24);
          color: #FFFDF9;
        }
        .csm-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .csm-search-box {
          flex: 1 1 210px;
          position: relative;
          display: flex;
          align-items: center;
        }
        .csm-search-icon {
          position: absolute;
          left: 10px;
          color: #94A3B8;
          pointer-events: none;
        }
        .csm-search-input {
          width: 100%;
          min-height: 36px;
          padding: 6px 30px 6px 32px;
          border-radius: 11px;
          border: 1.5px solid #DDD6FE;
          background: #FFFFFF;
          color: #1E1B2E;
          font-size: 0.8rem;
          font-weight: 600;
          outline: none;
        }
        .csm-search-input:focus {
          border-color: #7C3AED;
          box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.12);
        }
        .csm-search-clear {
          position: absolute;
          right: 6px;
          border: none;
          background: transparent;
          color: #64748B;
          cursor: pointer;
          display: inline-flex;
          padding: 3px;
        }
        .csm-subfilters {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 5px;
        }
        .csm-mini-pill {
          min-height: 32px;
          padding: 4px 9px;
          border-radius: 9px;
          border: 1.5px solid #E2E8F0;
          background: #F8FAFC;
          color: #475569;
          font-size: 0.74rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          cursor: pointer;
        }
        .csm-mini-pill.active {
          background: #4C1D95;
          border-color: #4C1D95;
          color: #FFFDF9;
        }
        .csm-outfit-banner {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 9px 12px;
          border-radius: 14px;
          background: linear-gradient(135deg, #FAF5FF 0%, #FDF2F8 100%);
          border: 1.5px solid #DDD6FE;
          color: #4C1D95;
          font-size: 0.8rem;
          font-weight: 700;
        }
        .csm-wardrobe-jump {
          min-height: 34px;
          padding: 5px 12px;
          border-radius: 10px;
          border: 1.5px solid #A855F7;
          background: linear-gradient(135deg, #6D28D9 0%, #EC4899 100%);
          color: #FFFDF9;
          font-size: 0.76rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
        }
        .csm-ach-exclusive-box {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 4px;
        }
        .csm-ach-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          border-radius: 10px;
          background: linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%);
          border: 1px solid #F59E0B;
          color: #92400E;
          font-size: 0.72rem;
          font-weight: 800;
          text-align: right;
          line-height: 1.3;
        }
        .csm-ach-jump-btn {
          min-height: 32px;
          padding: 3px 9px;
          border-radius: 9px;
          border: 1px solid #C084FC;
          background: #FAF5FF;
          color: #6B21A8;
          font-size: 0.73rem;
          font-weight: 800;
          cursor: pointer;
        }
        .csm-item-card-tier5 {
          border-color: #F59E0B !important;
          background: linear-gradient(180deg, #FFFBEB 0%, #FFFFFF 55%) !important;
        }
        .csm-load-more-row {
          display: flex;
          justify-content: center;
          gap: 10px;
          padding: 12px 0 4px;
        }
        .csm-empty-state {
          padding: 28px 16px;
          text-align: center;
          color: #64748B;
          font-size: 0.86rem;
          font-weight: 700;
        }
        @media (max-width: 620px) {
          .csm-odds-row {
            grid-template-columns: 1fr;
          }
          .csm-pity-bars {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="modal-panel cabin-shop-modal-panel">
        <div className="modal-header">
          <div className="cabin-modal-title">
            <AppIcon name="cabin" size={22} />
            <span>星屋扭蛋与 20 类百货屋</span>
          </div>

          <div className="cabin-modal-header-right">
            <span className="cabin-modal-wallet-pill coin">
              <AppIcon name="coin" size={16} />
              <span>{state.wallet.coins}</span>
            </span>
            <span className="cabin-modal-wallet-pill gacha">
              <AppIcon name="gacha" size={16} />
              <span>{gachaTokens}</span>
            </span>
            <button
              type="button"
              className="btn btn-ghost modal-close-btn"
              data-testid="btn-close-cabin-shop"
              aria-label="关闭星屋好物屋"
              onClick={() => {
                playTap(soundEnabled);
                handleCloseModal();
              }}
            >
              <X size={16} />
              <span>关闭</span>
            </button>
          </div>
        </div>

        <div className="cabin-modal-tabs" role="tablist" aria-label="星屋商店功能切换">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'gacha'}
            className={`cabin-modal-tab ${activeTab === 'gacha' ? 'active' : ''}`}
            data-testid="tab-cabin-gacha"
            onClick={() => {
              playTap(soundEnabled);
              setFeedbackMsg(null);
              setActiveTab('gacha');
            }}
          >
            <Gift size={17} />
            <span>星光扭蛋机</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'shop'}
            className={`cabin-modal-tab ${activeTab === 'shop' ? 'active' : ''}`}
            data-testid="tab-cabin-shop"
            onClick={() => {
              playTap(soundEnabled);
              setFeedbackMsg(null);
              setShowCinema(false);
              setActiveTab('shop');
            }}
          >
            <ShoppingBag size={17} />
            <span>20 类百货商城（600 件）</span>
          </button>
        </div>

        <div className="csm-economy-guide" data-testid="shop-economy-guide">
          <span>
            闯关 1 星 6 币 / 2 星 8 币 / 3 星 12 币（升星补差额，不重复刷）｜约 20 分钟换 1 件 3 星好物，1 小时换 1 抽扭蛋
          </span>
        </div>

        {feedbackMsg && (
          <div className="feedback-banner info cabin-modal-feedback" role="status">
            {feedbackMsg}
          </div>
        )}

        {activeTab === 'gacha' ? (
          <div className="cabin-gacha-panel" data-testid="cabin-gacha-panel">
            <div className="cabin-gacha-manifesto">
              <ShieldCheck size={18} />
              <span>0 氪金 · 100% 必出未拥有新品 · 绝不抽重 · 纯靠闯关赚取</span>
            </div>

            {/* Transparent 3/4/5-Star Probability & Real-Time Pity Progress */}
            <div className="csm-pity-card" data-testid="gacha-pity-panel">
              <div className="csm-odds-row">
                <div
                  className="csm-odd-pill"
                  style={{
                    background: '#F0F9FF',
                    borderColor: '#7DD3FC',
                    color: '#0369A1',
                  }}
                >
                  <div className="csm-odd-head">
                    <span className="csm-odd-title">
                      <Star size={13} fill="currentColor" />
                      <span>3 星 · 星海蓝</span>
                    </span>
                    <span>60%</span>
                  </div>
                  <div className="csm-odd-sub">剩余未抽 {remainingTierCounts.t3} 件</div>
                </div>

                <div
                  className="csm-odd-pill"
                  style={{
                    background: '#FAF5FF',
                    borderColor: '#C084FC',
                    color: '#6B21A8',
                  }}
                >
                  <div className="csm-odd-head">
                    <span className="csm-odd-title">
                      <Star size={13} fill="currentColor" />
                      <span>4 星 · 星夜紫</span>
                    </span>
                    <span>30%</span>
                  </div>
                  <div className="csm-odd-sub">
                    每 5 抽必出 ≥4 星 · 剩 {remainingTierCounts.t4} 件
                  </div>
                </div>

                <div
                  className="csm-odd-pill"
                  style={{
                    background: 'linear-gradient(135deg, #FFFBEB 0%, #FDF2F8 100%)',
                    borderColor: '#F59E0B',
                    color: '#9A3412',
                  }}
                >
                  <div className="csm-odd-head">
                    <span className="csm-odd-title">
                      <Star size={13} fill="currentColor" />
                      <span>5 星 · 流金传说</span>
                    </span>
                    <span>10%</span>
                  </div>
                  <div className="csm-odd-sub">
                    每 10 抽必出 5 星 · 剩 {remainingTierCounts.t5} 件
                  </div>
                </div>
              </div>

              <div className="csm-pity-bars">
                <div className="csm-pity-item" data-testid="gacha-pity4-bar">
                  <div className="csm-pity-label">
                    <span>4 星及以上保底进度</span>
                    <span>
                      {pity4 >= 4
                        ? '下一抽必出 ≥4 星'
                        : `还差 ${pity4Remain} 抽（${pity4}/5）`}
                    </span>
                  </div>
                  <div className="csm-pity-track">
                    <div
                      className="csm-pity-fill tier4"
                      style={{ width: `${pity4Pct}%` }}
                    />
                  </div>
                </div>

                <div className="csm-pity-item" data-testid="gacha-pity5-bar">
                  <div className="csm-pity-label">
                    <span>5 星流金保底进度</span>
                    <span>
                      {pity5 >= 9
                        ? '下一抽必出 5 星流金'
                        : `还差 ${pity5Remain} 抽（${pity5}/10）`}
                    </span>
                  </div>
                  <div className="csm-pity-track">
                    <div
                      className="csm-pity-fill tier5"
                      style={{ width: `${pity5Pct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="cabin-gacha-stats">
              <div className="cabin-gacha-stat-pill">
                <AppIcon name="gacha" size={18} />
                <span>当前扭蛋币：{gachaTokens} 枚</span>
              </div>
              <div className="cabin-gacha-stat-pill">
                <AppIcon name="chest" size={18} />
                <span>
                  扭蛋池未收集新品：{unownedGachaItems.length} / {gachaPoolItems.length} 件
                </span>
              </div>
            </div>

            <div className="cabin-gacha-stage">
              {wonItem ? (
                <div
                  key={`${wonItem.id}-${revealSeq}`}
                  className="cabin-gacha-reveal gacha-pop-reveal"
                  data-testid="cabin-gacha-reveal"
                >
                  <div
                    data-testid="gacha-reveal-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 7,
                      width: '100%',
                    }}
                  >
                    <div className="cabin-gacha-reveal-media">
                      <img
                        src={resolveCabinPreviewAssetPath(wonItem.assetPath)}
                        alt={wonItem.name}
                        className="cabin-gacha-reveal-img"
                        style={
                          wonItem.visualFilter
                            ? { filter: wonItem.visualFilter }
                            : undefined
                        }
                        draggable={false}
                      />
                    </div>
                    <div className="cabin-gacha-reveal-info">
                      <div className="cabin-item-badges">
                        {(() => {
                          const tierMeta = getStarTierStyle(wonStarTier);
                          return (
                            <span
                              className="csm-tier-badge"
                              style={{
                                background: tierMeta.bg,
                                color: tierMeta.color,
                                borderColor: tierMeta.border,
                              }}
                            >
                              <Star size={11} fill="currentColor" />
                              <span>{tierMeta.label}</span>
                            </span>
                          );
                        })()}
                        <span className={`cabin-rarity-badge ${wonItem.rarity}`}>
                          {RARITY_LABELS[wonItem.rarity]}
                        </span>
                        <span className="cabin-slot-badge">{SLOT_LABELS[wonItem.slot]}</span>
                      </div>
                      <h4 className="cabin-gacha-reveal-name">{wonItem.name}</h4>
                      <p className="cabin-gacha-reveal-desc">{wonItem.description}</p>

                      <div className="csm-reveal-actions">
                        <button
                          type="button"
                          className={`quest-btn-3d ${wonItemEquipped ? 'neutral' : 'primary'}`}
                          data-testid="btn-equip-gacha-item"
                          disabled={wonItemEquipped}
                          onClick={handleEquipWonItem}
                        >
                          {wonItemEquipped ? (
                            <>
                              <Check size={16} />
                              <span>已摆进大房子</span>
                            </>
                          ) : (
                            <>
                              <Home size={16} />
                              <span>立刻摆进大房子</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          className="csm-replay-btn"
                          data-testid="btn-replay-gacha-cinema"
                          onClick={() => {
                            playTap(soundEnabled);
                            setRevealSeq((n) => n + 1);
                            setShowCinema(true);
                          }}
                        >
                          <Play size={14} />
                          <span>重看演出</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className={`cabin-gacha-capsule ${isShaking ? 'gacha-shaking' : ''}`}
                  data-testid="cabin-gacha-capsule"
                >
                  <AppIcon name="gacha" size={88} />
                  {!allCollected && (
                    <p className="cabin-gacha-idle-hint">
                      首通守关 Boss 或拿到每日金星可得扭蛋币，也可直接花费 {GACHA_COIN_COST} 能量币（约 1 小时学习）开启 1 抽！
                    </p>
                  )}
                </div>
              )}

              {allCollected && (
                <div className="cabin-gacha-complete" data-testid="gacha-all-collected">
                  <AppIcon name="celebrate" size={24} />
                  <span>
                    太棒了！扭蛋池全部 {gachaPoolItems.length} 件新品已集齐，不会消耗扭蛋币。
                  </span>
                </div>
              )}
            </div>

            <div className="cabin-gacha-footer">
              <button
                type="button"
                className={`quest-btn-3d amber cabin-roll-btn ${
                  isShaking ? 'gacha-shaking' : ''
                }`}
                data-testid="btn-roll-gacha"
                disabled={!canRollGacha}
                onPointerDown={() => {
                  if (canRollGacha) {
                    playGachaShake(soundEnabled);
                  }
                }}
                onClick={handleRollGacha}
              >
                <Sparkles size={18} />
                <span>
                  {allCollected
                    ? '全扭蛋池已集齐（不扣币）'
                    : canRollWithToken
                      ? '使用 1 枚扭蛋币开启'
                      : canRollWithCoins
                        ? `花费 ${GACHA_COIN_COST} 能量币开启（约 1 小时学习）`
                        : `还差 ${Math.max(1, GACHA_COIN_COST - state.wallet.coins)} 币（约 1 小时学习换 1 抽）`}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div
            className="cabin-shop-panel"
            data-testid="cabin-shop-panel"
            data-shop-view-mode={viewMode}
          >
            {/* Department Store Header Summary */}
            <div className="csm-dept-summary">
              <span
                className="csm-dept-count"
                data-testid="shop-category-count"
                data-category-count={SHOP_20_CATEGORIES.length}
                data-total-items={allUnifiedItems.length}
              >
                <Sparkles size={15} />
                <span>
                  {SHOP_20_CATEGORIES.length} 大类 · {allUnifiedItems.length} 件精选好物（已收集{' '}
                  {totalOwned600} / {allUnifiedItems.length}）
                </span>
              </span>

              {onOpenWardrobe && (
                <button
                  type="button"
                  className="csm-wardrobe-jump"
                  data-testid="btn-shop-open-wardrobe"
                  onClick={() => {
                    playTap(soundEnabled);
                    onOpenWardrobe();
                  }}
                >
                  <Shirt size={14} />
                  <span>打开魔法换装间</span>
                </button>
              )}
            </div>

            {/* V6 4-Floor 3D Clay Atmosphere Info Strip */}
            <div
              className="csm-v6-atmosphere-bar"
              data-testid="shop-v6-atmosphere-banner"
            >
              <span className="csm-v6-atmosphere-lead">
                <Layers size={15} />
                <span>
                  V6 四层 3D 实景氛围：4 套 3D 黏土实景底图已全部随四层免费开放，买到的家具可直接进入四层任意房间拖放与桌面叠放
                </span>
              </span>
              <span className="csm-v6-atmosphere-pill">
                <Palette size={12} />
                <span>
                  {viewMode === 'swatch'
                    ? `色卡精选 · ${filteredSwatchCards.length} 款造型`
                    : `全部展开 · ${filteredShopItems.length} 款`}
                </span>
              </span>
            </div>

            {/* Top Group Selector */}
            <div className="cabin-shop-filters" role="group" aria-label="商品大区切换">
              <button
                type="button"
                className={`cabin-filter-pill ${
                  activeGroup === 'all' && activeCategoryId === null ? 'active' : ''
                }`}
                data-testid="cabin-shop-filter-all"
                onClick={() => {
                  playTap(soundEnabled);
                  setActiveGroup('all');
                  setActiveCategoryId(null);
                }}
              >
                全部 20 类（{allUnifiedItems.length}）
              </button>
              <button
                type="button"
                className={`cabin-filter-pill ${activeGroup === 'cabin' ? 'active' : ''}`}
                data-testid="cabin-shop-group-cabin"
                onClick={() => {
                  playTap(soundEnabled);
                  setActiveGroup('cabin');
                  setActiveCategoryId(null);
                }}
              >
                小屋装饰 12 类（{CABIN_CATALOG.length}）
              </button>
              <button
                type="button"
                className={`cabin-filter-pill ${activeGroup === 'wardrobe' ? 'active' : ''}`}
                data-testid="cabin-shop-filter-outfit"
                onClick={() => {
                  playTap(soundEnabled);
                  setActiveGroup('wardrobe');
                  setActiveCategoryId(null);
                }}
              >
                甜酷穿搭 8 类（{DOLL_WARDROBE_CATALOG.length}）
              </button>
              <button
                type="button"
                className={`cabin-filter-pill ${activeGroup === 'achievement' ? 'active' : ''}`}
                data-testid="cabin-shop-filter-achievement"
                onClick={() => {
                  playTap(soundEnabled);
                  setActiveGroup('achievement');
                  setActiveCategoryId(null);
                }}
              >
                成就限定
              </button>
            </div>

            {/* Scrollable 20-Category Strip */}
            {activeGroup !== 'achievement' && (
              <div
                className="csm-cat-scroll"
                role="group"
                aria-label="20 个细分类别"
                data-testid="shop-20-categories-bar"
              >
                {visibleCategoryMetas.map((cat) => {
                  const isSelected = activeCategoryId === cat.id;
                  const ownedInCat = ownedCountByCategory[cat.id] ?? 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`csm-cat-pill ${isSelected ? 'active' : ''}`}
                      data-testid={
                        cat.id === 'cat-pet'
                          ? 'cabin-shop-filter-pet'
                          : `shop-cat-${cat.id}`
                      }
                      data-shop-category={cat.id}
                      onClick={() => {
                        playTap(soundEnabled);
                        setActiveCategoryId((prev) => (prev === cat.id ? null : cat.id));
                      }}
                    >
                      <span>{cat.label}</span>
                      <span className="csm-cat-pill-cnt">
                        {ownedInCat}/{cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Search + Star Tier + Unowned Filter Bar */}
            <div className="csm-toolbar">
              <div className="csm-search-box">
                <Search size={15} className="csm-search-icon" />
                <input
                  type="text"
                  className="csm-search-input"
                  data-testid="shop-search-input"
                  placeholder="搜索 600 件家具、萌宠、裙装、发饰..."
                  aria-label="搜索商城物品"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    className="csm-search-clear"
                    aria-label="清空搜索"
                    onClick={() => setSearchQuery('')}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="csm-subfilters" role="group" aria-label="星级与拥有状态筛选">
                {(['all', 3, 4, 5] as const).map((tier) => (
                  <button
                    key={String(tier)}
                    type="button"
                    className={`csm-mini-pill ${starFilter === tier ? 'active' : ''}`}
                    data-testid={`shop-star-filter-${tier}`}
                    onClick={() => {
                      playTap(soundEnabled);
                      setStarFilter(tier);
                    }}
                  >
                    {tier === 'all' ? '全星级' : `${tier} 星`}
                  </button>
                ))}
                <button
                  type="button"
                  className={`csm-mini-pill ${onlyUnowned ? 'active' : ''}`}
                  data-testid="shop-filter-unowned"
                  aria-pressed={onlyUnowned}
                  onClick={() => {
                    playTap(soundEnabled);
                    setOnlyUnowned((v) => !v);
                  }}
                >
                  <Filter size={12} />
                  <span>只看未拥有</span>
                </button>

                <div
                  className="csm-view-toggle-group"
                  role="group"
                  aria-label="商城浏览模式切换"
                >
                  <button
                    type="button"
                    className={`csm-view-toggle-btn ${viewMode === 'swatch' ? 'active' : ''}`}
                    data-testid="shop-view-toggle-swatch"
                    aria-pressed={viewMode === 'swatch'}
                    onClick={() => {
                      playTap(soundEnabled);
                      setViewMode('swatch');
                    }}
                  >
                    <Palette size={12} />
                    <span>色卡精选</span>
                  </button>
                  <button
                    type="button"
                    className={`csm-view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
                    data-testid="shop-view-toggle-flat"
                    aria-pressed={viewMode === 'flat'}
                    onClick={() => {
                      playTap(soundEnabled);
                      setViewMode('flat');
                    }}
                  >
                    <LayoutGrid size={12} />
                    <span>展开全 600 款</span>
                  </button>
                </div>
              </div>
            </div>

            {activeGroup === 'wardrobe' && (
              <div className="csm-outfit-banner">
                <span>
                  240 件原创 14 层零穿模甜酷穿搭可直接购买穿戴，也可前往魔法换装间自由混搭！
                </span>
                <span>当前筛选结果：{filteredShopItems.length} 件</span>
              </div>
            )}

            {viewMode === 'swatch' ? (
              filteredSwatchCards.length === 0 ? (
                <div className="csm-empty-state" data-testid="shop-empty-state">
                  没有找到符合当前筛选条件的物品，试试切换分类或清空搜索词吧！
                </div>
              ) : (
                <div className="cabin-item-grid" data-testid="shop-swatch-grid">
                  {filteredSwatchCards.map(
                    ({ group, visibleVariants, activeVariant, ownedInGroup, searchHitIds }) => {
                      const tierMeta = getStarTierStyle(activeVariant.starTier);
                      const catMeta = SHOP_CATEGORY_BY_ID[activeVariant.shopCategoryId];
                      const isCompleteGroup = ownedInGroup >= group.variants.length;

                      if (activeVariant.kind === 'cabin' && activeVariant.cabinItem) {
                        const item = activeVariant.cabinItem;
                        const isOwned = ownedCabinSet.has(item.id);
                        const isEquipped = equipped[item.slot] === item.id;
                        const isAchievementExclusive = activeVariant.isAchievementExclusive;
                        const canAfford =
                          !isAchievementExclusive && state.wallet.coins >= item.priceCoins;
                        const missingCoins = Math.max(0, item.priceCoins - state.wallet.coins);

                        return (
                          <div
                            key={group.groupId}
                            className={`cabin-item-card csm-swatch-card ${
                              isEquipped ? 'is-equipped' : isOwned ? 'is-owned' : ''
                            } ${activeVariant.starTier === 5 ? 'csm-item-card-tier5' : ''}`}
                            data-testid={`cabin-item-card-${item.id}`}
                            data-swatch-group-id={group.groupId}
                          >
                            <div className="csm-swatch-top-row">
                              <span
                                className={`csm-swatch-progress-pill ${
                                  isCompleteGroup ? 'is-complete' : ''
                                }`}
                                data-testid={`swatch-progress-${group.groupId}`}
                              >
                                已集齐 {ownedInGroup} / {group.variants.length} 色
                              </span>
                              <span className="csm-swatch-group-label" title={group.baseTitle}>
                                {group.baseTitle}
                              </span>
                            </div>

                            <div className="cabin-item-preview-wrap csm-swatch-preview-stage">
                              <img
                                src={activeVariant.previewAssetPath ?? item.assetPath}
                                alt={item.name}
                                className="cabin-item-preview csm-swatch-preview-img"
                                style={
                                  activeVariant.visualFilter
                                    ? { filter: activeVariant.visualFilter }
                                    : undefined
                                }
                                loading="lazy"
                                decoding="async"
                                draggable={false}
                              />
                            </div>

                            <div className="csm-swatch-color-strip">
                              <div className="csm-swatch-color-meta">
                                <span className="csm-swatch-active-chip">
                                  <span
                                    className="csm-swatch-active-mini-dot"
                                    style={{ background: activeVariant.swatchPrimary }}
                                  />
                                  <span>{activeVariant.swatchLabel}</span>
                                </span>
                                {searchHitIds.has(activeVariant.id) && (
                                  <span className="csm-swatch-search-badge">搜索命中</span>
                                )}
                              </div>
                              <div
                                className="csm-swatch-dots-row"
                                role="group"
                                aria-label={`${group.baseTitle} 配色色卡`}
                              >
                                {visibleVariants.map((variant) => {
                                  const isSelected = variant.id === activeVariant.id;
                                  const isVariantOwned = ownedCabinSet.has(variant.id);
                                  const isSearchHit = searchHitIds.has(variant.id);
                                  return (
                                    <button
                                      key={variant.id}
                                      type="button"
                                      className={`csm-swatch-dot ${
                                        isSelected ? 'is-active' : ''
                                      } ${isSearchHit ? 'is-search-hit' : ''}`}
                                      data-testid={`swatch-dot-${variant.id}`}
                                      data-owned={isVariantOwned ? 'true' : 'false'}
                                      data-search-match={isSearchHit ? 'true' : 'false'}
                                      aria-pressed={isSelected}
                                      aria-label={`切换配色：${variant.name}（${variant.swatchLabel}）`}
                                      title={`${variant.name} · ${variant.swatchLabel}`}
                                      style={{
                                        background: `linear-gradient(135deg, ${variant.swatchPrimary} 0%, ${variant.swatchPrimary} 62%, ${variant.swatchSecondary} 100%)`,
                                      }}
                                      onClick={() =>
                                        handleSelectSwatchVariant(group.groupId, variant.id)
                                      }
                                    >
                                      {isVariantOwned && (
                                        <span className="csm-swatch-dot-owned" aria-hidden="true">
                                          <Check size={8} strokeWidth={3.2} />
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="cabin-item-badges">
                              <span
                                className="csm-tier-badge"
                                data-testid={`item-star-tier-${item.id}`}
                                style={{
                                  background: tierMeta.bg,
                                  color: tierMeta.color,
                                  borderColor: tierMeta.border,
                                }}
                              >
                                <Star size={11} fill="currentColor" />
                                <span>{tierMeta.label}</span>
                              </span>
                              <span className="cabin-slot-badge">
                                {catMeta?.shortLabel ?? SLOT_LABELS[item.slot]}
                              </span>
                              <span className={`cabin-rarity-badge ${item.rarity}`}>
                                {isAchievementExclusive
                                  ? '成就限定'
                                  : RARITY_LABELS[item.rarity]}
                              </span>
                            </div>

                            <div className="cabin-item-name">{item.name}</div>
                            <div className="cabin-item-desc">{item.description}</div>

                            <div className="cabin-item-footer">
                              <span className="cabin-item-price">
                                {isAchievementExclusive ? (
                                  <>
                                    <Trophy size={15} color="#D97706" />
                                    <span>成就解锁</span>
                                  </>
                                ) : (
                                  <>
                                    <AppIcon name="coin" size={16} />
                                    <span>
                                      {item.priceCoins === 0
                                        ? '初始赠送'
                                        : `${item.priceCoins} 币`}
                                    </span>
                                  </>
                                )}
                              </span>

                              {isEquipped ? (
                                <button
                                  type="button"
                                  className="quest-btn-3d sm cabin-item-btn equipped"
                                  data-testid={`btn-equipped-item-${item.id}`}
                                  disabled
                                >
                                  <Check size={14} />
                                  <span>已摆上</span>
                                </button>
                              ) : isOwned ? (
                                <button
                                  type="button"
                                  className="quest-btn-3d primary sm cabin-item-btn"
                                  data-testid={`btn-equip-item-${item.id}`}
                                  onClick={() => handleShopEquipCabin(item)}
                                >
                                  <span data-testid={`shop-equip-${item.id}`}>已拥有 · 装扮</span>
                                </button>
                              ) : isAchievementExclusive ? (
                                <div
                                  className="csm-ach-exclusive-box"
                                  data-testid={`badge-achievement-exclusive-${item.id}`}
                                >
                                  <span className="csm-ach-pill">
                                    <Trophy size={12} />
                                    <span>成就馆达成免费解锁（商店不售）</span>
                                  </span>
                                  {onOpenAchievements && (
                                    <button
                                      type="button"
                                      className="csm-ach-jump-btn"
                                      data-testid={`btn-goto-achievements-${item.id}`}
                                      onClick={() => {
                                        playTap(soundEnabled);
                                        onOpenAchievements();
                                      }}
                                    >
                                      前往成就馆查看
                                    </button>
                                  )}
                                </div>
                              ) : canAfford ? (
                                <button
                                  type="button"
                                  className="quest-btn-3d amber sm cabin-item-btn"
                                  data-testid={`btn-buy-item-${item.id}`}
                                  onClick={() => handleShopBuyAndEquipCabin(item)}
                                >
                                  <span data-testid={`shop-buy-${item.id}`}>立即购买</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="quest-btn-3d neutral sm cabin-item-btn"
                                  data-testid={`btn-buy-item-${item.id}`}
                                  disabled
                                >
                                  <span data-testid={`shop-buy-${item.id}`}>
                                    还差 {missingCoins} 币
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      }

                      // Wardrobe swatch card
                      const item = activeVariant.wardrobeItem!;
                      const isOwned = ownedWardrobeSet.has(item.id);
                      const isEquipped = activeDollOutfit.equippedLayers[item.slot] === item.id;
                      const isAchievementExclusive = activeVariant.isAchievementExclusive;
                      const canAfford =
                        !isAchievementExclusive &&
                        Boolean(onBuyWardrobeItem) &&
                        state.wallet.coins >= item.priceCoins;
                      const missingCoins = Math.max(0, item.priceCoins - state.wallet.coins);
                      const slotLabel = DOLL_SLOT_META_BY_ID[item.slot]?.shortLabel ?? item.slot;

                      return (
                        <div
                          key={group.groupId}
                          className={`cabin-item-card csm-swatch-card ${
                            isEquipped ? 'is-equipped' : isOwned ? 'is-owned' : ''
                          } ${activeVariant.starTier === 5 ? 'csm-item-card-tier5' : ''}`}
                          data-testid={`cabin-item-card-${item.id}`}
                          data-swatch-group-id={group.groupId}
                        >
                          <div className="csm-swatch-top-row">
                            <span
                              className={`csm-swatch-progress-pill ${
                                isCompleteGroup ? 'is-complete' : ''
                              }`}
                              data-testid={`swatch-progress-${group.groupId}`}
                            >
                              已集齐 {ownedInGroup} / {group.variants.length} 色
                            </span>
                            <span className="csm-swatch-group-label" title={group.baseTitle}>
                              {group.baseTitle}
                            </span>
                          </div>

                          <div className="cabin-item-preview-wrap csm-swatch-preview-stage">
                            <WardrobeItemSwatch itemId={item.id} size={74} />
                          </div>

                          <div className="csm-swatch-color-strip">
                            <div className="csm-swatch-color-meta">
                              <span className="csm-swatch-active-chip">
                                <span
                                  className="csm-swatch-active-mini-dot"
                                  style={{ background: activeVariant.swatchPrimary }}
                                />
                                <span>{activeVariant.swatchLabel}</span>
                              </span>
                              {searchHitIds.has(activeVariant.id) && (
                                <span className="csm-swatch-search-badge">搜索命中</span>
                              )}
                            </div>
                            <div
                              className="csm-swatch-dots-row"
                              role="group"
                              aria-label={`${group.baseTitle} 配色色卡`}
                            >
                              {visibleVariants.map((variant) => {
                                const isSelected = variant.id === activeVariant.id;
                                const isVariantOwned = ownedWardrobeSet.has(variant.id);
                                const isSearchHit = searchHitIds.has(variant.id);
                                return (
                                  <button
                                    key={variant.id}
                                    type="button"
                                    className={`csm-swatch-dot ${
                                      isSelected ? 'is-active' : ''
                                    } ${isSearchHit ? 'is-search-hit' : ''}`}
                                    data-testid={`swatch-dot-${variant.id}`}
                                    data-owned={isVariantOwned ? 'true' : 'false'}
                                    data-search-match={isSearchHit ? 'true' : 'false'}
                                    aria-pressed={isSelected}
                                    aria-label={`切换配色：${variant.name}（${variant.swatchLabel}）`}
                                    title={`${variant.name} · ${variant.swatchLabel}`}
                                    style={{
                                      background: `linear-gradient(135deg, ${variant.swatchPrimary} 0%, ${variant.swatchPrimary} 62%, ${variant.swatchSecondary} 100%)`,
                                    }}
                                    onClick={() =>
                                      handleSelectSwatchVariant(group.groupId, variant.id)
                                    }
                                  >
                                    {isVariantOwned && (
                                      <span className="csm-swatch-dot-owned" aria-hidden="true">
                                        <Check size={8} strokeWidth={3.2} />
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="cabin-item-badges">
                            <span
                              className="csm-tier-badge"
                              data-testid={`item-star-tier-${item.id}`}
                              style={{
                                background: tierMeta.bg,
                                color: tierMeta.color,
                                borderColor: tierMeta.border,
                              }}
                            >
                              <Star size={11} fill="currentColor" />
                              <span>{tierMeta.label}</span>
                            </span>
                            <span className="cabin-slot-badge">{slotLabel}</span>
                            <span className="cabin-rarity-badge rare">
                              {isAchievementExclusive
                                ? '成就限定'
                                : catMeta?.shortLabel ?? '穿搭'}
                            </span>
                          </div>

                          <div className="cabin-item-name">{item.name}</div>
                          <div className="cabin-item-desc">{item.description}</div>

                          <div className="cabin-item-footer">
                            <span className="cabin-item-price">
                              {isAchievementExclusive ? (
                                <>
                                  <Trophy size={15} color="#D97706" />
                                  <span>成就解锁</span>
                                </>
                              ) : (
                                <>
                                  <AppIcon name="coin" size={16} />
                                  <span>
                                    {item.priceCoins === 0 ? '初始赠送' : `${item.priceCoins} 币`}
                                  </span>
                                </>
                              )}
                            </span>

                            {isEquipped ? (
                              <button
                                type="button"
                                className="quest-btn-3d sm cabin-item-btn equipped"
                                data-testid={`btn-equipped-item-${item.id}`}
                                disabled
                              >
                                <Check size={14} />
                                <span>已穿戴</span>
                              </button>
                            ) : isOwned ? (
                              <button
                                type="button"
                                className="quest-btn-3d primary sm cabin-item-btn"
                                data-testid={`btn-equip-item-${item.id}`}
                                onClick={() => handleShopWearWardrobe(item)}
                              >
                                <span data-testid={`shop-equip-${item.id}`}>已拥有 · 装扮</span>
                              </button>
                            ) : isAchievementExclusive ? (
                              <div
                                className="csm-ach-exclusive-box"
                                data-testid={`badge-achievement-exclusive-${item.id}`}
                              >
                                <span className="csm-ach-pill">
                                  <Trophy size={12} />
                                  <span>成就馆达成免费解锁（商店不售）</span>
                                </span>
                                {onOpenAchievements && (
                                  <button
                                    type="button"
                                    className="csm-ach-jump-btn"
                                    data-testid={`btn-goto-achievements-${item.id}`}
                                    onClick={() => {
                                      playTap(soundEnabled);
                                      onOpenAchievements();
                                    }}
                                  >
                                    前往成就馆查看
                                  </button>
                                )}
                              </div>
                            ) : canAfford ? (
                              <button
                                type="button"
                                className="quest-btn-3d amber sm cabin-item-btn"
                                data-testid={`btn-buy-item-${item.id}`}
                                onClick={() => handleShopBuyAndWearWardrobe(item)}
                              >
                                <span data-testid={`shop-buy-${item.id}`}>立即购买</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="quest-btn-3d neutral sm cabin-item-btn"
                                data-testid={`btn-buy-item-${item.id}`}
                                disabled
                              >
                                <span data-testid={`shop-buy-${item.id}`}>
                                  还差 {missingCoins} 币
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              )
            ) : displayedShopItems.length === 0 ? (
              <div className="csm-empty-state" data-testid="shop-empty-state">
                没有找到符合当前筛选条件的物品，试试切换分类或清空搜索词吧！
              </div>
            ) : (
              <>
                <div className="cabin-item-grid" data-testid="shop-flat-grid">
                  {displayedShopItems.map((entry) => {
                    const tierMeta = getStarTierStyle(entry.starTier);
                    const catMeta = SHOP_CATEGORY_BY_ID[entry.shopCategoryId];

                    if (entry.kind === 'cabin') {
                      const item = entry.cabinItem;
                      const isOwned = ownedCabinSet.has(item.id);
                      const isEquipped = equipped[item.slot] === item.id;
                      const isAchievementExclusive = entry.isAchievementExclusive;
                      const canAfford =
                        !isAchievementExclusive && state.wallet.coins >= item.priceCoins;
                      const missingCoins = Math.max(0, item.priceCoins - state.wallet.coins);

                      return (
                        <div
                          key={item.id}
                          className={`cabin-item-card ${
                            isEquipped ? 'is-equipped' : isOwned ? 'is-owned' : ''
                          } ${entry.starTier === 5 ? 'csm-item-card-tier5' : ''}`}
                          data-testid={`cabin-item-card-${item.id}`}
                        >
                          <div className="cabin-item-preview-wrap">
                            <img
                              src={resolveCabinPreviewAssetPath(item.assetPath)}
                              alt={item.name}
                              className="cabin-item-preview"
                              style={
                                item.visualFilter
                                  ? { filter: item.visualFilter }
                                  : undefined
                              }
                              loading="lazy"
                              decoding="async"
                              draggable={false}
                            />
                          </div>

                          <div className="cabin-item-badges">
                            <span
                              className="csm-tier-badge"
                              data-testid={`item-star-tier-${item.id}`}
                              style={{
                                background: tierMeta.bg,
                                color: tierMeta.color,
                                borderColor: tierMeta.border,
                              }}
                            >
                              <Star size={11} fill="currentColor" />
                              <span>{tierMeta.label}</span>
                            </span>
                            <span className="cabin-slot-badge">
                              {catMeta?.shortLabel ?? SLOT_LABELS[item.slot]}
                            </span>
                            <span className={`cabin-rarity-badge ${item.rarity}`}>
                              {isAchievementExclusive
                                ? '成就限定'
                                : RARITY_LABELS[item.rarity]}
                            </span>
                          </div>

                          <div className="cabin-item-name">{item.name}</div>
                          <div className="cabin-item-desc">{item.description}</div>

                          <div className="cabin-item-footer">
                            <span className="cabin-item-price">
                              {isAchievementExclusive ? (
                                <>
                                  <Trophy size={15} color="#D97706" />
                                  <span>成就解锁</span>
                                </>
                              ) : (
                                <>
                                  <AppIcon name="coin" size={16} />
                                  <span>
                                    {item.priceCoins === 0
                                      ? '初始赠送'
                                      : `${item.priceCoins} 币`}
                                  </span>
                                </>
                              )}
                            </span>

                            {isEquipped ? (
                              <button
                                type="button"
                                className="quest-btn-3d sm cabin-item-btn equipped"
                                data-testid={`btn-equipped-item-${item.id}`}
                                disabled
                              >
                                <Check size={14} />
                                <span>已摆上</span>
                              </button>
                            ) : isOwned ? (
                              <button
                                type="button"
                                className="quest-btn-3d primary sm cabin-item-btn"
                                data-testid={`btn-equip-item-${item.id}`}
                                onClick={() => handleShopEquipCabin(item)}
                              >
                                <span data-testid={`shop-equip-${item.id}`}>一键换上</span>
                              </button>
                            ) : isAchievementExclusive ? (
                              <div
                                className="csm-ach-exclusive-box"
                                data-testid={`badge-achievement-exclusive-${item.id}`}
                              >
                                <span className="csm-ach-pill">
                                  <Trophy size={12} />
                                  <span>成就馆达成免费解锁（商店不售）</span>
                                </span>
                                {onOpenAchievements && (
                                  <button
                                    type="button"
                                    className="csm-ach-jump-btn"
                                    data-testid={`btn-goto-achievements-${item.id}`}
                                    onClick={() => {
                                      playTap(soundEnabled);
                                      onOpenAchievements();
                                    }}
                                  >
                                    前往成就馆查看
                                  </button>
                                )}
                              </div>
                            ) : canAfford ? (
                              <button
                                type="button"
                                className="quest-btn-3d amber sm cabin-item-btn"
                                data-testid={`btn-buy-item-${item.id}`}
                                onClick={() => handleShopBuyAndEquipCabin(item)}
                              >
                                <span data-testid={`shop-buy-${item.id}`}>买下并摆上</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="quest-btn-3d neutral sm cabin-item-btn"
                                data-testid={`btn-buy-item-${item.id}`}
                                disabled
                              >
                                <span data-testid={`shop-buy-${item.id}`}>
                                  还差 {missingCoins} 币
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    }

                    // Wardrobe item card (240 items)
                    const item = entry.wardrobeItem;
                    const isOwned = ownedWardrobeSet.has(item.id);
                    const isEquipped = activeDollOutfit.equippedLayers[item.slot] === item.id;
                    const isAchievementExclusive = entry.isAchievementExclusive;
                    const canAfford =
                      !isAchievementExclusive &&
                      Boolean(onBuyWardrobeItem) &&
                      state.wallet.coins >= item.priceCoins;
                    const missingCoins = Math.max(0, item.priceCoins - state.wallet.coins);
                    const slotLabel = DOLL_SLOT_META_BY_ID[item.slot]?.shortLabel ?? item.slot;

                    return (
                      <div
                        key={item.id}
                        className={`cabin-item-card ${
                          isEquipped ? 'is-equipped' : isOwned ? 'is-owned' : ''
                        } ${entry.starTier === 5 ? 'csm-item-card-tier5' : ''}`}
                        data-testid={`cabin-item-card-${item.id}`}
                      >
                        <div className="cabin-item-preview-wrap">
                          <WardrobeItemSwatch itemId={item.id} size={74} />
                        </div>

                        <div className="cabin-item-badges">
                          <span
                            className="csm-tier-badge"
                            data-testid={`item-star-tier-${item.id}`}
                            style={{
                              background: tierMeta.bg,
                              color: tierMeta.color,
                              borderColor: tierMeta.border,
                            }}
                          >
                            <Star size={11} fill="currentColor" />
                            <span>{tierMeta.label}</span>
                          </span>
                          <span className="cabin-slot-badge">{slotLabel}</span>
                          <span className="cabin-rarity-badge rare">
                            {isAchievementExclusive
                              ? '成就限定'
                              : catMeta?.shortLabel ?? '穿搭'}
                          </span>
                        </div>

                        <div className="cabin-item-name">{item.name}</div>
                        <div className="cabin-item-desc">{item.description}</div>

                        <div className="cabin-item-footer">
                          <span className="cabin-item-price">
                            {isAchievementExclusive ? (
                              <>
                                <Trophy size={15} color="#D97706" />
                                <span>成就解锁</span>
                              </>
                            ) : (
                              <>
                                <AppIcon name="coin" size={16} />
                                <span>
                                  {item.priceCoins === 0 ? '初始赠送' : `${item.priceCoins} 币`}
                                </span>
                              </>
                            )}
                          </span>

                          {isEquipped ? (
                            <button
                              type="button"
                              className="quest-btn-3d sm cabin-item-btn equipped"
                              data-testid={`btn-equipped-item-${item.id}`}
                              disabled
                            >
                              <Check size={14} />
                              <span>已穿戴</span>
                            </button>
                          ) : isOwned ? (
                            <button
                              type="button"
                              className="quest-btn-3d primary sm cabin-item-btn"
                              data-testid={`btn-equip-item-${item.id}`}
                              onClick={() => handleShopWearWardrobe(item)}
                            >
                              <span data-testid={`shop-equip-${item.id}`}>一键穿戴</span>
                            </button>
                          ) : isAchievementExclusive ? (
                            <div
                              className="csm-ach-exclusive-box"
                              data-testid={`badge-achievement-exclusive-${item.id}`}
                            >
                              <span className="csm-ach-pill">
                                <Trophy size={12} />
                                <span>成就馆达成免费解锁（商店不售）</span>
                              </span>
                              {onOpenAchievements && (
                                <button
                                  type="button"
                                  className="csm-ach-jump-btn"
                                  data-testid={`btn-goto-achievements-${item.id}`}
                                  onClick={() => {
                                    playTap(soundEnabled);
                                    onOpenAchievements();
                                  }}
                                >
                                  前往成就馆查看
                                </button>
                              )}
                            </div>
                          ) : canAfford ? (
                            <button
                              type="button"
                              className="quest-btn-3d amber sm cabin-item-btn"
                              data-testid={`btn-buy-item-${item.id}`}
                              onClick={() => handleShopBuyAndWearWardrobe(item)}
                            >
                              <span data-testid={`shop-buy-${item.id}`}>买下并穿戴</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="quest-btn-3d neutral sm cabin-item-btn"
                              data-testid={`btn-buy-item-${item.id}`}
                              disabled
                            >
                              <span data-testid={`shop-buy-${item.id}`}>
                                还差 {missingCoins} 币
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {shouldSliceList && (
                  <div className="csm-load-more-row">
                    <button
                      type="button"
                      className="quest-btn-3d primary sm"
                      data-testid="btn-shop-load-more"
                      onClick={() => {
                        playTap(soundEnabled);
                        setRenderLimit((prev) => prev + 120);
                      }}
                    >
                      继续展开更多（剩余 {filteredShopItems.length - displayedShopItems.length} 件）
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* 3/4/5-Star Cinematic Gacha Reveal Overlay */}
      {showCinema && wonItem && (
        <GachaCinemaOverlay
          item={wonItem}
          starTier={wonStarTier}
          soundEnabled={soundEnabled}
          remainingTokens={gachaTokens}
          canRollAgain={canRollGacha}
          isAlreadyApplied={wonItemEquipped}
          revealSeq={revealSeq}
          onPrimaryAction={() => {
            handleEquipWonItem();
            if (wonItem.category === 'outfit' && onOpenWardrobe) {
              setShowCinema(false);
              onOpenWardrobe();
            }
          }}
          onRollAgain={handleRollGacha}
          onClose={() => setShowCinema(false)}
        />
      )}
    </div>
  );
};
