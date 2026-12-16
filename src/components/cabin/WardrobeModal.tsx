import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crown,
  Eye,
  Feather,
  Footprints,
  Gift,
  Glasses,
  Heart,
  HelpCircle,
  Layers,
  Lock,
  Moon,
  RotateCcw,
  Scissors,
  Shirt,
  ShoppingBag,
  Shuffle,
  Smile,
  Sparkles,
  Star,
  Trophy,
  Wand2,
  X,
} from 'lucide-react';
import type { DollOutfitState, GachaStarTier } from '../../core/types';
import {
  buildRandomDollOutfit,
  countEquippedDollLayers,
  DEFAULT_DOLL_OUTFITS,
  DOLL_CHARACTER_BY_ID,
  DOLL_CHARACTERS,
  DOLL_EXPRESSIONS,
  DOLL_SLOTS_META,
  DOLL_THEME_LABELS,
  DOLL_WARDROBE_CATALOG,
  equipDollLayer,
  getDollOutfitForCharacter,
  getStarterWardrobeIds,
  isDollCharacterUnlocked,
  mapLegacyMascotItemsToWardrobe,
  type DollCharacterDef,
  type DollExpression,
  type DollLayerSlot,
  type DollWardrobeItemDef,
} from '../../core/dollRig';
import { playPlaceFurniture, playTap } from '../../core/soundEngine';
import { AppIcon } from '../AppIcon';
import { PaperDollRenderer, WardrobeItemSwatch } from './PaperDollRenderer';

export interface WardrobeModalProps {
  coins: number;
  ownedItemIds: string[];
  activeDollId: string;
  dollOutfits?: Record<string, DollOutfitState>;
  soundEnabled?: boolean;
  onSelectDoll: (dollId: string) => void;
  onChangeOutfit: (dollId: string, nextOutfit: DollOutfitState) => void;
  onBuyWardrobeItem?: (
    itemId: string,
    priceCoins: number
  ) => { ok: boolean; reason?: string };
  onOpenGacha?: () => void;
  onClose: () => void;
}

function renderSlotIcon(slot: DollLayerSlot): React.ReactNode {
  switch (slot) {
    case 'headwear':
      return <Crown size={15} />;
    case 'hair_front':
      return <Scissors size={15} />;
    case 'hair_back':
      return <Sparkles size={15} />;
    case 'eyewear':
      return <Glasses size={15} />;
    case 'neck':
      return <Heart size={15} />;
    case 'dress':
      return <Sparkles size={15} />;
    case 'top':
      return <Shirt size={15} />;
    case 'bottom':
      return <Layers size={15} />;
    case 'shoes':
      return <Footprints size={15} />;
    case 'back_wing':
      return <Feather size={15} />;
    case 'hand':
      return <Wand2 size={15} />;
    case 'aura':
      return <Star size={15} />;
  }
}

function renderExpressionIcon(expr: DollExpression): React.ReactNode {
  switch (expr) {
    case 'happy':
      return <Smile size={14} />;
    case 'wink':
      return <Eye size={14} />;
    case 'starry':
      return <Star size={14} />;
    case 'sleep':
      return <Moon size={14} />;
    case 'think':
      return <HelpCircle size={14} />;
  }
}

function getStarTierMeta(tier: GachaStarTier): {
  label: string;
  bg: string;
  color: string;
  border: string;
} {
  if (tier === 5) {
    return {
      label: '5 星',
      bg: 'linear-gradient(135deg, #FEF3C7 0%, #FBCFE8 100%)',
      color: '#9D174D',
      border: '#F59E0B',
    };
  }
  if (tier === 4) {
    return {
      label: '4 星',
      bg: 'linear-gradient(135deg, #F3E8FF 0%, #EDE9FE 100%)',
      color: '#6B21A8',
      border: '#A855F7',
    };
  }
  return {
    label: '3 星',
    bg: '#F1F5F9',
    color: '#475569',
    border: '#CBD5E1',
  };
}

function getConflictHint(item: DollWardrobeItemDef): string | null {
  if (item.isFullHood) return '连体兜帽 · 后发自动贴合内层';
  if (item.slot === 'dress') return '与上衣/下装互斥';
  if (item.slot === 'top' || item.slot === 'bottom') return '可自由上下混搭（与连衣裙互斥）';
  return null;
}

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  coins,
  ownedItemIds,
  activeDollId,
  dollOutfits,
  soundEnabled = true,
  onSelectDoll,
  onChangeOutfit,
  onBuyWardrobeItem,
  onOpenGacha,
  onClose,
}) => {
  const safeActiveDollId = DOLL_CHARACTER_BY_ID[activeDollId] ? activeDollId : 'berry';
  const [viewingDollId, setViewingDollId] = useState<string>(safeActiveDollId);
  const [activeSlot, setActiveSlot] = useState<DollLayerSlot>('headwear');
  const [tryOnItem, setTryOnItem] = useState<DollWardrobeItemDef | null>(null);
  const [previewExpr, setPreviewExpr] = useState<DollExpression | null>(null);
  const [sheenSeq, setSheenSeq] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setViewingDollId(safeActiveDollId);
  }, [safeActiveDollId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const ownedWardrobeSet = useMemo(() => {
    return new Set<string>([
      ...getStarterWardrobeIds(),
      ...mapLegacyMascotItemsToWardrobe(ownedItemIds),
    ]);
  }, [ownedItemIds]);

  const ownedItemCount = useMemo(
    () => DOLL_WARDROBE_CATALOG.filter((item) => ownedWardrobeSet.has(item.id)).length,
    [ownedWardrobeSet]
  );

  const viewingChar: DollCharacterDef =
    DOLL_CHARACTER_BY_ID[viewingDollId] ?? DOLL_CHARACTER_BY_ID['berry']!;
  const isViewingCharUnlocked = isDollCharacterUnlocked(viewingChar.id, ownedItemIds);

  const savedOutfit = useMemo(
    () => getDollOutfitForCharacter(dollOutfits, viewingChar.id),
    [dollOutfits, viewingChar.id]
  );

  // Merge live try-on preview (if any) without mutating saved state
  const displayOutfit = useMemo(() => {
    let base: DollOutfitState = {
      ...savedOutfit,
      expression: previewExpr ?? savedOutfit.expression ?? 'happy',
      equippedLayers: { ...savedOutfit.equippedLayers },
    };
    if (tryOnItem && viewingChar.supportedSlots.includes(tryOnItem.slot)) {
      base = equipDollLayer(base, tryOnItem.id, tryOnItem.slot);
    }
    return base;
  }, [savedOutfit, previewExpr, tryOnItem, viewingChar.supportedSlots]);

  const equippedCount = useMemo(() => countEquippedDollLayers(displayOutfit), [displayOutfit]);
  const slotSupported = viewingChar.supportedSlots.includes(activeSlot);

  const itemsInActiveSlot = useMemo(
    () => DOLL_WARDROBE_CATALOG.filter((item) => item.slot === activeSlot),
    [activeSlot]
  );

  const triggerSheen = () => setSheenSeq((n) => n + 1);

  const handleSelectCharacter = (char: DollCharacterDef) => {
    playTap(soundEnabled);
    setViewingDollId(char.id);
    setTryOnItem(null);
    setPreviewExpr(null);
    setFeedback(null);
    triggerSheen();

    if (!char.supportedSlots.includes(activeSlot)) {
      setActiveSlot('headwear');
    }

    if (isDollCharacterUnlocked(char.id, ownedItemIds)) {
      onSelectDoll(char.id);
    } else {
      setFeedback(`正在预览「${char.name}」，解锁后即可切换出战并保存穿搭。`);
    }
  };

  const handleUnlockCharacter = (char: DollCharacterDef) => {
    if (!onBuyWardrobeItem) {
      setFeedback('当前模式暂未开启金币直购，可前往星光扭蛋机抽取。');
      return;
    }
    const res = onBuyWardrobeItem(char.id, char.priceCoins);
    if (!res.ok) {
      setFeedback(res.reason ?? '能量币不足，继续闯关再来解锁吧！');
      return;
    }
    playPlaceFurniture(soundEnabled);
    triggerSheen();
    onSelectDoll(char.id);
    setFeedback(`已成功解锁角色「${char.name}」！`);
  };

  const handleExpressionChange = (expr: DollExpression) => {
    playTap(soundEnabled);
    if (isViewingCharUnlocked) {
      setPreviewExpr(null);
      onChangeOutfit(viewingChar.id, { ...savedOutfit, expression: expr });
    } else {
      setPreviewExpr(expr);
    }
  };

  const handleEquipOrUnequipOwned = (item: DollWardrobeItemDef) => {
    if (!slotSupported) return;
    if (!isViewingCharUnlocked) {
      // Allow live try-on even on locked character preview
      playTap(soundEnabled);
      setTryOnItem((prev) => (prev?.id === item.id ? null : item));
      triggerSheen();
      return;
    }

    const isCurrentlyEquipped = savedOutfit.equippedLayers[item.slot] === item.id;
    const nextOutfit = equipDollLayer(
      savedOutfit,
      isCurrentlyEquipped ? null : item.id,
      item.slot
    );
    setTryOnItem(null);
    onChangeOutfit(viewingChar.id, nextOutfit);
    if (isCurrentlyEquipped) {
      playTap(soundEnabled);
      setFeedback(`已卸下「${item.name}」。`);
    } else {
      playPlaceFurniture(soundEnabled);
      triggerSheen();
      setFeedback(
        item.isFullHood
          ? `已换上「${item.name}」，后发已自动贴合兜帽内层！`
          : `已换上「${item.name}」！`
      );
    }
  };

  const handleUnequipActiveSlot = () => {
    if (!isViewingCharUnlocked) {
      if (tryOnItem?.slot === activeSlot) setTryOnItem(null);
      return;
    }
    if (tryOnItem?.slot === activeSlot) {
      setTryOnItem(null);
    }
    if (!savedOutfit.equippedLayers[activeSlot]) return;
    playTap(soundEnabled);
    const nextOutfit = equipDollLayer(savedOutfit, null, activeSlot);
    onChangeOutfit(viewingChar.id, nextOutfit);
    setFeedback('已卸下当前部位装扮。');
  };

  const handleToggleTryOn = (item: DollWardrobeItemDef) => {
    playTap(soundEnabled);
    setTryOnItem((prev) => {
      const next = prev?.id === item.id ? null : item;
      if (next) {
        triggerSheen();
        setFeedback(`正在实时试穿「${item.name}」，看看搭不搭！`);
      } else {
        setFeedback(null);
      }
      return next;
    });
  };

  const handleBuyItem = (item: DollWardrobeItemDef) => {
    if (!onBuyWardrobeItem) {
      setFeedback('当前页面未接入商店直购，请前往星屋商店或扭蛋机获取。');
      return;
    }
    const res = onBuyWardrobeItem(item.id, item.priceCoins);
    if (!res.ok) {
      setFeedback(res.reason ?? '能量币不足，多闯几关再来买下它吧！');
      return;
    }
    playPlaceFurniture(soundEnabled);
    triggerSheen();
    setTryOnItem(null);
    if (isViewingCharUnlocked && viewingChar.supportedSlots.includes(item.slot)) {
      const nextOutfit = equipDollLayer(savedOutfit, item.id, item.slot);
      onChangeOutfit(viewingChar.id, nextOutfit);
      setFeedback(`已买下并立刻换上「${item.name}」！`);
    } else {
      setFeedback(`已将「${item.name}」收入衣橱！`);
    }
  };

  const handleRandomOutfit = () => {
    if (!isViewingCharUnlocked) {
      setFeedback(`先解锁「${viewingChar.name}」后就能为它一键魔法灵感搭配啦！`);
      return;
    }
    playPlaceFurniture(soundEnabled);
    triggerSheen();
    setTryOnItem(null);
    setPreviewExpr(null);
    const randomOutfit = buildRandomDollOutfit(viewingChar.id, ownedWardrobeSet);
    onChangeOutfit(viewingChar.id, randomOutfit);
    setFeedback('魔法灵感已降临！为你随机搭配了一套甜酷造型。');
  };

  const handleResetDefault = () => {
    if (!isViewingCharUnlocked) {
      setTryOnItem(null);
      setPreviewExpr(null);
      return;
    }
    const def = DEFAULT_DOLL_OUTFITS[viewingChar.id] ?? DEFAULT_DOLL_OUTFITS['berry']!;
    playTap(soundEnabled);
    triggerSheen();
    setTryOnItem(null);
    setPreviewExpr(null);
    onChangeOutfit(viewingChar.id, {
      dollId: def.dollId,
      expression: def.expression ?? 'happy',
      equippedLayers: { ...def.equippedLayers },
    });
    setFeedback(`已恢复「${viewingChar.name}」初始招牌造型。`);
  };

  const activeSlotEquippedId = savedOutfit.equippedLayers[activeSlot];
  const activeSlotOwnedCount = itemsInActiveSlot.filter((i) => ownedWardrobeSet.has(i.id)).length;

  return (
    <div
      className="modal-backdrop wm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="甜酷魔法换装间"
      data-testid="wardrobe-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <style>{`
        .wm-backdrop {
          position: fixed;
          inset: 0;
          z-index: 95;
          background: rgba(18, 12, 34, 0.66);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 14px;
        }
        .wm-panel {
          width: min(96vw, 1020px);
          max-height: 92vh;
          border-radius: 24px;
          background: linear-gradient(155deg, #FFFDF9 0%, #FAF5FF 55%, #FDF2F8 100%);
          border: 2px solid #DDD6FE;
          box-shadow: 0 24px 64px rgba(30, 27, 46, 0.34);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          color: #1E1B2E;
        }
        .wm-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 14px 20px;
          background: linear-gradient(90deg, #1E1B2E 0%, #31234A 60%, #4C1D95 100%);
          color: #FFFDF9;
          flex-shrink: 0;
        }
        .wm-title-wrap {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }
        .wm-title-icon {
          width: 36px;
          height: 36px;
          border-radius: 12px;
          background: linear-gradient(135deg, #A855F7 0%, #F472B6 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #FFFDF9;
          flex-shrink: 0;
        }
        .wm-title {
          margin: 0;
          font-size: 1.12rem;
          font-weight: 800;
          letter-spacing: 0.02em;
        }
        .wm-subtitle {
          font-size: 0.78rem;
          color: #E9D5FF;
        }
        .wm-header-right {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .wm-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 11px;
          border-radius: 999px;
          font-size: 0.84rem;
          font-weight: 700;
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(233, 213, 255, 0.28);
          color: #FFFDF9;
        }
        .wm-pill.coin {
          background: rgba(253, 230, 138, 0.2);
          border-color: rgba(253, 230, 138, 0.55);
          color: #FEF3C7;
        }
        .wm-close-btn {
          min-height: 40px;
          min-width: 40px;
          padding: 6px 12px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.28);
          background: rgba(255, 255, 255, 0.12);
          color: #FFFDF9;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
        }
        .wm-close-btn:hover {
          background: rgba(244, 114, 182, 0.34);
        }
        .wm-body {
          display: grid;
          grid-template-columns: minmax(290px, 360px) 1fr;
          flex: 1 1 auto;
          min-height: 0;
          overflow: hidden;
        }
        .wm-stage-col {
          padding: 16px;
          background: linear-gradient(180deg, #251B3A 0%, #372357 52%, #241938 100%);
          color: #FFFDF9;
          display: flex;
          flex-direction: column;
          gap: 12px;
          overflow-y: auto;
          border-right: 1.5px solid rgba(192, 132, 252, 0.28);
        }
        .wm-char-bar {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 6px;
        }
        .wm-char-btn {
          min-height: 46px;
          padding: 6px 4px;
          border-radius: 12px;
          border: 1.5px solid rgba(233, 213, 255, 0.22);
          background: rgba(255, 255, 255, 0.08);
          color: #E9D5FF;
          font-size: 0.78rem;
          font-weight: 700;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2px;
          cursor: pointer;
          transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;
        }
        .wm-char-btn.active {
          background: linear-gradient(135deg, rgba(168, 85, 247, 0.42), rgba(244, 114, 182, 0.36));
          border-color: #FDE68A;
          color: #FFFDF9;
          box-shadow: 0 0 0 2px rgba(253, 230, 138, 0.25);
        }
        .wm-char-sub {
          font-size: 0.68rem;
          opacity: 0.85;
          display: inline-flex;
          align-items: center;
          gap: 2px;
        }
        .wm-preview-stage {
          position: relative;
          border-radius: 20px;
          padding: 38px 10px 10px;
          background:
            radial-gradient(circle at 50% 44%, rgba(192, 132, 252, 0.34) 0%, rgba(168, 85, 247, 0.12) 48%, rgba(20, 17, 34, 0.55) 100%);
          border: 1.5px solid rgba(233, 213, 255, 0.28);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          min-height: 296px;
        }
        @keyframes wmSheenSweep {
          0% { transform: translateX(-140%) skewX(-22deg); opacity: 0; }
          25% { opacity: 0.85; }
          100% { transform: translateX(240%) skewX(-22deg); opacity: 0; }
        }
        .wm-sheen-beam {
          position: absolute;
          inset: 0;
          width: 48%;
          background: linear-gradient(
            90deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(253, 230, 138, 0.36) 45%,
            rgba(244, 114, 182, 0.34) 65%,
            rgba(255, 255, 255, 0) 100%
          );
          pointer-events: none;
          animation: wmSheenSweep 350ms ease-out forwards;
        }
        .wm-stage-top-meta {
          position: absolute;
          top: 10px;
          left: 10px;
          right: 10px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          pointer-events: none;
          gap: 6px;
        }
        .wm-stage-badge {
          padding: 3px 9px;
          border-radius: 999px;
          font-size: 0.72rem;
          font-weight: 700;
          background: rgba(30, 27, 46, 0.72);
          border: 1px solid rgba(233, 213, 255, 0.35);
          color: #F3E8FF;
        }
        .wm-stage-badge.tryon {
          background: rgba(244, 114, 182, 0.88);
          border-color: #FDE68A;
          color: #FFFDF9;
        }
        .wm-tryon-bar {
          width: 100%;
          padding: 8px 10px;
          border-radius: 12px;
          background: rgba(244, 114, 182, 0.2);
          border: 1px solid rgba(244, 114, 182, 0.55);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 0.78rem;
        }
        .wm-expr-row {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 5px;
        }
        .wm-expr-btn {
          min-height: 40px;
          padding: 5px 4px;
          border-radius: 10px;
          border: 1.5px solid rgba(233, 213, 255, 0.22);
          background: rgba(255, 255, 255, 0.08);
          color: #E9D5FF;
          font-size: 0.74rem;
          font-weight: 700;
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2px;
          cursor: pointer;
        }
        .wm-expr-btn.active {
          background: #A855F7;
          border-color: #FDE68A;
          color: #FFFDF9;
        }
        .wm-stage-actions {
          display: grid;
          grid-template-columns: 1.35fr 1fr;
          gap: 8px;
        }
        .wm-magic-btn {
          min-height: 44px;
          padding: 8px 12px;
          border-radius: 12px;
          border: 1.5px solid #FDE68A;
          background: linear-gradient(135deg, #A855F7 0%, #EC4899 100%);
          color: #FFFDF9;
          font-weight: 800;
          font-size: 0.86rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          cursor: pointer;
        }
        .wm-reset-btn {
          min-height: 44px;
          padding: 8px 10px;
          border-radius: 12px;
          border: 1.5px solid rgba(233, 213, 255, 0.28);
          background: rgba(255, 255, 255, 0.1);
          color: #F3E8FF;
          font-weight: 700;
          font-size: 0.82rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          cursor: pointer;
        }
        .wm-wardrobe-col {
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-height: 0;
          overflow: hidden;
        }
        .wm-feedback {
          padding: 8px 12px;
          border-radius: 12px;
          background: #F3E8FF;
          border: 1px solid #C084FC;
          color: #4C1D95;
          font-size: 0.84rem;
          font-weight: 700;
          flex-shrink: 0;
        }
        .wm-slot-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          flex-shrink: 0;
        }
        .wm-slot-tab {
          min-height: 38px;
          padding: 5px 10px;
          border-radius: 11px;
          border: 1.5px solid #E9D5FF;
          background: #FFFFFF;
          color: #475569;
          font-size: 0.8rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
          position: relative;
        }
        .wm-slot-tab.active {
          background: linear-gradient(135deg, #1E1B2E 0%, #4C1D95 100%);
          border-color: #A855F7;
          color: #FFFDF9;
        }
        .wm-slot-tab.unsupported {
          opacity: 0.52;
          border-style: dashed;
        }
        .wm-slot-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #F472B6;
        }
        .wm-slot-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-shrink: 0;
          font-size: 0.84rem;
          color: #475569;
        }
        .wm-unequip-btn {
          min-height: 36px;
          padding: 4px 11px;
          border-radius: 10px;
          border: 1.5px solid #FDA4AF;
          background: #FFF1F2;
          color: #BE123C;
          font-weight: 700;
          font-size: 0.8rem;
          cursor: pointer;
        }
        .wm-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(174px, 1fr));
          gap: 10px;
          overflow-y: auto;
          padding-right: 4px;
          padding-bottom: 8px;
          flex: 1 1 auto;
        }
        .wm-card {
          background: #FFFFFF;
          border: 1.5px solid #E9D5FF;
          border-radius: 16px;
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 7px;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .wm-card.equipped {
          border-color: #A855F7;
          box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.22);
          background: linear-gradient(180deg, #FAF5FF 0%, #FFFFFF 100%);
        }
        .wm-card.tryon {
          border-color: #F472B6;
          box-shadow: 0 0 0 2px rgba(244, 114, 182, 0.25);
        }
        .wm-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 4px;
        }
        .wm-tier-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 2px 7px;
          border-radius: 999px;
          font-size: 0.72rem;
          font-weight: 800;
          border: 1px solid transparent;
        }
        .wm-theme-tag {
          font-size: 0.7rem;
          font-weight: 700;
          color: #6B21A8;
          background: #F3E8FF;
          padding: 2px 7px;
          border-radius: 999px;
        }
        .wm-swatch-box {
          height: 88px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          box-shadow: inset 0 0 0 1px rgba(168, 85, 247, 0.12);
        }
        .wm-card-name {
          font-size: 0.9rem;
          font-weight: 800;
          color: #1E1B2E;
          line-height: 1.25;
        }
        .wm-card-desc {
          font-size: 0.75rem;
          color: #64748B;
          line-height: 1.35;
          flex: 1 1 auto;
        }
        .wm-conflict-tip {
          font-size: 0.7rem;
          color: #7E22CE;
          background: #FAF5FF;
          border: 1px dashed #D8B4FE;
          border-radius: 8px;
          padding: 2px 6px;
        }
        .wm-card-actions {
          display: flex;
          gap: 6px;
          align-items: center;
          margin-top: 2px;
        }
        .wm-btn-equip,
        .wm-btn-buy,
        .wm-btn-tryon,
        .wm-btn-locked {
          min-height: 40px;
          border-radius: 10px;
          font-size: 0.78rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          cursor: pointer;
          padding: 6px 9px;
          border: 1.5px solid transparent;
        }
        .wm-btn-equip {
          flex: 1;
          background: linear-gradient(135deg, #7C3AED 0%, #A855F7 100%);
          color: #FFFFFF;
        }
        .wm-btn-equip.is-wearing {
          background: #F3E8FF;
          border-color: #A855F7;
          color: #6B21A8;
        }
        .wm-btn-tryon {
          background: #FDF2F8;
          border-color: #F9A8D4;
          color: #BE185D;
        }
        .wm-btn-buy {
          flex: 1;
          background: linear-gradient(135deg, #D97706 0%, #F59E0B 100%);
          color: #FFFFFF;
        }
        .wm-btn-buy:disabled {
          background: #E2E8F0;
          color: #64748B;
          cursor: not-allowed;
        }
        .wm-btn-locked {
          flex: 1;
          background: #FEF3C7;
          border-color: #FCD34D;
          color: #92400E;
          cursor: default;
        }
        .wm-unsupported-box {
          padding: 22px 16px;
          border-radius: 16px;
          background: #FAF5FF;
          border: 1.5px dashed #C084FC;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          color: #4C1D95;
        }
        @media (max-width: 820px) {
          .wm-body {
            grid-template-columns: 1fr;
            overflow-y: auto;
          }
          .wm-stage-col {
            border-right: none;
            border-bottom: 1.5px solid rgba(192, 132, 252, 0.28);
            overflow-y: visible;
          }
          .wm-wardrobe-col {
            overflow: visible;
          }
          .wm-grid {
            overflow-y: visible;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .wm-sheen-beam {
            animation: none !important;
            display: none;
          }
        }
      `}</style>

      <div className="wm-panel">
        {/* Top Header */}
        <div className="wm-header">
          <div className="wm-title-wrap">
            <div className="wm-title-icon" aria-hidden="true">
              <Sparkles size={20} />
            </div>
            <div>
              <h3 className="wm-title">甜酷魔法换装间</h3>
              <div className="wm-subtitle">
                14 层零穿模统一坐标系 · {DOLL_WARDROBE_CATALOG.length} 件原创 3D 单品自由混搭
              </div>
            </div>
          </div>

          <div className="wm-header-right">
            <span className="wm-pill" data-testid="wardrobe-collection-count">
              <ShoppingBag size={14} />
              <span>
                已收集 {ownedItemCount}/{DOLL_WARDROBE_CATALOG.length}
              </span>
            </span>
            <span className="wm-pill coin" data-testid="wardrobe-coins">
              <AppIcon name="coin" size={15} />
              <span>{coins}</span>
            </span>
            <button
              type="button"
              className="wm-close-btn"
              data-testid="btn-close-wardrobe"
              aria-label="关闭甜酷魔法换装间"
              onClick={() => {
                playTap(soundEnabled);
                onClose();
              }}
            >
              <X size={16} />
              <span>关闭</span>
            </button>
          </div>
        </div>

        {/* Two-Column Body */}
        <div className="wm-body">
          {/* LEFT COLUMN: Real-Time HD Preview Stage */}
          <div className="wm-stage-col">
            {/* Character Switcher */}
            <div className="wm-char-bar" role="group" aria-label="切换换装角色">
              {DOLL_CHARACTERS.map((char) => {
                const unlocked = isDollCharacterUnlocked(char.id, ownedItemIds);
                const isSelected = viewingChar.id === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    className={`wm-char-btn ${isSelected ? 'active' : ''}`}
                    data-testid={`wardrobe-char-${char.id}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectCharacter(char)}
                  >
                    <span>{char.name}</span>
                    <span className="wm-char-sub">
                      {unlocked ? (
                        char.bodyType === 'chibi_girl' ? '全12槽' : '6槽萌团'
                      ) : (
                        <>
                          <Lock size={10} />
                          <span>{char.starTier}星</span>
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Live HD Doll Preview Stage */}
            <div className="wm-preview-stage" data-testid="wardrobe-preview-stage">
              {sheenSeq > 0 && (
                <div
                  key={`sheen-${sheenSeq}`}
                  className="wm-sheen-beam"
                  aria-hidden="true"
                />
              )}

              <div className="wm-stage-top-meta">
                <span className="wm-stage-badge" data-testid="wardrobe-equipped-count">
                  已穿戴 {equippedCount} / {viewingChar.supportedSlots.length} 件
                </span>
                {tryOnItem ? (
                  <span className="wm-stage-badge tryon" data-testid="wardrobe-tryon-badge">
                    试穿预览中
                  </span>
                ) : (
                  <span className="wm-stage-badge">{viewingChar.title}</span>
                )}
              </div>

              <PaperDollRenderer
                outfit={displayOutfit}
                size={264}
                animateIdle
                showShadow
              />
            </div>

            {/* Locked Character Unlock Banner */}
            {!isViewingCharUnlocked && (
              <div className="wm-tryon-bar" data-testid="wardrobe-char-unlock-bar">
                <span>
                  {viewingChar.name}（{viewingChar.starTier} 星限定）
                </span>
                <button
                  type="button"
                  className="wm-btn-buy"
                  style={{ flex: 'none', minHeight: 34 }}
                  data-testid={`btn-unlock-char-${viewingChar.id}`}
                  disabled={coins < viewingChar.priceCoins || !onBuyWardrobeItem}
                  onClick={() => handleUnlockCharacter(viewingChar)}
                >
                  {coins >= viewingChar.priceCoins
                    ? `${viewingChar.priceCoins} 币解锁`
                    : `还差 ${viewingChar.priceCoins - coins} 币`}
                </button>
              </div>
            )}

            {/* Try-On Item Preview Action Strip */}
            {tryOnItem && (
              <div className="wm-tryon-bar" data-testid="wardrobe-tryon-bar">
                <span>试穿：{tryOnItem.name}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="wm-reset-btn"
                    style={{ minHeight: 32, padding: '4px 9px', fontSize: '0.74rem' }}
                    onClick={() => setTryOnItem(null)}
                  >
                    退出试穿
                  </button>
                  {tryOnItem.acquireMode !== 'achievement' && onBuyWardrobeItem && (
                    <button
                      type="button"
                      className="wm-btn-buy"
                      style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.74rem' }}
                      disabled={coins < tryOnItem.priceCoins}
                      onClick={() => handleBuyItem(tryOnItem)}
                    >
                      {tryOnItem.priceCoins} 币买下
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 5 Expression Test Strip */}
            <div
              className="wm-expr-row"
              role="group"
              aria-label="切换表情预览"
              data-testid="wardrobe-expression-bar"
            >
              {DOLL_EXPRESSIONS.map((expr) => {
                const isActive = (displayOutfit.expression ?? 'happy') === expr.id;
                return (
                  <button
                    key={expr.id}
                    type="button"
                    className={`wm-expr-btn ${isActive ? 'active' : ''}`}
                    data-testid={`wardrobe-expr-${expr.id}`}
                    aria-pressed={isActive}
                    title={expr.hint}
                    onClick={() => handleExpressionChange(expr.id)}
                  >
                    {renderExpressionIcon(expr.id)}
                    <span>{expr.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Magic Random + Reset Controls */}
            <div className="wm-stage-actions">
              <button
                type="button"
                className="wm-magic-btn"
                data-testid="btn-wardrobe-random"
                onClick={handleRandomOutfit}
              >
                <Shuffle size={16} />
                <span>魔法灵感混搭</span>
              </button>
              <button
                type="button"
                className="wm-reset-btn"
                data-testid="btn-wardrobe-reset"
                onClick={handleResetDefault}
              >
                <RotateCcw size={15} />
                <span>恢复默认</span>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: Multi-Slot Mix-and-Match Wardrobe */}
          <div className="wm-wardrobe-col">
            {feedback && (
              <div className="wm-feedback" role="status" data-testid="wardrobe-feedback">
                {feedback}
              </div>
            )}

            {/* Slot Category Tabs */}
            <div
              className="wm-slot-tabs"
              role="tablist"
              aria-label="换装部位分类"
              data-testid="wardrobe-slot-tabs"
            >
              {DOLL_SLOTS_META.map((meta) => {
                const supported = viewingChar.supportedSlots.includes(meta.slot);
                const isActive = activeSlot === meta.slot;
                const hasEquipped = Boolean(displayOutfit.equippedLayers[meta.slot]);
                return (
                  <button
                    key={meta.slot}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`wm-slot-tab ${isActive ? 'active' : ''} ${
                      supported ? '' : 'unsupported'
                    }`}
                    data-testid={`wardrobe-slot-tab-${meta.slot}`}
                    onClick={() => {
                      playTap(soundEnabled);
                      setActiveSlot(meta.slot);
                    }}
                  >
                    {renderSlotIcon(meta.slot)}
                    <span>{meta.shortLabel}</span>
                    {hasEquipped && supported && (
                      <span className="wm-slot-dot" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Slot Status Toolbar */}
            <div className="wm-slot-toolbar">
              <span>
                <strong>
                  {DOLL_SLOTS_META.find((m) => m.slot === activeSlot)?.label ?? activeSlot}
                </strong>{' '}
                · 已拥有 {activeSlotOwnedCount} / {itemsInActiveSlot.length} 件
              </span>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {onOpenGacha && (
                  <button
                    type="button"
                    className="wm-btn-tryon"
                    style={{ minHeight: 34, padding: '4px 10px' }}
                    data-testid="btn-wardrobe-open-gacha"
                    onClick={() => {
                      playTap(soundEnabled);
                      onOpenGacha();
                    }}
                  >
                    <Gift size={14} />
                    <span>去扭蛋</span>
                  </button>
                )}

                {slotSupported && (activeSlotEquippedId || tryOnItem?.slot === activeSlot) && (
                  <button
                    type="button"
                    className="wm-unequip-btn"
                    data-testid={`btn-wardrobe-unequip-${activeSlot}`}
                    onClick={handleUnequipActiveSlot}
                  >
                    卸下当前
                  </button>
                )}
              </div>
            </div>

            {/* Slot Grid or Dango Compatibility Guidance */}
            {!slotSupported ? (
              <div className="wm-unsupported-box" data-testid="wardrobe-slot-unsupported">
                <Sparkles size={26} />
                <div>
                  <strong>「{viewingChar.name}」为软萌团子体型</strong>
                  <div style={{ fontSize: '0.84rem', marginTop: 4 }}>
                    该角色支持头饰、眼面饰、颈饰、背饰、手持物与流光光环 6 大部位；切换到「紫莓酱」或「星柚」即可体验全 12 槽服装与发型自由混搭！
                  </div>
                </div>
                <button
                  type="button"
                  className="wm-magic-btn"
                  onClick={() => {
                    const berry = DOLL_CHARACTER_BY_ID['berry'];
                    if (berry) handleSelectCharacter(berry);
                  }}
                >
                  切换到紫莓酱试试
                </button>
              </div>
            ) : (
              <div className="wm-grid" data-testid={`wardrobe-grid-${activeSlot}`}>
                {itemsInActiveSlot.map((item) => {
                  const isOwned = ownedWardrobeSet.has(item.id);
                  const isEquipped =
                    isViewingCharUnlocked && savedOutfit.equippedLayers[item.slot] === item.id;
                  const isTrying = tryOnItem?.id === item.id;
                  const tierMeta = getStarTierMeta(item.starTier);
                  const conflictHint = getConflictHint(item);
                  const canAfford = coins >= item.priceCoins;
                  const missingCoins = Math.max(0, item.priceCoins - coins);

                  return (
                    <div
                      key={item.id}
                      className={`wm-card ${isEquipped ? 'equipped' : ''} ${
                        isTrying ? 'tryon' : ''
                      }`}
                      data-testid={`wardrobe-item-${item.id}`}
                    >
                      <div className="wm-card-top">
                        <span
                          className="wm-tier-badge"
                          style={{
                            background: tierMeta.bg,
                            color: tierMeta.color,
                            borderColor: tierMeta.border,
                          }}
                        >
                          <Star size={11} fill="currentColor" />
                          <span>{tierMeta.label}</span>
                        </span>
                        <span className="wm-theme-tag">{DOLL_THEME_LABELS[item.theme]}</span>
                      </div>

                      <div
                        className="wm-swatch-box"
                        style={{
                          background: `radial-gradient(circle at 50% 45%, ${item.swatchColors[1]}28 0%, ${item.swatchColors[0]}14 100%)`,
                        }}
                      >
                        <WardrobeItemSwatch itemId={item.id} size={78} />
                      </div>

                      <div className="wm-card-name">{item.name}</div>
                      <div className="wm-card-desc">{item.description}</div>

                      {conflictHint && <div className="wm-conflict-tip">{conflictHint}</div>}

                      <div className="wm-card-actions">
                        {isOwned ? (
                          <button
                            type="button"
                            className={`wm-btn-equip ${isEquipped ? 'is-wearing' : ''}`}
                            data-testid={`btn-wardrobe-equip-${item.id}`}
                            onClick={() => handleEquipOrUnequipOwned(item)}
                          >
                            {isEquipped ? (
                              <>
                                <Check size={14} />
                                <span>已穿戴 · 卸下</span>
                              </>
                            ) : (
                              <span>一键穿戴</span>
                            )}
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="wm-btn-tryon"
                              data-testid={`btn-wardrobe-tryon-${item.id}`}
                              onClick={() => handleToggleTryOn(item)}
                            >
                              {isTrying ? '退出试穿' : '试穿'}
                            </button>

                            {item.acquireMode === 'achievement' ? (
                              <span
                                className="wm-btn-locked"
                                data-testid={`badge-wardrobe-achievement-${item.id}`}
                              >
                                <Trophy size={13} />
                                <span>成就限定</span>
                              </span>
                            ) : onBuyWardrobeItem ? (
                              <button
                                type="button"
                                className="wm-btn-buy"
                                data-testid={`btn-wardrobe-buy-${item.id}`}
                                disabled={!canAfford}
                                onClick={() => handleBuyItem(item)}
                              >
                                {canAfford
                                  ? `${item.priceCoins} 币直购`
                                  : `还差 ${missingCoins} 币`}
                              </button>
                            ) : (
                              <span className="wm-btn-locked">
                                <Gift size={13} />
                                <span>扭蛋 / {item.priceCoins} 币</span>
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
