import { State } from 'ts-fsrs';
import { ensureCardDates, getDueQuestionIds } from '../core/fsrsEngine';
import { getLocalDateKey } from '../core/storage';
import type {
  AppStateV1,
  DrillQuestion,
  KnowledgePoint,
  KnowledgeSubject,
  LevelNode,
  MilestoneChest,
  QuestSubjectTab,
  StationGroup,
  StudyBlockId,
  SubjectKey,
  SubjectMasterySummary,
} from '../core/types';
import { BIO8A_OBJECTIVES, BIO8A_OCCLUSIONS } from './bio8a';
import { BIO8A_KNOWLEDGE } from './bio8aKnowledge';
import { QUESTION_BY_ID } from './catalog';
import { CHINESE8A_OBJECTIVES, CHINESE8A_POETRY_CARDS } from './chinese8a';
import { CHINESE8A_KNOWLEDGE_POINTS } from './chinese8aKnowledge';
import { CHINESE8A_DEEP_QUESTIONS } from './chineseDeepExpand';
import { ENGLISH_220_WORDS } from './english220';
import {
  ENGLISH8A_GRAMMAR_QUESTIONS,
  ENGLISH8A_KNOWLEDGE_POINTS,
} from './englishGrammar';
import { GEO8A_OBJECTIVES, GEO8A_OCCLUSIONS } from './geo8a';
import { GEO8A_KNOWLEDGE } from './geo8aKnowledge';
import {
  BIO8A_EXTRA_QUESTIONS,
  GEO8A_EXTRA_QUESTIONS,
  HISTORY8A_EXTRA_QUESTIONS,
} from './hbgeoExpand';
import {
  HISTORY8A_ALL_HUNTS,
  HISTORY8A_OBJECTIVES,
  HISTORY8A_OCCLUSIONS,
} from './history8a';
import { HISTORY8A_KNOWLEDGE } from './history8aKnowledge';
import { HISTORY8A_DEEP_QUESTIONS } from './historyDeepExpand';
import { MATH8A_KNOWLEDGE_POINTS } from './math8aKnowledge';
import { MATH8A_L1_CHAPTER_QUESTIONS } from './mathChaptersL1';
import { MATH8A_DEEP_QUESTIONS } from './mathDeepExpand';
import { MATH_PAPERS_META, MATH_V1_V10_OBJECTIVES } from './mathV1to10';
import { PHYSICS8A_OBJECTIVES, PHYSICS8A_OCCLUSIONS } from './physics8a';
import { PHYSICS8A_KNOWLEDGE } from './physics8aKnowledge';
import { PHYSICS8A_DEEP_QUESTIONS } from './physicsDeepExpand';

const BIO_STATION_ACCENTS = ['#0F766E', '#0D9488', '#059669', '#16A34A', '#047857'] as const;
const GEO_STATION_ACCENTS = ['#0284C7', '#0369A1', '#0EA5E9', '#2563EB', '#0891B2', '#0F766E'] as const;
const HIST_STATION_ACCENTS = [
  '#9A3412',
  '#B91C1C',
  '#92400E',
  '#9F1239',
  '#B45309',
  '#BE123C',
  '#881337',
  '#78350F',
] as const;
const PHYS_STATION_ACCENTS = ['#1E40AF', '#0369A1', '#0E7490', '#3730A3', '#1D4ED8', '#0F766E'] as const;
const ENG_STATION_ACCENTS = [
  '#7C3AED',
  '#6D28D9',
  '#8B5CF6',
  '#9333EA',
  '#4F46E5',
  '#6366F1',
  '#7E22CE',
  '#5B21B6',
  '#4338CA',
] as const;
const CHN_STATION_ACCENTS = [
  '#B45309',
  '#D97706',
  '#C2410C',
  '#EA580C',
  '#9A3412',
  '#A16207',
  '#B91C1C',
  '#92400E',
] as const;
const MATH_STATION_ACCENTS = [
  '#1D4ED8',
  '#2563EB',
  '#3B82F6',
  '#4338CA',
  '#1E40AF',
  '#0284C7',
  '#0369A1',
  '#4F46E5',
  '#3730A3',
] as const;

const CHEST_COINS_BY_STEP = [8, 10, 12] as const;
const BOSS_QUESTION_TARGET = 6;
const MAX_KP_LEVEL_QUESTIONS = 10;

/**
 * Parallel track entry nodes unlocked from day 1 alongside each subject's first node:
 * - English grammar track (`eng-en-k01`) so students can drill grammar alongside vocabulary
 * - Math Ch13-Ch18 deep mastery track (`math-sx-k01`, Station 1) for 45-card walkthrough & L1-L3 drills
 * - Math Ch13-Ch18 L1 zero-foundation track (`math-l1-ch13-1`, Station 7) for foundation building
 * - Math Q18-Q25 solution decomposition track (`math-sol-cong-1`, Station 9) for structured-problem mastery
 * - Math V01-V10 final mock exam track (`math-v01-p1`, Station 11) for comprehensive exam simulation
 */
const PARALLEL_ENTRY_LEVEL_IDS = new Set<string>([
  'eng-en-k01',
  'math-sx-k01',
  'math-l1-ch13-1',
  'math-sol-cong-1',
  'math-v01-p1',
]);

const SUBJECT_TO_BLOCK: Record<QuestSubjectTab, StudyBlockId> = {
  bio: 'block1_biogeo',
  geo: 'block1_biogeo',
  history: 'block5_rotate',
  physics: 'block5_rotate',
  chinese: 'block2_chinese',
  math: 'block3_math',
  english: 'block4_english',
};

const TAB_TO_SUBJECT_KEYS: Record<QuestSubjectTab, SubjectKey[]> = {
  bio: ['bio'],
  geo: ['geo'],
  history: ['history'],
  physics: ['physics'],
  english: ['english'],
  chinese: ['chinese'],
  math: ['math'],
};

/** Map a QuestSubjectTab to its underlying StudyBlockId for DailyReceipt aggregation. */
export function getBlockIdForSubject(subject: QuestSubjectTab): StudyBlockId {
  return SUBJECT_TO_BLOCK[subject];
}

function questionDifficultyRank(q: DrillQuestion): number {
  if (q.kind === 'history_hunt') return -1;
  if (q.kind === 'occlusion') return 2;
  if (q.level === 'L1') return 0;
  if (q.level === 'L2') return 1;
  if (q.level === 'L3') return 3;
  return 1;
}

function estimateLessonMinutes(qCount: number, diagCount: number = 0, hasPhet: boolean = false): number {
  return Math.max(
    4,
    Math.min(
      8,
      Math.round(qCount * 0.75 + (diagCount > 0 ? 1.5 : 1) + (hasPhet ? 1.5 : 0))
    )
  );
}

function splitBalancedTwo<T>(items: readonly T[]): [T[], T[]] {
  const firstLen = Math.ceil(items.length / 2);
  return [items.slice(0, firstLen), items.slice(firstLen)];
}

function splitIntoChunksBySizes<T>(items: readonly T[], sizes: readonly number[]): T[][] {
  const chunks: T[][] = [];
  let cursor = 0;
  for (const size of sizes) {
    if (cursor >= items.length) break;
    chunks.push(items.slice(cursor, cursor + size));
    cursor += size;
  }
  if (cursor < items.length) {
    chunks.push(items.slice(cursor));
  }
  return chunks.filter((c) => c.length > 0);
}

function extractBracketTopic(prompt: string, fallback: string): string {
  const match = prompt.match(/【[^·】]*·\s*([^】()（）]+)(?:[（(][^】]*[）)])?】/);
  const topic = match?.[1]?.trim();
  return topic && topic.length > 0 ? topic : fallback;
}

function buildChestsForStation(
  subject: QuestSubjectTab,
  stationId: string,
  levels: LevelNode[]
): MilestoneChest[] {
  const chests: MilestoneChest[] = [];
  for (let i = 2; i < levels.length; i += 3) {
    const anchor = levels[i];
    if (!anchor) continue;
    const reqLevels = levels.slice(i - 2, i + 1).map((l) => l.id);
    const chestNo = chests.length + 1;
    const chestCoins =
      CHEST_COINS_BY_STEP[Math.min(chestNo - 1, CHEST_COINS_BY_STEP.length - 1)] ?? 10;
    chests.push({
      id: `${stationId}-chest-${chestNo}`,
      subject,
      stationId,
      afterLevelId: anchor.id,
      title: `阶段能量宝箱 · 第 ${chestNo} 箱`,
      coins: chestCoins,
      requiredLevelIds: reqLevels,
    });
  }
  return chests;
}

/** Pick up to `targetCount` interleaved cross-level questions for a station Boss challenge. */
function pickInterleavedBossQuestions(
  levels: LevelNode[],
  targetCount: number = BOSS_QUESTION_TARGET,
  preferHigherLevel: boolean = false
): string[] {
  const buckets = levels.map((lvl) => {
    const ids = [...lvl.questionIds];
    if (preferHigherLevel) {
      ids.sort((a, b) => {
        const qa = QUESTION_BY_ID[a];
        const qb = QUESTION_BY_ID[b];
        const ra = qa ? questionDifficultyRank(qa) : 0;
        const rb = qb ? questionDifficultyRank(qb) : 0;
        return rb - ra;
      });
    }
    return ids;
  });

  const picked: string[] = [];
  const seen = new Set<string>();
  let round = 0;
  while (picked.length < targetCount) {
    let addedInRound = false;
    for (const bucket of buckets) {
      if (picked.length >= targetCount) break;
      const candidate = bucket[round];
      if (candidate && !seen.has(candidate)) {
        seen.add(candidate);
        picked.push(candidate);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }
  return picked;
}

function buildKnowledgeStations(
  subject: KnowledgeSubject,
  kps: KnowledgePoint[],
  questions: DrillQuestion[],
  accents: readonly string[]
): StationGroup[] {
  const sortedKps = [...kps].sort((a, b) => a.order - b.order);
  const questionsByKp = new Map<string, DrillQuestion[]>();
  for (const q of questions) {
    if (!q.kpId) continue;
    const arr = questionsByKp.get(q.kpId) ?? [];
    arr.push(q);
    questionsByKp.set(q.kpId, arr);
  }

  const chapterOrder: string[] = [];
  const chapterKps = new Map<string, KnowledgePoint[]>();
  for (const kp of sortedKps) {
    if (!chapterKps.has(kp.chapter)) {
      chapterOrder.push(kp.chapter);
      chapterKps.set(kp.chapter, []);
    }
    chapterKps.get(kp.chapter)!.push(kp);
  }

  return chapterOrder.map((chapter, idx) => {
    const stationOrder = idx + 1;
    const stationId = `${subject}-st-${stationOrder}`;
    const list = chapterKps.get(chapter) ?? [];
    const accent = accents[idx % accents.length] ?? '#0F766E';
    const levels: LevelNode[] = [];

    for (const kp of list) {
      const rawQs = questionsByKp.get(kp.id) ?? [];
      const sortedQs = [...rawQs].sort(
        (a, b) => questionDifficultyRank(a) - questionDifficultyRank(b)
      );
      const diagSet = new Set<string>();
      if (kp.diagramId) diagSet.add(kp.diagramId);
      for (const q of sortedQs) {
        if (q.kind === 'occlusion') {
          diagSet.add(q.diagramId);
        }
      }
      const diagramIds = Array.from(diagSet);
      const diagSuffix = diagramIds.length > 0 ? ` · ${diagramIds.length} 张识图` : '';
      const phetSuffix = kp.phetTaskId ? ' · 含PhET实验' : '';
      const baseId = `${subject}-${kp.id.toLowerCase()}`;

      if (sortedQs.length <= MAX_KP_LEVEL_QUESTIONS) {
        levels.push({
          id: baseId,
          subject,
          stationId,
          stationTitle: chapter,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: kp.title,
          subtitle: `${kp.section} · ${sortedQs.length} 题${diagSuffix}${phetSuffix}`,
          estMinutes: estimateLessonMinutes(
            sortedQs.length,
            diagramIds.length,
            Boolean(kp.phetTaskId)
          ),
          kind: 'lesson',
          kpId: kp.id,
          diagramIds: diagramIds.length > 0 ? diagramIds : undefined,
          questionIds: sortedQs.map((q) => q.id),
          physicsTaskId: kp.phetTaskId,
          unitIndex: stationOrder,
        });
      } else {
        // Keep all interactive core items (history_hunt + occlusion) on the canonical legacy level ID
        const coreQs = sortedQs.filter(
          (q) => q.kind === 'history_hunt' || q.kind === 'occlusion'
        );
        const regularQs = sortedQs.filter(
          (q) => q.kind !== 'history_hunt' && q.kind !== 'occlusion'
        );
        const useThreeParts = sortedQs.length > MAX_KP_LEVEL_QUESTIONS * 2;
        const targetPart1 = Math.max(
          coreQs.length,
          useThreeParts ? Math.ceil(sortedQs.length / 3) : Math.ceil(sortedQs.length / 2)
        );
        const regularForPart1 = Math.max(0, targetPart1 - coreQs.length);
        const part1Qs = [...coreQs, ...regularQs.slice(0, regularForPart1)].sort(
          (a, b) => questionDifficultyRank(a) - questionDifficultyRank(b)
        );
        const remainingRegular = regularQs.slice(regularForPart1);
        const [part2Qs, part3Qs] = useThreeParts
          ? splitBalancedTwo(remainingRegular)
          : [remainingRegular, [] as DrillQuestion[]];

        levels.push({
          id: baseId,
          subject,
          stationId,
          stationTitle: chapter,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: kp.title,
          subtitle: `${kp.section}（核心精练）· ${part1Qs.length} 题${diagSuffix}${phetSuffix}`,
          estMinutes: estimateLessonMinutes(
            part1Qs.length,
            diagramIds.length,
            Boolean(kp.phetTaskId)
          ),
          kind: 'lesson',
          kpId: kp.id,
          diagramIds: diagramIds.length > 0 ? diagramIds : undefined,
          questionIds: part1Qs.map((q) => q.id),
          physicsTaskId: kp.phetTaskId,
          unitIndex: stationOrder,
        });

        if (part2Qs.length > 0) {
          levels.push({
            id: `${baseId}-p2`,
            subject,
            stationId,
            stationTitle: chapter,
            indexInStation: levels.length + 1,
            globalIndex: 0,
            title: `${kp.title}（拔高进阶）`,
            subtitle: `${kp.section}（综合拓展）· ${part2Qs.length} 题`,
            estMinutes: estimateLessonMinutes(part2Qs.length),
            kind: 'lesson',
            kpId: kp.id,
            questionIds: part2Qs.map((q) => q.id),
            unitIndex: stationOrder,
          });
        }

        if (part3Qs.length > 0) {
          levels.push({
            id: `${baseId}-p3`,
            subject,
            stationId,
            stationTitle: chapter,
            indexInStation: levels.length + 1,
            globalIndex: 0,
            title: `${kp.title}（压轴冲刺）`,
            subtitle: `${kp.section}（分层攻坚）· ${part3Qs.length} 题`,
            estMinutes: estimateLessonMinutes(part3Qs.length),
            kind: 'lesson',
            kpId: kp.id,
            questionIds: part3Qs.map((q) => q.id),
            unitIndex: stationOrder,
          });
        }
      }
    }

    let bossLevel: LevelNode | undefined;
    if (levels.length >= 2) {
      const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, true);
      const bossDiagSet = new Set<string>();
      for (const qId of bossQIds) {
        const q = QUESTION_BY_ID[qId];
        if (q && q.kind === 'occlusion') {
          bossDiagSet.add(q.diagramId);
        }
      }

      bossLevel = {
        id: `${stationId}-boss`,
        subject,
        stationId,
        stationTitle: chapter,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: `${chapter} · 守关 Boss`,
        subtitle: `跨节交错综合挑战 · ${bossQIds.length} 题`,
        estMinutes: 6,
        kind: 'boss',
        diagramIds: bossDiagSet.size > 0 ? Array.from(bossDiagSet) : undefined,
        questionIds: bossQIds,
        unitIndex: stationOrder,
      };
    }

    const totalQs = levels.reduce((sum, l) => sum + l.questionIds.length, 0);
    return {
      id: stationId,
      subject,
      order: stationOrder,
      title: `第 ${stationOrder} 站 · ${chapter}`,
      subtitle: `${levels.length} 个微关 · 共 ${totalQs} 题`,
      accent,
      levels,
      chests: buildChestsForStation(subject, stationId, levels),
      bossLevel,
    };
  });
}

function buildEnglishStations(): StationGroup[] {
  const weekOrder: string[] = [];
  const wordsByWeek = new Map<string, typeof ENGLISH_220_WORDS>();
  for (const w of ENGLISH_220_WORDS) {
    if (!wordsByWeek.has(w.weekLabel)) {
      weekOrder.push(w.weekLabel);
      wordsByWeek.set(w.weekLabel, []);
    }
    wordsByWeek.get(w.weekLabel)!.push(w);
  }

  const vocabStations: StationGroup[] = weekOrder.map((weekLabel, wIdx) => {
    const stationOrder = wIdx + 1;
    const stationId = `eng-st-${stationOrder}`;
    const words = wordsByWeek.get(weekLabel) ?? [];
    const accent = ENG_STATION_ACCENTS[wIdx % ENG_STATION_ACCENTS.length] ?? '#7C3AED';
    const levels: LevelNode[] = [];

    if (weekLabel === '不规则动词') {
      // 25 irregular verbs -> 5 levels of 5 words each
      for (let i = 0; i < words.length; i += 5) {
        const chunk = words.slice(i, i + 5);
        const groupNo = Math.floor(i / 5) + 1;
        const preview = chunk
          .slice(0, 3)
          .map((w) => w.word)
          .join(' / ');
        levels.push({
          id: `eng-irr-${String(groupNo).padStart(2, '0')}`,
          subject: 'english',
          stationId,
          stationTitle: weekLabel,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: `不规则动词 · 第 ${groupNo} 组`,
          subtitle: `${chunk.length} 词（${preview}…）`,
          estMinutes: 6,
          kind: 'lesson',
          questionIds: chunk.map((w) => w.id),
          unitIndex: stationOrder,
        });
      }
    } else {
      // Group by day chapter (W1D1..W4D5, 11 words each) and split 5 + 6 -> 10 levels/week
      const dayOrder: string[] = [];
      const wordsByDay = new Map<string, typeof ENGLISH_220_WORDS>();
      for (const w of words) {
        if (!wordsByDay.has(w.chapter)) {
          dayOrder.push(w.chapter);
          wordsByDay.set(w.chapter, []);
        }
        wordsByDay.get(w.chapter)!.push(w);
      }

      for (let dIdx = 0; dIdx < dayOrder.length; dIdx++) {
        const dayChap = dayOrder[dIdx]!;
        const dayWords = wordsByDay.get(dayChap) ?? [];
        const dayCode = `w${stationOrder}d${dIdx + 1}`;
        const splitAt = Math.floor(dayWords.length / 2); // 11 -> 5 and 6
        const parts = [
          { suffix: 'a', label: '上', slice: dayWords.slice(0, splitAt) },
          { suffix: 'b', label: '下', slice: dayWords.slice(splitAt) },
        ];
        for (const part of parts) {
          if (part.slice.length === 0) continue;
          const preview = part.slice
            .slice(0, 3)
            .map((w) => w.word)
            .join(' / ');
          levels.push({
            id: `eng-${dayCode}-${part.suffix}`,
            subject: 'english',
            stationId,
            stationTitle: weekLabel,
            indexInStation: levels.length + 1,
            globalIndex: 0,
            title: `${weekLabel} Day ${dIdx + 1}（${part.label}）`,
            subtitle: `${part.slice.length} 词（${preview}…）`,
            estMinutes: 6,
            kind: 'lesson',
            questionIds: part.slice.map((w) => w.id),
            unitIndex: stationOrder,
          });
        }
      }
    }

    const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, false);
    const bossLevel: LevelNode = {
      id: `${stationId}-boss`,
      subject: 'english',
      stationId,
      stationTitle: weekLabel,
      indexInStation: levels.length + 1,
      globalIndex: 0,
      title: `${weekLabel} · 词汇混测 Boss`,
      subtitle: `听音拼写终极复检 · ${bossQIds.length} 词`,
      estMinutes: 6,
      kind: 'boss',
      questionIds: bossQIds,
      unitIndex: stationOrder,
    };

    const stationTitle =
      weekLabel === '不规则动词'
        ? `第 ${stationOrder} 站 · 八上高频不规则动词`
        : `第 ${stationOrder} 站 · ${weekLabel} 核心高频词`;

    return {
      id: stationId,
      subject: 'english',
      order: stationOrder,
      title: stationTitle,
      subtitle: `${levels.length} 个微关 · 共 ${words.length} 词`,
      accent,
      levels,
      chests: buildChestsForStation('english', stationId, levels),
      bossLevel,
    };
  });

  // Stations 6-9: Grammar, Collocation/Word-form, Cloze & Dialogue, Micro-Reading (220 questions)
  const grammarQsByKp = new Map<string, DrillQuestion[]>();
  for (const q of ENGLISH8A_GRAMMAR_QUESTIONS) {
    if (!q.kpId) continue;
    const arr = grammarQsByKp.get(q.kpId) ?? [];
    arr.push(q);
    grammarQsByKp.set(q.kpId, arr);
  }

  const grammarStations: StationGroup[] = [];
  const sortedEngKps = [...ENGLISH8A_KNOWLEDGE_POINTS].sort((a, b) => a.order - b.order);

  // Station 6: Grammar & Core Sentence Patterns (EN-K01..EN-K08, 70 questions)
  {
    const stationOrder = vocabStations.length + 1;
    const stationId = `eng-st-${stationOrder}`;
    const stationTitle = '语法与核心句型';
    const accent = ENG_STATION_ACCENTS[(stationOrder - 1) % ENG_STATION_ACCENTS.length] ?? '#6366F1';
    const st6Kps = sortedEngKps.filter((kp) => kp.chapter === stationTitle);
    const levels: LevelNode[] = [];

    for (const kp of st6Kps) {
      const qs = grammarQsByKp.get(kp.id) ?? [];
      const baseId = `eng-${kp.id.toLowerCase()}`;
      if (qs.length <= 8) {
        levels.push({
          id: baseId,
          subject: 'english',
          stationId,
          stationTitle,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: kp.title,
          subtitle: `${kp.section} · ${qs.length} 题`,
          estMinutes: estimateLessonMinutes(qs.length),
          kind: 'lesson',
          kpId: kp.id,
          questionIds: qs.map((q) => q.id),
          unitIndex: stationOrder,
        });
      } else {
        const [part1, part2] = splitBalancedTwo(qs);
        levels.push({
          id: baseId,
          subject: 'english',
          stationId,
          stationTitle,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: `${kp.title}（基础）`,
          subtitle: `${kp.section} · ${part1.length} 题`,
          estMinutes: estimateLessonMinutes(part1.length),
          kind: 'lesson',
          kpId: kp.id,
          questionIds: part1.map((q) => q.id),
          unitIndex: stationOrder,
        });
        if (part2.length > 0) {
          levels.push({
            id: `${baseId}-p2`,
            subject: 'english',
            stationId,
            stationTitle,
            indexInStation: levels.length + 1,
            globalIndex: 0,
            title: `${kp.title}（进阶）`,
            subtitle: `${kp.section} · ${part2.length} 题`,
            estMinutes: estimateLessonMinutes(part2.length),
            kind: 'lesson',
            kpId: kp.id,
            questionIds: part2.map((q) => q.id),
            unitIndex: stationOrder,
          });
        }
      }
    }

    const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, true);
    const totalQs = levels.reduce((sum, l) => sum + l.questionIds.length, 0);
    grammarStations.push({
      id: stationId,
      subject: 'english',
      order: stationOrder,
      title: `第 ${stationOrder} 站 · 八上核心语法与句型`,
      subtitle: `${levels.length} 个微关 · 共 ${totalQs} 题`,
      accent,
      levels,
      chests: buildChestsForStation('english', stationId, levels),
      bossLevel: {
        id: `${stationId}-boss`,
        subject: 'english',
        stationId,
        stationTitle,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: '核心语法句型 · 守关 Boss',
        subtitle: `U1–U10 语法综合挑战 · ${bossQIds.length} 题`,
        estMinutes: 6,
        kind: 'boss',
        questionIds: bossQIds,
        unitIndex: stationOrder,
      },
    });
  }

  // Station 7: Collocations & Word-Form Fill (EN-K09, 50 questions: 25 fill + 25 mc)
  {
    const stationOrder = vocabStations.length + 2;
    const stationId = `eng-st-${stationOrder}`;
    const stationTitle = '短语搭配与词形填空';
    const accent = ENG_STATION_ACCENTS[(stationOrder - 1) % ENG_STATION_ACCENTS.length] ?? '#7E22CE';
    const k09Qs = grammarQsByKp.get('EN-K09') ?? [];
    const fillQs = k09Qs.filter((q) => q.kind === 'fill');
    const mcQs = k09Qs.filter((q) => q.kind !== 'fill');
    const levels: LevelNode[] = [];

    const fillChunks = splitIntoChunksBySizes(fillQs, [6, 6, 6, 7]);
    fillChunks.forEach((chunk, idx) => {
      levels.push({
        id: `eng-en-k09-f${idx + 1}`,
        subject: 'english',
        stationId,
        stationTitle,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: `词形变换填空 · 第 ${idx + 1} 组`,
        subtitle: `所给词适当形式填空 · ${chunk.length} 题`,
        estMinutes: estimateLessonMinutes(chunk.length),
        kind: 'lesson',
        kpId: 'EN-K09',
        questionIds: chunk.map((q) => q.id),
        unitIndex: stationOrder,
      });
    });

    const mcChunks = splitIntoChunksBySizes(mcQs, [6, 6, 6, 7]);
    mcChunks.forEach((chunk, idx) => {
      levels.push({
        id: `eng-en-k09-c${idx + 1}`,
        subject: 'english',
        stationId,
        stationTitle,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: `八上高频短语搭配 · 第 ${idx + 1} 组`,
        subtitle: `语境固定短语与易混辨析 · ${chunk.length} 题`,
        estMinutes: estimateLessonMinutes(chunk.length),
        kind: 'lesson',
        kpId: 'EN-K09',
        questionIds: chunk.map((q) => q.id),
        unitIndex: stationOrder,
      });
    });

    const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, true);
    const totalQs = levels.reduce((sum, l) => sum + l.questionIds.length, 0);
    grammarStations.push({
      id: stationId,
      subject: 'english',
      order: stationOrder,
      title: `第 ${stationOrder} 站 · 短语搭配与词形填空`,
      subtitle: `${levels.length} 个微关 · 共 ${totalQs} 题`,
      accent,
      levels,
      chests: buildChestsForStation('english', stationId, levels),
      bossLevel: {
        id: `${stationId}-boss`,
        subject: 'english',
        stationId,
        stationTitle,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: '短语与词形 · 守关 Boss',
        subtitle: `词形填空 + 短语辨析混测 · ${bossQIds.length} 题`,
        estMinutes: 6,
        kind: 'boss',
        questionIds: bossQIds,
        unitIndex: stationOrder,
      },
    });
  }

  // Station 8: Cloze & Situational Dialogue (EN-K10 25 + EN-K11 25 = 50 questions)
  {
    const stationOrder = vocabStations.length + 3;
    const stationId = `eng-st-${stationOrder}`;
    const stationTitle = '完形填空与补全对话';
    const accent = ENG_STATION_ACCENTS[(stationOrder - 1) % ENG_STATION_ACCENTS.length] ?? '#5B21B6';
    const clozeQs = grammarQsByKp.get('EN-K10') ?? [];
    const dialogueQs = grammarQsByKp.get('EN-K11') ?? [];
    const levels: LevelNode[] = [];

    for (let i = 0; i < clozeQs.length; i += 5) {
      const chunk = clozeQs.slice(i, i + 5);
      const passageNo = Math.floor(i / 5) + 1;
      const topic = extractBracketTopic(chunk[0]?.prompt ?? '', `第 ${passageNo} 篇`);
      levels.push({
        id: `eng-en-k10-p${passageNo}`,
        subject: 'english',
        stationId,
        stationTitle,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: `微完形 · ${topic}`,
        subtitle: `上下文语篇线索连贯选词 · ${chunk.length} 题`,
        estMinutes: estimateLessonMinutes(chunk.length),
        kind: 'lesson',
        kpId: 'EN-K10',
        questionIds: chunk.map((q) => q.id),
        unitIndex: stationOrder,
      });
    }

    for (let i = 0; i < dialogueQs.length; i += 5) {
      const chunk = dialogueQs.slice(i, i + 5);
      const groupNo = Math.floor(i / 5) + 1;
      levels.push({
        id: `eng-en-k11-p${groupNo}`,
        subject: 'english',
        stationId,
        stationTitle,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: `补全对话 · 第 ${groupNo} 组`,
        subtitle: `高频交际套路与礼貌应答 · ${chunk.length} 题`,
        estMinutes: estimateLessonMinutes(chunk.length),
        kind: 'lesson',
        kpId: 'EN-K11',
        questionIds: chunk.map((q) => q.id),
        unitIndex: stationOrder,
      });
    }

    const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, true);
    const totalQs = levels.reduce((sum, l) => sum + l.questionIds.length, 0);
    grammarStations.push({
      id: stationId,
      subject: 'english',
      order: stationOrder,
      title: `第 ${stationOrder} 站 · 完形填空与补全对话`,
      subtitle: `${levels.length} 个微关 · 共 ${totalQs} 题`,
      accent,
      levels,
      chests: buildChestsForStation('english', stationId, levels),
      bossLevel: {
        id: `${stationId}-boss`,
        subject: 'english',
        stationId,
        stationTitle,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: '完形与对话 · 守关 Boss',
        subtitle: `语篇逻辑与交际应答综合 · ${bossQIds.length} 题`,
        estMinutes: 6,
        kind: 'boss',
        questionIds: bossQIds,
        unitIndex: stationOrder,
      },
    });
  }

  // Station 9: Micro-Reading Comprehension (EN-K12, 10 passages x 5 = 50 questions)
  {
    const stationOrder = vocabStations.length + 4;
    const stationId = `eng-st-${stationOrder}`;
    const stationTitle = '微语段阅读理解';
    const accent = ENG_STATION_ACCENTS[(stationOrder - 1) % ENG_STATION_ACCENTS.length] ?? '#4338CA';
    const readingQs = grammarQsByKp.get('EN-K12') ?? [];
    const levels: LevelNode[] = [];

    for (let i = 0; i < readingQs.length; i += 5) {
      const chunk = readingQs.slice(i, i + 5);
      const passageNo = Math.floor(i / 5) + 1;
      const topic = extractBracketTopic(chunk[0]?.prompt ?? '', `第 ${passageNo} 篇`);
      levels.push({
        id: `eng-en-k12-p${passageNo}`,
        subject: 'english',
        stationId,
        stationTitle,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: `微阅读 · ${topic}`,
        subtitle: `细节定位 / 词义猜测 / 推理主旨 · ${chunk.length} 题`,
        estMinutes: estimateLessonMinutes(chunk.length),
        kind: 'lesson',
        kpId: 'EN-K12',
        questionIds: chunk.map((q) => q.id),
        unitIndex: stationOrder,
      });
    }

    const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, true);
    const totalQs = levels.reduce((sum, l) => sum + l.questionIds.length, 0);
    grammarStations.push({
      id: stationId,
      subject: 'english',
      order: stationOrder,
      title: `第 ${stationOrder} 站 · 微语段阅读理解`,
      subtitle: `${levels.length} 篇主题短文 · 共 ${totalQs} 题`,
      accent,
      levels,
      chests: buildChestsForStation('english', stationId, levels),
      bossLevel: {
        id: `${stationId}-boss`,
        subject: 'english',
        stationId,
        stationTitle,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: '微语段阅读 · 守关 Boss',
        subtitle: `跨篇阅读推理综合抽测 · ${bossQIds.length} 题`,
        estMinutes: 6,
        kind: 'boss',
        questionIds: bossQIds,
        unitIndex: stationOrder,
      },
    });
  }

  return [...vocabStations, ...grammarStations];
}

function buildChineseStations(): StationGroup[] {
  const allChineseQs: DrillQuestion[] = [
    ...CHINESE8A_POETRY_CARDS,
    ...CHINESE8A_OBJECTIVES,
    ...CHINESE8A_DEEP_QUESTIONS,
  ];
  const qsByKp = new Map<string, DrillQuestion[]>();
  for (const q of allChineseQs) {
    if (!q.kpId) continue;
    const arr = qsByKp.get(q.kpId) ?? [];
    arr.push(q);
    qsByKp.set(q.kpId, arr);
  }

  const sortedKps = [...CHINESE8A_KNOWLEDGE_POINTS].sort((a, b) => a.order - b.order);
  const chapterOrder: string[] = [];
  const chapterKps = new Map<string, typeof sortedKps>();
  for (const kp of sortedKps) {
    if (!chapterKps.has(kp.chapter)) {
      chapterOrder.push(kp.chapter);
      chapterKps.set(kp.chapter, []);
    }
    chapterKps.get(kp.chapter)!.push(kp);
  }

  return chapterOrder.map((chapter, idx) => {
    const stationOrder = idx + 1;
    const stationId = `ch-st-${stationOrder}`;
    const list = chapterKps.get(chapter) ?? [];
    const accent = CHN_STATION_ACCENTS[idx % CHN_STATION_ACCENTS.length] ?? '#B45309';
    const cleanStationName = chapter.replace(/^第\s*\d+\s*站\s*·\s*/, '').trim() || chapter;
    const levels: LevelNode[] = [];

    for (const kp of list) {
      const rawQs = qsByKp.get(kp.id) ?? [];
      if (rawQs.length === 0) continue;

      const poems = rawQs.filter((q) => q.kind === 'poetry_self_check');
      const objs = rawQs
        .filter((q) => q.kind !== 'poetry_self_check')
        .sort((a, b) => questionDifficultyRank(a) - questionDifficultyRank(b));
      const baseId = `ch-${kp.id.toLowerCase()}`;

      // Stations 4 & 5 (poem-heavy KPs): group poetry handwriting cards together (4-7 lines/level)
      // and group objective appreciation questions together (split into -app & -app-p2 when > 8 Qs)
      if (poems.length >= 3 && objs.length >= 3) {
        levels.push({
          id: `${baseId}-poem`,
          subject: 'chinese',
          stationId,
          stationTitle: cleanStationName,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: `${kp.title} · 名句默写`,
          subtitle: `${kp.section} · ${poems.length} 句手写自查`,
          estMinutes: estimateLessonMinutes(poems.length),
          kind: 'lesson',
          kpId: kp.id,
          questionIds: poems.map((q) => q.id),
          unitIndex: stationOrder,
        });
        if (objs.length <= 8) {
          levels.push({
            id: `${baseId}-app`,
            subject: 'chinese',
            stationId,
            stationTitle: cleanStationName,
            indexInStation: levels.length + 1,
            globalIndex: 0,
            title: `${kp.title} · 鉴赏辨析`,
            subtitle: `${kp.section} · ${objs.length} 道客观题`,
            estMinutes: estimateLessonMinutes(objs.length),
            kind: 'lesson',
            kpId: kp.id,
            questionIds: objs.map((q) => q.id),
            unitIndex: stationOrder,
          });
        } else {
          const [app1, app2] = splitBalancedTwo(objs);
          levels.push({
            id: `${baseId}-app`,
            subject: 'chinese',
            stationId,
            stationTitle: cleanStationName,
            indexInStation: levels.length + 1,
            globalIndex: 0,
            title: `${kp.title} · 鉴赏辨析（基础）`,
            subtitle: `${kp.section} · ${app1.length} 道客观题`,
            estMinutes: estimateLessonMinutes(app1.length),
            kind: 'lesson',
            kpId: kp.id,
            questionIds: app1.map((q) => q.id),
            unitIndex: stationOrder,
          });
          if (app2.length > 0) {
            levels.push({
              id: `${baseId}-app-p2`,
              subject: 'chinese',
              stationId,
              stationTitle: cleanStationName,
              indexInStation: levels.length + 1,
              globalIndex: 0,
              title: `${kp.title} · 鉴赏辨析（拔高）`,
              subtitle: `${kp.section} · ${app2.length} 道客观题`,
              estMinutes: estimateLessonMinutes(app2.length),
              kind: 'lesson',
              kpId: kp.id,
              questionIds: app2.map((q) => q.id),
              unitIndex: stationOrder,
            });
          }
        }
        continue;
      }

      // Classical prose, language foundation, classics & reading KPs:
      // keep MC items first so knowledge card learn flow triggers cleanly, with any prose quote appended.
      const combined = [...objs, ...poems];
      if (combined.length <= 8) {
        const poemSuffix = poems.length > 0 ? `（含 ${poems.length} 句默写）` : '';
        levels.push({
          id: baseId,
          subject: 'chinese',
          stationId,
          stationTitle: cleanStationName,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: kp.title,
          subtitle: `${kp.section} · ${combined.length} 题${poemSuffix}`,
          estMinutes: estimateLessonMinutes(combined.length),
          kind: 'lesson',
          kpId: kp.id,
          questionIds: combined.map((q) => q.id),
          unitIndex: stationOrder,
        });
      } else if (combined.length <= 16) {
        const [part1, part2] = splitBalancedTwo(combined);
        levels.push({
          id: baseId,
          subject: 'chinese',
          stationId,
          stationTitle: cleanStationName,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: `${kp.title}（基础精练）`,
          subtitle: `${kp.section} · ${part1.length} 题`,
          estMinutes: estimateLessonMinutes(part1.length),
          kind: 'lesson',
          kpId: kp.id,
          questionIds: part1.map((q) => q.id),
          unitIndex: stationOrder,
        });
        if (part2.length > 0) {
          const p2Poems = part2.filter((q) => q.kind === 'poetry_self_check').length;
          const poemSuffix = p2Poems > 0 ? `（含 ${p2Poems} 句默写）` : '';
          levels.push({
            id: `${baseId}-p2`,
            subject: 'chinese',
            stationId,
            stationTitle: cleanStationName,
            indexInStation: levels.length + 1,
            globalIndex: 0,
            title: `${kp.title}（拔高综合）`,
            subtitle: `${kp.section} · ${part2.length} 题${poemSuffix}`,
            estMinutes: estimateLessonMinutes(part2.length),
            kind: 'lesson',
            kpId: kp.id,
            questionIds: part2.map((q) => q.id),
            unitIndex: stationOrder,
          });
        }
      } else {
        const firstLen = Math.ceil(combined.length / 3);
        const part1 = combined.slice(0, firstLen);
        const [part2, part3] = splitBalancedTwo(combined.slice(firstLen));
        levels.push({
          id: baseId,
          subject: 'chinese',
          stationId,
          stationTitle: cleanStationName,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: `${kp.title}（基础精练）`,
          subtitle: `${kp.section} · ${part1.length} 题`,
          estMinutes: estimateLessonMinutes(part1.length),
          kind: 'lesson',
          kpId: kp.id,
          questionIds: part1.map((q) => q.id),
          unitIndex: stationOrder,
        });
        if (part2.length > 0) {
          const p2Poems = part2.filter((q) => q.kind === 'poetry_self_check').length;
          const poemSuffix = p2Poems > 0 ? `（含 ${p2Poems} 句默写）` : '';
          levels.push({
            id: `${baseId}-p2`,
            subject: 'chinese',
            stationId,
            stationTitle: cleanStationName,
            indexInStation: levels.length + 1,
            globalIndex: 0,
            title: `${kp.title}（拔高综合）`,
            subtitle: `${kp.section} · ${part2.length} 题${poemSuffix}`,
            estMinutes: estimateLessonMinutes(part2.length),
            kind: 'lesson',
            kpId: kp.id,
            questionIds: part2.map((q) => q.id),
            unitIndex: stationOrder,
          });
        }
        if (part3.length > 0) {
          const p3Poems = part3.filter((q) => q.kind === 'poetry_self_check').length;
          const poemSuffix = p3Poems > 0 ? `（含 ${p3Poems} 句默写）` : '';
          levels.push({
            id: `${baseId}-p3`,
            subject: 'chinese',
            stationId,
            stationTitle: cleanStationName,
            indexInStation: levels.length + 1,
            globalIndex: 0,
            title: `${kp.title}（压轴冲刺）`,
            subtitle: `${kp.section} · ${part3.length} 题${poemSuffix}`,
            estMinutes: estimateLessonMinutes(part3.length),
            kind: 'lesson',
            kpId: kp.id,
            questionIds: part3.map((q) => q.id),
            unitIndex: stationOrder,
          });
        }
      }
    }

    const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, true);
    const bossLevel: LevelNode = {
      id: `${stationId}-boss`,
      subject: 'chinese',
      stationId,
      stationTitle: cleanStationName,
      indexInStation: levels.length + 1,
      globalIndex: 0,
      title: `${cleanStationName} · 守关 Boss`,
      subtitle: `本站高频易错综合抽测 · ${bossQIds.length} 题`,
      estMinutes: 6,
      kind: 'boss',
      questionIds: bossQIds,
      unitIndex: stationOrder,
    };

    const totalQs = levels.reduce((sum, l) => sum + l.questionIds.length, 0);
    return {
      id: stationId,
      subject: 'chinese',
      order: stationOrder,
      title: `第 ${stationOrder} 站 · ${cleanStationName}`,
      subtitle: `${levels.length} 个微关 · ${list.length} 张知识卡 · 共 ${totalQs} 题`,
      accent,
      levels,
      chests: buildChestsForStation('chinese', stationId, levels),
      bossLevel,
    };
  });
}

function buildMathStations(): StationGroup[] {
  const stations: StationGroup[] = [];

  // Stations 1-6 (preserving legacy station IDs math-st-10..math-st-15):
  // Ch13-Ch18 《查漏补缺精讲》45 Knowledge Cards + 405 L1/L2/L3 Layered Drills
  const mathDeepByKp = new Map<string, DrillQuestion[]>();
  for (const q of MATH8A_DEEP_QUESTIONS) {
    if (!q.kpId) continue;
    const arr = mathDeepByKp.get(q.kpId) ?? [];
    arr.push(q);
    mathDeepByKp.set(q.kpId, arr);
  }

  const sortedMathKps = [...MATH8A_KNOWLEDGE_POINTS].sort((a, b) => a.order - b.order);
  const mathChapterOrder: string[] = [];
  const mathChapterKps = new Map<string, typeof sortedMathKps>();
  for (const kp of sortedMathKps) {
    if (!mathChapterKps.has(kp.chapter)) {
      mathChapterOrder.push(kp.chapter);
      mathChapterKps.set(kp.chapter, []);
    }
    mathChapterKps.get(kp.chapter)!.push(kp);
  }

  for (let chIdx = 0; chIdx < mathChapterOrder.length; chIdx++) {
    const chapter = mathChapterOrder[chIdx]!;
    const stationOrder = stations.length + 1;
    const stationId = `math-st-${chIdx + 10}`;
    const accent = MATH_STATION_ACCENTS[(stationOrder - 1) % MATH_STATION_ACCENTS.length] ?? '#1D4ED8';
    const kpList = mathChapterKps.get(chapter) ?? [];
    const levels: LevelNode[] = [];

    for (const kp of kpList) {
      const rawQs = mathDeepByKp.get(kp.id) ?? [];
      if (rawQs.length === 0) continue;
      const sortedQs = [...rawQs].sort(
        (a, b) => questionDifficultyRank(a) - questionDifficultyRank(b)
      );
      levels.push({
        id: `math-${kp.id.toLowerCase()}`,
        subject: 'math',
        stationId,
        stationTitle: `${chapter} · 查漏补缺精讲`,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: kp.title,
        subtitle: `${kp.section} · ${sortedQs.length} 题（精讲 + L1–L3 分层）`,
        estMinutes: estimateLessonMinutes(sortedQs.length),
        kind: 'lesson',
        kpId: kp.id,
        questionIds: sortedQs.map((q) => q.id),
        unitIndex: stationOrder,
      });
    }

    const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, true);
    const totalQs = levels.reduce((sum, l) => sum + l.questionIds.length, 0);
    stations.push({
      id: stationId,
      subject: 'math',
      order: stationOrder,
      title: `第 ${stationOrder} 站 · ${chapter}（查漏补缺精讲）`,
      subtitle: `${levels.length} 张精讲卡 · 共 ${totalQs} 题（L1–L3 分层，草稿纸演算）`,
      accent,
      levels,
      chests: buildChestsForStation('math', stationId, levels),
      bossLevel: {
        id: `${stationId}-boss`,
        subject: 'math',
        stationId,
        stationTitle: `${chapter} · 查漏补缺精讲`,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: `${chapter} · 精讲守关 Boss`,
        subtitle: `跨节 L1–L3 综合抽测 · ${bossQIds.length} 题`,
        estMinutes: 8,
        kind: 'boss',
        questionIds: bossQIds,
        unitIndex: stationOrder,
      },
    });
  }

  // Stations 7-10 (preserving legacy station IDs math-st-6..math-st-9):
  // Ch13-Ch18 L1 Foundation & Q18-Q25 Solution Decomposition
  const mathL1ByChapter = new Map<string, DrillQuestion[]>();
  for (const q of MATH8A_L1_CHAPTER_QUESTIONS) {
    const arr = mathL1ByChapter.get(q.chapter) ?? [];
    arr.push(q);
    mathL1ByChapter.set(q.chapter, arr);
  }

  const extraStationSpecs: ReadonlyArray<{
    stationId: string;
    order: number;
    shortTitle: string;
    bossTitle: string;
    bossSubtitlePrefix: string;
    chapters: ReadonlyArray<{
      chapter: string;
      idPrefix: string;
      part1Label: string;
      part2Label: string;
      splitAt?: number;
    }>;
  }> = [
    {
      stationId: 'math-st-6',
      order: 7,
      shortTitle: 'Ch13–Ch15 · 几何 L1 零基础扫盲',
      bossTitle: '几何 L1 扫盲 · 守关 Boss',
      bossSubtitlePrefix: '三角形与轴对称基础复检',
      chapters: [
        {
          chapter: 'Ch13 · 三角形基础扫盲',
          idPrefix: 'math-l1-ch13',
          part1Label: 'Ch13 三角形 · 三边与三线基础',
          part2Label: 'Ch13 三角形 · 内外角计算扫盲',
          splitAt: 8,
        },
        {
          chapter: 'Ch14 · 全等三角形基础扫盲',
          idPrefix: 'math-l1-ch14',
          part1Label: 'Ch14 全等三角形 · 概念与五判定（上）',
          part2Label: 'Ch14 全等三角形 · 判定与角平分线（下）',
          splitAt: 8,
        },
        {
          chapter: 'Ch15 · 轴对称与等腰三角形扫盲',
          idPrefix: 'math-l1-ch15',
          part1Label: 'Ch15 轴对称 · 对称坐标与垂平线',
          part2Label: 'Ch15 轴对称 · 等腰等边与30°角',
          splitAt: 7,
        },
      ],
    },
    {
      stationId: 'math-st-7',
      order: 8,
      shortTitle: 'Ch16–Ch18 · 代数 L1 零基础扫盲',
      bossTitle: '代数 L1 扫盲 · 守关 Boss',
      bossSubtitlePrefix: '整式、因式与分式基础复检',
      chapters: [
        {
          chapter: 'Ch16 · 整式乘法与公式扫盲',
          idPrefix: 'math-l1-ch16',
          part1Label: 'Ch16 整式乘法 · 幂运算与多项式乘',
          part2Label: 'Ch16 整式乘法 · 平方差与完全平方',
          splitAt: 8,
        },
        {
          chapter: 'Ch17 · 因式分解基础扫盲',
          idPrefix: 'math-l1-ch17',
          part1Label: 'Ch17 因式分解 · 概念与提公因式',
          part2Label: 'Ch17 因式分解 · 公式法分解扫盲',
          splitAt: 8,
        },
        {
          chapter: 'Ch18 · 分式基础扫盲',
          idPrefix: 'math-l1-ch18',
          part1Label: 'Ch18 分式 · 概念、有意义与约分',
          part2Label: 'Ch18 分式 · 乘除加减与负指数',
          splitAt: 8,
        },
      ],
    },
    {
      stationId: 'math-st-8',
      order: 9,
      shortTitle: 'Q18–Q25 · 几何与整式解答拆解',
      bossTitle: '几何整式解答 · 守关 Boss',
      bossSubtitlePrefix: '证明模型、将军饮马与化简综合',
      chapters: [
        {
          chapter: '解答拆解 · 全等几何证明与辅助线',
          idPrefix: 'math-sol-cong',
          part1Label: '解答拆解 · 全等隐含条件与经典模型',
          part2Label: '解答拆解 · 全等辅助线与导角计算',
        },
        {
          chapter: '解答拆解 · 轴对称与将军饮马最值',
          idPrefix: 'math-sol-sym',
          part1Label: '解答拆解 · 将军饮马与分类讨论',
          part2Label: '解答拆解 · 折叠导角与30°角连锁',
        },
        {
          chapter: '解答拆解 · 整式化简求值与因式应用',
          idPrefix: 'math-sol-poly',
          part1Label: '解答拆解 · 整式去括号与分组分解',
          part2Label: '解答拆解 · 整体代换与知二求二',
        },
      ],
    },
    {
      stationId: 'math-st-9',
      order: 10,
      shortTitle: 'Q18–Q25 · 分式与方程解答拆解',
      bossTitle: '分式方程解答 · 守关 Boss',
      bossSubtitlePrefix: '化简避增根与工程行程应用综合',
      chapters: [
        {
          chapter: '解答拆解 · 分式化简求值与避增根',
          idPrefix: 'math-sol-feval',
          part1Label: '解答拆解 · 分式通分约分与禁忌值',
          part2Label: '解答拆解 · 混合化简与规范代值',
        },
        {
          chapter: '解答拆解 · 分式方程去分母与验增根',
          idPrefix: 'math-sol-feq',
          part1Label: '解答拆解 · 去分母排雷与含参讨论',
          part2Label: '解答拆解 · 分式方程精准求解验根',
        },
        {
          chapter: '解答拆解 · 工程与行程分式方程应用',
          idPrefix: 'math-sol-fapp',
          part1Label: '解答拆解 · 工程与行程列方程建模',
          part2Label: '解答拆解 · 顺逆水与提效双检验求解',
        },
      ],
    },
  ];

  for (const spec of extraStationSpecs) {
    const stationId = spec.stationId;
    const accent = MATH_STATION_ACCENTS[(spec.order - 1) % MATH_STATION_ACCENTS.length] ?? '#0284C7';
    const levels: LevelNode[] = [];

    for (const ch of spec.chapters) {
      const chQs = mathL1ByChapter.get(ch.chapter) ?? [];
      if (chQs.length === 0) continue;
      const cut = ch.splitAt ?? Math.ceil(chQs.length / 2);
      const part1 = chQs.slice(0, cut);
      const part2 = chQs.slice(cut);

      levels.push({
        id: `${ch.idPrefix}-1`,
        subject: 'math',
        stationId,
        stationTitle: spec.shortTitle,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: ch.part1Label,
        subtitle: `${ch.chapter} · ${part1.length} 题（草稿纸演算）`,
        estMinutes: estimateLessonMinutes(part1.length),
        kind: 'lesson',
        questionIds: part1.map((q) => q.id),
        unitIndex: spec.order,
      });

      if (part2.length > 0) {
        levels.push({
          id: `${ch.idPrefix}-2`,
          subject: 'math',
          stationId,
          stationTitle: spec.shortTitle,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: ch.part2Label,
          subtitle: `${ch.chapter} · ${part2.length} 题（草稿纸演算）`,
          estMinutes: estimateLessonMinutes(part2.length),
          kind: 'lesson',
          questionIds: part2.map((q) => q.id),
          unitIndex: spec.order,
        });
      }
    }

    const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, true);
    const totalQs = levels.reduce((sum, l) => sum + l.questionIds.length, 0);
    stations.push({
      id: stationId,
      subject: 'math',
      order: spec.order,
      title: `第 ${spec.order} 站 · ${spec.shortTitle}`,
      subtitle: `${levels.length} 个微关 · 共 ${totalQs} 题（可与模拟卷并行攻克）`,
      accent,
      levels,
      chests: buildChestsForStation('math', stationId, levels),
      bossLevel: {
        id: `${stationId}-boss`,
        subject: 'math',
        stationId,
        stationTitle: spec.shortTitle,
        indexInStation: levels.length + 1,
        globalIndex: 0,
        title: spec.bossTitle,
        subtitle: `${spec.bossSubtitlePrefix} · ${bossQIds.length} 题`,
        estMinutes: 8,
        kind: 'boss',
        questionIds: bossQIds,
        unitIndex: spec.order,
      },
    });
  }

  // Stations 11-15 (preserving legacy station IDs math-st-1..math-st-5):
  // V01-V10 Final Comprehensive Mock Exam Papers
  const stationNames = [
    { title: 'V01–V02 · 排雷扫盲保底（上）', subtitle: '第一阶保底双卷 · 6 个微关（34 题）' },
    { title: 'V03–V04 · 排雷收官 & 仿真入门', subtitle: '基础过渡到南开仿真 · 6 个微关（34 题）' },
    { title: 'V05–V06 · 南开 1:1 仿真（中）', subtitle: '第二阶标准仿真双卷 · 6 个微关（34 题）' },
    { title: 'V07–V08 · 仿真收官 & 押题开启', subtitle: '高阶仿真转冲刺 · 6 个微关（34 题）' },
    { title: 'V09–V10 · 考前全真押题冲刺', subtitle: '第三阶终极压轴双卷 · 6 个微关（34 题）' },
  ] as const;

  for (let sIdx = 0; sIdx < 5; sIdx++) {
    const stationOrder = stations.length + 1;
    const stationId = `math-st-${sIdx + 1}`;
    const papers = MATH_PAPERS_META.slice(sIdx * 2, sIdx * 2 + 2);
    const metaInfo = stationNames[sIdx]!;
    const accent = MATH_STATION_ACCENTS[(stationOrder - 1) % MATH_STATION_ACCENTS.length] ?? '#1D4ED8';
    const levels: LevelNode[] = [];

    for (const paper of papers) {
      const paperQs = MATH_V1_V10_OBJECTIVES.filter((q) => q.paperCode === paper.code).sort(
        (a, b) => (a.qNo ?? 0) - (b.qNo ?? 0)
      );
      const partDefs: Array<{
        part: 1 | 2 | 3;
        label: string;
        rangeLabel: string;
        qs: typeof paperQs;
        estMinutes: number;
      }> = [
        {
          part: 1,
          label: '基础选',
          rangeLabel: 'Q1–Q6',
          qs: paperQs.filter((q) => (q.qNo ?? 0) >= 1 && (q.qNo ?? 0) <= 6),
          estMinutes: 8,
        },
        {
          part: 2,
          label: '进阶选',
          rangeLabel: 'Q7–Q12',
          qs: paperQs.filter((q) => (q.qNo ?? 0) >= 7 && (q.qNo ?? 0) <= 12),
          estMinutes: 8,
        },
        {
          part: 3,
          label: '填空冲刺',
          rangeLabel: 'Q13–Q17',
          qs: paperQs.filter((q) => (q.qNo ?? 0) >= 13 && (q.qNo ?? 0) <= 17),
          estMinutes: 9,
        },
      ];

      for (const pDef of partDefs) {
        levels.push({
          id: `math-${paper.code.toLowerCase()}-p${pDef.part}`,
          subject: 'math',
          stationId,
          stationTitle: metaInfo.title,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: `${paper.code} · ${pDef.label}（${pDef.rangeLabel}）`,
          subtitle: `${paper.title} · ${pDef.qs.length} 题（草稿纸演算）`,
          estMinutes: pDef.estMinutes,
          kind: 'lesson',
          questionIds: pDef.qs.map((q) => q.id),
          mathPaperCode: paper.code,
          mathPart: pDef.part,
          unitIndex: stationOrder,
        });
      }
    }

    const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, false);
    const bossLevel: LevelNode = {
      id: `${stationId}-boss`,
      subject: 'math',
      stationId,
      stationTitle: metaInfo.title,
      indexInStation: levels.length + 1,
      globalIndex: 0,
      title: `${metaInfo.title.split('·')[0]?.trim() ?? '双卷'} · 守关 Boss`,
      subtitle: `双卷抽题小测 · ${bossQIds.length} 题`,
      estMinutes: 8,
      kind: 'boss',
      questionIds: bossQIds,
      mathPaperCode: papers[1]?.code ?? papers[0]?.code,
      unitIndex: stationOrder,
    };

    stations.push({
      id: stationId,
      subject: 'math',
      order: stationOrder,
      title: `第 ${stationOrder} 站 · ${metaInfo.title}`,
      subtitle: metaInfo.subtitle,
      accent,
      levels,
      chests: buildChestsForStation('math', stationId, levels),
      bossLevel,
    });
  }

  return stations;
}

const RAW_STATIONS: StationGroup[] = [
  ...buildKnowledgeStations(
    'bio',
    BIO8A_KNOWLEDGE,
    [...BIO8A_OCCLUSIONS, ...BIO8A_OBJECTIVES, ...BIO8A_EXTRA_QUESTIONS],
    BIO_STATION_ACCENTS
  ),
  ...buildKnowledgeStations(
    'geo',
    GEO8A_KNOWLEDGE,
    [...GEO8A_OCCLUSIONS, ...GEO8A_OBJECTIVES, ...GEO8A_EXTRA_QUESTIONS],
    GEO_STATION_ACCENTS
  ),
  ...buildKnowledgeStations(
    'history',
    HISTORY8A_KNOWLEDGE,
    [
      ...HISTORY8A_ALL_HUNTS,
      ...HISTORY8A_OCCLUSIONS,
      ...HISTORY8A_OBJECTIVES,
      ...HISTORY8A_EXTRA_QUESTIONS,
      ...HISTORY8A_DEEP_QUESTIONS,
    ],
    HIST_STATION_ACCENTS
  ),
  ...buildKnowledgeStations(
    'physics',
    PHYSICS8A_KNOWLEDGE,
    [...PHYSICS8A_OCCLUSIONS, ...PHYSICS8A_OBJECTIVES, ...PHYSICS8A_DEEP_QUESTIONS],
    PHYS_STATION_ACCENTS
  ),
  ...buildEnglishStations(),
  ...buildChineseStations(),
  ...buildMathStations(),
];

// Assign deterministic 1-based globalIndex across all standard lesson levels (and boss nodes)
let runningGlobalIndex = 0;
const STANDARD_NODES: LevelNode[] = [];
const ALL_INDEXED_NODES: Record<string, LevelNode> = {};
const STATION_BY_ID: Record<string, StationGroup> = {};
const STANDARD_BY_SUBJECT: Record<QuestSubjectTab, LevelNode[]> = {
  bio: [],
  geo: [],
  history: [],
  physics: [],
  english: [],
  chinese: [],
  math: [],
};

for (const station of RAW_STATIONS) {
  STATION_BY_ID[station.id] = station;
  for (const level of station.levels) {
    runningGlobalIndex += 1;
    level.globalIndex = runningGlobalIndex;
    STANDARD_NODES.push(level);
    ALL_INDEXED_NODES[level.id] = level;
    STANDARD_BY_SUBJECT[level.subject].push(level);
  }
  if (station.bossLevel) {
    station.bossLevel.globalIndex = runningGlobalIndex;
    ALL_INDEXED_NODES[station.bossLevel.id] = station.bossLevel;
  }
}

/** All stations across all 7 quest tabs in deterministic curriculum order. */
export const ALL_STATIONS: StationGroup[] = RAW_STATIONS;

/** All standard short levels across the 7 quest tabs (100% disjoint cover of ALL_QUESTIONS + 4 PhET tasks). */
export const ALL_LEVEL_NODES: LevelNode[] = STANDARD_NODES;

/** O(1) lookup for every LevelNode (both standard lesson levels and station Boss levels). */
export const LEVEL_BY_ID: Record<string, LevelNode> = ALL_INDEXED_NODES;

export function getStationsBySubject(subject: QuestSubjectTab): StationGroup[] {
  return ALL_STATIONS.filter((st) => st.subject === subject);
}

function isLevelCleared(levelId: string, state: AppStateV1): boolean {
  return (state.levelProgress?.[levelId]?.completedCount ?? 0) > 0;
}

/**
 * Determine whether a level (standard or Boss) is unlocked for the student:
 * - First standard level of every subject (and parallel curriculum track entries) is always unlocked.
 * - Any already-cleared level remains unlocked.
 * - `settings.freeJumpUnlocked === true` unlocks everything immediately.
 * - Standard levels unlock once the immediately preceding standard level in the same subject is cleared.
 * - Station Boss levels unlock once all standard levels in that station are cleared (or freeJumpUnlocked).
 */
export function isLevelUnlocked(levelId: string, state: AppStateV1): boolean {
  const node = LEVEL_BY_ID[levelId];
  if (!node) return false;
  if (state.settings.freeJumpUnlocked) return true;
  if (isLevelCleared(levelId, state)) return true;

  if (node.kind === 'boss') {
    const station = STATION_BY_ID[node.stationId];
    if (!station) return false;
    return station.levels.every((lvl) => isLevelCleared(lvl.id, state));
  }

  if (PARALLEL_ENTRY_LEVEL_IDS.has(levelId)) return true;

  const subjectLevels = STANDARD_BY_SUBJECT[node.subject];
  const idx = subjectLevels.findIndex((lvl) => lvl.id === levelId);
  if (idx <= 0) return true;
  const prevLevel = subjectLevels[idx - 1];
  return prevLevel ? isLevelCleared(prevLevel.id, state) : true;
}

/** Recommend the next best level in a subject: first uncleared lesson/boss, else lowest-star level for polish. */
export function getRecommendedNextLevel(state: AppStateV1, subject: QuestSubjectTab): LevelNode {
  const rawStations = getStationsBySubject(subject);
  const stations =
    subject === 'math' && state.subjectTier?.math === 'L1'
      ? [
          ...rawStations.filter((st) => st.id === 'math-st-6' || st.id === 'math-st-7'),
          ...rawStations.filter((st) => st.id !== 'math-st-6' && st.id !== 'math-st-7'),
        ]
      : rawStations;

  for (const st of stations) {
    for (const lvl of st.levels) {
      if (!isLevelCleared(lvl.id, state)) {
        return lvl;
      }
    }
    if (st.bossLevel && !isLevelCleared(st.bossLevel.id, state)) {
      return st.bossLevel;
    }
  }

  // All levels cleared: suggest the standard level with lowest stars / accuracy for mastery polish
  const subjectLevels = STANDARD_BY_SUBJECT[subject];
  let bestCandidate = subjectLevels[0]!;
  let lowestScore = Number.POSITIVE_INFINITY;
  for (const lvl of subjectLevels) {
    const rec = state.levelProgress?.[lvl.id];
    const score = (rec?.stars ?? 0) * 1000 + (rec?.bestAccuracyPct ?? 0);
    if (score < lowestScore) {
      lowestScore = score;
      bestCandidate = lvl;
    }
  }
  return bestCandidate;
}

/**
 * Return up to 4 "revenge" review questions for a subject:
 * 1) Yesterday's first-try wrong questions in this subject
 * 2) Due FSRS cards in this subject (highest wrongCount & earliest due first)
 */
export function getRevengeQueue(
  state: AppStateV1,
  subject: QuestSubjectTab,
  now: Date = new Date()
): DrillQuestion[] {
  const subjectKeys = new Set<SubjectKey>(TAB_TO_SUBJECT_KEYS[subject]);
  const picked: DrillQuestion[] = [];
  const seen = new Set<string>();
  const MAX_ITEMS = 4;

  const pushIfMatch = (qId: string) => {
    if (picked.length >= MAX_ITEMS || seen.has(qId)) return;
    const q = QUESTION_BY_ID[qId];
    if (!q || !subjectKeys.has(q.subject)) return;
    seen.add(qId);
    picked.push(q);
  };

  // 1) Yesterday's first-try mistakes (skip if already reviewed & postponed beyond now)
  const nowMs = now.getTime();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);
  const yDaily = state.dailyRecords[yesterdayKey];
  if (yDaily) {
    for (const block of Object.values(yDaily.blockResults)) {
      if (!block) continue;
      for (const qId of block.firstTryWrongIds) {
        const rec = state.fsrsCards[qId];
        if (rec && ensureCardDates(rec.card, now).due.getTime() > nowMs) {
          continue;
        }
        pushIfMatch(qId);
      }
    }
  }

  // 2) Due FSRS cards (already sorted by highest wrongCount then earliest due)
  for (const sk of subjectKeys) {
    const dueIds = getDueQuestionIds(state.fsrsCards, now, sk);
    for (const qId of dueIds) {
      pushIfMatch(qId);
    }
  }

  return picked;
}

/**
 * Compute 4-tier Khan-style mastery summary for a subject tab's star ring:
 * - unseen: never practiced yet
 * - learning: FSRS interval < 2 days (e.g. missed / T+1 pending)
 * - familiar: first-pass correct (Review state, reps === 1, 2 <= scheduled_days < 7)
 * - mastered: confirmed across reviews (reps >= 2 with scheduled_days >= 2) or rated easy (scheduled_days >= 7)
 */
export function computeSubjectMastery(
  state: AppStateV1,
  subject: QuestSubjectTab
): SubjectMasterySummary {
  const subjectLevels = STANDARD_BY_SUBJECT[subject];
  let total = 0;
  let unseen = 0;
  let learning = 0;
  let familiar = 0;
  let mastered = 0;

  const seenQuestions = new Set<string>();
  for (const lvl of subjectLevels) {
    for (const qId of lvl.questionIds) {
      if (seenQuestions.has(qId)) continue;
      seenQuestions.add(qId);
      total += 1;

      const rec = state.fsrsCards[qId];
      if (!rec) {
        unseen += 1;
        continue;
      }
      const c = ensureCardDates(rec.card);
      if (c.state !== State.Review || c.scheduled_days < 2) {
        learning += 1;
      } else if (c.reps >= 2 || c.scheduled_days >= 7) {
        mastered += 1;
      } else {
        familiar += 1;
      }
    }

    if (lvl.physicsTaskId) {
      total += 1;
      const lp = state.levelProgress?.[lvl.id];
      if (!lp || lp.completedCount === 0) {
        unseen += 1;
      } else if (lp.completedCount >= 2 || lp.stars === 3) {
        mastered += 1;
      } else {
        familiar += 1;
      }
    }
  }

  const pct =
    total > 0
      ? Math.round(((mastered + familiar * 0.65 + learning * 0.25) / total) * 100)
      : 0;

  return { total, unseen, learning, familiar, mastered, pct };
}
