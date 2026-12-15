import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import type {
  AppStateV1,
  BlockSessionResult,
  CabinSlotId,
  DrillQuestion,
  KnowledgeSubject,
  LevelNode,
  MilestoneChest,
  QuestSubjectTab,
  SavedQuestSession,
  SubjectKey,
  WishRewardItem,
} from './core/types';
import {
  DEFAULT_PARENT_PIN,
  getIsoWeekKey,
  getLocalDateKey,
  hashParentPin,
  loadState,
  saveState,
} from './core/storage';
import { scheduleQuestionReview } from './core/fsrsEngine';
import {
  type LevelCompletionOutcome,
  type LevelCompletionPayload,
  applyLevelCompletion,
  approveWishRequest,
  buyCabinItem,
  claimMilestoneChest,
  equipCabinItem,
  rejectWishRequest,
  rollCabinGacha,
  submitWishRequest,
  toggleCabinLamp,
  toggleMathHelpId,
  useWeeklyShieldForToday,
} from './core/rewardEngine';
import { KNOWLEDGE_BY_ID } from './data/catalog';
import {
  LEVEL_BY_ID,
  getRecommendedNextLevel,
  getStationsBySubject,
  isLevelUnlocked,
} from './data/levelMap';
import { playTap } from './core/soundEngine';
import { AppIcon } from './components/AppIcon';
import { QuestMap } from './components/QuestMap';
import { StarHouse } from './components/StarHouse';
import { ParentGate } from './components/ParentGate';
import { TwinBlitzModal } from './components/TwinBlitzModal';
import { MicroLessonEngine } from './components/MicroLessonEngine';
import { DrillRunner } from './components/drills/DrillRunner';
import type { ParentSubTab } from './components/ParentCenter';

const ParentCenter = React.lazy(() => import('./components/ParentCenter'));

type FrontTab = 'map' | 'stars';

interface RevengeSession {
  runKey: number;
  subject: QuestSubjectTab;
  questionIds: string[];
}

interface PracticeSession {
  id: number;
  title: string;
  paperTip: string;
  queue: DrillQuestion[];
}

const SUBJECT_NAMES: Record<QuestSubjectTab, string> = {
  bio: '八上生物',
  geo: '八上地理',
  history: '八上历史',
  physics: '八上物理',
  english: '八上英语',
  chinese: '八上语文',
  math: '八上数学',
};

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

export const App: React.FC = () => {
  const [state, setState] = useState<AppStateV1>(() => loadState());
  const stateRef = useRef<AppStateV1>(state);
  stateRef.current = state;

  const [frontTab, setFrontTab] = useState<FrontTab>('map');
  const [activeLevelId, setActiveLevelId] = useState<string | null>(null);
  const [revengeSession, setRevengeSession] = useState<RevengeSession | null>(null);
  const [consecutiveClearsToday, setConsecutiveClearsToday] = useState<number>(0);

  const [showParentGate, setShowParentGate] = useState(false);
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

  const dateKey = getLocalDateKey();
  const currentWeekKey = getIsoWeekKey();
  const activeSubject: QuestSubjectTab = state.lastActiveSubject ?? 'bio';

  const commitState = useCallback((updater: (prev: AppStateV1) => AppStateV1): AppStateV1 => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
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

  useEffect(() => {
    saveState(state);
  }, [state]);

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

  const handleSaveSession = useCallback(
    (session: SavedQuestSession | null) => {
      commitState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        savedSession: session,
      }));
    },
    [commitState]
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
      stateRef.current = outcome.state;
      setState(outcome.state);
      setConsecutiveClearsToday((c) => c + 1);
      return outcome;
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

  const handleStartRevenge = useCallback((subject: QuestSubjectTab, questionIds: string[]) => {
    if (questionIds.length === 0) return;
    setActiveLevelId(null);
    setRevengeSession({
      runKey: Date.now(),
      subject,
      questionIds,
    });
  }, []);

  const handleStartNextLevel = useCallback(
    (nextLevelId: string) => {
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
    [handleSelectSubject]
  );

  const handleExitToMap = useCallback(() => {
    setActiveLevelId(null);
    setRevengeSession(null);
  }, []);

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
        return { ok: true };
      }
      return { ok: false, reason: res.reason };
    },
    []
  );

  const handleRollCabinGacha = useCallback(
    (): { ok: boolean; itemId?: string; reason?: string } => {
      const res = rollCabinGacha(stateRef.current);
      if (res.ok) {
        stateRef.current = res.state;
        setState(res.state);
        return { ok: true, itemId: res.item?.id };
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
        return { ok: true };
      }
      return { ok: false, reason: res.reason };
    },
    []
  );

  const handleToggleCabinLamp = useCallback(() => {
    commitState((prev) => toggleCabinLamp(prev));
  }, [commitState]);

  const handleApproveWishRequest = useCallback(
    (requestId: string) => {
      const res = approveWishRequest(stateRef.current, requestId, dateKey);
      if (res.ok) {
        stateRef.current = res.state;
        setState(res.state);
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

  const handleUseShield = useCallback(() => {
    const res = useWeeklyShieldForToday(stateRef.current, dateKey);
    if (res.ok) {
      stateRef.current = res.state;
      setState(res.state);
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
      return {
        id: `revenge-${revengeSession.subject}-${dateKey}`,
        subject: revengeSession.subject,
        stationId: `${revengeSession.subject}-revenge`,
        stationTitle: `${SUBJECT_NAMES[revengeSession.subject]} · 顺路复仇`,
        indexInStation: 0,
        globalIndex: 0,
        title: `${SUBJECT_NAMES[revengeSession.subject]} · 顺路复仇星点`,
        subtitle: `${revengeSession.questionIds.length} 题秒清（双倍成长）`,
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

  // Zen Full-Screen MicroLesson Mode: completely hides global top bar, 100% viewport to MicroLessonEngine
  if (isZenMode && activeLevel) {
    const initialSession =
      !revengeSession && state.savedSession?.levelId === activeLevel.id
        ? state.savedSession
        : null;

    return (
      <div className="app-shell-zen">
        {!isOnline && (
          <div className="offline-strip" role="status">
            <WifiOff size={13} /> 离线模式 · 进度存本地
          </div>
        )}
        <MicroLessonEngine
          key={
            revengeSession
              ? `revenge-${revengeSession.subject}-${revengeSession.runKey}`
              : activeLevel.id
          }
          level={activeLevel}
          isRevenge={Boolean(revengeSession)}
          revengeQuestionIds={revengeSession?.questionIds}
          state={state}
          dateKey={dateKey}
          initialSession={initialSession}
          nextLevel={nextLevel}
          consecutiveClearsToday={consecutiveClearsToday}
          onCardReviewed={handleCardReviewed}
          onSaveSession={handleSaveSession}
          onToggleMathHelp={handleToggleMathHelp}
          onToggleSound={handleToggleSound}
          onLevelComplete={handleLevelComplete}
          onPhysicsTaskDone={handlePhysicsTaskDone}
          onStartNextLevel={handleStartNextLevel}
          onGoToStarHouse={() => {
            setActiveLevelId(null);
            setRevengeSession(null);
            setFrontTab('stars');
          }}
          onExitToMap={handleExitToMap}
        />
      </div>
    );
  }

  // Practice sprint launched from ParentCenter's KnowledgeHub dictionary
  if (practiceSession) {
    return (
      <div className="app-shell">
        {!isOnline && (
          <div className="offline-strip" role="status">
            <WifiOff size={13} /> 离线模式 · 进度存本地
          </div>
        )}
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
          onCardReviewed={handleCardReviewed}
          onComplete={handlePracticeComplete}
          onExit={() => setPracticeSession(null)}
        />
      </div>
    );
  }

  // Lazy-loaded Parent Center (unlocked after 4-digit PIN gate)
  if (parentUnlocked) {
    return (
      <div className="app-shell">
        {!isOnline && (
          <div className="offline-strip" role="status">
            <WifiOff size={13} /> 离线模式 · 进度存本地
          </div>
        )}
        <Suspense
          fallback={
            <div className="parent-skeleton" data-testid="parent-center-skeleton">
              <div className="skeleton-bar lg" />
              <div className="skeleton-bar md" />
              <div className="skeleton-card" />
            </div>
          }
        >
          <ParentCenter
            state={state}
            dateKey={dateKey}
            initialSubTab={parentSubTab}
            onSubTabChange={setParentSubTab}
            onUpdateSettings={handleUpdateSettings}
            onRestoreState={(next) => {
              stateRef.current = next;
              setState(next);
            }}
            onApproveWishRequest={handleApproveWishRequest}
            onRejectWishRequest={handleRejectWishRequest}
            onAddWish={handleAddWish}
            onDeleteWish={handleDeleteWish}
            onUseShield={handleUseShield}
            onToggleMathHelp={handleToggleMathHelp}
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
  }

  // Standard Child Front-end: Ultra-slim 48-56px 3-zone top bar + QuestMap / StarHouse
  return (
    <div className="app-root">
      {!isOnline && (
        <div className="offline-strip" role="status">
          <WifiOff size={13} /> 离线模式 · 进度存本地
        </div>
      )}

      <header className="top-bar-slim" data-testid="top-bar-slim">
        <div className="top-bar-inner">
          {/* Zone 1: 2 clean primary nav tabs */}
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
              <span>闯关地图</span>
            </button>
            <button
              type="button"
              className={`top-nav-btn ${frontTab === 'stars' ? 'active' : ''}`}
              data-testid="nav-tab-stars"
              onClick={() => {
                playTap(state.settings.soundEnabled);
                setFrontTab('stars');
              }}
            >
              <AppIcon name="cabin" size={18} />
              <span>我的星屋</span>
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
        {frontTab === 'map' ? (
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
          />
        ) : (
          <StarHouse
            state={state}
            dateKey={dateKey}
            onSubmitWishRequest={handleSubmitWishRequest}
            onBuyCabinItem={handleBuyCabinItem}
            onRollCabinGacha={handleRollCabinGacha}
            onEquipCabinItem={handleEquipCabinItem}
            onToggleCabinLamp={handleToggleCabinLamp}
            notice={starHouseNotice}
          />
        )}
      </main>

      {showParentGate && (
        <ParentGate
          storedPinHash={state.parentPinHash}
          soundEnabled={state.settings.soundEnabled}
          onSuccess={() => {
            setShowParentGate(false);
            setParentUnlocked(true);
          }}
          onResetPinToDefault={handleResetPinToDefault}
          onClose={() => setShowParentGate(false)}
        />
      )}

      {twinBlitzSubject && (
        <TwinBlitzModal
          initialSubject={twinBlitzSubject}
          soundEnabled={state.settings.soundEnabled}
          onClose={() => setTwinBlitzSubject(null)}
        />
      )}
    </div>
  );
};
