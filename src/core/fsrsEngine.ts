import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
} from 'ts-fsrs';
import type { StoredCardRecord, SubjectKey } from './types';

export type ReviewGrade = 'again' | 'hard' | 'good' | 'easy';

/**
 * Day-level FSRS scheduler (`enable_short_term: false`):
 * - New card rated 'good' -> State.Review, scheduled_days >= 2 (~3 days), immediately lit on mastery map.
 * - New card rated 'again' -> scheduled_days = 1 (exact T+1 overnight review, never 10-minute same-day spam).
 */
const scheduler = fsrs(
  generatorParameters({
    request_retention: 0.9,
    enable_fuzz: false,
    enable_short_term: false,
    maximum_interval: 120,
  })
);

function mapRating(grade: ReviewGrade): Rating.Again | Rating.Hard | Rating.Good | Rating.Easy {
  switch (grade) {
    case 'again':
      return Rating.Again;
    case 'hard':
      return Rating.Hard;
    case 'good':
      return Rating.Good;
    case 'easy':
      return Rating.Easy;
  }
}

function toSafeDate(value: unknown, fallback: Date): Date {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? fallback : value;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return fallback;
}

function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ensureCardDates(card: Card, fallbackNow: Date = new Date()): Card {
  const safeDue = toSafeDate(card.due, fallbackNow);
  let safeLastReview: Date | undefined = undefined;
  if (card.last_review !== undefined && card.last_review !== null) {
    const parsed = card.last_review instanceof Date ? card.last_review : new Date(card.last_review);
    if (!Number.isNaN(parsed.getTime())) {
      safeLastReview = parsed;
    }
  }
  return {
    ...card,
    due: safeDue,
    last_review: safeLastReview,
  };
}

export function scheduleQuestionReview(
  existing: StoredCardRecord | undefined,
  questionId: string,
  subject: SubjectKey,
  grade: ReviewGrade,
  now: Date = new Date(),
  wrongChars?: string[]
): StoredCardRecord {
  const baseCard = existing ? ensureCardDates(existing.card, now) : createEmptyCard(now);
  const recordLog = scheduler.repeat(baseCard, now);
  const chosen = recordLog[mapRating(grade)];
  const nextCard = ensureCardDates(chosen.card, now);

  return {
    questionId,
    subject,
    card: nextCard,
    wrongCount: (existing?.wrongCount ?? 0) + (grade === 'again' ? 1 : 0),
    lastWrongChars: wrongChars !== undefined ? wrongChars : existing?.lastWrongChars,
  };
}

export function getDueQuestionIds(
  cards: Record<string, StoredCardRecord>,
  now: Date = new Date(),
  subjectFilter?: SubjectKey
): string[] {
  const nowMs = now.getTime();
  return Object.values(cards)
    .filter((rec) => {
      if (subjectFilter && rec.subject !== subjectFilter) return false;
      const dueMs = ensureCardDates(rec.card, now).due.getTime();
      return dueMs <= nowMs;
    })
    .sort((a, b) => {
      if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
      return ensureCardDates(a.card, now).due.getTime() - ensureCardDates(b.card, now).due.getTime();
    })
    .map((rec) => rec.questionId);
}

/** Count due cards whose previous review happened on an earlier local calendar day (true T+1 overnight review). */
export function countOvernightDueCards(
  cards: Record<string, StoredCardRecord>,
  now: Date = new Date(),
  subjectFilter?: SubjectKey
): number {
  const nowMs = now.getTime();
  const todayKey = toLocalDayKey(now);
  return Object.values(cards).filter((rec) => {
    if (subjectFilter && rec.subject !== subjectFilter) return false;
    const c = ensureCardDates(rec.card, now);
    if (c.due.getTime() > nowMs) return false;
    if (!c.last_review) return false;
    return toLocalDayKey(c.last_review) < todayKey;
  }).length;
}

/** Mastered once in Review state with >= 1 rep and interval >= 2 days (allows recovery after a past mistake). */
export function countMasteredCards(
  cards: Record<string, StoredCardRecord>,
  subjectFilter?: SubjectKey
): number {
  return Object.values(cards).filter((rec) => {
    if (subjectFilter && rec.subject !== subjectFilter) return false;
    const c = ensureCardDates(rec.card);
    return c.state === State.Review && c.reps >= 1 && c.scheduled_days >= 2;
  }).length;
}
