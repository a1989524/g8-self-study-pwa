import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CABIN_CATALOG,
  CABIN_ITEM_BY_ID,
  CABIN_SLOTS_META,
  DEFAULT_STAR_CABIN,
  MASCOT_BOOP_QUOTES,
  STARTER_CABIN_ITEM_IDS,
} from '../data/cabinCatalog';
import { MASCOT_PATHS } from '../data/iconManifest';
import { isCabinDecorUnlocked } from '../core/rewardEngine';
import { playMascotBoop, playPlaceFurniture, playTap } from '../core/soundEngine';
import type { AppStateV1, CabinItemDef, CabinSlotId } from '../core/types';
import { AppIcon } from './AppIcon';

export interface StarCabinStageProps {
  state: AppStateV1;
  dateKey: string;
  onEquipCabinItem: (slot: CabinSlotId, itemId: string | null) => { ok: boolean; reason?: string };
  onToggleCabinLamp: () => void;
  onOpenShop: (initialTab: 'gacha' | 'shop') => void;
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

const MASCOT_ACCESSORY_SLOTS: readonly CabinSlotId[] = ['neck', 'eyewear', 'hat', 'hand'];

export const StarCabinStage: React.FC<StarCabinStageProps> = ({
  state,
  dateKey,
  onEquipCabinItem,
  onToggleCabinLamp,
  onOpenShop,
}) => {
  const cabin = state.starCabin ?? DEFAULT_STAR_CABIN;
  const equipped = cabin.equipped ?? DEFAULT_STAR_CABIN.equipped;
  const soundEnabled = state.settings.soundEnabled;
  const mascotName = cabin.mascotName || DEFAULT_STAR_CABIN.mascotName;

  const ownedSet = useMemo(
    () =>
      new Set([
        ...STARTER_CABIN_ITEM_IDS,
        ...(cabin.ownedItemIds ?? []).filter((id) => Boolean(CABIN_ITEM_BY_ID[id])),
      ]),
    [cabin.ownedItemIds]
  );

  const [activeSlot, setActiveSlot] = useState<CabinSlotId | null>(null);
  const [highlightedSlot, setHighlightedSlot] = useState<CabinSlotId | null>(null);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [isBooping, setIsBooping] = useState(false);
  const lastQuoteIdxRef = useRef<number>(-1);

  const bubbleTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const boopTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
      if (boopTimerRef.current !== null) window.clearTimeout(boopTimerRef.current);
    };
  }, []);

  const showBubble = (text: string) => {
    setBubbleText(text);
    if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => {
      setBubbleText(null);
      bubbleTimerRef.current = null;
    }, 4500);
  };

  const triggerHighlight = (slot: CabinSlotId) => {
    setHighlightedSlot(slot);
    if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedSlot(null);
      highlightTimerRef.current = null;
    }, 900);
  };

  const roomId =
    equipped.room && CABIN_ITEM_BY_ID[equipped.room]?.slot === 'room'
      ? equipped.room
      : 'room-cream';
  const roomItem = CABIN_ITEM_BY_ID[roomId] ?? CABIN_ITEM_BY_ID['room-cream'];
  const equippedLamp = equipped.lamp ? CABIN_ITEM_BY_ID[equipped.lamp] : undefined;
  const showLampGlow = Boolean(cabin.lampOn && equippedLamp);

  const unlockInfo = isCabinDecorUnlocked(state, dateKey);
  const gachaTokens = state.wallet.gachaTokens ?? 0;
  const ownedCount = ownedSet.size;
  const totalCount = CABIN_CATALOG.length;

  const handleFurnitureClick = (slot: CabinSlotId, item: CabinItemDef) => {
    triggerHighlight(slot);
    if (slot === 'lamp') {
      onToggleCabinLamp();
      playTap(soundEnabled);
      showBubble(
        cabin.lampOn
          ? '小夜灯轻轻歇息啦，再点一下随时重新点亮。'
          : item.interactQuote
      );
      return;
    }
    playPlaceFurniture(soundEnabled);
    showBubble(item.interactQuote);
  };

  const handleMascotBoop = () => {
    playMascotBoop(soundEnabled);
    setIsBooping(true);
    if (boopTimerRef.current !== null) window.clearTimeout(boopTimerRef.current);
    boopTimerRef.current = window.setTimeout(() => {
      setIsBooping(false);
      boopTimerRef.current = null;
    }, 550);

    if (MASCOT_BOOP_QUOTES.length > 0) {
      let nextIdx = Math.floor(Math.random() * MASCOT_BOOP_QUOTES.length);
      if (MASCOT_BOOP_QUOTES.length > 1 && nextIdx === lastQuoteIdxRef.current) {
        nextIdx = (nextIdx + 1) % MASCOT_BOOP_QUOTES.length;
      }
      lastQuoteIdxRef.current = nextIdx;
      const quote = MASCOT_BOOP_QUOTES[nextIdx];
      if (quote) {
        showBubble(quote);
      }
    }
  };

  const handleSlotTabClick = (slot: CabinSlotId) => {
    if (!unlockInfo.unlocked) return;
    playTap(soundEnabled);
    setActiveSlot((prev) => (prev === slot ? null : slot));
  };

  const handleEquipClick = (slot: CabinSlotId, itemId: string | null) => {
    if (!unlockInfo.unlocked) return;
    const res = onEquipCabinItem(slot, itemId);
    if (!res.ok) {
      if (res.reason) showBubble(res.reason);
      return;
    }
    if (itemId) {
      playPlaceFurniture(soundEnabled);
      const item = CABIN_ITEM_BY_ID[itemId];
      if (item) {
        showBubble(item.interactQuote);
      }
    } else {
      playTap(soundEnabled);
      showBubble('已收进星屋百宝箱，随时可以再换上来哦。');
    }
  };

  const activeSlotMeta = activeSlot
    ? CABIN_SLOTS_META.find((meta) => meta.slot === activeSlot)
    : undefined;
  const activeOwnedItems = useMemo(() => {
    if (!activeSlot) return [];
    return CABIN_CATALOG.filter((item) => item.slot === activeSlot && ownedSet.has(item.id));
  }, [activeSlot, ownedSet]);

  return (
    <section className="card cabin-stage-card" data-testid="star-cabin-stage">
      <div className="cabin-stage-header">
        <div className="cabin-stage-title-group">
          <h3 className="star-section-title">
            <AppIcon name="cabin" size={22} /> 我的星屋庄园
          </h3>
          <span className="star-section-meta">
            点击房间家具或轻拍{mascotName}，看看它的暖心回应
          </span>
        </div>

        <div className="cabin-stage-actions">
          <button
            type="button"
            className="quest-btn-3d amber cabin-action-btn"
            data-testid="btn-open-gacha"
            disabled={!unlockInfo.unlocked}
            onClick={() => {
              if (!unlockInfo.unlocked) return;
              playTap(soundEnabled);
              onOpenShop('gacha');
            }}
          >
            <AppIcon name="gacha" size={20} />
            <span>星光扭蛋机</span>
            <span
              className={`cabin-token-badge ${gachaTokens > 0 ? 'has-tokens' : 'empty'}`}
              data-testid="cabin-gacha-token-badge"
            >
              {gachaTokens}
            </span>
          </button>

          <button
            type="button"
            className="quest-btn-3d primary cabin-action-btn"
            data-testid="btn-open-cabin-shop"
            disabled={!unlockInfo.unlocked}
            onClick={() => {
              if (!unlockInfo.unlocked) return;
              playTap(soundEnabled);
              onOpenShop('shop');
            }}
          >
            <AppIcon name="cabin" size={20} />
            <span>家具穿搭商店</span>
            <span className="cabin-owned-badge" data-testid="cabin-owned-progress">
              {ownedCount}/{totalCount}
            </span>
          </button>
        </div>
      </div>

      <div className="cabin-stage-wrap">
        <div
          className={`cabin-stage ${!cabin.lampOn && equippedLamp ? 'is-dim' : ''}`}
        >
          <img
            src={roomItem?.assetPath ?? './art/cabin/room-cream.webp'}
            alt={roomItem?.name ?? '奶油暖居房间'}
            className="cabin-bg-img"
            draggable={false}
          />

          {showLampGlow && <div className="cabin-lamp-glow" aria-hidden="true" />}

          {STAGE_FURNITURE_SLOTS.map((slot) => {
            const itemId = equipped[slot];
            const item = itemId ? CABIN_ITEM_BY_ID[itemId] : undefined;
            if (!item || item.slot !== slot) return null;
            const isLampOff = slot === 'lamp' && !cabin.lampOn;
            return (
              <button
                key={item.id}
                type="button"
                className={`cabin-slot-layer cabin-slot-${slot} ${
                  highlightedSlot === slot ? 'is-active' : ''
                } ${isLampOff ? 'is-lamp-off' : ''}`}
                data-testid={`cabin-stage-item-${slot}`}
                aria-label={
                  slot === 'lamp'
                    ? `${item.name}（点击${cabin.lampOn ? '关灯' : '开灯'}）`
                    : `${item.name}（点击互动）`
                }
                style={{
                  position: 'absolute',
                  left: `${item.posPct.left}%`,
                  top: `${item.posPct.top}%`,
                  width: `${item.posPct.width}%`,
                  zIndex: item.zIndex,
                }}
                onClick={() => handleFurnitureClick(slot, item)}
              >
                <img
                  src={item.assetPath}
                  alt=""
                  className="cabin-slot-img"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                  draggable={false}
                />
              </button>
            );
          })}

          <button
            type="button"
            className={`cabin-mascot-wrap ${isBooping ? 'cabin-mascot-boop' : ''}`}
            data-testid="cabin-mascot-btn"
            aria-label={`轻拍${mascotName}互动打气`}
            style={{
              position: 'absolute',
              left: '38%',
              top: '44%',
              width: '22%',
              zIndex: 40,
            }}
            onClick={handleMascotBoop}
          >
            <img
              src={MASCOT_PATHS.base}
              alt={mascotName}
              className="cabin-mascot-base"
              style={{
                position: 'relative',
                zIndex: 1,
                width: '100%',
                height: 'auto',
                display: 'block',
              }}
              draggable={false}
            />
            {MASCOT_ACCESSORY_SLOTS.map((slot) => {
              const itemId = equipped[slot];
              const def = itemId ? CABIN_ITEM_BY_ID[itemId] : undefined;
              if (!def || def.slot !== slot) return null;
              return (
                <img
                  key={def.id}
                  src={def.assetPath}
                  alt={def.name}
                  className={`cabin-mascot-acc cabin-mascot-acc-${slot}`}
                  style={{
                    position: 'absolute',
                    left: `${def.posPct.left}%`,
                    top: `${def.posPct.top}%`,
                    width: `${def.posPct.width}%`,
                    zIndex: def.zIndex,
                    pointerEvents: 'none',
                  }}
                  draggable={false}
                />
              );
            })}
          </button>

          {bubbleText && (
            <div
              className="cabin-speech-bubble"
              data-testid="cabin-speech-bubble"
              role="status"
              aria-live="polite"
            >
              <span className="cabin-speech-name">{mascotName}：</span>
              <span>{bubbleText}</span>
            </div>
          )}
        </div>
      </div>

      {!unlockInfo.unlocked && (
        <div className="cabin-lock-banner" data-testid="cabin-lock-banner" role="status">
          <AppIcon name="lock" size={18} />
          <span>
            今日还差 {unlockInfo.remainingLevels} 关即可解锁自由换装与商店，先去地图闯关攒能量币吧！
          </span>
        </div>
      )}

      <div className="cabin-slot-bar" data-testid="cabin-slot-bar">
        <div className="cabin-slot-tabs" role="group" aria-label="星屋装扮槽位">
          {CABIN_SLOTS_META.map((meta) => {
            const isEquipped = Boolean(equipped[meta.slot]);
            const isOpen = unlockInfo.unlocked && activeSlot === meta.slot;
            return (
              <button
                key={meta.slot}
                type="button"
                className={`cabin-slot-tab ${isOpen ? 'is-open' : ''} ${
                  isEquipped ? 'is-equipped' : ''
                }`}
                data-testid={`cabin-slot-tab-${meta.slot}`}
                aria-pressed={isOpen}
                disabled={!unlockInfo.unlocked}
                onClick={() => handleSlotTabClick(meta.slot)}
              >
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>

        {unlockInfo.unlocked && activeSlot !== null && (
          <div className="cabin-slot-tray" data-testid={`cabin-slot-tray-${activeSlot}`}>
            <div className="cabin-slot-tray-head">
              <span className="cabin-slot-tray-title">
                {activeSlotMeta?.label ?? '当前槽位'} · 已拥有 {activeOwnedItems.length} 件
              </span>
              <button
                type="button"
                className="btn btn-ghost cabin-tray-close"
                data-testid="btn-close-slot-tray"
                onClick={() => {
                  playTap(soundEnabled);
                  setActiveSlot(null);
                }}
              >
                收起
              </button>
            </div>

            <div className="cabin-slot-chips">
              {activeOwnedItems.map((item) => {
                const isCurrent = equipped[activeSlot] === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`cabin-equip-chip ${isCurrent ? 'is-current' : ''}`}
                    data-testid={`cabin-equip-chip-${item.id}`}
                    onClick={() => handleEquipClick(activeSlot, item.id)}
                  >
                    <img
                      src={item.assetPath}
                      alt=""
                      className="cabin-equip-thumb"
                      width={26}
                      height={26}
                      draggable={false}
                    />
                    <span>{item.name}</span>
                    {isCurrent && <AppIcon name="check" size={14} />}
                  </button>
                );
              })}

              {activeSlot !== 'room' && (
                <button
                  type="button"
                  className="cabin-equip-chip unequip"
                  data-testid={`cabin-unequip-${activeSlot}`}
                  disabled={!equipped[activeSlot]}
                  onClick={() => handleEquipClick(activeSlot, null)}
                >
                  卸下
                </button>
              )}

              {activeOwnedItems.length === 0 && (
                <span className="cabin-slot-empty">
                  该槽位暂未解锁物品，去星光扭蛋机或商店挑一件吧！
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
