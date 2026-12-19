import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { V6PanoramicHouse } from '../src/components/cabin/V6PanoramicHouse';
import {
  V6_FLOOR_HORIZON_Y_PCT,
  V6_WORLD_HEIGHT,
  V6_WORLD_WIDTH,
  cloneDefaultV6Floor3Placements,
  migrateStarCabinToV6,
} from '../src/core/v6HouseMigration';
import {
  computeV6DollZIndex,
  computeV6PlacementZIndex,
  computeV6ShadowFootprints,
  findBestSurfaceSlotHit,
  isV6ItemStackable,
  resolveV6PlacementWorldPct,
} from '../src/core/v6Physics';
import { resolveSoftestMaterial } from '../src/core/soundEngine';
import { STORAGE_KEY, createInitialState } from '../src/core/storage';
import { V6_ASSET_MANIFEST, V6_BACKDROP_ASSETS } from '../src/data/v6AssetManifest';
import type { StarCabinState, V6Placement } from '../src/core/types';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

function firePointerTap(el: Element, pointerId = 1, x = 120, y = 240): void {
  const down = new Event('pointerdown', { bubbles: true, cancelable: true }) as PointerEvent;
  Object.defineProperties(down, {
    pointerId: { value: pointerId },
    button: { value: 0 },
    pointerType: { value: 'touch' },
    clientX: { value: x },
    clientY: { value: y },
  });
  el.dispatchEvent(down);

  const up = new Event('pointerup', { bubbles: true, cancelable: true }) as PointerEvent;
  Object.defineProperties(up, {
    pointerId: { value: pointerId },
    button: { value: 0 },
    pointerType: { value: 'touch' },
    clientX: { value: x },
    clientY: { value: y },
  });
  window.dispatchEvent(up);
}

describe('[FEAT-V6-G3-4FLOORS] G3 四层 3D 实景大平层、星月电梯、多脚接地影与总览小地图', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
    window.localStorage.removeItem(STORAGE_KEY);
  });

  it('AC-V6-01：全部 58 张 V6 清洗精灵底留白均为 0–2px 且 4 张 1920x768 3D 实景背景完整注册', () => {
    const entries = Object.values(V6_ASSET_MANIFEST);
    expect(entries.length).toBe(58);
    for (const entry of entries) {
      expect(entry.cleanedBotPadPx).toBeLessThanOrEqual(2);
      expect(entry.footAnchorY).toBe(1);
    }
    expect(Object.keys(V6_BACKDROP_ASSETS).length).toBe(4);
    for (const bg of Object.values(V6_BACKDROP_ASSETS)) {
      expect(bg.width).toBe(1920);
      expect(bg.height).toBe(768);
    }
  });

  it('AC-V6-04a：根治 lamp zIndex=268 穿帮 + 桌面子摆件恒高于父书桌且父子坐标联动', () => {
    const placements = cloneDefaultV6Floor3Placements();
    const byId: Record<string, V6Placement> = Object.fromEntries(
      placements.map((p) => [p.instanceId, p])
    );

    const desk = byId['v6-f3-desk']!;
    const deskLamp = byId['v6-f3-desk-lamp']!;
    const dollFrontZ = computeV6DollZIndex(86);

    const deskZ = computeV6PlacementZIndex(desk, byId);
    const deskLampZ = computeV6PlacementZIndex(deskLamp, byId);
    expect(deskLampZ).toBeGreaterThan(deskZ);
    expect(deskLampZ).toBeLessThan(dollFrontZ);

    const beforeLampPos = resolveV6PlacementWorldPct(deskLamp, byId);
    const movedDesk: V6Placement = { ...desk, xPct: desk.xPct - 10, yPct: desk.yPct + 6 };
    const movedById = { ...byId, [desk.instanceId]: movedDesk };
    const afterLampPos = resolveV6PlacementWorldPct(deskLamp, movedById);

    expect(afterLampPos.attachedToParent).toBe(true);
    expect(afterLampPos.xPct).toBeCloseTo(beforeLampPos.xPct - 10, 0);
    expect(afterLampPos.yPct).toBeCloseTo(beforeLampPos.yPct + 6, 0);
  });

  it('AC-V6-04b：表面槽位磁吸仅接纳可堆叠小物、四脚多足接地影、地毯严守 z<180 与 6 材质软者胜出', () => {
    const placements = cloneDefaultV6Floor3Placements();
    const desk = placements.find((p) => p.instanceId === 'v6-f3-desk')!;
    const deskCenterWorldX = (desk.xPct / 100) * V6_WORLD_WIDTH;
    const deskTopWorldY = (desk.yPct / 100) * V6_WORLD_HEIGHT - 125;

    expect(isV6ItemStackable('lamp-mushroom')).toBe(true);
    const hit = findBestSurfaceSlotHit('lamp-mushroom', deskCenterWorldX, deskTopWorldY, placements);
    expect(hit).not.toBeNull();
    expect(hit?.parentInstanceId).toBe('v6-f3-desk');
    expect(hit?.slot.id).toBe('desk-top');

    expect(isV6ItemStackable('bed-devil-lace')).toBe(false);
    expect(isV6ItemStackable('fireplace-cozy')).toBe(false);
    expect(isV6ItemStackable('cat-lamp-star-chandelier')).toBe(false);
    expect(isV6ItemStackable('cat-lamp-moon-floor-lamp')).toBe(false);
    expect(isV6ItemStackable('guitar-sweetcool')).toBe(false);
    expect(
      findBestSurfaceSlotHit('bed-devil-lace', deskCenterWorldX, deskTopWorldY, placements)
    ).toBeNull();

    // Four-legged furniture computes 2 foot AO ovals + 1 subtle body oval (no floating belly ellipse)
    const deskShadows = computeV6ShadowFootprints(desk);
    expect(deskShadows.filter((s) => s.kind === 'foot').length).toBe(2);
    expect(deskShadows.filter((s) => s.kind === 'body').length).toBe(1);

    const byId: Record<string, V6Placement> = Object.fromEntries(
      placements.map((p) => [p.instanceId, p])
    );
    const rugs = placements.filter((p) => p.layer === 'rug');
    expect(rugs.length).toBeGreaterThanOrEqual(2);
    for (const rug of rugs) {
      const rugZ = computeV6PlacementZIndex(rug, byId);
      expect(rugZ).toBeGreaterThan(110);
      expect(rugZ).toBeLessThan(180);
      expect(computeV6ShadowFootprints(rug)).toEqual([]);
    }

    expect(resolveSoftestMaterial('ceramic', 'wood')).toBe('wood');
    expect(resolveSoftestMaterial('plush', 'metal')).toBe('plush');
    expect(resolveSoftestMaterial('fabric', 'ceramic')).toBe('fabric');
  });

  it('AC-V6-03 & AC-V6-05：渲染 3D 实景全景底图、零扁平 SVG 窗、多脚接地影、壁纸与氛围切换', async () => {
    const base = createInitialState(new Date('2026-12-19T14:00:00+08:00'));
    let currentState = {
      ...base,
      starCabin: migrateStarCabinToV6(base.starCabin!),
    };
    const root = createRoot(container);
    const onExit = vi.fn();

    const rerender = async () => {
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
            onToggleCabinLamp={() => {
              currentState = {
                ...currentState,
                starCabin: {
                  ...currentState.starCabin!,
                  lampOn: !currentState.starCabin!.lampOn,
                },
              };
            }}
            onOpenShop={vi.fn()}
            onOpenWardrobe={vi.fn()}
            onExitToV5={onExit}
          />
        );
      });
    };

    await rerender();

    expect(container.querySelector('[data-testid="v6-panoramic-house"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="v6-shadow-layer"]')).not.toBeNull();

    // Real 3D clay backdrop renders full-bleed with zero legacy 2D CSS striped walls / flat SVG windows
    const backdropImg = container.querySelector<HTMLImageElement>('[data-testid="v6-backdrop-img"]')!;
    expect(backdropImg).not.toBeNull();
    expect(backdropImg.getAttribute('src')).toBe('./art/cabin-v6/bg-3f-sweetcool.webp');
    expect(container.querySelector('.v6-arch-window')).toBeNull();
    expect(container.querySelector('.v6-arch-wall')).toBeNull();
    expect(container.querySelector('.v6-arch-floor')).toBeNull();

    // Real 3D clay window renders as wall entity
    const moonWinEl = container.querySelector<HTMLElement>('[data-testid="v6-entity-v6-f3-win-moon"]');
    expect(moonWinEl).not.toBeNull();
    expect(moonWinEl?.dataset.layer).toBe('wall');
    expect(moonWinEl?.querySelector('img')?.getAttribute('src')).toBe('./art/cabin-v6/win-moon.webp');

    // Multi-foot shadow group for 4-legged desk & bed (3 ellipses: 2 foot + 1 body)
    const deskShadow = container.querySelector<HTMLElement>('[data-testid="v6-shadow-v6-f3-desk"]');
    expect(deskShadow).not.toBeNull();
    expect(deskShadow?.dataset.footprintMode).toBe('legs');
    expect(deskShadow?.querySelectorAll('[data-shadow-kind="foot"]').length).toBe(2);
    expect(deskShadow?.querySelectorAll('[data-shadow-kind="body"]').length).toBe(1);

    // Every floor & rug entity stays strictly below y = 60% baseboard, and floor sprites have 0 drop-shadow
    const entities = Array.from(container.querySelectorAll<HTMLElement>('.v6-entity'));
    expect(entities.length).toBeGreaterThanOrEqual(12);
    for (const el of entities) {
      const layer = el.dataset.layer;
      const yPct = Number(el.dataset.yPct);
      if (layer === 'floor' || layer === 'rug') {
        expect(yPct).toBeGreaterThanOrEqual(V6_FLOOR_HORIZON_Y_PCT);
      }
      if (layer === 'floor') {
        const imgStyle = el.querySelector('img')?.getAttribute('style') ?? '';
        expect(imgStyle).not.toContain('drop-shadow');
      }
    }

    // Minimal corner floating action dock has 4 circular buttons & 2 zone-jump buttons
    expect(container.querySelectorAll('[data-testid="v6-fab-dock"] .v6-fab-btn').length).toBe(4);
    expect(container.querySelectorAll('.v6-zone-jump-btn').length).toBe(2);

    // Open decorate drawer -> switch to "壁纸与氛围" -> switch real 3D backdrop + soft ambient tint
    const drawer = container.querySelector<HTMLElement>('[data-testid="v6-decorate-drawer"]')!;
    expect(drawer.className).toContain('is-collapsed');

    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-fab-decorate"]')!.click();
    });
    expect(drawer.className).not.toContain('is-collapsed');

    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-drawer-tab-surfaces"]')!.click();
    });

    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-backdrop-bd-1f-living"]')!.click();
    });
    await rerender();
    expect(currentState.starCabin.v6FloorThemes?.['floor-3']?.wallpaperId).toBe('bd-1f-living');
    expect(
      container.querySelector<HTMLImageElement>('[data-testid="v6-backdrop-img"]')?.getAttribute('src')
    ).toBe('./art/cabin-v6/bg-1f-living.webp');

    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-ambient-amb-cream-warm"]')!.click();
    });
    await rerender();
    expect(currentState.starCabin.v6FloorThemes?.['floor-3']?.flooringId).toBe('amb-cream-warm');
    expect(
      container.querySelector<HTMLElement>('[data-testid="v6-ambient-tint"]')?.dataset.ambientId
    ).toBe('amb-cream-warm');

    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-btn-exit-to-v5"]')!.click();
    });
    expect(onExit).toHaveBeenCalledTimes(1);

    await act(async () => {
      root.unmount();
    });
  });

  it('AC-V6-06：星月电梯切层持久化、人偶与萌宠跨层坐电梯、总览小地图直达与 Ready-to-Play / 清空双预设', async () => {
    const base = createInitialState(new Date('2026-12-19T14:00:00+08:00'));
    let currentState = {
      ...base,
      starCabin: migrateStarCabinToV6(base.starCabin!),
    };
    const root = createRoot(container);

    const rerender = async () => {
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
            onExitToV5={vi.fn()}
          />
        );
      });
    };

    await rerender();

    // 1. Right-edge Starry-Moon Glass Elevator switches to 4F and persists v6ActiveFloorId
    expect(container.querySelectorAll('[data-testid="v6-elevator-rail"] .v6-elevator-btn').length).toBe(4);
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-elevator-btn-floor-4"]')!.click();
    });
    await rerender();
    expect(currentState.starCabin.v6ActiveFloorId).toBe('floor-4');
    expect(
      container.querySelector<HTMLImageElement>('[data-testid="v6-backdrop-img"]')?.getAttribute('src')
    ).toBe('./art/cabin-v6/bg-4f-observatory.webp');
    expect(container.querySelector('[data-testid="v6-elevator-transition"]')).not.toBeNull();
    // 4F real 3D observatory window renders cleanly
    expect(
      container.querySelector('[data-testid="v6-entity-v6-f4-win-observatory"]')
    ).not.toBeNull();

    // 2. Pet cross-floor elevator ride (move 4F batcat to 1F via movePlacementToFloor)
    const batcat4f = container.querySelector<HTMLElement>('[data-testid="v6-entity-v6-f4-pet-batcat"]')!;
    expect(batcat4f).not.toBeNull();
    await act(async () => {
      firePointerTap(batcat4f, 11);
    });
    expect(container.querySelector('[data-testid="v6-popover-v6-f4-pet-batcat"]')).not.toBeNull();
    await act(async () => {
      container
        .querySelector<HTMLButtonElement>('[data-testid="v6-placement-elevator-v6-f4-pet-batcat-floor-1"]')!
        .click();
    });
    await rerender();
    expect(currentState.starCabin.v6ActiveFloorId).toBe('floor-1');
    expect(
      currentState.starCabin.v6Placements?.find((p) => p.instanceId === 'v6-f4-pet-batcat')?.floorId
    ).toBe('floor-1');
    expect(container.querySelector('[data-testid="v6-entity-v6-f4-pet-batcat"]')).not.toBeNull();
    expect(
      container.querySelector<HTMLImageElement>('[data-testid="v6-backdrop-img"]')?.getAttribute('src')
    ).toBe('./art/cabin-v6/bg-1f-living.webp');

    // 3. Top-bar Overview Minimap opens with 4 real 3D floor cards and jumps straight to 3F
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-btn-overview"]')!.click();
    });
    const modal = container.querySelector('[data-testid="v6-overview-modal"]');
    expect(modal).not.toBeNull();
    expect(modal?.querySelectorAll('.v6-overview-card').length).toBe(4);
    expect(modal?.querySelectorAll('.v6-overview-thumb').length).toBe(4);

    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-overview-floor-floor-3"]')!.click();
    });
    await rerender();
    expect(container.querySelector('[data-testid="v6-overview-modal"]')).toBeNull();
    expect(currentState.starCabin.v6ActiveFloorId).toBe('floor-3');

    // 4. 3D Doll cross-floor elevator ride (send berry from 3F to 2F)
    const berryDoll = container.querySelector<HTMLElement>('[data-testid="v6-doll-berry"]')!;
    expect(berryDoll).not.toBeNull();
    await act(async () => {
      firePointerTap(berryDoll, 12);
    });
    expect(container.querySelector('[data-testid="v6-doll-popover-berry"]')).not.toBeNull();
    await act(async () => {
      container
        .querySelector<HTMLButtonElement>('[data-testid="v6-doll-elevator-berry-floor-2"]')!
        .click();
    });
    await rerender();
    expect(currentState.starCabin.v6ActiveFloorId).toBe('floor-2');
    expect(container.querySelector('[data-testid="v6-doll-berry"]')).not.toBeNull();
    expect(
      container.querySelector<HTMLImageElement>('[data-testid="v6-backdrop-img"]')?.getAttribute('src')
    ).toBe('./art/cabin-v6/bg-2f-study.webp');

    // 5. Dual presets: empty current floor (persisted [] on floor-2 while other floors stay intact), then restore Ready-to-Play
    const otherFloorCountBefore = (currentState.starCabin.v6Placements ?? []).filter(
      (p) => p.floorId !== 'floor-2'
    ).length;

    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-fab-decorate"]')!.click();
    });
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-drawer-tab-presets"]')!.click();
    });
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-preset-empty-room"]')!.click();
    });
    await rerender();

    expect(
      (currentState.starCabin.v6Placements ?? []).filter((p) => p.floorId === 'floor-2').length
    ).toBe(0);
    expect(
      (currentState.starCabin.v6Placements ?? []).filter((p) => p.floorId !== 'floor-2').length
    ).toBe(otherFloorCountBefore);
    expect(container.querySelectorAll('.v6-entity').length).toBe(0);

    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-preset-ready-to-play"]')!.click();
    });
    await rerender();
    expect(
      (currentState.starCabin.v6Placements ?? []).filter((p) => p.floorId === 'floor-2').length
    ).toBeGreaterThanOrEqual(10);
    expect(container.querySelectorAll('.v6-entity').length).toBeGreaterThanOrEqual(10);

    await act(async () => {
      root.unmount();
    });
  });

  it('回归门禁（P1 #2 / P1 #3 / P2 #5）：切层中断拖拽零重复 ID、硬锁即时中断人偶拖拽、0 币抽屉禁白嫖付费 5★ 商品', async () => {
    const base = createInitialState(new Date('2026-12-19T14:00:00+08:00'));
    let currentState = {
      ...base,
      starCabin: migrateStarCabinToV6(base.starCabin!),
    };
    let lockedFlag = false;
    const onSwitchToMap = vi.fn();
    const root = createRoot(container);

    const rerender = async () => {
      await act(async () => {
        root.render(
          <V6PanoramicHouse
            state={currentState}
            dateKey="2026-12-19"
            isLocked={lockedFlag}
            onUpdateStarCabin={(updater: (prev: StarCabinState) => StarCabinState) => {
              currentState = {
                ...currentState,
                starCabin: updater(currentState.starCabin!),
              };
            }}
            onToggleCabinLamp={vi.fn()}
            onOpenShop={vi.fn()}
            onOpenWardrobe={vi.fn()}
            onSwitchToMap={onSwitchToMap}
            onExitToV5={vi.fn()}
          />
        );
      });
    };

    const dispatchPointer = (
      target: EventTarget,
      type: 'pointerdown' | 'pointermove' | 'pointerup',
      pointerId: number,
      x: number,
      y: number
    ) => {
      const ev = new Event(type, { bubbles: true, cancelable: true }) as PointerEvent;
      Object.defineProperties(ev, {
        pointerId: { value: pointerId },
        button: { value: 0 },
        pointerType: { value: 'touch' },
        clientX: { value: x },
        clientY: { value: y },
      });
      target.dispatchEvent(ev);
    };

    await rerender();

    // --- P2 #5: 0-coin starter account cannot pull unowned paid 4★/5★ shop items from drawer ---
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-fab-decorate"]')!.click();
    });
    expect(container.querySelector('[data-testid="v6-drawer-item-bed-devil-lace"]')).toBeNull();
    expect(container.querySelector('[data-testid="v6-drawer-item-vanity-berry"]')).toBeNull();
    expect(container.querySelector('[data-testid="v6-drawer-item-crystal-orrery"]')).toBeNull();
    expect(container.querySelector('[data-testid="v6-drawer-item-pet-batcat"]')).toBeNull();
    // Bundled G3 3D windows and starter items remain available
    expect(container.querySelector('[data-testid="v6-drawer-item-win-observatory"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="v6-drawer-item-win-garden"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="v6-drawer-item-desk-oak"]')).not.toBeNull();

    // --- P1 #2: Multi-touch drag on 3F + elevator switch to 1F aborts drag with ZERO duplicate instanceId ---
    const bed3f = container.querySelector<HTMLElement>('[data-testid="v6-entity-v6-f3-bed"]')!;
    expect(bed3f).not.toBeNull();
    await act(async () => {
      dispatchPointer(bed3f, 'pointerdown', 21, 300, 560);
      dispatchPointer(window, 'pointermove', 21, 460, 560);
    });
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="v6-elevator-btn-floor-1"]')!.click();
    });
    await rerender();
    await act(async () => {
      dispatchPointer(window, 'pointermove', 21, 540, 580);
      dispatchPointer(window, 'pointerup', 21, 540, 580);
    });
    await rerender();

    const allBedCopies = (currentState.starCabin.v6Placements ?? []).filter(
      (p) => p.instanceId === 'v6-f3-bed'
    );
    expect(allBedCopies.length).toBe(1);
    expect(allBedCopies[0]?.floorId).toBe('floor-3');

    // --- P1 #3: When daily decor gate is locked (!unlockInfo.unlocked) and time-bank hard lock triggers mid-doll-drag, doll drag aborts immediately ---
    currentState = {
      ...currentState,
      settings: {
        ...currentState.settings,
        cabinUnlockAfterLevels: 3,
      },
      starCabin: {
        ...currentState.starCabin!,
        v6ActiveFloorId: 'floor-3',
      },
    };
    await rerender();

    // Unlock-gate pill links to onSwitchToMap
    const gateBtn = container.querySelector<HTMLButtonElement>('[data-testid="v6-level-gate-pill"]')!;
    expect(gateBtn).not.toBeNull();
    await act(async () => {
      gateBtn.click();
    });
    expect(onSwitchToMap).toHaveBeenCalledTimes(1);

    const berryEl = container.querySelector<HTMLElement>('[data-testid="v6-doll-berry"]')!;
    const initialLeft = berryEl.style.left;
    await act(async () => {
      dispatchPointer(berryEl, 'pointerdown', 33, 400, 540);
      dispatchPointer(window, 'pointermove', 33, 440, 540);
    });

    // Time bank hits 00:00 mid-drag -> isLocked transitions false -> true
    lockedFlag = true;
    await rerender();

    await act(async () => {
      dispatchPointer(window, 'pointermove', 33, 720, 540);
      dispatchPointer(window, 'pointerup', 33, 720, 540);
    });
    await rerender();

    const berryAfterLock = container.querySelector<HTMLElement>('[data-testid="v6-doll-berry"]')!;
    expect(berryAfterLock.style.left).toBe(initialLeft);
    expect(container.querySelector('[data-testid="v6-doll-popover-berry"]')).toBeNull();

    await act(async () => {
      root.unmount();
    });
  });
});
