import type {
  AppStateV1,
  LevelNode,
  LevelNodeKind,
  QuestSubjectTab,
  StationGroup,
  StudyBlockId,
} from '../core/types';

/**
 * Lightweight first-screen metadata index for all 7 QuestSubjectTabs.
 * Strictly zero runtime imports of heavy question/knowledge modules so entry
 * components can render subject tabs, station outlines, and prefetch plans
 * without pulling ~3,300+ questions into the initial bundle.
 */

export type StationTrackTag =
  | 'core'
  | 'l1_foundation'
  | 'solution_decomp'
  | 'grammar'
  | 'poetry';

export interface StationMetaDescriptor {
  id: string;
  subject: QuestSubjectTab;
  order: number;
  title: string;
  accent: string;
  track?: StationTrackTag;
}

export interface SubjectChunkMeta {
  subject: QuestSubjectTab;
  label: string;
  shortLabel: string;
  blockId: StudyBlockId;
  accent: string;
  /** Primary Vite manualChunks bundle name */
  chunkName: string;
  /** Companion V2 deep-expansion Vite chunk name, if split separately */
  deepChunkName?: string;
  /** Static lightweight station descriptors for skeleton / tab rendering */
  stations: readonly StationMetaDescriptor[];
  hasDiagrams: boolean;
  hasKnowledgeCards: boolean;
  /** Lower number = higher priority when background-prefetching idle chunks */
  prefetchPriority: number;
}

export interface LevelMetaSummary {
  id: string;
  subject: QuestSubjectTab;
  stationId: string;
  stationTitle: string;
  title: string;
  kind: LevelNodeKind;
  estMinutes: number;
  questionCount: number;
  kpId?: string;
  hasDiagrams: boolean;
  hasPhysicsTask: boolean;
}

export interface StationMetaSummary {
  id: string;
  subject: QuestSubjectTab;
  order: number;
  title: string;
  subtitle: string;
  accent: string;
  levelCount: number;
  totalQuestions: number;
  hasBoss: boolean;
  chestCount: number;
  levels: LevelMetaSummary[];
}

export interface LightweightStationProgress {
  clearedCount: number;
  totalCount: number;
  starsEarned: number;
  maxStars: number;
  completionPct: number;
}

export const ALL_SUBJECT_TABS: readonly QuestSubjectTab[] = [
  'bio',
  'geo',
  'history',
  'physics',
  'chinese',
  'math',
  'english',
] as const;

export const SUBJECT_CHUNK_META_LIST: readonly SubjectChunkMeta[] = [
  {
    subject: 'bio',
    label: '八上生物',
    shortLabel: '生物',
    blockId: 'block1_biogeo',
    accent: '#0F766E',
    chunkName: 'subject-bio',
    hasDiagrams: true,
    hasKnowledgeCards: true,
    prefetchPriority: 3,
    stations: [
      { id: 'bio-st-1', subject: 'bio', order: 1, title: '第 1 站 · 会考前置地基', accent: '#0F766E', track: 'core' },
      { id: 'bio-st-2', subject: 'bio', order: 2, title: '第 2 站 · 第四单元 第六章 人体生命活动的调节', accent: '#0D9488', track: 'core' },
      { id: 'bio-st-3', subject: 'bio', order: 3, title: '第 3 站 · 第四单元 第七章 健康地生活', accent: '#059669', track: 'core' },
      { id: 'bio-st-4', subject: 'bio', order: 4, title: '第 4 站 · 第五单元 第一章 生态系统', accent: '#16A34A', track: 'core' },
      { id: 'bio-st-5', subject: 'bio', order: 5, title: '第 5 站 · 第五单元 第二章 生态安全', accent: '#047857', track: 'core' },
    ],
  },
  {
    subject: 'geo',
    label: '八上地理',
    shortLabel: '地理',
    blockId: 'block1_biogeo',
    accent: '#0284C7',
    chunkName: 'subject-geo',
    hasDiagrams: true,
    hasKnowledgeCards: true,
    prefetchPriority: 4,
    stations: [
      { id: 'geo-st-1', subject: 'geo', order: 1, title: '第 1 站 · 会考前置地基', accent: '#0284C7', track: 'core' },
      { id: 'geo-st-2', subject: 'geo', order: 2, title: '第 2 站 · 第一章 从世界看中国', accent: '#0369A1', track: 'core' },
      { id: 'geo-st-3', subject: 'geo', order: 3, title: '第 3 站 · 第二章 中国的自然环境', accent: '#0EA5E9', track: 'core' },
      { id: 'geo-st-4', subject: 'geo', order: 4, title: '第 4 站 · 第三章 中国的自然资源', accent: '#2563EB', track: 'core' },
      { id: 'geo-st-5', subject: 'geo', order: 5, title: '第 5 站 · 第四章 中国的经济发展', accent: '#0891B2', track: 'core' },
      { id: 'geo-st-6', subject: 'geo', order: 6, title: '第 6 站 · 第五章 建设美丽中国', accent: '#0F766E', track: 'core' },
    ],
  },
  {
    subject: 'chinese',
    label: '八上语文',
    shortLabel: '语文',
    blockId: 'block2_chinese',
    accent: '#B45309',
    chunkName: 'subject-chinese',
    deepChunkName: 'subject-chinese-deep',
    hasDiagrams: false,
    hasKnowledgeCards: true,
    prefetchPriority: 2,
    stations: [
      { id: 'ch-st-1', subject: 'chinese', order: 1, title: '第 1 站 · 字音字形与语言运用', accent: '#B45309', track: 'core' },
      { id: 'ch-st-2', subject: 'chinese', order: 2, title: '第 2 站 · 第三单元文言精攻', accent: '#D97706', track: 'core' },
      { id: 'ch-st-3', subject: 'chinese', order: 3, title: '第 3 站 · 第六单元文言精攻', accent: '#C2410C', track: 'core' },
      { id: 'ch-st-4', subject: 'chinese', order: 4, title: '第 4 站 · 课内10首古诗词默写与鉴赏', accent: '#EA580C', track: 'poetry' },
      { id: 'ch-st-5', subject: 'chinese', order: 5, title: '第 5 站 · 课外古诗词诵读8首', accent: '#9A3412', track: 'poetry' },
      { id: 'ch-st-6', subject: 'chinese', order: 6, title: '第 6 站 · 名著整本书深耕', accent: '#A16207', track: 'core' },
      { id: 'ch-st-7', subject: 'chinese', order: 7, title: '第 7 站 · 实用类阅读：新闻与说明文', accent: '#B91C1C', track: 'core' },
      { id: 'ch-st-8', subject: 'chinese', order: 8, title: '第 8 站 · 文学类阅读：传记与散文', accent: '#92400E', track: 'core' },
    ],
  },
  {
    subject: 'math',
    label: '八上数学',
    shortLabel: '数学',
    blockId: 'block3_math',
    accent: '#1D4ED8',
    chunkName: 'subject-math',
    deepChunkName: 'subject-math-deep',
    hasDiagrams: false,
    hasKnowledgeCards: true,
    prefetchPriority: 1,
    stations: [
      { id: 'math-st-10', subject: 'math', order: 1, title: '第 1 站 · 第十三章 三角形（查漏补缺精讲）', accent: '#1D4ED8', track: 'core' },
      { id: 'math-st-11', subject: 'math', order: 2, title: '第 2 站 · 第十四章 全等三角形（查漏补缺精讲）', accent: '#2563EB', track: 'core' },
      { id: 'math-st-12', subject: 'math', order: 3, title: '第 3 站 · 第十五章 轴对称（查漏补缺精讲）', accent: '#3B82F6', track: 'core' },
      { id: 'math-st-13', subject: 'math', order: 4, title: '第 4 站 · 第十六章 整式的乘法（查漏补缺精讲）', accent: '#4338CA', track: 'core' },
      { id: 'math-st-14', subject: 'math', order: 5, title: '第 5 站 · 第十七章 因式分解（查漏补缺精讲）', accent: '#1E40AF', track: 'core' },
      { id: 'math-st-15', subject: 'math', order: 6, title: '第 6 站 · 第十八章 分式（查漏补缺精讲）', accent: '#0284C7', track: 'core' },
      { id: 'math-st-6', subject: 'math', order: 7, title: '第 7 站 · Ch13–Ch15 · 几何 L1 零基础扫盲', accent: '#0369A1', track: 'l1_foundation' },
      { id: 'math-st-7', subject: 'math', order: 8, title: '第 8 站 · Ch16–Ch18 · 代数 L1 零基础扫盲', accent: '#4F46E5', track: 'l1_foundation' },
      { id: 'math-st-8', subject: 'math', order: 9, title: '第 9 站 · Q18–Q25 · 几何与整式解答拆解', accent: '#3730A3', track: 'solution_decomp' },
      { id: 'math-st-9', subject: 'math', order: 10, title: '第 10 站 · Q18–Q25 · 分式与方程解答拆解', accent: '#1D4ED8', track: 'solution_decomp' },
      { id: 'math-st-1', subject: 'math', order: 11, title: '第 11 站 · V01–V02 · 排雷扫盲保底（上）', accent: '#2563EB', track: 'core' },
      { id: 'math-st-2', subject: 'math', order: 12, title: '第 12 站 · V03–V04 · 排雷收官 & 仿真入门', accent: '#3B82F6', track: 'core' },
      { id: 'math-st-3', subject: 'math', order: 13, title: '第 13 站 · V05–V06 · 南开 1:1 仿真（中）', accent: '#4338CA', track: 'core' },
      { id: 'math-st-4', subject: 'math', order: 14, title: '第 14 站 · V07–V08 · 仿真收官 & 押题开启', accent: '#1E40AF', track: 'core' },
      { id: 'math-st-5', subject: 'math', order: 15, title: '第 15 站 · V09–V10 · 考前全真押题冲刺', accent: '#0284C7', track: 'core' },
    ],
  },
  {
    subject: 'english',
    label: '八上英语',
    shortLabel: '英语',
    blockId: 'block4_english',
    accent: '#7C3AED',
    chunkName: 'subject-english',
    hasDiagrams: false,
    hasKnowledgeCards: true,
    prefetchPriority: 5,
    stations: [
      { id: 'eng-st-1', subject: 'english', order: 1, title: '第 1 站 · 第1周 核心高频词', accent: '#7C3AED', track: 'core' },
      { id: 'eng-st-2', subject: 'english', order: 2, title: '第 2 站 · 第2周 核心高频词', accent: '#6D28D9', track: 'core' },
      { id: 'eng-st-3', subject: 'english', order: 3, title: '第 3 站 · 第3周 核心高频词', accent: '#8B5CF6', track: 'core' },
      { id: 'eng-st-4', subject: 'english', order: 4, title: '第 4 站 · 第4周 核心高频词', accent: '#9333EA', track: 'core' },
      { id: 'eng-st-5', subject: 'english', order: 5, title: '第 5 站 · 八上高频不规则动词', accent: '#4F46E5', track: 'core' },
      { id: 'eng-st-6', subject: 'english', order: 6, title: '第 6 站 · 八上核心语法与句型', accent: '#6366F1', track: 'grammar' },
      { id: 'eng-st-7', subject: 'english', order: 7, title: '第 7 站 · 短语搭配与词形填空', accent: '#7E22CE', track: 'grammar' },
      { id: 'eng-st-8', subject: 'english', order: 8, title: '第 8 站 · 完形填空与补全对话', accent: '#5B21B6', track: 'grammar' },
      { id: 'eng-st-9', subject: 'english', order: 9, title: '第 9 站 · 微语段阅读理解', accent: '#4338CA', track: 'grammar' },
    ],
  },
  {
    subject: 'history',
    label: '八上历史',
    shortLabel: '历史',
    blockId: 'block5_rotate',
    accent: '#9A3412',
    chunkName: 'subject-history',
    deepChunkName: 'subject-history-deep',
    hasDiagrams: true,
    hasKnowledgeCards: true,
    prefetchPriority: 6,
    stations: [
      { id: 'history-st-1', subject: 'history', order: 1, title: '第 1 站 · 第一单元 中国开始沦为半殖民地半封建社会', accent: '#9A3412', track: 'core' },
      { id: 'history-st-2', subject: 'history', order: 2, title: '第 2 站 · 第二单元 早期现代化的初步探索和民族危机加剧', accent: '#B91C1C', track: 'core' },
      { id: 'history-st-3', subject: 'history', order: 3, title: '第 3 站 · 第三单元 资产阶级民主革命与中华民国的建立', accent: '#92400E', track: 'core' },
      { id: 'history-st-4', subject: 'history', order: 4, title: '第 4 站 · 第四单元 新民主主义革命的兴起', accent: '#9F1239', track: 'core' },
      { id: 'history-st-5', subject: 'history', order: 5, title: '第 5 站 · 第五单元 从国共合作到农村革命根据地的建立', accent: '#B45309', track: 'core' },
      { id: 'history-st-6', subject: 'history', order: 6, title: '第 6 站 · 第六单元 中华民族的抗日战争', accent: '#BE123C', track: 'core' },
      { id: 'history-st-7', subject: 'history', order: 7, title: '第 7 站 · 第七单元 人民解放战争', accent: '#881337', track: 'core' },
      { id: 'history-st-8', subject: 'history', order: 8, title: '第 8 站 · 跨单元专题 近代经济、社会生活与教育文化事业', accent: '#78350F', track: 'core' },
    ],
  },
  {
    subject: 'physics',
    label: '八上物理',
    shortLabel: '物理',
    blockId: 'block5_rotate',
    accent: '#1E40AF',
    chunkName: 'subject-physics',
    deepChunkName: 'subject-physics-deep',
    hasDiagrams: true,
    hasKnowledgeCards: true,
    prefetchPriority: 2,
    stations: [
      { id: 'physics-st-1', subject: 'physics', order: 1, title: '第 1 站 · 第一章 机械运动', accent: '#1E40AF', track: 'core' },
      { id: 'physics-st-2', subject: 'physics', order: 2, title: '第 2 站 · 第二章 声现象', accent: '#0369A1', track: 'core' },
      { id: 'physics-st-3', subject: 'physics', order: 3, title: '第 3 站 · 第三章 物态变化', accent: '#0E7490', track: 'core' },
      { id: 'physics-st-4', subject: 'physics', order: 4, title: '第 4 站 · 第四章 光现象', accent: '#3730A3', track: 'core' },
      { id: 'physics-st-5', subject: 'physics', order: 5, title: '第 5 站 · 第五章 透镜及其应用', accent: '#1D4ED8', track: 'core' },
      { id: 'physics-st-6', subject: 'physics', order: 6, title: '第 6 站 · 第六章 质量与密度', accent: '#0F766E', track: 'core' },
    ],
  },
] as const;

export const SUBJECT_CHUNK_META: Record<QuestSubjectTab, SubjectChunkMeta> = {
  bio: SUBJECT_CHUNK_META_LIST[0]!,
  geo: SUBJECT_CHUNK_META_LIST[1]!,
  chinese: SUBJECT_CHUNK_META_LIST[2]!,
  math: SUBJECT_CHUNK_META_LIST[3]!,
  english: SUBJECT_CHUNK_META_LIST[4]!,
  history: SUBJECT_CHUNK_META_LIST[5]!,
  physics: SUBJECT_CHUNK_META_LIST[6]!,
};

/** Get lightweight chunk and station metadata for a single QuestSubjectTab. */
export function getSubjectChunkMeta(subject: QuestSubjectTab): SubjectChunkMeta {
  return SUBJECT_CHUNK_META[subject];
}

/** Return the Vite manualChunks names owned by a subject (base + optional deep expand). */
export function getChunkNamesForSubject(subject: QuestSubjectTab): string[] {
  const meta = SUBJECT_CHUNK_META[subject];
  return meta.deepChunkName ? [meta.chunkName, meta.deepChunkName] : [meta.chunkName];
}

/** Lightweight mapping from QuestSubjectTab to StudyBlockId without loading levelMap.ts. */
export function getBlockIdForSubjectMeta(subject: QuestSubjectTab): StudyBlockId {
  return SUBJECT_CHUNK_META[subject].blockId;
}

/**
 * Compute deterministic idle-prefetch order for non-active subjects so the
 * initial render only waits on `activeSubject` while secondary subjects warm silently.
 */
export function getPrefetchOrder(activeSubject: QuestSubjectTab): QuestSubjectTab[] {
  return SUBJECT_CHUNK_META_LIST.filter((item) => item.subject !== activeSubject)
    .slice()
    .sort((a, b) => a.prefetchPriority - b.prefetchPriority)
    .map((item) => item.subject);
}

/** Project a full LevelNode into a lightweight LevelMetaSummary. */
export function summarizeLevelNode(node: LevelNode): LevelMetaSummary {
  return {
    id: node.id,
    subject: node.subject,
    stationId: node.stationId,
    stationTitle: node.stationTitle,
    title: node.title,
    kind: node.kind,
    estMinutes: node.estMinutes,
    questionCount: node.questionIds.length,
    kpId: node.kpId,
    hasDiagrams: Boolean(node.diagramIds && node.diagramIds.length > 0),
    hasPhysicsTask: Boolean(node.physicsTaskId),
  };
}

/** Project a StationGroup into a compact StationMetaSummary for map headers and progress bars. */
export function summarizeStationGroup(station: StationGroup): StationMetaSummary {
  const levels = station.levels.map(summarizeLevelNode);
  const totalQuestions = levels.reduce((sum, lvl) => sum + lvl.questionCount, 0);
  return {
    id: station.id,
    subject: station.subject,
    order: station.order,
    title: station.title,
    subtitle: station.subtitle,
    accent: station.accent,
    levelCount: levels.length,
    totalQuestions,
    hasBoss: Boolean(station.bossLevel),
    chestCount: station.chests.length,
    levels,
  };
}

/** Build an O(1) station summary lookup map from loaded StationGroups. */
export function buildStationMetaIndex(
  stations: readonly StationGroup[]
): Record<string, StationMetaSummary> {
  const index: Record<string, StationMetaSummary> = {};
  for (const station of stations) {
    index[station.id] = summarizeStationGroup(station);
  }
  return index;
}

/** Build an O(1) level summary lookup map (including boss levels) from loaded StationGroups. */
export function buildLevelMetaIndex(
  stations: readonly StationGroup[]
): Record<string, LevelMetaSummary> {
  const index: Record<string, LevelMetaSummary> = {};
  for (const station of stations) {
    for (const lvl of station.levels) {
      index[lvl.id] = summarizeLevelNode(lvl);
    }
    if (station.bossLevel) {
      index[station.bossLevel.id] = summarizeLevelNode(station.bossLevel);
    }
  }
  return index;
}

/** Compute lightweight station clear and star counts directly from persisted AppStateV1. */
export function computeLightweightStationProgress(
  station: Pick<StationMetaSummary, 'levels'>,
  levelProgress: AppStateV1['levelProgress']
): LightweightStationProgress {
  const totalCount = station.levels.length;
  let clearedCount = 0;
  let starsEarned = 0;

  for (const lvl of station.levels) {
    const rec = levelProgress?.[lvl.id];
    if (rec && rec.completedCount > 0) {
      clearedCount += 1;
      starsEarned += rec.stars;
    }
  }

  const maxStars = totalCount * 3;
  const completionPct =
    totalCount > 0 ? Math.round((clearedCount / totalCount) * 100) : 0;

  return {
    clearedCount,
    totalCount,
    starsEarned,
    maxStars,
    completionPct,
  };
}
