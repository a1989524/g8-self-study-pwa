import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type PhysicsLabId = 'motion' | 'sound' | 'phase' | 'optics' | 'lens' | 'density';

export interface PhysicsMicroLabProps {
  labId: PhysicsLabId;
  onInteracted?: () => void;
}

interface LabMeta {
  id: PhysicsLabId;
  chapterBadge: string;
  title: string;
  subtitle: string;
  accent: string;
  accentSoft: string;
}

const LAB_META: Record<PhysicsLabId, LabMeta> = {
  motion: {
    id: 'motion',
    chapterBadge: '第一章 · 机械运动',
    title: 's-t 与 v-t 双图同步小车实验室',
    subtitle: '拖一拖速度和行驶时间，一眼看懂「斜率、水平线、阴影面积」',
    accent: '#0f766e',
    accentSoft: '#ccfbf1',
  },
  sound: {
    id: 'sound',
    chapterBadge: '第二章 · 声现象',
    title: '声波实时示波器：音调 vs 响度',
    subtitle: '分开调「振动快慢」和「用力大小」，彻底区分波疏密与波高矮',
    accent: '#0369a1',
    accentSoft: '#e0f2fe',
  },
  phase: {
    id: 'phase',
    chapterBadge: '第三章 · 物态变化',
    title: '海波熔化与水沸腾曲线实验室',
    subtitle: '拖动加热时间，观察 48 ℃ / 100 ℃ 恒温平台与水杯气泡变化',
    accent: '#b45309',
    accentSoft: '#fef3c7',
  },
  optics: {
    id: 'optics',
    chapterBadge: '第四章 · 光现象',
    title: '光的反射、平面镜虚像与折射光路仪',
    subtitle: '拖动入射角，核对「法线居中、两角相等」与「空气中角大」',
    accent: '#1d4ed8',
    accentSoft: '#dbeafe',
  },
  lens: {
    id: 'lens',
    chapterBadge: '第五章 · 透镜及其应用',
    title: '凸透镜成像 5 区间实时光路仪（f = 10 cm）',
    subtitle: '拖动蜡烛位置，三条特殊光线自动汇出实像、虚像与生活应用',
    accent: '#7c3aed',
    accentSoft: '#ede9fe',
  },
  density: {
    id: 'density',
    chapterBadge: '第六章 · 质量与密度',
    title: '虚拟天平、量筒与 m-V 斜率实验室',
    subtitle: '切换材质并改变体积，验证「同种物质密度恒定，越近 m 轴越密」',
    accent: '#0f766e',
    accentSoft: '#ccfbf1',
  },
};

const KP_TO_LAB: Record<string, PhysicsLabId> = {
  'WL-K01': 'motion',
  'WL-K02': 'motion',
  'WL-K03': 'motion',
  'WL-K04': 'motion',
  'WL-K05': 'sound',
  'WL-K06': 'sound',
  'WL-K07': 'sound',
  'WL-K08': 'sound',
  'WL-K09': 'sound',
  'WL-K10': 'phase',
  'WL-K11': 'phase',
  'WL-K12': 'phase',
  'WL-K13': 'phase',
  'WL-K14': 'phase',
  'WL-K15': 'optics',
  'WL-K16': 'optics',
  'WL-K17': 'optics',
  'WL-K18': 'optics',
  'WL-K19': 'optics',
  'WL-K20': 'lens',
  'WL-K21': 'lens',
  'WL-K22': 'lens',
  'WL-K23': 'lens',
  'WL-K24': 'lens',
  'WL-K25': 'density',
  'WL-K26': 'density',
  'WL-K27': 'density',
  'WL-K28': 'density',
};

const NON_PHYSICS_KP_PREFIX = /^(SW|DL|LS|YW|YY|SX)-/;

export function getPhysicsLabIdForKp(kpId?: string, chapter?: string): PhysicsLabId | null {
  const normKp = kpId?.trim().toUpperCase() ?? '';
  if (normKp) {
    const exact = KP_TO_LAB[normKp];
    if (exact) return exact;
    if (NON_PHYSICS_KP_PREFIX.test(normKp)) return null;
  }

  const text = chapter?.trim() ?? '';
  if (!text) return null;

  if (/机械运动|运动的描述|运动的快慢|速度的测量|长度和时间/.test(text)) {
    return 'motion';
  }
  if (/声现象|声音的产生|声音的特性|声的利用|噪声|隔音/.test(text)) {
    return 'sound';
  }
  if (/物态变化|熔化|凝固|汽化|液化|沸腾|升华|凝华|厨房中的物态|温度/.test(text)) {
    return 'phase';
  }
  if (/透镜|眼睛和眼镜|望远镜|凸透镜|凹透镜|焦距/.test(text)) {
    return 'lens';
  }
  if (/光现象|光的直线|光的反射|平面镜|光的折射|光的色散/.test(text)) {
    return 'optics';
  }
  if (/质量与密度|密度的应用|测量液体和固体的密度|密度|托盘天平|质量/.test(text)) {
    return 'density';
  }
  return null;
}

/* ==================== Shared Layout & Control Primitives ==================== */

const styles = {
  shell: {
    background: 'var(--bg-card, #ffffff)',
    border: '1.5px solid var(--border-soft, #e3ddd0)',
    borderRadius: 'var(--radius, 16px)',
    padding: '16px 18px',
    boxShadow: 'var(--shadow, 0 4px 16px rgba(15, 23, 42, 0.06))',
    color: 'var(--ink-main, #1e293b)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 14,
    width: '100%',
  },
  header: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  badge: (accent: string, soft: string): React.CSSProperties => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '4px 10px',
    borderRadius: 999,
    background: soft,
    color: accent,
    fontWeight: 700,
    fontSize: '0.82em',
    lineHeight: 1.3,
  }),
  title: {
    margin: '6px 0 2px',
    fontSize: '1.12em',
    fontWeight: 800,
    lineHeight: 1.35,
    color: 'var(--ink-main, #1e293b)',
  },
  subtitle: {
    margin: 0,
    fontSize: '0.88em',
    color: 'var(--ink-sub, #475569)',
    lineHeight: 1.45,
  },
  stageCard: {
    background: '#fffdf9',
    border: '1.5px solid var(--border-soft, #e3ddd0)',
    borderRadius: 14,
    padding: 10,
    overflow: 'hidden',
  },
  twoColGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: 12,
    alignItems: 'stretch',
  },
  controlPanel: {
    background: 'var(--bg-soft, #f2ede2)',
    borderRadius: 14,
    padding: '12px 14px',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 12,
  },
  pillRow: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    gap: 8,
    alignItems: 'center',
  },
  summaryBar: (accent: string, soft: string): React.CSSProperties => ({
    background: soft,
    borderLeft: `4px solid ${accent}`,
    borderRadius: 10,
    padding: '10px 14px',
    fontSize: '0.94em',
    fontWeight: 600,
    lineHeight: 1.55,
    color: 'var(--ink-main, #1e293b)',
  }),
  readoutGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
    gap: 8,
  },
  readoutCell: {
    background: 'var(--bg-card, #ffffff)',
    border: '1px solid var(--border-soft, #e3ddd0)',
    borderRadius: 10,
    padding: '8px 10px',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 2,
  },
  readoutLabel: {
    fontSize: '0.78em',
    color: 'var(--ink-muted, #64748b)',
    fontWeight: 600,
  },
  readoutValue: {
    fontSize: '1.02em',
    fontWeight: 800,
    color: 'var(--ink-main, #1e293b)',
  },
};

interface SliderRowProps {
  id: string;
  testId: string;
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  accent: string;
  hintLeft?: string;
  hintRight?: string;
  onChange: (next: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  id,
  testId,
  label,
  valueText,
  min,
  max,
  step,
  value,
  accent,
  hintLeft,
  hintRight,
  onChange,
}) => {
  return (
    <div
      className="phys-lab-slider-row"
      style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <label
          htmlFor={id}
          style={{ fontWeight: 700, fontSize: '0.92em', color: 'var(--ink-main, #1e293b)' }}
        >
          {label}
        </label>
        <span
          style={{
            fontWeight: 800,
            fontSize: '0.98em',
            color: accent,
            background: 'var(--bg-card, #ffffff)',
            padding: '2px 10px',
            borderRadius: 999,
            border: '1px solid var(--border-soft, #e3ddd0)',
          }}
        >
          {valueText}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <input
          id={id}
          type="range"
          data-testid={testId}
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="phys-lab-range"
          style={{
            width: '100%',
            minHeight: 38,
            accentColor: accent,
            cursor: 'pointer',
            touchAction: 'manipulation',
            margin: 0,
          }}
        />
      </div>
      {(hintLeft || hintRight) && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.78em',
            color: 'var(--ink-muted, #64748b)',
          }}
        >
          <span>{hintLeft ?? ''}</span>
          <span>{hintRight ?? ''}</span>
        </div>
      )}
    </div>
  );
};

interface PillButtonProps {
  active?: boolean;
  accent: string;
  testId?: string;
  onClick: () => void;
  children: React.ReactNode;
}

const PillButton: React.FC<PillButtonProps> = ({
  active = false,
  accent,
  testId,
  onClick,
  children,
}) => (
  <button
    type="button"
    data-testid={testId}
    aria-pressed={active}
    onClick={onClick}
    className={`phys-lab-pill${active ? ' is-active' : ''}`}
    style={{
      minHeight: 42,
      padding: '7px 14px',
      borderRadius: 10,
      border: `1.5px solid ${active ? accent : 'var(--border-soft, #cbd5e1)'}`,
      background: active ? accent : 'var(--bg-card, #ffffff)',
      color: active ? '#ffffff' : 'var(--ink-main, #1e293b)',
      fontWeight: 700,
      fontSize: '0.88em',
      cursor: 'pointer',
      touchAction: 'manipulation',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      lineHeight: 1.25,
    }}
  >
    {children}
  </button>
);

const LabIconBadge: React.FC<{ accent: string }> = ({ accent }) => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 16 16"
    aria-hidden="true"
    style={{ flexShrink: 0 }}
  >
    <path
      d="M6 2h4v3.2l3.4 6.6A1.5 1.5 0 0 1 12.1 14H3.9a1.5 1.5 0 0 1-1.3-2.2L6 5.2V2z"
      fill="none"
      stroke={accent}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <line x1="5" y1="2" x2="11" y2="2" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M4.6 10.5h6.8l1.1 2.1H3.5z" fill={accent} opacity="0.32" />
  </svg>
);

/* ==================== Lab 1: Motion (s-t & v-t Dual Sync) ==================== */

const MotionLab: React.FC<{ onInteract: () => void }> = ({ onInteract }) => {
  const [speed, setSpeed] = useState<number>(4);
  const [time, setTime] = useState<number>(4);

  const distance = Number((speed * time).toFixed(1));
  const kmh = Number((speed * 3.6).toFixed(1));
  const isRest = speed === 0;

  // Track mapping: 0..60 m -> x: 46..590
  const trackLeft = 46;
  const trackRight = 590;
  const maxDist = 60;
  const carX = trackLeft + (Math.min(distance, maxDist) / maxDist) * (trackRight - trackLeft);

  // s-t chart coords (viewBox 320 x 232)
  const ox = 44;
  const oy = 192;
  const plotW = 248;
  const plotH = 120;
  const stX = ox + (time / 6) * plotW;
  const stY = oy - (distance / maxDist) * plotH;
  const stEndDist = Math.min(speed * 6, maxDist);
  const stEndX = ox + plotW;
  const stEndY = oy - (stEndDist / maxDist) * plotH;

  // v-t chart coords (viewBox 320 x 232)
  const vtX = ox + (time / 6) * plotW;
  const vtY = oy - (speed / 10) * plotH;

  const handleSpeed = (v: number) => {
    setSpeed(v);
    onInteract();
  };

  const handleTime = (t: number) => {
    setTime(t);
    onInteract();
  };

  const applyPreset = (v: number, t: number) => {
    setSpeed(v);
    setTime(t);
    onInteract();
  };

  return (
    <div className="phys-lab-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Top animated car ruler track */}
      <div className="phys-lab-stage" style={styles.stageCard}>
        <svg
          viewBox="0 0 640 118"
          role="img"
          aria-label="机械运动小车路程标尺演示"
          style={{ width: '100%', height: 'auto', display: 'block' }}
        >
          <rect x="0" y="0" width="640" height="118" fill="#FFFDF9" rx="10" />
          <text x="16" y="21" fontSize="13" fontWeight="700" fill="#0F766E">
            匀速直线运动小车实景标尺（总长 60 m）
          </text>
          <text x="624" y="21" textAnchor="end" fontSize="12" fontWeight="700" fill="#475569">
            {isRest ? '静止：v = 0 m/s' : `匀速：v = ${speed} m/s = ${kmh} km/h`}
          </text>

          {/* Road track */}
          <rect x={trackLeft} y="76" width={trackRight - trackLeft} height="10" rx="5" fill="#E2E8F0" />
          {/* Distance progress bar */}
          {distance > 0 && (
            <rect
              x={trackLeft}
              y="76"
              width={Math.max(4, carX - trackLeft)}
              height="10"
              rx="5"
              fill="#0F766E"
              opacity="0.82"
            />
          )}

          {/* Ruler ticks every 10m */}
          {[0, 10, 20, 30, 40, 50, 60].map((mark) => {
            const mx = trackLeft + (mark / maxDist) * (trackRight - trackLeft);
            return (
              <g key={mark}>
                <line x1={mx} y1="86" x2={mx} y2="95" stroke="#64748B" strokeWidth="1.8" />
                <text x={mx} y="109" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">
                  {mark} m
                </text>
              </g>
            );
          })}

          {/* Distance brace text when distance > 0 */}
          {distance >= 4 && (
            <text
              x={(trackLeft + carX) / 2}
              y="71"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#0F766E"
            >
              s = {distance} m
            </text>
          )}

          {/* Toy car centered horizontally at carX */}
          <g transform={`translate(${carX - 24}, 36)`}>
            {/* Speed wind lines when moving */}
            {!isRest && (
              <g stroke="#0EA5E9" strokeWidth="1.8" strokeLinecap="round" opacity="0.7">
                <line x1="-14" y1="12" x2="-4" y2="12" />
                <line x1="-18" y1="20" x2="-6" y2="20" />
              </g>
            )}
            {/* Car body */}
            <rect
              x="0"
              y="14"
              width="48"
              height="18"
              rx="5"
              fill={isRest ? '#DC2626' : '#0F766E'}
              stroke="#1E293B"
              strokeWidth="1.8"
            />
            <path
              d="M9 14 L15 4 L34 4 L40 14 Z"
              fill={isRest ? '#FCA5A5' : '#99F6E4'}
              stroke="#1E293B"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Wheels */}
            <circle cx="12" cy="34" r="6" fill="#1E293B" />
            <circle cx="12" cy="34" r="2.2" fill="#E2E8F0" />
            <circle cx="36" cy="34" r="6" fill="#1E293B" />
            <circle cx="36" cy="34" r="2.2" fill="#E2E8F0" />
            {/* Front flag pointer */}
            <line x1="24" y1="32" x2="24" y2="42" stroke="#DC2626" strokeWidth="1.8" strokeDasharray="2,2" />
          </g>
        </svg>
      </div>

      {/* Dual side-by-side s-t & v-t graphs */}
      <div className="phys-lab-grid-2" style={styles.twoColGrid}>
        {/* s-t graph */}
        <div style={styles.stageCard}>
          <svg
            viewBox="0 0 320 232"
            role="img"
            aria-label="路程时间 s-t 实时图像"
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            <rect x="0" y="0" width="320" height="232" fill="#F0FDFA" rx="8" />
            <text x="14" y="19" fontSize="13" fontWeight="800" fill="#0F766E">
              s-t 图像（先盯纵轴 s · 斜率 = 速度）
            </text>
            <rect x="14" y="25" width="292" height="22" rx="6" fill="#FFFFFF" stroke={isRest ? '#FCA5A5' : '#99F6E4'} strokeWidth="1.4" />
            <text x="160" y="40" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={isRest ? '#DC2626' : '#0F766E'}>
              {isRest ? '水平贴轴 = 静止（路程 s 不变）' : `倾斜直线 = 匀速（斜率 = ${speed} m/s）`}
            </text>

            {/* Light grid */}
            {[20, 40, 60].map((val) => {
              const gy = oy - (val / maxDist) * plotH;
              return (
                <g key={val}>
                  <line x1={ox} y1={gy} x2={ox + plotW} y2={gy} stroke="#CCFBF1" strokeWidth="1.2" />
                  <text x={ox - 7} y={gy + 4} textAnchor="end" fontSize="10" fill="#64748B">
                    {val}
                  </text>
                </g>
              );
            })}
            {[2, 4, 6].map((sec) => {
              const gx = ox + (sec / 6) * plotW;
              return (
                <g key={sec}>
                  <line x1={gx} y1={oy - plotH} x2={gx} y2={oy} stroke="#CCFBF1" strokeWidth="1.2" />
                  <text x={gx} y={oy + 15} textAnchor="middle" fontSize="10" fill="#64748B">
                    {sec}
                  </text>
                </g>
              );
            })}

            {/* Axes */}
            <line x1={ox} y1={oy} x2={ox + plotW + 14} y2={oy} stroke="#1E293B" strokeWidth="2.2" />
            <polygon points={`${ox + plotW + 18},${oy} ${ox + plotW + 9},${oy - 4} ${ox + plotW + 9},${oy + 4}`} fill="#1E293B" />
            <line x1={ox} y1={oy} x2={ox} y2={oy - plotH - 12} stroke="#1E293B" strokeWidth="2.2" />
            <polygon points={`${ox},${oy - plotH - 16} ${ox - 4},${oy - plotH - 7} ${ox + 4},${oy - plotH - 7}`} fill="#1E293B" />
            <text x={ox - 12} y={oy - plotH - 5} fontSize="12" fontWeight="800" fill="#DC2626">
              s/m
            </text>
            <text x={ox + plotW + 6} y={oy + 16} fontSize="11" fontWeight="800" fill="#1E293B">
              t/s
            </text>
            <text x={ox - 10} y={oy + 13} fontSize="10" fill="#64748B">
              O
            </text>

            {/* Full slope guide dashed line */}
            <line
              x1={ox}
              y1={oy}
              x2={stEndX}
              y2={stEndY}
              stroke={isRest ? '#DC2626' : '#0F766E'}
              strokeWidth="2"
              strokeDasharray="5,4"
              opacity="0.45"
            />
            {/* Active solid segment */}
            <line
              x1={ox}
              y1={oy}
              x2={stX}
              y2={stY}
              stroke={isRest ? '#DC2626' : '#0F766E'}
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Projection dashed lines */}
            <line x1={stX} y1={stY} x2={stX} y2={oy} stroke="#64748B" strokeWidth="1.4" strokeDasharray="3,3" />
            <line x1={ox} y1={stY} x2={stX} y2={stY} stroke="#64748B" strokeWidth="1.4" strokeDasharray="3,3" />
            <circle cx={stX} cy={stY} r="5.5" fill={isRest ? '#DC2626' : '#0F766E'} stroke="#FFFFFF" strokeWidth="2" />

            <text x="160" y="223" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
              当前点：t = {time} s，s = {distance} m
            </text>
          </svg>
        </div>

        {/* v-t graph */}
        <div style={styles.stageCard}>
          <svg
            viewBox="0 0 320 232"
            role="img"
            aria-label="速度时间 v-t 实时图像"
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            <rect x="0" y="0" width="320" height="232" fill="#EFF6FF" rx="8" />
            <text x="14" y="19" fontSize="13" fontWeight="800" fill="#1D4ED8">
              v-t 图像（纵轴 v · 阴影面积 = 路程 s）
            </text>
            <rect x="14" y="25" width="292" height="22" rx="6" fill="#FFFFFF" stroke={isRest ? '#FCA5A5' : '#BFDBFE'} strokeWidth="1.4" />
            <text x="160" y="40" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={isRest ? '#DC2626' : '#1D4ED8'}>
              {isRest ? '贴在横轴 (v = 0) 才是静止！' : '水平线 ≠ 静止，表示恒定匀速！'}
            </text>

            {/* Light grid */}
            {[2, 4, 6, 8, 10].map((val) => {
              const gy = oy - (val / 10) * plotH;
              return (
                <g key={val}>
                  <line x1={ox} y1={gy} x2={ox + plotW} y2={gy} stroke="#DBEAFE" strokeWidth="1.2" />
                  <text x={ox - 7} y={gy + 4} textAnchor="end" fontSize="10" fill="#64748B">
                    {val}
                  </text>
                </g>
              );
            })}
            {[2, 4, 6].map((sec) => {
              const gx = ox + (sec / 6) * plotW;
              return (
                <g key={sec}>
                  <line x1={gx} y1={oy - plotH} x2={gx} y2={oy} stroke="#DBEAFE" strokeWidth="1.2" />
                  <text x={gx} y={oy + 15} textAnchor="middle" fontSize="10" fill="#64748B">
                    {sec}
                  </text>
                </g>
              );
            })}

            {/* Shaded area = s = v * t */}
            {speed > 0 && time > 0 && (
              <rect
                x={ox}
                y={vtY}
                width={vtX - ox}
                height={oy - vtY}
                fill="#3B82F6"
                opacity="0.22"
              />
            )}

            {/* Axes */}
            <line x1={ox} y1={oy} x2={ox + plotW + 14} y2={oy} stroke="#1E293B" strokeWidth="2.2" />
            <polygon points={`${ox + plotW + 18},${oy} ${ox + plotW + 9},${oy - 4} ${ox + plotW + 9},${oy + 4}`} fill="#1E293B" />
            <line x1={ox} y1={oy} x2={ox} y2={oy - plotH - 12} stroke="#1E293B" strokeWidth="2.2" />
            <polygon points={`${ox},${oy - plotH - 16} ${ox - 4},${oy - plotH - 7} ${ox + 4},${oy - plotH - 7}`} fill="#1E293B" />
            <text x={ox - 16} y={oy - plotH - 5} fontSize="11.5" fontWeight="800" fill="#1D4ED8">
              v/(m/s)
            </text>
            <text x={ox + plotW + 6} y={oy + 16} fontSize="11" fontWeight="800" fill="#1E293B">
              t/s
            </text>
            <text x={ox - 10} y={oy + 13} fontSize="10" fill="#64748B">
              O
            </text>

            {/* Full dashed horizontal velocity line */}
            <line
              x1={ox}
              y1={vtY}
              x2={ox + plotW}
              y2={vtY}
              stroke={isRest ? '#DC2626' : '#1D4ED8'}
              strokeWidth="2"
              strokeDasharray="5,4"
              opacity="0.45"
            />
            {/* Active horizontal velocity line */}
            <line
              x1={ox}
              y1={vtY}
              x2={vtX}
              y2={vtY}
              stroke={isRest ? '#DC2626' : '#1D4ED8'}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <line x1={vtX} y1={vtY} x2={vtX} y2={oy} stroke="#1D4ED8" strokeWidth="1.6" strokeDasharray="3,3" />
            <circle cx={vtX} cy={vtY} r="5.5" fill={isRest ? '#DC2626' : '#1D4ED8'} stroke="#FFFFFF" strokeWidth="2" />

            {/* Area label inside or near rectangle */}
            {speed > 0 && time > 0 && (
              <text
                x={Math.max(ox + 48, (ox + vtX) / 2)}
                y={Math.min(oy - 10, (oy + vtY) / 2 + 4)}
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="800"
                fill="#1E3A8A"
              >
                面积 s = {distance} m
              </text>
            )}

            <text x="160" y="223" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
              阴影面积 = v × t = {speed} × {time} = {distance} m
            </text>
          </svg>
        </div>
      </div>

      {/* Controls */}
      <div className="phys-lab-controls" style={styles.controlPanel}>
        <div style={styles.twoColGrid}>
          <SliderRow
            id="phys-motion-v"
            testId="physics-lab-slider"
            label="速度 v（决定 s-t 斜率陡缓）"
            valueText={`${speed} m/s（${kmh} km/h）`}
            min={0}
            max={10}
            step={1}
            value={speed}
            accent="#0f766e"
            hintLeft="0 m/s（静止）"
            hintRight="10 m/s（36 km/h）"
            onChange={handleSpeed}
          />
          <SliderRow
            id="phys-motion-t"
            testId="physics-lab-slider-secondary"
            label="行驶时间 t（同步延长图像与路程）"
            valueText={`${time} s`}
            min={0}
            max={6}
            step={0.5}
            value={time}
            accent="#1d4ed8"
            hintLeft="0 s"
            hintRight="6 s"
            onChange={handleTime}
          />
        </div>
        <div style={styles.pillRow}>
          <span style={{ fontSize: '0.84em', fontWeight: 700, color: 'var(--ink-sub, #475569)' }}>
            一键对比：
          </span>
          <PillButton active={speed === 0} accent="#dc2626" onClick={() => applyPreset(0, 4)}>
            静止对照 (v = 0)
          </PillButton>
          <PillButton active={speed === 3 && time === 5} accent="#0f766e" onClick={() => applyPreset(3, 5)}>
            慢速匀速 (v = 3)
          </PillButton>
          <PillButton active={speed === 8 && time === 5} accent="#1d4ed8" onClick={() => applyPreset(8, 5)}>
            高速匀速 (v = 8)
          </PillButton>
        </div>
      </div>

      {/* Summary */}
      <div
        data-testid="physics-lab-summary"
        style={styles.summaryBar('#0f766e', '#ccfbf1')}
      >
        {isRest
          ? '白话总结：当前 v = 0 m/s，小车停在原地。记住口诀：「斜率越陡跑越快，v-t 水平不是停！」只有 v = 0 贴在横轴上才是静止。'
          : `白话总结：小车以 ${speed} m/s（${kmh} km/h）跑了 ${time} s，路程 s = v·t = ${distance} m（恰好等于 v-t 阴影面积）。记住：「斜率越陡跑越快，v-t 水平不是停！」`}
      </div>
    </div>
  );
};

/* ==================== Lab 2: Sound (Oscilloscope: Pitch vs Loudness) ==================== */

interface WebAudioLike {
  readonly state: string;
  readonly currentTime: number;
  readonly destination: AudioNode;
  resume(): Promise<void>;
  createOscillator(): OscillatorNode;
  createGain(): GainNode;
}

const SoundLab: React.FC<{ onInteract: () => void }> = ({ onInteract }) => {
  const [freq, setFreq] = useState<number>(440);
  const [amp, setAmp] = useState<number>(55);
  const [audioHint, setAudioHint] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const audioCtxRef = useRef<WebAudioLike | null>(null);
  const activeOscRef = useRef<OscillatorNode | null>(null);
  const playTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (playTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(playTimerRef.current);
      }
      if (activeOscRef.current) {
        try {
          activeOscRef.current.stop();
        } catch (_err: unknown) {
          activeOscRef.current = null;
        }
      }
    };
  }, []);

  // Build crisp SVG sine path across oscilloscope screen (x: 42..598, midY = 122)
  const wavePath = useMemo(() => {
    const startX = 42;
    const width = 556;
    const midY = 122;
    const cycles = (freq / 440) * 3.5; // ~1.6 waves at 200Hz, ~7.2 waves at 900Hz
    const peakPx = (amp / 100) * 68;
    const samples = 180;
    const parts: string[] = [];
    for (let i = 0; i <= samples; i++) {
      const ratio = i / samples;
      const x = startX + ratio * width;
      const y = midY - Math.sin(ratio * cycles * Math.PI * 2) * peakPx;
      parts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return parts.join(' ');
  }, [freq, amp]);

  const cycles = (freq / 440) * 3.5;
  const onePeriodPx = 556 / cycles;
  const peakPx = (amp / 100) * 68;
  const firstPeakX = 42 + onePeriodPx * 0.25;
  const secondPeakX = firstPeakX + onePeriodPx;

  const pitchLabel = freq < 360 ? '低沉（低音）' : freq > 620 ? '尖细（高音）' : '适中（中音）';
  const densityLabel = freq < 360 ? '波形稀疏' : freq > 620 ? '波形密集' : '疏密中等';
  const loudLabel = amp < 35 ? '轻柔（小声）' : amp > 70 ? '响亮（大声）' : '适中';
  const heightLabel = amp < 35 ? '波峰矮小' : amp > 70 ? '波峰高大' : '高矮中等';

  const handlePlayTone = useCallback(() => {
    onInteract();
    if (typeof window === 'undefined') {
      setAudioHint('当前环境不支持实时发声，可直接对照示波器波形观察。');
      return;
    }
    try {
      const win = window as unknown as {
        AudioContext?: new () => WebAudioLike;
        webkitAudioContext?: new () => WebAudioLike;
      };
      const Ctor = win.AudioContext ?? win.webkitAudioContext;
      if (typeof Ctor !== 'function') {
        setAudioHint('当前浏览器未开启 WebAudio，波形已实时同步，可静音观察。');
        return;
      }
      if (!audioCtxRef.current) {
        audioCtxRef.current = new Ctor();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch((_err: unknown) => {
          setAudioHint('设备可能处于静音或限制发声模式，可先点触屏幕再试。');
        });
      }
      if (activeOscRef.current) {
        try {
          activeOscRef.current.stop();
        } catch (_err: unknown) {
          activeOscRef.current = null;
        }
      }

      const now = ctx.currentTime;
      const duration = 0.42;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      // Soft, safe volume envelope (zero harsh click/pop)
      const peakGain = Math.max(0.015, Math.min(0.18, (amp / 100) * 0.16));
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.03);
      gain.gain.setValueAtTime(peakGain, now + duration - 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
      activeOscRef.current = osc;

      setIsPlaying(true);
      setAudioHint(`已播放柔和纯音：${freq} Hz（${pitchLabel}），相对响度 ${amp}%`);
      if (playTimerRef.current !== null) {
        window.clearTimeout(playTimerRef.current);
      }
      playTimerRef.current = window.setTimeout(() => {
        setIsPlaying(false);
      }, 440);
    } catch (_err: unknown) {
      setIsPlaying(false);
      setAudioHint('当前环境已静音或不支持音频输出，已自动降级为纯视觉波形模式。');
    }
  }, [amp, freq, onInteract, pitchLabel]);

  const applyPreset = (nextFreq: number, nextAmp: number) => {
    setFreq(nextFreq);
    setAmp(nextAmp);
    setAudioHint('');
    onInteract();
  };

  return (
    <div className="phys-lab-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Dark Oscilloscope SVG */}
      <div className="phys-lab-stage" style={{ ...styles.stageCard, background: '#0f172a', borderColor: '#334155' }}>
        <svg
          viewBox="0 0 640 236"
          role="img"
          aria-label="声波实时示波器波形"
          style={{ width: '100%', height: 'auto', display: 'block' }}
        >
          <rect x="0" y="0" width="640" height="236" fill="#0F172A" rx="10" />

          {/* Oscilloscope subtle grid */}
          {[54, 88, 122, 156, 190].map((gy) => (
            <line
              key={gy}
              x1="42"
              y1={gy}
              x2="598"
              y2={gy}
              stroke={gy === 122 ? '#475569' : '#1E293B'}
              strokeWidth={gy === 122 ? '1.6' : '1'}
              strokeDasharray={gy === 122 ? '6,4' : undefined}
            />
          ))}
          {[112, 182, 252, 322, 392, 462, 532].map((gx) => (
            <line key={gx} x1={gx} y1="42" x2={gx} y2="202" stroke="#1E293B" strokeWidth="1" />
          ))}

          {/* Screen top status */}
          <text x="18" y="24" fontSize="13" fontWeight="700" fill="#38BDF8">
            示波器实时波形 · 频率 f = {freq} Hz（{densityLabel}）
          </text>
          <text x="622" y="24" textAnchor="end" fontSize="13" fontWeight="700" fill="#FBBF24">
            振幅 A = {amp}%（{heightLabel}）
          </text>

          {/* Equilibrium label */}
          <text x="14" y="126" fontSize="10.5" fill="#94A3B8">
            平衡
          </text>

          {/* Glow under wave */}
          <path d={wavePath} fill="none" stroke="#38BDF8" strokeWidth="7" opacity="0.18" />
          {/* Main crisp wave */}
          <path d={wavePath} fill="none" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />

          {/* Amplitude measurement double arrow at first peak */}
          <g>
            <line
              x1={firstPeakX}
              y1={122}
              x2={firstPeakX}
              y2={122 - peakPx}
              stroke="#FBBF24"
              strokeWidth="2.4"
            />
            <circle cx={firstPeakX} cy={122 - peakPx} r="4" fill="#FBBF24" />
            <text
              x={firstPeakX + 8}
              y={Math.max(46, 122 - peakPx * 0.55)}
              fontSize="11.5"
              fontWeight="800"
              fill="#FBBF24"
            >
              振幅 A（响度）
            </text>
          </g>

          {/* Wavelength / frequency bracket between 1st & 2nd peak */}
          {secondPeakX <= 585 && (
            <g>
              <line x1={firstPeakX} y1="204" x2={secondPeakX} y2="204" stroke="#34D399" strokeWidth="2.2" />
              <line x1={firstPeakX} y1="198" x2={firstPeakX} y2="210" stroke="#34D399" strokeWidth="2" />
              <line x1={secondPeakX} y1="198" x2={secondPeakX} y2="210" stroke="#34D399" strokeWidth="2" />
              <text
                x={Math.max(168, Math.min(472, (firstPeakX + secondPeakX) / 2))}
                y="224"
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="700"
                fill="#34D399"
              >
                相邻波峰间距（越窄 = 频率越高 = 音调越尖）
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Live readout cards */}
      <div data-testid="physics-lab-readout" style={styles.readoutGrid}>
        <div style={styles.readoutCell}>
          <span style={styles.readoutLabel}>音调（看频率 / 疏密）</span>
          <span style={{ ...styles.readoutValue, color: '#0369a1' }}>{pitchLabel}</span>
        </div>
        <div style={styles.readoutCell}>
          <span style={styles.readoutLabel}>响度（看振幅 / 高矮）</span>
          <span style={{ ...styles.readoutValue, color: '#b45309' }}>{loudLabel}</span>
        </div>
        <div style={styles.readoutCell}>
          <span style={styles.readoutLabel}>人耳听觉范围对照</span>
          <span style={{ ...styles.readoutValue, color: '#0f766e' }}>20 ~ 20000 Hz 内</span>
        </div>
      </div>

      {/* Controls */}
      <div className="phys-lab-controls" style={styles.controlPanel}>
        <div style={styles.twoColGrid}>
          <SliderRow
            id="phys-sound-freq"
            testId="physics-lab-slider"
            label="频率 / 振动快慢（只改音调高低）"
            valueText={`${freq} Hz`}
            min={200}
            max={900}
            step={20}
            value={freq}
            accent="#0369a1"
            hintLeft="200 Hz（慢振 · 低沉）"
            hintRight="900 Hz（快振 · 尖高）"
            onChange={(v) => {
              setFreq(v);
              onInteract();
            }}
          />
          <SliderRow
            id="phys-sound-amp"
            testId="physics-lab-slider-secondary"
            label="振幅 / 用力大小（只改响度大小）"
            valueText={`${amp}%`}
            min={10}
            max={100}
            step={5}
            value={amp}
            accent="#d97706"
            hintLeft="10%（轻敲 · 小声）"
            hintRight="100%（猛敲 · 大声）"
            onChange={(v) => {
              setAmp(v);
              onInteract();
            }}
          />
        </div>

        <div style={{ ...styles.pillRow, justifyContent: 'space-between' }}>
          <div style={styles.pillRow}>
            <PillButton active={freq === 800 && amp === 25} accent="#0369a1" onClick={() => applyPreset(800, 25)}>
              高音轻声（密而矮）
            </PillButton>
            <PillButton active={freq === 240 && amp === 95} accent="#d97706" onClick={() => applyPreset(240, 95)}>
              低音大声（疏而高）
            </PillButton>
            <PillButton active={freq === 440 && amp === 55} accent="#0f766e" onClick={() => applyPreset(440, 55)}>
              标准音叉 (440 Hz)
            </PillButton>
          </div>

          <button
            type="button"
            data-testid="physics-lab-play-sound"
            onClick={handlePlayTone}
            className="phys-lab-action-btn"
            style={{
              minHeight: 44,
              padding: '8px 18px',
              borderRadius: 10,
              border: 'none',
              background: isPlaying ? '#0f766e' : '#0369a1',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.92em',
              cursor: 'pointer',
              touchAction: 'manipulation',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <polygon points="2,6 6,6 10,2.5 10,13.5 6,10 2,10" fill="#FFFFFF" />
              <path d="M12.2 5.2a3.8 3.8 0 0 1 0 5.6" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <span>{isPlaying ? '正在发声...' : '试听当前声音'}</span>
          </button>
        </div>

        {audioHint && (
          <div style={{ fontSize: '0.84em', color: 'var(--ink-sub, #475569)', fontWeight: 600 }}>
            {audioHint}
          </div>
        )}
      </div>

      {/* Summary */}
      <div data-testid="physics-lab-summary" style={styles.summaryBar('#0369a1', '#e0f2fe')}>
        白话总结：音调只看「频率 / 波形疏密」（尖不尖），响度只看「振幅 / 波峰高矮」（吵不吵）——二者互不串门！「高声喧哗」说的是响度大，不是音调高。
      </div>
    </div>
  );
};

/* ==================== Lab 3: Phase Change (Melting 48C & Boiling 100C) ==================== */

type PhaseMode = 'melting' | 'boiling';

const PhaseLab: React.FC<{ onInteract: () => void }> = ({ onInteract }) => {
  const [mode, setMode] = useState<PhaseMode>('melting');
  const [heatMin, setHeatMin] = useState<number>(6);

  // Melting curve: 0..4 (28->48), 4..8 (48 plateau), 8..12 (48->68)
  // Boiling curve: 0..6 (70->100), 6..12 (100 plateau)
  const temp = useMemo(() => {
    if (mode === 'melting') {
      if (heatMin <= 4) return 28 + 5 * heatMin;
      if (heatMin <= 8) return 48;
      return 48 + 5 * (heatMin - 8);
    }
    if (heatMin <= 6) return 70 + 5 * heatMin;
    return 100;
  }, [mode, heatMin]);

  const stageInfo = useMemo(() => {
    if (mode === 'melting') {
      if (heatMin < 4) {
        return {
          key: 'solid',
          badge: 'AB 段：固态吸热升温',
          color: '#0369a1',
          detail: '海波仍为固态晶体，吸收酒精灯热量，温度不断升高（尚未到达熔点 48 ℃）。',
        };
      }
      if (heatMin <= 8) {
        const meltPct = Math.round(((heatMin - 4) / 4) * 100);
        return {
          key: 'coexist',
          badge: `BC 段：固液共存（已熔化 ${meltPct}%）`,
          color: '#dc2626',
          detail: '关键考坑：酒精灯仍在持续加热吸热，但温度死死钉在 48 ℃ 熔点不变！',
        };
      }
      return {
        key: 'liquid',
        badge: 'CD 段：液态吸热升温',
        color: '#0f766e',
        detail: '海波已完全熔化成液态，继续吸热后温度再次升高。',
      };
    }

    if (heatMin < 6) {
      return {
        key: 'preboil',
        badge: '沸腾前：吸热升温（气泡由大变小）',
        color: '#0369a1',
        detail: '杯底产生气泡上升时，上层水温较低导致气泡内水蒸气遇冷液化，所以气泡由大变小！',
      };
    }
    return {
      key: 'boiling',
      badge: '沸腾时：恒温 100 ℃（气泡由小变大）',
      color: '#dc2626',
      detail: '整杯水都达到 100 ℃，气泡上升时水压减小且不断有水汽化进入，气泡由小变大；继续吸热但温度不变！',
    };
  }, [mode, heatMin]);

  const meltFraction = mode === 'melting' ? Math.max(0, Math.min(1, (heatMin - 4) / 4)) : 1;
  const isBoiling = mode === 'boiling' && heatMin >= 6;

  // Curve coordinate helper (viewBox 320 x 220)
  const ox = 44;
  const oy = 178;
  const plotW = 248;
  const plotH = 132;
  const mapX = (t: number) => ox + (t / 12) * plotW;
  const mapY = (deg: number) => {
    const minT = mode === 'melting' ? 20 : 60;
    const maxT = mode === 'melting' ? 75 : 110;
    return oy - ((deg - minT) / (maxT - minT)) * plotH;
  };

  const curX = mapX(heatMin);
  const curY = mapY(temp);

  const handleMode = (next: PhaseMode) => {
    setMode(next);
    setHeatMin(next === 'melting' ? 6 : 7.5);
    onInteract();
  };

  return (
    <div className="phys-lab-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Mode switcher */}
      <div style={styles.pillRow}>
        <PillButton
          active={mode === 'melting'}
          accent="#b45309"
          testId="physics-lab-mode-melting"
          onClick={() => handleMode('melting')}
        >
          晶体海波熔化（48 ℃ 平台）
        </PillButton>
        <PillButton
          active={mode === 'boiling'}
          accent="#0369a1"
          testId="physics-lab-mode-boiling"
          onClick={() => handleMode('boiling')}
        >
          水沸腾实验（100 ℃ 平台与气泡）
        </PillButton>
      </div>

      {/* Dual panels: Left = Beaker/Tube Animation, Right = Heating Curve */}
      <div className="phys-lab-grid-2" style={styles.twoColGrid}>
        {/* Left: Apparatus visualization */}
        <div style={styles.stageCard}>
          <svg
            viewBox="0 0 320 226"
            role="img"
            aria-label={mode === 'melting' ? '海波水浴加热状态演示' : '烧杯水沸腾气泡变化演示'}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            <rect x="0" y="0" width="320" height="226" fill="#FFFDF9" rx="8" />
            <text x="14" y="20" fontSize="12.5" fontWeight="800" fill={stageInfo.color}>
              {mode === 'melting' ? '水浴加热海波状态实景' : '烧杯加热气泡大小对比实景'}
            </text>

            {/* Thermometer on right */}
            <rect x="262" y="34" width="14" height="118" rx="7" fill="#F1F5F9" stroke="#475569" strokeWidth="1.8" />
            <circle cx="269" cy="154" r="10" fill="#DC2626" stroke="#475569" strokeWidth="1.8" />
            <rect
              x="266"
              y={144 - ((temp - (mode === 'melting' ? 20 : 60)) / (mode === 'melting' ? 55 : 50)) * 96}
              width="6"
              height={Math.max(8, ((temp - (mode === 'melting' ? 20 : 60)) / (mode === 'melting' ? 55 : 50)) * 96)}
              rx="3"
              fill="#DC2626"
            />
            <text x="269" y="180" textAnchor="middle" fontSize="13" fontWeight="800" fill="#DC2626">
              {temp.toFixed(1)} ℃
            </text>

            {mode === 'melting' ? (
              <g>
                {/* Outer water bath beaker */}
                <path d="M58 58 L58 164 Q58 172 66 172 L196 172 Q204 172 204 164 L204 58" fill="none" stroke="#334155" strokeWidth="2.8" />
                <rect x="61" y="88" width="140" height="81" rx="4" fill="#BAE6FD" opacity="0.45" />
                <text x="72" y="106" fontSize="10.5" fontWeight="700" fill="#0369A1">
                  水浴
                </text>

                {/* Inner test tube containing Haibo (海波) */}
                <path d="M104 42 L104 148 Q104 162 131 162 Q158 162 158 148 L158 42" fill="#FFFFFF" stroke="#475569" strokeWidth="2.4" />

                {/* Liquid phase layer (grows with meltFraction) */}
                {meltFraction > 0 && (
                  <path
                    d={`M106 ${158 - meltFraction * 58} L156 ${158 - meltFraction * 58} L156 148 Q156 160 131 160 Q106 160 106 148 Z`}
                    fill="#FDE68A"
                    opacity="0.88"
                  />
                )}

                {/* Solid crystal chunks (shrink as meltFraction rises) */}
                {meltFraction < 0.99 && (
                  <g opacity={Math.max(0.25, 1 - meltFraction * 0.75)}>
                    <polygon points="111,154 118,136 128,144 123,156" fill="#D97706" stroke="#92400E" strokeWidth="1.2" />
                    <polygon points="126,156 134,132 145,142 141,156" fill="#B45309" stroke="#78350F" strokeWidth="1.2" />
                    {meltFraction < 0.65 && (
                      <polygon points="140,154 147,138 154,146 151,155" fill="#D97706" stroke="#92400E" strokeWidth="1.2" />
                    )}
                    {meltFraction < 0.3 && (
                      <polygon points="116,136 127,120 138,132 126,141" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
                    )}
                  </g>
                )}

                {/* State banner inside beaker */}
                <rect x="34" y="30" width="204" height="22" rx="6" fill={stageInfo.key === 'coexist' ? '#FEE2E2' : '#EFF6FF'} />
                <text x="136" y="45" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={stageInfo.color}>
                  {stageInfo.key === 'solid'
                    ? '固态海波（温度上升）'
                    : stageInfo.key === 'coexist'
                      ? '固液共存 · 吸热但温度不变'
                      : '全液态海波（温度再升）'}
                </text>
              </g>
            ) : (
              <g>
                {/* Boiling beaker */}
                <path d="M56 54 L56 164 Q56 172 64 172 L202 172 Q210 172 210 164 L210 54" fill="none" stroke="#334155" strokeWidth="2.8" />
                <rect x="59" y="76" width="148" height="93" rx="4" fill="#DBEAFE" opacity="0.72" />

                {/* Surface waves & white mist when boiling */}
                {isBoiling ? (
                  <g>
                    <path d="M60 76 Q78 70 96 76 T132 76 T168 76 T206 76" fill="none" stroke="#0284C7" strokeWidth="2.5" />
                    {/* White mist (liquid tiny droplets) */}
                    <g fill="#E2E8F0" opacity="0.88">
                      <circle cx="96" cy="54" r="9" />
                      <circle cx="112" cy="48" r="11" />
                      <circle cx="132" cy="52" r="10" />
                      <circle cx="152" cy="46" r="11" />
                      <circle cx="168" cy="54" r="8" />
                    </g>
                    <text x="133" y="37" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#475569">
                      上方“白气”= 水蒸气液化小水滴
                    </text>

                    {/* Boiling bubbles: SMALL at bottom -> LARGE at top */}
                    {[92, 134, 174].map((bx, idx) => (
                      <g key={bx}>
                        <circle cx={bx + (idx === 1 ? 0 : -4)} cy="158" r="3.4" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.6" />
                        <circle cx={bx + (idx === 1 ? 3 : 2)} cy="134" r="6.0" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.8" />
                        <circle cx={bx - 2} cy="104" r="9.4" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
                      </g>
                    ))}
                    <rect x="66" y="114" width="134" height="22" rx="6" fill="#FEE2E2" opacity="0.92" />
                    <text x="133" y="129" textAnchor="middle" fontSize="11" fontWeight="800" fill="#DC2626">
                      沸腾时：气泡由小变大 ↑
                    </text>
                  </g>
                ) : (
                  <g>
                    <line x1="60" y1="76" x2="206" y2="76" stroke="#0284C7" strokeWidth="2" />
                    {/* Pre-boiling bubbles: LARGE at bottom -> SMALL at top */}
                    {[94, 134, 174].map((bx, idx) => (
                      <g key={bx}>
                        <circle cx={bx} cy="154" r="8.2" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.8" />
                        <circle cx={bx + (idx === 1 ? -2 : 2)} cy="128" r="5.2" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.6" />
                        <circle cx={bx + 1} cy="102" r="2.6" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.4" />
                      </g>
                    ))}
                    <rect x="66" y="82" width="134" height="22" rx="6" fill="#E0F2FE" opacity="0.94" />
                    <text x="133" y="97" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0369A1">
                      沸腾前：气泡由大变小 ↑
                    </text>
                  </g>
                )}
              </g>
            )}

            {/* Continuous alcohol lamp flame proving continuous heat absorption */}
            <line x1="48" y1="175" x2="218" y2="175" stroke="#475569" strokeWidth="3" strokeDasharray="6,3" />
            <path d="M133 177 C124 189 124 198 133 200 C142 198 142 189 133 177 Z" fill="#F97316" />
            <path d="M133 184 C129 191 129 196 133 198 C137 196 137 191 133 184 Z" fill="#FEF08A" />
            <rect x="116" y="200" width="34" height="14" rx="4" fill="#94A3B8" stroke="#334155" strokeWidth="1.6" />
            <text x="160" y="211" fontSize="10.5" fontWeight="700" fill="#EA580C">
              全程持续吸热
            </text>
          </svg>
        </div>

        {/* Right: Temperature-Time curve */}
        <div style={styles.stageCard}>
          <svg
            viewBox="0 0 320 226"
            role="img"
            aria-label={mode === 'melting' ? '晶体海波熔化温度时间曲线' : '水沸腾温度时间曲线'}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            <rect x="0" y="0" width="320" height="226" fill="#FFFBEB" rx="8" />
            <text x="14" y="20" fontSize="12.5" fontWeight="800" fill="#92400E">
              {mode === 'melting' ? '海波熔化 T-t 曲线（熔点 48 ℃）' : '水沸腾 T-t 曲线（沸点 100 ℃）'}
            </text>

            {/* Horizontal gridlines */}
            {(mode === 'melting' ? [28, 48, 68] : [70, 85, 100]).map((deg) => {
              const gy = mapY(deg);
              const isPlateau = (mode === 'melting' && deg === 48) || (mode === 'boiling' && deg === 100);
              return (
                <g key={deg}>
                  <line
                    x1={ox}
                    y1={gy}
                    x2={ox + plotW}
                    y2={gy}
                    stroke={isPlateau ? '#FCA5A5' : '#FDE68A'}
                    strokeWidth={isPlateau ? '1.8' : '1.1'}
                    strokeDasharray={isPlateau ? '4,3' : undefined}
                  />
                  <text
                    x={ox - 6}
                    y={gy + 4}
                    textAnchor="end"
                    fontSize="10.5"
                    fontWeight={isPlateau ? '800' : '600'}
                    fill={isPlateau ? '#DC2626' : '#64748B'}
                  >
                    {deg}
                  </text>
                </g>
              );
            })}

            {/* Time ticks */}
            {[0, 4, 6, 8, 12].map((sec) => (
              <text key={sec} x={mapX(sec)} y={oy + 15} textAnchor="middle" fontSize="10" fill="#64748B">
                {sec}
              </text>
            ))}

            {/* Axes */}
            <line x1={ox} y1={oy} x2={ox + plotW + 14} y2={oy} stroke="#1E293B" strokeWidth="2.2" />
            <polygon points={`${ox + plotW + 18},${oy} ${ox + plotW + 9},${oy - 4} ${ox + plotW + 9},${oy + 4}`} fill="#1E293B" />
            <line x1={ox} y1={oy} x2={ox} y2={oy - plotH - 12} stroke="#1E293B" strokeWidth="2.2" />
            <polygon points={`${ox},${oy - plotH - 16} ${ox - 4},${oy - plotH - 7} ${ox + 4},${oy - plotH - 7}`} fill="#1E293B" />
            <text x={ox - 12} y={oy - plotH - 5} fontSize="11.5" fontWeight="800" fill="#DC2626">
              T/℃
            </text>
            <text x={ox + plotW - 4} y={oy + 27} fontSize="10.5" fontWeight="700" fill="#1E293B">
              t/min
            </text>

            {/* Full piecewise curve */}
            {mode === 'melting' ? (
              <g>
                {/* AB solid */}
                <line
                  x1={mapX(0)}
                  y1={mapY(28)}
                  x2={mapX(4)}
                  y2={mapY(48)}
                  stroke={stageInfo.key === 'solid' ? '#0369A1' : '#94A3B8'}
                  strokeWidth={stageInfo.key === 'solid' ? '4.5' : '2.8'}
                />
                {/* BC plateau */}
                <line
                  x1={mapX(4)}
                  y1={mapY(48)}
                  x2={mapX(8)}
                  y2={mapY(48)}
                  stroke={stageInfo.key === 'coexist' ? '#DC2626' : '#F87171'}
                  strokeWidth={stageInfo.key === 'coexist' ? '5' : '3'}
                />
                {/* CD liquid */}
                <line
                  x1={mapX(8)}
                  y1={mapY(48)}
                  x2={mapX(12)}
                  y2={mapY(68)}
                  stroke={stageInfo.key === 'liquid' ? '#0F766E' : '#94A3B8'}
                  strokeWidth={stageInfo.key === 'liquid' ? '4.5' : '2.8'}
                />
                <text x={mapX(2)} y={mapY(34) + 14} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0369A1">
                  固态 AB
                </text>
                <text x={mapX(6)} y={mapY(48) - 10} textAnchor="middle" fontSize="11" fontWeight="800" fill="#DC2626">
                  固液共存 BC (48℃)
                </text>
                <text x={mapX(10.2)} y={mapY(62) - 8} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0F766E">
                  液态 CD
                </text>
              </g>
            ) : (
              <g>
                {/* Pre-boiling */}
                <line
                  x1={mapX(0)}
                  y1={mapY(70)}
                  x2={mapX(6)}
                  y2={mapY(100)}
                  stroke={stageInfo.key === 'preboil' ? '#0369A1' : '#94A3B8'}
                  strokeWidth={stageInfo.key === 'preboil' ? '4.5' : '2.8'}
                />
                {/* Boiling plateau */}
                <line
                  x1={mapX(6)}
                  y1={mapY(100)}
                  x2={mapX(12)}
                  y2={mapY(100)}
                  stroke={stageInfo.key === 'boiling' ? '#DC2626' : '#F87171'}
                  strokeWidth={stageInfo.key === 'boiling' ? '5' : '3'}
                />
                <text x={mapX(3)} y={mapY(82) + 16} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0369A1">
                  沸腾前升温
                </text>
                <text x={mapX(9)} y={mapY(100) - 10} textAnchor="middle" fontSize="11" fontWeight="800" fill="#DC2626">
                  沸腾平台 (100℃ 恒温)
                </text>
              </g>
            )}

            {/* Current marker */}
            <line x1={curX} y1={curY} x2={curX} y2={oy} stroke="#334155" strokeWidth="1.4" strokeDasharray="3,3" />
            <circle cx={curX} cy={curY} r="6" fill={stageInfo.color} stroke="#FFFFFF" strokeWidth="2.2" />

            <text x="160" y="216" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
              加热 {heatMin.toFixed(1)} min · 当前温度 {temp.toFixed(1)} ℃
            </text>
          </svg>
        </div>
      </div>

      {/* Slider */}
      <div className="phys-lab-controls" style={styles.controlPanel}>
        <SliderRow
          id="phys-phase-time"
          testId="physics-lab-slider"
          label="拖动加热时间（同步观察状态、气泡与曲线平台）"
          valueText={`${heatMin.toFixed(1)} min · ${temp.toFixed(1)} ℃`}
          min={0}
          max={12}
          step={0.5}
          value={heatMin}
          accent={stageInfo.color}
          hintLeft="0 min（刚开始加热）"
          hintRight="12 min（持续加热）"
          onChange={(v) => {
            setHeatMin(v);
            onInteract();
          }}
        />
        <div style={styles.pillRow}>
          <span
            data-testid="physics-lab-readout"
            style={{
              padding: '4px 12px',
              borderRadius: 999,
              background: '#ffffff',
              border: `1.5px solid ${stageInfo.color}`,
              color: stageInfo.color,
              fontWeight: 800,
              fontSize: '0.88em',
            }}
          >
            {stageInfo.badge}
          </span>
        </div>
      </div>

      {/* Summary */}
      <div data-testid="physics-lab-summary" style={styles.summaryBar(stageInfo.color, mode === 'melting' ? '#fef3c7' : '#e0f2fe')}>
        白话总结：{stageInfo.detail}
      </div>
    </div>
  );
};

/* ==================== Lab 4: Optics (Reflection + Mirror Virtual Image & Refraction) ==================== */

type OpticsMode = 'reflect' | 'refract';

function pointAtAngle(cx: number, cy: number, degFromVertical: number, len: number, dirX: 1 | -1, dirY: 1 | -1) {
  const rad = (degFromVertical * Math.PI) / 180;
  return {
    x: cx + dirX * Math.sin(rad) * len,
    y: cy + dirY * Math.cos(rad) * len,
  };
}

function arrowHeadPoints(x1: number, y1: number, x2: number, y2: number, frac = 0.55): string {
  const mx = x1 + (x2 - x1) * frac;
  const my = y1 + (y2 - y1) * frac;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const size = 9;
  const a1 = angle + Math.PI * 0.82;
  const a2 = angle - Math.PI * 0.82;
  const p1x = mx + Math.cos(a1) * size;
  const p1y = my + Math.sin(a1) * size;
  const p2x = mx + Math.cos(a2) * size;
  const p2y = my + Math.sin(a2) * size;
  return `${mx.toFixed(1)},${my.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`;
}

const OpticsLab: React.FC<{ onInteract: () => void }> = ({ onInteract }) => {
  const [mode, setMode] = useState<OpticsMode>('reflect');
  const [incidentDeg, setIncidentDeg] = useState<number>(40);

  // Snell's Law: n_air = 1.0, n_water = 1.333
  const refractDeg = useMemo(() => {
    const rad = (incidentDeg * Math.PI) / 180;
    const sinR = Math.sin(rad) / 1.333;
    return (Math.asin(Math.min(1, sinR)) * 180) / Math.PI;
  }, [incidentDeg]);

  const mirrorAngleDeg = 90 - incidentDeg;

  // Reflection coordinates
  const rxO = 206;
  const ryO = 224;
  const rayLen = 166;
  const incStart = pointAtAngle(rxO, ryO, incidentDeg, rayLen, -1, -1);
  const refEnd = pointAtAngle(rxO, ryO, incidentDeg, rayLen, 1, -1);

  // Refraction coordinates
  const fxO = 320;
  const fyO = 144;
  const fRayLen = 122;
  const fIncStart = pointAtAngle(fxO, fyO, incidentDeg, fRayLen, -1, -1);
  const fStraightEnd = pointAtAngle(fxO, fyO, incidentDeg, fRayLen, 1, 1);
  const fRefractEnd = pointAtAngle(fxO, fyO, refractDeg, fRayLen, 1, 1);

  // Arc helper around normal
  const arcPath = (cx: number, cy: number, deg: number, r: number, side: 'top-left' | 'top-right' | 'bottom-right') => {
    if (deg <= 1) return '';
    const rad = (deg * Math.PI) / 180;
    if (side === 'top-left') {
      const sx = cx;
      const sy = cy - r;
      const ex = cx - Math.sin(rad) * r;
      const ey = cy - Math.cos(rad) * r;
      return `M ${sx} ${sy} A ${r} ${r} 0 0 0 ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    }
    if (side === 'top-right') {
      const sx = cx;
      const sy = cy - r;
      const ex = cx + Math.sin(rad) * r;
      const ey = cy - Math.cos(rad) * r;
      return `M ${sx} ${sy} A ${r} ${r} 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    }
    const sx = cx;
    const sy = cy + r;
    const ex = cx + Math.sin(rad) * r;
    const ey = cy + Math.cos(rad) * r;
    return `M ${sx} ${sy} A ${r} ${r} 0 0 0 ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  };

  return (
    <div className="phys-lab-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={styles.pillRow}>
        <PillButton
          active={mode === 'reflect'}
          accent="#1d4ed8"
          testId="physics-lab-mode-reflect"
          onClick={() => {
            setMode('reflect');
            onInteract();
          }}
        >
          光的反射（平面镜 + 等大虚像）
        </PillButton>
        <PillButton
          active={mode === 'refract'}
          accent="#0369a1"
          testId="physics-lab-mode-refract"
          onClick={() => {
            setMode('refract');
            onInteract();
          }}
        >
          光的折射（空气 → 水斜射）
        </PillButton>
      </div>

      {/* Ray Diagram SVG */}
      <div className="phys-lab-stage" style={styles.stageCard}>
        {mode === 'reflect' ? (
          <svg
            viewBox="0 0 640 278"
            role="img"
            aria-label="光的反射光路与平面镜等大对称虚像"
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            <rect x="0" y="0" width="640" height="278" fill="#FFFDF9" rx="10" />

            {/* Left panel: Reflection ray diagram */}
            <text x="16" y="22" fontSize="13" fontWeight="800" fill="#1D4ED8">
              光的反射光路（反射角 r = 入射角 i）
            </text>

            {/* Plane mirror horizontal */}
            <line x1="32" y1={ryO} x2="380" y2={ryO} stroke="#1E293B" strokeWidth="3.5" />
            {Array.from({ length: 24 }, (_, idx) => {
              const hx = 40 + idx * 14;
              return (
                <line
                  key={hx}
                  x1={hx}
                  y1={ryO}
                  x2={hx - 8}
                  y2={ryO + 10}
                  stroke="#64748B"
                  strokeWidth="1.5"
                />
              );
            })}
            <text x="206" y={ryO + 25} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#475569">
              平面镜（光线与镜面夹角 = {mirrorAngleDeg}°）
            </text>

            {/* Normal line (dashed) + right angle symbol */}
            <line x1={rxO} y1="36" x2={rxO} y2={ryO} stroke="#475569" strokeWidth="2" strokeDasharray="6,4" />
            <rect x={rxO} y={ryO - 12} width="12" height="12" fill="none" stroke="#475569" strokeWidth="1.5" />
            <text x={rxO + 8} y="46" fontSize="11.5" fontWeight="700" fill="#475569">
              法线 N
            </text>

            {/* Angle arcs */}
            {incidentDeg > 0 && (
              <>
                <path d={arcPath(rxO, ryO, incidentDeg, 46, 'top-left')} fill="none" stroke="#DC2626" strokeWidth="2.4" />
                <path d={arcPath(rxO, ryO, incidentDeg, 46, 'top-right')} fill="none" stroke="#0F766E" strokeWidth="2.4" />
                <text x={rxO - 54} y={ryO - 52} textAnchor="end" fontSize="12" fontWeight="800" fill="#DC2626">
                  i = {incidentDeg}°
                </text>
                <text x={rxO + 54} y={ryO - 52} textAnchor="start" fontSize="12" fontWeight="800" fill="#0F766E">
                  r = {incidentDeg}°
                </text>
              </>
            )}

            {/* Incident ray (red) */}
            <line x1={incStart.x} y1={incStart.y} x2={rxO} y2={ryO} stroke="#DC2626" strokeWidth="3.4" strokeLinecap="round" />
            <polygon points={arrowHeadPoints(incStart.x, incStart.y, rxO, ryO, 0.5)} fill="#DC2626" />
            <text
              x={Math.max(24, incStart.x - 4)}
              y={Math.max(46, incStart.y - 6)}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="800"
              fill="#DC2626"
            >
              入射光线
            </text>

            {/* Reflected ray (emerald) */}
            <line x1={rxO} y1={ryO} x2={refEnd.x} y2={refEnd.y} stroke="#0F766E" strokeWidth="3.4" strokeLinecap="round" />
            <polygon points={arrowHeadPoints(rxO, ryO, refEnd.x, refEnd.y, 0.52)} fill="#0F766E" />
            <text
              x={Math.min(388, refEnd.x + 8)}
              y={Math.max(46, refEnd.y - 6)}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="800"
              fill="#0F766E"
            >
              反射光线
            </text>

            <circle cx={rxO} cy={ryO} r="4.5" fill="#1E293B" />
            {incidentDeg === 0 && (
              <rect x="92" y="102" width="228" height="28" rx="8" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.6" />
            )}
            {incidentDeg === 0 && (
              <text x="206" y="120" textAnchor="middle" fontSize="12" fontWeight="800" fill="#92400E">
                垂直入射：i = r = 0°，原路返回！
              </text>
            )}

            {/* Divider */}
            <line x1="414" y1="24" x2="414" y2="256" stroke="#CBD5E1" strokeWidth="1.8" strokeDasharray="5,5" />

            {/* Right panel: Plane mirror equal-size symmetric virtual image */}
            <text x="527" y="22" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#0F766E">
              平面镜等大对称虚像
            </text>

            {/* Vertical plane mirror */}
            <line x1="527" y1="54" x2="527" y2="224" stroke="#1E293B" strokeWidth="3.2" />
            {Array.from({ length: 12 }, (_, idx) => {
              const hy = 62 + idx * 14;
              return <line key={hy} x1="527" y1={hy} x2="536" y2={hy - 7} stroke="#64748B" strokeWidth="1.4" />;
            })}

            {/* Symmetric distance helper (moves slightly with slider for fun visual cue, always equal!) */}
            {(() => {
              const d = 38 + Math.round((incidentDeg / 75) * 34);
              const objX = 527 - d;
              const imgX = 527 + d;
              return (
                <g>
                  {/* Perpendicular dashed connectors */}
                  <line x1={objX} y1="98" x2={imgX} y2="98" stroke="#64748B" strokeWidth="1.4" strokeDasharray="4,3" />
                  <line x1={objX} y1="184" x2={imgX} y2="184" stroke="#64748B" strokeWidth="1.4" strokeDasharray="4,3" />
                  <rect x="517" y="98" width="10" height="10" fill="none" stroke="#64748B" strokeWidth="1.3" />

                  {/* Real object arrow (solid) */}
                  <line x1={objX} y1="184" x2={objX} y2="102" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" />
                  <polygon points={`${objX},92 ${objX - 7},108 ${objX + 7},108`} fill="#DC2626" />
                  <text x={objX} y="204" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#DC2626">
                    物 A
                  </text>

                  {/* Virtual image arrow (dashed, exact same height & distance!) */}
                  <line x1={imgX} y1="184" x2={imgX} y2="102" stroke="#0F766E" strokeWidth="3.5" strokeDasharray="6,4" />
                  <polygon points={`${imgX},92 ${imgX - 7},108 ${imgX + 7},108`} fill="none" stroke="#0F766E" strokeWidth="2" />
                  <text x={imgX} y="204" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#0F766E">
                    虚像 A'
                  </text>

                  {/* Distance brackets */}
                  <text x={(objX + 527) / 2} y="92" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#475569">
                    u
                  </text>
                  <text x={(imgX + 527) / 2} y="92" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#475569">
                    v = u
                  </text>
                </g>
              );
            })()}
            <text x="527" y="246" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
              像物等大 · 等距 · 连线垂直镜面
            </text>
            <text x="527" y="264" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E">
              走近镜子像真实大小不变！
            </text>
          </svg>
        ) : (
          <svg
            viewBox="0 0 640 278"
            role="img"
            aria-label="光从空气斜射入水的折射光路图"
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            {/* Air region */}
            <rect x="0" y="0" width="640" height={fyO} fill="#F0F9FF" rx="10" />
            {/* Water region */}
            <rect x="0" y={fyO} width="640" height={278 - fyO} fill="#DBEAFE" rx="4" />
            {/* Interface surface */}
            <line x1="18" y1={fyO} x2="622" y2={fyO} stroke="#0284C7" strokeWidth="3" />

            <text x="20" y="24" fontSize="13.5" fontWeight="800" fill="#0369A1">
              空气（光速快 · 角度大）
            </text>
            <text x="20" y="262" fontSize="13.5" fontWeight="800" fill="#1D4ED8">
              水（光速慢 · 折射光线偏向法线 · 角度小）
            </text>

            {/* Normal line spanning air & water */}
            <line x1={fxO} y1="18" x2={fxO} y2="264" stroke="#475569" strokeWidth="2" strokeDasharray="6,4" />
            <rect x={fxO} y={fyO - 12} width="12" height="12" fill="none" stroke="#475569" strokeWidth="1.5" />
            <text x={fxO + 8} y="32" fontSize="11.5" fontWeight="700" fill="#475569">
              法线 N
            </text>

            {/* Straight-through dotted guide line (proves bending toward normal) */}
            {incidentDeg > 0 && (
              <line
                x1={fxO}
                y1={fyO}
                x2={fStraightEnd.x}
                y2={fStraightEnd.y}
                stroke="#94A3B8"
                strokeWidth="2"
                strokeDasharray="4,4"
              />
            )}

            {/* Angle arcs */}
            {incidentDeg > 0 && (
              <>
                <path d={arcPath(fxO, fyO, incidentDeg, 44, 'top-left')} fill="none" stroke="#DC2626" strokeWidth="2.6" />
                <path d={arcPath(fxO, fyO, refractDeg, 48, 'bottom-right')} fill="none" stroke="#1D4ED8" strokeWidth="2.6" />
                <rect x="20" y="42" width="152" height="28" rx="8" fill="#FFFFFF" stroke="#FCA5A5" strokeWidth="1.5" />
                <text x="96" y="60" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#DC2626">
                  空气入射角 i = {incidentDeg}°
                </text>
                <rect x="444" y="206" width="178" height="28" rx="8" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.5" />
                <text x="533" y="224" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#1D4ED8">
                  水中折射角 γ = {refractDeg.toFixed(1)}°
                </text>
              </>
            )}

            {/* Incident ray in air */}
            <line x1={fIncStart.x} y1={fIncStart.y} x2={fxO} y2={fyO} stroke="#DC2626" strokeWidth="3.6" strokeLinecap="round" />
            <polygon points={arrowHeadPoints(fIncStart.x, fIncStart.y, fxO, fyO, 0.5)} fill="#DC2626" />

            {/* Refracted ray in water */}
            <line x1={fxO} y1={fyO} x2={fRefractEnd.x} y2={fRefractEnd.y} stroke="#1D4ED8" strokeWidth="3.6" strokeLinecap="round" />
            <polygon points={arrowHeadPoints(fxO, fyO, fRefractEnd.x, fRefractEnd.y, 0.55)} fill="#1D4ED8" />

            <circle cx={fxO} cy={fyO} r="4.8" fill="#1E293B" />

            {/* Golden rule callout */}
            <rect x="406" y="20" width="216" height="48" rx="10" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.8" />
            <text x="514" y="40" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#0369A1">
              {incidentDeg === 0 ? '垂直入射不拐弯 (0° = 0°)' : '口诀：永远「空气中角大」'}
            </text>
            <text x="514" y="58" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E293B">
              {incidentDeg === 0
                ? '方向不变，但入水后光速变慢'
                : `空气 ${incidentDeg}° > 水中 ${refractDeg.toFixed(1)}°`}
            </text>
          </svg>
        )}
      </div>

      {/* Controls */}
      <div className="phys-lab-controls" style={styles.controlPanel}>
        <SliderRow
          id="phys-optics-angle"
          testId="physics-lab-slider"
          label="拖动入射角 i（光线与法线的夹角，不是与镜面的夹角！）"
          valueText={
            mode === 'reflect'
              ? `i = ${incidentDeg}° · r = ${incidentDeg}°`
              : `空气 i = ${incidentDeg}° · 水中 γ = ${refractDeg.toFixed(1)}°`
          }
          min={0}
          max={75}
          step={1}
          value={incidentDeg}
          accent={mode === 'reflect' ? '#1d4ed8' : '#0369a1'}
          hintLeft="0°（垂直入射）"
          hintRight="75°（大角度斜射）"
          onChange={(v) => {
            setIncidentDeg(v);
            onInteract();
          }}
        />
        <div style={styles.pillRow}>
          <span style={{ fontSize: '0.84em', fontWeight: 700, color: 'var(--ink-sub, #475569)' }}>
            常用考角：
          </span>
          {[0, 30, 45, 60].map((deg) => (
            <PillButton
              key={deg}
              active={incidentDeg === deg}
              accent="#1d4ed8"
              onClick={() => {
                setIncidentDeg(deg);
                onInteract();
              }}
            >
              {deg === 0 ? '0° 垂直入射' : `${deg}°`}
            </PillButton>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div data-testid="physics-lab-summary" style={styles.summaryBar('#1d4ed8', '#dbeafe')}>
        {mode === 'reflect'
          ? `白话总结：先立虚线作法线，角找法线不找镜（光线与镜面夹角 ${mirrorAngleDeg}° 时，入射角为 ${incidentDeg}°）；反射角永远等于入射角（先入射后反射），平面镜永远成正立、等大、对称的虚像。`
          : incidentDeg === 0
            ? '白话总结：光垂直射向水面（i = 0°）时，传播方向不偏折（γ = 0°），但光在水中传播速度会变慢。'
            : `白话总结：无论空气入水还是水入空气，记住一句话秒杀作图——「空气中角大」！当前空气中入射角 ${incidentDeg}° > 水中折射角 ${refractDeg.toFixed(1)}°，光线偏向法线。`}
      </div>
    </div>
  );
};

/* ==================== Lab 5: Convex Lens (5-Zone Real-time Ray Tracer, f = 10 cm) ==================== */

const LENS_F = 10;

interface LensZoneInfo {
  zoneKey: 'gt2f' | 'eq2f' | 'f_2f' | 'eqf' | 'ltf';
  rangeText: string;
  vText: string;
  nature: string;
  application: string;
  color: string;
  virtualRealTag: string;
  sizeTag: string;
  dynamicTag: string;
}

const LensLab: React.FC<{ onInteract: () => void }> = ({ onInteract }) => {
  const [u, setU] = useState<number>(26);

  const info: LensZoneInfo = useMemo(() => {
    if (u > 2 * LENS_F) {
      const v = (u * LENS_F) / (u - LENS_F);
      return {
        zoneKey: 'gt2f',
        rangeText: 'u > 2f',
        vText: `v = ${v.toFixed(1)} cm（f < v < 2f）`,
        nature: '倒立、缩小的实像',
        application: '照相机 / 手机镜头',
        color: '#0f766e',
        virtualRealTag: '实像（u > f）',
        sizeTag: '缩小（u > 2f）',
        dynamicTag: '实像：物近像远像变大',
      };
    }
    if (u === 2 * LENS_F) {
      return {
        zoneKey: 'eq2f',
        rangeText: 'u = 2f',
        vText: 'v = 20.0 cm（v = 2f）',
        nature: '倒立、等大的实像',
        application: '测凸透镜焦距（f = u/2）',
        color: '#1d4ed8',
        virtualRealTag: '实像（u > f）',
        sizeTag: '大小分界点（u = 2f 等大）',
        dynamicTag: '实像：物近像远像变大',
      };
    }
    if (u > LENS_F) {
      const v = (u * LENS_F) / (u - LENS_F);
      return {
        zoneKey: 'f_2f',
        rangeText: 'f < u < 2f',
        vText: `v = ${v.toFixed(1)} cm（v > 2f）`,
        nature: '倒立、放大的实像',
        application: '投影仪 / 幻灯机',
        color: '#7c3aed',
        virtualRealTag: '实像（u > f）',
        sizeTag: '放大（u < 2f）',
        dynamicTag: '实像：物近像远像变大',
      };
    }
    if (u === LENS_F) {
      return {
        zoneKey: 'eqf',
        rangeText: 'u = f',
        vText: 'v = ∞（光线平行射出）',
        nature: '不成像（获取平行光）',
        application: '探照灯 / 手电筒聚光',
        color: '#dc2626',
        virtualRealTag: '虚实分界点（u = f 不成像）',
        sizeTag: '不成像',
        dynamicTag: '折射光线严格平行',
      };
    }
    const vAbs = (u * LENS_F) / (LENS_F - u);
    return {
      zoneKey: 'ltf',
      rangeText: 'u < f',
      vText: `同侧虚像 |v| = ${vAbs.toFixed(1)} cm`,
      nature: '正立、放大的虚像',
      application: '放大镜',
      color: '#b45309',
      virtualRealTag: '虚像（u < f，光屏不接）',
      sizeTag: '放大（u < 2f）',
      dynamicTag: '虚像相反：物近像近像变小',
    };
  }, [u]);

  // SVG Ray-Tracing Geometry (viewBox 640 x 272)
  const cx = 320;
  const axisY = 144;
  const scale = 7.4; // 1 cm = 7.4 px (36 cm -> 266.4 px -> x = 53.6)
  const objH = 38;
  const objX = cx - u * scale;
  const objTipY = axisY - objH;
  const leftFX = cx - LENS_F * scale;
  const left2FX = cx - 2 * LENS_F * scale;
  const rightFX = cx + LENS_F * scale;
  const right2FX = cx + 2 * LENS_F * scale;

  const signedV = u === LENS_F ? null : (u * LENS_F) / (u - LENS_F);
  const imgX = signedV !== null ? cx + signedV * scale : null;
  const imgTipY = signedV !== null ? axisY + (objH * signedV) / u : null;

  // Ray 1 (Parallel to axis -> hits lens at (cx, objTipY) -> refracts through right F (rightFX, axisY))
  const ray1Slope = (axisY - objTipY) / (rightFX - cx); // = objH / (f * scale)
  const ray1RightX = 626;
  const ray1RightY = objTipY + ray1Slope * (ray1RightX - cx);
  // Backward extension of Ray 1 for virtual image (u < f)
  const ray1BackX = 14;
  const ray1BackY = objTipY + ray1Slope * (ray1BackX - cx);

  // Ray 2 (Through optical center O (cx, axisY) -> straight line)
  const ray2Slope = (axisY - objTipY) / (cx - objX);
  const ray2RightX = 626;
  const ray2RightY = axisY + ray2Slope * (ray2RightX - cx);
  const ray2BackX = 14;
  const ray2BackY = axisY + ray2Slope * (ray2BackX - cx);

  // Ray 3 (Through left focus F -> hits lens at y3 -> exits horizontally)
  // Valid for u !== f; clamp visual rendering gracefully if lens intersection is far off-screen
  const ray3LensY =
    u === LENS_F
      ? null
      : u > LENS_F
        ? axisY + (objH * LENS_F) / (u - LENS_F)
        : axisY - (objH * LENS_F) / (LENS_F - u);
  const showRay3 = ray3LensY !== null && Math.abs(ray3LensY - axisY) <= 108;

  const isImgVisible =
    imgX !== null &&
    imgTipY !== null &&
    imgX >= 22 &&
    imgX <= 618 &&
    imgTipY >= 16 &&
    imgTipY <= 258;

  return (
    <div className="phys-lab-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Ray Diagram Stage */}
      <div className="phys-lab-stage" style={styles.stageCard}>
        <svg
          viewBox="0 0 640 272"
          role="img"
          aria-label="凸透镜成像五区间三条特殊光线实时图"
          style={{ width: '100%', height: 'auto', display: 'block' }}
        >
          <defs>
            <clipPath id="phys-lens-stage-clip">
              <rect x="12" y="14" width="616" height="244" rx="8" />
            </clipPath>
          </defs>

          <rect x="0" y="0" width="640" height="272" fill="#FFFDF9" rx="10" />

          {/* Subtle zone bands on left side */}
          <rect x="14" y="24" width={left2FX - 14} height="224" fill="#F0FDFA" opacity="0.55" />
          <rect x={left2FX} y="24" width={leftFX - left2FX} height="224" fill="#F5F3FF" opacity="0.55" />
          <rect x={leftFX} y="24" width={cx - leftFX} height="224" fill="#FFFBEB" opacity="0.7" />

          {/* Principal axis */}
          <line x1="14" y1={axisY} x2="626" y2={axisY} stroke="#475569" strokeWidth="1.8" strokeDasharray="6,4" />

          {/* 2F and F markers on both sides */}
          {[
            { x: left2FX, label: '2F (20cm)' },
            { x: leftFX, label: 'F (10cm)' },
            { x: rightFX, label: 'F' },
            { x: right2FX, label: '2F' },
          ].map((pt) => (
            <g key={pt.label}>
              <line x1={pt.x} y1={axisY - 6} x2={pt.x} y2={axisY + 6} stroke="#334155" strokeWidth="2" />
              <circle cx={pt.x} cy={axisY} r="3.4" fill="#7C3AED" />
              <text x={pt.x} y={axisY + 21} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#475569">
                {pt.label}
              </text>
            </g>
          ))}

          {/* Convex Lens body at x = cx */}
          <path
            d={`M ${cx} 36 Q ${cx + 16} ${axisY} ${cx} 252 Q ${cx - 16} ${axisY} ${cx} 36 Z`}
            fill="#E0F2FE"
            stroke="#0284C7"
            strokeWidth="2.4"
            opacity="0.88"
          />
          <line x1={cx} y1="36" x2={cx} y2="252" stroke="#0284C7" strokeWidth="1.2" strokeDasharray="3,3" />
          <circle cx={cx} cy={axisY} r="3.2" fill="#0369A1" />
          <text x={cx + 12} y={axisY + 15} fontSize="10.5" fontWeight="800" fill="#0369A1">
            O
          </text>

          {/* Clipped 3 Special Rays + Image */}
          <g clipPath="url(#phys-lens-stage-clip)">
            {/* Ray 1: Parallel -> Right F (Coral Red) */}
            <line x1={objX} y1={objTipY} x2={cx} y2={objTipY} stroke="#DC2626" strokeWidth="2.4" />
            <polygon points={arrowHeadPoints(objX, objTipY, cx, objTipY, 0.52)} fill="#DC2626" />
            <line x1={cx} y1={objTipY} x2={ray1RightX} y2={ray1RightY} stroke="#DC2626" strokeWidth="2.4" />
            <polygon points={arrowHeadPoints(cx, objTipY, rightFX, axisY, 0.65)} fill="#DC2626" />

            {/* Ray 2: Through O straight (Emerald) */}
            <line x1={objX} y1={objTipY} x2={ray2RightX} y2={ray2RightY} stroke="#0F766E" strokeWidth="2.4" />
            <polygon points={arrowHeadPoints(objX, objTipY, cx, axisY, 0.55)} fill="#0F766E" />

            {/* Ray 3: Through F -> Parallel (Blue) */}
            {showRay3 && ray3LensY !== null && (
              <g>
                {u > LENS_F ? (
                  <line x1={objX} y1={objTipY} x2={cx} y2={ray3LensY} stroke="#2563EB" strokeWidth="2.2" />
                ) : (
                  <>
                    <line x1={leftFX} y1={axisY} x2={objX} y2={objTipY} stroke="#2563EB" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.6" />
                    <line x1={objX} y1={objTipY} x2={cx} y2={ray3LensY} stroke="#2563EB" strokeWidth="2.2" />
                  </>
                )}
                <line x1={cx} y1={ray3LensY} x2={626} y2={ray3LensY} stroke="#2563EB" strokeWidth="2.2" />
                <polygon points={arrowHeadPoints(cx, ray3LensY, cx + 120, ray3LensY, 0.65)} fill="#2563EB" />
              </g>
            )}

            {/* Backward dashed extensions for Virtual Image (u < f) */}
            {u < LENS_F && (
              <g strokeDasharray="5,4" opacity="0.82">
                <line x1={cx} y1={objTipY} x2={ray1BackX} y2={ray1BackY} stroke="#DC2626" strokeWidth="1.9" />
                <line x1={objX} y1={objTipY} x2={ray2BackX} y2={ray2BackY} stroke="#0F766E" strokeWidth="1.9" />
                {showRay3 && ray3LensY !== null && (
                  <line x1={cx} y1={ray3LensY} x2={14} y2={ray3LensY} stroke="#2563EB" strokeWidth="1.9" />
                )}
              </g>
            )}

            {/* Object Candle (solid amber/orange) */}
            <g>
              <rect x={objX - 4} y={axisY - objH + 12} width="8" height={objH - 12} rx="2" fill="#F59E0B" stroke="#92400E" strokeWidth="1.4" />
              <path
                d={`M ${objX} ${objTipY} C ${objX - 5} ${objTipY + 7} ${objX - 4} ${objTipY + 13} ${objX} ${objTipY + 14} C ${objX + 4} ${objTipY + 13} ${objX + 5} ${objTipY + 7} ${objX} ${objTipY} Z`}
                fill="#DC2626"
              />
              <text x={objX} y={axisY + 35} textAnchor="middle" fontSize="11" fontWeight="800" fill="#B45309">
                蜡烛 (u={u}cm)
              </text>
            </g>

            {/* Resulting Image */}
            {isImgVisible && imgX !== null && imgTipY !== null && signedV !== null && (
              <g>
                {signedV > 0 ? (
                  <>
                    {/* Real inverted image */}
                    <line x1={imgX} y1={axisY} x2={imgX} y2={imgTipY} stroke="#7C3AED" strokeWidth="4.2" strokeLinecap="round" />
                    <polygon
                      points={`${imgX},${imgTipY} ${imgX - 6},${imgTipY - 11} ${imgX + 6},${imgTipY - 11}`}
                      fill="#7C3AED"
                    />
                    <text
                      x={Math.min(585, Math.max(350, imgX))}
                      y={Math.min(252, imgTipY + 15)}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill="#7C3AED"
                    >
                      实像 (v={signedV.toFixed(1)}cm)
                    </text>
                  </>
                ) : (
                  <>
                    {/* Virtual upright image (dashed) */}
                    <line
                      x1={imgX}
                      y1={axisY}
                      x2={imgX}
                      y2={imgTipY}
                      stroke="#B45309"
                      strokeWidth="3.8"
                      strokeDasharray="6,4"
                    />
                    <polygon
                      points={`${imgX},${imgTipY} ${imgX - 6},${imgTipY + 11} ${imgX + 6},${imgTipY + 11}`}
                      fill="none"
                      stroke="#B45309"
                      strokeWidth="2.2"
                    />
                    <text
                      x={Math.max(54, imgX)}
                      y={Math.max(30, imgTipY - 6)}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill="#B45309"
                    >
                      正立放大虚像
                    </text>
                  </>
                )}
              </g>
            )}
          </g>

          {/* Off-stage indicator when |v| is very large near F */}
          {!isImgVisible && u !== LENS_F && signedV !== null && (
            <g>
              <rect
                x={signedV > 0 ? 412 : 20}
                y="26"
                width="206"
                height="26"
                rx="8"
                fill="#EDE9FE"
                stroke="#7C3AED"
                strokeWidth="1.5"
              />
              <text
                x={signedV > 0 ? 515 : 123}
                y="43"
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="800"
                fill="#5B21B6"
              >
                {signedV > 0
                  ? `实像远在右侧 v = ${signedV.toFixed(1)} cm →`
                  : `← 虚像远在左侧 |v| = ${Math.abs(signedV).toFixed(1)} cm`}
              </text>
            </g>
          )}

          {u === LENS_F && (
            <g>
              <rect x="380" y="26" width="234" height="28" rx="8" fill="#FEE2E2" stroke="#DC2626" strokeWidth="1.6" />
              <text x="497" y="44" textAnchor="middle" fontSize="12" fontWeight="800" fill="#DC2626">
                u = f：折射光线严格平行，不成像！
              </text>
            </g>
          )}

          {/* Legend top-left */}
          <text x="18" y="18" fontSize="10.5" fontWeight="700" fill="#475569">
            红线:平过焦 · 绿线:过光心 · 蓝线:焦变平
          </text>
        </svg>
      </div>

      {/* Live readout cards */}
      <div data-testid="physics-lab-readout" style={styles.readoutGrid}>
        <div style={styles.readoutCell}>
          <span style={styles.readoutLabel}>当前区间（f = 10 cm）</span>
          <span style={{ ...styles.readoutValue, color: info.color }}>{info.rangeText}（u = {u} cm）</span>
        </div>
        <div style={styles.readoutCell}>
          <span style={styles.readoutLabel}>像距 v</span>
          <span style={styles.readoutValue}>{info.vText}</span>
        </div>
        <div style={styles.readoutCell}>
          <span style={styles.readoutLabel}>像的性质</span>
          <span style={{ ...styles.readoutValue, color: info.color }}>{info.nature}</span>
        </div>
        <div style={styles.readoutCell}>
          <span style={styles.readoutLabel}>生活应用</span>
          <span style={styles.readoutValue}>{info.application}</span>
        </div>
      </div>

      {/* Dynamic Mnemonic Highlighter */}
      <div style={styles.pillRow}>
        {[
          { title: '一倍焦距分虚实', status: info.virtualRealTag, hot: u === LENS_F || u < LENS_F },
          { title: '二倍焦距分大小', status: info.sizeTag, hot: u === 2 * LENS_F },
          { title: '物近像远像变大', status: info.dynamicTag, hot: u > LENS_F },
        ].map((item) => (
          <div
            key={item.title}
            style={{
              flex: '1 1 170px',
              padding: '8px 12px',
              borderRadius: 10,
              border: `1.5px solid ${item.hot ? info.color : 'var(--border-soft, #e3ddd0)'}`,
              background: item.hot ? '#faf5ff' : 'var(--bg-card, #ffffff)',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <span style={{ fontSize: '0.88em', fontWeight: 800, color: item.hot ? info.color : 'var(--ink-main, #1e293b)' }}>
              {item.title}
            </span>
            <span style={{ fontSize: '0.78em', fontWeight: 600, color: 'var(--ink-sub, #475569)' }}>
              {item.status}
            </span>
          </div>
        ))}
      </div>

      {/* Slider & 5-Zone Quick Jump Buttons */}
      <div className="phys-lab-controls" style={styles.controlPanel}>
        <SliderRow
          id="phys-lens-u"
          testId="physics-lab-slider"
          label="拖动蜡烛物距 u（向右拉靠近透镜，扫过 2f 与 f 两大分界线）"
          valueText={`u = ${u} cm（${info.rangeText}）`}
          min={4}
          max={36}
          step={1}
          value={u}
          accent={info.color}
          hintLeft="4 cm（焦距内 · 放大镜）"
          hintRight="36 cm（二倍焦距外 · 照相机）"
          onChange={(v) => {
            setU(v);
            onInteract();
          }}
        />
        <div style={styles.pillRow}>
          <span style={{ fontSize: '0.84em', fontWeight: 700, color: 'var(--ink-sub, #475569)' }}>
            五区间直达：
          </span>
          {[
            { label: 'u > 2f 照相机', val: 28, active: info.zoneKey === 'gt2f' },
            { label: 'u = 2f 等大', val: 20, active: info.zoneKey === 'eq2f' },
            { label: 'f < u < 2f 投影仪', val: 15, active: info.zoneKey === 'f_2f' },
            { label: 'u = f 不成像', val: 10, active: info.zoneKey === 'eqf' },
            { label: 'u < f 放大镜', val: 6, active: info.zoneKey === 'ltf' },
          ].map((btn) => (
            <PillButton
              key={btn.label}
              active={btn.active}
              accent={info.color}
              onClick={() => {
                setU(btn.val);
                onInteract();
              }}
            >
              {btn.label}
            </PillButton>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div data-testid="physics-lab-summary" style={styles.summaryBar(info.color, '#ede9fe')}>
        口诀联动：「一倍焦距分虚实，二倍焦距分大小，物近像远像变大」。当前 u = {u} cm（{info.rangeText}），成「{info.nature}」，对应「{info.application}」。
      </div>
    </div>
  );
};

/* ==================== Lab 6: Density (Balance + Cylinder + m-V Slopes) ==================== */

type MaterialId = 'wood' | 'water' | 'aluminum' | 'iron';

interface MaterialSpec {
  id: MaterialId;
  name: string;
  density: number; // g/cm³
  color: string;
  fill: string;
  note: string;
}

const MATERIALS: Record<MaterialId, MaterialSpec> = {
  wood: {
    id: 'wood',
    name: '木块',
    density: 0.6,
    color: '#d97706',
    fill: '#fde68a',
    note: '密度小于水，测体积需用细针压入水下',
  },
  water: {
    id: 'water',
    name: '水',
    density: 1.0,
    color: '#0284c7',
    fill: '#bae6fd',
    note: '必背标准值：1.0 g/cm³ = 1.0 × 10³ kg/m³',
  },
  aluminum: {
    id: 'aluminum',
    name: '铝块',
    density: 2.7,
    color: '#7c3aed',
    fill: '#ddd6fe',
    note: '常见轻金属，常用于航空与日常器皿',
  },
  iron: {
    id: 'iron',
    name: '铁块',
    density: 7.9,
    color: '#dc2626',
    fill: '#fecaca',
    note: '四者中密度最大，m-V 直线最陡、最靠近 m 轴',
  },
};

const MATERIAL_ORDER: MaterialId[] = ['wood', 'water', 'aluminum', 'iron'];

const DensityLab: React.FC<{ onInteract: () => void }> = ({ onInteract }) => {
  const [matId, setMatId] = useState<MaterialId>('aluminum');
  const [volume, setVolume] = useState<number>(20);

  const mat = MATERIALS[matId];
  const mass = Number((mat.density * volume).toFixed(1));
  const kgM3 = Math.round(mat.density * 1000);

  // Cylinder geometry: 0..100 mL mapped to height 130px (y: 180 down to 50)
  const baseWater = matId === 'water' ? 0 : 40;
  const totalLevel = baseWater + volume;
  const cylBottom = 180;
  const cylHeight = 130;
  const levelY = cylBottom - (totalLevel / 100) * cylHeight;
  const baseWaterY = cylBottom - (baseWater / 100) * cylHeight;

  // m-V Graph geometry (viewBox 320 x 226, m in [0, 200] g, V in [0, 50] cm³)
  const ox = 46;
  const oy = 182;
  const plotW = 242;
  const plotH = 140;
  const maxM = 200;
  const maxV = 50;
  const mapVX = (v: number) => ox + (v / maxV) * plotW;
  const mapMY = (m: number) => oy - (m / maxM) * plotH;

  const dotOnChart = mass <= maxM;
  const dotX = mapVX(volume);
  const dotY = mapMY(mass);

  return (
    <div className="phys-lab-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Material buttons */}
      <div style={styles.pillRow}>
        <span style={{ fontSize: '0.86em', fontWeight: 700, color: 'var(--ink-sub, #475569)' }}>
          选择材质：
        </span>
        {MATERIAL_ORDER.map((id) => {
          const spec = MATERIALS[id];
          return (
            <PillButton
              key={id}
              active={matId === id}
              accent={spec.color}
              testId={`physics-lab-material-${id}`}
              onClick={() => {
                setMatId(id);
                onInteract();
              }}
            >
              {spec.name}（{spec.density.toFixed(1)} g/cm³）
            </PillButton>
          );
        })}
      </div>

      {/* Dual panels: Left = Virtual Cylinder + Balance, Right = 4-Material m-V Slope Graph */}
      <div className="phys-lab-grid-2" style={styles.twoColGrid}>
        {/* Left: Cylinder + Balance */}
        <div style={styles.stageCard}>
          <svg
            viewBox="0 0 320 226"
            role="img"
            aria-label="虚拟量筒排水读数与托盘天平质量称量"
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            <rect x="0" y="0" width="320" height="226" fill="#FFFDF9" rx="8" />
            <text x="14" y="20" fontSize="12.5" fontWeight="800" fill="#0F766E">
              量筒测体积 V（左）与天平测质量 m（右）
            </text>

            {/* Graduated cylinder (x: 34..84) */}
            <rect x="34" y="46" width="52" height="136" rx="4" fill="#F8FAFC" stroke="#334155" strokeWidth="2.2" />
            <rect x="26" y="182" width="68" height="8" rx="3" fill="#475569" />

            {/* Liquid fill */}
            <rect
              x="36"
              y={levelY}
              width="48"
              height={Math.max(2, cylBottom - levelY)}
              fill="#93C5FD"
              opacity="0.72"
            />
            {/* Concave meniscus highlight */}
            <path d={`M 36 ${levelY} Q 60 ${levelY + 4} 84 ${levelY}`} fill="none" stroke="#0284C7" strokeWidth="2.2" />

            {/* Submerged solid block inside cylinder when not water */}
            {matId !== 'water' && (
              <g>
                <rect
                  x="47"
                  y={cylBottom - Math.max(14, (volume / 50) * 44) - 4}
                  width="26"
                  height={Math.max(14, (volume / 50) * 44)}
                  rx="3"
                  fill={mat.fill}
                  stroke={mat.color}
                  strokeWidth="2"
                />
                {matId === 'wood' && (
                  <line
                    x1="60"
                    y1="42"
                    x2="60"
                    y2={cylBottom - Math.max(14, (volume / 50) * 44) - 4}
                    stroke="#475569"
                    strokeWidth="1.5"
                    strokeDasharray="3,2"
                  />
                )}
                {/* V1 baseline dashed line */}
                <line x1="34" y1={baseWaterY} x2="86" y2={baseWaterY} stroke="#DC2626" strokeWidth="1.4" strokeDasharray="3,2" />
              </g>
            )}

            {/* Cylinder scale ticks */}
            {[20, 40, 60, 80, 100].map((ml) => {
              const ty = cylBottom - (ml / 100) * cylHeight;
              return (
                <g key={ml}>
                  <line x1="76" y1={ty} x2="86" y2={ty} stroke="#334155" strokeWidth="1.4" />
                  <text x="90" y={ty + 3.5} fontSize="9.5" fontWeight="700" fill="#64748B">
                    {ml}
                  </text>
                </g>
              );
            })}
            <text x="60" y="204" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0369A1">
              {matId === 'water' ? `V = ${volume} mL` : `V = ${totalLevel}-${baseWater} = ${volume} cm³`}
            </text>
            <text x="60" y="218" textAnchor="middle" fontSize="9.5" fill="#64748B">
              平视凹液面底部
            </text>

            {/* Virtual Pan Balance (right half: center x = 222) */}
            <g transform="translate(132, 46)">
              {/* Pillar & base */}
              <rect x="44" y="128" width="92" height="10" rx="4" fill="#475569" />
              <rect x="85" y="54" width="10" height="76" rx="3" fill="#64748B" />
              {/* Center dial & balanced needle */}
              <path d="M 78 62 Q 90 50 102 62 Z" fill="#F1F5F9" stroke="#334155" strokeWidth="1.4" />
              <line x1="90" y1="62" x2="90" y2="53" stroke="#0F766E" strokeWidth="2.2" />
              {/* Horizontal beam (balanced!) */}
              <line x1="20" y1="54" x2="160" y2="54" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="90" cy="54" r="4" fill="#1E293B" />

              {/* Left pan: Object */}
              <line x1="34" y1="54" x2="22" y2="92" stroke="#64748B" strokeWidth="1.4" />
              <line x1="34" y1="54" x2="46" y2="92" stroke="#64748B" strokeWidth="1.4" />
              <rect x="14" y="92" width="40" height="6" rx="3" fill="#334155" />
              {/* Material block scaled with volume */}
              {(() => {
                const sz = 16 + Math.round((volume / 50) * 18);
                return (
                  <rect
                    x={34 - sz / 2}
                    y={92 - sz}
                    width={sz}
                    height={sz}
                    rx="3"
                    fill={mat.fill}
                    stroke={mat.color}
                    strokeWidth="2.2"
                  />
                );
              })()}
              <text x="34" y="112" textAnchor="middle" fontSize="10" fontWeight="700" fill={mat.color}>
                左物:{mat.name}
              </text>

              {/* Right pan: Brass weights */}
              <line x1="146" y1="54" x2="134" y2="92" stroke="#64748B" strokeWidth="1.4" />
              <line x1="146" y1="54" x2="158" y2="92" stroke="#64748B" strokeWidth="1.4" />
              <rect x="126" y="92" width="40" height="6" rx="3" fill="#334155" />
              {/* Stacked weights proportional to mass */}
              <rect x="135" y={92 - Math.min(34, 10 + Math.round(mass / 14))} width="22" height={Math.min(34, 10 + Math.round(mass / 14))} rx="3" fill="#F59E0B" stroke="#92400E" strokeWidth="1.8" />
              <rect x="142" y={92 - Math.min(34, 10 + Math.round(mass / 14)) - 5} width="8" height="5" rx="1.5" fill="#B45309" />
              <text x="146" y="112" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400E">
                右码:{mass} g
              </text>

              {/* Digital balance summary */}
              <rect x="18" y="144" width="144" height="24" rx="6" fill="#F0FDFA" stroke="#5EEAD4" strokeWidth="1.4" />
              <text x="90" y="160" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#0F766E">
                m = {mass} g · 天平平衡
              </text>
            </g>
          </svg>
        </div>

        {/* Right: 4-Material m-V Slope Graph */}
        <div style={styles.stageCard}>
          <svg
            viewBox="0 0 320 226"
            role="img"
            aria-label="四种材质质量体积 m-V 直线斜率对比图"
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            <rect x="0" y="0" width="320" height="226" fill="#F8FAFC" rx="8" />
            <text x="14" y="20" fontSize="12.5" fontWeight="800" fill="#1E293B">
              m-V 斜率对比（越靠近 m 轴密度越大）
            </text>

            {/* Gridlines */}
            {[50, 100, 150, 200].map((gm) => {
              const gy = mapMY(gm);
              return (
                <g key={gm}>
                  <line x1={ox} y1={gy} x2={ox + plotW} y2={gy} stroke="#E2E8F0" strokeWidth="1.1" />
                  <text x={ox - 6} y={gy + 3.5} textAnchor="end" fontSize="10" fill="#64748B">
                    {gm}
                  </text>
                </g>
              );
            })}
            {[10, 20, 30, 40, 50].map((gv) => {
              const gx = mapVX(gv);
              return (
                <g key={gv}>
                  <line x1={gx} y1={oy - plotH} x2={gx} y2={oy} stroke="#E2E8F0" strokeWidth="1.1" />
                  <text x={gx} y={oy + 14} textAnchor="middle" fontSize="10" fill="#64748B">
                    {gv}
                  </text>
                </g>
              );
            })}

            {/* Axes */}
            <line x1={ox} y1={oy} x2={ox + plotW + 14} y2={oy} stroke="#1E293B" strokeWidth="2.2" />
            <polygon points={`${ox + plotW + 18},${oy} ${ox + plotW + 9},${oy - 4} ${ox + plotW + 9},${oy + 4}`} fill="#1E293B" />
            <line x1={ox} y1={oy} x2={ox} y2={oy - plotH - 12} stroke="#1E293B" strokeWidth="2.2" />
            <polygon points={`${ox},${oy - plotH - 16} ${ox - 4},${oy - plotH - 7} ${ox + 4},${oy - plotH - 7}`} fill="#1E293B" />
            <text x={ox - 12} y={oy - plotH - 5} fontSize="11.5" fontWeight="800" fill="#DC2626">
              m/g
            </text>
            <text x={ox + plotW - 10} y={oy + 27} fontSize="10.5" fontWeight="700" fill="#1E293B">
              V/cm³
            </text>

            {/* All 4 material slope lines */}
            {MATERIAL_ORDER.map((id) => {
              const spec = MATERIALS[id];
              const isSelected = id === matId;
              const endV = Math.min(maxV, maxM / spec.density);
              const endM = endV * spec.density;
              const x2 = mapVX(endV);
              const y2 = mapMY(endM);

              // Carefully separated label offsets so 4 labels never overlap
              const labelX = id === 'iron' ? x2 - 12 : x2 - 2;
              const labelY =
                id === 'iron'
                  ? y2 + 12
                  : id === 'aluminum'
                    ? y2 - 6
                    : id === 'water'
                      ? y2 - 5
                      : y2 + 11;
              const anchor = 'end';

              return (
                <g key={id}>
                  <line
                    x1={ox}
                    y1={oy}
                    x2={x2}
                    y2={y2}
                    stroke={spec.color}
                    strokeWidth={isSelected ? '3.8' : '1.9'}
                    opacity={isSelected ? 1 : 0.45}
                    strokeLinecap="round"
                  />
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor={anchor}
                    fontSize={isSelected ? '11.5' : '10'}
                    fontWeight={isSelected ? '800' : '600'}
                    fill={spec.color}
                  >
                    {spec.name} {spec.density.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Current operating point */}
            {dotOnChart ? (
              <g>
                <line x1={dotX} y1={dotY} x2={dotX} y2={oy} stroke={mat.color} strokeWidth="1.4" strokeDasharray="3,3" />
                <line x1={ox} y1={dotY} x2={dotX} y2={dotY} stroke={mat.color} strokeWidth="1.4" strokeDasharray="3,3" />
                <circle cx={dotX} cy={dotY} r="5.5" fill={mat.color} stroke="#FFFFFF" strokeWidth="2" />
              </g>
            ) : (
              <g>
                <rect x="176" y="42" width="134" height="24" rx="6" fill="#FEE2E2" stroke="#DC2626" strokeWidth="1.4" />
                <text x="243" y="58" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#DC2626">
                  ↑ ({volume} cm³, {mass} g) 极陡!
                </text>
              </g>
            )}

            <text x="160" y="218" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
              比值 ρ = m / V = {mass} ÷ {volume} = {mat.density.toFixed(1)} g/cm³（恒定）
            </text>
          </svg>
        </div>
      </div>

      {/* Live ratio & conversion readout */}
      <div data-testid="physics-lab-readout" style={styles.readoutGrid}>
        <div style={styles.readoutCell}>
          <span style={styles.readoutLabel}>体积 V（量筒）</span>
          <span style={styles.readoutValue}>{volume} cm³</span>
        </div>
        <div style={styles.readoutCell}>
          <span style={styles.readoutLabel}>质量 m（天平）</span>
          <span style={styles.readoutValue}>{mass} g</span>
        </div>
        <div style={styles.readoutCell}>
          <span style={styles.readoutLabel}>实算密度 ρ = m / V</span>
          <span style={{ ...styles.readoutValue, color: mat.color }}>{mat.density.toFixed(1)} g/cm³</span>
        </div>
        <div style={styles.readoutCell}>
          <span style={styles.readoutLabel}>换算国际单位 (×1000)</span>
          <span style={styles.readoutValue}>{kgM3} kg/m³</span>
        </div>
      </div>

      {/* Slider */}
      <div className="phys-lab-controls" style={styles.controlPanel}>
        <SliderRow
          id="phys-density-v"
          testId="physics-lab-slider"
          label={`拖动${mat.name}体积 V（观察质量同步成正比变化，但密度 ρ 纹丝不动）`}
          valueText={`V = ${volume} cm³ → m = ${mass} g`}
          min={10}
          max={50}
          step={1}
          value={volume}
          accent={mat.color}
          hintLeft="10 cm³"
          hintRight="50 cm³"
          onChange={(v) => {
            setVolume(v);
            onInteract();
          }}
        />
      </div>

      {/* Summary */}
      <div data-testid="physics-lab-summary" style={styles.summaryBar(mat.color, '#ccfbf1')}>
        白话总结：密度是材料的“身份证号”，改变体积时质量成正比变化，比值 ρ = m / V 恒等于 {mat.density.toFixed(1)} g/cm³（{mat.note}）；m-V 图中直线越陡、越靠近 m 轴，密度越大！
      </div>
    </div>
  );
};

/* ==================== Main Exported Component ==================== */

export const PhysicsMicroLab: React.FC<PhysicsMicroLabProps> = ({ labId, onInteracted }) => {
  const hasInteractedRef = useRef<boolean>(false);

  useEffect(() => {
    hasInteractedRef.current = false;
  }, [labId]);

  const handleFirstInteract = useCallback(() => {
    if (!hasInteractedRef.current) {
      hasInteractedRef.current = true;
      onInteracted?.();
    }
  }, [onInteracted]);

  const meta = LAB_META[labId];

  const renderLab = () => {
    switch (labId) {
      case 'motion':
        return <MotionLab onInteract={handleFirstInteract} />;
      case 'sound':
        return <SoundLab onInteract={handleFirstInteract} />;
      case 'phase':
        return <PhaseLab onInteract={handleFirstInteract} />;
      case 'optics':
        return <OpticsLab onInteract={handleFirstInteract} />;
      case 'lens':
        return <LensLab onInteract={handleFirstInteract} />;
      case 'density':
        return <DensityLab onInteract={handleFirstInteract} />;
    }
  };

  return (
    <section
      className={`phys-lab-card phys-lab-${labId}`}
      data-testid="physics-micro-lab"
      data-lab-id={labId}
      aria-label={meta.title}
      style={styles.shell}
    >
      <header className="phys-lab-header" style={styles.header}>
        <div>
          <span className="phys-lab-badge" style={styles.badge(meta.accent, meta.accentSoft)}>
            <LabIconBadge accent={meta.accent} />
            <span>{meta.chapterBadge} · 离线互动微实验</span>
          </span>
          <h4 className="phys-lab-title" style={styles.title}>
            {meta.title}
          </h4>
          <p className="phys-lab-subtitle" style={styles.subtitle}>
            {meta.subtitle}
          </p>
        </div>
      </header>
      {renderLab()}
    </section>
  );
};
