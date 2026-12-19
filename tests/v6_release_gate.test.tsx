import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { ParentCenter } from '../src/components/ParentCenter';
import {
  V6_HOUSE_STORAGE_KEY,
  resolveV6HouseEnabled,
  writeV6HouseEnabled,
} from '../src/components/StarHouse';
import { V6PanoramicHouse } from '../src/components/cabin/V6PanoramicHouse';
import {
  DRAFT_SESSION_STORAGE_KEY,
  STORAGE_KEY,
  createInitialState,
  loadState,
  saveState,
} from '../src/core/storage';
import {
  V6_FLOOR_HORIZON_Y_PCT,
  migrateStarCabinToV6,
} from '../src/core/v6HouseMigration';
import { STARTER_CABIN_ITEM_IDS } from '../src/data/cabinCatalog';
import type { AppStateV1, StarCabinState, V6Placement } from '../src/core/types';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

async function waitForEl<T extends Element = Element>(
  rootEl: ParentNode,
  selector: string,
  maxTicks = 80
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

function buildFiftyFloor3Placements(): V6Placement[] {
  const placements: V6Placement[] = [];

  // 4 rugs (strictly yPct >= 60 and zIndex < 180)
  const rugIds = ['rug-daisy', 'rug-galaxy', 'rug-daisy', 'rug-galaxy'] as const;
  rugIds.forEach((itemId, idx) => {
    placements.push({
      instanceId: `stress-rug-${idx}`,
      itemId,
      floorId: 'floor-3',
      xPct: 16 + idx * 22,
      yPct: 84 + (idx % 2) * 5,
      layer: 'rug',
      scale: 1.0,
    });
  });

  // 6 wall items (3D windows & floating shelves)
  const wallIds = [
    'win-observatory',
    'win-garden',
    'win-moon',
    'win-sunny',
    'wall-shelf',
    'wall-shelf',
  ] as const;
  wallIds.forEach((itemId, idx) => {
    placements.push({
      instanceId: `stress-wall-${idx}`,
      itemId,
      floorId: 'floor-3',
      xPct: 12 + idx * 15,
      yPct: idx < 4 ? 26 : 42,
      layer: 'wall',
      scale: 1.0,
    });
  });

  // 34 floor furniture & pets (first 6 are desks acting as parents for stacked surface props)
  const floorPool = [
    'desk-nebula',
    'desk-oak',
    'desk-nebula',
    'desk-oak',
    'desk-nebula',
    'desk-oak',
    'bed-devil-lace',
    'bed-cream',
    'vanity-berry',
    'wardrobe-starry',
    'table-dessert',
    'plant-monstera',
    'fireplace-cozy',
    'pet-cat',
    'pet-batcat',
    'pet-bunny',
  ] as const;
  for (let i = 0; i < 34; i++) {
    const itemId = floorPool[i < 6 ? i : 6 + ((i - 6) % (floorPool.length - 6))]!;
    const row = i % 5;
    placements.push({
      instanceId: `stress-floor-${i}`,
      itemId,
      floorId: 'floor-3',
      xPct: 8 + ((i * 11) % 84),
      yPct: 64 + row * 7,
      layer: 'floor',
      scale: 0.92 + (i % 3) * 0.08,
      flipped: i % 4 === 0,
    });
  }

  // 6 surface props stacked on the first 6 desks
  const surfaceIds = [
    'lamp-mushroom',
    'lamp-planet',
    'crystal-orrery',
    'lamp-mushroom',
    'lamp-planet',
    'crystal-orrery',
  ] as const;
  surfaceIds.forEach((itemId, idx) => {
    placements.push({
      instanceId: `stress-surface-${idx}`,
      itemId,
      floorId: 'floor-3',
      xPct: 20 + idx * 12,
      yPct: 68,
      layer: 'surface',
      scale: 0.78,
      parentInstanceId: `stress-floor-${idx}`,
      surfaceSlotId: 'desk-top',
      surfaceU: 0.35 + (idx % 3) * 0.15,
    });
  });

  return placements;
}

describe('[FEAT-V6-RELEASE] G5 默认切流上线、一键回滚与单层 50 件压力门禁（AC-V6-09）', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    window.history.replaceState({}, '', '/');
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(DRAFT_SESSION_STORAGE_KEY);
    window.localStorage.removeItem(V6_HOUSE_STORAGE_KEY);
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
    window.history.replaceState({}, '', '/');
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(DRAFT_SESSION_STORAGE_KEY);
    window.localStorage.removeItem(V6_HOUSE_STORAGE_KEY);
  });

  it('AC-V6-09a：resolveV6HouseEnabled 优先级完整 + 无参数进 App 点星屋默认渲染 V6，且返回地图 / 成就·心愿 / 好物商店 1 键直达', async () => {
    // 1. Flag resolution priority matrix
    expect(resolveV6HouseEnabled()).toBe(true);

    writeV6HouseEnabled(false);
    expect(window.localStorage.getItem(V6_HOUSE_STORAGE_KEY)).toBe('0');
    expect(resolveV6HouseEnabled()).toBe(false);

    // URL ?v6house=1 overrides localStorage '0'
    window.history.replaceState({}, '', '/?v6house=1');
    expect(resolveV6HouseEnabled()).toBe(true);

    // URL ?v6house=0 overrides localStorage '1'
    writeV6HouseEnabled(true);
    expect(window.localStorage.getItem(V6_HOUSE_STORAGE_KEY)).toBe('1');
    window.history.replaceState({}, '', '/?v6house=0');
    expect(resolveV6HouseEnabled()).toBe(false);

    // Reset to clean default (no URL param, no localStorage override)
    window.history.replaceState({}, '', '/');
    window.localStorage.removeItem(V6_HOUSE_STORAGE_KEY);
    expect(resolveV6HouseEnabled()).toBe(true);

    // 2. Render <App /> with no params -> click Star House -> V6 renders by default!
    const seeded = createInitialState(new Date('2026-12-19T14:00:00+08:00'));
    seeded.wallet.coins = 200;
    saveState(seeded);

    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });
    expect(container.querySelector('[data-testid="quest-map"]')).not.toBeNull();

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    const v6House = await waitForEl(container, '[data-testid="v6-panoramic-house"]');
    expect(v6House).not.toBeNull();
    expect(container.querySelector('[data-testid="miga-town-house"]')).toBeNull();

    // 3. Open CabinShopModal directly from V6 FAB dock and close cleanly
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-fab-shop"]')!.click();
    });
    expect(container.querySelector('[data-testid="cabin-shop-modal"]')).not.toBeNull();
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-close-cabin-shop"]')!.click();
    });
    expect(container.querySelector('[data-testid="cabin-shop-modal"]')).toBeNull();

    // 4. 1-click "成就·心愿" capsule enters Achievements & Wishes hub -> can view Wishes -> 1-click return to 3D Star House
    const growthBtn = container.querySelector<HTMLButtonElement>('[data-testid="v6-btn-growth-hub"]');
    expect(growthBtn).not.toBeNull();
    act(() => {
      growthBtn!.click();
    });
    const achPanel = container.querySelector<HTMLElement>('[data-testid="starhouse-panel-achievements"]');
    expect(achPanel).not.toBeNull();
    expect(achPanel!.hidden).toBe(false);

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="starhouse-subtab-wishes"]')!.click();
    });
    const wishPanel = container.querySelector<HTMLElement>('[data-testid="starhouse-panel-wishes"]');
    expect(wishPanel).not.toBeNull();
    expect(wishPanel!.hidden).toBe(false);

    // Return to 3D Star House via house subtab
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="starhouse-subtab-house"]')!.click();
    });
    const housePanel = container.querySelector<HTMLElement>('[data-testid="starhouse-panel-house"]');
    expect(housePanel!.hidden).toBe(false);
    expect(container.querySelector('[data-testid="v6-panoramic-house"]')).not.toBeNull();

    // 5. 1-click "返回地图" returns straight to QuestMap (never traps child in full-bleed house)
    const backMapBtn = container.querySelector<HTMLButtonElement>('[data-testid="v6-btn-back-map"]');
    expect(backMapBtn).not.toBeNull();
    act(() => {
      backMapBtn!.click();
    });
    expect(container.querySelector('[data-testid="quest-map"]')).not.toBeNull();

    act(() => {
      root.unmount();
    });
  });

  it('AC-V6-09b：?v6house=0、localStorage=0、星屋内外一键互切与家长中心快照回滚均 100% 无损回退 V5 且零明文密码', async () => {
    const base = createInitialState(new Date('2026-12-19T14:00:00+08:00'));
    base.wallet.coins = 188;
    base.wallet.goldStars = 3;
    base.starCabin = migrateStarCabinToV6({
      ownedItemIds: [...STARTER_CABIN_ITEM_IDS, 'bed-cream', 'pet-cat', 'dw-head-moon-lace'],
      equipped: { room: 'room-cream', window: 'win-sunny', desk: 'desk-oak', pet: 'pet-cat' },
      lampOn: true,
      mascotName: '星团子',
    });
    saveState(base);

    // 1. Emergency URL ?v6house=0 -> 100% V5 fallback with 0 item/wallet loss
    window.history.replaceState({}, '', '/?v6house=0');
    const root1 = createRoot(container);
    act(() => {
      root1.render(React.createElement(App));
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="miga-town-house"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="v6-panoramic-house"]')).toBeNull();
    const afterUrlFallback = loadState();
    expect(afterUrlFallback.wallet.coins).toBe(188);
    expect(afterUrlFallback.wallet.goldStars).toBe(3);
    expect(afterUrlFallback.starCabin?.ownedItemIds).toEqual(
      expect.arrayContaining(['bed-cream', 'pet-cat', 'dw-head-moon-lace'])
    );
    act(() => {
      root1.unmount();
    });

    // 2. localStorage['g8_v6_house_preview_v1'] = '0' -> V5 fallback + V5 return-to-V6 button + V6 exit-to-V5 round-trip
    window.history.replaceState({}, '', '/');
    window.localStorage.setItem(V6_HOUSE_STORAGE_KEY, '0');
    const root2 = createRoot(container);
    act(() => {
      root2.render(React.createElement(App));
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    expect(await waitForEl(container, '[data-testid="miga-town-house"]')).not.toBeNull();

    // Discreet V5 button switches right back to V6
    const returnV6Btn = container.querySelector<HTMLButtonElement>('[data-testid="v5-btn-return-to-v6"]');
    expect(returnV6Btn).not.toBeNull();
    expect(returnV6Btn!.textContent).toContain('返回 3D 全景新版');
    act(() => {
      returnV6Btn!.click();
    });
    expect(container.querySelector('[data-testid="v6-panoramic-house"]')).not.toBeNull();
    expect(window.localStorage.getItem(V6_HOUSE_STORAGE_KEY)).toBe('1');

    // In-house V6 "旧版 V5" button switches back to V5 and writes '0'
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-btn-exit-to-v5"]')!.click();
    });
    expect(container.querySelector('[data-testid="miga-town-house"]')).not.toBeNull();
    expect(window.localStorage.getItem(V6_HOUSE_STORAGE_KEY)).toBe('0');

    const afterToggleRoundTrip = loadState();
    expect(afterToggleRoundTrip.starCabin?.ownedItemIds).toEqual(
      expect.arrayContaining(['bed-cream', 'pet-cat', 'dw-head-moon-lace'])
    );
    act(() => {
      root2.unmount();
    });

    // 3. ParentCenter V6 switch copy, toggle & V5 snapshot rollback (ZERO default PIN plaintext!)
    window.localStorage.removeItem(V6_HOUSE_STORAGE_KEY);
    const parentBase = createInitialState(new Date('2025-12-19T14:00:00+08:00'));
    parentBase.starCabin = base.starCabin;
    let restoredState: AppStateV1 = parentBase;
    const root3 = createRoot(container);
    const renderParent = () => {
      act(() => {
        root3.render(
          <ParentCenter
            state={restoredState}
            dateKey="2025-12-19"
            initialSubTab="wishes"
            onUpdateSettings={vi.fn()}
            onRestoreState={(next) => {
              restoredState = next;
            }}
            onApproveWishRequest={vi.fn()}
            onRejectWishRequest={vi.fn()}
            onAddWish={vi.fn()}
            onDeleteWish={vi.fn()}
            onUseShield={vi.fn()}
            onToggleMathHelp={vi.fn()}
            onChangeParentPin={vi.fn()}
            onStartPractice={vi.fn()}
            onExit={vi.fn()}
          />
        );
      });
    };
    renderParent();

    const v6Row = container.querySelector('[data-testid="parent-v6-house-row"]');
    expect(v6Row).not.toBeNull();
    expect(v6Row!.textContent).toContain('V6 四层 3D 全景星屋（当前默认版');
    expect(container.textContent).not.toContain('2026');

    const toggleBtn = container.querySelector<HTMLButtonElement>('[data-testid="btn-parent-toggle-v6-house"]')!;
    expect(toggleBtn).not.toBeNull();
    act(() => {
      toggleBtn.click();
    });
    expect(window.localStorage.getItem(V6_HOUSE_STORAGE_KEY)).toBe('0');

    act(() => {
      toggleBtn.click();
    });
    expect(window.localStorage.getItem(V6_HOUSE_STORAGE_KEY)).toBe('1');

    const snapshotRollbackBtn = container.querySelector<HTMLButtonElement>(
      '[data-testid="btn-parent-rollback-v5-snapshot"]'
    )!;
    expect(snapshotRollbackBtn).not.toBeNull();
    act(() => {
      snapshotRollbackBtn.click();
    });
    expect(window.localStorage.getItem(V6_HOUSE_STORAGE_KEY)).toBe('0');
    expect(restoredState.starCabin?.ownedItemIds).toEqual(
      expect.arrayContaining(['bed-cream', 'pet-cat', 'dw-head-moon-lace'])
    );
    expect(Array.isArray(restoredState.starCabin?.placements)).toBe(true);

    act(() => {
      root3.unmount();
    });
  });

  it('AC-V6-09c：单层 50 件物品压力测试（全渲染、有限正整数 zIndex、地板/地毯 y>=60、阴影 z=180 压过全部地毯、地板 0 drop-shadow、0 NaN 坐标）', async () => {
    const fiftyItems = buildFiftyFloor3Placements();
    expect(fiftyItems.length).toBe(50);

    const base = createInitialState(new Date('2026-12-19T14:00:00+08:00'));
    const migrated = migrateStarCabinToV6(base.starCabin!);
    let currentState: AppStateV1 = {
      ...base,
      starCabin: {
        ...migrated,
        v6ActiveFloorId: 'floor-3',
        v6Placements: fiftyItems,
      },
    };

    const root = createRoot(container);
    await act(async () => {
      root.render(
        <V6PanoramicHouse
          state={currentState}
          dateKey="2026-12-19"
          onUpdateStarCabin={(updater: (prev: StarCabinState) => StarCabinState) => {
            currentState = {
              ...currentState,
              starCabin: updater(currentState.starCabin!),
            };
          }}
          onToggleCabinLamp={vi.fn()}
          onOpenShop={vi.fn()}
          onOpenWardrobe={vi.fn()}
          onOpenGrowthHub={vi.fn()}
          onSwitchToMap={vi.fn()}
          onExitToV5={vi.fn()}
        />
      );
    });

    const entities = Array.from(container.querySelectorAll<HTMLElement>('.v6-entity'));
    expect(entities.length).toBe(50);

    const zByInstanceId: Record<string, number> = {};
    let rugCount = 0;
    let floorCount = 0;
    let surfaceCount = 0;

    for (const el of entities) {
      const testId = el.getAttribute('data-testid') ?? '';
      const instanceId = testId.replace(/^v6-entity-/, '');
      const layer = el.dataset.layer;
      const xPct = Number(el.dataset.xPct);
      const yPct = Number(el.dataset.yPct);
      const z = Number(el.style.zIndex);

      expect(Number.isFinite(xPct), `Invalid xPct for ${instanceId}`).toBe(true);
      expect(Number.isFinite(yPct), `Invalid yPct for ${instanceId}`).toBe(true);
      expect(Number.isFinite(z) && Number.isInteger(z) && z > 0, `Invalid zIndex ${el.style.zIndex} for ${instanceId}`).toBe(true);
      zByInstanceId[instanceId] = z;

      const inlineStyle = el.getAttribute('style') ?? '';
      expect(inlineStyle, `NaN style found on ${instanceId}: ${inlineStyle}`).not.toContain('NaN');
      expect(inlineStyle, `undefined style found on ${instanceId}: ${inlineStyle}`).not.toContain('undefined');

      if (layer === 'rug') {
        rugCount += 1;
        expect(yPct).toBeGreaterThanOrEqual(V6_FLOOR_HORIZON_Y_PCT);
        // Shadow layer sits at z = 180; every rug must remain strictly below 180
        expect(z).toBeLessThan(180);
      } else if (layer === 'floor') {
        floorCount += 1;
        expect(yPct).toBeGreaterThanOrEqual(V6_FLOOR_HORIZON_Y_PCT);
        expect(z).toBeGreaterThan(180);
        const imgStyle = el.querySelector('img')?.getAttribute('style') ?? '';
        expect(imgStyle, `Floor sprite ${instanceId} must have 0 drop-shadow`).not.toContain('drop-shadow');
      } else if (layer === 'surface') {
        surfaceCount += 1;
      }
    }

    expect(rugCount).toBe(4);
    expect(floorCount).toBe(34);
    expect(surfaceCount).toBe(6);

    // Every stacked surface prop sits strictly above its parent desk
    for (const el of entities) {
      if (el.dataset.layer === 'surface') {
        const instanceId = (el.getAttribute('data-testid') ?? '').replace(/^v6-entity-/, '');
        const parentId = el.dataset.parentId ?? '';
        expect(parentId).not.toBe('');
        expect(zByInstanceId[instanceId]).toBeGreaterThan(zByInstanceId[parentId]!);
      }
    }

    // Shadow layer (z = 180 in v6-house.css) renders contact shadows with 0 NaN coordinates
    const shadowLayer = container.querySelector<HTMLElement>('[data-testid="v6-shadow-layer"]');
    expect(shadowLayer).not.toBeNull();
    const shadowGroups = Array.from(shadowLayer!.querySelectorAll<HTMLElement>('.v6-contact-shadow-group'));
    expect(shadowGroups.length).toBeGreaterThanOrEqual(34);
    for (const group of shadowGroups) {
      const groupStyle = group.getAttribute('style') ?? '';
      expect(groupStyle).not.toContain('NaN');
      expect(groupStyle).not.toContain('undefined');
    }

    await act(async () => {
      root.unmount();
    });
  });

  it('AC-V6-09d（盲审 P1 #2/#3 + P2 #5 回归）：writeV6HouseEnabled 剥离 URL 冲突参数 + 单一顶栏零独立定位重叠 + 商城买摆同步写入 v6Placements', async () => {
    // 1. URL ?v6house=1 -> writeV6HouseEnabled(false) strips v6house while preserving other params & hash
    window.history.replaceState({}, '', '/?foo=bar&v6house=1#section');
    expect(resolveV6HouseEnabled()).toBe(true);
    writeV6HouseEnabled(false);
    expect(window.location.search).toBe('?foo=bar');
    expect(window.location.hash).toBe('#section');
    expect(window.localStorage.getItem(V6_HOUSE_STORAGE_KEY)).toBe('0');
    expect(resolveV6HouseEnabled()).toBe(false);

    // Reverse: URL ?v6house=0 -> writeV6HouseEnabled(true) strips v6house and stays true
    window.history.replaceState({}, '', '/?v6house=0&keep=1');
    expect(resolveV6HouseEnabled()).toBe(false);
    writeV6HouseEnabled(true);
    expect(window.location.search).toBe('?keep=1');
    expect(window.localStorage.getItem(V6_HOUSE_STORAGE_KEY)).toBe('1');
    expect(resolveV6HouseEnabled()).toBe(true);

    // Reset clean URL & flag for App UI test
    window.history.replaceState({}, '', '/');
    window.localStorage.removeItem(V6_HOUSE_STORAGE_KEY);

    // 2. Unified single flex top bar (.v6-hud-top-bar) wraps left & right HUD without conflicting fixed widths
    const fsModuleId = 'node:' + 'fs';
    const fsMod = (await import(/* @vite-ignore */ fsModuleId)) as {
      readFileSync: (filePath: string, encoding: 'utf8') => string;
    };
    const v6HouseCssText = fsMod.readFileSync('src/styles/v6-house.css', 'utf8');
    expect(v6HouseCssText).toContain('.v6-hud-top-bar {');
    const topBarBlock = /\.v6-hud-top-bar\s*\{([^}]*)\}/.exec(v6HouseCssText)?.[1] ?? '';
    expect(topBarBlock).toContain('position: fixed;');
    expect(topBarBlock).toContain('display: flex;');
    expect(topBarBlock).toContain('justify-content: space-between;');
    const topLeftBlock = /\.v6-hud-top-left\s*\{([^}]*)\}/.exec(v6HouseCssText)?.[1] ?? '';
    const topRightBlock = /\.v6-hud-top-right\s*\{([^}]*)\}/.exec(v6HouseCssText)?.[1] ?? '';
    expect(topLeftBlock).not.toContain('position: fixed');
    expect(topLeftBlock).not.toContain('calc(100vw');
    expect(topRightBlock).not.toContain('position: fixed');

    // 3. Default V6: buy & equip a new cabin item (pet-shiba) from CabinShopModal -> synced directly into active floor v6Placements!
    const seeded = createInitialState(new Date('2026-12-19T14:00:00+08:00'));
    seeded.wallet.coins = 500;
    saveState(seeded);

    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(App));
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="nav-tab-stars"]')!.click();
    });
    const v6House = await waitForEl(container, '[data-testid="v6-panoramic-house"]');
    expect(v6House).not.toBeNull();

    const topBar = v6House!.querySelector('[data-testid="v6-hud-top-bar"]');
    expect(topBar).not.toBeNull();
    expect(topBar!.querySelector('[data-testid="v6-hud-top-left"]')).not.toBeNull();
    expect(topBar!.querySelector('[data-testid="v6-hud-top-right"]')).not.toBeNull();

    // Open shop -> filter pets -> buy pet-shiba -> close shop -> immediately present in v6Placements & rendered on active floor!
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-fab-shop"]')!.click();
    });
    expect(container.querySelector('[data-testid="cabin-shop-modal"]')).not.toBeNull();

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="cabin-shop-filter-pet"]')!.click();
    });
    const buyShibaBtn =
      container.querySelector<HTMLButtonElement>('[data-testid="btn-buy-item-pet-shiba"]') ??
      container.querySelector<HTMLButtonElement>('[data-testid="swatch-dot-pet-shiba"]');
    expect(buyShibaBtn).not.toBeNull();
    if (buyShibaBtn!.getAttribute('data-testid') === 'swatch-dot-pet-shiba') {
      act(() => {
        buyShibaBtn!.click();
      });
    }
    const finalBuyShiba = container.querySelector<HTMLButtonElement>('[data-testid="btn-buy-item-pet-shiba"]');
    expect(finalBuyShiba).not.toBeNull();
    act(() => {
      finalBuyShiba!.click();
    });

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="btn-close-cabin-shop"]')!.click();
    });

    const persisted = loadState();
    const activeFloor = persisted.starCabin?.v6ActiveFloorId ?? 'floor-3';
    const shibaV6 = (persisted.starCabin?.v6Placements ?? []).find(
      (p) => p.floorId === activeFloor && p.itemId === 'pet-shiba'
    );
    expect(shibaV6).toBeDefined();
    expect(shibaV6!.yPct).toBeGreaterThanOrEqual(V6_FLOOR_HORIZON_Y_PCT);
    expect(container.querySelector('[data-item-id="pet-shiba"]')).not.toBeNull();

    act(() => {
      root.unmount();
    });
  });
});
