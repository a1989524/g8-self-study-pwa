import type {
  DrillQuestion,
  ExtendedKnowledgePoint,
  KnowledgePoint,
  KnowledgeSubject,
  OcclusionQuestion,
  QuestionLevel,
  StoredCardRecord,
  StudyBlockId,
  SubjectKey,
} from '../core/types';
import { countOvernightDueCards, ensureCardDates, getDueQuestionIds } from '../core/fsrsEngine';
import { BIO8A_OCCLUSIONS, BIO8A_OBJECTIVES } from './bio8a';
import { BIO8A_KNOWLEDGE } from './bio8aKnowledge';
import { GEO8A_OCCLUSIONS, GEO8A_OBJECTIVES } from './geo8a';
import { GEO8A_KNOWLEDGE } from './geo8aKnowledge';
import { CHINESE8A_POETRY_CARDS, CHINESE8A_OBJECTIVES } from './chinese8a';
import { CHINESE8A_KNOWLEDGE_POINTS } from './chinese8aKnowledge';
import { CHINESE8A_DEEP_QUESTIONS } from './chineseDeepExpand';
import { ENGLISH_220_WORDS } from './english220';
import {
  ENGLISH8A_GRAMMAR_QUESTIONS,
  ENGLISH8A_KNOWLEDGE_POINTS,
} from './englishGrammar';
import { MATH_V1_V10_OBJECTIVES, MATH_PAPERS_META } from './mathV1to10';
import { MATH8A_L1_CHAPTER_QUESTIONS } from './mathChaptersL1';
import { MATH8A_KNOWLEDGE_POINTS } from './math8aKnowledge';
import { MATH8A_DEEP_QUESTIONS } from './mathDeepExpand';
import { HISTORY8A_HUNTS, PHYSICS8A_PHET_TASKS } from './histPhys8a';
import { HISTORY8A_KNOWLEDGE } from './history8aKnowledge';
import { HISTORY8A_DEEP_QUESTIONS } from './historyDeepExpand';
import { PHYSICS8A_KNOWLEDGE } from './physics8aKnowledge';
import { PHYSICS8A_DEEP_QUESTIONS } from './physicsDeepExpand';
import {
  HISTORY8A_ALL_HUNTS,
  HISTORY8A_EXTRA_HUNTS,
  HISTORY8A_OBJECTIVES,
  HISTORY8A_OCCLUSIONS,
} from './history8a';
import { PHYSICS8A_OBJECTIVES, PHYSICS8A_OCCLUSIONS } from './physics8a';
import {
  BIO8A_EXTRA_QUESTIONS,
  GEO8A_EXTRA_QUESTIONS,
  HISTORY8A_EXTRA_QUESTIONS,
} from './hbgeoExpand';

export const PHYSICS8A_QUESTIONS: DrillQuestion[] = [
  ...PHYSICS8A_OCCLUSIONS,
  ...PHYSICS8A_OBJECTIVES,
  ...PHYSICS8A_DEEP_QUESTIONS,
];

export {
  MATH_PAPERS_META,
  PHYSICS8A_PHET_TASKS,
  BIO8A_KNOWLEDGE,
  GEO8A_KNOWLEDGE,
  HISTORY8A_KNOWLEDGE,
  PHYSICS8A_KNOWLEDGE,
  CHINESE8A_KNOWLEDGE_POINTS,
  ENGLISH8A_KNOWLEDGE_POINTS,
  MATH8A_KNOWLEDGE_POINTS,
  HISTORY8A_ALL_HUNTS,
  HISTORY8A_OCCLUSIONS,
  HISTORY8A_OBJECTIVES,
  HISTORY8A_EXTRA_QUESTIONS,
  HISTORY8A_DEEP_QUESTIONS,
  BIO8A_EXTRA_QUESTIONS,
  GEO8A_EXTRA_QUESTIONS,
  PHYSICS8A_OCCLUSIONS,
  PHYSICS8A_OBJECTIVES,
  PHYSICS8A_DEEP_QUESTIONS,
  ENGLISH8A_GRAMMAR_QUESTIONS,
  CHINESE8A_POETRY_CARDS,
  CHINESE8A_OBJECTIVES,
  CHINESE8A_DEEP_QUESTIONS,
  MATH8A_L1_CHAPTER_QUESTIONS,
  MATH8A_DEEP_QUESTIONS,
};

export const ALL_KNOWLEDGE_POINTS: KnowledgePoint[] = [
  ...BIO8A_KNOWLEDGE,
  ...GEO8A_KNOWLEDGE,
  ...HISTORY8A_KNOWLEDGE,
  ...PHYSICS8A_KNOWLEDGE,
];

export const ALL_EXTENDED_KNOWLEDGE_POINTS: ExtendedKnowledgePoint[] = [
  ...ALL_KNOWLEDGE_POINTS,
  ...CHINESE8A_KNOWLEDGE_POINTS,
  ...ENGLISH8A_KNOWLEDGE_POINTS,
  ...MATH8A_KNOWLEDGE_POINTS,
];

export const KNOWLEDGE_BY_ID: Record<string, ExtendedKnowledgePoint> = Object.fromEntries(
  ALL_EXTENDED_KNOWLEDGE_POINTS.map((kp) => [kp.id, kp])
);

export const OCCLUSION_BY_DIAGRAM_ID: Record<string, OcclusionQuestion> = Object.fromEntries(
  [
    ...BIO8A_OCCLUSIONS,
    ...GEO8A_OCCLUSIONS,
    ...HISTORY8A_OCCLUSIONS,
    ...PHYSICS8A_OCCLUSIONS,
  ].map((q) => [q.diagramId, q])
);

function dedupeQuestionsInOrder(list: readonly DrillQuestion[]): DrillQuestion[] {
  const seen = new Set<string>();
  const out: DrillQuestion[] = [];
  for (const q of list) {
    if (!seen.has(q.id)) {
      seen.add(q.id);
      out.push(q);
    }
  }
  return out;
}

export const ALL_QUESTIONS: DrillQuestion[] = dedupeQuestionsInOrder([
  ...BIO8A_OCCLUSIONS,
  ...BIO8A_OBJECTIVES,
  ...BIO8A_EXTRA_QUESTIONS,
  ...GEO8A_OCCLUSIONS,
  ...GEO8A_OBJECTIVES,
  ...GEO8A_EXTRA_QUESTIONS,
  ...CHINESE8A_POETRY_CARDS,
  ...CHINESE8A_OBJECTIVES,
  ...CHINESE8A_DEEP_QUESTIONS,
  ...MATH_V1_V10_OBJECTIVES,
  ...MATH8A_L1_CHAPTER_QUESTIONS,
  ...MATH8A_DEEP_QUESTIONS,
  ...ENGLISH_220_WORDS,
  ...ENGLISH8A_GRAMMAR_QUESTIONS,
  ...HISTORY8A_HUNTS,
  ...HISTORY8A_EXTRA_HUNTS,
  ...HISTORY8A_OCCLUSIONS,
  ...HISTORY8A_OBJECTIVES,
  ...HISTORY8A_EXTRA_QUESTIONS,
  ...HISTORY8A_DEEP_QUESTIONS,
  ...PHYSICS8A_QUESTIONS,
]);

export const QUESTION_BY_ID: Record<string, DrillQuestion> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

export function getQuestionsBySubject(subject: SubjectKey): DrillQuestion[] {
  return ALL_QUESTIONS.filter((q) => q.subject === subject);
}

export interface BlockDefinition {
  id: StudyBlockId;
  order: number;
  slot: 'morning' | 'afternoon';
  title: string;
  subtitle: string;
  targetMinutes: number;
  isMain: boolean;
  accent: string;
  paperTip: string;
}

export const BLOCK_DEFINITIONS: BlockDefinition[] = [
  {
    id: 'block1_biogeo',
    order: 1,
    slot: 'morning',
    title: '块 1 · 八上生物 / 地理会考攻坚',
    subtitle: 'FSRS 图像遮挡识图 ＋ 会考高频客观选填（单双日切换主攻）',
    targetMinutes: 45,
    isMain: true,
    accent: '#0F766E',
    paperTip: '遇到识图专名（如晶状体、传入神经、鞍部）先在纸上写一遍防错别字！',
  },
  {
    id: 'block2_chinese',
    order: 2,
    slot: 'morning',
    title: '块 2 · 八上语文古诗自核 ＋ 实词名著',
    subtitle: '纸笔手写默写偏旁标红自查 ＋ 键盘防坑辨形与《红星照耀中国》',
    targetMinutes: 40,
    isMain: true,
    accent: '#B45309',
    paperTip: '古诗整句严禁键盘拼音打字！必须在横线本手写完再翻面点选写错的字。',
  },
  {
    id: 'block3_math',
    order: 3,
    slot: 'morning',
    title: '块 3 · 数学十套卷 V01–V10 前 17 题秒批',
    subtitle: '只做客观选填（零详答防偷看），解答题 Q18–Q25 留晚间/周末核过程',
    targetMinutes: 45,
    isMain: true,
    accent: '#1D4ED8',
    paperTip: '在方格演算本标好题号落笔算，写错单线划掉、禁贴涂改带，算完再填屏幕！',
  },
  {
    id: 'block4_english',
    order: 4,
    slot: 'afternoon',
    title: '块 4 · 零基础英语 220 词 ＋ 不规则动词',
    subtitle: '蓝牙键盘听音盲打（逐字母红绿纠错，已关闭自动联想）',
    targetMinutes: 40,
    isMain: true,
    accent: '#7C3AED',
    paperTip: '按音节切分听音拼写，切记不要靠“画字母图形”死记！',
  },
  {
    id: 'block5_rotate',
    order: 5,
    slot: 'afternoon',
    title: '块 5 · 轮换轻松块（历史开卷 / 物理 PhET / 地生二刷）',
    subtitle: '历史 45 秒翻书寻宝 · 物理 PhET 动手拖一拖 · 地生错图二刷',
    targetMinutes: 40,
    isMain: false,
    accent: '#0369A1',
    paperTip: '下午低谷期切换高互动任务：历史拿八上课本按目录掐表翻，物理只拖拽填观察单。',
  },
  {
    id: 'block6_review',
    order: 6,
    slot: 'afternoon',
    title: '块 6 · 今日错题清零 ＋ T+1 隔夜双倍暴击',
    subtitle: '专收今日与昨日到期错题重做，全绿即解锁【今日下班回执单】',
    targetMinutes: 35,
    isMain: false,
    accent: '#BE123C',
    paperTip: '所有红错题再“盖住重做”一次全绿，今天就稳稳提前下班兑奖！',
  },
];

/**
 * Three-tier adaptive selector ensuring 100% curriculum reachability:
 * 1) Due FSRS review cards (highest wrongCount & earliest due first, capped by dueCap if specified)
 * 2) Unseen new questions (`!fsrsCards[q.id]`) in curriculum order
 * 3) Seen-not-yet-due questions sorted by earliest last_review / due (only if pool exhausted)
 */
function selectAdaptiveQueue<T extends DrillQuestion>(
  pool: T[],
  fsrsCards: Record<string, StoredCardRecord>,
  limit: number,
  now: Date,
  dueCap: number = limit
): T[] {
  const nowMs = now.getTime();
  const picked: T[] = [];
  const pickedIds = new Set<string>();

  const dueCandidates = pool
    .filter((q) => {
      const rec = fsrsCards[q.id];
      return rec !== undefined && ensureCardDates(rec.card, now).due.getTime() <= nowMs;
    })
    .sort((a, b) => {
      const ra = fsrsCards[a.id]!;
      const rb = fsrsCards[b.id]!;
      if (rb.wrongCount !== ra.wrongCount) return rb.wrongCount - ra.wrongCount;
      return ensureCardDates(ra.card, now).due.getTime() - ensureCardDates(rb.card, now).due.getTime();
    });

  for (const q of dueCandidates) {
    if (picked.length >= Math.min(limit, dueCap)) break;
    picked.push(q);
    pickedIds.add(q.id);
  }

  for (const q of pool) {
    if (picked.length >= limit) break;
    if (!pickedIds.has(q.id) && !fsrsCards[q.id]) {
      picked.push(q);
      pickedIds.add(q.id);
    }
  }

  if (picked.length < limit) {
    const remainingSeen = pool
      .filter((q) => !pickedIds.has(q.id))
      .sort((a, b) => {
        const ra = fsrsCards[a.id];
        const rb = fsrsCards[b.id];
        const ta = ra ? ensureCardDates(ra.card, now).due.getTime() : 0;
        const tb = rb ? ensureCardDates(rb.card, now).due.getTime() : 0;
        return ta - tb;
      });
    for (const q of remainingSeen) {
      if (picked.length >= limit) break;
      picked.push(q);
      pickedIds.add(q.id);
    }
  }

  return picked;
}

/** Build the ordered drill queue for a given block, prioritizing due FSRS cards then unseen items. */
export function buildBlockQueue(params: {
  blockId: StudyBlockId;
  fsrsCards: Record<string, StoredCardRecord>;
  bioGeoMode: 'bio' | 'geo';
  mathPaperCode: string;
  rotateMode: 'history' | 'physics' | 'biogeo_review';
  todayWrongIds: string[];
  now?: Date;
}): { queue: DrillQuestion[]; isT1ReviewBonus: boolean } {
  const now = params.now ?? new Date();
  const dueIds = getDueQuestionIds(params.fsrsCards, now);

  if (params.blockId === 'block1_biogeo') {
    const occs = params.bioGeoMode === 'bio' ? BIO8A_OCCLUSIONS : GEO8A_OCCLUSIONS;
    const objs: DrillQuestion[] =
      params.bioGeoMode === 'bio'
        ? [...BIO8A_OBJECTIVES, ...BIO8A_EXTRA_QUESTIONS]
        : [...GEO8A_OBJECTIVES, ...GEO8A_EXTRA_QUESTIONS];
    const subject: SubjectKey = params.bioGeoMode;
    const pickedOccs = selectAdaptiveQueue(occs, params.fsrsCards, 2, now);
    const pickedObjs = selectAdaptiveQueue(objs, params.fsrsCards, 8, now);
    const overnightDue = countOvernightDueCards(params.fsrsCards, now, subject);
    return { queue: [...pickedOccs, ...pickedObjs], isT1ReviewBonus: overnightDue >= 3 };
  }

  if (params.blockId === 'block2_chinese') {
    const poems = selectAdaptiveQueue(CHINESE8A_POETRY_CARDS, params.fsrsCards, 4, now);
    const chineseObjs: DrillQuestion[] = [...CHINESE8A_OBJECTIVES, ...CHINESE8A_DEEP_QUESTIONS];
    const objs = selectAdaptiveQueue(chineseObjs, params.fsrsCards, 8, now);
    const overnightDue = countOvernightDueCards(params.fsrsCards, now, 'chinese');
    return { queue: [...poems, ...objs], isT1ReviewBonus: overnightDue >= 3 };
  }

  if (params.blockId === 'block3_math') {
    const paperQs = MATH_V1_V10_OBJECTIVES.filter((q) => q.paperCode === params.mathPaperCode);
    return { queue: paperQs, isT1ReviewBonus: false };
  }

  if (params.blockId === 'block4_english') {
    const engPool: DrillQuestion[] = [...ENGLISH_220_WORDS, ...ENGLISH8A_GRAMMAR_QUESTIONS];
    const picked = selectAdaptiveQueue(engPool, params.fsrsCards, 12, now, 6);
    const overnightDue = countOvernightDueCards(params.fsrsCards, now, 'english');
    return { queue: picked, isT1ReviewBonus: overnightDue >= 4 };
  }

  if (params.blockId === 'block5_rotate') {
    if (params.rotateMode === 'biogeo_review') {
      const otherMode = params.bioGeoMode === 'bio' ? 'geo' : 'bio';
      const occs = otherMode === 'bio' ? BIO8A_OCCLUSIONS : GEO8A_OCCLUSIONS;
      const objs: DrillQuestion[] =
        otherMode === 'bio'
          ? [...BIO8A_OBJECTIVES, ...BIO8A_EXTRA_QUESTIONS]
          : [...GEO8A_OBJECTIVES, ...GEO8A_EXTRA_QUESTIONS];
      const pickedOccs = selectAdaptiveQueue(occs, params.fsrsCards, 1, now);
      const pickedObjs = selectAdaptiveQueue(objs, params.fsrsCards, 6, now);
      const overnightDue = countOvernightDueCards(params.fsrsCards, now, otherMode);
      return { queue: [...pickedOccs, ...pickedObjs], isT1ReviewBonus: overnightDue >= 2 };
    }
    if (params.rotateMode === 'physics') {
      const pickedOccs = selectAdaptiveQueue(PHYSICS8A_OCCLUSIONS, params.fsrsCards, 1, now);
      const physObjs: DrillQuestion[] = [...PHYSICS8A_OBJECTIVES, ...PHYSICS8A_DEEP_QUESTIONS];
      const pickedObjs = selectAdaptiveQueue(physObjs, params.fsrsCards, 7, now);
      const overnightDue = countOvernightDueCards(params.fsrsCards, now, 'physics');
      return { queue: [...pickedOccs, ...pickedObjs], isT1ReviewBonus: overnightDue >= 2 };
    }
    const deepHistHunts = HISTORY8A_DEEP_QUESTIONS.filter((q) => q.kind === 'history_hunt');
    const deepHistObjs = HISTORY8A_DEEP_QUESTIONS.filter((q) => q.kind !== 'history_hunt');
    const pickedHunts = selectAdaptiveQueue(
      [...HISTORY8A_ALL_HUNTS, ...deepHistHunts],
      params.fsrsCards,
      4,
      now,
      2
    );
    const pickedOccs = selectAdaptiveQueue(HISTORY8A_OCCLUSIONS, params.fsrsCards, 1, now);
    const histObjs: DrillQuestion[] = [
      ...HISTORY8A_OBJECTIVES,
      ...HISTORY8A_EXTRA_QUESTIONS,
      ...deepHistObjs,
    ];
    const pickedObjs = selectAdaptiveQueue(histObjs, params.fsrsCards, 5, now);
    const overnightDue = countOvernightDueCards(params.fsrsCards, now, 'history');
    return {
      queue: [...pickedHunts, ...pickedOccs, ...pickedObjs],
      isT1ReviewBonus: overnightDue >= 2,
    };
  }

  // block6_review: Today's wrong IDs + FSRS due cards (up to 10 items); if none yet, a crisp mixed sanity review
  const reviewSet: DrillQuestion[] = [];
  for (const id of [...params.todayWrongIds, ...dueIds]) {
    if (reviewSet.length >= 10) break;
    const q = QUESTION_BY_ID[id];
    if (q && !reviewSet.some((r) => r.id === q.id)) {
      reviewSet.push(q);
    }
  }
  const hasOvernightDue = countOvernightDueCards(params.fsrsCards, now) > 0;
  if (reviewSet.length === 0) {
    reviewSet.push(
      BIO8A_OBJECTIVES[0]!,
      BIO8A_OBJECTIVES[8]!,
      GEO8A_OBJECTIVES[2]!,
      GEO8A_OBJECTIVES[9]!,
      CHINESE8A_OBJECTIVES[0]!,
      CHINESE8A_OBJECTIVES[1]!,
      ENGLISH_220_WORDS[0]!,
      ENGLISH_220_WORDS[4]!
    );
  }
  return { queue: reviewSet, isT1ReviewBonus: hasOvernightDue };
}

export interface SectionOutline {
  section: string;
  order: number;
  knowledgeIds: string[];
  questionCount: number;
}

export interface ChapterOutline {
  unit: string;
  chapter: string;
  order: number;
  sections: SectionOutline[];
  questionCount: number;
}

/**
 * Deterministic textbook-ordered Chapter -> Section outline for Biology, Geography, History, or Physics.
 * Single-owner counting contract (aligned with KnowledgeHub): each question is counted
 * strictly under its own chapter/section/kpId (never double-counted across shared diagramIds).
 */
export function getBioGeoChapters(subject: KnowledgeSubject): ChapterOutline[] {
  const kps = ALL_KNOWLEDGE_POINTS.filter((kp) => kp.subject === subject).sort(
    (a, b) => a.order - b.order
  );
  const subjQs = ALL_QUESTIONS.filter((q) => q.subject === subject);

  const chapterMap = new Map<string, ChapterOutline>();
  for (const kp of kps) {
    let chap = chapterMap.get(kp.chapter);
    if (!chap) {
      chap = {
        unit: kp.unit,
        chapter: kp.chapter,
        order: kp.order,
        sections: [],
        questionCount: 0,
      };
      chapterMap.set(kp.chapter, chap);
    }
    let sec = chap.sections.find((s) => s.section === kp.section);
    if (!sec) {
      sec = {
        section: kp.section,
        order: kp.order,
        knowledgeIds: [],
        questionCount: 0,
      };
      chap.sections.push(sec);
    }
    sec.knowledgeIds.push(kp.id);
  }

  const outlines = Array.from(chapterMap.values()).sort((a, b) => a.order - b.order);
  for (const chap of outlines) {
    chap.sections.sort((a, b) => a.order - b.order);
    const chapIds = new Set<string>();
    for (const sec of chap.sections) {
      const secQs = subjQs.filter(
        (q) => q.section === sec.section || (q.kpId !== undefined && sec.knowledgeIds.includes(q.kpId))
      );
      sec.questionCount = secQs.length;
      for (const q of secQs) chapIds.add(q.id);
    }
    for (const q of subjQs) {
      if (q.chapter === chap.chapter) chapIds.add(q.id);
    }
    chap.questionCount = chapIds.size;
  }
  return outlines;
}

/**
 * Targeted chapter/section/KP sprint builder for KnowledgeHub.
 * Reuses FSRS adaptive priority (due mistakes -> unseen -> earliest-due seen).
 */
export function buildSectionDrillQueue(params: {
  subject: KnowledgeSubject;
  chapter?: string;
  section?: string;
  kpId?: string;
  level?: 'ALL' | QuestionLevel;
  includeOcclusions?: boolean;
  fsrsCards: Record<string, StoredCardRecord>;
  limit?: number;
  now?: Date;
}): DrillQuestion[] {
  const now = params.now ?? new Date();
  const includeOcc = params.includeOcclusions ?? true;
  const level = params.level ?? 'ALL';

  let pool: DrillQuestion[];
  if (params.subject === 'bio') {
    pool = includeOcc
      ? [...BIO8A_OCCLUSIONS, ...BIO8A_OBJECTIVES, ...BIO8A_EXTRA_QUESTIONS]
      : [...BIO8A_OBJECTIVES, ...BIO8A_EXTRA_QUESTIONS];
  } else if (params.subject === 'geo') {
    pool = includeOcc
      ? [...GEO8A_OCCLUSIONS, ...GEO8A_OBJECTIVES, ...GEO8A_EXTRA_QUESTIONS]
      : [...GEO8A_OBJECTIVES, ...GEO8A_EXTRA_QUESTIONS];
  } else if (params.subject === 'history') {
    pool = includeOcc
      ? [
          ...HISTORY8A_ALL_HUNTS,
          ...HISTORY8A_OCCLUSIONS,
          ...HISTORY8A_OBJECTIVES,
          ...HISTORY8A_EXTRA_QUESTIONS,
          ...HISTORY8A_DEEP_QUESTIONS,
        ]
      : [
          ...HISTORY8A_ALL_HUNTS,
          ...HISTORY8A_OBJECTIVES,
          ...HISTORY8A_EXTRA_QUESTIONS,
          ...HISTORY8A_DEEP_QUESTIONS,
        ];
  } else {
    pool = includeOcc
      ? [...PHYSICS8A_OCCLUSIONS, ...PHYSICS8A_OBJECTIVES, ...PHYSICS8A_DEEP_QUESTIONS]
      : [...PHYSICS8A_OBJECTIVES, ...PHYSICS8A_DEEP_QUESTIONS];
  }

  if (params.chapter) {
    pool = pool.filter((q) => q.chapter === params.chapter);
  }
  if (params.section) {
    pool = pool.filter((q) => q.section === params.section);
  }
  if (params.kpId) {
    pool = pool.filter((q) => q.kpId === params.kpId);
  }
  if (level !== 'ALL') {
    pool = pool.filter((q) => q.level === level);
  }

  const limit = params.limit && params.limit > 0 ? Math.min(params.limit, pool.length) : pool.length;
  if (limit === 0) return [];
  return selectAdaptiveQueue(pool, params.fsrsCards, limit, now);
}
