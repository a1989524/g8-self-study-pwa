import {
  CABIN_CATALOG,
  type ExpandedCabinItemDef,
  type ShopCategoryId,
} from './cabinCatalog';
import {
  DOLL_WARDROBE_CATALOG,
  type DollLayerSlot,
  type DollWardrobeItemDef,
} from '../core/dollRig';
import { resolveV6AssetEntry } from './v6AssetManifest';
import type { CabinTheme, GachaStarTier } from '../core/types';

export const C_V6_SHOP_SWATCH_DEFAULT = true;

/**
 * Capability gate for V6 Shop Swatch deduplicated view.
 * Defaults to enabled (true); supports `?v6swatch=0` emergency fallback to flat 600-card view.
 */
export function isV6ShopSwatchEnabled(): boolean {
  try {
    if (typeof window === 'undefined' || !window.location?.search) {
      return C_V6_SHOP_SWATCH_DEFAULT;
    }
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('v6swatch');
    if (raw === '0' || raw === 'false') {
      return false;
    }
    if (raw === '1' || raw === 'true') {
      return true;
    }
    return C_V6_SHOP_SWATCH_DEFAULT;
  } catch {
    return C_V6_SHOP_SWATCH_DEFAULT;
  }
}

export interface ShopSwatchVariant {
  id: string;
  kind: 'cabin' | 'wardrobe';
  name: string;
  description: string;
  priceCoins: number;
  starTier: GachaStarTier;
  shopCategoryId: ShopCategoryId;
  isAchievementExclusive: boolean;
  /** Primary hex color rendered inside the circular swatch dot. */
  swatchPrimary: string;
  /** Secondary hex color used for subtle dual-tone sheen on the swatch dot. */
  swatchSecondary: string;
  /** Concise Chinese colorway label shown on hover / active chip. */
  swatchLabel: string;
  /** For cabin items: cleaned V6 WebP asset path when available, falling back to legacy assetPath. */
  previewAssetPath?: string;
  /** Optional CSS filter preserving the exact colorway of expanded cabin variants. */
  visualFilter?: string;
  cabinItem?: ExpandedCabinItemDef;
  wardrobeItem?: DollWardrobeItemDef;
}

export interface ShopSwatchGroup {
  groupId: string;
  kind: 'cabin' | 'wardrobe';
  shopCategoryId: ShopCategoryId;
  /** Canonical base silhouette key (resolved V6 path for cabin, slot+style for wardrobe). */
  baseKey: string;
  /** Human-readable silhouette title shared by all colorways in this group. */
  baseTitle: string;
  /** Default selected variant ID when entering the shop (always prefers canonical/original colorway). */
  defaultVariantId: string;
  variants: readonly ShopSwatchVariant[];
}

export interface SwatchCoverageAuditResult {
  totalCabinSkus: number;
  totalWardrobeSkus: number;
  totalCoveredSkus: number;
  uniqueCoveredIds: number;
  expectedTotalSkus: number;
  missingIds: string[];
  duplicateIds: string[];
  cabinGroupCount: number;
  wardrobeGroupCount: number;
  totalGroupCount: number;
  cabinDedupeRatio: number;
  wardrobeDedupeRatio: number;
  overallDedupeRatio: number;
  isComplete600: boolean;
}

interface FilterColorMeta {
  label: string;
  primary: string;
  secondary: string;
}

/**
 * Exact 1:1 visual color mapping for the 15 palette presets in cabinCatalogExpanded.ts.
 */
const CABIN_FILTER_SWATCH_MAP: Readonly<Record<string, FilterColorMeta>> = {
  'hue-rotate(338deg) saturate(1.14) brightness(1.03)': {
    label: '樱粉奶霜',
    primary: '#F9A8D4',
    secondary: '#FFF1F2',
  },
  'hue-rotate(18deg) saturate(1.12) brightness(1.01)': {
    label: '香芋星雾',
    primary: '#C084FC',
    secondary: '#F3E8FF',
  },
  'hue-rotate(128deg) saturate(0.95) brightness(1.04)': {
    label: '海盐薄荷',
    primary: '#5EEAD4',
    secondary: '#CCFBF1',
  },
  'hue-rotate(312deg) saturate(1.16) brightness(1.03)': {
    label: '蜜桃乌龙',
    primary: '#FDBA74',
    secondary: '#FFF7ED',
  },
  'hue-rotate(38deg) saturate(1.25) brightness(0.92) contrast(1.06)': {
    label: '午夜莓果',
    primary: '#4C1D95',
    secondary: '#F472B6',
  },
  'hue-rotate(176deg) saturate(1.08) brightness(1.03)': {
    label: '极光冰蓝',
    primary: '#38BDF8',
    secondary: '#E0F2FE',
  },
  'hue-rotate(286deg) saturate(1.12) brightness(1.02)': {
    label: '焦糖布丁',
    primary: '#D97706',
    secondary: '#FEF3C7',
  },
  'hue-rotate(324deg) saturate(1.22) brightness(1.01)': {
    label: '玫瑰云霞',
    primary: '#F43F5E',
    secondary: '#FFE4E6',
  },
  'hue-rotate(84deg) saturate(1.04) brightness(1.05)': {
    label: '青提气泡',
    primary: '#4ADE80',
    secondary: '#DCFCE7',
  },
  'hue-rotate(204deg) saturate(0.92) brightness(1.04)': {
    label: '月光银蓝',
    primary: '#60A5FA',
    secondary: '#EFF6FF',
  },
  'hue-rotate(28deg) saturate(1.28) brightness(0.98)': {
    label: '紫晶幻梦',
    primary: '#9333EA',
    secondary: '#EDE9FE',
  },
  'hue-rotate(104deg) saturate(0.88) brightness(1.03)': {
    label: '抹茶奶绿',
    primary: '#34D399',
    secondary: '#ECFDF5',
  },
  'hue-rotate(228deg) saturate(1.12) brightness(1.02)': {
    label: '蓝莓酸奶',
    primary: '#6366F1',
    secondary: '#EEF2FF',
  },
  'hue-rotate(296deg) saturate(1.18) brightness(1.03)': {
    label: '琥珀蜂蜜',
    primary: '#F59E0B',
    secondary: '#FEF3C7',
  },
  'hue-rotate(348deg) saturate(1.24) brightness(0.99)': {
    label: '幻彩晚樱',
    primary: '#E11D48',
    secondary: '#FCE7F3',
  },
};

const CABIN_THEME_FALLBACK_SWATCH: Readonly<Record<CabinTheme, FilterColorMeta>> = {
  cream: { label: '奶油原色', primary: '#FCD34D', secondary: '#FFFBEB' },
  starry: { label: '星夜原色', primary: '#7C3AED', secondary: '#EDE9FE' },
  common: { label: '经典原色', primary: '#F472B6', secondary: '#FDF2F8' },
};

const CABIN_BASE_TITLE_MAP: Readonly<Record<string, string>> = {
  './art/cabin/room-cream.webp': '奶油木屋壁纸',
  './art/cabin/room-starry.webp': '星空观测壁纸',
  './art/cabin/room-sweetcool.webp': '甜酷丝绒壁纸',
  './art/cabin/room-living-candy.webp': '糖果客厅壁纸',
  './art/cabin/room-garden-terrace.webp': '玻璃花房壁纸',
  './art/cabin-v6/win-sunny.webp': '晴空云朵拱窗',
  './art/cabin-v6/win-moon.webp': '弯月星轨拱窗',
  './art/cabin-v6/shop-window-sakura.webp': '童话花瓣拱窗',
  './art/cabin-v6/bed-star.webp': '月亮软包睡窝',
  './art/cabin-v6/bed-devil-lace.webp': '甜酷蕾丝公主床',
  './art/cabin-v6/shop-bed-cloud-canopy.webp': '云朵纱幔架子床',
  './art/cabin-v6/shop-plush-bear-pile.webp': '毛绒小熊午睡堆',
  './art/cabin-v6/desk-oak.webp': '原木专注书桌',
  './art/cabin-v6/desk-nebula.webp': '星云探索书桌',
  './art/cabin-v6/shop-desk-sweetcool.webp': '甜酷双层工坊桌',
  './art/cabin-v6/shop-bookshelf-castle.webp': '城堡尖顶藏书柜',
  './art/cabin-v6/vanity-berry.webp': '甜酷魔镜梳妆台',
  './art/cabin-v6/shop-vanity-star.webp': '星光贝壳梳妆台',
  './art/cabin-v6/wardrobe-starry.webp': '双开梦幻大衣柜',
  './art/cabin-v6/shop-wardrobe-rack.webp': '精品裙装展示架',
  './art/cabin-v6/shop-mirror-heart.webp': '浮雕爱心挂镜',
  './art/cabin-v6/bed-cream.webp': '奶油云朵单人沙发',
  './art/cabin-v6/shop-sofa-cloud.webp': '软绵云朵双人沙发',
  './art/cabin-v6/shop-chair-egg.webp': '藤编星纱吊篮蛋椅',
  './art/cabin-v6/table-dessert.webp': '下午茶甜点圆桌',
  './art/cabin-v6/shop-boba-bar.webp': '波霸甜品饮品吧台',
  './art/cabin-v6/shop-tea-bar.webp': '双层下午茶手推车',
  './art/cabin-v6/plant-monstera.webp': '阔叶龟背竹盆栽',
  './art/cabin-v6/swing-star.webp': '星月藤编吊篮秋千',
  './art/cabin-v6/wall-shelf.webp': '壁挂绿植小书架',
  './art/cabin-v6/shop-fountain-garden.webp': '精灵拱门许愿喷泉',
  './art/cabin-v6/lamp-mushroom.webp': '森林小蘑菇台灯',
  './art/cabin-v6/lamp-planet.webp': '星环星球氛围灯',
  './art/cabin-v6/fireplace-cozy.webp': '暖焰壁炉装饰柜',
  './art/cabin-v6/shop-chandelier-star.webp': '星月垂坠水晶吊灯',
  './art/cabin-v6/shop-moon-lamp-floor.webp': '弯月流光落地灯',
  './art/cabin-v6/gramophone-retro.webp': '复古黑胶留声机',
  './art/cabin-v6/guitar-sweetcool.webp': '甜酷星夜电吉他',
  './art/cabin-v6/crystal-orrery.webp': '水晶星轨天文仪',
  './art/cabin-v6/shop-piano-pastel.webp': '马卡龙立式钢琴',
  './art/cabin-v6/shop-music-harp.webp': '星月鎏金竖琴',
  './art/cabin-v6/shop-art-easel.webp': '灵感彩绘木画架',
  './art/cabin-v6/shop-study-globe.webp': '星图古典地球仪',
  './art/cabin-v6/pet-cat.webp': '橘白小奶猫',
  './art/cabin-v6/pet-shiba.webp': '元气柴犬宝宝',
  './art/cabin-v6/pet-batcat.webp': '小恶魔蝠翼喵',
  './art/cabin-v6/pet-bunny.webp': '垂耳软绵小兔',
  './art/cabin-v6/pet-hamster.webp': '圆滚滚腮帮仓鼠',
  './art/cabin-v6/pet-fox.webp': '星尾小狐狸',
  './art/cabin-v6/cat-tree.webp': '云朵多层猫爬架',
  './art/cabin-v6/shop-pet-owl.webp': '博士小猫头鹰',
  './art/cabin-v6/shop-pet-redpanda.webp': '团子小熊猫',
  './art/cabin-v6/shop-aquarium-jelly.webp': '梦幻发光水母缸',
  './art/cabin-v6/rug-daisy.webp': '雏菊花瓣软地毯',
  './art/cabin-v6/rug-galaxy.webp': '星河银河圆地毯',
  './art/cabin-v6/shop-rug-starlight.webp': '星光蕾丝方地毯',
  './art/cabin-v6/wall-poster.webp': '星际探索手绘挂画',
  './art/cabin-v6/trophy-cabinet.webp': '全科荣誉陈列柜',
  './art/cabin-v6/gacha-booth.webp': '星光迷你扭蛋机台',
  './art/cabin-v6/trophy-mistake-mirror.webp': '明镜荣誉限定奖杯',
  './art/cabin-v6/trophy-star-hourglass.webp': '星砂时光限定奖杯',
};

/**
 * Maps the 42 legacy wardrobe IDs (which omit `styleVariant`) onto the exact
 * canonical silhouette keys shared with `EXPANDED_DOLL_WARDROBE_ITEMS`.
 */
const LEGACY_WARDROBE_STYLE_MAP: Readonly<Record<string, string>> = {
  // headwear
  'dw-head-devil-hood': 'devil_hood',
  'dw-head-moon-lace': 'lace_band',
  'dw-head-star-crown': 'crown',
  'dw-head-mint-headphones': 'headphones',
  'dw-head-amber-goggles': 'goggles',
  'dw-head-cream-beret': 'beret',
  // hair_front
  'dw-hairf-sweet-bangs': 'sweet_bangs',
  'dw-hairf-cream-curls': 'air_curls',
  'dw-hairf-starry-hime': 'hime_cut',
  // hair_back
  'dw-hairb-twintails': 'twintails',
  'dw-hairb-cream-waves': 'long_waves',
  'dw-hairb-short-bob': 'short_bob',
  'dw-hairb-starry-braids': 'starry_braids',
  // eyewear
  'dw-eye-heart-shades': 'heart_shades',
  'dw-eye-round-glasses': 'round_glasses',
  'dw-eye-star-bandage': 'star_bandage',
  'dw-eye-moon-monocle': 'moon_monocle',
  // neck
  'dw-neck-lace-choker': 'lace_choker',
  'dw-neck-peach-bow': 'ribbon_bow',
  'dw-neck-sun-scarf': 'cozy_scarf',
  // dress
  'dw-dress-devil-princess': 'princess_lace',
  'dw-dress-star-sailor': 'sailor_dress',
  'dw-dress-cream-puff': 'cream_puff',
  // top
  'dw-top-devil-tee': 'puff_tee',
  'dw-top-nebula-hoodie': 'nebula_hoodie',
  'dw-top-cream-cardigan': 'knit_cardigan',
  // bottom
  'dw-bot-puff-skirt': 'tiered_skirt',
  'dw-bot-plaid-skirt': 'plaid_skirt',
  'dw-bot-starry-shorts': 'pumpkin_shorts',
  // shoes
  'dw-shoe-mary-jane': 'mary_jane',
  'dw-shoe-cream-cloud': 'cloud_sneaker',
  'dw-shoe-star-boots': 'lace_boots',
  // back_wing
  'dw-back-bat-wings': 'bat_wings',
  'dw-back-heart-tail': 'heart_tail',
  'dw-back-star-cape': 'star_cape',
  // hand
  'dw-hand-star-wand': 'star_wand',
  'dw-hand-boba-tea': 'boba_tea',
  'dw-hand-star-guitar': 'star_guitar',
  'dw-hand-star-book': 'star_book',
  // aura
  'dw-aura-star-moon': 'star_moon',
  'dw-aura-sweet-hearts': 'sweet_hearts',
  'dw-aura-champion-halo': 'champion_halo',
};

const WARDROBE_STYLE_TITLE_MAP: Readonly<Record<string, string>> = {
  devil_hood: '小恶魔尖耳兜帽',
  bunny_hood: '软绵垂耳兔兜帽',
  witch_hat: '星月尖顶魔女帽',
  crown: '星光公主皇冠',
  lace_band: '蕾丝花边发箍',
  headphones: '星光头戴耳麦',
  beret: '文艺星徽贝雷帽',
  goggles: '探险双镜护目镜',
  sweet_bangs: '软萌碎齐刘海',
  air_curls: '轻盈空气微卷刘海',
  hime_cut: '星夜公主切刘海',
  side_swept: '温柔斜分刘海',
  braid_bangs: '细巧麻花编发刘海',
  twintails: '大波浪梦幻双马尾',
  long_waves: '柔顺星河长卷发',
  high_ponytail: '元气高扎马尾',
  odango_buns: '俏皮双丸子团子头',
  short_bob: '内扣短波波头',
  starry_braids: '星丝双麻花长辫',
  heart_shades: '甜酷心形墨镜',
  round_glasses: '细框学霸圆框镜',
  cat_glasses: '微翘猫眼眼镜',
  star_bandage: '萌趣脸颊创可贴',
  blush_gems: '眼下星钻面饰',
  moon_monocle: '星链复古单片镜',
  lace_choker: '蕾丝爱心颈环',
  ribbon_bow: '双层缎带大领结',
  cozy_scarf: '暖绒学院小围巾',
  pearl_necklace: '星语双层珍珠项链',
  bell_collar: '叮当猫铃铛项圈',
  princess_lace: '多层蕾丝公主裙',
  berry_lolita: '甜酷洛丽塔洋装',
  sailor_dress: '学院百褶水手裙',
  fairy_tulip: '花瓣层叠精灵裙',
  starlight_gown: '星河长纱礼服裙',
  cream_puff: '奶油蓬蓬蛋糕裙',
  puff_tee: '甜心泡泡袖短袖',
  sailor_blouse: '清透学院水手衬衫',
  nebula_hoodie: '星云宽松连帽卫衣',
  knit_cardigan: '暖糯针织开衫',
  capelet_top: '荷叶斗篷小上衣',
  plaid_skirt: '学院格纹百褶裙',
  tiered_skirt: '三层蛋糕蓬蓬短裙',
  ribbon_culottes: '高腰蝴蝶结裙裤',
  pumpkin_shorts: '蓬松星月南瓜短裤',
  mary_jane: '厚底蕾丝玛丽珍鞋',
  cloud_sneaker: '云朵厚底运动鞋',
  lace_boots: '系带甜酷小短靴',
  star_loafers: '学院星扣乐福鞋',
  ribbon_ballet: '丝带童话芭蕾舞鞋',
  bat_wings: '甜酷小恶魔蝠翼',
  fairy_wings: '半透水晶精灵蝶翼',
  angel_wings: '软绵小天使羽翼',
  ribbon_bow_back: '巨型飘带蝴蝶背结',
  heart_tail: '卷翘爱心小恶魔尾',
  star_cape: '星纱半透小披风',
  star_wand: '星月水晶魔法权杖',
  boba_tea: '奶盖珍珠波霸奶茶',
  plush_bear: '抱抱毛绒小熊玩偶',
  lantern_orb: '琉璃星尘手提灯笼',
  parasol_mini: '蕾丝荷叶迷你洋伞',
  star_guitar: '星夜心形电吉他',
  star_book: '星图典藏魔法手册',
  star_moon: '流光星月双轨光环',
  sweet_hearts: '粉紫爱心星阵光环',
  champion_halo: '学霸圣辉星芒光环',
  sakura_petals: '樱吹雪落瓣星阵',
  aurora_ribbons: '极光流彩星带光环',
  bubble_pearls: '梦幻珍珠彩泡光环',
};

function resolveCabinItemStarTier(item: ExpandedCabinItemDef): GachaStarTier {
  if (item.starTier === 3 || item.starTier === 4 || item.starTier === 5) {
    return item.starTier;
  }
  if (item.rarity === 'rare') {
    return item.priceCoins >= 50 ? 5 : 4;
  }
  return 3;
}

/**
 * Resolves the cleaned V6 sprite path when available so shop previews show zero-padding 3D art.
 */
export function resolveCabinPreviewAssetPath(legacyAssetPath: string): string {
  return resolveV6AssetEntry(legacyAssetPath)?.v6AssetPath ?? legacyAssetPath;
}

function resolveCabinSwatchMeta(item: ExpandedCabinItemDef): FilterColorMeta {
  if (item.visualFilter && CABIN_FILTER_SWATCH_MAP[item.visualFilter]) {
    return CABIN_FILTER_SWATCH_MAP[item.visualFilter]!;
  }
  return CABIN_THEME_FALLBACK_SWATCH[item.theme] ?? CABIN_THEME_FALLBACK_SWATCH.common;
}

function resolveWardrobeBaseStyle(item: DollWardrobeItemDef): string {
  return item.styleVariant ?? LEGACY_WARDROBE_STYLE_MAP[item.id] ?? item.id;
}

function deriveWardrobeColorLabel(name: string): string {
  const colorPrefixes = [
    '樱粉',
    '樱花',
    '樱雪',
    '香芋',
    '海盐',
    '薄荷',
    '蜜桃',
    '午夜',
    '黑莓',
    '紫莓',
    '极光',
    '焦糖',
    '可可',
    '玫瑰',
    '青提',
    '翡翠',
    '月华',
    '银月',
    '银丝',
    '紫晶',
    '紫金',
    '抹茶',
    '蓝莓',
    '晴空',
    '蜂蜜',
    '流金',
    '金星',
    '晚樱',
    '奶油',
    '薰衣草',
    '草莓',
    '星夜',
    '星穹',
    '穹顶',
    '甜酷',
    '琥珀',
    '暖阳',
    '黑紫',
    '人鱼',
  ];
  for (const prefix of colorPrefixes) {
    if (name.startsWith(prefix)) {
      return prefix;
    }
  }
  return name.slice(0, Math.min(4, name.length));
}

function toSafeGroupSlug(raw: string): string {
  return raw
    .replace(/^\.\/art\//, '')
    .replace(/\.webp$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-');
}

/**
 * Groups all 360 cabin catalog items by `(shopCategoryId, resolvedV6AssetPath)`
 * into deduplicated silhouette cards with clickable theme color swatches.
 */
export function buildCabinSwatchGroups(): ShopSwatchGroup[] {
  const bucketMap = new Map<
    string,
    {
      shopCategoryId: ShopCategoryId;
      baseKey: string;
      items: ExpandedCabinItemDef[];
    }
  >();

  for (const item of CABIN_CATALOG) {
    const shopCategoryId: ShopCategoryId = item.shopCategoryId ?? 'cat-decor';
    const baseKey = resolveCabinPreviewAssetPath(item.assetPath);
    const mapKey = `${shopCategoryId}::${baseKey}`;
    const existing = bucketMap.get(mapKey);
    if (existing) {
      existing.items.push(item);
    } else {
      bucketMap.set(mapKey, {
        shopCategoryId,
        baseKey,
        items: [item],
      });
    }
  }

  const groups: ShopSwatchGroup[] = [];
  for (const [, bucket] of bucketMap) {
    // Keep original/unfiltered items first (preserving exact legacy order such as pet-cat, pet-shiba)
    const ordered = [
      ...bucket.items.filter((it) => !it.visualFilter),
      ...bucket.items.filter((it) => Boolean(it.visualFilter)),
    ];

    const variants: ShopSwatchVariant[] = ordered.map((item) => {
      const swatchMeta = resolveCabinSwatchMeta(item);
      return {
        id: item.id,
        kind: 'cabin',
        name: item.name,
        description: item.description,
        priceCoins: item.priceCoins,
        starTier: resolveCabinItemStarTier(item),
        shopCategoryId: bucket.shopCategoryId,
        isAchievementExclusive: item.acquireMode === 'achievement',
        swatchPrimary: swatchMeta.primary,
        swatchSecondary: swatchMeta.secondary,
        swatchLabel: swatchMeta.label,
        previewAssetPath: bucket.baseKey,
        ...(item.visualFilter ? { visualFilter: item.visualFilter } : {}),
        cabinItem: item,
      };
    });

    const firstVariant = variants[0]!;
    const baseTitle =
      variants.length === 1
        ? firstVariant.name
        : CABIN_BASE_TITLE_MAP[bucket.baseKey] ?? firstVariant.name;

    groups.push({
      groupId: `sw-cabin-${bucket.shopCategoryId}-${toSafeGroupSlug(bucket.baseKey)}`,
      kind: 'cabin',
      shopCategoryId: bucket.shopCategoryId,
      baseKey: bucket.baseKey,
      baseTitle,
      defaultVariantId: firstVariant.id,
      variants,
    });
  }

  return groups;
}

/**
 * Groups all 240 doll wardrobe items by `(shopCategoryId, slot, canonicalStyleVariant)`
 * into deduplicated silhouette cards with real palette color swatches.
 */
export function buildWardrobeSwatchGroups(): ShopSwatchGroup[] {
  const bucketMap = new Map<
    string,
    {
      shopCategoryId: ShopCategoryId;
      slot: DollLayerSlot;
      styleKey: string;
      items: DollWardrobeItemDef[];
    }
  >();

  for (const item of DOLL_WARDROBE_CATALOG) {
    const shopCategoryId: ShopCategoryId = item.shopCategoryId ?? 'cat-headwear';
    const styleKey = resolveWardrobeBaseStyle(item);
    const mapKey = `${shopCategoryId}::${item.slot}::${styleKey}`;
    const existing = bucketMap.get(mapKey);
    if (existing) {
      existing.items.push(item);
    } else {
      bucketMap.set(mapKey, {
        shopCategoryId,
        slot: item.slot,
        styleKey,
        items: [item],
      });
    }
  }

  const groups: ShopSwatchGroup[] = [];
  for (const [, bucket] of bucketMap) {
    const variants: ShopSwatchVariant[] = bucket.items.map((item) => {
      const primary = item.primaryColor ?? item.swatchColors[0] ?? '#A855F7';
      const secondary = item.secondaryColor ?? item.swatchColors[1] ?? '#FBCFE8';
      return {
        id: item.id,
        kind: 'wardrobe',
        name: item.name,
        description: item.description,
        priceCoins: item.priceCoins,
        starTier: item.starTier,
        shopCategoryId: bucket.shopCategoryId,
        isAchievementExclusive: item.acquireMode === 'achievement',
        swatchPrimary: primary,
        swatchSecondary: secondary,
        swatchLabel: deriveWardrobeColorLabel(item.name),
        wardrobeItem: item,
      };
    });

    const firstVariant = variants[0]!;
    const baseTitle =
      variants.length === 1
        ? firstVariant.name
        : WARDROBE_STYLE_TITLE_MAP[bucket.styleKey] ?? firstVariant.name;

    groups.push({
      groupId: `sw-wardrobe-${bucket.shopCategoryId}-${bucket.slot}-${toSafeGroupSlug(bucket.styleKey)}`,
      kind: 'wardrobe',
      shopCategoryId: bucket.shopCategoryId,
      baseKey: `${bucket.slot}::${bucket.styleKey}`,
      baseTitle,
      defaultVariantId: firstVariant.id,
      variants,
    });
  }

  return groups;
}

/**
 * Returns all deduplicated swatch groups covering 100% of the 600 shop SKUs (360 cabin + 240 wardrobe).
 */
export function buildAllShopSwatchGroups(): ShopSwatchGroup[] {
  return [...buildCabinSwatchGroups(), ...buildWardrobeSwatchGroups()];
}

/**
 * Strict runtime/test self-audit guaranteeing 600/600 SKU coverage, 0 missing IDs, 0 duplicates,
 * and verifiable deduplication ratios.
 */
export function auditSwatchCoverage600(): SwatchCoverageAuditResult {
  const cabinGroups = buildCabinSwatchGroups();
  const wardrobeGroups = buildWardrobeSwatchGroups();
  const allGroups = [...cabinGroups, ...wardrobeGroups];

  const expectedIds = new Set<string>([
    ...CABIN_CATALOG.map((item) => item.id),
    ...DOLL_WARDROBE_CATALOG.map((item) => item.id),
  ]);

  const seenIds = new Set<string>();
  const duplicateIds: string[] = [];
  let totalCabinSkus = 0;
  let totalWardrobeSkus = 0;

  for (const group of allGroups) {
    for (const variant of group.variants) {
      if (group.kind === 'cabin') {
        totalCabinSkus += 1;
      } else {
        totalWardrobeSkus += 1;
      }
      if (seenIds.has(variant.id)) {
        duplicateIds.push(variant.id);
      } else {
        seenIds.add(variant.id);
      }
    }
  }

  const missingIds: string[] = [];
  for (const id of expectedIds) {
    if (!seenIds.has(id)) {
      missingIds.push(id);
    }
  }

  const totalCoveredSkus = totalCabinSkus + totalWardrobeSkus;
  const expectedTotalSkus = expectedIds.size;
  const cabinDedupeRatio =
    totalCabinSkus > 0 ? 1 - cabinGroups.length / totalCabinSkus : 0;
  const wardrobeDedupeRatio =
    totalWardrobeSkus > 0 ? 1 - wardrobeGroups.length / totalWardrobeSkus : 0;
  const overallDedupeRatio =
    totalCoveredSkus > 0 ? 1 - allGroups.length / totalCoveredSkus : 0;

  return {
    totalCabinSkus,
    totalWardrobeSkus,
    totalCoveredSkus,
    uniqueCoveredIds: seenIds.size,
    expectedTotalSkus,
    missingIds,
    duplicateIds,
    cabinGroupCount: cabinGroups.length,
    wardrobeGroupCount: wardrobeGroups.length,
    totalGroupCount: allGroups.length,
    cabinDedupeRatio,
    wardrobeDedupeRatio,
    overallDedupeRatio,
    isComplete600:
      expectedTotalSkus === 600 &&
      totalCabinSkus === 360 &&
      totalWardrobeSkus === 240 &&
      totalCoveredSkus === 600 &&
      seenIds.size === 600 &&
      missingIds.length === 0 &&
      duplicateIds.length === 0,
  };
}
