import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { PaperDollRenderer } from '../src/components/cabin/PaperDollRenderer';
import { WardrobeModal } from '../src/components/cabin/WardrobeModal';
import {
  DEFAULT_DOLL_OUTFITS,
  DOLL_CHARACTERS,
  DOLL_WARDROBE_CATALOG,
  equipDollLayer,
} from '../src/core/dollRig';
import {
  GACHA_COIN_COST,
  REVENGE_DAILY_COINS,
  STAR_COIN_REWARDS,
  applyLevelCompletion,
  buyCabinItem,
  claimMilestoneChest,
  equipCabinItem,
  rollCabinGacha,
} from '../src/core/rewardEngine';
import {
  DRAFT_SESSION_STORAGE_KEY,
  STORAGE_KEY,
  createInitialState,
  exportStateJson,
  getLocalDateKey,
  importStateJson,
  saveState,
} from '../src/core/storage';
import {
  DAILY_STARTER_PLAY_SEC,
  DEFAULT_PLAY_TIME_RATIO,
  consumePlaySeconds,
  ensureTodayTimeBank,
  formatCountdownMmSs,
  getSecondsToNextPlayMinute,
  grantBonusPlayMinutes,
  normalizePlayTimeRatio,
  recordActiveStudySeconds,
} from '../src/core/timeBank';
import { ACHIEVEMENT_DEFS } from '../src/data/achievements';
import {
  CABIN_CATALOG,
  DEFAULT_STAR_CABIN,
  MIGA_ROOMS_META,
  MIGA_WORLD_HEIGHT,
  MIGA_WORLD_WIDTH,
} from '../src/data/cabinCatalog';
import { ALL_STATIONS } from '../src/data/levelMap';
import type { DollOutfitState } from '../src/core/types';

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

describe('[V4-ECONOMY-TIMEBANK] V4 经济闭环、5:1 时间银行、3D 黏土人偶永久锁与数学第 13–18 章首站硬合同', () => {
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

  it('1. 星级发币全矩阵（首通 6/8/12、升星仅补差额 1→2:+2 / 2→3:+4 / 1→3:+6、同星低星重玩=0、复仇每日限 1 次 +6 币 0 蛋）', () => {
    expect(STAR_COIN_REWARDS).toEqual({ 0: 0, 1: 6, 2: 8, 3: 12 });
    expect(REVENGE_DAILY_COINS).toBe(6);

    const dateKey = '2026-12-16';
    const nextDateKey = '2026-12-17';
    const base = createInitialState(new Date('2026-12-16T09:00:00+08:00'));

    const runLevel = (
      state: typeof base,
      levelId: string,
      targetStars: 1 | 2 | 3,
      opts?: { isRevenge?: boolean; dateKey?: string }
    ) => {
      const dk = opts?.dateKey ?? dateKey;
      const firstTryCorrectCount = targetStars === 3 ? 10 : targetStars === 2 ? 8 : 5;
      return applyLevelCompletion(state, {
        levelId,
        subject: 'bio',
        blockId: 'block1_biogeo',
        dateKey: dk,
        startedAt: `${dk}T09:00:00Z`,
        completedAt: `${dk}T09:05:00Z`,
        durationSec: 300,
        totalQuestions: 10,
        firstTryCorrectCount,
        firstTryWrongIds: firstTryCorrectCount < 10 ? ['BIO-01'] : [],
        usedHintsCount: 0,
        skippedCount: targetStars === 1 ? 1 : 0,
        isRevenge: opts?.isRevenge,
      });
    };

    // First-clear 1★ = 6, 2★ = 8, 3★ = 12
    const c1 = runLevel(base, 'bio-sw-k01', 1);
    expect(c1.starsEarned).toBe(1);
    expect(c1.coinsAwarded).toBe(6);
    expect(c1.gachaTokensAwarded).toBe(0);

    const c2 = runLevel(base, 'bio-sw-k02', 2);
    expect(c2.starsEarned).toBe(2);
    expect(c2.coinsAwarded).toBe(8);

    const c3 = runLevel(base, 'bio-sw-k03', 3);
    expect(c3.starsEarned).toBe(3);
    expect(c3.coinsAwarded).toBe(12);

    // Upgrade delta: 1★ -> 2★ (+2), 2★ -> 3★ (+4)
    const up1to2 = runLevel(c1.state, 'bio-sw-k01', 2);
    expect(up1to2.starsEarned).toBe(2);
    expect(up1to2.coinsAwarded).toBe(2);
    expect(up1to2.state.wallet.coins).toBe(8);

    const up2to3 = runLevel(up1to2.state, 'bio-sw-k01', 3);
    expect(up2to3.starsEarned).toBe(3);
    expect(up2to3.coinsAwarded).toBe(4);
    expect(up2to3.state.wallet.coins).toBe(12);

    // Direct jump 1★ -> 3★ (+6)
    const up1to3 = runLevel(c1.state, 'bio-sw-k01', 3);
    expect(up1to3.starsEarned).toBe(3);
    expect(up1to3.coinsAwarded).toBe(6);
    expect(up1to3.state.wallet.coins).toBe(12);

    // Same-star & lower-star replays -> strictly 0 coins (anti-farming)
    expect(runLevel(c1.state, 'bio-sw-k01', 1).coinsAwarded).toBe(0);
    expect(runLevel(c2.state, 'bio-sw-k02', 2).coinsAwarded).toBe(0);
    expect(runLevel(c2.state, 'bio-sw-k02', 1).coinsAwarded).toBe(0);
    expect(runLevel(c3.state, 'bio-sw-k03', 3).coinsAwarded).toBe(0);
    expect(runLevel(c3.state, 'bio-sw-k03', 2).coinsAwarded).toBe(0);
    expect(runLevel(c3.state, 'bio-sw-k03', 1).coinsAwarded).toBe(0);

    // Revenge: capped at 1 rewarded run per day (+6 coins, 0 gacha tokens, 0 gold stars);
    // cross-subject revenge across 6 subjects on the same day CANNOT farm dailyLevelsCleared or levelProgress!
    const lowTargetBase: typeof base = {
      ...base,
      settings: { ...base.settings, dailyLevelTarget: 3 },
    };
    const revSubjects = ['bio', 'geo', 'math', 'phys', 'hist', 'chn'] as const;
    let revCur: typeof base = lowTargetBase;
    for (let idx = 0; idx < revSubjects.length; idx += 1) {
      const subj = revSubjects[idx]!;
      const res = runLevel(revCur, `revenge-${subj}-${dateKey}`, 3, { isRevenge: true });
      expect(res.coinsAwarded).toBe(idx === 0 ? 6 : 0);
      expect(res.gachaTokensAwarded).toBe(0);
      revCur = res.state;
    }
    expect(revCur.wallet.coins).toBe(6);
    expect(revCur.wallet.goldStars).toBe(0);
    expect(revCur.wallet.gachaTokens).toBe(base.wallet.gachaTokens);
    expect(revCur.dailyLevelsCleared?.[dateKey] ?? []).toEqual([]);
    expect(Object.keys(revCur.levelProgress ?? {}).filter((k) => k.startsWith('revenge-'))).toEqual([]);

    const revNextDay = runLevel(revCur, `revenge-bio-${nextDateKey}`, 3, {
      isRevenge: true,
      dateKey: nextDateKey,
    });
    expect(revNextDay.coinsAwarded).toBe(6);
    expect(revNextDay.gachaTokensAwarded).toBe(0);
    expect(revNextDay.state.wallet.coins).toBe(12);
  });

  it('2. 宝箱 8–12 币 0 蛋 + 扭蛋优先扣扭蛋币，0 扭蛋币时直扣 100 币成功抽卡', () => {
    expect(GACHA_COIN_COST).toBe(100);
    const dateKey = '2026-12-16';
    const base = createInitialState(new Date('2026-12-16T09:00:00+08:00'));

    // Chest clamping [8, 12] & strictly 0 gacha tokens
    const chLow = claimMilestoneChest(base, 'chest-low', 3, dateKey);
    expect(chLow.ok).toBe(true);
    expect(chLow.coinsAwarded).toBe(8);
    expect(chLow.gachaTokensAwarded).toBe(0);

    const chMid = claimMilestoneChest(chLow.state, 'chest-mid', 10, dateKey);
    expect(chMid.ok).toBe(true);
    expect(chMid.coinsAwarded).toBe(10);
    expect(chMid.gachaTokensAwarded).toBe(0);

    const chHigh = claimMilestoneChest(chMid.state, 'chest-high', 30, dateKey);
    expect(chHigh.ok).toBe(true);
    expect(chHigh.coinsAwarded).toBe(12);
    expect(chHigh.gachaTokensAwarded).toBe(0);
    expect(chHigh.state.wallet.gachaTokens).toBe(base.wallet.gachaTokens);

    // Gacha priority: with 1 gachaToken + 180 coins -> consumes 1 token, 0 coins deducted
    const funded = {
      ...base,
      wallet: { ...base.wallet, gachaTokens: 1, coins: 180 },
    };
    const tokenRoll = rollCabinGacha(funded, () => 0.1);
    expect(tokenRoll.ok).toBe(true);
    expect(tokenRoll.paidWithCoins).toBeUndefined();
    expect(tokenRoll.state.wallet.gachaTokens).toBe(0);
    expect(tokenRoll.state.wallet.coins).toBe(180);

    // Next roll with 0 tokens + 180 coins -> deducts exactly 100 coins and succeeds
    const coinRoll = rollCabinGacha(tokenRoll.state, () => 0.2);
    expect(coinRoll.ok).toBe(true);
    expect(coinRoll.paidWithCoins).toBe(100);
    expect(coinRoll.state.wallet.gachaTokens).toBe(0);
    expect(coinRoll.state.wallet.coins).toBe(80);
    expect(coinRoll.item?.id).not.toBe(tokenRoll.item?.id);

    // Next roll with 0 tokens + 80 coins (< 100) -> rejected with 0 deduction
    const insufficient = rollCabinGacha(coinRoll.state, () => 0.3);
    expect(insufficient.ok).toBe(false);
    expect(insufficient.state.wallet.coins).toBe(80);
    expect(insufficient.state.wallet.gachaTokens).toBe(0);
  });

  it('3. 600 件商品全部满足 3★(30–45) / 4★(65–110) / 5★(150–260) 且 starter/achievement=0、总价 56,042 币、24 成就 10/20/35/60 币', () => {
    expect(CABIN_CATALOG.length).toBe(360);
    expect(DOLL_WARDROBE_CATALOG.length).toBe(240);
    const all600 = [...CABIN_CATALOG, ...DOLL_WARDROBE_CATALOG];
    expect(all600.length).toBe(600);

    let totalPrice = 0;
    for (const item of all600) {
      totalPrice += item.priceCoins;
      if (item.acquireMode === 'starter' || item.acquireMode === 'achievement') {
        expect(item.priceCoins, `${item.id} (${item.acquireMode}) must cost 0`).toBe(0);
        continue;
      }
      const tier = item.starTier;
      if (tier === 3) {
        expect(item.priceCoins, `3★ ${item.id} price ${item.priceCoins} out of [30, 45]`).toBeGreaterThanOrEqual(30);
        expect(item.priceCoins, `3★ ${item.id} price ${item.priceCoins} out of [30, 45]`).toBeLessThanOrEqual(45);
      } else if (tier === 4) {
        expect(item.priceCoins, `4★ ${item.id} price ${item.priceCoins} out of [65, 110]`).toBeGreaterThanOrEqual(65);
        expect(item.priceCoins, `4★ ${item.id} price ${item.priceCoins} out of [65, 110]`).toBeLessThanOrEqual(110);
      } else {
        expect(tier, `${item.id} unexpected starTier`).toBe(5);
        expect(item.priceCoins, `5★ ${item.id} price ${item.priceCoins} out of [150, 260]`).toBeGreaterThanOrEqual(150);
        expect(item.priceCoins, `5★ ${item.id} price ${item.priceCoins} out of [150, 260]`).toBeLessThanOrEqual(260);
      }
    }
    expect(totalPrice).toBe(56042);

    // 24 achievements strictly follow Tier 1=10 / Tier 2=20 / Tier 3=35 / Tier 4=60 coins
    expect(ACHIEVEMENT_DEFS.length).toBe(24);
    const expectedTierCoins: Record<1 | 2 | 3 | 4, number> = { 1: 10, 2: 20, 3: 35, 4: 60 };
    const expectedTierTokens: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 1, 4: 1 };
    for (const ach of ACHIEVEMENT_DEFS) {
      expect(ach.rewardCoins, `${ach.id} tier ${ach.tier} coins`).toBe(expectedTierCoins[ach.tier]);
      expect(ach.rewardGachaTokens, `${ach.id} tier ${ach.tier} gachaTokens`).toBe(expectedTierTokens[ach.tier]);
    }
  });

  it('4. timeBank.ts 5:1 学满 5 分钟 +1 分钟、归零硬锁、跨日重置 120s、家长加时 +5 分钟与 UI 锁屏遮罩', async () => {
    expect(DEFAULT_PLAY_TIME_RATIO).toBe(5);
    expect(DAILY_STARTER_PLAY_SEC).toBe(120);
    expect(normalizePlayTimeRatio(5)).toBe(5);
    expect(normalizePlayTimeRatio(999)).toBe(5);
    expect(formatCountdownMmSs(120)).toBe('02:00');
    expect(formatCountdownMmSs(0)).toBe('00:00');

    const day1 = '2026-12-16';
    const day2 = '2026-12-17';

    // Fresh day grants 120s starter play allowance
    let bank = ensureTodayTimeBank(undefined, day1);
    expect(bank.remainingPlaySec).toBe(120);
    expect(bank.studyCarrySec).toBe(0);
    expect(getSecondsToNextPlayMinute(bank, 5, day1)).toBe(300);

    // Study 4 minutes (240s) -> carry=240s, no minute credited yet
    bank = recordActiveStudySeconds(bank, 240, 5, day1);
    expect(bank.studyCarrySec).toBe(240);
    expect(bank.remainingPlaySec).toBe(120);
    expect(getSecondsToNextPlayMinute(bank, 5, day1)).toBe(60);

    // Study 1 more minute (60s -> 300s total) -> +60s play time, carry=0
    bank = recordActiveStudySeconds(bank, 60, 5, day1);
    expect(bank.studyCarrySec).toBe(0);
    expect(bank.remainingPlaySec).toBe(180);
    expect(bank.totalEarnedSecToday).toBe(60);

    // Consume 250s (> 180s) -> clamps cleanly at 0 (hard lock state)
    bank = consumePlaySeconds(bank, 250, 5, day1);
    expect(bank.remainingPlaySec).toBe(0);
    expect(bank.totalSpentSecToday).toBe(180);

    // Parent bonus +5 minutes -> +300s
    const bonused = grantBonusPlayMinutes(bank, 5, day1);
    expect(bonused.remainingPlaySec).toBe(300);
    expect(bonused.totalEarnedSecToday).toBe(360);

    // Unlimited ratio=0 never deducts
    const unlimited = consumePlaySeconds(bonused, 120, 0, day1);
    expect(unlimited.remainingPlaySec).toBe(300);

    // Cross-day rollover resets cleanly to 120s starter allowance
    const nextDayBank = ensureTodayTimeBank(bank, day2);
    expect(nextDayBank.dateKey).toBe(day2);
    expect(nextDayBank.remainingPlaySec).toBe(120);
    expect(nextDayBank.studyCarrySec).toBe(0);
    expect(nextDayBank.totalEarnedSecToday).toBe(0);
    expect(nextDayBank.totalSpentSecToday).toBe(0);

    // Storage round-trip preserves playTimeBank & playTimeEarnRatio
    const now = new Date('2026-12-16T10:00:00+08:00');
    const st = createInitialState(now);
    st.settings.playTimeEarnRatio = 5;
    st.playTimeBank = {
      dateKey: getLocalDateKey(now),
      studyCarrySec: 120,
      remainingPlaySec: 0,
      totalEarnedSecToday: 60,
      totalSpentSecToday: 180,
    };
    const parsed = importStateJson(exportStateJson(st), now);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.playTimeBank?.remainingPlaySec).toBe(0);
      expect(parsed.state.settings.playTimeEarnRatio).toBe(5);
    }

    // Live UI verification: when remainingPlaySec === 0, switching to StarHouse shows hard-lock overlay
    const todayKey = getLocalDateKey();
    const lockedUiState = createInitialState();
    lockedUiState.settings.playTimeEarnRatio = 5;
    lockedUiState.playTimeBank = {
      dateKey: todayKey,
      studyCarrySec: 0,
      remainingPlaySec: 0,
      totalEarnedSecToday: 0,
      totalSpentSecToday: 120,
    };
    saveState(lockedUiState);

    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    const lockOverlay = await waitForEl(container, '[data-testid="time-bank-lock-overlay"]');
    expect(lockOverlay).not.toBeNull();
    expect(lockOverlay!.textContent).toContain('00:00');
    expect(container.querySelector('[data-testid="nav-tab-stars"]')?.textContent).toContain('四层星屋');
    expect(container.querySelector('[data-testid="time-bank-remaining"]')?.textContent).toBe('00:00');
    const bonusBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-time-bank-parent-bonus"]');
    expect(bonusBtn).not.toBeNull();

    // Clicking Parent +5m bonus from hard-lock hides "忘记密码？" AND never leaks default PIN '2026'
    act(() => {
      bonusBtn!.click();
    });
    const gateModal = await waitForEl(container, '[data-testid="parent-gate-modal"]');
    expect(gateModal).not.toBeNull();
    expect(gateModal!.querySelector('[data-testid="btn-forgot-pin"]')).toBeNull();
    expect(gateModal!.textContent).not.toContain('2026');
    expect(gateModal!.textContent).not.toContain('重置密码');

    act(() => {
      root.unmount();
    });
  });

  it('5. PaperDollRenderer 4 位角色全部永久 data-clay-base="true" 不跌回扁平 SVG + WardrobeModal 显示 240 件原创 3D 单品', () => {
    expect(DOLL_CHARACTERS.length).toBe(4);
    const root = createRoot(container);

    const dressItems = DOLL_WARDROBE_CATALOG.filter((i) => i.slot === 'dress');
    const starryDress = dressItems.find((i) => i.theme === 'starry') ?? dressItems[0]!;
    const creamDress = dressItems.find((i) => i.theme === 'cream') ?? dressItems[0]!;
    const sweetcoolDress = dressItems.find((i) => i.theme === 'sweetcool') ?? dressItems[0]!;

    for (const char of DOLL_CHARACTERS) {
      let outfit: DollOutfitState = {
        ...DEFAULT_DOLL_OUTFITS[char.id]!,
        equippedLayers: { ...DEFAULT_DOLL_OUTFITS[char.id]!.equippedLayers },
      };

      // Equip headwear, eyewear, neck, back_wing, hand, and (for chibi_girl) dress variants
      outfit = equipDollLayer(outfit, 'dw-head-devil-hood', 'headwear');
      outfit = equipDollLayer(outfit, 'dw-eye-heart-shades', 'eyewear');
      outfit = equipDollLayer(outfit, 'dw-neck-lace-choker', 'neck');
      outfit = equipDollLayer(outfit, 'dw-back-bat-wings', 'back_wing');
      outfit = equipDollLayer(outfit, 'dw-hand-star-wand', 'hand');

      const dressCandidates =
        char.bodyType === 'chibi_girl' ? [starryDress, creamDress, sweetcoolDress] : [null];

      for (const dress of dressCandidates) {
        const testOutfit = dress ? equipDollLayer(outfit, dress.id, 'dress') : outfit;
        act(() => {
          root.render(React.createElement(PaperDollRenderer, { dollId: char.id, outfit: testOutfit }));
        });
        const svg = container.querySelector('[data-testid="paper-doll-renderer"]');
        expect(svg, `Missing renderer for ${char.id}`).not.toBeNull();
        expect(svg!.getAttribute('data-clay-base')).toBe('true');
        expect(svg!.getAttribute('data-clay-asset')).toMatch(/^\.\/art\/dolls\/doll-.*\.webp$/);
        const clayBaseImg = svg!.querySelector('image[data-layer="clay_figurine_base"]');
        expect(clayBaseImg, `Missing 3D clay base <image> for ${char.id}`).not.toBeNull();
        expect(clayBaseImg!.getAttribute('href')).toMatch(/^\.\/art\/dolls\/doll-.*\.webp$/);
        // Must also overlay 3D transparent WebP accessories (not flat fallback)
        const accImages = svg!.querySelectorAll('image[href*="./art/dolls/acc3d-"]');
        expect(accImages.length, `Expected 3D accessory overlays for ${char.id}`).toBeGreaterThanOrEqual(4);
      }
    }

    // WardrobeModal dynamically displays 240 original 3D items
    act(() => {
      root.render(
        React.createElement(WardrobeModal, {
          coins: 200,
          ownedItemIds: ['room-cream'],
          activeDollId: 'berry',
          onSelectDoll: vi.fn(),
          onChangeOutfit: vi.fn(),
          onClose: vi.fn(),
        })
      );
    });
    const wm = container.querySelector('[data-testid="wardrobe-modal"]');
    expect(wm).not.toBeNull();
    expect(wm!.textContent).toContain('240 件原创 3D 单品');
    expect(container.querySelector('[data-testid="wardrobe-collection-count"]')?.textContent).toContain('/240');

    act(() => {
      root.unmount();
    });
  });

  it('6. 数学地图第 1–6 站为第 13–18 章《查漏补缺精讲》45 节微关 + 4 层 8 房 3000×2020 布局 + 点击物品绝不清空 zIndex 消失 + 12 槽位全部有视觉渲染', async () => {
    // 4-floor 8-room grand mansion layout dimensions
    expect(MIGA_WORLD_WIDTH).toBe(3000);
    expect(MIGA_WORLD_HEIGHT).toBe(2020);
    expect(MIGA_ROOMS_META.length).toBe(8);
    expect(MIGA_ROOMS_META.map((r) => r.id)).toEqual([
      'room-observatory',
      'room-bakery',
      'room-bedroom',
      'room-closet',
      'room-study',
      'room-studio',
      'room-living',
      'room-garden',
    ]);

    // Verify all 12 wardrobe layers stay active: 5 garment/hair slots integrate cleanly into the 3D clay base (zero flat 2D SVG patches), while star_bandage keeps its glossy cheek sticker
    const dollRoot = createRoot(container);
    let berryOutfit: DollOutfitState = {
      ...DEFAULT_DOLL_OUTFITS['berry']!,
      equippedLayers: { ...DEFAULT_DOLL_OUTFITS['berry']!.equippedLayers },
    };
    const topItem = DOLL_WARDROBE_CATALOG.find((i) => i.slot === 'top')!;
    const bottomItem = DOLL_WARDROBE_CATALOG.find((i) => i.slot === 'bottom')!;
    const shoesItem = DOLL_WARDROBE_CATALOG.find((i) => i.slot === 'shoes')!;
    const hairFrontItem = DOLL_WARDROBE_CATALOG.find((i) => i.slot === 'hair_front')!;
    const hairBackItem = DOLL_WARDROBE_CATALOG.find((i) => i.slot === 'hair_back')!;
    berryOutfit = equipDollLayer(berryOutfit, topItem.id, 'top');
    berryOutfit = equipDollLayer(berryOutfit, bottomItem.id, 'bottom');
    berryOutfit = equipDollLayer(berryOutfit, shoesItem.id, 'shoes');
    berryOutfit = equipDollLayer(berryOutfit, hairFrontItem.id, 'hair_front');
    berryOutfit = equipDollLayer(berryOutfit, hairBackItem.id, 'hair_back');
    berryOutfit = equipDollLayer(berryOutfit, 'dw-eye-star-bandage', 'eyewear');
    act(() => {
      dollRoot.render(React.createElement(PaperDollRenderer, { dollId: 'berry', outfit: berryOutfit }));
    });
    const dollSvg = container.querySelector('[data-testid="paper-doll-renderer"]');
    expect(dollSvg).not.toBeNull();
    const activeLayersAttr = dollSvg!.getAttribute('data-active-layers') ?? '';
    for (const expectedId of [
      hairBackItem.id,
      shoesItem.id,
      bottomItem.id,
      topItem.id,
      hairFrontItem.id,
      'dw-eye-star-bandage',
    ]) {
      expect(activeLayersAttr).toContain(expectedId);
    }
    for (const layerName of ['hair_back', 'shoes', 'bottom', 'top', 'hair_front']) {
      const layerEl = container.querySelector(`g[data-layer="${layerName}"]`);
      expect(layerEl, `Missing metadata layer ${layerName}`).not.toBeNull();
      expect(layerEl!.getAttribute('data-render-mode')).toBe('clay-base-integrated');
      expect(layerEl!.children.length, `Unexpected 2D patch geometry in ${layerName}`).toBe(0);
    }
    const eyewearEl = container.querySelector('g[data-layer="eyewear"]');
    expect(eyewearEl, 'Missing star_bandage eyewear layer').not.toBeNull();
    expect(eyewearEl!.children.length, 'Empty <g> for star_bandage eyewear').toBeGreaterThan(0);
    act(() => {
      dollRoot.unmount();
    });

    // Regression test: clicking a furniture item in MigaTownHouse (pointerdown -> pointerup -> click) MUST preserve zIndex (> 2) and never vanish!
    window.localStorage.setItem('g8_v6_house_preview_v1', '0');
    const houseState = createInitialState();
    saveState(houseState);
    const houseRoot = createRoot(container);
    act(() => {
      houseRoot.render(React.createElement(App));
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    const townHouse = await waitForEl(container, '[data-testid="miga-town-house"]');
    expect(townHouse).not.toBeNull();
    expect(townHouse!.querySelector('[data-testid="btn-toggle-fullscreen"]')).not.toBeNull();
    const furnBtn = townHouse!.querySelector<HTMLButtonElement>('[data-testid="miga-item-init-bed-lace"]');
    expect(furnBtn).not.toBeNull();
    const zBefore = Number(furnBtn!.style.zIndex);
    expect(zBefore).toBeGreaterThan(20);
    act(() => {
      const pd = new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 200, clientY: 200 });
      Object.defineProperty(pd, 'pointerId', { value: 1 });
      const pu = new MouseEvent('pointerup', { bubbles: true, button: 0, clientX: 200, clientY: 200 });
      Object.defineProperty(pu, 'pointerId', { value: 1 });
      furnBtn!.dispatchEvent(pd);
      furnBtn!.dispatchEvent(pu);
      furnBtn!.click();
    });
    expect(furnBtn!.style.zIndex).not.toBe('');
    expect(Number(furnBtn!.style.zIndex)).toBe(zBefore);
    act(() => {
      houseRoot.unmount();
    });
    window.localStorage.removeItem('g8_v6_house_preview_v1');

    // Verify legacy acc-* twin deduplication in buyCabinItem / equipCabinItem when dw-* twin is owned
    const twinState = createInitialState();
    twinState.wallet.coins = 500;
    twinState.starCabin = {
      ...(twinState.starCabin ?? DEFAULT_STAR_CABIN),
      ownedItemIds: [...(twinState.starCabin?.ownedItemIds ?? []), 'dw-head-star-crown'],
    };
    expect(buyCabinItem(twinState, 'acc-crown').ok).toBe(false);
    expect(equipCabinItem(twinState, 'hat', 'acc-crown').ok).toBe(true);

    // Math map stations 1-6 are Ch13-Ch18 《查漏补缺精讲》 totaling 45 micro-levels
    const mathStations = ALL_STATIONS.filter((st) => st.subject === 'math');
    expect(mathStations.length).toBe(15);

    const expectedChapters = ['第十三章', '第十四章', '第十五章', '第十六章', '第十七章', '第十八章'] as const;
    const firstSix = mathStations.slice(0, 6);
    expect(firstSix[0]!.order).toBe(1);
    expect(firstSix[0]!.title).toContain(expectedChapters[0]);
    expect(firstSix[0]!.title).toContain('查漏补缺精讲');
    expect(firstSix[0]!.levels[0]!.id).toBe('math-sx-k01');
    expect(firstSix[0]!.levels[0]!.id).not.toContain('v01');

    const totalDeepLevels = firstSix.reduce((sum, st) => sum + st.levels.length, 0);
    expect(totalDeepLevels).toBe(45);
    for (let i = 0; i < 6; i++) {
      expect(firstSix[i]!.order).toBe(i + 1);
      expect(firstSix[i]!.title).toContain(expectedChapters[i]!);
      expect(firstSix[i]!.title).toContain('查漏补缺精讲');
    }

    // Verify default Math tab in App recommends math-sx-k01 first
    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="subject-tab-math"]')!.click();
    });
    const startBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-start-recommended"]');
    expect(startBtn).not.toBeNull();
    expect(container.querySelector('[data-testid="level-node-math-sx-k01"]')?.className).toContain('quest-node-active');

    act(() => {
      root.unmount();
    });
  });
});
