import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  Keyboard,
  MousePointerClick,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import type { BatchGradeSummary } from '../../core/batchQuiz';
import {
  buildDefaultHistoryTrap,
  countAnsweredDrafts,
  getFirstUnansweredIndex,
  gradeBatchSubmission,
  isDraftAnswered,
} from '../../core/batchQuiz';
import { computeBlockCoins, detectBlindGuess } from '../../core/rewardEngine';
import { DEFAULT_MIN_PAGE_DWELL_SEC, useDwellLock } from '../../core/useDwellLock';
import { DwellLockBanner } from '../DwellLockBanner';
import type {
  BatchDraftAnswer,
  BlockSessionResult,
  ChoiceQuestion,
  DrillQuestion,
  EnglishTypeQuestion,
  ExtendedKnowledgePoint,
  FillQuestion,
  HistoryHuntQuestion,
  OcclusionQuestion,
  PoetrySelfCheckQuestion,
  StudyBlockId,
  SubjectKey,
} from '../../core/types';
import { OCCLUSION_SVGS } from '../../data/diagrams';
import { AppIcon } from '../AppIcon';
import { BatchReviewSheet } from '../BatchReviewSheet';
import { MathText } from '../MathText';

export interface DrillRunnerProps {
  blockId: StudyBlockId;
  blockTitle: string;
  paperTip: string;
  dateKey: string;
  queue: DrillQuestion[];
  isT1ReviewBonus: boolean;
  soundEnabled: boolean;
  speechRate: number;
  onCardReviewed: (
    questionId: string,
    subject: SubjectKey,
    passed: boolean,
    wrongChars?: string[]
  ) => void;
  onComplete: (result: BlockSessionResult) => void;
  onExit: () => void;
  /** 'block' = 6-hour board block (default); 'practice' = knowledge-hub chapter/section sprint */
  mode?: 'block' | 'practice';
  /** Optional custom label for top-left exit button */
  exitLabel?: string;
  /** Optional custom label for final completion button */
  completeLabel?: string;
  /** Optional bypass for blind-guess circuit breaker on short targeted sprints */
  skipBlindGuess?: boolean;
  /** Optional KnowledgePoint dictionary for post-answer summary cards (non-math only) */
  knowledgeById?: Record<string, ExtendedKnowledgePoint>;
  /** Minimum seconds before allowing forward next/submit (default: 15) */
  minPageDwellSec?: number;
}

interface FirstRoundTelemetry {
  firstTryElapsed: number[];
  firstTryCorrectFlags: boolean[];
  firstTryCorrectCount: number;
  firstTryWrongIds: string[];
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const CIRCLED_NUMS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';

const LEVEL_BADGE_LABELS: Record<'L1' | 'L2' | 'L3', string> = {
  L1: 'L1 识记专名',
  L2: 'L2 识图辨析',
  L3: 'L3 情境综合',
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const copy = [...items];
  let seed = hashSeed(seedStr) || 1;
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

export const DrillRunner: React.FC<DrillRunnerProps> = ({
  blockId,
  blockTitle,
  paperTip,
  dateKey,
  queue,
  isT1ReviewBonus,
  soundEnabled,
  speechRate,
  onCardReviewed,
  onComplete,
  onExit,
  mode = 'block',
  exitLabel,
  completeLabel,
  skipBlindGuess = false,
  knowledgeById,
  minPageDwellSec = DEFAULT_MIN_PAGE_DWELL_SEC,
}) => {
  const [activeQueue, setActiveQueue] = useState<DrillQuestion[]>(queue);
  const [index, setIndex] = useState(0);
  const [isRetryRound, setIsRetryRound] = useState(false);

  // Batch draft & review states
  const [drafts, setDrafts] = useState<Record<string, BatchDraftAnswer>>({});
  const [reviewSummary, setReviewSummary] = useState<BatchGradeSummary | null>(null);
  const [unansweredWarn, setUnansweredWarn] = useState<string | null>(null);
  const reviewSummaryRef = useRef<BatchGradeSummary | null>(null);
  const firstRoundCommittedRef = useRef(false);
  const firstRoundTelemetryRef = useRef<FirstRoundTelemetry | null>(null);
  const completeCalledRef = useRef(false);

  // Per-session & per-question timing telemetry
  const sessionStartRef = useRef<number>(Date.now());
  const itemStartRef = useRef<number>(performance.now());
  const questionElapsedRef = useRef<Record<string, number>>({});
  const [blindGuessBlocked, setBlindGuessBlocked] = useState(false);

  // Transient UI states for current question view
  const [occIndex, setOccIndex] = useState(0);
  const [occInput, setOccInput] = useState('');
  const [showOccBubbles, setShowOccBubbles] = useState(true);
  const [showSyllables, setShowSyllables] = useState(false);
  const [histRunning, setHistRunning] = useState(false);

  const draftsRef = useRef(drafts);
  draftsRef.current = drafts;

  const currentQ = activeQueue[index];
  const currentDraft = currentQ ? drafts[currentQ.id] : undefined;
  const inputRef = useRef<HTMLInputElement | null>(null);

  const getChallengeKey = useCallback(
    (qId: string) => `drill:${isRetryRound ? 'r' : 'm'}:${qId}`,
    [isRetryRound]
  );

  const dwellPageKey =
    !reviewSummary && !blindGuessBlocked && currentQ
      ? getChallengeKey(currentQ.id)
      : null;
  const dwell = useDwellLock(dwellPageKey, minPageDwellSec);

  const flushCurrentElapsed = useCallback(() => {
    const q = activeQueue[index];
    if (!q || reviewSummary || blindGuessBlocked) {
      itemStartRef.current = performance.now();
      return;
    }
    const delta = Math.max(0, performance.now() - itemStartRef.current);
    questionElapsedRef.current[q.id] = (questionElapsedRef.current[q.id] ?? 0) + delta;
    itemStartRef.current = performance.now();
  }, [activeQueue, index, reviewSummary, blindGuessBlocked]);

  const switchToIndex = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= activeQueue.length) return;
      if (nextIdx > index) {
        if (dwell.isLocked) {
          dwell.notifyBlocked(
            `先认真看清这道题再翻页，还需 ${dwell.remainingSec} 秒`
          );
          return;
        }
        if (minPageDwellSec > 0) {
          const firstLockedIdx = activeQueue
            .slice(0, nextIdx)
            .findIndex((q) => !dwell.isKeyUnlocked(getChallengeKey(q.id)));
          if (firstLockedIdx >= 0) {
            const msg = `第 ${firstLockedIdx + 1} 题还需认真审题满 ${minPageDwellSec} 秒，请先完成该题再往后跳！`;
            dwell.notifyBlocked(msg);
            setUnansweredWarn(msg);
            return;
          }
        }
      }
      flushCurrentElapsed();
      setUnansweredWarn(null);
      setIndex(nextIdx);
    },
    [activeQueue, index, dwell, minPageDwellSec, getChallengeKey, flushCurrentElapsed]
  );

  const updateDraft = useCallback(
    (questionId: string, updater: (prev: BatchDraftAnswer) => BatchDraftAnswer) => {
      setUnansweredWarn(null);
      setDrafts((prev) => ({
        ...prev,
        [questionId]: updater(prev[questionId] ?? {}),
      }));
    },
    []
  );

  // Reset transient per-question UI state when navigating to a different question or round
  useEffect(() => {
    itemStartRef.current = performance.now();
    setOccInput('');
    setShowSyllables(false);
    setHistRunning(false);
    if (currentQ?.kind === 'occlusion') {
      const existingOcc = draftsRef.current[currentQ.id]?.occAnswers ?? {};
      const firstUnfilled = currentQ.hotspots.findIndex((h) => !existingOcc[h.num]?.trim());
      setOccIndex(firstUnfilled >= 0 ? firstUnfilled : 0);
    } else {
      setOccIndex(0);
    }
  }, [currentQ?.id, currentQ?.kind, isRetryRound]);

  // Auto-focus text input when switching questions or hotspots in draft mode
  useEffect(() => {
    if (!reviewSummary && !blindGuessBlocked && inputRef.current) {
      inputRef.current.focus();
    }
  }, [index, occIndex, reviewSummary, blindGuessBlocked, isRetryRound]);

  // History stopwatch tick (stores elapsed seconds into current draft)
  useEffect(() => {
    if (!histRunning || reviewSummary || blindGuessBlocked || currentQ?.kind !== 'history_hunt') {
      return;
    }
    const qId = currentQ.id;
    const timer = window.setInterval(() => {
      setDrafts((prev) => {
        const cur = prev[qId] ?? {};
        return {
          ...prev,
          [qId]: {
            ...cur,
            histElapsedSec: (cur.histElapsedSec ?? 0) + 1,
          },
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [histRunning, reviewSummary, blindGuessBlocked, currentQ]);

  const speakWord = useCallback(
    (word: string, rateOverride?: number) => {
      if (!soundEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(word);
        utt.lang = 'en-US';
        utt.rate = rateOverride ?? speechRate;
        window.speechSynthesis.speak(utt);
      } catch (err) {
        console.warn('SpeechSynthesis unavailable:', err);
      }
    },
    [soundEnabled, speechRate]
  );

  // Auto-speak English word when entering an english_type question in draft mode
  useEffect(() => {
    if (!reviewSummary && !blindGuessBlocked && currentQ?.kind === 'english_type') {
      speakWord(currentQ.word);
    }
  }, [currentQ, reviewSummary, blindGuessBlocked, speakWord]);

  const handleOcclusionFillHotspot = useCallback(
    (q: OcclusionQuestion, rawValue: string) => {
      const trimmed = rawValue.trim();
      const hs = q.hotspots[occIndex];
      if (!hs || !trimmed) return;

      const prevOcc = drafts[q.id]?.occAnswers ?? {};
      const nextOcc: Record<number, string> = {
        ...prevOcc,
        [hs.num]: trimmed,
      };

      updateDraft(q.id, (prev) => ({
        ...prev,
        occAnswers: nextOcc,
      }));
      setOccInput('');

      const nextAfter = q.hotspots.findIndex((h, i) => i > occIndex && !nextOcc[h.num]?.trim());
      const nextAny =
        nextAfter >= 0
          ? nextAfter
          : q.hotspots.findIndex((h) => !nextOcc[h.num]?.trim());
      if (nextAny >= 0) {
        setOccIndex(nextAny);
      }
    },
    [occIndex, drafts, updateDraft]
  );

  const handleOcclusionClearHotspot = useCallback(
    (q: OcclusionQuestion, hotspotNum: number, hotspotIdx: number) => {
      updateDraft(q.id, (prev) => {
        const nextOcc = { ...(prev.occAnswers ?? {}) };
        delete nextOcc[hotspotNum];
        return {
          ...prev,
          occAnswers: nextOcc,
        };
      });
      setOccIndex(hotspotIdx);
      setOccInput('');
    },
    [updateDraft]
  );

  const handleSubmitBatch = useCallback(() => {
    if (dwell.isLocked) {
      dwell.notifyBlocked(
        `认真检查完本题再交卷，还需 ${dwell.remainingSec} 秒`
      );
      return;
    }
    if (minPageDwellSec > 0) {
      const firstLockedIdx = activeQueue.findIndex(
        (q) => !dwell.isKeyUnlocked(getChallengeKey(q.id))
      );
      if (firstLockedIdx >= 0) {
        flushCurrentElapsed();
        const msg = `第 ${firstLockedIdx + 1} 题还需认真审题满 ${minPageDwellSec} 秒才可交卷，已为你跳回该题！`;
        setIndex(firstLockedIdx);
        setUnansweredWarn(msg);
        dwell.notifyBlocked(msg);
        return;
      }
    }
    flushCurrentElapsed();
    const currentDrafts = draftsRef.current;
    const firstUnanswered = getFirstUnansweredIndex(activeQueue, currentDrafts);
    if (firstUnanswered >= 0) {
      const remaining = activeQueue.length - countAnsweredDrafts(activeQueue, currentDrafts);
      setIndex(firstUnanswered);
      setUnansweredWarn(
        `还有 ${remaining} 题未作答，已为你跳至第 ${firstUnanswered + 1} 题，答完后即可交卷核对！`
      );
      return;
    }
    setUnansweredWarn(null);
    setHistRunning(false);
    const summary = gradeBatchSubmission(activeQueue, currentDrafts);

    // Check blind-guess on first-round submission BEFORE showing review sheet or writing FSRS
    if (!isRetryRound) {
      const firstTryElapsed = summary.items.map((item) =>
        Math.max(0, Math.round(questionElapsedRef.current[item.question.id] ?? 0))
      );
      const firstTryCorrectFlags = summary.items.map((item) => item.passed);
      const blindGuessTriggered =
        skipBlindGuess || (mode === 'practice' && queue.length <= 3)
          ? false
          : detectBlindGuess(
              firstTryElapsed,
              summary.correctCount,
              queue.length,
              firstTryCorrectFlags
            );
      if (blindGuessTriggered) {
        reviewSummaryRef.current = null;
        setReviewSummary(null);
        setBlindGuessBlocked(true);
        return;
      }
    }

    reviewSummaryRef.current = summary;
    setReviewSummary(summary);
  }, [activeQueue, dwell, minPageDwellSec, getChallengeKey, flushCurrentElapsed, isRetryRound, skipBlindGuess, mode, queue.length]);

  const handleUpdatePoetryWrongChars = useCallback(
    (questionId: string, wrongChars: string[]) => {
      const nextDrafts: Record<string, BatchDraftAnswer> = {
        ...draftsRef.current,
        [questionId]: {
          ...(draftsRef.current[questionId] ?? {}),
          poetryWrongChars: wrongChars,
        },
      };
      draftsRef.current = nextDrafts;
      setDrafts(nextDrafts);
      const nextSummary = gradeBatchSubmission(activeQueue, nextDrafts);
      reviewSummaryRef.current = nextSummary;
      setReviewSummary(nextSummary);
    },
    [activeQueue]
  );

  const commitFirstRoundIfNeeded = useCallback((): FirstRoundTelemetry | null => {
    if (firstRoundCommittedRef.current) {
      return firstRoundTelemetryRef.current;
    }
    const latestSummary = reviewSummaryRef.current;
    if (!latestSummary || isRetryRound) {
      return firstRoundTelemetryRef.current;
    }

    firstRoundCommittedRef.current = true;
    const elapsedList: number[] = [];
    const correctFlags: boolean[] = [];
    let correctCount = 0;
    const wrongIds: string[] = [];

    for (const item of latestSummary.items) {
      const q = item.question;
      onCardReviewed(q.id, q.subject, item.passed, item.poetryWrongChars);
      const ms = Math.max(0, Math.round(questionElapsedRef.current[q.id] ?? 0));
      elapsedList.push(ms);
      correctFlags.push(item.passed);
      if (item.passed) {
        correctCount += 1;
      } else {
        wrongIds.push(q.id);
      }
    }

    const telemetry: FirstRoundTelemetry = {
      firstTryElapsed: elapsedList,
      firstTryCorrectFlags: correctFlags,
      firstTryCorrectCount: correctCount,
      firstTryWrongIds: wrongIds,
    };
    firstRoundTelemetryRef.current = telemetry;
    return telemetry;
  }, [isRetryRound, onCardReviewed]);

  const handleRetryWrong = useCallback(() => {
    const latestSummary = reviewSummaryRef.current;
    if (!latestSummary) return;
    commitFirstRoundIfNeeded();
    const wrongIdSet = new Set(latestSummary.wrongIds);
    const wrongQuestions = activeQueue.filter((q) => wrongIdSet.has(q.id));
    if (wrongQuestions.length === 0) return;

    setActiveQueue(wrongQuestions);
    setIsRetryRound(true);
    draftsRef.current = {};
    setDrafts({});
    setIndex(0);
    reviewSummaryRef.current = null;
    setReviewSummary(null);
    setUnansweredWarn(null);
    setHistRunning(false);
    setOccInput('');
    setShowSyllables(false);
    itemStartRef.current = performance.now();
  }, [commitFirstRoundIfNeeded, activeQueue]);

  const handleFinish = useCallback(() => {
    if (completeCalledRef.current) return;
    completeCalledRef.current = true;

    const telemetry = commitFirstRoundIfNeeded();
    const firstTryCorrectCount = telemetry?.firstTryCorrectCount ?? 0;
    const firstTryWrongIds = telemetry?.firstTryWrongIds ?? [];

    const durationSec = Math.max(10, Math.round((Date.now() - sessionStartRef.current) / 1000));
    const coinsAwarded = computeBlockCoins({
      cleared: true,
      blindGuessTriggered: false,
      firstTryCorrectCount,
      totalQuestions: queue.length,
      isT1ReviewBonus,
    });

    const result: BlockSessionResult = {
      blockId,
      dateKey,
      startedAt: new Date(sessionStartRef.current).toISOString(),
      completedAt: new Date().toISOString(),
      durationSec,
      totalQuestions: queue.length,
      firstTryCorrectCount,
      firstTryWrongIds,
      isT1ReviewBonus,
      blindGuessTriggered: false,
      cleared: true,
      coinsAwarded,
    };
    onComplete(result);
  }, [
    commitFirstRoundIfNeeded,
    queue.length,
    isT1ReviewBonus,
    blockId,
    dateKey,
    onComplete,
  ]);

  // Bluetooth keyboard shortcuts in draft mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (blindGuessBlocked || reviewSummary || !currentQ) return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = targetTag === 'INPUT' || targetTag === 'TEXTAREA';

      if (currentQ.kind === 'english_type' && e.code === 'Space') {
        e.preventDefault();
        speakWord(currentQ.word);
        return;
      }

      if (e.key === 'Enter') {
        if (currentQ.kind === 'occlusion' && occInput.trim()) {
          e.preventDefault();
          handleOcclusionFillHotspot(currentQ, occInput);
          return;
        }
        if (isDraftAnswered(currentQ, drafts[currentQ.id])) {
          e.preventDefault();
          if (index + 1 < activeQueue.length) {
            switchToIndex(index + 1);
          } else {
            handleSubmitBatch();
          }
          return;
        }
      }

      if (!isTyping && ['1', '2', '3', '4'].includes(e.key)) {
        const optIdx = Number(e.key) - 1;
        if (
          currentQ.kind === 'mc' ||
          currentQ.kind === 'multi_mc' ||
          currentQ.kind === 'math_mc'
        ) {
          if (optIdx >= currentQ.options.length) return;
          const letter = OPTION_LETTERS[optIdx];
          if (!letter) return;
          e.preventDefault();
          updateDraft(currentQ.id, (prev) => {
            const cur = prev.selectedOpts ?? [];
            if (currentQ.kind === 'multi_mc') {
              return {
                ...prev,
                selectedOpts: cur.includes(letter)
                  ? cur.filter((x) => x !== letter)
                  : [...cur, letter],
              };
            }
            return { ...prev, selectedOpts: [letter] };
          });
        } else if (currentQ.kind === 'history_hunt' && (e.key === '1' || e.key === '2')) {
          e.preventDefault();
          setHistRunning(false);
          updateDraft(currentQ.id, (prev) => ({
            ...prev,
            histChoiceIdx: optIdx,
          }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    blindGuessBlocked,
    reviewSummary,
    currentQ,
    occInput,
    drafts,
    index,
    activeQueue.length,
    speakWord,
    handleOcclusionFillHotspot,
    switchToIndex,
    handleSubmitBatch,
    updateDraft,
  ]);

  const answeredCount = useMemo(
    () => countAnsweredDrafts(activeQueue, drafts),
    [activeQueue, drafts]
  );

  const resolvedExitLabel = exitLabel ?? (mode === 'practice' ? '返回知识点库' : '返回 6 小时板');
  const resolvedCompleteLabel =
    completeLabel ??
    (mode === 'practice' ? '完成专测并同步 FSRS' : '完成本块结算能量币');

  if (blindGuessBlocked) {
    return (
      <div className="card" data-testid="blind-guess-modal">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#0f766e' }}>
          <AlertTriangle size={28} />
          <h2 style={{ margin: 0 }}>刚才点击太快啦，休息 5 秒看清题干再继续</h2>
        </div>
        <p style={{ marginTop: 12 }}>
          有几道题作答得特别快，先停下来放慢节奏，休息 5 秒看清题干关键词再继续吧。
        </p>
        <p style={{ color: 'var(--ink-sub)' }}>
          不用着急赶进度，稳稳读完每一道题，大脑更容易把知识点牢牢记住！
        </p>
        <div style={{ display: 'flex', gap: 12, marginTop: 18 }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setBlindGuessBlocked(false);
              setActiveQueue(queue);
              setIndex(0);
              setIsRetryRound(false);
              draftsRef.current = {};
              setDrafts({});
              reviewSummaryRef.current = null;
              setReviewSummary(null);
              setUnansweredWarn(null);
              firstRoundCommittedRef.current = false;
              firstRoundTelemetryRef.current = null;
              completeCalledRef.current = false;
              questionElapsedRef.current = {};
              sessionStartRef.current = Date.now();
              itemStartRef.current = performance.now();
              setOccIndex(0);
              setOccInput('');
              setShowSyllables(false);
              setHistRunning(false);
            }}
          >
            <RotateCcw size={18} /> 歇好啦，看清题干再练一次
          </button>
          <button type="button" className="btn btn-ghost" onClick={onExit}>
            {resolvedExitLabel}
          </button>
        </div>
      </div>
    );
  }

  if (reviewSummary) {
    return (
      <div data-testid="drill-runner">
        <div
          className="card"
          style={{
            padding: '12px 18px',
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: 40, padding: '6px 14px' }}
            onClick={onExit}
          >
            <ArrowLeft size={18} /> {resolvedExitLabel}
          </button>
          <div style={{ fontWeight: 700, color: 'var(--ink-sub)' }}>{blockTitle}</div>
        </div>

        <BatchReviewSheet
          title={isRetryRound ? `${blockTitle} · 错题再练复盘` : `${blockTitle} · 整套核对`}
          subtitle={
            isRetryRound
              ? '错题已再练 1 遍，对照清楚后就可以结算完成啦'
              : reviewSummary.wrongIds.length > 0
                ? '对照原题与解析看清卡点，可一键顺手把错题再做 1 遍，或直接完成结算'
                : '整套全对过关，已准备同步记忆曲线！'
          }
          summary={reviewSummary}
          isRetryRound={isRetryRound}
          knowledgeById={knowledgeById}
          onSpeakWord={speakWord}
          onUpdatePoetryWrongChars={handleUpdatePoetryWrongChars}
          onRetryWrong={
            !isRetryRound && reviewSummary.wrongIds.length > 0 ? handleRetryWrong : undefined
          }
          retryWrongCount={!isRetryRound ? reviewSummary.wrongIds.length : 0}
          onFinish={handleFinish}
          finishLabel={resolvedCompleteLabel}
        />
      </div>
    );
  }

  if (!currentQ) {
    return (
      <div className="card">
        <p>当前任务块暂无题目。</p>
        <button type="button" className="btn btn-primary" onClick={onExit}>
          {resolvedExitLabel}
        </button>
      </div>
    );
  }

  const progressPct =
    activeQueue.length > 0 ? Math.round((answeredCount / activeQueue.length) * 100) : 0;

  return (
    <div data-testid="drill-runner">
      <div className="card" style={{ padding: '14px 18px', marginBottom: 14 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: 40, padding: '6px 14px' }}
            onClick={onExit}
          >
            <ArrowLeft size={18} /> {resolvedExitLabel}
          </button>
          <div style={{ fontWeight: 800 }}>
            {blockTitle}
            {isRetryRound && (
              <span className="badge badge-due" style={{ marginLeft: 10 }}>
                错题再练（共 {activeQueue.length} 题）
              </span>
            )}
          </div>
          <div style={{ fontWeight: 700, color: 'var(--emerald)' }}>
            第 {index + 1} / {activeQueue.length} 题
          </div>
        </div>

        <div className="progress-track" style={{ marginTop: 10 }}>
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div
          className="batch-nav-strip"
          data-testid="batch-nav-strip"
          role="navigation"
          aria-label="题号导航"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}
        >
          {activeQueue.map((q, idx) => {
            const isCurrent = idx === index;
            const answered = isDraftAnswered(q, drafts[q.id]);
            return (
              <button
                key={q.id}
                type="button"
                className={`batch-nav-pill ${isCurrent ? 'is-current' : ''} ${
                  answered ? 'is-answered' : ''
                }`}
                data-testid={`batch-nav-pill-${idx}`}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`第 ${idx + 1} 题（${answered ? '已答' : '未答'}）`}
                onClick={() => switchToIndex(idx)}
              >
                <span>{idx + 1}</span>
                {answered && <CheckCircle2 size={12} />}
              </button>
            );
          })}
        </div>

        <div style={{ fontSize: '0.82em', color: 'var(--ink-muted)', marginTop: 8 }}>
          纸笔提醒：{paperTip}
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          <span className="badge badge-main">
            {currentQ.kind === 'history_hunt' ? '八上历史 · 45秒开卷寻宝' : currentQ.chapter}
          </span>
          {currentQ.section && currentQ.kind !== 'history_hunt' && (
            <span className="badge badge-section">{currentQ.section}</span>
          )}
          <span className="badge badge-bonus">
            {currentQ.kind === 'history_hunt' ? '按目录翻课本定位' : currentQ.tag}
          </span>
          {currentQ.level && currentQ.kind !== 'history_hunt' && (
            <span className={`badge badge-level-${currentQ.level.toLowerCase()}`}>
              {LEVEL_BADGE_LABELS[currentQ.level]}
            </span>
          )}
          <span style={{ fontSize: '0.8em', color: 'var(--ink-muted)', marginLeft: 'auto' }}>
            题号：{currentQ.id}
          </span>
        </div>

        {/* === 1. OCCLUSION DIAGRAM DRILL (DRAFT) === */}
        {currentQ.kind === 'occlusion' && (
          <OcclusionDraftView
            question={currentQ}
            occAnswers={currentDraft?.occAnswers ?? {}}
            occIndex={occIndex}
            occInput={occInput}
            showBubbles={showOccBubbles}
            inputRef={inputRef}
            onToggleBubbles={() => setShowOccBubbles((b) => !b)}
            onSelectHotspot={(i) => {
              setOccIndex(i);
              setOccInput('');
            }}
            onClearHotspot={(num, i) => handleOcclusionClearHotspot(currentQ, num, i)}
            onInputChange={setOccInput}
            onFillHotspot={(val) => handleOcclusionFillHotspot(currentQ, val)}
          />
        )}

        {/* === 2. CHOICE DRILL (MC / MULTI_MC / MATH_MC DRAFT) === */}
        {(currentQ.kind === 'mc' ||
          currentQ.kind === 'multi_mc' ||
          currentQ.kind === 'math_mc') && (
          <ChoiceDraftView
            question={currentQ}
            selectedOpts={currentDraft?.selectedOpts ?? []}
            onToggle={(letter) =>
              updateDraft(currentQ.id, (prev) => {
                const cur = prev.selectedOpts ?? [];
                if (currentQ.kind === 'multi_mc') {
                  return {
                    ...prev,
                    selectedOpts: cur.includes(letter)
                      ? cur.filter((x) => x !== letter)
                      : [...cur, letter],
                  };
                }
                return { ...prev, selectedOpts: [letter] };
              })
            }
          />
        )}

        {/* === 3. FILL DRILL (BIO/GEO/MATH FILL DRAFT) === */}
        {(currentQ.kind === 'fill' || currentQ.kind === 'math_fill') && (
          <FillDraftView
            question={currentQ}
            value={currentDraft?.textVal ?? ''}
            inputRef={inputRef}
            onChange={(val) =>
              updateDraft(currentQ.id, (prev) => ({
                ...prev,
                textVal: val,
              }))
            }
          />
        )}

        {/* === 4. CHINESE POETRY PAPER SELF-CHECK (DRAFT) === */}
        {currentQ.kind === 'poetry_self_check' && (
          <PoetrySelfCheckDraftView
            question={currentQ}
            ready={Boolean(currentDraft?.poetryReady)}
            onToggleReady={() =>
              updateDraft(currentQ.id, (prev) => ({
                ...prev,
                poetryReady: !prev.poetryReady,
              }))
            }
          />
        )}

        {/* === 5. ENGLISH BLUETOOTH KEYBOARD DICTATION (DRAFT) === */}
        {currentQ.kind === 'english_type' && (
          <EnglishTypingDraftView
            question={currentQ}
            value={currentDraft?.textVal ?? ''}
            showSyllables={showSyllables}
            inputRef={inputRef}
            onChange={(val) =>
              updateDraft(currentQ.id, (prev) => ({
                ...prev,
                textVal: val,
              }))
            }
            onSpeak={speakWord}
            onToggleSyllables={() => setShowSyllables((s) => !s)}
          />
        )}

        {/* === 6. HISTORY 45s OPEN-BOOK TREASURE HUNT (DRAFT) === */}
        {currentQ.kind === 'history_hunt' && (
          <HistoryHuntDraftView
            question={currentQ}
            running={histRunning}
            elapsedSec={currentDraft?.histElapsedSec ?? 0}
            pickedChoiceIdx={currentDraft?.histChoiceIdx}
            onStart={() => setHistRunning(true)}
            onStop={() => setHistRunning(false)}
            onPickChoice={(choiceIdx) => {
              setHistRunning(false);
              updateDraft(currentQ.id, (prev) => ({
                ...prev,
                histChoiceIdx: choiceIdx,
              }));
            }}
          />
        )}

        {unansweredWarn && (
          <div
            className="feedback-banner info"
            role="alert"
            data-testid="batch-unanswered-warn"
            style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <AlertTriangle size={18} />
            <span>{unansweredWarn}</span>
          </div>
        )}

        <div style={{ marginTop: 14 }}>
          <DwellLockBanner
            isLocked={dwell.isLocked}
            remainingSec={dwell.remainingSec}
            minSeconds={dwell.minSeconds}
            progressPct={dwell.progressPct}
            blockedNotice={dwell.blockedNotice}
            mode="quiz"
          />
        </div>

        <div
          className="batch-action-bar"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginTop: 10,
            paddingTop: 14,
            borderTop: '1.5px solid var(--border-soft)',
          }}
        >
          <button
            type="button"
            className="btn btn-ghost"
            data-testid="btn-prev-question"
            disabled={index === 0}
            onClick={() => switchToIndex(index - 1)}
          >
            <ArrowLeft size={16} /> 上一题
          </button>

          <span
            className="batch-progress-label"
            data-testid="batch-answered-count"
            style={{ fontWeight: 700, color: 'var(--ink-sub)' }}
          >
            已答 {answeredCount} / {activeQueue.length} 题
          </span>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="btn btn-ghost"
              data-testid="btn-next-draft"
              disabled={index + 1 >= activeQueue.length || dwell.isLocked}
              onClick={() => switchToIndex(index + 1)}
            >
              {dwell.isLocked && index + 1 < activeQueue.length
                ? `认真审题 (${dwell.remainingSec}s)`
                : '下一题'}{' '}
              <ChevronRight size={16} />
            </button>

            <button
              type="button"
              className="btn btn-primary"
              data-testid="btn-submit-batch"
              disabled={dwell.isLocked}
              onClick={handleSubmitBatch}
            >
              {dwell.isLocked ? `认真审题 (${dwell.remainingSec}s)` : '交卷对答案'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* --- Draft Sub-Views --- */

const OcclusionDraftView: React.FC<{
  question: OcclusionQuestion;
  occAnswers: Record<number, string>;
  occIndex: number;
  occInput: string;
  showBubbles: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onToggleBubbles: () => void;
  onSelectHotspot: (idx: number) => void;
  onClearHotspot: (hotspotNum: number, idx: number) => void;
  onInputChange: (v: string) => void;
  onFillHotspot: (val: string) => void;
}> = ({
  question,
  occAnswers,
  occIndex,
  occInput,
  showBubbles,
  inputRef,
  onToggleBubbles,
  onSelectHotspot,
  onClearHotspot,
  onInputChange,
  onFillHotspot,
}) => {
  const svgMarkup = OCCLUSION_SVGS[question.diagramId] ?? '';
  const activeHs = question.hotspots[occIndex];
  const allFilled = question.hotspots.every((h) => Boolean(occAnswers[h.num]?.trim()));

  const bubbles = useMemo(
    () =>
      deterministicShuffle(
        question.hotspots.map((hs) => ({ num: hs.num, label: hs.displayAnswer })),
        `${question.id}-bubbles`
      ),
    [question]
  );

  const usedBubbleNums = useMemo(() => {
    const counts = new Map<string, number>();
    for (const val of Object.values(occAnswers)) {
      const trimmed = val.trim();
      if (trimmed) {
        counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1);
      }
    }
    const used = new Set<number>();
    for (const b of bubbles) {
      const key = b.label.trim();
      const cnt = counts.get(key) ?? 0;
      if (cnt > 0) {
        used.add(b.num);
        counts.set(key, cnt - 1);
      }
    }
    return used;
  }, [bubbles, occAnswers]);

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 8,
        }}
      >
        <div className="prompt-box" style={{ margin: 0 }}>
          {question.prompt}
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          data-testid="btn-toggle-occ-bubbles"
          style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.84em' }}
          onClick={onToggleBubbles}
        >
          {showBubbles ? (
            <>
              <Keyboard size={15} /> 隐藏气泡纯手写
            </>
          ) : (
            <>
              <MousePointerClick size={15} /> 显示词库气泡
            </>
          )}
        </button>
      </div>

      <div className="occlusion-wrap">
        <div className="diagram-svg-holder" dangerouslySetInnerHTML={{ __html: svgMarkup }} />
        {question.hotspots.map((hs, i) => {
          const filledVal = occAnswers[hs.num]?.trim() ?? '';
          const isFilled = filledVal.length > 0;
          const isActive = i === occIndex && !isFilled;
          const circled = CIRCLED_NUMS[hs.num - 1] ?? `#${hs.num}`;
          return (
            <button
              key={hs.num}
              type="button"
              className={`hotspot-pill ${isFilled ? 'filled' : isActive ? 'active' : ''}`}
              style={{
                left: `${hs.xPct}%`,
                top: `${hs.yPct}%`,
                ...(isFilled
                  ? {
                      background: '#f0fdfa',
                      borderColor: '#0f766e',
                      color: '#0f766e',
                    }
                  : {}),
              }}
              onClick={() => {
                if (isFilled) {
                  onClearHotspot(hs.num, i);
                } else {
                  onSelectHotspot(i);
                }
              }}
              title={isFilled ? '点击清除并重填' : `填写标号 ${hs.num}`}
              aria-label={isFilled ? `标号 ${hs.num}（已填 ${filledVal}，点击清除重填）` : `标号 ${hs.num}`}
            >
              {isFilled ? `${circled} ${filledVal}` : circled}
            </button>
          );
        })}
      </div>

      {allFilled ? (
        <div className="feedback-banner info" data-testid="occ-all-filled" style={{ marginTop: 0 }}>
          <CheckCircle2 size={18} />
          <span>
            全部 {question.hotspots.length} 处热区已填好！点击图上任意已填标签可清除重填。
          </span>
        </div>
      ) : (
        activeHs && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 700, color: 'var(--emerald)' }}>
              当前填写 标号 {activeHs.num}
              {activeHs.hint ? `（提示：${activeHs.hint}）` : ''}
            </div>

            {showBubbles && (
              <div
                className="bubble-bank"
                data-testid="occ-bubble-bank"
                style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}
              >
                {bubbles.map((item) => {
                  const used = usedBubbleNums.has(item.num);
                  return (
                    <button
                      key={item.num}
                      type="button"
                      className={`bubble-chip btn ${used ? 'used' : ''}`}
                      disabled={used}
                      onClick={() => onFillHotspot(item.label)}
                      style={{
                        minHeight: 44,
                        padding: '6px 14px',
                        borderRadius: 999,
                        background: used ? '#e2e8f0' : '#ffffff',
                        borderColor: used ? '#cbd5e1' : '#0f766e',
                        color: used ? '#64748b' : '#0f766e',
                        opacity: used ? 0.55 : 1,
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <input
                ref={inputRef}
                type="text"
                className="text-input"
                value={occInput}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={`或输入标号 ${activeHs.num} 的规范专名后按 Enter`}
                onChange={(e) => onInputChange(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary"
                data-testid="btn-occ-fill-hotspot"
                disabled={!occInput.trim()}
                onClick={() => onFillHotspot(occInput)}
              >
                填入 [Enter]
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
};

const ChoiceDraftView: React.FC<{
  question: ChoiceQuestion;
  selectedOpts: string[];
  onToggle: (letter: string) => void;
}> = ({ question, selectedOpts, onToggle }) => (
  <div>
    <div className="prompt-box">
      <MathText text={question.prompt} />
    </div>
    {question.figUrl && <img src={question.figUrl} alt="题图" className="math-fig-img" />}
    <div className="option-list">
      {question.options.map((opt, idx) => {
        const letter = OPTION_LETTERS[idx];
        if (!letter) return null;
        const isSelected = selectedOpts.includes(letter);
        return (
          <button
            key={letter}
            type="button"
            className={`option-btn ${isSelected ? 'selected' : ''}`}
            onClick={() => onToggle(letter)}
          >
            <span className="kbd-cap">{idx + 1}</span>
            <span>
              <strong>{letter}．</strong>
              <MathText text={opt} />
            </span>
          </button>
        );
      })}
    </div>
    <div style={{ marginTop: 12, fontSize: '0.84em', color: 'var(--ink-muted)' }}>
      {question.kind === 'multi_mc'
        ? '多选题：可点选或按数字键 1–4 复选，交卷后统一核对'
        : '单选：点选或按数字键 1–4 选择，支持随时切换修改'}
    </div>
  </div>
);

const FillDraftView: React.FC<{
  question: FillQuestion;
  value: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (v: string) => void;
}> = ({ question, value, inputRef, onChange }) => (
  <div>
    <div className="prompt-box">
      <MathText text={question.prompt} />
    </div>
    {question.figUrl && <img src={question.figUrl} alt="题图" className="math-fig-img" />}
    <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
      <input
        ref={inputRef}
        type="text"
        className="text-input"
        value={value}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder={question.placeholder ?? '输入答案（可随时切题修改，最后统一交卷）'}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  </div>
);

const PoetrySelfCheckDraftView: React.FC<{
  question: PoetrySelfCheckQuestion;
  ready: boolean;
  onToggleReady: () => void;
}> = ({ question, ready, onToggleReady }) => (
  <div>
    <div style={{ fontSize: '0.9em', color: 'var(--ink-sub)', fontWeight: 700 }}>
      篇目：《{question.workTitle}》 · {question.author}
    </div>
    <div className="prompt-box">{question.prompt}</div>

    <div className="feedback-banner info">
      <div style={{ marginBottom: 10, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
        <AppIcon name="pencil" size={18} />
        <span>
          <strong>防输入法放水铁律</strong>：先在<strong>语文横线本</strong>
          上完整默写一遍（严禁靠键盘拼音提示！），写完后点击下方确认，交卷后将统一展开原诗并支持点选错字纠偏。
        </span>
      </div>
      <button
        type="button"
        className={`btn ${ready ? 'btn-ghost' : 'btn-primary'}`}
        data-testid="btn-poetry-ready"
        onClick={onToggleReady}
      >
        {ready ? (
          <>
            <CheckCircle2 size={18} /> 已确认在纸上写完（交卷后对照原诗）
          </>
        ) : (
          '我已在纸上写完'
        )}
      </button>
    </div>
  </div>
);

const EnglishTypingDraftView: React.FC<{
  question: EnglishTypeQuestion;
  value: string;
  showSyllables: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (v: string) => void;
  onSpeak: (w: string, rate?: number) => void;
  onToggleSyllables: () => void;
}> = ({ question, value, showSyllables, inputRef, onChange, onSpeak, onToggleSyllables }) => (
  <div>
    <div className="prompt-box">{question.chinese}</div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
      <button type="button" className="btn btn-primary" onClick={() => onSpeak(question.word)}>
        <Volume2 size={20} /> 播报读音 [Space]
      </button>
      <button type="button" className="btn btn-ghost" onClick={() => onSpeak(question.word, 0.6)}>
        慢速拼读 0.6×
      </button>
      <button type="button" className="btn btn-ghost" onClick={onToggleSyllables}>
        {showSyllables ? '隐藏音节结构提示' : '看音节数与音标提示'}
      </button>
    </div>

    {showSyllables && (
      <div className="feedback-banner info" style={{ marginBottom: 12 }}>
        音节与音标提示（不泄拼写）：
        <strong>
          {(() => {
            const ipaMatch = question.syllables.match(/\/[^/]+\//);
            const wordPart = question.syllables.replace(/\/[^/]+\//g, '').trim();
            const masked = wordPart.includes('→')
              ? `${wordPart.split('→')[0]?.trim() ?? ''} → ${'•'.repeat(question.word.length)}`
              : wordPart.replace(/[A-Za-z]/g, '•');
            return `${masked}${ipaMatch ? `  ${ipaMatch[0]}` : ''}（共 ${question.word.length} 个字母）`;
          })()}
        </strong>
      </div>
    )}

    <div style={{ display: 'flex', gap: 10 }}>
      <input
        ref={inputRef}
        type="text"
        className="text-input"
        value={value}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        inputMode="text"
        placeholder="用蓝牙键盘盲打英文单词（可切题修改，最后统一交卷）"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  </div>
);

const HistoryHuntDraftView: React.FC<{
  question: HistoryHuntQuestion;
  running: boolean;
  elapsedSec: number;
  pickedChoiceIdx?: number;
  onStart: () => void;
  onStop: () => void;
  onPickChoice: (idx: number) => void;
}> = ({ question, running, elapsedSec, pickedChoiceIdx, onStart, onStop, onPickChoice }) => {
  const trap = useMemo(() => buildDefaultHistoryTrap(question), [question]);
  const leftSec = Math.max(0, question.targetSeconds - elapsedSec);

  return (
    <div>
      <div className="prompt-box">{question.prompt}</div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '14px 18px',
          borderRadius: 12,
          background: leftSec <= 10 ? '#fee2e2' : '#eff6ff',
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Clock size={26} color={leftSec <= 10 ? '#dc2626' : '#1d4ed8'} />
          <div>
            <div style={{ fontSize: '1.2em', fontWeight: 800 }}>
              倒计时：{leftSec} 秒 {leftSec === 0 ? '（已超时，记得用目录提速！）' : ''}
            </div>
            <div style={{ fontSize: '0.84em', color: 'var(--ink-sub)' }}>
              已用时：{elapsedSec} 秒（目标 ≤ {question.targetSeconds} 秒）
            </div>
          </div>
        </div>

        {!running ? (
          <button
            type="button"
            className="btn btn-amber"
            data-testid="btn-hist-start"
            onClick={onStart}
          >
            {elapsedSec > 0
              ? '继续翻书计时'
              : `拿起八上历史课本，开始 ${question.targetSeconds} 秒寻宝！`}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            data-testid="btn-hist-stop"
            onClick={onStop}
          >
            我翻到啦！停表
          </button>
        )}
      </div>

      <div className="prompt-box" style={{ fontSize: '1em', marginBottom: 10 }}>
        {trap.prompt}
      </div>
      <div className="option-list">
        {trap.options.map((opt, idx) => {
          const isSelected = pickedChoiceIdx === idx;
          return (
            <button
              key={idx}
              type="button"
              className={`option-btn ${isSelected ? 'selected' : ''}`}
              data-testid={`hist-choice-${idx}`}
              onClick={() => onPickChoice(idx)}
            >
              <span className="kbd-cap">{idx + 1}</span>
              <span>{opt.text}</span>
            </button>
          );
        })}
      </div>
      <div style={{ marginTop: 10, fontSize: '0.84em', color: 'var(--ink-muted)' }}>
        选择 1 项核心史实核验（可按 1 / 2 快捷键），交卷后统一展开课本定位与防坑提示
      </div>
    </div>
  );
};
