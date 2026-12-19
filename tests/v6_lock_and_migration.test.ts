import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PARENT_PIN,
  STORAGE_KEY,
  createInitialState,
  exportStateJson,
  hashParentPin,
  importStateJson,
  loadState,
  saveState,
  verifyParentPin,
} from '../src/core/storage';
import {
  DEFAULT_PLAY_TIME_RATIO,
  consumePlaySeconds,
  recordActiveStudySeconds,
} from '../src/core/timeBank';
import {
  DOLL_WARDROBE_CATALOG,
  equipDollLayer,
  getDollOutfitForCharacter,
} from '../src/core/dollRig';
import {
  CABIN_CATALOG,
  STARTER_CABIN_ITEM_IDS,
  cloneDefaultTownPlacements,
} from '../src/data/cabinCatalog';
import {
  V6_AMBIENT_NONE_ID,
  V6_AMBIENT_TINTS,
  V6_BACKDROP_THEMES,
  V6_FLOOR_DEFS,
  V6_FLOOR_HORIZON_Y_PCT,
  V6_LAYOUT_VERSION,
  V6_WORLD_HEIGHT,
  V6_WORLD_WIDTH,
  buildFloorResetPlacements,
  cloneDefaultV6Floor3Placements,
  getV6FloorReadyPreset,
  isV6BundledItemId,
  migrateStarCabinToV6,
  movePlacementToFloor,
  resolveV6FloorTheme,
  resolveV6ItemDef,
  rollbackV6ToV5Snapshot,
} from '../src/core/v6HouseMigration';
import {
  computeV6ShadowFootprints,
  findBestSurfaceSlotHit,
  getV6ParentTopWorldY,
  getV6PlacementRenderBoxPx,
  resolveV6PlacementWorldPct,
} from '../src/core/v6Physics';
import {
  V6_BACKDROP_ASSETS,
  resolveV6AssetEntry,
} from '../src/data/v6AssetManifest';
import { playElevatorChime } from '../src/core/soundEngine';
import {
  buyCabinItem,
  rollCabinGacha,
  toggleCabinLamp,
} from '../src/core/rewardEngine';

describe('[FEAT-V6-LOCK] G0 星屋存量核心行为特征锁（重构前基线）', () => {
  beforeEach(() => {
    window.localStorage.removeItem(STORAGE_KEY);
  });

  afterEach(() => {
    window.localStorage.removeItem(STORAGE_KEY);
  });

  it('锁定 600 SKU 商店规模、默认开局资产与加盐家长 PIN 安全边界', () => {
    expect(CABIN_CATALOG.length).toBe(360);
    expect(DOLL_WARDROBE_CATALOG.length).toBe(240);
    expect(STARTER_CABIN_ITEM_IDS).toEqual(['room-cream', 'win-sunny', 'desk-oak', 'acc-goggles']);
    expect(cloneDefaultTownPlacements().length).toBe(43);

    const pinHash = hashParentPin('4829');
    expect(pinHash.startsWith('fnv1a:')).toBe(true);
    expect(pinHash).not.toContain('4829');
    expect(verifyParentPin('4829', pinHash)).toBe(true);
    expect(verifyParentPin(DEFAULT_PARENT_PIN, pinHash)).toBe(false);
  });

  it('锁定存量 V5 存档（8 房坐标、已购扩展 SKU、12 槽人偶穿搭、5:1 时间银行）持久化与 JSON 备份往返零丢失', () => {
    const fixedNow = new Date('2026-12-16T10:00:00+08:00');
    const base = createInitialState(fixedNow);
    const dateKey = '2026-12-16';
    const expandedIds = CABIN_CATALOG.slice(-20).map((item) => item.id);
    const defaultPlacements = cloneDefaultTownPlacements();
    const berryOutfit = equipDollLayer(
      getDollOutfitForCharacter(base.starCabin?.dollOutfits, 'berry'),
      'dw-head-devil-hood',
      'headwear'
    );
    const bankAfterStudy = recordActiveStudySeconds(
      base.playTimeBank,
      300,
      DEFAULT_PLAY_TIME_RATIO,
      dateKey
    );
    const bankAfterPlay = consumePlaySeconds(
      bankAfterStudy,
      45,
      DEFAULT_PLAY_TIME_RATIO,
      dateKey
    );

    const richV5 = {
      ...base,
      parentPinHash: hashParentPin('7391'),
      playTimeBank: bankAfterPlay,
      starCabin: {
        ...base.starCabin!,
        ownedItemIds: Array.from(
          new Set([...(base.starCabin?.ownedItemIds ?? []), ...expandedIds])
        ),
        placements: defaultPlacements,
        dollOutfits: {
          ...(base.starCabin?.dollOutfits ?? {}),
          berry: berryOutfit,
        },
        activeDollId: 'berry',
        townLayoutVersion: 5,
      },
    };

    saveState(richV5);
    const reloaded = loadState(fixedNow);
    expect(reloaded.starCabin?.placements?.length).toBe(defaultPlacements.length);
    for (const id of expandedIds) {
      expect(reloaded.starCabin?.ownedItemIds).toContain(id);
    }
    expect(reloaded.starCabin?.dollOutfits?.['berry']?.equippedLayers['headwear']).toBe(
      'dw-head-devil-hood'
    );
    expect(reloaded.playTimeBank?.remainingPlaySec).toBe(120 + 60 - 45);
    expect(verifyParentPin('7391', reloaded.parentPinHash)).toBe(true);

    const exported = exportStateJson(reloaded);
    expect(exported).not.toContain('7391');
    const imported = importStateJson(exported);
    expect(imported.ok).toBe(true);
    if (!imported.ok) throw new Error(imported.error);
    expect(imported.state.starCabin?.placements?.length).toBe(defaultPlacements.length);
    expect(imported.state.starCabin?.ownedItemIds.length).toBe(
      reloaded.starCabin?.ownedItemIds.length
    );
  });
});

describe('[FEAT-V6-SCHEMA-MIG] G1 V6 无损可逆存档迁移与 600 SKU 权益映射合同（先红后绿）', () => {
  beforeEach(() => {
    window.localStorage.removeItem(STORAGE_KEY);
  });

  afterEach(() => {
    window.localStorage.removeItem(STORAGE_KEY);
  });

  it('全量 600 SKU 迁移零丢失、自动保存 V5 不可变快照、幂等升级且支持一键回退', () => {
    const base = createInitialState(new Date('2026-12-16T11:00:00+08:00'));
    const allCabinIds = CABIN_CATALOG.map((item) => item.id);
    const allWardrobeIds = DOLL_WARDROBE_CATALOG.map((item) => item.id);
    const v5Placements = cloneDefaultTownPlacements();

    const v5Cabin = {
      ...base.starCabin!,
      ownedItemIds: Array.from(new Set([...allCabinIds, ...allWardrobeIds])),
      placements: v5Placements,
      townLayoutVersion: 5,
    };

    const migratedOnce = migrateStarCabinToV6(v5Cabin);
    expect(migratedOnce.townLayoutVersion).toBe(V6_LAYOUT_VERSION);
    expect(migratedOnce.legacyPlacementsV5Backup?.length).toBe(v5Placements.length);
    expect(migratedOnce.v6Placements && migratedOnce.v6Placements.length).toBeGreaterThanOrEqual(15);

    // Every single one of the 600 SKUs survives migration losslessly
    const ownedSet = new Set(migratedOnce.ownedItemIds);
    for (const id of allCabinIds) {
      expect(ownedSet.has(id), `Missing cabin SKU after V6 migration: ${id}`).toBe(true);
    }
    for (const id of allWardrobeIds) {
      expect(ownedSet.has(id), `Missing wardrobe SKU after V6 migration: ${id}`).toBe(true);
    }

    // Zero floating items / zero rugs climbing walls: every floor & rug item sits strictly below baseboard
    for (const p of migratedOnce.v6Placements ?? []) {
      expect(Number.isFinite(p.xPct)).toBe(true);
      expect(Number.isFinite(p.yPct)).toBe(true);
      if (p.layer === 'floor' || p.layer === 'rug') {
        expect(p.yPct).toBeGreaterThanOrEqual(V6_FLOOR_HORIZON_Y_PCT);
      }
      if (p.layer === 'wall') {
        expect(p.yPct).toBeLessThanOrEqual(V6_FLOOR_HORIZON_Y_PCT);
      }
    }

    // Strictly idempotent on repeated migration and preserves original V5 backup untouched
    const mutatedAfterFirst = {
      ...migratedOnce,
      placements: v5Placements.slice(0, 2),
    };
    const migratedTwice = migrateStarCabinToV6(mutatedAfterFirst);
    expect(migratedTwice.legacyPlacementsV5Backup?.length).toBe(v5Placements.length);
    expect(migratedTwice.v6Placements).toEqual(migratedOnce.v6Placements);

    // Reversible rollback restores V5 placements without losing any owned items
    const rolledBack = rollbackV6ToV5Snapshot(migratedOnce);
    expect(rolledBack.townLayoutVersion).toBe(5);
    expect(rolledBack.placements?.length).toBe(v5Placements.length);
    expect(rolledBack.ownedItemIds.length).toBe(migratedOnce.ownedItemIds.length);
  });

  it('3F 行走骨架默认布局包含父子桌面叠放样例，且 storage 持久化与 JSON 备份完整往返', () => {
    const floor3Defaults = cloneDefaultV6Floor3Placements();
    const surfaceChildren = floor3Defaults.filter(
      (p) => p.layer === 'surface' && Boolean(p.parentInstanceId)
    );
    expect(surfaceChildren.length).toBeGreaterThanOrEqual(2);
    for (const child of surfaceChildren) {
      const parent = floor3Defaults.find((p) => p.instanceId === child.parentInstanceId);
      expect(parent, `Orphan surface child: ${child.instanceId}`).toBeDefined();
    }

    const base = createInitialState(new Date('2026-12-16T11:30:00+08:00'));
    const upgraded = {
      ...base,
      starCabin: migrateStarCabinToV6({
        ...base.starCabin!,
        placements: cloneDefaultTownPlacements(),
        townLayoutVersion: 5,
      }),
    };

    saveState(upgraded);
    const reloaded = loadState();
    expect(reloaded.starCabin?.townLayoutVersion).toBe(V6_LAYOUT_VERSION);
    expect(reloaded.starCabin?.v6Placements?.length).toBe(
      upgraded.starCabin.v6Placements?.length
    );
    expect(reloaded.starCabin?.legacyPlacementsV5Backup?.length).toBe(43);

    const exported = exportStateJson(reloaded);
    const imported = importStateJson(exported);
    expect(imported.ok).toBe(true);
    if (!imported.ok) throw new Error(imported.error);
    expect(imported.state.starCabin?.v6Placements?.length).toBe(
      upgraded.starCabin.v6Placements?.length
    );
    expect(imported.state.starCabin?.v6FloorThemes?.['floor-3']?.wallpaperId).toBeTruthy();
  });

  it('[P0 回归锁] 真实 toggleCabinLamp / buyCabinItem / rollCabinGacha 绝不清空 V6 布局、主题与 V5 快照', () => {
    const base = createInitialState(new Date('2026-12-16T12:00:00+08:00'));
    const migratedCabin = migrateStarCabinToV6({
      ...base.starCabin!,
      placements: cloneDefaultTownPlacements(),
      townLayoutVersion: 5,
    });
    const customCabin = {
      ...migratedCabin,
      v6FloorThemes: {
        ...(migratedCabin.v6FloorThemes ?? {}),
        'floor-3': { wallpaperId: 'wp-cream-macaron', flooringId: 'fl-milk-maple' },
      },
    };
    const stateV6 = {
      ...base,
      wallet: { ...base.wallet, coins: 999, gachaTokens: 5 },
      starCabin: customCabin,
    };

    const afterLamp = toggleCabinLamp(stateV6);
    expect(afterLamp.starCabin?.v6Placements).toEqual(customCabin.v6Placements);
    expect(afterLamp.starCabin?.legacyPlacementsV5Backup).toEqual(customCabin.legacyPlacementsV5Backup);
    expect(afterLamp.starCabin?.v6FloorThemes?.['floor-3']?.wallpaperId).toBe('wp-cream-macaron');
    expect(afterLamp.starCabin?.v6ActiveFloorId).toBe('floor-3');

    const buyRes = buyCabinItem(afterLamp, 'lamp-mushroom');
    expect(buyRes.ok).toBe(true);
    expect(buyRes.state.starCabin?.v6Placements).toEqual(customCabin.v6Placements);
    expect(buyRes.state.starCabin?.legacyPlacementsV5Backup).toEqual(customCabin.legacyPlacementsV5Backup);

    const gachaRes = rollCabinGacha(buyRes.state);
    expect(gachaRes.ok).toBe(true);
    expect(gachaRes.state.starCabin?.v6Placements).toEqual(customCabin.v6Placements);
    expect(gachaRes.state.starCabin?.legacyPlacementsV5Backup).toEqual(customCabin.legacyPlacementsV5Backup);
  });

  it('[P1/P2 回归锁] 空房状态迁移幂等不回填 + 导入损坏孤儿 surface 子项自动降级到地板带', () => {
    const base = createInitialState(new Date('2026-12-16T12:30:00+08:00'));
    const emptyV6 = {
      ...base.starCabin!,
      townLayoutVersion: 6,
      v6Placements: [],
      legacyPlacementsV5Backup: [],
      v6ActiveFloorId: 'floor-3' as const,
    };
    const remigrated = migrateStarCabinToV6(emptyV6);
    expect(remigrated.v6Placements).toEqual([]);
    expect(remigrated.legacyPlacementsV5Backup).toEqual([]);
    const rolledEmpty = rollbackV6ToV5Snapshot(remigrated);
    expect(rolledEmpty.placements).toEqual([]);

    // Corrupt backup with missing / self-referencing / cross-floor parentInstanceId
    const corruptState = {
      ...base,
      starCabin: {
        ...emptyV6,
        v6Placements: [
          {
            instanceId: 'orphan-1',
            itemId: 'lamp-planet',
            floorId: 'floor-3' as const,
            xPct: 50,
            yPct: 45,
            layer: 'surface' as const,
            parentInstanceId: 'missing-desk',
          },
          {
            instanceId: 'self-ref',
            itemId: 'lamp-mushroom',
            floorId: 'floor-3' as const,
            xPct: 40,
            yPct: 40,
            layer: 'surface' as const,
            parentInstanceId: 'self-ref',
          },
        ],
      },
    };
    saveState(corruptState);
    const sanitized = loadState();
    for (const p of sanitized.starCabin?.v6Placements ?? []) {
      expect(p.layer).toBe('floor');
      expect(p.parentInstanceId).toBeUndefined();
      expect(p.yPct).toBeGreaterThanOrEqual(V6_FLOOR_HORIZON_Y_PCT + 4);
    }
  });
});

describe('[FEAT-G3-4FLOORS] G3 四层 3D 实景大平层契约、预设、跨层电梯与多脚阴影测试', () => {
  it('锁定 1920x768 (2.5:1) 世界坐标、4 层元数据、4 张实景背景与 4 扇真实 3D 窗户注册', () => {
    expect(V6_WORLD_WIDTH).toBe(1920);
    expect(V6_WORLD_HEIGHT).toBe(768);
    expect(V6_FLOOR_HORIZON_Y_PCT).toBe(60);
    expect(V6_FLOOR_DEFS.map((f) => f.id)).toEqual(['floor-4', 'floor-3', 'floor-2', 'floor-1']);
    expect(V6_BACKDROP_THEMES.length).toBe(4);
    expect(V6_BACKDROP_ASSETS.length).toBe(4);
    expect(V6_AMBIENT_TINTS.length).toBe(4);

    for (const floor of V6_FLOOR_DEFS) {
      expect(floor.anchors.length).toBe(2);
      const resolved = resolveV6FloorTheme(undefined, floor.id);
      expect(resolved.backdrop.floorId).toBe(floor.id);
      expect(resolved.ambient).toBeUndefined();
      expect(resolved.ambientId).toBe(V6_AMBIENT_NONE_ID);
    }

    // Legacy CSS theme IDs gracefully upgrade to the floor's real 3D backdrop
    const upgradedTheme = resolveV6FloorTheme(
      { wallpaperId: 'wp-sweetcool-lilac', flooringId: 'fl-warm-oak' },
      'floor-2'
    );
    expect(upgradedTheme.backdrop.id).toBe('bd-2f-study');
    expect(upgradedTheme.ambient).toBeUndefined();

    // All 4 real 3D windows resolve cleanly via resolveV6ItemDef + resolveV6AssetEntry
    for (const winId of ['win-sunny', 'win-moon', 'win-observatory', 'win-garden']) {
      const def = resolveV6ItemDef(winId);
      expect(def, `Missing window def: ${winId}`).toBeDefined();
      const manifest = resolveV6AssetEntry(def!.assetPath);
      expect(manifest, `Missing window manifest: ${winId}`).toBeDefined();
    }
    expect(isV6BundledItemId('win-observatory')).toBe(true);
    expect(isV6BundledItemId('win-garden')).toBe(true);
    expect(isV6BundledItemId('win-sunny')).toBe(false);
  });

  it('全部 4 层 Ready-to-Play 预设饱满温馨、含真实 3D 窗户与桌面二次堆叠且零挡窗/零越界', () => {
    for (const floorId of ['floor-1', 'floor-2', 'floor-3', 'floor-4'] as const) {
      const preset = getV6FloorReadyPreset(floorId);
      expect(preset.length).toBeGreaterThanOrEqual(14);

      const windows = preset.filter(
        (p) => p.layer === 'wall' && resolveV6ItemDef(p.itemId)?.slot === 'window'
      );
      expect(windows.length, `Floor ${floorId} needs at least 1 real 3D window`).toBeGreaterThanOrEqual(1);

      const stacked = preset.filter((p) => p.layer === 'surface' && Boolean(p.parentInstanceId));
      expect(stacked.length, `Floor ${floorId} needs tabletop surface stacking`).toBeGreaterThanOrEqual(1);
      for (const child of stacked) {
        expect(preset.some((p) => p.instanceId === child.parentInstanceId)).toBe(true);
      }

      for (const p of preset) {
        expect(p.floorId).toBe(floorId);
        if (p.layer === 'floor' || p.layer === 'rug') {
          expect(p.yPct).toBeGreaterThanOrEqual(V6_FLOOR_HORIZON_Y_PCT + 4);
        }
        if (p.layer === 'wall') {
          expect(p.yPct).toBeLessThanOrEqual(V6_FLOOR_HORIZON_Y_PCT - 4);
        }
      }

      // Wall items (windows & shelves/posters) must never horizontally collide on the same floor
      const wallItems = preset.filter((p) => p.layer === 'wall');
      for (let i = 0; i < wallItems.length; i++) {
        for (let j = i + 1; j < wallItems.length; j++) {
          expect(Math.abs(wallItems[i]!.xPct - wallItems[j]!.xPct)).toBeGreaterThanOrEqual(14);
        }
      }
    }
  });

  it('buildFloorResetPlacements 支持单层一键恢复满屋或清空，且 movePlacementToFloor 连带子项安全跨层', () => {
    const all = [
      ...getV6FloorReadyPreset('floor-1'),
      ...getV6FloorReadyPreset('floor-2'),
      ...getV6FloorReadyPreset('floor-3'),
      ...getV6FloorReadyPreset('floor-4'),
    ];

    const emptiedF3 = buildFloorResetPlacements(all, 'floor-3', 'empty');
    expect(emptiedF3.filter((p) => p.floorId === 'floor-3')).toEqual([]);
    expect(emptiedF3.filter((p) => p.floorId === 'floor-1').length).toBeGreaterThan(10);
    expect(emptiedF3.filter((p) => p.floorId === 'floor-4').length).toBeGreaterThan(10);

    const restoredF3 = buildFloorResetPlacements(emptiedF3, 'floor-3', 'ready');
    expect(restoredF3.filter((p) => p.floorId === 'floor-3').length).toBe(
      getV6FloorReadyPreset('floor-3').length
    );

    // Move desk on 3F (which has 2 surface children) to 1F -> desk + both children follow together
    const movedDesk = movePlacementToFloor(restoredF3, 'v6-f3-desk', 'floor-1');
    const deskAfter = movedDesk.find((p) => p.instanceId === 'v6-f3-desk');
    const lampAfter = movedDesk.find((p) => p.instanceId === 'v6-f3-desk-lamp');
    const orreryAfter = movedDesk.find((p) => p.instanceId === 'v6-f3-desk-orrery');
    expect(deskAfter?.floorId).toBe('floor-1');
    expect(lampAfter?.floorId).toBe('floor-1');
    expect(orreryAfter?.floorId).toBe('floor-1');

    // Move a surface child alone to 2F -> detaches cleanly onto 2F floor and restores scale to 1
    const movedChildAlone = movePlacementToFloor(restoredF3, 'v6-f3-desk-lamp', 'floor-2');
    const soloLamp = movedChildAlone.find((p) => p.instanceId === 'v6-f3-desk-lamp');
    expect(soloLamp?.floorId).toBe('floor-2');
    expect(soloLamp?.layer).toBe('floor');
    expect(soloLamp?.parentInstanceId).toBeUndefined();
    expect(soloLamp?.scale).toBe(1);
    expect(soloLamp!.yPct).toBeGreaterThanOrEqual(V6_FLOOR_HORIZON_Y_PCT + 4);
  });

  it('[P1 #1 回归锁] 吊顶父件 swing-star 的表面槽位按顶锚点计算，落在画布内可见秋千垫位置且永不出屏', () => {
    const f1 = getV6FloorReadyPreset('floor-1');
    const swing = f1.find((p) => p.instanceId === 'v6-f1-swing')!;
    expect(swing.layer).toBe('ceiling');
    const swingDef = resolveV6ItemDef(swing.itemId)!;
    const swingManifest = resolveV6AssetEntry(swingDef.assetPath)!;
    const swingBox = getV6PlacementRenderBoxPx(swing, swingDef, swingManifest);

    // Ceiling parent top Y is anchored directly at yPct (not yPct - heightPx)
    const topY = getV6ParentTopWorldY(swing, swingBox, V6_WORLD_HEIGHT);
    expect(topY).toBeCloseTo((swing.yPct / 100) * V6_WORLD_HEIGHT, 1);

    const slot = swingManifest.surfaceSlots![0]!;
    const expectedSeatY = topY + slot.topYPct * swingBox.heightPx;
    expect(expectedSeatY).toBeGreaterThan(150);
    expect(expectedSeatY).toBeLessThan(V6_WORLD_HEIGHT * 0.6);

    // Dropping a pet directly on the visible swing cushion snaps accurately
    const swingCenterX = (swing.xPct / 100) * V6_WORLD_WIDTH;
    const hitOnSeat = findBestSurfaceSlotHit(
      'pet-bunny',
      swingCenterX,
      expectedSeatY,
      f1,
      undefined,
      V6_WORLD_WIDTH,
      V6_WORLD_HEIGHT
    );
    expect(hitOnSeat).not.toBeNull();
    expect(hitOnSeat!.parentInstanceId).toBe('v6-f1-swing');
    expect(hitOnSeat!.snapYPct).toBeGreaterThan(20);
    expect(hitOnSeat!.snapYPct).toBeLessThan(55);

    // Near the top edge of the stage (y=2px) must NEVER falsely snap to the swing cushion
    const hitNearTop = findBestSurfaceSlotHit(
      'pet-bunny',
      swingCenterX,
      2,
      f1,
      undefined,
      V6_WORLD_WIDTH,
      V6_WORLD_HEIGHT
    );
    expect(hitNearTop).toBeNull();

    // Resolving a child stacked on the ceiling swing produces positive visible world coordinates
    const stackedPet = {
      instanceId: 'test-swing-pet',
      itemId: 'pet-bunny',
      floorId: 'floor-1' as const,
      xPct: swing.xPct,
      yPct: 40,
      layer: 'surface' as const,
      parentInstanceId: swing.instanceId,
      surfaceSlotId: slot.id,
      surfaceU: 0.5,
    };
    const resolved = resolveV6PlacementWorldPct(
      stackedPet,
      { [swing.instanceId]: swing, [stackedPet.instanceId]: stackedPet },
      V6_WORLD_WIDTH,
      V6_WORLD_HEIGHT
    );
    expect(resolved.attachedToParent).toBe(true);
    expect(resolved.yPct).toBeGreaterThan(20);
    expect(resolved.yPct).toBeLessThan(55);
  });

  it('computeV6ShadowFootprints 为四脚家具生成脚底多椭圆接地影，墙面/吊顶/地毯返回空，且电梯音效安全运行', () => {
    const f3 = getV6FloorReadyPreset('floor-3');
    const bed = f3.find((p) => p.instanceId === 'v6-f3-bed')!;
    const bedDef = resolveV6ItemDef(bed.itemId)!;
    const bedManifest = resolveV6AssetEntry(bedDef.assetPath)!;
    expect(bedManifest.footprintMode).toBe('legs');

    const bedBox = getV6PlacementRenderBoxPx(bed, bedDef, bedManifest);
    const bedShadows = computeV6ShadowFootprints(bed, bedManifest, bedBox);
    const footShadows = bedShadows.filter((s) => s.kind === 'foot');
    expect(footShadows.length).toBe(2);
    expect(footShadows[0]!.cxPx).toBeLessThan(bedBox.widthPx * 0.35);
    expect(footShadows[1]!.cxPx).toBeGreaterThan(bedBox.widthPx * 0.65);

    const sofa = f3.find((p) => p.instanceId === 'v6-f3-sofa')!;
    expect(computeV6ShadowFootprints(sofa).length).toBe(2);

    const pet = f3.find((p) => p.instanceId === 'v6-f3-pet-cat')!;
    expect(computeV6ShadowFootprints(pet).length).toBe(1);

    const rug = f3.find((p) => p.instanceId === 'v6-f3-bed-rug')!;
    const win = f3.find((p) => p.instanceId === 'v6-f3-win-moon')!;
    expect(computeV6ShadowFootprints(rug)).toEqual([]);
    expect(computeV6ShadowFootprints(win)).toEqual([]);

    expect(() => playElevatorChime(true, 'up')).not.toThrow();
    expect(() => playElevatorChime(true, 'down')).not.toThrow();
    expect(() => playElevatorChime(false, 'up')).not.toThrow();
  });
});
