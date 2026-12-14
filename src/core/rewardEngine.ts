import type {
  AppStateV1,
  BlockSessionResult,
  DailyReceipt,
  DailyRecord,
  StudyBlockId,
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

/**
 * Anti-gaming blind-guess circuit breaker:
 * Triggered if >=3 consecutive first-try submissions were <2000ms OR first-try accuracy <50%.
 */
export function detectBlindGuess(
  elapsedMsList: number[],
  firstTryCorrectCount: number,
  totalQuestions: number
): boolean {
  if (totalQuestions <= 0) return false;
  let fastStreak = 0;
  for (const ms of elapsedMsList) {
    if (ms < 2000) {
      fastStreak++;
      if (fastStreak >= 3) return true;
    } else {
      fastStreak = 0;
    }
  }
  return firstTryCorrectCount / totalQuestions < 0.5;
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
  const nextDailyCoins = clearedBlocks.reduce((acc, r) => acc + (r?.coinsAwarded ?? 0), 0);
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

  return {
    ...state,
    updatedAt: new Date().toISOString(),
    wallet: {
      coins: state.wallet.coins + deltaCoins,
      goldStars: state.wallet.goldStars + (newlyAwardedStar ? 1 : 0),
      lifetimeCoins: state.wallet.lifetimeCoins + deltaCoins,
      lifetimeStars: state.wallet.lifetimeStars + (newlyAwardedStar ? 1 : 0),
    },
    dailyRecords: {
      ...state.dailyRecords,
      [result.dateKey]: nextDaily,
    },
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

  const unlockedEntertainmentMins =
    totalMainBlocksCleared >= 4 || daily.totalCoinsEarned >= 40
      ? state.settings.dailyEntertainmentMins
      : 0;
  const unlockedEarlyOff = clearedResults.length >= 6 && daily.totalCoinsEarned >= 65;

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
