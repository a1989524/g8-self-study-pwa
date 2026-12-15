import type {
  AppStateV1,
  DrillQuestion,
  QuestionLevel,
  QuestSubjectTab,
  SubjectTier,
} from './types';

export interface TierMetaInfo {
  label: string;
  shortLabel: string;
  desc: string;
  targetScore: string;
}

export const TIER_META: Record<SubjectTier, TierMetaInfo> = {
  L1: {
    label: 'L1 稳基护航',
    shortLabel: '稳基 L1',
    desc: '零基础友好起步，聚焦核心概念、关键词识别与保底得分题，首通宽容 1 次提示也可拿 3 星。',
    targetScore: '夯实基础 · 稳拿 70–80 分',
  },
  L2: {
    label: 'L2 均衡提分',
    shortLabel: '进阶 L2',
    desc: '课标标准节奏，基础巩固、识图对比与综合应用均衡搭配，稳步拉高各科期末表现。',
    targetScore: '达标提优 · 稳冲 80–90 分',
  },
  L3: {
    label: 'L3 压轴拔高',
    shortLabel: '拔高 L3',
    desc: '专攻实验探究、双图联动、开卷史料拆解与多步压轴综合题，冲刺期末高分段。',
    targetScore: '冲刺拔尖 · 瞄准 90–98 分',
  },
};

const VALID_TIERS = new Set<SubjectTier>(['L1', 'L2', 'L3']);
const DEFAULT_TIER_MAX_COUNT = 8;

const TIER_RATIOS: Record<SubjectTier, Record<QuestionLevel, number>> = {
  L1: { L1: 0.7, L2: 0.3, L3: 0 },
  L2: { L1: 0.2, L2: 0.6, L3: 0.2 },
  L3: { L1: 0, L2: 0.4, L3: 0.6 },
};

const TIER_PRIORITY_ORDER: Record<SubjectTier, readonly QuestionLevel[]> = {
  L1: ['L1', 'L2', 'L3'],
  L2: ['L2', 'L1', 'L3'],
  L3: ['L3', 'L2', 'L1'],
};

const PROMOTION_THRESHOLD_PCT = 85;
const PIT_STOP_THRESHOLD_PCT = 60;

/**
 * Resolve the effective difficulty tier for a subject.
 * - Uses user-configured `state.subjectTier?.[subject]` when valid.
 * - Defaults to `'L1'` for physics to protect zero-foundation learners.
 * - Defaults to `'L2'` for all other subjects.
 */
export function getSubjectTier(state: AppStateV1, subject: QuestSubjectTab): SubjectTier {
  const configured = state.subjectTier?.[subject];
  if (configured && VALID_TIERS.has(configured)) {
    return configured;
  }
  return subject === 'physics' ? 'L1' : 'L2';
}

function isCoreRetainedQuestion(q: DrillQuestion): boolean {
  return (
    q.kind === 'occlusion' ||
    q.kind === 'poetry_self_check' ||
    q.kind === 'history_hunt'
  );
}

function resolveQuestionLevel(q: DrillQuestion): QuestionLevel {
  if (q.level === 'L1' || q.level === 'L2' || q.level === 'L3') {
    return q.level;
  }
  return 'L2';
}

function difficultyRampRank(q: DrillQuestion): number {
  if (q.kind === 'history_hunt') return -1;
  if (q.kind === 'occlusion') return 2;
  const lvl = resolveQuestionLevel(q);
  if (lvl === 'L1') return 0;
  if (lvl === 'L2') return 1;
  return 3;
}

/**
 * Allocate `totalSlots` across L1/L2/L3 using Hamilton's largest-remainder method,
 * breaking remainder ties according to `priorityOrder`.
 */
function allocateTierQuotas(
  totalSlots: number,
  ratios: Record<QuestionLevel, number>,
  priorityOrder: readonly QuestionLevel[]
): Record<QuestionLevel, number> {
  if (totalSlots <= 0) {
    return { L1: 0, L2: 0, L3: 0 };
  }

  const levels: QuestionLevel[] = ['L1', 'L2', 'L3'];
  const quotas: Record<QuestionLevel, number> = { L1: 0, L2: 0, L3: 0 };
  const remainders: Array<{ level: QuestionLevel; rem: number; priority: number }> = [];
  let allocated = 0;

  for (const lvl of levels) {
    const exact = totalSlots * ratios[lvl];
    const base = Math.floor(exact);
    quotas[lvl] = base;
    allocated += base;
    remainders.push({
      level: lvl,
      rem: exact - base,
      priority: priorityOrder.indexOf(lvl),
    });
  }

  let left = totalSlots - allocated;
  remainders.sort((a, b) => {
    if (Math.abs(b.rem - a.rem) > 1e-9) return b.rem - a.rem;
    return a.priority - b.priority;
  });

  for (const item of remainders) {
    if (left <= 0) break;
    if (ratios[item.level] <= 0 && item.rem <= 0) continue;
    quotas[item.level] += 1;
    left -= 1;
  }

  // Fallback if rounding still left a slot (defensive guard)
  if (left > 0) {
    const fallbackLevel = priorityOrder[0] ?? 'L2';
    quotas[fallbackLevel] += left;
  }

  return quotas;
}

/**
 * Deterministically select questions tailored to the learner's tier:
 * - L1: 70% L1 + 30% L2
 * - L2: 20% L1 + 60% L2 + 20% L3
 * - L3: 0% L1 + 40% L2 + 60% L3
 * Always retains ALL core interactive questions (`occlusion`, `poetry_self_check`, `history_hunt`),
 * and deterministically backfills from closest difficulty buckets when pools are small so the
 * returned queue is never empty whenever `questions` is non-empty.
 */
export function selectQuestionsForTier(
  questions: DrillQuestion[],
  tier: SubjectTier,
  maxCount?: number
): DrillQuestion[] {
  if (questions.length === 0) return [];

  // Deduplicate by id while preserving original index for stable sorting
  const unique: Array<{ q: DrillQuestion; origIdx: number }> = [];
  const seenIds = new Set<string>();
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!q || seenIds.has(q.id)) continue;
    seenIds.add(q.id);
    unique.push({ q, origIdx: i });
  }
  if (unique.length === 0) return [];

  const coreEntries: Array<{ q: DrillQuestion; origIdx: number }> = [];
  const regularEntries: Array<{ q: DrillQuestion; origIdx: number }> = [];
  for (const entry of unique) {
    if (isCoreRetainedQuestion(entry.q)) {
      coreEntries.push(entry);
    } else {
      regularEntries.push(entry);
    }
  }

  const rawRequestedMax =
    typeof maxCount === 'number' && Number.isFinite(maxCount) && maxCount > 0
      ? Math.floor(maxCount)
      : Math.min(unique.length, DEFAULT_TIER_MAX_COUNT);

  const targetTotal = Math.min(unique.length, Math.max(coreEntries.length, rawRequestedMax));
  const remainingSlots = Math.max(0, targetTotal - coreEntries.length);

  const buckets: Record<QuestionLevel, Array<{ q: DrillQuestion; origIdx: number }>> = {
    L1: [],
    L2: [],
    L3: [],
  };
  for (const entry of regularEntries) {
    buckets[resolveQuestionLevel(entry.q)].push(entry);
  }

  const priorityOrder = TIER_PRIORITY_ORDER[tier];
  const quotas = allocateTierQuotas(remainingSlots, TIER_RATIOS[tier], priorityOrder);

  const selected: Array<{ q: DrillQuestion; origIdx: number }> = [...coreEntries];
  const usedIds = new Set<string>(coreEntries.map((e) => e.q.id));

  // Pass 1: fill primary tier quotas
  const levels: QuestionLevel[] = ['L1', 'L2', 'L3'];
  for (const lvl of levels) {
    const quota = quotas[lvl];
    if (quota <= 0) continue;
    let taken = 0;
    for (const entry of buckets[lvl]) {
      if (taken >= quota) break;
      if (usedIds.has(entry.q.id)) continue;
      selected.push(entry);
      usedIds.add(entry.q.id);
      taken += 1;
    }
  }

  // Pass 2: deterministic backfill in closest-difficulty priority order if short
  if (selected.length < targetTotal) {
    for (const lvl of priorityOrder) {
      for (const entry of buckets[lvl]) {
        if (selected.length >= targetTotal) break;
        if (usedIds.has(entry.q.id)) continue;
        selected.push(entry);
        usedIds.add(entry.q.id);
      }
      if (selected.length >= targetTotal) break;
    }
  }

  // Final smooth pedagogical ramp: history_hunt -> L1 -> L2 -> occlusion -> L3 (stable by origIdx)
  selected.sort((a, b) => {
    const rankDiff = difficultyRampRank(a.q) - difficultyRampRank(b.q);
    if (rankDiff !== 0) return rankDiff;
    return a.origIdx - b.origIdx;
  });

  return selected.map((e) => e.q);
}

function pickDiverseFromBucket(
  bucket: DrillQuestion[],
  count: number,
  usedIds: Set<string>,
  usedChapters: Set<string>
): DrillQuestion[] {
  if (count <= 0 || bucket.length === 0) return [];
  const available = bucket.filter((q) => !usedIds.has(q.id));
  if (available.length === 0) return [];

  const picked: DrillQuestion[] = [];
  // Prefer distinct chapters first for broader placement coverage
  const freshChapterItems = available.filter((q) => !usedChapters.has(q.chapter));
  const seenChaptersLocal = new Set<string>();
  const diverseCandidates: DrillQuestion[] = [];
  for (const q of freshChapterItems) {
    if (!seenChaptersLocal.has(q.chapter)) {
      seenChaptersLocal.add(q.chapter);
      diverseCandidates.push(q);
    }
  }

  const pickWithStride = (source: DrillQuestion[], need: number): void => {
    if (need <= 0 || source.length === 0) return;
    const step = source.length / need;
    for (let i = 0; i < need && picked.length < count; i++) {
      const idx = Math.min(source.length - 1, Math.floor(i * step));
      const candidate = source[idx];
      if (candidate && !usedIds.has(candidate.id)) {
        picked.push(candidate);
        usedIds.add(candidate.id);
        usedChapters.add(candidate.chapter);
      }
    }
  };

  if (diverseCandidates.length >= count) {
    pickWithStride(diverseCandidates, count);
  } else {
    for (const q of diverseCandidates) {
      if (picked.length >= count) break;
      if (!usedIds.has(q.id)) {
        picked.push(q);
        usedIds.add(q.id);
        usedChapters.add(q.chapter);
      }
    }
  }

  if (picked.length < count) {
    const rest = available.filter((q) => !usedIds.has(q.id));
    pickWithStride(rest, count - picked.length);
  }

  // Final linear pass in case stride collisions left any slot open
  if (picked.length < count) {
    for (const q of available) {
      if (picked.length >= count) break;
      if (!usedIds.has(q.id)) {
        picked.push(q);
        usedIds.add(q.id);
        usedChapters.add(q.chapter);
      }
    }
  }

  return picked;
}

/**
 * Build a 5-question diagnostic placement quiz for a subject:
 * 2 x L1 + 2 x L2 + 1 x L3, deterministically spread across chapters.
 * Prefers quick-answer objective/fill questions over multi-hotspot occlusion diagrams,
 * and cleanly backfills if any level bucket has fewer items than requested.
 */
export function buildPlacementQuiz(
  subject: QuestSubjectTab,
  pool: DrillQuestion[]
): DrillQuestion[] {
  const subjectPool = pool.filter((q) => q.subject === subject);
  if (subjectPool.length === 0) return [];

  const targetTotal = Math.min(5, subjectPool.length);
  const quickPool = subjectPool.filter((q) => q.kind !== 'occlusion');
  const preferredPool = quickPool.length >= targetTotal ? quickPool : subjectPool;

  const buckets: Record<QuestionLevel, DrillQuestion[]> = {
    L1: [],
    L2: [],
    L3: [],
  };
  for (const q of preferredPool) {
    buckets[resolveQuestionLevel(q)].push(q);
  }

  // Also index full subjectPool buckets as secondary fallback
  const fullBuckets: Record<QuestionLevel, DrillQuestion[]> = {
    L1: [],
    L2: [],
    L3: [],
  };
  for (const q of subjectPool) {
    fullBuckets[resolveQuestionLevel(q)].push(q);
  }

  const usedIds = new Set<string>();
  const usedChapters = new Set<string>();
  const quiz: DrillQuestion[] = [];

  const desired: Array<{ level: QuestionLevel; count: number }> = [
    { level: 'L1', count: 2 },
    { level: 'L2', count: 2 },
    { level: 'L3', count: 1 },
  ];

  for (const item of desired) {
    const primary = pickDiverseFromBucket(buckets[item.level], item.count, usedIds, usedChapters);
    quiz.push(...primary);
    const missing = item.count - primary.length;
    if (missing > 0) {
      const secondary = pickDiverseFromBucket(fullBuckets[item.level], missing, usedIds, usedChapters);
      quiz.push(...secondary);
    }
  }

  // Deterministic backfill if a subject lacks one of the difficulty tiers (e.g. vocab-only pool)
  if (quiz.length < targetTotal) {
    const backfillOrder: QuestionLevel[] = ['L2', 'L1', 'L3'];
    for (const lvl of backfillOrder) {
      if (quiz.length >= targetTotal) break;
      const extra = pickDiverseFromBucket(
        fullBuckets[lvl],
        targetTotal - quiz.length,
        usedIds,
        usedChapters
      );
      quiz.push(...extra);
    }
  }

  const levelRank: Record<QuestionLevel, number> = { L1: 0, L2: 1, L3: 2 };
  quiz.sort((a, b) => levelRank[resolveQuestionLevel(a)] - levelRank[resolveQuestionLevel(b)]);
  return quiz;
}

/**
 * Evaluate placement quiz results (typically 2xL1 + 2xL2 + 1xL3) and return recommended SubjectTier:
 * - L3: >= 80% overall accuracy AND passed L3 challenge (or >= 85% when no L3 item present)
 * - L2: >= 60% overall accuracy AND passed at least half of L1 foundation items
 * - L1: otherwise (gentle foundation start)
 */
export function evaluatePlacementQuiz(
  results: Array<{ level?: 'L1' | 'L2' | 'L3'; passed: boolean }>
): SubjectTier {
  if (results.length === 0) return 'L1';

  const total = results.length;
  const passedCount = results.filter((r) => r.passed).length;
  const passRate = passedCount / total;

  const l1Items = results.filter((r) => r.level === 'L1');
  const l3Items = results.filter((r) => r.level === 'L3');
  const l1Passed = l1Items.filter((r) => r.passed).length;
  const l3Passed = l3Items.filter((r) => r.passed).length;

  const l3RequirementMet =
    l3Items.length > 0
      ? l3Passed >= Math.ceil(l3Items.length / 2) && passRate >= 0.8
      : passRate >= 0.85;

  if (l3RequirementMet) {
    return 'L3';
  }

  const l1FoundationMet =
    l1Items.length === 0 || l1Passed >= Math.ceil(l1Items.length / 2);

  if (passRate >= 0.6 && l1FoundationMet) {
    return 'L2';
  }

  return 'L1';
}

/**
 * Recommend tier promotion when the latest 2 consecutive completed levels
 * both achieved >= 85% first-try accuracy. Returns null when already at L3.
 * `recentAccuracies` is ordered chronologically (oldest -> most recent, 0-100).
 */
export function shouldRecommendPromotion(
  recentAccuracies: number[],
  currentTier: SubjectTier
): SubjectTier | null {
  if (currentTier === 'L3') return null;
  if (recentAccuracies.length < 2) return null;

  const prev = recentAccuracies[recentAccuracies.length - 2];
  const latest = recentAccuracies[recentAccuracies.length - 1];
  if (
    typeof prev !== 'number' ||
    typeof latest !== 'number' ||
    !Number.isFinite(prev) ||
    !Number.isFinite(latest)
  ) {
    return null;
  }

  if (prev >= PROMOTION_THRESHOLD_PCT && latest >= PROMOTION_THRESHOLD_PCT) {
    return currentTier === 'L1' ? 'L2' : 'L3';
  }
  return null;
}

/**
 * Trigger a zero-penalty L1 Pit Stop suggestion when a learner currently in L2/L3
 * scores strictly below 60% first-try accuracy on a level.
 */
export function shouldTriggerL1PitStop(
  firstTryAccuracyPct: number,
  currentTier: SubjectTier
): boolean {
  if (currentTier === 'L1') return false;
  if (!Number.isFinite(firstTryAccuracyPct)) return false;
  return firstTryAccuracyPct < PIT_STOP_THRESHOLD_PCT;
}
