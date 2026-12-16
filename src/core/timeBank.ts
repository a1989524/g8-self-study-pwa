import type { PlayTimeBankState, PlayTimeEarnRatio } from './types';

/** Default ratio: study 5 focused minutes to earn 1 minute of Star House / Dress-up / Shop play time */
export const DEFAULT_PLAY_TIME_RATIO: PlayTimeEarnRatio = 5;

/** Daily starter experience allowance (2 minutes = 120 seconds) granted on first open each day */
export const DAILY_STARTER_PLAY_SEC = 120;

export const VALID_PLAY_TIME_RATIOS: readonly PlayTimeEarnRatio[] = [3, 5, 8, 0] as const;

export function normalizePlayTimeRatio(raw: unknown): PlayTimeEarnRatio {
  if (raw === 0 || raw === 3 || raw === 5 || raw === 8) {
    return raw;
  }
  return DEFAULT_PLAY_TIME_RATIO;
}

function toNonNegInt(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0
    ? Math.floor(val)
    : fallback;
}

/**
 * Ensure a valid Study-to-Play Time Bank record for `dateKey`.
 * Automatically rolls over to a fresh day with DAILY_STARTER_PLAY_SEC (120s) starter allowance.
 */
export function ensureTodayTimeBank(
  bank: PlayTimeBankState | undefined | null,
  dateKey: string
): PlayTimeBankState {
  if (!bank || bank.dateKey !== dateKey) {
    return {
      dateKey,
      studyCarrySec: 0,
      remainingPlaySec: DAILY_STARTER_PLAY_SEC,
      totalEarnedSecToday: 0,
      totalSpentSecToday: 0,
    };
  }

  const studyCarrySec = toNonNegInt(bank.studyCarrySec, 0);
  const remainingPlaySec = toNonNegInt(bank.remainingPlaySec, DAILY_STARTER_PLAY_SEC);
  const totalEarnedSecToday = toNonNegInt(bank.totalEarnedSecToday, 0);
  const totalSpentSecToday = toNonNegInt(bank.totalSpentSecToday, 0);

  if (
    studyCarrySec === bank.studyCarrySec &&
    remainingPlaySec === bank.remainingPlaySec &&
    totalEarnedSecToday === bank.totalEarnedSecToday &&
    totalSpentSecToday === bank.totalSpentSecToday
  ) {
    return bank;
  }

  return {
    dateKey,
    studyCarrySec,
    remainingPlaySec,
    totalEarnedSecToday,
    totalSpentSecToday,
  };
}

/**
 * Record active, non-AFK study seconds and convert every `ratio * 60` seconds into +60s play time.
 */
export function recordActiveStudySeconds(
  bank: PlayTimeBankState | undefined | null,
  deltaSec: number,
  ratio: PlayTimeEarnRatio | undefined,
  dateKey: string
): PlayTimeBankState {
  const todayBank = ensureTodayTimeBank(bank, dateKey);
  const safeDelta = toNonNegInt(deltaSec, 0);
  if (safeDelta <= 0) {
    return todayBank;
  }

  const safeRatio = normalizePlayTimeRatio(ratio);
  if (safeRatio === 0) {
    return todayBank;
  }

  const thresholdSec = safeRatio * 60;
  const totalCarry = todayBank.studyCarrySec + safeDelta;
  const earnedMinutes = Math.floor(totalCarry / thresholdSec);
  const earnedPlaySec = earnedMinutes * 60;
  const nextCarrySec = totalCarry % thresholdSec;

  return {
    ...todayBank,
    studyCarrySec: nextCarrySec,
    remainingPlaySec: todayBank.remainingPlaySec + earnedPlaySec,
    totalEarnedSecToday: todayBank.totalEarnedSecToday + earnedPlaySec,
  };
}

/**
 * Consume Star House play time seconds.
 * When `ratio === 0` (unlimited), never deducts remainingPlaySec.
 * Otherwise clamps remainingPlaySec at 0.
 */
export function consumePlaySeconds(
  bank: PlayTimeBankState | undefined | null,
  deltaSec: number,
  ratio: PlayTimeEarnRatio | undefined,
  dateKey: string
): PlayTimeBankState {
  const todayBank = ensureTodayTimeBank(bank, dateKey);
  const safeRatio = normalizePlayTimeRatio(ratio);
  const safeDelta = toNonNegInt(deltaSec, 0);
  if (safeRatio === 0 || safeDelta <= 0) {
    return todayBank;
  }

  const actualSpent = Math.min(todayBank.remainingPlaySec, safeDelta);
  if (actualSpent <= 0) {
    return todayBank;
  }

  return {
    ...todayBank,
    remainingPlaySec: Math.max(0, todayBank.remainingPlaySec - actualSpent),
    totalSpentSecToday: todayBank.totalSpentSecToday + actualSpent,
  };
}

/**
 * Parent PIN-verified temporary bonus play minutes (e.g., +5 min).
 */
export function grantBonusPlayMinutes(
  bank: PlayTimeBankState | undefined | null,
  mins: number,
  dateKey: string
): PlayTimeBankState {
  const todayBank = ensureTodayTimeBank(bank, dateKey);
  const safeMins = toNonNegInt(mins, 0);
  if (safeMins <= 0) {
    return todayBank;
  }

  const bonusSec = safeMins * 60;
  return {
    ...todayBank,
    remainingPlaySec: todayBank.remainingPlaySec + bonusSec,
    totalEarnedSecToday: todayBank.totalEarnedSecToday + bonusSec,
  };
}

/**
 * Remaining focused study seconds required to earn the next +01:00 of Star House play time.
 */
export function getSecondsToNextPlayMinute(
  bank: PlayTimeBankState | undefined | null,
  ratio: PlayTimeEarnRatio | undefined,
  dateKey: string
): number {
  const safeRatio = normalizePlayTimeRatio(ratio);
  if (safeRatio === 0) return 0;
  const todayBank = ensureTodayTimeBank(bank, dateKey);
  const thresholdSec = safeRatio * 60;
  const remainder = todayBank.studyCarrySec % thresholdSec;
  return thresholdSec - remainder;
}

/**
 * Format seconds as MM:SS countdown string (e.g. 120 -> "02:00", 5 -> "00:05", 0 -> "00:00").
 */
export function formatCountdownMmSs(sec: number): string {
  const safeSec = toNonNegInt(sec, 0);
  const mins = Math.floor(safeSec / 60);
  const remSec = safeSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(remSec).padStart(2, '0')}`;
}
