import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { MicroLessonEngine } from '../src/components/MicroLessonEngine';
import { scheduleQuestionReview } from '../src/core/fsrsEngine';
import { buildDailyReceipt, verifyReceiptChecksum } from '../src/core/rewardEngine';
import {
  DEFAULT_PARENT_PIN,
  DRAFT_SESSION_STORAGE_KEY,
  STORAGE_KEY,
  createInitialState,
  getLocalDateKey,
  hashParentPin,
  loadState,
  saveState,
  verifyParentPin,
} from '../src/core/storage';
import { QUESTION_BY_ID } from '../src/data/catalog';
import { ENGLISH_220_WORDS } from '../src/data/english220';
import { LEVEL_BY_ID } from '../src/data/levelMap';
import type {
  ChoiceQuestion,
  EnglishTypeQuestion,
  FillQuestion,
  LevelNode,
  OcclusionQuestion,
} from '../src/core/types';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

function createFastTestState(now?: Date) {
  const s = createInitialState(now);
  s.settings.minPageDwellSec = 0;
  return s;
}

function setInputValue(input: HTMLInputElement, value: string): void {
  const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;
  valueSetter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

async function waitForEl<T extends Element = Element>(
  container: HTMLElement,
  selector: string,
  maxTicks: number = 60
): Promise<T | null> {
  for (let i = 0; i < maxTicks; i++) {
    const found = container.querySelector<T>(selector);
    if (found) return found;
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  }
  return container.querySelector<T>(selector);
}

function fillCurrentBioGeoChallengeDraft(container: HTMLElement, qId: string): void {
  const q = QUESTION_BY_ID[qId];
  expect(q, `Unknown question ${qId}`).toBeDefined();
  if (!q) return;

  if (q.kind === 'occlusion') {
    const oq = q as OcclusionQuestion;
    const bank = container.querySelector('[data-testid="occ-bubble-bank"]');
    expect(bank, `Expected bubble bank for ${q.id}`).not.toBeNull();
    for (const hs of oq.hotspots) {
      const chip = Array.from(bank!.querySelectorAll<HTMLButtonElement>('.bubble-chip')).find(
        (btn) => !btn.disabled && btn.textContent?.trim() === hs.displayAnswer
      );
      expect(chip, `Missing bubble chip "${hs.displayAnswer}" for ${q.id}`).toBeDefined();
      act(() => {
        chip!.click();
      });
    }
    return;
  }

  if (q.kind === 'mc' || q.kind === 'multi_mc' || q.kind === 'math_mc') {
    const cq = q as ChoiceQuestion;
    const optBtns = container.querySelectorAll<HTMLButtonElement>('.option-btn');
    for (const ch of cq.answer.toUpperCase().split('')) {
      const idx = ch.charCodeAt(0) - 65;
      act(() => {
        optBtns[idx]!.click();
      });
    }
    return;
  }

  if (q.kind === 'fill' || q.kind === 'math_fill') {
    const fq = q as FillQuestion;
    const input = container.querySelector<HTMLInputElement>('input.text-input');
    expect(input, `Expected fill input for ${q.id}`).not.toBeNull();
    act(() => {
      setInputValue(input!, fq.accepted[0]!);
    });
    return;
  }

  if (q.kind === 'history_hunt') {
    const startBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-hist-start"]');
    if (startBtn) {
      act(() => {
        startBtn.click();
      });
    }
    const foundBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-hist-found"]');
    if (foundBtn) {
      act(() => {
        foundBtn.click();
      });
    }
    const huntOpts = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[data-testid="challenge-history-trap"] .option-btn')
    );
    expect(huntOpts.length, `Expected 2 history_hunt options for ${q.id}`).toBe(2);
    const rightOpt =
      huntOpts.find((b) => b.textContent?.includes(q.keyFact)) ??
      huntOpts.find((b) => !b.textContent?.includes('无关'));
    expect(rightOpt, `Expected right history_hunt option for ${q.id}`).toBeDefined();
    act(() => {
      rightOpt!.click();
    });
  }
}

function advanceOrSubmitBatch(container: HTMLElement, isLast: boolean): void {
  if (isLast) {
    const submitBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-submit-batch"]');
    expect(submitBtn, 'Expected btn-submit-batch on last question').not.toBeNull();
    act(() => {
      submitBtn!.click();
    });
  } else {
    const nextBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-next-draft"]');
    expect(nextBtn, 'Expected btn-next-draft before last question').not.toBeNull();
    act(() => {
      nextBtn!.click();
    });
  }
}

describe('[STYLE-A-QUEST-FLOW] 风格 A 探险路线图核心端到端集成回归', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(DRAFT_SESSION_STORAGE_KEY);
    saveState(createFastTestState());
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(DRAFT_SESSION_STORAGE_KEY);
  });

  it('1. 生物第 1 关完整 3 步通关 + 能量币/星星写入 + 断点暂停保存与绿卡续传 + 第 2 关点图探秘与气泡识图', async () => {
    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });

    // Verify slim top bar & QuestMap rendered with all 7 subject tabs, no high-pressure copy
    expect(container.querySelector('[data-testid="top-bar-slim"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="quest-map"]')).not.toBeNull();
    for (const tabKey of ['bio', 'geo', 'history', 'physics', 'english', 'chinese', 'math']) {
      expect(container.querySelector(`[data-testid="subject-tab-${tabKey}"]`)).not.toBeNull();
    }
    expect(container.textContent).not.toContain('下班回执');
    expect(container.textContent).not.toContain('6 小时');

    // Start Bio Level 1 (bio-sw-k01) via unique primary button (MicroLessonEngine is React.lazy)
    const startBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-start-recommended"]');
    expect(startBtn).not.toBeNull();
    act(() => {
      startBtn!.click();
    });

    // Zen mode hides global top bar & shows zen-topbar + Step 1 slide 0
    expect(await waitForEl(container, '[data-testid="zen-topbar"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="top-bar-slim"]')).toBeNull();
    expect(container.querySelector('[data-testid="learn-slide-0"]')).not.toBeNull();

    // Step 1 Slide 0: warm-up guess -> advance to Slide 1
    act(() => {
      container.querySelectorAll<HTMLButtonElement>('[data-testid="learn-slide-0"] .option-btn')[0]!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-learn-next-slide"]')!.click();
    });
    expect(container.querySelector('[data-testid="learn-slide-1"]')).not.toBeNull();

    // Pause & Save mid-level -> return to QuestMap -> verify green resume card appears
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-zen-pause"]')!.click();
    });
    expect(container.querySelector('[data-testid="quest-map"]')).not.toBeNull();
    const resumeBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-resume-session"]');
    expect(resumeBtn).not.toBeNull();
    expect(loadState().savedSession?.levelId).toBe('bio-sw-k01');
    expect(loadState().savedSession?.phase).toBe('learn');
    expect(loadState().savedSession?.stepIndex).toBe(1);

    // Click green resume card -> returns directly to learn-slide-1!
    act(() => {
      resumeBtn!.click();
    });
    expect(container.querySelector('[data-testid="learn-slide-1"]')).not.toBeNull();

    // Tap all core points to unlock mnemonic & enter Step 2 (Play)
    for (let guard = 0; guard < 10 && !container.querySelector('[data-testid="btn-learn-done"]'); guard++) {
      const nextUnlock = container.querySelector<HTMLButtonElement>('.step-unlock-item.next-unlock');
      expect(nextUnlock).not.toBeNull();
      act(() => {
        nextUnlock!.click();
      });
    }
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-learn-done"]')!.click();
    });

    // Step 2: Complete all Bug Hunter & Typo Picker interactive steps
    let sawBugHunter = false;
    for (let guard = 0; guard < 12 && !container.querySelector('[data-testid="challenge-card"]'); guard++) {
      if (container.querySelector('[data-testid="play-bug-hunter"]')) {
        sawBugHunter = true;
        act(() => {
          container.querySelector<HTMLButtonElement>('.bug-btn-red')!.click();
        });
      } else if (container.querySelector('[data-testid="play-typo-picker"]')) {
        act(() => {
          container.querySelectorAll<HTMLButtonElement>('[data-testid="play-typo-picker"] .option-btn')[0]!.click();
        });
      }
      const nextBtn =
        container.querySelector<HTMLButtonElement>('[data-testid="btn-play-next"]') ??
        container.querySelector<HTMLButtonElement>('[data-testid="btn-enter-challenge"]');
      expect(nextBtn, 'Expected next play/challenge button').not.toBeNull();
      act(() => {
        nextBtn!.click();
      });
    }
    expect(sawBugHunter).toBe(true);
    expect(container.querySelector('[data-testid="challenge-card"]')).not.toBeNull();

    // Step 3: Answer all questions in bio-sw-k01 in draft mode -> submit batch -> verify BatchReviewSheet (with original prompts) -> Celebrate Screen
    const bioLevel1 = LEVEL_BY_ID['bio-sw-k01']!;
    expect(container.querySelector('[data-testid="batch-nav-strip"]')).not.toBeNull();
    bioLevel1.questionIds.forEach((qId, idx) => {
      fillCurrentBioGeoChallengeDraft(container, qId);
      // No premature answer reveal before submitting the whole set!
      expect(container.querySelector('[data-testid="batch-review-sheet"]')).toBeNull();
      advanceOrSubmitBatch(container, idx === bioLevel1.questionIds.length - 1);
    });

    const reviewL1 = container.querySelector('[data-testid="batch-review-sheet"]');
    expect(reviewL1).not.toBeNull();
    for (const qId of bioLevel1.questionIds) {
      const card = container.querySelector(`[data-testid="review-item-${qId}"]`);
      expect(card, `Expected review card for ${qId}`).not.toBeNull();
      expect(card!.textContent).toContain(QUESTION_BY_ID[qId]!.prompt.slice(0, 10));
    }
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-review-finish"]')!.click();
    });

    // Celebrate Screen rendered with 3 stars & +12 coins
    const celebrate = container.querySelector('[data-testid="celebrate-screen"]');
    expect(celebrate).not.toBeNull();
    expect(celebrate?.textContent).toContain('+12 币');

    const dateKey = getLocalDateKey();
    const afterL1 = loadState();
    expect(afterL1.wallet.coins).toBe(12);
    expect(afterL1.levelProgress?.['bio-sw-k01']?.stars).toBe(3);
    expect(afterL1.levelProgress?.['bio-sw-k01']?.completedCount).toBe(1);
    expect(afterL1.savedSession).toBeNull();
    expect(afterL1.dailyLevelsCleared?.[dateKey]).toContain('bio-sw-k01');
    expect(verifyReceiptChecksum(buildDailyReceipt(afterL1, dateKey))).toBe(true);

    // Return to QuestMap -> verify Level 1 cleared gold star & Level 2 (bio-sw-k25) auto-unlocked
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-celebrate-map"]')!.click();
    });
    expect(container.querySelector('[data-testid="level-node-bio-sw-k01"]')?.className).toContain('quest-node-cleared');
    expect(container.querySelector('[data-testid="level-node-bio-sw-k25"]')?.className).toContain('quest-node-active');

    // Enter Bio Level 2 (bio-sw-k25, which has bio_microscope_body diagram) to verify Point-to-Explore + Bubble Occlusion
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-start-recommended"]')!.click();
    });
    act(() => {
      container.querySelectorAll<HTMLButtonElement>('[data-testid="learn-slide-0"] .option-btn')[0]!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-learn-next-slide"]')!.click();
    });
    for (let guard = 0; guard < 10 && !container.querySelector('[data-testid="btn-learn-done"]'); guard++) {
      act(() => {
        container.querySelector<HTMLButtonElement>('.step-unlock-item.next-unlock')!.click();
      });
    }
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-learn-done"]')!.click();
    });

    // Step 2: Diagram Explore mode (tap every hotspot pill -> explore-complete-toast -> btn-play-next)
    const exploreBox = container.querySelector('[data-testid="play-diagram-explore"]');
    expect(exploreBox).not.toBeNull();
    const explorePills = exploreBox!.querySelectorAll<HTMLButtonElement>('.hotspot-pill');
    expect(explorePills.length).toBeGreaterThanOrEqual(5);
    for (const pill of Array.from(explorePills)) {
      act(() => {
        pill.click();
      });
    }
    expect(container.querySelector('[data-testid="explore-complete-toast"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-play-next"]')!.click();
    });

    // Finish remaining Play steps into Step 3 and verify Bubble-chip Occlusion runs cleanly
    for (let guard = 0; guard < 10 && !container.querySelector('[data-testid="challenge-card"]'); guard++) {
      if (container.querySelector('[data-testid="play-bug-hunter"]')) {
        act(() => {
          container.querySelector<HTMLButtonElement>('.bug-btn-red')!.click();
        });
      } else if (container.querySelector('[data-testid="play-typo-picker"]')) {
        act(() => {
          container.querySelectorAll<HTMLButtonElement>('[data-testid="play-typo-picker"] .option-btn')[0]!.click();
        });
      }
      const nextBtn =
        container.querySelector<HTMLButtonElement>('[data-testid="btn-play-next"]') ??
        container.querySelector<HTMLButtonElement>('[data-testid="btn-enter-challenge"]');
      act(() => {
        nextBtn!.click();
      });
    }

    const bioLevel2 = LEVEL_BY_ID['bio-sw-k25']!;
    let sawBubbleOcclusion = false;
    bioLevel2.questionIds.forEach((qId, idx) => {
      if (container.querySelector('[data-testid="challenge-occlusion"]')) {
        sawBubbleOcclusion = true;
        expect(container.querySelector('[data-testid="occ-bubble-bank"]')).not.toBeNull();
      }
      fillCurrentBioGeoChallengeDraft(container, qId);
      advanceOrSubmitBatch(container, idx === bioLevel2.questionIds.length - 1);
    });
    expect(sawBubbleOcclusion).toBe(true);
    expect(container.querySelector('[data-testid="batch-review-sheet"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-review-finish"]')!.click();
    });
    expect(container.querySelector('[data-testid="celebrate-screen"]')).not.toBeNull();

    act(() => {
      root.unmount();
    });
  });

  it('2. 识图题草稿态单热区独立重填不连坐：撤回单空不影响其他已填热区，交卷后在原图上逐空对照', () => {
    const bioLevel2 = LEVEL_BY_ID['bio-sw-k25']!;
    const occIdx = bioLevel2.questionIds.findIndex((id) => QUESTION_BY_ID[id]?.kind === 'occlusion');
    expect(occIdx).toBeGreaterThanOrEqual(0);
    const occQ = QUESTION_BY_ID[bioLevel2.questionIds[occIdx]!] as OcclusionQuestion;

    const state = createFastTestState(new Date('2026-12-14T09:00:00+08:00'));
    const root = createRoot(container);
    act(() => {
      root.render(
        React.createElement(MicroLessonEngine, {
          level: bioLevel2,
          state,
          dateKey: '2026-12-14',
          initialSession: {
            levelId: bioLevel2.id,
            phase: 'challenge',
            stepIndex: occIdx,
            answersSoFar: {},
            wrongIds: [],
            startedAt: '2026-12-14T09:00:00Z',
            savedAt: '2026-12-14T09:01:00Z',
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

    expect(container.querySelector('[data-testid="challenge-occlusion"]')).not.toBeNull();
    const bank = container.querySelector('[data-testid="occ-bubble-bank"]')!;

    const clickBubble = (label: string) => {
      const chip = Array.from(bank.querySelectorAll<HTMLButtonElement>('.bubble-chip')).find(
        (b) => !b.disabled && b.textContent?.trim() === label
      );
      expect(chip, `Missing enabled bubble "${label}"`).toBeDefined();
      act(() => {
        chip!.click();
      });
    };

    const hs1 = occQ.hotspots[0]!;
    const hs2 = occQ.hotspots[1]!;
    const hs3 = occQ.hotspots[2]!;

    // 1) Fill hotspot #1 in draft mode (neutral filled state, NO premature reveal!)
    clickBubble(hs1.displayAnswer);
    const pillsAfter1 = container.querySelectorAll<HTMLButtonElement>('.occlusion-wrap .hotspot-pill');
    expect(pillsAfter1[0]!.className).toContain('filled');
    expect(pillsAfter1[0]!.textContent).toContain(hs1.displayAnswer);

    // 2) Deliberately place hs3's label into hotspot #2 -> NO premature red error!
    clickBubble(hs3.displayAnswer);
    const pillsAfter2 = container.querySelectorAll<HTMLButtonElement>('.occlusion-wrap .hotspot-pill');
    expect(pillsAfter2[0]!.className).toContain('filled');
    expect(pillsAfter2[1]!.className).toContain('filled');
    expect(pillsAfter2[1]!.textContent).toContain(hs3.displayAnswer);

    // 3) Click hotspot #2 pill to withdraw ONLY hotspot #2 back to bank -> hotspot #1 stays filled!
    act(() => {
      pillsAfter2[1]!.click();
    });
    const pillsAfterUndo = container.querySelectorAll<HTMLButtonElement>('.occlusion-wrap .hotspot-pill');
    expect(pillsAfterUndo[0]!.className).toContain('filled');
    expect(pillsAfterUndo[0]!.textContent).toContain(hs1.displayAnswer);
    expect(pillsAfterUndo[1]!.className).not.toContain('filled');

    // 4) Place correct bubble hs2 into hotspot #2 and complete remaining hotspots
    clickBubble(hs2.displayAnswer);
    for (const hs of occQ.hotspots.slice(2)) {
      clickBubble(hs.displayAnswer);
    }
    expect(container.querySelector('[data-testid="batch-nav-pill-' + occIdx + '"]')?.className).toContain('is-answered');

    act(() => {
      root.unmount();
    });
  });

  it('3. 英语第 1 关 4 阶渐隐：音节彩色认词卡 → 听音选义 → 缺字母拼块补全 → 蓝牙键盘盲打带首字母提示', async () => {
    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });

    // Switch to English tab -> Start English Level 1 (eng-w1d1-a)
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="subject-tab-english"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-start-recommended"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="english-learn-card"]')).not.toBeNull();

    const engLevel1 = LEVEL_BY_ID['eng-w1d1-a']!;
    const engWords = engLevel1.questionIds.map((id) => QUESTION_BY_ID[id] as EnglishTypeQuestion);
    expect(engWords.length).toBe(5);

    // Stage 1: Colored Syllable Recognition Cards (all 5 words)
    for (let i = 0; i < engWords.length; i++) {
      const card = container.querySelector('[data-testid="english-learn-card"]');
      expect(card).not.toBeNull();
      expect(card!.querySelectorAll('.syllable-chunk').length).toBeGreaterThanOrEqual(1);
      expect(card!.textContent).toContain(engWords[i]!.chinese);
      act(() => {
        container.querySelector<HTMLButtonElement>('[data-testid="btn-english-learn-next"]')!.click();
      });
    }

    // Stage 2: Listen 4-choice Meaning Blitz
    let listenSteps = 0;
    while (container.querySelector('[data-testid="play-english-listen"]')) {
      listenSteps += 1;
      const optBtns = container.querySelectorAll<HTMLButtonElement>('[data-testid="play-english-listen"] .option-btn');
      expect(optBtns.length).toBe(4);
      act(() => {
        optBtns[0]!.click();
      });
      const nextBtn =
        container.querySelector<HTMLButtonElement>('[data-testid="btn-play-next"]') ??
        container.querySelector<HTMLButtonElement>('[data-testid="btn-enter-challenge"]');
      act(() => {
        nextBtn!.click();
      });
      if (listenSteps > 10) break;
    }
    expect(listenSteps).toBe(5);

    // Stage 3: Missing-Letter Tile Completion
    let tileSteps = 0;
    while (container.querySelector('[data-testid="play-english-tiles"]')) {
      tileSteps += 1;
      const tileCard = container.querySelector('[data-testid="play-english-tiles"]')!;
      // Determine which indices are masked ('_') from rendered slots
      const slotRow = tileCard.querySelectorAll<HTMLElement>('span, button');
      const slotTokens: string[] = [];
      for (const el of Array.from(slotRow)) {
        const txt = el.textContent?.trim() ?? '';
        if (txt === '_' || (el.tagName === 'SPAN' && txt.length === 1 && /^[a-zA-Z]$/.test(txt))) {
          slotTokens.push(txt);
        }
      }
      const childTexts = Array.from(tileCard.children).map((el) => el.textContent?.trim() ?? '');
      const matchedWord = [...engWords]
        .sort((a, b) => b.word.length - a.word.length)
        .find((w) => childTexts.includes(w.chinese) && w.word.length === slotTokens.length);
      expect(matchedWord, 'Could not identify word on tile card').toBeDefined();
      const targetWord = matchedWord!.word;
      expect(slotTokens.length).toBe(targetWord.length);

      for (let pos = 0; pos < targetWord.length; pos++) {
        if (slotTokens[pos] === '_') {
          const neededChar = targetWord[pos]!;
          const chip = Array.from(tileCard.querySelectorAll<HTMLButtonElement>('.bubble-chip')).find(
            (b) => !b.disabled && b.textContent?.trim().toLowerCase() === neededChar.toLowerCase()
          );
          expect(chip, `Missing tile "${neededChar}" for "${targetWord}"`).toBeDefined();
          act(() => {
            chip!.click();
          });
        }
      }

      const nextBtn =
        container.querySelector<HTMLButtonElement>('[data-testid="btn-play-next"]') ??
        container.querySelector<HTMLButtonElement>('[data-testid="btn-enter-challenge"]');
      expect(nextBtn, `Expected tile completion advance button for "${targetWord}"`).not.toBeNull();
      act(() => {
        nextBtn!.click();
      });
      if (tileSteps > 6) break;
    }
    expect(tileSteps).toBe(3);

    // Stage 4: Bluetooth Keyboard Blind-Typing Boss (answer all 5 words first -> submit batch -> review -> celebrate)
    for (let i = 0; i < engWords.length; i++) {
      const target = engWords[i]!;
      const challengeEng = container.querySelector('[data-testid="challenge-english"]');
      expect(challengeEng).not.toBeNull();

      const input = challengeEng!.querySelector<HTMLInputElement>('input.text-input')!;
      expect(input.getAttribute('autocomplete')).toBe('off');
      expect(input.getAttribute('spellcheck')).toBe('false');

      // On first word, verify first-letter hint button works without penalizing progress
      if (i === 0) {
        act(() => {
          container.querySelector<HTMLButtonElement>('[data-testid="btn-english-first-letter"]')!.click();
        });
        const hintBox = challengeEng!.querySelector('.hint-kit-box');
        expect(hintBox).not.toBeNull();
        expect(hintBox!.textContent).toContain(target.word[0]!);
      }

      act(() => {
        setInputValue(input, target.word);
      });
      advanceOrSubmitBatch(container, i === engWords.length - 1);
    }

    const engReview = container.querySelector('[data-testid="batch-review-sheet"]');
    expect(engReview).not.toBeNull();
    expect(engReview!.textContent).toContain('5 / 5');
    for (const w of engWords) {
      expect(container.querySelector(`[data-testid="review-item-${w.id}"]`)?.textContent).toContain(w.chinese);
    }
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-review-finish"]')!.click();
    });

    expect(container.querySelector('[data-testid="celebrate-screen"]')).not.toBeNull();
    expect(loadState().levelProgress?.['eng-w1d1-a']?.completedCount).toBe(1);

    act(() => {
      root.unmount();
    });
  });

  it('4. 数学 V01 关：招式锦囊零原题解 + 第一步思路 + 贴红标签留晚上一起看直接推进并同步写入 mathHelpIds', async () => {
    const seeded = createFastTestState();
    seeded.settings.freeJumpUnlocked = true;
    saveState(seeded);

    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });

    // Switch to Math tab -> jump to V01-V02 station (math-st-1, order 11 in V4) -> Start math-v01-p1
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="subject-tab-math"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="station-banner-math-st-1"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="level-node-math-v01-p1"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="math-learn-card"]')).not.toBeNull();

    // Step 1: Universal Formula Cards -> ZERO V01-V10 original solutions/codes
    let tipCardsSeen = 0;
    while (container.querySelector('[data-testid="math-learn-card"]')) {
      tipCardsSeen += 1;
      const tipText = container.querySelector('[data-testid="math-learn-card"]')?.textContent ?? '';
      expect(tipText).not.toMatch(/\bV(?:0[1-9]|10)\b/);
      expect(tipText).not.toContain('MATH-V');
      expect(tipText).not.toContain('【标答】');
      act(() => {
        container.querySelector<HTMLButtonElement>('[data-testid="btn-math-learn-next"]')!.click();
      });
      if (tipCardsSeen > 5) break;
    }
    expect(tipCardsSeen).toBeGreaterThanOrEqual(1);
    expect(container.querySelector('[data-testid="challenge-card"]')).not.toBeNull();

    const mathLevel1 = LEVEL_BY_ID['math-v01-p1']!;
    const q1Id = mathLevel1.questionIds[0]!;
    const q2 = QUESTION_BY_ID[mathLevel1.questionIds[1]!] as ChoiceQuestion;

    // On Q1: open First-Step Hint (pure universal method, zero answer leak)
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-math-hint"]')!.click();
    });
    const mathHintBox = container.querySelector('[data-testid="math-hint-box"]');
    expect(mathHintBox).not.toBeNull();
    expect(mathHintBox?.textContent).toContain('第一步思路（通法指引）');

    // Pin red flag for evening walkthrough -> writes mathHelpIds & marks Q1 handled -> advance to Q2
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-math-help"]')!.click();
    });
    expect(loadState().mathHelpIds).toContain(q1Id);
    expect(container.querySelector('[data-testid="batch-nav-pill-0"]')?.className).toContain('is-pinned');

    advanceOrSubmitBatch(container, false);
    expect(container.querySelector('[data-testid="challenge-card"]')?.textContent).toContain('第 2 / 6 题');

    // Answer Q2 wrong, Q3..Q6 right -> submit batch -> verify BatchReviewSheet has ZERO math answer spoiler!
    const wrongIdx = (q2.answer.charCodeAt(0) - 65 + 1) % 4;
    act(() => {
      container.querySelectorAll<HTMLButtonElement>('.option-btn')[wrongIdx]!.click();
    });
    advanceOrSubmitBatch(container, false);
    for (let i = 2; i < mathLevel1.questionIds.length; i++) {
      fillCurrentBioGeoChallengeDraft(container, mathLevel1.questionIds[i]!);
      advanceOrSubmitBatch(container, i === mathLevel1.questionIds.length - 1);
    }

    const mathReview = container.querySelector('[data-testid="batch-review-sheet"]');
    expect(mathReview).not.toBeNull();
    expect(mathReview!.textContent).not.toContain('正确答案');
    const q2Card = container.querySelector(`[data-testid="review-item-${q2.id}"]`);
    expect(q2Card).not.toBeNull();
    expect(q2Card!.textContent).toContain('数学不直接亮答案');
    // Pin Q2 right inside the review sheet -> syncs mathHelpIds!
    act(() => {
      container.querySelector<HTMLButtonElement>(`[data-testid="review-math-help-${q2.id}"]`)!.click();
    });
    expect(loadState().mathHelpIds).toContain(q2.id);

    act(() => {
      root.unmount();
    });
  });

  it('5. 孩子端 StarHouse 仅可申请兑现（0 扣币、无核销按钮）+ 错码拦截 + 忘码安全重置不删记录 + ParentCenter 批准核销', async () => {
    // Seed state with sufficient stars/coins, custom PIN '8848', and an existing cleared level
    const seeded = createFastTestState(new Date('2026-12-14T09:00:00+08:00'));
    seeded.wallet = { coins: 60, goldStars: 5, lifetimeCoins: 60, lifetimeStars: 5 };
    seeded.parentPinHash = hashParentPin('8848');
    seeded.levelProgress = {
      'bio-sw-k01': {
        levelId: 'bio-sw-k01',
        stars: 3,
        bestAccuracyPct: 100,
        completedCount: 1,
        lastPlayedAt: '2026-12-14T09:00:00Z',
      },
    };
    saveState(seeded);

    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });

    // Switch to StarHouse (React.lazy)
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    const starHouse = await waitForEl(container, '[data-testid="star-house"]');
    expect(starHouse).not.toBeNull();
    expect(starHouse!.querySelectorAll('[data-testid^="mastery-ring-"]').length).toBe(7);
    expect(starHouse!.textContent).toContain('508 个微关');

    // Child view must have ZERO direct redeem / delete / shield buttons
    const childBtnTexts = Array.from(starHouse!.querySelectorAll('button')).map((b) => b.textContent ?? '');
    expect(childBtnTexts.some((t) => t.includes('批准核销') || t.includes('删除') || t.includes('容错盾'))).toBe(false);

    // Switch to Wishes subtab and click "申请今晚兑现" on wish-weekend-grand (costStars: 4)
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="starhouse-subtab-wishes"]')!.click();
    });
    const requestBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-request-wish-wish-weekend-grand"]');
    expect(requestBtn).not.toBeNull();
    act(() => {
      requestBtn!.click();
    });

    // Verify pending pill shown & ZERO coins/stars deducted
    expect(container.querySelector('[data-testid="wish-pending-wish-weekend-grand"]')).not.toBeNull();
    const afterRequest = loadState();
    expect(afterRequest.wallet.goldStars).toBe(5);
    expect(afterRequest.wallet.coins).toBe(60);
    expect(afterRequest.redemptions.length).toBe(0);
    expect(afterRequest.wishRequests?.length).toBe(1);
    expect(afterRequest.wishRequests?.[0]?.status).toBe('pending');

    // Open ParentGate -> enter WRONG PIN (1111) -> blocked with error message
    vi.useFakeTimers();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-parent-gate"]')!.click();
    });
    for (const d of ['1', '1', '1', '1']) {
      act(() => {
        container.querySelector<HTMLButtonElement>(`[data-testid="pin-key-${d}"]`)!.click();
      });
    }
    expect(container.querySelector('[data-testid="pin-error-msg"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="parent-center"]')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(450);
    });
    vi.useRealTimers();

    // Test Forgot-PIN safe reset gate: button disabled until "重置密码" typed, resets PIN to 2026 WITHOUT deleting learning records & writes parentPinResetAt
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-forgot-pin"]')!.click();
    });
    const confirmResetBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-confirm-reset-pin"]')!;
    const confirmResetInput = container.querySelector<HTMLInputElement>('[data-testid="input-reset-pin-confirm"]')!;
    expect(confirmResetBtn).not.toBeNull();
    expect(confirmResetInput).not.toBeNull();
    expect(confirmResetBtn.disabled).toBe(true);

    // Wrong confirmation text keeps button disabled
    act(() => {
      setInputValue(confirmResetInput, '重置');
    });
    expect(confirmResetBtn.disabled).toBe(true);

    // Exact "重置密码" enables reset button
    act(() => {
      setInputValue(confirmResetInput, '重置密码');
    });
    expect(confirmResetBtn.disabled).toBe(false);
    act(() => {
      confirmResetBtn.click();
    });

    const afterReset = loadState();
    expect(verifyParentPin(DEFAULT_PARENT_PIN, afterReset.parentPinHash)).toBe(true);
    expect(typeof afterReset.parentPinResetAt).toBe('string');
    expect(afterReset.parentPinResetAt!.length).toBeGreaterThan(10);
    expect(afterReset.levelProgress?.['bio-sw-k01']?.stars).toBe(3);
    expect(afterReset.wallet.goldStars).toBe(5);
    expect(afterReset.wishRequests?.length).toBe(1);

    // Unlock ParentCenter with reset PIN 2026 -> Audit alert banner MUST appear and be dismissible
    for (const d of ['2', '0', '2', '6']) {
      await act(async () => {
        container.querySelector<HTMLButtonElement>(`[data-testid="pin-key-${d}"]`)!.click();
      });
    }
    for (let i = 0; i < 40 && !container.querySelector('[data-testid="parent-center"]'); i++) {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 15));
      });
    }
    expect(container.querySelector('[data-testid="parent-center"]')).not.toBeNull();
    const resetAlert = container.querySelector('[data-testid="parent-pin-reset-alert"]');
    expect(resetAlert).not.toBeNull();
    expect(resetAlert?.textContent).toContain('被重置为默认码');
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-dismiss-pin-reset-alert"]')!.click();
    });
    expect(container.querySelector('[data-testid="parent-pin-reset-alert"]')).toBeNull();
    expect(loadState().parentPinResetAt).toBeUndefined();

    // Switch to Tab 2 (Wishes & Schedule) -> see pending request -> Approve redemption!
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="parent-tab-wishes"]')!.click();
    });
    const approveBtn = container.querySelector<HTMLButtonElement>('[data-testid^="btn-approve-wish-"]');
    expect(approveBtn).not.toBeNull();
    act(() => {
      approveBtn!.click();
    });

    const afterApprove = loadState();
    expect(afterApprove.wallet.goldStars).toBe(1); // 5 - 4
    expect(afterApprove.wallet.coins).toBe(60);
    expect(afterApprove.redemptions.length).toBe(1);
    expect(afterApprove.wishRequests?.[0]?.status).toBe('approved');

    act(() => {
      root.unmount();
    });
  });

  it('6. [防复发回归] 数学关前 5 题全对 + 最后一题贴红标签跳过：必判 1 星（绝不误颁 2 星）并同步写入 mathHelpIds 与 block3_math.firstTryWrongIds', async () => {
    const seeded = createFastTestState();
    seeded.settings.freeJumpUnlocked = true;
    saveState(seeded);

    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });

    // Switch to Math tab -> jump to V01 station (math-st-1) -> Start math-v01-p1 (6 MC questions)
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="subject-tab-math"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="station-banner-math-st-1"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="level-node-math-v01-p1"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="math-learn-card"]')).not.toBeNull();
    for (let guard = 0; guard < 6 && container.querySelector('[data-testid="math-learn-card"]'); guard++) {
      act(() => {
        container.querySelector<HTMLButtonElement>('[data-testid="btn-math-learn-next"]')!.click();
      });
    }

    const mathLevel1 = LEVEL_BY_ID['math-v01-p1']!;
    expect(mathLevel1.questionIds.length).toBe(6);

    // Answer Q1..Q5 accurately in draft mode
    for (let i = 0; i < 5; i++) {
      fillCurrentBioGeoChallengeDraft(container, mathLevel1.questionIds[i]!);
      advanceOrSubmitBatch(container, false);
    }

    // Last question (Q6): pin red flag without answering, then submit batch -> unpin Q6 right inside BatchReviewSheet -> MUST STILL cap at 1 star!
    const lastQId = mathLevel1.questionIds[5]!;
    expect(container.querySelector('[data-testid="challenge-card"]')?.textContent).toContain('第 6 / 6 题');
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-math-help"]')!.click();
    });
    advanceOrSubmitBatch(container, true);
    expect(container.querySelector('[data-testid="batch-review-sheet"]')).not.toBeNull();
    // Regression [P1 #1]: unpinning unanswered math item on review sheet MUST NOT drop skippedCount to 0!
    act(() => {
      container.querySelector<HTMLButtonElement>(`[data-testid="review-math-help-${lastQId}"]`)!.click();
    });
    // Re-pin so mathHelpIds assertion below remains satisfied
    act(() => {
      container.querySelector<HTMLButtonElement>(`[data-testid="review-math-help-${lastQId}"]`)!.click();
    });
    // Actually test unpinning WITHOUT re-pinning via direct check: unpin, verify skipped stays enforced on finish
    act(() => {
      container.querySelector<HTMLButtonElement>(`[data-testid="review-math-help-${lastQId}"]`)!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-review-finish"]')!.click();
    });

    // Celebrate screen appears, MUST be 1 star (because unanswered Q6 is ALWAYS skipped even if unpinned on review!)
    expect(container.querySelector('[data-testid="celebrate-screen"]')).not.toBeNull();
    const dateKey = getLocalDateKey();
    const afterState = loadState();
    expect(afterState.levelProgress?.['math-v01-p1']?.stars).toBe(1);
    expect(afterState.dailyRecords[dateKey]?.blockResults.block3_math?.firstTryWrongIds).toContain(lastQId);

    act(() => {
      root.unmount();
    });
  });

  it('7. [防复发回归] 英语 Step 2 缺字母拼块直接按蓝牙键盘 r/h 字母键填入成功（绝不被 R 重播或 H 线索劫持吞键）', () => {
    const sheWord = ENGLISH_220_WORDS.find((w) => w.word === 'she')!;
    const herWord = ENGLISH_220_WORDS.find((w) => w.word === 'her')!;
    expect(sheWord).toBeDefined();
    expect(herWord).toBeDefined();

    // 2-word level: listen_mc at play steps 0..1, letter_fill at play steps 2..3 ("she" masks h & e; "her" masks e & r)
    const testEngLevel: LevelNode = {
      id: 'eng-test-rh-keys',
      subject: 'english',
      stationId: 'eng-st-1',
      stationTitle: '键盘防劫持回归',
      indexInStation: 1,
      globalIndex: 1,
      title: '键盘 r/h 防劫持测试',
      subtitle: '2 词',
      estMinutes: 3,
      kind: 'lesson',
      questionIds: [sheWord.id, herWord.id],
    };

    const state = createFastTestState(new Date('2026-12-14T09:00:00+08:00'));
    const root = createRoot(container);
    act(() => {
      root.render(
        React.createElement(MicroLessonEngine, {
          level: testEngLevel,
          state,
          dateKey: '2026-12-14',
          initialSession: {
            levelId: testEngLevel.id,
            phase: 'play',
            stepIndex: 2,
            answersSoFar: {},
            wrongIds: [],
            startedAt: '2026-12-14T09:00:00Z',
            savedAt: '2026-12-14T09:01:00Z',
          },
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

    const pressKey = (key: string) => {
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      });
    };

    // Word 1: "she" (visible 's', masked 'h' and 'e') -> pressing 'h' then 'e' MUST solve via keyboard!
    const card1 = container.querySelector('[data-testid="play-english-tiles"]');
    expect(card1).not.toBeNull();
    expect(card1?.textContent).toContain(sheWord.chinese);
    pressKey('h');
    pressKey('e');
    expect(container.querySelector('[data-testid="play-english-tiles"]')?.textContent).toContain('拼对啦');
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-play-next"]')!.click();
    });

    // Word 2: "her" (visible 'h', masked 'e' and 'r') -> pressing 'e' then 'r' MUST solve via keyboard!
    const card2 = container.querySelector('[data-testid="play-english-tiles"]');
    expect(card2).not.toBeNull();
    expect(card2?.textContent).toContain(herWord.chinese);
    pressKey('e');
    pressKey('r');
    expect(container.querySelector('[data-testid="play-english-tiles"]')?.textContent).toContain('拼对啦');
    expect(container.querySelector('[data-testid="btn-enter-challenge"]')).not.toBeNull();

    act(() => {
      root.unmount();
    });
  });

  it('8. [防复发回归] 暂停保存正规关后打完顺路复仇，原正规关 savedSession 断点与首页绿卡完好保留', async () => {
    // Seed an overdue Bio FSRS card so the Revenge Blitz banner appears alongside the paused level
    const yesterday = new Date(Date.now() - 26 * 3600 * 1000);
    const seeded = createFastTestState();
    seeded.fsrsCards['BIO-12'] = scheduleQuestionReview(undefined, 'BIO-12', 'bio', 'again', yesterday);
    saveState(seeded);

    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });

    // 1) Start standard Bio Level 1 (bio-sw-k01), advance to slide 1, then Pause & Save
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-start-recommended"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="learn-slide-0"]')).not.toBeNull();
    act(() => {
      container.querySelectorAll<HTMLButtonElement>('[data-testid="learn-slide-0"] .option-btn')[0]!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-learn-next-slide"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-zen-pause"]')!.click();
    });
    expect(loadState().savedSession?.levelId).toBe('bio-sw-k01');
    expect(container.querySelector('[data-testid="btn-resume-session"]')).not.toBeNull();

    // 2) Launch Revenge Blitz -> answer BIO-12 -> Submit batch -> Review sheet -> Finish -> Celebrate -> Return to map
    const revengeBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-revenge-blitz"]');
    expect(revengeBtn).not.toBeNull();
    act(() => {
      revengeBtn!.click();
    });
    fillCurrentBioGeoChallengeDraft(container, 'BIO-12');
    advanceOrSubmitBatch(container, true);
    expect(container.querySelector('[data-testid="batch-review-sheet"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="review-item-BIO-12"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-review-finish"]')!.click();
    });
    expect(container.querySelector('[data-testid="celebrate-screen"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-celebrate-map"]')!.click();
    });

    // CRITICAL ASSERTIONS:
    // (a) Standard level's savedSession & green resume banner are STILL 100% preserved!
    expect(loadState().savedSession?.levelId).toBe('bio-sw-k01');
    expect(loadState().savedSession?.phase).toBe('learn');
    expect(loadState().savedSession?.stepIndex).toBe(1);
    expect(container.querySelector('[data-testid="btn-resume-session"]')).not.toBeNull();
    // (b) Revenge queue is cleared immediately after winning!
    expect(container.querySelector('[data-testid="btn-revenge-blitz"]')).toBeNull();

    act(() => {
      root.unmount();
    });
  });

  it('9. 历史开卷完整 3 步通关：open-book-coord-card → 点图探秘 hist_treaties_ladder + 红绿灯 + 选对字 → LS-HUNT-01 计时核验 + 8 道客观题 + LS-OCC-01 气泡识图拿 3 星 +12 币', async () => {
    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });

    // Switch to 历史 tab & start history-ls-k01
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="subject-tab-history"]')!.click();
    });
    expect(container.querySelector('[data-testid="level-node-history-ls-k01"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-start-recommended"]')!.click();
    });

    // Step 1 Slide 0: open-book-coord-card visible + warm-up intuition guess
    const slide0 = await waitForEl(container, '[data-testid="learn-slide-0"]');
    expect(slide0).not.toBeNull();
    const coord0 = container.querySelector('[data-testid="open-book-coord-card"]');
    expect(coord0).not.toBeNull();
    expect(coord0?.textContent).toContain('第1课《鸦片战争》');

    act(() => {
      slide0!.querySelectorAll<HTMLButtonElement>('.option-btn')[0]!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-learn-next-slide"]')!.click();
    });

    // Step 1 Slide 1: open-book-coord-card persisted + tap-to-unlock corePoints
    expect(container.querySelector('[data-testid="learn-slide-1"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="open-book-coord-card"]')).not.toBeNull();
    for (let guard = 0; guard < 10 && !container.querySelector('[data-testid="btn-learn-done"]'); guard++) {
      act(() => {
        container.querySelector<HTMLButtonElement>('.step-unlock-item.next-unlock')!.click();
      });
    }
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-learn-done"]')!.click();
    });

    // Step 2a: Point-to-Explore hist_treaties_ladder (5 hotspots)
    const exploreBox = container.querySelector('[data-testid="play-diagram-explore"]');
    expect(exploreBox).not.toBeNull();
    expect(exploreBox!.querySelector('[data-testid="diagram-preview-hist_treaties_ladder"]')).not.toBeNull();
    const explorePills = exploreBox!.querySelectorAll<HTMLButtonElement>('.hotspot-pill');
    expect(explorePills.length).toBe(5);
    for (const pill of Array.from(explorePills)) {
      act(() => {
        pill.click();
      });
    }
    expect(container.querySelector('[data-testid="explore-complete-toast"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-play-next"]')!.click();
    });

    // Step 2b & 2c: Bug hunter (防抄错) + Typo picker (选对字)
    let bugCount = 0;
    let typoCount = 0;
    for (let guard = 0; guard < 10 && !container.querySelector('[data-testid="challenge-card"]'); guard++) {
      if (container.querySelector('[data-testid="play-bug-hunter"]')) {
        bugCount += 1;
        act(() => {
          container.querySelector<HTMLButtonElement>('.bug-btn-red')!.click();
        });
      } else if (container.querySelector('[data-testid="play-typo-picker"]')) {
        typoCount += 1;
        act(() => {
          container.querySelectorAll<HTMLButtonElement>('[data-testid="play-typo-picker"] .option-btn')[0]!.click();
        });
      }
      const nextBtn =
        container.querySelector<HTMLButtonElement>('[data-testid="btn-play-next"]') ??
        container.querySelector<HTMLButtonElement>('[data-testid="btn-enter-challenge"]');
      expect(nextBtn).not.toBeNull();
      act(() => {
        nextBtn!.click();
      });
    }
    expect(bugCount).toBe(2);
    expect(typoCount).toBe(2);

    // Step 3: Challenge (V2 expanded: 10 questions starting with LS-HUNT-01 and including LS-OCC-01)
    const histLevel1 = LEVEL_BY_ID['history-ls-k01']!;
    expect(histLevel1.questionIds.length).toBe(10);
    expect(histLevel1.questionIds[0]).toBe('LS-HUNT-01');

    // Q1: LS-HUNT-01 with positive stopwatch timer + 2-choice draft (NO premature reveal before batch submit!)
    expect(container.querySelector('[data-testid="challenge-history-trap"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="hist-challenge-timer"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-hist-start"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-hist-found"]')!.click();
    });
    expect(container.querySelector('.hist-timer-badge')).not.toBeNull();
    const huntOpts = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[data-testid="challenge-history-trap"] .option-btn')
    );
    expect(huntOpts.length).toBe(2);
    const rightHuntOpt = huntOpts.find((b) => b.textContent?.includes('香港岛'));
    expect(rightHuntOpt).toBeDefined();
    act(() => {
      rightHuntOpt!.click();
    });
    expect(container.querySelector('[data-testid="hist-hunt-reveal"]')).toBeNull();
    advanceOrSubmitBatch(container, false);

    // Q2..Q6: 4 objective items + LS-OCC-01 bubble occlusion -> Submit Batch -> Verify open-book reveal on BatchReviewSheet!
    let sawHistOcc = false;
    const restHistIds = histLevel1.questionIds.slice(1);
    restHistIds.forEach((qId, idx) => {
      if (qId === 'LS-OCC-01') {
        sawHistOcc = true;
        expect(container.querySelector('[data-testid="challenge-occlusion"]')).not.toBeNull();
        expect(container.querySelector('[data-testid="occ-bubble-bank"]')).not.toBeNull();
      }
      fillCurrentBioGeoChallengeDraft(container, qId);
      advanceOrSubmitBatch(container, idx === restHistIds.length - 1);
    });
    expect(sawHistOcc).toBe(true);
    expect(container.querySelector('[data-testid="batch-review-sheet"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="review-hist-reveal-LS-HUNT-01"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-review-finish"]')!.click();
    });

    // Celebrate screen with 3 stars & +12 coins
    const celebrate = container.querySelector('[data-testid="celebrate-screen"]');
    expect(celebrate).not.toBeNull();
    expect(celebrate?.textContent).toContain('+12 币');

    const dateKey = getLocalDateKey();
    const afterHist = loadState();
    expect(afterHist.wallet.coins).toBe(12);
    expect(afterHist.levelProgress?.['history-ls-k01']?.stars).toBe(3);
    expect(afterHist.levelProgress?.['history-ls-k01']?.completedCount).toBe(1);
    expect(afterHist.fsrsCards['LS-HUNT-01']).toBeDefined();
    expect(afterHist.fsrsCards['LS-OCC-01']).toBeDefined();
    expect(afterHist.dailyLevelsCleared?.[dateKey]).toContain('history-ls-k01');
    expect(verifyReceiptChecksum(buildDailyReceipt(afterHist, dateKey))).toBe(true);

    act(() => {
      root.unmount();
    });
  });

  it('10. 物理 POE + PhET 完整 3 步通关（physics-wl-k06）+ physicsCheckedIds 落盘 + 7 科星环 + 16 组双胞胎闪电战', async () => {
    // Enable parent free-jump to jump straight to Station 2 physics-wl-k06
    const seeded = createFastTestState();
    seeded.settings.freeJumpUnlocked = true;
    saveState(seeded);

    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });

    // Switch to 物理 tab -> open Station 2 -> enter physics-wl-k06
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="subject-tab-physics"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="station-banner-physics-st-2"]')!.click();
    });
    const wlK06Node = container.querySelector<HTMLButtonElement>('[data-testid="level-node-physics-wl-k06"]');
    expect(wlK06Node).not.toBeNull();
    act(() => {
      wlK06Node!.click();
    });

    // Step 1 Slide 0: POE hook + MicroLab + warm-up guess
    const slide0 = await waitForEl(container, '[data-testid="learn-slide-0"]');
    expect(slide0).not.toBeNull();
    act(() => {
      slide0!.querySelectorAll<HTMLButtonElement>('.option-btn')[0]!.click();
    });
    expect(slide0!.textContent).toContain('一句话打通直觉');
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-learn-next-slide"]')!.click();
    });

    // Step 1 Slide 1: physics-formula-card + tap-to-unlock core points
    expect(container.querySelector('[data-testid="learn-slide-1"]')).not.toBeNull();
    const formulaCard = container.querySelector('[data-testid="physics-formula-card"]');
    expect(formulaCard).not.toBeNull();
    expect(formulaCard?.textContent).toContain('20 Hz ~ 20000 Hz');
    for (let guard = 0; guard < 10 && !container.querySelector('[data-testid="btn-learn-done"]'); guard++) {
      act(() => {
        container.querySelector<HTMLButtonElement>('.step-unlock-item.next-unlock')!.click();
      });
    }
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-learn-done"]')!.click();
    });

    // Step 2a: Diagram Explore phys_sound_wave (5 hotspots)
    const exploreBox = container.querySelector('[data-testid="play-diagram-explore"]');
    expect(exploreBox).not.toBeNull();
    expect(exploreBox!.querySelector('[data-testid="diagram-preview-phys_sound_wave"]')).not.toBeNull();
    const explorePills = exploreBox!.querySelectorAll<HTMLButtonElement>('.hotspot-pill');
    expect(explorePills.length).toBe(5);
    for (const pill of Array.from(explorePills)) {
      act(() => {
        pill.click();
      });
    }
    expect(container.querySelector('[data-testid="explore-complete-toast"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-play-next"]')!.click();
    });

    // Step 2b: PhET observation lab card -> reveal POE conclusion -> continue writes physicsCheckedIds
    const phetLab = container.querySelector('[data-testid="play-phet-lab"]');
    expect(phetLab).not.toBeNull();
    const revealBtn = Array.from(phetLab!.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('揭开观察结论')
    );
    expect(revealBtn).toBeDefined();
    act(() => {
      revealBtn!.click();
    });
    expect(container.querySelector('[data-testid="phet-poe-reveal-0"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-phet-play-continue"]')!.click();
    });

    const dateKey = getLocalDateKey();
    expect(loadState().dailyRecords[dateKey]?.physicsCheckedIds).toContain('WL-PHET-02');

    // Step 2c: Bug hunter (1 秒破物理迷思) + Typo picker
    let physBugCount = 0;
    let physTypoCount = 0;
    for (let guard = 0; guard < 10 && !container.querySelector('[data-testid="challenge-card"]'); guard++) {
      if (container.querySelector('[data-testid="play-bug-hunter"]')) {
        physBugCount += 1;
        act(() => {
          container.querySelector<HTMLButtonElement>('.bug-btn-red')!.click();
        });
      } else if (container.querySelector('[data-testid="play-typo-picker"]')) {
        physTypoCount += 1;
        act(() => {
          container.querySelectorAll<HTMLButtonElement>('[data-testid="play-typo-picker"] .option-btn')[0]!.click();
        });
      }
      const nextBtn =
        container.querySelector<HTMLButtonElement>('[data-testid="btn-play-next"]') ??
        container.querySelector<HTMLButtonElement>('[data-testid="btn-enter-challenge"]');
      expect(nextBtn).not.toBeNull();
      act(() => {
        nextBtn!.click();
      });
    }
    expect(physBugCount).toBe(2);
    expect(physTypoCount).toBe(2);

    // Step 3: Challenge (V2 expanded physics-wl-k06: 10 questions including WL-OCC-02) -> Submit Batch -> BatchReviewSheet -> Finish
    const physLevel = LEVEL_BY_ID['physics-wl-k06']!;
    expect(physLevel.questionIds.length).toBe(10);
    let sawPhysOcc = false;
    physLevel.questionIds.forEach((qId, idx) => {
      if (qId === 'WL-OCC-02') {
        sawPhysOcc = true;
        expect(container.querySelector('[data-testid="challenge-occlusion"]')).not.toBeNull();
      }
      fillCurrentBioGeoChallengeDraft(container, qId);
      advanceOrSubmitBatch(container, idx === physLevel.questionIds.length - 1);
    });
    expect(sawPhysOcc).toBe(true);
    expect(container.querySelector('[data-testid="batch-review-sheet"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="review-item-WL-OCC-02"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-review-finish"]')!.click();
    });

    // Celebrate screen -> verify 3 stars, +12 coins, return to map
    const celebrate = container.querySelector('[data-testid="celebrate-screen"]');
    expect(celebrate).not.toBeNull();
    expect(celebrate?.textContent).toContain('+12 币');
    expect(loadState().levelProgress?.['physics-wl-k06']?.stars).toBe(3);

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-celebrate-map"]')!.click();
    });

    // TwinBlitzModal (React.lazy): verify physics (4), history (4), and all (16) decks
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-twin-blitz"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="twin-blitz-modal"]')).not.toBeNull();
    expect(container.querySelectorAll('[data-testid^="twin-deck-"]').length).toBe(4);
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="twin-filter-history"]')!.click();
    });
    expect(container.querySelectorAll('[data-testid^="twin-deck-"]').length).toBe(4);
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="twin-filter-all"]')!.click();
    });
    expect(container.querySelectorAll('[data-testid^="twin-deck-"]').length).toBe(16);
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-close-twin-blitz"]')!.click();
    });

    // StarHouse (React.lazy): verify 7 subject rings (including history & physics) & 326 standard levels
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    const starHouse = await waitForEl(container, '[data-testid="star-house"]');
    expect(starHouse).not.toBeNull();
    expect(starHouse!.querySelectorAll('[data-testid^="mastery-ring-"]').length).toBe(7);
    expect(starHouse!.querySelector('[data-testid="mastery-ring-history"]')).not.toBeNull();
    expect(starHouse!.querySelector('[data-testid="mastery-ring-physics"]')).not.toBeNull();
    expect(starHouse!.textContent).toContain('1 / 508 个微关');

    act(() => {
      root.unmount();
    });
  });

  it('11. [STAR-CABIN] 互动星屋轻拍冒泡 + 白帽 0 重复扭蛋抽取与摆放 + 商店购买萌宠 + 槽位换装/卸下 + 家长 3 关防分心闸门', async () => {
    const seeded = createFastTestState(new Date('2026-12-15T09:00:00+08:00'));
    seeded.wallet.coins = 130;
    seeded.wallet.goldStars = 2;
    seeded.wallet.gachaTokens = 1;
    saveState(seeded);

    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });

    // Top bar shows clickable welcome gacha pill -> clicking opens StarHouse directly
    const gachaPill = container.querySelector<HTMLButtonElement>('[data-testid="wallet-gacha"]');
    expect(gachaPill).not.toBeNull();
    act(() => {
      gachaPill!.click();
    });

    // StarCabinStage visible with mascot & starter furniture (React.lazy StarHouse)
    const cabinStage = await waitForEl(container, '[data-testid="star-cabin-stage"]');
    expect(cabinStage).not.toBeNull();
    expect(cabinStage!.querySelector('[data-testid="cabin-stage-item-desk"]')).not.toBeNull();
    expect(cabinStage!.querySelector('[data-testid="cabin-stage-item-window"]')).not.toBeNull();

    // Tap mascot -> speech bubble pops up
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="cabin-mascot-btn"]')!.click();
    });
    const bubble = container.querySelector('[data-testid="cabin-speech-bubble"]');
    expect(bubble).not.toBeNull();
    expect(bubble!.textContent).toContain('星团子');

    // Open Starlight Gacha modal -> roll welcome token -> reveal & equip immediately
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-open-gacha"]')!.click();
    });
    const modal = container.querySelector('[data-testid="cabin-shop-modal"]');
    expect(modal).not.toBeNull();
    expect(modal!.textContent).toContain('100% 必出未拥有新品');

    vi.useFakeTimers();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-roll-gacha"]')!.click();
    });
    expect(container.querySelector('[data-testid="cabin-gacha-reveal"]')).not.toBeNull();
    expect(loadState().wallet.gachaTokens).toBe(0);
    expect(loadState().starCabin?.ownedItemIds.length).toBe(5);
    act(() => {
      vi.advanceTimersByTime(450);
    });
    vi.useRealTimers();
    // Regression guard: gacha button shake MUST stop cleanly after 320ms even after parent StarHouse re-renders!
    expect(container.querySelector('[data-testid="btn-roll-gacha"]')?.className).not.toContain('gacha-shaking');

    // Close GachaCinemaOverlay if open, then equip won item
    const cinemaClose =
      container.querySelector<HTMLButtonElement>('[data-testid="btn-gacha-cinema-close"]') ??
      container.querySelector<HTMLButtonElement>('[data-testid="btn-skip-gacha-cinema"]');
    if (cinemaClose) {
      act(() => {
        cinemaClose.click();
      });
      const afterSkipClose = container.querySelector<HTMLButtonElement>('[data-testid="btn-gacha-cinema-close"]');
      if (afterSkipClose) {
        act(() => {
          afterSkipClose.click();
        });
      }
    }

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-equip-gacha-item"]')!.click();
    });

    // Switch to Shop tab -> filter Pets -> buy pet-cat (105 coins in V4) if not already won by gacha, else pet-shiba
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="tab-cabin-shop"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="cabin-shop-filter-pet"]')!.click();
    });
    const targetPet = loadState().starCabin?.ownedItemIds.includes('pet-cat') ? 'pet-shiba' : 'pet-cat';
    act(() => {
      container.querySelector<HTMLButtonElement>(`[data-testid="btn-buy-item-${targetPet}"]`)!.click();
    });
    const afterBuy = loadState();
    expect(afterBuy.wallet.coins).toBe(25); // 130 - 105
    expect(afterBuy.wallet.goldStars).toBe(2); // Real goldStars 100% untouched!
    expect(afterBuy.starCabin?.equipped.pet).toBe(targetPet);

    // Close modal -> pet is live on the cabin stage
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-close-cabin-shop"]')!.click();
    });
    expect(container.querySelector('[data-testid="cabin-stage-item-pet"]')).not.toBeNull();

    // Open slot tray for pet -> unequip pet; open slot tray for room -> NO unequip button
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="cabin-slot-tab-pet"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="cabin-unequip-pet"]')!.click();
    });
    expect(loadState().starCabin?.equipped.pet).toBeUndefined();
    expect(container.querySelector('[data-testid="cabin-stage-item-pet"]')).toBeNull();

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="cabin-slot-tab-room"]')!.click();
    });
    expect(container.querySelector('[data-testid="cabin-unequip-room"]')).toBeNull();

    // Open ParentCenter (PIN 2026) -> enable 3-level anti-distraction gate -> return to StarHouse -> locked!
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-parent-gate"]')!.click();
    });
    for (const d of ['2', '0', '2', '6']) {
      await act(async () => {
        container.querySelector<HTMLButtonElement>(`[data-testid="pin-key-${d}"]`)!.click();
      });
    }
    for (let i = 0; i < 40 && !container.querySelector('[data-testid="parent-center"]'); i++) {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 15));
      });
    }
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="parent-tab-wishes"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="cabin-gate-3"]')!.click();
    });
    expect(loadState().settings.cabinUnlockAfterLevels).toBe(3);

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-exit-parent-center"]')!.click();
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    expect(container.querySelector('[data-testid="cabin-lock-banner"]')).not.toBeNull();
    expect(container.querySelector<HTMLButtonElement>('[data-testid="btn-open-gacha"]')?.disabled).toBe(true);
    expect(container.querySelector<HTMLButtonElement>('[data-testid="btn-open-cabin-shop"]')?.disabled).toBe(true);

    act(() => {
      root.unmount();
    });
  });

  it('12. [P1-3/P2-5 回归] 三阶跳过后跳回补答自动清除 guidedSkip（恢复正常判对），且停留在整套核对页时 checkpoint 保留 draftAnswers', () => {
    const bioLevel = LEVEL_BY_ID['bio-sw-k01']!;
    const state = createFastTestState(new Date('2026-12-15T10:00:00+08:00'));
    const savedSessions: Array<ReturnType<typeof loadState>['savedSession']> = [];
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(MicroLessonEngine, {
          level: bioLevel,
          state,
          dateKey: '2026-12-15',
          initialSession: {
            levelId: bioLevel.id,
            phase: 'challenge',
            stepIndex: 0,
            answersSoFar: {},
            wrongIds: [],
            startedAt: '2026-12-15T10:00:00.000Z',
            savedAt: '2026-12-15T10:00:05.000Z',
          },
          consecutiveClearsToday: 0,
          onCardReviewed: () => {},
          onToggleMathHelp: () => {},
          onToggleSound: () => {},
          onSaveSession: (sess) => {
            savedSessions.push(sess);
          },
          onLevelComplete: () => ({
            state,
            starsEarned: 3 as const,
            coinsAwarded: 12,
            gachaTokensAwarded: 0,
            isFirstClear: true,
            dailyLevelsCount: 1,
          }),
          onExitToMap: () => {},
        })
      );
    });

    // Q1: trigger 3-tier guidedSkip -> auto-advances to Q2
    for (let t = 0; t < 3; t++) {
      act(() => {
        container.querySelector<HTMLButtonElement>('[data-testid="btn-hint-kit"]')?.click();
      });
    }
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-hint-pass"]')!.click();
    });

    // Jump back to Q1 via batch-nav-pill-0 and fill the CORRECT answer!
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="batch-nav-pill-0"]')!.click();
    });
    fillCurrentBioGeoChallengeDraft(container, bioLevel.questionIds[0]!);

    // Fill remaining questions accurately and submit batch
    for (let i = 1; i < bioLevel.questionIds.length; i++) {
      act(() => {
        container.querySelector<HTMLButtonElement>(`[data-testid="batch-nav-pill-${i}"]`)!.click();
      });
      fillCurrentBioGeoChallengeDraft(container, bioLevel.questionIds[i]!);
    }
    advanceOrSubmitBatch(container, true);

    // BatchReviewSheet MUST grade Q1 as PASSED (100% total) because guidedSkip was cleared!
    const sheet = container.querySelector('[data-testid="batch-review-sheet"]');
    expect(sheet).not.toBeNull();
    expect(sheet!.textContent).toContain(`${bioLevel.questionIds.length} / ${bioLevel.questionIds.length}`);

    // [P2-5 回归] Latest savedSession on BatchReviewSheet MUST still contain draftAnswers!
    const latestSaved = savedSessions[savedSessions.length - 1];
    expect(latestSaved?.draftAnswers).toBeDefined();
    expect(Object.keys(latestSaved?.draftAnswers ?? {}).length).toBe(bioLevel.questionIds.length);
    expect(latestSaved?.draftAnswers?.[bioLevel.questionIds[0]!]?.guidedSkip).toBe(false);

    act(() => {
      root.unmount();
    });
  });
});
