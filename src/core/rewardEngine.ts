import {
  CABIN_CATALOG,
  CABIN_ITEM_BY_ID,
  DEFAULT_STAR_CABIN,
  STARTER_CABIN_ITEM_IDS,
} from '../data/cabinCatalog';
import type {
  AppStateV1,
  BlockSessionResult,
  CabinItemDef,
  CabinSlotId,
  DailyReceipt,
  DailyRecord,
  LevelProgressRecord,
  QuestSubjectTab,
  StarCabinState,
  StudyBlockId,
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
 * Compute anti-frustration 1-3 level stars:
 * - Guaranteed 1 star for completing the level
 * - 2 stars when firstTryAccuracyPct >= 80 && skippedCount === 0
 * - 3 stars when firstTryAccuracyPct >= 95 && usedHintsCount === 0 && skippedCount === 0
 */
export function computeLevelStars(
  firstTryAccuracyPct: number,
  usedHintsCount: number,
  skippedCount: number
): 1 | 2 | 3 {
  if (firstTryAccuracyPct >= 95 && usedHintsCount === 0 && skippedCount === 0) {
    return 3;
  }
  if (firstTryAccuracyPct >= 80 && skippedCount === 0) {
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
  const starsEarned = computeLevelStars(accuracyPct, payload.usedHintsCount, payload.skippedCount);

  const prevProgressMap = state.levelProgress ?? {};
  const prevProgress = prevProgressMap[payload.levelId];
  const isFirstClear = !prevProgress || prevProgress.completedCount === 0;

  // Anti-farming: only first-ever clear of a level awards coins; replays award 0 coins
  const coinsAwarded = isFirstClear
    ? 8 + (starsEarned === 3 ? 4 : 0) + (payload.isRevenge ? 6 : 0)
    : 0;

  const nextLevelRecord: LevelProgressRecord = {
    levelId: payload.levelId,
    stars: prevProgress
      ? (Math.max(prevProgress.stars, starsEarned) as 0 | 1 | 2 | 3)
      : starsEarned,
    bestAccuracyPct: prevProgress
      ? Math.max(prevProgress.bestAccuracyPct, accuracyPct)
      : accuracyPct,
    completedCount: (prevProgress?.completedCount ?? 0) + 1,
    lastPlayedAt: payload.completedAt,
  };

  const prevDailyLevelsMap = state.dailyLevelsCleared ?? {};
  const prevDailyLevels = prevDailyLevelsMap[payload.dateKey] ?? [];
  const alreadyClearedToday = prevDailyLevels.includes(payload.levelId);
  const nextDailyLevels = alreadyClearedToday
    ? prevDailyLevels
    : [...prevDailyLevels, payload.levelId];
  const dailyLevelsCount = nextDailyLevels.length;

  // Aggregate into dailyRecords[dateKey] so ParentCenter's DailyReceipt & checksum stay 100% live
  const prevDaily = state.dailyRecords[payload.dateKey] ?? createEmptyDailyRecord(payload.dateKey);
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

  const gachaTokensAwarded =
    (isFirstClear && payload.isBoss ? 1 : 0) +
    (isFirstClear && payload.isRevenge ? 1 : 0) +
    (newlyAwardedStar ? 1 : 0);

  const nextDaily: DailyRecord = {
    ...prevDaily,
    blockResults: nextBlockResults,
    totalCoinsEarned: nextDailyCoins,
    goldStarAwarded: prevDaily.goldStarAwarded || qualifiesForStar,
    activeMinutes: nextActiveMinutes,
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
    levelProgress: {
      ...prevProgressMap,
      [payload.levelId]: nextLevelRecord,
    },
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
  const safeCoins = Math.max(0, Math.round(coins));
  const gachaTokensAwarded = 1;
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
        gachaTokens: (state.wallet.gachaTokens ?? 0) + gachaTokensAwarded,
        lifetimeGachaTokens: (state.wallet.lifetimeGachaTokens ?? 0) + gachaTokensAwarded,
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
      ...raw.ownedItemIds.filter((id) => Boolean(CABIN_ITEM_BY_ID[id])),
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
  };
}

export function buyCabinItem(
  state: AppStateV1,
  itemId: string
): { ok: boolean; state: AppStateV1; item?: CabinItemDef; reason?: string } {
  const item = CABIN_ITEM_BY_ID[itemId];
  if (!item) {
    return { ok: false, state, reason: '找不到该星屋物品。' };
  }
  const cabin = getSafeCabin(state);
  if (cabin.ownedItemIds.includes(item.id)) {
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

export function rollCabinGacha(
  state: AppStateV1,
  rng: () => number = Math.random
): { ok: boolean; state: AppStateV1; item?: CabinItemDef; reason?: string } {
  const cabin = getSafeCabin(state);
  const owned = new Set(cabin.ownedItemIds);
  const pool = CABIN_CATALOG.filter((i) => !owned.has(i.id));

  if (pool.length === 0) {
    return { ok: false, state, reason: '星屋图鉴已全部集齐，没有可抽取的新物品啦！' };
  }
  const tokens = state.wallet.gachaTokens ?? 0;
  if (tokens < 1) {
    return {
      ok: false,
      state,
      reason: '扭蛋币不足（击败守关 Boss、复仇错题、开启宝箱或达成每日金星可得）。',
    };
  }

  const rawRand = rng();
  const safeRand = Number.isFinite(rawRand)
    ? Math.min(0.999999999999, Math.max(0, rawRand))
    : 0;
  const idx = Math.floor(safeRand * pool.length);
  const won = pool[idx]!;

  const nextCabin: StarCabinState = {
    ...cabin,
    ownedItemIds: [...cabin.ownedItemIds, won.id],
  };

  return {
    ok: true,
    item: won,
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      wallet: {
        ...state.wallet,
        gachaTokens: tokens - 1,
      },
      starCabin: nextCabin,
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
  if (!cabin.ownedItemIds.includes(item.id)) {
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
