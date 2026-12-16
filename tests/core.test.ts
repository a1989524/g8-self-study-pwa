import { describe, expect, it } from 'vitest';
import {
  scheduleQuestionReview,
  getDueQuestionIds,
  countMasteredCards,
} from '../src/core/fsrsEngine';
import {
  normalizeAnswer,
  gradeChoice,
  gradeFill,
  diffEnglishWord,
  evaluatePoetrySelfCheck,
} from '../src/core/gradingEngine';
import {
  detectBlindGuess,
  computeLevelStars,
  computeBlockCoins,
  buildDailyReceipt,
  verifyReceiptChecksum,
  redeemReward,
  applyBlockCompletion,
  applyLevelCompletion,
  claimMilestoneChest,
  submitWishRequest,
  approveWishRequest,
  rejectWishRequest,
  toggleMathHelpId,
  buyCabinItem,
  rollCabinGacha,
  equipCabinItem,
  toggleCabinLamp,
  isCabinDecorUnlocked,
} from '../src/core/rewardEngine';
import { CABIN_CATALOG, STARTER_CABIN_ITEM_IDS } from '../src/data/cabinCatalog';
import {
  DEFAULT_PARENT_PIN,
  createInitialState,
  exportStateJson,
  importStateJson,
  getLocalDateKey,
  getIsoWeekKey,
  hashParentPin,
  verifyParentPin,
} from '../src/core/storage';
import { getRevengeQueue } from '../src/data/levelMap';
import {
  countAnsweredDrafts,
  getFirstUnansweredIndex,
  gradeBatchSubmission,
  isDraftAnswered,
} from '../src/core/batchQuiz';
import { BIO8A_OCCLUSIONS } from '../src/data/bio8a';
import { CHINESE8A_POETRY_CARDS } from '../src/data/chinese8a';
import { ENGLISH_220_WORDS } from '../src/data/english220';
import { HISTORY8A_HUNTS } from '../src/data/histPhys8a';
import { MATH_V1_V10_OBJECTIVES } from '../src/data/mathV1to10';
import type { ChoiceQuestion, FillQuestion, BlockSessionResult } from '../src/core/types';

describe('[FEAT-LOCAL-FSRS] FSRS 间隔重复调度引擎', () => {
  it('答错(again)后卡片精确排入 T+1，答对(good)后直接进入 Review 且推迟 ≥1 天并计入掌握', () => {
    const now = new Date('2026-12-14T09:00:00+08:00');
    const wrongRec = scheduleQuestionReview(undefined, 'BIO-01', 'bio', 'again', now);
    expect(wrongRec.wrongCount).toBe(1);
    expect(wrongRec.card.due.getTime()).toBeGreaterThanOrEqual(now.getTime() + 23 * 3600 * 1000);
    expect(wrongRec.card.due.getTime()).toBeLessThanOrEqual(now.getTime() + 25 * 3600 * 1000);

    const goodRec = scheduleQuestionReview(undefined, 'BIO-02', 'bio', 'good', now);
    expect(goodRec.wrongCount).toBe(0);
    // Must NOT become due 10 minutes later on the same day!
    expect(goodRec.card.due.getTime()).toBeGreaterThanOrEqual(now.getTime() + 24 * 3600 * 1000);
    expect(countMasteredCards({ 'BIO-01': wrongRec, 'BIO-02': goodRec })).toBe(1);
  });

  it('错一次的卡片在 T+1 隔夜复盘答对后可以重新点亮掌握图谱', () => {
    const day1 = new Date('2026-12-14T09:00:00+08:00');
    const day2 = new Date('2026-12-15T09:30:00+08:00');
    const c1 = scheduleQuestionReview(undefined, 'BIO-01', 'bio', 'again', day1);
    expect(countMasteredCards({ 'BIO-01': c1 })).toBe(0);
    const c2 = scheduleQuestionReview(c1, 'BIO-01', 'bio', 'good', day2);
    expect(c2.card.scheduled_days).toBeGreaterThanOrEqual(2);
    expect(countMasteredCards({ 'BIO-01': c2 })).toBe(1);
  });

  it('getDueQuestionIds 仅返回到期卡片，且当日刚答对的卡片 30 分钟后不会误到期', () => {
    const t0 = new Date('2026-12-14T09:00:00+08:00');
    const t30m = new Date('2026-12-14T09:30:00+08:00');
    const tNextDay = new Date('2026-12-15T10:00:00+08:00');
    const tLater = new Date('2026-12-20T09:00:00+08:00');
    const c1 = scheduleQuestionReview(undefined, 'BIO-01', 'bio', 'again', t0);
    const c2 = scheduleQuestionReview(undefined, 'BIO-02', 'bio', 'good', t0);
    const cards = { 'BIO-01': c1, 'BIO-02': c2 };

    expect(getDueQuestionIds(cards, t30m)).toEqual([]);
    expect(getDueQuestionIds(cards, tNextDay)).toEqual(['BIO-01']);

    const dueLater = getDueQuestionIds(cards, tLater);
    expect(dueLater[0]).toBe('BIO-01');
    expect(dueLater).toContain('BIO-02');
  });
});

describe('[FEAT-BIOGEO-DRILL & FEAT-CHINESE-DRILL] 确定性判分与偏旁/拼写比对', () => {
  it('normalizeAnswer 统一全角空格、大小写与多余空白', () => {
    expect(normalizeAnswer('　 晶状体  ')).toBe('晶状体');
    expect(normalizeAnswer('  A B c ')).toBe('abc');
    expect(normalizeAnswer('（凹透镜）')).toBe('(凹透镜)');
    expect(normalizeAnswer('25 / 2')).toBe('25/2');
  });

  it('gradeChoice 精确判单选与多选顺序无关', () => {
    const qSingle: ChoiceQuestion = {
      id: 'BIO-MC-1',
      subject: 'bio',
      blockId: 'block1_biogeo',
      kind: 'mc',
      chapter: '第六章',
      tag: '激素',
      prompt: 'test',
      options: ['A', 'B', 'C', 'D'],
      answer: 'C',
    };
    expect(gradeChoice(qSingle, ['c'])).toBe(true);
    expect(gradeChoice(qSingle, ['B'])).toBe(false);

    const qMulti: ChoiceQuestion = {
      ...qSingle,
      kind: 'multi_mc',
      answer: 'ABC',
    };
    expect(gradeChoice(qMulti, ['C', 'A', 'B'])).toBe(true);
    expect(gradeChoice(qMulti, ['A', 'B'])).toBe(false);
  });

  it('gradeFill 支持同义答案与分数小数等价', () => {
    const q: FillQuestion = {
      id: 'MATH-F-1',
      subject: 'math',
      blockId: 'block3_math',
      kind: 'math_fill',
      chapter: 'Ch18',
      tag: '求值',
      prompt: 'test',
      accepted: ['12.5', '25/2'],
      displayAnswer: '12.5（或 25/2）',
    };
    expect(gradeFill(q, ' 25 / 2 ')).toBe(true);
    expect(gradeFill(q, '12.5')).toBe(true);
    expect(gradeFill(q, '12')).toBe(false);
  });

  it('diffEnglishWord 逐字母标红绿检出拼错与多字母并保留目标词原大小写（如 I）', () => {
    const perfect = diffEnglishWord('shared', 'shared');
    expect(perfect.isExact).toBe(true);
    expect(perfect.items.every((x) => x.status === 'match')).toBe(true);

    const typo = diffEnglishWord('wallet', 'wallent');
    expect(typo.isExact).toBe(false);
    expect(typo.items.some((x) => x.status === 'wrong' || x.status === 'extra')).toBe(true);

    const capI = diffEnglishWord('I', 'a');
    expect(capI.isExact).toBe(false);
    expect(capI.items[0]?.expected).toBe('I');
  });

  it('evaluatePoetrySelfCheck 点出任一错字即判未全对并记录错字列表', () => {
    const ok = evaluatePoetrySelfCheck([]);
    expect(ok.passed).toBe(true);
    expect(ok.fsrsRating).toBe('good');

    const err = evaluatePoetrySelfCheck(['萋', '嶂']);
    expect(err.passed).toBe(false);
    expect(err.fsrsRating).toBe('again');
    expect(err.wrongChars).toEqual(['萋', '嶂']);
  });
});

describe('[FEAT-REWARD-RECEIPT] 防盲猜熔断、双层奖励与防改回执校验码', () => {
  it('新防挫败契约：首作率 25% 认真作答绝不触发盲猜或清零金币；仅连续 ≥3 题 <1500ms（传 flags 时且均答错）触发温和熔断', () => {
    // Genuine slow/thoughtful thinking with 25% accuracy -> MUST NOT trigger blind guess or zero coins
    const genuineLowAcc = detectBlindGuess([4000, 4500, 5000, 4200], 1, 4, [true, false, false, false]);
    expect(genuineLowAcc).toBe(false);
    expect(detectBlindGuess([4000, 4500, 5000, 4200], 1, 4)).toBe(false);

    const earnedCoins = computeBlockCoins({
      cleared: true,
      blindGuessTriggered: genuineLowAcc,
      firstTryCorrectCount: 1,
      totalQuestions: 4,
      isT1ReviewBonus: false,
    });
    expect(earnedCoins).toBe(10);

    // 3 consecutive submissions strictly < 1500ms (without flags) -> triggers
    expect(detectBlindGuess([1200, 1499, 1100, 5000], 4, 4)).toBe(true);
    // Boundary: exactly 1500ms is NOT < 1500ms
    expect(detectBlindGuess([1500, 1500, 1500], 0, 3)).toBe(false);
    // Non-consecutive fast submissions -> does NOT trigger
    expect(detectBlindGuess([1200, 1200, 3000, 1200], 0, 4, [false, false, false, false])).toBe(false);
    // With flags: 3 fast submissions that are ALL CORRECT -> does NOT trigger (confident fast student!)
    expect(detectBlindGuess([900, 1100, 1000, 4000], 4, 4, [true, true, true, true])).toBe(false);
    // With flags: 2 fast wrong + 1 fast right + 2 fast wrong -> streak broken, does NOT trigger
    expect(detectBlindGuess([900, 1100, 1000, 950, 900], 1, 5, [false, false, true, false, false])).toBe(false);
    // With flags: 3 consecutive fast AND all wrong -> triggers gentle circuit breaker
    expect(detectBlindGuess([4000, 1200, 1100, 900], 1, 4, [true, false, false, false])).toBe(true);

    const zeroCoins = computeBlockCoins({
      cleared: true,
      blindGuessTriggered: true,
      firstTryCorrectCount: 4,
      totalQuestions: 4,
      isT1ReviewBonus: true,
    });
    expect(zeroCoins).toBe(0);
  });

  it('正常通关得 10 币，首作 ≥80% 加 5 币，T+1 隔夜全对额外加 10 币', () => {
    expect(
      computeBlockCoins({
        cleared: true,
        blindGuessTriggered: false,
        firstTryCorrectCount: 7,
        totalQuestions: 10,
        isT1ReviewBonus: false,
      })
    ).toBe(10);

    expect(
      computeBlockCoins({
        cleared: true,
        blindGuessTriggered: false,
        firstTryCorrectCount: 8,
        totalQuestions: 10,
        isT1ReviewBonus: false,
      })
    ).toBe(15);

    expect(
      computeBlockCoins({
        cleared: true,
        blindGuessTriggered: false,
        firstTryCorrectCount: 10,
        totalQuestions: 10,
        isT1ReviewBonus: true,
      })
    ).toBe(25);
  });

  it('4 主线通关解锁 40 分钟娱乐，6 块高质量全清奖 1 颗真懂金星，回执校验码防篡改', () => {
    let state = createInitialState(new Date('2026-12-14T09:00:00+08:00'));
    const dateKey = '2026-12-14';
    const blocks: BlockSessionResult['blockId'][] = [
      'block1_biogeo',
      'block2_chinese',
      'block3_math',
      'block4_english',
      'block5_rotate',
      'block6_review',
    ];
    for (const b of blocks) {
      state = applyBlockCompletion(state, {
        blockId: b,
        dateKey,
        startedAt: '2026-12-14T09:00:00Z',
        completedAt: '2026-12-14T09:30:00Z',
        durationSec: 1800,
        totalQuestions: 10,
        firstTryCorrectCount: 9,
        firstTryWrongIds: [`${b}-W1`],
        isT1ReviewBonus: false,
        blindGuessTriggered: false,
        cleared: true,
        coinsAwarded: 15,
      });
    }
    const receipt = buildDailyReceipt(state, dateKey);
    expect(receipt.clearedBlockCount).toBe(6);
    expect(receipt.totalMainBlocksCleared).toBe(4);
    expect(receipt.unlockedEntertainmentMins).toBe(40);
    expect(receipt.unlockedEarlyOff).toBe(true);
    expect(receipt.goldStarAwarded).toBe(true);
    expect(receipt.checksum).toMatch(/^[A-F0-9]{4}$/);
    expect(verifyReceiptChecksum(receipt)).toBe(true);

    // Tamper accuracy or coins -> checksum MUST fail!
    expect(verifyReceiptChecksum({ ...receipt, totalCoinsEarned: receipt.totalCoinsEarned + 10 })).toBe(false);
    expect(verifyReceiptChecksum({ ...receipt, firstTryAccuracyPct: 100 })).toBe(false);
  });

  it('心愿兑换扣除金星/能量币并记录核销，余额不足拒绝兑换', () => {
    const state = createInitialState(new Date('2026-12-14T09:00:00+08:00'));
    state.wallet.goldStars = 4;
    state.wallet.coins = 50;
    const wish = state.wishlist[0]!;
    const ok = redeemReward(state, wish.id, '2026-12-14');
    expect(ok.ok).toBe(true);
    expect(ok.state.wallet.goldStars).toBe(4 - wish.costStars);
    expect(ok.state.redemptions.length).toBe(1);

    const fail = redeemReward(ok.state, wish.id, '2026-12-14');
    expect(fail.ok).toBe(false);
  });

  it('同日重复通关同一学习块禁止洗白首作错题或二次补刷能量币', () => {
    let state = createInitialState(new Date('2026-12-14T09:00:00+08:00'));
    const dateKey = '2026-12-14';
    state = applyBlockCompletion(state, {
      blockId: 'block1_biogeo',
      dateKey,
      startedAt: '2026-12-14T09:00:00Z',
      completedAt: '2026-12-14T09:20:00Z',
      durationSec: 1200,
      totalQuestions: 10,
      firstTryCorrectCount: 7,
      firstTryWrongIds: ['BIO-01', 'BIO-02', 'BIO-03'],
      isT1ReviewBonus: false,
      blindGuessTriggered: false,
      cleared: true,
      coinsAwarded: 10,
    });
    expect(state.wallet.coins).toBe(10);

    // Same-day replay gets 100% -> must NOT add +5 coins or erase original first-try mistakes!
    state = applyBlockCompletion(state, {
      blockId: 'block1_biogeo',
      dateKey,
      startedAt: '2026-12-14T10:00:00Z',
      completedAt: '2026-12-14T10:15:00Z',
      durationSec: 900,
      totalQuestions: 10,
      firstTryCorrectCount: 10,
      firstTryWrongIds: [],
      isT1ReviewBonus: false,
      blindGuessTriggered: false,
      cleared: true,
      coinsAwarded: 15,
    });
    expect(state.wallet.coins).toBe(10);
    const rec = state.dailyRecords[dateKey]?.blockResults.block1_biogeo;
    expect(rec?.firstTryCorrectCount).toBe(7);
    expect(rec?.firstTryWrongIds).toEqual(['BIO-01', 'BIO-02', 'BIO-03']);
  });
});

describe('[FEAT-LOCAL-FSRS] 本地状态备份导出与校验恢复', () => {
  it('exportStateJson -> importStateJson 完整保留 schemaVersion=1 与 FSRS 卡片 Date 对象，并拒绝畸形字段与坏日期', () => {
    const now = new Date('2026-12-14T09:00:00+08:00');
    const state = createInitialState(now);
    state.fsrsCards['BIO-01'] = scheduleQuestionReview(undefined, 'BIO-01', 'bio', 'again', now);
    state.wallet.coins = 35;

    const raw = exportStateJson(state);
    const parsed = importStateJson(raw);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.schemaVersion).toBe(1);
      expect(parsed.state.wallet.coins).toBe(35);
      expect(parsed.state.fsrsCards['BIO-01']?.card.due instanceof Date).toBe(true);
    }

    expect(importStateJson('{"schemaVersion":999}').ok).toBe(false);
    expect(importStateJson('{"schemaVersion":1,"wallet":[]}').ok).toBe(false);
    expect(importStateJson('{"schemaVersion":1,"wallet":{"coins":"100"}}').ok).toBe(false);
    expect(
      importStateJson(
        JSON.stringify({
          schemaVersion: 1,
          wallet: { coins: 10, goldStars: 0, lifetimeCoins: 10, lifetimeStars: 0 },
          fsrsCards: {
            'BIO-01': {
              questionId: 'BIO-01',
              subject: 'bio',
              wrongCount: 0,
              card: { due: 'not-a-valid-date', stability: 1, difficulty: 5, elapsed_days: 0, scheduled_days: 1, reps: 1, lapses: 0, state: 2 },
            },
          },
        })
      ).ok
    ).toBe(false);
  });

  it('日期键与 ISO 周键按本地日期稳定计算', () => {
    const d = new Date(2026, 11, 14, 8, 30, 0);
    expect(getLocalDateKey(d)).toBe('2026-12-14');
    expect(getIsoWeekKey(d)).toMatch(/^2026-W\d{2}$/);
  });

  it('旧版 V1 JSON 备份样本（不含所有风格 A 新增字段）100% 无损通过 importStateJson', () => {
    const legacyV1Sample = JSON.stringify({
      schemaVersion: 1,
      updatedAt: '2026-12-10T18:30:00.000Z',
      settings: {
        largeText: true,
        soundEnabled: false,
        speechRate: 0.8,
        selectedMathPaper: 'V03',
        bioGeoDayMode: 'geo',
        rotateBlockMode: 'physics',
        dailyEntertainmentMins: 45,
        weeklyStarTarget: 4,
      },
      wallet: {
        coins: 85,
        goldStars: 3,
        lifetimeCoins: 240,
        lifetimeStars: 7,
      },
      weeklyShield: {
        weekKey: '2026-W50',
        remaining: 1,
      },
      fsrsCards: {
        'BIO-01': {
          questionId: 'BIO-01',
          subject: 'bio',
          wrongCount: 2,
          card: {
            due: '2026-12-15T08:00:00.000Z',
            stability: 2.5,
            difficulty: 5.2,
            elapsed_days: 1,
            scheduled_days: 3,
            reps: 2,
            lapses: 1,
            state: 2,
            last_review: '2026-12-12T08:00:00.000Z',
          },
        },
      },
      dailyRecords: {
        '2026-12-10': {
          dateKey: '2026-12-10',
          blockResults: {
            block1_biogeo: {
              blockId: 'block1_biogeo',
              dateKey: '2026-12-10',
              startedAt: '2026-12-10T09:00:00.000Z',
              completedAt: '2026-12-10T09:30:00.000Z',
              durationSec: 1800,
              totalQuestions: 10,
              firstTryCorrectCount: 8,
              firstTryWrongIds: ['BIO-01', 'BIO-02'],
              isT1ReviewBonus: false,
              blindGuessTriggered: false,
              cleared: true,
              coinsAwarded: 15,
            },
          },
          totalCoinsEarned: 15,
          goldStarAwarded: false,
          usedWeeklyShield: false,
          physicsCheckedIds: ['PHYS-01'],
          activeMinutes: 30,
        },
      },
      wishlist: [
        {
          id: 'wish-legacy-1',
          title: '老备份自定义心愿',
          costStars: 2,
          costCoins: 20,
          note: '保留验证',
        },
      ],
      redemptions: [
        {
          id: 'RDM-LEGACY-1',
          dateKey: '2026-12-09',
          rewardTitle: '已兑现历史心愿',
          costStars: 1,
          costCoins: 10,
        },
      ],
    });

    const parsed = importStateJson(legacyV1Sample, new Date('2026-12-14T09:00:00+08:00'));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    // 100% lossless preservation of legacy fields
    expect(parsed.state.schemaVersion).toBe(1);
    expect(parsed.state.wallet).toEqual({
      coins: 85,
      goldStars: 3,
      lifetimeCoins: 240,
      lifetimeStars: 7,
      gachaTokens: 1,
      lifetimeGachaTokens: 1,
    });
    expect(parsed.state.starCabin?.ownedItemIds).toEqual([...STARTER_CABIN_ITEM_IDS]);
    expect(parsed.state.settings.cabinUnlockAfterLevels).toBe(0);
    expect(parsed.state.settings.selectedMathPaper).toBe('V03');
    expect(parsed.state.settings.soundEnabled).toBe(false);
    expect(parsed.state.settings.dailyEntertainmentMins).toBe(45);
    expect(parsed.state.fsrsCards['BIO-01']?.wrongCount).toBe(2);
    expect(parsed.state.fsrsCards['BIO-01']?.card.due instanceof Date).toBe(true);
    expect(parsed.state.dailyRecords['2026-12-10']?.totalCoinsEarned).toBe(15);
    expect(parsed.state.dailyRecords['2026-12-10']?.physicsCheckedIds).toEqual(['PHYS-01']);
    expect(parsed.state.wishlist[0]?.title).toBe('老备份自定义心愿');
    expect(parsed.state.redemptions[0]?.id).toBe('RDM-LEGACY-1');

    // Clean defaults hydrated for all new Style A fields
    expect(parsed.state.settings.freeJumpUnlocked).toBe(false);
    expect(parsed.state.settings.dailyLevelTarget).toBe(6);
    expect(verifyParentPin(DEFAULT_PARENT_PIN, parsed.state.parentPinHash)).toBe(true);
    expect(parsed.state.levelProgress).toEqual({});
    expect(parsed.state.claimedChests).toEqual([]);
    expect(parsed.state.wishRequests).toEqual([]);
    expect(parsed.state.mathHelpIds).toEqual([]);
    expect(parsed.state.savedSession).toBeNull();
    expect(parsed.state.lastActiveSubject).toBe('bio');
    expect(parsed.state.dailyLevelsCleared).toEqual({});
  });

  it('旧版 V1 JSON 备份含 lastActiveSubject: "hist_phys" 时经 importStateJson 平滑迁移为 "history" 且钱包/FSRS/历史进度 0 丢失', () => {
    const legacyHistPhysBackup = JSON.stringify({
      schemaVersion: 1,
      updatedAt: '2026-12-12T18:00:00.000Z',
      lastActiveSubject: 'hist_phys',
      settings: {
        largeText: true,
        soundEnabled: true,
        speechRate: 0.85,
        selectedMathPaper: 'V02',
        bioGeoDayMode: 'bio',
        rotateBlockMode: 'history',
        dailyEntertainmentMins: 40,
        weeklyStarTarget: 4,
        freeJumpUnlocked: false,
        dailyLevelTarget: 6,
      },
      wallet: {
        coins: 120,
        goldStars: 4,
        lifetimeCoins: 360,
        lifetimeStars: 9,
      },
      weeklyShield: {
        weekKey: '2026-W50',
        remaining: 1,
      },
      fsrsCards: {
        'LS-HUNT-01': {
          questionId: 'LS-HUNT-01',
          subject: 'history',
          wrongCount: 1,
          card: {
            due: '2026-12-16T08:00:00.000Z',
            stability: 3.2,
            difficulty: 4.8,
            elapsed_days: 1,
            scheduled_days: 3,
            reps: 2,
            lapses: 1,
            state: 2,
            last_review: '2026-12-13T08:00:00.000Z',
          },
        },
        'BIO-01': {
          questionId: 'BIO-01',
          subject: 'bio',
          wrongCount: 0,
          card: {
            due: '2026-12-18T08:00:00.000Z',
            stability: 5.0,
            difficulty: 4.2,
            elapsed_days: 2,
            scheduled_days: 5,
            reps: 2,
            lapses: 0,
            state: 2,
            last_review: '2026-12-13T08:00:00.000Z',
          },
        },
      },
      levelProgress: {
        'bio-sw-k01': {
          levelId: 'bio-sw-k01',
          stars: 3,
          bestAccuracyPct: 100,
          completedCount: 1,
          lastPlayedAt: '2026-12-12T10:00:00.000Z',
        },
        'hp-hist-01': {
          levelId: 'hp-hist-01',
          stars: 2,
          bestAccuracyPct: 85,
          completedCount: 1,
          lastPlayedAt: '2026-12-12T11:00:00.000Z',
        },
      },
      dailyLevelsCleared: {
        '2026-12-12': ['bio-sw-k01', 'hp-hist-01'],
      },
      dailyRecords: {
        '2026-12-12': {
          dateKey: '2026-12-12',
          blockResults: {},
          totalCoinsEarned: 24,
          goldStarAwarded: false,
          usedWeeklyShield: false,
          physicsCheckedIds: ['WL-PHET-02'],
          activeMinutes: 25,
        },
      },
      wishlist: [
        {
          id: 'wish-hp-1',
          title: '保留心愿',
          costStars: 2,
          costCoins: 20,
          note: '迁移测试',
        },
      ],
      redemptions: [],
    });

    const parsed = importStateJson(legacyHistPhysBackup, new Date('2026-12-14T09:00:00+08:00'));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.state.lastActiveSubject).toBe('history');
    expect(parsed.state.wallet).toEqual({
      coins: 120,
      goldStars: 4,
      lifetimeCoins: 360,
      lifetimeStars: 9,
      gachaTokens: 1,
      lifetimeGachaTokens: 1,
    });
    expect(parsed.state.starCabin?.equipped.room).toBe('room-cream');
    expect(parsed.state.fsrsCards['LS-HUNT-01']?.wrongCount).toBe(1);
    expect(parsed.state.fsrsCards['LS-HUNT-01']?.card.due instanceof Date).toBe(true);
    expect(parsed.state.fsrsCards['BIO-01']?.card.reps).toBe(2);
    expect(parsed.state.levelProgress?.['bio-sw-k01']?.stars).toBe(3);
    expect(parsed.state.levelProgress?.['hp-hist-01']?.completedCount).toBe(1);
    expect(parsed.state.dailyLevelsCleared?.['2026-12-12']).toEqual(['bio-sw-k01', 'hp-hist-01']);
    expect(parsed.state.dailyRecords['2026-12-12']?.physicsCheckedIds).toEqual(['WL-PHET-02']);
    expect(parsed.state.wishlist[0]?.title).toBe('保留心愿');
  });
});

describe('[STYLE-A-QUEST] 微关星级、防刷币汇总、宝箱幂等、心愿审批、红标签与家长 PIN 哈希', () => {
  it('computeLevelStars 严格遵守完成保底 1 星 / ≥80% 无跳 2 星 / ≥95% 零线索零跳 3 星', () => {
    expect(computeLevelStars(0, 5, 3)).toBe(1);
    expect(computeLevelStars(25, 0, 0)).toBe(1);
    expect(computeLevelStars(79, 0, 0)).toBe(1);
    expect(computeLevelStars(95, 0, 1)).toBe(1);

    expect(computeLevelStars(80, 0, 0)).toBe(2);
    expect(computeLevelStars(94, 0, 0)).toBe(2);
    expect(computeLevelStars(100, 1, 0)).toBe(2);

    expect(computeLevelStars(95, 0, 0)).toBe(3);
    expect(computeLevelStars(100, 0, 0)).toBe(3);
  });

  it('applyLevelCompletion 首通发币、重玩防刷币 0 币、汇总写入 dailyRecords 并生成可验 4 位防改校验码', () => {
    const dateKey = '2026-12-14';
    const base = createInitialState(new Date('2026-12-14T09:00:00+08:00'));

    // First clear with 3 stars -> 8 + 4 = 12 coins
    const first = applyLevelCompletion(base, {
      levelId: 'bio-sw-k01',
      subject: 'bio',
      blockId: 'block1_biogeo',
      dateKey,
      startedAt: '2026-12-14T09:00:00Z',
      completedAt: '2026-12-14T09:05:00Z',
      durationSec: 300,
      totalQuestions: 4,
      firstTryCorrectCount: 4,
      firstTryWrongIds: [],
      usedHintsCount: 0,
      skippedCount: 0,
    });
    expect(first.isFirstClear).toBe(true);
    expect(first.starsEarned).toBe(3);
    expect(first.coinsAwarded).toBe(12);
    expect(first.dailyLevelsCount).toBe(1);
    expect(first.state.wallet.coins).toBe(12);
    expect(first.state.levelProgress?.['bio-sw-k01']?.stars).toBe(3);
    expect(first.state.levelProgress?.['bio-sw-k01']?.completedCount).toBe(1);
    expect(first.state.dailyLevelsCleared?.[dateKey]).toEqual(['bio-sw-k01']);

    const receipt1 = buildDailyReceipt(first.state, dateKey);
    expect(receipt1.totalCoinsEarned).toBe(12);
    expect(receipt1.clearedBlockCount).toBe(1);
    expect(receipt1.checksum).toMatch(/^[A-F0-9]{4}$/);
    expect(verifyReceiptChecksum(receipt1)).toBe(true);
    expect(verifyReceiptChecksum({ ...receipt1, totalCoinsEarned: 99 })).toBe(false);

    // Replay same level -> 0 coins (anti-farming), completedCount increments, best stars retained
    const replay = applyLevelCompletion(first.state, {
      levelId: 'bio-sw-k01',
      subject: 'bio',
      blockId: 'block1_biogeo',
      dateKey,
      startedAt: '2026-12-14T09:10:00Z',
      completedAt: '2026-12-14T09:14:00Z',
      durationSec: 240,
      totalQuestions: 4,
      firstTryCorrectCount: 2,
      firstTryWrongIds: ['BIO-21'],
      usedHintsCount: 1,
      skippedCount: 0,
    });
    expect(replay.isFirstClear).toBe(false);
    expect(replay.coinsAwarded).toBe(0);
    expect(replay.state.wallet.coins).toBe(12);
    expect(replay.state.levelProgress?.['bio-sw-k01']?.stars).toBe(3);
    expect(replay.state.levelProgress?.['bio-sw-k01']?.completedCount).toBe(2);
    expect(replay.state.dailyRecords[dateKey]?.blockResults.block1_biogeo?.firstTryWrongIds).toContain('BIO-21');

    // Revenge daily cap 1x: +6 coins (0 gacha tokens)
    const rev = applyLevelCompletion(replay.state, {
      levelId: 'revenge-bio-2026-12-14',
      subject: 'bio',
      blockId: 'block1_biogeo',
      dateKey,
      startedAt: '2026-12-14T09:20:00Z',
      completedAt: '2026-12-14T09:22:00Z',
      durationSec: 120,
      totalQuestions: 2,
      firstTryCorrectCount: 2,
      firstTryWrongIds: [],
      usedHintsCount: 0,
      skippedCount: 0,
      isRevenge: true,
    });
    expect(rev.coinsAwarded).toBe(6);
    expect(rev.gachaTokensAwarded).toBe(0);
    expect(rev.state.wallet.coins).toBe(18);
    expect(verifyReceiptChecksum(buildDailyReceipt(rev.state, dateKey))).toBe(true);
  });

  it('claimMilestoneChest 幂等防重领、夹紧 8–12 币且 0 扭蛋币并同步计入当日总币', () => {
    const dateKey = '2026-12-14';
    const base = createInitialState(new Date('2026-12-14T09:00:00+08:00'));

    const first = claimMilestoneChest(base, 'bio-st-1-chest-1', 15, dateKey);
    expect(first.ok).toBe(true);
    expect(first.coinsAwarded).toBe(12);
    expect(first.gachaTokensAwarded).toBe(0);
    expect(first.state.wallet.coins).toBe(12);
    expect(first.state.wallet.lifetimeCoins).toBe(12);
    expect(first.state.dailyRecords[dateKey]?.totalCoinsEarned).toBe(12);
    expect(first.state.claimedChests).toContain('bio-st-1-chest-1');

    const dup = claimMilestoneChest(first.state, 'bio-st-1-chest-1', 15, dateKey);
    expect(dup.ok).toBe(false);
    expect(dup.coinsAwarded).toBe(0);
    expect(dup.gachaTokensAwarded).toBe(0);
    expect(dup.state.wallet.coins).toBe(12);
    expect(dup.state.claimedChests).toEqual(['bio-st-1-chest-1']);
  });

  it('submitWishRequest / approveWishRequest / rejectWishRequest：孩子端申请 0 扣币，家长审批才扣币', () => {
    const dateKey = '2026-12-14';
    const base = createInitialState(new Date('2026-12-14T09:00:00+08:00'));
    const wish = base.wishlist[0]!; // costStars: 4, costCoins: 0

    // Insufficient stars -> rejected at submission
    expect(submitWishRequest(base, wish.id, dateKey).ok).toBe(false);

    // Fund wallet -> child submits request: 0 deduction, 0 redemptions, status pending
    const funded = {
      ...base,
      wallet: { coins: 50, goldStars: 5, lifetimeCoins: 50, lifetimeStars: 5 },
    };
    const submitted = submitWishRequest(funded, wish.id, dateKey);
    expect(submitted.ok).toBe(true);
    expect(submitted.state.wallet.goldStars).toBe(5);
    expect(submitted.state.wallet.coins).toBe(50);
    expect(submitted.state.redemptions.length).toBe(0);
    const req1 = submitted.state.wishRequests?.[0];
    expect(req1?.status).toBe('pending');

    // Duplicate pending request for same wish -> blocked
    expect(submitWishRequest(submitted.state, wish.id, dateKey).ok).toBe(false);

    // Parent rejects -> 0 deduction, status rejected, child may submit again
    const rejected = rejectWishRequest(submitted.state, req1!.id);
    expect(rejected.ok).toBe(true);
    expect(rejected.state.wallet.goldStars).toBe(5);
    expect(rejected.state.redemptions.length).toBe(0);
    expect(rejected.state.wishRequests?.find((r) => r.id === req1!.id)?.status).toBe('rejected');

    // Resubmit & parent approves -> deducts stars and records redemption
    const resubmitted = submitWishRequest(rejected.state, wish.id, dateKey);
    expect(resubmitted.ok).toBe(true);
    const req2 = resubmitted.state.wishRequests?.[0]!;
    const approved = approveWishRequest(resubmitted.state, req2.id, dateKey);
    expect(approved.ok).toBe(true);
    expect(approved.state.wallet.goldStars).toBe(5 - wish.costStars);
    expect(approved.state.redemptions.length).toBe(1);
    expect(approved.state.wishRequests?.find((r) => r.id === req2.id)?.status).toBe('approved');

    // Double approval -> blocked
    expect(approveWishRequest(approved.state, req2.id, dateKey).ok).toBe(false);
  });

  it('toggleMathHelpId 可幂等贴上与移出数学红标签', () => {
    const base = createInitialState(new Date('2026-12-14T09:00:00+08:00'));
    const s1 = toggleMathHelpId(base, 'MATH-V01-Q03');
    expect(s1.mathHelpIds).toEqual(['MATH-V01-Q03']);
    const s2 = toggleMathHelpId(s1, 'MATH-V01-Q07');
    expect(s2.mathHelpIds).toEqual(['MATH-V01-Q03', 'MATH-V01-Q07']);
    const s3 = toggleMathHelpId(s2, 'MATH-V01-Q03');
    expect(s3.mathHelpIds).toEqual(['MATH-V01-Q07']);
  });

  it('hashParentPin / verifyParentPin 默认支持 2026、支持自定义 4 位码且绝不存储明文', () => {
    const defaultHash = hashParentPin(DEFAULT_PARENT_PIN);
    expect(defaultHash).toMatch(/^fnv1a:[A-F0-9]{16}$/);
    expect(defaultHash).not.toContain('2026');

    // Undefined storedHash falls back to default '2026'
    expect(verifyParentPin('2026')).toBe(true);
    expect(verifyParentPin('2026', undefined)).toBe(true);
    expect(verifyParentPin('0000', undefined)).toBe(false);

    // Custom PIN
    const customHash = hashParentPin('8848');
    expect(customHash).not.toContain('8848');
    expect(verifyParentPin('8848', customHash)).toBe(true);
    expect(verifyParentPin('2026', customHash)).toBe(false);
    expect(verifyParentPin('8849', customHash)).toBe(false);
  });

  it('getRevengeQueue 在昨日错题今日复盘答对（due > now）后当日立即返回空队列', () => {
    const yesterday = new Date('2026-12-13T10:00:00+08:00');
    const today = new Date('2026-12-14T10:00:00+08:00');
    const yKey = getLocalDateKey(yesterday);

    const state = createInitialState(today);
    // Yesterday's record had BIO-12 as first-try wrong, and its FSRS card became due today
    state.dailyRecords[yKey] = {
      dateKey: yKey,
      blockResults: {
        block1_biogeo: {
          blockId: 'block1_biogeo',
          dateKey: yKey,
          startedAt: '2026-12-13T09:00:00Z',
          completedAt: '2026-12-13T09:10:00Z',
          durationSec: 600,
          totalQuestions: 4,
          firstTryCorrectCount: 3,
          firstTryWrongIds: ['BIO-12'],
          isT1ReviewBonus: false,
          blindGuessTriggered: false,
          cleared: true,
          coinsAwarded: 10,
        },
      },
      totalCoinsEarned: 10,
      goldStarAwarded: false,
      usedWeeklyShield: false,
      physicsCheckedIds: [],
      activeMinutes: 10,
    };
    state.fsrsCards['BIO-12'] = scheduleQuestionReview(undefined, 'BIO-12', 'bio', 'again', yesterday);

    // Before today's revenge review -> BIO-12 appears in queue
    const beforeQueue = getRevengeQueue(state, 'bio', today);
    expect(beforeQueue.map((q) => q.id)).toEqual(['BIO-12']);

    // After today's revenge review passes ('good' -> due pushed to future > today) -> immediately empty!
    const reviewedState = {
      ...state,
      fsrsCards: {
        ...state.fsrsCards,
        'BIO-12': scheduleQuestionReview(state.fsrsCards['BIO-12'], 'BIO-12', 'bio', 'good', today),
      },
    };
    expect(reviewedState.fsrsCards['BIO-12']!.card.due.getTime()).toBeGreaterThan(today.getTime());
    expect(getRevengeQueue(reviewedState, 'bio', today)).toEqual([]);
  });

  it('parentPinResetAt 字段经 exportStateJson -> importStateJson 完整保真，旧备份无此字段时保持 undefined', () => {
    const now = new Date('2026-12-14T10:00:00+08:00');
    const resetIso = '2026-12-14T09:15:30.000Z';
    const state = {
      ...createInitialState(now),
      parentPinResetAt: resetIso,
    };
    const raw = exportStateJson(state);
    const parsed = importStateJson(raw, now);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.parentPinResetAt).toBe(resetIso);
    }

    const cleanState = createInitialState(now);
    const parsedClean = importStateJson(exportStateJson(cleanState), now);
    expect(parsedClean.ok).toBe(true);
    if (parsedClean.ok) {
      expect(parsedClean.state.parentPinResetAt).toBeUndefined();
    }
  });
});

describe('[STAR-CABIN-GACHA] 互动星屋、白帽 0 重复扭蛋机、防刷币与家长防分心闸门', () => {
  it('buyCabinItem 严格隔离真懂金星、防重复购、余额不足不扣款；equipCabinItem 禁止卸空房间主题', () => {
    const base = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    base.wallet.coins = 50;
    base.wallet.goldStars = 3;

    // 1) Insufficient coins for pet-cat (105 coins in V4) -> fails without mutating wallet or goldStars
    const failBuy = buyCabinItem(base, 'pet-cat');
    expect(failBuy.ok).toBe(false);
    expect(failBuy.state.wallet.coins).toBe(50);
    expect(failBuy.state.wallet.goldStars).toBe(3);

    // 2) Affordable item: lamp-mushroom (36 coins in V4) -> succeeds, goldStars untouched, does not auto-equip
    const okBuy = buyCabinItem(base, 'lamp-mushroom');
    expect(okBuy.ok).toBe(true);
    expect(okBuy.item?.id).toBe('lamp-mushroom');
    expect(okBuy.state.wallet.coins).toBe(14);
    expect(okBuy.state.wallet.goldStars).toBe(3);
    expect(okBuy.state.starCabin?.ownedItemIds).toContain('lamp-mushroom');

    // 3) Duplicate purchase rejected
    const dupBuy = buyCabinItem(okBuy.state, 'lamp-mushroom');
    expect(dupBuy.ok).toBe(false);
    expect(dupBuy.state.wallet.coins).toBe(14);

    // 4) Equip unowned item rejected; mismatched slot rejected; unequipping 'room' rejected
    expect(equipCabinItem(okBuy.state, 'pet', 'pet-cat').ok).toBe(false);
    expect(equipCabinItem(okBuy.state, 'desk', 'lamp-mushroom').ok).toBe(false);
    expect(equipCabinItem(okBuy.state, 'room', null).ok).toBe(false);

    // 5) Equip owned lamp, toggle lamp off/on, then unequip lamp cleanly
    const eq = equipCabinItem(okBuy.state, 'lamp', 'lamp-mushroom');
    expect(eq.ok).toBe(true);
    expect(eq.state.starCabin?.equipped.lamp).toBe('lamp-mushroom');
    const lampOff = toggleCabinLamp(eq.state);
    expect(lampOff.starCabin?.lampOn).toBe(false);
    const lampOn = toggleCabinLamp(lampOff);
    expect(lampOn.starCabin?.lampOn).toBe(true);

    const uneq = equipCabinItem(lampOn, 'lamp', null);
    expect(uneq.ok).toBe(true);
    expect(uneq.state.starCabin?.equipped.lamp).toBeUndefined();
  });

  it('rollCabinGacha 100% 不抽重：连抽 350 次集齐全部可抽新品（排除 4 件初始与 6 件成就限定）且 0 重复，集齐后再抽拒绝且绝不扣扭蛋币', () => {
    let st = createInitialState(new Date('2026-12-15T09:00:00+08:00'));
    const gachaPool = CABIN_CATALOG.filter(
      (item) => item.acquireMode !== 'achievement' && item.acquireMode !== 'starter'
    );
    const achievementExclusiveIds = new Set(
      CABIN_CATALOG.filter((item) => item.acquireMode === 'achievement').map((item) => item.id)
    );
    const unlockableCount = gachaPool.length;
    expect(CABIN_CATALOG.length).toBe(360);
    expect(achievementExclusiveIds.size).toBe(6);
    expect(unlockableCount).toBe(350);

    // 0 tokens -> rejected
    st.wallet.gachaTokens = 0;
    expect(rollCabinGacha(st).ok).toBe(false);

    // Give 40 tokens so we can roll all 38 gacha unlockables + verify 39th roll preserves remaining 2 tokens
    st.wallet.gachaTokens = unlockableCount + 2;
    const wonIds = new Set<string>();

    for (let i = 0; i < unlockableCount; i++) {
      const res = rollCabinGacha(st, () => (i * 0.37) % 1);
      expect(res.ok, `Roll #${i + 1} should succeed`).toBe(true);
      expect(res.item).toBeDefined();
      expect(wonIds.has(res.item!.id), `Duplicate gacha drop: ${res.item!.id}`).toBe(false);
      expect(STARTER_CABIN_ITEM_IDS.includes(res.item!.id)).toBe(false);
      expect(achievementExclusiveIds.has(res.item!.id)).toBe(false);
      wonIds.add(res.item!.id);
      st = res.state;
    }

    expect(wonIds.size).toBe(unlockableCount);
    expect(st.starCabin?.ownedItemIds.length).toBe(STARTER_CABIN_ITEM_IDS.length + unlockableCount);
    expect(st.wallet.gachaTokens).toBe(2);

    // Pool exhausted -> MUST reject AND keep gachaTokens === 2 untouched!
    const afterFull = rollCabinGacha(st);
    expect(afterFull.ok).toBe(false);
    expect(afterFull.state.wallet.gachaTokens).toBe(2);
  });

  it('扭蛋币防刷闭环（Boss首通/复仇首通/宝箱/每日金星各+1，重玩全为0）+ 家长防分心闸门(0/3/6) + JSON 往返保真', () => {
    const now = new Date('2026-12-15T09:00:00+08:00');
    const dateKey = '2026-12-15';
    const base = createInitialState(now);
    expect(base.wallet.gachaTokens).toBe(1); // Welcome token

    // Boss first clear -> +1 gachaToken; replay -> 0 coins & 0 gachaTokens
    const bossFirst = applyLevelCompletion(base, {
      levelId: 'bio-st-1-boss',
      subject: 'bio',
      blockId: 'block1_biogeo',
      dateKey,
      startedAt: '2026-12-15T09:00:00Z',
      completedAt: '2026-12-15T09:04:00Z',
      durationSec: 240,
      totalQuestions: 5,
      firstTryCorrectCount: 5,
      firstTryWrongIds: [],
      usedHintsCount: 0,
      skippedCount: 0,
      isBoss: true,
    });
    expect(bossFirst.gachaTokensAwarded).toBe(1);
    expect(bossFirst.state.wallet.gachaTokens).toBe(2);

    const bossReplay = applyLevelCompletion(bossFirst.state, {
      levelId: 'bio-st-1-boss',
      subject: 'bio',
      blockId: 'block1_biogeo',
      dateKey,
      startedAt: '2026-12-15T09:05:00Z',
      completedAt: '2026-12-15T09:07:00Z',
      durationSec: 120,
      totalQuestions: 5,
      firstTryCorrectCount: 5,
      firstTryWrongIds: [],
      usedHintsCount: 0,
      skippedCount: 0,
      isBoss: true,
    });
    expect(bossReplay.coinsAwarded).toBe(0);
    expect(bossReplay.gachaTokensAwarded).toBe(0);
    expect(bossReplay.state.wallet.gachaTokens).toBe(2);

    // Revenge first clear -> +6 coins & 0 gachaTokens (V4 tightened gacha economy)
    const revFirst = applyLevelCompletion(bossReplay.state, {
      levelId: 'revenge-bio-2026-12-15',
      subject: 'bio',
      blockId: 'block6_review',
      dateKey,
      startedAt: '2026-12-15T09:10:00Z',
      completedAt: '2026-12-15T09:12:00Z',
      durationSec: 120,
      totalQuestions: 2,
      firstTryCorrectCount: 2,
      firstTryWrongIds: [],
      usedHintsCount: 0,
      skippedCount: 0,
      isRevenge: true,
    });
    expect(revFirst.coinsAwarded).toBe(6);
    expect(revFirst.gachaTokensAwarded).toBe(0);
    expect(revFirst.state.wallet.gachaTokens).toBe(2);

    // Milestone chest claim -> 8-12 coins & 0 gachaTokens, second claim -> 0
    const chest1 = claimMilestoneChest(revFirst.state, 'chest-bio-1', 15, dateKey);
    expect(chest1.ok).toBe(true);
    expect(chest1.coinsAwarded).toBe(12);
    expect(chest1.gachaTokensAwarded).toBe(0);
    expect(chest1.state.wallet.gachaTokens).toBe(2);
    const chestDup = claimMilestoneChest(chest1.state, 'chest-bio-1', 15, dateKey);
    expect(chestDup.ok).toBe(false);
    expect(chestDup.gachaTokensAwarded).toBe(0);

    // Parent anti-distraction gate: 0 (open), 3 (needs 2 more since only 1 real Boss level cleared today; revenge does not count)
    const gateState = {
      ...chest1.state,
      settings: { ...chest1.state.settings, cabinUnlockAfterLevels: 3 as const },
    };
    expect(isCabinDecorUnlocked(chest1.state, dateKey)).toEqual({
      unlocked: true,
      remainingLevels: 0,
      required: 0,
    });
    expect(isCabinDecorUnlocked(gateState, dateKey)).toEqual({
      unlocked: false,
      remainingLevels: 2,
      required: 3,
    });

    // Export -> Import lossless fidelity for starCabin + gachaTokens + cabinUnlockAfterLevels
    const roundTrip = importStateJson(exportStateJson(gateState), now);
    expect(roundTrip.ok).toBe(true);
    if (roundTrip.ok) {
      expect(roundTrip.state.wallet.gachaTokens).toBe(2);
      expect(roundTrip.state.settings.cabinUnlockAfterLevels).toBe(3);
      expect(roundTrip.state.starCabin).toEqual(gateState.starCabin);
    }

    // Malformed starCabin backup: mismatched room slot, unowned room, empty equipped, negative gachaTokens
    const malformedCases = [
      { room: 'desk-oak', pet: 'pet-cat' },
      { room: 'room-starry' },
      {},
    ];
    for (const badEquipped of malformedCases) {
      const malformed = JSON.stringify({
        ...gateState,
        wallet: { ...gateState.wallet, gachaTokens: -5, lifetimeGachaTokens: -2 },
        starCabin: {
          ownedItemIds: ['room-cream', 'unknown-item'],
          equipped: badEquipped,
          lampOn: 'invalid',
          mascotName: '   ',
        },
      });
      const res = importStateJson(malformed, now);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.state.starCabin?.equipped.room).toBe('room-cream');
        expect(res.state.starCabin?.equipped.pet).toBeUndefined();
        expect(res.state.wallet.gachaTokens).toBe(0);
      }
    }
  });
});

describe('[BATCH-QUIZ] 整套先答完再统一交卷核对（8 类题型判分 + 草稿断点序列化）', () => {
  it('覆盖全题型草稿完整性判断、统一批量判分、数学红标签跳过计数与古诗自查错字判定', () => {
    const mcQ: ChoiceQuestion = {
      id: 'BATCH-MC-1',
      subject: 'bio',
      blockId: 'block1_biogeo',
      kind: 'mc',
      chapter: '测试',
      tag: '单选',
      prompt: '原题干测试单选',
      options: ['错A', '对B', '错C', '错D'],
      answer: 'B',
    };
    const fillQ: FillQuestion = {
      id: 'BATCH-FILL-1',
      subject: 'geo',
      blockId: 'block1_biogeo',
      kind: 'fill',
      chapter: '测试',
      tag: '填空',
      prompt: '原题干测试填空',
      accepted: ['秦岭—淮河', '秦岭淮河'],
      displayAnswer: '秦岭—淮河',
    };
    const mathQ = MATH_V1_V10_OBJECTIVES[0]!;
    const occQ = BIO8A_OCCLUSIONS[0]!;
    const engQ = ENGLISH_220_WORDS[0]!;
    const histQ = HISTORY8A_HUNTS[0]!;
    const poetryQ = CHINESE8A_POETRY_CARDS[0]!;

    const allQs = [mcQ, fillQ, mathQ, occQ, engQ, histQ, poetryQ];
    expect(countAnsweredDrafts(allQs, {})).toBe(0);
    expect(getFirstUnansweredIndex(allQs, {})).toBe(0);

    const occDraft: Record<number, string> = {};
    for (const h of occQ.hotspots) occDraft[h.num] = h.displayAnswer;

    const drafts = {
      [mcQ.id]: { selectedOpts: ['B'] },
      [fillQ.id]: { textVal: '错误答案' },
      [mathQ.id]: { mathPinned: true },
      [occQ.id]: { occAnswers: occDraft },
      [engQ.id]: { textVal: engQ.word },
      [histQ.id]: { histChoiceIdx: 0, histElapsedSec: 18 },
      [poetryQ.id]: { poetryReady: true, poetryWrongChars: ['雁'] },
    };

    expect(isDraftAnswered(mathQ, drafts[mathQ.id])).toBe(true);
    expect(countAnsweredDrafts(allQs, drafts)).toBe(allQs.length);
    expect(getFirstUnansweredIndex(allQs, drafts)).toBe(-1);

    const summary = gradeBatchSubmission(allQs, drafts);
    expect(summary.totalCount).toBe(7);
    expect(summary.items[0]?.passed).toBe(true);
    expect(summary.items[1]?.passed).toBe(false);
    expect(summary.items[2]?.passed).toBe(false);
    expect(summary.items[2]?.skipped).toBe(true);
    expect(summary.items[2]?.mathPinned).toBe(true);
    expect(summary.items[3]?.passed).toBe(true);
    expect(summary.items[4]?.passed).toBe(true);
    expect(summary.items[6]?.passed).toBe(false);
    expect(summary.items[6]?.poetryWrongChars).toEqual(['雁']);
    expect(summary.skippedCount).toBe(1);
  });

  it('SavedQuestSession.draftAnswers 经 exportStateJson -> importStateJson 无损往返且兼容旧备份无此字段', () => {
    const now = new Date('2026-12-15T10:00:00+08:00');
    const st = createInitialState(now);
    st.savedSession = {
      levelId: 'bio-sw-k01',
      phase: 'challenge',
      stepIndex: 2,
      answersSoFar: {},
      wrongIds: [],
      draftAnswers: {
        'BIO-01': { selectedOpts: ['A'] },
        'BIO-OCC-EYE': { occAnswers: { 1: '晶状体', 2: '视网膜' } },
      },
      startedAt: '2026-12-15T09:50:00Z',
      savedAt: '2026-12-15T09:55:00Z',
    };

    const parsed = importStateJson(exportStateJson(st), now);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.savedSession?.draftAnswers?.['BIO-01']?.selectedOpts).toEqual(['A']);
      expect(parsed.state.savedSession?.draftAnswers?.['BIO-OCC-EYE']?.occAnswers).toEqual({
        1: '晶状体',
        2: '视网膜',
      });
    }
  });
});
