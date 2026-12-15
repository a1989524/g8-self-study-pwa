import { useCallback, useEffect, useRef, useState } from 'react';

export type MinPageDwellSec = 0 | 10 | 15 | 20 | 30;

export const DEFAULT_MIN_PAGE_DWELL_SEC: MinPageDwellSec = 15;

export const ALLOWED_MIN_PAGE_DWELL_SECS: readonly MinPageDwellSec[] = [
  0,
  10,
  15,
  20,
  30,
];

export function resolveMinPageDwellSec(raw: unknown): MinPageDwellSec {
  if (raw === 0 || raw === 10 || raw === 15 || raw === 20 || raw === 30) {
    return raw;
  }
  return DEFAULT_MIN_PAGE_DWELL_SEC;
}

export interface DwellLockResult {
  /** Whole seconds remaining before forward page turn is allowed (0 when unlocked) */
  remainingSec: number;
  /** True when forward page turn is currently locked */
  isLocked: boolean;
  /** Progress percentage from 0 to 100 */
  progressPct: number;
  /** Configured minimum seconds for the current page */
  minSeconds: number;
  /** True when the given pageKey has already satisfied the dwell timer in this session */
  isKeyUnlocked: (key: string | null) => boolean;
  /** Ephemeral gentle notice when user clicks next too early */
  blockedNotice: string | null;
  /** Call when a blocked forward navigation is attempted */
  notifyBlocked: (customHint?: string) => void;
}

/**
 * Per-page minimum dwell lock to prevent rapid clicking through knowledge slides
 * and quiz questions. Once a pageKey completes its dwell timer within the current
 * session, returning to that same pageKey later does not re-lock it.
 */
export function useDwellLock(
  pageKey: string | null,
  minSecondsInput: number
): DwellLockResult {
  const minSeconds = Math.max(0, Math.floor(Number.isFinite(minSecondsInput) ? minSecondsInput : DEFAULT_MIN_PAGE_DWELL_SEC));
  const unlockedKeysRef = useRef<Set<string>>(new Set());
  const pageStartMsRef = useRef<{ key: string | null; startedAt: number }>({
    key: null,
    startedAt: 0,
  });
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const computeInitialRemaining = (key: string | null, mins: number): number => {
    if (!key || mins <= 0) return 0;
    if (unlockedKeysRef.current.has(key)) return 0;
    return mins;
  };

  const [remainingSec, setRemainingSec] = useState<number>(() =>
    computeInitialRemaining(pageKey, minSeconds)
  );
  const [blockedNotice, setBlockedNotice] = useState<string | null>(null);

  useEffect(() => {
    setBlockedNotice(null);
    if (!pageKey || minSeconds <= 0) {
      pageStartMsRef.current = { key: pageKey, startedAt: Date.now() };
      setRemainingSec(0);
      return;
    }

    if (unlockedKeysRef.current.has(pageKey)) {
      pageStartMsRef.current = { key: pageKey, startedAt: Date.now() };
      setRemainingSec(0);
      return;
    }

    const startedAt = Date.now();
    pageStartMsRef.current = { key: pageKey, startedAt };
    setRemainingSec(minSeconds);

    const tick = () => {
      const elapsedMs = Math.max(0, Date.now() - startedAt);
      const remainMs = minSeconds * 1000 - elapsedMs;
      if (remainMs <= 0) {
        unlockedKeysRef.current.add(pageKey);
        setRemainingSec(0);
        setBlockedNotice(null);
      } else {
        setRemainingSec(Math.ceil(remainMs / 1000));
      }
    };

    const intervalId = setInterval(tick, 200);
    return () => {
      clearInterval(intervalId);
    };
  }, [pageKey, minSeconds]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  // Synchronous guard for the render frame immediately after pageKey changes
  const isFreshLockedPage =
    Boolean(pageKey) &&
    minSeconds > 0 &&
    !unlockedKeysRef.current.has(pageKey as string);

  const effectiveRemainingSec = isFreshLockedPage
    ? Math.max(
        remainingSec,
        pageStartMsRef.current.key === pageKey ? 0 : minSeconds
      )
    : 0;

  const isLocked = isFreshLockedPage && effectiveRemainingSec > 0;
  const progressPct =
    minSeconds <= 0 || !isLocked
      ? 100
      : Math.max(0, Math.min(100, Math.round(((minSeconds - effectiveRemainingSec) / minSeconds) * 100)));

  const isKeyUnlocked = useCallback(
    (key: string | null): boolean => {
      if (!key || minSeconds <= 0) return true;
      return unlockedKeysRef.current.has(key);
    },
    [minSeconds]
  );

  const notifyBlocked = useCallback(
    (customHint?: string) => {
      if (!isLocked) return;
      const msg =
        customHint ??
        `先认真看清本页内容，还需 ${effectiveRemainingSec} 秒才可翻页`;
      setBlockedNotice(msg);
      if (noticeTimerRef.current !== null) {
        clearTimeout(noticeTimerRef.current);
      }
      noticeTimerRef.current = setTimeout(() => {
        setBlockedNotice(null);
        noticeTimerRef.current = null;
      }, 2400);
    },
    [isLocked, effectiveRemainingSec]
  );

  return {
    remainingSec: effectiveRemainingSec,
    isLocked,
    progressPct,
    minSeconds,
    isKeyUnlocked,
    blockedNotice,
    notifyBlocked,
  };
}
