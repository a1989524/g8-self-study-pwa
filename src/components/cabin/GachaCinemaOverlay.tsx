import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  FastForward,
  Gift,
  Home,
  Shirt,
  Sparkles,
  X,
} from 'lucide-react';
import type { CabinItemDef, GachaStarTier } from '../../core/types';
import { GACHA_COIN_COST } from '../../core/rewardEngine';
import { CABIN_SLOTS_META } from '../../data/cabinCatalog';
import {
  cancelActiveConfetti,
  fireStarConfetti,
} from '../../core/confettiCanvas';
import {
  playChestOpen,
  playGachaShake,
  playGachaTierReveal,
  playPlaceFurniture,
  playTap,
} from '../../core/soundEngine';
import { PaperDollRenderer, WardrobeItemSwatch } from './PaperDollRenderer';

export interface GachaCinemaItem {
  id: string;
  name: string;
  description: string;
  starTier: GachaStarTier;
  categoryLabel?: string;
  assetPath?: string;
  wardrobeItemId?: string;
  dollId?: string;
  actionKind?: 'place' | 'wear';
}

export interface GachaCinemaOverlayProps {
  item: GachaCinemaItem | CabinItemDef;
  starTier?: GachaStarTier;
  soundEnabled?: boolean;
  remainingTokens?: number;
  canRollAgain?: boolean;
  isAlreadyApplied?: boolean;
  revealSeq?: number;
  onPrimaryAction?: () => void;
  onRollAgain?: () => void;
  onClose: () => void;
}

type CinemaPhase = 'charge' | 'beam' | 'burst' | 'reveal';

const SLOT_LABEL_MAP: Record<string, string> = Object.fromEntries(
  CABIN_SLOTS_META.map((m) => [m.slot, m.label])
);

const TIER_THEME: Record<
  GachaStarTier,
  {
    title: string;
    subtitle: string;
    primaryColor: string;
    secondaryColor: string;
    beamGrad: string;
    preShiftBeamGrad: string;
    cardBorder: string;
    cardGlow: string;
    badgeBg: string;
    badgeColor: string;
    capsuleTop: string;
    capsuleBottom: string;
  }
> = {
  3: {
    title: '3 星 · 星海蓝珍藏',
    subtitle: '清爽星海微光降临，为大房子添一抹暖意',
    primaryColor: '#38BDF8',
    secondaryColor: '#60A5FA',
    beamGrad:
      'linear-gradient(180deg, rgba(186,230,253,0) 0%, rgba(56,189,248,0.86) 45%, rgba(224,242,254,0.95) 100%)',
    preShiftBeamGrad:
      'linear-gradient(180deg, rgba(186,230,253,0) 0%, rgba(56,189,248,0.82) 45%, rgba(224,242,254,0.95) 100%)',
    cardBorder: '#38BDF8',
    cardGlow: '0 0 38px rgba(56, 189, 248, 0.45)',
    badgeBg: 'linear-gradient(135deg, #E0F2FE 0%, #DBEAFE 100%)',
    badgeColor: '#0369A1',
    capsuleTop: 'linear-gradient(135deg, #38BDF8 0%, #2563EB 100%)',
    capsuleBottom: 'linear-gradient(135deg, #F8FAFC 0%, #BAE6FD 100%)',
  },
  4: {
    title: '4 星 · 星夜紫跃迁',
    subtitle: '星夜紫芒跃迁闪爆，解锁高颜值稀有好物',
    primaryColor: '#A855F7',
    secondaryColor: '#F472B6',
    beamGrad:
      'linear-gradient(180deg, rgba(233,213,255,0) 0%, rgba(168,85,247,0.92) 40%, rgba(244,114,182,0.95) 100%)',
    preShiftBeamGrad:
      'linear-gradient(180deg, rgba(186,230,253,0) 0%, rgba(56,189,248,0.82) 45%, rgba(192,132,252,0.85) 100%)',
    cardBorder: '#A855F7',
    cardGlow: '0 0 46px rgba(168, 85, 247, 0.55)',
    badgeBg: 'linear-gradient(135deg, #F3E8FF 0%, #FCE7F3 100%)',
    badgeColor: '#6B21A8',
    capsuleTop: 'linear-gradient(135deg, #A855F7 0%, #EC4899 100%)',
    capsuleBottom: 'linear-gradient(135deg, #FAF5FF 0%, #E9D5FF 100%)',
  },
  5: {
    title: '5 星 · 流金紫粉传说',
    subtitle: '星轨虹光绽放！传说级至臻星屋宝藏降临',
    primaryColor: '#F59E0B',
    secondaryColor: '#EC4899',
    beamGrad:
      'linear-gradient(180deg, rgba(254,243,199,0) 0%, rgba(251,191,36,0.95) 35%, rgba(244,114,182,0.94) 72%, rgba(168,85,247,0.95) 100%)',
    preShiftBeamGrad:
      'linear-gradient(180deg, rgba(233,213,255,0) 0%, rgba(168,85,247,0.9) 45%, rgba(244,114,182,0.9) 100%)',
    cardBorder: '#F59E0B',
    cardGlow: '0 0 58px rgba(251, 191, 36, 0.65), 0 0 32px rgba(236, 72, 153, 0.45)',
    badgeBg: 'linear-gradient(135deg, #FEF3C7 0%, #FBCFE8 55%, #E9D5FF 100%)',
    badgeColor: '#9A3412',
    capsuleTop: 'linear-gradient(135deg, #FDE68A 0%, #F59E0B 48%, #EC4899 100%)',
    capsuleBottom: 'linear-gradient(135deg, #FFFBEB 0%, #F3E8FF 100%)',
  },
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (err) {
    void err;
    return false;
  }
}

function isCabinItemDef(item: GachaCinemaItem | CabinItemDef): item is CabinItemDef {
  return 'slot' in item && 'category' in item;
}

function normalizeCinemaItem(
  raw: GachaCinemaItem | CabinItemDef,
  overrideTier?: GachaStarTier
): GachaCinemaItem {
  if (isCabinItemDef(raw)) {
    const inferredTier: GachaStarTier =
      overrideTier ??
      raw.starTier ??
      (raw.rarity === 'rare' ? (raw.priceCoins >= 55 ? 5 : 4) : 3);
    return {
      id: raw.id,
      name: raw.name,
      description: raw.description,
      starTier: inferredTier,
      categoryLabel: SLOT_LABEL_MAP[raw.slot] ?? '星屋珍藏',
      assetPath: raw.assetPath,
      actionKind: raw.category === 'outfit' ? 'wear' : 'place',
    };
  }
  return {
    ...raw,
    starTier: overrideTier ?? raw.starTier,
    actionKind: raw.actionKind ?? (raw.wardrobeItemId || raw.dollId ? 'wear' : 'place'),
  };
}

/** Pure inline SVG 5-point star (zero Unicode star symbols). */
const SvgFiveStar: React.FC<{
  fill: string;
  stroke: string;
  size?: number;
}> = ({ fill, stroke, size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 2.4 L14.95 8.38 L21.55 9.34 L16.77 14.0 L17.9 20.58 L12 17.48 L6.1 20.58 L7.23 14.0 L2.45 9.34 L9.05 8.38 Z"
      fill={fill}
      stroke={stroke}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const GachaCinemaOverlay: React.FC<GachaCinemaOverlayProps> = ({
  item,
  starTier: starTierProp,
  soundEnabled = true,
  remainingTokens = 0,
  canRollAgain = false,
  isAlreadyApplied = false,
  revealSeq = 0,
  onPrimaryAction,
  onRollAgain,
  onClose,
}) => {
  const normalized = useMemo(
    () => normalizeCinemaItem(item, starTierProp),
    [item, starTierProp]
  );
  const tier = normalized.starTier;
  const theme = TIER_THEME[tier];

  const reducedMotion = useMemo(() => prefersReducedMotion(), []);
  const [phase, setPhase] = useState<CinemaPhase>(() =>
    reducedMotion ? 'reveal' : 'charge'
  );
  const [tierShifted, setTierShifted] = useState<boolean>(reducedMotion);
  const [flashActive, setFlashActive] = useState<boolean>(false);
  const [appliedLocal, setAppliedLocal] = useState<boolean>(isAlreadyApplied);

  const timersRef = useRef<number[]>([]);
  const confettiFiredRef = useRef<boolean>(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const triggerBurstFeedback = useCallback(
    (burstTier: GachaStarTier) => {
      if (!confettiFiredRef.current) {
        confettiFiredRef.current = true;
        fireStarConfetti(burstTier);
      }
      if (!soundEnabled) return;
      playGachaTierReveal(true, burstTier);
    },
    [soundEnabled]
  );

  // Sync external isAlreadyApplied
  useEffect(() => {
    setAppliedLocal(isAlreadyApplied);
  }, [isAlreadyApplied, normalized.id, revealSeq]);

  // Run 3.2s 4-stage storyboard whenever a new reveal starts
  useEffect(() => {
    clearAllTimers();
    confettiFiredRef.current = false;

    if (reducedMotion) {
      setPhase('reveal');
      setTierShifted(true);
      setFlashActive(false);
      triggerBurstFeedback(tier);
      return () => {
        clearAllTimers();
      };
    }

    setPhase('charge');
    setTierShifted(false);
    setFlashActive(false);
    playGachaShake(soundEnabled);

    // Stage 2: 0.65s -> Suspense vertical light beam
    const tBeam = window.setTimeout(() => {
      setPhase('beam');
      if (tier >= 4) {
        playTap(soundEnabled);
      }
    }, 650);

    // Mid-beam dramatic color leap for 4-star (blue->purple) and 5-star (purple->gold rainbow)
    const tShift = window.setTimeout(() => {
      setTierShifted(true);
      if (tier === 5) {
        playChestOpen(soundEnabled);
      } else if (tier === 4) {
        playGachaShake(soundEnabled);
      }
    }, tier === 5 ? 950 : 980);

    // Stage 3: 1.45s -> Capsule split + 120ms white flash + confetti burst
    const tBurst = window.setTimeout(() => {
      setPhase('burst');
      setFlashActive(true);
      triggerBurstFeedback(tier);
    }, 1450);

    const tFlashEnd = window.setTimeout(() => {
      setFlashActive(false);
    }, 1570);

    // Stage 4: 2.00s -> Reveal holographic card + staggered star lighting
    const tReveal = window.setTimeout(() => {
      setPhase('reveal');
    }, 2000);

    timersRef.current = [tBeam, tShift, tBurst, tFlashEnd, tReveal];

    return () => {
      clearAllTimers();
    };
  }, [
    clearAllTimers,
    normalized.id,
    reducedMotion,
    revealSeq,
    soundEnabled,
    tier,
    triggerBurstFeedback,
  ]);

  // Clean up confetti overlay on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
      cancelActiveConfetti();
    };
  }, [clearAllTimers]);

  const handleSkip = useCallback(() => {
    clearAllTimers();
    setTierShifted(true);
    setFlashActive(false);
    setPhase('reveal');
    triggerBurstFeedback(tier);
  }, [clearAllTimers, tier, triggerBurstFeedback]);

  // Esc key: skip during cinema, close once revealed
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (phase !== 'reveal') {
        handleSkip();
      } else {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSkip, phase]);

  const handlePrimaryClick = () => {
    if (appliedLocal) return;
    playPlaceFurniture(soundEnabled);
    setAppliedLocal(true);
    onPrimaryAction?.();
  };

  const handleRollAgainClick = () => {
    if (!canRollAgain || !onRollAgain) return;
    playTap(soundEnabled);
    onRollAgain();
  };

  const starArray = Array.from({ length: tier }, (_, i) => i);
  const isWearAction = normalized.actionKind === 'wear';
  const showCrackSvg = tier === 5 && phase === 'beam' && tierShifted;
  const activeBeamBg =
    tier >= 4 && !tierShifted ? theme.preShiftBeamGrad : theme.beamGrad;

  return (
    <div
      className={`gco-backdrop ${showCrackSvg ? 'is-tremor' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${tier}星扭蛋揭晓：${normalized.name}`}
      data-testid="gacha-cinema-overlay"
      data-cinema-phase={phase}
      data-star-tier={tier}
      onClick={(e) => {
        if (e.target === e.currentTarget && phase === 'reveal') {
          onClose();
        }
      }}
    >
      <style>{`
        .gco-backdrop {
          position: fixed;
          inset: 0;
          z-index: 120;
          background: radial-gradient(circle at 50% 45%, #2E1065 0%, #140D26 62%, #090612 100%);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 20px;
          overflow: hidden;
          color: #FFFDF9;
        }
        @keyframes gcoTremor {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(-4px, 2px); }
          40% { transform: translate(4px, -3px); }
          60% { transform: translate(-3px, -2px); }
          80% { transform: translate(3px, 3px); }
        }
        .gco-backdrop.is-tremor {
          animation: gcoTremor 240ms linear infinite;
        }
        .gco-skip-btn {
          position: absolute;
          top: 18px;
          right: 18px;
          z-index: 20;
          min-height: 40px;
          padding: 7px 14px;
          border-radius: 999px;
          border: 1.5px solid rgba(255, 255, 255, 0.35);
          background: rgba(30, 27, 46, 0.68);
          color: #FFFDF9;
          font-size: 0.84rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          backdrop-filter: blur(6px);
        }
        .gco-skip-btn:hover {
          background: rgba(168, 85, 247, 0.55);
          border-color: #FDE68A;
        }
        .gco-white-flash {
          position: fixed;
          inset: 0;
          z-index: 30;
          background: #FFFFFF;
          pointer-events: none;
          animation: gcoFlashFade 140ms ease-out forwards;
        }
        @keyframes gcoFlashFade {
          0% { opacity: 0.96; }
          100% { opacity: 0; }
        }
        .gco-stage {
          position: relative;
          width: min(94vw, 480px);
          min-height: 410px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }
        .gco-beam {
          position: absolute;
          top: -40vh;
          bottom: -40vh;
          width: 190px;
          border-radius: 999px;
          filter: blur(12px);
          transition: background 260ms ease, transform 280ms ease;
          pointer-events: none;
        }
        @keyframes gcoBeamPulse {
          0%, 100% { transform: scaleX(0.92); opacity: 0.82; }
          50% { transform: scaleX(1.22); opacity: 1; }
        }
        .gco-beam.is-active {
          animation: gcoBeamPulse 420ms ease-in-out infinite;
        }
        .gco-crack-svg {
          position: absolute;
          inset: -60px;
          width: calc(100% + 120px);
          height: calc(100% + 120px);
          pointer-events: none;
          z-index: 6;
        }
        @keyframes gcoCapsuleCharge {
          0%, 100% { transform: translateY(0) scale(1, 1) rotate(0deg); }
          20% { transform: translateY(8px) scale(1.1, 0.88) rotate(-8deg); }
          45% { transform: translateY(-6px) scale(0.93, 1.08) rotate(8deg); }
          70% { transform: translateY(5px) scale(1.08, 0.9) rotate(-6deg); }
          88% { transform: translateY(-4px) scale(0.96, 1.05) rotate(5deg); }
        }
        .gco-capsule-wrap {
          position: relative;
          width: 164px;
          height: 164px;
          z-index: 8;
        }
        .gco-capsule-wrap.is-charging {
          animation: gcoCapsuleCharge 580ms ease-in-out infinite;
        }
        .gco-capsule-half {
          position: absolute;
          left: 0;
          width: 164px;
          height: 82px;
          border: 4px solid #FFFDF9;
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.36);
          transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease;
        }
        .gco-capsule-top {
          top: 0;
          border-radius: 82px 82px 0 0;
          border-bottom-width: 3px;
        }
        .gco-capsule-bottom {
          bottom: 0;
          border-radius: 0 0 82px 82px;
          border-top-width: 3px;
        }
        .gco-capsule-wrap.is-burst .gco-capsule-top {
          transform: translate(-34px, -92px) rotate(-28deg) scale(0.92);
          opacity: 0;
        }
        .gco-capsule-wrap.is-burst .gco-capsule-bottom {
          transform: translate(34px, 92px) rotate(24deg) scale(0.92);
          opacity: 0;
        }
        .gco-capsule-core {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 44px;
          height: 44px;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          background: #FFFDF9;
          border: 4px solid #1E1B2E;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2;
        }
        .gco-stage-caption {
          margin-top: 26px;
          font-size: 1.02rem;
          font-weight: 800;
          letter-spacing: 0.05em;
          color: #FEF9C3;
          text-align: center;
          z-index: 10;
        }
        @keyframes gcoCardPop {
          0% { transform: scale(0.76) translateY(26px); opacity: 0; }
          65% { transform: scale(1.03) translateY(-4px); opacity: 1; }
          100% { transform: scale(1) translateY(0); opacity: 1; }
        }
        .gco-reveal-card {
          position: relative;
          width: 100%;
          border-radius: 26px;
          background: linear-gradient(165deg, #FFFDF9 0%, #FAF5FF 55%, #FDF2F8 100%);
          border: 3px solid ${theme.cardBorder};
          box-shadow: ${theme.cardGlow};
          padding: 22px 20px 20px;
          color: #1E1B2E;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          text-align: center;
          z-index: 12;
          overflow: hidden;
          animation: gcoCardPop 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes gcoShimmerSweep {
          0% { transform: translateX(-160%) skewX(-24deg); }
          100% { transform: translateX(260%) skewX(-24deg); }
        }
        .gco-card-shimmer {
          position: absolute;
          inset: 0;
          width: 46%;
          background: linear-gradient(
            90deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(255, 255, 255, 0.65) 50%,
            rgba(255, 255, 255, 0) 100%
          );
          pointer-events: none;
          animation: gcoShimmerSweep 1.15s ease-out 180ms forwards;
        }
        .gco-stars-row {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
        }
        @keyframes gcoStarPop {
          0% { transform: scale(0) rotate(-35deg); opacity: 0; }
          70% { transform: scale(1.28) rotate(8deg); opacity: 1; }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
        .gco-star-slot {
          display: inline-flex;
          animation: gcoStarPop 360ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
        }
        .gco-tier-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 14px;
          border-radius: 999px;
          background: ${theme.badgeBg};
          color: ${theme.badgeColor};
          font-size: 0.84rem;
          font-weight: 800;
          border: 1.5px solid ${theme.cardBorder};
        }
        .gco-media-box {
          width: 172px;
          height: 172px;
          border-radius: 22px;
          background: radial-gradient(circle at 50% 45%, rgba(253, 230, 138, 0.32) 0%, rgba(168, 85, 247, 0.12) 60%, rgba(255, 255, 255, 0.9) 100%);
          border: 1.5px solid #E9D5FF;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px;
        }
        .gco-media-img {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
          filter: drop-shadow(0 10px 16px rgba(30, 27, 46, 0.18));
        }
        .gco-item-name {
          margin: 0;
          font-size: 1.32rem;
          font-weight: 900;
          color: #1E1B2E;
        }
        .gco-item-desc {
          margin: 0;
          font-size: 0.88rem;
          line-height: 1.5;
          color: #475569;
          max-width: 360px;
        }
        .gco-actions {
          width: 100%;
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 9px;
          margin-top: 6px;
        }
        .gco-btn {
          min-height: 44px;
          padding: 9px 16px;
          border-radius: 14px;
          border: 1.5px solid transparent;
          font-size: 0.88rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          cursor: pointer;
        }
        .gco-btn.primary {
          background: linear-gradient(135deg, #6D28D9 0%, #EC4899 100%);
          color: #FFFDF9;
          border-color: #FDE68A;
          flex: 1 1 180px;
        }
        .gco-btn.primary:disabled {
          background: #E2E8F0;
          color: #475569;
          border-color: #CBD5E1;
          cursor: default;
        }
        .gco-btn.again {
          background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%);
          color: #FFFDF9;
        }
        .gco-btn.ghost {
          background: #F1F5F9;
          color: #334155;
          border-color: #CBD5E1;
        }
        @media (prefers-reduced-motion: reduce) {
          .gco-backdrop.is-tremor,
          .gco-beam.is-active,
          .gco-capsule-wrap.is-charging,
          .gco-reveal-card,
          .gco-card-shimmer,
          .gco-star-slot {
            animation: none !important;
          }
        }
      `}</style>

      {/* Permanent Skip Animation Button during stages 1-3 */}
      {phase !== 'reveal' && (
        <button
          type="button"
          className="gco-skip-btn"
          data-testid="btn-skip-gacha-cinema"
          onClick={handleSkip}
        >
          <FastForward size={15} />
          <span>跳过动画</span>
        </button>
      )}

      {/* 120ms Crisp White Flash on Shell Burst */}
      {flashActive && <div className="gco-white-flash" aria-hidden="true" />}

      <div className="gco-stage">
        {/* Vertical Suspense Light Beam */}
        {(phase === 'beam' || phase === 'burst') && (
          <div
            className="gco-beam is-active"
            style={{ background: activeBeamBg }}
            aria-hidden="true"
          />
        )}

        {/* 5-Star Star-Trail Cracks SVG */}
        {showCrackSvg && (
          <svg
            className="gco-crack-svg"
            viewBox="0 0 400 400"
            aria-hidden="true"
          >
            <g stroke="#FDE68A" strokeWidth="3.5" fill="none" strokeLinecap="round">
              <path d="M 200 200 L 138 122 L 106 72" />
              <path d="M 200 200 L 274 128 L 320 68" />
              <path d="M 200 200 L 122 252 L 66 312" />
              <path d="M 200 200 L 284 264 L 336 322" />
              <path d="M 200 200 L 200 84" stroke="#F472B6" strokeWidth="4" />
              <path d="M 200 200 L 318 196" stroke="#C084FC" strokeWidth="3" />
              <path d="M 200 200 L 82 204" stroke="#C084FC" strokeWidth="3" />
            </g>
          </svg>
        )}

        {/* Stages 1-3: Shaking & Opening Starlight Capsule */}
        {phase !== 'reveal' ? (
          <>
            <div
              className={`gco-capsule-wrap ${
                phase === 'charge' || phase === 'beam' ? 'is-charging' : ''
              } ${phase === 'burst' ? 'is-burst' : ''}`}
              data-testid="gacha-cinema-capsule"
            >
              <div
                className="gco-capsule-half gco-capsule-top"
                style={{ background: theme.capsuleTop }}
              />
              <div
                className="gco-capsule-half gco-capsule-bottom"
                style={{ background: theme.capsuleBottom }}
              />
              <div className="gco-capsule-core">
                <Sparkles size={20} color={theme.primaryColor} />
              </div>
            </div>

            <div className="gco-stage-caption">
              {phase === 'charge'
                ? '正在汇聚星光能量……'
                : phase === 'beam'
                  ? tier === 5 && tierShifted
                    ? '流金紫粉星轨跃迁！传说宝藏即将现身！'
                    : tier === 4 && tierShifted
                      ? '星夜紫光跃迁闪爆！稀有珍品降临！'
                      : '星光柱正在升腾……'
                  : '星光扭蛋盛放！'}
            </div>
          </>
        ) : (
          /* Stage 4: Holographic Reveal Card + Staggered Stars + Actions */
          <div
            className="gco-reveal-card"
            data-testid="gacha-cinema-reveal-card"
          >
            <div className="gco-card-shimmer" aria-hidden="true" />

            <div className="gco-stars-row" aria-label={`${tier}星稀有度`}>
              {starArray.map((idx) => (
                <span
                  key={`star-${idx}`}
                  className="gco-star-slot"
                  style={{
                    animationDelay: reducedMotion ? '0ms' : `${idx * 130}ms`,
                  }}
                >
                  <SvgFiveStar
                    fill={tier === 5 ? '#FBBF24' : tier === 4 ? '#C084FC' : '#38BDF8'}
                    stroke={tier === 5 ? '#B45309' : tier === 4 ? '#6B21A8' : '#0369A1'}
                    size={tier === 5 ? 28 : 24}
                  />
                </span>
              ))}
            </div>

            <div className="gco-tier-pill">
              <Sparkles size={14} />
              <span>{theme.title}</span>
              {normalized.categoryLabel && (
                <span>· {normalized.categoryLabel}</span>
              )}
            </div>

            <div className="gco-media-box">
              {normalized.dollId ? (
                <PaperDollRenderer
                  dollId={normalized.dollId}
                  size={148}
                  animateIdle={true}
                  showShadow={false}
                />
              ) : normalized.wardrobeItemId ? (
                <WardrobeItemSwatch itemId={normalized.wardrobeItemId} size={132} />
              ) : normalized.assetPath ? (
                <img
                  src={normalized.assetPath}
                  alt={normalized.name}
                  className="gco-media-img"
                  draggable={false}
                />
              ) : (
                <Gift size={72} color={theme.primaryColor} />
              )}
            </div>

            <h3 className="gco-item-name" data-testid="gacha-cinema-item-name">
              {normalized.name}
            </h3>
            <p className="gco-item-desc">{normalized.description}</p>

            <div className="gco-actions">
              {onPrimaryAction && (
                <button
                  type="button"
                  className="gco-btn primary"
                  data-testid="btn-gacha-cinema-equip"
                  disabled={appliedLocal}
                  onClick={handlePrimaryClick}
                >
                  {appliedLocal ? (
                    <>
                      <Check size={16} />
                      <span>{isWearAction ? '已换上新穿搭' : '已摆进大房子'}</span>
                    </>
                  ) : isWearAction ? (
                    <>
                      <Shirt size={16} />
                      <span>去试穿</span>
                    </>
                  ) : (
                    <>
                      <Home size={16} />
                      <span>立刻摆进大房子</span>
                    </>
                  )}
                </button>
              )}

              {canRollAgain && onRollAgain && (
                <button
                  type="button"
                  className="gco-btn again"
                  data-testid="btn-gacha-cinema-again"
                  onClick={handleRollAgainClick}
                >
                  <Gift size={16} />
                  <span>
                    再抽一次{remainingTokens > 0 ? ` (${remainingTokens})` : `（${GACHA_COIN_COST} 币）`}
                  </span>
                </button>
              )}

              <button
                type="button"
                className="gco-btn ghost"
                data-testid="btn-gacha-cinema-close"
                onClick={() => {
                  playTap(soundEnabled);
                  onClose();
                }}
              >
                <X size={16} />
                <span>收进图鉴</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
