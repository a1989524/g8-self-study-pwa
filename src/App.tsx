import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Clock, Compass, KeyRound, Lock, WifiOff, X } from 'lucide-react';
import type {
  AppStateV1,
  BlockSessionResult,
  CabinSlotId,
  DollOutfitState,
  DrillQuestion,
  GachaStarTier,
  KnowledgeSubject,
  LevelNode,
  MilestoneChest,
  QuestSubjectTab,
  SavedQuestSession,
  StarCabinState,
  SubjectKey,
  SubjectTier,
  TownPlacement,
  WishRewardItem,
  WrongChoiceSnapshot,
} from './core/types';
import {
  DEFAULT_PARENT_PIN,
  getIsoWeekKey,
  getLocalDateKey,
  hashParentPin,
  loadDraftSession,
  loadState,
  saveDraftSession,
  saveStateWithQuotaGuard,
} from './core/storage';
import { scheduleQuestionReview } from './core/fsrsEngine';
import {
  getEffectiveMistakeList,
  recordMistakeSnapshot,
  resolveMistake,
} from './core/mistakeBook';
import { getSubjectTier } from './core/tierEngine';
import {
  DOLL_CHARACTER_BY_ID,
  DOLL_WARDROBE_BY_ID,
  getStarterWardrobeIds,
  isDollCharacterUnlocked,
  mapLegacyMascotItemsToWardrobe,
} from './core/dollRig';
import {
  type LevelCompletionOutcome,
  type LevelCompletionPayload,
  applyLevelCompletion,
  approveWishRequest,
  buyCabinItem,
  claimAchievementReward,
  claimMilestoneChest,
  equipCabinItem,
  rejectWishRequest,
  rollCabinGacha,
  submitWishRequest,
  toggleCabinLamp,
  toggleMathHelpId,
  useWeeklyShieldForToday,
} from './core/rewardEngine';
import {
  consumePlaySeconds,
  ensureTodayTimeBank,
  formatCountdownMmSs,
  getSecondsToNextPlayMinute,
  grantBonusPlayMinutes,
  normalizePlayTimeRatio,
  recordActiveStudySeconds,
} from './core/timeBank';
import { fireStarConfetti } from './core/confettiCanvas';
import {
  playAchievementUnlock,
  playStampResolved,
  playTap,
} from './core/soundEngine';
import {
  ACHIEVEMENT_BY_ID,
  evaluateAchievements,
  type AchievementDef,
} from './data/achievements';
import { DEFAULT_STAR_CABIN, STARTER_CABIN_ITEM_IDS } from './data/cabinCatalog';
import { KNOWLEDGE_BY_ID, QUESTION_BY_ID } from './data/catalog';
import {
  ALL_LEVEL_NODES,
  LEVEL_BY_ID,
  getRecommendedNextLevel,
  getStationsBySubject,
  isLevelUnlocked,
} from './data/levelMap';
import { AppIcon } from './components/AppIcon';
import { AchievementToast } from './components/AchievementToast';
import { QuestMap } from './components/QuestMap';
import { ParentGate } from './components/ParentGate';
import type { ParentSubTab } from './components/ParentCenter';
import type { BackupMetaSnapshot } from './components/SettingsBackup';
import type { StarHouseSubTab } from './components/StarHouse';

const MistakeBook = React.lazy(() =>
  import('./components/MistakeBook').then((m) => ({ default: m.MistakeBook }))
);
const StarHouse = React.lazy(() =>
  import('./components/StarHouse').then((m) => ({ default: m.StarHouse }))
);
const MicroLessonEngine = React.lazy(() =>
  import('./components/MicroLessonEngine').then((m) => ({ default: m.MicroLessonEngine }))
);
const TwinBlitzModal = React.lazy(() =>
  import('./components/TwinBlitzModal').then((m) => ({ default: m.TwinBlitzModal }))
);
const DrillRunner = React.lazy(() =>
  import('./components/drills/DrillRunner').then((m) => ({ default: m.DrillRunner }))
);
const ParentCenter = React.lazy(() => import('./components/ParentCenter'));

type FrontTab = 'map' | 'mistakes' | 'stars';

interface RevengeSession {
  runKey: number;
  subject: QuestSubjectTab;
  questionIds: string[];
  practiceOnly?: boolean;
}

interface PracticeSession {
  id: number;
  title: string;
  paperTip: string;
  queue: DrillQuestion[];
}

const DRAFT_SAVE_DEBOUNCE_MS = 400;
const CABIN_TIMER_INTERVAL_MS = 60_000;
const CABIN_MINUTES_RETENTION_DAYS = 30;
const MS_PER_DAY = 86_400_000;
const STUDY_BANK_TICK_MS = 5_000;
const STUDY_BANK_STEP_SEC = 5;
const STUDY_AFK_WINDOW_MS = 90_000;
const PLAY_BANK_TICK_MS = 1_000;
const PLAY_BANK_PERSIST_INTERVAL_TICKS = 5;
const DRAFT_QUOTA_WARNING =
  '本地存储空间接近上限，草稿未能及时写入，请尽快在家长中心导出 JSON 备份。';

const SUBJECT_NAMES: Record<QuestSubjectTab, string> = {
  bio: '八上生物',
  geo: '八上地理',
  history: '八上历史',
  physics: '八上物理',
  english: '八上英语',
  chinese: '八上语文',
  math: '八上数学',
};

const QUESTION_TO_LEVEL_ID: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const node of ALL_LEVEL_NODES) {
    for (const qId of node.questionIds) {
      if (!(qId in map)) {
        map[qId] = node.id;
      }
    }
  }
  return map;
})();

function getSafeStarCabin(prev: AppStateV1): StarCabinState {
  const raw = prev.starCabin;
  if (!raw) {
    return {
      ownedItemIds: [...STARTER_CABIN_ITEM_IDS],
      equipped: { ...DEFAULT_STAR_CABIN.equipped },
      lampOn: DEFAULT_STAR_CABIN.lampOn,
      mascotName: DEFAULT_STAR_CABIN.mascotName,
    };
  }
  return {
    ...raw,
    ownedItemIds: Array.from(new Set([...STARTER_CABIN_ITEM_IDS, ...raw.ownedItemIds])),
    equipped: { ...raw.equipped },
  };
}

function pruneOldCabinMinutes(
  prevMap: Record<string, number> | undefined,
  nowMs: number
): Record<string, number> {
  const cutoffMs = nowMs - CABIN_MINUTES_RETENTION_DAYS * MS_PER_DAY;
  const next: Record<string, number> = {};
  for (const [key, mins] of Object.entries(prevMap ?? {})) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!m) continue;
    const ts = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
    if (Number.isFinite(ts) && ts >= cutoffMs && Number.isFinite(mins) && mins >= 0) {
      next[key] = mins;
    }
  }
  return next;
}

function findNextLevelAfter(current: LevelNode, state: AppStateV1): LevelNode | null {
  const stations = getStationsBySubject(current.subject);
  const flatNodes: LevelNode[] = [];
  for (const st of stations) {
    flatNodes.push(...st.levels);
    if (st.bossLevel) flatNodes.push(st.bossLevel);
  }
  const idx = flatNodes.findIndex((n) => n.id === current.id);
  if (idx >= 0) {
    for (let i = idx + 1; i < flatNodes.length; i++) {
      const candidate = flatNodes[i]!;
      if (isLevelUnlocked(candidate.id, state)) {
        return candidate;
      }
    }
  }
  const rec = getRecommendedNextLevel(state, current.subject);
  return rec && rec.id !== current.id ? rec : null;
}

const LazyViewSkeleton: React.FC<{ testId?: string }> = ({ testId = 'lazy-view-skeleton' }) => (
  <div className="parent-skeleton" data-testid={testId}>
    <div className="skeleton-bar lg" />
    <div className="skeleton-bar md" />
    <div className="skeleton-card" />
  </div>
);

export const App: React.FC = () => {
  const [state, setState] = useState<AppStateV1>(() => loadState());
  const stateRef = useRef<AppStateV1>(state);
  stateRef.current = state;

  const [mainSaveVersion, setMainSaveVersion] = useState<number>(0);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const [frontTab, setFrontTab] = useState<FrontTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('v6house') === '1') return 'stars';
    }
    return 'map';
  });
  const [mistakeLevelFilter, setMistakeLevelFilter] = useState<string | null>(null);
  const [mistakeInitialSubject, setMistakeInitialSubject] = useState<QuestSubjectTab | 'all'>('all');
  const [starHouseInitialSubTab, setStarHouseInitialSubTab] = useState<StarHouseSubTab>('house');
  const [starHouseSubTabSignal, setStarHouseSubTabSignal] = useState<number>(0);

  const [activeLevelId, setActiveLevelId] = useState<string | null>(null);
  const activeLevelIdRef = useRef<string | null>(activeLevelId);
  activeLevelIdRef.current = activeLevelId;

  const [revengeSession, setRevengeSession] = useState<RevengeSession | null>(null);
  const [consecutiveClearsToday, setConsecutiveClearsToday] = useState<number>(0);
  const consecutiveClearsRef = useRef<number>(0);
  consecutiveClearsRef.current = consecutiveClearsToday;

  const [showParentGate, setShowParentGate] = useState(false);
  const [parentGatePurpose, setParentGatePurpose] = useState<'open-center' | 'grant-play-5m'>(
    'open-center'
  );
  const [parentUnlocked, setParentUnlocked] = useState(false);
  const [parentSubTab, setParentSubTab] = useState<ParentSubTab>('receipt');
  const [parentNotice, setParentNotice] = useState<string | null>(null);
  const [starHouseNotice, setStarHouseNotice] = useState<string | null>(null);

  const [twinBlitzSubject, setTwinBlitzSubject] = useState<KnowledgeSubject | null>(null);
  const [practiceSession, setPracticeSession] = useState<PracticeSession | null>(null);
  const [practiceNotice, setPracticeNotice] = useState<string | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [liveDateKey, setLiveDateKey] = useState<string>(() => getLocalDateKey());
  const dateKey = liveDateKey;
  const currentWeekKey = getIsoWeekKey();
  const activeSubject: QuestSubjectTab = state.lastActiveSubject ?? 'bio';
  const activeSubjectTier: SubjectTier = getSubjectTier(state, activeSubject);

  // Debounced draft session persistence refs
  const draftTimerRef = useRef<number | null>(null);
  const pendingDraftRef = useRef<SavedQuestSession | null>(null);
  const hasPendingDraftRef = useRef<boolean>(false);

  // Study-to-Play Time Bank interaction, lock-focus & flush refs
  const lastInteractionAtRef = useRef<number>(Date.now());
  const dirtyTimeBankRef = useRef<boolean>(false);
  const playBankTicksSinceSaveRef = useRef<number>(0);
  const studyBankTicksSinceSaveRef = useRef<number>(0);
  const starHouseWrapRef = useRef<HTMLDivElement | null>(null);
  const lockBackToMapBtnRef = useRef<HTMLButtonElement | null>(null);

  const persistDraftWithWarning = useCallback(
    (session: SavedQuestSession | null): boolean => {
      const ok = saveDraftSession(session);
      if (!ok && session !== null) {
        setStorageWarning(DRAFT_QUOTA_WARNING);
      }
      return ok;
    },
    []
  );

  const flushPendingDraft = useCallback(() => {
    if (draftTimerRef.current !== null) {
      window.clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    if (hasPendingDraftRef.current) {
      hasPendingDraftRef.current = false;
      persistDraftWithWarning(pendingDraftRef.current);
    }
  }, [persistDraftWithWarning]);

  const commitState = useCallback((updater: (prev: AppStateV1) => AppStateV1): AppStateV1 => {
    const prev = stateRef.current;
    const next = updater(prev);
    if (next === prev) {
      return prev;
    }
    stateRef.current = next;
    setState(next);
    setMainSaveVersion((v) => v + 1);
    return next;
  }, []);

  // Auto-refresh weekly shield when PWA stays open across Monday midnight
  useEffect(() => {
    if (state.weeklyShield.weekKey !== currentWeekKey) {
      commitState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        weeklyShield: { weekKey: currentWeekKey, remaining: 1 },
      }));
    }
  }, [currentWeekKey, state.weeklyShield.weekKey, commitState]);

  // Persist compact main state (draft session stays in its dedicated debounced key)
  useEffect(() => {
    if (mainSaveVersion === 0) return;
    const current = stateRef.current;
    let draftWriteFailed = false;
    if (current.savedSession && !hasPendingDraftRef.current && loadDraftSession() === null) {
      draftWriteFailed = !persistDraftWithWarning(current.savedSession);
    }
    const compactState: AppStateV1 = {
      ...current,
      savedSession: null,
    };
    const res = saveStateWithQuotaGuard(compactState);
    if (!res.ok || res.warning) {
      setStorageWarning(
        res.warning ?? '本地存储空间紧张，建议立即进入家长中心导出 JSON 备份。'
      );
    } else if (draftWriteFailed) {
      setStorageWarning(DRAFT_QUOTA_WARNING);
    } else {
      setStorageWarning(null);
    }
  }, [mainSaveVersion, persistDraftWithWarning]);

  // Flush debounced draft session & unsaved time-bank ticks on pagehide, tab hidden, or unmount
  useEffect(() => {
    const flushUnsavedTimeBank = () => {
      if (!dirtyTimeBankRef.current) return;
      dirtyTimeBankRef.current = false;
      playBankTicksSinceSaveRef.current = 0;
      saveStateWithQuotaGuard({
        ...stateRef.current,
        savedSession: null,
      });
    };
    const onPageHide = () => {
      flushPendingDraft();
      flushUnsavedTimeBank();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingDraft();
        flushUnsavedTimeBank();
      }
    };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      flushPendingDraft();
      flushUnsavedTimeBank();
    };
  }, [flushPendingDraft]);

  // Anti-AFK real interaction timestamp tracker (pointerdown / keydown / click + throttled wheel / scroll)
  useEffect(() => {
    const markInteraction = () => {
      lastInteractionAtRef.current = Date.now();
    };
    let lastScrollMark = 0;
    const markScrollInteraction = () => {
      const now = Date.now();
      if (now - lastScrollMark >= 1000) {
        lastScrollMark = now;
        lastInteractionAtRef.current = now;
      }
    };
    window.addEventListener('pointerdown', markInteraction, { passive: true });
    window.addEventListener('keydown', markInteraction, { passive: true });
    window.addEventListener('click', markInteraction, { passive: true });
    window.addEventListener('wheel', markScrollInteraction, { passive: true });
    window.addEventListener('scroll', markScrollInteraction, { passive: true, capture: true });
    return () => {
      window.removeEventListener('pointerdown', markInteraction);
      window.removeEventListener('keydown', markInteraction);
      window.removeEventListener('click', markInteraction);
      window.removeEventListener('wheel', markScrollInteraction);
      window.removeEventListener('scroll', markScrollInteraction, true);
    };
  }, []);

  // Midnight date rollover watcher so leaving the app open across 00:00 refreshes daily time bank & records
  useEffect(() => {
    const checkDateRollover = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      const nextKey = getLocalDateKey();
      setLiveDateKey((prev) => (prev === nextKey ? prev : nextKey));
    };
    const timer = window.setInterval(checkDateRollover, 30_000);
    document.addEventListener('visibilitychange', checkDateRollover);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', checkDateRollover);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('large-text', state.settings.largeText);
  }, [state.settings.largeText]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Live active mistake count badge for top bar
  const activeMistakeCount = useMemo(() => {
    const mathHelpSet = new Set(state.mathHelpIds ?? []);
    const allMistakes = getEffectiveMistakeList(state, QUESTION_TO_LEVEL_ID);
    let count = 0;
    for (const rec of allMistakes) {
      if (rec.status === 'active' || mathHelpSet.has(rec.questionId)) {
        count += 1;
      }
    }
    return count;
  }, [state]);

  // Real-time achievement unlock tracking & floating toast queue
  const achievementProgressList = useMemo(
    () => evaluateAchievements(state, dateKey),
    [state, dateKey]
  );
  const claimableAchievementsCount = useMemo(
    () => achievementProgressList.filter((item) => item.canClaim).length,
    [achievementProgressList]
  );

  const seenUnlockedAchRef = useRef<Set<string> | null>(null);
  if (seenUnlockedAchRef.current === null) {
    seenUnlockedAchRef.current = new Set(
      achievementProgressList.filter((item) => item.unlocked).map((item) => item.def.id)
    );
  }
  const [achievementToastQueue, setAchievementToastQueue] = useState<AchievementDef[]>([]);

  useEffect(() => {
    const seen = seenUnlockedAchRef.current;
    if (!seen) return;
    const newlyUnlocked: AchievementDef[] = [];
    for (const item of achievementProgressList) {
      if (item.canClaim && !seen.has(item.def.id)) {
        seen.add(item.def.id);
        newlyUnlocked.push(item.def);
      } else if (item.unlocked && !seen.has(item.def.id)) {
        seen.add(item.def.id);
      }
    }
    if (newlyUnlocked.length > 0) {
      setAchievementToastQueue((prev) => {
        const existingIds = new Set(prev.map((a) => a.id));
        const toAppend = newlyUnlocked.filter((a) => !existingIds.has(a.id));
        return toAppend.length > 0 ? [...prev, ...toAppend] : prev;
      });
    }
  }, [achievementProgressList]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<AppStateV1['settings']>) => {
      commitState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        settings: { ...prev.settings, ...patch },
      }));
    },
    [commitState]
  );

  const handleSelectSubject = useCallback(
    (subject: QuestSubjectTab) => {
      commitState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        lastActiveSubject: subject,
      }));
    },
    [commitState]
  );

  const handleChangeSubjectTier = useCallback(
    (subject: QuestSubjectTab, tier: SubjectTier) => {
      commitState((prev) => {
        if (prev.subjectTier?.[subject] === tier) return prev;
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          subjectTier: {
            ...(prev.subjectTier ?? {}),
            [subject]: tier,
          },
        };
      });
    },
    [commitState]
  );

  const handleCardReviewed = useCallback(
    (questionId: string, subject: SubjectKey, passed: boolean, wrongChars?: string[]) => {
      commitState((prev) => {
        const nextRec = scheduleQuestionReview(
          prev.fsrsCards[questionId],
          questionId,
          subject,
          passed ? 'good' : 'again',
          new Date(),
          wrongChars
        );
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          fsrsCards: {
            ...prev.fsrsCards,
            [questionId]: nextRec,
          },
        };
      });
    },
    [commitState]
  );

  const handleMistakeRecorded = useCallback(
    (questionId: string, subject: SubjectKey, snapshot: WrongChoiceSnapshot) => {
      commitState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        mistakeBook: recordMistakeSnapshot(prev.mistakeBook, {
          questionId,
          subject,
          levelId:
            snapshot.levelId ?? activeLevelIdRef.current ?? QUESTION_TO_LEVEL_ID[questionId],
          snapshot,
        }),
      }));
    },
    [commitState]
  );

  const handleMistakeResolved = useCallback(
    (questionId: string) => {
      let didResolve = false;
      commitState((prev) => {
        const nowIso = new Date().toISOString();
        const existing = prev.mistakeBook?.[questionId];
        if (existing) {
          if (existing.status === 'resolved') return prev;
          didResolve = true;
          return {
            ...prev,
            updatedAt: nowIso,
            mistakeBook: resolveMistake(prev.mistakeBook, questionId, nowIso),
          };
        }
        const cardRec = prev.fsrsCards[questionId];
        const wasLegacyMistake =
          (cardRec !== undefined && cardRec.wrongCount > 0) ||
          (prev.mathHelpIds ?? []).includes(questionId);
        if (!wasLegacyMistake) {
          return prev;
        }
        didResolve = true;
        const subject: SubjectKey =
          cardRec?.subject ?? QUESTION_BY_ID[questionId]?.subject ?? 'math';
        const mappedLevelId = QUESTION_TO_LEVEL_ID[questionId];
        const seededBook = recordMistakeSnapshot(prev.mistakeBook, {
          questionId,
          subject,
          levelId: mappedLevelId,
          snapshot: {
            at: nowIso,
            ...(mappedLevelId ? { levelId: mappedLevelId } : {}),
          },
        });
        return {
          ...prev,
          updatedAt: nowIso,
          mistakeBook: resolveMistake(seededBook, questionId, nowIso),
        };
      });
      if (didResolve) {
        playStampResolved(stateRef.current.settings.soundEnabled);
      }
    },
    [commitState]
  );

  const handleOpenLevelMistakes = useCallback((levelId: string) => {
    setMistakeLevelFilter(levelId);
    setMistakeInitialSubject('all');
    setFrontTab('mistakes');
  }, []);

  const handleOpenMistakeBook = useCallback((subject?: QuestSubjectTab | 'all') => {
    setMistakeLevelFilter(null);
    setMistakeInitialSubject(subject ?? 'all');
    setFrontTab('mistakes');
  }, []);

  const handleSaveSession = useCallback(
    (session: SavedQuestSession | null) => {
      const next: AppStateV1 = {
        ...stateRef.current,
        savedSession: session,
      };
      stateRef.current = next;
      setState(next);

      if (session === null) {
        if (draftTimerRef.current !== null) {
          window.clearTimeout(draftTimerRef.current);
          draftTimerRef.current = null;
        }
        pendingDraftRef.current = null;
        hasPendingDraftRef.current = false;
        persistDraftWithWarning(null);
        return;
      }

      pendingDraftRef.current = session;
      hasPendingDraftRef.current = true;
      if (draftTimerRef.current !== null) {
        window.clearTimeout(draftTimerRef.current);
      }
      draftTimerRef.current = window.setTimeout(() => {
        draftTimerRef.current = null;
        if (hasPendingDraftRef.current) {
          hasPendingDraftRef.current = false;
          persistDraftWithWarning(pendingDraftRef.current);
        }
      }, DRAFT_SAVE_DEBOUNCE_MS);
    },
    [persistDraftWithWarning]
  );

  const handleToggleMathHelp = useCallback(
    (questionId: string) => {
      commitState((prev) => toggleMathHelpId(prev, questionId));
    },
    [commitState]
  );

  const handleToggleSound = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      settings: {
        ...prev.settings,
        soundEnabled: !prev.settings.soundEnabled,
      },
    }));
  }, [commitState]);

  const handleLevelComplete = useCallback(
    (payload: LevelCompletionPayload): LevelCompletionOutcome => {
      const outcome = applyLevelCompletion(stateRef.current, payload);
      let finalState = outcome.state;
      if (!payload.isPracticeOnly && !payload.isRevenge) {
        const nextConsecutive = consecutiveClearsRef.current + 1;
        consecutiveClearsRef.current = nextConsecutive;
        setConsecutiveClearsToday(nextConsecutive);

        const eyeInterval = outcome.state.settings.eyeRestIntervalLevels ?? 3;
        if (nextConsecutive > 0 && nextConsecutive % eyeInterval === 0) {
          const prevPrompts = finalState.dailyEyeRestPrompts ?? {};
          finalState = {
            ...finalState,
            dailyEyeRestPrompts: {
              ...prevPrompts,
              [payload.dateKey]: (prevPrompts[payload.dateKey] ?? 0) + 1,
            },
          };
        }
      }

      stateRef.current = finalState;
      setState(finalState);
      setMainSaveVersion((v) => v + 1);
      return {
        ...outcome,
        state: finalState,
      };
    },
    []
  );

  const handlePhysicsTaskDone = useCallback(
    (taskId: string) => {
      commitState((prev) => {
        const prevDaily = prev.dailyRecords[dateKey] ?? {
          dateKey,
          blockResults: {},
          totalCoinsEarned: 0,
          goldStarAwarded: false,
          usedWeeklyShield: false,
          physicsCheckedIds: [],
          activeMinutes: 0,
        };
        if (prevDaily.physicsCheckedIds.includes(taskId)) return prev;
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          dailyRecords: {
            ...prev.dailyRecords,
            [dateKey]: {
              ...prevDaily,
              physicsCheckedIds: [...prevDaily.physicsCheckedIds, taskId],
            },
          },
        };
      });
    },
    [dateKey, commitState]
  );

  const handleStartLevel = useCallback((levelId: string) => {
    if (!LEVEL_BY_ID[levelId]) return;
    setRevengeSession(null);
    setActiveLevelId(levelId);
  }, []);

  const handleResumeSession = useCallback(() => {
    const saved = stateRef.current.savedSession;
    if (!saved || !LEVEL_BY_ID[saved.levelId]) return;
    setRevengeSession(null);
    setActiveLevelId(saved.levelId);
  }, []);

  const handleStartRevenge = useCallback(
    (
      subject: QuestSubjectTab,
      questionIds: string[],
      opts?: { practiceOnly?: boolean }
    ) => {
      if (questionIds.length === 0) return;
      setActiveLevelId(null);
      setRevengeSession({
        runKey: Date.now(),
        subject,
        questionIds,
        ...(opts?.practiceOnly ? { practiceOnly: true } : {}),
      });
    },
    []
  );

  const handleStartNextLevel = useCallback(
    (nextLevelId: string) => {
      flushPendingDraft();
      const target = LEVEL_BY_ID[nextLevelId];
      if (!target) {
        setActiveLevelId(null);
        setRevengeSession(null);
        return;
      }
      setRevengeSession(null);
      setActiveLevelId(nextLevelId);
      if (target.subject !== stateRef.current.lastActiveSubject) {
        handleSelectSubject(target.subject);
      }
    },
    [flushPendingDraft, handleSelectSubject]
  );

  const handleExitToMap = useCallback(() => {
    flushPendingDraft();
    setActiveLevelId(null);
    setRevengeSession(null);
  }, [flushPendingDraft]);

  const handleClaimChest = useCallback(
    (chest: MilestoneChest) => {
      commitState((prev) => {
        const res = claimMilestoneChest(prev, chest.id, chest.coins, dateKey);
        return res.ok ? res.state : prev;
      });
    },
    [dateKey, commitState]
  );

  const handleSubmitWishRequest = useCallback(
    (wishId: string) => {
      const res = submitWishRequest(stateRef.current, wishId, dateKey);
      if (res.ok) {
        stateRef.current = res.state;
        setState(res.state);
        setMainSaveVersion((v) => v + 1);
        setStarHouseNotice('申请已发送！等家长今晚打开家长中心验收核销吧。');
      } else {
        setStarHouseNotice(res.reason ?? '暂时无法提交申请。');
      }
    },
    [dateKey]
  );

  const handleBuyCabinItem = useCallback(
    (itemId: string): { ok: boolean; reason?: string } => {
      const res = buyCabinItem(stateRef.current, itemId);
      if (res.ok) {
        stateRef.current = res.state;
        setState(res.state);
        setMainSaveVersion((v) => v + 1);
        return { ok: true };
      }
      return { ok: false, reason: res.reason };
    },
    []
  );

  const handleRollCabinGacha = useCallback(
    (): {
      ok: boolean;
      itemId?: string;
      starTier?: GachaStarTier;
      paidWithCoins?: number;
      reason?: string;
    } => {
      const res = rollCabinGacha(stateRef.current);
      if (res.ok) {
        stateRef.current = res.state;
        setState(res.state);
        setMainSaveVersion((v) => v + 1);
        return {
          ok: true,
          itemId: res.item?.id,
          starTier: res.starTier,
          ...(res.paidWithCoins ? { paidWithCoins: res.paidWithCoins } : {}),
        };
      }
      return { ok: false, reason: res.reason };
    },
    []
  );

  const handleEquipCabinItem = useCallback(
    (slot: CabinSlotId, itemId: string | null): { ok: boolean; reason?: string } => {
      const res = equipCabinItem(stateRef.current, slot, itemId);
      if (res.ok) {
        stateRef.current = res.state;
        setState(res.state);
        setMainSaveVersion((v) => v + 1);
        return { ok: true };
      }
      return { ok: false, reason: res.reason };
    },
    []
  );

  const handleToggleCabinLamp = useCallback(() => {
    commitState((prev) => toggleCabinLamp(prev));
  }, [commitState]);

  const handleUpdateTownPlacements = useCallback(
    (placements: TownPlacement[]) => {
      commitState((prev) => {
        const cabin = getSafeStarCabin(prev);
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          starCabin: {
            ...cabin,
            placements,
            townLayoutVersion: (cabin.townLayoutVersion ?? 0) >= 6 ? cabin.townLayoutVersion : 2,
          },
        };
      });
    },
    [commitState]
  );

  const handleUpdateStarCabin = useCallback(
    (updater: (prev: StarCabinState) => StarCabinState) => {
      commitState((prev) => {
        const cabin = getSafeStarCabin(prev);
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          starCabin: updater(cabin),
        };
      });
    },
    [commitState]
  );

  const handleUpdateDollOutfit = useCallback(
    (
      dollId: string,
      outfit: DollOutfitState,
      options?: { preserveActiveDoll?: boolean }
    ) => {
      commitState((prev) => {
        const cabin = getSafeStarCabin(prev);
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          starCabin: {
            ...cabin,
            activeDollId: options?.preserveActiveDoll
              ? cabin.activeDollId ?? 'berry'
              : dollId,
            dollOutfits: {
              ...(cabin.dollOutfits ?? {}),
              [dollId]: outfit,
            },
          },
        };
      });
    },
    [commitState]
  );

  const handleBuyWardrobeItem = useCallback(
    (itemId: string, priceCoins: number): { ok: boolean; reason?: string } => {
      const item = DOLL_WARDROBE_BY_ID[itemId];
      if (!item) {
        return { ok: false, reason: '找不到该换装单品。' };
      }
      if (item.acquireMode === 'achievement') {
        return { ok: false, reason: '该单品为成就馆限定奖励，达成成就即可免费解锁。' };
      }
      const prev = stateRef.current;
      const cabin = getSafeStarCabin(prev);
      const ownedWardrobeSet = new Set<string>([
        ...getStarterWardrobeIds(),
        ...mapLegacyMascotItemsToWardrobe(cabin.ownedItemIds),
      ]);
      if (ownedWardrobeSet.has(item.id) || cabin.ownedItemIds.includes(item.id)) {
        return { ok: false, reason: '你已经拥有这件穿搭啦，可以直接换上！' };
      }
      const cost =
        item.priceCoins > 0 ? item.priceCoins : Math.max(0, Math.round(priceCoins));
      if (prev.wallet.coins < cost) {
        return {
          ok: false,
          reason: `能量币不足（还差 ${cost - prev.wallet.coins} 币）。`,
        };
      }
      const next: AppStateV1 = {
        ...prev,
        updatedAt: new Date().toISOString(),
        wallet: {
          ...prev.wallet,
          coins: prev.wallet.coins - cost,
        },
        starCabin: {
          ...cabin,
          ownedItemIds: [...cabin.ownedItemIds, item.id],
        },
      };
      stateRef.current = next;
      setState(next);
      setMainSaveVersion((v) => v + 1);
      return { ok: true };
    },
    []
  );

  const handleUnlockDollCharacter = useCallback(
    (dollId: string, priceCoins: number): { ok: boolean; reason?: string } => {
      const charDef = DOLL_CHARACTER_BY_ID[dollId];
      if (!charDef) {
        return { ok: false, reason: '找不到该星屋角色。' };
      }
      const prev = stateRef.current;
      const cabin = getSafeStarCabin(prev);
      if (isDollCharacterUnlocked(charDef.id, cabin.ownedItemIds)) {
        return { ok: false, reason: '该角色已经解锁啦，可以直接切换出战！' };
      }
      const cost =
        charDef.priceCoins > 0 ? charDef.priceCoins : Math.max(0, Math.round(priceCoins));
      if (prev.wallet.coins < cost) {
        return {
          ok: false,
          reason: `能量币不足（还差 ${cost - prev.wallet.coins} 币）。`,
        };
      }
      const next: AppStateV1 = {
        ...prev,
        updatedAt: new Date().toISOString(),
        wallet: {
          ...prev.wallet,
          coins: prev.wallet.coins - cost,
        },
        starCabin: {
          ...cabin,
          ownedItemIds: [...cabin.ownedItemIds, charDef.id],
          activeDollId: charDef.id,
        },
      };
      stateRef.current = next;
      setState(next);
      setMainSaveVersion((v) => v + 1);
      return { ok: true };
    },
    []
  );

  const handleClaimAchievement = useCallback(
    (achievementId: string): { ok: boolean; reason?: string } => {
      const def = ACHIEVEMENT_BY_ID[achievementId];
      if (!def) {
        return { ok: false, reason: '找不到该成就项。' };
      }
      const progress = evaluateAchievements(stateRef.current, dateKey).find(
        (item) => item.def.id === achievementId
      );
      if (!progress || !progress.unlocked) {
        return { ok: false, reason: '尚未达成该成就条件，继续闯关吧！' };
      }
      if (progress.claimed) {
        return { ok: false, reason: '该成就奖励已经领取过了。' };
      }
      const res = claimAchievementReward(stateRef.current, {
        id: def.id,
        coins: def.rewardCoins,
        gachaTokens: def.rewardGachaTokens,
        unlockItemId: def.unlockItemId,
      });
      if (!res.ok) {
        return { ok: false, reason: res.reason };
      }
      stateRef.current = res.state;
      setState(res.state);
      setMainSaveVersion((v) => v + 1);
      playAchievementUnlock(res.state.settings.soundEnabled);
      fireStarConfetti('celebrate');
      return { ok: true };
    },
    [dateKey]
  );

  const handleRecordBackup = useCallback(
    (meta?: BackupMetaSnapshot) => {
      commitState((prev) => {
        const clearedCount = Object.values(prev.levelProgress ?? {}).filter(
          (rec) => rec.completedCount > 0
        ).length;
        const lastBackupAt = meta?.lastBackupAt ?? new Date().toISOString();
        const lastBackupClearedLevels = meta?.lastBackupClearedLevels ?? clearedCount;
        return {
          ...prev,
          updatedAt: lastBackupAt,
          lastBackupAt,
          lastBackupClearedLevels,
        };
      });
    },
    [commitState]
  );

  const handleApproveWishRequest = useCallback(
    (requestId: string) => {
      const res = approveWishRequest(stateRef.current, requestId, dateKey);
      if (res.ok) {
        stateRef.current = res.state;
        setState(res.state);
        setMainSaveVersion((v) => v + 1);
        setParentNotice('已批准核销心愿，能量币/金星已扣除并写入兑现记录。');
      } else {
        setParentNotice(res.reason ?? '无法批准核销，请检查当前余额。');
      }
    },
    [dateKey]
  );

  const handleRejectWishRequest = useCallback((requestId: string) => {
    const res = rejectWishRequest(stateRef.current, requestId);
    if (res.ok) {
      stateRef.current = res.state;
      setState(res.state);
      setMainSaveVersion((v) => v + 1);
      setParentNotice('已驳回该条心愿申请，未扣除任何能量币或金星。');
    } else {
      setParentNotice(res.reason ?? '处理失败。');
    }
  }, []);

  const handleAddWish = useCallback(
    (item: WishRewardItem) => {
      commitState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        wishlist: [...prev.wishlist, item],
      }));
      setParentNotice(`已添加新心愿：${item.title}`);
    },
    [commitState]
  );

  const handleDeleteWish = useCallback(
    (wishId: string) => {
      commitState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        wishlist: prev.wishlist.filter((w) => w.id !== wishId),
      }));
      setParentNotice('已从心愿单移除该条目。');
    },
    [commitState]
  );

  const handleGrantBonusPlayMinutes = useCallback(
    (mins: number) => {
      const safeMins = Math.max(1, Math.floor(mins));
      const todayKey = getLocalDateKey();
      commitState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        playTimeBank: grantBonusPlayMinutes(prev.playTimeBank, safeMins, todayKey),
      }));
      setParentNotice(`已为今日星屋时间银行临时加时 +${safeMins} 分钟。`);
      setStarHouseNotice(`家长已通过密码验证，星屋临时加时 +${safeMins} 分钟！`);
    },
    [commitState]
  );

  const handleUseShield = useCallback(() => {
    const res = useWeeklyShieldForToday(stateRef.current, dateKey);
    if (res.ok) {
      stateRef.current = res.state;
      setState(res.state);
      setMainSaveVersion((v) => v + 1);
      setParentNotice('已启用本周容错盾牌！今日真懂金星已点亮。');
    } else {
      setParentNotice(res.reason ?? '暂时无法启用容错盾。');
    }
  }, [dateKey]);

  const handleChangeParentPin = useCallback(
    (newPin: string) => {
      commitState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        parentPinHash: hashParentPin(newPin),
        parentPinResetAt: undefined,
      }));
    },
    [commitState]
  );

  const handleResetPinToDefault = useCallback(() => {
    const nowIso = new Date().toISOString();
    commitState((prev) => ({
      ...prev,
      updatedAt: nowIso,
      parentPinHash: hashParentPin(DEFAULT_PARENT_PIN),
      parentPinResetAt: nowIso,
    }));
  }, [commitState]);

  const handleDismissPinResetAlert = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      parentPinResetAt: undefined,
    }));
  }, [commitState]);

  const handleRestoreState = useCallback(
    (next: AppStateV1) => {
      if (draftTimerRef.current !== null) {
        window.clearTimeout(draftTimerRef.current);
        draftTimerRef.current = null;
      }
      pendingDraftRef.current = null;
      hasPendingDraftRef.current = false;
      persistDraftWithWarning(next.savedSession ?? null);
      stateRef.current = next;
      setState(next);
      setMainSaveVersion((v) => v + 1);
    },
    [persistDraftWithWarning]
  );

  const handleStartPractice = useCallback(
    (opts: { title: string; paperTip: string; queue: DrillQuestion[] }) => {
      if (opts.queue.length === 0) return;
      setPracticeNotice(null);
      setPracticeSession({
        id: Date.now(),
        title: opts.title,
        paperTip: opts.paperTip,
        queue: opts.queue,
      });
    },
    []
  );

  const handlePracticeComplete = useCallback((result: BlockSessionResult) => {
    const pct =
      result.totalQuestions > 0
        ? Math.round((result.firstTryCorrectCount / result.totalQuestions) * 100)
        : 0;
    const wrongSuffix =
      result.firstTryWrongIds.length > 0
        ? `，${result.firstTryWrongIds.length} 道首错题已排入明日顺路复仇`
        : '，全部一次通过';
    setPracticeNotice(
      `专测完成！首作 ${result.firstTryCorrectCount}/${result.totalQuestions}（${pct}%），已同步 FSRS 记忆曲线${wrongSuffix}。`
    );
    setPracticeSession(null);
  }, []);

  const activeLevel: LevelNode | null = useMemo(() => {
    if (revengeSession) {
      const isPracticeOnly = Boolean(revengeSession.practiceOnly);
      return {
        id: isPracticeOnly
          ? `mistake-practice-${revengeSession.subject}-${revengeSession.runKey}`
          : `revenge-${revengeSession.subject}-${dateKey}`,
        subject: revengeSession.subject,
        stationId: `${revengeSession.subject}-revenge`,
        stationTitle: isPracticeOnly
          ? `${SUBJECT_NAMES[revengeSession.subject]} · 错题巩固重做`
          : `${SUBJECT_NAMES[revengeSession.subject]} · 顺路复仇`,
        indexInStation: 0,
        globalIndex: 0,
        title: isPracticeOnly
          ? `${SUBJECT_NAMES[revengeSession.subject]} · 错题重做`
          : `${SUBJECT_NAMES[revengeSession.subject]} · 顺路复仇星点`,
        subtitle: isPracticeOnly
          ? `${revengeSession.questionIds.length} 题精准巩固（清零错题 · 刷新记忆）`
          : `${revengeSession.questionIds.length} 题秒清（今日首清 +6 币）`,
        estMinutes: Math.max(3, Math.ceil(revengeSession.questionIds.length * 1.2)),
        kind: 'lesson',
        questionIds: revengeSession.questionIds,
      };
    }
    if (activeLevelId) {
      return LEVEL_BY_ID[activeLevelId] ?? null;
    }
    return null;
  }, [activeLevelId, revengeSession, dateKey]);

  const nextLevel: LevelNode | null = useMemo(() => {
    if (!activeLevel) return null;
    if (revengeSession) {
      return getRecommendedNextLevel(state, revengeSession.subject);
    }
    return findNextLevelAfter(activeLevel, state);
  }, [activeLevel, revengeSession, state]);

  const isZenMode = Boolean(activeLevel);
  const playTimeRatio = normalizePlayTimeRatio(state.settings.playTimeEarnRatio);
  const todayTimeBank = ensureTodayTimeBank(state.playTimeBank, dateKey);
  const isTimeBankLocked = playTimeRatio > 0 && todayTimeBank.remainingPlaySec <= 0;
  const isActiveStudyView =
    isZenMode || Boolean(practiceSession) || (parentUnlocked && parentSubTab === 'knowledge');

  // Study-to-Play Time Bank: accumulate focused study time every 5s when active (non-AFK <= 90s),
  // batching localStorage writes every 5 ticks (25s) or immediately when a new play minute is earned / on exit.
  useEffect(() => {
    if (!isActiveStudyView) {
      return;
    }
    lastInteractionAtRef.current = Date.now();
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      if (Date.now() - lastInteractionAtRef.current > STUDY_AFK_WINDOW_MS) {
        return;
      }
      const todayKey = getLocalDateKey();
      const prev = stateRef.current;
      const ratio = normalizePlayTimeRatio(prev.settings.playTimeEarnRatio);
      const nextBank = recordActiveStudySeconds(
        prev.playTimeBank,
        STUDY_BANK_STEP_SEC,
        ratio,
        todayKey
      );
      if (nextBank === prev.playTimeBank) return;
      const earnedNewPlaySec = nextBank.remainingPlaySec !== (prev.playTimeBank?.remainingPlaySec ?? 0);
      const nextState: AppStateV1 = {
        ...prev,
        updatedAt: new Date().toISOString(),
        playTimeBank: nextBank,
      };
      stateRef.current = nextState;
      setState(nextState);
      studyBankTicksSinceSaveRef.current += 1;
      if (earnedNewPlaySec || studyBankTicksSinceSaveRef.current >= PLAY_BANK_PERSIST_INTERVAL_TICKS) {
        dirtyTimeBankRef.current = false;
        studyBankTicksSinceSaveRef.current = 0;
        setMainSaveVersion((v) => v + 1);
      } else {
        dirtyTimeBankRef.current = true;
      }
    }, STUDY_BANK_TICK_MS);
    return () => {
      window.clearInterval(timer);
      if (dirtyTimeBankRef.current) {
        dirtyTimeBankRef.current = false;
        studyBankTicksSinceSaveRef.current = 0;
        setMainSaveVersion((v) => v + 1);
      }
    };
  }, [isActiveStudyView]);

  // Enforce DOM inertness on wrapped StarHouse & move keyboard focus into hard-lock overlay at 00:00
  useEffect(() => {
    const wrap = starHouseWrapRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (wrap) {
      wrap.inert = isTimeBankLocked;
    }
    if (isTimeBankLocked && frontTab === 'stars' && !showParentGate) {
      lockBackToMapBtnRef.current?.focus();
    }
  }, [isTimeBankLocked, frontTab, showParentGate]);

  // Study-to-Play Time Bank: 1s live countdown while playing in Star House / Dress-up / 20-Category Shop
  useEffect(() => {
    if (
      frontTab !== 'stars' ||
      isZenMode ||
      parentUnlocked ||
      practiceSession ||
      showParentGate ||
      playTimeRatio === 0 ||
      isTimeBankLocked
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      const todayKey = getLocalDateKey();
      const prev = stateRef.current;
      const ratio = normalizePlayTimeRatio(prev.settings.playTimeEarnRatio);
      const nextBank = consumePlaySeconds(prev.playTimeBank, 1, ratio, todayKey);
      if (nextBank === prev.playTimeBank) {
        return;
      }
      const nextState: AppStateV1 = {
        ...prev,
        updatedAt: new Date().toISOString(),
        playTimeBank: nextBank,
      };
      stateRef.current = nextState;
      setState(nextState);
      playBankTicksSinceSaveRef.current += 1;
      if (
        nextBank.remainingPlaySec <= 0 ||
        playBankTicksSinceSaveRef.current >= PLAY_BANK_PERSIST_INTERVAL_TICKS
      ) {
        dirtyTimeBankRef.current = false;
        playBankTicksSinceSaveRef.current = 0;
        setMainSaveVersion((v) => v + 1);
      } else {
        dirtyTimeBankRef.current = true;
      }
    }, PLAY_BANK_TICK_MS);
    return () => {
      window.clearInterval(timer);
      if (dirtyTimeBankRef.current) {
        dirtyTimeBankRef.current = false;
        playBankTicksSinceSaveRef.current = 0;
        setMainSaveVersion((v) => v + 1);
      }
    };
  }, [
    frontTab,
    isZenMode,
    parentUnlocked,
    practiceSession,
    showParentGate,
    playTimeRatio,
    isTimeBankLocked,
  ]);

  // Gentle Star Cabin play time tracking: +1 min every 60s while viewing StarHouse (prunes >30d keys)
  useEffect(() => {
    if (frontTab !== 'stars' || isZenMode || parentUnlocked || practiceSession) {
      return;
    }
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      const now = new Date();
      const todayKey = getLocalDateKey(now);
      commitState((prev) => {
        const pruned = pruneOldCabinMinutes(prev.dailyCabinMinutes, now.getTime());
        pruned[todayKey] = (pruned[todayKey] ?? 0) + 1;
        return {
          ...prev,
          updatedAt: now.toISOString(),
          dailyCabinMinutes: pruned,
        };
      });
    }, CABIN_TIMER_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [frontTab, isZenMode, parentUnlocked, practiceSession, commitState]);

  const handleGoClaimAchievementToast = useCallback(() => {
    flushPendingDraft();
    setAchievementToastQueue((q) => q.slice(1));
    setActiveLevelId(null);
    setRevengeSession(null);
    setPracticeSession(null);
    setParentUnlocked(false);
    setStarHouseInitialSubTab('achievements');
    setStarHouseSubTabSignal((n) => n + 1);
    setFrontTab('stars');
  }, [flushPendingDraft]);

  const handleDismissAchievementToast = useCallback(() => {
    setAchievementToastQueue((q) => q.slice(1));
  }, []);

  const currentAchievementToast = achievementToastQueue[0] ?? null;
  const extraAchievementToastCount = Math.max(0, achievementToastQueue.length - 1);

  const storageQuotaBanner = storageWarning ? (
    <div
      className="no-print"
      data-testid="storage-quota-banner"
      role="alert"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        padding: '8px 14px',
        background: '#fffbeb',
        borderBottom: '1.5px solid #fcd34d',
        color: '#92400e',
        fontSize: '0.86em',
        fontWeight: 700,
      }}
    >
      <span>{storageWarning}</span>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        {!parentUnlocked && (
          <button
            type="button"
            className="btn btn-amber"
            style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.88em' }}
            onClick={() => {
              setParentSubTab('settings');
              setParentGatePurpose('open-center');
              setShowParentGate(true);
            }}
          >
            去导出备份
          </button>
        )}
        <button
          type="button"
          aria-label="关闭存储提醒"
          onClick={() => setStorageWarning(null)}
          style={{
            minWidth: 30,
            minHeight: 30,
            borderRadius: 8,
            border: '1px solid #fcd34d',
            background: '#ffffff',
            color: '#92400e',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  ) : null;

  let activeContent: React.ReactNode;

  if (isZenMode && activeLevel) {
    const initialSession =
      !revengeSession && state.savedSession?.levelId === activeLevel.id
        ? state.savedSession
        : null;

    activeContent = (
      <div className="app-shell-zen">
        {!isOnline && (
          <div className="offline-strip" role="status">
            <WifiOff size={13} /> 离线模式 · 进度存本地
          </div>
        )}
        {storageQuotaBanner}
        <Suspense fallback={<LazyViewSkeleton testId="micro-lesson-skeleton" />}>
          <MicroLessonEngine
            key={
              revengeSession
                ? `revenge-${revengeSession.subject}-${revengeSession.runKey}`
                : activeLevel.id
            }
            level={activeLevel}
            isRevenge={Boolean(revengeSession)}
            isPracticeOnly={Boolean(revengeSession?.practiceOnly)}
            revengeQuestionIds={revengeSession?.questionIds}
            state={state}
            dateKey={dateKey}
            initialSession={initialSession}
            nextLevel={nextLevel}
            consecutiveClearsToday={consecutiveClearsToday}
            subjectTier={getSubjectTier(state, activeLevel.subject)}
            onCardReviewed={handleCardReviewed}
            onMistakeRecorded={handleMistakeRecorded}
            onMistakeResolved={handleMistakeResolved}
            onSaveSession={handleSaveSession}
            onToggleMathHelp={handleToggleMathHelp}
            onToggleSound={handleToggleSound}
            onLevelComplete={handleLevelComplete}
            onPhysicsTaskDone={handlePhysicsTaskDone}
            onStartNextLevel={handleStartNextLevel}
            onGoToStarHouse={() => {
              flushPendingDraft();
              setActiveLevelId(null);
              setRevengeSession(null);
              setStarHouseInitialSubTab('house');
              setStarHouseSubTabSignal((n) => n + 1);
              setFrontTab('stars');
            }}
            onExitToMap={handleExitToMap}
          />
        </Suspense>
      </div>
    );
  } else if (practiceSession) {
    activeContent = (
      <div className="app-shell">
        {!isOnline && (
          <div className="offline-strip" role="status">
            <WifiOff size={13} /> 离线模式 · 进度存本地
          </div>
        )}
        {storageQuotaBanner}
        <Suspense fallback={<LazyViewSkeleton testId="drill-runner-skeleton" />}>
          <DrillRunner
            key={`practice-${practiceSession.id}`}
            mode="practice"
            blockId="block1_biogeo"
            blockTitle={practiceSession.title}
            paperTip={practiceSession.paperTip}
            dateKey={dateKey}
            queue={practiceSession.queue}
            isT1ReviewBonus={false}
            soundEnabled={state.settings.soundEnabled}
            speechRate={state.settings.speechRate}
            knowledgeById={KNOWLEDGE_BY_ID}
            minPageDwellSec={state.settings.minPageDwellSec ?? 15}
            onCardReviewed={handleCardReviewed}
            onComplete={handlePracticeComplete}
            onExit={() => setPracticeSession(null)}
          />
        </Suspense>
      </div>
    );
  } else if (parentUnlocked) {
    activeContent = (
      <div className="app-shell">
        {!isOnline && (
          <div className="offline-strip" role="status">
            <WifiOff size={13} /> 离线模式 · 进度存本地
          </div>
        )}
        {storageQuotaBanner}
        <Suspense fallback={<LazyViewSkeleton testId="parent-center-skeleton" />}>
          <ParentCenter
            state={state}
            dateKey={dateKey}
            initialSubTab={parentSubTab}
            onSubTabChange={setParentSubTab}
            onUpdateSettings={handleUpdateSettings}
            onRestoreState={handleRestoreState}
            onApproveWishRequest={handleApproveWishRequest}
            onRejectWishRequest={handleRejectWishRequest}
            onAddWish={handleAddWish}
            onDeleteWish={handleDeleteWish}
            onUseShield={handleUseShield}
            onToggleMathHelp={handleToggleMathHelp}
            onResolveMistake={handleMistakeResolved}
            onRecordBackup={handleRecordBackup}
            onOpenMistakeBook={() => {
              setParentUnlocked(false);
              setParentNotice(null);
              setMistakeLevelFilter(null);
              setMistakeInitialSubject('all');
              setFrontTab('mistakes');
            }}
            onChangeSubjectTier={handleChangeSubjectTier}
            onGrantBonusPlayMinutes={handleGrantBonusPlayMinutes}
            onChangeParentPin={handleChangeParentPin}
            onDismissPinResetAlert={handleDismissPinResetAlert}
            onStartPractice={handleStartPractice}
            practiceNotice={practiceNotice}
            parentNotice={parentNotice}
            onExit={() => {
              setParentUnlocked(false);
              setParentNotice(null);
              setFrontTab('map');
            }}
          />
        </Suspense>
      </div>
    );
  } else {
    activeContent = (
      <div className="app-root">
        {!isOnline && (
          <div className="offline-strip no-print" role="status">
            <WifiOff size={13} /> 离线模式 · 进度存本地
          </div>
        )}
        {storageQuotaBanner}

        <header className="top-bar-slim no-print" data-testid="top-bar-slim">
          <div className="top-bar-inner">
            {/* Zone 1: 3 Primary Front-End Tabs (Map / Mistakes / Double-Deck Star House) */}
            <nav className="top-nav-group" aria-label="前台导航">
              <button
                type="button"
                className={`top-nav-btn ${frontTab === 'map' ? 'active' : ''}`}
                data-testid="nav-tab-map"
                onClick={() => {
                  playTap(state.settings.soundEnabled);
                  setFrontTab('map');
                }}
              >
                <AppIcon name="map" size={18} />
                <span>探险地图</span>
              </button>

              <button
                type="button"
                className={`top-nav-btn ${frontTab === 'mistakes' ? 'active' : ''}`}
                data-testid="nav-tab-mistakes"
                onClick={() => {
                  playTap(state.settings.soundEnabled);
                  setMistakeLevelFilter(null);
                  setMistakeInitialSubject('all');
                  setFrontTab('mistakes');
                }}
              >
                <BookOpen size={17} />
                <span>错题本</span>
                {activeMistakeCount > 0 && (
                  <span
                    data-testid="nav-mistakes-badge"
                    aria-label={`${activeMistakeCount} 道待攻克错题`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minWidth: 19,
                      height: 19,
                      padding: '0 5px',
                      borderRadius: 999,
                      background: '#dc2626',
                      color: '#ffffff',
                      fontSize: '0.72em',
                      fontWeight: 900,
                      lineHeight: 1,
                    }}
                  >
                    {activeMistakeCount > 99 ? '99+' : activeMistakeCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                className={`top-nav-btn ${frontTab === 'stars' ? 'active' : ''}`}
                data-testid="nav-tab-stars"
                onClick={() => {
                  playTap(state.settings.soundEnabled);
                  setStarHouseInitialSubTab('house');
                  setStarHouseSubTabSignal((n) => n + 1);
                  setFrontTab('stars');
                }}
              >
                <AppIcon name="cabin" size={18} />
                <span>四层星屋</span>
                {claimableAchievementsCount > 0 && (
                  <span
                    data-testid="nav-stars-ach-badge"
                    aria-label={`${claimableAchievementsCount} 项成就可领奖`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minWidth: 18,
                      height: 18,
                      padding: '0 5px',
                      borderRadius: 999,
                      background: '#d97706',
                      color: '#ffffff',
                      fontSize: '0.7em',
                      fontWeight: 900,
                      lineHeight: 1,
                    }}
                  >
                    {claimableAchievementsCount}
                  </span>
                )}
              </button>
            </nav>

            {/* Zone 2 & 3: Compact Wallet Pill + Discreet Parent Gate Button */}
            <div className="top-right-group">
              <div className="wallet-compact-group">
                <span className="wallet-chip coins" data-testid="wallet-coins">
                  <AppIcon name="coin" size={17} /> {state.wallet.coins} 币
                </span>
                <span className="wallet-chip stars" data-testid="wallet-stars">
                  <AppIcon name="star" size={17} /> {state.wallet.goldStars} 星
                </span>
                {(state.wallet.gachaTokens ?? 0) > 0 && (
                  <button
                    type="button"
                    className="wallet-chip gacha"
                    data-testid="wallet-gacha"
                    aria-label={`当前有 ${state.wallet.gachaTokens} 枚扭蛋币，前往星屋扭蛋`}
                    onClick={() => {
                      playTap(state.settings.soundEnabled);
                      setStarHouseInitialSubTab('house');
                      setStarHouseSubTabSignal((n) => n + 1);
                      setFrontTab('stars');
                    }}
                  >
                    <AppIcon name="gacha" size={16} />
                    <span>{state.wallet.gachaTokens} 蛋</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                className="parent-gate-trigger"
                data-testid="btn-parent-gate"
                aria-label="进入家长中心"
                onClick={() => {
                  playTap(state.settings.soundEnabled);
                  setParentGatePurpose('open-center');
                  setShowParentGate(true);
                }}
              >
                <AppIcon name="lock" size={15} />
                <span>家长</span>
              </button>
            </div>
          </div>
        </header>

        <main className="app-shell app-shell-front">
          {frontTab === 'map' && (
            <QuestMap
              state={state}
              dateKey={dateKey}
              activeSubject={activeSubject}
              onSelectSubject={handleSelectSubject}
              onStartLevel={handleStartLevel}
              onResumeSession={handleResumeSession}
              onStartRevenge={handleStartRevenge}
              onClaimChest={handleClaimChest}
              onOpenTwinBlitz={(subj) => setTwinBlitzSubject(subj)}
              onOpenLevelMistakes={handleOpenLevelMistakes}
              onOpenMistakeBook={() => handleOpenMistakeBook(activeSubject)}
              activeTier={activeSubjectTier}
              onChangeTier={handleChangeSubjectTier}
            />
          )}

          {frontTab === 'mistakes' && (
            <Suspense fallback={<LazyViewSkeleton testId="mistake-book-skeleton" />}>
              <MistakeBook
                state={state}
                initialLevelId={mistakeLevelFilter}
                initialSubject={mistakeInitialSubject}
                onClearLevelFilter={() => setMistakeLevelFilter(null)}
                onResolveMistake={handleMistakeResolved}
                onToggleMathHelp={handleToggleMathHelp}
                onStartRevenge={handleStartRevenge}
                onBackToMap={() => {
                  setMistakeLevelFilter(null);
                  setFrontTab('map');
                }}
                onResetPinToDefault={handleResetPinToDefault}
              />
            </Suspense>
          )}

          {frontTab === 'stars' && (
            <div className="time-bank-starhouse-shell" style={{ position: 'relative' }}>
              {/* Unified Study-to-Play Time Bank floating countdown bar */}
              <div
                data-testid="time-bank-countdown-bar"
                style={{
                  position: 'sticky',
                  top: 8,
                  zIndex: 45,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '10px 16px',
                  marginBottom: 12,
                  borderRadius: 16,
                  background:
                    playTimeRatio > 0 && todayTimeBank.remainingPlaySec <= 30
                      ? 'linear-gradient(135deg, #fff1f2 0%, #fef3c7 100%)'
                      : 'linear-gradient(135deg, #f0fdfa 0%, #eff6ff 100%)',
                  border:
                    playTimeRatio > 0 && todayTimeBank.remainingPlaySec <= 30
                      ? '2px solid #f59e0b'
                      : '1.5px solid #99f6e4',
                  boxShadow: '0 6px 18px rgba(15, 23, 42, 0.08)',
                  color: '#0f172a',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontWeight: 800,
                      fontSize: '0.96em',
                      color:
                        playTimeRatio > 0 && todayTimeBank.remainingPlaySec <= 30
                          ? '#b45309'
                          : '#0f766e',
                    }}
                  >
                    <Clock size={18} />
                    <span>星屋游玩倒计时：</span>
                    <strong
                      data-testid="time-bank-remaining"
                      style={{ fontVariantNumeric: 'tabular-nums', fontSize: '1.12em' }}
                    >
                      {playTimeRatio === 0
                        ? '不限时'
                        : formatCountdownMmSs(todayTimeBank.remainingPlaySec)}
                    </strong>
                  </span>
                  {playTimeRatio > 0 && (
                    <span
                      style={{
                        fontSize: '0.84em',
                        color: '#475569',
                        fontWeight: 600,
                      }}
                    >
                      学 {playTimeRatio} 分钟换 1 分钟 · 再专注学习{' '}
                      {formatCountdownMmSs(
                        getSecondsToNextPlayMinute(todayTimeBank, playTimeRatio, dateKey)
                      )}{' '}
                      到账 +01:00
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid="btn-time-bank-go-map"
                  style={{ minHeight: 36, padding: '6px 14px', fontSize: '0.86em' }}
                  onClick={() => {
                    playTap(state.settings.soundEnabled);
                    setFrontTab('map');
                  }}
                >
                  <Compass size={16} /> 去地图赚时间
                </button>
              </div>

              {/* StarHouse, Dress-up Room & 20-Category Shop wrapped under Time Bank */}
              <div
                ref={starHouseWrapRef}
                aria-hidden={isTimeBankLocked}
                style={
                  isTimeBankLocked
                    ? {
                        pointerEvents: 'none',
                        userSelect: 'none',
                        filter: 'blur(5px)',
                        opacity: 0.45,
                      }
                    : undefined
                }
              >
                <Suspense fallback={<LazyViewSkeleton testId="star-house-skeleton" />}>
                  <StarHouse
                    state={state}
                    dateKey={dateKey}
                    isLocked={isTimeBankLocked}
                    initialSubTab={starHouseInitialSubTab}
                    subTabSignal={starHouseSubTabSignal}
                    onSubmitWishRequest={handleSubmitWishRequest}
                    onBuyCabinItem={handleBuyCabinItem}
                    onRollCabinGacha={handleRollCabinGacha}
                    onEquipCabinItem={handleEquipCabinItem}
                    onToggleCabinLamp={handleToggleCabinLamp}
                    onUpdateTownPlacements={handleUpdateTownPlacements}
                    onUpdateStarCabin={handleUpdateStarCabin}
                    onUpdateDollOutfit={handleUpdateDollOutfit}
                    onBuyWardrobeItem={handleBuyWardrobeItem}
                    onUnlockDollCharacter={handleUnlockDollCharacter}
                    onClaimAchievement={handleClaimAchievement}
                    onSwitchToMap={() => setFrontTab('map')}
                    notice={starHouseNotice}
                  />
                </Suspense>
              </div>

              {/* Hard-lock full-screen overlay when play time reaches 00:00 */}
              {isTimeBankLocked && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="星屋游玩时间已用完"
                  data-testid="time-bank-lock-overlay"
                  style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 1100,
                    background: 'rgba(15, 23, 42, 0.72)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 20,
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 460,
                      borderRadius: 24,
                      background: '#fffdf7',
                      border: '2px solid #fcd34d',
                      boxShadow: '0 24px 60px rgba(15, 23, 42, 0.35)',
                      padding: '28px 24px',
                      textAlign: 'center',
                      color: '#0f172a',
                    }}
                  >
                    <div
                      style={{
                        width: 60,
                        height: 60,
                        borderRadius: '50%',
                        background: '#fef3c7',
                        border: '2px solid #f59e0b',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 14,
                        color: '#b45309',
                      }}
                    >
                      <Lock size={28} />
                    </div>
                    <h2 style={{ margin: '0 0 8px', fontSize: '1.35em', fontWeight: 900 }}>
                      星屋游玩时间已用完（00:00）
                    </h2>
                    <p
                      style={{
                        margin: '0 0 14px',
                        fontSize: '0.94em',
                        lineHeight: 1.65,
                        color: '#475569',
                      }}
                    >
                      当前防沉迷时间银行规则为「专注学习 <strong>{playTimeRatio} 分钟</strong> 换取{' '}
                      <strong>1 分钟</strong> 游玩」。回到探险地图继续闯关或刷题，每满 {playTimeRatio}{' '}
                      分钟自动到账 <strong>+01:00</strong>！
                    </p>
                    <div
                      style={{
                        padding: '10px 14px',
                        borderRadius: 14,
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        fontSize: '0.86em',
                        color: '#334155',
                        marginBottom: 20,
                      }}
                    >
                      今日学赚 <strong>{Math.floor(todayTimeBank.totalEarnedSecToday / 60)}</strong>{' '}
                      分钟 · 已游玩{' '}
                      <strong>{Math.floor(todayTimeBank.totalSpentSecToday / 60)}</strong> 分钟 ·
                      距下次到账还差{' '}
                      <strong>
                        {formatCountdownMmSs(
                          getSecondsToNextPlayMinute(todayTimeBank, playTimeRatio, dateKey)
                        )}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <button
                        ref={lockBackToMapBtnRef}
                        type="button"
                        className="btn btn-primary"
                        data-testid="btn-time-bank-lock-go-map"
                        style={{ width: '100%', minHeight: 48, fontSize: '1em', fontWeight: 800 }}
                        onClick={() => {
                          playTap(state.settings.soundEnabled);
                          setFrontTab('map');
                        }}
                      >
                        <Compass size={19} /> 回到探险地图赚时间
                      </button>
                      <button
                        type="button"
                        className="btn btn-amber"
                        data-testid="btn-time-bank-parent-bonus"
                        style={{ width: '100%', minHeight: 44, fontSize: '0.92em', fontWeight: 700 }}
                        onClick={() => {
                          playTap(state.settings.soundEnabled);
                          setParentGatePurpose('grant-play-5m');
                          setShowParentGate(true);
                        }}
                      >
                        <KeyRound size={17} /> 家长输密码临时加时 +5 分钟
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        {showParentGate && (
          <div style={{ position: 'relative', zIndex: 1300 }}>
            <ParentGate
              storedPinHash={state.parentPinHash}
              soundEnabled={state.settings.soundEnabled}
              allowResetPin={parentGatePurpose !== 'grant-play-5m'}
              onSuccess={() => {
                setShowParentGate(false);
                if (parentGatePurpose === 'grant-play-5m') {
                  setParentGatePurpose('open-center');
                  handleGrantBonusPlayMinutes(5);
                } else {
                  setParentUnlocked(true);
                }
              }}
              onResetPinToDefault={handleResetPinToDefault}
              onClose={() => {
                setShowParentGate(false);
                setParentGatePurpose('open-center');
              }}
            />
          </div>
        )}

        {twinBlitzSubject && (
          <Suspense fallback={null}>
            <TwinBlitzModal
              initialSubject={twinBlitzSubject}
              soundEnabled={state.settings.soundEnabled}
              onClose={() => setTwinBlitzSubject(null)}
            />
          </Suspense>
        )}
      </div>
    );
  }

  return (
    <>
      {activeContent}
      <AchievementToast
        achievement={currentAchievementToast}
        extraCount={extraAchievementToastCount}
        soundEnabled={state.settings.soundEnabled}
        onGoClaim={handleGoClaimAchievementToast}
        onDismiss={handleDismissAchievementToast}
      />
    </>
  );
};

export default App;
