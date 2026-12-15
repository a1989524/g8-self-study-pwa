import {
  diffEnglishWord,
  evaluatePoetrySelfCheck,
  gradeChoice,
  gradeFill,
  gradeOcclusionHotspot,
} from './gradingEngine';
import type {
  BatchDraftAnswer,
  ChoiceQuestion,
  DrillQuestion,
  EnglishTypeQuestion,
  FillQuestion,
  HistoryHuntQuestion,
  OcclusionQuestion,
  PoetrySelfCheckQuestion,
} from './types';

export interface HistoryCheckChoice {
  text: string;
  isCorrect: boolean;
}

export interface HistoryTrapPayload {
  prompt: string;
  options: HistoryCheckChoice[];
  why: string;
}

export interface BatchQuestionReviewItem {
  question: DrillQuestion;
  index: number;
  draft: BatchDraftAnswer;
  passed: boolean;
  skipped: boolean;
  mathPinned: boolean;
  occResults?: Record<number, boolean>;
  englishDiff?: ReturnType<typeof diffEnglishWord>;
  poetryWrongChars?: string[];
  histTrap?: HistoryTrapPayload;
}

export interface BatchGradeSummary {
  items: BatchQuestionReviewItem[];
  totalCount: number;
  correctCount: number;
  wrongIds: string[];
  skippedCount: number;
  accuracyPct: number;
}

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildDefaultHistoryTrap(q: HistoryHuntQuestion): HistoryTrapPayload {
  const rightChoice: HistoryCheckChoice = { text: q.keyFact, isCorrect: true };
  const wrongChoice: HistoryCheckChoice = {
    text: `该事件与 ${q.yearOrPeriod} 无关，且不涉及 ${q.tag}。`,
    isCorrect: false,
  };
  const swap = hashSeed(`${q.id}-default-hist`) % 2 === 1;
  return {
    prompt: `核对《${q.unitLesson}》的核心史实，哪一项正确？`,
    options: swap ? [wrongChoice, rightChoice] : [rightChoice, wrongChoice],
    why: q.trapNote || q.keyFact,
  };
}

/**
 * Returns true if the student has provided a submittable draft for question `q`
 * (or marked it with Math Red Pin / guided skip).
 */
export function isDraftAnswered(
  q: DrillQuestion,
  draft?: BatchDraftAnswer,
  mathHelpSet?: ReadonlySet<string>
): boolean {
  if (draft?.guidedSkip) return true;
  if (q.subject === 'math' && (draft?.mathPinned || mathHelpSet?.has(q.id))) {
    return true;
  }

  switch (q.kind) {
    case 'mc':
    case 'multi_mc':
    case 'math_mc':
      return (draft?.selectedOpts?.length ?? 0) > 0;
    case 'fill':
    case 'math_fill':
    case 'english_type':
      return Boolean(draft?.textVal && draft.textVal.trim().length > 0);
    case 'occlusion':
      return q.hotspots.every((h) => {
        const val = draft?.occAnswers?.[h.num];
        return typeof val === 'string' && val.trim().length > 0;
      });
    case 'history_hunt':
      return draft?.histChoiceIdx === 0 || draft?.histChoiceIdx === 1;
    case 'poetry_self_check':
      return Boolean(draft?.poetryReady);
  }
}

export function countAnsweredDrafts(
  questions: readonly DrillQuestion[],
  drafts: Readonly<Record<string, BatchDraftAnswer>>,
  mathHelpSet?: ReadonlySet<string>
): number {
  let count = 0;
  for (const q of questions) {
    if (isDraftAnswered(q, drafts[q.id], mathHelpSet)) {
      count += 1;
    }
  }
  return count;
}

export function getFirstUnansweredIndex(
  questions: readonly DrillQuestion[],
  drafts: Readonly<Record<string, BatchDraftAnswer>>,
  mathHelpSet?: ReadonlySet<string>
): number {
  return questions.findIndex((q) => !isDraftAnswered(q, drafts[q.id], mathHelpSet));
}

export function gradeDraftQuestion(
  q: DrillQuestion,
  index: number,
  draftInput?: BatchDraftAnswer,
  options?: {
    histTrap?: HistoryTrapPayload;
    mathHelpSet?: ReadonlySet<string>;
  }
): BatchQuestionReviewItem {
  const draft: BatchDraftAnswer = draftInput ?? {};
  const isMathPinned =
    q.subject === 'math' && Boolean(draft.mathPinned || options?.mathHelpSet?.has(q.id));

  if (draft.guidedSkip) {
    return {
      question: q,
      index,
      draft,
      passed: false,
      skipped: true,
      mathPinned: isMathPinned,
    };
  }

  switch (q.kind) {
    case 'mc':
    case 'multi_mc':
    case 'math_mc': {
      const cq = q as ChoiceQuestion;
      const picked = draft.selectedOpts ?? [];
      if (picked.length === 0) {
        return {
          question: q,
          index,
          draft,
          passed: false,
          skipped: true,
          mathPinned: isMathPinned,
        };
      }
      const passed = gradeChoice(cq, picked);
      return {
        question: q,
        index,
        draft,
        passed,
        skipped: false,
        mathPinned: isMathPinned,
      };
    }

    case 'fill':
    case 'math_fill': {
      const fq = q as FillQuestion;
      const val = draft.textVal ?? '';
      if (!val.trim()) {
        return {
          question: q,
          index,
          draft,
          passed: false,
          skipped: true,
          mathPinned: isMathPinned,
        };
      }
      const passed = gradeFill(fq, val);
      return {
        question: q,
        index,
        draft,
        passed,
        skipped: false,
        mathPinned: isMathPinned,
      };
    }

    case 'english_type': {
      const eq = q as EnglishTypeQuestion;
      const val = draft.textVal ?? '';
      const diff = diffEnglishWord(eq.word, val);
      return {
        question: q,
        index,
        draft,
        passed: val.trim().length > 0 && diff.isExact,
        skipped: false,
        mathPinned: false,
        englishDiff: diff,
      };
    }

    case 'occlusion': {
      const oq = q as OcclusionQuestion;
      const occResults: Record<number, boolean> = {};
      let allOk = true;
      for (const h of oq.hotspots) {
        const val = draft.occAnswers?.[h.num] ?? '';
        const ok = val.trim().length > 0 && gradeOcclusionHotspot(h, val);
        occResults[h.num] = ok;
        if (!ok) allOk = false;
      }
      return {
        question: q,
        index,
        draft,
        passed: allOk,
        skipped: false,
        mathPinned: false,
        occResults,
      };
    }

    case 'history_hunt': {
      const hq = q as HistoryHuntQuestion;
      const trap = options?.histTrap ?? buildDefaultHistoryTrap(hq);
      const pickedIdx = draft.histChoiceIdx;
      const pickedOpt = pickedIdx !== undefined ? trap.options[pickedIdx] : undefined;
      return {
        question: q,
        index,
        draft,
        passed: Boolean(pickedOpt?.isCorrect),
        skipped: false,
        mathPinned: false,
        histTrap: trap,
      };
    }

    case 'poetry_self_check': {
      const pq = q as PoetrySelfCheckQuestion;
      const wrongChars = draft.poetryWrongChars ?? [];
      const evalRes = evaluatePoetrySelfCheck(wrongChars);
      void pq;
      return {
        question: q,
        index,
        draft,
        passed: Boolean(draft.poetryReady) && evalRes.passed,
        skipped: false,
        mathPinned: false,
        poetryWrongChars: evalRes.wrongChars,
      };
    }
  }
}

export function gradeBatchSubmission(
  questions: readonly DrillQuestion[],
  drafts: Readonly<Record<string, BatchDraftAnswer>>,
  options?: {
    getHistoryTrap?: (q: HistoryHuntQuestion) => HistoryTrapPayload;
    mathHelpSet?: ReadonlySet<string>;
  }
): BatchGradeSummary {
  const items: BatchQuestionReviewItem[] = [];
  let correctCount = 0;
  let skippedCount = 0;
  const wrongIds: string[] = [];

  questions.forEach((q, idx) => {
    const histTrap =
      q.kind === 'history_hunt'
        ? options?.getHistoryTrap
          ? options.getHistoryTrap(q)
          : buildDefaultHistoryTrap(q)
        : undefined;
    const item = gradeDraftQuestion(q, idx, drafts[q.id], {
      histTrap,
      mathHelpSet: options?.mathHelpSet,
    });
    items.push(item);
    if (item.passed) {
      correctCount += 1;
    } else {
      wrongIds.push(q.id);
    }
    if (item.skipped) {
      skippedCount += 1;
    }
  });

  const totalCount = questions.length;
  const accuracyPct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 100;

  return {
    items,
    totalCount,
    correctCount,
    wrongIds,
    skippedCount,
    accuracyPct,
  };
}
