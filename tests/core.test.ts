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
  computeBlockCoins,
  buildDailyReceipt,
  verifyReceiptChecksum,
  redeemReward,
  applyBlockCompletion,
} from '../src/core/rewardEngine';
import {
  createInitialState,
  exportStateJson,
  importStateJson,
  getLocalDateKey,
  getIsoWeekKey,
} from '../src/core/storage';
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
  it('连续 3 题耗时 <2000ms 或首作率 <50% 触发盲猜熔断且 0 币', () => {
    expect(detectBlindGuess([1200, 1500, 1800, 5000], 4, 4)).toBe(true);
    expect(detectBlindGuess([4000, 4500, 5000, 4200], 1, 4)).toBe(true);
    expect(detectBlindGuess([4000, 1200, 5000, 4200], 3, 4)).toBe(false);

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
});
