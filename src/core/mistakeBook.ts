import { gradeOcclusionHotspot } from './gradingEngine';
import type {
  AppStateV1,
  BatchDraftAnswer,
  DrillQuestion,
  MistakeRecord,
  SubjectKey,
  WrongChoiceSnapshot,
} from './types';

export const MAX_SNAPSHOT_TEXT_LEN = 120;
export const MAX_RECENT_MISTAKE_HISTORY = 3;

const CIRCLED_NUMS: readonly string[] = [
  '①',
  '②',
  '③',
  '④',
  '⑤',
  '⑥',
  '⑦',
  '⑧',
  '⑨',
  '⑩',
  '⑪',
  '⑫',
  '⑬',
  '⑭',
  '⑮',
  '⑯',
  '⑰',
  '⑱',
  '⑲',
  '⑳',
];

function truncateText(raw: string, maxLen: number = MAX_SNAPSHOT_TEXT_LEN): string {
  return raw.length > maxLen ? raw.slice(0, maxLen) : raw;
}

function formatHotspotNum(num: number): string {
  if (Number.isInteger(num) && num >= 1 && num <= CIRCLED_NUMS.length) {
    return CIRCLED_NUMS[num - 1]!;
  }
  return `#${num}`;
}

function normalizeOptionToken(opt: string): string {
  const trimmed = opt.trim();
  if (/^[a-z]$/i.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  return trimmed;
}

function normalizeUniqueStrings(list: readonly string[] | undefined): string[] | undefined {
  if (!list || list.length === 0) return undefined;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const trimmed = item.trim();
    if (trimmed.length > 0 && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out.length > 0 ? out : undefined;
}

function normalizeSnapshot(
  snap: WrongChoiceSnapshot,
  fallbackLevelId?: string
): WrongChoiceSnapshot {
  const out: WrongChoiceSnapshot = {
    at: snap.at && snap.at.trim().length > 0 ? snap.at : new Date().toISOString(),
  };

  if (Array.isArray(snap.selectedOpts)) {
    const opts = normalizeUniqueStrings(snap.selectedOpts.map(normalizeOptionToken));
    if (opts) out.selectedOpts = opts;
  }

  if (typeof snap.textVal === 'string') {
    const trimmed = snap.textVal.trim();
    if (trimmed.length > 0) {
      out.textVal = truncateText(trimmed);
    }
  }

  if (snap.wrongOccAnswers && typeof snap.wrongOccAnswers === 'object') {
    const cleanedOcc: Record<number, string> = {};
    for (const [k, v] of Object.entries(snap.wrongOccAnswers)) {
      const num = Number(k);
      if (Number.isInteger(num) && num > 0 && typeof v === 'string') {
        cleanedOcc[num] = truncateText(v.trim());
      }
    }
    if (Object.keys(cleanedOcc).length > 0) {
      out.wrongOccAnswers = cleanedOcc;
    }
  }

  if (snap.histChoiceIdx === 0 || snap.histChoiceIdx === 1) {
    out.histChoiceIdx = snap.histChoiceIdx;
  }

  if (
    typeof snap.histElapsedSec === 'number' &&
    Number.isFinite(snap.histElapsedSec) &&
    snap.histElapsedSec >= 0
  ) {
    out.histElapsedSec = Math.floor(snap.histElapsedSec);
  }

  if (Array.isArray(snap.poetryWrongChars)) {
    const chars = normalizeUniqueStrings(snap.poetryWrongChars);
    if (chars) out.poetryWrongChars = chars;
  }

  if (snap.guidedSkip === true) {
    out.guidedSkip = true;
  }

  const effectiveLevelId =
    snap.levelId && snap.levelId.trim().length > 0
      ? snap.levelId.trim()
      : fallbackLevelId && fallbackLevelId.trim().length > 0
        ? fallbackLevelId.trim()
        : undefined;
  if (effectiveLevelId) {
    out.levelId = effectiveLevelId;
  }

  return out;
}

function toSafeIso(value: unknown, fallback: string): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return fallback;
}

/**
 * Build a compact, serializable WrongChoiceSnapshot from the student's batch draft.
 * - Truncates free-text inputs to <= 120 characters.
 * - For image occlusion questions, records ONLY wrong hotspots (hotspot num -> student input).
 * - Preserves selectedOpts, histChoiceIdx, histElapsedSec, poetryWrongChars, and guidedSkip.
 */
export function buildWrongSnapshotFromDraft(
  q: DrillQuestion,
  draft: BatchDraftAnswer | undefined,
  levelId?: string,
  nowIso?: string
): WrongChoiceSnapshot {
  const at = nowIso && nowIso.trim().length > 0 ? nowIso : new Date().toISOString();
  const snap: WrongChoiceSnapshot = { at };
  const cleanLevelId = levelId && levelId.trim().length > 0 ? levelId.trim() : undefined;
  if (cleanLevelId) {
    snap.levelId = cleanLevelId;
  }

  if (!draft) {
    return snap;
  }

  if (draft.guidedSkip) {
    snap.guidedSkip = true;
  }

  switch (q.kind) {
    case 'mc':
    case 'multi_mc':
    case 'math_mc': {
      if (Array.isArray(draft.selectedOpts)) {
        const cleaned = normalizeUniqueStrings(draft.selectedOpts.map(normalizeOptionToken));
        if (cleaned) {
          snap.selectedOpts = cleaned;
        }
      }
      if (q.subject === 'math' && draft.mathPinned && !snap.selectedOpts) {
        snap.guidedSkip = true;
      }
      break;
    }

    case 'fill':
    case 'math_fill':
    case 'english_type': {
      if (typeof draft.textVal === 'string') {
        const trimmed = draft.textVal.trim();
        if (trimmed.length > 0) {
          snap.textVal = truncateText(trimmed);
        }
      }
      if (q.subject === 'math' && draft.mathPinned && !snap.textVal) {
        snap.guidedSkip = true;
      }
      break;
    }

    case 'occlusion': {
      const wrongOcc: Record<number, string> = {};
      for (const h of q.hotspots) {
        const rawInput = draft.occAnswers?.[h.num];
        const trimmed = typeof rawInput === 'string' ? rawInput.trim() : '';
        const passed = trimmed.length > 0 && gradeOcclusionHotspot(h, trimmed);
        if (!passed) {
          wrongOcc[h.num] = truncateText(trimmed);
        }
      }
      if (Object.keys(wrongOcc).length > 0) {
        snap.wrongOccAnswers = wrongOcc;
      }
      break;
    }

    case 'history_hunt': {
      if (draft.histChoiceIdx === 0 || draft.histChoiceIdx === 1) {
        snap.histChoiceIdx = draft.histChoiceIdx;
      }
      if (
        typeof draft.histElapsedSec === 'number' &&
        Number.isFinite(draft.histElapsedSec) &&
        draft.histElapsedSec >= 0
      ) {
        snap.histElapsedSec = Math.floor(draft.histElapsedSec);
      }
      break;
    }

    case 'poetry_self_check': {
      if (Array.isArray(draft.poetryWrongChars)) {
        const chars = normalizeUniqueStrings(draft.poetryWrongChars);
        if (chars) {
          snap.poetryWrongChars = chars;
        }
      }
      break;
    }
  }

  return snap;
}

/**
 * Purely record a new mistake snapshot into the mistakeBook map.
 * - Maintains a FIFO recentHistory queue capped at 3 snapshots.
 * - Reopens previously resolved entries back to 'active' and increments wrongCount.
 */
export function recordMistakeSnapshot(
  prevBook: Record<string, MistakeRecord> | undefined,
  params: {
    questionId: string;
    subject: SubjectKey;
    levelId?: string;
    snapshot: WrongChoiceSnapshot;
  }
): Record<string, MistakeRecord> {
  const baseBook = prevBook ?? {};
  const existing = baseBook[params.questionId];
  const resolvedLevelId =
    params.levelId && params.levelId.trim().length > 0
      ? params.levelId.trim()
      : params.snapshot.levelId && params.snapshot.levelId.trim().length > 0
        ? params.snapshot.levelId.trim()
        : existing?.levelId;
  const cleanSnap = normalizeSnapshot(params.snapshot, resolvedLevelId);

  const prevHistory = existing
    ? existing.recentHistory && existing.recentHistory.length > 0
      ? existing.recentHistory
      : [existing.lastWrong]
    : [];
  const nextHistory = [...prevHistory, cleanSnap].slice(-MAX_RECENT_MISTAKE_HISTORY);

  const nextRecord: MistakeRecord = {
    questionId: params.questionId,
    subject: params.subject,
    ...(resolvedLevelId ? { levelId: resolvedLevelId } : {}),
    firstWrongAt: existing?.firstWrongAt || cleanSnap.at,
    lastWrongAt: cleanSnap.at,
    wrongCount: (existing?.wrongCount ?? 0) + 1,
    status: 'active',
    lastWrong: cleanSnap,
    recentHistory: nextHistory,
  };

  return {
    ...baseBook,
    [params.questionId]: nextRecord,
  };
}

/**
 * Purely mark an existing mistake record as resolved with a resolvedAt timestamp.
 */
export function resolveMistake(
  prevBook: Record<string, MistakeRecord> | undefined,
  questionId: string,
  nowIso?: string
): Record<string, MistakeRecord> {
  if (!prevBook) return {};
  const existing = prevBook[questionId];
  if (!existing) {
    return { ...prevBook };
  }
  const resolvedAt = nowIso && nowIso.trim().length > 0 ? nowIso : new Date().toISOString();
  return {
    ...prevBook,
    [questionId]: {
      ...existing,
      status: 'resolved',
      resolvedAt,
    },
  };
}

/**
 * Merge state.mistakeBook with backward-compatible synthetic entries from legacy saves
 * (fsrsCards with wrongCount > 0 or mathHelpIds not yet present in mistakeBook).
 * Sorted by math red-flag priority first, then most recent mistake descending.
 */
export function getEffectiveMistakeList(
  state: AppStateV1,
  questionToLevelId?: Record<string, string>
): MistakeRecord[] {
  const merged = new Map<string, MistakeRecord>();
  const mathHelpSet = new Set(state.mathHelpIds ?? []);
  const fallbackIso = toSafeIso(state.updatedAt, '1970-01-01T00:00:00.000Z');

  for (const [qId, rec] of Object.entries(state.mistakeBook ?? {})) {
    const mappedLevelId = rec.levelId ?? questionToLevelId?.[qId];
    merged.set(qId, {
      ...rec,
      questionId: rec.questionId || qId,
      ...(mappedLevelId ? { levelId: mappedLevelId } : {}),
    });
  }

  for (const [qId, cardRec] of Object.entries(state.fsrsCards ?? {})) {
    if (cardRec.wrongCount <= 0 || merged.has(qId)) continue;
    const atIso = toSafeIso(cardRec.card.last_review, fallbackIso);
    const levelId = questionToLevelId?.[qId];
    const snap: WrongChoiceSnapshot = {
      at: atIso,
      ...(levelId ? { levelId } : {}),
      ...(cardRec.lastWrongChars && cardRec.lastWrongChars.length > 0
        ? { poetryWrongChars: [...cardRec.lastWrongChars] }
        : {}),
      ...(mathHelpSet.has(qId) ? { guidedSkip: true } : {}),
    };
    merged.set(qId, {
      questionId: qId,
      subject: cardRec.subject,
      ...(levelId ? { levelId } : {}),
      firstWrongAt: atIso,
      lastWrongAt: atIso,
      wrongCount: cardRec.wrongCount,
      status: 'active',
      lastWrong: snap,
      recentHistory: [snap],
    });
  }

  for (const qId of state.mathHelpIds ?? []) {
    if (merged.has(qId)) continue;
    const cardRec = state.fsrsCards[qId];
    const atIso = cardRec ? toSafeIso(cardRec.card.last_review, fallbackIso) : fallbackIso;
    const levelId = questionToLevelId?.[qId];
    const snap: WrongChoiceSnapshot = {
      guidedSkip: true,
      at: atIso,
      ...(levelId ? { levelId } : {}),
    };
    merged.set(qId, {
      questionId: qId,
      subject: cardRec?.subject ?? 'math',
      ...(levelId ? { levelId } : {}),
      firstWrongAt: atIso,
      lastWrongAt: atIso,
      wrongCount: Math.max(1, cardRec?.wrongCount ?? 1),
      status: 'active',
      lastWrong: snap,
      recentHistory: [snap],
    });
  }

  const list = Array.from(merged.values());
  list.sort((a, b) => {
    const aPinned = mathHelpSet.has(a.questionId) ? 1 : 0;
    const bPinned = mathHelpSet.has(b.questionId) ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;

    const ta = Date.parse(a.lastWrongAt);
    const tb = Date.parse(b.lastWrongAt);
    const safeTa = Number.isFinite(ta) ? ta : 0;
    const safeTb = Number.isFinite(tb) ? tb : 0;
    if (safeTb !== safeTa) return safeTb - safeTa;

    if (a.lastWrongAt !== b.lastWrongAt) {
      return b.lastWrongAt.localeCompare(a.lastWrongAt);
    }
    return a.questionId.localeCompare(b.questionId);
  });

  return list;
}

/**
 * Format a human-readable description of what the student answered wrongly.
 */
export function formatStudentWrongChoice(
  q: DrillQuestion,
  snap: WrongChoiceSnapshot
): string {
  if (snap.guidedSkip) {
    return q.subject === 'math' ? '贴红标签跳过' : '标记跳过待复盘';
  }

  switch (q.kind) {
    case 'mc':
    case 'multi_mc':
    case 'math_mc': {
      if (snap.selectedOpts && snap.selectedOpts.length > 0) {
        return `选了 ${snap.selectedOpts.join('、')}`;
      }
      return '未选择选项（无作答快照）';
    }

    case 'fill':
    case 'math_fill':
    case 'english_type': {
      if (typeof snap.textVal === 'string' && snap.textVal.trim().length > 0) {
        return `填了「${snap.textVal.trim()}」`;
      }
      return '未填写答案（无作答快照）';
    }

    case 'occlusion': {
      if (snap.wrongOccAnswers && Object.keys(snap.wrongOccAnswers).length > 0) {
        const parts = Object.entries(snap.wrongOccAnswers)
          .map(([k, v]) => ({ num: Number(k), val: v.trim() }))
          .filter((entry) => Number.isInteger(entry.num) && entry.num > 0)
          .sort((a, b) => a.num - b.num)
          .map(({ num, val }) => {
            const label = formatHotspotNum(num);
            return val.length > 0
              ? `识图空${label}填错为「${val}」`
              : `识图空${label}未填`;
          });
        if (parts.length > 0) {
          return parts.join('；');
        }
      }
      return '识图有误（无作答快照）';
    }

    case 'poetry_self_check': {
      if (snap.poetryWrongChars && snap.poetryWrongChars.length > 0) {
        return `标出 ${snap.poetryWrongChars.length} 个错字：${snap.poetryWrongChars.join('、')}`;
      }
      return '古诗默写有误（无错字快照）';
    }

    case 'history_hunt': {
      if (snap.histChoiceIdx === 0 || snap.histChoiceIdx === 1) {
        const optLabel = snap.histChoiceIdx === 0 ? 'A' : 'B';
        const secSuffix =
          typeof snap.histElapsedSec === 'number' && Number.isFinite(snap.histElapsedSec)
            ? `（耗时 ${Math.floor(snap.histElapsedSec)} 秒）`
            : '';
        return `史实核对选了第 ${snap.histChoiceIdx + 1} 项（${optLabel}）${secSuffix}`;
      }
      return '史实核对有误（无作答快照）';
    }
  }
}

/**
 * Format the canonical correct answer text for a question.
 * IMPORTANT: Callers MUST enforce the math zero-spoiler rule — only render the
 * returned text for math questions when the parent PIN is unlocked in memory!
 */
export function formatCorrectAnswerText(q: DrillQuestion): string {
  switch (q.kind) {
    case 'mc':
    case 'multi_mc':
    case 'math_mc': {
      const letters = q.answer
        .toUpperCase()
        .replace(/[^A-Z]/g, '')
        .split('');
      if (letters.length === 0) return q.answer;
      const parts = letters.map((letter) => {
        const idx = letter.charCodeAt(0) - 65;
        const text = q.options[idx];
        return text ? `${letter}. ${text}` : letter;
      });
      return parts.join('；');
    }

    case 'fill':
    case 'math_fill':
      return q.displayAnswer || q.accepted[0] || '';

    case 'english_type':
      return q.chinese ? `${q.word}（${q.chinese}）` : q.word;

    case 'occlusion':
      return [...q.hotspots]
        .sort((a, b) => a.num - b.num)
        .map((h) => `${formatHotspotNum(h.num)}${h.displayAnswer}`)
        .join('、');

    case 'poetry_self_check':
      return q.targetSentence;

    case 'history_hunt':
      return `${q.unitLesson}（${q.yearOrPeriod}）：${q.keyFact}`;
  }
}
