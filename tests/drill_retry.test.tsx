import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { DrillRunner } from '../src/components/drills/DrillRunner';
import type { ChoiceQuestion } from '../src/core/types';

// Enable React 19 act environment for jsdom
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

describe('[P0-2 回归] DrillRunner 单题错题回炉二次做错严禁跳过结算', () => {
  it('单题在回炉轮再次做错后仍必须重新作答，绝不能直接跳至完成结算发币', () => {
    const q: ChoiceQuestion = {
      id: 'TEST-RETRY-01',
      subject: 'bio',
      blockId: 'block1_biogeo',
      kind: 'mc',
      chapter: '测试',
      tag: '回炉状态机回归',
      prompt: '选 B 才算对',
      options: ['错误项 A', '正确项 B', '错误项 C', '错误项 D'],
      answer: 'B',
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
          blockTitle: '回炉测试块',
          paperTip: 'tip',
          dateKey: '2026-12-14',
          queue: [q],
          isT1ReviewBonus: false,
          soundEnabled: false,
          speechRate: 0.85,
          onCardReviewed,
          onComplete,
          onExit: () => {},
        })
      );
    });

    const clickOption = (idx: number) => {
      const opts = container.querySelectorAll<HTMLButtonElement>('.option-btn');
      act(() => {
        opts[idx]!.click();
      });
    };
    const clickSubmit = () => {
      const btn = container.querySelector<HTMLButtonElement>('[data-testid="btn-submit-answer"]');
      expect(btn, 'Submit button should be visible before submission').not.toBeNull();
      act(() => {
        btn!.click();
      });
    };
    const clickNext = () => {
      const btn = container.querySelector<HTMLButtonElement>('[data-testid="btn-next-question"]');
      expect(btn, 'Next button should be visible after submission').not.toBeNull();
      act(() => {
        btn!.click();
      });
    };

    // Round 1 (first try): answer WRONG (A)
    clickOption(0);
    clickSubmit();
    expect(container.querySelector('[data-testid="btn-next-question"]')?.textContent).toContain('进入错题回炉');
    clickNext();

    // Retry Round 1: must be reset to unsubmitted! Answer WRONG (A) a SECOND time!
    expect(container.querySelector('[data-testid="drill-feedback"]')).toBeNull();
    clickOption(0);
    clickSubmit();
    expect(container.querySelector('[data-testid="btn-next-question"]')?.textContent).toContain('进入错题回炉');
    clickNext();

    // Retry Round 2: CRITICAL P0-2 assertion — MUST reset again, NOT stay submitted with settle button!
    expect(container.querySelector('[data-testid="drill-feedback"]')).toBeNull();
    expect(container.querySelector('[data-testid="btn-submit-answer"]')).not.toBeNull();
    expect(onComplete).not.toHaveBeenCalled();

    // Finally answer RIGHT (B) -> now eligible to advance out of retry loop
    clickOption(1);
    clickSubmit();
    expect(container.querySelector('[data-testid="btn-next-question"]')?.textContent).toContain('完成本块结算能量币');

    act(() => {
      root.unmount();
    });
    container.remove();
  });
});
