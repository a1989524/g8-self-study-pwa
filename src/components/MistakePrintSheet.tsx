import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Lock, Printer, ShieldAlert, Unlock, X } from 'lucide-react';
import type {
  ChoiceQuestion,
  DrillQuestion,
  EnglishTypeQuestion,
  FillQuestion,
  HistoryHuntQuestion,
  MathFormulaTip,
  MistakeRecord,
  OcclusionQuestion,
  PoetrySelfCheckQuestion,
  SubjectKey,
} from '../core/types';
import { formatCorrectAnswerText } from '../core/mistakeBook';
import { OCCLUSION_SVGS } from '../data/diagrams';
import { MATH_FORMULA_TIPS, getMathTipForQuestions } from '../data/microLessonsExtra';
import { MathText } from './MathText';

export interface MistakePrintItem {
  record: MistakeRecord;
  question: DrillQuestion;
  levelTitle?: string;
}

export interface MistakePrintSheetProps {
  open: boolean;
  items: MistakePrintItem[];
  scopeLabel: string;
  mathUnlocked: boolean;
  suppressEsc?: boolean;
  unlockCancelSignal?: number;
  onRequestMathUnlock: () => void;
  onClose: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const CIRCLED_NUMS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';

const SUBJECT_LABELS: Record<SubjectKey, string> = {
  bio: '生物',
  geo: '地理',
  history: '历史',
  physics: '物理',
  english: '英语',
  chinese: '语文',
  math: '数学',
};

function getQuestionCodeBadge(q: DrillQuestion): string {
  if ((q.kind === 'math_mc' || q.kind === 'math_fill') && q.paperCode && q.qNo !== undefined) {
    return `${q.paperCode} · Q${q.qNo}`;
  }
  return q.id;
}

function formatPrintDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function matchMathTipForPrint(q: DrillQuestion): MathFormulaTip {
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

const MISTAKE_PRINT_STYLES = `
.mistake-print-overlay {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(15, 23, 42, 0.56);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  overflow-y: auto;
}

.mistake-print-modal-shell {
  width: 100%;
  max-width: 860px;
  max-height: calc(100vh - 32px);
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: var(--bg-card, #ffffff);
  border: 2px solid var(--border-soft, #e3ddd0);
  border-radius: 20px;
  padding: 20px 22px;
  box-shadow: 0 20px 44px rgba(15, 23, 42, 0.24);
  overflow: hidden;
}

.mistake-print-controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex-shrink: 0;
}

.mistake-print-options {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 16px;
  border-radius: 14px;
  background: #faf7f0;
  border: 1.5px solid #e3ddd0;
}

.mistake-print-check-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  cursor: pointer;
  font-size: 0.94em;
  font-weight: 700;
  color: var(--ink-main, #1e293b);
  line-height: 1.45;
}

.mistake-print-check-row.is-disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.mistake-print-check-row input[type="checkbox"] {
  width: 20px;
  height: 20px;
  margin-top: 2px;
  flex-shrink: 0;
  accent-color: #0f766e;
}

.mistake-print-sub-row {
  margin-left: 28px;
  padding: 10px 12px;
  border-radius: 12px;
  background: #ffffff;
  border: 1.5px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mistake-print-sub-row.is-locked {
  background: #fff7ed;
  border-color: #fdba74;
}

.mistake-print-lock-note {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 0.86em;
  color: #9a3412;
  line-height: 1.45;
}

.mistake-print-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.mistake-print-summary-meta {
  font-size: 0.88em;
  color: var(--ink-sub, #475569);
  font-weight: 600;
}

.mistake-print-action-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.mistake-print-preview-frame {
  flex: 1 1 auto;
  min-height: 200px;
  overflow-y: auto;
  padding: 18px;
  border-radius: 14px;
  border: 1.5px solid #cbd5e1;
  background: #f1f5f9;
}

.mistake-print-root {
  background: #ffffff;
  color: #000000;
  padding: 22px 24px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-size: 14px;
  line-height: 1.65;
}

.mistake-print-header {
  border-bottom: 2px solid #000000;
  padding-bottom: 12px;
  margin-bottom: 16px;
}

.mistake-print-title {
  margin: 0 0 6px;
  font-size: 20px;
  font-weight: 800;
  color: #000000;
  letter-spacing: 0.02em;
}

.mistake-print-meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  font-size: 13px;
  color: #111827;
}

.mistake-print-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.mistake-print-item {
  border: 1px solid #1f2937;
  border-radius: 6px;
  padding: 12px 14px;
  break-inside: avoid;
  page-break-inside: avoid;
  background: #ffffff;
}

.mistake-print-item-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px dashed #9ca3af;
  font-size: 12.5px;
  color: #111827;
}

.mistake-print-qnum {
  font-weight: 800;
  font-size: 14px;
}

.mistake-print-tag {
  border: 1px solid #374151;
  border-radius: 4px;
  padding: 1px 6px;
  font-weight: 700;
}

.mistake-print-prompt {
  font-size: 14.5px;
  font-weight: 600;
  color: #000000;
  margin-bottom: 8px;
  word-break: break-word;
}

.mistake-print-fig {
  display: block;
  max-width: 100%;
  max-height: 220px;
  object-fit: contain;
  margin: 8px 0;
  border: 1px solid #d1d5db;
  padding: 4px;
  background: #ffffff;
  filter: grayscale(100%) contrast(1.2);
}

.mistake-print-svg-box {
  margin: 8px 0;
  border: 1px solid #374151;
  border-radius: 4px;
  padding: 8px;
  background: #ffffff;
}

.mistake-print-svg-box svg {
  width: 100%;
  height: auto;
  max-height: 220px;
  display: block;
  filter: grayscale(100%) contrast(1.15);
}

.mistake-print-occ-blanks {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 16px;
  margin-top: 8px;
  font-size: 13px;
}

.mistake-print-options-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 16px;
  margin: 8px 0 4px;
}

.mistake-print-opt {
  font-size: 13.5px;
  color: #000000;
  word-break: break-word;
}

.mistake-print-work-area {
  margin-top: 10px;
  padding-top: 4px;
}

.mistake-print-work-label {
  font-size: 12px;
  color: #374151;
  margin-bottom: 4px;
}

.mistake-print-line {
  height: 26px;
  border-bottom: 1px dashed #6b7280;
}

.mistake-print-answers {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 2px solid #000000;
  break-before: page;
  page-break-before: always;
}

.mistake-print-answers-title {
  margin: 0 0 10px;
  font-size: 17px;
  font-weight: 800;
  color: #000000;
}

.mistake-print-answer-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mistake-print-answer-row {
  border-bottom: 1px dotted #9ca3af;
  padding-bottom: 8px;
  break-inside: avoid;
  page-break-inside: avoid;
  font-size: 13.5px;
}

.mistake-print-answer-locked {
  font-style: italic;
  color: #374151;
}

.mistake-print-answer-note {
  margin-top: 4px;
  font-size: 12.5px;
  color: #1f2937;
}

@media (max-width: 640px) {
  .mistake-print-modal-shell {
    padding: 14px;
  }

  .mistake-print-options-grid,
  .mistake-print-occ-blanks {
    grid-template-columns: 1fr;
  }
}

@page {
  size: A4 portrait;
  margin: 14mm 14mm 16mm 14mm;
}

@media print {
  body.mistake-print-active > *:not(.mistake-print-overlay):not(.mistake-print-root) {
    display: none !important;
  }

  html,
  body {
    background: #ffffff !important;
    color: #000000 !important;
    overflow: visible !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
  }

  .mistake-print-overlay {
    position: static !important;
    inset: auto !important;
    display: block !important;
    background: transparent !important;
    padding: 0 !important;
    margin: 0 !important;
    overflow: visible !important;
    height: auto !important;
  }

  .mistake-print-modal-shell {
    position: static !important;
    max-width: none !important;
    max-height: none !important;
    overflow: visible !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    padding: 0 !important;
    margin: 0 !important;
    background: #ffffff !important;
  }

  .mistake-print-no-print {
    display: none !important;
  }

  .mistake-print-preview-frame {
    max-height: none !important;
    overflow: visible !important;
    border: none !important;
    border-radius: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
  }

  .mistake-print-root {
    display: block !important;
    width: 100% !important;
    border: none !important;
    border-radius: 0 !important;
    padding: 0 !important;
    color: #000000 !important;
    background: #ffffff !important;
  }
}
`;

export const MistakePrintSheet: React.FC<MistakePrintSheetProps> = ({
  open,
  items,
  scopeLabel,
  mathUnlocked,
  suppressEsc = false,
  unlockCancelSignal,
  onRequestMathUnlock,
  onClose,
}) => {
  const [includeAnswerLines, setIncludeAnswerLines] = useState(true);
  const [includeAnswersPage, setIncludeAnswersPage] = useState(true);
  const [includeMathAnswers, setIncludeMathAnswers] = useState(false);
  const pendingUnlockMathRef = useRef(false);
  const prevSuppressEscRef = useRef(suppressEsc);

  const mathItemCount = useMemo(
    () => items.filter((it) => it.question.subject === 'math').length,
    [items]
  );
  const hasMathItems = mathItemCount > 0;
  const effectiveIncludeMathAnswers = mathUnlocked && includeMathAnswers;
  const printDate = useMemo(() => formatPrintDate(), []);

  // Scope @media print isolation strictly to when MistakePrintSheet is open
  useEffect(() => {
    if (typeof document === 'undefined' || !document.body) return;
    if (open) {
      document.body.classList.add('mistake-print-active');
    } else {
      document.body.classList.remove('mistake-print-active');
    }
    return () => {
      document.body.classList.remove('mistake-print-active');
    };
  }, [open]);

  // Clear pending print math unlock intent immediately on sheet close
  useEffect(() => {
    if (!open) {
      pendingUnlockMathRef.current = false;
    }
  }, [open]);

  // Clear pending print math unlock intent immediately when ParentGate is canceled
  useEffect(() => {
    if (unlockCancelSignal !== undefined && unlockCancelSignal > 0) {
      pendingUnlockMathRef.current = false;
    }
  }, [unlockCancelSignal]);

  // Also clear pending unlock intent if ParentGate overlay closes without unlocking
  useEffect(() => {
    if (prevSuppressEscRef.current && !suppressEsc && !mathUnlocked) {
      pendingUnlockMathRef.current = false;
    }
    prevSuppressEscRef.current = suppressEsc;
  }, [suppressEsc, mathUnlocked]);

  // Automatically re-lock math answers whenever parent unlock expires or is manually revoked
  useEffect(() => {
    if (!mathUnlocked) {
      setIncludeMathAnswers(false);
    } else if (pendingUnlockMathRef.current) {
      pendingUnlockMathRef.current = false;
      if (open) {
        setIncludeMathAnswers(true);
      }
    }
  }, [mathUnlocked, open]);

  useEffect(() => {
    if (!open || suppressEsc) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, suppressEsc, onClose]);

  if (!open) return null;

  const handleRequestUnlockForPrint = () => {
    pendingUnlockMathRef.current = true;
    onRequestMathUnlock();
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const renderPrintQuestionBody = (q: DrillQuestion) => {
    if (q.kind === 'mc' || q.kind === 'multi_mc' || q.kind === 'math_mc') {
      const cq = q as ChoiceQuestion;
      return (
        <>
          <div className="mistake-print-prompt">
            <MathText text={cq.prompt} />
          </div>
          {cq.figUrl && <img src={cq.figUrl} alt="错题题图" className="mistake-print-fig" />}
          <div className="mistake-print-options-grid">
            {cq.options.map((opt, idx) => (
              <div key={OPTION_LETTERS[idx] ?? idx} className="mistake-print-opt">
                <strong>{OPTION_LETTERS[idx] ?? `${idx + 1}`}. </strong>
                <MathText text={opt} />
              </div>
            ))}
          </div>
        </>
      );
    }

    if (q.kind === 'fill' || q.kind === 'math_fill') {
      const fq = q as FillQuestion;
      return (
        <>
          <div className="mistake-print-prompt">
            <MathText text={fq.prompt} />
          </div>
          {fq.figUrl && <img src={fq.figUrl} alt="错题题图" className="mistake-print-fig" />}
        </>
      );
    }

    if (q.kind === 'occlusion') {
      const oq = q as OcclusionQuestion;
      const svgMarkup = OCCLUSION_SVGS[oq.diagramId] ?? '';
      return (
        <>
          <div className="mistake-print-prompt">
            {oq.prompt}（{oq.diagramTitle}）
          </div>
          {svgMarkup && (
            <div
              className="mistake-print-svg-box"
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          )}
          <div className="mistake-print-occ-blanks">
            {oq.hotspots.map((h) => {
              const circled = CIRCLED_NUMS[h.num - 1] ?? `(${h.num})`;
              return (
                <div key={h.num}>
                  {circled} ________________________
                </div>
              );
            })}
          </div>
        </>
      );
    }

    if (q.kind === 'english_type') {
      const eq = q as EnglishTypeQuestion;
      return (
        <div className="mistake-print-prompt">
          根据汉语写出英文单词：<strong>{eq.chinese}</strong>
          {eq.syllables ? `（音节提示：${eq.syllables}）` : ''}
        </div>
      );
    }

    if (q.kind === 'history_hunt') {
      const hq = q as HistoryHuntQuestion;
      return (
        <div className="mistake-print-prompt">
          开卷定位与史实复查：{hq.prompt}（请写明课本单元课题与核心史实）
        </div>
      );
    }

    const pq = q as PoetrySelfCheckQuestion;
    return (
      <div className="mistake-print-prompt">
        名句手写默写：《{pq.workTitle}》（{pq.author}）— {pq.prompt}
      </div>
    );
  };

  const getWorkLineCount = (q: DrillQuestion): number => {
    if (q.subject === 'math') return 3;
    if (q.kind === 'poetry_self_check' || q.kind === 'history_hunt') return 2;
    if (q.kind === 'occlusion') return 1;
    if (q.kind === 'fill' || q.kind === 'english_type') return 2;
    return 1;
  };

  const renderTrailingAnswerRow = (item: MistakePrintItem, idx: number) => {
    const q = item.question;
    const code = getQuestionCodeBadge(q);
    const subjLabel = SUBJECT_LABELS[q.subject];

    // STRICT MATH ZERO-SPOILER GATE: never render math answers unless parent unlocked AND explicitly checked
    if (q.subject === 'math') {
      if (!effectiveIncludeMathAnswers) {
        return (
          <div key={q.id} className="mistake-print-answer-row">
            <div>
              <strong>
                {idx + 1}. [{subjLabel} · {code}]
              </strong>{' '}
              <span className="mistake-print-answer-locked">
                数学参考答案已隐藏（请由家长通过密码解锁并勾选“包含数学参考答案”后打印）
              </span>
            </div>
          </div>
        );
      }

      const tip = matchMathTipForPrint(q);
      return (
        <div key={q.id} className="mistake-print-answer-row">
          <div>
            <strong>
              {idx + 1}. [{subjLabel} · {code}] 参考答案：
            </strong>
            <MathText text={formatCorrectAnswerText(q)} />
          </div>
          <div className="mistake-print-answer-note">
            通法提示（{tip.title}）：<MathText text={tip.firstStepHint} />
          </div>
        </div>
      );
    }

    const answerText = formatCorrectAnswerText(q);
    let extraNote: string | null = null;
    if (q.kind === 'history_hunt') {
      extraNote = `课本定位：${q.unitLesson}（${q.yearOrPeriod}）；防坑：${q.trapNote}`;
    } else if (q.kind === 'poetry_self_check' && q.radicalAlerts.length > 0) {
      extraNote = `易错偏旁：${q.radicalAlerts.map((a) => `「${a.char}」${a.note}`).join('；')}`;
    } else if (q.kind === 'english_type' && q.example) {
      extraNote = `例句：${q.example}`;
    } else if (q.explanation) {
      extraNote = `解析：${q.explanation}`;
    }

    return (
      <div key={q.id} className="mistake-print-answer-row">
        <div>
          <strong>
            {idx + 1}. [{subjLabel} · {code}] 参考答案：
          </strong>
          <MathText text={answerText} />
        </div>
        {extraNote && <div className="mistake-print-answer-note">{extraNote}</div>}
      </div>
    );
  };

  const modalContent = (
    <div
      className="mistake-print-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="打印 A4 错题卷配置"
      data-testid="mistake-print-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <style>{MISTAKE_PRINT_STYLES}</style>

      <div className="mistake-print-modal-shell">
        <div className="mistake-print-controls mistake-print-no-print">
          <div className="modal-header" style={{ marginBottom: 0 }}>
            <div className="pin-modal-title">
              <Printer size={20} color="#0f766e" />
              <span>打印 A4 错题专项卷（0 外部依赖）</span>
            </div>
            <button
              type="button"
              className="btn btn-ghost modal-close-btn"
              aria-label="关闭打印弹窗"
              data-testid="btn-close-print-modal"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>

          <div className="mistake-print-options">
            <label className="mistake-print-check-row">
              <input
                type="checkbox"
                checked={includeAnswerLines}
                data-testid="print-opt-answer-lines"
                onChange={(e) => setIncludeAnswerLines(e.target.checked)}
              />
              <span>保留留白作答区（每题下方附横线草稿 / 默写栏，适合脱屏纸笔重做）</span>
            </label>

            <label className="mistake-print-check-row">
              <input
                type="checkbox"
                checked={includeAnswersPage}
                data-testid="print-opt-answers-page"
                onChange={(e) => setIncludeAnswersPage(e.target.checked)}
              />
              <span>附独立尾页参考答案（自动分页，家长可沿尾页单独裁开核对）</span>
            </label>

            {includeAnswersPage && hasMathItems && (
              <div
                className={`mistake-print-sub-row ${!mathUnlocked ? 'is-locked' : ''}`}
              >
                <label
                  className={`mistake-print-check-row ${!mathUnlocked ? 'is-disabled' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={effectiveIncludeMathAnswers}
                    disabled={!mathUnlocked}
                    data-testid="print-opt-math-answers"
                    onChange={(e) => {
                      if (!mathUnlocked) return;
                      setIncludeMathAnswers(e.target.checked);
                    }}
                  />
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {mathUnlocked ? <Unlock size={15} color="#0f766e" /> : <Lock size={15} color="#c2410c" />}
                    <span>尾页答案包含数学参考答案（当前含 {mathItemCount} 道数学题）</span>
                  </span>
                </label>

                {!mathUnlocked && (
                  <div className="mistake-print-lock-note">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <ShieldAlert size={16} color="#c2410c" />
                      <span>数学答案受家长密码门禁保护，未解锁时尾页仅打印非数学题答案。</span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-amber"
                      style={{ minHeight: 38, padding: '6px 12px', fontSize: '0.88em' }}
                      data-testid="btn-print-unlock-math"
                      onClick={handleRequestUnlockForPrint}
                    >
                      <Lock size={14} /> 先通过家长密码解锁
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mistake-print-actions">
            <span className="mistake-print-summary-meta">
              <FileText size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
              范围：{scopeLabel} · 共 {items.length} 题 · 日期 {printDate}
            </span>
            <div className="mistake-print-action-btns">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={onClose}
              >
                取消
              </button>
              <button
                type="button"
                className="btn btn-primary"
                data-testid="btn-trigger-print"
                disabled={items.length === 0}
                onClick={handlePrint}
              >
                <Printer size={17} /> 直接打印 / 存为 PDF
              </button>
            </div>
          </div>
        </div>

        <div className="mistake-print-preview-frame" aria-label="A4 打印预览区">
          <div className="mistake-print-root" data-testid="mistake-print-root">
            <header className="mistake-print-header">
              <h1 className="mistake-print-title">八上全科错题专项重练卷</h1>
              <div className="mistake-print-meta-row">
                <span>打印日期：{printDate}</span>
                <span>学科 / 范围：{scopeLabel}</span>
                <span>题量：共 {items.length} 题</span>
                <span>姓名：____________</span>
                <span>复核签字：____________</span>
              </div>
            </header>

            <section className="mistake-print-list" aria-label="错题题目区">
              {items.map((item, idx) => {
                const q = item.question;
                const lineCount = getWorkLineCount(q);
                return (
                  <article key={q.id} className="mistake-print-item">
                    <div className="mistake-print-item-head">
                      <span className="mistake-print-qnum">第 {idx + 1} 题</span>
                      <span className="mistake-print-tag">{SUBJECT_LABELS[q.subject]}</span>
                      <span className="mistake-print-tag">{getQuestionCodeBadge(q)}</span>
                      {item.levelTitle && <span>来源：{item.levelTitle}</span>}
                      <span>累计错 {item.record.wrongCount} 次</span>
                    </div>

                    {renderPrintQuestionBody(q)}

                    {includeAnswerLines && (
                      <div className="mistake-print-work-area">
                        <div className="mistake-print-work-label">
                          {q.subject === 'math' ? '演算与作答区：' : '纸笔作答区：'}
                        </div>
                        {Array.from({ length: lineCount }).map((_, li) => (
                          <div key={li} className="mistake-print-line" />
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </section>

            {includeAnswersPage && (
              <section
                className="mistake-print-answers"
                data-testid="mistake-print-answers-page"
                aria-label="独立尾页参考答案区"
              >
                <h2 className="mistake-print-answers-title">
                  独立尾页 · 参考答案与核对单（{scopeLabel} · {printDate}）
                </h2>
                <div className="mistake-print-answer-list">
                  {items.map((item, idx) => renderTrailingAnswerRow(item, idx))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
};
