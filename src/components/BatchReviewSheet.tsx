import React, { useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import type { BatchGradeSummary, BatchQuestionReviewItem } from '../core/batchQuiz';
import type {
  ChoiceQuestion,
  EnglishTypeQuestion,
  ExtendedKnowledgePoint,
  FillQuestion,
  HistoryHuntQuestion,
  OcclusionQuestion,
  PoetrySelfCheckQuestion,
} from '../core/types';
import { OCCLUSION_SVGS } from '../data/diagrams';
import { AppIcon } from './AppIcon';
import { MathText } from './MathText';

export interface BatchReviewSheetProps {
  title: string;
  subtitle?: string;
  summary: BatchGradeSummary;
  isRetryRound?: boolean;
  mathHelpIds?: readonly string[];
  knowledgeById?: Record<string, ExtendedKnowledgePoint>;
  onToggleMathHelp?: (questionId: string) => void;
  onUpdatePoetryWrongChars?: (questionId: string, wrongChars: string[]) => void;
  onSpeakWord?: (word: string, rate?: number) => void;
  onRetryWrong?: () => void;
  retryWrongCount?: number;
  onFinish: () => void;
  finishLabel: string;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const CIRCLED_NUMS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';

export const BatchReviewSheet: React.FC<BatchReviewSheetProps> = ({
  title,
  subtitle,
  summary,
  isRetryRound = false,
  mathHelpIds = [],
  knowledgeById,
  onToggleMathHelp,
  onUpdatePoetryWrongChars,
  onSpeakWord,
  onRetryWrong,
  retryWrongCount = 0,
  onFinish,
  finishLabel,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'wrong'>('all');

  const mathHelpSet = useMemo(() => new Set(mathHelpIds), [mathHelpIds]);

  const wrongCount = summary.wrongIds.length;
  const allCorrect = wrongCount === 0;
  const effectiveFilter = wrongCount === 0 ? 'all' : filterMode;

  const visibleItems = useMemo(() => {
    if (effectiveFilter === 'wrong') {
      return summary.items.filter((it) => !it.passed);
    }
    return summary.items;
  }, [summary.items, effectiveFilter]);

  const renderCardBody = (item: BatchQuestionReviewItem) => {
    const q = item.question;

    // === 1. CHOICE (MC / MULTI_MC / MATH_MC) ===
    if (q.kind === 'mc' || q.kind === 'multi_mc' || q.kind === 'math_mc') {
      const cq = q as ChoiceQuestion;
      const isMath = cq.subject === 'math';
      const picked = item.draft.selectedOpts ?? [];
      const correctSet = cq.answer.toUpperCase().split('');

      return (
        <div className="batch-review-body">
          <div className="batch-review-prompt">
            <MathText text={cq.prompt} />
          </div>
          {cq.figUrl && <img src={cq.figUrl} alt="题图" className="math-fig-img" />}

          <div className="batch-review-options">
            {cq.options.map((opt, idx) => {
              const letter = OPTION_LETTERS[idx]!;
              const isPicked = picked.includes(letter);
              const isCorrectOpt = correctSet.includes(letter);
              let cls = 'batch-review-opt';
              if (isMath) {
                // Math zero-solution guardrail: ONLY color student's own choice, NEVER reveal correct option!
                if (isPicked) {
                  cls += item.passed ? ' is-correct' : ' is-wrong';
                }
              } else {
                if (isCorrectOpt) cls += ' is-correct';
                else if (isPicked) cls += ' is-wrong';
              }

              return (
                <div key={letter} className={cls}>
                  <span className="batch-review-opt-letter">{letter}．</span>
                  <span className="batch-review-opt-text">
                    <MathText text={opt} />
                  </span>
                  <span className="batch-review-opt-tags">
                    {isPicked && <span className="batch-tag mine">你的选择</span>}
                    {!isMath && isCorrectOpt && <span className="batch-tag right">正确答案</span>}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="batch-review-compare">
            <span>
              你的选择：<strong>{picked.length > 0 ? picked.join('') : '（未作答）'}</strong>
            </span>
            {!isMath ? (
              <span>
                正确答案：<strong className="batch-ans-correct">{cq.answer}</strong>
              </span>
            ) : (
              <span className="batch-math-guard-note">
                {item.passed
                  ? '思路正确！'
                  : '数学不直接亮答案，可贴红标签留晚上一起讲清思路'}
              </span>
            )}
          </div>
        </div>
      );
    }

    // === 2. FILL / MATH_FILL ===
    if (q.kind === 'fill' || q.kind === 'math_fill') {
      const fq = q as FillQuestion;
      const isMath = fq.subject === 'math';
      const userText = item.draft.textVal?.trim() || '';

      return (
        <div className="batch-review-body">
          <div className="batch-review-prompt">
            <MathText text={fq.prompt} />
          </div>
          {fq.figUrl && <img src={fq.figUrl} alt="题图" className="math-fig-img" />}

          <div className="batch-review-compare">
            <span>
              你的填写：
              <strong className={item.passed ? 'batch-ans-correct' : 'batch-ans-wrong'}>
                {userText || '（未作答）'}
              </strong>
            </span>
            {!isMath ? (
              <span>
                规范答案：<strong className="batch-ans-correct">{fq.displayAnswer}</strong>
              </span>
            ) : (
              <span className="batch-math-guard-note">
                {item.passed
                  ? '计算准确！'
                  : '数学不直接亮标答，可贴红标签留晚上一起排查卡点'}
              </span>
            )}
          </div>
        </div>
      );
    }

    // === 3. OCCLUSION DIAGRAM ===
    if (q.kind === 'occlusion') {
      const oq = q as OcclusionQuestion;
      const svgMarkup = OCCLUSION_SVGS[oq.diagramId] ?? '';

      return (
        <div className="batch-review-body">
          <div className="batch-review-prompt">{oq.prompt}</div>

          {svgMarkup && (
            <div className="occlusion-wrap batch-review-diagram">
              <div
                className="diagram-svg-holder"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
              {oq.hotspots.map((h) => {
                const ok = Boolean(item.occResults?.[h.num]);
                const circled = CIRCLED_NUMS[h.num - 1] ?? `(${h.num})`;
                return (
                  <span
                    key={h.num}
                    className={`hotspot-pill ${ok ? 'solved' : 'missed'}`}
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
              const ok = Boolean(item.occResults?.[h.num]);
              const circled = CIRCLED_NUMS[h.num - 1] ?? `(${h.num})`;
              const userVal = item.draft.occAnswers?.[h.num]?.trim() || '（未填）';
              return (
                <div
                  key={h.num}
                  className={`batch-review-occ-row ${ok ? 'is-correct' : 'is-wrong'}`}
                >
                  <span className="batch-occ-num">{circled}</span>
                  <span className="batch-occ-mine">
                    你的填写：<strong>{userVal}</strong>
                  </span>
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

    // === 4. ENGLISH BLIND-TYPING ===
    if (q.kind === 'english_type') {
      const eq = q as EnglishTypeQuestion;
      const diff = item.englishDiff;
      const userText = item.draft.textVal?.trim() || '';

      return (
        <div className="batch-review-body">
          <div className="batch-review-prompt batch-review-eng-head">
            <div>
              <strong>{eq.chinese}</strong>
              {eq.syllables && <span className="batch-eng-syllables">（音节：{eq.syllables}）</span>}
            </div>
            {onSpeakWord && (
              <button
                type="button"
                className="btn btn-ghost batch-speak-btn"
                onClick={() => onSpeakWord(eq.word)}
              >
                <Volume2 size={16} /> 听发音
              </button>
            )}
          </div>

          <div className="batch-review-compare">
            <span>
              你的拼写：
              <strong className={item.passed ? 'batch-ans-correct' : 'batch-ans-wrong'}>
                {userText || '（未拼写）'}
              </strong>
            </span>
            <span>
              正确拼写：<strong className="batch-ans-correct">{eq.word}</strong>
            </span>
          </div>

          {diff && !item.passed && (
            <div className="batch-eng-diff" aria-label="逐字母拼写比对">
              {diff.items.map((cell, ci) => (
                <span
                  key={ci}
                  className={`batch-eng-char ${cell.status === 'match' ? 'ok' : 'bad'}`}
                  title={
                    cell.status === 'match'
                      ? '正确'
                      : cell.status === 'extra'
                        ? '多余字母'
                        : `应为 ${cell.expected ?? cell.char}`
                  }
                >
                  {cell.status === 'missing' ? cell.expected ?? cell.char : cell.char}
                </span>
              ))}
            </div>
          )}

          {eq.example && (
            <div className="batch-review-note">例句：{eq.example}</div>
          )}
        </div>
      );
    }

    // === 5. HISTORY OPEN-BOOK HUNT ===
    if (q.kind === 'history_hunt') {
      const hq = q as HistoryHuntQuestion;
      const trap = item.histTrap;
      const pickedIdx = item.draft.histChoiceIdx;
      const elapsedSec = item.draft.histElapsedSec;

      return (
        <div className="batch-review-body">
          <div className="batch-review-prompt">
            <div>{hq.prompt}</div>
            {typeof elapsedSec === 'number' && elapsedSec > 0 && (
              <div className="batch-review-clue">本次翻书用时：{elapsedSec} 秒</div>
            )}
          </div>

          {trap && (
            <div className="batch-review-options">
              <div className="batch-review-subprompt">{trap.prompt}</div>
              {trap.options.map((opt, idx) => {
                const isPicked = pickedIdx === idx;
                let cls = 'batch-review-opt';
                if (opt.isCorrect) cls += ' is-correct';
                else if (isPicked) cls += ' is-wrong';
                return (
                  <div key={idx} className={cls}>
                    <span className="batch-review-opt-letter">{idx + 1}．</span>
                    <span className="batch-review-opt-text">{opt.text}</span>
                    <span className="batch-review-opt-tags">
                      {isPicked && <span className="batch-tag mine">你的选择</span>}
                      {opt.isCorrect && <span className="batch-tag right">准确无坑</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="open-book-reveal-card" data-testid={`review-hist-reveal-${hq.id}`}>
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
            {trap?.why && (
              <div style={{ marginTop: 6 }}>
                <strong>辨析要点：</strong>
                {trap.why}
              </div>
            )}
          </div>
        </div>
      );
    }

    // === 6. POETRY SELF-CHECK ===
    const pq = q as PoetrySelfCheckQuestion;
    const wrongChars = item.poetryWrongChars ?? [];
    const alertChars = new Set(pq.radicalAlerts.map((a) => a.char));
    const poemLines = pq.targetSentence
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const toggleWrongChar = (ch: string) => {
      if (!onUpdatePoetryWrongChars) return;
      const exists = wrongChars.includes(ch);
      const next = exists ? wrongChars.filter((c) => c !== ch) : [...wrongChars, ch];
      onUpdatePoetryWrongChars(pq.id, next);
    };

    return (
      <div className="batch-review-body">
        <div className="batch-review-prompt">
          <strong>《{pq.workTitle}》</strong>（{pq.author}）— {pq.prompt}
        </div>

        <div className="batch-poetry-box" data-testid={`review-poetry-${pq.id}`}>
          <div className="batch-poetry-hint">
            <AppIcon name="pencil" size={15} />
            <span>
              请对照你刚刚在纸上默写的内容核对原诗；如有写错的字，点击下方对应汉字标红记录（没写错则无需点击）：
            </span>
          </div>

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
                    <button
                      key={ci}
                      type="button"
                      className={`batch-poetry-char ${markedWrong ? 'is-wrong' : ''} ${
                        isAlert ? 'is-alert' : ''
                      }`}
                      data-testid={`review-poetry-char-${pq.id}-${li}-${ci}`}
                      onClick={() => toggleWrongChar(ch)}
                    >
                      {ch}
                    </button>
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

          <div className="batch-review-compare">
            <span>
              本次自查结果：
              <strong className={wrongChars.length === 0 ? 'batch-ans-correct' : 'batch-ans-wrong'}>
                {wrongChars.length === 0
                  ? '全对无错字'
                  : `标出 ${wrongChars.length} 个错字：${wrongChars.join('、')}`}
              </strong>
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="batch-review-sheet" data-testid="batch-review-sheet">
      <div className="card batch-review-summary">
        <div className="batch-review-summary-top">
          <div className="batch-review-summary-left">
            <AppIcon name={allCorrect ? 'celebrate' : 'open-book'} size={34} />
            <div>
              <h2 className="batch-review-title">{title}</h2>
              {subtitle && <div className="batch-review-sub">{subtitle}</div>}
            </div>
          </div>

          <div className="batch-review-score-pills">
            <div className={`batch-score-pill ${allCorrect ? 'ok' : 'warm'}`}>
              <span className="batch-score-num">
                {summary.correctCount} / {summary.totalCount}
              </span>
              <span className="batch-score-lbl">答对题数</span>
            </div>
            <div className="batch-score-pill neutral">
              <span className="batch-score-num">{summary.accuracyPct}%</span>
              <span className="batch-score-lbl">{isRetryRound ? '复盘正确率' : '本组首作率'}</span>
            </div>
          </div>
        </div>

        <div className="batch-review-toolbar">
          <div className="batch-review-filters" role="group" aria-label="对答案筛选">
            <button
              type="button"
              className={`batch-filter-btn ${effectiveFilter === 'all' ? 'active' : ''}`}
              data-testid="review-filter-all"
              onClick={() => setFilterMode('all')}
            >
              全部 {summary.totalCount} 题
            </button>
            <button
              type="button"
              className={`batch-filter-btn ${effectiveFilter === 'wrong' ? 'active' : ''}`}
              data-testid="review-filter-wrong"
              disabled={wrongCount === 0}
              onClick={() => setFilterMode('wrong')}
            >
              只看错题（{wrongCount}）
            </button>
          </div>
          <span className="batch-review-tip">每题均附原题题干，核对清楚后再往下走</span>
        </div>
      </div>

      <div className="batch-review-list">
        {visibleItems.map((item) => {
          const q = item.question;
          const isMath = q.subject === 'math';
          const isPinned = isMath && (mathHelpSet.has(q.id) || item.mathPinned);
          const kp = !isMath && q.kpId ? knowledgeById?.[q.kpId] : undefined;

          return (
            <article
              key={q.id}
              className={`card batch-review-card ${
                item.passed ? 'is-passed' : isPinned ? 'is-pinned' : 'is-wrong'
              }`}
              data-testid={`review-item-${q.id}`}
            >
              <div className="batch-review-card-head">
                <div className="batch-review-card-meta">
                  <span className="batch-review-num">第 {item.index + 1} 题</span>
                  <span className="batch-review-tag">{q.tag}</span>
                </div>

                <div className="batch-review-card-status">
                  {item.passed ? (
                    <span className="batch-status-badge ok">
                      <AppIcon name="check" size={14} /> 答对
                    </span>
                  ) : isPinned ? (
                    <span className="batch-status-badge pinned">
                      <AppIcon name="pin" size={14} /> 已贴红标签
                    </span>
                  ) : (
                    <span className="batch-status-badge wrong">
                      <AppIcon name="cross" size={14} /> 需对照复盘
                    </span>
                  )}
                </div>
              </div>

              {renderCardBody(item)}

              {isMath && onToggleMathHelp && (
                <div className="batch-review-math-actions">
                  <button
                    type="button"
                    className={`btn ${isPinned ? 'btn-amber' : 'btn-ghost'}`}
                    data-testid={`review-math-help-${q.id}`}
                    onClick={() => onToggleMathHelp(q.id)}
                  >
                    <AppIcon name="pin" size={15} />
                    <span>{isPinned ? '已贴红标签（晚间一起讲）' : '贴红标签留晚上一起讲'}</span>
                  </button>
                </div>
              )}

              {!isMath && q.explanation && (
                <div className="batch-review-explanation">
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
                    <AppIcon name="bulb" size={15} /> 解析：
                  </strong>
                  <span>{q.explanation}</span>
                </div>
              )}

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
                        <strong>核心公式/规律：</strong>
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
            </article>
          );
        })}
      </div>

      <div className="card batch-review-footer">
        {onRetryWrong && retryWrongCount > 0 && !isRetryRound && (
          <button
            type="button"
            className="quest-btn-3d amber"
            data-testid="btn-review-retry-wrong"
            onClick={onRetryWrong}
          >
            <AppIcon name="lightning" size={18} />
            <span>顺手把这 {retryWrongCount} 道错题再做 1 遍</span>
          </button>
        )}

        <button
          type="button"
          className="quest-btn-3d primary"
          data-testid="btn-review-finish"
          onClick={onFinish}
        >
          <AppIcon name="check" size={18} />
          <span>{finishLabel}</span>
        </button>
      </div>
    </div>
  );
};
