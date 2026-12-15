import React, { useEffect, useRef, useState } from 'react';
import { Gift, Sparkles, Trophy, X } from 'lucide-react';
import type { AchievementDef } from '../data/achievements';
import { playAchievementUnlock, playTap } from '../core/soundEngine';
import { AppIcon } from './AppIcon';

export type AchievementToastItem = Pick<
  AchievementDef,
  'id' | 'title' | 'rewardCoins' | 'rewardGachaTokens' | 'unlockItemId' | 'unlockItemName'
> &
  Partial<Pick<AchievementDef, 'dimensionLabel' | 'desc' | 'icon' | 'tier'>>;

export interface AchievementToastProps {
  /** Newly unlocked achievement to announce; null/undefined renders nothing */
  achievement: AchievementToastItem | null;
  /** Optional count of extra achievements unlocked in the same batch */
  extraCount?: number;
  /** Auto-dismiss timeout in ms (defaults to 3500ms) */
  durationMs?: number;
  /** Play subtle golden unlock chord on entrance & tap sound on actions */
  soundEnabled?: boolean;
  /** Navigate to the achievement reward claiming panel */
  onGoClaim?: (achievementId: string) => void;
  /** Close or auto-dismiss callback */
  onDismiss: () => void;
}

const DEFAULT_DURATION_MS = 3500;

function checkPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

const TOAST_KEYFRAMES_CSS = `
@keyframes achToastSlideDown {
  0% {
    opacity: 0;
    transform: translateY(-22px) scale(0.97);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
@keyframes achToastShrinkBar {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}
.ach-toast-card {
  animation: achToastSlideDown 280ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.ach-toast-progress-bar {
  transform-origin: left center;
}
@media (prefers-reduced-motion: reduce) {
  .ach-toast-card {
    animation: none !important;
    transition: none !important;
  }
  .ach-toast-progress-bar {
    animation: none !important;
    display: none !important;
  }
}
`;

export const AchievementToast: React.FC<AchievementToastProps> = ({
  achievement,
  extraCount = 0,
  durationMs = DEFAULT_DURATION_MS,
  soundEnabled = false,
  onGoClaim,
  onDismiss,
}) => {
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => checkPrefersReducedMotion());

  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  const lastPlayedIdRef = useRef<string | null>(null);

  useEffect(() => {
    setReducedMotion(checkPrefersReducedMotion());
  }, []);

  useEffect(() => {
    if (!achievement) {
      lastPlayedIdRef.current = null;
      return;
    }
    if (soundEnabled && lastPlayedIdRef.current !== achievement.id) {
      lastPlayedIdRef.current = achievement.id;
      playAchievementUnlock(true);
    }
  }, [achievement, soundEnabled]);

  useEffect(() => {
    if (!achievement || paused) return;
    const safeDuration = Math.max(800, durationMs);
    const timer = window.setTimeout(() => {
      onDismissRef.current();
    }, safeDuration);
    return () => window.clearTimeout(timer);
  }, [achievement?.id, durationMs, paused]);

  if (!achievement) return null;

  const iconName = achievement.icon ?? 'trophy';
  const hasFiveStarTrophy = Boolean(achievement.unlockItemId || achievement.unlockItemName);
  const trophyLabel = achievement.unlockItemName ?? '5 星限定奖杯';
  const safeDuration = Math.max(800, durationMs);

  const handleGoClaim = () => {
    if (soundEnabled) playTap(true);
    onGoClaim?.(achievement.id);
  };

  const handleClose = () => {
    if (soundEnabled) playTap(true);
    onDismiss();
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 'max(14px, env(safe-area-inset-top, 14px))',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1200,
        width: 'min(580px, calc(100vw - 24px))',
        pointerEvents: 'none',
      }}
    >
      <style>{TOAST_KEYFRAMES_CSS}</style>
      <div
        key={achievement.id}
        className="ach-toast-card"
        data-testid="achievement-toast"
        data-achievement-id={achievement.id}
        role="status"
        aria-live="polite"
        aria-label={`成就解锁：${achievement.title}`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
        style={{
          pointerEvents: 'auto',
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 18,
          border: '2px solid #f5c451',
          background:
            'linear-gradient(135deg, #1b1330 0%, #2e1a52 54%, #1e1538 100%)',
          color: '#fefce8',
          boxShadow:
            '0 16px 36px rgba(17, 10, 36, 0.48), 0 0 0 1px rgba(253, 230, 138, 0.28) inset',
          padding: '12px 14px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          animation: reducedMotion ? 'none' : undefined,
        }}
      >
        {/* Subtle top gold hairline accent */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            background:
              'linear-gradient(90deg, rgba(253, 230, 138, 0.2) 0%, #fde68a 38%, #f472b6 68%, rgba(253, 230, 138, 0.25) 100%)',
          }}
        />

        {/* Left emblem medallion */}
        <div
          style={{
            flexShrink: 0,
            width: 50,
            height: 50,
            borderRadius: 14,
            background: hasFiveStarTrophy
              ? 'linear-gradient(135deg, rgba(253, 230, 138, 0.28), rgba(245, 158, 11, 0.34))'
              : 'linear-gradient(135deg, rgba(168, 85, 247, 0.32), rgba(253, 230, 138, 0.18))',
            border: '1.5px solid rgba(253, 230, 138, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          <AppIcon name={iconName} size={30} />
          {achievement.tier !== undefined && (
            <span
              style={{
                position: 'absolute',
                bottom: -6,
                right: -6,
                padding: '1px 6px',
                borderRadius: 999,
                background: '#f5c451',
                color: '#2e1065',
                fontSize: '0.68em',
                fontWeight: 900,
                lineHeight: 1.3,
                border: '1.5px solid #1b1330',
              }}
            >
              T{achievement.tier}
            </span>
          )}
        </div>

        {/* Center title + reward preview chips */}
        <div style={{ flex: '1 1 0', minWidth: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 6,
              fontSize: '0.76em',
              fontWeight: 800,
              color: '#fde68a',
              letterSpacing: '0.02em',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Sparkles size={13} color="#fde68a" />
              成就解锁
            </span>
            {achievement.dimensionLabel && (
              <span style={{ color: '#ddd6fe', fontWeight: 700 }}>
                · {achievement.dimensionLabel}
              </span>
            )}
            {extraCount > 0 && (
              <span
                style={{
                  padding: '1px 7px',
                  borderRadius: 999,
                  background: 'rgba(244, 114, 182, 0.24)',
                  border: '1px solid rgba(244, 114, 182, 0.55)',
                  color: '#fbcfe8',
                }}
              >
                +{extraCount} 项待领
              </span>
            )}
          </div>

          <div
            data-testid="achievement-toast-title"
            style={{
              marginTop: 2,
              fontSize: '1.02em',
              fontWeight: 900,
              color: '#ffffff',
              lineHeight: 1.32,
              wordBreak: 'break-word',
            }}
          >
            {achievement.title}
          </div>

          {/* Reward preview row */}
          <div
            data-testid="achievement-toast-rewards"
            style={{
              marginTop: 6,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {achievement.rewardCoins > 0 && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: 'rgba(253, 230, 138, 0.16)',
                  border: '1px solid rgba(253, 230, 138, 0.5)',
                  color: '#fef08a',
                  fontSize: '0.78em',
                  fontWeight: 800,
                }}
              >
                <AppIcon name="coin" size={14} />+{achievement.rewardCoins} 能量币
              </span>
            )}

            {achievement.rewardGachaTokens > 0 && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: 'rgba(192, 132, 252, 0.22)',
                  border: '1px solid rgba(216, 180, 254, 0.55)',
                  color: '#f3e8ff',
                  fontSize: '0.78em',
                  fontWeight: 800,
                }}
              >
                <AppIcon name="gacha" size={14} />+{achievement.rewardGachaTokens} 扭蛋币
              </span>
            )}

            {hasFiveStarTrophy && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '2px 9px',
                  borderRadius: 999,
                  background:
                    'linear-gradient(135deg, rgba(245, 158, 11, 0.36), rgba(244, 114, 182, 0.28))',
                  border: '1px solid rgba(253, 224, 71, 0.78)',
                  color: '#fef9c3',
                  fontSize: '0.78em',
                  fontWeight: 800,
                }}
              >
                <Trophy size={13} color="#fde047" />5 星限定：{trophyLabel}
              </span>
            )}
          </div>
        </div>

        {/* Right CTA buttons */}
        <div
          style={{
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <button
            type="button"
            data-testid="btn-achievement-toast-claim"
            onClick={handleGoClaim}
            style={{
              minHeight: 40,
              padding: '7px 13px',
              borderRadius: 11,
              border: '1.5px solid #fef08a',
              background: 'linear-gradient(135deg, #fde68a 0%, #f59e0b 100%)',
              color: '#2e1065',
              fontWeight: 900,
              fontSize: '0.86em',
              cursor: 'pointer',
              touchAction: 'manipulation',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
              boxShadow: '0 4px 12px rgba(245, 158, 11, 0.32)',
            }}
          >
            <Gift size={15} />
            <span>去领奖</span>
          </button>

          <button
            type="button"
            data-testid="btn-achievement-toast-close"
            aria-label="关闭成就通知"
            onClick={handleClose}
            style={{
              minWidth: 38,
              minHeight: 38,
              padding: 6,
              borderRadius: 10,
              border: '1px solid rgba(221, 214, 254, 0.35)',
              background: 'rgba(255, 255, 255, 0.08)',
              color: '#ede9fe',
              cursor: 'pointer',
              touchAction: 'manipulation',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Auto-dismiss countdown hairline bar */}
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className="ach-toast-progress-bar"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 3,
              background: 'linear-gradient(90deg, #fde68a 0%, #f59e0b 65%, #ec4899 100%)',
              animation: `achToastShrinkBar ${safeDuration}ms linear forwards`,
              animationPlayState: paused ? 'paused' : 'running',
            }}
          />
        )}
      </div>
    </div>
  );
};

export default AchievementToast;
