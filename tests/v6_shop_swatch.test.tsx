import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CabinShopModal } from '../src/components/CabinShopModal';
import { createInitialState } from '../src/core/storage';
import { CABIN_CATALOG } from '../src/data/cabinCatalog';
import { DOLL_WARDROBE_CATALOG } from '../src/core/dollRig';
import { resolveV6AssetEntry } from '../src/data/v6AssetManifest';
import {
  C_V6_SHOP_SWATCH_DEFAULT,
  auditSwatchCoverage600,
  buildAllShopSwatchGroups,
  buildCabinSwatchGroups,
  buildWardrobeSwatchGroups,
  isV6ShopSwatchEnabled,
} from '../src/data/v6ShopSwatches';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

function setInputValue(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )!.set!;
  setter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('[FEAT-V6-SHOP-SWATCH / AC-V6-08] V6 商店色卡去水化重构与 600 SKU 零丢失合同', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    container.remove();
    window.history.replaceState({}, '', '/');
  });

  it('1. auditSwatchCoverage600() 严格 600/600 零遗漏零重复，总价 56,042 币零漂移，小屋造型卡去水率 >= 75%', () => {
    expect(C_V6_SHOP_SWATCH_DEFAULT).toBe(true);
    expect(isV6ShopSwatchEnabled()).toBe(true);

    // Emergency URL kill-switch `?v6swatch=0`
    window.history.replaceState({}, '', '/?v6swatch=0');
    expect(isV6ShopSwatchEnabled()).toBe(false);
    window.history.replaceState({}, '', '/?v6swatch=1');
    expect(isV6ShopSwatchEnabled()).toBe(true);
    window.history.replaceState({}, '', '/');

    const audit = auditSwatchCoverage600();
    expect(audit.isComplete600).toBe(true);
    expect(audit.expectedTotalSkus).toBe(600);
    expect(audit.totalCabinSkus).toBe(360);
    expect(audit.totalWardrobeSkus).toBe(240);
    expect(audit.totalCoveredSkus).toBe(600);
    expect(audit.uniqueCoveredIds).toBe(600);
    expect(audit.missingIds).toEqual([]);
    expect(audit.duplicateIds).toEqual([]);

    // Cabin 360 SKUs strictly compressed to < 80 distinct silhouette cards (>= 75% dedupe)
    expect(audit.cabinGroupCount).toBeLessThan(80);
    expect(audit.cabinGroupCount).toBeGreaterThanOrEqual(40);
    expect(audit.cabinDedupeRatio).toBeGreaterThanOrEqual(0.75);

    // Wardrobe 240 SKUs compressed cleanly too
    expect(audit.wardrobeGroupCount).toBeLessThan(85);
    expect(audit.wardrobeDedupeRatio).toBeGreaterThanOrEqual(0.65);

    // Zero SKU/price drift across all 600 variants
    const allGroups = buildAllShopSwatchGroups();
    expect(allGroups.length).toBe(audit.totalGroupCount);

    let sumCoins = 0;
    for (const group of allGroups) {
      expect(group.baseTitle.trim().length).toBeGreaterThan(0);
      expect(group.variants.length).toBeGreaterThanOrEqual(1);
      expect(group.variants.some((v) => v.id === group.defaultVariantId)).toBe(true);

      const idsInGroup = new Set<string>();
      const namesInGroup = new Set<string>();
      for (const variant of group.variants) {
        expect(idsInGroup.has(variant.id), `Duplicate ID in group ${group.groupId}: ${variant.id}`).toBe(false);
        expect(namesInGroup.has(variant.name), `Duplicate name in group ${group.groupId}: ${variant.name}`).toBe(false);
        idsInGroup.add(variant.id);
        namesInGroup.add(variant.name);
        expect(variant.swatchPrimary).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(variant.swatchSecondary).toMatch(/^#[0-9A-Fa-f]{6}$/);
        sumCoins += variant.priceCoins;

        if (variant.kind === 'cabin' && variant.cabinItem) {
          const v6Entry = resolveV6AssetEntry(variant.cabinItem.assetPath);
          if (v6Entry) {
            expect(variant.previewAssetPath).toBe(v6Entry.v6AssetPath);
          }
        }
      }
    }

    expect(CABIN_CATALOG.length).toBe(360);
    expect(DOLL_WARDROBE_CATALOG.length).toBe(240);
    expect(sumCoins).toBe(56042);

    // Legacy pet-cat / pet-shiba remain default index-0 variants so existing quest_flow purchase flow is 100% preserved
    const cabinGroups = buildCabinSwatchGroups();
    const catGroup = cabinGroups.find((g) => g.variants.some((v) => v.id === 'pet-cat'));
    const shibaGroup = cabinGroups.find((g) => g.variants.some((v) => v.id === 'pet-shiba'));
    expect(catGroup?.defaultVariantId).toBe('pet-cat');
    expect(shibaGroup?.defaultVariantId).toBe('pet-shiba');
  });

  it('2. CabinShopModal 默认色卡精选模式、点击色卡圆点即时切换 SKU/价格/名称、精准扣币购买、平铺切换与搜索自动定位高亮且 0 Emoji', () => {
    const state = createInitialState(new Date('2026-12-19T10:00:00+08:00'));
    state.wallet.coins = 500;

    const boughtCabinIds: string[] = [];
    const equippedCabinCalls: Array<{ slot: string; itemId: string | null }> = [];
    const boughtWardrobeCalls: Array<{ itemId: string; priceCoins: number }> = [];

    const onBuyCabinItem = vi.fn((itemId: string) => {
      boughtCabinIds.push(itemId);
      return { ok: true };
    });
    const onEquipCabinItem = vi.fn((slot: string, itemId: string | null) => {
      equippedCabinCalls.push({ slot, itemId });
      return { ok: true };
    });
    const onBuyWardrobeItem = vi.fn((itemId: string, priceCoins: number) => {
      boughtWardrobeCalls.push({ itemId, priceCoins });
      return { ok: true };
    });

    const root = createRoot(container);
    act(() => {
      root.render(
        React.createElement(CabinShopModal, {
          state,
          initialTab: 'shop',
          onBuyCabinItem,
          onRollCabinGacha: vi.fn(() => ({ ok: false })),
          onEquipCabinItem,
          onBuyWardrobeItem,
          onEquipWardrobeItem: vi.fn(() => ({ ok: true })),
          onClose: vi.fn(),
        })
      );
    });

    // Default swatch mode + V6 4-floor atmosphere banner
    const shopPanel = container.querySelector('[data-testid="cabin-shop-panel"]');
    expect(shopPanel).not.toBeNull();
    expect(shopPanel?.getAttribute('data-shop-view-mode')).toBe('swatch');
    expect(container.querySelector('[data-testid="shop-swatch-grid"]')).not.toBeNull();

    const atmosphereBanner = container.querySelector('[data-testid="shop-v6-atmosphere-banner"]');
    expect(atmosphereBanner).not.toBeNull();
    expect(atmosphereBanner?.textContent).toContain('V6 四层 3D 实景氛围');
    expect(atmosphereBanner?.textContent).toContain('4 套 3D 黏土实景底图');

    // Pick a multi-variant cabin swatch group (e.g. cloud canopy bed in cat-bed)
    const cabinGroups = buildCabinSwatchGroups();
    const multiCabinGroup = cabinGroups.find(
      (g) => g.variants.length >= 4 && g.variants.every((v) => !v.isAchievementExclusive && v.priceCoins > 0)
    )!;
    expect(multiCabinGroup).toBeDefined();
    const firstVar = multiCabinGroup.variants[0]!;
    const altVar = multiCabinGroup.variants[2]!;
    expect(altVar.id).not.toBe(firstVar.id);

    // Filter to that group's category and verify initial default variant is displayed
    act(() => {
      container
        .querySelector<HTMLButtonElement>(`[data-testid="shop-cat-${multiCabinGroup.shopCategoryId}"]`)!
        .click();
    });

    const initialCard = container.querySelector(`[data-testid="cabin-item-card-${firstVar.id}"]`);
    expect(initialCard).not.toBeNull();
    expect(initialCard?.textContent).toContain(firstVar.name);
    expect(initialCard?.textContent).toContain(`${firstVar.priceCoins} 币`);
    expect(
      container.querySelector(`[data-testid="swatch-progress-${multiCabinGroup.groupId}"]`)?.textContent
    ).toContain(`0 / ${multiCabinGroup.variants.length} 色`);

    // Click alternate swatch dot -> card immediately switches to altVar's ID, name, and price!
    const altDot = container.querySelector<HTMLButtonElement>(`[data-testid="swatch-dot-${altVar.id}"]`);
    expect(altDot).not.toBeNull();
    expect(altDot?.getAttribute('aria-pressed')).toBe('false');

    act(() => {
      altDot!.click();
    });

    const switchedCard = container.querySelector(`[data-testid="cabin-item-card-${altVar.id}"]`);
    expect(switchedCard).not.toBeNull();
    expect(switchedCard?.textContent).toContain(altVar.name);
    expect(switchedCard?.textContent).toContain(`${altVar.priceCoins} 币`);
    expect(
      container.querySelector(`[data-testid="swatch-dot-${altVar.id}"]`)?.getAttribute('aria-pressed')
    ).toBe('true');

    // Click Buy on switched variant -> triggers onBuyCabinItem with exact altVar.id
    const buyBtn = container.querySelector<HTMLButtonElement>(`[data-testid="btn-buy-item-${altVar.id}"]`);
    expect(buyBtn).not.toBeNull();
    act(() => {
      buyBtn!.click();
    });
    expect(boughtCabinIds).toEqual([altVar.id]);
    expect(equippedCabinCalls).toEqual([{ slot: altVar.cabinItem!.slot, itemId: altVar.id }]);

    // Wardrobe swatch dot switch & buy flow
    const wardrobeGroups = buildWardrobeSwatchGroups();
    const multiWardGroup = wardrobeGroups.find(
      (g) => g.variants.length >= 3 && g.variants.some((v) => !v.isAchievementExclusive && v.priceCoins > 0)
    )!;
    const wardTarget = multiWardGroup.variants.find(
      (v) => v.id !== multiWardGroup.defaultVariantId && !v.isAchievementExclusive && v.priceCoins > 0
    )!;

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="cabin-shop-filter-outfit"]')!.click();
    });
    const wardDot = container.querySelector<HTMLButtonElement>(`[data-testid="swatch-dot-${wardTarget.id}"]`);
    expect(wardDot).not.toBeNull();
    act(() => {
      wardDot!.click();
    });
    const wardBuyBtn = container.querySelector<HTMLButtonElement>(`[data-testid="btn-buy-item-${wardTarget.id}"]`);
    expect(wardBuyBtn).not.toBeNull();
    act(() => {
      wardBuyBtn!.click();
    });
    expect(boughtWardrobeCalls).toEqual([
      { itemId: wardTarget.id, priceCoins: wardTarget.priceCoins },
    ]);

    // Strict 0 Unicode Emoji in rendered shop modal
    const emojiRegex = /[\u2600-\u27BF\u2300-\u23FF\u2B50\u2B55\u25B6\u25C0\uFE0F]|\p{Extended_Pictographic}/gu;
    const renderedText = container.textContent ?? '';
    expect(renderedText.match(emojiRegex) ?? []).toEqual([]);

    act(() => {
      root.unmount();
    });
  }, 15000);

  it('3. [P2 #4 回归] 搜索自动定位高亮、清空后重搜同一关键词不残留旧手选项，以及平铺 600 款视图切换', () => {
    const state = createInitialState(new Date('2026-12-19T10:00:00+08:00'));
    const cabinGroups = buildCabinSwatchGroups();
    const multiCabinGroup = cabinGroups.find(
      (g) => g.variants.length >= 4 && g.variants.every((v) => !v.isAchievementExclusive && v.priceCoins > 0)
    )!;
    const searchTarget = multiCabinGroup.variants[multiCabinGroup.variants.length - 1]!;
    const siblingVar = multiCabinGroup.variants[0]!;
    expect(siblingVar.id).not.toBe(searchTarget.id);

    const root = createRoot(container);
    act(() => {
      root.render(
        React.createElement(CabinShopModal, {
          state,
          initialTab: 'shop',
          onBuyCabinItem: vi.fn(() => ({ ok: true })),
          onRollCabinGacha: vi.fn(() => ({ ok: false })),
          onEquipCabinItem: vi.fn(() => ({ ok: true })),
          onBuyWardrobeItem: vi.fn(() => ({ ok: true })),
          onEquipWardrobeItem: vi.fn(() => ({ ok: true })),
          onClose: vi.fn(),
        })
      );
    });

    const shopPanel = container.querySelector('[data-testid="cabin-shop-panel"]');
    const searchInput = container.querySelector<HTMLInputElement>('[data-testid="shop-search-input"]')!;
    expect(searchInput).not.toBeNull();

    // Searching a specific colorway automatically selects & highlights that swatch variant
    act(() => {
      setInputValue(searchInput, searchTarget.name);
    });
    const searchCard = container.querySelector(`[data-testid="cabin-item-card-${searchTarget.id}"]`);
    expect(searchCard).not.toBeNull();
    expect(searchCard?.textContent).toContain(searchTarget.name);
    const searchDot = container.querySelector(`[data-testid="swatch-dot-${searchTarget.id}"]`);
    expect(searchDot?.getAttribute('data-search-match')).toBe('true');
    expect(searchDot?.getAttribute('aria-pressed')).toBe('true');

    // Manually click another swatch while searching -> clear search -> re-search SAME keyword
    // MUST auto-focus back to searchTarget rather than staying stuck on the old manual override!
    act(() => {
      container.querySelector<HTMLButtonElement>(`[data-testid="swatch-dot-${siblingVar.id}"]`)!.click();
    });
    expect(
      container.querySelector(`[data-testid="swatch-dot-${siblingVar.id}"]`)?.getAttribute('aria-pressed')
    ).toBe('true');

    act(() => {
      setInputValue(searchInput, '');
    });
    act(() => {
      setInputValue(searchInput, searchTarget.name);
    });
    expect(
      container.querySelector(`[data-testid="cabin-item-card-${searchTarget.id}"]`)
    ).not.toBeNull();
    expect(
      container.querySelector(`[data-testid="swatch-dot-${searchTarget.id}"]`)?.getAttribute('aria-pressed')
    ).toBe('true');

    // Toggle to Flat 600 view, then back to Swatch view
    act(() => {
      setInputValue(searchInput, '');
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="shop-view-toggle-flat"]')!.click();
    });
    expect(shopPanel?.getAttribute('data-shop-view-mode')).toBe('flat');
    expect(container.querySelector('[data-testid="shop-flat-grid"]')).not.toBeNull();

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="shop-view-toggle-swatch"]')!.click();
    });
    expect(shopPanel?.getAttribute('data-shop-view-mode')).toBe('swatch');
    expect(container.querySelector('[data-testid="shop-swatch-grid"]')).not.toBeNull();

    act(() => {
      root.unmount();
    });
  }, 15000);

  it('4. [P1 #1 回归] v6-shop-swatch.css 使用高特异性 .cabin-item-card .csm-swatch-dot 覆写 app.css 按钮全宽规则且标题独立成行', async () => {
    const fsModuleId = 'node:' + 'fs';
    const fsMod = (await import(/* @vite-ignore */ fsModuleId)) as {
      readFileSync: (filePath: string, encoding: 'utf8') => string;
    };
    const cssText = fsMod.readFileSync('src/styles/v6-shop-swatch.css', 'utf8');

    // Must override `.cabin-item-card button { min-height: 44px; width: 100%; }` (0,1,1) with (0,2,0)
    expect(cssText).toContain('.cabin-item-card .csm-swatch-dot {');
    const dotBlockMatch = cssText.match(/\.cabin-item-card \.csm-swatch-dot\s*\{([^}]+)\}/);
    expect(dotBlockMatch).not.toBeNull();
    const dotRules = dotBlockMatch![1]!;
    expect(dotRules).toContain('width: 24px;');
    expect(dotRules).toContain('height: 24px;');
    expect(dotRules).toContain('min-width: 0;');
    expect(dotRules).toContain('min-height: 0;');
    expect(dotRules).toContain('padding: 0;');
    expect(dotRules).toContain('flex: 0 0 auto;');

    // No low-specificity bare `.csm-swatch-dot {` rule remaining
    expect(cssText).not.toMatch(/(^|\n)\s*\.csm-swatch-dot\s*\{/);

    // Title block stacks vertically so progress pill never truncates Chinese card titles
    const topRowMatch = cssText.match(/\.csm-swatch-top-row\s*\{([^}]+)\}/);
    expect(topRowMatch).not.toBeNull();
    expect(topRowMatch![1]!).toContain('flex-direction: column;');
  });
});
