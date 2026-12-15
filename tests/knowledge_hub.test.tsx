import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { DrillRunner } from '../src/components/drills/DrillRunner';
import { KnowledgeHub } from '../src/components/KnowledgeHub';
import { buildDailyReceipt } from '../src/core/rewardEngine';
import {
  DRAFT_SESSION_STORAGE_KEY,
  STORAGE_KEY,
  createInitialState,
  getLocalDateKey,
  loadState,
  saveState,
} from '../src/core/storage';
import {
  ALL_KNOWLEDGE_POINTS,
  ALL_QUESTIONS,
  KNOWLEDGE_BY_ID,
  OCCLUSION_BY_DIAGRAM_ID,
} from '../src/data/catalog';
import { BIO8A_OBJECTIVES } from '../src/data/bio8a';
import { OCCLUSION_SVGS } from '../src/data/diagrams';
import { MATH_V1_V10_OBJECTIVES } from '../src/data/mathV1to10';
import type { ChoiceQuestion } from '../src/core/types';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

describe('地生知识点库、双态图解预览与答后关联速记卡契约', () => {
  it('DrillRunner 交卷整卷核对单中，非数学题附带原题干与关联知识点速记卡，数学题严禁泄露答案或展示速记卡', () => {
    const bioQ = BIO8A_OBJECTIVES.find((q): q is ChoiceQuestion => q.kind === 'mc' && Boolean(q.kpId))!;
    const correctIdx = bioQ.answer.charCodeAt(0) - 65;
    const wrongIdx = (correctIdx + 1) % 4;
    const mathQ = MATH_V1_V10_OBJECTIVES.find((q): q is ChoiceQuestion => q.kind === 'math_mc')!;

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(DrillRunner, {
          mode: 'practice',
          blockId: 'block1_biogeo',
          blockTitle: '速记卡测试',
          paperTip: 'tip',
          dateKey: '2026-12-15',
          queue: [bioQ, mathQ],
          isT1ReviewBonus: false,
          soundEnabled: false,
          speechRate: 0.85,
          knowledgeById: KNOWLEDGE_BY_ID,
          minPageDwellSec: 0,
          onCardReviewed: vi.fn(),
          onComplete: vi.fn(),
          onExit: vi.fn(),
        })
      );
    });

    // Q1 (Bio): answer wrong in draft -> advance to Q2 (Math) -> answer wrong -> submit batch
    act(() => {
      container.querySelectorAll<HTMLButtonElement>('.option-btn')[wrongIdx]!.click();
    });
    expect(container.querySelector('[data-testid="batch-review-sheet"]')).toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-next-draft"]')!.click();
    });
    const mathWrongIdx = (mathQ.answer.charCodeAt(0) - 65 + 1) % 4;
    act(() => {
      container.querySelectorAll<HTMLButtonElement>('.option-btn')[mathWrongIdx]!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-submit-batch"]')!.click();
    });

    const sheet = container.querySelector('[data-testid="batch-review-sheet"]');
    expect(sheet).not.toBeNull();

    // Bio review card includes original prompt & linked KP summary <details>
    const bioCard = container.querySelector(`[data-testid="review-item-${bioQ.id}"]`);
    expect(bioCard).not.toBeNull();
    expect(bioCard!.textContent).toContain(bioQ.prompt.slice(0, 12));
    expect(bioCard!.querySelector('.batch-review-kp')).not.toBeNull();
    expect(bioCard!.textContent).toContain(`正确答案：${bioQ.answer}`);

    // Math review card includes original prompt, ZERO linked KP card, and NEVER reveals mathQ.answer!
    const mathCard = container.querySelector(`[data-testid="review-item-${mathQ.id}"]`);
    expect(mathCard).not.toBeNull();
    expect(mathCard!.querySelector('.batch-review-kp')).toBeNull();
    expect(mathCard!.textContent).not.toContain('正确答案');
    expect(mathCard!.textContent).toContain('数学不直接亮答案');

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('KnowledgeHub 支持生/地切换、标准图解↔遮挡自测切换并可一键发起按节专测', () => {
    const onStartPractice = vi.fn();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(KnowledgeHub, {
          knowledgePoints: ALL_KNOWLEDGE_POINTS,
          allQuestions: ALL_QUESTIONS,
          occlusionsByDiagram: OCCLUSION_BY_DIAGRAM_ID,
          svgByDiagram: OCCLUSION_SVGS,
          fsrsCards: {},
          onStartPractice,
        })
      );
    });

    expect(container.textContent).toContain('SW-K01');
    // Switch to Geography
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="kh-tab-geo"]')!.click();
    });
    expect(container.textContent).toContain('DL-K01');

    // Diagram preview in first chapter shows labeled pills and toggles to masked self-test
    const firstDiag = container.querySelector('[data-testid^="diagram-preview-"]');
    expect(firstDiag).not.toBeNull();
    expect(firstDiag?.textContent).toContain('标准图解模式');

    const maskBtn = Array.from(firstDiag!.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('遮挡自测')
    );
    expect(maskBtn).toBeDefined();
    act(() => {
      maskBtn!.click();
    });
    expect(firstDiag?.textContent).toContain('遮挡自测模式');

    // Trigger section drill
    const sectionBtn = Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('按节专测')
    );
    expect(sectionBtn).toBeDefined();
    act(() => {
      sectionBtn!.click();
    });
    expect(onStartPractice).toHaveBeenCalledTimes(1);
    const callArg = onStartPractice.mock.calls[0]?.[0];
    expect(callArg.queue.length).toBeGreaterThan(0);

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('KnowledgeHub 单卡多图完整渲染 DL-K10 双互动图，且数字热区胶囊用圆圈序号避免小数点歧义', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(KnowledgeHub, {
          knowledgePoints: ALL_KNOWLEDGE_POINTS,
          allQuestions: ALL_QUESTIONS,
          occlusionsByDiagram: OCCLUSION_BY_DIAGRAM_ID,
          svgByDiagram: OCCLUSION_SVGS,
          fsrsCards: {},
          initialSubject: 'geo',
          onStartPractice: vi.fn(),
        })
      );
    });

    const searchInput = container.querySelector<HTMLInputElement>('input[aria-label="搜索四科知识点"]')!;
    const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;

    // Search DL-K10 -> must render BOTH geo_mountain_grid and geo_mountains_basins
    act(() => {
      valueSetter.call(searchInput, 'DL-K10');
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const dlK10Card = container.querySelector('[data-testid="kp-card-DL-K10"]');
    expect(dlK10Card).not.toBeNull();
    expect(dlK10Card!.querySelector('[data-testid="diagram-preview-geo_mountain_grid"]')).not.toBeNull();
    expect(dlK10Card!.querySelector('[data-testid="diagram-preview-geo_mountains_basins"]')).not.toBeNull();

    // Search DL-K33 -> GEO-OCC-CLIMMAP pills must use circled numerals ("② 400mm", "③ 200mm") not "2.400mm" / "3.200mm"
    act(() => {
      valueSetter.call(searchInput, 'DL-K33');
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const climDiag = container.querySelector('[data-testid="diagram-preview-geo_climate_overlay"]');
    expect(climDiag).not.toBeNull();
    const pillTexts = Array.from(climDiag!.querySelectorAll('.hotspot-pill')).map((el) => el.textContent?.trim() ?? '');
    expect(pillTexts).toContain('② 400mm');
    expect(pillTexts).toContain('③ 200mm');
    expect(pillTexts.some((t) => t.includes('2.400mm') || t.includes('3.200mm'))).toBe(false);

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('KnowledgeHub 支持生/地/史/物四科切换，展示历史 openBookCoord 与物理 formulaCard，搜索“南京条约”/“凸透镜”命中并发起定向专测', () => {
    const onStartPractice = vi.fn();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(KnowledgeHub, {
          knowledgePoints: ALL_KNOWLEDGE_POINTS,
          allQuestions: ALL_QUESTIONS,
          occlusionsByDiagram: OCCLUSION_BY_DIAGRAM_ID,
          svgByDiagram: OCCLUSION_SVGS,
          fsrsCards: {},
          onStartPractice,
        })
      );
    });

    // Verify all 6 subject tabs exist with accurate V3 counts
    expect(container.querySelector('[data-testid="kh-tab-bio"]')?.textContent).toContain('30点 · 260题');
    expect(container.querySelector('[data-testid="kh-tab-geo"]')?.textContent).toContain('36点 · 246题');
    expect(container.querySelector('[data-testid="kh-tab-history"]')?.textContent).toContain('44点 · 582题');
    expect(container.querySelector('[data-testid="kh-tab-physics"]')?.textContent).toContain('46点 · 664题');
    expect(container.querySelector('[data-testid="kh-tab-chinese"]')?.textContent).toContain('54点 · 708题');
    expect(container.querySelector('[data-testid="kh-tab-english"]')?.textContent).toContain('12点 · 220题');

    const searchInput = container.querySelector<HTMLInputElement>('input[aria-label="搜索四科知识点"]')!;
    const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;

    // Switch to History -> verify openBookCoord & search "南京条约" -> launch targeted drill
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="kh-tab-history"]')!.click();
    });
    expect(container.querySelector('[data-testid="kp-card-LS-K01"]')).not.toBeNull();
    const histCoord = container.querySelector('[data-testid="kp-coord-LS-K01"]');
    expect(histCoord).not.toBeNull();
    expect(histCoord?.textContent).toContain('第1课《鸦片战争》');

    act(() => {
      valueSetter.call(searchInput, '南京条约');
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const lsK01Card = container.querySelector('[data-testid="kp-card-LS-K01"]');
    expect(lsK01Card).not.toBeNull();
    expect(lsK01Card?.querySelector('[data-testid="diagram-preview-hist_treaties_ladder"]')).not.toBeNull();
    const histDrillBtn = Array.from(lsK01Card!.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('只练本点')
    );
    expect(histDrillBtn).toBeDefined();
    act(() => {
      histDrillBtn!.click();
    });
    expect(onStartPractice).toHaveBeenCalledTimes(1);
    const histCall = onStartPractice.mock.calls[0]?.[0];
    expect(histCall.queue.length).toBe(19);
    expect(histCall.queue.every((q: { subject: string }) => q.subject === 'history')).toBe(true);

    // Switch to Physics -> clear search -> verify formulaCard -> search "凸透镜" -> launch targeted drill
    act(() => {
      valueSetter.call(searchInput, '');
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="kh-tab-physics"]')!.click();
    });
    expect(container.querySelector('[data-testid="kp-card-WL-K01"]')).not.toBeNull();
    const physFormula = container.querySelector('[data-testid="kp-formula-WL-K01"]');
    expect(physFormula).not.toBeNull();
    expect(physFormula?.textContent).toContain('1 km = 1000 m');

    act(() => {
      valueSetter.call(searchInput, '凸透镜');
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const wlK22Card = container.querySelector('[data-testid="kp-card-WL-K22"]');
    expect(wlK22Card).not.toBeNull();
    expect(wlK22Card?.querySelector('[data-testid="kp-formula-WL-K22"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="diagram-preview-phys_convex_lens_zones"]')).not.toBeNull();
    const physDrillBtn = Array.from(wlK22Card!.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('只练本点')
    );
    expect(physDrillBtn).toBeDefined();
    act(() => {
      physDrillBtn!.click();
    });
    expect(onStartPractice).toHaveBeenCalledTimes(2);
    const physCall = onStartPractice.mock.calls[1]?.[0];
    expect(physCall.queue.length).toBeGreaterThan(0);
    expect(physCall.queue.every((q: { subject: string }) => q.subject === 'physics')).toBe(true);

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('App 级集成回归：经家长锁 2026 进入懒加载家长中心 → 全库速查字典完成 DL-K01 专测仅同步 FSRS，不污染钱包与回执校验码', async () => {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(DRAFT_SESSION_STORAGE_KEY);
    const dateKey = getLocalDateKey();
    const seededState = createInitialState();
    seededState.settings.minPageDwellSec = 0;
    saveState(seededState);
    const initialState = loadState();
    const initialReceipt = buildDailyReceipt(initialState, dateKey);
    expect(initialReceipt.totalCoinsEarned).toBe(0);
    expect(initialReceipt.clearedBlockCount).toBe(0);

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(React.createElement(App));
    });

    // Open ParentGate via top-right discreet button -> enter default PIN 2026 -> await lazy ParentCenter
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-parent-gate"]')!.click();
    });
    expect(container.querySelector('[data-testid="parent-gate-modal"]')).not.toBeNull();

    for (const digit of ['2', '0', '2', '6']) {
      await act(async () => {
        container.querySelector<HTMLButtonElement>(`[data-testid="pin-key-${digit}"]`)!.click();
      });
    }

    // Wait for React.lazy ParentCenter chunk to resolve
    for (let i = 0; i < 40 && !container.querySelector('[data-testid="parent-center"]'); i++) {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 15));
      });
    }
    expect(container.querySelector('[data-testid="parent-center"]')).not.toBeNull();

    // Switch to Tab 3: Full Reference Dictionary (KnowledgeHub)
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="parent-tab-knowledge"]')!.click();
    });
    expect(container.querySelector('[data-testid="knowledge-hub"]')).not.toBeNull();

    // Navigate to Geo -> DL-K01 -> L1 sprint (2 L1 questions: GEO-16 fill + GEO-121 mc)
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="kh-tab-geo"]')!.click();
    });

    const l1Btn = Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('L1 识记专名')
    );
    expect(l1Btn).toBeDefined();
    act(() => {
      l1Btn!.click();
    });

    const kpCard = container.querySelector('[data-testid="kp-card-DL-K01"]');
    expect(kpCard).not.toBeNull();
    const drillBtn = Array.from(kpCard!.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('只练本点')
    );
    expect(drillBtn).toBeDefined();
    expect(drillBtn?.textContent).toContain('2题');
    act(() => {
      drillBtn!.click();
    });

    // Wait for React.lazy DrillRunner chunk to resolve
    for (let i = 0; i < 40 && !container.querySelector('[data-testid="drill-runner"]'); i++) {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 15));
      });
    }
    expect(container.querySelector('[data-testid="drill-runner"]')).not.toBeNull();

    // Q1: GEO-16 (fill -> "天津市地图") -> advance to Q2 without premature spoiler
    const input = container.querySelector<HTMLInputElement>('input.text-input');
    expect(input).not.toBeNull();
    const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;
    act(() => {
      valueSetter.call(input, '天津市地图');
      input!.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-next-draft"]')!.click();
    });

    // Q2: GEO-121 (mc -> option B) -> submit batch -> verify BatchReviewSheet -> finish
    const optionBtns = container.querySelectorAll<HTMLButtonElement>('.option-btn');
    expect(optionBtns.length).toBe(4);
    act(() => {
      optionBtns[1]!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-submit-batch"]')!.click();
    });

    const reviewSheet = container.querySelector('[data-testid="batch-review-sheet"]');
    expect(reviewSheet).not.toBeNull();
    expect(container.querySelector('[data-testid="review-item-GEO-16"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="review-item-GEO-121"]')).not.toBeNull();
    expect(reviewSheet!.textContent).toContain('2 / 2');

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-review-finish"]')!.click();
    });

    // Returned to KnowledgeHub inside ParentCenter with completion notice
    expect(container.querySelector('[data-testid="knowledge-hub"]')?.textContent).toContain('专测完成');

    const afterState = loadState();
    const afterReceipt = buildDailyReceipt(afterState, dateKey);
    expect(Object.keys(afterState.fsrsCards)).toContain('GEO-16');
    expect(Object.keys(afterState.fsrsCards)).toContain('GEO-121');
    expect(afterState.wallet.coins).toBe(0);
    expect(afterState.wallet.goldStars).toBe(0);
    expect(afterReceipt.clearedBlockCount).toBe(0);
    expect(afterReceipt.totalCoinsEarned).toBe(0);
    expect(afterReceipt.checksum).toBe(initialReceipt.checksum);

    act(() => {
      root.unmount();
    });
    container.remove();
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(DRAFT_SESSION_STORAGE_KEY);
  });

  it('KnowledgeHub 逐卡精读模式接入 15 秒防速点门禁（已读回看不重复锁）并预留 math 学科渲染支持', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T11:00:00Z'));

    const mathSampleKp = {
      id: 'SX-TEST-01',
      subject: 'math' as const,
      unit: '第十三章 三角形',
      chapter: '13.1 三角形的概念',
      section: '13.1.1 三角形三边关系',
      order: 101,
      title: '三角形任意两边之和大于第三边',
      tier: 'must' as const,
      intuition: '走直线永远比绕弯近，两条短边拼起来必须超过最长边才能围成三角形。',
      corePoints: ['任意两边之和大于第三边', '只需验证最短两条边之和大于最长边'],
      mnemonic: '短加短，大过长，稳围三角形。',
      redGreenPairs: [
        {
          wrong: '3、4、7 可以围成三角形',
          right: '3+4=7 只能压成一条直线，不能围成三角形',
          why: '必须严格大于，等于时三点共线。',
        },
      ],
    };

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    try {
      act(() => {
        root.render(
          React.createElement(KnowledgeHub, {
            knowledgePoints: [...ALL_KNOWLEDGE_POINTS, mathSampleKp],
            allQuestions: ALL_QUESTIONS,
            occlusionsByDiagram: OCCLUSION_BY_DIAGRAM_ID,
            svgByDiagram: OCCLUSION_SVGS,
            fsrsCards: {},
            onStartPractice: vi.fn(),
          })
        );
      });

      // Math tab appears dynamically when math KPs are provided
      const mathTab = container.querySelector<HTMLButtonElement>('[data-testid="kh-tab-math"]');
      expect(mathTab).not.toBeNull();
      expect(mathTab?.textContent).toContain('八上数学（1点');

      // Enter single-card focus reading mode on default Bio tab
      const toggleBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-kh-focus-mode"]');
      expect(toggleBtn).not.toBeNull();
      act(() => {
        toggleBtn!.click();
      });

      expect(container.querySelector('[data-testid="kh-focus-reader"]')).not.toBeNull();
      expect(container.querySelector('[data-testid="kp-card-SW-K01"]')).not.toBeNull();
      expect(container.querySelector('[data-testid="dwell-lock-banner"]')).not.toBeNull();
      expect(container.querySelector('[data-testid="dwell-lock-countdown"]')?.textContent).toContain('15s');

      const getNextBtn = () =>
        container.querySelector<HTMLButtonElement>('[data-testid="btn-kh-focus-next"]')!;
      const getPrevBtn = () =>
        container.querySelector<HTMLButtonElement>('[data-testid="btn-kh-focus-prev"]')!;

      // Locked before 15s
      expect(getNextBtn().disabled).toBe(true);
      act(() => {
        vi.advanceTimersByTime(14000);
      });
      expect(getNextBtn().disabled).toBe(true);

      // Unlocked after 15s -> advance to 2nd card
      act(() => {
        vi.advanceTimersByTime(1200);
      });
      expect(container.querySelector('[data-testid="dwell-lock-unlocked"]')).not.toBeNull();
      expect(getNextBtn().disabled).toBe(false);

      act(() => {
        getNextBtn().click();
      });
      expect(container.querySelector('[data-testid="kh-focus-counter"]')?.textContent).toContain('第 2 /');
      expect(container.querySelector('[data-testid="dwell-lock-banner"]')).not.toBeNull();
      expect(getNextBtn().disabled).toBe(true);

      // Go back to 1st card -> already read, must NOT re-lock
      act(() => {
        getPrevBtn().click();
      });
      expect(container.querySelector('[data-testid="kp-card-SW-K01"]')).not.toBeNull();
      expect(container.querySelector('[data-testid="dwell-lock-unlocked"]')).not.toBeNull();
      expect(getNextBtn().disabled).toBe(false);
    } finally {
      act(() => {
        root.unmount();
      });
      container.remove();
      vi.useRealTimers();
    }
  });
});
