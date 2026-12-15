import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { DrillRunner } from '../src/components/drills/DrillRunner';
import { CHINESE8A_POETRY_CARDS } from '../src/data/chinese8a';
import type { ChoiceQuestion } from '../src/core/types';

// Enable React 19 act environment for jsdom
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

describe('[BATCH-DRILL] DrillRunner 全答完统一交卷核对（含原题题干）与错题再练闭环', () => {
  it('多题专测先全部作答（中途不泄答案），交卷后展示带原题题干的核对单，支持只看错题、顺手重做错题并按首轮准确结算', () => {
    const q1: ChoiceQuestion = {
      id: 'TEST-BATCH-01',
      subject: 'bio',
      blockId: 'block1_biogeo',
      kind: 'mc',
      chapter: '测试',
      tag: '批量核对回归1',
      prompt: '第一题原题干：选 B 才算对',
      options: ['错误项 A', '正确项 B', '错误项 C', '错误项 D'],
      answer: 'B',
      explanation: '第一题解析说明 B 正确',
    };
    const q2: ChoiceQuestion = {
      id: 'TEST-BATCH-02',
      subject: 'bio',
      blockId: 'block1_biogeo',
      kind: 'mc',
      chapter: '测试',
      tag: '批量核对回归2',
      prompt: '第二题原题干：选 C 才算对',
      options: ['错项 A', '错项 B', '正确项 C', '错项 D'],
      answer: 'C',
    };

    const onComplete = vi.fn();
    const onCardReviewed = vi.fn();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(DrillRunner, {
          blockId: 'block1_biogeo',
          blockTitle: '批量测试块',
          paperTip: 'tip',
          dateKey: '2026-12-15',
          queue: [q1, q2],
          isT1ReviewBonus: false,
          soundEnabled: false,
          speechRate: 0.85,
          skipBlindGuess: true,
          minPageDwellSec: 0,
          onCardReviewed,
          onComplete,
          onExit: () => {},
        })
      );
    });

    // Q1: answer WRONG (A) -> NO immediate answer spoiler!
    act(() => {
      container.querySelectorAll<HTMLButtonElement>('.option-btn')[0]!.click();
    });
    expect(container.querySelector('[data-testid="batch-review-sheet"]')).toBeNull();
    expect(container.textContent).not.toContain('第一题解析说明 B 正确');

    // Advance to Q2 -> answer RIGHT (C) -> Submit batch
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-next-draft"]')!.click();
    });
    act(() => {
      container.querySelectorAll<HTMLButtonElement>('.option-btn')[2]!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-submit-batch"]')!.click();
    });

    // Batch Review Sheet shows BOTH original prompts + answers + explanation
    const sheet = container.querySelector('[data-testid="batch-review-sheet"]');
    expect(sheet).not.toBeNull();
    expect(sheet!.textContent).toContain('第一题原题干：选 B 才算对');
    expect(sheet!.textContent).toContain('第二题原题干：选 C 才算对');
    expect(sheet!.textContent).toContain('第一题解析说明 B 正确');
    expect(sheet!.textContent).toContain('1 / 2');

    // Filter to wrong-only -> hides q2, shows only q1
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="review-filter-wrong"]')!.click();
    });
    expect(container.querySelector('[data-testid="review-item-TEST-BATCH-01"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="review-item-TEST-BATCH-02"]')).toBeNull();

    // Launch gentle 1-round retry for the 1 wrong question
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-review-retry-wrong"]')!.click();
    });
    expect(container.querySelector('[data-testid="batch-review-sheet"]')).toBeNull();
    expect(onCardReviewed).toHaveBeenCalledTimes(2);
    expect(onComplete).not.toHaveBeenCalled();

    // Retry round: answer Q1 RIGHT (B) -> submit -> review -> finish
    act(() => {
      container.querySelectorAll<HTMLButtonElement>('.option-btn')[1]!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-submit-batch"]')!.click();
    });
    expect(container.querySelector('[data-testid="batch-review-sheet"]')?.textContent).toContain('1 / 1');
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-review-finish"]')!.click();
    });

    // First-round stats preserved truthfully (1/2 first-try, 1 wrong ID, onCardReviewed only called for first round)
    expect(onCardReviewed).toHaveBeenCalledTimes(2);
    expect(onComplete).toHaveBeenCalledTimes(1);
    const res = onComplete.mock.calls[0]?.[0];
    expect(res.totalQuestions).toBe(2);
    expect(res.firstTryCorrectCount).toBe(1);
    expect(res.firstTryWrongIds).toEqual(['TEST-BATCH-01']);

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('[P1-2/P2-8 回归] DrillRunner 导航胶囊类名对齐 is-current/is-answered + 古诗核对页勾选错字后一次性精确上报 FSRS', () => {
    const pq = CHINESE8A_POETRY_CARDS[0]!;
    const onComplete = vi.fn();
    const onCardReviewed = vi.fn();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(DrillRunner, {
          mode: 'practice',
          blockId: 'block2_chinese',
          blockTitle: '古诗核对测试',
          paperTip: 'tip',
          dateKey: '2026-12-15',
          queue: [pq],
          isT1ReviewBonus: false,
          soundEnabled: false,
          speechRate: 0.85,
          skipBlindGuess: true,
          minPageDwellSec: 0,
          onCardReviewed,
          onComplete,
          onExit: () => {},
        })
      );
    });

    // Verify pill uses is-current before answering, then is-answered after poetryReady
    const pill0 = container.querySelector('[data-testid="batch-nav-pill-0"]')!;
    expect(pill0.className).toContain('is-current');
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-poetry-ready"]')!.click();
    });
    expect(pill0.className).toContain('is-answered');

    // Submit batch -> BatchReviewSheet reveals poem lines -> click first char as wrong char -> wrongCount becomes 1
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-submit-batch"]')!.click();
    });
    expect(container.querySelector('[data-testid="batch-review-sheet"]')).not.toBeNull();
    const firstCharBtn = container.querySelector<HTMLButtonElement>(`[data-testid^="review-poetry-char-${pq.id}-"]`)!;
    const clickedChar = firstCharBtn.textContent!.trim();
    act(() => {
      firstCharBtn.click();
    });
    expect(container.querySelector('[data-testid="batch-review-sheet"]')?.textContent).toContain(`标出 1 个错字：${clickedChar}`);
    expect(onCardReviewed).toHaveBeenCalledTimes(0);

    // [P2-7 回归] Switch to wrong-only filter, uncheck the last wrong char -> effectiveFilter auto-falls back to 'all' (card stays visible!)
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="review-filter-wrong"]')!.click();
    });
    expect(container.querySelector(`[data-testid="review-item-${pq.id}"]`)).not.toBeNull();
    act(() => {
      firstCharBtn.click(); // uncheck -> wrongCount becomes 0
    });
    expect(container.querySelector(`[data-testid="review-item-${pq.id}"]`)).not.toBeNull();
    expect(container.querySelector('[data-testid="review-filter-all"]')?.className).toContain('active');

    // Re-check wrong char so we verify exact wrongChars reporting on finish
    act(() => {
      firstCharBtn.click();
    });

    // Click finish twice rapidly -> onComplete & onCardReviewed MUST each fire ONCE with exact wrongChars!
    act(() => {
      const fin = container.querySelector<HTMLButtonElement>('[data-testid="btn-review-finish"]')!;
      fin.click();
      fin.click();
    });
    expect(onCardReviewed).toHaveBeenCalledTimes(1);
    expect(onCardReviewed).toHaveBeenCalledWith(pq.id, pq.subject, false, [clickedChar]);
    expect(onComplete).toHaveBeenCalledTimes(1);

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('[P1-4 回归] 4 题秒答全错触发盲猜拦截：交卷时直接拦停，绝不进入核对页也不污染 FSRS (onCardReviewed=0)', () => {
    const questions: ChoiceQuestion[] = [0, 1, 2, 3].map((i) => ({
      id: `TEST-BLIND-0${i}`,
      subject: 'bio',
      blockId: 'block1_biogeo',
      kind: 'mc',
      chapter: '测试',
      tag: `盲猜拦截${i + 1}`,
      prompt: `测试题 ${i + 1}（正确答案 B）`,
      options: ['错 A', '对 B', '错 C', '错 D'],
      answer: 'B',
    }));

    const onComplete = vi.fn();
    const onCardReviewed = vi.fn();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(DrillRunner, {
          blockId: 'block1_biogeo',
          blockTitle: '盲猜拦截测试',
          paperTip: 'tip',
          dateKey: '2026-12-15',
          queue: questions,
          isT1ReviewBonus: false,
          soundEnabled: false,
          speechRate: 0.85,
          skipBlindGuess: false,
          minPageDwellSec: 0,
          onCardReviewed,
          onComplete,
          onExit: () => {},
        })
      );
    });

    // Rapidly answer all 4 questions WRONG (<10ms each) and submit
    for (let i = 0; i < 4; i++) {
      act(() => {
        container.querySelectorAll<HTMLButtonElement>('.option-btn')[0]!.click();
      });
      if (i < 3) {
        act(() => {
          container.querySelector<HTMLButtonElement>('[data-testid="btn-next-draft"]')!.click();
        });
      } else {
        act(() => {
          container.querySelector<HTMLButtonElement>('[data-testid="btn-submit-batch"]')!.click();
        });
      }
    }

    // Blind-guess guard MUST block BEFORE showing BatchReviewSheet and BEFORE calling onCardReviewed!
    expect(container.querySelector('[data-testid="batch-review-sheet"]')).toBeNull();
    expect(container.textContent).toContain('歇好啦，看清题干再练一次');
    expect(onCardReviewed).toHaveBeenCalledTimes(0);
    expect(onComplete).toHaveBeenCalledTimes(0);

    act(() => {
      root.unmount();
    });
    container.remove();
  });
});
