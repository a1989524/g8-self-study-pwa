import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Gift,
  Home,
  Play,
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
  STARTER_CABIN_ITEM_IDS,
} from '../data/cabinCatalog';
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

export interface CabinShopModalProps {
  state: AppStateV1;
  initialTab: 'gacha' | 'shop';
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
  onClose: () => void;
  onOpenWardrobe?: () => void;
  onOpenAchievements?: () => void;
}

type ShopFilterKey =
  | 'all'
  | 'sweetcool'
  | 'cream'
  | 'starry'
  | 'pet'
  | 'outfit'
  | 'achievement';

const SHOP_FILTERS: Array<{ key: ShopFilterKey; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'sweetcool', label: '甜酷小恶魔' },
  { key: 'cream', label: '奶油暖居' },
  { key: 'starry', label: '梦幻星空' },
  { key: 'pet', label: '萌宠' },
  { key: 'outfit', label: '穿搭' },
  { key: 'achievement', label: '成就限定' },
];

const SWEETCOOL_ITEM_IDS: ReadonlySet<string> = new Set([
  'room-sweetcool',
  'bed-devil-lace',
  'vanity-berry',
  'wardrobe-starry',
  'guitar-sweetcool',
  'pet-batcat',
]);

const RARITY_LABELS: Record<CabinRarity, string> = {
  starter: '初始珍藏',
  cozy: '暖心好物',
  rare: '星光稀有',
};

const SLOT_LABELS: Record<CabinSlotId, string> = Object.fromEntries(
  CABIN_SLOTS_META.map((meta) => [meta.slot, meta.label])
) as Record<CabinSlotId, string>;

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

function isSweetCoolItem(item: CabinItemDef): boolean {
  if (SWEETCOOL_ITEM_IDS.has(item.id)) return true;
  return (
    item.name.includes('甜酷') ||
    item.name.includes('紫莓') ||
    item.name.includes('蝠猫') ||
    item.description.includes('甜酷')
  );
}

export const CabinShopModal: React.FC<CabinShopModalProps> = ({
  state,
  initialTab,
  onBuyCabinItem,
  onRollCabinGacha,
  onEquipCabinItem,
  onClose,
  onOpenWardrobe,
  onOpenAchievements,
}) => {
  const [activeTab, setActiveTab] = useState<'gacha' | 'shop'>(initialTab);
  const [shopFilter, setShopFilter] = useState<ShopFilterKey>('all');
  const [wonItem, setWonItem] = useState<CabinItemDef | null>(null);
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

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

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

  const ownedSet = useMemo(
    () =>
      new Set([
        ...STARTER_CABIN_ITEM_IDS,
        ...(cabin.ownedItemIds ?? []).filter((id) => Boolean(CABIN_ITEM_BY_ID[id])),
      ]),
    [cabin.ownedItemIds]
  );

  // Gacha pool excludes starter items and achievement-exclusive trophies (aligned with rewardEngine.rollCabinGacha)
  const gachaPoolItems = useMemo(
    () =>
      CABIN_CATALOG.filter(
        (item) => item.acquireMode !== 'achievement' && item.acquireMode !== 'starter'
      ),
    []
  );

  const unownedGachaItems = useMemo(
    () => gachaPoolItems.filter((item) => !ownedSet.has(item.id)),
    [gachaPoolItems, ownedSet]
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
    switch (shopFilter) {
      case 'sweetcool':
        return CABIN_CATALOG.filter((item) => isSweetCoolItem(item));
      case 'cream':
        return CABIN_CATALOG.filter(
          (item) => item.theme === 'cream' && item.acquireMode !== 'achievement'
        );
      case 'starry':
        return CABIN_CATALOG.filter(
          (item) => item.theme === 'starry' && item.acquireMode !== 'achievement'
        );
      case 'pet':
        return CABIN_CATALOG.filter((item) => item.category === 'pet');
      case 'outfit':
        return CABIN_CATALOG.filter((item) => item.category === 'outfit');
      case 'achievement':
        return CABIN_CATALOG.filter((item) => item.acquireMode === 'achievement');
      default:
        return CABIN_CATALOG;
    }
  }, [shopFilter]);

  const handleRollGacha = useCallback(() => {
    if (unownedGachaItems.length === 0 || gachaTokens < 1) {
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
  }, [gachaTokens, onRollCabinGacha, unownedGachaItems.length]);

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

  const handleShopBuyAndEquip = (item: CabinItemDef) => {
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
    playPlaceFurniture(soundEnabled);
    if (equipRes.ok) {
      setFeedbackMsg(`已买下并摆上「${item.name}」！`);
    } else {
      setFeedbackMsg(`已买下「${item.name}」！`);
    }
  };

  const handleShopEquip = (item: CabinItemDef) => {
    const res = onEquipCabinItem(item.slot, item.id);
    if (res.ok) {
      playPlaceFurniture(soundEnabled);
      setFeedbackMsg(`已为星屋换上「${item.name}」！`);
    } else if (res.reason) {
      setFeedbackMsg(res.reason);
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
      aria-label="星屋扭蛋机与好物商店"
      data-testid="cabin-shop-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget && !showCinema) handleCloseModal();
      }}
    >
      <style>{`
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
        .csm-outfit-banner {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 10px 12px;
          border-radius: 14px;
          background: linear-gradient(135deg, #FAF5FF 0%, #FDF2F8 100%);
          border: 1.5px solid #DDD6FE;
          color: #4C1D95;
          font-size: 0.82rem;
          font-weight: 700;
        }
        .csm-wardrobe-jump {
          min-height: 36px;
          padding: 5px 12px;
          border-radius: 10px;
          border: 1.5px solid #A855F7;
          background: linear-gradient(135deg, #6D28D9 0%, #EC4899 100%);
          color: #FFFDF9;
          font-size: 0.78rem;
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
            <span>星屋扭蛋与好物屋</span>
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
            <span>家具与穿搭商店</span>
          </button>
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
                        src={wonItem.assetPath}
                        alt={wonItem.name}
                        className="cabin-gacha-reveal-img"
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
                      击败守关 Boss、攻克复仇错题、开启阶段宝箱、领取成就或拿每日金星都可得扭蛋币！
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
                disabled={allCollected || gachaTokens < 1}
                onPointerDown={() => {
                  if (!allCollected && gachaTokens >= 1) {
                    playGachaShake(soundEnabled);
                  }
                }}
                onClick={handleRollGacha}
              >
                <Sparkles size={18} />
                <span>
                  {allCollected
                    ? '全扭蛋池已集齐（不扣币）'
                    : gachaTokens < 1
                      ? '扭蛋币不足（去闯关获取）'
                      : '摇一摇开扭蛋'}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="cabin-shop-panel" data-testid="cabin-shop-panel">
            <div className="cabin-shop-filters" role="group" aria-label="商品分类筛选">
              {SHOP_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`cabin-filter-pill ${shopFilter === f.key ? 'active' : ''}`}
                  data-testid={`cabin-shop-filter-${f.key}`}
                  onClick={() => {
                    playTap(soundEnabled);
                    setShopFilter(f.key);
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {shopFilter === 'outfit' && onOpenWardrobe && (
              <div className="csm-outfit-banner">
                <span>
                  想体验 14 层零穿模甜酷纸娃娃与 42 件原创发型裙装自由混搭？
                </span>
                <button
                  type="button"
                  className="csm-wardrobe-jump"
                  data-testid="btn-shop-open-wardrobe"
                  onClick={() => {
                    playTap(soundEnabled);
                    onOpenWardrobe();
                  }}
                >
                  <Shirt size={15} />
                  <span>打开魔法换装间</span>
                </button>
              </div>
            )}

            <div className="cabin-item-grid">
              {filteredShopItems.map((item) => {
                const isOwned = ownedSet.has(item.id);
                const isEquipped = equipped[item.slot] === item.id;
                const isAchievementExclusive = item.acquireMode === 'achievement';
                const canAfford = !isAchievementExclusive && state.wallet.coins >= item.priceCoins;
                const missingCoins = Math.max(0, item.priceCoins - state.wallet.coins);
                const starTier = resolveItemStarTier(item);
                const tierMeta = getStarTierStyle(starTier);

                return (
                  <div
                    key={item.id}
                    className={`cabin-item-card ${
                      isEquipped ? 'is-equipped' : isOwned ? 'is-owned' : ''
                    } ${starTier === 5 ? 'csm-item-card-tier5' : ''}`}
                    data-testid={`cabin-item-card-${item.id}`}
                  >
                    <div className="cabin-item-preview-wrap">
                      <img
                        src={item.assetPath}
                        alt={item.name}
                        className="cabin-item-preview"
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
                      <span className="cabin-slot-badge">{SLOT_LABELS[item.slot]}</span>
                      <span className={`cabin-rarity-badge ${item.rarity}`}>
                        {isAchievementExclusive ? '成就限定' : RARITY_LABELS[item.rarity]}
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
                          <span>已摆上</span>
                        </button>
                      ) : isOwned ? (
                        <button
                          type="button"
                          className="quest-btn-3d primary sm cabin-item-btn"
                          data-testid={`btn-equip-item-${item.id}`}
                          onClick={() => handleShopEquip(item)}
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
                          onClick={() => handleShopBuyAndEquip(item)}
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
              })}
            </div>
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
          canRollAgain={!allCollected && gachaTokens >= 1}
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
