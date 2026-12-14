import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  LayoutGrid,
  ClipboardCheck,
  Gift,
  Settings,
  WifiOff,
  CheckCircle2,
  Eye,
} from 'lucide-react';
import type {
  AppStateV1,
  BioGeoSubject,
  BlockSessionResult,
  DrillQuestion,
  StudyBlockId,
  SubjectKey,
  WishRewardItem,
} from './core/types';
import { getIsoWeekKey, getLocalDateKey, loadState, saveState } from './core/storage';
import { scheduleQuestionReview } from './core/fsrsEngine';
import {
  applyBlockCompletion,
  redeemReward,
  useWeeklyShieldForToday,
} from './core/rewardEngine';
import {
  ALL_KNOWLEDGE_POINTS,
  ALL_QUESTIONS,
  BLOCK_DEFINITIONS,
  KNOWLEDGE_BY_ID,
  OCCLUSION_BY_DIAGRAM_ID,
  buildBlockQueue,
} from './data/catalog';
import { OCCLUSION_SVGS } from './data/diagrams';
import { TodayBoard } from './components/TodayBoard';
import { KnowledgeHub } from './components/KnowledgeHub';
import { DrillRunner } from './components/drills/DrillRunner';
import { PhysicsPhetPanel } from './components/PhysicsPhetPanel';
import { ReceiptView } from './components/ReceiptView';
import { RewardCenter } from './components/RewardCenter';
import { SettingsBackup } from './components/SettingsBackup';

type TabKey = 'board' | 'knowledge' | 'receipt' | 'rewards' | 'settings';

interface PracticeSession {
  id: number;
  title: string;
  paperTip: string;
  queue: DrillQuestion[];
}

export const App: React.FC = () => {
  const [state, setState] = useState<AppStateV1>(() => loadState());
  const [tab, setTab] = useState<TabKey>('board');
  const [activeBlock, setActiveBlock] = useState<StudyBlockId | null>(null);
  const [frozenSession, setFrozenSession] = useState<{
    queue: DrillQuestion[];
    isT1ReviewBonus: boolean;
  } | null>(null);
  const [practiceSession, setPracticeSession] = useState<PracticeSession | null>(null);
  const [knowledgeSubject, setKnowledgeSubject] = useState<BioGeoSubject>('bio');
  const [practiceNotice, setPracticeNotice] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [swReady, setSwReady] = useState(false);
  const [rewardNotice, setRewardNotice] = useState<string | null>(null);

  const dateKey = getLocalDateKey();
  const currentWeekKey = getIsoWeekKey();

  // Auto-refresh weekly shield when PWA stays open in memory across Monday midnight
  useEffect(() => {
    if (state.weeklyShield.weekKey !== currentWeekKey) {
      setState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        weeklyShield: { weekKey: currentWeekKey, remaining: 1 },
      }));
    }
  }, [currentWeekKey, state.weeklyShield.weekKey]);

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
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => setSwReady(true))
        .catch((err) => console.warn('SW ready wait warning:', err));
    }
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<AppStateV1['settings']>) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleCardReviewed = useCallback(
    (questionId: string, subject: SubjectKey, passed: boolean, wrongChars?: string[]) => {
      setState((prev) => {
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
    []
  );

  const handleStartBlock = useCallback(
    (blockId: StudyBlockId) => {
      const todayWrongIds = Array.from(
        new Set(
          Object.values(state.dailyRecords[dateKey]?.blockResults ?? {}).flatMap(
            (r) => r?.firstTryWrongIds ?? []
          )
        )
      );
      if (blockId === 'block5_rotate' && state.settings.rotateBlockMode === 'physics') {
        setFrozenSession(null);
      } else {
        setFrozenSession(
          buildBlockQueue({
            blockId,
            fsrsCards: state.fsrsCards,
            bioGeoMode: state.settings.bioGeoDayMode,
            mathPaperCode: state.settings.selectedMathPaper,
            rotateMode: state.settings.rotateBlockMode,
            todayWrongIds,
          })
        );
      }
      setActiveBlock(blockId);
    },
    [state, dateKey]
  );

  const handleBlockComplete = useCallback((result: BlockSessionResult) => {
    setState((prev) => applyBlockCompletion(prev, result));
    setActiveBlock(null);
    setFrozenSession(null);
    setTab('receipt');
  }, []);

  const handleOpenKnowledgeHub = useCallback((subj?: BioGeoSubject) => {
    if (subj) {
      setKnowledgeSubject(subj);
    }
    setTab('knowledge');
  }, []);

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

  /**
   * Practice sprints from KnowledgeHub sync FSRS via onCardReviewed,
   * but intentionally DO NOT call applyBlockCompletion so 6-hour board blocks,
   * daily coins, and tamper-evident receipt checksums remain strictly isolated.
   */
  const handlePracticeComplete = useCallback((result: BlockSessionResult) => {
    const pct =
      result.totalQuestions > 0
        ? Math.round((result.firstTryCorrectCount / result.totalQuestions) * 100)
        : 0;
    const wrongSuffix =
      result.firstTryWrongIds.length > 0
        ? `，${result.firstTryWrongIds.length} 道首作错题已自动排入明日 T+1 复习`
        : '，全部一次通关';
    setPracticeNotice(
      `专测完成！首作 ${result.firstTryCorrectCount}/${result.totalQuestions}（${pct}%），已同步 FSRS 记忆曲线${wrongSuffix}（不影响 6 小时任务板打卡）。`
    );
    setPracticeSession(null);
    setTab('knowledge');
  }, []);

  const handleTogglePhysics = useCallback(
    (taskId: string) => {
      setState((prev) => {
        const prevDaily = prev.dailyRecords[dateKey] ?? {
          dateKey,
          blockResults: {},
          totalCoinsEarned: 0,
          goldStarAwarded: false,
          usedWeeklyShield: false,
          physicsCheckedIds: [],
          activeMinutes: 0,
        };
        const exists = prevDaily.physicsCheckedIds.includes(taskId);
        const nextIds = exists
          ? prevDaily.physicsCheckedIds.filter((x) => x !== taskId)
          : [...prevDaily.physicsCheckedIds, taskId];
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          dailyRecords: {
            ...prev.dailyRecords,
            [dateKey]: { ...prevDaily, physicsCheckedIds: nextIds },
          },
        };
      });
    },
    [dateKey]
  );

  const handleUseShield = () => {
    const res = useWeeklyShieldForToday(state, dateKey);
    if (res.ok) {
      setState(res.state);
      setRewardNotice('已启用本周容错盾牌！今日真懂金星已点亮，明天继续加油。');
    } else {
      setRewardNotice(res.reason ?? '暂时无法启用容错盾。');
    }
  };

  const handleRedeem = (wishId: string) => {
    const res = redeemReward(state, wishId, dateKey);
    if (res.ok) {
      setState(res.state);
      setRewardNotice('兑换成功！已记入下方兑现记录，请家长按约定发放奖励。');
    } else {
      setRewardNotice(res.reason ?? '余额不足，无法兑换。');
    }
  };

  const handleAddWish = (item: WishRewardItem) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      wishlist: [...prev.wishlist, item],
    }));
    setRewardNotice(`已添加新心愿：${item.title}`);
  };

  const handleDeleteWish = (wishId: string) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      wishlist: prev.wishlist.filter((w) => w.id !== wishId),
    }));
  };

  const activeBlockDef = activeBlock
    ? BLOCK_DEFINITIONS.find((b) => b.id === activeBlock)
    : undefined;

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand">
          <div className="brand-icon">八</div>
          <div>
            <h1 className="brand-title">八上自主学习工作台</h1>
            <p className="brand-sub">零广告 · 本地 FSRS 记忆曲线 · 蓝牙键盘直达</p>
          </div>
        </div>
        <div className="top-actions">
          <span className="stat-pill coins" data-testid="wallet-coins">
            🪙 {state.wallet.coins} 币
          </span>
          <span className="stat-pill stars" data-testid="wallet-stars">
            ★ {state.wallet.goldStars} 金星
          </span>
          {!isOnline ? (
            <span className="stat-pill" style={{ background: '#fee2e2', color: '#991b1b' }}>
              <WifiOff size={15} /> 离线本地模式
            </span>
          ) : swReady ? (
            <span className="stat-pill offline-ok">
              <CheckCircle2 size={15} /> 离线缓存就绪
            </span>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: 38, padding: '6px 12px', fontSize: '0.84em' }}
            onClick={() => handleUpdateSettings({ largeText: !state.settings.largeText })}
          >
            <Eye size={15} /> {state.settings.largeText ? '大字护眼' : '标准字号'}
          </button>
        </div>
      </header>

      {!activeBlock && !practiceSession && (
        <nav className="nav-tabs" aria-label="主导航">
          <button
            type="button"
            className={`nav-tab ${tab === 'board' ? 'active' : ''}`}
            onClick={() => setTab('board')}
          >
            <LayoutGrid size={18} /> 6 小时任务板
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === 'knowledge' ? 'active' : ''}`}
            data-testid="nav-tab-knowledge"
            onClick={() => setTab('knowledge')}
          >
            <BookOpen size={18} /> 地生知识点库
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === 'receipt' ? 'active' : ''}`}
            onClick={() => setTab('receipt')}
          >
            <ClipboardCheck size={18} /> 今日下班回执
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === 'rewards' ? 'active' : ''}`}
            onClick={() => setTab('rewards')}
          >
            <Gift size={18} /> 奖励心愿与图谱
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === 'settings' ? 'active' : ''}`}
            onClick={() => setTab('settings')}
          >
            <Settings size={18} /> 备份与 iPad 管控
          </button>
        </nav>
      )}

      <main>
        {practiceSession ? (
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
        ) : activeBlock && activeBlock === 'block5_rotate' && state.settings.rotateBlockMode === 'physics' ? (
          <PhysicsPhetPanel
            dateKey={dateKey}
            checkedIds={state.dailyRecords[dateKey]?.physicsCheckedIds ?? []}
            alreadyCleared={Boolean(state.dailyRecords[dateKey]?.blockResults.block5_rotate?.cleared)}
            onToggleChecked={handleTogglePhysics}
            onComplete={handleBlockComplete}
            onExit={() => setActiveBlock(null)}
          />
        ) : activeBlock && activeBlockDef && frozenSession ? (
          <DrillRunner
            key={`${activeBlock}-${state.settings.bioGeoDayMode}-${state.settings.selectedMathPaper}-${state.settings.rotateBlockMode}`}
            blockId={activeBlock}
            blockTitle={activeBlockDef.title}
            paperTip={activeBlockDef.paperTip}
            dateKey={dateKey}
            queue={frozenSession.queue}
            isT1ReviewBonus={frozenSession.isT1ReviewBonus}
            soundEnabled={state.settings.soundEnabled}
            speechRate={state.settings.speechRate}
            knowledgeById={KNOWLEDGE_BY_ID}
            onCardReviewed={handleCardReviewed}
            onComplete={handleBlockComplete}
            onExit={() => {
              setActiveBlock(null);
              setFrozenSession(null);
            }}
          />
        ) : tab === 'board' ? (
          <TodayBoard
            state={state}
            dateKey={dateKey}
            onStartBlock={handleStartBlock}
            onUpdateSettings={handleUpdateSettings}
            onOpenReceipt={() => setTab('receipt')}
            onOpenKnowledgeHub={handleOpenKnowledgeHub}
          />
        ) : tab === 'knowledge' ? (
          <KnowledgeHub
            knowledgePoints={ALL_KNOWLEDGE_POINTS}
            allQuestions={ALL_QUESTIONS}
            occlusionsByDiagram={OCCLUSION_BY_DIAGRAM_ID}
            svgByDiagram={OCCLUSION_SVGS}
            fsrsCards={state.fsrsCards}
            initialSubject={knowledgeSubject}
            practiceNotice={practiceNotice}
            onStartPractice={handleStartPractice}
          />
        ) : tab === 'receipt' ? (
          <ReceiptView state={state} dateKey={dateKey} />
        ) : tab === 'rewards' ? (
          <RewardCenter
            state={state}
            dateKey={dateKey}
            onUseShield={handleUseShield}
            onRedeem={handleRedeem}
            onAddWish={handleAddWish}
            onDeleteWish={handleDeleteWish}
            notice={rewardNotice}
          />
        ) : (
          <SettingsBackup
            state={state}
            onUpdateSettings={handleUpdateSettings}
            onRestoreState={(next) => setState(next)}
          />
        )}
      </main>
    </div>
  );
};
