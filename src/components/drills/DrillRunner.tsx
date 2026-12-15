import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Volume2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import type {
  BlockSessionResult,
  ChoiceQuestion,
  DrillQuestion,
  EnglishTypeQuestion,
  FillQuestion,
  HistoryHuntQuestion,
  KnowledgePoint,
  OcclusionQuestion,
  PoetrySelfCheckQuestion,
  StudyBlockId,
  SubjectKey,
} from '../../core/types';
import {
  diffEnglishWord,
  evaluatePoetrySelfCheck,
  gradeChoice,
  gradeFill,
  gradeOcclusionHotspot,
} from '../../core/gradingEngine';
import { computeBlockCoins, detectBlindGuess } from '../../core/rewardEngine';
import { OCCLUSION_SVGS } from '../../data/diagrams';
import { AppIcon } from '../AppIcon';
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
  knowledgeById?: Record<string, KnowledgePoint>;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const CIRCLED_NUMS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';

const LEVEL_BADGE_LABELS: Record<'L1' | 'L2' | 'L3', string> = {
  L1: 'L1 识记专名',
  L2: 'L2 识图辨析',
  L3: 'L3 情境综合',
};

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
}) => {
  const [activeQueue, setActiveQueue] = useState<DrillQuestion[]>(queue);
  const [index, setIndex] = useState(0);
  const [isRetryRound, setIsRetryRound] = useState(false);
  const [retryRoundEpoch, setRetryRoundEpoch] = useState(0);

  // Per-session telemetry
  const sessionStartRef = useRef<number>(Date.now());
  const itemStartRef = useRef<number>(performance.now());
  const [firstTryElapsed, setFirstTryElapsed] = useState<number[]>([]);
  const [firstTryCorrectFlags, setFirstTryCorrectFlags] = useState<boolean[]>([]);
  const [firstTryCorrectCount, setFirstTryCorrectCount] = useState(0);
  const [firstTryWrongIds, setFirstTryWrongIds] = useState<string[]>([]);
  const [retryIds, setRetryIds] = useState<string[]>([]);
  const [blindGuessBlocked, setBlindGuessBlocked] = useState(false);

  // Per-question UI states
  const [submitted, setSubmitted] = useState(false);
  const [lastPassed, setLastPassed] = useState(false);
  const [selectedOpts, setSelectedOpts] = useState<string[]>([]);
  const [textVal, setTextVal] = useState('');

  // Occlusion states
  const [occIndex, setOccIndex] = useState(0);
  const [occInput, setOccInput] = useState('');
  const [occStatus, setOccStatus] = useState<Record<number, 'pending' | 'solved' | 'missed'>>({});

  // Poetry self-check states
  const [poetryFlipped, setPoetryFlipped] = useState(false);
  const [poetryWrongChars, setPoetryWrongChars] = useState<string[]>([]);

  // English audio & syllable hint
  const [showSyllables, setShowSyllables] = useState(false);

  // History 45s countdown
  const [histRunning, setHistRunning] = useState(false);
  const [histLeftSec, setHistLeftSec] = useState(45);
  const [histRevealed, setHistRevealed] = useState(false);

  // Post-answer linked KnowledgePoint summary card toggle
  const [kpCardOpen, setKpCardOpen] = useState(false);

  const currentQ = activeQueue[index];
  const inputRef = useRef<HTMLInputElement | null>(null);

  const resetItemState = useCallback((q?: DrillQuestion) => {
    itemStartRef.current = performance.now();
    setSubmitted(false);
    setLastPassed(false);
    setSelectedOpts([]);
    setTextVal('');
    setOccIndex(0);
    setOccInput('');
    setOccStatus({});
    setPoetryFlipped(false);
    setPoetryWrongChars([]);
    setShowSyllables(false);
    setHistRunning(false);
    setHistLeftSec(q?.kind === 'history_hunt' ? q.targetSeconds : 45);
    setHistRevealed(false);
    setKpCardOpen(false);
  }, []);

  useEffect(() => {
    resetItemState(currentQ);
  }, [index, isRetryRound, retryRoundEpoch, currentQ, resetItemState]);

  useEffect(() => {
    if (!submitted && inputRef.current) {
      inputRef.current.focus();
    }
  }, [index, occIndex, submitted, isRetryRound]);

  // History countdown timer
  useEffect(() => {
    if (!histRunning || histRevealed) return;
    const timer = window.setInterval(() => {
      setHistLeftSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [histRunning, histRevealed]);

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

  // Auto-speak English word on question load
  useEffect(() => {
    if (currentQ?.kind === 'english_type') {
      speakWord(currentQ.word);
    }
  }, [currentQ, speakWord]);

  const recordResult = useCallback(
    (q: DrillQuestion, passed: boolean, wrongChars?: string[]) => {
      const elapsedMs = Math.max(0, Math.round(performance.now() - itemStartRef.current));
      setSubmitted(true);
      setLastPassed(passed);
      setKpCardOpen(!passed);

      if (!isRetryRound) {
        setFirstTryElapsed((prev) => [...prev, elapsedMs]);
        setFirstTryCorrectFlags((prev) => [...prev, passed]);
        if (passed) {
          setFirstTryCorrectCount((c) => c + 1);
        } else {
          setFirstTryWrongIds((prev) => (prev.includes(q.id) ? prev : [...prev, q.id]));
          setRetryIds((prev) => (prev.includes(q.id) ? prev : [...prev, q.id]));
        }
        onCardReviewed(q.id, q.subject, passed, wrongChars);
      } else if (!passed) {
        // Still wrong in retry round -> re-append to retry list!
        setRetryIds((prev) => (prev.includes(q.id) ? prev : [...prev, q.id]));
      }
    },
    [isRetryRound, onCardReviewed]
  );

  const handleSubmitCurrent = useCallback(() => {
    if (!currentQ || submitted) return;
    if (currentQ.kind === 'mc' || currentQ.kind === 'multi_mc' || currentQ.kind === 'math_mc') {
      if (selectedOpts.length === 0) return;
      const passed = gradeChoice(currentQ, selectedOpts);
      recordResult(currentQ, passed);
    } else if (currentQ.kind === 'fill' || currentQ.kind === 'math_fill') {
      if (!textVal.trim()) return;
      const passed = gradeFill(currentQ, textVal);
      recordResult(currentQ, passed);
    } else if (currentQ.kind === 'english_type') {
      if (!textVal.trim()) return;
      const diff = diffEnglishWord(currentQ.word, textVal);
      recordResult(currentQ, diff.isExact);
    }
  }, [currentQ, submitted, selectedOpts, textVal, recordResult]);

  const handleOcclusionSubmitHotspot = useCallback(
    (q: OcclusionQuestion) => {
      const hs = q.hotspots[occIndex];
      if (!hs || !occInput.trim() || submitted) return;
      const ok = gradeOcclusionHotspot(hs, occInput);
      const nextStatus: Record<number, 'pending' | 'solved' | 'missed'> = {
        ...occStatus,
        [hs.num]: ok ? 'solved' : 'missed',
      };
      setOccStatus(nextStatus);
      setOccInput('');

      const nextPendingIdx = q.hotspots.findIndex((h) => !nextStatus[h.num]);
      if (nextPendingIdx >= 0) {
        setOccIndex(nextPendingIdx);
      } else {
        const allSolved = q.hotspots.every((h) => nextStatus[h.num] === 'solved');
        recordResult(q, allSolved);
      }
    },
    [occIndex, occInput, occStatus, submitted, recordResult]
  );

  const handleNext = useCallback(() => {
    if (index + 1 < activeQueue.length) {
      setIndex((i) => i + 1);
      return;
    }

    // End of current round: check if there are pending retry mistakes
    if (retryIds.length > 0) {
      const nextRetryQueue = queue.filter((q) => retryIds.includes(q.id));
      setRetryIds([]);
      setIsRetryRound(true);
      setRetryRoundEpoch((ep) => ep + 1);
      setActiveQueue(nextRetryQueue);
      setIndex(0);
      resetItemState(nextRetryQueue[0]);
      return;
    }

    // Finished 100% of items + retry loop -> evaluate fast-tap pacing nudge
    const blindGuessTriggered =
      skipBlindGuess || (mode === 'practice' && queue.length <= 3)
        ? false
        : detectBlindGuess(
            firstTryElapsed,
            firstTryCorrectCount,
            queue.length,
            firstTryCorrectFlags
          );

    if (blindGuessTriggered) {
      setBlindGuessBlocked(true);
      return;
    }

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
    index,
    activeQueue.length,
    retryIds,
    queue,
    firstTryElapsed,
    firstTryCorrectFlags,
    firstTryCorrectCount,
    isT1ReviewBonus,
    blockId,
    dateKey,
    firstTryWrongIds,
    onComplete,
    resetItemState,
    skipBlindGuess,
    mode,
  ]);

  // Bluetooth keyboard shortcuts: 1-4 for options, Enter to submit/next, Space to replay English audio
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (blindGuessBlocked || !currentQ) return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = targetTag === 'INPUT' || targetTag === 'TEXTAREA';

      if (e.key === 'Enter') {
        if (submitted) {
          e.preventDefault();
          handleNext();
          return;
        }
        if (currentQ.kind === 'occlusion') {
          e.preventDefault();
          handleOcclusionSubmitHotspot(currentQ);
          return;
        }
        if (
          currentQ.kind === 'mc' ||
          currentQ.kind === 'multi_mc' ||
          currentQ.kind === 'math_mc' ||
          currentQ.kind === 'fill' ||
          currentQ.kind === 'math_fill' ||
          currentQ.kind === 'english_type'
        ) {
          e.preventDefault();
          handleSubmitCurrent();
          return;
        }
      }

      // All 245 English vocabulary items are single words with zero spaces -> Space reliably replays audio even when focused in input
      if (!submitted && currentQ.kind === 'english_type' && e.code === 'Space') {
        e.preventDefault();
        speakWord(currentQ.word);
        return;
      }

      if (!isTyping && !submitted) {
        if (
          (currentQ.kind === 'mc' ||
            currentQ.kind === 'multi_mc' ||
            currentQ.kind === 'math_mc') &&
          ['1', '2', '3', '4'].includes(e.key)
        ) {
          const letter = OPTION_LETTERS[Number(e.key) - 1]!;
          e.preventDefault();
          if (currentQ.kind === 'multi_mc') {
            setSelectedOpts((prev) =>
              prev.includes(letter) ? prev.filter((x) => x !== letter) : [...prev, letter]
            );
          } else {
            setSelectedOpts([letter]);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    blindGuessBlocked,
    currentQ,
    submitted,
    handleNext,
    handleOcclusionSubmitHotspot,
    handleSubmitCurrent,
    speakWord,
  ]);

  const englishDiff = useMemo(() => {
    if (currentQ?.kind === 'english_type' && submitted) {
      return diffEnglishWord(currentQ.word, textVal);
    }
    return null;
  }, [currentQ, submitted, textVal]);

  const resolvedExitLabel = exitLabel ?? (mode === 'practice' ? '返回知识点库' : '返回 6 小时板');
  const resolvedCompleteLabel =
    completeLabel ??
    (mode === 'practice' ? '完成专测并同步 FSRS [Enter]' : '完成本块结算能量币 [Enter]');

  if (blindGuessBlocked) {
    return (
      <div className="card" data-testid="blind-guess-modal">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#0f766e' }}>
          <AlertTriangle size={28} />
          <h2 style={{ margin: 0 }}>刚才点击太快啦，休息 5 秒看清题干再继续</h2>
        </div>
        <p style={{ marginTop: 12 }}>
          有几道题提交得特别快，先停下来放慢节奏，休息 5 秒看清题干关键词再继续吧。
        </p>
        <p style={{ color: 'var(--ink-sub)' }}>
          不用着急赶进度，稳稳读完每一道题，大脑更容易把知识点牢牢记住！
        </p>
        <div style={{ display: 'flex', gap: 12, marginTop: 18 }}>
          <button
            className="btn btn-primary"
            onClick={() => {
              setBlindGuessBlocked(false);
              setActiveQueue(queue);
              setIndex(0);
              setIsRetryRound(false);
              setFirstTryElapsed([]);
              setFirstTryCorrectFlags([]);
              setFirstTryCorrectCount(0);
              setFirstTryWrongIds([]);
              setRetryIds([]);
              sessionStartRef.current = Date.now();
              resetItemState(queue[0]);
            }}
          >
            <RotateCcw size={18} /> 歇好啦，看清题干再练一次
          </button>
          <button className="btn btn-ghost" onClick={onExit}>
            {resolvedExitLabel}
          </button>
        </div>
      </div>
    );
  }

  if (!currentQ) {
    return (
      <div className="card">
        <p>当前任务块暂无题目。</p>
        <button className="btn btn-primary" onClick={onExit}>
          {resolvedExitLabel}
        </button>
      </div>
    );
  }

  const progressPct = Math.round(((index + (submitted ? 1 : 0)) / activeQueue.length) * 100);
  const linkedKp =
    submitted && currentQ.subject !== 'math' && currentQ.kpId
      ? knowledgeById?.[currentQ.kpId]
      : undefined;

  return (
    <div data-testid="drill-runner">
      <div className="card" style={{ padding: '14px 18px', marginBottom: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <button className="btn btn-ghost" style={{ minHeight: 40, padding: '6px 14px' }} onClick={onExit}>
            <ArrowLeft size={18} /> {resolvedExitLabel}
          </button>
          <div style={{ fontWeight: 800 }}>
            {blockTitle}
            {isRetryRound && (
              <span className="badge badge-due" style={{ marginLeft: 10 }}>
                错题回炉中（全部重做对才算通关！）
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
        <div style={{ fontSize: '0.82em', color: 'var(--ink-muted)', marginTop: 8 }}>
          纸笔提醒：{paperTip}
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          <span className="badge badge-main">
            {currentQ.kind === 'history_hunt' && !histRevealed
              ? '八上历史 · 45秒开卷寻宝'
              : currentQ.chapter}
          </span>
          {currentQ.section && currentQ.kind !== 'history_hunt' && (
            <span className="badge badge-section">{currentQ.section}</span>
          )}
          <span className="badge badge-bonus">
            {currentQ.kind === 'history_hunt' && !histRevealed
              ? '按目录翻课本定位'
              : currentQ.tag}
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

        {/* === 1. OCCLUSION DIAGRAM DRILL === */}
        {currentQ.kind === 'occlusion' && (
          <OcclusionView
            question={currentQ}
            occIndex={occIndex}
            occInput={occInput}
            occStatus={occStatus}
            submitted={submitted}
            inputRef={inputRef}
            onSelectHotspot={setOccIndex}
            onInputChange={setOccInput}
            onSubmitHotspot={() => handleOcclusionSubmitHotspot(currentQ)}
          />
        )}

        {/* === 2. CHOICE DRILL (Bio/Geo/Chinese/Math MC & Multi-MC) === */}
        {(currentQ.kind === 'mc' || currentQ.kind === 'multi_mc' || currentQ.kind === 'math_mc') && (
          <ChoiceView
            question={currentQ}
            selectedOpts={selectedOpts}
            submitted={submitted}
            onToggle={(letter) => {
              if (submitted) return;
              if (currentQ.kind === 'multi_mc') {
                setSelectedOpts((prev) =>
                  prev.includes(letter) ? prev.filter((x) => x !== letter) : [...prev, letter]
                );
              } else {
                setSelectedOpts([letter]);
              }
            }}
            onSubmit={handleSubmitCurrent}
          />
        )}

        {/* === 3. FILL DRILL (Bio/Geo/Math Fill) === */}
        {(currentQ.kind === 'fill' || currentQ.kind === 'math_fill') && (
          <FillView
            question={currentQ}
            value={textVal}
            submitted={submitted}
            inputRef={inputRef}
            onChange={setTextVal}
            onSubmit={handleSubmitCurrent}
          />
        )}

        {/* === 4. CHINESE POETRY PAPER SELF-CHECK (CHINESEKEY01B) === */}
        {currentQ.kind === 'poetry_self_check' && (
          <PoetrySelfCheckView
            question={currentQ}
            flipped={poetryFlipped}
            wrongChars={poetryWrongChars}
            submitted={submitted}
            onFlip={() => setPoetryFlipped(true)}
            onToggleChar={(ch) =>
              setPoetryWrongChars((prev) =>
                prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
              )
            }
            onFinishSelfCheck={() => {
              const res = evaluatePoetrySelfCheck(poetryWrongChars);
              recordResult(currentQ, res.passed, res.wrongChars);
            }}
          />
        )}

        {/* === 5. ENGLISH BLUETOOTH KEYBOARD DICTATION === */}
        {currentQ.kind === 'english_type' && (
          <EnglishTypingView
            question={currentQ}
            value={textVal}
            submitted={submitted}
            showSyllables={showSyllables}
            diff={englishDiff}
            inputRef={inputRef}
            onChange={setTextVal}
            onSpeak={speakWord}
            onToggleSyllables={() => setShowSyllables((s) => !s)}
            onSubmit={handleSubmitCurrent}
          />
        )}

        {/* === 6. HISTORY 45s OPEN-BOOK TREASURE HUNT === */}
        {currentQ.kind === 'history_hunt' && (
          <HistoryHuntView
            question={currentQ}
            running={histRunning}
            leftSec={histLeftSec}
            revealed={histRevealed}
            submitted={submitted}
            onStart={() => setHistRunning(true)}
            onReveal={() => {
              setHistRunning(false);
              setHistRevealed(true);
            }}
            onJudge={(passed) => recordResult(currentQ, passed)}
          />
        )}

        {/* === FEEDBACK BANNER & NEXT ACTION === */}
        {submitted && (
          <div className={`feedback-banner ${lastPassed ? 'ok' : 'err'}`} data-testid="drill-feedback">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <CheckCircle2 size={20} />
              <span>
                {lastPassed
                  ? '答对过关！已记入 FSRS 记忆曲线。'
                  : '本题未一次通过，已自动加入本轮错题回炉与明日 T+1 复习！'}
              </span>
            </div>

            {currentQ.kind === 'math_mc' && !lastPassed && (
              <div>标准答案：<strong>{currentQ.answer}</strong>（白天不泄详答，保留草稿晚上 7 分钟核过程！）</div>
            )}
            {currentQ.kind === 'math_fill' && !lastPassed && (
              <div>
                标准结果：<strong><MathText text={currentQ.displayAnswer} /></strong>（保留草稿，晚上核对关键步骤！）
              </div>
            )}
            {currentQ.kind === 'fill' && !lastPassed && (
              <div>标准专名：<strong>{currentQ.displayAnswer}</strong>（请核对有无错别字！）</div>
            )}
            {(currentQ.kind === 'mc' || currentQ.kind === 'multi_mc') && !lastPassed && (
              <div>正确答案：<strong>{currentQ.answer}</strong></div>
            )}
            {currentQ.explanation && currentQ.subject !== 'math' && (
              <div style={{ marginTop: 6, fontWeight: 500 }}>解析：{currentQ.explanation}</div>
            )}
          </div>
        )}

        {linkedKp && (
          <div className="kp-inline-card" data-testid="drill-kp-card">
            <button
              type="button"
              className="kp-inline-toggle"
              onClick={() => setKpCardOpen((prev) => !prev)}
              aria-expanded={kpCardOpen}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <BookOpen size={17} color="#0f766e" style={{ flexShrink: 0 }} />
                <span>
                  关联知识点速记卡 · <strong>{linkedKp.id}</strong> {linkedKp.title}
                </span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.84em', color: 'var(--emerald)', flexShrink: 0 }}>
                {kpCardOpen ? '收起' : '展开速记'}
                {kpCardOpen ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
              </span>
            </button>

            {kpCardOpen && (
              <div className="kp-inline-body">
                <div className="kp-inline-mnemonic">
                  <strong>秒记口诀：</strong>
                  {linkedKp.mnemonic}
                </div>
                <div style={{ fontSize: '0.9em', color: 'var(--ink-sub)', marginTop: 6 }}>
                  <strong>白话理解：</strong>
                  {linkedKp.intuition}
                </div>
                {linkedKp.redGreenPairs.length > 0 && (
                  <div className="kp-inline-rg">
                    {linkedKp.redGreenPairs.slice(0, 2).map((rg, i) => (
                      <div key={i} className="kp-inline-rg-item">
                        <div>
                          <span className="kh-rg-tag err">红灯</span> {rg.wrong}
                        </div>
                        <div style={{ marginTop: 3 }}>
                          <span className="kh-rg-tag ok">绿灯</span> {rg.right}
                        </div>
                        <div className="kh-rg-why" style={{ marginTop: 3 }}>
                          点破：{rg.why}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {linkedKp.typoRedlines && linkedKp.typoRedlines.length > 0 && (
                  <div className="kh-typo-list" style={{ marginTop: 8 }}>
                    {linkedKp.typoRedlines.map((tr, i) => (
                      <div key={i} className="kh-typo-chip">
                        <span className="kh-typo-ok">正：{tr.correct}</span>
                        <span className="kh-typo-err">误：{tr.wrongExample}</span>
                        <span className="kh-typo-tip">{tr.tip}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {submitted && (
          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-primary" data-testid="btn-next-question" onClick={handleNext}>
              {index + 1 < activeQueue.length
                ? '下一题 [Enter]'
                : retryIds.length > 0
                  ? `进入错题回炉（剩 ${retryIds.length} 题） [Enter]`
                  : resolvedCompleteLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* --- Sub-Views --- */

const OcclusionView: React.FC<{
  question: OcclusionQuestion;
  occIndex: number;
  occInput: string;
  occStatus: Record<number, 'pending' | 'solved' | 'missed'>;
  submitted: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onSelectHotspot: (idx: number) => void;
  onInputChange: (v: string) => void;
  onSubmitHotspot: () => void;
}> = ({
  question,
  occIndex,
  occInput,
  occStatus,
  submitted,
  inputRef,
  onSelectHotspot,
  onInputChange,
  onSubmitHotspot,
}) => {
  const svgMarkup = OCCLUSION_SVGS[question.diagramId] ?? '';
  const activeHs = question.hotspots[occIndex];

  return (
    <div>
      <div className="prompt-box">{question.prompt}</div>
      <div className="occlusion-wrap">
        <div dangerouslySetInnerHTML={{ __html: svgMarkup }} />
        {question.hotspots.map((hs, i) => {
          const st = occStatus[hs.num] ?? 'pending';
          const cls =
            st === 'solved'
              ? 'solved'
              : st === 'missed'
                ? 'missed'
                : i === occIndex && !submitted
                  ? 'active'
                  : '';
          return (
            <button
              key={hs.num}
              type="button"
              className={`hotspot-pill ${cls}`}
              style={{ left: `${hs.xPct}%`, top: `${hs.yPct}%` }}
              onClick={() => !submitted && !occStatus[hs.num] && onSelectHotspot(i)}
              aria-label={`标号 ${hs.num}`}
            >
              {st === 'pending'
                ? CIRCLED_NUMS[hs.num - 1] ?? `#${hs.num}`
                : `${CIRCLED_NUMS[hs.num - 1] ?? `${hs.num}.`} ${hs.displayAnswer}`}
            </button>
          );
        })}
      </div>

      {!submitted && activeHs && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontWeight: 700, color: 'var(--emerald)' }}>
            当前填写 标号 {activeHs.num}
            {activeHs.hint ? `（提示：${activeHs.hint}）` : ''}
          </div>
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
              placeholder={`输入标号 ${activeHs.num} 的规范专名后按 Enter`}
              onChange={(e) => onInputChange(e.target.value)}
            />
            <button
              className="btn btn-primary"
              disabled={!occInput.trim()}
              onClick={onSubmitHotspot}
            >
              确认 [Enter]
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const ChoiceView: React.FC<{
  question: ChoiceQuestion;
  selectedOpts: string[];
  submitted: boolean;
  onToggle: (letter: string) => void;
  onSubmit: () => void;
}> = ({ question, selectedOpts, submitted, onToggle, onSubmit }) => {
  const correctSet = question.answer.toUpperCase().split('');
  return (
    <div>
      <div className="prompt-box">
        <MathText text={question.prompt} />
      </div>
      {question.figUrl && (
        <img src={question.figUrl} alt="题图" className="math-fig-img" />
      )}
      <div className="option-list">
        {question.options.map((opt, idx) => {
          const letter = OPTION_LETTERS[idx]!;
          const isSelected = selectedOpts.includes(letter);
          let stateCls = isSelected ? 'selected' : '';
          if (submitted) {
            if (correctSet.includes(letter)) stateCls = 'correct';
            else if (isSelected) stateCls = 'wrong';
          }
          return (
            <button
              key={letter}
              type="button"
              className={`option-btn ${stateCls}`}
              disabled={submitted}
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
      {!submitted && (
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.84em', color: 'var(--ink-muted)' }}>
            {question.kind === 'multi_mc' ? '多选题：可点选或按数字键 1–4 复选' : '键盘按 1–4 选答案，按 Enter 提交'}
          </span>
          <button
            className="btn btn-primary"
            data-testid="btn-submit-answer"
            disabled={selectedOpts.length === 0}
            onClick={onSubmit}
          >
            提交判分 [Enter]
          </button>
        </div>
      )}
    </div>
  );
};

const FillView: React.FC<{
  question: FillQuestion;
  value: string;
  submitted: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (v: string) => void;
  onSubmit: () => void;
}> = ({ question, value, submitted, inputRef, onChange, onSubmit }) => (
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
        disabled={submitted}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder={question.placeholder ?? '输入答案后按 Enter 提交'}
        onChange={(e) => onChange(e.target.value)}
      />
      {!submitted && (
        <button
          className="btn btn-primary"
          data-testid="btn-submit-answer"
          disabled={!value.trim()}
          onClick={onSubmit}
        >
          提交判分 [Enter]
        </button>
      )}
    </div>
  </div>
);

const PoetrySelfCheckView: React.FC<{
  question: PoetrySelfCheckQuestion;
  flipped: boolean;
  wrongChars: string[];
  submitted: boolean;
  onFlip: () => void;
  onToggleChar: (ch: string) => void;
  onFinishSelfCheck: () => void;
}> = ({ question, flipped, wrongChars, submitted, onFlip, onToggleChar, onFinishSelfCheck }) => {
  const alertMap = useMemo(
    () => new Map(question.radicalAlerts.map((a) => [a.char, a.note])),
    [question.radicalAlerts]
  );

  return (
    <div>
      <div style={{ fontSize: '0.9em', color: 'var(--ink-sub)', fontWeight: 700 }}>
        篇目：《{question.workTitle}》 · {question.author}
      </div>
      <div className="prompt-box">{question.prompt}</div>

      {!flipped ? (
        <div className="feedback-banner info">
          <div style={{ marginBottom: 10, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
            <AppIcon name="pencil" size={18} />
            <span>
              <strong>防输入法放水铁律</strong>：先在<strong>语文横线本</strong>
              上完整默写一遍（严禁靠键盘拼音提示！），写完再点下方按钮核对偏旁部首。
            </span>
          </div>
          <button className="btn btn-primary" data-testid="btn-poetry-flip" onClick={onFlip}>
            已在纸上写完，翻面放大核对偏旁
          </button>
        </div>
      ) : (
        <div>
          <div style={{ fontWeight: 700, color: 'var(--coral)', marginBottom: 6 }}>
            逐字对照你的横线本！凡写错偏旁或漏写的字，请直接点击该字标红（无错字直接点绿色通关）：
          </div>
          <div className="poetry-chars">
            {Array.from(question.targetSentence).map((ch, i) => {
              const isPunct = /[，。！？、；：“”（）]/.test(ch);
              if (isPunct) {
                return (
                  <span key={i} style={{ fontSize: 'var(--font-poetry)', alignSelf: 'center', color: '#64748b' }}>
                    {ch}
                  </span>
                );
              }
              const isAlert = alertMap.has(ch);
              const isWrong = wrongChars.includes(ch);
              return (
                <button
                  key={`${ch}-${i}`}
                  type="button"
                  disabled={submitted}
                  className={`poetry-char-btn ${isWrong ? 'marked-wrong' : isAlert ? 'alert' : ''}`}
                  onClick={() => onToggleChar(ch)}
                >
                  {ch}
                </button>
              );
            })}
          </div>

          <div style={{ background: '#fffbeb', border: '1.5px solid #fcd34d', borderRadius: 12, padding: '10px 14px', marginBottom: 14 }}>
            <strong>重点偏旁盯防：</strong>
            {question.radicalAlerts.map((a) => (
              <div key={a.char} style={{ marginTop: 4 }}>
                • <strong style={{ color: '#b45309', fontSize: '1.15em' }}>{a.char}</strong>：{a.note}
              </div>
            ))}
          </div>

          {!submitted && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <button
                className={`btn ${wrongChars.length === 0 ? 'btn-primary' : 'btn-danger'}`}
                data-testid="btn-poetry-confirm"
                onClick={onFinishSelfCheck}
              >
                {wrongChars.length === 0
                  ? '确认：纸上全字无误（零错字）'
                  : `登记 ${wrongChars.length} 个错字（${wrongChars.join('、')}）并安排抄写重默`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const EnglishTypingView: React.FC<{
  question: EnglishTypeQuestion;
  value: string;
  submitted: boolean;
  showSyllables: boolean;
  diff: { isExact: boolean; items: Array<{ char: string; status: string; expected?: string }> } | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (v: string) => void;
  onSpeak: (w: string, rate?: number) => void;
  onToggleSyllables: () => void;
  onSubmit: () => void;
}> = ({
  question,
  value,
  submitted,
  showSyllables,
  diff,
  inputRef,
  onChange,
  onSpeak,
  onToggleSyllables,
  onSubmit,
}) => (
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

    {showSyllables && !submitted && (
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
        disabled={submitted}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        inputMode="text"
        placeholder="用蓝牙键盘盲打英文单词后按 Enter"
        onChange={(e) => onChange(e.target.value)}
      />
      {!submitted && (
        <button
          className="btn btn-primary"
          data-testid="btn-submit-answer"
          disabled={!value.trim()}
          onClick={onSubmit}
        >
          判拼写 [Enter]
        </button>
      )}
    </div>

    {submitted && diff && (
      <div style={{ marginTop: 14 }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>
          正确拼写：<span style={{ color: '#0f766e', fontSize: '1.25em' }}>{question.word}</span>（{question.syllables}）
        </div>
        <div className="letter-diff" aria-label="逐字母拼写对比">
          {diff.items.map((it, idx) => (
            <span key={idx} className={`letter-chip ${it.status}`}>
              {it.status === 'missing'
                ? `漏:${it.expected}`
                : it.status === 'wrong' && it.expected
                  ? `${it.char}→${it.expected}`
                  : it.char}
            </span>
          ))}
        </div>
        <div style={{ fontSize: '0.9em', color: 'var(--ink-sub)' }}>记忆要点：{question.example}</div>
      </div>
    )}
  </div>
);

const HistoryHuntView: React.FC<{
  question: HistoryHuntQuestion;
  running: boolean;
  leftSec: number;
  revealed: boolean;
  submitted: boolean;
  onStart: () => void;
  onReveal: () => void;
  onJudge: (passed: boolean) => void;
}> = ({ question, running, leftSec, revealed, submitted, onStart, onReveal, onJudge }) => (
  <div>
    <div className="prompt-box">{question.prompt}</div>
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '14px 18px',
        borderRadius: 12,
        background: leftSec <= 10 ? '#fee2e2' : '#eff6ff',
        marginBottom: 14,
      }}
    >
      <Clock size={26} color={leftSec <= 10 ? '#dc2626' : '#1d4ed8'} />
      <div style={{ fontSize: '1.3em', fontWeight: 800 }}>
        倒计时：{leftSec} 秒 {leftSec === 0 ? '（超时，记得看目录单元名提速！）' : ''}
      </div>
    </div>

    {!running && !revealed && (
      <button className="btn btn-primary" onClick={onStart}>
        拿起八上历史课本，开始 45 秒寻宝！
      </button>
    )}

    {running && !revealed && (
      <button className="btn btn-amber" onClick={onReveal}>
        我翻到啦！停表核对课本定位
      </button>
    )}

    {revealed && (
      <div>
        <div className="feedback-banner info">
          <div><strong>目录定位：</strong>{question.unitLesson}（{question.yearOrPeriod}）</div>
          <div style={{ marginTop: 6 }}><strong>核心考点：</strong>{question.keyFact}</div>
          <div style={{ marginTop: 6, color: '#b45309' }}><strong>必防扣分坑：</strong>{question.trapNote}</div>
        </div>
        {!submitted && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 14 }}>
            <button className="btn btn-primary" onClick={() => onJudge(true)}>
              45 秒内准确翻到并核对一致
            </button>
            <button className="btn btn-danger" onClick={() => onJudge(false)}>
              超时或翻错页（记入明日再练）
            </button>
          </div>
        )}
      </div>
    )}
  </div>
);
