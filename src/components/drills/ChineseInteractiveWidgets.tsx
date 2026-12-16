import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Layers,
  RotateCcw,
  Scissors,
  Slash,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react';

export interface PauseSlashWidgetSpec {
  kind: 'pause_slash';
  /** Plain classical Chinese sentence without punctuation or spaces */
  rawSentence: string;
  /** Exact number of pause slashes the student should place */
  requiredSlashes: number;
  /** Canonical 1-based gap positions (between rawSentence[i-1] and rawSentence[i]) */
  correctBreaks: number[];
  /** Concise classical rhythm rule (e.g. 发语词停顿/主谓停顿/对偶停顿) */
  ruleLabel: string;
  /** Optional map from formatted slash string (e.g. "自非/亭午夜分/不见曦月") to MC option letter */
  optionMap?: Record<string, string>;
  /** Canonical MC option letter when attached to a ChoiceQuestion */
  correctOptionLetter?: string;
}

export interface TranslateBlockSlot {
  sourceChunk: string;
  correctMeaning: string;
}

export interface TranslateBlocksWidgetSpec {
  kind: 'translate_blocks';
  /** Original classical Chinese sentence */
  sourceSentence: string;
  /** Ordered slots matching key classical words/phrases */
  slots: TranslateBlockSlot[];
  /** Tappable candidate meaning pills (correct meanings + plausible distractors) */
  wordBank: string[];
  /** Full canonical modern Chinese translation */
  canonicalTranslation: string;
  /** Canonical MC option letter when attached to a ChoiceQuestion */
  correctOptionLetter?: string;
}

export interface SentenceSurgeryFixOption {
  action: '删' | '换' | '调' | '补';
  label: string;
  fixedSentence: string;
}

export interface SentenceSurgeryWidgetSpec {
  kind: 'sentence_surgery';
  /** Original flawed sentence */
  flawedSentence: string;
  /** Candidate error categories (6 classic exam disease types) */
  diagnosisOptions: string[];
  /** Exact correct diagnosis label */
  correctDiagnosis: string;
  /** Candidate repair operations */
  fixOptions: SentenceSurgeryFixOption[];
  /** Index of the correct fix in fixOptions */
  correctFixIndex: number;
  /** Canonical MC option letter when attached to a ChoiceQuestion */
  correctOptionLetter?: string;
}

export interface FormulaSlotDef {
  slotTitle: string;
  options: string[];
  correctIndex: number;
}

export interface FormulaSlotsWidgetSpec {
  kind: 'formula_slots';
  /** Short reading excerpt or question focus */
  excerpt: string;
  /** Three scoring slots: technique/method + textual anchor + effect/theme */
  slots: [FormulaSlotDef, FormulaSlotDef, FormulaSlotDef];
  /** Canonical MC option letter when attached to a ChoiceQuestion */
  correctOptionLetter?: string;
}

export type ChineseWidgetSpec =
  | PauseSlashWidgetSpec
  | TranslateBlocksWidgetSpec
  | SentenceSurgeryWidgetSpec
  | FormulaSlotsWidgetSpec;

export interface ChineseWidgetResult {
  /** Standardized string ready to sync into BatchDraftAnswer.textVal */
  normalizedValue: string;
  /** True once all required slots/steps are completed */
  isComplete: boolean;
  /** True when the interactive state matches the canonical answer */
  isCorrect: boolean;
  /** Optional mapped option letter for ChoiceQuestion draft sync */
  mappedOptionLetter?: string;
}

export interface ChineseInteractiveWidgetProps {
  spec: ChineseWidgetSpec;
  /** Optional externally stored serialized draft value */
  value?: string;
  /** Lock interaction during review mode */
  disabled?: boolean;
  /** Reveal green/red correctness indicators only during post-submission review */
  showFeedback?: boolean;
  /** Emits standardized draft value whenever the student interacts */
  onChange: (result: ChineseWidgetResult) => void;
}

const CIRCLED_STEPS = ['①', '②', '③'] as const;

export function getChineseWidgetKindLabel(kind: ChineseWidgetSpec['kind']): string {
  switch (kind) {
    case 'pause_slash':
      return '文言点缝断句';
    case 'translate_blocks':
      return '文言词块拼译';
    case 'sentence_surgery':
      return '病句手术刀';
    case 'formula_slots':
      return '阅读三格踩分公式';
  }
}

export function formatPauseSlashSentence(rawSentence: string, breaks: readonly number[]): string {
  const chars = Array.from(rawSentence);
  const breakSet = new Set(breaks);
  const out: string[] = [];
  for (let i = 0; i < chars.length; i++) {
    if (i > 0 && breakSet.has(i)) {
      out.push('/');
    }
    out.push(chars[i] ?? '');
  }
  return out.join('');
}

export function formatChineseWidgetCanonical(spec: ChineseWidgetSpec): string {
  switch (spec.kind) {
    case 'pause_slash':
      return formatPauseSlashSentence(spec.rawSentence, spec.correctBreaks);
    case 'translate_blocks':
      return spec.canonicalTranslation;
    case 'sentence_surgery': {
      const fix = spec.fixOptions[spec.correctFixIndex];
      return fix
        ? `${spec.correctDiagnosis}｜${fix.action}：${fix.label}`
        : spec.correctDiagnosis;
    }
    case 'formula_slots': {
      const parts = spec.slots.map((slot, idx) => {
        const text = slot.options[slot.correctIndex] ?? '';
        return `${CIRCLED_STEPS[idx] ?? ''}${text}`;
      });
      return parts.join('｜');
    }
  }
}

function arraysEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function nullableArraysEqual(
  a: readonly (number | null)[],
  b: readonly (number | null)[]
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function parseTranslateBlocksFromValue(
  spec: TranslateBlocksWidgetSpec,
  value?: string
): Array<number | null> {
  const empty = spec.slots.map(() => null);
  if (!value) return empty;

  const tryMatch = (target: string): Array<number | null> | null => {
    if (!target) return null;
    const slotCount = spec.slots.length;
    const used = new Set<number>();
    const picked: number[] = [];

    const backtrack = (slotIdx: number, offset: number): boolean => {
      if (slotIdx === slotCount) {
        return offset === target.length;
      }
      for (let bankIdx = 0; bankIdx < spec.wordBank.length; bankIdx++) {
        if (used.has(bankIdx)) continue;
        const chunk = spec.wordBank[bankIdx] ?? '';
        if (chunk.length === 0) continue;
        if (target.startsWith(chunk, offset)) {
          used.add(bankIdx);
          picked.push(bankIdx);
          if (backtrack(slotIdx + 1, offset + chunk.length)) {
            return true;
          }
          picked.pop();
          used.delete(bankIdx);
        }
      }
      return false;
    };

    return backtrack(0, 0) ? picked : null;
  };

  const exact = tryMatch(value);
  if (exact) return exact;
  const trimmed = value.trim();
  if (trimmed !== value) {
    const trimmedMatch = tryMatch(trimmed);
    if (trimmedMatch) return trimmedMatch;
  }
  return empty;
}

function parseSentenceSurgeryFromValue(
  spec: SentenceSurgeryWidgetSpec,
  value?: string
): { diagnosis: string | null; fixIndex: number | null } {
  if (!value) return { diagnosis: null, fixIndex: null };
  const trimmed = value.trim();
  if (!trimmed) return { diagnosis: null, fixIndex: null };

  const sepIdx = trimmed.indexOf('｜') >= 0 ? trimmed.indexOf('｜') : trimmed.indexOf('|');
  if (sepIdx < 0) {
    const diagnosis = spec.diagnosisOptions.includes(trimmed) ? trimmed : null;
    return { diagnosis, fixIndex: null };
  }

  const rawDiag = trimmed.slice(0, sepIdx).trim();
  const rawFixPart = trimmed.slice(sepIdx + 1).trim();
  const diagnosis = spec.diagnosisOptions.includes(rawDiag) ? rawDiag : null;

  let fixIndex: number | null = null;
  for (let i = 0; i < spec.fixOptions.length; i++) {
    const fix = spec.fixOptions[i]!;
    const canonicalFix = `${fix.action}：${fix.label}`;
    const asciiFix = `${fix.action}:${fix.label}`;
    if (rawFixPart === canonicalFix || rawFixPart === asciiFix || rawFixPart === fix.label) {
      fixIndex = i;
      break;
    }
  }

  return { diagnosis, fixIndex };
}

function parseFormulaSlotsFromValue(
  spec: FormulaSlotsWidgetSpec,
  value?: string
): [number | null, number | null, number | null] {
  const empty: [number | null, number | null, number | null] = [null, null, null];
  if (!value) return empty;
  const trimmed = value.trim();
  if (!trimmed) return empty;

  const parts = trimmed.split(/[｜|]/).map((p) => p.trim());
  const result: [number | null, number | null, number | null] = [null, null, null];

  for (const slotIdx of [0, 1, 2] as const) {
    const rawPart = parts[slotIdx];
    if (!rawPart) continue;
    const prefix = CIRCLED_STEPS[slotIdx];
    const optText = rawPart.startsWith(prefix) ? rawPart.slice(prefix.length).trim() : rawPart;
    const matchedIdx = spec.slots[slotIdx].options.indexOf(optText);
    if (matchedIdx >= 0) {
      result[slotIdx] = matchedIdx;
    }
  }

  return result;
}

function parsePauseBreaksFromValue(rawSentence: string, value?: string): number[] {
  if (!value || !value.includes('/')) return [];
  const stripped = value.replace(/\s+/g, '');
  if (stripped.replace(/\//g, '') !== rawSentence) return [];
  const breaks: number[] = [];
  let charPos = 0;
  for (const ch of Array.from(stripped)) {
    if (ch === '/') {
      if (charPos > 0) breaks.push(charPos);
    } else {
      charPos += 1;
    }
  }
  return Array.from(new Set(breaks)).sort((x, y) => x - y);
}

/* ==================== 1. Pause Slash Widget ==================== */

const PauseSlashWidget: React.FC<{
  spec: PauseSlashWidgetSpec;
  value?: string;
  disabled: boolean;
  showFeedback: boolean;
  onChange: (result: ChineseWidgetResult) => void;
}> = ({ spec, value, disabled, showFeedback, onChange }) => {
  const chars = useMemo(() => Array.from(spec.rawSentence), [spec.rawSentence]);
  const sortedCorrect = useMemo(
    () => [...spec.correctBreaks].sort((a, b) => a - b),
    [spec.correctBreaks]
  );

  const [breaks, setBreaks] = useState<number[]>(() =>
    parsePauseBreaksFromValue(spec.rawSentence, value)
  );
  const [limitHint, setLimitHint] = useState<string | null>(null);

  useEffect(() => {
    setBreaks(parsePauseBreaksFromValue(spec.rawSentence, value));
    setLimitHint(null);
    // Only reset internal slash state when switching to a different question sentence.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.rawSentence]);

  const prevValueRef = React.useRef(value);
  useEffect(() => {
    const prevVal = prevValueRef.current;
    prevValueRef.current = value;
    if (!value) {
      if (prevVal) {
        setBreaks([]);
        setLimitHint(null);
      }
      return;
    }
    const parsed = parsePauseBreaksFromValue(spec.rawSentence, value);
    if (parsed.length > 0 && !arraysEqual(parsed, breaks)) {
      setBreaks(parsed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const emitState = (nextBreaks: number[]) => {
    const sorted = [...nextBreaks].sort((a, b) => a - b);
    const formatted = formatPauseSlashSentence(spec.rawSentence, sorted);
    const isComplete = sorted.length === spec.requiredSlashes;
    const isCorrect = isComplete && arraysEqual(sorted, sortedCorrect);
    const mappedFromMap = spec.optionMap?.[formatted];
    const mappedOptionLetter =
      mappedFromMap ?? (isCorrect ? spec.correctOptionLetter : undefined);
    onChange({
      normalizedValue: isComplete ? formatted : '',
      isComplete,
      isCorrect,
      mappedOptionLetter,
    });
  };

  const toggleGap = (gapIdx: number) => {
    if (disabled) return;
    setLimitHint(null);
    if (breaks.includes(gapIdx)) {
      const next = breaks.filter((b) => b !== gapIdx);
      setBreaks(next);
      emitState(next);
      return;
    }
    if (breaks.length >= spec.requiredSlashes) {
      setLimitHint(
        `本题共需划 ${spec.requiredSlashes} 处停顿，先轻点已有斜杠取消一处再改划。`
      );
      return;
    }
    const next = [...breaks, gapIdx].sort((a, b) => a - b);
    setBreaks(next);
    emitState(next);
  };

  const handleReset = () => {
    if (disabled) return;
    setBreaks([]);
    setLimitHint(null);
    emitState([]);
  };

  const previewText = formatPauseSlashSentence(spec.rawSentence, breaks);
  const isComplete = breaks.length === spec.requiredSlashes;
  const isCorrect = isComplete && arraysEqual(breaks, sortedCorrect);

  return (
    <div
      className="ch-widget ch-widget-pause"
      data-testid="chinese-widget-pause-slash"
      style={{
        background: 'var(--bg-paper)',
        border: '1.5px solid var(--border-soft)',
        borderRadius: 'var(--radius)',
        padding: '16px',
        marginTop: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          marginBottom: '12px',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
          <Slash size={18} color="#b45309" />
          <span>轻触字间缝隙划出 {spec.requiredSlashes} 处停顿</span>
          <span
            className="stat-pill"
            style={{
              padding: '3px 10px',
              fontSize: '0.82em',
              background: isComplete ? 'var(--emerald-soft)' : 'var(--amber-soft)',
              borderColor: isComplete ? '#5eead4' : '#fcd34d',
              color: isComplete ? 'var(--emerald-dark)' : '#92400e',
            }}
          >
            已划 {breaks.length} / {spec.requiredSlashes} 处
          </span>
        </div>
        {!disabled && breaks.length > 0 && (
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: '38px', padding: '4px 12px', fontSize: '0.85em' }}
            onClick={handleReset}
            data-testid="ch-widget-reset"
          >
            <RotateCcw size={15} /> 重划
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label="文言点缝断句区"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          rowGap: '12px',
          padding: '14px 12px',
          background: 'var(--bg-card)',
          borderRadius: '12px',
          border: '1.5px solid var(--border-soft)',
        }}
      >
        {chars.map((ch, idx) => {
          const gapIdx = idx + 1;
          const hasGapAfter = idx < chars.length - 1;
          const isActive = breaks.includes(gapIdx);
          const isCanonicalGap = sortedCorrect.includes(gapIdx);

          let gapBg = 'transparent';
          let gapBorder = '1.5px dashed #cbd5e1';
          let gapColor = '#94a3b8';

          if (showFeedback) {
            if (isActive && isCanonicalGap) {
              gapBg = 'var(--emerald-soft)';
              gapBorder = '2px solid var(--emerald)';
              gapColor = 'var(--emerald-dark)';
            } else if (isActive && !isCanonicalGap) {
              gapBg = 'var(--coral-soft)';
              gapBorder = '2px solid var(--coral)';
              gapColor = 'var(--coral)';
            } else if (!isActive && isCanonicalGap) {
              gapBg = 'var(--amber-soft)';
              gapBorder = '2px dashed var(--amber)';
              gapColor = '#b45309';
            }
          } else if (isActive) {
            gapBg = 'var(--amber-soft)';
            gapBorder = '2px solid var(--amber)';
            gapColor = '#b45309';
          }

          return (
            <React.Fragment key={`${ch}-${idx}`}>
              <span
                style={{
                  fontSize: '1.35em',
                  fontWeight: 800,
                  color: 'var(--ink-main)',
                  padding: '2px 3px',
                  userSelect: 'none',
                }}
              >
                {ch}
              </span>
              {hasGapAfter && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleGap(gapIdx)}
                  data-testid={`pause-gap-${gapIdx}`}
                  aria-pressed={isActive}
                  aria-label={`在「${ch}」与「${chars[idx + 1] ?? ''}」之间${isActive ? '取消' : '插入'}停顿`}
                  style={{
                    minWidth: '34px',
                    minHeight: '44px',
                    margin: '0 2px',
                    borderRadius: '10px',
                    border: gapBorder,
                    background: gapBg,
                    color: gapColor,
                    fontWeight: 900,
                    fontSize: '1.15em',
                    cursor: disabled ? 'default' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'transform 0.08s ease, background 0.12s ease',
                  }}
                >
                  {isActive || (showFeedback && isCanonicalGap) ? '/' : '·'}
                </button>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {limitHint && (
        <div
          role="status"
          style={{
            marginTop: '10px',
            fontSize: '0.88em',
            color: '#92400e',
            background: 'var(--amber-soft)',
            padding: '8px 12px',
            borderRadius: '10px',
            fontWeight: 600,
          }}
        >
          {limitHint}
        </div>
      )}

      <div
        style={{
          marginTop: '12px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          fontSize: '0.94em',
        }}
      >
        <div data-testid="pause-slash-preview" style={{ color: 'var(--ink-sub)', fontWeight: 700 }}>
          当前断句：<span style={{ color: 'var(--ink-main)' }}>{previewText}</span>
        </div>
        {showFeedback && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 800,
              color: isCorrect ? 'var(--emerald-dark)' : 'var(--coral)',
            }}
          >
            {isCorrect ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
            <span>
              标准断句：{formatPauseSlashSentence(spec.rawSentence, sortedCorrect)}（{spec.ruleLabel}）
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== 2. Translate Blocks Widget ==================== */

const TranslateBlocksWidget: React.FC<{
  spec: TranslateBlocksWidgetSpec;
  value?: string;
  disabled: boolean;
  showFeedback: boolean;
  onChange: (result: ChineseWidgetResult) => void;
}> = ({ spec, value, disabled, showFeedback, onChange }) => {
  const [slotBankIdx, setSlotBankIdx] = useState<Array<number | null>>(() =>
    parseTranslateBlocksFromValue(spec, value)
  );
  const [activeSlot, setActiveSlot] = useState<number>(() => {
    const initial = parseTranslateBlocksFromValue(spec, value);
    const firstEmpty = initial.findIndex((x) => x === null);
    return firstEmpty >= 0 ? firstEmpty : 0;
  });

  useEffect(() => {
    const parsed = parseTranslateBlocksFromValue(spec, value);
    setSlotBankIdx(parsed);
    const firstEmpty = parsed.findIndex((x) => x === null);
    setActiveSlot(firstEmpty >= 0 ? firstEmpty : 0);
    // Only reset internal slot state when switching to a different question sentence.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.sourceSentence, spec.slots]);

  const prevValueRef = React.useRef(value);
  useEffect(() => {
    const prevVal = prevValueRef.current;
    prevValueRef.current = value;
    if (!value) {
      if (prevVal) {
        setSlotBankIdx(spec.slots.map(() => null));
        setActiveSlot(0);
      }
      return;
    }
    const parsed = parseTranslateBlocksFromValue(spec, value);
    if (parsed.some((x) => x !== null) && !nullableArraysEqual(parsed, slotBankIdx)) {
      setSlotBankIdx(parsed);
      const firstEmpty = parsed.findIndex((x) => x === null);
      setActiveSlot(firstEmpty >= 0 ? firstEmpty : 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const emitState = (nextSlots: Array<number | null>) => {
    const isComplete = nextSlots.every((idx) => idx !== null);
    const meanings = nextSlots.map((idx) => (idx === null ? '' : (spec.wordBank[idx] ?? '')));
    const isCorrect =
      isComplete &&
      spec.slots.every((slot, i) => meanings[i] === slot.correctMeaning);
    const normalizedValue = isComplete ? meanings.join('') : '';
    onChange({
      normalizedValue,
      isComplete,
      isCorrect,
      mappedOptionLetter: isCorrect ? spec.correctOptionLetter : undefined,
    });
  };

  const usedBankIndices = useMemo(
    () => new Set(slotBankIdx.filter((i): i is number => i !== null)),
    [slotBankIdx]
  );

  const handlePickBank = (bankIdx: number) => {
    if (disabled || usedBankIndices.has(bankIdx)) return;
    const targetIdx =
      slotBankIdx[activeSlot] === null
        ? activeSlot
        : slotBankIdx.findIndex((x) => x === null);
    if (targetIdx < 0) return;

    const next = [...slotBankIdx];
    next[targetIdx] = bankIdx;
    setSlotBankIdx(next);

    const nextEmptyAfter = next.findIndex((x, i) => i > targetIdx && x === null);
    const nextEmptyAny = nextEmptyAfter >= 0 ? nextEmptyAfter : next.findIndex((x) => x === null);
    if (nextEmptyAny >= 0) {
      setActiveSlot(nextEmptyAny);
    }
    emitState(next);
  };

  const handleTapSlot = (slotIdx: number) => {
    if (disabled) return;
    if (slotBankIdx[slotIdx] !== null) {
      const next = [...slotBankIdx];
      next[slotIdx] = null;
      setSlotBankIdx(next);
      setActiveSlot(slotIdx);
      emitState(next);
    } else {
      setActiveSlot(slotIdx);
    }
  };

  const handleReset = () => {
    if (disabled) return;
    const empty = spec.slots.map(() => null);
    setSlotBankIdx(empty);
    setActiveSlot(0);
    emitState(empty);
  };

  const filledCount = slotBankIdx.filter((i) => i !== null).length;
  const isComplete = filledCount === spec.slots.length;
  const assembled = slotBankIdx
    .map((idx) => (idx === null ? '____' : (spec.wordBank[idx] ?? '')))
    .join('');

  return (
    <div
      className="ch-widget ch-widget-translate"
      data-testid="chinese-widget-translate-blocks"
      style={{
        background: 'var(--bg-paper)',
        border: '1.5px solid var(--border-soft)',
        borderRadius: 'var(--radius)',
        padding: '16px',
        marginTop: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          marginBottom: '12px',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
          <Layers size={18} color="#0f766e" />
          <span>按顺序点选下方词义泡泡，拼出准确直译</span>
          <span
            className="stat-pill"
            style={{
              padding: '3px 10px',
              fontSize: '0.82em',
              background: isComplete ? 'var(--emerald-soft)' : 'var(--blue-soft)',
              borderColor: isComplete ? '#5eead4' : '#93c5fd',
              color: isComplete ? 'var(--emerald-dark)' : 'var(--blue)',
            }}
          >
            已拼 {filledCount} / {spec.slots.length} 块
          </span>
        </div>
        {!disabled && filledCount > 0 && (
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: '38px', padding: '4px 12px', fontSize: '0.85em' }}
            onClick={handleReset}
            data-testid="ch-widget-reset"
          >
            <RotateCcw size={15} /> 清空重拼
          </button>
        )}
      </div>

      <div
        style={{
          fontSize: '0.96em',
          color: 'var(--ink-sub)',
          marginBottom: '12px',
          fontWeight: 700,
        }}
      >
        原句：<span style={{ color: 'var(--ink-main)' }}>{spec.sourceSentence}</span>
      </div>

      <div
        role="group"
        aria-label="词块译文槽位"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(132px, 1fr))',
          gap: '10px',
          marginBottom: '14px',
        }}
      >
        {spec.slots.map((slot, idx) => {
          const pickedIdx = slotBankIdx[idx];
          const pickedText = pickedIdx !== null && pickedIdx !== undefined ? spec.wordBank[pickedIdx] : null;
          const isCurrent = !disabled && idx === activeSlot && pickedText === null;
          const slotCorrect = pickedText === slot.correctMeaning;

          let borderColor = 'var(--border-soft)';
          let bgColor = 'var(--bg-card)';
          if (showFeedback) {
            borderColor = slotCorrect ? 'var(--emerald)' : 'var(--coral)';
            bgColor = slotCorrect ? 'var(--emerald-soft)' : 'var(--coral-soft)';
          } else if (isCurrent) {
            borderColor = 'var(--amber)';
            bgColor = 'var(--amber-soft)';
          } else if (pickedText !== null) {
            borderColor = 'var(--emerald)';
            bgColor = '#f0fdfa';
          }

          return (
            <button
              key={`${slot.sourceChunk}-${idx}`}
              type="button"
              disabled={disabled}
              onClick={() => handleTapSlot(idx)}
              data-testid={`translate-slot-${idx}`}
              style={{
                minHeight: '72px',
                padding: '10px',
                borderRadius: '12px',
                border: `2px solid ${borderColor}`,
                background: bgColor,
                textAlign: 'left',
                cursor: disabled ? 'default' : 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '6px',
              }}
            >
              <span
                style={{
                  fontSize: '0.8em',
                  fontWeight: 800,
                  color: '#92400e',
                  background: '#fef3c7',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  alignSelf: 'flex-start',
                }}
              >
                {slot.sourceChunk}
              </span>
              <span
                style={{
                  fontWeight: 700,
                  color: pickedText ? 'var(--ink-main)' : 'var(--ink-muted)',
                  fontSize: '0.94em',
                }}
              >
                {pickedText ?? '轻点下方泡泡填入'}
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="group"
        aria-label="备选古今词义泡泡"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          padding: '12px',
          background: 'var(--bg-card)',
          borderRadius: '12px',
          border: '1.5px solid var(--border-soft)',
        }}
      >
        {spec.wordBank.map((chip, bankIdx) => {
          const isUsed = usedBankIndices.has(bankIdx);
          return (
            <button
              key={`${chip}-${bankIdx}`}
              type="button"
              disabled={disabled || isUsed}
              onClick={() => handlePickBank(bankIdx)}
              data-testid={`translate-chip-${bankIdx}`}
              style={{
                minHeight: '44px',
                padding: '8px 14px',
                borderRadius: '999px',
                border: isUsed ? '1.5px dashed var(--border-soft)' : '1.5px solid #0f766e',
                background: isUsed ? 'var(--bg-soft)' : '#ffffff',
                color: isUsed ? 'var(--ink-muted)' : 'var(--ink-main)',
                fontWeight: 700,
                cursor: disabled || isUsed ? 'not-allowed' : 'pointer',
                opacity: isUsed ? 0.5 : 1,
              }}
            >
              {chip}
            </button>
          );
        })}
      </div>

      <div
        data-testid="translate-blocks-preview"
        style={{
          marginTop: '12px',
          fontSize: '0.92em',
          color: 'var(--ink-sub)',
          fontWeight: 700,
        }}
      >
        当前拼译：<span style={{ color: 'var(--ink-main)' }}>{assembled}</span>
      </div>

      {showFeedback && (
        <div
          style={{
            marginTop: '8px',
            fontSize: '0.92em',
            fontWeight: 800,
            color: 'var(--emerald-dark)',
          }}
        >
          标准直译：{spec.canonicalTranslation}
        </div>
      )}
    </div>
  );
};

/* ==================== 3. Sentence Surgery Widget ==================== */

const SentenceSurgeryWidget: React.FC<{
  spec: SentenceSurgeryWidgetSpec;
  value?: string;
  disabled: boolean;
  showFeedback: boolean;
  onChange: (result: ChineseWidgetResult) => void;
}> = ({ spec, value, disabled, showFeedback, onChange }) => {
  const [diagnosis, setDiagnosis] = useState<string | null>(
    () => parseSentenceSurgeryFromValue(spec, value).diagnosis
  );
  const [fixIndex, setFixIndex] = useState<number | null>(
    () => parseSentenceSurgeryFromValue(spec, value).fixIndex
  );

  useEffect(() => {
    const parsed = parseSentenceSurgeryFromValue(spec, value);
    setDiagnosis(parsed.diagnosis);
    setFixIndex(parsed.fixIndex);
    // Only reset internal surgery state when switching to a different flawed sentence.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.flawedSentence]);

  const prevValueRef = React.useRef(value);
  useEffect(() => {
    const prevVal = prevValueRef.current;
    prevValueRef.current = value;
    if (!value) {
      if (prevVal) {
        setDiagnosis(null);
        setFixIndex(null);
      }
      return;
    }
    const parsed = parseSentenceSurgeryFromValue(spec, value);
    if (
      (parsed.diagnosis !== null || parsed.fixIndex !== null) &&
      (parsed.diagnosis !== diagnosis || parsed.fixIndex !== fixIndex)
    ) {
      setDiagnosis(parsed.diagnosis);
      setFixIndex(parsed.fixIndex);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const emitState = (nextDiag: string | null, nextFix: number | null) => {
    const isComplete = nextDiag !== null && nextFix !== null;
    const fix = nextFix !== null ? spec.fixOptions[nextFix] : undefined;
    const isCorrect =
      isComplete && nextDiag === spec.correctDiagnosis && nextFix === spec.correctFixIndex;
    const normalizedValue =
      isComplete && fix ? `${nextDiag}｜${fix.action}：${fix.label}` : '';
    onChange({
      normalizedValue,
      isComplete,
      isCorrect,
      mappedOptionLetter: isCorrect ? spec.correctOptionLetter : undefined,
    });
  };

  const handleSelectDiagnosis = (diag: string) => {
    if (disabled) return;
    setDiagnosis(diag);
    emitState(diag, fixIndex);
  };

  const handleSelectFix = (idx: number) => {
    if (disabled) return;
    setFixIndex(idx);
    emitState(diagnosis, idx);
  };

  const handleReset = () => {
    if (disabled) return;
    setDiagnosis(null);
    setFixIndex(null);
    emitState(null, null);
  };

  const selectedFix = fixIndex !== null ? spec.fixOptions[fixIndex] : undefined;

  return (
    <div
      className="ch-widget ch-widget-surgery"
      data-testid="chinese-widget-sentence-surgery"
      style={{
        background: 'var(--bg-paper)',
        border: '1.5px solid var(--border-soft)',
        borderRadius: 'var(--radius)',
        padding: '16px',
        marginTop: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          marginBottom: '12px',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
          <Scissors size={18} color="#dc2626" />
          <span>病句手术刀：先诊病因，再选修复方案</span>
        </div>
        {!disabled && (diagnosis !== null || fixIndex !== null) && (
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: '38px', padding: '4px 12px', fontSize: '0.85em' }}
            onClick={handleReset}
            data-testid="ch-widget-reset"
          >
            <RotateCcw size={15} /> 重选
          </button>
        )}
      </div>

      <div
        style={{
          padding: '12px 14px',
          background: '#fff7ed',
          border: '1.5px solid #fed7aa',
          borderRadius: '12px',
          marginBottom: '14px',
          fontWeight: 700,
          color: '#9a3412',
        }}
      >
        原病句：{spec.flawedSentence}
      </div>

      <div style={{ marginBottom: '14px' }}>
        <div style={{ fontWeight: 800, fontSize: '0.9em', color: 'var(--ink-sub)', marginBottom: '8px' }}>
          第一步：轻点诊断病因
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {spec.diagnosisOptions.map((opt) => {
            const selected = diagnosis === opt;
            const isRightOpt = opt === spec.correctDiagnosis;
            let bg = 'var(--bg-card)';
            let border = 'var(--border-soft)';
            let color = 'var(--ink-main)';
            if (showFeedback) {
              if (isRightOpt) {
                bg = 'var(--emerald-soft)';
                border = 'var(--emerald)';
                color = 'var(--emerald-dark)';
              } else if (selected) {
                bg = 'var(--coral-soft)';
                border = 'var(--coral)';
                color = 'var(--coral)';
              }
            } else if (selected) {
              bg = 'var(--blue-soft)';
              border = 'var(--blue)';
              color = 'var(--blue)';
            }

            return (
              <button
                key={opt}
                type="button"
                disabled={disabled}
                onClick={() => handleSelectDiagnosis(opt)}
                data-testid={`surgery-diag-${opt}`}
                aria-pressed={selected}
                style={{
                  minHeight: '44px',
                  padding: '8px 14px',
                  borderRadius: '999px',
                  border: `2px solid ${border}`,
                  background: bg,
                  color,
                  fontWeight: 700,
                  cursor: disabled ? 'default' : 'pointer',
                }}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontWeight: 800,
            fontSize: '0.9em',
            color: 'var(--ink-sub)',
            marginBottom: '8px',
          }}
        >
          <Wrench size={15} />
          <span>第二步：选择手术操作（删 / 换 / 调 / 补）</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {spec.fixOptions.map((fix, idx) => {
            const selected = fixIndex === idx;
            const isRightOpt = idx === spec.correctFixIndex;
            let bg = 'var(--bg-card)';
            let border = 'var(--border-soft)';
            if (showFeedback) {
              if (isRightOpt) {
                bg = 'var(--emerald-soft)';
                border = 'var(--emerald)';
              } else if (selected) {
                bg = 'var(--coral-soft)';
                border = 'var(--coral)';
              }
            } else if (selected) {
              bg = '#f0fdfa';
              border = 'var(--emerald)';
            }

            return (
              <button
                key={`${fix.action}-${idx}`}
                type="button"
                disabled={disabled}
                onClick={() => handleSelectFix(idx)}
                data-testid={`surgery-fix-${idx}`}
                aria-pressed={selected}
                style={{
                  minHeight: '48px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: `2px solid ${border}`,
                  background: bg,
                  textAlign: 'left',
                  cursor: disabled ? 'default' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <span
                  style={{
                    flexShrink: 0,
                    padding: '2px 10px',
                    borderRadius: '8px',
                    fontWeight: 900,
                    fontSize: '0.85em',
                    background: 'var(--amber-soft)',
                    color: '#92400e',
                    border: '1px solid #fcd34d',
                  }}
                >
                  {fix.action}
                </span>
                <span style={{ fontWeight: 700, color: 'var(--ink-main)' }}>{fix.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {selectedFix && (
        <div
          data-testid="surgery-preview"
          style={{
            marginTop: '12px',
            padding: '10px 12px',
            borderRadius: '10px',
            background: 'var(--bg-card)',
            border: '1.5px solid var(--border-soft)',
            fontSize: '0.92em',
            fontWeight: 700,
            color: 'var(--ink-main)',
          }}
        >
          修改后效果：{selectedFix.fixedSentence}
        </div>
      )}
    </div>
  );
};

/* ==================== 4. Formula Slots Widget ==================== */

const FormulaSlotsWidget: React.FC<{
  spec: FormulaSlotsWidgetSpec;
  value?: string;
  disabled: boolean;
  showFeedback: boolean;
  onChange: (result: ChineseWidgetResult) => void;
}> = ({ spec, value, disabled, showFeedback, onChange }) => {
  const [picked, setPicked] = useState<[number | null, number | null, number | null]>(() =>
    parseFormulaSlotsFromValue(spec, value)
  );

  useEffect(() => {
    setPicked(parseFormulaSlotsFromValue(spec, value));
    // Only reset internal slot state when switching to a different reading excerpt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.excerpt]);

  const prevValueRef = React.useRef(value);
  useEffect(() => {
    const prevVal = prevValueRef.current;
    prevValueRef.current = value;
    if (!value) {
      if (prevVal) {
        setPicked([null, null, null]);
      }
      return;
    }
    const parsed = parseFormulaSlotsFromValue(spec, value);
    if (parsed.some((x) => x !== null) && !nullableArraysEqual(parsed, picked)) {
      setPicked(parsed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const emitState = (next: [number | null, number | null, number | null]) => {
    const isComplete = next[0] !== null && next[1] !== null && next[2] !== null;
    const isCorrect =
      isComplete &&
      next[0] === spec.slots[0].correctIndex &&
      next[1] === spec.slots[1].correctIndex &&
      next[2] === spec.slots[2].correctIndex;
    const normalizedValue = isComplete
      ? [0, 1, 2]
          .map((i) => {
            const slot = spec.slots[i as 0 | 1 | 2];
            const optIdx = next[i as 0 | 1 | 2];
            const txt = optIdx !== null ? (slot.options[optIdx] ?? '') : '';
            return `${CIRCLED_STEPS[i as 0 | 1 | 2]}${txt}`;
          })
          .join('｜')
      : '';

    onChange({
      normalizedValue,
      isComplete,
      isCorrect,
      mappedOptionLetter: isCorrect ? spec.correctOptionLetter : undefined,
    });
  };

  const handleSelect = (slotIdx: 0 | 1 | 2, optIdx: number) => {
    if (disabled) return;
    const next: [number | null, number | null, number | null] = [...picked];
    next[slotIdx] = optIdx;
    setPicked(next);
    emitState(next);
  };

  const handleReset = () => {
    if (disabled) return;
    const empty: [number | null, number | null, number | null] = [null, null, null];
    setPicked(empty);
    emitState(empty);
  };

  const filledCount = picked.filter((x) => x !== null).length;

  return (
    <div
      className="ch-widget ch-widget-formula"
      data-testid="chinese-widget-formula-slots"
      style={{
        background: 'var(--bg-paper)',
        border: '1.5px solid var(--border-soft)',
        borderRadius: 'var(--radius)',
        padding: '16px',
        marginTop: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          marginBottom: '12px',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
          <Sparkles size={18} color="#1d4ed8" />
          <span>阅读三格公式拼装：依次点选 3 个踩分点</span>
          <span
            className="stat-pill"
            style={{
              padding: '3px 10px',
              fontSize: '0.82em',
              background: filledCount === 3 ? 'var(--emerald-soft)' : 'var(--blue-soft)',
              borderColor: filledCount === 3 ? '#5eead4' : '#93c5fd',
              color: filledCount === 3 ? 'var(--emerald-dark)' : 'var(--blue)',
            }}
          >
            已选 {filledCount} / 3 格
          </span>
        </div>
        {!disabled && filledCount > 0 && (
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: '38px', padding: '4px 12px', fontSize: '0.85em' }}
            onClick={handleReset}
            data-testid="ch-widget-reset"
          >
            <RotateCcw size={15} /> 重拼
          </button>
        )}
      </div>

      <div
        style={{
          padding: '11px 14px',
          background: 'var(--bg-card)',
          borderLeft: '4px solid var(--blue)',
          borderRadius: '8px',
          marginBottom: '14px',
          color: 'var(--ink-main)',
          fontWeight: 600,
          fontSize: '0.95em',
        }}
      >
        {spec.excerpt}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {([0, 1, 2] as const).map((slotIdx) => {
          const slot = spec.slots[slotIdx];
          const chosenIdx = picked[slotIdx];
          return (
            <div
              key={slot.slotTitle}
              style={{
                padding: '12px',
                background: 'var(--bg-card)',
                borderRadius: '12px',
                border: '1.5px solid var(--border-soft)',
              }}
            >
              <div
                style={{
                  fontWeight: 800,
                  fontSize: '0.9em',
                  color: 'var(--ink-sub)',
                  marginBottom: '8px',
                }}
              >
                {CIRCLED_STEPS[slotIdx]} {slot.slotTitle}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {slot.options.map((opt, optIdx) => {
                  const selected = chosenIdx === optIdx;
                  const isRightOpt = optIdx === slot.correctIndex;
                  let bg = 'var(--bg-paper)';
                  let border = 'var(--border-soft)';
                  let color = 'var(--ink-main)';
                  if (showFeedback) {
                    if (isRightOpt) {
                      bg = 'var(--emerald-soft)';
                      border = 'var(--emerald)';
                      color = 'var(--emerald-dark)';
                    } else if (selected) {
                      bg = 'var(--coral-soft)';
                      border = 'var(--coral)';
                      color = 'var(--coral)';
                    }
                  } else if (selected) {
                    bg = 'var(--blue-soft)';
                    border = 'var(--blue)';
                    color = 'var(--blue)';
                  }

                  return (
                    <button
                      key={`${opt}-${optIdx}`}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleSelect(slotIdx, optIdx)}
                      data-testid={`formula-slot-${slotIdx}-opt-${optIdx}`}
                      aria-pressed={selected}
                      style={{
                        minHeight: '44px',
                        padding: '8px 14px',
                        borderRadius: '10px',
                        border: `2px solid ${border}`,
                        background: bg,
                        color,
                        fontWeight: 700,
                        textAlign: 'left',
                        cursor: disabled ? 'default' : 'pointer',
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div
        data-testid="formula-slots-preview"
        style={{
          marginTop: '12px',
          padding: '10px 12px',
          borderRadius: '10px',
          background: 'var(--bg-card)',
          border: '1.5px solid var(--border-soft)',
          fontSize: '0.92em',
          color: 'var(--ink-sub)',
          fontWeight: 700,
        }}
      >
        组装答案：
        <span style={{ color: 'var(--ink-main)' }}>
          {([0, 1, 2] as const)
            .map((idx) => {
              const chosen = picked[idx];
              const text = chosen !== null ? (spec.slots[idx].options[chosen] ?? '') : '（待选）';
              return `${CIRCLED_STEPS[idx]}${text}`;
            })
            .join(' ＋ ')}
        </span>
      </div>
    </div>
  );
};

/* ==================== Unified Public Entry ==================== */

export const ChineseInteractiveWidget: React.FC<ChineseInteractiveWidgetProps> = ({
  spec,
  value,
  disabled = false,
  showFeedback = false,
  onChange,
}) => {
  switch (spec.kind) {
    case 'pause_slash':
      return (
        <PauseSlashWidget
          spec={spec}
          value={value}
          disabled={disabled}
          showFeedback={showFeedback}
          onChange={onChange}
        />
      );
    case 'translate_blocks':
      return (
        <TranslateBlocksWidget
          spec={spec}
          value={value}
          disabled={disabled}
          showFeedback={showFeedback}
          onChange={onChange}
        />
      );
    case 'sentence_surgery':
      return (
        <SentenceSurgeryWidget
          spec={spec}
          value={value}
          disabled={disabled}
          showFeedback={showFeedback}
          onChange={onChange}
        />
      );
    case 'formula_slots':
      return (
        <FormulaSlotsWidget
          spec={spec}
          value={value}
          disabled={disabled}
          showFeedback={showFeedback}
          onChange={onChange}
        />
      );
  }
};
