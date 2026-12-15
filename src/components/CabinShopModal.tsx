import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CABIN_CATALOG,
  CABIN_ITEM_BY_ID,
  CABIN_SLOTS_META,
  DEFAULT_STAR_CABIN,
  STARTER_CABIN_ITEM_IDS,
} from '../data/cabinCatalog';
import {
  playGachaPop,
  playGachaShake,
  playPlaceFurniture,
  playTap,
} from '../core/soundEngine';
import type {
  AppStateV1,
  CabinItemDef,
  CabinRarity,
  CabinSlotId,
} from '../core/types';
import { AppIcon } from './AppIcon';

export interface CabinShopModalProps {
  state: AppStateV1;
  initialTab: 'gacha' | 'shop';
  onBuyCabinItem: (itemId: string) => { ok: boolean; reason?: string };
  onRollCabinGacha: () => { ok: boolean; itemId?: string; reason?: string };
  onEquipCabinItem: (slot: CabinSlotId, itemId: string | null) => { ok: boolean; reason?: string };
  onClose: () => void;
}

type ShopFilterKey = 'all' | 'cream' | 'starry' | 'pet' | 'outfit';

const SHOP_FILTERS: Array<{ key: ShopFilterKey; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'cream', label: '奶油暖居' },
  { key: 'starry', label: '梦幻星空' },
  { key: 'pet', label: '萌宠' },
  { key: 'outfit', label: '星团子穿搭' },
];

const RARITY_LABELS: Record<CabinRarity, string> = {
  starter: '初始珍藏',
  cozy: '暖心好物',
  rare: '星光稀有',
};

const SLOT_LABELS: Record<CabinSlotId, string> = Object.fromEntries(
  CABIN_SLOTS_META.map((meta) => [meta.slot, meta.label])
) as Record<CabinSlotId, string>;

export const CabinShopModal: React.FC<CabinShopModalProps> = ({
  state,
  initialTab,
  onBuyCabinItem,
  onRollCabinGacha,
  onEquipCabinItem,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'gacha' | 'shop'>(initialTab);
  const [shopFilter, setShopFilter] = useState<ShopFilterKey>('all');
  const [wonItem, setWonItem] = useState<CabinItemDef | null>(null);
  const [revealSeq, setRevealSeq] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const cabin = state.starCabin ?? DEFAULT_STAR_CABIN;
  const equipped = cabin.equipped ?? DEFAULT_STAR_CABIN.equipped;
  const soundEnabled = state.settings.soundEnabled;
  const gachaTokens = state.wallet.gachaTokens ?? 0;

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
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

  const unownedItems = useMemo(
    () => CABIN_CATALOG.filter((item) => !ownedSet.has(item.id)),
    [ownedSet]
  );

  const filteredShopItems = useMemo(() => {
    switch (shopFilter) {
      case 'cream':
        return CABIN_CATALOG.filter((item) => item.theme === 'cream');
      case 'starry':
        return CABIN_CATALOG.filter((item) => item.theme === 'starry');
      case 'pet':
        return CABIN_CATALOG.filter((item) => item.category === 'pet');
      case 'outfit':
        return CABIN_CATALOG.filter((item) => item.category === 'outfit');
      default:
        return CABIN_CATALOG;
    }
  }, [shopFilter]);

  const handleRollGacha = () => {
    if (unownedItems.length === 0 || gachaTokens < 1) {
      return;
    }
    const res = onRollCabinGacha();
    if (!res.ok) {
      setFeedbackMsg(res.reason ?? '暂时无法开启扭蛋，请稍后再试。');
      return;
    }
    const item = res.itemId ? CABIN_ITEM_BY_ID[res.itemId] ?? null : null;
    setWonItem(item);
    setRevealSeq((n) => n + 1);
    setFeedbackMsg(null);
    setIsShaking(true);
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(() => {
      setIsShaking(false);
      shakeTimerRef.current = null;
    }, 320);
    playGachaPop(soundEnabled);
  };

  const handleEquipWonItem = () => {
    if (!wonItem) return;
    const res = onEquipCabinItem(wonItem.slot, wonItem.id);
    if (res.ok) {
      playPlaceFurniture(soundEnabled);
      setFeedbackMsg(`已把「${wonItem.name}」放进星屋啦！`);
    } else if (res.reason) {
      setFeedbackMsg(res.reason);
    }
  };

  const handleShopBuyAndEquip = (item: CabinItemDef) => {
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

  const allCollected = unownedItems.length === 0;
  const wonItemEquipped = wonItem ? equipped[wonItem.slot] === wonItem.id : false;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="星屋扭蛋机与好物商店"
      data-testid="cabin-shop-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel cabin-shop-modal-panel">
        <div className="modal-header">
          <div className="cabin-modal-title">
            <AppIcon name="cabin" size={22} />
            <span>星屋好物屋</span>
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
                onClose();
              }}
            >
              <AppIcon name="cross" size={16} />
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
            <AppIcon name="gacha" size={18} />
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
              setActiveTab('shop');
            }}
          >
            <AppIcon name="cabin" size={18} />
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
              <AppIcon name="sparkle" size={18} />
              <span>100% 必出未拥有新品 · 绝不抽重 · 零氪纯靠闯关赚取</span>
            </div>

            <div className="cabin-gacha-stats">
              <div className="cabin-gacha-stat-pill">
                <AppIcon name="gacha" size={18} />
                <span>当前扭蛋币：{gachaTokens} 枚</span>
              </div>
              <div className="cabin-gacha-stat-pill">
                <AppIcon name="chest" size={18} />
                <span>
                  剩余未收集新品：{unownedItems.length} / {CABIN_CATALOG.length} 件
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
                      <span className={`cabin-rarity-badge ${wonItem.rarity}`}>
                        {RARITY_LABELS[wonItem.rarity]}
                      </span>
                      <span className="cabin-slot-badge">{SLOT_LABELS[wonItem.slot]}</span>
                    </div>
                    <h4 className="cabin-gacha-reveal-name">{wonItem.name}</h4>
                    <p className="cabin-gacha-reveal-desc">{wonItem.description}</p>

                    <button
                      type="button"
                      className={`quest-btn-3d ${wonItemEquipped ? 'neutral' : 'primary'}`}
                      data-testid="btn-equip-gacha-item"
                      disabled={wonItemEquipped}
                      onClick={handleEquipWonItem}
                    >
                      {wonItemEquipped ? (
                        <>
                          <AppIcon name="check" size={16} />
                          <span>已放进星屋</span>
                        </>
                      ) : (
                        <span>立刻放进星屋</span>
                      )}
                    </button>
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
                      击败守关 Boss、攻克复仇错题、开启阶段宝箱或拿每日金星都可得扭蛋币！
                    </p>
                  )}
                </div>
              )}

              {allCollected && (
                <div className="cabin-gacha-complete" data-testid="gacha-all-collected">
                  <AppIcon name="celebrate" size={24} />
                  <span>
                    太棒了！星屋全部 {CABIN_CATALOG.length} 件图鉴已集齐，不会消耗扭蛋币。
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
                <AppIcon name="gacha" size={20} />
                <span>
                  {allCollected
                    ? '全图鉴已集齐（不扣币）'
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

            <div className="cabin-item-grid">
              {filteredShopItems.map((item) => {
                const isOwned = ownedSet.has(item.id);
                const isEquipped = equipped[item.slot] === item.id;
                const canAfford = state.wallet.coins >= item.priceCoins;
                const missingCoins = Math.max(0, item.priceCoins - state.wallet.coins);

                return (
                  <div
                    key={item.id}
                    className={`cabin-item-card ${
                      isEquipped ? 'is-equipped' : isOwned ? 'is-owned' : ''
                    }`}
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
                      <span className="cabin-slot-badge">{SLOT_LABELS[item.slot]}</span>
                      <span className={`cabin-rarity-badge ${item.rarity}`}>
                        {RARITY_LABELS[item.rarity]}
                      </span>
                    </div>

                    <div className="cabin-item-name">{item.name}</div>
                    <div className="cabin-item-desc">{item.description}</div>

                    <div className="cabin-item-footer">
                      <span className="cabin-item-price">
                        <AppIcon name="coin" size={16} />
                        <span>
                          {item.priceCoins === 0 ? '初始赠送' : `${item.priceCoins} 币`}
                        </span>
                      </span>

                      {isEquipped ? (
                        <button
                          type="button"
                          className="quest-btn-3d sm cabin-item-btn equipped"
                          data-testid={`btn-equipped-item-${item.id}`}
                          disabled
                        >
                          <AppIcon name="check" size={14} />
                          <span>已摆上</span>
                        </button>
                      ) : isOwned ? (
                        <button
                          type="button"
                          className="quest-btn-3d primary sm cabin-item-btn"
                          data-testid={`btn-equip-item-${item.id}`}
                          onClick={() => handleShopEquip(item)}
                        >
                          一键换上
                        </button>
                      ) : canAfford ? (
                        <button
                          type="button"
                          className="quest-btn-3d amber sm cabin-item-btn"
                          data-testid={`btn-buy-item-${item.id}`}
                          onClick={() => handleShopBuyAndEquip(item)}
                        >
                          买下并摆上
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="quest-btn-3d neutral sm cabin-item-btn"
                          data-testid={`btn-buy-item-${item.id}`}
                          disabled
                        >
                          还差 {missingCoins} 币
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
    </div>
  );
};
