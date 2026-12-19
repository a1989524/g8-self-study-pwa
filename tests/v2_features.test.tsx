import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { MicroLessonEngine } from '../src/components/MicroLessonEngine';
import {
  MistakePrintSheet,
  type MistakePrintItem,
} from '../src/components/MistakePrintSheet';
import { GachaCinemaOverlay } from '../src/components/cabin/GachaCinemaOverlay';
import { MigaTownHouse } from '../src/components/cabin/MigaTownHouse';
import { PaperDollRenderer } from '../src/components/cabin/PaperDollRenderer';
import {
  ChineseInteractiveWidget,
  type ChineseWidgetResult,
} from '../src/components/drills/ChineseInteractiveWidgets';
import {
  DOLL_RENDER_LAYERS,
  DOLL_WARDROBE_CATALOG,
  LEGACY_MASCOT_TO_WARDROBE_MAP,
  DEFAULT_DOLL_OUTFITS,
  equipDollLayer,
  isDollCharacterUnlocked,
  mapLegacyMascotItemsToWardrobe,
} from '../src/core/dollRig';
import {
  formatCorrectAnswerText,
  recordMistakeSnapshot,
  resolveMistake,
} from '../src/core/mistakeBook';
import {
  applyLevelCompletion,
  buyCabinItem,
  claimAchievementReward,
  rollCabinGacha,
} from '../src/core/rewardEngine';
import {
  DRAFT_SESSION_STORAGE_KEY,
  LEGACY_CHINESE_LEVEL_ID_MAP,
  STORAGE_KEY,
  createInitialState,
  exportStateJson,
  importStateJson,
  loadState,
  saveState,
} from '../src/core/storage';
import {
  ACHIEVEMENT_DEFS,
  computeFullStreakDays,
  evaluateAchievements,
} from '../src/data/achievements';
import {
  CABIN_CATALOG,
  CABIN_ITEM_BY_ID,
  STARTER_CABIN_ITEM_IDS,
} from '../src/data/cabinCatalog';
import {
  ALL_QUESTIONS,
  CHINESE8A_DEEP_QUESTIONS,
  CHINESE8A_OBJECTIVES,
  CHINESE8A_POETRY_CARDS,
  PHYSICS8A_DEEP_QUESTIONS,
  PHYSICS8A_KNOWLEDGE,
  PHYSICS8A_OBJECTIVES,
  QUESTION_BY_ID,
} from '../src/data/catalog';
import { CHINESE8A_WIDGET_META } from '../src/data/chinese8a';
import {
  ALL_LEVEL_NODES,
  ALL_STATIONS,
  LEVEL_BY_ID,
} from '../src/data/levelMap';
import { MATH_V1_V10_OBJECTIVES } from '../src/data/mathV1to10';
import type { ChoiceQuestion, QuestSubjectTab } from '../src/core/types';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

async function waitForEl<T extends Element = Element>(
  rootEl: ParentNode,
  selector: string,
  maxTicks: number = 60
): Promise<T | null> {
  for (let i = 0; i < maxTicks; i++) {
    const found = rootEl.querySelector<T>(selector);
    if (found) return found;
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  }
  return rootEl.querySelector<T>(selector);
}

function setRangeValue(input: HTMLInputElement, value: string): void {
  const valueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )!.set!;
  valueSetter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function buildDateKeyOffset(baseIsoDate: string, daysOffset: number): string {
  const [y, m, d] = baseIsoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d! + daysOffset));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function createSyntheticPointerEvent(
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  init: {
    clientX: number;
    clientY: number;
    pointerId?: number;
    pointerType?: string;
    button?: number;
  }
): Event {
  const pointerId = init.pointerId ?? 1;
  const pointerType = init.pointerType ?? 'mouse';
  const button = init.button ?? 0;
  if (typeof window !== 'undefined' && typeof window.PointerEvent === 'function') {
    return new window.PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: init.clientX,
      clientY: init.clientY,
      pointerId,
      pointerType,
      button,
      isPrimary: true,
    });
  }
  const ev = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.clientX,
    clientY: init.clientY,
    button,
  });
  Object.defineProperties(ev, {
    pointerId: { value: pointerId, configurable: true },
    pointerType: { value: pointerType, configurable: true },
    isPrimary: { value: true, configurable: true },
  });
  return ev;
}

describe('[V2-FEATURES] V2 终局核心能力全链路回归测试', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(DRAFT_SESSION_STORAGE_KEY);
    window.localStorage.removeItem('g8_v6_house_preview_v1');
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(DRAFT_SESSION_STORAGE_KEY);
    window.localStorage.removeItem('g8_v6_house_preview_v1');
  });

  it('用例 1：全科错题本双入口（全局置顶数学红标专柜 + 错选快照持久化）+ 数学白天零答案渲染 + 家长 PIN 2026 解锁 15 分钟展开标答与 3 分钟讲题话术 + 一键重锁 + A4 打印模态门禁', async () => {
    const bioQ = QUESTION_BY_ID['BIO-01'] as ChoiceQuestion;
    const mathQ = MATH_V1_V10_OBJECTIVES.find(
      (q): q is ChoiceQuestion => q.kind === 'math_mc'
    )!;
    expect(bioQ).toBeDefined();
    expect(mathQ).toBeDefined();
    const bioWrongLetter = bioQ.answer === 'A' ? 'B' : 'A';
    const mathWrongLetter = mathQ.answer === 'A' ? 'B' : 'A';
    const mathCanonicalAns = formatCorrectAnswerText(mathQ);

    // Seed mistakeBook snapshots + math red-flag pin & verify saveState -> loadState persistence
    const seeded = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    let book = recordMistakeSnapshot(seeded.mistakeBook, {
      questionId: bioQ.id,
      subject: 'bio',
      levelId: 'bio-sw-k01',
      snapshot: {
        selectedOpts: [bioWrongLetter],
        levelId: 'bio-sw-k01',
        at: '2026-12-15T08:10:00.000Z',
      },
    });
    book = recordMistakeSnapshot(book, {
      questionId: mathQ.id,
      subject: 'math',
      levelId: 'math-v01-p1',
      snapshot: {
        selectedOpts: [mathWrongLetter],
        levelId: 'math-v01-p1',
        at: '2026-12-15T08:20:00.000Z',
      },
    });
    seeded.mistakeBook = book;
    seeded.mathHelpIds = [mathQ.id];
    saveState(seeded);

    const reloaded = loadState();
    expect(reloaded.mistakeBook?.[bioQ.id]?.lastWrong.selectedOpts).toEqual([bioWrongLetter]);
    expect(reloaded.mistakeBook?.[mathQ.id]?.lastWrong.selectedOpts).toEqual([mathWrongLetter]);
    expect(reloaded.mathHelpIds).toContain(mathQ.id);

    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });

    // Live top-bar mistake badge reflects active mistakes
    expect(container.querySelector('[data-testid="nav-mistakes-badge"]')?.textContent).toBe('2');

    // Entry 1: From map level popover ("本关错题回顾") -> opens MistakeBook scoped to bio-sw-k01
    const bioInfoBtn = container.querySelector<HTMLButtonElement>('[data-testid="level-info-bio-sw-k01"]');
    expect(bioInfoBtn).not.toBeNull();
    act(() => {
      bioInfoBtn!.click();
    });
    expect(container.querySelector('[data-testid="map-node-popover"]')).not.toBeNull();
    const levelMistakeBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-level-mistakes"]');
    expect(levelMistakeBtn).not.toBeNull();
    act(() => {
      levelMistakeBtn!.click();
    });

    const mistakeBook = await waitForEl(container, '[data-testid="mistake-book"]');
    expect(mistakeBook).not.toBeNull();
    expect(container.querySelector('[data-testid="mistake-level-banner"]')).not.toBeNull();
    expect(container.querySelector(`[data-testid="mistake-card-${bioQ.id}"]`)).not.toBeNull();

    // Clear level filter -> global Entry 2 view shows pinned math showcase + both bio & math cards
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-view-all-mistakes"]')!.click();
    });
    expect(container.querySelector('[data-testid="mistake-math-showcase"]')).not.toBeNull();
    expect(container.querySelector(`[data-testid="mistake-wrong-box-${bioQ.id}"]`)?.textContent).toContain(
      `选了 ${bioWrongLetter}`
    );
    expect(container.querySelector(`[data-testid="mistake-wrong-box-${mathQ.id}"]`)?.textContent).toContain(
      `选了 ${mathWrongLetter}`
    );

    // STRICT DAYTIME MATH ZERO-SPOILER GUARDRAIL: zero standard answer & zero 3-min script when locked
    const mathCardLocked = container.querySelector(`[data-testid="mistake-card-${mathQ.id}"]`)!;
    expect(mathCardLocked).not.toBeNull();
    expect(container.querySelector(`[data-testid="mistake-math-locked-hint-${mathQ.id}"]`)).not.toBeNull();
    expect(container.querySelector(`[data-testid="mistake-math-answer-${mathQ.id}"]`)).toBeNull();
    expect(container.querySelector(`[data-testid="mistake-math-script-${mathQ.id}"]`)).toBeNull();
    expect(mathCardLocked.textContent).not.toContain('绿标正确答案');
    expect(mathCardLocked.textContent).not.toContain(mathCanonicalAns);

    // A4 Print modal gate while math is LOCKED: checkbox disabled, unlock button shown, math answer NOT leaked in print sheet
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-open-print-mistakes"]')!.click();
    });
    const printModalLocked = document.body.querySelector('[data-testid="mistake-print-modal"]');
    expect(printModalLocked).not.toBeNull();
    const mathPrintOptLocked = document.body.querySelector<HTMLInputElement>(
      '[data-testid="print-opt-math-answers"]'
    );
    expect(mathPrintOptLocked).not.toBeNull();
    expect(mathPrintOptLocked!.disabled).toBe(true);
    expect(document.body.querySelector('[data-testid="btn-print-unlock-math"]')).not.toBeNull();
    const answersPageLocked = document.body.querySelector('[data-testid="mistake-print-answers-page"]');
    expect(answersPageLocked?.textContent).not.toContain(mathCanonicalAns);
    act(() => {
      document.body.querySelector<HTMLButtonElement>('[data-testid="btn-close-print-modal"]')!.click();
    });

    // Parent PIN 2026 unlock -> 15-minute memory-only unlock reveals math green answer + 3-min walkthrough script
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-unlock-math-answers"]')!.click();
    });
    expect(container.querySelector('[data-testid="parent-gate-modal"]')).not.toBeNull();
    for (const digit of ['2', '0', '2', '6']) {
      act(() => {
        container.querySelector<HTMLButtonElement>(`[data-testid="pin-key-${digit}"]`)!.click();
      });
    }

    const unlockedBar = container.querySelector('[data-testid="mistake-math-unlocked-bar"]');
    expect(unlockedBar).not.toBeNull();
    expect(unlockedBar!.textContent).toMatch(/1[45]:\d{2}/);

    const mathAnsBox = container.querySelector(`[data-testid="mistake-math-answer-${mathQ.id}"]`);
    expect(mathAnsBox).not.toBeNull();
    expect(mathAnsBox!.textContent).toContain('绿标正确答案');
    expect(mathAnsBox!.textContent).toContain(mathQ.answer);

    const mathScript = container.querySelector(`[data-testid="mistake-math-script-${mathQ.id}"]`);
    expect(mathScript).not.toBeNull();
    expect(mathScript!.textContent).toContain('家长 3 分钟讲题话术卡');
    expect(mathScript!.textContent).toContain('第 1 步');
    expect(mathScript!.textContent).toContain('第 4 步');

    // A4 Print modal while UNLOCKED: math answers checkbox enabled & reveals math answer when toggled on
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-open-print-mistakes"]')!.click();
    });
    const mathPrintOptUnlocked = document.body.querySelector<HTMLInputElement>(
      '[data-testid="print-opt-math-answers"]'
    )!;
    expect(mathPrintOptUnlocked.disabled).toBe(false);
    act(() => {
      mathPrintOptUnlocked.click();
    });
    expect(
      document.body.querySelector('[data-testid="mistake-print-answers-page"]')?.textContent
    ).toContain(mathQ.answer);
    act(() => {
      document.body.querySelector<HTMLButtonElement>('[data-testid="btn-close-print-modal"]')!.click();
    });

    // One-click re-lock immediately hides math answers & walkthrough script again
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-relock-math-answers"]')!.click();
    });
    expect(container.querySelector(`[data-testid="mistake-math-answer-${mathQ.id}"]`)).toBeNull();
    expect(container.querySelector(`[data-testid="mistake-math-script-${mathQ.id}"]`)).toBeNull();
    expect(container.querySelector(`[data-testid="mistake-math-locked-hint-${mathQ.id}"]`)).not.toBeNull();

    // Entry 2 verification: switch to map then back via top-bar nav-tab-mistakes
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-map"]')!.click();
    });
    expect(container.querySelector('[data-testid="quest-map"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-mistakes"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="mistake-book"]')).not.toBeNull();

    act(() => {
      root.unmount();
    });
  });

  it('用例 2：零基础物理 4 步教学（learn-slide-0 内置 PhysicsMicroLab 滑块互动 + 4 步 workedExample 渐隐思考卡 + stepHints 题级分步提示）', () => {
    // Contract verification: all 46 physics KPs carry 4-step workedExample & all 655 physics objectives/deep questions carry stepHints
    expect(PHYSICS8A_KNOWLEDGE.length).toBe(46);
    for (const kp of PHYSICS8A_KNOWLEDGE) {
      expect(kp.workedExample, `Physics KP ${kp.id} missing workedExample`).toBeDefined();
      expect(kp.workedExample!.steps.length).toBeGreaterThanOrEqual(4);
    }
    expect(PHYSICS8A_OBJECTIVES.length).toBe(255);
    expect(PHYSICS8A_DEEP_QUESTIONS.length).toBe(400);
    for (const q of [...PHYSICS8A_OBJECTIVES, ...PHYSICS8A_DEEP_QUESTIONS]) {
      expect(q.stepHints && q.stepHints.length >= 2, `Physics Q ${q.id} missing stepHints`).toBe(true);
    }

    const physLevel = LEVEL_BY_ID['physics-wl-k06']!;
    expect(physLevel).toBeDefined();
    const state = createInitialState(new Date('2026-12-15T09:00:00+08:00'));

    const root = createRoot(container);
    act(() => {
      root.render(
        React.createElement(MicroLessonEngine, {
          key: 'phys-learn-phase',
          level: physLevel,
          state,
          dateKey: '2026-12-15',
          consecutiveClearsToday: 0,
          onCardReviewed: vi.fn(),
          onSaveSession: vi.fn(),
          onToggleMathHelp: vi.fn(),
          onToggleSound: vi.fn(),
          onLevelComplete: vi.fn(() => ({
            state,
            starsEarned: 3 as const,
            coinsAwarded: 12,
            gachaTokensAwarded: 0,
            isFirstClear: true,
            dailyLevelsCount: 1,
          })),
          onExitToMap: vi.fn(),
        })
      );
    });

    // Step 1 Slide 0 renders PhysicsMicroLab + 4-step workedExample with faded thinking card
    const slide0 = container.querySelector('[data-testid="learn-slide-0"]');
    expect(slide0).not.toBeNull();
    expect(slide0!.textContent).toContain('物理零基础 4 步透彻学');
    expect(container.querySelector('[data-testid="physics-learn-micro-lab"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="physics-micro-lab"]')).not.toBeNull();

    // Drag a slider inside PhysicsMicroLab -> updates lab state & marks interacted badge
    const slider = container.querySelector<HTMLInputElement>(
      '[data-testid="physics-micro-lab"] input[type="range"]'
    );
    expect(slider).not.toBeNull();
    const prevSummary = container.querySelector('[data-testid="physics-lab-summary"]')?.textContent ?? '';
    const nextVal = String(Math.min(Number(slider!.max), Number(slider!.value) + Number(slider!.step || 1) * 5));
    act(() => {
      setRangeValue(slider!, nextVal);
    });
    expect(container.querySelector('[data-testid="physics-learn-micro-lab"]')?.textContent).toContain(
      '已动手体验滑块'
    );
    expect(prevSummary.length).toBeGreaterThan(0);

    // 4-step workedExample faded card: hidden initially, revealed on clicking btn-reveal-fade-step
    const workedCard = container.querySelector('[data-testid="physics-worked-example"]');
    expect(workedCard).not.toBeNull();
    expect(container.querySelector('[data-testid="worked-example-fade-card"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="worked-example-fade-content"]')).toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-reveal-fade-step"]')!.click();
    });
    expect(container.querySelector('[data-testid="worked-example-fade-content"]')).not.toBeNull();

    // Mount directly in challenge phase to verify question-level stepHints (tier 1 & tier 2)
    const firstHintQIdx = physLevel.questionIds.findIndex(
      (id) => (QUESTION_BY_ID[id]?.stepHints?.length ?? 0) >= 2
    );
    expect(firstHintQIdx).toBeGreaterThanOrEqual(0);
    const hintQ = QUESTION_BY_ID[physLevel.questionIds[firstHintQIdx]!]!;

    act(() => {
      root.render(
        React.createElement(MicroLessonEngine, {
          key: 'phys-challenge-phase',
          level: physLevel,
          state,
          dateKey: '2026-12-15',
          initialSession: {
            levelId: physLevel.id,
            phase: 'challenge',
            stepIndex: firstHintQIdx,
            answersSoFar: {},
            wrongIds: [],
            startedAt: '2026-12-15T09:00:00Z',
            savedAt: '2026-12-15T09:01:00Z',
          },
          consecutiveClearsToday: 0,
          onCardReviewed: vi.fn(),
          onSaveSession: vi.fn(),
          onToggleMathHelp: vi.fn(),
          onToggleSound: vi.fn(),
          onLevelComplete: vi.fn(() => ({
            state,
            starsEarned: 2 as const,
            coinsAwarded: 8,
            gachaTokensAwarded: 0,
            isFirstClear: true,
            dailyLevelsCount: 1,
          })),
          onExitToMap: vi.fn(),
        })
      );
    });

    const hintBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-hint-kit"]');
    expect(hintBtn).not.toBeNull();
    act(() => {
      hintBtn!.click();
    });
    expect(container.querySelector('[data-testid="hint-tier-1"]')?.textContent).toContain(
      hintQ.stepHints![0]!
    );
    act(() => {
      hintBtn!.click();
    });
    expect(container.querySelector('[data-testid="hint-tier-2"]')?.textContent).toContain(
      hintQ.stepHints![1]!
    );

    act(() => {
      root.unmount();
    });
  });

  it('用例 3：语文 8 站 708 题全考纲 + 4 种轻互动组件（pause_slash / translate_blocks / sentence_surgery / formula_slots）触控交互同步草稿', () => {
    // Verify 8 Chinese stations & exact 708 questions (39 poetry + 237 objectives + 432 deep)
    const chineseStations = ALL_STATIONS.filter((st) => st.subject === 'chinese');
    expect(chineseStations.length).toBe(8);
    expect(CHINESE8A_POETRY_CARDS.length + CHINESE8A_OBJECTIVES.length + CHINESE8A_DEEP_QUESTIONS.length).toBe(708);
    const coveredChQs = chineseStations.reduce(
      (sum, st) => sum + st.levels.reduce((ls, l) => ls + l.questionIds.length, 0),
      0
    );
    expect(coveredChQs).toBe(708);

    const root = createRoot(container);

    // 1) pause_slash widget
    const pauseEntry = Object.entries(CHINESE8A_WIDGET_META).find(
      ([, spec]) => spec.kind === 'pause_slash'
    )!;
    expect(pauseEntry).toBeDefined();
    const pauseSpec = pauseEntry[1];
    if (pauseSpec.kind !== 'pause_slash') throw new Error('Expected pause_slash');
    let lastPauseResult: ChineseWidgetResult | null = null;
    act(() => {
      root.render(
        React.createElement(ChineseInteractiveWidget, {
          spec: pauseSpec,
          onChange: (r) => {
            lastPauseResult = r;
          },
        })
      );
    });
    expect(container.querySelector('[data-testid="chinese-widget-pause-slash"]')).not.toBeNull();
    for (const gap of pauseSpec.correctBreaks) {
      act(() => {
        container.querySelector<HTMLButtonElement>(`[data-testid="pause-gap-${gap}"]`)!.click();
      });
    }
    expect(lastPauseResult).not.toBeNull();
    expect(lastPauseResult!.isComplete).toBe(true);
    expect(lastPauseResult!.isCorrect).toBe(true);
    expect(lastPauseResult!.normalizedValue).toContain('/');
    expect(lastPauseResult!.mappedOptionLetter).toBe(pauseSpec.correctOptionLetter);

    // 2) translate_blocks widget
    const transEntry = Object.entries(CHINESE8A_WIDGET_META).find(
      ([, spec]) => spec.kind === 'translate_blocks'
    )!;
    expect(transEntry).toBeDefined();
    const transSpec = transEntry[1];
    if (transSpec.kind !== 'translate_blocks') throw new Error('Expected translate_blocks');
    let lastTransResult: ChineseWidgetResult | null = null;
    act(() => {
      root.render(
        React.createElement(ChineseInteractiveWidget, {
          spec: transSpec,
          onChange: (r) => {
            lastTransResult = r;
          },
        })
      );
    });
    expect(container.querySelector('[data-testid="chinese-widget-translate-blocks"]')).not.toBeNull();
    for (const slot of transSpec.slots) {
      const chipIdx = transSpec.wordBank.indexOf(slot.correctMeaning);
      expect(chipIdx).toBeGreaterThanOrEqual(0);
      act(() => {
        container.querySelector<HTMLButtonElement>(`[data-testid="translate-chip-${chipIdx}"]`)!.click();
      });
    }
    expect(lastTransResult!.isComplete).toBe(true);
    expect(lastTransResult!.isCorrect).toBe(true);
    expect(lastTransResult!.mappedOptionLetter).toBe(transSpec.correctOptionLetter);

    // 3) sentence_surgery widget
    const surgEntry = Object.entries(CHINESE8A_WIDGET_META).find(
      ([, spec]) => spec.kind === 'sentence_surgery'
    )!;
    expect(surgEntry).toBeDefined();
    const surgSpec = surgEntry[1];
    if (surgSpec.kind !== 'sentence_surgery') throw new Error('Expected sentence_surgery');
    let lastSurgResult: ChineseWidgetResult | null = null;
    act(() => {
      root.render(
        React.createElement(ChineseInteractiveWidget, {
          spec: surgSpec,
          onChange: (r) => {
            lastSurgResult = r;
          },
        })
      );
    });
    expect(container.querySelector('[data-testid="chinese-widget-sentence-surgery"]')).not.toBeNull();
    act(() => {
      container
        .querySelector<HTMLButtonElement>(`[data-testid="surgery-diag-${surgSpec.correctDiagnosis}"]`)!
        .click();
    });
    act(() => {
      container
        .querySelector<HTMLButtonElement>(`[data-testid="surgery-fix-${surgSpec.correctFixIndex}"]`)!
        .click();
    });
    expect(lastSurgResult!.isComplete).toBe(true);
    expect(lastSurgResult!.isCorrect).toBe(true);
    expect(lastSurgResult!.mappedOptionLetter).toBe(surgSpec.correctOptionLetter);

    // 4) formula_slots widget + integration check inside MicroLessonEngine draft sync
    const formEntry = Object.entries(CHINESE8A_WIDGET_META).find(
      ([, spec]) => spec.kind === 'formula_slots'
    )!;
    expect(formEntry).toBeDefined();
    const [formulaQId, formSpec] = formEntry;
    if (formSpec.kind !== 'formula_slots') throw new Error('Expected formula_slots');
    let lastFormResult: ChineseWidgetResult | null = null;
    act(() => {
      root.render(
        React.createElement(ChineseInteractiveWidget, {
          spec: formSpec,
          onChange: (r) => {
            lastFormResult = r;
          },
        })
      );
    });
    expect(container.querySelector('[data-testid="chinese-widget-formula-slots"]')).not.toBeNull();
    formSpec.slots.forEach((slot, slotIdx) => {
      act(() => {
        container
          .querySelector<HTMLButtonElement>(
            `[data-testid="formula-slot-${slotIdx}-opt-${slot.correctIndex}"]`
          )!
          .click();
      });
    });
    expect(lastFormResult!.isComplete).toBe(true);
    expect(lastFormResult!.isCorrect).toBe(true);
    expect(lastFormResult!.mappedOptionLetter).toBe(formSpec.correctOptionLetter);

    // Mount MicroLessonEngine on the level containing formulaQId and verify widget interaction marks pill answered!
    const formulaLevel = ALL_LEVEL_NODES.find((l) => l.questionIds.includes(formulaQId))!;
    const formulaIdx = formulaLevel.questionIds.indexOf(formulaQId);
    const st = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    act(() => {
      root.render(
        React.createElement(MicroLessonEngine, {
          level: formulaLevel,
          state: st,
          dateKey: '2026-12-15',
          initialSession: {
            levelId: formulaLevel.id,
            phase: 'challenge',
            stepIndex: formulaIdx,
            answersSoFar: {},
            wrongIds: [],
            startedAt: '2026-12-15T09:00:00Z',
            savedAt: '2026-12-15T09:01:00Z',
          },
          consecutiveClearsToday: 0,
          onCardReviewed: vi.fn(),
          onSaveSession: vi.fn(),
          onToggleMathHelp: vi.fn(),
          onToggleSound: vi.fn(),
          onLevelComplete: vi.fn(() => ({
            state: st,
            starsEarned: 3 as const,
            coinsAwarded: 12,
            gachaTokensAwarded: 0,
            isFirstClear: true,
            dailyLevelsCount: 1,
          })),
          onExitToMap: vi.fn(),
        })
      );
    });

    expect(container.querySelector('[data-testid="chinese-widget-formula-slots"]')).not.toBeNull();
    formSpec.slots.forEach((slot, slotIdx) => {
      act(() => {
        container
          .querySelector<HTMLButtonElement>(
            `[data-testid="formula-slot-${slotIdx}-opt-${slot.correctIndex}"]`
          )!
          .click();
      });
    });
    expect(
      container.querySelector(`[data-testid="batch-nav-pill-${formulaIdx}"]`)?.className
    ).toContain('is-answered');

    act(() => {
      root.unmount();
    });
  });

  it('用例 4：横向童话长卷大地图（7 科奇境、SVG 路径、底栏迷你定位条、MapNodePopover 透明 1/2/3 星标准条与本关错题回顾入口）', async () => {
    const seeded = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    seeded.mistakeBook = recordMistakeSnapshot(undefined, {
      questionId: 'BIO-01',
      subject: 'bio',
      levelId: 'bio-sw-k01',
      snapshot: { selectedOpts: ['A'], levelId: 'bio-sw-k01', at: '2026-12-15T08:00:00Z' },
    });
    saveState(seeded);

    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });

    expect(container.querySelector('[data-testid="horizontal-fairytale-map"]')).not.toBeNull();
    const scroller = container.querySelector('[data-testid="fairytale-map-scroller"]');
    expect(scroller).not.toBeNull();
    expect(scroller!.querySelectorAll('svg path').length).toBeGreaterThan(0);

    // Bottom chapter minimap & recenter mainline button
    const minimap = container.querySelector('[data-testid="map-chapter-minimap"]');
    expect(minimap).not.toBeNull();
    expect(minimap!.querySelectorAll('[data-testid^="station-banner-"]').length).toBe(5); // Bio has 5 stations
    expect(container.querySelector('[data-testid="btn-recenter-mainline"]')).not.toBeNull();

    // Switch through all 7 subjects -> each renders a distinct fairytale realm name & SVG path
    const subjects: QuestSubjectTab[] = [
      'bio',
      'geo',
      'history',
      'physics',
      'english',
      'chinese',
      'math',
    ];
    const realmNames = new Set<string>();
    for (const subj of subjects) {
      act(() => {
        container.querySelector<HTMLButtonElement>(`[data-testid="subject-tab-${subj}"]`)!.click();
      });
      const realmText = container.querySelector('[data-testid="fairytale-realm-name"]')?.textContent?.trim();
      expect(realmText, `Missing realm name for ${subj}`).toBeTruthy();
      realmNames.add(realmText!);
    }
    expect(realmNames.size).toBe(7);

    // Switch back to Bio -> inspect bio-sw-k01 mistake badge & MapNodePopover 1/2/3 star rules + level mistakes link
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="subject-tab-bio"]')!.click();
    });
    expect(container.querySelector('[data-testid="level-mistake-badge-bio-sw-k01"]')).not.toBeNull();

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="level-info-bio-sw-k01"]')!.click();
    });
    const popover = container.querySelector('[data-testid="map-node-popover"]');
    expect(popover).not.toBeNull();
    const starRules = container.querySelector('[data-testid="star-rules-strip"]');
    expect(starRules).not.toBeNull();
    expect(starRules!.textContent).toContain('1 星');
    expect(starRules!.textContent).toContain('2 星');
    expect(starRules!.textContent).toContain('3 星');

    // Click "本关错题回顾" inside MapNodePopover -> jumps directly to MistakeBook scoped to bio-sw-k01
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-level-mistakes"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="mistake-book"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="mistake-level-banner"]')).not.toBeNull();

    act(() => {
      root.unmount();
    });
  });

  it('用例 5：14 层零穿模甜酷小恶魔混搭换装（PaperDollRenderer + equipDollLayer 互斥规则 + 8 件老配饰无损映射 + 购入 dw-* 与解锁 yuzu/nightcat 重载 100% 保留）', async () => {
    // 1) 14 semantic render layers & PaperDollRenderer SVG coordinate lock
    expect(DOLL_RENDER_LAYERS.length).toBe(14);
    expect(Object.keys(LEGACY_MASCOT_TO_WARDROBE_MAP).length).toBe(8);

    const legacyAccIds = [
      'acc-goggles',
      'acc-crown',
      'acc-scarf',
      'acc-bow',
      'acc-headphones',
      'acc-glasses',
      'acc-book',
      'acc-wand',
    ];
    const mappedWardrobe = mapLegacyMascotItemsToWardrobe(legacyAccIds);
    expect(mappedWardrobe.length).toBe(8);
    expect(mappedWardrobe.every((id) => id.startsWith('dw-'))).toBe(true);

    // 2) equipDollLayer mutual exclusion rules
    const berryStarter = DEFAULT_DOLL_OUTFITS['berry']!;
    expect(berryStarter.equippedLayers['top']).toBe('dw-top-devil-tee');
    expect(berryStarter.equippedLayers['bottom']).toBe('dw-bot-puff-skirt');

    // Equipping a dress MUST clear both top & bottom
    const dressItem = DOLL_WARDROBE_CATALOG.find((i) => i.slot === 'dress')!;
    const withDress = equipDollLayer(berryStarter, dressItem.id, 'dress');
    expect(withDress.equippedLayers['dress']).toBe(dressItem.id);
    expect(withDress.equippedLayers['top']).toBeUndefined();
    expect(withDress.equippedLayers['bottom']).toBeUndefined();

    // Equipping top again MUST clear dress
    const backToTop = equipDollLayer(withDress, 'dw-top-devil-tee', 'top');
    expect(backToTop.equippedLayers['top']).toBe('dw-top-devil-tee');
    expect(backToTop.equippedLayers['dress']).toBeUndefined();

    // Full-hood <-> blocksFullHood exclusion
    const withCrown = equipDollLayer(berryStarter, 'dw-head-star-crown', 'headwear');
    expect(withCrown.equippedLayers['headwear']).toBe('dw-head-star-crown');
    const backToHood = equipDollLayer(withCrown, 'dw-head-devil-hood', 'headwear');
    expect(backToHood.equippedLayers['headwear']).toBe('dw-head-devil-hood');

    // Dango ignores unsupported chibi_girl slots (e.g. dress)
    const dangoStarter = DEFAULT_DOLL_OUTFITS['dango']!;
    const dangoAttemptDress = equipDollLayer(dangoStarter, dressItem.id, 'dress');
    expect(dangoAttemptDress.equippedLayers['dress']).toBeUndefined();

    // Render PaperDollRenderer and verify viewBox="0 0 512 512" + 14 data-render-layer groups
    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(PaperDollRenderer, { dollId: 'berry', outfit: berryStarter }));
    });
    const dollSvg = container.querySelector('[data-testid="paper-doll-renderer"]');
    expect(dollSvg).not.toBeNull();
    expect(dollSvg!.getAttribute('viewBox')).toBe('0 0 512 512');
    expect(dollSvg!.querySelectorAll('[data-render-layer]').length).toBe(14);
    expect(dollSvg!.getAttribute('data-hood-active')).toBe('true');

    // 3) Full App persistence flow: purchase dw-* item + unlock yuzu + unlock nightcat -> reload via loadState & JSON round-trip!
    const seeded = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    seeded.wallet.coins = 400;
    saveState(seeded);

    act(() => {
      root.render(React.createElement(App));
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="star-house"]')).not.toBeNull();

    act(() => {
      const wardrobeBtn =
        container.querySelector<HTMLButtonElement>('[data-testid="v6-fab-wardrobe"]') ??
        container.querySelector<HTMLButtonElement>('[data-testid="btn-open-wardrobe"]');
      wardrobeBtn!.click();
    });
    expect(container.querySelector('[data-testid="wardrobe-modal"]')).not.toBeNull();

    // Buy a non-starter headwear dw-* item: dw-head-moon-lace (82 coins in V4)
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-wardrobe-buy-dw-head-moon-lace"]')!.click();
    });
    // Unlock yuzu (95 coins in V4)
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="wardrobe-char-yuzu"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-unlock-char-yuzu"]')!.click();
    });
    // Unlock nightcat (210 coins in V4)
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="wardrobe-char-nightcat"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-unlock-char-nightcat"]')!.click();
    });

    // Reload from localStorage (loadState) -> 100% preserved!
    const reloaded = loadState();
    const ownedAfter = reloaded.starCabin?.ownedItemIds ?? [];
    expect(ownedAfter).toContain('dw-head-moon-lace');
    expect(isDollCharacterUnlocked('yuzu', ownedAfter)).toBe(true);
    expect(isDollCharacterUnlocked('nightcat', ownedAfter)).toBe(true);
    expect(reloaded.wallet.coins).toBe(400 - 82 - 95 - 210);

    // JSON export -> import round-trip also preserves dw-*, yuzu, nightcat 100%
    const roundTripped = importStateJson(exportStateJson(reloaded), new Date('2026-12-15T10:00:00+08:00'));
    expect(roundTripped.ok).toBe(true);
    if (roundTripped.ok) {
      const rtOwned = roundTripped.state.starCabin?.ownedItemIds ?? [];
      expect(rtOwned).toContain('dw-head-moon-lace');
      expect(isDollCharacterUnlocked('yuzu', rtOwned)).toBe(true);
      expect(isDollCharacterUnlocked('nightcat', rtOwned)).toBe(true);
    }

    act(() => {
      root.unmount();
    });
  });

  it('用例 6：米加小镇双层 4 房联动大房子（4 间房间快切、多角色同屏、家具摆放与翻转缩放、床/书桌/甜品桌/魔镜/扭蛋机/奖杯柜互动与家长防分心闸门）', async () => {
    // Explicitly opt into V5 compatibility channel to verify 100% zero-regression fallback
    window.localStorage.setItem('g8_v6_house_preview_v1', '0');
    const seeded = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    seeded.starCabin = {
      ownedItemIds: [...STARTER_CABIN_ITEM_IDS, 'yuzu', 'bed-cream', 'table-dessert'],
      equipped: { room: 'room-cream', window: 'win-sunny', desk: 'desk-oak', hat: 'acc-goggles' },
      lampOn: true,
      mascotName: '星团子',
    };
    saveState(seeded);

    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="miga-town-house"]')).not.toBeNull();

    // 1) All 6 rooms rendered & quick-focus buttons switch rooms cleanly
    const roomIds = [
      'room-bedroom',
      'room-closet',
      'room-study',
      'room-studio',
      'room-living',
      'room-garden',
    ] as const;
    for (const rid of roomIds) {
      expect(container.querySelector(`[data-testid="miga-room-${rid}"]`)).not.toBeNull();
      const focusBtn = container.querySelector<HTMLButtonElement>(`[data-testid="btn-room-focus-${rid}"]`);
      expect(focusBtn).not.toBeNull();
      act(() => {
        focusBtn!.click();
      });
      expect(focusBtn!.className).toContain('active');
    }
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-room-focus-all"]')!.click();
    });

    // 2) Multi-doll co-presence (berry + dango initially, plus toggle yuzu in backpack -> 3 dolls on screen)
    expect(container.querySelector('[data-testid="miga-doll-berry"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="cabin-mascot-btn"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-toggle-backpack"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="bp-tab-dolls"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-toggle-doll-yuzu"]')!.click();
    });
    expect(container.querySelector('[data-testid="miga-doll-yuzu"]')).not.toBeNull();

    // 3) Decorate mode: place furniture from backpack, flip & scale -> persists to localStorage
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-mode-decorate"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="bp-tab-furniture"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-place-item-desk-oak"]')!.click();
    });
    expect(container.querySelector('[data-testid="miga-furn-toolbar"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-furn-flip"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-furn-scale"]')!.click();
    });
    const afterDecorate = loadState();
    const placedList = afterDecorate.starCabin?.placements ?? [];
    const customDesk = placedList.find((p) => p.instanceId.startsWith('plc-desk-oak-'));
    expect(customDesk).toBeDefined();
    expect(customDesk!.flipped).toBe(true);
    expect(customDesk!.scale).toBe(1.25);

    // 4) Play mode interactions: bed, desk, dessert table, vanity mirror (wardrobe), gacha booth (gacha), trophy cabinet
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-mode-play"]')!.click();
    });
    const clickItem = (instanceId: string) => {
      const btn = container.querySelector<HTMLButtonElement>(`[data-testid="miga-item-${instanceId}"]`);
      expect(btn, `Missing furniture ${instanceId}`).not.toBeNull();
      act(() => {
        btn!.click();
      });
    };

    // Bed interaction
    clickItem('init-bed-lace');
    expect(container.querySelector('[data-testid="cabin-speech-bubble"]')?.textContent).toContain('床上');
    // Study desk interaction
    clickItem('init-study-desk');
    expect(container.querySelector('[data-testid="cabin-speech-bubble"]')?.textContent).toContain('书桌');
    // Dessert table interaction
    clickItem('init-living-dessert');
    expect(container.querySelector('[data-testid="cabin-speech-bubble"]')?.textContent).toContain('甜品桌');
    // Vanity mirror (in 3F right closet) -> opens WardrobeModal
    clickItem('init-closet-vanity');
    expect(container.querySelector('[data-testid="wardrobe-modal"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-close-wardrobe"]')!.click();
    });
    // Gacha booth -> opens CabinShopModal
    clickItem('init-living-gacha');
    expect(container.querySelector('[data-testid="cabin-shop-modal"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-close-cabin-shop"]')!.click();
    });
    // Trophy cabinet -> opens miga-trophy-panel
    clickItem('init-study-cabinet');
    expect(container.querySelector('[data-testid="miga-trophy-panel"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-close-trophy-panel"]')!.click();
    });

    // 5) Parent anti-distraction gate: lock cabin until 3 levels cleared today
    act(() => {
      root.unmount();
    });
    const lockedState = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    lockedState.settings.cabinUnlockAfterLevels = 3;
    saveState(lockedState);

    const root2 = createRoot(container);
    act(() => {
      root2.render(React.createElement(App));
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="cabin-lock-banner"]')).not.toBeNull();
    expect(container.querySelector<HTMLButtonElement>('[data-testid="btn-mode-decorate"]')?.disabled).toBe(true);
    expect(container.querySelector<HTMLButtonElement>('[data-testid="btn-open-wardrobe"]')?.disabled).toBe(true);
    expect(container.querySelector<HTMLButtonElement>('[data-testid="btn-open-gacha"]')?.disabled).toBe(true);

    act(() => {
      root2.unmount();
    });
  });

  it('用例 7：3/4/5 星白帽保底抽卡（0 重复 + 5 抽保底 ≥4 星 + 10 抽保底 5 星 + 排除成就限定）+ GachaCinemaOverlay 跳过', () => {
    let st = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    const achIds = new Set(
      CABIN_CATALOG.filter((i) => i.acquireMode === 'achievement').map((i) => i.id)
    );
    expect(achIds.size).toBe(6);

    st.wallet.gachaTokens = 360;
    const seen = new Set<string>();
    const tierHistory: number[] = [];

    // RNG pinned to 0.0 -> always picks lowest tier unless pity triggers!
    for (let roll = 1; roll <= 10; roll++) {
      const res = rollCabinGacha(st, () => 0);
      expect(res.ok, `Roll #${roll} failed`).toBe(true);
      expect(res.item).toBeDefined();
      expect(seen.has(res.item!.id), `Duplicate item ${res.item!.id}`).toBe(false);
      expect(achIds.has(res.item!.id), `Achievement item leaked ${res.item!.id}`).toBe(false);
      seen.add(res.item!.id);
      tierHistory.push(res.starTier ?? 3);
      st = res.state;
    }

    // Rolls 1..4 -> 3-star; Roll 5 -> pity4 guarantees >= 4-star; Roll 10 -> pity5 guarantees 5-star!
    expect(tierHistory.slice(0, 4)).toEqual([3, 3, 3, 3]);
    expect(tierHistory[4]).toBeGreaterThanOrEqual(4);
    expect(tierHistory[9]).toBe(5);
    expect(st.starCabin?.gachaPity4).toBe(0);
    expect(st.starCabin?.gachaPity5).toBe(0);

    // Exhaust remaining 340 items in the 350-item V3 gacha pool: 0 duplicates & 0 achievement trophies
    for (let roll = 11; roll <= 350; roll++) {
      const res = rollCabinGacha(st, () => 0.25);
      expect(res.ok, `Roll #${roll} failed`).toBe(true);
      expect(seen.has(res.item!.id)).toBe(false);
      expect(achIds.has(res.item!.id)).toBe(false);
      seen.add(res.item!.id);
      st = res.state;
    }
    expect(seen.size).toBe(350);
    expect(rollCabinGacha(st).ok).toBe(false);

    // GachaCinemaOverlay skip flow (5-star item): starts in 'charge', skip jumps straight to 'reveal'
    const fiveStarItem = CABIN_ITEM_BY_ID['room-sweetcool']!;
    const onPrimary = vi.fn();
    const onClose = vi.fn();
    const root = createRoot(container);
    act(() => {
      root.render(
        React.createElement(GachaCinemaOverlay, {
          item: fiveStarItem,
          starTier: 5,
          soundEnabled: false,
          onPrimaryAction: onPrimary,
          onClose,
        })
      );
    });

    const overlay = container.querySelector('[data-testid="gacha-cinema-overlay"]');
    expect(overlay).not.toBeNull();
    expect(overlay!.getAttribute('data-star-tier')).toBe('5');
    expect(overlay!.getAttribute('data-cinema-phase')).toBe('charge');

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-skip-gacha-cinema"]')!.click();
    });
    expect(overlay!.getAttribute('data-cinema-phase')).toBe('reveal');
    expect(container.querySelector('[data-testid="gacha-cinema-reveal-card"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="gacha-cinema-item-name"]')?.textContent).toContain(
      fiveStarItem.name
    );

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-gacha-cinema-equip"]')!.click();
    });
    expect(onPrimary).toHaveBeenCalledTimes(1);

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-gacha-cinema-close"]')!.click();
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    act(() => {
      root.unmount();
    });
  });

  it('用例 8：24 项阶梯成就（全历史 >7 天连续打卡含容错盾 + 幂等领奖防重复刷币 + 解锁 5 星成就奖杯）', async () => {
    expect(ACHIEVEMENT_DEFS.length).toBe(24);
    const tier4Achievements = ACHIEVEMENT_DEFS.filter((a) => a.tier === 4);
    expect(tier4Achievements.length).toBe(6);
    for (const ach of tier4Achievements) {
      expect(ach.unlockItemId).toBeTruthy();
      expect(CABIN_ITEM_BY_ID[ach.unlockItemId!]?.acquireMode).toBe('achievement');
      expect(CABIN_ITEM_BY_ID[ach.unlockItemId!]?.starTier).toBe(5);
    }

    // Seed 30 consecutive historical days ending today (matching App's runtime dateKey), with day -12 bridged strictly by weeklyShield!
    const now = new Date();
    const endDateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const state = createInitialState(now);
    const dailyCleared: Record<string, string[]> = {};
    for (let offset = -29; offset <= 0; offset++) {
      const dk = buildDateKeyOffset(endDateKey, offset);
      if (offset === -12) {
        // Zero levels cleared on this day, bridged solely by weekly shield
        state.dailyRecords[dk] = {
          dateKey: dk,
          blockResults: {},
          totalCoinsEarned: 0,
          goldStarAwarded: true,
          usedWeeklyShield: true,
          physicsCheckedIds: [],
          activeMinutes: 0,
        };
      } else {
        dailyCleared[dk] = ['bio-sw-k01'];
      }
    }
    state.dailyLevelsCleared = dailyCleared;

    // Full-history streak breaks past legacy 7-day cap and counts all 30 days including the shield day
    expect(computeFullStreakDays(state, endDateKey)).toBe(30);

    const evaluated = evaluateAchievements(state, endDateKey);
    expect(evaluated.length).toBe(24);
    for (const id of ['ach-streak-3', 'ach-streak-7', 'ach-streak-14', 'ach-streak-30']) {
      const entry = evaluated.find((e) => e.def.id === id);
      expect(entry?.unlocked, `Expected ${id} unlocked`).toBe(true);
      expect(entry?.canClaim, `Expected ${id} claimable`).toBe(true);
    }

    // Pure engine idempotent claim test: first claim grants V4 tier-4 coins (60) + gachaTokens (1) + 5-star trophy, second claim rejected!
    const streak30Def = ACHIEVEMENT_DEFS.find((a) => a.id === 'ach-streak-30')!;
    const claim1 = claimAchievementReward(state, {
      id: streak30Def.id,
      coins: streak30Def.rewardCoins,
      gachaTokens: streak30Def.rewardGachaTokens,
      unlockItemId: streak30Def.unlockItemId,
      nowIso: '2026-12-15T10:00:00.000Z',
    });
    expect(claim1.ok).toBe(true);
    expect(claim1.coinsAwarded).toBe(60);
    expect(claim1.gachaTokensAwarded).toBe(1);
    expect(claim1.unlockedItemId).toBe('trophy-star-hourglass');
    expect(claim1.state.wallet.coins).toBe(60);
    expect(claim1.state.starCabin?.ownedItemIds).toContain('trophy-star-hourglass');

    const claimDup = claimAchievementReward(claim1.state, {
      id: streak30Def.id,
      coins: streak30Def.rewardCoins,
      gachaTokens: streak30Def.rewardGachaTokens,
      unlockItemId: streak30Def.unlockItemId,
      nowIso: '2026-12-15T10:01:00.000Z',
    });
    expect(claimDup.ok).toBe(false);
    expect(claimDup.coinsAwarded).toBe(0);
    expect(claimDup.gachaTokensAwarded).toBe(0);
    expect(claimDup.state.wallet.coins).toBe(60);

    // Full App UI test: claim ach-streak-30 inside StarHouse achievements tab -> stamp rendered & persisted
    saveState(state);
    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="star-house"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="starhouse-subtab-achievements"]')!.click();
    });
    expect(container.querySelector('[data-testid="achievements-section"]')).not.toBeNull();
    expect(container.querySelectorAll('[data-testid^="achievement-card-"]').length).toBe(24);
    expect(container.querySelector('[data-testid="full-streak-pill"]')?.textContent).toContain('30 天');

    const claimBtn = container.querySelector<HTMLButtonElement>(
      '[data-testid="btn-claim-achievement-ach-streak-30"]'
    );
    expect(claimBtn).not.toBeNull();
    act(() => {
      claimBtn!.click();
    });
    expect(
      container.querySelector('[data-testid="achievement-claimed-stamp-ach-streak-30"]')
    ).not.toBeNull();
    expect(
      container.querySelector('[data-testid="btn-claim-achievement-ach-streak-30"]')
    ).toBeNull();

    const persisted = loadState();
    expect(persisted.claimedAchievements?.['ach-streak-30']?.rewardGranted).toBe(true);
    expect(persisted.starCabin?.ownedItemIds).toContain('trophy-star-hourglass');
    expect(persisted.wallet.coins).toBe(60);
    expect(ALL_QUESTIONS.length).toBe(3670);

    act(() => {
      root.unmount();
    });
  });

  it('[P0-4] buyCabinItem 硬拦截全部 6 件 acquireMode === achievement 奖杯（0 币与高余额均不可直购）', () => {
    const achievementTrophies = CABIN_CATALOG.filter(
      (item) => item.acquireMode === 'achievement'
    );
    expect(achievementTrophies.length).toBe(6);

    for (const startingCoins of [0, 999]) {
      const state = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
      state.wallet.coins = startingCoins;

      for (const trophy of achievementTrophies) {
        const res = buyCabinItem(state, trophy.id);
        expect(res.ok, `Trophy ${trophy.id} must NOT be purchasable with ${startingCoins} coins`).toBe(
          false
        );
        expect(res.reason).toContain('专属奖励');
        expect(res.state.starCabin?.ownedItemIds ?? []).not.toContain(trophy.id);
        expect(res.state.wallet.coins).toBe(startingCoins);
      }
    }
  });

  it('[P1-5] applyLevelCompletion 传 isPracticeOnly: true 返 0 币 0 扭蛋币且不写 dailyLevelsCleared/levelProgress；evaluateAchievements 排除 revenge-* 虚拟关', () => {
    const base = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    base.wallet.coins = 50;
    base.wallet.gachaTokens = 2;
    base.dailyLevelsCleared = {};
    base.levelProgress = {};

    const practiceRevenge = applyLevelCompletion(base, {
      levelId: 'revenge-bio-2026-12-15',
      subject: 'bio',
      blockId: 'block6_review',
      dateKey: '2026-12-15',
      startedAt: '2026-12-15T09:00:00.000Z',
      completedAt: '2026-12-15T09:02:00.000Z',
      durationSec: 120,
      totalQuestions: 2,
      firstTryCorrectCount: 2,
      firstTryWrongIds: [],
      usedHintsCount: 0,
      skippedCount: 0,
      isRevenge: true,
      isPracticeOnly: true,
    });
    expect(practiceRevenge.coinsAwarded).toBe(0);
    expect(practiceRevenge.gachaTokensAwarded).toBe(0);
    expect(practiceRevenge.isFirstClear).toBe(false);
    expect(practiceRevenge.dailyLevelsCount).toBe(0);
    expect(practiceRevenge.state.wallet.coins).toBe(50);
    expect(practiceRevenge.state.wallet.gachaTokens).toBe(2);
    expect(practiceRevenge.state.dailyLevelsCleared?.['2026-12-15']).toBeUndefined();
    expect(practiceRevenge.state.levelProgress?.['revenge-bio-2026-12-15']).toBeUndefined();
    expect(Object.keys(practiceRevenge.state.levelProgress ?? {})).toEqual([]);
    expect(practiceRevenge.state.dailyRecords['2026-12-15']).toBeUndefined();

    // Even when passed a real levelId, isPracticeOnly: true must still award 0 and never mutate progress
    const practiceReal = applyLevelCompletion(base, {
      levelId: 'bio-sw-k01',
      subject: 'bio',
      blockId: 'block1_biogeo',
      dateKey: '2026-12-15',
      startedAt: '2026-12-15T09:05:00.000Z',
      completedAt: '2026-12-15T09:07:00.000Z',
      durationSec: 120,
      totalQuestions: 5,
      firstTryCorrectCount: 5,
      firstTryWrongIds: [],
      usedHintsCount: 0,
      skippedCount: 0,
      isPracticeOnly: true,
    });
    expect(practiceReal.coinsAwarded).toBe(0);
    expect(practiceReal.gachaTokensAwarded).toBe(0);
    expect(practiceReal.state.dailyLevelsCleared?.['2026-12-15']).toBeUndefined();
    expect(practiceReal.state.levelProgress?.['bio-sw-k01']).toBeUndefined();

    // evaluateAchievements must ignore virtual revenge-* and unknown IDs in levelProgress
    const polluted = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    polluted.levelProgress = {
      'bio-sw-k01': {
        levelId: 'bio-sw-k01',
        stars: 3,
        bestAccuracyPct: 100,
        completedCount: 1,
        lastPlayedAt: '2026-12-15T09:00:00.000Z',
      },
      'revenge-physics-2026-12-15': {
        levelId: 'revenge-physics-2026-12-15',
        stars: 3,
        bestAccuracyPct: 100,
        completedCount: 3,
        lastPlayedAt: '2026-12-15T09:10:00.000Z',
      },
      'revenge-math-2026-12-15': {
        levelId: 'revenge-math-2026-12-15',
        stars: 3,
        bestAccuracyPct: 100,
        completedCount: 2,
        lastPlayedAt: '2026-12-15T09:15:00.000Z',
      },
      'revenge-english-2026-12-15': {
        levelId: 'revenge-english-2026-12-15',
        stars: 3,
        bestAccuracyPct: 100,
        completedCount: 2,
        lastPlayedAt: '2026-12-15T09:20:00.000Z',
      },
      'revenge-bio-2026-12-15': {
        levelId: 'revenge-bio-2026-12-15',
        stars: 3,
        bestAccuracyPct: 100,
        completedCount: 4,
        lastPlayedAt: '2026-12-15T09:25:00.000Z',
      },
    };
    const evaluated = evaluateAchievements(polluted, '2026-12-15');
    expect(evaluated.find((a) => a.def.id === 'ach-star-1')?.current).toBe(1);
    expect(evaluated.find((a) => a.def.id === 'ach-comeback-1')?.current).toBe(0);
    expect(evaluated.find((a) => a.def.id === 'ach-comeback-2')?.current).toBe(0);
    expect(evaluated.find((a) => a.def.id === 'ach-explorer-1')?.current).toBe(1);
  });

  it('[P1-8] hydrateState 无损迁移 V1 语文旧 ID（ch-poem-01、ch-obj-01）至对应 V2 ch-yw-* 关卡且清理失效 savedSession', () => {
    const mappedPoem01 = LEGACY_CHINESE_LEVEL_ID_MAP['ch-poem-01'];
    const mappedObj01 = LEGACY_CHINESE_LEVEL_ID_MAP['ch-obj-01'];
    expect(mappedPoem01).toBeTruthy();
    expect(mappedObj01).toBeTruthy();
    expect(mappedPoem01!.startsWith('ch-yw-')).toBe(true);
    expect(mappedObj01!.startsWith('ch-yw-')).toBe(true);
    expect(LEVEL_BY_ID[mappedPoem01!]).toBeDefined();
    expect(LEVEL_BY_ID[mappedObj01!]).toBeDefined();

    // Every legacy mapping target must point to a real V2 level node
    for (const [legacyId, v2Id] of Object.entries(LEGACY_CHINESE_LEVEL_ID_MAP)) {
      expect(LEVEL_BY_ID[v2Id], `Legacy ${legacyId} mapped to unknown V2 level ${v2Id}`).toBeDefined();
    }

    const legacyV1State = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    legacyV1State.levelProgress = {
      'ch-poem-01': {
        levelId: 'ch-poem-01',
        stars: 3,
        bestAccuracyPct: 96,
        completedCount: 2,
        lastPlayedAt: '2026-12-10T10:00:00.000Z',
      },
      'ch-poem-02': {
        levelId: 'ch-poem-02',
        stars: 2,
        bestAccuracyPct: 80,
        completedCount: 1,
        lastPlayedAt: '2026-12-11T10:00:00.000Z',
      },
      'ch-obj-01': {
        levelId: 'ch-obj-01',
        stars: 2,
        bestAccuracyPct: 88,
        completedCount: 1,
        lastPlayedAt: '2026-12-12T10:00:00.000Z',
      },
    };
    legacyV1State.dailyLevelsCleared = {
      '2026-12-12': ['ch-poem-01', 'ch-poem-02', 'ch-obj-01'],
    };
    legacyV1State.savedSession = {
      levelId: 'ch-poem-01',
      phase: 'challenge',
      stepIndex: 0,
      answersSoFar: {},
      wrongIds: [],
      startedAt: '2026-12-12T09:00:00.000Z',
      savedAt: '2026-12-12T09:05:00.000Z',
    };

    const migrated = importStateJson(
      JSON.stringify(legacyV1State),
      new Date('2026-12-15T09:00:00+08:00')
    );
    expect(migrated.ok).toBe(true);
    if (!migrated.ok) return;

    expect(migrated.state.levelProgress?.['ch-poem-01']).toBeUndefined();
    expect(migrated.state.levelProgress?.['ch-poem-02']).toBeUndefined();
    expect(migrated.state.levelProgress?.['ch-obj-01']).toBeUndefined();
    expect(migrated.state.levelProgress?.[mappedPoem01!]).toEqual({
      levelId: mappedPoem01,
      stars: 3,
      bestAccuracyPct: 96,
      completedCount: 2,
      lastPlayedAt: '2026-12-11T10:00:00.000Z',
    });
    expect(migrated.state.levelProgress?.[mappedObj01!]).toEqual({
      levelId: mappedObj01,
      stars: 2,
      bestAccuracyPct: 88,
      completedCount: 1,
      lastPlayedAt: '2026-12-12T10:00:00.000Z',
    });
    expect(migrated.state.dailyLevelsCleared?.['2026-12-12']).toEqual([
      mappedPoem01,
      mappedObj01,
    ]);
    expect(migrated.state.savedSession?.levelId).toBe(mappedPoem01);

    // Invalid/removed savedSession levelId must be cleared cleanly to null on hydrateState / loadState
    const invalidSessionState = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    invalidSessionState.savedSession = {
      levelId: 'obsolete-removed-level-v1',
      phase: 'challenge',
      stepIndex: 1,
      answersSoFar: {},
      wrongIds: [],
      startedAt: '2026-12-12T09:00:00.000Z',
      savedAt: '2026-12-12T09:05:00.000Z',
    };
    const cleanedImport = importStateJson(
      JSON.stringify(invalidSessionState),
      new Date('2026-12-15T09:00:00+08:00')
    );
    expect(cleanedImport.ok).toBe(true);
    if (cleanedImport.ok) {
      expect(cleanedImport.state.savedSession).toBeNull();
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(invalidSessionState));
    const loaded = loadState(new Date('2026-12-15T09:00:00+08:00'));
    expect(loaded.savedSession).toBeNull();
  });

  it('[P2-10] ach-star-30 与 ach-mistake-50 领奖解锁 dw-aura-champion-halo 与 dw-eye-moon-monocle 并经 saveState/loadState 往返保留', () => {
    const star30Def = ACHIEVEMENT_DEFS.find((a) => a.id === 'ach-star-30');
    const mistake50Def = ACHIEVEMENT_DEFS.find((a) => a.id === 'ach-mistake-50');
    expect(star30Def?.unlockItemId).toBe('dw-aura-champion-halo');
    expect(mistake50Def?.unlockItemId).toBe('dw-eye-moon-monocle');

    let state = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    const lp: NonNullable<typeof state.levelProgress> = {};
    for (const node of ALL_LEVEL_NODES.slice(0, 30)) {
      lp[node.id] = {
        levelId: node.id,
        stars: 3,
        bestAccuracyPct: 100,
        completedCount: 1,
        lastPlayedAt: '2026-12-15T08:00:00.000Z',
      };
    }
    state.levelProgress = lp;

    let book = state.mistakeBook;
    for (const q of ALL_QUESTIONS.slice(0, 50)) {
      book = recordMistakeSnapshot(book, {
        questionId: q.id,
        subject: q.subject,
        snapshot: { textVal: 'wrong', at: '2026-12-14T08:00:00.000Z' },
      });
      book = resolveMistake(book, q.id, '2026-12-15T08:30:00.000Z');
    }
    state.mistakeBook = book;

    const evaluated = evaluateAchievements(state, '2026-12-15');
    const star30Prog = evaluated.find((a) => a.def.id === 'ach-star-30');
    const mistake50Prog = evaluated.find((a) => a.def.id === 'ach-mistake-50');
    expect(star30Prog?.unlocked).toBe(true);
    expect(star30Prog?.canClaim).toBe(true);
    expect(mistake50Prog?.unlocked).toBe(true);
    expect(mistake50Prog?.canClaim).toBe(true);

    const claimStar = claimAchievementReward(state, {
      id: star30Def!.id,
      coins: star30Def!.rewardCoins,
      gachaTokens: star30Def!.rewardGachaTokens,
      unlockItemId: star30Def!.unlockItemId,
      nowIso: '2026-12-15T09:10:00.000Z',
    });
    expect(claimStar.ok).toBe(true);
    expect(claimStar.unlockedItemId).toBe('dw-aura-champion-halo');
    state = claimStar.state;

    const claimMistake = claimAchievementReward(state, {
      id: mistake50Def!.id,
      coins: mistake50Def!.rewardCoins,
      gachaTokens: mistake50Def!.rewardGachaTokens,
      unlockItemId: mistake50Def!.unlockItemId,
      nowIso: '2026-12-15T09:11:00.000Z',
    });
    expect(claimMistake.ok).toBe(true);
    expect(claimMistake.unlockedItemId).toBe('dw-eye-moon-monocle');
    state = claimMistake.state;

    expect(state.starCabin?.ownedItemIds).toContain('dw-aura-champion-halo');
    expect(state.starCabin?.ownedItemIds).toContain('dw-eye-moon-monocle');

    // Persist via saveState -> reload via loadState and verify both wardrobe unlocks survive intact
    expect(saveState(state)).toBe(true);
    const reloaded = loadState(new Date('2026-12-15T09:15:00+08:00'));
    expect(reloaded.starCabin?.ownedItemIds).toContain('dw-aura-champion-halo');
    expect(reloaded.starCabin?.ownedItemIds).toContain('dw-eye-moon-monocle');
    expect(reloaded.claimedAchievements?.['ach-star-30']?.rewardGranted).toBe(true);
    expect(reloaded.claimedAchievements?.['ach-mistake-50']?.rewardGranted).toBe(true);
  });

  it('[P0-2/P2-11] MigaTownHouse 真实 pointerdown + pointerup 轻点梳妆魔镜打开换装间且不重复触发；清空 placements: [] 重渲染不复活默认 17 件家具', () => {
    const state = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    state.settings.soundEnabled = false;
    const onOpenWardrobe = vi.fn();
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(MigaTownHouse, {
          state,
          dateKey: '2026-12-15',
          onToggleCabinLamp: vi.fn(),
          onOpenShop: vi.fn(),
          onOpenWardrobe,
        })
      );
    });

    const vanityBtn = container.querySelector<HTMLButtonElement>(
      '[data-testid="miga-item-init-closet-vanity"]'
    );
    expect(vanityBtn).not.toBeNull();

    // Real pointerdown + pointerup tap followed by browser trailing synthetic click:
    // must trigger onOpenWardrobe once and NEVER fire twice!
    act(() => {
      vanityBtn!.dispatchEvent(
        createSyntheticPointerEvent('pointerdown', {
          clientX: 180,
          clientY: 220,
          pointerId: 7,
          pointerType: 'touch',
        })
      );
      vanityBtn!.dispatchEvent(
        createSyntheticPointerEvent('pointerup', {
          clientX: 181,
          clientY: 220,
          pointerId: 7,
          pointerType: 'touch',
        })
      );
      vanityBtn!.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          clientX: 181,
          clientY: 220,
        })
      );
    });
    expect(onOpenWardrobe).toHaveBeenCalledTimes(1);

    // Explicit empty placements: [] must persist through saveState/loadState and re-render without resurrecting 17 defaults
    const emptyHouseState = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    emptyHouseState.settings.soundEnabled = false;
    emptyHouseState.starCabin = {
      ...emptyHouseState.starCabin!,
      placements: [],
    };
    saveState(emptyHouseState);
    const reloadedEmpty = loadState(new Date('2026-12-15T09:05:00+08:00'));
    expect(reloadedEmpty.starCabin?.placements).toEqual([]);

    act(() => {
      root.render(
        React.createElement(MigaTownHouse, {
          state: reloadedEmpty,
          dateKey: '2026-12-15',
          onToggleCabinLamp: vi.fn(),
          onOpenShop: vi.fn(),
          onOpenWardrobe,
        })
      );
    });
    expect(container.querySelectorAll('[data-testid^="miga-item-"]').length).toBe(0);

    // Trigger an unrelated state re-render (lamp toggle) and fresh remount -> still 0 furniture items
    const toggledEmpty = {
      ...reloadedEmpty,
      starCabin: {
        ...reloadedEmpty.starCabin!,
        lampOn: !reloadedEmpty.starCabin!.lampOn,
      },
    };
    act(() => {
      root.render(
        React.createElement(MigaTownHouse, {
          state: toggledEmpty,
          dateKey: '2026-12-15',
          onToggleCabinLamp: vi.fn(),
          onOpenShop: vi.fn(),
          onOpenWardrobe,
        })
      );
    });
    expect(container.querySelectorAll('[data-testid^="miga-item-"]').length).toBe(0);

    act(() => {
      root.unmount();
    });

    const freshRoot = createRoot(container);
    act(() => {
      freshRoot.render(
        React.createElement(MigaTownHouse, {
          state: toggledEmpty,
          dateKey: '2026-12-15',
          onToggleCabinLamp: vi.fn(),
          onOpenShop: vi.fn(),
          onOpenWardrobe,
        })
      );
    });
    expect(container.querySelectorAll('[data-testid^="miga-item-"]').length).toBe(0);

    act(() => {
      freshRoot.unmount();
    });
  });

  it('[P1-7] GachaCinemaOverlay 在 isAlreadyApplied 从 false 变为 true 后停留在揭晓态不重播', () => {
    vi.useFakeTimers();
    const root = createRoot(container);
    try {
      const fiveStarItem = CABIN_ITEM_BY_ID['room-sweetcool']!;
      const onPrimary = vi.fn();
      const onClose = vi.fn();

      act(() => {
        root.render(
          React.createElement(GachaCinemaOverlay, {
            item: fiveStarItem,
            starTier: 5,
            soundEnabled: false,
            isAlreadyApplied: false,
            revealSeq: 1,
            onPrimaryAction: onPrimary,
            onClose,
          })
        );
      });

      const overlay = container.querySelector('[data-testid="gacha-cinema-overlay"]');
      expect(overlay?.getAttribute('data-cinema-phase')).toBe('charge');

      // Skip straight to reveal
      act(() => {
        container.querySelector<HTMLButtonElement>('[data-testid="btn-skip-gacha-cinema"]')!.click();
      });
      expect(overlay?.getAttribute('data-cinema-phase')).toBe('reveal');
      expect(container.querySelector('[data-testid="gacha-cinema-reveal-card"]')).not.toBeNull();

      // Click primary action ("立刻摆进大房子") and re-render with isAlreadyApplied: true
      act(() => {
        container.querySelector<HTMLButtonElement>('[data-testid="btn-gacha-cinema-equip"]')!.click();
      });
      expect(onPrimary).toHaveBeenCalledTimes(1);

      act(() => {
        root.render(
          React.createElement(GachaCinemaOverlay, {
            item: fiveStarItem,
            starTier: 5,
            soundEnabled: false,
            isAlreadyApplied: true,
            revealSeq: 1,
            onPrimaryAction: onPrimary,
            onClose,
          })
        );
      });

      expect(
        container.querySelector('[data-testid="gacha-cinema-overlay"]')?.getAttribute('data-cinema-phase')
      ).toBe('reveal');
      expect(container.querySelector('[data-testid="gacha-cinema-reveal-card"]')).not.toBeNull();

      // Advance fake timers to ensure storyboard did NOT restart in the background
      act(() => {
        vi.advanceTimersByTime(800);
      });
      expect(
        container.querySelector('[data-testid="gacha-cinema-overlay"]')?.getAttribute('data-cinema-phase')
      ).toBe('reveal');
    } finally {
      act(() => {
        root.unmount();
      });
      vi.useRealTimers();
    }
  });

  it('[P1-9/P2-15] MistakePrintSheet 打开加 body.mistake-print-active、关闭卸载移除，且取消家长锁后重新解锁不自动勾选数学答案', () => {
    const mathQ = MATH_V1_V10_OBJECTIVES.find(
      (q): q is ChoiceQuestion => q.kind === 'math_mc'
    )!;
    const mathWrongLetter = mathQ.answer === 'A' ? 'B' : 'A';
    const mathCanonicalAns = formatCorrectAnswerText(mathQ);
    const book = recordMistakeSnapshot(undefined, {
      questionId: mathQ.id,
      subject: 'math',
      levelId: 'math-v01-p1',
      snapshot: {
        selectedOpts: [mathWrongLetter],
        levelId: 'math-v01-p1',
        at: '2026-12-15T08:00:00.000Z',
      },
    });
    const printItems: MistakePrintItem[] = [
      {
        record: book[mathQ.id]!,
        question: mathQ,
        levelTitle: 'V01 数学压轴精练',
      },
    ];

    expect(document.body.classList.contains('mistake-print-active')).toBe(false);

    const onRequestMathUnlock = vi.fn();
    const onClose = vi.fn();
    const root = createRoot(container);

    // 1) Open -> adds body.mistake-print-active
    act(() => {
      root.render(
        React.createElement(MistakePrintSheet, {
          open: true,
          items: printItems,
          scopeLabel: '数学错题专项',
          mathUnlocked: false,
          suppressEsc: false,
          unlockCancelSignal: 0,
          onRequestMathUnlock,
          onClose,
        })
      );
    });
    expect(document.body.classList.contains('mistake-print-active')).toBe(true);

    // 2) Click unlock inside print sheet, then cancel ParentGate (unlockCancelSignal increments)
    act(() => {
      document.body
        .querySelector<HTMLButtonElement>('[data-testid="btn-print-unlock-math"]')!
        .click();
    });
    expect(onRequestMathUnlock).toHaveBeenCalledTimes(1);

    act(() => {
      root.render(
        React.createElement(MistakePrintSheet, {
          open: true,
          items: printItems,
          scopeLabel: '数学错题专项',
          mathUnlocked: false,
          suppressEsc: false,
          unlockCancelSignal: 1,
          onRequestMathUnlock,
          onClose,
        })
      );
    });

    // 3) Later parent unlocks math independently -> checkbox must NOT auto-check & math answer stays hidden!
    act(() => {
      root.render(
        React.createElement(MistakePrintSheet, {
          open: true,
          items: printItems,
          scopeLabel: '数学错题专项',
          mathUnlocked: true,
          suppressEsc: false,
          unlockCancelSignal: 1,
          onRequestMathUnlock,
          onClose,
        })
      );
    });
    const mathOptAfterCancel = document.body.querySelector<HTMLInputElement>(
      '[data-testid="print-opt-math-answers"]'
    );
    expect(mathOptAfterCancel).not.toBeNull();
    expect(mathOptAfterCancel!.disabled).toBe(false);
    expect(mathOptAfterCancel!.checked).toBe(false);
    expect(
      document.body.querySelector('[data-testid="mistake-print-answers-page"]')?.textContent
    ).not.toContain(mathCanonicalAns);

    // 4) Close (open: false) removes body.mistake-print-active immediately
    act(() => {
      root.render(
        React.createElement(MistakePrintSheet, {
          open: false,
          items: printItems,
          scopeLabel: '数学错题专项',
          mathUnlocked: false,
          suppressEsc: false,
          unlockCancelSignal: 1,
          onRequestMathUnlock,
          onClose,
        })
      );
    });
    expect(document.body.classList.contains('mistake-print-active')).toBe(false);

    // 5) Re-open -> class re-added -> unmount while open MUST clean up body.mistake-print-active
    act(() => {
      root.render(
        React.createElement(MistakePrintSheet, {
          open: true,
          items: printItems,
          scopeLabel: '数学错题专项',
          mathUnlocked: false,
          suppressEsc: false,
          unlockCancelSignal: 1,
          onRequestMathUnlock,
          onClose,
        })
      );
    });
    expect(document.body.classList.contains('mistake-print-active')).toBe(true);

    act(() => {
      root.unmount();
    });
    expect(document.body.classList.contains('mistake-print-active')).toBe(false);
  });
});
