import type { QuestSubjectTab } from '../../core/types';
import type { AppIconName } from '../../data/iconManifest';

export interface ScenicShapePath {
  kind: 'path';
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  opacity?: number;
}

export interface ScenicShapeCircle {
  kind: 'circle';
  cx: number;
  cy: number;
  r: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}

export interface ScenicShapeEllipse {
  kind: 'ellipse';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  transform?: string;
}

export interface ScenicShapeRect {
  kind: 'rect';
  x: number;
  y: number;
  width: number;
  height: number;
  rx?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}

export interface ScenicShapePolygon {
  kind: 'polygon';
  points: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}

export interface ScenicShapeLine {
  kind: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stroke: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  opacity?: number;
}

export type ScenicShape =
  | ScenicShapePath
  | ScenicShapeCircle
  | ScenicShapeEllipse
  | ScenicShapeRect
  | ScenicShapePolygon
  | ScenicShapeLine;

export interface FairytaleMapTheme {
  subject: QuestSubjectTab;
  shortLabel: string;
  icon: AppIconName;
  realmName: string;
  realmTagline: string;
  accent: string;
  accentDeep: string;
  accentSoft: string;
  accentBorder: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  skyGradient: string;
  farHillColor: string;
  midHillColor: string;
  nearHillColor: string;
  riverColor: string;
  riverHighlight: string;
  pathBaseStroke: string;
  pathBaseEdge: string;
  pathLitStart: string;
  pathLitEnd: string;
  pathGlow: string;
  nodeActiveGlow: string;
  landmarkPrimary: string;
  landmarkSecondary: string;
  landmarkAccent: string;
  chapterTints: readonly string[];
  bannerBg: string;
  bannerBorder: string;
  bannerInk: string;
}

export const FAIRYTALE_MAP_THEMES: Record<QuestSubjectTab, FairytaleMapTheme> = {
  bio: {
    subject: 'bio',
    shortLabel: '生物',
    icon: 'subj-bio',
    realmName: '翡翠生命森林',
    realmTagline: '林间树冠、蘑菇小屋与潺潺生命溪流',
    accent: '#0F766E',
    accentDeep: '#115E59',
    accentSoft: '#ECFEFF',
    accentBorder: '#99F6E4',
    skyTop: '#E6FAF5',
    skyMid: '#F1FDF8',
    skyBottom: '#DCF5E7',
    skyGradient: 'linear-gradient(180deg, #E2F8F3 0%, #F2FCF7 52%, #D7F2E2 100%)',
    farHillColor: '#BBEAD8',
    midHillColor: '#99DFC4',
    nearHillColor: '#7BD3B2',
    riverColor: '#5EEAD4',
    riverHighlight: '#CCFBF1',
    pathBaseStroke: '#C6DFD4',
    pathBaseEdge: '#A3C8B9',
    pathLitStart: '#10B981',
    pathLitEnd: '#0D9488',
    pathGlow: 'rgba(16, 185, 129, 0.34)',
    nodeActiveGlow: 'rgba(15, 118, 110, 0.28)',
    landmarkPrimary: '#4FA98B',
    landmarkSecondary: '#34896E',
    landmarkAccent: '#F59E0B',
    chapterTints: [
      'rgba(16, 185, 129, 0.14)',
      'rgba(20, 184, 166, 0.14)',
      'rgba(52, 211, 153, 0.15)',
      'rgba(132, 204, 22, 0.12)',
      'rgba(5, 150, 105, 0.14)',
    ],
    bannerBg: 'rgba(240, 253, 250, 0.92)',
    bannerBorder: '#5EEAD4',
    bannerInk: '#115E59',
  },
  geo: {
    subject: 'geo',
    shortLabel: '地理',
    icon: 'subj-geo',
    realmName: '云端山河航路',
    realmTagline: '雪峰灯塔与浮云轻舟交织的万里山河',
    accent: '#0284C7',
    accentDeep: '#0369A1',
    accentSoft: '#F0F9FF',
    accentBorder: '#BAE6FD',
    skyTop: '#DFF2FE',
    skyMid: '#EEF8FF',
    skyBottom: '#D6ECFD',
    skyGradient: 'linear-gradient(180deg, #D9F0FF 0%, #EEF8FF 52%, #CDE8FC 100%)',
    farHillColor: '#B7DCF8',
    midHillColor: '#91C8F3',
    nearHillColor: '#75B8EC',
    riverColor: '#38BDF8',
    riverHighlight: '#E0F2FE',
    pathBaseStroke: '#BFD8EC',
    pathBaseEdge: '#97BDD9',
    pathLitStart: '#0EA5E9',
    pathLitEnd: '#2563EB',
    pathGlow: 'rgba(14, 165, 233, 0.34)',
    nodeActiveGlow: 'rgba(2, 132, 199, 0.28)',
    landmarkPrimary: '#4B8CC4',
    landmarkSecondary: '#2E6DA4',
    landmarkAccent: '#FBBF24',
    chapterTints: [
      'rgba(14, 165, 233, 0.14)',
      'rgba(56, 189, 248, 0.15)',
      'rgba(37, 99, 235, 0.11)',
      'rgba(6, 182, 212, 0.14)',
      'rgba(2, 132, 199, 0.13)',
      'rgba(15, 118, 110, 0.12)',
    ],
    bannerBg: 'rgba(240, 249, 255, 0.92)',
    bannerBorder: '#7DD3FC',
    bannerInk: '#075985',
  },
  history: {
    subject: 'history',
    shortLabel: '历史',
    icon: 'subj-history',
    realmName: '时光古卷长城',
    realmTagline: '城楼烽火、青史古卷与绵延时光驿道',
    accent: '#9A3412',
    accentDeep: '#7C2D12',
    accentSoft: '#FFF7ED',
    accentBorder: '#FED7AA',
    skyTop: '#FDF1E1',
    skyMid: '#FFF8EE',
    skyBottom: '#F6E2C6',
    skyGradient: 'linear-gradient(180deg, #FCECD7 0%, #FFF7EB 52%, #F3DCBC 100%)',
    farHillColor: '#EBD0AE',
    midHillColor: '#DFBA8E',
    nearHillColor: '#CFA272',
    riverColor: '#F59E0B',
    riverHighlight: '#FEF3C7',
    pathBaseStroke: '#DFC7AB',
    pathBaseEdge: '#C2A382',
    pathLitStart: '#EA580C',
    pathLitEnd: '#B45309',
    pathGlow: 'rgba(234, 88, 12, 0.32)',
    nodeActiveGlow: 'rgba(154, 52, 18, 0.28)',
    landmarkPrimary: '#A87049',
    landmarkSecondary: '#865232',
    landmarkAccent: '#DC2626',
    chapterTints: [
      'rgba(234, 88, 12, 0.12)',
      'rgba(217, 119, 6, 0.13)',
      'rgba(180, 83, 9, 0.12)',
      'rgba(190, 18, 60, 0.10)',
      'rgba(245, 158, 11, 0.14)',
      'rgba(154, 52, 18, 0.11)',
      'rgba(161, 98, 7, 0.12)',
      'rgba(185, 28, 28, 0.10)',
    ],
    bannerBg: 'rgba(255, 247, 237, 0.93)',
    bannerBorder: '#FDBA74',
    bannerInk: '#7C2D12',
  },
  physics: {
    subject: 'physics',
    shortLabel: '物理',
    icon: 'subj-physics',
    realmName: '蓝星机关工坊',
    realmTagline: '精密齿轮、天文穹顶与璀璨星轨实验场',
    accent: '#1E40AF',
    accentDeep: '#1E3A8A',
    accentSoft: '#EFF6FF',
    accentBorder: '#BFDBFE',
    skyTop: '#E2ECFF',
    skyMid: '#EEF4FF',
    skyBottom: '#D6E4FF',
    skyGradient: 'linear-gradient(180deg, #DDE9FF 0%, #EFF5FF 52%, #CEDFFE 100%)',
    farHillColor: '#BCCFF8',
    midHillColor: '#9AB8F1',
    nearHillColor: '#7C9FE8',
    riverColor: '#3B82F6',
    riverHighlight: '#DBEAFE',
    pathBaseStroke: '#C1D1EE',
    pathBaseEdge: '#9CB2DC',
    pathLitStart: '#2563EB',
    pathLitEnd: '#06B6D4',
    pathGlow: 'rgba(37, 99, 235, 0.34)',
    nodeActiveGlow: 'rgba(30, 64, 175, 0.28)',
    landmarkPrimary: '#4F6DB5',
    landmarkSecondary: '#354F91',
    landmarkAccent: '#0EA5E9',
    chapterTints: [
      'rgba(37, 99, 235, 0.13)',
      'rgba(14, 165, 233, 0.13)',
      'rgba(6, 182, 212, 0.13)',
      'rgba(79, 70, 229, 0.12)',
      'rgba(59, 130, 246, 0.14)',
      'rgba(13, 148, 136, 0.12)',
    ],
    bannerBg: 'rgba(239, 246, 255, 0.93)',
    bannerBorder: '#93C5FD',
    bannerInk: '#1E3A8A',
  },
  english: {
    subject: 'english',
    shortLabel: '英语',
    icon: 'subj-english',
    realmName: '星语热气球小镇',
    realmTagline: '彩虹天际、尖顶钟楼与乘风起航的热气球',
    accent: '#7C3AED',
    accentDeep: '#5B21B6',
    accentSoft: '#F5F3FF',
    accentBorder: '#DDD6FE',
    skyTop: '#EFE8FF',
    skyMid: '#FAF5FF',
    skyBottom: '#E7DBFE',
    skyGradient: 'linear-gradient(180deg, #ECE4FF 0%, #FBF6FF 52%, #E1D4FD 100%)',
    farHillColor: '#D6C4FA',
    midHillColor: '#C1A7F5',
    nearHillColor: '#AB8AEF',
    riverColor: '#A78BFA',
    riverHighlight: '#EDE9FE',
    pathBaseStroke: '#D2C5EA',
    pathBaseEdge: '#B4A1D7',
    pathLitStart: '#8B5CF6',
    pathLitEnd: '#EC4899',
    pathGlow: 'rgba(139, 92, 246, 0.34)',
    nodeActiveGlow: 'rgba(124, 58, 237, 0.28)',
    landmarkPrimary: '#7E5BC2',
    landmarkSecondary: '#5F3FA1',
    landmarkAccent: '#F472B6',
    chapterTints: [
      'rgba(139, 92, 246, 0.13)',
      'rgba(236, 72, 153, 0.11)',
      'rgba(168, 85, 247, 0.13)',
      'rgba(99, 102, 241, 0.12)',
      'rgba(192, 132, 252, 0.14)',
    ],
    bannerBg: 'rgba(245, 243, 255, 0.93)',
    bannerBorder: '#C4B5FD',
    bannerInk: '#5B21B6',
  },
  chinese: {
    subject: 'chinese',
    shortLabel: '语文',
    icon: 'subj-chinese',
    realmName: '墨韵丹青诗亭',
    realmTagline: '青绿远山、修竹摇影与飞檐流韵诗亭',
    accent: '#D97706',
    accentDeep: '#92400E',
    accentSoft: '#FFFBEB',
    accentBorder: '#FDE68A',
    skyTop: '#F7F3E3',
    skyMid: '#FCF9EE',
    skyBottom: '#E6EFE4',
    skyGradient: 'linear-gradient(180deg, #F6F0DC 0%, #FBF8ED 50%, #DDEAE0 100%)',
    farHillColor: '#BCD7C6',
    midHillColor: '#9AC3AE',
    nearHillColor: '#7EB09A',
    riverColor: '#34D399',
    riverHighlight: '#ECFDF5',
    pathBaseStroke: '#D5D4C1',
    pathBaseEdge: '#B6B49D',
    pathLitStart: '#D97706',
    pathLitEnd: '#0D9488',
    pathGlow: 'rgba(217, 119, 6, 0.32)',
    nodeActiveGlow: 'rgba(217, 119, 6, 0.28)',
    landmarkPrimary: '#5B8A76',
    landmarkSecondary: '#3E6B58',
    landmarkAccent: '#D97706',
    chapterTints: [
      'rgba(217, 119, 6, 0.12)',
      'rgba(16, 185, 129, 0.12)',
      'rgba(245, 158, 11, 0.13)',
      'rgba(20, 184, 166, 0.12)',
      'rgba(234, 88, 12, 0.11)',
    ],
    bannerBg: 'rgba(255, 251, 235, 0.93)',
    bannerBorder: '#FCD34D',
    bannerInk: '#92400E',
  },
  math: {
    subject: 'math',
    shortLabel: '数学',
    icon: 'subj-math',
    realmName: '几何星海城堡',
    realmTagline: '水晶棱柱、黄金星环与尖塔星海城堡',
    accent: '#1D4ED8',
    accentDeep: '#1E3A8A',
    accentSoft: '#EEF2FF',
    accentBorder: '#C7D2FE',
    skyTop: '#E4EAFF',
    skyMid: '#F1F4FF',
    skyBottom: '#DAE3FE',
    skyGradient: 'linear-gradient(180deg, #DFE7FF 0%, #F2F5FF 52%, #D4DFFE 100%)',
    farHillColor: '#C2CEFA',
    midHillColor: '#A1B4F5',
    nearHillColor: '#849CEB',
    riverColor: '#6366F1',
    riverHighlight: '#E0E7FF',
    pathBaseStroke: '#C5CEEC',
    pathBaseEdge: '#A1AFDB',
    pathLitStart: '#2563EB',
    pathLitEnd: '#7C3AED',
    pathGlow: 'rgba(79, 70, 229, 0.34)',
    nodeActiveGlow: 'rgba(29, 78, 216, 0.28)',
    landmarkPrimary: '#5A6DC4',
    landmarkSecondary: '#3E4EA3',
    landmarkAccent: '#F59E0B',
    chapterTints: [
      'rgba(37, 99, 235, 0.13)',
      'rgba(79, 70, 229, 0.13)',
      'rgba(99, 102, 241, 0.13)',
      'rgba(124, 58, 237, 0.12)',
      'rgba(29, 78, 216, 0.13)',
    ],
    bannerBg: 'rgba(238, 242, 255, 0.93)',
    bannerBorder: '#A5B4FC',
    bannerInk: '#1E3A8A',
  },
};

export const ORDERED_SUBJECT_THEMES: readonly FairytaleMapTheme[] = [
  FAIRYTALE_MAP_THEMES.bio,
  FAIRYTALE_MAP_THEMES.geo,
  FAIRYTALE_MAP_THEMES.history,
  FAIRYTALE_MAP_THEMES.physics,
  FAIRYTALE_MAP_THEMES.english,
  FAIRYTALE_MAP_THEMES.chinese,
  FAIRYTALE_MAP_THEMES.math,
];

export function getFairytaleMapTheme(subject: QuestSubjectTab): FairytaleMapTheme {
  return FAIRYTALE_MAP_THEMES[subject];
}

function buildWaveHillPath(
  width: number,
  height: number,
  baseY: number,
  amp: number,
  period: number,
  phase: number
): string {
  const step = Math.max(90, Math.round(period / 2));
  const parts: string[] = [`M 0 ${height}`, `L 0 ${Math.round(baseY)}`];
  let x = 0;
  let toggle = 0;
  while (x < width + step) {
    const nextX = x + step;
    const ctrlX = x + step * 0.5;
    const waveSign = toggle % 2 === 0 ? -1 : 1;
    const ctrlY = Math.round(baseY + waveSign * amp * Math.cos(phase + toggle * 0.45));
    const endY = Math.round(baseY + (toggle % 3 === 0 ? -amp * 0.18 : amp * 0.14));
    parts.push(`Q ${Math.round(ctrlX)} ${ctrlY}, ${Math.round(nextX)} ${endY}`);
    x = nextX;
    toggle += 1;
  }
  parts.push(`L ${Math.round(width + step)} ${height}`, 'Z');
  return parts.join(' ');
}

function buildRiverRibbonPath(width: number, baseY: number): string {
  const step = 220;
  const parts: string[] = [`M -40 ${Math.round(baseY)}`];
  let x = -40;
  let idx = 0;
  while (x < width + step) {
    const nextX = x + step;
    const midX = x + step / 2;
    const dy = idx % 2 === 0 ? -14 : 14;
    parts.push(`Q ${Math.round(midX)} ${Math.round(baseY + dy)}, ${Math.round(nextX)} ${Math.round(baseY)}`);
    x = nextX;
    idx += 1;
  }
  return parts.join(' ');
}

function buildGearPath(cx: number, cy: number, outerR: number, innerR: number, teeth: number): string {
  const pts: string[] = [];
  const totalSteps = teeth * 4;
  for (let i = 0; i < totalSteps; i++) {
    const angle = (i / totalSteps) * Math.PI * 2;
    const r = i % 4 === 0 || i % 4 === 1 ? outerR : innerR;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  pts.push('Z');
  return pts.join(' ');
}

function buildSubjectLandmarks(
  subject: QuestSubjectTab,
  theme: FairytaleMapTheme,
  width: number,
  height: number
): ScenicShape[] {
  const shapes: ScenicShape[] = [];
  const horizonY = Math.round(height * 0.56);
  const stride = 420;
  const count = Math.max(3, Math.ceil(width / stride) + 1);

  for (let i = 0; i < count; i++) {
    const ox = 110 + i * stride;
    const variant = i % 3;

    switch (subject) {
      case 'bio': {
        // Tree canopies + fairytale mushroom cottage + stream glints
        const tx = ox;
        const ty = horizonY + 18;
        shapes.push(
          { kind: 'rect', x: tx - 6, y: ty - 34, width: 12, height: 38, rx: 4, fill: theme.landmarkSecondary, opacity: 0.45 },
          { kind: 'circle', cx: tx, cy: ty - 50, r: 28, fill: theme.landmarkPrimary, opacity: 0.42 },
          { kind: 'circle', cx: tx - 20, cy: ty - 36, r: 20, fill: theme.landmarkPrimary, opacity: 0.36 },
          { kind: 'circle', cx: tx + 21, cy: ty - 34, r: 19, fill: theme.landmarkSecondary, opacity: 0.35 }
        );
        // Mushroom house
        const mx = ox + 175;
        const my = horizonY + 46;
        shapes.push(
          { kind: 'rect', x: mx - 14, y: my - 26, width: 28, height: 28, rx: 6, fill: '#FEF3C7', opacity: 0.72 },
          { kind: 'path', d: `M ${mx - 28} ${my - 22} Q ${mx} ${my - 60}, ${mx + 28} ${my - 22} Z`, fill: theme.landmarkAccent, opacity: 0.48 },
          { kind: 'circle', cx: mx - 10, cy: my - 34, r: 4, fill: '#FFFFFF', opacity: 0.75 },
          { kind: 'circle', cx: mx + 8, cy: my - 37, r: 3.5, fill: '#FFFFFF', opacity: 0.75 },
          { kind: 'rect', x: mx - 5, y: my - 13, width: 10, height: 15, rx: 5, fill: theme.landmarkSecondary, opacity: 0.55 }
        );
        // Firefly glow dot
        shapes.push({
          kind: 'circle',
          cx: ox + 290,
          cy: 64 + variant * 18,
          r: 4.5,
          fill: '#FDE68A',
          opacity: 0.75,
        });
        break;
      }

      case 'geo': {
        // Snow-capped peaks + lighthouse + floating cloud ship
        const px = ox + 10;
        const py = horizonY + 24;
        shapes.push(
          { kind: 'polygon', points: `${px - 56},${py} ${px},${py - 84} ${px + 56},${py}`, fill: theme.landmarkPrimary, opacity: 0.34 },
          { kind: 'polygon', points: `${px - 17},${py - 58} ${px},${py - 84} ${px + 18},${py - 56} ${px + 5},${py - 63} ${px - 6},${py - 55}`, fill: '#FFFFFF', opacity: 0.78 }
        );
        // Lighthouse
        const lx = ox + 190;
        const ly = horizonY + 34;
        shapes.push(
          { kind: 'polygon', points: `${lx - 11},${ly} ${lx - 6},${ly - 54} ${lx + 6},${ly - 54} ${lx + 11},${ly}`, fill: theme.landmarkSecondary, opacity: 0.42 },
          { kind: 'rect', x: lx - 8, y: ly - 63, width: 16, height: 10, rx: 3, fill: theme.landmarkAccent, opacity: 0.65 },
          { kind: 'polygon', points: `${lx + 8},${ly - 58} ${lx + 72},${ly - 76} ${lx + 72},${ly - 42}`, fill: '#FDE68A', opacity: 0.25 }
        );
        // Cloud ship in upper sky
        const cx = ox + 290;
        const cy = 62 + variant * 14;
        shapes.push(
          { kind: 'path', d: `M ${cx - 22} ${cy} Q ${cx} ${cy + 14}, ${cx + 22} ${cy} Z`, fill: theme.landmarkSecondary, opacity: 0.42 },
          { kind: 'path', d: `M ${cx - 2} ${cy - 2} L ${cx - 2} ${cy - 26} Q ${cx + 16} ${cy - 15}, ${cx - 2} ${cy - 4} Z`, fill: '#FFFFFF', opacity: 0.8 },
          { kind: 'ellipse', cx: cx - 10, cy: cy + 7, rx: 22, ry: 8, fill: '#FFFFFF', opacity: 0.68 },
          { kind: 'ellipse', cx: cx + 14, cy: cy + 8, rx: 18, ry: 7, fill: '#FFFFFF', opacity: 0.64 }
        );
        break;
      }

      case 'history': {
        // Great Wall watchtower + ramparts + ancient scroll silhouette
        const wx = ox;
        const wy = horizonY + 26;
        shapes.push(
          { kind: 'path', d: `M ${wx - 68} ${wy + 4} Q ${wx - 20} ${wy - 16}, ${wx + 74} ${wy - 2} L ${wx + 74} ${wy + 16} L ${wx - 68} ${wy + 16} Z`, fill: theme.landmarkPrimary, opacity: 0.34 },
          { kind: 'rect', x: wx - 22, y: wy - 44, width: 44, height: 44, rx: 3, fill: theme.landmarkSecondary, opacity: 0.4 },
          { kind: 'rect', x: wx - 25, y: wy - 51, width: 10, height: 8, rx: 1, fill: theme.landmarkSecondary, opacity: 0.46 },
          { kind: 'rect', x: wx - 5, y: wy - 51, width: 10, height: 8, rx: 1, fill: theme.landmarkSecondary, opacity: 0.46 },
          { kind: 'rect', x: wx + 15, y: wy - 51, width: 10, height: 8, rx: 1, fill: theme.landmarkSecondary, opacity: 0.46 },
          { kind: 'rect', x: wx - 6, y: wy - 20, width: 12, height: 20, rx: 6, fill: '#FEF3C7', opacity: 0.55 }
        );
        // Floating parchment scroll motif + ancient post-road lantern milepost
        const sx = ox + 215;
        const sy = 64 + variant * 14;
        shapes.push(
          { kind: 'rect', x: sx - 32, y: sy - 11, width: 64, height: 22, rx: 4, fill: '#FEF3C7', stroke: theme.landmarkPrimary, strokeWidth: 1.5, opacity: 0.58 },
          { kind: 'rect', x: sx - 36, y: sy - 15, width: 7, height: 30, rx: 3, fill: theme.landmarkSecondary, opacity: 0.52 },
          { kind: 'rect', x: sx + 29, y: sy - 15, width: 7, height: 30, rx: 3, fill: theme.landmarkSecondary, opacity: 0.52 },
          { kind: 'line', x1: sx - 18, y1: sy - 3, x2: sx + 18, y2: sy - 3, stroke: theme.landmarkPrimary, strokeWidth: 1.4, opacity: 0.45 },
          { kind: 'line', x1: sx - 14, y1: sy + 4, x2: sx + 14, y2: sy + 4, stroke: theme.landmarkPrimary, strokeWidth: 1.4, opacity: 0.45 },
          // Post-road lantern milepost along the trail horizon
          { kind: 'rect', x: ox + 306, y: horizonY + 10, width: 6, height: 26, rx: 2, fill: theme.landmarkSecondary, opacity: 0.44 },
          { kind: 'circle', cx: ox + 309, cy: horizonY + 8, r: 6, fill: '#F59E0B', opacity: 0.52 }
        );
        break;
      }

      case 'physics': {
        // Interlocking gears + astronomical observatory dome + star orbit
        const gx = ox + 12;
        const gy = horizonY + 12;
        shapes.push(
          { kind: 'path', d: buildGearPath(gx, gy - 26, 26, 20, 8), fill: theme.landmarkPrimary, opacity: 0.34 },
          { kind: 'circle', cx: gx, cy: gy - 26, r: 9, fill: theme.skyMid, opacity: 0.8 },
          { kind: 'path', d: buildGearPath(gx + 34, gy - 8, 16, 12, 6), fill: theme.landmarkSecondary, opacity: 0.32 },
          { kind: 'circle', cx: gx + 34, cy: gy - 8, r: 5, fill: theme.skyMid, opacity: 0.8 }
        );
        // Observatory dome
        const dx = ox + 195;
        const dy = horizonY + 30;
        shapes.push(
          { kind: 'path', d: `M ${dx - 32} ${dy} A 32 32 0 0 1 ${dx + 32} ${dy} Z`, fill: theme.landmarkPrimary, opacity: 0.38 },
          { kind: 'rect', x: dx - 36, y: dy, width: 72, height: 14, rx: 4, fill: theme.landmarkSecondary, opacity: 0.4 },
          { kind: 'line', x1: dx + 8, y1: dy - 22, x2: dx + 34, y2: dy - 42, stroke: theme.landmarkSecondary, strokeWidth: 4, opacity: 0.45 }
        );
        // Star orbit ellipse in upper sky
        const ex = ox + 290;
        const ey = 66 + variant * 12;
        shapes.push(
          {
            kind: 'ellipse',
            cx: ex,
            cy: ey,
            rx: 42,
            ry: 13,
            fill: 'none',
            stroke: theme.landmarkAccent,
            strokeWidth: 1.6,
            opacity: 0.42,
            transform: `rotate(-14 ${ex} ${ey})`,
          },
          { kind: 'circle', cx: ex, cy: ey, r: 6, fill: theme.landmarkAccent, opacity: 0.45 },
          { kind: 'circle', cx: ex + 34, cy: ey - 8, r: 3.5, fill: '#F59E0B', opacity: 0.72 }
        );
        break;
      }

      case 'english': {
        // Hot air balloon + clock tower + pastel rainbow arc
        const bx = ox + 14;
        const by = 68 + variant * 16;
        shapes.push(
          { kind: 'circle', cx: bx, cy: by, r: 22, fill: theme.landmarkAccent, opacity: 0.42 },
          { kind: 'ellipse', cx: bx, cy: by, rx: 10, ry: 22, fill: '#FFFFFF', opacity: 0.35 },
          { kind: 'line', x1: bx - 7, y1: by + 20, x2: bx - 5, y2: by + 31, stroke: theme.landmarkSecondary, strokeWidth: 1.4, opacity: 0.5 },
          { kind: 'line', x1: bx + 7, y1: by + 20, x2: bx + 5, y2: by + 31, stroke: theme.landmarkSecondary, strokeWidth: 1.4, opacity: 0.5 },
          { kind: 'rect', x: bx - 7, y: by + 31, width: 14, height: 10, rx: 3, fill: theme.landmarkSecondary, opacity: 0.5 }
        );
        // Pointed clock tower silhouette
        const tx = ox + 185;
        const ty = horizonY + 34;
        shapes.push(
          { kind: 'rect', x: tx - 14, y: ty - 56, width: 28, height: 56, rx: 3, fill: theme.landmarkPrimary, opacity: 0.38 },
          { kind: 'polygon', points: `${tx - 18},${ty - 56} ${tx},${ty - 86} ${tx + 18},${ty - 56}`, fill: theme.landmarkSecondary, opacity: 0.45 },
          { kind: 'circle', cx: tx, cy: ty - 38, r: 7, fill: '#FFFFFF', opacity: 0.78 }
        );
        // Soft pastel rainbow arc
        const rx = ox + 285;
        const ry = horizonY + 18;
        shapes.push(
          { kind: 'path', d: `M ${rx - 52} ${ry} A 52 52 0 0 1 ${rx + 52} ${ry}`, fill: 'none', stroke: '#F472B6', strokeWidth: 5, opacity: 0.24 },
          { kind: 'path', d: `M ${rx - 44} ${ry} A 44 44 0 0 1 ${rx + 44} ${ry}`, fill: 'none', stroke: '#FBBF24', strokeWidth: 5, opacity: 0.24 },
          { kind: 'path', d: `M ${rx - 36} ${ry} A 36 36 0 0 1 ${rx + 36} ${ry}`, fill: 'none', stroke: '#60A5FA', strokeWidth: 5, opacity: 0.24 }
        );
        break;
      }

      case 'chinese': {
        // Traditional poetry pavilion (flying eaves) + bamboo silhouettes + ink cloud
        const px = ox + 16;
        const py = horizonY + 26;
        shapes.push(
          { kind: 'rect', x: px - 24, y: py - 6, width: 48, height: 8, rx: 2, fill: theme.landmarkSecondary, opacity: 0.42 },
          { kind: 'rect', x: px - 17, y: py - 30, width: 4, height: 24, fill: theme.landmarkSecondary, opacity: 0.46 },
          { kind: 'rect', x: px + 13, y: py - 30, width: 4, height: 24, fill: theme.landmarkSecondary, opacity: 0.46 },
          { kind: 'path', d: `M ${px - 34} ${py - 28} Q ${px} ${py - 44}, ${px + 34} ${py - 28} Q ${px} ${py - 32}, ${px - 34} ${py - 28} Z`, fill: theme.landmarkPrimary, opacity: 0.52 },
          { kind: 'path', d: `M ${px - 22} ${py - 40} Q ${px} ${py - 56}, ${px + 22} ${py - 40} Z`, fill: theme.landmarkAccent, opacity: 0.45 }
        );
        // Bamboo stalks & leaves
        const bx = ox + 188;
        const by = horizonY + 42;
        shapes.push(
          { kind: 'line', x1: bx, y1: by, x2: bx - 4, y2: by - 66, stroke: theme.landmarkSecondary, strokeWidth: 3.2, opacity: 0.45 },
          { kind: 'line', x1: bx + 14, y1: by, x2: bx + 18, y2: by - 54, stroke: theme.landmarkPrimary, strokeWidth: 2.8, opacity: 0.42 },
          { kind: 'ellipse', cx: bx - 14, cy: by - 46, rx: 11, ry: 3.5, fill: theme.landmarkPrimary, opacity: 0.44, transform: `rotate(-24 ${bx - 14} ${by - 46})` },
          { kind: 'ellipse', cx: bx + 8, cy: by - 58, rx: 10, ry: 3.2, fill: theme.landmarkPrimary, opacity: 0.44, transform: `rotate(20 ${bx + 8} ${by - 58})` },
          { kind: 'ellipse', cx: bx + 28, cy: by - 38, rx: 10, ry: 3.2, fill: theme.landmarkSecondary, opacity: 0.4, transform: `rotate(-18 ${bx + 28} ${by - 38})` }
        );
        // Ink cloud scroll
        const cx = ox + 295;
        const cy = 66 + variant * 14;
        shapes.push(
          { kind: 'ellipse', cx, cy, rx: 28, ry: 8, fill: '#FFFFFF', opacity: 0.72 },
          { kind: 'ellipse', cx: cx + 18, cy: cy - 4, rx: 18, ry: 6, fill: '#FFFFFF', opacity: 0.65 }
        );
        break;
      }

      case 'math': {
        // Crystal prisms + star ring + spired fairytale castle
        const px = ox + 12;
        const py = horizonY + 26;
        shapes.push(
          { kind: 'polygon', points: `${px},${py - 64} ${px + 20},${py - 20} ${px},${py + 4} ${px - 20},${py - 20}`, fill: theme.landmarkPrimary, opacity: 0.36 },
          { kind: 'polygon', points: `${px},${py - 64} ${px + 20},${py - 20} ${px},${py - 16}`, fill: '#FFFFFF', opacity: 0.32 },
          { kind: 'polygon', points: `${px + 26},${py - 36} ${px + 38},${py - 10} ${px + 26},${py + 6} ${px + 14},${py - 10}`, fill: theme.landmarkAccent, opacity: 0.34 }
        );
        // Fairytale spired castle
        const cx = ox + 195;
        const cy = horizonY + 30;
        shapes.push(
          { kind: 'rect', x: cx - 28, y: cy - 36, width: 56, height: 36, rx: 3, fill: theme.landmarkPrimary, opacity: 0.38 },
          { kind: 'rect', x: cx - 10, y: cy - 58, width: 20, height: 58, rx: 2, fill: theme.landmarkSecondary, opacity: 0.42 },
          { kind: 'polygon', points: `${cx - 14},${cy - 58} ${cx},${cy - 84} ${cx + 14},${cy - 58}`, fill: theme.landmarkAccent, opacity: 0.48 },
          { kind: 'polygon', points: `${cx - 32},${cy - 36} ${cx - 22},${cy - 54} ${cx - 12},${cy - 36}`, fill: theme.landmarkSecondary, opacity: 0.44 },
          { kind: 'polygon', points: `${cx + 12},${cy - 36} ${cx + 22},${cy - 54} ${cx + 32},${cy - 36}`, fill: theme.landmarkSecondary, opacity: 0.44 }
        );
        // Golden star ring in upper sky
        const sx = ox + 300;
        const sy = 64 + variant * 14;
        shapes.push(
          { kind: 'circle', cx: sx, cy: sy, r: 9, fill: theme.landmarkAccent, opacity: 0.42 },
          {
            kind: 'ellipse',
            cx: sx,
            cy: sy,
            rx: 26,
            ry: 7,
            fill: 'none',
            stroke: theme.landmarkAccent,
            strokeWidth: 2,
            opacity: 0.55,
            transform: `rotate(-18 ${sx} ${sy})`,
          }
        );
        break;
      }
    }
  }

  return shapes;
}

export interface RealmScenicBackdrop {
  farHillPath: string;
  midHillPath: string;
  nearHillPath: string;
  riverPath: string;
  landmarks: ScenicShape[];
}

export function buildRealmScenicBackdrop(
  subject: QuestSubjectTab,
  width: number,
  height: number
): RealmScenicBackdrop {
  const theme = getFairytaleMapTheme(subject);
  const safeW = Math.max(800, width);
  const safeH = Math.max(360, height);

  return {
    farHillPath: buildWaveHillPath(safeW, safeH, safeH * 0.52, 34, 420, 0.3),
    midHillPath: buildWaveHillPath(safeW, safeH, safeH * 0.66, 28, 340, 1.4),
    nearHillPath: buildWaveHillPath(safeW, safeH, safeH * 0.81, 22, 290, 2.6),
    riverPath: buildRiverRibbonPath(safeW, safeH * 0.78),
    landmarks: buildSubjectLandmarks(subject, theme, safeW, safeH),
  };
}
