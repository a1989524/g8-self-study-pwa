import React from 'react';
import { CheckCircle2, Clock, Lock } from 'lucide-react';

export interface DwellLockBannerProps {
  isLocked: boolean;
  remainingSec: number;
  minSeconds: number;
  progressPct: number;
  blockedNotice?: string | null;
  mode: 'learn' | 'quiz';
}

export const DwellLockBanner: React.FC<DwellLockBannerProps> = ({
  isLocked,
  remainingSec,
  minSeconds,
  progressPct,
  blockedNotice,
  mode,
}) => {
  if (minSeconds <= 0) return null;

  if (!isLocked) {
    return (
      <div
        data-testid="dwell-lock-unlocked"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 11px',
          borderRadius: 999,
          background: '#ecfdf5',
          border: '1px solid #a7f3d0',
          color: '#047857',
          fontSize: '0.8em',
          fontWeight: 700,
          marginBottom: 10,
        }}
      >
        <CheckCircle2 size={14} />
        <span>
          {mode === 'learn'
            ? `已认真阅读满 ${minSeconds} 秒，可随时翻页`
            : `已认真审题满 ${minSeconds} 秒，可进入下一题`}
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="dwell-lock-banner"
      style={{
        padding: '10px 14px',
        borderRadius: 12,
        background: blockedNotice
          ? 'linear-gradient(135deg, #fef2f2 0%, #fff7ed 100%)'
          : 'linear-gradient(135deg, #fffbeb 0%, #fefce8 100%)',
        border: `1.5px solid ${blockedNotice ? '#fca5a5' : '#fcd34d'}`,
        color: blockedNotice ? '#991b1b' : '#92400e',
        marginBottom: 12,
        transition: 'background 0.2s ease, border-color 0.2s ease',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          fontSize: '0.86em',
          fontWeight: 800,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Lock size={15} />
          {blockedNotice
            ? blockedNotice
            : mode === 'learn'
              ? `静心精读本页知识点，还需 ${remainingSec} 秒解锁翻页`
              : `认真审题与草稿演算，还需 ${remainingSec} 秒解锁翻页`}
        </span>
        <span
          data-testid="dwell-lock-countdown"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '2px 9px',
            borderRadius: 999,
            background: '#ffffff',
            border: '1px solid #f59e0b',
            color: '#b45309',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <Clock size={13} /> {remainingSec}s
        </span>
      </div>
      <div
        style={{
          marginTop: 7,
          height: 5,
          borderRadius: 999,
          background: 'rgba(217, 119, 6, 0.16)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progressPct}%`,
            borderRadius: 999,
            background: 'linear-gradient(90deg, #f59e0b 0%, #10b981 100%)',
            transition: 'width 0.2s linear',
          }}
        />
      </div>
    </div>
  );
};
