import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Clock,
  Lock,
  Play,
  Shield,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import type { LevelNode, LevelProgressRecord, SubjectTier } from '../../core/types';
import { playTap } from '../../core/soundEngine';
import type { FairytaleMapTheme } from './mapThemes';

export interface AnchorBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MapNodePopoverProps {
  node: LevelNode;
  theme: FairytaleMapTheme;
  progress?: LevelProgressRecord;
  unlocked: boolean;
  isRecommended: boolean;
  activeTier?: SubjectTier;
  mistakeCount: number;
  mathPinnedCount?: number;
  anchorRect?: AnchorBox | null;
  attachRecommendedTestId?: boolean;
  soundEnabled?: boolean;
  onStartLevel: (levelId: string) => void;
  onOpenLevelMistakes?: (levelId: string) => void;
  onClose: () => void;
}

function getViewportSize(): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return { width: 1024, height: 768 };
  }
  return {
    width: window.innerWidth || 1024,
    height: window.innerHeight || 768,
  };
}

export const MapNodePopover: React.FC<MapNodePopoverProps> = ({
  node,
  theme,
  progress,
  unlocked,
  isRecommended,
  activeTier,
  mistakeCount,
  mathPinnedCount = 0,
  anchorRect,
  attachRecommendedTestId = true,
  soundEnabled = false,
  onStartLevel,
  onOpenLevelMistakes,
  onClose,
}) => {
  const [viewport, setViewport] = useState<{ width: number; height: number }>(getViewportSize);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    const onResize = () => {
      setViewport(getViewportSize());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [onClose]);

  const isCleared = (progress?.completedCount ?? 0) > 0;
  const stars = progress?.stars ?? 0;
  const bestAccuracyPct = progress?.bestAccuracyPct ?? 0;
  const completedCount = progress?.completedCount ?? 0;
  const isBoss = node.kind === 'boss';
  const canUpgradeToThree = isCleared && stars < 3;
  const tierLabel = activeTier ?? 'L1';

  const isNarrow = viewport.width < 680 || !anchorRect;
  const cardWidth = Math.min(430, Math.max(300, viewport.width - 28));

  let cardPositionStyle: React.CSSProperties;
  if (isNarrow || !anchorRect) {
    cardPositionStyle = {
      position: 'fixed',
      left: '50%',
      bottom: 18,
      transform: 'translateX(-50%)',
      width: `min(94vw, ${cardWidth}px)`,
      maxHeight: 'calc(100vh - 84px)',
      overflowY: 'auto',
    };
  } else {
    const estimatedCardHeight = mistakeCount > 0 ? 372 : 336;
    const anchorCenterX = anchorRect.left + anchorRect.width / 2;
    const clampedLeft = Math.max(
      16,
      Math.min(viewport.width - cardWidth - 16, anchorCenterX - cardWidth / 2)
    );
    const spaceBelow = viewport.height - (anchorRect.top + anchorRect.height);
    const openBelow = spaceBelow >= estimatedCardHeight + 18 || anchorRect.top < 240;
    const rawTop = openBelow
      ? anchorRect.top + anchorRect.height + 14
      : anchorRect.top - estimatedCardHeight - 14;
    const clampedTop = Math.max(
      64,
      Math.min(viewport.height - estimatedCardHeight - 16, rawTop)
    );
    cardPositionStyle = {
      position: 'fixed',
      left: Math.round(clampedLeft),
      top: Math.round(clampedTop),
      width: cardWidth,
      maxHeight: 'calc(100vh - 84px)',
      overflowY: 'auto',
    };
  }

  let primaryCtaLabel = '开始挑战';
  if (isCleared && stars < 3) {
    primaryCtaLabel = '冲刺 3 星';
  } else if (isCleared && stars === 3) {
    primaryCtaLabel = '重温巩固';
  } else if (isBoss) {
    primaryCtaLabel = '挑战守关 Boss';
  }

  const startBtnTestId =
    isRecommended && attachRecommendedTestId
      ? 'btn-start-recommended'
      : 'btn-popover-start-level';

  return (
    <div
      className="fairytale-popover-backdrop"
      data-testid="map-node-popover-backdrop"
      role="presentation"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        background: isNarrow ? 'rgba(15, 23, 42, 0.34)' : 'rgba(15, 23, 42, 0.14)',
        backdropFilter: 'blur(2px)',
      }}
    >
      <div
        className="fairytale-node-popover"
        data-testid="map-node-popover"
        role="dialog"
        aria-modal="true"
        aria-label={`关卡详情：${node.title}`}
        onClick={(event) => event.stopPropagation()}
        style={{
          ...cardPositionStyle,
          background: '#ffffff',
          borderRadius: 20,
          border: `2px solid ${theme.accent}`,
          boxShadow: '0 18px 46px rgba(15, 23, 42, 0.22)',
          padding: '16px 18px 18px',
          color: '#1e293b',
          zIndex: 1201,
        }}
      >
        {/* Header badges + Close button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 10,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: '0.78em',
                fontWeight: 800,
                background: isRecommended
                  ? theme.accent
                  : isBoss
                    ? '#fef3c7'
                    : unlocked
                      ? theme.accentSoft
                      : '#f1f5f9',
                color: isRecommended
                  ? '#ffffff'
                  : isBoss
                    ? '#92400e'
                    : unlocked
                      ? theme.accentDeep
                      : '#64748b',
                border: isRecommended ? 'none' : `1px solid ${theme.accentBorder}`,
              }}
            >
              {isBoss ? (
                <>
                  <Shield size={13} />
                  <span>守关 Boss</span>
                </>
              ) : isRecommended ? (
                <>
                  <Sparkles size={13} />
                  <span>当前主线推荐</span>
                </>
              ) : !unlocked ? (
                <>
                  <Lock size={13} />
                  <span>第 {node.indexInStation} 关 · 未解锁</span>
                </>
              ) : (
                <span>第 {node.indexInStation} 关</span>
              )}
            </span>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '3px 9px',
                borderRadius: 999,
                fontSize: '0.76em',
                fontWeight: 700,
                background: '#f8fafc',
                color: '#475569',
                border: '1px solid #e2e8f0',
              }}
            >
              <Clock size={12} />
              <span>约 {node.estMinutes} 分钟</span>
            </span>
          </div>

          <button
            type="button"
            data-testid="btn-close-node-popover"
            aria-label="关闭关卡详情"
            onClick={() => {
              playTap(soundEnabled);
              onClose();
            }}
            style={{
              width: 34,
              height: 34,
              borderRadius: 999,
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#475569',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Title & subtitle */}
        <div
          style={{
            fontSize: '1.08em',
            fontWeight: 900,
            lineHeight: 1.32,
            color: '#0f172a',
            marginBottom: 4,
          }}
        >
          {node.title}
        </div>
        <div
          style={{
            fontSize: '0.84em',
            color: '#475569',
            lineHeight: 1.45,
            marginBottom: 12,
          }}
        >
          {node.subtitle}
        </div>

        {/* Stars + best first-try accuracy summary */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '9px 12px',
            borderRadius: 12,
            background: '#faf7f0',
            border: '1px solid #e7dfd0',
            marginBottom: 11,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span
              style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
              aria-label={`已获 ${stars} 颗星`}
            >
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  size={17}
                  fill={n <= stars ? '#f59e0b' : 'none'}
                  color={n <= stars ? '#d97706' : '#cbd5e1'}
                  strokeWidth={2.2}
                />
              ))}
            </span>
            <span style={{ fontSize: '0.84em', fontWeight: 800, color: '#1e293b' }}>
              {isCleared ? `已获 ${stars} / 3 星` : '尚未首通'}
            </span>
          </div>

          <div style={{ fontSize: '0.8em', fontWeight: 700, color: '#475569' }}>
            {isCleared ? (
              <span>
                历史最高首作率 <strong style={{ color: theme.accent }}>{bestAccuracyPct}%</strong>
                {completedCount > 1 ? ` · 已刷 ${completedCount} 次` : ''}
              </span>
            ) : (
              <span>1 星 +6 币 · 2 星 +8 币 · 3 星 +12 币</span>
            )}
          </div>
        </div>

        {/* Transparent 1/2/3 Star Rules Strip (Zero Emoji / Zero U+2605) */}
        <div
          className="fairytale-star-rules"
          data-testid="star-rules-strip"
          style={{
            padding: '10px 12px',
            borderRadius: 12,
            background: theme.accentSoft,
            border: `1px solid ${theme.accentBorder}`,
            marginBottom: 14,
            fontSize: '0.78em',
            lineHeight: 1.55,
            color: '#334155',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '4px 10px',
              fontWeight: 700,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Star size={12} fill="#f59e0b" color="#d97706" />
              <span>1 星：通关保底</span>
            </span>
            <span style={{ color: '#94a3b8' }}>|</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Star size={12} fill="#f59e0b" color="#d97706" />
              <span>2 星：首作 &ge; 80% 且无跳过（或重做错题全对）</span>
            </span>
            <span style={{ color: '#94a3b8' }}>|</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Star size={12} fill="#f59e0b" color="#d97706" />
              <span>
                3 星：首作 &ge; 95% 无跳过（L1 首通宽容 1 次提示，升 3 星补 +4 币
                {tierLabel === 'L1' && !isCleared ? ' · 当前 L1 生效' : ''}）
              </span>
            </span>
          </div>

          {canUpgradeToThree && (
            <div
              data-testid="star-upgrade-tip"
              style={{
                marginTop: 7,
                padding: '6px 9px',
                borderRadius: 8,
                background: '#fef3c7',
                border: '1px solid #fcd34d',
                color: '#92400e',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Trophy size={14} />
              <span>
                升级提示：当前 {stars} 星，再冲上 3 星（首作 &ge; 95% 且无提示无跳过）可额外补领 +4 能量币！
              </span>
            </div>
          )}

          {isCleared && stars === 3 && (
            <div
              style={{
                marginTop: 7,
                padding: '5px 9px',
                borderRadius: 8,
                background: '#ecfdf5',
                border: '1px solid #6ee7b7',
                color: '#065f46',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Trophy size={14} />
              <span>已摘满 3 星！随时可以重温巩固不掉星。</span>
            </div>
          )}
        </div>

        {/* Dual-Entry CTA Footer */}
        {unlocked ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'stretch',
              gap: 10,
            }}
          >
            <button
              type="button"
              className="quest-btn-3d primary"
              data-testid={startBtnTestId}
              onClick={() => {
                playTap(soundEnabled);
                onStartLevel(node.id);
              }}
              style={{
                flex: '1 1 168px',
                minHeight: 48,
                padding: '10px 16px',
                borderRadius: 14,
                border: 'none',
                borderBottom: `4px solid ${theme.accentDeep}`,
                background: theme.accent,
                color: '#ffffff',
                fontWeight: 900,
                fontSize: '0.94em',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
              }}
            >
              <Play size={17} fill="currentColor" />
              <span>{primaryCtaLabel}</span>
            </button>

            {mistakeCount > 0 && (
              <button
                type="button"
                data-testid="btn-level-mistakes"
                onClick={() => {
                  playTap(soundEnabled);
                  onOpenLevelMistakes?.(node.id);
                }}
                style={{
                  flex: '1 1 158px',
                  minHeight: 48,
                  padding: '10px 14px',
                  borderRadius: 14,
                  border: '2px solid #fca5a5',
                  borderBottom: '4px solid #ef4444',
                  background: '#fef2f2',
                  color: '#b91c1c',
                  fontWeight: 800,
                  fontSize: '0.88em',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <BookOpen size={16} />
                <span>
                  本关错题回顾（{mistakeCount} 题）
                  {mathPinnedCount > 0 ? ` · 红标${mathPinnedCount}` : ''}
                </span>
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              data-testid="popover-locked-hint"
              style={{
                padding: '11px 13px',
                borderRadius: 12,
                background: '#f8fafc',
                border: '1.5px dashed #cbd5e1',
                color: '#475569',
                fontSize: '0.85em',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
              }}
            >
              <AlertCircle size={17} color="#64748b" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                {isBoss
                  ? '先通关本站全部标准微关即可解锁守关 Boss（也可请家长在家长中心开启自由跳关）。'
                  : '先通关上一关即可解锁本关（也可请家长在家长中心开启自由跳关）。'}
              </span>
            </div>

            {mistakeCount > 0 && (
              <button
                type="button"
                data-testid="btn-level-mistakes"
                onClick={() => {
                  playTap(soundEnabled);
                  onOpenLevelMistakes?.(node.id);
                }}
                style={{
                  minHeight: 46,
                  padding: '9px 14px',
                  borderRadius: 13,
                  border: '2px solid #fca5a5',
                  borderBottom: '4px solid #ef4444',
                  background: '#fef2f2',
                  color: '#b91c1c',
                  fontWeight: 800,
                  fontSize: '0.88em',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <BookOpen size={16} />
                <span>本关错题回顾（{mistakeCount} 题）</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
