import type {
  CabinItemDef,
  StarCabinState,
  TownPlacement,
  V6FloorId,
  V6FloorSurfaceTheme,
  V6Placement,
  V6PlacementLayer,
} from './types';
import {
  CABIN_ITEM_BY_ID,
  STARTER_CABIN_ITEM_IDS,
  cloneDefaultTownPlacements,
} from '../data/cabinCatalog';
import { resolveV6AssetEntry } from '../data/v6AssetManifest';

export const V6_LAYOUT_VERSION = 6;
/** Unified 2.5:1 orthographic panoramic world width (1.88x iPad 1024px viewport; cozy and full, never empty) */
export const V6_WORLD_WIDTH = 1920;
/** Reference panoramic world height (native 1:1 on 1024x768 iPad; 60% wall + 40% 3D wood floor) */
export const V6_WORLD_HEIGHT = 768;
/** Backward-compatible aliases kept in sync with V6_WORLD_WIDTH / V6_WORLD_HEIGHT */
export const V6_FLOOR_WIDTH_PX = V6_WORLD_WIDTH;
export const V6_FLOOR_HEIGHT_PX = V6_WORLD_HEIGHT;
/** Unified continuous baseboard Y% across all 4 3D clay backdrops (0% perspective mismatch) */
export const V6_FLOOR_HORIZON_Y_PCT = 60;
/** Native pixel dimensions and object-position of the 4 full-bleed 3D clay room backdrop WebPs */
export const V6_BACKDROP_IMAGE_WIDTH = 1920;
export const V6_BACKDROP_IMAGE_HEIGHT = 768;
export const V6_BACKDROP_OBJECT_POSITION = '50% 50%';

/**
 * Bundled G3 real 3D clay windows registered outside the locked 360-item V5 catalog
 * so existing SKU counts remain invariant while every floor showcases bespoke 3D windows.
 */
export const V6_BUNDLED_ITEM_DEFS: readonly CabinItemDef[] = [
  {
    id: 'win-observatory',
    slot: 'window',
    category: 'furniture',
    theme: 'starry',
    name: '星穹观星大拱窗',
    description: '绕满暖光小灯串的梦幻拱形观星窗，窗外弯月与云朵静静流淌。',
    priceCoins: 0,
    rarity: 'starter',
    starTier: 5,
    acquireMode: 'starter',
    roomZone: 'wall',
    interactionKind: 'window',
    assetPath: './art/cabin-v6/win-observatory.webp',
    zIndex: 10,
    posPct: { left: 10, top: 8, width: 22 },
    interactQuote: '抬头看看窗外的金色弯月，今天学会的知识点也像星星一样亮晶晶！',
  },
  {
    id: 'win-garden',
    slot: 'window',
    category: 'furniture',
    theme: 'cream',
    name: '阳光奶油花房拱窗',
    description: '缀着薄荷常春藤叶的奶油圆拱窗，推开就是晴空白云与阳光花园。',
    priceCoins: 0,
    rarity: 'starter',
    starTier: 5,
    acquireMode: 'starter',
    roomZone: 'wall',
    interactionKind: 'window',
    assetPath: './art/cabin-v6/win-garden.webp',
    zIndex: 10,
    posPct: { left: 10, top: 8, width: 22 },
    interactQuote: '阳光穿过花房玻璃洒在木地板上，深呼吸一口气继续出发吧！',
  },
] as const;

export const V6_BUNDLED_ITEM_BY_ID: Readonly<Record<string, CabinItemDef>> = Object.fromEntries(
  V6_BUNDLED_ITEM_DEFS.map((item) => [item.id, item])
);

export function isV6BundledItemId(itemId: string): boolean {
  return Boolean(V6_BUNDLED_ITEM_BY_ID[itemId]);
}

/** Resolve any cabin item definition (360 V5 catalog items + G3 bundled 3D clay windows). */
export function resolveV6ItemDef(itemId: string): CabinItemDef | undefined {
  return CABIN_ITEM_BY_ID[itemId] ?? V6_BUNDLED_ITEM_BY_ID[itemId];
}

export interface V6BackdropTheme {
  id: string;
  name: string;
  imagePath: string;
  floorId: V6FloorId;
  horizonYPct: number;
}

export const V6_BACKDROP_THEMES: readonly V6BackdropTheme[] = [
  {
    id: 'bd-1f-living',
    name: '奶油糖果客厅与星光花园',
    imagePath: './art/cabin-v6/bg-1f-living.webp',
    floorId: 'floor-1',
    horizonYPct: 60,
  },
  {
    id: 'bd-2f-study',
    name: '星空学霸书房与音乐画室',
    imagePath: './art/cabin-v6/bg-2f-study.webp',
    floorId: 'floor-2',
    horizonYPct: 60,
  },
  {
    id: 'bd-3f-sweetcool',
    name: '甜酷星月公主大套房',
    imagePath: './art/cabin-v6/bg-3f-sweetcool.webp',
    floorId: 'floor-3',
    horizonYPct: 60,
  },
  {
    id: 'bd-4f-observatory',
    name: '星穹天文台与烘焙阁',
    imagePath: './art/cabin-v6/bg-4f-observatory.webp',
    floorId: 'floor-4',
    horizonYPct: 60,
  },
] as const;

export const V6_BACKDROP_BY_ID: Readonly<Record<string, V6BackdropTheme>> = Object.fromEntries(
  V6_BACKDROP_THEMES.map((b) => [b.id, b])
);

export const V6_AMBIENT_NONE_ID = 'amb-none';

export interface V6AmbientTint {
  id: string;
  name: string;
  color: string;
  opacity: number;
  blend: 'soft-light' | 'screen' | 'normal';
}

export const V6_AMBIENT_TINTS: readonly V6AmbientTint[] = [
  {
    id: 'amb-cream-warm',
    name: '奶油暖光',
    color: '#FFE4C2',
    opacity: 0.18,
    blend: 'soft-light',
  },
  {
    id: 'amb-lilac-dream',
    name: '梦幻淡紫',
    color: '#DEC6FF',
    opacity: 0.18,
    blend: 'soft-light',
  },
  {
    id: 'amb-star-blue',
    name: '星夜微蓝',
    color: '#9EC2FF',
    opacity: 0.2,
    blend: 'soft-light',
  },
  {
    id: 'amb-mint-day',
    name: '薄荷日光',
    color: '#C2F7E0',
    opacity: 0.16,
    blend: 'soft-light',
  },
] as const;

export const V6_AMBIENT_TINT_BY_ID: Readonly<Record<string, V6AmbientTint>> = Object.fromEntries(
  V6_AMBIENT_TINTS.map((t) => [t.id, t])
);

export interface V6FloorAnchor {
  id: string;
  label: string;
  subtitle: string;
  centerXPct: number;
  xStartPct: number;
  xEndPct: number;
}

export interface V6FloorDef {
  id: V6FloorId;
  floorNumber: 1 | 2 | 3 | 4;
  shortLabel: string;
  name: string;
  title: string;
  subtitle: string;
  defaultBackdropId: string;
  ambientColor: string;
  defaultTheme: V6FloorSurfaceTheme;
  anchors: readonly [V6FloorAnchor, V6FloorAnchor];
}

/** Ordered top-to-bottom (4F -> 3F -> 2F -> 1F) to match the right-side starlight glass elevator. */
export const V6_FLOOR_DEFS: readonly V6FloorDef[] = [
  {
    id: 'floor-4',
    floorNumber: 4,
    shortLabel: '4F',
    name: '星穹天文台与烘焙阁',
    title: '4F · 星穹天文台 × 梦幻烘焙阁',
    subtitle: '木屋梁观星窗与马卡龙甜品吧台',
    defaultBackdropId: 'bd-4f-observatory',
    ambientColor: '#EBD4FF',
    defaultTheme: { wallpaperId: 'bd-4f-observatory', flooringId: V6_AMBIENT_NONE_ID },
    anchors: [
      {
        id: 'a4-observatory',
        label: '星穹天文台',
        subtitle: '观星拱窗、月亮窝与星轨仪',
        centerXPct: 25,
        xStartPct: 0,
        xEndPct: 50,
      },
      {
        id: 'a4-bakery',
        label: '梦幻烘焙阁',
        subtitle: '波霸甜品吧、下午茶与彩球灯饰',
        centerXPct: 75,
        xStartPct: 50,
        xEndPct: 100,
      },
    ],
  },
  {
    id: 'floor-3',
    floorNumber: 3,
    shortLabel: '3F',
    name: '甜酷星月公主大套房',
    title: '3F · 甜酷星月公主卧室 × 魔法衣帽梳妆区',
    subtitle: '暖光串灯下的蕾丝公主床、魔镜梳妆台与星云书桌',
    defaultBackdropId: 'bd-3f-sweetcool',
    ambientColor: '#F3D9FF',
    defaultTheme: { wallpaperId: 'bd-3f-sweetcool', flooringId: V6_AMBIENT_NONE_ID },
    anchors: [
      {
        id: 'a3-bedroom',
        label: '星月公主卧室',
        subtitle: '蕾丝公主床、弯月拱窗与奶油沙发',
        centerXPct: 25,
        xStartPct: 0,
        xEndPct: 50,
      },
      {
        id: 'a3-closet',
        label: '魔法衣帽书桌区',
        subtitle: '双开星月衣柜、紫莓梳妆台与星云书桌',
        centerXPct: 75,
        xStartPct: 50,
        xEndPct: 100,
      },
    ],
  },
  {
    id: 'floor-2',
    floorNumber: 2,
    shortLabel: '2F',
    name: '星空学霸书房与音乐画室',
    title: '2F · 星空学霸书房 × 暖木音乐画室',
    subtitle: '满墙星辰专注学习区与马卡龙钢琴画架角',
    defaultBackdropId: 'bd-2f-study',
    ambientColor: '#BFD7FF',
    defaultTheme: { wallpaperId: 'bd-2f-study', flooringId: V6_AMBIENT_NONE_ID },
    anchors: [
      {
        id: 'a2-study',
        label: '星空学霸书房',
        subtitle: '原木学习桌、绿植书架与全科荣誉柜',
        centerXPct: 25,
        xStartPct: 0,
        xEndPct: 50,
      },
      {
        id: 'a2-studio',
        label: '音乐画室角',
        subtitle: '马卡龙钢琴、黑胶留声机与写生画架',
        centerXPct: 75,
        xStartPct: 50,
        xEndPct: 100,
      },
    ],
  },
  {
    id: 'floor-1',
    floorNumber: 1,
    shortLabel: '1F',
    name: '奶油糖果客厅与星光花园',
    title: '1F · 奶油糖果客厅 × 星光阳光花园',
    subtitle: '暖阳壁炉会客厅、扭蛋机与藤蔓花房萌宠角',
    defaultBackdropId: 'bd-1f-living',
    ambientColor: '#FFE8C8',
    defaultTheme: { wallpaperId: 'bd-1f-living', flooringId: V6_AMBIENT_NONE_ID },
    anchors: [
      {
        id: 'a1-living',
        label: '奶油糖果客厅',
        subtitle: '晴空拱窗、暖暖壁炉与甜品下午茶',
        centerXPct: 25,
        xStartPct: 0,
        xEndPct: 50,
      },
      {
        id: 'a1-garden',
        label: '星光阳光花园',
        subtitle: '奶油花房窗、猫爬架与月牙藤编吊椅',
        centerXPct: 75,
        xStartPct: 50,
        xEndPct: 100,
      },
    ],
  },
] as const;

export const V6_FLOOR_DEF_BY_ID: Readonly<Record<V6FloorId, V6FloorDef>> = Object.fromEntries(
  V6_FLOOR_DEFS.map((f) => [f.id, f])
) as Record<V6FloorId, V6FloorDef>;

/**
 * Resolve persisted `v6FloorThemes[floorId]` safely to a real 3D backdrop + optional ambient tint.
 * Gracefully upgrades legacy CSS wallpaper/flooring IDs (`wp-*`, `fl-*`) to the floor's 3D backdrop.
 */
export function resolveV6FloorTheme(
  theme: V6FloorSurfaceTheme | undefined,
  floorId: V6FloorId
): {
  backdrop: V6BackdropTheme;
  ambient: V6AmbientTint | undefined;
  backdropId: string;
  ambientId: string;
} {
  const floorDef = V6_FLOOR_DEF_BY_ID[floorId] ?? V6_FLOOR_DEF_BY_ID['floor-3'];
  const fallbackBackdrop = V6_BACKDROP_BY_ID[floorDef.defaultBackdropId] ?? V6_BACKDROP_THEMES[2]!;
  const backdrop =
    (theme?.wallpaperId ? V6_BACKDROP_BY_ID[theme.wallpaperId] : undefined) ?? fallbackBackdrop;
  const ambient =
    theme?.flooringId && theme.flooringId !== V6_AMBIENT_NONE_ID
      ? V6_AMBIENT_TINT_BY_ID[theme.flooringId]
      : undefined;
  return {
    backdrop,
    ambient,
    backdropId: backdrop.id,
    ambientId: ambient ? ambient.id : V6_AMBIENT_NONE_ID,
  };
}

export function getDefaultV6FloorThemes(): Record<V6FloorId, V6FloorSurfaceTheme> {
  return {
    'floor-1': { ...V6_FLOOR_DEF_BY_ID['floor-1'].defaultTheme },
    'floor-2': { ...V6_FLOOR_DEF_BY_ID['floor-2'].defaultTheme },
    'floor-3': { ...V6_FLOOR_DEF_BY_ID['floor-3'].defaultTheme },
    'floor-4': { ...V6_FLOOR_DEF_BY_ID['floor-4'].defaultTheme },
  };
}

/* --- Deprecated legacy CSS theme symbols retained temporarily for incremental UI migration --- */

export interface V6WallpaperDef {
  id: string;
  name: string;
  wallBg: string;
  wallPattern: string;
  wallPatternSize: string;
  wainscotBg: string;
  wainscotBorder: string;
  baseboardBg: string;
  archTrimColor: string;
}

export interface V6FlooringDef {
  id: string;
  name: string;
  floorBg: string;
  floorPattern: string;
  floorPatternSize: string;
  shadowTintRgb: string;
}

export interface V6FloorZoneMeta {
  id: string;
  label: string;
  subtitle: string;
  xStartPct: number;
  xEndPct: number;
  windowKind: 'starry-arch' | 'french-pane' | 'sunny-bay';
}

export interface V6FloorMeta {
  id: V6FloorId;
  floorNumber: 1 | 2 | 3 | 4;
  shortLabel: string;
  title: string;
  defaultTheme: V6FloorSurfaceTheme;
  zones: readonly V6FloorZoneMeta[];
}

export const V6_WALLPAPERS: readonly V6WallpaperDef[] = V6_BACKDROP_THEMES.map((b) => ({
  id: b.id,
  name: b.name,
  wallBg: 'transparent',
  wallPattern: 'none',
  wallPatternSize: 'auto',
  wainscotBg: 'transparent',
  wainscotBorder: 'transparent',
  baseboardBg: 'transparent',
  archTrimColor: 'transparent',
}));

export const V6_FLOORINGS: readonly V6FlooringDef[] = V6_AMBIENT_TINTS.map((t) => ({
  id: t.id,
  name: t.name,
  floorBg: t.color,
  floorPattern: 'none',
  floorPatternSize: 'auto',
  shadowTintRgb: '72, 48, 30',
}));

export const V6_WALLPAPER_BY_ID: Readonly<Record<string, V6WallpaperDef>> = Object.fromEntries(
  V6_WALLPAPERS.map((w) => [w.id, w])
);

export const V6_FLOORING_BY_ID: Readonly<Record<string, V6FlooringDef>> = Object.fromEntries(
  V6_FLOORINGS.map((f) => [f.id, f])
);

export const V6_FLOORS_META: readonly V6FloorMeta[] = V6_FLOOR_DEFS.map((d) => ({
  id: d.id,
  floorNumber: d.floorNumber,
  shortLabel: `${d.shortLabel} ${d.name}`,
  title: d.title,
  defaultTheme: d.defaultTheme,
  zones: d.anchors.map((a, idx) => ({
    id: a.id,
    label: a.label,
    subtitle: a.subtitle,
    xStartPct: a.xStartPct,
    xEndPct: a.xEndPct,
    windowKind: idx === 0 ? 'starry-arch' : 'sunny-bay',
  })),
}));

export const V6_FLOOR_BY_ID: Readonly<Record<V6FloorId, V6FloorMeta>> = Object.fromEntries(
  V6_FLOORS_META.map((f) => [f.id, f])
) as Record<V6FloorId, V6FloorMeta>;

/* --- Ready-to-Play V1 Blind-Box Diorama Presets for ALL 4 Floors (Zero window/shelf clashes) --- */

export const DEFAULT_V6_FLOOR1_PLACEMENTS: readonly V6Placement[] = [
  // Left zone (0..48%): 奶油糖果客厅
  {
    instanceId: 'v6-f1-win-sunny',
    itemId: 'win-sunny',
    floorId: 'floor-1',
    xPct: 16,
    yPct: 43,
    layer: 'wall',
    scale: 1.0,
  },
  {
    instanceId: 'v6-f1-living-rug',
    itemId: 'rug-daisy',
    floorId: 'floor-1',
    xPct: 24,
    yPct: 89,
    layer: 'rug',
    scale: 1.05,
  },
  {
    instanceId: 'v6-f1-sofa',
    itemId: 'bed-cream',
    floorId: 'floor-1',
    xPct: 16,
    yPct: 81,
    layer: 'floor',
    scale: 0.96,
  },
  {
    instanceId: 'v6-f1-fireplace',
    itemId: 'fireplace-cozy',
    floorId: 'floor-1',
    xPct: 33,
    yPct: 75,
    layer: 'floor',
    scale: 1.0,
  },
  {
    instanceId: 'v6-f1-mantel-lamp',
    itemId: 'lamp-mushroom',
    floorId: 'floor-1',
    xPct: 31,
    yPct: 55,
    layer: 'surface',
    scale: 0.68,
    parentInstanceId: 'v6-f1-fireplace',
    surfaceSlotId: 'mantel-top',
    surfaceU: 0.26,
  },
  {
    instanceId: 'v6-f1-mantel-hourglass',
    itemId: 'trophy-star-hourglass',
    floorId: 'floor-1',
    xPct: 35,
    yPct: 55,
    layer: 'surface',
    scale: 0.68,
    parentInstanceId: 'v6-f1-fireplace',
    surfaceSlotId: 'mantel-top',
    surfaceU: 0.74,
  },
  {
    instanceId: 'v6-f1-dessert-table',
    itemId: 'table-dessert',
    floorId: 'floor-1',
    xPct: 26,
    yPct: 91,
    layer: 'floor',
    scale: 0.92,
  },
  {
    instanceId: 'v6-f1-gacha',
    itemId: 'gacha-booth',
    floorId: 'floor-1',
    xPct: 43,
    yPct: 78,
    layer: 'floor',
    scale: 0.94,
  },
  {
    instanceId: 'v6-f1-pet-shiba',
    itemId: 'pet-shiba',
    floorId: 'floor-1',
    xPct: 10,
    yPct: 92,
    layer: 'floor',
    scale: 0.95,
  },
  // Right zone (52..100%): 星光阳光花园
  {
    instanceId: 'v6-f1-win-garden',
    itemId: 'win-garden',
    floorId: 'floor-1',
    xPct: 74,
    yPct: 44,
    layer: 'wall',
    scale: 1.06,
  },
  {
    instanceId: 'v6-f1-cat-tree',
    itemId: 'cat-tree',
    floorId: 'floor-1',
    xPct: 60,
    yPct: 77,
    layer: 'floor',
    scale: 0.96,
  },
  {
    instanceId: 'v6-f1-swing',
    itemId: 'swing-star',
    floorId: 'floor-1',
    xPct: 88,
    yPct: 4,
    layer: 'ceiling',
    scale: 0.96,
  },
  {
    instanceId: 'v6-f1-plant',
    itemId: 'plant-monstera',
    floorId: 'floor-1',
    xPct: 55,
    yPct: 88,
    layer: 'floor',
    scale: 0.92,
  },
  {
    instanceId: 'v6-f1-pet-bunny',
    itemId: 'pet-bunny',
    floorId: 'floor-1',
    xPct: 73,
    yPct: 89,
    layer: 'floor',
    scale: 0.96,
  },
  {
    instanceId: 'v6-f1-pet-fox',
    itemId: 'pet-fox',
    floorId: 'floor-1',
    xPct: 83,
    yPct: 91,
    layer: 'floor',
    scale: 0.94,
  },
];

export const DEFAULT_V6_FLOOR2_PLACEMENTS: readonly V6Placement[] = [
  // Left zone (0..48%): 星空学霸书房
  {
    instanceId: 'v6-f2-wall-shelf',
    itemId: 'wall-shelf',
    floorId: 'floor-2',
    xPct: 16,
    yPct: 37,
    layer: 'wall',
    scale: 1.0,
  },
  {
    instanceId: 'v6-f2-win-moon',
    itemId: 'win-moon',
    floorId: 'floor-2',
    xPct: 34,
    yPct: 43,
    layer: 'wall',
    scale: 1.0,
  },
  {
    instanceId: 'v6-f2-study-rug',
    itemId: 'rug-galaxy',
    floorId: 'floor-2',
    xPct: 24,
    yPct: 89,
    layer: 'rug',
    scale: 1.05,
  },
  {
    instanceId: 'v6-f2-desk',
    itemId: 'desk-oak',
    floorId: 'floor-2',
    xPct: 16,
    yPct: 78,
    layer: 'floor',
    scale: 1.02,
  },
  {
    instanceId: 'v6-f2-desk-lamp',
    itemId: 'lamp-planet',
    floorId: 'floor-2',
    xPct: 13,
    yPct: 60,
    layer: 'surface',
    scale: 0.74,
    parentInstanceId: 'v6-f2-desk',
    surfaceSlotId: 'desk-top',
    surfaceU: 0.22,
  },
  {
    instanceId: 'v6-f2-desk-mirror',
    itemId: 'trophy-mistake-mirror',
    floorId: 'floor-2',
    xPct: 19,
    yPct: 60,
    layer: 'surface',
    scale: 0.72,
    parentInstanceId: 'v6-f2-desk',
    surfaceSlotId: 'desk-top',
    surfaceU: 0.78,
  },
  {
    instanceId: 'v6-f2-trophy-cabinet',
    itemId: 'cabinet-honor-oak',
    floorId: 'floor-2',
    xPct: 45,
    yPct: 75,
    layer: 'floor',
    scale: 0.96,
  },
  {
    instanceId: 'v6-f2-pet-hamster',
    itemId: 'pet-hamster',
    floorId: 'floor-2',
    xPct: 28,
    yPct: 91,
    layer: 'floor',
    scale: 0.94,
  },
  // Right zone (52..100%): 音乐画室角
  {
    instanceId: 'v6-f2-poster',
    itemId: 'wall-poster',
    floorId: 'floor-2',
    xPct: 75,
    yPct: 38,
    layer: 'wall',
    scale: 1.02,
  },
  {
    instanceId: 'v6-f2-studio-rug',
    itemId: 'rug-daisy',
    floorId: 'floor-2',
    xPct: 76,
    yPct: 89,
    layer: 'rug',
    scale: 1.02,
  },
  {
    instanceId: 'v6-f2-piano',
    itemId: 'cat-hobby-pastel-piano',
    floorId: 'floor-2',
    xPct: 64,
    yPct: 77,
    layer: 'floor',
    scale: 1.0,
  },
  {
    instanceId: 'v6-f2-piano-gramo',
    itemId: 'gramophone-retro',
    floorId: 'floor-2',
    xPct: 66,
    yPct: 58,
    layer: 'surface',
    scale: 0.68,
    parentInstanceId: 'v6-f2-piano',
    surfaceSlotId: 'piano-top',
    surfaceU: 0.74,
  },
  {
    instanceId: 'v6-f2-guitar',
    itemId: 'guitar-sweetcool',
    floorId: 'floor-2',
    xPct: 78,
    yPct: 82,
    layer: 'floor',
    scale: 0.96,
  },
  {
    instanceId: 'v6-f2-easel',
    itemId: 'cat-hobby-artist-easel',
    floorId: 'floor-2',
    xPct: 89,
    yPct: 78,
    layer: 'floor',
    scale: 0.96,
  },
  {
    instanceId: 'v6-f2-pet-cat',
    itemId: 'pet-cat',
    floorId: 'floor-2',
    xPct: 72,
    yPct: 92,
    layer: 'floor',
    scale: 0.94,
  },
];

export const DEFAULT_V6_FLOOR3_PLACEMENTS: readonly V6Placement[] = [
  // Left zone (0..48%): 星月公主卧室
  {
    instanceId: 'v6-f3-win-moon',
    itemId: 'win-moon',
    floorId: 'floor-3',
    xPct: 35,
    yPct: 43,
    layer: 'wall',
    scale: 1.0,
  },
  {
    instanceId: 'v6-f3-bed-rug',
    itemId: 'rug-daisy',
    floorId: 'floor-3',
    xPct: 24,
    yPct: 89,
    layer: 'rug',
    scale: 1.04,
  },
  {
    instanceId: 'v6-f3-bed',
    itemId: 'bed-devil-lace',
    floorId: 'floor-3',
    xPct: 16,
    yPct: 77,
    layer: 'floor',
    scale: 1.0,
  },
  {
    instanceId: 'v6-f3-sofa',
    itemId: 'bed-cream',
    floorId: 'floor-3',
    xPct: 36,
    yPct: 85,
    layer: 'floor',
    scale: 0.92,
  },
  {
    instanceId: 'v6-f3-batcat',
    itemId: 'pet-batcat',
    floorId: 'floor-3',
    xPct: 25,
    yPct: 91,
    layer: 'floor',
    scale: 0.95,
  },
  // Right zone (52..100%): 魔法衣帽书桌区
  {
    instanceId: 'v6-f3-closet-rug',
    itemId: 'rug-galaxy',
    floorId: 'floor-3',
    xPct: 75,
    yPct: 89,
    layer: 'rug',
    scale: 1.04,
  },
  {
    instanceId: 'v6-f3-vanity',
    itemId: 'vanity-berry',
    floorId: 'floor-3',
    xPct: 59,
    yPct: 76,
    layer: 'floor',
    scale: 0.98,
  },
  {
    instanceId: 'v6-f3-vanity-lamp',
    itemId: 'lamp-mushroom',
    floorId: 'floor-3',
    xPct: 61,
    yPct: 58,
    layer: 'surface',
    scale: 0.72,
    parentInstanceId: 'v6-f3-vanity',
    surfaceSlotId: 'vanity-top',
    surfaceU: 0.8,
  },
  {
    instanceId: 'v6-f3-wardrobe',
    itemId: 'wardrobe-starry',
    floorId: 'floor-3',
    xPct: 72,
    yPct: 74,
    layer: 'floor',
    scale: 1.0,
  },
  {
    instanceId: 'v6-f3-wall-shelf',
    itemId: 'wall-shelf',
    floorId: 'floor-3',
    xPct: 86,
    yPct: 37,
    layer: 'wall',
    scale: 0.98,
  },
  {
    instanceId: 'v6-f3-desk',
    itemId: 'desk-nebula',
    floorId: 'floor-3',
    xPct: 86,
    yPct: 78,
    layer: 'floor',
    scale: 1.02,
  },
  {
    instanceId: 'v6-f3-desk-lamp',
    itemId: 'lamp-planet',
    floorId: 'floor-3',
    xPct: 83,
    yPct: 60,
    layer: 'surface',
    scale: 0.76,
    parentInstanceId: 'v6-f3-desk',
    surfaceSlotId: 'desk-top',
    surfaceU: 0.22,
  },
  {
    instanceId: 'v6-f3-desk-orrery',
    itemId: 'crystal-orrery',
    floorId: 'floor-3',
    xPct: 89,
    yPct: 60,
    layer: 'surface',
    scale: 0.72,
    parentInstanceId: 'v6-f3-desk',
    surfaceSlotId: 'desk-top',
    surfaceU: 0.78,
  },
  {
    instanceId: 'v6-f3-dessert-table',
    itemId: 'table-dessert',
    floorId: 'floor-3',
    xPct: 67,
    yPct: 90,
    layer: 'floor',
    scale: 0.9,
  },
  {
    instanceId: 'v6-f3-pet-cat',
    itemId: 'pet-cat',
    floorId: 'floor-3',
    xPct: 80,
    yPct: 92,
    layer: 'floor',
    scale: 0.94,
  },
  {
    instanceId: 'v6-f3-plant',
    itemId: 'plant-monstera',
    floorId: 'floor-3',
    xPct: 95,
    yPct: 81,
    layer: 'floor',
    scale: 0.92,
  },
];

export const DEFAULT_V6_FLOOR4_PLACEMENTS: readonly V6Placement[] = [
  // Left zone (0..48%): 星穹天文台
  {
    instanceId: 'v6-f4-win-observatory',
    itemId: 'win-observatory',
    floorId: 'floor-4',
    xPct: 25,
    yPct: 45,
    layer: 'wall',
    scale: 1.08,
  },
  {
    instanceId: 'v6-f4-obs-rug',
    itemId: 'rug-galaxy',
    floorId: 'floor-4',
    xPct: 25,
    yPct: 89,
    layer: 'rug',
    scale: 1.06,
  },
  {
    instanceId: 'v6-f4-moon-bed',
    itemId: 'bed-star',
    floorId: 'floor-4',
    xPct: 12,
    yPct: 80,
    layer: 'floor',
    scale: 0.96,
  },
  {
    instanceId: 'v6-f4-desk-obs',
    itemId: 'desk-nebula',
    floorId: 'floor-4',
    xPct: 39,
    yPct: 78,
    layer: 'floor',
    scale: 0.98,
  },
  {
    instanceId: 'v6-f4-obs-orrery',
    itemId: 'crystal-orrery',
    floorId: 'floor-4',
    xPct: 37,
    yPct: 60,
    layer: 'surface',
    scale: 0.78,
    parentInstanceId: 'v6-f4-desk-obs',
    surfaceSlotId: 'desk-top',
    surfaceU: 0.28,
  },
  {
    instanceId: 'v6-f4-obs-lamp',
    itemId: 'lamp-planet',
    floorId: 'floor-4',
    xPct: 42,
    yPct: 60,
    layer: 'surface',
    scale: 0.72,
    parentInstanceId: 'v6-f4-desk-obs',
    surfaceSlotId: 'desk-top',
    surfaceU: 0.76,
  },
  {
    instanceId: 'v6-f4-pet-batcat',
    itemId: 'pet-batcat',
    floorId: 'floor-4',
    xPct: 25,
    yPct: 90,
    layer: 'floor',
    scale: 0.96,
  },
  // Right zone (52..100%): 梦幻烘焙阁
  {
    instanceId: 'v6-f4-win-sunny',
    itemId: 'win-sunny',
    floorId: 'floor-4',
    xPct: 76,
    yPct: 45,
    layer: 'wall',
    scale: 0.98,
  },
  {
    instanceId: 'v6-f4-bakery-rug',
    itemId: 'rug-daisy',
    floorId: 'floor-4',
    xPct: 76,
    yPct: 89,
    layer: 'rug',
    scale: 1.04,
  },
  {
    instanceId: 'v6-f4-boba-bar',
    itemId: 'cat-dessert-boba-bar',
    floorId: 'floor-4',
    xPct: 61,
    yPct: 77,
    layer: 'floor',
    scale: 0.98,
  },
  {
    instanceId: 'v6-f4-boba-lamp',
    itemId: 'lamp-mushroom',
    floorId: 'floor-4',
    xPct: 59,
    yPct: 58,
    layer: 'surface',
    scale: 0.68,
    parentInstanceId: 'v6-f4-boba-bar',
    surfaceSlotId: 'bar-top',
    surfaceU: 0.24,
  },
  {
    instanceId: 'v6-f4-dessert-table',
    itemId: 'table-dessert',
    floorId: 'floor-4',
    xPct: 76,
    yPct: 89,
    layer: 'floor',
    scale: 0.96,
  },
  {
    instanceId: 'v6-f4-sofa',
    itemId: 'bed-cream',
    floorId: 'floor-4',
    xPct: 90,
    yPct: 80,
    layer: 'floor',
    scale: 0.92,
  },
  {
    instanceId: 'v6-f4-pet-bunny',
    itemId: 'pet-bunny',
    floorId: 'floor-4',
    xPct: 84,
    yPct: 92,
    layer: 'floor',
    scale: 0.94,
  },
];

const V6_FLOOR_PRESETS_MAP: Readonly<Record<V6FloorId, readonly V6Placement[]>> = {
  'floor-1': DEFAULT_V6_FLOOR1_PLACEMENTS,
  'floor-2': DEFAULT_V6_FLOOR2_PLACEMENTS,
  'floor-3': DEFAULT_V6_FLOOR3_PLACEMENTS,
  'floor-4': DEFAULT_V6_FLOOR4_PLACEMENTS,
};

/** Return a fresh cloned Ready-to-Play diorama preset for any of the 4 floors. */
export function getV6FloorReadyPreset(floorId: V6FloorId): V6Placement[] {
  const src = V6_FLOOR_PRESETS_MAP[floorId] ?? DEFAULT_V6_FLOOR3_PLACEMENTS;
  return src.map((p) => ({ ...p }));
}

export function cloneDefaultV6Floor3Placements(): V6Placement[] {
  return getV6FloorReadyPreset('floor-3');
}

export function cloneAllDefaultV6Placements(): V6Placement[] {
  return [
    ...getV6FloorReadyPreset('floor-1'),
    ...getV6FloorReadyPreset('floor-2'),
    ...getV6FloorReadyPreset('floor-3'),
    ...getV6FloorReadyPreset('floor-4'),
  ];
}

/**
 * Reset a single floor cleanly to either its Ready-to-Play preset or an empty canvas (`[]`),
 * leaving all other 3 floors untouched.
 */
export function buildFloorResetPlacements(
  placements: readonly V6Placement[],
  floorId: V6FloorId,
  mode: 'ready' | 'empty'
): V6Placement[] {
  const others = placements.filter((p) => p.floorId !== floorId).map((p) => ({ ...p }));
  if (mode === 'empty') {
    return others;
  }
  return [...others, ...getV6FloorReadyPreset(floorId)];
}

/**
 * Move an item (pet, furniture, or prop) together with any stacked surface children
 * to `targetFloorId` via the starlight elevator, finding a clear landing slot.
 */
export function movePlacementToFloor(
  placements: readonly V6Placement[],
  instanceId: string,
  targetFloorId: V6FloorId
): V6Placement[] {
  const target = placements.find((p) => p.instanceId === instanceId);
  if (!target || target.floorId === targetFloorId) {
    return placements.map((p) => ({ ...p }));
  }

  const targetFloorItems = placements.filter((p) => p.floorId === targetFloorId);
  const nextLayer: V6PlacementLayer =
    target.layer === 'surface' ? inferV6LayerForItem(target.itemId) : target.layer;

  // Pick a visible, uncluttered landing spot near the middle of the target floor
  const candidateXs = [28, 72, 42, 58, 20, 80, 34, 66];
  const landingX =
    candidateXs.find(
      (cx) =>
        !targetFloorItems.some(
          (other) => other.layer === nextLayer && Math.abs(other.xPct - cx) < 7
        )
    ) ?? clampNum(target.xPct, 16, 84);
  const defaultY =
    nextLayer === 'ceiling'
      ? 6
      : nextLayer === 'wall'
        ? 42
        : nextLayer === 'rug'
          ? 88
          : 86;
  const clampedLanding = clampV6PlacementCoords(nextLayer, landingX, defaultY);

  return placements.map((p) => {
    if (p.instanceId === instanceId) {
      const moved: V6Placement = {
        ...p,
        floorId: targetFloorId,
        layer: nextLayer,
        xPct: clampedLanding.xPct,
        yPct: clampedLanding.yPct,
      };
      if (target.layer === 'surface') {
        moved.scale = 1;
        delete moved.parentInstanceId;
        delete moved.surfaceSlotId;
        delete moved.surfaceU;
      }
      return moved;
    }
    if (p.parentInstanceId === instanceId) {
      return {
        ...p,
        floorId: targetFloorId,
        xPct: clampedLanding.xPct,
        yPct: clampedLanding.yPct,
      };
    }
    return { ...p };
  });
}

const V5_ROOM_TO_V6_FLOOR_AND_SPAN: Readonly<
  Record<string, { floorId: V6FloorId; xMin: number; xMax: number }>
> = {
  'room-living': { floorId: 'floor-1', xMin: 6, xMax: 46 },
  'room-garden': { floorId: 'floor-1', xMin: 54, xMax: 94 },
  'room-study': { floorId: 'floor-2', xMin: 6, xMax: 46 },
  'room-studio': { floorId: 'floor-2', xMin: 54, xMax: 94 },
  'room-bedroom': { floorId: 'floor-3', xMin: 6, xMax: 46 },
  'room-closet': { floorId: 'floor-3', xMin: 54, xMax: 94 },
  'room-observatory': { floorId: 'floor-4', xMin: 6, xMax: 46 },
  'room-bakery': { floorId: 'floor-4', xMin: 54, xMax: 94 },
};

function clampNum(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function inferV6LayerForItem(itemId: string): V6PlacementLayer {
  const def = resolveV6ItemDef(itemId);
  if (!def) return 'floor';
  const manifest = resolveV6AssetEntry(def.assetPath);
  if (manifest?.zoneHint === 'ceiling') return 'ceiling';
  if (def.roomZone === 'rug') return 'rug';
  if (def.roomZone === 'wall') return 'wall';
  return 'floor';
}

export function clampV6PlacementCoords(
  layer: V6PlacementLayer,
  xPct: number,
  yPct: number
): { xPct: number; yPct: number } {
  const safeX = Math.round(clampNum(xPct, 4, 96) * 10) / 10;
  if (layer === 'ceiling') {
    return { xPct: safeX, yPct: Math.round(clampNum(yPct, 0, 22) * 10) / 10 };
  }
  if (layer === 'wall') {
    return {
      xPct: safeX,
      yPct: Math.round(clampNum(yPct, 14, V6_FLOOR_HORIZON_Y_PCT - 4) * 10) / 10,
    };
  }
  if (layer === 'rug') {
    // 80% * 768 = 614px; max rug height 140px -> top edge stays at >= 474px > 461px baseboard (0% wall climb)
    return { xPct: safeX, yPct: Math.round(clampNum(yPct, 80, 95) * 10) / 10 };
  }
  if (layer === 'surface') {
    return { xPct: safeX, yPct: Math.round(clampNum(yPct, 16, 92) * 10) / 10 };
  }
  // floor lane: strictly below baseboard y = 60% (64%..95% gives generous 31% vertical depth)
  return {
    xPct: safeX,
    yPct: Math.round(clampNum(yPct, V6_FLOOR_HORIZON_Y_PCT + 4, 95) * 10) / 10,
  };
}

function mapLegacyPlacementToV6(p: TownPlacement): V6Placement {
  const mapping = V5_ROOM_TO_V6_FLOOR_AND_SPAN[p.roomId] ?? {
    floorId: 'floor-1' as V6FloorId,
    xMin: 8,
    xMax: 92,
  };
  const layer = inferV6LayerForItem(p.itemId);
  const mappedX =
    mapping.xMin + (clampNum(p.xPct, 0, 100) / 100) * (mapping.xMax - mapping.xMin);
  // Remap V5 floor range (64..96) cleanly into V6 generous floor depth (68..93)
  const rawY =
    layer === 'rug'
      ? 88
      : layer === 'wall'
        ? clampNum(p.yPct, 18, 52)
        : layer === 'ceiling'
          ? 6
          : 68 + ((clampNum(p.yPct, 64, 96) - 64) / 32) * 24;
  const clamped = clampV6PlacementCoords(layer, mappedX, rawY);
  return {
    instanceId: `v6-mig-${p.instanceId}`,
    itemId: p.itemId,
    floorId: mapping.floorId,
    xPct: clamped.xPct,
    yPct: clamped.yPct,
    layer,
    ...(p.scale !== undefined ? { scale: clampNum(p.scale, 0.5, 1.8) } : {}),
    ...(p.flipped !== undefined ? { flipped: p.flipped } : {}),
  };
}

/**
 * Idempotent, lossless, reversible V5 -> V6/G3 Star Cabin migration.
 * - Captures `legacyPlacementsV5Backup` once without ever overwriting it.
 * - Preserves 100% of `ownedItemIds` (all 600 legacy + expanded SKUs).
 * - Seeds all 4 floors (floor-1..floor-4) with Ready-to-Play 3D diorama presets
 *   (including real 3D windows and tabletop surface stacking) while carrying over
 *   any custom non-starter user placements safely below the y=60% baseboard line.
 */
export function migrateStarCabinToV6(cabin: StarCabinState): StarCabinState {
  const safeOwned = Array.from(new Set([...STARTER_CABIN_ITEM_IDS, ...cabin.ownedItemIds]));

  if (
    Array.isArray(cabin.v6Placements) &&
    Array.isArray(cabin.legacyPlacementsV5Backup)
  ) {
    return {
      ...cabin,
      ownedItemIds: safeOwned,
      townLayoutVersion: V6_LAYOUT_VERSION,
      v6FloorThemes: {
        ...getDefaultV6FloorThemes(),
        ...(cabin.v6FloorThemes ?? {}),
      },
      v6ActiveFloorId: cabin.v6ActiveFloorId ?? 'floor-3',
    };
  }

  const v5Snapshot: TownPlacement[] =
    cabin.legacyPlacementsV5Backup !== undefined
      ? cabin.legacyPlacementsV5Backup.map((p) => ({ ...p }))
      : cabin.placements !== undefined
        ? cabin.placements.map((p) => ({ ...p }))
        : cloneDefaultTownPlacements();

  const curatedAll = cloneAllDefaultV6Placements();
  const curatedItemsByFloor = new Map<V6FloorId, Set<string>>();
  for (const p of curatedAll) {
    let set = curatedItemsByFloor.get(p.floorId);
    if (!set) {
      set = new Set<string>();
      curatedItemsByFloor.set(p.floorId, set);
    }
    set.add(p.itemId);
  }

  // Carry over every custom user-placed non-starter V5 item onto its matching floor
  const customMigrated: V6Placement[] = [];
  for (const legacy of v5Snapshot) {
    if (legacy.instanceId.startsWith('init-')) {
      continue;
    }
    const mapped = mapLegacyPlacementToV6(legacy);
    if (curatedItemsByFloor.get(mapped.floorId)?.has(mapped.itemId)) {
      continue;
    }
    customMigrated.push(mapped);
  }

  return {
    ...cabin,
    ownedItemIds: safeOwned,
    townLayoutVersion: V6_LAYOUT_VERSION,
    legacyPlacementsV5Backup: v5Snapshot,
    v6Placements: [...curatedAll, ...customMigrated],
    v6FloorThemes: {
      ...getDefaultV6FloorThemes(),
      ...(cabin.v6FloorThemes ?? {}),
    },
    v6ActiveFloorId: cabin.v6ActiveFloorId ?? 'floor-3',
  };
}

/**
 * One-click reversible rollback: restores V5 placements from `legacyPlacementsV5Backup`
 * while preserving every item the student purchased after upgrading.
 */
export function rollbackV6ToV5Snapshot(cabin: StarCabinState): StarCabinState {
  const restored =
    cabin.legacyPlacementsV5Backup !== undefined
      ? cabin.legacyPlacementsV5Backup.map((p) => ({ ...p }))
      : cabin.placements !== undefined
        ? cabin.placements.map((p) => ({ ...p }))
        : cloneDefaultTownPlacements();

  return {
    ...cabin,
    placements: restored,
    townLayoutVersion: 5,
  };
}
