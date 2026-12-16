import type { DollOutfitState, GachaStarTier } from './types';
import type { WardrobeShopCategoryId } from '../data/cabinCatalogExpanded';
import {
  EXPANDED_DOLL_WARDROBE_ITEMS,
  resolveWardrobeShopCategory,
} from '../data/dollCatalogExpanded';

export type DollExpression = NonNullable<DollOutfitState['expression']>;

export type DollTheme = 'sweetcool' | 'cream' | 'starry' | 'common';

export type DollBodyType = 'chibi_girl' | 'dango';

export type DollAcquireMode = 'starter' | 'shop_or_gacha' | 'achievement';

export type DollLayerSlot =
  | 'back_wing'
  | 'hair_back'
  | 'shoes'
  | 'bottom'
  | 'top'
  | 'dress'
  | 'neck'
  | 'hair_front'
  | 'eyewear'
  | 'headwear'
  | 'hand'
  | 'aura';

export type DollRenderLayerId =
  | 'shadow_aura_back'
  | 'back_wing'
  | 'hair_back_hood_lining'
  | 'body_base'
  | 'expression_face'
  | 'shoes'
  | 'bottom'
  | 'top_or_dress'
  | 'neck'
  | 'hair_front'
  | 'eyewear'
  | 'headwear_front'
  | 'hand'
  | 'aura_front';

export interface DollRenderLayerSpec {
  order: number;
  id: DollRenderLayerId;
  label: string;
  slot?: DollLayerSlot;
}

/**
 * 14 semantic SVG rendering layers from back (1) to front (14)
 * locked to the unified viewBox="0 0 512 512" coordinate stage.
 */
export const DOLL_RENDER_LAYERS: readonly DollRenderLayerSpec[] = [
  { order: 1, id: 'shadow_aura_back', label: '地影与后景光环', slot: 'aura' },
  { order: 2, id: 'back_wing', label: '背饰（蝠翼/爱心尾/星纱披风）', slot: 'back_wing' },
  { order: 3, id: 'hair_back_hood_lining', label: '后发与兜帽内衬', slot: 'hair_back' },
  { order: 4, id: 'body_base', label: '角色素体与腮红高光' },
  { order: 5, id: 'expression_face', label: '动态表情脸（眨眼/星星眼/闭眼）' },
  { order: 6, id: 'shoes', label: '鞋袜', slot: 'shoes' },
  { order: 7, id: 'bottom', label: '下装', slot: 'bottom' },
  { order: 8, id: 'top_or_dress', label: '上衣或连衣裙', slot: 'dress' },
  { order: 9, id: 'neck', label: '颈饰与领结', slot: 'neck' },
  { order: 10, id: 'hair_front', label: '前发与刘海', slot: 'hair_front' },
  { order: 11, id: 'eyewear', label: '眼镜与面饰', slot: 'eyewear' },
  { order: 12, id: 'headwear_front', label: '兜帽前缘与头饰', slot: 'headwear' },
  { order: 13, id: 'hand', label: '手持物（睡觉自动收起）', slot: 'hand' },
  { order: 14, id: 'aura_front', label: '前景流光星尘光环', slot: 'aura' },
];

export const ALL_DOLL_SLOTS: readonly DollLayerSlot[] = [
  'headwear',
  'hair_front',
  'hair_back',
  'eyewear',
  'neck',
  'dress',
  'top',
  'bottom',
  'shoes',
  'back_wing',
  'hand',
  'aura',
];

export const DANGO_SUPPORTED_SLOTS: readonly DollLayerSlot[] = [
  'headwear',
  'eyewear',
  'neck',
  'back_wing',
  'hand',
  'aura',
];

export interface DollSlotMeta {
  slot: DollLayerSlot;
  label: string;
  shortLabel: string;
  renderOrder: number;
  supportedBodyTypes: readonly DollBodyType[];
}

export const DOLL_SLOTS_META: readonly DollSlotMeta[] = [
  {
    slot: 'headwear',
    label: '头饰兜帽',
    shortLabel: '头饰',
    renderOrder: 12,
    supportedBodyTypes: ['chibi_girl', 'dango'],
  },
  {
    slot: 'hair_front',
    label: '前发刘海',
    shortLabel: '前发',
    renderOrder: 10,
    supportedBodyTypes: ['chibi_girl'],
  },
  {
    slot: 'hair_back',
    label: '后发发型',
    shortLabel: '后发',
    renderOrder: 3,
    supportedBodyTypes: ['chibi_girl'],
  },
  {
    slot: 'eyewear',
    label: '眼镜面饰',
    shortLabel: '眼面',
    renderOrder: 11,
    supportedBodyTypes: ['chibi_girl', 'dango'],
  },
  {
    slot: 'neck',
    label: '颈饰领结',
    shortLabel: '颈饰',
    renderOrder: 9,
    supportedBodyTypes: ['chibi_girl', 'dango'],
  },
  {
    slot: 'dress',
    label: '连衣裙',
    shortLabel: '连衣裙',
    renderOrder: 8,
    supportedBodyTypes: ['chibi_girl'],
  },
  {
    slot: 'top',
    label: '上衣',
    shortLabel: '上衣',
    renderOrder: 8,
    supportedBodyTypes: ['chibi_girl'],
  },
  {
    slot: 'bottom',
    label: '下装',
    shortLabel: '下装',
    renderOrder: 7,
    supportedBodyTypes: ['chibi_girl'],
  },
  {
    slot: 'shoes',
    label: '鞋袜',
    shortLabel: '鞋袜',
    renderOrder: 6,
    supportedBodyTypes: ['chibi_girl'],
  },
  {
    slot: 'back_wing',
    label: '背饰尾翼',
    shortLabel: '背饰',
    renderOrder: 2,
    supportedBodyTypes: ['chibi_girl', 'dango'],
  },
  {
    slot: 'hand',
    label: '手持萌物',
    shortLabel: '手持',
    renderOrder: 13,
    supportedBodyTypes: ['chibi_girl', 'dango'],
  },
  {
    slot: 'aura',
    label: '流光光环',
    shortLabel: '光环',
    renderOrder: 14,
    supportedBodyTypes: ['chibi_girl', 'dango'],
  },
];

export const DOLL_SLOT_META_BY_ID: Record<DollLayerSlot, DollSlotMeta> = Object.fromEntries(
  DOLL_SLOTS_META.map((meta) => [meta.slot, meta])
) as Record<DollLayerSlot, DollSlotMeta>;

export interface DollExpressionMeta {
  id: DollExpression;
  label: string;
  hint: string;
}

export const DOLL_EXPRESSIONS: readonly DollExpressionMeta[] = [
  { id: 'happy', label: '甜笑', hint: '元气弯眉甜酷微笑' },
  { id: 'wink', label: '眨眼', hint: '俏皮单眼放电眨眼' },
  { id: 'starry', label: '星星眼', hint: '眼眸闪耀星光金芒' },
  { id: 'sleep', label: '小憩', hint: '安心闭眼并收起手持物' },
  { id: 'think', label: '思索', hint: '认真解题思考小表情' },
];

export interface DollCharacterPalette {
  skin: string;
  skinShadow: string;
  cheek: string;
  eyeMain: string;
  eyeDeep: string;
  eyeAccent: string;
  accent: string;
  outline: string;
}

export interface DollCharacterDef {
  id: 'berry' | 'yuzu' | 'dango' | 'nightcat';
  name: string;
  title: string;
  description: string;
  bodyType: DollBodyType;
  theme: DollTheme;
  starTier: GachaStarTier;
  priceCoins: number;
  isStarter: boolean;
  acquireMode: DollAcquireMode;
  supportedSlots: readonly DollLayerSlot[];
  palette: DollCharacterPalette;
}

export const DOLL_CHARACTERS: readonly DollCharacterDef[] = [
  {
    id: 'berry',
    name: '紫莓酱',
    title: '星夜甜酷小恶魔',
    description:
      '原创甜酷 2.2 头身少女，午夜黑莓配香芋紫与樱花粉，完整支持 14 层自由混搭。',
    bodyType: 'chibi_girl',
    theme: 'sweetcool',
    starTier: 3,
    priceCoins: 0,
    isStarter: true,
    acquireMode: 'starter',
    supportedSlots: ALL_DOLL_SLOTS,
    palette: {
      skin: '#FFF2EA',
      skinShadow: '#F5CFC3',
      cheek: '#F472B6',
      eyeMain: '#9333EA',
      eyeDeep: '#2E1065',
      eyeAccent: '#F9A8D4',
      accent: '#A855F7',
      outline: '#2D1E3E',
    },
  },
  {
    id: 'yuzu',
    name: '星柚',
    title: '奶油元气少女',
    description:
      '暖光奶油系 2.2 头身元气少女，100% 适配全部 14 层混搭，陪你轻松攻克每个难题。',
    bodyType: 'chibi_girl',
    theme: 'cream',
    starTier: 4,
    priceCoins: 95,
    isStarter: false,
    acquireMode: 'shop_or_gacha',
    supportedSlots: ALL_DOLL_SLOTS,
    palette: {
      skin: '#FFF4E8',
      skinShadow: '#F3D4BA',
      cheek: '#FB923C',
      eyeMain: '#D97706',
      eyeDeep: '#692C0C',
      eyeAccent: '#FDE68A',
      accent: '#F59E0B',
      outline: '#4A2B1D',
    },
  },
  {
    id: 'dango',
    name: '星团子',
    title: '薄荷软萌团子',
    description:
      '经典薄荷软萌星团子，升级零穿模统一坐标系，自由混搭头饰、眼饰、颈饰、背饰、手持与光环。',
    bodyType: 'dango',
    theme: 'cream',
    starTier: 3,
    priceCoins: 0,
    isStarter: true,
    acquireMode: 'starter',
    supportedSlots: DANGO_SUPPORTED_SLOTS,
    palette: {
      skin: '#CCFBF1',
      skinShadow: '#8CE7D6',
      cheek: '#F472B6',
      eyeMain: '#1E1B2E',
      eyeDeep: '#0F172A',
      eyeAccent: '#FDE68A',
      accent: '#14B8A6',
      outline: '#1B433F',
    },
  },
  {
    id: 'nightcat',
    name: '夜莓喵',
    title: '紫黑小恶魔猫团子',
    description:
      '5 星传说级紫黑奶萌小恶魔猫团子，绒尖猫耳与弯月额印，适配头饰、眼饰、颈饰、背饰、手持与光环。',
    bodyType: 'dango',
    theme: 'sweetcool',
    starTier: 5,
    priceCoins: 210,
    isStarter: false,
    acquireMode: 'shop_or_gacha',
    supportedSlots: DANGO_SUPPORTED_SLOTS,
    palette: {
      skin: '#362652',
      skinShadow: '#1E1B2E',
      cheek: '#F472B6',
      eyeMain: '#FDE68A',
      eyeDeep: '#7E22CE',
      eyeAccent: '#F472B6',
      accent: '#C084FC',
      outline: '#140F22',
    },
  },
];

export const DOLL_CHARACTER_BY_ID: Record<string, DollCharacterDef> = Object.fromEntries(
  DOLL_CHARACTERS.map((char) => [char.id, char])
);

export interface DollWardrobeItemDef {
  id: string;
  slot: DollLayerSlot;
  name: string;
  description: string;
  theme: DollTheme;
  starTier: GachaStarTier;
  priceCoins: number;
  acquireMode: DollAcquireMode;
  isStarter?: boolean;
  /** Slots automatically cleared when equipping this item (and vice versa). */
  conflictsWith?: readonly DollLayerSlot[];
  /** Full wrap hood: replaces headbands/headphones and tucks back hair cleanly inside the hood. */
  isFullHood?: boolean;
  /** Marks ear/crown accessories that explicitly conflict with full hoods across any slot. */
  blocksFullHood?: boolean;
  /** Optional legacy cabinCatalog mascot item ID for 100% lossless migration. */
  legacyItemId?: string;
  /** Primary visual swatch colors for crisp UI tags & mini cards. */
  swatchColors: readonly [string, string];
  /** Shop department category ID among the 8 wardrobe categories. */
  shopCategoryId?: WardrobeShopCategoryId;
  /** Primary / secondary / accent hex palette for parameterized PaperDollRenderer variants. */
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  /** Silhouette style variant rendered by PaperDollRenderer. */
  styleVariant?: string;
}

export const LEGACY_DOLL_WARDROBE_CATALOG: readonly DollWardrobeItemDef[] = [
  // =========================================================================
  // 1. HEADWEAR (6 items)
  // =========================================================================
  {
    id: 'dw-head-devil-hood',
    slot: 'headwear',
    name: '甜酷小恶魔尖耳兜帽',
    description: '午夜黑莓丝绒尖耳兜帽，缀樱花粉绒球、奶油蕾丝边与紫晶爱心徽章，自动贴合后发。',
    theme: 'sweetcool',
    starTier: 4,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    isFullHood: true,
    swatchColors: ['#1E1B2E', '#F472B6'],
  },
  {
    id: 'dw-head-moon-lace',
    slot: 'headwear',
    name: '星月黑蕾丝发箍',
    description: '暗夜百褶黑蕾丝发箍，镶嵌弯月星光金徽与樱粉绸缎蝴蝶结。',
    theme: 'sweetcool',
    starTier: 4,
    priceCoins: 82,
    acquireMode: 'shop_or_gacha',
    blocksFullHood: true,
    swatchColors: ['#2E1065', '#FDE68A'],
  },
  {
    id: 'dw-head-star-crown',
    slot: 'headwear',
    name: '金星小皇冠',
    description: '星光金雕花迷你小皇冠，中央镶嵌透亮紫晶菱钻与珍珠点缀。',
    theme: 'starry',
    starTier: 4,
    priceCoins: 95,
    acquireMode: 'shop_or_gacha',
    blocksFullHood: true,
    legacyItemId: 'acc-crown',
    swatchColors: ['#FDE68A', '#A855F7'],
  },
  {
    id: 'dw-head-mint-headphones',
    slot: 'headwear',
    name: '薄荷头戴耳机',
    description: '清凉薄荷绿无线头戴耳麦，圆润耳罩贴合双耳，隔绝杂音进入专注心流。',
    theme: 'common',
    starTier: 3,
    priceCoins: 42,
    acquireMode: 'shop_or_gacha',
    blocksFullHood: true,
    legacyItemId: 'acc-headphones',
    swatchColors: ['#5EEAD4', '#0F766E'],
  },
  {
    id: 'dw-head-amber-goggles',
    slot: 'headwear',
    name: '琥珀探险护目镜',
    description: '精准校准贴合额前发际线的琥珀双镜护目镜，零穿模探险经典标配。',
    theme: 'common',
    starTier: 3,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    legacyItemId: 'acc-goggles',
    swatchColors: ['#F59E0B', '#FEF3C7'],
  },
  {
    id: 'dw-head-cream-beret',
    slot: 'headwear',
    name: '奶油星糖贝雷帽',
    description: '软绵奶油蕾丝白贝雷帽，斜扣两颗迷你星光金星星徽章。',
    theme: 'cream',
    starTier: 4,
    priceCoins: 78,
    acquireMode: 'shop_or_gacha',
    blocksFullHood: true,
    swatchColors: ['#FFFDF9', '#F472B6'],
  },

  // =========================================================================
  // 2. HAIR FRONT (3 items)
  // =========================================================================
  {
    id: 'dw-hairf-sweet-bangs',
    slot: 'hair_front',
    name: '甜酷碎齐刘海',
    description: '午夜紫黑光泽碎齐刘海，鬓角微弯贴合双颊，甜中带酷。',
    theme: 'sweetcool',
    starTier: 3,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    swatchColors: ['#1E1B2E', '#A855F7'],
  },
  {
    id: 'dw-hairf-cream-curls',
    slot: 'hair_front',
    name: '奶油蜜桃空气刘海',
    description: '蓬松轻盈的奶杏蜂蜜空气刘海，元气柔和不压眼。',
    theme: 'cream',
    starTier: 3,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    swatchColors: ['#FDE68A', '#D97706'],
  },
  {
    id: 'dw-hairf-starry-hime',
    slot: 'hair_front',
    name: '星夜姬发式刘海',
    description: '黑莓渐变香芋紫公主切刘海，自带星尘高光挑染。',
    theme: 'starry',
    starTier: 4,
    priceCoins: 72,
    acquireMode: 'shop_or_gacha',
    swatchColors: ['#312E81', '#C084FC'],
  },

  // =========================================================================
  // 3. HAIR BACK (4 items)
  // =========================================================================
  {
    id: 'dw-hairb-twintails',
    slot: 'hair_back',
    name: '紫黑渐变双马尾',
    description: '午夜黑莓渐变香芋紫大波浪双马尾，搭配兜帽自动收拢贴合内层。',
    theme: 'sweetcool',
    starTier: 4,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    swatchColors: ['#1E1B2E', '#A855F7'],
  },
  {
    id: 'dw-hairb-cream-waves',
    slot: 'hair_back',
    name: '奶油长卷发',
    description: '柔顺蓬松的奶油蜂蜜长波浪卷发，发尾带着暖甜光泽。',
    theme: 'cream',
    starTier: 3,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    swatchColors: ['#FCD34D', '#FEF3C7'],
  },
  {
    id: 'dw-hairb-short-bob',
    slot: 'hair_back',
    name: '甜酷短波波头',
    description: '利落饱满的莓果紫黑内扣短波波头，俏皮又减龄。',
    theme: 'common',
    starTier: 3,
    priceCoins: 34,
    acquireMode: 'shop_or_gacha',
    swatchColors: ['#2E1065', '#F472B6'],
  },
  {
    id: 'dw-hairb-starry-braids',
    slot: 'hair_back',
    name: '星河双麻花长辫',
    description: '编入细闪星光金丝带的梦幻紫蓝渐变双麻花长辫。',
    theme: 'starry',
    starTier: 5,
    priceCoins: 195,
    acquireMode: 'shop_or_gacha',
    swatchColors: ['#4C1D95', '#FDE68A'],
  },

  // =========================================================================
  // 4. EYEWEAR / FACE (4 items)
  // =========================================================================
  {
    id: 'dw-eye-heart-shades',
    slot: 'eyewear',
    name: '樱粉心形墨镜',
    description: '半透明樱粉紫晶心形墨镜，甜酷潮感一秒拉满。',
    theme: 'sweetcool',
    starTier: 4,
    priceCoins: 78,
    acquireMode: 'shop_or_gacha',
    swatchColors: ['#F472B6', '#A855F7'],
  },
  {
    id: 'dw-eye-round-glasses',
    slot: 'eyewear',
    name: '金丝圆框镜',
    description: '精致星光金细丝圆框眼镜，戴上瞬间进入满格审题模式。',
    theme: 'common',
    starTier: 3,
    priceCoins: 38,
    acquireMode: 'shop_or_gacha',
    legacyItemId: 'acc-glasses',
    swatchColors: ['#F59E0B', '#E0F2FE'],
  },
  {
    id: 'dw-eye-star-bandage',
    slot: 'eyewear',
    name: '星星创可贴',
    description: '贴在腮红旁的樱花粉小星星创可贴，软萌又俏皮。',
    theme: 'sweetcool',
    starTier: 3,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    swatchColors: ['#FBCFE8', '#FDE68A'],
  },
  {
    id: 'dw-eye-moon-monocle',
    slot: 'eyewear',
    name: '弯月星辉单片镜',
    description: '垂落星光金链与迷你弯月的星夜单片镜，达成「漏洞终结者」成就免费解锁。',
    theme: 'starry',
    starTier: 5,
    priceCoins: 0,
    acquireMode: 'achievement',
    swatchColors: ['#FDE68A', '#7C3AED'],
  },

  // =========================================================================
  // 5. NECK (3 items)
  // =========================================================================
  {
    id: 'dw-neck-lace-choker',
    slot: 'neck',
    name: '黑紫蕾丝爱心颈环',
    description: '午夜黑莓蕾丝花边颈环，正中垂挂晶莹紫晶爱心坠饰。',
    theme: 'sweetcool',
    starTier: 4,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    swatchColors: ['#1E1B2E', '#A855F7'],
  },
  {
    id: 'dw-neck-peach-bow',
    slot: 'neck',
    name: '蜜桃蕾丝蝴蝶结',
    description: '双层奶油樱粉蜜桃丝带蝴蝶结，点缀一颗圆润珍珠。',
    theme: 'cream',
    starTier: 3,
    priceCoins: 35,
    acquireMode: 'shop_or_gacha',
    legacyItemId: 'acc-bow',
    swatchColors: ['#F472B6', '#FFFDF9'],
  },
  {
    id: 'dw-neck-sun-scarf',
    slot: 'neck',
    name: '暖阳探险领巾',
    description: '橘金奶油条纹软绒小领巾，带来满满元气和好心情。',
    theme: 'cream',
    starTier: 3,
    priceCoins: 32,
    acquireMode: 'shop_or_gacha',
    legacyItemId: 'acc-scarf',
    swatchColors: ['#FB923C', '#FEF3C7'],
  },

  // =========================================================================
  // 6. DRESS (3 items — mutually exclusive with top & bottom)
  // =========================================================================
  {
    id: 'dw-dress-devil-princess',
    slot: 'dress',
    name: '黑紫蕾丝公主裙',
    description: '多层蓬蓬午夜黑莓纱裙，搭配奶油荷叶蕾丝围裙与樱粉大蝴蝶结。',
    theme: 'sweetcool',
    starTier: 5,
    priceCoins: 235,
    acquireMode: 'shop_or_gacha',
    conflictsWith: ['top', 'bottom'],
    swatchColors: ['#1E1B2E', '#C084FC'],
  },
  {
    id: 'dw-dress-star-sailor',
    slot: 'dress',
    name: '星夜水手裙',
    description: '星空午夜蓝双金线水手领连衣裙，胸前系着樱粉弯月领结。',
    theme: 'starry',
    starTier: 4,
    priceCoins: 98,
    acquireMode: 'shop_or_gacha',
    conflictsWith: ['top', 'bottom'],
    swatchColors: ['#1E3A8A', '#FDE68A'],
  },
  {
    id: 'dw-dress-cream-puff',
    slot: 'dress',
    name: '奶油蓬蓬裙',
    description: '像软绵舒芙蕾一样的奶油蕾丝蛋糕裙，点缀蜜桃粉腰带。',
    theme: 'cream',
    starTier: 4,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    conflictsWith: ['top', 'bottom'],
    swatchColors: ['#FFFDF9', '#F9A8D4'],
  },

  // =========================================================================
  // 7. TOP (3 items — mutually exclusive with dress)
  // =========================================================================
  {
    id: 'dw-top-devil-tee',
    slot: 'top',
    name: '恶魔系甜酷短袖',
    description: '午夜黑莓泡泡袖短袖，胸口点缀紫晶爱心与小星翼印花。',
    theme: 'sweetcool',
    starTier: 3,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    conflictsWith: ['dress'],
    swatchColors: ['#1E1B2E', '#F472B6'],
  },
  {
    id: 'dw-top-nebula-hoodie',
    slot: 'top',
    name: '星云渐变卫衣',
    description: '香芋紫渐入星河蓝的软糯卫衣，胸前绣着星光金弯月星徽。',
    theme: 'starry',
    starTier: 4,
    priceCoins: 85,
    acquireMode: 'shop_or_gacha',
    conflictsWith: ['dress'],
    swatchColors: ['#A855F7', '#38BDF8'],
  },
  {
    id: 'dw-top-cream-cardigan',
    slot: 'top',
    name: '奶油蕾丝针织衫',
    description: '暖呼呼的奶白针织开衫，配奶油蕾丝娃娃领与星糖纽扣。',
    theme: 'cream',
    starTier: 3,
    priceCoins: 36,
    acquireMode: 'shop_or_gacha',
    conflictsWith: ['dress'],
    swatchColors: ['#FEF3C7', '#F472B6'],
  },

  // =========================================================================
  // 8. BOTTOM (3 items — mutually exclusive with dress)
  // =========================================================================
  {
    id: 'dw-bot-puff-skirt',
    slot: 'bottom',
    name: '黑紫蕾丝蓬蓬短裙',
    description: '双层黑莓香芋紫蛋糕蓬蓬短裙，裙摆镶着精致奶油蕾丝花边。',
    theme: 'sweetcool',
    starTier: 3,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    conflictsWith: ['dress'],
    swatchColors: ['#2E1065', '#FFFDF9'],
  },
  {
    id: 'dw-bot-plaid-skirt',
    slot: 'bottom',
    name: '香芋格纹百褶裙',
    description: '甜酷香芋紫樱粉细格纹学院百褶裙，侧腰别星光金链饰。',
    theme: 'sweetcool',
    starTier: 3,
    priceCoins: 35,
    acquireMode: 'shop_or_gacha',
    conflictsWith: ['dress'],
    swatchColors: ['#A855F7', '#FBCFE8'],
  },
  {
    id: 'dw-bot-starry-shorts',
    slot: 'bottom',
    name: '星月南瓜灯笼裤',
    description: '星夜蓝紫蓬松灯笼短裤，裤口点缀细星光金纹与樱粉丝结。',
    theme: 'starry',
    starTier: 4,
    priceCoins: 75,
    acquireMode: 'shop_or_gacha',
    conflictsWith: ['dress'],
    swatchColors: ['#312E81', '#FDE68A'],
  },

  // =========================================================================
  // 9. SHOES (3 items)
  // =========================================================================
  {
    id: 'dw-shoe-mary-jane',
    slot: 'shoes',
    name: '厚底玛丽珍鞋',
    description: '午夜黑莓漆皮厚底玛丽珍鞋，搭配奶油蕾丝花边中筒袜与粉心扣。',
    theme: 'sweetcool',
    starTier: 3,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    swatchColors: ['#1E1B2E', '#FFFDF9'],
  },
  {
    id: 'dw-shoe-cream-cloud',
    slot: 'shoes',
    name: '奶油云朵袜鞋',
    description: '云朵毛边奶白软底鞋配蜜桃粉条纹袜，踩上去像踏在棉花糖上。',
    theme: 'cream',
    starTier: 3,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    swatchColors: ['#FFFDF9', '#F9A8D4'],
  },
  {
    id: 'dw-shoe-star-boots',
    slot: 'shoes',
    name: '星夜系带小短靴',
    description: '深紫丝绒星扣厚底短靴，鞋带处闪耀细巧星光金芒。',
    theme: 'starry',
    starTier: 4,
    priceCoins: 82,
    acquireMode: 'shop_or_gacha',
    swatchColors: ['#4C1D95', '#FDE68A'],
  },

  // =========================================================================
  // 10. BACK WING / CAPE (3 items)
  // =========================================================================
  {
    id: 'dw-back-bat-wings',
    slot: 'back_wing',
    name: '小恶魔甜酷蝠翼',
    description: '圆润饱满的黑莓香芋紫小蝠翼，内翼透出柔和樱花粉光泽。',
    theme: 'sweetcool',
    starTier: 4,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    swatchColors: ['#1E1B2E', '#A855F7'],
  },
  {
    id: 'dw-back-heart-tail',
    slot: 'back_wing',
    name: '紫晶爱心小恶魔尾',
    description: '灵动卷翘的小恶魔尾巴，尾尖挂着一颗透亮樱粉紫晶爱心。',
    theme: 'sweetcool',
    starTier: 5,
    priceCoins: 215,
    acquireMode: 'shop_or_gacha',
    swatchColors: ['#7E22CE', '#F472B6'],
  },
  {
    id: 'dw-back-star-cape',
    slot: 'back_wing',
    name: '星纱半透小披风',
    description: '如星河轻雾般的半透明紫蓝小披风，下摆撒满星光金星屑。',
    theme: 'starry',
    starTier: 5,
    priceCoins: 225,
    acquireMode: 'shop_or_gacha',
    swatchColors: ['#4338CA', '#FDE68A'],
  },

  // =========================================================================
  // 11. HAND PROPS (4 items — auto-hidden when sleeping)
  // =========================================================================
  {
    id: 'dw-hand-star-wand',
    slot: 'hand',
    name: '星光魔杖',
    description: '紫金流光权杖，顶端托举发光金色弯月与紫晶星芒。',
    theme: 'starry',
    starTier: 4,
    priceCoins: 85,
    acquireMode: 'shop_or_gacha',
    legacyItemId: 'acc-wand',
    swatchColors: ['#FDE68A', '#A855F7'],
  },
  {
    id: 'dw-hand-boba-tea',
    slot: 'hand',
    name: '黑巧珍珠奶茶',
    description: '黑巧香芋双层波霸奶茶，配樱粉爱心粗吸管与奶油顶盖。',
    theme: 'sweetcool',
    starTier: 3,
    priceCoins: 0,
    acquireMode: 'starter',
    isStarter: true,
    swatchColors: ['#5B21B6', '#F472B6'],
  },
  {
    id: 'dw-hand-star-guitar',
    slot: 'hand',
    name: '星夜电吉他',
    description: '甜酷黑莓心形琴身迷你电吉他，琴弦闪烁香芋紫星光。',
    theme: 'sweetcool',
    starTier: 5,
    priceCoins: 240,
    acquireMode: 'shop_or_gacha',
    swatchColors: ['#1E1B2E', '#F472B6'],
  },
  {
    id: 'dw-hand-star-book',
    slot: 'hand',
    name: '迷你星图手册',
    description: '鎏金星轨封面的全科探险口袋秘籍，随时翻出通关灵感。',
    theme: 'starry',
    starTier: 3,
    priceCoins: 32,
    acquireMode: 'shop_or_gacha',
    legacyItemId: 'acc-book',
    swatchColors: ['#312E81', '#FDE68A'],
  },

  // =========================================================================
  // 12. AURA (3 items — split across layer 1 back glow & layer 14 front stardust)
  // =========================================================================
  {
    id: 'dw-aura-star-moon',
    slot: 'aura',
    name: '5 星流光星月光环',
    description: '双层渐变星轨环绕金色弯月与香芋紫星芒，至臻梦幻流光。',
    theme: 'starry',
    starTier: 5,
    priceCoins: 255,
    acquireMode: 'shop_or_gacha',
    swatchColors: ['#A855F7', '#FDE68A'],
  },
  {
    id: 'dw-aura-sweet-hearts',
    slot: 'aura',
    name: '甜酷粉紫爱心星阵',
    description: '环绕周身的透明紫晶爱心泡泡与樱粉闪耀星光粒子。',
    theme: 'sweetcool',
    starTier: 5,
    priceCoins: 245,
    acquireMode: 'shop_or_gacha',
    swatchColors: ['#F472B6', '#C084FC'],
  },
  {
    id: 'dw-aura-champion-halo',
    slot: 'aura',
    name: '星穹学霸圣辉环',
    description: '达成「星河领航员」成就免费解锁的流金星环与奶油星屑守护光晕。',
    theme: 'starry',
    starTier: 5,
    priceCoins: 0,
    acquireMode: 'achievement',
    swatchColors: ['#FDE68A', '#F472B6'],
  },
];

export const DOLL_WARDROBE_CATALOG: readonly DollWardrobeItemDef[] = [
  ...LEGACY_DOLL_WARDROBE_CATALOG.map((item) => ({
    ...item,
    shopCategoryId: item.shopCategoryId ?? resolveWardrobeShopCategory(item.slot),
  })),
  ...EXPANDED_DOLL_WARDROBE_ITEMS,
];

export const DOLL_WARDROBE_BY_ID: Record<string, DollWardrobeItemDef> = Object.fromEntries(
  DOLL_WARDROBE_CATALOG.map((item) => [item.id, item])
);

export const LEGACY_MASCOT_TO_WARDROBE_MAP: Readonly<Record<string, string>> = Object.fromEntries(
  DOLL_WARDROBE_CATALOG.filter(
    (item): item is DollWardrobeItemDef & { legacyItemId: string } => Boolean(item.legacyItemId)
  ).map((item) => [item.legacyItemId, item.id])
);

/** Default starter outfits for all 4 characters (100% composed of starter items). */
export const DEFAULT_DOLL_OUTFITS: Record<string, DollOutfitState> = {
  berry: {
    dollId: 'berry',
    expression: 'happy',
    equippedLayers: {
      headwear: 'dw-head-devil-hood',
      hair_front: 'dw-hairf-sweet-bangs',
      hair_back: 'dw-hairb-twintails',
      eyewear: 'dw-eye-star-bandage',
      neck: 'dw-neck-lace-choker',
      top: 'dw-top-devil-tee',
      bottom: 'dw-bot-puff-skirt',
      shoes: 'dw-shoe-mary-jane',
      back_wing: 'dw-back-bat-wings',
      hand: 'dw-hand-boba-tea',
    },
  },
  yuzu: {
    dollId: 'yuzu',
    expression: 'happy',
    equippedLayers: {
      hair_front: 'dw-hairf-cream-curls',
      hair_back: 'dw-hairb-cream-waves',
      dress: 'dw-dress-cream-puff',
      shoes: 'dw-shoe-cream-cloud',
      hand: 'dw-hand-boba-tea',
    },
  },
  dango: {
    dollId: 'dango',
    expression: 'happy',
    equippedLayers: {
      headwear: 'dw-head-amber-goggles',
    },
  },
  nightcat: {
    dollId: 'nightcat',
    expression: 'wink',
    equippedLayers: {
      headwear: 'dw-head-devil-hood',
      neck: 'dw-neck-lace-choker',
      back_wing: 'dw-back-bat-wings',
    },
  },
};

/** Returns all starter wardrobe item IDs owned by every user from day one. */
export function getStarterWardrobeIds(): string[] {
  return DOLL_WARDROBE_CATALOG.filter((item) => item.isStarter === true).map((item) => item.id);
}

/**
 * Losslessly maps legacy `acc-*` mascot accessory IDs into new `dw-*` wardrobe IDs
 * while preserving any already-owned `dw-*` item IDs and character unlock IDs.
 */
export function mapLegacyMascotItemsToWardrobe(legacyOwnedIds: readonly string[]): string[] {
  const result = new Set<string>();
  for (const rawId of legacyOwnedIds) {
    if (typeof rawId !== 'string' || rawId.trim().length === 0) continue;
    const id = rawId.trim();
    const mapped = LEGACY_MASCOT_TO_WARDROBE_MAP[id];
    if (mapped) {
      result.add(mapped);
    } else if (DOLL_WARDROBE_BY_ID[id]) {
      result.add(id);
    } else if (DOLL_CHARACTER_BY_ID[id]) {
      result.add(id);
    } else if (id.startsWith('doll-') && DOLL_CHARACTER_BY_ID[id.slice(5)]) {
      result.add(id.slice(5));
    }
  }
  return Array.from(result);
}

/** Checks whether a given character is unlocked given owned item/character IDs. */
export function isDollCharacterUnlocked(
  dollId: string,
  ownedIds: Iterable<string>
): boolean {
  const charDef = DOLL_CHARACTER_BY_ID[dollId];
  if (!charDef) return false;
  if (charDef.isStarter) return true;
  const set = new Set<string>(ownedIds);
  return set.has(dollId) || set.has(`doll-${dollId}`);
}

/** Returns a safe cloned DollOutfitState for a character with fallback to DEFAULT_DOLL_OUTFITS. */
export function getDollOutfitForCharacter(
  dollOutfits: Record<string, DollOutfitState> | undefined,
  dollId: string
): DollOutfitState {
  const safeDollId = DOLL_CHARACTER_BY_ID[dollId] ? dollId : 'berry';
  const saved = dollOutfits?.[safeDollId];
  const fallback = DEFAULT_DOLL_OUTFITS[safeDollId] ?? DEFAULT_DOLL_OUTFITS['berry']!;
  if (!saved) {
    return {
      dollId: fallback.dollId,
      expression: fallback.expression ?? 'happy',
      equippedLayers: { ...fallback.equippedLayers },
    };
  }
  return {
    dollId: safeDollId,
    expression: saved.expression ?? fallback.expression ?? 'happy',
    equippedLayers: { ...saved.equippedLayers },
  };
}

/** Counts how many valid wardrobe items are currently equipped in an outfit. */
export function countEquippedDollLayers(outfit: DollOutfitState): number {
  let count = 0;
  for (const [slot, itemId] of Object.entries(outfit.equippedLayers)) {
    const item = DOLL_WARDROBE_BY_ID[itemId];
    if (item && item.slot === slot) {
      count += 1;
    }
  }
  return count;
}

/**
 * Pure immutable equip/unequip function enforcing:
 * 1. Valid item ID & exact slot match;
 * 2. Character body-type slot compatibility (e.g. dango only equips 6 compatible slots);
 * 3. Bidirectional slot conflict resolution (`dress` <-> `top`/`bottom`);
 * 4. Full-hood mutual exclusion (`isFullHood` <-> `blocksFullHood` headwear/earpieces).
 */
export function equipDollLayer(
  outfit: DollOutfitState,
  itemId: string | null,
  slot: DollLayerSlot
): DollOutfitState {
  const charDef = DOLL_CHARACTER_BY_ID[outfit.dollId] ?? DOLL_CHARACTER_BY_ID['berry']!;
  const nextLayers: Record<string, string> = { ...outfit.equippedLayers };

  if (itemId === null || itemId.trim() === '') {
    if (!(slot in nextLayers)) {
      return outfit;
    }
    delete nextLayers[slot];
    return {
      ...outfit,
      equippedLayers: nextLayers,
    };
  }

  const item = DOLL_WARDROBE_BY_ID[itemId];
  if (!item || item.slot !== slot) {
    return outfit;
  }

  if (!charDef.supportedSlots.includes(slot)) {
    return outfit;
  }

  // Remove any slots explicitly conflicted by the incoming item
  if (item.conflictsWith) {
    for (const conflictSlot of item.conflictsWith) {
      delete nextLayers[conflictSlot];
    }
  }

  // Remove any existing equipped items that conflict with the incoming slot or full-hood rule
  for (const [existingSlot, existingId] of Object.entries(nextLayers)) {
    if (existingSlot === slot) continue;
    const existingItem = DOLL_WARDROBE_BY_ID[existingId];
    if (!existingItem) {
      delete nextLayers[existingSlot];
      continue;
    }
    const existingConflictsIncoming = existingItem.conflictsWith?.includes(slot) ?? false;
    const hoodConflict =
      (Boolean(item.isFullHood) && Boolean(existingItem.blocksFullHood)) ||
      (Boolean(item.blocksFullHood) && Boolean(existingItem.isFullHood));
    if (existingConflictsIncoming || hoodConflict) {
      delete nextLayers[existingSlot];
    }
  }

  nextLayers[slot] = item.id;

  return {
    ...outfit,
    equippedLayers: nextLayers,
  };
}

/**
 * Generates a tasteful random zero-clipping mix-and-match outfit using only
 * owned (plus starter) items compatible with the selected character.
 */
export function buildRandomDollOutfit(
  dollId: string,
  ownedIds: Iterable<string> = [],
  rng: () => number = Math.random
): DollOutfitState {
  const safeDollId = DOLL_CHARACTER_BY_ID[dollId] ? dollId : 'berry';
  const charDef = DOLL_CHARACTER_BY_ID[safeDollId]!;
  const ownedSet = new Set<string>([
    ...getStarterWardrobeIds(),
    ...mapLegacyMascotItemsToWardrobe(Array.from(ownedIds)),
  ]);

  const pickOne = <T,>(arr: readonly T[]): T | undefined => {
    if (arr.length === 0) return undefined;
    const unit = Math.min(0.999999, Math.max(0, rng()));
    return arr[Math.floor(unit * arr.length)];
  };

  const ownedBySlot = (slot: DollLayerSlot): DollWardrobeItemDef[] =>
    DOLL_WARDROBE_CATALOG.filter((item) => item.slot === slot && ownedSet.has(item.id));

  let outfit: DollOutfitState = {
    dollId: safeDollId,
    expression: pickOne(['happy', 'wink', 'starry'] as const) ?? 'happy',
    equippedLayers: {},
  };

  if (charDef.bodyType === 'chibi_girl') {
    const hairFront = pickOne(ownedBySlot('hair_front'));
    if (hairFront) outfit = equipDollLayer(outfit, hairFront.id, 'hair_front');

    const hairBack = pickOne(ownedBySlot('hair_back'));
    if (hairBack) outfit = equipDollLayer(outfit, hairBack.id, 'hair_back');

    const dresses = ownedBySlot('dress');
    const tops = ownedBySlot('top');
    const bottoms = ownedBySlot('bottom');
    const useDress = dresses.length > 0 && (tops.length === 0 || bottoms.length === 0 || rng() < 0.45);
    if (useDress) {
      const dress = pickOne(dresses);
      if (dress) outfit = equipDollLayer(outfit, dress.id, 'dress');
    } else {
      const top = pickOne(tops);
      const bottom = pickOne(bottoms);
      if (top) outfit = equipDollLayer(outfit, top.id, 'top');
      if (bottom) outfit = equipDollLayer(outfit, bottom.id, 'bottom');
    }

    const shoes = pickOne(ownedBySlot('shoes'));
    if (shoes) outfit = equipDollLayer(outfit, shoes.id, 'shoes');
  }

  const optionalSlots: Array<{ slot: DollLayerSlot; chance: number }> = [
    { slot: 'headwear', chance: 0.85 },
    { slot: 'eyewear', chance: 0.55 },
    { slot: 'neck', chance: 0.75 },
    { slot: 'back_wing', chance: 0.75 },
    { slot: 'hand', chance: 0.7 },
    { slot: 'aura', chance: 0.8 },
  ];

  for (const { slot, chance } of optionalSlots) {
    if (!charDef.supportedSlots.includes(slot)) continue;
    const pool = ownedBySlot(slot);
    if (pool.length === 0) continue;
    if (rng() < chance) {
      const picked = pickOne(pool);
      if (picked) {
        outfit = equipDollLayer(outfit, picked.id, slot);
      }
    }
  }

  return outfit;
}

export const DOLL_THEME_LABELS: Readonly<Record<DollTheme, string>> = {
  sweetcool: '星夜甜酷',
  cream: '奶油暖甜',
  starry: '星夜幻梦',
  common: '经典百搭',
};
