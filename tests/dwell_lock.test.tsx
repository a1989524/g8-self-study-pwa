import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialState, loadState, saveState } from '../src/core/storage';
import { DEFAULT_MIN_PAGE_DWELL_SEC } from '../src/core/useDwellLock';
import { ALL_LEVEL_NODES } from '../src/data/levelMap';
import { ALL_QUESTIONS, KNOWLEDGE_BY_ID, PHYSICS8A_PHET_TASKS } from '../src/data/catalog';
import { MicroLessonEngine } from '../src/components/MicroLessonEngine';
import { DrillRunner } from '../src/components/drills/DrillRunner';
import type { LevelNode } from '../src/core/types';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const activeRoots: Array<{ root: Root; container: HTMLDivElement }> = [];

function mountElement(el: React.ReactElement): HTMLDivElement {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(el);
  });
  activeRoots.push({ root, container });
  return container;
}

afterEach(() => {
  while (activeRoots.length > 0) {
    const item = activeRoots.pop();
    if (item) {
      act(() => {
        item.root.unmount();
      });
      item.container.remove();
    }
  }
  vi.useRealTimers();
  localStorage.clear();
});

describe('[DWELL-LOCK] 15 秒防速点翻页门禁', () => {
  it('默认 minPageDwellSec 为 15 秒，且修改后持久化正确', () => {
    const init = createInitialState(new Date('2026-12-15T09:00:00Z'));
    expect(DEFAULT_MIN_PAGE_DWELL_SEC).toBe(15);
    expect(init.settings.minPageDwellSec).toBe(15);

    const updated = {
      ...init,
      settings: { ...init.settings, minPageDwellSec: 20 as const },
    };
    saveState(updated);
    const reloaded = loadState(new Date('2026-12-15T09:05:00Z'));
    expect(reloaded.settings.minPageDwellSec).toBe(20);
  });

  it('MicroLessonEngine 知识点学习页与键盘 Enter 均受 15 秒倒计时门禁保护，满 15 秒才解锁翻页', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T10:00:00Z'));

    const state = createInitialState(new Date('2026-12-15T10:00:00Z'));
    const physicsLevel = ALL_LEVEL_NODES.find(
      (lvl) => lvl.subject === 'physics' && lvl.kind === 'lesson' && Boolean(lvl.kpId)
    );
    expect(physicsLevel).toBeDefined();

    const container = mountElement(
      React.createElement(MicroLessonEngine, {
        level: physicsLevel!,
        state,
        dateKey: '2026-12-15',
        consecutiveClearsToday: 0,
        onCardReviewed: () => {},
        onSaveSession: () => {},
        onToggleMathHelp: () => {},
        onToggleSound: () => {},
        onLevelComplete: () => ({
          state,
          starsEarned: 3 as const,
          coinsAwarded: 10,
          gachaTokensAwarded: 1,
          isFirstClear: true,
          dailyLevelsCount: 1,
        }),
        onExitToMap: () => {},
      })
    );

    expect(container.querySelector('[data-testid="learn-slide-0"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="dwell-lock-banner"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="dwell-lock-countdown"]')?.textContent).toContain('15s');

    // Click warm-up guess option if present so btn-learn-next-slide renders
    const guessBtn = container.querySelector('.option-list button') as HTMLButtonElement | null;
    if (guessBtn) {
      act(() => {
        guessBtn.click();
      });
    }

    // Attempt Enter at t=0s -> stays on slide 0
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(container.querySelector('[data-testid="learn-slide-0"]')).toBeTruthy();
    const lockedNextBtn = container.querySelector('[data-testid="btn-learn-next-slide"]') as HTMLButtonElement | null;
    expect(lockedNextBtn).toBeTruthy();
    expect(lockedNextBtn!.disabled).toBe(true);

    // Advance 14s -> still locked (1s left)
    act(() => {
      vi.advanceTimersByTime(14000);
    });
    expect(container.querySelector('[data-testid="dwell-lock-banner"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="dwell-lock-countdown"]')?.textContent).toContain('1s');

    // Advance remaining 1.2s -> unlocked!
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(container.querySelector('[data-testid="dwell-lock-unlocked"]')).toBeTruthy();
    const nextBtn = container.querySelector('[data-testid="btn-learn-next-slide"]') as HTMLButtonElement | null;
    expect(nextBtn).toBeTruthy();
    expect(nextBtn!.disabled).toBe(false);

    act(() => {
      nextBtn!.click();
    });
    expect(container.querySelector('[data-testid="learn-slide-1"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="dwell-lock-banner"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="dwell-lock-countdown"]')?.textContent).toContain('15s');
  });

  it('DrillRunner 做题页 15 秒内拦截下一题与交卷，满 15 秒解锁，回看已满 15 秒的旧题不重复锁', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T10:10:00Z'));

    const mcQuestions = ALL_QUESTIONS.filter((q) => q.kind === 'mc').slice(0, 2);
    expect(mcQuestions.length).toBe(2);

    const container = mountElement(
      React.createElement(DrillRunner, {
        blockId: 'block1_biogeo',
        blockTitle: '防速点专测',
        paperTip: '认真审题',
        dateKey: '2026-12-15',
        queue: mcQuestions,
        isT1ReviewBonus: false,
        soundEnabled: false,
        speechRate: 0.9,
        knowledgeById: KNOWLEDGE_BY_ID,
        onCardReviewed: () => {},
        onComplete: () => {},
        onExit: () => {},
      })
    );

    const getNextBtn = () =>
      container.querySelector('[data-testid="btn-next-draft"]') as HTMLButtonElement;
    const getSubmitBtn = () =>
      container.querySelector('[data-testid="btn-submit-batch"]') as HTMLButtonElement;

    expect(getNextBtn().disabled).toBe(true);
    expect(getSubmitBtn().disabled).toBe(true);
    expect(container.querySelector('[data-testid="dwell-lock-countdown"]')?.textContent).toContain('15s');

    act(() => {
      vi.advanceTimersByTime(15200);
    });
    expect(getNextBtn().disabled).toBe(false);

    act(() => {
      getNextBtn().click();
    });

    // Q2 is fresh -> locked
    expect(container.querySelector('[data-testid="dwell-lock-banner"]')).toBeTruthy();
    expect(getSubmitBtn().disabled).toBe(true);

    // Go back to Q1 -> already unlocked!
    const prevBtn = container.querySelector('[data-testid="btn-prev-question"]') as HTMLButtonElement;
    act(() => {
      prevBtn.click();
    });
    expect(container.querySelector('[data-testid="dwell-lock-unlocked"]')).toBeTruthy();
    expect(getNextBtn().disabled).toBe(false);
  });

  it('数学 SX-K01 精讲关展示 2 页《查漏补缺精讲》并全程受 15 秒锁保护，V01 旧卷保持原有 mathTips 渲染', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T10:20:00Z'));

    const state = createInitialState(new Date('2026-12-15T10:20:00Z'));
    const mathKpLevel = ALL_LEVEL_NODES.find((lvl) => lvl.id === 'math-sx-k01');
    expect(mathKpLevel).toBeDefined();
    expect(mathKpLevel?.kpId).toBe('SX-K01');
    expect(mathKpLevel?.questionIds.length).toBe(9);

    const container = mountElement(
      React.createElement(MicroLessonEngine, {
        level: mathKpLevel!,
        state,
        dateKey: '2026-12-15',
        consecutiveClearsToday: 0,
        onCardReviewed: () => {},
        onSaveSession: () => {},
        onToggleMathHelp: () => {},
        onToggleSound: () => {},
        onLevelComplete: () => ({
          state,
          starsEarned: 3 as const,
          coinsAwarded: 10,
          gachaTokensAwarded: 1,
          isFirstClear: true,
          dailyLevelsCount: 1,
        }),
        onExitToMap: () => {},
      })
    );

    // Slide 0: intuition + corePoints + mnemonic, locked for 15s
    expect(container.querySelector('[data-testid="math-kp-learn-slide-0"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="math-kp-intuition"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="math-kp-core-points"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="math-kp-mnemonic"]')).toBeTruthy();
    const slide0Btn = container.querySelector('[data-testid="btn-math-learn-next"]') as HTMLButtonElement;
    expect(slide0Btn.disabled).toBe(true);

    act(() => {
      vi.advanceTimersByTime(15200);
    });
    expect(slide0Btn.disabled).toBe(false);
    act(() => {
      slide0Btn.click();
    });

    // Slide 1: redGreenPairs + independent toy workedExample, locked for 15s
    expect(container.querySelector('[data-testid="math-kp-learn-slide-1"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="math-kp-red-green"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="math-worked-example"]')).toBeTruthy();
    const slide1Btn = container.querySelector('[data-testid="btn-math-learn-next"]') as HTMLButtonElement;
    expect(slide1Btn.disabled).toBe(true);

    act(() => {
      vi.advanceTimersByTime(15200);
    });
    expect(slide1Btn.disabled).toBe(false);
    act(() => {
      slide1Btn.click();
    });

    // Challenge phase starts with math zero-spoiler toolbar (no answer/explanation leak)
    expect(container.querySelector('[data-testid="challenge-card"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="btn-math-help"]')).toBeTruthy();
    expect(container.textContent).not.toContain('正确答案');

    // Legacy V01 level without kpId keeps original math-learn-card
    const legacyMathLevel = ALL_LEVEL_NODES.find((lvl) => lvl.id === 'math-v01-p1');
    expect(legacyMathLevel).toBeDefined();
    expect(legacyMathLevel?.kpId).toBeUndefined();
    const legacyContainer = mountElement(
      React.createElement(MicroLessonEngine, {
        level: legacyMathLevel!,
        state,
        dateKey: '2026-12-15',
        consecutiveClearsToday: 0,
        onCardReviewed: () => {},
        onSaveSession: () => {},
        onToggleMathHelp: () => {},
        onToggleSound: () => {},
        onLevelComplete: () => ({
          state,
          starsEarned: 3 as const,
          coinsAwarded: 10,
          gachaTokensAwarded: 1,
          isFirstClear: true,
          dailyLevelsCount: 1,
        }),
        onExitToMap: () => {},
      })
    );
    expect(legacyContainer.querySelector('[data-testid="math-learn-card"]')).toBeTruthy();
  });

  it('[P0-2] DrillRunner 封堵“退回已解锁 Q1 → 题号跳 Q3 或直接交卷”绕过漏洞', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T10:30:00Z'));

    const mcQuestions = ALL_QUESTIONS.filter((q) => q.kind === 'mc').slice(0, 3);
    expect(mcQuestions.length).toBe(3);

    const container = mountElement(
      React.createElement(DrillRunner, {
        blockId: 'block1_biogeo',
        blockTitle: '防绕过专测',
        paperTip: '认真审题',
        dateKey: '2026-12-15',
        queue: mcQuestions,
        isT1ReviewBonus: false,
        soundEnabled: false,
        speechRate: 0.9,
        knowledgeById: KNOWLEDGE_BY_ID,
        onCardReviewed: () => {},
        onComplete: () => {},
        onExit: () => {},
      })
    );

    // Q1: answer & wait 15s to unlock
    act(() => {
      (container.querySelector('.option-list button') as HTMLButtonElement).click();
    });
    act(() => {
      vi.advanceTimersByTime(15200);
    });
    expect(container.querySelector('[data-testid="dwell-lock-unlocked"]')).toBeTruthy();

    // Move to Q2, answer immediately at 0s (Q2 stays locked)
    act(() => {
      (container.querySelector('[data-testid="btn-next-draft"]') as HTMLButtonElement).click();
    });
    expect(container.querySelector('[data-testid="batch-nav-pill-1"]')?.className).toContain('is-current');
    expect(container.querySelector('[data-testid="dwell-lock-banner"]')).toBeTruthy();
    act(() => {
      (container.querySelector('.option-list button') as HTMLButtonElement).click();
    });

    // Return to already-unlocked Q1
    act(() => {
      (container.querySelector('[data-testid="btn-prev-question"]') as HTMLButtonElement).click();
    });
    expect(container.querySelector('[data-testid="batch-nav-pill-0"]')?.className).toContain('is-current');
    expect(container.querySelector('[data-testid="dwell-lock-unlocked"]')).toBeTruthy();

    // Attempt 1: Jump via nav strip from unlocked Q1 straight to Q3 -> MUST be blocked because Q2 is locked
    act(() => {
      (container.querySelector('[data-testid="batch-nav-pill-2"]') as HTMLButtonElement).click();
    });
    expect(container.querySelector('[data-testid="batch-nav-pill-0"]')?.className).toContain('is-current');
    expect(container.querySelector('[data-testid="batch-nav-pill-2"]')?.className).not.toContain('is-current');
    expect(container.querySelector('[data-testid="batch-unanswered-warn"]')?.textContent).toContain('第 2 题');

    // Attempt 2: Click submit button from unlocked Q1 -> MUST be blocked and auto-jump back to locked Q2
    act(() => {
      (container.querySelector('[data-testid="btn-submit-batch"]') as HTMLButtonElement).click();
    });
    expect(container.querySelector('[data-testid="batch-review-sheet"]')).toBeNull();
    expect(container.querySelector('[data-testid="batch-nav-pill-1"]')?.className).toContain('is-current');
    expect(container.querySelector('[data-testid="dwell-lock-banner"]')).toBeTruthy();
  });

  it('[P0-2] MicroLessonEngine 封堵“退回已解锁 Q1 → 题号跳 Q3 或直接交卷”绕过漏洞', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T10:40:00Z'));

    const state = createInitialState(new Date('2026-12-15T10:40:00Z'));
    const mcQuestions = ALL_QUESTIONS.filter((q) => q.kind === 'mc').slice(0, 3);
    expect(mcQuestions.length).toBe(3);
    const baseLevel = ALL_LEVEL_NODES.find((lvl) => lvl.subject === 'bio' && lvl.kind === 'lesson')!;

    // Part A: 3 questions -> Q1 (15s unlocked) -> Q2 (0s answered, locked) -> back to Q1 -> jump to Q3 blocked
    const container3 = mountElement(
      React.createElement(MicroLessonEngine, {
        level: baseLevel,
        isRevenge: true,
        revengeQuestionIds: mcQuestions.map((q) => q.id),
        state,
        dateKey: '2026-12-15',
        consecutiveClearsToday: 0,
        onCardReviewed: () => {},
        onSaveSession: () => {},
        onToggleMathHelp: () => {},
        onToggleSound: () => {},
        onLevelComplete: () => ({
          state,
          starsEarned: 3 as const,
          coinsAwarded: 10,
          gachaTokensAwarded: 1,
          isFirstClear: true,
          dailyLevelsCount: 1,
        }),
        onExitToMap: () => {},
      })
    );

    act(() => {
      (container3.querySelector('.option-list button') as HTMLButtonElement).click();
    });
    act(() => {
      vi.advanceTimersByTime(15200);
    });
    act(() => {
      (container3.querySelector('[data-testid="btn-next-draft"]') as HTMLButtonElement).click();
    });
    expect(container3.querySelector('[data-testid="batch-nav-pill-1"]')?.className).toContain('is-current');
    expect(container3.querySelector('[data-testid="dwell-lock-banner"]')).toBeTruthy();

    // Answer Q2 at 0s and go back to Q1
    act(() => {
      (container3.querySelector('.option-list button') as HTMLButtonElement).click();
    });
    act(() => {
      (container3.querySelector('[data-testid="btn-prev-question"]') as HTMLButtonElement).click();
    });
    expect(container3.querySelector('[data-testid="batch-nav-pill-0"]')?.className).toContain('is-current');
    expect(container3.querySelector('[data-testid="dwell-lock-unlocked"]')).toBeTruthy();

    // Try jumping to Q3 via nav pill -> MUST be blocked
    act(() => {
      (container3.querySelector('[data-testid="batch-nav-pill-2"]') as HTMLButtonElement).click();
    });
    expect(container3.querySelector('[data-testid="batch-nav-pill-0"]')?.className).toContain('is-current');
    expect(container3.querySelector('[data-testid="batch-nav-pill-2"]')?.className).not.toContain('is-current');
    expect(container3.querySelector('[data-testid="batch-unanswered-warn"]')?.textContent).toContain('第 2 题');

    // Part B: 2 questions -> Q1 (15s unlocked & answered) -> Q2 (0s answered, locked) -> back to Q1 -> click submit blocked & jumps back to Q2
    const container2 = mountElement(
      React.createElement(MicroLessonEngine, {
        level: baseLevel,
        isRevenge: true,
        revengeQuestionIds: mcQuestions.slice(0, 2).map((q) => q.id),
        state,
        dateKey: '2026-12-15',
        consecutiveClearsToday: 0,
        onCardReviewed: () => {},
        onSaveSession: () => {},
        onToggleMathHelp: () => {},
        onToggleSound: () => {},
        onLevelComplete: () => ({
          state,
          starsEarned: 3 as const,
          coinsAwarded: 10,
          gachaTokensAwarded: 1,
          isFirstClear: true,
          dailyLevelsCount: 1,
        }),
        onExitToMap: () => {},
      })
    );

    act(() => {
      (container2.querySelector('.option-list button') as HTMLButtonElement).click();
    });
    act(() => {
      vi.advanceTimersByTime(15200);
    });
    act(() => {
      (container2.querySelector('[data-testid="btn-next-draft"]') as HTMLButtonElement).click();
    });
    act(() => {
      (container2.querySelector('.option-list button') as HTMLButtonElement).click();
    });
    act(() => {
      (container2.querySelector('[data-testid="btn-prev-question"]') as HTMLButtonElement).click();
    });
    expect(container2.querySelector('[data-testid="batch-nav-pill-0"]')?.className).toContain('is-current');
    expect(container2.querySelector('[data-testid="dwell-lock-unlocked"]')).toBeTruthy();

    const submitBtn = container2.querySelector('[data-testid="btn-submit-batch"]') as HTMLButtonElement | null;
    expect(submitBtn).toBeTruthy();
    expect(submitBtn!.disabled).toBe(false);

    act(() => {
      submitBtn!.click();
    });
    expect(container2.querySelector('[data-testid="batch-review-sheet"]')).toBeNull();
    expect(container2.querySelector('[data-testid="batch-nav-pill-1"]')?.className).toContain('is-current');
    expect(container2.querySelector('[data-testid="dwell-lock-banner"]')).toBeTruthy();
  });

  it('[P1-4] 独立物理观察任务 0 秒受 15 秒锁保护且锁定期内绝不提前触发 onPhysicsTaskDone', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T10:50:00Z'));

    const state = createInitialState(new Date('2026-12-15T10:50:00Z'));
    const phetTask = PHYSICS8A_PHET_TASKS[0]!;
    const standaloneLevel: LevelNode = {
      id: 'phys-standalone-phet-test',
      stationId: 'station-physics',
      stationTitle: '物理仿真实验站',
      indexInStation: 99,
      globalIndex: 999,
      subject: 'physics',
      kind: 'lesson',
      title: phetTask.title,
      subtitle: '独立物理观察测试',
      questionIds: [],
      physicsTaskId: phetTask.id,
      estMinutes: 3,
    };
    const onPhysicsTaskDone = vi.fn();

    const container = mountElement(
      React.createElement(MicroLessonEngine, {
        level: standaloneLevel,
        state,
        dateKey: '2026-12-15',
        consecutiveClearsToday: 0,
        onCardReviewed: () => {},
        onSaveSession: () => {},
        onToggleMathHelp: () => {},
        onToggleSound: () => {},
        onPhysicsTaskDone,
        onLevelComplete: () => ({
          state,
          starsEarned: 3 as const,
          coinsAwarded: 10,
          gachaTokensAwarded: 1,
          isFirstClear: true,
          dailyLevelsCount: 1,
        }),
        onExitToMap: () => {},
      })
    );

    // Learn phase button locked at 0s
    const toCheckBtn = container.querySelector('[data-testid="btn-physics-to-check"]') as HTMLButtonElement;
    expect(toCheckBtn).toBeTruthy();
    expect(toCheckBtn.disabled).toBe(true);
    expect(toCheckBtn.textContent).toContain('15s');

    // Unlock learn phase & enter challenge phase
    act(() => {
      vi.advanceTimersByTime(15200);
    });
    expect(toCheckBtn.disabled).toBe(false);
    act(() => {
      toCheckBtn.click();
    });

    // Standalone physics challenge MUST be locked at 0s (NOT falsely unlocked!)
    expect(container.querySelector('[data-testid="physics-challenge-card"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="dwell-lock-banner"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="dwell-lock-unlocked"]')).toBeNull();

    // Check all observation items while still at 0s -> complete button stays disabled with countdown
    const obsButtons = Array.from(container.querySelectorAll('button')).filter((b) =>
      b.textContent?.includes('我观察到这个现象了')
    );
    expect(obsButtons.length).toBe(phetTask.questions.length);
    for (const btn of obsButtons) {
      act(() => {
        btn.click();
      });
    }
    const completeBtn = container.querySelector('[data-testid="btn-physics-complete"]') as HTMLButtonElement;
    expect(completeBtn.disabled).toBe(true);
    expect(completeBtn.textContent).toContain('15s');
    expect(onPhysicsTaskDone).not.toHaveBeenCalled();

    // After 15s -> unlocked & completing triggers onPhysicsTaskDone
    act(() => {
      vi.advanceTimersByTime(15200);
    });
    expect(completeBtn.disabled).toBe(false);
    act(() => {
      completeBtn.click();
    });
    expect(onPhysicsTaskDone).toHaveBeenCalledTimes(1);
    expect(onPhysicsTaskDone).toHaveBeenCalledWith(phetTask.id);
  });
});
