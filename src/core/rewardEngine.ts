import {
  CABIN_CATALOG,
  CABIN_ITEM_BY_ID,
  DEFAULT_STAR_CABIN,
  STARTER_CABIN_ITEM_IDS,
} from '../data/cabinCatalog';
import { LEGACY_MASCOT_TO_WARDROBE_MAP } from './dollRig';
import type {
  AppStateV1,
  BlockSessionResult,
  CabinItemDef,
  CabinSlotId,
  DailyReceipt,
  DailyRecord,
  GachaStarTier,
  LevelProgressRecord,
  QuestionKind,
  QuestSubjectTab,
  StarCabinState,
  StudyBlockId,
  SubjectTier,
  WishRequestRecord,
} from './types';

export const MAIN_BLOCK_IDS: StudyBlockId[] = [
  'block1_biogeo',
  'block2_chinese',
  'block3_math',
  'block4_english',
];

export const ALL_BLOCK_IDS: StudyBlockId[] = [
  'block1_biogeo',
  'block2_chinese',
  'block3_math',
  'block4_english',
  'block5_rotate',
  'block6_review',
];

const RECEIPT_SALT = 'G8-SELFSTUDY-V1-2026';
const BLIND_GUESS_MS_THRESHOLD = 1500;
const DEFAULT_DAILY_LEVEL_TARGET = 6;

/** Strict tiered coin payouts per level star rating (delta-only on star upgrades, 0 on same/lower replay) */
export const STAR_COIN_REWARDS: Readonly<Record<0 | 1 | 2 | 3, number>> = {
  0: 0,
  1: 6,
  2: 8,
  3: 12,
};

/** Daily revenge coin reward (capped at 1 rewarded revenge per local dateKey, 0 gacha tokens) */
export const REVENGE_DAILY_COINS = 6;

/** Direct coin cost for 1 gacha roll when gachaTokens === 0 (~1 hour focused study = 100 coins = 1 roll) */
export const GACHA_COIN_COST = 100;

/**
 * Anti-gaming blind-guess detector (anti-frustration edition):
 * NEVER penalizes genuine low accuracy (< 50%) when the student is thinking!
 * Triggered ONLY when >= 3 consecutive submissions are < 1500ms
 * (if `firstTryCorrectFlags` is provided, only when those >= 3 consecutive fast submissions are also wrong).
 */
export function detectBlindGuess(
  elapsedMsList: number[],
  _firstTryCorrectCount: number,
  totalQuestions: number,
  firstTryCorrectFlags?: boolean[]
): boolean {
  if (totalQuestions <= 0 || elapsedMsList.length < 3) return false;
  const hasFlags = Array.isArray(firstTryCorrectFlags) && firstTryCorrectFlags.length > 0;
  let fastStreak = 0;
  for (let i = 0; i < elapsedMsList.length; i++) {
    const ms = elapsedMsList[i] ?? Number.POSITIVE_INFINITY;
    const isFast = ms < BLIND_GUESS_MS_THRESHOLD;
    const isWrong = hasFlags ? firstTryCorrectFlags[i] === false : true;
    if (isFast && isWrong) {
      fastStreak++;
      if (fastStreak >= 3) return true;
    } else {
      fastStreak = 0;
    }
  }
  return false;
}

/**
 * Per-question-kind minimum thinking threshold (in ms) for anti-gaming blind-guess detection.
 * Returns null when the question kind is exempt (poetry_self_check is paper handwriting self-check).
 */
export function getMinThinkMsForKind(kind: QuestionKind | undefined): number | null {
  switch (kind) {
    case 'poetry_self_check':
      return null;
    case 'mc':
      return 1200;
    case 'math_mc':
    case 'math_fill':
      return 2500;
    case 'history_hunt':
      return 2000;
    default:
      return BLIND_GUESS_MS_THRESHOLD;
  }
}

/**
 * Kind-aware anti-gaming blind-guess detector:
 * - Applies per-kind minimum thinking thresholds (mc: 1200ms, math_*: 2500ms,
 *   history_hunt: 2000ms, poetry_self_check: exempt, others: 1500ms).
 * - Triggers ONLY when >= 3 consecutive submissions are BOTH faster than their kind
 *   threshold AND wrong on the first try.
 */
export function detectBlindGuessByKinds(
  elapsedMsList: number[],
  firstTryCorrectFlags: boolean[],
  kinds: Array<QuestionKind | undefined>
): boolean {
  if (elapsedMsList.length < 3) return false;
  let fastStreak = 0;
  for (let i = 0; i < elapsedMsList.length; i++) {
    const minMs = getMinThinkMsForKind(kinds[i]);
    if (minMs === null) {
      fastStreak = 0;
      continue;
    }
    const ms = elapsedMsList[i] ?? Number.POSITIVE_INFINITY;
    const isFast = Number.isFinite(ms) && ms < minMs;
    const isWrong = firstTryCorrectFlags[i] === false;
    if (isFast && isWrong) {
      fastStreak += 1;
      if (fastStreak >= 3) return true;
    } else {
      fastStreak = 0;
    }
  }
  return false;
}

export interface ComputeLevelStarsOptions {
  /** Whether the student corrected all wrong/skipped questions in retry mode (guarantees 2 stars) */
  retryAllCorrect?: boolean;
  /** Learner difficulty tier for the subject (L1 first-clear allows 1 hint for 3 stars) */
  tier?: SubjectTier;
  /** Whether this completion is the first-ever clear of the level */
  isFirstClear?: boolean;
}

/**
 * Compute anti-frustration 1-3 level stars:
 * - Guaranteed 1 star for completing the level
 * - 2 stars when (firstTryAccuracyPct >= 80 && skippedCount === 0) or options.retryAllCorrect is true
 * - 3 stars when firstTryAccuracyPct >= 95 && usedHintsCount <= maxHints && skippedCount === 0
 *   (maxHints is 0 by default; 1 when options.tier === 'L1' && options.isFirstClear)
 */
export function computeLevelStars(
  firstTryAccuracyPct: number,
  usedHintsCount: number,
  skippedCount: number,
  options?: ComputeLevelStarsOptions
): 1 | 2 | 3 {
  const maxHintsForThreeStars =
    options?.tier === 'L1' && options?.isFirstClear === true ? 1 : 0;

  if (
    firstTryAccuracyPct >= 95 &&
    usedHintsCount <= maxHintsForThreeStars &&
    skippedCount === 0
  ) {
    return 3;
  }
  if (
    (firstTryAccuracyPct >= 80 && skippedCount === 0) ||
    options?.retryAllCorrect === true
  ) {
    return 2;
  }
  return 1;
}

export function computeBlockCoins(params: {
  cleared: boolean;
  blindGuessTriggered: boolean;
  firstTryCorrectCount: number;
  totalQuestions: number;
  isT1ReviewBonus: boolean;
}): number {
  if (!params.cleared || params.blindGuessTriggered || params.totalQuestions <= 0) {
    return 0;
  }
  let coins = 10;
  const accuracy = params.firstTryCorrectCount / params.totalQuestions;
  if (accuracy >= 0.8) {
    coins += 5;
  }
  if (params.isT1ReviewBonus && params.firstTryCorrectCount === params.totalQuestions) {
    coins += 10;
  }
  return coins;
}

function createEmptyDailyRecord(dateKey: string): DailyRecord {
  return {
    dateKey,
    blockResults: {},
    totalCoinsEarned: 0,
    goldStarAwarded: false,
    usedWeeklyShield: false,
    physicsCheckedIds: [],
    activeMinutes: 0,
    revengeRewardCount: 0,
  };
}

export function applyBlockCompletion(
  state: AppStateV1,
  result: BlockSessionResult
): AppStateV1 {
  const prevDaily = state.dailyRecords[result.dateKey] ?? createEmptyDailyRecord(result.dateKey);
  const prevBlock = prevDaily.blockResults[result.blockId];

  // Once a block is cleared for the day, same-day replays are pure consolidation:
  // never top up coins, never overwrite cleared status, and never wash out first-try mistakes!
  let deltaCoins = 0;
  let mergedBlock: BlockSessionResult;
  if (prevBlock?.cleared) {
    deltaCoins = 0;
    const mergedWrongIds = Array.from(
      new Set([...prevBlock.firstTryWrongIds, ...result.firstTryWrongIds])
    ).sort();
    mergedBlock = {
      ...prevBlock,
      completedAt: result.completedAt,
      durationSec: prevBlock.durationSec + Math.max(0, result.durationSec),
      firstTryWrongIds: mergedWrongIds,
    };
  } else {
    deltaCoins = result.cleared ? Math.max(0, result.coinsAwarded) : 0;
    mergedBlock = {
      ...result,
      coinsAwarded: deltaCoins,
    };
  }

  const nextBlockResults = {
    ...prevDaily.blockResults,
    [result.blockId]: mergedBlock,
  };

  const clearedBlocks = Object.values(nextBlockResults).filter((r) => r && r.cleared);
  const nextDailyCoins = prevDaily.totalCoinsEarned + deltaCoins;
  const nextActiveMinutes = Math.max(
    prevDaily.activeMinutes,
    Math.round(
      Object.values(nextBlockResults).reduce((acc, r) => acc + (r?.durationSec ?? 0), 0) / 60
    )
  );

  // Award daily Gold Star once all 6 blocks cleared with >= 65 coins
  const qualifiesForStar = clearedBlocks.length >= 6 && nextDailyCoins >= 65;
  const newlyAwardedStar = qualifiesForStar && !prevDaily.goldStarAwarded;

  const nextDaily: DailyRecord = {
    ...prevDaily,
    blockResults: nextBlockResults,
    totalCoinsEarned: nextDailyCoins,
    goldStarAwarded: prevDaily.goldStarAwarded || qualifiesForStar,
    activeMinutes: nextActiveMinutes,
  };

  const blockGachaTokensAwarded = newlyAwardedStar ? 1 : 0;

  return {
    ...state,
    updatedAt: new Date().toISOString(),
    wallet: {
      ...state.wallet,
      coins: state.wallet.coins + deltaCoins,
      goldStars: state.wallet.goldStars + (newlyAwardedStar ? 1 : 0),
      lifetimeCoins: state.wallet.lifetimeCoins + deltaCoins,
      lifetimeStars: state.wallet.lifetimeStars + (newlyAwardedStar ? 1 : 0),
      gachaTokens: (state.wallet.gachaTokens ?? 0) + blockGachaTokensAwarded,
      lifetimeGachaTokens: (state.wallet.lifetimeGachaTokens ?? 0) + blockGachaTokensAwarded,
    },
    dailyRecords: {
      ...state.dailyRecords,
      [result.dateKey]: nextDaily,
    },
  };
}

export interface LevelCompletionPayload {
  levelId: string;
  subject: QuestSubjectTab;
  blockId: StudyBlockId;
  dateKey: string;
  startedAt: string;
  completedAt: string;
  durationSec: number;
  totalQuestions: number;
  firstTryCorrectCount: number;
  firstTryWrongIds: string[];
  usedHintsCount: number;
  skippedCount: number;
  isRevenge?: boolean;
  isBoss?: boolean;
  isPracticeOnly?: boolean;
  retryAllCorrect?: boolean;
  tier?: SubjectTier;
}

export interface LevelCompletionOutcome {
  state: AppStateV1;
  starsEarned: 1 | 2 | 3;
  coinsAwarded: number;
  gachaTokensAwarded: number;
  isFirstClear: boolean;
  dailyLevelsCount: number;
}

export function applyLevelCompletion(
  state: AppStateV1,
  payload: LevelCompletionPayload
): LevelCompletionOutcome {
  const safeTotal = Math.max(0, payload.totalQuestions);
  const safeCorrect = Math.max(0, Math.min(safeTotal, payload.firstTryCorrectCount));
  const accuracyPct = safeTotal > 0 ? Math.round((safeCorrect / safeTotal) * 100) : 100;

  const prevProgressMap = state.levelProgress ?? {};
  const prevProgress = prevProgressMap[payload.levelId];
  const isFirstClear = !prevProgress || prevProgress.completedCount === 0;
  const prevStars = prevProgress?.stars ?? 0;

  const effectiveTier = payload.tier ?? state.subjectTier?.[payload.subject];
  const starOptions: ComputeLevelStarsOptions | undefined =
    payload.retryAllCorrect !== undefined || effectiveTier !== undefined
      ? {
          retryAllCorrect: payload.retryAllCorrect,
          tier: effectiveTier,
          isFirstClear,
        }
      : undefined;
  const starsEarned = computeLevelStars(
    accuracyPct,
    payload.usedHintsCount,
    payload.skippedCount,
    starOptions
  );

  // Practice-only redo (e.g. single-question mistake book redo):
  // Never award coins, gacha tokens, daily levels/stars, or virtual levelProgress;
  // only refresh updatedAt while keeping all other state intact.
  if (payload.isPracticeOnly === true) {
    const existingDailyLevels = state.dailyLevelsCleared?.[payload.dateKey] ?? [];
    return {
      state: {
        ...state,
        updatedAt: new Date().toISOString(),
      },
      starsEarned,
      coinsAwarded: 0,
      gachaTokensAwarded: 0,
      isFirstClear: false,
      dailyLevelsCount: existingDailyLevels.length,
    };
  }

  const prevDaily = state.dailyRecords[payload.dateKey] ?? createEmptyDailyRecord(payload.dateKey);
  const prevRevengeRewardCount = Math.max(0, Math.floor(prevDaily.revengeRewardCount ?? 0));

  // Anti-farming tiered economy:
  // - Standard & Boss levels: strict star delta (1-star=6, 2-star=8, 3-star=12); upgrades pay only
  //   the delta, same-star or lower-star replays always pay 0 coins.
  // - Daily revenge (isRevenge): capped at 1 rewarded run per day (+6 coins), 0 gacha tokens.
  let coinsAwarded: number;
  let nextRevengeRewardCount = prevRevengeRewardCount;
  if (payload.isRevenge) {
    const canAwardRevenge = prevRevengeRewardCount < 1;
    coinsAwarded = canAwardRevenge ? REVENGE_DAILY_COINS : 0;
    if (canAwardRevenge) {
      nextRevengeRewardCount = prevRevengeRewardCount + 1;
    }
  } else {
    const bestStars = Math.max(prevStars, starsEarned) as 0 | 1 | 2 | 3;
    coinsAwarded = Math.max(0, STAR_COIN_REWARDS[bestStars] - STAR_COIN_REWARDS[prevStars]);
  }

  const nextLevelProgress: Record<string, LevelProgressRecord> = payload.isRevenge
    ? prevProgressMap
    : {
        ...prevProgressMap,
        [payload.levelId]: {
          levelId: payload.levelId,
          stars: prevProgress
            ? (Math.max(prevProgress.stars, starsEarned) as 0 | 1 | 2 | 3)
            : starsEarned,
          bestAccuracyPct: prevProgress
            ? Math.max(prevProgress.bestAccuracyPct, accuracyPct)
            : accuracyPct,
          completedCount: (prevProgress?.completedCount ?? 0) + 1,
          lastPlayedAt: payload.completedAt,
        },
      };

  const prevDailyLevelsMap = state.dailyLevelsCleared ?? {};
  const prevDailyLevels = prevDailyLevelsMap[payload.dateKey] ?? [];
  const alreadyClearedToday = payload.isRevenge
    ? false
    : prevDailyLevels.includes(payload.levelId);
  // Revenge runs never count toward daily level star targets (prevents cross-subject revenge farming)
  const nextDailyLevels =
    payload.isRevenge || alreadyClearedToday
      ? prevDailyLevels
      : [...prevDailyLevels, payload.levelId];
  const dailyLevelsCount = nextDailyLevels.length;

  // Aggregate into dailyRecords[dateKey] so ParentCenter's DailyReceipt & checksum stay 100% live
  const prevBlock = prevDaily.blockResults[payload.blockId];
  const safeDuration = Math.max(0, payload.durationSec);
  const incomingWrongIds = Array.from(new Set(payload.firstTryWrongIds)).sort();

  let mergedBlock: BlockSessionResult;
  if (!prevBlock) {
    mergedBlock = {
      blockId: payload.blockId,
      dateKey: payload.dateKey,
      startedAt: payload.startedAt,
      completedAt: payload.completedAt,
      durationSec: safeDuration,
      totalQuestions: safeTotal,
      firstTryCorrectCount: safeCorrect,
      firstTryWrongIds: incomingWrongIds,
      isT1ReviewBonus: Boolean(payload.isRevenge),
      blindGuessTriggered: false,
      cleared: true,
      coinsAwarded,
    };
  } else if (alreadyClearedToday) {
    // Same-day replay of an already-cleared level: keep duration & union mistakes without washing out accuracy
    mergedBlock = {
      ...prevBlock,
      completedAt: payload.completedAt,
      durationSec: prevBlock.durationSec + safeDuration,
      firstTryWrongIds: Array.from(
        new Set([...prevBlock.firstTryWrongIds, ...incomingWrongIds])
      ).sort(),
      cleared: true,
      coinsAwarded: prevBlock.coinsAwarded + coinsAwarded,
    };
  } else {
    // Distinct level cleared in the same subject/block today: cleanly accumulate stats & coins
    mergedBlock = {
      ...prevBlock,
      completedAt: payload.completedAt,
      durationSec: prevBlock.durationSec + safeDuration,
      totalQuestions: prevBlock.totalQuestions + safeTotal,
      firstTryCorrectCount: prevBlock.firstTryCorrectCount + safeCorrect,
      firstTryWrongIds: Array.from(
        new Set([...prevBlock.firstTryWrongIds, ...incomingWrongIds])
      ).sort(),
      isT1ReviewBonus: prevBlock.isT1ReviewBonus || Boolean(payload.isRevenge),
      cleared: true,
      coinsAwarded: prevBlock.coinsAwarded + coinsAwarded,
    };
  }

  const nextBlockResults = {
    ...prevDaily.blockResults,
    [payload.blockId]: mergedBlock,
  };
  const nextDailyCoins = prevDaily.totalCoinsEarned + coinsAwarded;
  const totalDurationSec = Object.values(nextBlockResults).reduce(
    (acc, r) => acc + (r?.durationSec ?? 0),
    0
  );
  const computedMinutes = totalDurationSec > 0 ? Math.max(1, Math.round(totalDurationSec / 60)) : 0;
  const nextActiveMinutes = Math.max(prevDaily.activeMinutes, computedMinutes);

  const dailyTarget = Math.max(1, state.settings.dailyLevelTarget ?? DEFAULT_DAILY_LEVEL_TARGET);
  const qualifiesForStar = dailyLevelsCount >= dailyTarget;
  const newlyAwardedStar = qualifiesForStar && !prevDaily.goldStarAwarded;

  // Tightened gacha token economy: ONLY first-ever Boss clear or daily first Gold Star grants 1 token.
  const gachaTokensAwarded =
    (!payload.isRevenge && isFirstClear && payload.isBoss ? 1 : 0) + (newlyAwardedStar ? 1 : 0);

  const nextDaily: DailyRecord = {
    ...prevDaily,
    blockResults: nextBlockResults,
    totalCoinsEarned: nextDailyCoins,
    goldStarAwarded: prevDaily.goldStarAwarded || qualifiesForStar,
    activeMinutes: nextActiveMinutes,
    revengeRewardCount: nextRevengeRewardCount,
  };

  const nextState: AppStateV1 = {
    ...state,
    updatedAt: new Date().toISOString(),
    lastActiveSubject: payload.subject,
    wallet: {
      ...state.wallet,
      coins: state.wallet.coins + coinsAwarded,
      goldStars: state.wallet.goldStars + (newlyAwardedStar ? 1 : 0),
      lifetimeCoins: state.wallet.lifetimeCoins + coinsAwarded,
      lifetimeStars: state.wallet.lifetimeStars + (newlyAwardedStar ? 1 : 0),
      gachaTokens: (state.wallet.gachaTokens ?? 0) + gachaTokensAwarded,
      lifetimeGachaTokens: (state.wallet.lifetimeGachaTokens ?? 0) + gachaTokensAwarded,
    },
    levelProgress: nextLevelProgress,
    dailyLevelsCleared: {
      ...prevDailyLevelsMap,
      [payload.dateKey]: nextDailyLevels,
    },
    dailyRecords: {
      ...state.dailyRecords,
      [payload.dateKey]: nextDaily,
    },
  };

  return {
    state: nextState,
    starsEarned,
    coinsAwarded,
    gachaTokensAwarded,
    isFirstClear,
    dailyLevelsCount,
  };
}

export function claimMilestoneChest(
  state: AppStateV1,
  chestId: string,
  coins: number,
  dateKey: string
): { ok: boolean; state: AppStateV1; coinsAwarded: number; gachaTokensAwarded: number } {
  const claimed = state.claimedChests ?? [];
  if (!chestId || claimed.includes(chestId)) {
    return { ok: false, state, coinsAwarded: 0, gachaTokensAwarded: 0 };
  }
  const rawCoins = Number.isFinite(coins) ? Math.round(coins) : 8;
  const safeCoins = Math.min(12, Math.max(8, rawCoins));
  const gachaTokensAwarded = 0;
  const prevDaily = state.dailyRecords[dateKey] ?? createEmptyDailyRecord(dateKey);
  const nextDaily: DailyRecord = {
    ...prevDaily,
    totalCoinsEarned: prevDaily.totalCoinsEarned + safeCoins,
  };

  return {
    ok: true,
    coinsAwarded: safeCoins,
    gachaTokensAwarded,
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      claimedChests: [...claimed, chestId],
      wallet: {
        ...state.wallet,
        coins: state.wallet.coins + safeCoins,
        lifetimeCoins: state.wallet.lifetimeCoins + safeCoins,
      },
      dailyRecords: {
        ...state.dailyRecords,
        [dateKey]: nextDaily,
      },
    },
  };
}

export function submitWishRequest(
  state: AppStateV1,
  wishId: string,
  dateKey: string
): { ok: boolean; state: AppStateV1; reason?: string } {
  const item = state.wishlist.find((w) => w.id === wishId);
  if (!item) {
    return { ok: false, state, reason: '找不到该心愿项。' };
  }
  const prevRequests = state.wishRequests ?? [];
  if (prevRequests.some((r) => r.wishId === wishId && r.status === 'pending')) {
    return { ok: false, state, reason: '这个心愿已经提交申请啦，正在等家长确认。' };
  }
  if (state.wallet.goldStars < item.costStars) {
    return { ok: false, state, reason: `真懂金星不足（需 ${item.costStars} 颗）。` };
  }
  if (state.wallet.coins < item.costCoins) {
    return { ok: false, state, reason: `能量币不足（需 ${item.costCoins} 币）。` };
  }

  const req: WishRequestRecord = {
    id: `WREQ-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    wishId: item.id,
    wishTitle: item.title,
    costStars: item.costStars,
    costCoins: item.costCoins,
    requestedAt: new Date().toISOString(),
    dateKey,
    status: 'pending',
  };

  // Never deduct coins/stars or create redemptions on child request!
  return {
    ok: true,
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      wishRequests: [req, ...prevRequests],
    },
  };
}

export function approveWishRequest(
  state: AppStateV1,
  requestId: string,
  dateKey: string
): { ok: boolean; state: AppStateV1; reason?: string } {
  const prevRequests = state.wishRequests ?? [];
  const target = prevRequests.find((r) => r.id === requestId);
  if (!target) {
    return { ok: false, state, reason: '找不到该心愿申请记录。' };
  }
  if (target.status !== 'pending') {
    return { ok: false, state, reason: '该心愿申请已处理，无需重复操作。' };
  }
  const redeemed = redeemReward(state, target.wishId, dateKey);
  if (!redeemed.ok) {
    return { ok: false, state, reason: redeemed.reason };
  }
  const nextRequests = (redeemed.state.wishRequests ?? []).map((r) =>
    r.id === requestId ? { ...r, status: 'approved' as const } : r
  );
  return {
    ok: true,
    state: {
      ...redeemed.state,
      wishRequests: nextRequests,
    },
  };
}

export function rejectWishRequest(
  state: AppStateV1,
  requestId: string
): { ok: boolean; state: AppStateV1; reason?: string } {
  const prevRequests = state.wishRequests ?? [];
  const target = prevRequests.find((r) => r.id === requestId);
  if (!target) {
    return { ok: false, state, reason: '找不到该心愿申请记录。' };
  }
  if (target.status !== 'pending') {
    return { ok: false, state, reason: '该心愿申请已处理，无需重复操作。' };
  }
  const nextRequests = prevRequests.map((r) =>
    r.id === requestId ? { ...r, status: 'rejected' as const } : r
  );
  return {
    ok: true,
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      wishRequests: nextRequests,
    },
  };
}

export function toggleMathHelpId(state: AppStateV1, questionId: string): AppStateV1 {
  const prev = state.mathHelpIds ?? [];
  const exists = prev.includes(questionId);
  const next = exists ? prev.filter((id) => id !== questionId) : [...prev, questionId];
  return {
    ...state,
    updatedAt: new Date().toISOString(),
    mathHelpIds: next,
  };
}

/** Deterministic 4-hex-char tamper-evident checksum (FNV-1a 32-bit folded to 16-bit) */
export function computeReceiptChecksum(payload: Omit<DailyReceipt, 'checksum'>): string {
  const canonical = [
    RECEIPT_SALT,
    payload.dateKey,
    payload.clearedBlockCount,
    payload.totalMainBlocksCleared,
    payload.firstTryAccuracyPct,
    payload.activeMinutes,
    payload.totalCoinsEarned,
    payload.goldStarAwarded ? '1' : '0',
    payload.unlockedEntertainmentMins,
    payload.unlockedEarlyOff ? '1' : '0',
    payload.firstTryWrongIds.join(','),
  ].join('|');

  let hash = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i++) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const folded = ((hash >>> 16) ^ (hash & 0xffff)) >>> 0;
  return folded.toString(16).toUpperCase().padStart(4, '0');
}

export function buildDailyReceipt(state: AppStateV1, dateKey: string): DailyReceipt {
  const daily = state.dailyRecords[dateKey] ?? createEmptyDailyRecord(dateKey);
  const results = Object.values(daily.blockResults).filter(
    (r): r is BlockSessionResult => Boolean(r)
  );
  const clearedResults = results.filter((r) => r.cleared);
  const totalMainBlocksCleared = MAIN_BLOCK_IDS.filter(
    (id) => daily.blockResults[id]?.cleared
  ).length;

  const totalQs = results.reduce((acc, r) => acc + r.totalQuestions, 0);
  const totalFirstCorrect = results.reduce((acc, r) => acc + r.firstTryCorrectCount, 0);
  const firstTryAccuracyPct =
    totalQs > 0 ? Math.round((totalFirstCorrect / totalQs) * 100) : 0;

  const firstTryWrongIds = Array.from(
    new Set(results.flatMap((r) => r.firstTryWrongIds))
  ).sort();

  const dailyTarget = Math.max(1, state.settings.dailyLevelTarget ?? DEFAULT_DAILY_LEVEL_TARGET);
  const dailyLevelsClearedCount = state.dailyLevelsCleared?.[dateKey]?.length ?? 0;

  const unlockedEntertainmentMins =
    totalMainBlocksCleared >= 4 || daily.totalCoinsEarned >= 40
      ? state.settings.dailyEntertainmentMins
      : 0;
  const unlockedEarlyOff =
    (clearedResults.length >= 6 && daily.totalCoinsEarned >= 65) ||
    (dailyLevelsClearedCount >= dailyTarget && daily.goldStarAwarded);

  const body: Omit<DailyReceipt, 'checksum'> = {
    dateKey,
    clearedBlockCount: clearedResults.length,
    totalMainBlocksCleared,
    firstTryAccuracyPct,
    activeMinutes: daily.activeMinutes,
    totalCoinsEarned: daily.totalCoinsEarned,
    goldStarAwarded: daily.goldStarAwarded,
    unlockedEntertainmentMins,
    unlockedEarlyOff,
    firstTryWrongIds,
  };

  return {
    ...body,
    checksum: computeReceiptChecksum(body),
  };
}

export function verifyReceiptChecksum(receipt: DailyReceipt): boolean {
  const { checksum, ...body } = receipt;
  return computeReceiptChecksum(body) === checksum;
}

export function useWeeklyShieldForToday(
  state: AppStateV1,
  dateKey: string
): { ok: boolean; state: AppStateV1; reason?: string } {
  if (state.weeklyShield.remaining <= 0) {
    return { ok: false, state, reason: '本周容错盾牌已用完（每周一自动补满 1 面）。' };
  }
  const prevDaily = state.dailyRecords[dateKey] ?? createEmptyDailyRecord(dateKey);
  if (prevDaily.goldStarAwarded) {
    return { ok: false, state, reason: '今天已经拿到真懂金星，不需要消耗容错盾。' };
  }
  if (prevDaily.usedWeeklyShield) {
    return { ok: false, state, reason: '今天已经启用过容错盾。' };
  }

  const nextDaily: DailyRecord = {
    ...prevDaily,
    usedWeeklyShield: true,
    goldStarAwarded: true,
  };

  return {
    ok: true,
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      weeklyShield: {
        ...state.weeklyShield,
        remaining: state.weeklyShield.remaining - 1,
      },
      wallet: {
        ...state.wallet,
        goldStars: state.wallet.goldStars + 1,
        lifetimeStars: state.wallet.lifetimeStars + 1,
      },
      dailyRecords: {
        ...state.dailyRecords,
        [dateKey]: nextDaily,
      },
    },
  };
}

export function redeemReward(
  state: AppStateV1,
  rewardId: string,
  dateKey: string
): { ok: boolean; state: AppStateV1; reason?: string } {
  const item = state.wishlist.find((w) => w.id === rewardId);
  if (!item) return { ok: false, state, reason: '找不到该心愿项。' };
  if (state.wallet.goldStars < item.costStars) {
    return { ok: false, state, reason: `真懂金星不足（需 ${item.costStars} 颗）。` };
  }
  if (state.wallet.coins < item.costCoins) {
    return { ok: false, state, reason: `能量币不足（需 ${item.costCoins} 币）。` };
  }
  const rec = {
    id: `RDM-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    dateKey,
    rewardTitle: item.title,
    costStars: item.costStars,
    costCoins: item.costCoins,
  };
  return {
    ok: true,
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      wallet: {
        ...state.wallet,
        goldStars: state.wallet.goldStars - item.costStars,
        coins: state.wallet.coins - item.costCoins,
      },
      redemptions: [rec, ...state.redemptions],
    },
  };
}

function getSafeCabin(state: AppStateV1): StarCabinState {
  const raw = state.starCabin;
  if (!raw) {
    return {
      ownedItemIds: [...STARTER_CABIN_ITEM_IDS],
      equipped: { ...DEFAULT_STAR_CABIN.equipped },
      lampOn: DEFAULT_STAR_CABIN.lampOn,
      mascotName: DEFAULT_STAR_CABIN.mascotName,
    };
  }
  const owned = Array.from(
    new Set([
      ...STARTER_CABIN_ITEM_IDS,
      ...raw.ownedItemIds.filter((id) => typeof id === 'string' && id.trim().length > 0),
    ])
  );
  const ownedSet = new Set(owned);
  const safeEquipped: Partial<Record<CabinSlotId, string>> = {};
  for (const [slotKey, itemId] of Object.entries(raw.equipped ?? {})) {
    if (typeof itemId !== 'string' || !ownedSet.has(itemId)) continue;
    const def = CABIN_ITEM_BY_ID[itemId];
    if (def && def.slot === slotKey) {
      safeEquipped[def.slot] = itemId;
    }
  }
  if (!safeEquipped.room) {
    safeEquipped.room = DEFAULT_STAR_CABIN.equipped.room;
  }
  return {
    ownedItemIds: owned,
    equipped: safeEquipped,
    lampOn: raw.lampOn,
    mascotName: raw.mascotName,
    ...(raw.placements !== undefined ? { placements: raw.placements } : {}),
    ...(raw.dollOutfits !== undefined ? { dollOutfits: raw.dollOutfits } : {}),
    ...(raw.activeDollId !== undefined ? { activeDollId: raw.activeDollId } : {}),
    ...(raw.gachaPity4 !== undefined ? { gachaPity4: raw.gachaPity4 } : {}),
    ...(raw.gachaPity5 !== undefined ? { gachaPity5: raw.gachaPity5 } : {}),
    ...(raw.townLayoutVersion !== undefined ? { townLayoutVersion: raw.townLayoutVersion } : {}),
    ...(raw.v6Placements !== undefined ? { v6Placements: raw.v6Placements } : {}),
    ...(raw.legacyPlacementsV5Backup !== undefined
      ? { legacyPlacementsV5Backup: raw.legacyPlacementsV5Backup }
      : {}),
    ...(raw.v6FloorThemes !== undefined ? { v6FloorThemes: raw.v6FloorThemes } : {}),
    ...(raw.v6ActiveFloorId !== undefined ? { v6ActiveFloorId: raw.v6ActiveFloorId } : {}),
  };
}

function hasCabinItemOrTwin(ownedItemIds: readonly string[], itemId: string): boolean {
  if (ownedItemIds.includes(itemId)) return true;
  const twinDwId = LEGACY_MASCOT_TO_WARDROBE_MAP[itemId];
  return Boolean(twinDwId && ownedItemIds.includes(twinDwId));
}

export function buyCabinItem(
  state: AppStateV1,
  itemId: string
): { ok: boolean; state: AppStateV1; item?: CabinItemDef; reason?: string } {
  const item = CABIN_ITEM_BY_ID[itemId];
  if (!item) {
    return { ok: false, state, reason: '找不到该星屋物品。' };
  }
  if (item.acquireMode === 'achievement' || item.acquireMode === 'starter') {
    return { ok: false, state, reason: '该物品为专属奖励，不可直接购买。' };
  }
  const cabin = getSafeCabin(state);
  if (hasCabinItemOrTwin(cabin.ownedItemIds, item.id)) {
    return { ok: false, state, reason: '你已经拥有这件物品啦，可以直接装扮！' };
  }
  if (state.wallet.coins < item.priceCoins) {
    return {
      ok: false,
      state,
      reason: `能量币不足（还差 ${item.priceCoins - state.wallet.coins} 币）。`,
    };
  }

  const nextCabin: StarCabinState = {
    ...cabin,
    ownedItemIds: [...cabin.ownedItemIds, item.id],
  };

  return {
    ok: true,
    item,
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      wallet: {
        ...state.wallet,
        coins: state.wallet.coins - item.priceCoins,
      },
      starCabin: nextCabin,
    },
  };
}

const GACHA_TIER_WEIGHTS: Record<GachaStarTier, number> = {
  3: 60,
  4: 30,
  5: 10,
};

function resolveItemStarTier(item: CabinItemDef): GachaStarTier {
  if (item.starTier === 3 || item.starTier === 4 || item.starTier === 5) {
    return item.starTier;
  }
  if (item.rarity === 'rare') {
    return item.priceCoins >= 50 ? 5 : 4;
  }
  return 3;
}

function safeRngUnit(rng: () => number): number {
  const raw = rng();
  return Number.isFinite(raw) ? Math.min(0.999999999999, Math.max(0, raw)) : 0;
}

export interface RollCabinGachaOptions {
  customCatalog?: readonly CabinItemDef[];
  rng?: () => number;
}

export interface RollCabinGachaResult {
  ok: boolean;
  state: AppStateV1;
  item?: CabinItemDef;
  starTier?: GachaStarTier;
  paidWithCoins?: number;
  reason?: string;
}

/**
 * White-hat zero-duplicate weighted gacha:
 * - Filters out already-owned items and achievement-exclusive / starter items.
 * - Base tier weights: 3-star 60% / 4-star 30% / 5-star 10% (automatically re-normalized
 *   over remaining non-empty tiers so the pool can always be completed with 0 duplicates).
 * - Pity protection: guarantees >= 4-star every 5 rolls (gachaPity4) and 5-star every
 *   10 rolls (gachaPity5) whenever items of those tiers remain in the pool.
 * - Backward compatible with legacy rollCabinGacha(state) and rollCabinGacha(state, rng).
 */
export function rollCabinGacha(
  state: AppStateV1,
  customCatalogOrRng?: (() => number) | readonly CabinItemDef[] | RollCabinGachaOptions,
  maybeRng?: () => number
): RollCabinGachaResult {
  let catalog: readonly CabinItemDef[] = CABIN_CATALOG;
  let rng: () => number = maybeRng ?? Math.random;

  if (typeof customCatalogOrRng === 'function') {
    rng = customCatalogOrRng;
  } else if (Array.isArray(customCatalogOrRng)) {
    catalog = customCatalogOrRng;
  } else if (customCatalogOrRng && typeof customCatalogOrRng === 'object') {
    const opts = customCatalogOrRng as RollCabinGachaOptions;
    if (opts.customCatalog) catalog = opts.customCatalog;
    if (opts.rng) rng = opts.rng;
  }

  const cabin = getSafeCabin(state);
  const pool = catalog.filter(
    (item) =>
      !hasCabinItemOrTwin(cabin.ownedItemIds, item.id) &&
      item.acquireMode !== 'achievement' &&
      item.acquireMode !== 'starter'
  );

  if (pool.length === 0) {
    return { ok: false, state, reason: '星屋图鉴已全部集齐，没有可抽取的新物品啦！' };
  }
  const tokens = state.wallet.gachaTokens ?? 0;
  const useToken = tokens >= 1;
  const useCoins = !useToken && state.wallet.coins >= GACHA_COIN_COST;
  if (!useToken && !useCoins) {
    return {
      ok: false,
      state,
      reason: `需要 1 枚扭蛋币或 ${GACHA_COIN_COST} 能量币（约 1 小时专注学习）`,
    };
  }

  const pool3: CabinItemDef[] = [];
  const pool4: CabinItemDef[] = [];
  const pool5: CabinItemDef[] = [];
  for (const item of pool) {
    const tier = resolveItemStarTier(item);
    if (tier === 5) pool5.push(item);
    else if (tier === 4) pool4.push(item);
    else pool3.push(item);
  }

  const prevPity4 = Math.max(0, Math.floor(cabin.gachaPity4 ?? 0));
  const prevPity5 = Math.max(0, Math.floor(cabin.gachaPity5 ?? 0));
  const nextCount4 = prevPity4 + 1;
  const nextCount5 = prevPity5 + 1;

  let candidateBuckets: Array<{ tier: GachaStarTier; items: CabinItemDef[]; weight: number }>;
  if (nextCount5 >= 10 && pool5.length > 0) {
    candidateBuckets = [{ tier: 5, items: pool5, weight: GACHA_TIER_WEIGHTS[5] }];
  } else if (nextCount4 >= 5 && (pool4.length > 0 || pool5.length > 0)) {
    candidateBuckets = [
      ...(pool4.length > 0
        ? [{ tier: 4 as const, items: pool4, weight: GACHA_TIER_WEIGHTS[4] }]
        : []),
      ...(pool5.length > 0
        ? [{ tier: 5 as const, items: pool5, weight: GACHA_TIER_WEIGHTS[5] }]
        : []),
    ];
  } else {
    candidateBuckets = [
      ...(pool3.length > 0
        ? [{ tier: 3 as const, items: pool3, weight: GACHA_TIER_WEIGHTS[3] }]
        : []),
      ...(pool4.length > 0
        ? [{ tier: 4 as const, items: pool4, weight: GACHA_TIER_WEIGHTS[4] }]
        : []),
      ...(pool5.length > 0
        ? [{ tier: 5 as const, items: pool5, weight: GACHA_TIER_WEIGHTS[5] }]
        : []),
    ];
  }

  let chosenBucket = candidateBuckets[candidateBuckets.length - 1]!;
  if (candidateBuckets.length > 1) {
    const totalWeight = candidateBuckets.reduce((acc, b) => acc + b.weight, 0);
    let cursor = safeRngUnit(rng) * totalWeight;
    for (const bucket of candidateBuckets) {
      cursor -= bucket.weight;
      if (cursor < 0) {
        chosenBucket = bucket;
        break;
      }
    }
  }

  const itemIdx = Math.floor(safeRngUnit(rng) * chosenBucket.items.length);
  const won = chosenBucket.items[itemIdx]!;
  const wonTier = chosenBucket.tier;

  const nextPity5 = wonTier === 5 ? 0 : nextCount5;
  const nextPity4 = wonTier >= 4 ? 0 : nextCount4;

  const nextCabin: StarCabinState = {
    ...cabin,
    ownedItemIds: [...cabin.ownedItemIds, won.id],
    gachaPity4: nextPity4,
    gachaPity5: nextPity5,
  };

  return {
    ok: true,
    item: won,
    starTier: wonTier,
    ...(useCoins ? { paidWithCoins: GACHA_COIN_COST } : {}),
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      wallet: {
        ...state.wallet,
        gachaTokens: useToken ? tokens - 1 : tokens,
        coins: useCoins ? state.wallet.coins - GACHA_COIN_COST : state.wallet.coins,
      },
      starCabin: nextCabin,
    },
  };
}

export interface ClaimAchievementRewardPayload {
  id: string;
  coins?: number;
  gachaTokens?: number;
  unlockItemId?: string;
  nowIso?: string;
}

export interface ClaimAchievementRewardResult {
  ok: boolean;
  state: AppStateV1;
  coinsAwarded: number;
  gachaTokensAwarded: number;
  unlockedItemId?: string;
  reason?: string;
}

/**
 * Idempotently claim an achievement reward:
 * - Rejects empty IDs or already-claimed achievements without mutating state.
 * - First claim credits coins, gachaTokens, optionally unlocks a cabin trophy or doll
 *   wardrobe item into starCabin.ownedItemIds, and records the claim in state.claimedAchievements.
 */
export function claimAchievementReward(
  state: AppStateV1,
  payload: ClaimAchievementRewardPayload
): ClaimAchievementRewardResult {
  const id = payload.id.trim();
  if (!id) {
    return {
      ok: false,
      state,
      coinsAwarded: 0,
      gachaTokensAwarded: 0,
      reason: '成就编号无效。',
    };
  }

  const prevClaimed = state.claimedAchievements ?? {};
  if (prevClaimed[id]) {
    return {
      ok: false,
      state,
      coinsAwarded: 0,
      gachaTokensAwarded: 0,
      reason: '该成就奖励已经领取过了。',
    };
  }

  const coinsAwarded =
    typeof payload.coins === 'number' && Number.isFinite(payload.coins)
      ? Math.max(0, Math.round(payload.coins))
      : 0;
  const gachaTokensAwarded =
    typeof payload.gachaTokens === 'number' && Number.isFinite(payload.gachaTokens)
      ? Math.max(0, Math.floor(payload.gachaTokens))
      : 0;
  const claimedAt =
    payload.nowIso && payload.nowIso.trim().length > 0
      ? payload.nowIso
      : new Date().toISOString();

  let nextCabin: StarCabinState | undefined;
  let unlockedItemId: string | undefined;
  const rawUnlockId = payload.unlockItemId?.trim();
  if (rawUnlockId) {
    const cabin = getSafeCabin(state);
    if (!cabin.ownedItemIds.includes(rawUnlockId)) {
      nextCabin = {
        ...cabin,
        ownedItemIds: [...cabin.ownedItemIds, rawUnlockId],
      };
      unlockedItemId = rawUnlockId;
    } else {
      nextCabin = cabin;
    }
  }

  return {
    ok: true,
    coinsAwarded,
    gachaTokensAwarded,
    ...(unlockedItemId ? { unlockedItemId } : {}),
    state: {
      ...state,
      updatedAt: claimedAt,
      wallet: {
        ...state.wallet,
        coins: state.wallet.coins + coinsAwarded,
        lifetimeCoins: state.wallet.lifetimeCoins + coinsAwarded,
        gachaTokens: (state.wallet.gachaTokens ?? 0) + gachaTokensAwarded,
        lifetimeGachaTokens: (state.wallet.lifetimeGachaTokens ?? 0) + gachaTokensAwarded,
      },
      claimedAchievements: {
        ...prevClaimed,
        [id]: {
          claimedAt,
          rewardGranted: true,
        },
      },
      ...(nextCabin ? { starCabin: nextCabin } : {}),
    },
  };
}

export function equipCabinItem(
  state: AppStateV1,
  slot: CabinSlotId,
  itemId: string | null
): { ok: boolean; state: AppStateV1; reason?: string } {
  const cabin = getSafeCabin(state);
  if (itemId === null || itemId === '') {
    if (slot === 'room') {
      return { ok: false, state, reason: '房间主题至少需要保留一套背景哦。' };
    }
    const nextEquipped = { ...cabin.equipped };
    delete nextEquipped[slot];
    return {
      ok: true,
      state: {
        ...state,
        updatedAt: new Date().toISOString(),
        starCabin: {
          ...cabin,
          equipped: nextEquipped,
        },
      },
    };
  }

  const item = CABIN_ITEM_BY_ID[itemId];
  if (!item) {
    return { ok: false, state, reason: '找不到该星屋物品。' };
  }
  if (item.slot !== slot) {
    return { ok: false, state, reason: '该物品与目标装扮槽位不匹配。' };
  }
  if (!hasCabinItemOrTwin(cabin.ownedItemIds, item.id)) {
    return { ok: false, state, reason: '你还没有解锁这件物品哦。' };
  }

  return {
    ok: true,
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      starCabin: {
        ...cabin,
        equipped: {
          ...cabin.equipped,
          [slot]: item.id,
        },
      },
    },
  };
}

export function toggleCabinLamp(state: AppStateV1): AppStateV1 {
  const cabin = getSafeCabin(state);
  return {
    ...state,
    updatedAt: new Date().toISOString(),
    starCabin: {
      ...cabin,
      lampOn: !cabin.lampOn,
    },
  };
}

export function isCabinDecorUnlocked(
  state: AppStateV1,
  dateKey: string
): { unlocked: boolean; remainingLevels: number; required: number } {
  const rawReq = state.settings.cabinUnlockAfterLevels ?? 0;
  const required = rawReq === 3 || rawReq === 6 ? rawReq : 0;
  const clearedToday = state.dailyLevelsCleared?.[dateKey]?.length ?? 0;
  const remainingLevels = Math.max(0, required - clearedToday);
  return {
    unlocked: remainingLevels === 0,
    remainingLevels,
    required,
  };
}
