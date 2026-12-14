import type {
  ChoiceQuestion,
  FillQuestion,
  LetterDiffItem,
  OcclusionHotspot,
} from './types';
import type { ReviewGrade } from './fsrsEngine';

/** Normalize user text for deterministic comparison across full/half-width & whitespace */
export function normalizeAnswer(raw: string): string {
  const halfWidth = raw.replace(/[\uFF01-\uFF5E]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
  );
  return halfWidth
    .replace(/\u3000/g, ' ')
    .replace(/[，、；;]/g, ',')
    .replace(/[−–—]/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\s+/g, '')
    .toLowerCase()
    .trim();
}

export function gradeChoice(question: ChoiceQuestion, selectedLetters: string[]): boolean {
  const expected = question.answer
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .split('')
    .sort()
    .join('');
  const actual = Array.from(
    new Set(
      selectedLetters
        .map((s) => s.toUpperCase().replace(/[^A-Z]/g, ''))
        .filter((s) => s.length === 1)
    )
  )
    .sort()
    .join('');
  return expected.length > 0 && actual === expected;
}

export function gradeFill(question: FillQuestion, input: string): boolean {
  const norm = normalizeAnswer(input);
  if (!norm) return false;
  return question.accepted.some((acc) => normalizeAnswer(acc) === norm);
}

export function gradeOcclusionHotspot(hotspot: OcclusionHotspot, input: string): boolean {
  const norm = normalizeAnswer(input);
  if (!norm) return false;
  return hotspot.accepted.some((acc) => normalizeAnswer(acc) === norm);
}

/** Deterministic character-level edit diff for English dictation spelling (no fuzzy AI) */
export function diffEnglishWord(
  targetWord: string,
  userInput: string
): { isExact: boolean; items: LetterDiffItem[] } {
  const targetOrig = targetWord.trim();
  const actualOrig = userInput.trim();
  const target = targetOrig.toLowerCase();
  const actual = actualOrig.toLowerCase();
  if (target === actual) {
    return {
      isExact: true,
      items: targetOrig.split('').map((ch) => ({ char: ch, status: 'match' })),
    };
  }

  const m = target.length;
  const n = actual.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array.from({ length: n + 1 }, () => 0)
  );

  for (let i = 0; i <= m; i++) dp[i]![0] = i;
  for (let j = 0; j <= n; j++) dp[0]![j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (target[i - 1] === actual[j - 1]) {
        dp[i]![j] = dp[i - 1]![j - 1]!;
      } else {
        dp[i]![j] = Math.min(
          dp[i - 1]![j - 1]! + 1,
          dp[i - 1]![j]! + 1,
          dp[i]![j - 1]! + 1
        );
      }
    }
  }

  const items: LetterDiffItem[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && target[i - 1] === actual[j - 1]) {
      items.push({ char: targetOrig[i - 1]!, status: 'match' });
      i--;
      j--;
    } else if (i > 0 && j > 0 && dp[i]![j] === dp[i - 1]![j - 1]! + 1) {
      items.push({ char: actualOrig[j - 1]!, status: 'wrong', expected: targetOrig[i - 1]! });
      i--;
      j--;
    } else if (j > 0 && dp[i]![j] === dp[i]![j - 1]! + 1) {
      items.push({ char: actualOrig[j - 1]!, status: 'extra' });
      j--;
    } else if (i > 0) {
      items.push({ char: targetOrig[i - 1]!, status: 'missing', expected: targetOrig[i - 1]! });
      i--;
    }
  }
  items.reverse();
  return { isExact: false, items };
}

/** CHINESEKEY01B: paper handwriting self-check with explicit miswritten character selection */
export function evaluatePoetrySelfCheck(selectedWrongChars: string[]): {
  passed: boolean;
  fsrsRating: ReviewGrade;
  wrongChars: string[];
} {
  const unique = Array.from(new Set(selectedWrongChars.filter((c) => c.trim().length > 0)));
  if (unique.length === 0) {
    return { passed: true, fsrsRating: 'good', wrongChars: [] };
  }
  return { passed: false, fsrsRating: 'again', wrongChars: unique };
}
