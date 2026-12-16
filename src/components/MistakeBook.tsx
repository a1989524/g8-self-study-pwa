import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  EyeOff,
  History,
  Layers,
  Lock,
  Pin,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Unlock,
  Volume2,
  Zap,
} from 'lucide-react';
import type {
  AppStateV1,
  ChoiceQuestion,
  DrillQuestion,
  EnglishTypeQuestion,
  FillQuestion,
  HistoryHuntQuestion,
  MathFormulaTip,
  MistakeRecord,
  OcclusionQuestion,
  PoetrySelfCheckQuestion,
  QuestSubjectTab,
  SubjectKey,
  WrongChoiceSnapshot,
} from '../core/types';
import {
  formatCorrectAnswerText,
  formatStudentWrongChoice,
  getEffectiveMistakeList,
} from '../core/mistakeBook';
import { playTap } from '../core/soundEngine';
import { KNOWLEDGE_BY_ID, QUESTION_BY_ID } from '../data/catalog';
import { OCCLUSION_SVGS } from '../data/diagrams';
import type { AppIconName } from '../data/iconManifest';
import { ALL_LEVEL_NODES, LEVEL_BY_ID } from '../data/levelMap';
import { MATH_FORMULA_TIPS, getMathTipForQuestions } from '../data/microLessonsExtra';
import { AppIcon } from './AppIcon';
import { MathText } from './MathText';
import { MistakePrintSheet, type MistakePrintItem } from './MistakePrintSheet';
import { ParentGate } from './ParentGate';

export interface MistakeBookProps {
  state: AppStateV1;
  initialLevelId?: string | null;
  initialSubject?: QuestSubjectTab | 'all';
  onClearLevelFilter?: () => void;
  onResolveMistake: (questionId: string) => void;
  onToggleMathHelp: (questionId: string) => void;
  onStartRevenge: (
    subject: QuestSubjectTab,
    questionIds: string[],
    opts?: { practiceOnly?: boolean }
  ) => void;
  onBackToMap?: () => void;
  onResetPinToDefault?: () => void;
}

type StatusFilter = 'active' | 'resolved' | 'all';

const MATH_UNLOCK_DURATION_MS = 15 * 60_000;
const MAX_REVENGE_BATCH = 6;
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const CIRCLED_NUMS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';

const SUBJECT_META: ReadonlyArray<{
  key: QuestSubjectTab;
  icon: AppIconName;
  label: string;
  accent: string;
}> = [
  { key: 'bio', icon: 'subj-bio', label: '生物', accent: '#0F766E' },
  { key: 'geo', icon: 'subj-geo', label: '地理', accent: '#0284C7' },
  { key: 'history', icon: 'subj-history', label: '历史', accent: '#9A3412' },
  { key: 'physics', icon: 'subj-physics', label: '物理', accent: '#1E40AF' },
  { key: 'english', icon: 'subj-english', label: '英语', accent: '#7C3AED' },
  { key: 'chinese', icon: 'subj-chinese', label: '语文', accent: '#D97706' },
  { key: 'math', icon: 'subj-math', label: '数学', accent: '#1D4ED8' },
];

const SUBJECT_META_MAP: Record<SubjectKey, (typeof SUBJECT_META)[number]> = {
  bio: SUBJECT_META[0]!,
  geo: SUBJECT_META[1]!,
  history: SUBJECT_META[2]!,
  physics: SUBJECT_META[3]!,
  english: SUBJECT_META[4]!,
  chinese: SUBJECT_META[5]!,
  math: SUBJECT_META[6]!,
};

/** Deterministic lookup from questionId -> primary standard LevelNode id for legacy compatibility. */
const QUESTION_TO_LEVEL_ID: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const node of ALL_LEVEL_NODES) {
    for (const qId of node.questionIds) {
      if (!map[qId]) {
        map[qId] = node.id;
      }
    }
  }
  return map;
})();

function getQuestionCodeBadge(q: DrillQuestion): string {
  if ((q.kind === 'math_mc' || q.kind === 'math_fill') && q.paperCode && q.qNo !== undefined) {
    return `${q.paperCode} · Q${q.qNo}`;
  }
  return q.id;
}

function formatShortDateTime(iso: string | undefined): string {
  if (!iso) return '时间未知';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${m}-${d} ${hh}:${mm}`;
}

function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function matchSingleMathTip(q: DrillQuestion): MathFormulaTip {
  const tagLower = q.tag.toLowerCase();
  let bestTip: MathFormulaTip | undefined;
  let bestScore = 0;

  for (const tip of MATH_FORMULA_TIPS) {
    let score = 0;
    for (const kw of tip.matchTags) {
      if (tagLower.includes(kw.toLowerCase())) {
        score += 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestTip = tip;
    }
  }
  if (bestTip) return bestTip;

  const promptLower = q.prompt.toLowerCase();
  for (const tip of MATH_FORMULA_TIPS) {
    let score = 0;
    for (const kw of tip.matchTags) {
      if (promptLower.includes(kw.toLowerCase())) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestTip = tip;
    }
  }
  return bestTip ?? getMathTipForQuestions([q])[0] ?? MATH_FORMULA_TIPS[0]!;
}

function speakWord(word: string, rate: number): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(word);
    utter.lang = 'en-US';
    utter.rate = Math.max(0.6, Math.min(1.2, rate || 0.85));
    window.speechSynthesis.speak(utter);
  } catch (err) {
    console.debug('Speech synthesis unavailable:', err);
  }
}

const MISTAKE_BOOK_STYLES = `
.mistake-book-shell {
  max-width: 960px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.mistake-book-header-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 0;
  background: linear-gradient(135deg, #fffdf9 0%, #f0fdfa 100%);
  border-color: #99f6e4;
}

.mistake-book-level-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 0;
  background: linear-gradient(135deg, #fffbeb 0%, #fff7ed 100%);
  border: 2px solid #f59e0b;
}

.mistake-book-header-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.mistake-book-title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.mistake-book-title {
  margin: 0;
  font-size: 1.24em;
  font-weight: 900;
  color: var(--ink-main, #1e293b);
  line-height: 1.3;
}

.mistake-book-subtitle {
  margin: 3px 0 0;
  font-size: 0.88em;
  color: var(--ink-sub, #475569);
}

.mistake-book-summary-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.mistake-summary-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 0.84em;
  font-weight: 800;
  border: 1.5px solid var(--border-soft, #e3ddd0);
  background: #ffffff;
  color: var(--ink-sub, #475569);
}

.mistake-summary-pill.active-pill {
  background: #fef2f2;
  border-color: #fca5a5;
  color: #b91c1c;
}

.mistake-summary-pill.resolved-pill {
  background: #f0fdf4;
  border-color: #86efac;
  color: #166534;
}

.mistake-summary-pill.math-pill {
  background: #fff7ed;
  border-color: #fdba74;
  color: #c2410c;
}

.mistake-math-showcase {
  margin-bottom: 0;
  border: 2px solid #fca5a5;
  background: linear-gradient(135deg, #fff5f5 0%, #fffbeb 100%);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mistake-math-showcase-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.mistake-math-showcase-title {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.08em;
  font-weight: 900;
  color: #991b1b;
}

.mistake-math-showcase-sub {
  margin: 4px 0 0;
  font-size: 0.88em;
  color: #7f1d1d;
  line-height: 1.45;
}

.mistake-math-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.mistake-math-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1.5px solid #fca5a5;
  background: #ffffff;
  color: #991b1b;
  font-size: 0.84em;
  font-weight: 800;
  cursor: pointer;
  transition: transform 0.08s ease, background 0.14s ease;
}

.mistake-math-chip:hover {
  background: #fee2e2;
}

.mistake-math-chip.is-pinned {
  background: #fef2f2;
  border-color: #dc2626;
}

.mistake-math-unlock-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 14px;
  border: 1.5px solid #fcd34d;
  background: #fffbeb;
  color: #92400e;
}

.mistake-math-unlock-bar.is-unlocked {
  border-color: #34d399;
  background: #ecfdf5;
  color: #065f46;
}

.mistake-unlock-countdown {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.9em;
  font-weight: 800;
}

.mistake-toolbar-card {
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 18px;
}

.mistake-subject-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.mistake-subj-pill {
  min-height: 42px;
  padding: 7px 13px;
  border-radius: 999px;
  border: 1.5px solid var(--border-soft, #e3ddd0);
  background: #ffffff;
  color: var(--ink-sub, #475569);
  font-size: 0.88em;
  font-weight: 800;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background 0.14s ease, border-color 0.14s ease;
}

.mistake-subj-pill:hover {
  background: var(--bg-soft, #f2ede2);
}

.mistake-subj-pill.is-active {
  background: var(--pill-accent, #0f766e);
  border-color: var(--pill-accent, #0f766e);
  color: #ffffff;
}

.mistake-subj-dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  background: #dc2626;
  color: #ffffff;
  font-size: 0.78em;
  font-weight: 900;
}

.mistake-subj-pill.is-active .mistake-subj-dot {
  background: rgba(255, 255, 255, 0.25);
  color: #ffffff;
}

.mistake-toolbar-bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--border-soft, #e3ddd0);
}

.mistake-status-group {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mistake-status-btn {
  min-height: 40px;
  padding: 6px 14px;
  border-radius: 10px;
  border: 1.5px solid var(--border-soft, #e3ddd0);
  background: #ffffff;
  color: var(--ink-sub, #475569);
  font-size: 0.88em;
  font-weight: 800;
  cursor: pointer;
}

.mistake-status-btn.is-active {
  background: var(--emerald, #0f766e);
  border-color: var(--emerald, #0f766e);
  color: #ffffff;
}

.mistake-toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.mistake-toolbar-actions .btn,
.mistake-toolbar-actions .quest-btn-3d {
  min-height: 44px;
  padding: 8px 15px;
  font-size: 0.9em;
}

.mistake-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.mistake-card {
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border-width: 1.5px;
}

.mistake-card.is-active {
  border-color: #fca5a5;
}

.mistake-card.is-pinned {
  border-color: #ef4444;
  box-shadow: 0 6px 20px rgba(220, 38, 38, 0.08);
}

.mistake-card.is-resolved {
  border-color: #86efac;
  background: #fcfffd;
}

.mistake-card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--border-soft, #e3ddd0);
}

.mistake-card-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.mistake-code-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 8px;
  background: #1e293b;
  color: #ffffff;
  font-size: 0.8em;
  font-weight: 800;
}

.mistake-subj-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--bg-soft, #f2ede2);
  color: var(--ink-main, #1e293b);
  font-size: 0.8em;
  font-weight: 800;
}

.mistake-level-chip {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #475569;
  font-size: 0.78em;
  font-weight: 700;
}

.mistake-card-head-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.mistake-wrong-box {
  padding: 12px 14px;
  border-radius: 12px;
  background: #fef2f2;
  border: 2px solid #fca5a5;
  border-left: 5px solid #dc2626;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mistake-wrong-box-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 0.86em;
  font-weight: 800;
  color: #991b1b;
}

.mistake-wrong-box-text {
  font-size: 0.98em;
  font-weight: 800;
  color: #7f1d1d;
  word-break: break-word;
}

.mistake-history-details {
  border: 1px dashed #fca5a5;
  border-radius: 10px;
  background: #fffafa;
  overflow: hidden;
}

.mistake-history-details summary {
  padding: 8px 12px;
  font-size: 0.86em;
  font-weight: 800;
  color: #991b1b;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
}

.mistake-history-list {
  padding: 8px 12px 10px;
  border-top: 1px dashed #fecaca;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.86em;
  color: #7f1d1d;
}

.mistake-history-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 10px;
}

.mistake-answer-box {
  padding: 12px 14px;
  border-radius: 12px;
  background: #f0fdf4;
  border: 1.5px solid #86efac;
  border-left: 5px solid #16a34a;
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #14532d;
  font-size: 0.94em;
  word-break: break-word;
}

.mistake-math-locked-box {
  padding: 13px 15px;
  border-radius: 12px;
  background: #fffbeb;
  border: 1.5px solid #fcd34d;
  border-left: 5px solid #d97706;
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: #78350f;
  font-size: 0.92em;
  line-height: 1.55;
}

.mistake-math-locked-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 8px;
  border-top: 1px dashed #fde68a;
  font-size: 0.88em;
}

.mistake-math-script-card {
  padding: 14px 16px;
  border-radius: 12px;
  background: linear-gradient(135deg, #f0fdfa 0%, #eff6ff 100%);
  border: 1.5px solid #5eead4;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 0.92em;
  color: var(--ink-main, #1e293b);
  line-height: 1.58;
}

.mistake-math-script-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 1em;
  font-weight: 900;
  color: #0f766e;
}

.mistake-math-script-step {
  padding: 8px 11px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid #cbd5e1;
}

.mistake-card-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--border-soft, #e3ddd0);
}

.mistake-card-actions .btn,
.mistake-card-actions .quest-btn-3d {
  min-height: 44px;
  padding: 8px 16px;
  font-size: 0.9em;
}

.mistake-empty-card {
  text-align: center;
  padding: 32px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.mistake-empty-title {
  margin: 0;
  font-size: 1.1em;
  font-weight: 900;
  color: var(--ink-main, #1e293b);
}

.mistake-empty-desc {
  margin: 0;
  max-width: 520px;
  font-size: 0.92em;
  color: var(--ink-sub, #475569);
}

@media (max-width: 680px) {
  .mistake-book-header-card,
  .mistake-book-level-banner,
  .mistake-math-showcase,
  .mistake-toolbar-card,
  .mistake-card {
    padding: 14px;
  }

  .mistake-toolbar-actions {
    width: 100%;
  }

  .mistake-toolbar-actions .btn,
  .mistake-toolbar-actions .quest-btn-3d {
    flex: 1 1 160px;
  }

  .mistake-card-actions {
    justify-content: stretch;
  }

  .mistake-card-actions .btn,
  .mistake-card-actions .quest-btn-3d {
    flex: 1 1 150px;
  }
}
`;

export const MistakeBook: React.FC<MistakeBookProps> = ({
  state,
  initialLevelId = null,
  initialSubject = 'all',
  onClearLevelFilter,
  onResolveMistake,
  onToggleMathHelp,
  onStartRevenge,
  onBackToMap,
  onResetPinToDefault,
}) => {
  const soundEnabled = state.settings.soundEnabled;

  const [localLevelId, setLocalLevelId] = useState<string | null>(initialLevelId ?? null);
  const [subjectFilter, setSubjectFilter] = useState<QuestSubjectTab | 'all'>(initialSubject);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');

  // STRICT EPHEMERAL MEMORY-ONLY MATH UNLOCK (NEVER persisted to localStorage / AppStateV1)
  const [mathUnlockExpiresAt, setMathUnlockExpiresAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [showParentGate, setShowParentGate] = useState(false);
  const [parentGateCancelCount, setParentGateCancelCount] = useState(0);
  const [showPrintSheet, setShowPrintSheet] = useState(false);
  const [pinNotice, setPinNotice] = useState<string | null>(null);

  useEffect(() => {
    setLocalLevelId(initialLevelId ?? null);
  }, [initialLevelId]);

  useEffect(() => {
    setSubjectFilter(initialSubject);
  }, [initialSubject]);

  // Countdown tick & auto-relock on timeout (cleans up automatically on unmount / tab switch)
  useEffect(() => {
    if (mathUnlockExpiresAt === null) return;
    setNowMs(Date.now());
    const timerId = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= mathUnlockExpiresAt) {
        setMathUnlockExpiresAt(null);
      }
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [mathUnlockExpiresAt]);

  const mathUnlocked = mathUnlockExpiresAt !== null && nowMs < mathUnlockExpiresAt;
  const remainingUnlockMs = mathUnlocked ? Math.max(0, mathUnlockExpiresAt - nowMs) : 0;

  const mathHelpSet = useMemo(() => new Set(state.mathHelpIds ?? []), [state.mathHelpIds]);

  const allEffectiveRecords = useMemo(
    () => getEffectiveMistakeList(state, QUESTION_TO_LEVEL_ID),
    [state]
  );

  // Pair records with existing questions in catalog (skip orphaned IDs safely)
  const resolvedEntries = useMemo(() => {
    const out: Array<{
      record: MistakeRecord;
      question: DrillQuestion;
      levelId?: string;
      levelTitle?: string;
    }> = [];
    for (const record of allEffectiveRecords) {
      const question = QUESTION_BY_ID[record.questionId];
      if (!question) continue;
      const lvlId = record.levelId ?? QUESTION_TO_LEVEL_ID[record.questionId];
      const lvlNode = lvlId ? LEVEL_BY_ID[lvlId] : undefined;
      out.push({
        record,
        question,
        levelId: lvlId,
        levelTitle: lvlNode?.title,
      });
    }
    return out;
  }, [allEffectiveRecords]);

  const activeLevelNode = localLevelId ? LEVEL_BY_ID[localLevelId] : undefined;
  const activeLevelQuestionSet = useMemo(
    () => (activeLevelNode ? new Set(activeLevelNode.questionIds) : null),
    [activeLevelNode]
  );

  // Entries scoped by level (when in single-level review mode) or global
  const levelScopedEntries = useMemo(() => {
    if (!localLevelId) return resolvedEntries;
    return resolvedEntries.filter(
      (entry) =>
        entry.record.levelId === localLevelId ||
        Boolean(activeLevelQuestionSet?.has(entry.record.questionId))
    );
  }, [resolvedEntries, localLevelId, activeLevelQuestionSet]);

  // Active mistake counts per subject (global)
  const activeCountBySubject = useMemo(() => {
    const counts: Record<QuestSubjectTab, number> = {
      bio: 0,
      geo: 0,
      history: 0,
      physics: 0,
      english: 0,
      chinese: 0,
      math: 0,
    };
    for (const entry of resolvedEntries) {
      if (entry.record.status === 'active') {
        counts[entry.record.subject] += 1;
      }
    }
    return counts;
  }, [resolvedEntries]);

  const totalActiveCount = useMemo(
    () => levelScopedEntries.filter((e) => e.record.status === 'active').length,
    [levelScopedEntries]
  );
  const totalResolvedCount = useMemo(
    () => levelScopedEntries.filter((e) => e.record.status === 'resolved').length,
    [levelScopedEntries]
  );

  // Pinned Math Red-Flag Evening Showcase records (global mode only)
  const mathShowcaseEntries = useMemo(() => {
    if (localLevelId) return [];
    const mathItems = resolvedEntries.filter(
      (e) =>
        e.question.subject === 'math' &&
        (mathHelpSet.has(e.record.questionId) || e.record.status === 'active')
    );
    mathItems.sort((a, b) => {
      const aPin = mathHelpSet.has(a.record.questionId) ? 1 : 0;
      const bPin = mathHelpSet.has(b.record.questionId) ? 1 : 0;
      if (bPin !== aPin) return bPin - aPin;
      return b.record.lastWrongAt.localeCompare(a.record.lastWrongAt);
    });
    return mathItems;
  }, [resolvedEntries, localLevelId, mathHelpSet]);

  const pinnedMathCount = useMemo(
    () => mathShowcaseEntries.filter((e) => mathHelpSet.has(e.record.questionId)).length,
    [mathShowcaseEntries, mathHelpSet]
  );

  // Entries after subject filter (in global mode)
  const subjectScopedEntries = useMemo(() => {
    if (localLevelId || subjectFilter === 'all') return levelScopedEntries;
    return levelScopedEntries.filter((e) => e.record.subject === subjectFilter);
  }, [levelScopedEntries, localLevelId, subjectFilter]);

  const scopedActiveCount = useMemo(
    () => subjectScopedEntries.filter((e) => e.record.status === 'active').length,
    [subjectScopedEntries]
  );
  const scopedResolvedCount = useMemo(
    () => subjectScopedEntries.filter((e) => e.record.status === 'resolved').length,
    [subjectScopedEntries]
  );

  // Final visible entries after status filter
  const visibleEntries = useMemo(() => {
    if (statusFilter === 'all') return subjectScopedEntries;
    return subjectScopedEntries.filter((e) => e.record.status === statusFilter);
  }, [subjectScopedEntries, statusFilter]);

  const visibleHasMath = useMemo(
    () => visibleEntries.some((e) => e.question.subject === 'math'),
    [visibleEntries]
  );
  const showMathShowcase = !localLevelId && mathShowcaseEntries.length > 0;

  // Compute same-subject revenge batch (up to 6 active questions)
  const revengeBatch = useMemo<{
    subject: QuestSubjectTab;
    questionIds: string[];
    multiSubjectInScope: boolean;
  } | null>(() => {
    const activePool = subjectScopedEntries.filter((e) => e.record.status === 'active');
    if (activePool.length === 0) return null;

    if (localLevelId && activeLevelNode) {
      return {
        subject: activeLevelNode.subject,
        questionIds: activePool.slice(0, MAX_REVENGE_BATCH).map((e) => e.record.questionId),
        multiSubjectInScope: false,
      };
    }

    if (subjectFilter !== 'all') {
      return {
        subject: subjectFilter,
        questionIds: activePool.slice(0, MAX_REVENGE_BATCH).map((e) => e.record.questionId),
        multiSubjectInScope: false,
      };
    }

    const bySubj = new Map<QuestSubjectTab, string[]>();
    const order: QuestSubjectTab[] = [];
    for (const entry of activePool) {
      const subj = entry.record.subject;
      if (!bySubj.has(subj)) {
        bySubj.set(subj, []);
        order.push(subj);
      }
      bySubj.get(subj)!.push(entry.record.questionId);
    }

    let bestSubj = order[0]!;
    let bestIds = bySubj.get(bestSubj)!;
    for (const subj of order) {
      const ids = bySubj.get(subj)!;
      if (ids.length > bestIds.length) {
        bestSubj = subj;
        bestIds = ids;
      }
    }

    return {
      subject: bestSubj,
      questionIds: bestIds.slice(0, MAX_REVENGE_BATCH),
      multiSubjectInScope: order.length > 1,
    };
  }, [subjectScopedEntries, localLevelId, activeLevelNode, subjectFilter]);

  const printItems: MistakePrintItem[] = useMemo(
    () =>
      visibleEntries.map((e) => ({
        record: e.record,
        question: e.question,
        levelTitle: e.levelTitle,
      })),
    [visibleEntries]
  );

  const printScopeLabel = useMemo(() => {
    const statusText =
      statusFilter === 'active' ? '待攻克' : statusFilter === 'resolved' ? '已清零' : '全部状态';
    if (localLevelId) {
      return `本关回顾：${activeLevelNode?.title ?? localLevelId}（${statusText}）`;
    }
    const subjText =
      subjectFilter === 'all' ? '全学科' : `八上${SUBJECT_META_MAP[subjectFilter].label}`;
    return `${subjText}错题（${statusText}）`;
  }, [localLevelId, activeLevelNode, subjectFilter, statusFilter]);

  const handleOpenParentGate = useCallback(() => {
    playTap(soundEnabled);
    setPinNotice(null);
    setShowParentGate(true);
  }, [soundEnabled]);

  const handleMathUnlockSuccess = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setMathUnlockExpiresAt(now + MATH_UNLOCK_DURATION_MS);
    setShowParentGate(false);
    setPinNotice(null);
  }, []);

  const handleRelockMath = useCallback(() => {
    playTap(soundEnabled);
    setMathUnlockExpiresAt(null);
  }, [soundEnabled]);

  const handleResetPinFallback = useCallback(() => {
    if (onResetPinToDefault) {
      onResetPinToDefault();
    } else {
      setPinNotice('如需永久重置家长密码，请通过顶栏「家长中心」执行密码重置。');
    }
  }, [onResetPinToDefault]);

  const handleClearLevelMode = () => {
    playTap(soundEnabled);
    setLocalLevelId(null);
    setSubjectFilter('all');
    onClearLevelFilter?.();
  };

  const handleJumpToMathCard = (questionId: string) => {
    playTap(soundEnabled);
    setSubjectFilter('math');
    const targetEntry = resolvedEntries.find((e) => e.record.questionId === questionId);
    if (targetEntry && statusFilter === 'active' && targetEntry.record.status !== 'active') {
      setStatusFilter('all');
    } else if (statusFilter === 'resolved') {
      setStatusFilter('all');
    }
    window.setTimeout(() => {
      const el = document.getElementById(`mistake-card-anchor-${questionId}`);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  const handleResolveCard = (questionId: string) => {
    playTap(soundEnabled);
    // Remove red pin BEFORE resolving so behavior is idempotent whether or not parent also strips mathHelpIds
    if (mathHelpSet.has(questionId)) {
      onToggleMathHelp(questionId);
    }
    onResolveMistake(questionId);
  };

  const renderQuestionContent = (q: DrillQuestion, lastWrong: WrongChoiceSnapshot) => {
    const isMath = q.subject === 'math';
    const showMathAnswer = isMath && mathUnlocked;

    // 1. CHOICE (MC / MULTI_MC / MATH_MC)
    if (q.kind === 'mc' || q.kind === 'multi_mc' || q.kind === 'math_mc') {
      const cq = q as ChoiceQuestion;
      const picked = lastWrong.selectedOpts ?? [];
      const correctSet = !isMath || showMathAnswer ? cq.answer.toUpperCase().split('') : [];

      return (
        <div className="batch-review-body">
          <div className="batch-review-prompt">
            <MathText text={cq.prompt} />
          </div>
          {cq.figUrl && <img src={cq.figUrl} alt="错题题图" className="math-fig-img" />}

          <div className="batch-review-options">
            {cq.options.map((opt, idx) => {
              const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
              const isPicked = picked.includes(letter);
              const isCorrectOpt = (!isMath || showMathAnswer) && correctSet.includes(letter);
              let cls = 'batch-review-opt';
              if (!isMath || showMathAnswer) {
                if (isCorrectOpt) cls += ' is-correct';
                else if (isPicked) cls += ' is-wrong';
              } else {
                // Math locked mode: NEVER highlight or reveal the correct option!
                if (isPicked) cls += ' is-wrong';
              }

              return (
                <div key={letter} className={cls}>
                  <span className="batch-review-opt-letter">{letter}．</span>
                  <span className="batch-review-opt-text">
                    <MathText text={opt} />
                  </span>
                  <span className="batch-review-opt-tags">
                    {isPicked && <span className="batch-tag mine">上次误选</span>}
                    {(!isMath || showMathAnswer) && isCorrectOpt && (
                      <span className="batch-tag right">正确答案</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 2. FILL / MATH_FILL
    if (q.kind === 'fill' || q.kind === 'math_fill') {
      const fq = q as FillQuestion;
      return (
        <div className="batch-review-body">
          <div className="batch-review-prompt">
            <MathText text={fq.prompt} />
          </div>
          {fq.figUrl && <img src={fq.figUrl} alt="错题题图" className="math-fig-img" />}
        </div>
      );
    }

    // 3. OCCLUSION DIAGRAM
    if (q.kind === 'occlusion') {
      const oq = q as OcclusionQuestion;
      const svgMarkup = OCCLUSION_SVGS[oq.diagramId] ?? '';
      const wrongOcc = lastWrong.wrongOccAnswers ?? {};

      return (
        <div className="batch-review-body">
          <div className="batch-review-prompt">
            {oq.prompt}（{oq.diagramTitle}）
          </div>

          {svgMarkup && (
            <div className="occlusion-wrap batch-review-diagram">
              <div
                className="diagram-svg-holder"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
              {oq.hotspots.map((h) => {
                const wasWrong = Object.prototype.hasOwnProperty.call(wrongOcc, h.num);
                const circled = CIRCLED_NUMS[h.num - 1] ?? `(${h.num})`;
                return (
                  <span
                    key={h.num}
                    className={`hotspot-pill ${wasWrong ? 'missed' : 'solved'}`}
                    style={{ left: `${h.xPct}%`, top: `${h.yPct}%` }}
                  >
                    {circled} {h.displayAnswer}
                  </span>
                );
              })}
            </div>
          )}

          <div className="batch-review-occ-grid">
            {oq.hotspots.map((h) => {
              const wasWrong = Object.prototype.hasOwnProperty.call(wrongOcc, h.num);
              const wrongVal = wrongOcc[h.num]?.trim();
              const circled = CIRCLED_NUMS[h.num - 1] ?? `(${h.num})`;
              return (
                <div
                  key={h.num}
                  className={`batch-review-occ-row ${wasWrong ? 'is-wrong' : 'is-correct'}`}
                >
                  <span className="batch-occ-num">{circled}</span>
                  {wasWrong && (
                    <span className="batch-occ-mine">
                      上次错填：<strong>{wrongVal || '（留空）'}</strong>
                    </span>
                  )}
                  <span className="batch-occ-right">
                    正确标注：<strong>{h.displayAnswer}</strong>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 4. ENGLISH BLIND-TYPING
    if (q.kind === 'english_type') {
      const eq = q as EnglishTypeQuestion;
      return (
        <div className="batch-review-body">
          <div className="batch-review-prompt batch-review-eng-head">
            <div>
              <strong>{eq.chinese}</strong>
              {eq.syllables && <span className="batch-eng-syllables">（音节：{eq.syllables}）</span>}
            </div>
            <button
              type="button"
              className="btn btn-ghost batch-speak-btn"
              onClick={() => speakWord(eq.word, state.settings.speechRate)}
            >
              <Volume2 size={16} /> 听发音
            </button>
          </div>
          {eq.example && <div className="batch-review-note">例句：{eq.example}</div>}
        </div>
      );
    }

    // 5. HISTORY OPEN-BOOK HUNT
    if (q.kind === 'history_hunt') {
      const hq = q as HistoryHuntQuestion;
      return (
        <div className="batch-review-body">
          <div className="batch-review-prompt">
            <div>{hq.prompt}</div>
            {typeof lastWrong.histElapsedSec === 'number' && lastWrong.histElapsedSec > 0 && (
              <div className="batch-review-clue">上次翻书用时：{lastWrong.histElapsedSec} 秒</div>
            )}
          </div>
          <div className="open-book-reveal-card">
            <div>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
                <AppIcon name="open-book" size={15} /> 课本标准定位：
              </strong>
              {hq.unitLesson}（{hq.yearOrPeriod}）
            </div>
            <div style={{ marginTop: 6 }}>
              <strong>核心史实：</strong>
              {hq.keyFact}
            </div>
            <div style={{ marginTop: 6, color: '#92400e' }}>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
                <AppIcon name="bulb" size={15} /> 开卷防坑提示：
              </strong>
              {hq.trapNote}
            </div>
          </div>
        </div>
      );
    }

    // 6. POETRY SELF-CHECK
    const pq = q as PoetrySelfCheckQuestion;
    const wrongChars = lastWrong.poetryWrongChars ?? [];
    const alertChars = new Set(pq.radicalAlerts.map((a) => a.char));
    const poemLines = pq.targetSentence
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    return (
      <div className="batch-review-body">
        <div className="batch-review-prompt">
          <strong>《{pq.workTitle}》</strong>（{pq.author}）— {pq.prompt}
        </div>
        <div className="batch-poetry-box">
          <div className="batch-poetry-lines">
            {poemLines.map((line, li) => (
              <div key={li} className="batch-poetry-line">
                {Array.from(line).map((ch, ci) => {
                  const isPunc = /[，。？！；：、“”‘’（）\s]/.test(ch);
                  if (isPunc) {
                    return (
                      <span key={ci} className="batch-poetry-punc">
                        {ch}
                      </span>
                    );
                  }
                  const markedWrong = wrongChars.includes(ch);
                  const isAlert = alertChars.has(ch);
                  return (
                    <span
                      key={ci}
                      className={`batch-poetry-char ${markedWrong ? 'is-wrong' : ''} ${
                        isAlert ? 'is-alert' : ''
                      }`}
                      style={{ cursor: 'default' }}
                    >
                      {ch}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>

          {pq.radicalAlerts.length > 0 && (
            <div className="batch-poetry-alerts">
              {pq.radicalAlerts.map((al, ai) => (
                <div key={ai} className="batch-poetry-alert-item">
                  <strong>易错字「{al.char}」：</strong>
                  {al.note}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="mistake-book-shell" data-testid="mistake-book">
      <style>{MISTAKE_BOOK_STYLES}</style>

      {/* Top Mode Banner: Single-Level Review Mode vs Global Mistake Book */}
      {localLevelId ? (
        <section
          className="card mistake-book-level-banner"
          data-testid="mistake-level-banner"
        >
          <div className="mistake-book-title-wrap">
            <AppIcon name="open-book" size={32} />
            <div>
              <h2 className="mistake-book-title">
                本关错题回顾：{activeLevelNode ? activeLevelNode.title : localLevelId}
              </h2>
              <p className="mistake-book-subtitle">
                {activeLevelNode ? `${activeLevelNode.stationTitle} · ` : ''}
                待攻克 {totalActiveCount} 题 · 已清零 {totalResolvedCount} 题
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="btn-view-all-mistakes"
              onClick={handleClearLevelMode}
            >
              <Layers size={16} /> 查看全部学科错题
            </button>
            {onBackToMap && (
              <button
                type="button"
                className="btn btn-ghost"
                data-testid="btn-mistake-back-to-map"
                onClick={() => {
                  playTap(soundEnabled);
                  onBackToMap();
                }}
              >
                <ArrowLeft size={16} /> 返回地图
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="card mistake-book-header-card">
          <div className="mistake-book-header-top">
            <div className="mistake-book-title-wrap">
              <AppIcon name="open-book" size={34} />
              <div>
                <h2 className="mistake-book-title">全科错题本</h2>
                <p className="mistake-book-subtitle">
                  精准保留每次错选与错填痕迹，数学白天防偷看、晚间家长一键解锁讲题思路
                </p>
              </div>
            </div>

            {onBackToMap && (
              <button
                type="button"
                className="btn btn-ghost"
                data-testid="btn-mistake-back-to-map"
                onClick={() => {
                  playTap(soundEnabled);
                  onBackToMap();
                }}
              >
                <ArrowLeft size={16} /> 返回地图
              </button>
            )}
          </div>

          <div className="mistake-book-summary-pills">
            <span className="mistake-summary-pill active-pill">
              <ShieldAlert size={14} /> 待攻克 {totalActiveCount} 题
            </span>
            <span className="mistake-summary-pill resolved-pill">
              <CheckCircle2 size={14} /> 已清零 {totalResolvedCount} 题
            </span>
            <span className="mistake-summary-pill math-pill">
              <Pin size={14} /> 数学红标待讲 {pinnedMathCount} 题
            </span>
          </div>
        </section>
      )}

      {pinNotice && (
        <div className="feedback-banner info" role="status" style={{ margin: 0 }}>
          {pinNotice}
        </div>
      )}

      {/* Pinned Math Red-Flag Evening Showcase (Global Mode) */}
      {showMathShowcase && (
        <section
          className="card mistake-math-showcase"
          data-testid="mistake-math-showcase"
        >
          <div className="mistake-math-showcase-top">
            <div>
              <h3 className="mistake-math-showcase-title">
                <Pin size={18} color="#dc2626" />
                <AppIcon name="pin" size={18} />
                <span>数学红标签晚间专柜</span>
              </h3>
              <p className="mistake-math-showcase-sub">
                红标待讲 <strong>{pinnedMathCount}</strong> 题 · 全部未清零数学错题{' '}
                <strong>{activeCountBySubject.math}</strong> 题（白天严禁亮答案，晚间家长解锁 3 分钟讲透）
              </p>
            </div>

            {!mathUnlocked ? (
              <button
                type="button"
                className="btn btn-danger"
                data-testid="btn-unlock-math-answers"
                onClick={handleOpenParentGate}
              >
                <Lock size={16} /> 家长解锁答案与讲题思路
              </button>
            ) : (
              <div
                className="mistake-math-unlock-bar is-unlocked"
                data-testid="mistake-math-unlocked-bar"
                style={{ padding: '8px 12px' }}
              >
                <span className="mistake-unlock-countdown">
                  <Unlock size={15} />
                  <span>家长讲题已解锁</span>
                  <Clock size={14} />
                  <span>{formatCountdown(remainingUnlockMs)}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ minHeight: 38, padding: '5px 12px', fontSize: '0.86em' }}
                  data-testid="btn-relock-math-answers"
                  onClick={handleRelockMath}
                >
                  <Lock size={14} /> 立即重锁
                </button>
              </div>
            )}
          </div>

          <div className="mistake-math-chips" aria-label="数学待讲题号快捷定位">
            {mathShowcaseEntries.slice(0, 12).map((entry) => {
              const isPinned = mathHelpSet.has(entry.record.questionId);
              return (
                <button
                  key={entry.record.questionId}
                  type="button"
                  className={`mistake-math-chip ${isPinned ? 'is-pinned' : ''}`}
                  onClick={() => handleJumpToMathCard(entry.record.questionId)}
                >
                  {isPinned && <Pin size={13} />}
                  <span>{getQuestionCodeBadge(entry.question)}</span>
                </button>
              );
            })}
            {mathShowcaseEntries.length > 12 && (
              <button
                type="button"
                className="mistake-math-chip"
                onClick={() => {
                  playTap(soundEnabled);
                  setSubjectFilter('math');
                }}
              >
                查看全部 {mathShowcaseEntries.length} 道数学错题
              </button>
            )}
          </div>
        </section>
      )}

      {/* Fallback Math Guard / Countdown Bar when Showcase is Hidden (e.g. Level Mode or Unlocked globally) */}
      {!showMathShowcase && (mathUnlocked || visibleHasMath) && (
        <div
          className={`mistake-math-unlock-bar ${mathUnlocked ? 'is-unlocked' : ''}`}
          data-testid={mathUnlocked ? 'mistake-math-unlocked-bar' : 'mistake-math-guard-bar'}
        >
          {mathUnlocked ? (
            <>
              <span className="mistake-unlock-countdown">
                <ShieldCheck size={17} />
                <span>家长讲题模式已临时解锁（仅存内存，切页自动重锁）</span>
                <Clock size={15} />
                <span>剩余 {formatCountdown(remainingUnlockMs)}</span>
              </span>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.88em' }}
                data-testid="btn-relock-math-answers"
                onClick={handleRelockMath}
              >
                <Lock size={14} /> 立即重锁
              </button>
            </>
          ) : (
            <>
              <span className="mistake-unlock-countdown">
                <EyeOff size={17} />
                <span>数学错题答案已隐藏（白天防偷看）· 晚间可由家长输入密码解锁查看答案与讲题思路</span>
              </span>
              <button
                type="button"
                className="btn btn-amber"
                style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.88em' }}
                data-testid="btn-unlock-math-answers"
                onClick={handleOpenParentGate}
              >
                <Lock size={14} /> 家长解锁答案与讲题思路
              </button>
            </>
          )}
        </div>
      )}

      {/* Filter Toolbar */}
      <section className="card mistake-toolbar-card" aria-label="错题筛选与操作栏">
        {!localLevelId && (
          <div className="mistake-subject-pills" role="tablist" aria-label="按学科筛选错题">
            <button
              type="button"
              role="tab"
              aria-selected={subjectFilter === 'all'}
              className={`mistake-subj-pill ${subjectFilter === 'all' ? 'is-active' : ''}`}
              data-testid="mistake-filter-subject-all"
              onClick={() => {
                playTap(soundEnabled);
                setSubjectFilter('all');
              }}
            >
              <Layers size={15} />
              <span>全部学科</span>
              {totalActiveCount > 0 && (
                <span className="mistake-subj-dot">{totalActiveCount}</span>
              )}
            </button>

            {SUBJECT_META.map((meta) => {
              const count = activeCountBySubject[meta.key];
              const isSelected = subjectFilter === meta.key;
              return (
                <button
                  key={meta.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`mistake-subj-pill ${isSelected ? 'is-active' : ''}`}
                  style={
                    isSelected
                      ? ({ '--pill-accent': meta.accent } as React.CSSProperties)
                      : undefined
                  }
                  data-testid={`mistake-filter-subject-${meta.key}`}
                  onClick={() => {
                    playTap(soundEnabled);
                    setSubjectFilter(meta.key);
                  }}
                >
                  <AppIcon name={meta.icon} size={17} />
                  <span>{meta.label}</span>
                  {count > 0 && <span className="mistake-subj-dot">{count}</span>}
                </button>
              );
            })}
          </div>
        )}

        <div className="mistake-toolbar-bottom">
          <div className="mistake-status-group" role="group" aria-label="按清零状态筛选">
            <button
              type="button"
              className={`mistake-status-btn ${statusFilter === 'active' ? 'is-active' : ''}`}
              data-testid="mistake-filter-status-active"
              onClick={() => {
                playTap(soundEnabled);
                setStatusFilter('active');
              }}
            >
              待攻克（{scopedActiveCount}）
            </button>
            <button
              type="button"
              className={`mistake-status-btn ${statusFilter === 'resolved' ? 'is-active' : ''}`}
              data-testid="mistake-filter-status-resolved"
              onClick={() => {
                playTap(soundEnabled);
                setStatusFilter('resolved');
              }}
            >
              已清零（{scopedResolvedCount}）
            </button>
            <button
              type="button"
              className={`mistake-status-btn ${statusFilter === 'all' ? 'is-active' : ''}`}
              data-testid="mistake-filter-status-all"
              onClick={() => {
                playTap(soundEnabled);
                setStatusFilter('all');
              }}
            >
              全部（{subjectScopedEntries.length}）
            </button>
          </div>

          <div className="mistake-toolbar-actions">
            <button
              type="button"
              className="quest-btn-3d amber"
              data-testid="btn-mistake-revenge"
              disabled={!revengeBatch}
              onClick={() => {
                if (!revengeBatch || revengeBatch.questionIds.length === 0) return;
                playTap(soundEnabled);
                onStartRevenge(revengeBatch.subject, revengeBatch.questionIds, {
                  practiceOnly: true,
                });
              }}
            >
              <Zap size={16} />
              <span>
                {revengeBatch
                  ? revengeBatch.multiSubjectInScope
                    ? `顺路复仇 · ${SUBJECT_META_MAP[revengeBatch.subject].label}（${revengeBatch.questionIds.length} 题）`
                    : `顺路复仇（${revengeBatch.questionIds.length} 题，最多 6 题）`
                  : '顺路复仇（最多 6 题）'}
              </span>
            </button>

            <button
              type="button"
              className="btn btn-primary"
              data-testid="btn-open-print-mistakes"
              disabled={visibleEntries.length === 0}
              onClick={() => {
                playTap(soundEnabled);
                setShowPrintSheet(true);
              }}
            >
              <Printer size={16} /> 打印 A4 错题卷
            </button>
          </div>
        </div>
      </section>

      {/* Mistake Cards List */}
      {visibleEntries.length === 0 ? (
        <section className="card mistake-empty-card" data-testid="mistake-empty-state">
          <AppIcon name="celebrate" size={44} />
          <h3 className="mistake-empty-title">
            {statusFilter === 'active'
              ? '当前筛选下没有待攻克的错题'
              : statusFilter === 'resolved'
                ? '还没有已清零的错题记录'
                : '这里暂时空空如也'}
          </h3>
          <p className="mistake-empty-desc">
            {statusFilter === 'active' && scopedResolvedCount > 0
              ? `太棒了！本范围内已有 ${scopedResolvedCount} 道错题成功清零，可切换到「已清零」随时复盘。`
              : '闯关或练习中答错的题目会自动记入这里，并完整保存你当时的错选与错填记录。'}
          </p>
          {statusFilter === 'active' && scopedResolvedCount > 0 && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                playTap(soundEnabled);
                setStatusFilter('resolved');
              }}
            >
              查看已清零记录（{scopedResolvedCount} 题）
            </button>
          )}
        </section>
      ) : (
        <div className="mistake-list">
          {visibleEntries.map(({ record, question: q, levelTitle }) => {
            const isMath = q.subject === 'math';
            const isPinned = isMath && mathHelpSet.has(q.id);
            const subjMeta = SUBJECT_META_MAP[q.subject];
            const wrongSummary = formatStudentWrongChoice(q, record.lastWrong);
            const historyList = [...(record.recentHistory ?? [])].slice(-3).reverse();
            const kp = !isMath && q.kpId ? KNOWLEDGE_BY_ID[q.kpId] : undefined;
            const mathTip = isMath ? matchSingleMathTip(q) : undefined;

            return (
              <article
                key={q.id}
                id={`mistake-card-anchor-${q.id}`}
                className={`card mistake-card ${
                  isPinned ? 'is-pinned' : record.status === 'active' ? 'is-active' : 'is-resolved'
                }`}
                data-testid={`mistake-card-${q.id}`}
              >
                {/* Card Header */}
                <div className="mistake-card-head">
                  <div className="mistake-card-meta">
                    <span className="mistake-code-badge">{getQuestionCodeBadge(q)}</span>
                    <span className="mistake-subj-badge">
                      <AppIcon name={subjMeta.icon} size={15} />
                      <span>{subjMeta.label}</span>
                    </span>
                    <span className="mistake-level-chip">
                      来源：{levelTitle ?? q.chapter}
                    </span>
                    <span className="batch-review-tag">{q.tag}</span>
                  </div>

                  <div className="mistake-card-head-right">
                    <span className="badge badge-due">累计错 {record.wrongCount} 次</span>
                    {record.status === 'active' ? (
                      <span className="badge badge-bonus">待攻克</span>
                    ) : (
                      <span className="badge badge-done">已清零</span>
                    )}
                    {isMath && (
                      <button
                        type="button"
                        className={`btn ${isPinned ? 'btn-amber' : 'btn-ghost'}`}
                        style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.8em' }}
                        data-testid={`btn-toggle-math-help-${q.id}`}
                        onClick={() => {
                          playTap(soundEnabled);
                          onToggleMathHelp(q.id);
                        }}
                      >
                        <Pin size={13} />
                        <span>{isPinned ? '已贴红标签' : '贴红标签'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Original Prompt + Diagram + Options */}
                {renderQuestionContent(q, record.lastWrong)}

                {/* Prominent Red Student Wrong Choice Box */}
                <div className="mistake-wrong-box" data-testid={`mistake-wrong-box-${q.id}`}>
                  <div className="mistake-wrong-box-head">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <ShieldAlert size={15} /> 孩子上次错选 / 错填记录
                    </span>
                    <span>最近出错：{formatShortDateTime(record.lastWrong.at || record.lastWrongAt)}</span>
                  </div>
                  <div className="mistake-wrong-box-text">{wrongSummary}</div>
                </div>

                {/* Collapsible Recent History (up to 3 records) */}
                {historyList.length > 0 && (
                  <details
                    className="mistake-history-details"
                    data-testid={`mistake-history-${q.id}`}
                  >
                    <summary>
                      <History size={14} /> 展开最近 {historyList.length} 次错题历史记录
                    </summary>
                    <div className="mistake-history-list">
                      {historyList.map((snap, idx) => {
                        const snapLevel = snap.levelId ? LEVEL_BY_ID[snap.levelId]?.title : undefined;
                        return (
                          <div key={`${snap.at}-${idx}`} className="mistake-history-row">
                            <strong>第 {idx + 1} 条（{formatShortDateTime(snap.at)}）</strong>
                            {snapLevel && <span>[{snapLevel}]</span>}
                            <span>{formatStudentWrongChoice(q, snap)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </details>
                )}

                {/* Answer & Teaching Guidance Area (STRICT MATH ZERO-SPOILER GUARDRAIL) */}
                {!isMath ? (
                  <>
                    <div className="mistake-answer-box">
                      <div>
                        <strong>规范答案：</strong>
                        <MathText text={formatCorrectAnswerText(q)} />
                      </div>
                      {q.explanation && (
                        <div>
                          <strong>解析：</strong>
                          <span>{q.explanation}</span>
                        </div>
                      )}
                    </div>

                    {kp && (
                      <details className="batch-review-kp">
                        <summary>
                          <AppIcon name="open-book" size={15} /> 展开关联知识点速记卡：{kp.title}
                        </summary>
                        <div className="batch-review-kp-body">
                          {kp.openBookCoord && (
                            <div>
                              <strong>开卷定位：</strong>
                              {kp.openBookCoord}
                            </div>
                          )}
                          {kp.formulaCard && (
                            <div>
                              <strong>核心公式 / 规律：</strong>
                              {kp.formulaCard}
                            </div>
                          )}
                          <div>
                            <strong>一句话直觉：</strong>
                            {kp.intuition}
                          </div>
                          <div>
                            <strong>记忆口诀：</strong>
                            {kp.mnemonic}
                          </div>
                        </div>
                      </details>
                    )}
                  </>
                ) : !mathUnlocked ? (
                  /* MATH LOCKED STATE: ZERO standard answer/displayAnswer rendered anywhere! */
                  <div
                    className="mistake-math-locked-box"
                    data-testid={`mistake-math-locked-hint-${q.id}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900 }}>
                      <AppIcon name="bulb" size={16} />
                      <span>通法第一步提示（{mathTip?.title ?? '八上数学通法'}）</span>
                    </div>
                    {mathTip && (
                      <>
                        <div>
                          <strong>先这样做第一步：</strong>
                          <MathText text={mathTip.firstStepHint} />
                        </div>
                        <div>
                          <strong>易错排雷提醒：</strong>
                          <MathText text={mathTip.avoidTrap} />
                        </div>
                      </>
                    )}
                    <div className="mistake-math-locked-foot">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <EyeOff size={15} />
                        <span>数学标准答案默认锁定防偷看，晚间可请家长解锁查看答案与 3 分钟讲题思路</span>
                      </span>
                      <button
                        type="button"
                        className="btn btn-amber"
                        style={{ minHeight: 38, padding: '6px 12px', fontSize: '0.86em' }}
                        data-testid={`btn-card-unlock-math-${q.id}`}
                        onClick={handleOpenParentGate}
                      >
                        <Lock size={14} /> 家长解锁
                      </button>
                    </div>
                  </div>
                ) : (
                  /* MATH UNLOCKED STATE (Memory-Only PIN Session): Green Answer + Parent 3-Min Walkthrough Card */
                  <>
                    <div className="mistake-answer-box" data-testid={`mistake-math-answer-${q.id}`}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 20px' }}>
                        <span>
                          <strong>绿标正确答案：</strong>
                          <MathText text={formatCorrectAnswerText(q)} />
                        </span>
                        <span style={{ color: '#991b1b' }}>
                          <strong>孩子上次记录：</strong>
                          {wrongSummary}
                        </span>
                      </div>
                    </div>

                    {mathTip && (
                      <div
                        className="mistake-math-script-card"
                        data-testid={`mistake-math-script-${q.id}`}
                      >
                        <div className="mistake-math-script-title">
                          <Sparkles size={17} />
                          <span>家长 3 分钟讲题话术卡 · {mathTip.title}</span>
                        </div>

                        <div className="mistake-math-script-step">
                          <strong>第 1 步（先听孩子复述 30 秒）：</strong>
                          指着上方红色错选记录问孩子“当时第一步是怎么想的”，先找到卡壳点，不直接替算。
                        </div>

                        <div className="mistake-math-script-step">
                          <strong>第 2 步（带看通法第一步）：</strong>
                          <MathText text={mathTip.firstStepHint} />
                        </div>

                        <div className="mistake-math-script-step">
                          <strong>第 3 步（核心公式 + 迷你例题类比）：</strong>
                          <div>
                            公式规律：<MathText text={mathTip.coreFormula} />
                          </div>
                          <div style={{ marginTop: 4 }}>
                            迷你例题：<MathText text={mathTip.toyExample} />
                          </div>
                        </div>

                        <div className="mistake-math-script-step">
                          <strong>第 4 步（盯住防坑点，让孩子盖住答案重算）：</strong>
                          <MathText text={mathTip.avoidTrap} />
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Card Footer Actions */}
                <div className="mistake-card-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    data-testid={`btn-revenge-single-${q.id}`}
                    onClick={() => {
                      playTap(soundEnabled);
                      onStartRevenge(q.subject, [q.id], { practiceOnly: true });
                    }}
                  >
                    <RotateCcw size={15} /> 重做本题
                  </button>

                  {record.status === 'active' || isPinned ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      data-testid={`btn-resolve-mistake-${q.id}`}
                      onClick={() => handleResolveCard(q.id)}
                    >
                      <Check size={16} /> 已讲懂移出
                    </button>
                  ) : (
                    <span
                      className="badge badge-done"
                      style={{ minHeight: 38, padding: '6px 12px', fontSize: '0.86em' }}
                    >
                      <CheckCircle2 size={15} />
                      <span>
                        已清零
                        {record.resolvedAt ? `（${formatShortDateTime(record.resolvedAt)}）` : ''}
                      </span>
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* A4 Print Config & Printable Sheet Modal */}
      <MistakePrintSheet
        open={showPrintSheet}
        items={printItems}
        scopeLabel={printScopeLabel}
        mathUnlocked={mathUnlocked}
        suppressEsc={showParentGate}
        unlockCancelSignal={parentGateCancelCount}
        onRequestMathUnlock={handleOpenParentGate}
        onClose={() => setShowPrintSheet(false)}
      />

      {/* Ephemeral Parent PIN Gate for Math Answers */}
      {showParentGate && (
        <ParentGate
          storedPinHash={state.parentPinHash}
          soundEnabled={soundEnabled}
          allowResetPin={false}
          onSuccess={handleMathUnlockSuccess}
          onResetPinToDefault={handleResetPinFallback}
          onClose={() => {
            setShowParentGate(false);
            setParentGateCancelCount((c) => c + 1);
          }}
        />
      )}
    </div>
  );
};
