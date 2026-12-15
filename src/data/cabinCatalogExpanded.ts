import type {
  CabinItemDef,
  CabinRarity,
  CabinSlotId,
  CabinTheme,
  GachaStarTier,
} from '../core/types';

export type CabinShopCategoryId =
  | 'cat-room'
  | 'cat-window'
  | 'cat-bed'
  | 'cat-desk'
  | 'cat-vanity'
  | 'cat-sofa'
  | 'cat-dessert'
  | 'cat-garden'
  | 'cat-lamp'
  | 'cat-hobby'
  | 'cat-pet'
  | 'cat-decor';

export type WardrobeShopCategoryId =
  | 'cat-headwear'
  | 'cat-hair'
  | 'cat-eyewear'
  | 'cat-neck'
  | 'cat-dress'
  | 'cat-tops-bottoms'
  | 'cat-shoes-wings'
  | 'cat-hand-aura';

export type ShopCategoryId = CabinShopCategoryId | WardrobeShopCategoryId;

export interface ShopCategoryMeta {
  id: ShopCategoryId;
  label: string;
  shortLabel: string;
  group: 'cabin' | 'wardrobe';
  count: 30;
}

export interface ExpandedCabinItemDef extends CabinItemDef {
  shopCategoryId?: CabinShopCategoryId;
  visualFilter?: string;
}

/**
 * Exact 20 department-store categories x 30 items each = 600 curated items.
 * 12 cabin categories (360 items) + 8 doll wardrobe categories (240 items).
 */
export const SHOP_20_CATEGORIES: readonly ShopCategoryMeta[] = [
  { id: 'cat-room', label: '梦幻房型壁纸', shortLabel: '房型壁纸', group: 'cabin', count: 30 },
  { id: 'cat-window', label: '景观魔法窗', shortLabel: '魔法窗', group: 'cabin', count: 30 },
  { id: 'cat-bed', label: '公主床与睡窝', shortLabel: '公主床', group: 'cabin', count: 30 },
  { id: 'cat-desk', label: '专注书桌工坊', shortLabel: '书桌工坊', group: 'cabin', count: 30 },
  { id: 'cat-vanity', label: '梳妆台与衣柜', shortLabel: '梳妆衣柜', group: 'cabin', count: 30 },
  { id: 'cat-sofa', label: '云朵沙发与椅凳', shortLabel: '沙发椅凳', group: 'cabin', count: 30 },
  { id: 'cat-dessert', label: '甜品饮品下午茶', shortLabel: '甜品茶吧', group: 'cabin', count: 30 },
  { id: 'cat-garden', label: '绿植花园与秋千', shortLabel: '花园秋千', group: 'cabin', count: 30 },
  { id: 'cat-lamp', label: '星月灯饰与壁炉', shortLabel: '灯饰壁炉', group: 'cabin', count: 30 },
  { id: 'cat-hobby', label: '乐器画架与学习好物', shortLabel: '乐器学习', group: 'cabin', count: 30 },
  { id: 'cat-pet', label: '萌宠伙伴与水母缸', shortLabel: '萌宠水母', group: 'cabin', count: 30 },
  { id: 'cat-decor', label: '地毯墙饰与荣誉藏品', shortLabel: '地毯藏品', group: 'cabin', count: 30 },
  { id: 'cat-headwear', label: '头饰与小恶魔兜帽', shortLabel: '头饰兜帽', group: 'wardrobe', count: 30 },
  { id: 'cat-hair', label: '前发刘海与后发造型', shortLabel: '百变发型', group: 'wardrobe', count: 30 },
  { id: 'cat-eyewear', label: '眼镜与甜酷面饰', shortLabel: '眼面饰品', group: 'wardrobe', count: 30 },
  { id: 'cat-neck', label: '领结项链与颈饰', shortLabel: '领结颈饰', group: 'wardrobe', count: 30 },
  { id: 'cat-dress', label: '童话与甜酷连衣裙', shortLabel: '连衣裙', group: 'wardrobe', count: 30 },
  { id: 'cat-tops-bottoms', label: '上衣与百褶下装', shortLabel: '上衣下装', group: 'wardrobe', count: 30 },
  { id: 'cat-shoes-wings', label: '鞋袜与小恶魔翅翼', shortLabel: '鞋袜翅翼', group: 'wardrobe', count: 30 },
  { id: 'cat-hand-aura', label: '手持法杖与周身星环', shortLabel: '法杖星环', group: 'wardrobe', count: 30 },
];

export const SHOP_CATEGORY_BY_ID: Readonly<Record<ShopCategoryId, ShopCategoryMeta>> =
  Object.fromEntries(SHOP_20_CATEGORIES.map((c) => [c.id, c])) as Record<
    ShopCategoryId,
    ShopCategoryMeta
  >;

/**
 * Exact category mapping for all 48 legacy cabin items (preserving every legacy ID verbatim).
 * Totals per category: 3+2+2+2+6+1+1+3+4+7+7+10 = 48.
 */
export const LEGACY_CABIN_CATEGORY_MAP: Readonly<Record<string, CabinShopCategoryId>> = {
  // cat-room (3)
  'room-cream': 'cat-room',
  'room-starry': 'cat-room',
  'room-sweetcool': 'cat-room',
  // cat-window (2)
  'win-sunny': 'cat-window',
  'win-moon': 'cat-window',
  // cat-bed (2)
  'bed-star': 'cat-bed',
  'bed-devil-lace': 'cat-bed',
  // cat-desk (2)
  'desk-oak': 'cat-desk',
  'desk-nebula': 'cat-desk',
  // cat-vanity (6)
  'vanity-berry': 'cat-vanity',
  'wardrobe-starry': 'cat-vanity',
  'acc-goggles': 'cat-vanity',
  'acc-crown': 'cat-vanity',
  'acc-scarf': 'cat-vanity',
  'acc-bow': 'cat-vanity',
  // cat-sofa (1)
  'bed-cream': 'cat-sofa',
  // cat-dessert (1)
  'table-dessert': 'cat-dessert',
  // cat-garden (3)
  'plant-monstera': 'cat-garden',
  'swing-star': 'cat-garden',
  'wall-shelf': 'cat-garden',
  // cat-lamp (4)
  'lamp-mushroom': 'cat-lamp',
  'lamp-planet': 'cat-lamp',
  'fireplace-cozy': 'cat-lamp',
  'trophy-starlight-lamp': 'cat-lamp',
  // cat-hobby (7)
  'gramophone-retro': 'cat-hobby',
  'guitar-sweetcool': 'cat-hobby',
  'crystal-orrery': 'cat-hobby',
  'acc-headphones': 'cat-hobby',
  'acc-glasses': 'cat-hobby',
  'acc-book': 'cat-hobby',
  'acc-wand': 'cat-hobby',
  // cat-pet (7)
  'pet-cat': 'cat-pet',
  'pet-shiba': 'cat-pet',
  'pet-batcat': 'cat-pet',
  'pet-bunny': 'cat-pet',
  'pet-hamster': 'cat-pet',
  'pet-fox': 'cat-pet',
  'cat-tree': 'cat-pet',
  // cat-decor (10)
  'rug-daisy': 'cat-decor',
  'rug-galaxy': 'cat-decor',
  'wall-poster': 'cat-decor',
  'cabinet-honor-oak': 'cat-decor',
  'gacha-booth': 'cat-decor',
  'trophy-crown-shelf': 'cat-decor',
  'trophy-mistake-mirror': 'cat-decor',
  'trophy-star-hourglass': 'cat-decor',
  'trophy-galaxy-globe': 'cat-decor',
  'trophy-aurora-prism': 'cat-decor',
};

interface PalettePreset {
  tag: string;
  vibe: string;
  theme: CabinTheme;
  filter?: string;
}

const COLOR_PALETTES: readonly PalettePreset[] = [
  { tag: '星糖原色', vibe: '柔光粉紫奶油色泽，温柔梦幻如绘本初稿', theme: 'cream', filter: undefined },
  { tag: '樱粉奶霜', vibe: '淡淡樱花粉混着绵密奶油光泽，少女感满满', theme: 'cream', filter: 'hue-rotate(338deg) saturate(1.14) brightness(1.03)' },
  { tag: '香芋星雾', vibe: '柔和香芋紫叠着微甜星光质感，浪漫又安静', theme: 'starry', filter: 'hue-rotate(18deg) saturate(1.12) brightness(1.01)' },
  { tag: '海盐薄荷', vibe: '清爽海盐薄荷绿带着夏日露珠般的通透气息', theme: 'cream', filter: 'hue-rotate(128deg) saturate(0.95) brightness(1.04)' },
  { tag: '蜜桃乌龙', vibe: '暖融融蜜桃橘配杏奶色调，像午后阳光洒满桌面', theme: 'cream', filter: 'hue-rotate(312deg) saturate(1.16) brightness(1.03)' },
  { tag: '午夜莓果', vibe: '深邃黑莓紫镶着微光星粉，甜酷气场十足', theme: 'starry', filter: 'hue-rotate(38deg) saturate(1.25) brightness(0.92) contrast(1.06)' },
  { tag: '极光冰蓝', vibe: '澄澈晴空蓝透出冷调星尘反光，越看越专注', theme: 'starry', filter: 'hue-rotate(176deg) saturate(1.08) brightness(1.03)' },
  { tag: '焦糖布丁', vibe: '烤布丁般的暖金琥珀色泽，温暖治愈不刺眼', theme: 'cream', filter: 'hue-rotate(286deg) saturate(1.12) brightness(1.02)' },
  { tag: '玫瑰云霞', vibe: '玫瑰粉霞配流金柔光，像把黄昏云朵折进小屋', theme: 'common', filter: 'hue-rotate(324deg) saturate(1.22) brightness(1.01)' },
  { tag: '青提气泡', vibe: '清新青提浅绿透出微甜气泡感，护眼又轻盈', theme: 'cream', filter: 'hue-rotate(84deg) saturate(1.04) brightness(1.05)' },
  { tag: '月光银蓝', vibe: '月华清辉般的银蓝淡紫，宁静优雅如星夜书院', theme: 'starry', filter: 'hue-rotate(204deg) saturate(0.92) brightness(1.04)' },
  { tag: '紫晶幻梦', vibe: '饱满紫晶晕染淡金星辉，自带收藏级仪式感', theme: 'starry', filter: 'hue-rotate(28deg) saturate(1.28) brightness(0.98)' },
  { tag: '抹茶奶绿', vibe: '京都抹茶与鲜奶融合的静谧浅绿，久看不累眼', theme: 'cream', filter: 'hue-rotate(104deg) saturate(0.88) brightness(1.03)' },
  { tag: '蓝莓酸奶', vibe: '蓝莓果酱旋入奶白酸奶的甜爽撞色，俏皮灵动', theme: 'starry', filter: 'hue-rotate(228deg) saturate(1.12) brightness(1.02)' },
  { tag: '琥珀蜂蜜', vibe: '透亮蜂蜜金配暖杏高光，把暖洋洋的好心情留住', theme: 'cream', filter: 'hue-rotate(296deg) saturate(1.18) brightness(1.03)' },
  { tag: '幻彩晚樱', vibe: '晚樱绯红混着星夜紫晕，甜酷童话收藏配色', theme: 'starry', filter: 'hue-rotate(348deg) saturate(1.24) brightness(0.99)' },
];

interface CabinBlueprint {
  slug: string;
  name: string;
  assetPath: string;
  slot: CabinSlotId;
  category: 'furniture' | 'pet' | 'outfit';
  roomZone: 'floor' | 'wall' | 'rug' | 'pet' | 'prop';
  interactionKind?: CabinItemDef['interactionKind'];
  zIndex: number;
  posPct: { left: number; top: number; width: number };
  starTier: GachaStarTier;
  priceCoins: number;
  paletteIdx: number;
  desc: string;
  quote: string;
}

function buildExpandedItems(
  shopCategoryId: CabinShopCategoryId,
  blueprints: readonly CabinBlueprint[]
): ExpandedCabinItemDef[] {
  return blueprints.map((bp) => {
    const pal = COLOR_PALETTES[bp.paletteIdx % COLOR_PALETTES.length]!;
    const rarity: CabinRarity = bp.starTier === 3 ? 'cozy' : 'rare';
    return {
      id: `${shopCategoryId}-${bp.slug}`,
      shopCategoryId,
      slot: bp.slot,
      category: bp.category,
      theme: pal.theme,
      name: bp.name,
      description: `${bp.desc}（${pal.vibe}）`,
      priceCoins: bp.priceCoins,
      rarity,
      starTier: bp.starTier,
      acquireMode: 'shop_or_gacha',
      roomZone: bp.roomZone,
      ...(bp.interactionKind ? { interactionKind: bp.interactionKind } : {}),
      assetPath: bp.assetPath,
      ...(pal.filter ? { visualFilter: pal.filter } : {}),
      zIndex: bp.zIndex,
      posPct: bp.posPct,
      interactQuote: bp.quote,
    };
  });
}

// ============================================================================
// 1. cat-room: 梦幻房型壁纸 (3 legacy + 27 new = 30)
// ============================================================================
const ROOM_NEW: readonly CabinBlueprint[] = [
  { slug: 'candy-living', name: '草莓糖果客厅壁纸', assetPath: './art/cabin/room-living-candy.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 5, priceCoins: 360, paletteIdx: 0, desc: '粉白草莓蛋糕拱门与糖果波浪护墙板交织的梦幻客厅全套壁纸。', quote: '整面客厅瞬间飘满草莓奶油香气，学习完快来开一场下午茶派对！' },
  { slug: 'mint-terrace', name: '薄荷玻璃花园壁纸', assetPath: './art/cabin/room-garden-terrace.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 5, priceCoins: 380, paletteIdx: 0, desc: '透明拱形玻璃花房搭配藤蔓与阳光木纹的清新露台主题壁纸。', quote: '阳光穿过玻璃花房的拱顶，连呼吸都带着薄荷绿叶的清新！' },
  { slug: 'sakura-manor', name: '樱雪童话庄园壁纸', assetPath: './art/cabin/room-living-candy.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 4, priceCoins: 160, paletteIdx: 1, desc: '缀满落樱花瓣纹路的温柔庄园壁纸，让每个角落都泛着春光。', quote: '樱雪庄园壁纸铺展完成，仿佛住进四月的童话绘本里！' },
  { slug: 'taro-castle', name: '香芋星梦城堡壁纸', assetPath: './art/cabin/room-sweetcool.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 4, priceCoins: 185, paletteIdx: 2, desc: '香芋软紫菱格配立体浮雕花线，打造甜酷小公主的专属堡垒。', quote: '香芋城堡壁纸已就位，今天也在梦幻城堡里稳稳拿满分！' },
  { slug: 'seasalt-cottage', name: '海盐云朵木屋壁纸', assetPath: './art/cabin/room-cream.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 3, priceCoins: 55, paletteIdx: 3, desc: '海盐薄荷竖条纹配原木护墙板，像海风轻拂过的安静小屋。', quote: '海盐云朵木屋清爽上线，心浮气躁时看一眼立刻静下来！' },
  { slug: 'peach-bakery', name: '蜜桃烘焙甜屋壁纸', assetPath: './art/cabin/room-living-candy.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 3, priceCoins: 68, paletteIdx: 4, desc: '奶油蜜桃色格纹墙面配蕾丝花边，像刚出炉的软绵舒芙蕾。', quote: '蜜桃烘焙屋亮起暖光，每攻克一关就像烤出一枚小星星饼干！' },
  { slug: 'midnight-velvet', name: '午夜莓果丝绒壁纸', assetPath: './art/cabin/room-sweetcool.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 5, priceCoins: 440, paletteIdx: 5, desc: '深邃黑莓丝绒质感压印暗纹星芒，沉静又带一丝酷炫反差萌。', quote: '午夜莓果丝绒墙面点亮，专注力瞬间进入满格隐秘书房模式！' },
  { slug: 'aurora-glacier', name: '极光冰川观星壁纸', assetPath: './art/cabin/room-starry.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 5, priceCoins: 480, paletteIdx: 6, desc: '屋顶流动着冰蓝极光弧线，仿佛把北极星空搬进自家书房。', quote: '极光在头顶轻轻流淌，物理光学和地理气候一下全都有画面啦！' },
  { slug: 'caramel-study', name: '焦糖布丁暖阁壁纸', assetPath: './art/cabin/room-cream.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 3, priceCoins: 60, paletteIdx: 7, desc: '焦糖暖木护墙配柔黄格子壁纸，冬天写作业也觉得暖呼呼。', quote: '焦糖暖阁已切换，像端着一杯热可可慢慢把难题解开！' },
  { slug: 'rose-sunset', name: '玫瑰晚霞云廊壁纸', assetPath: './art/cabin/room-living-candy.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 4, priceCoins: 175, paletteIdx: 8, desc: '玫瑰云霞渐变壁面配拱形雕花框，定格黄昏最温柔的十分钟。', quote: '晚霞把客厅染成玫瑰金色，今天的学习计划完成得真漂亮！' },
  { slug: 'grape-soda', name: '青提气泡温室壁纸', assetPath: './art/cabin/room-garden-terrace.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 3, priceCoins: 72, paletteIdx: 9, desc: '清脆青提绿格纹花房墙面，点缀透明光斑，护眼又清爽。', quote: '青提气泡温室开放啦，眼睛看绿色休息二十秒再出发！' },
  { slug: 'moonlight-library', name: '月华星图藏书壁纸', assetPath: './art/cabin/room-starry.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 4, priceCoins: 195, paletteIdx: 10, desc: '银蓝月光星轨壁纸搭配典雅线脚，像古老的童话魔法藏书阁。', quote: '推开月华藏书阁大门，古诗文与历史时间轴都在星图上闪光！' },
  { slug: 'amethyst-palace', name: '紫晶琉璃星殿壁纸', assetPath: './art/cabin/room-sweetcool.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 5, priceCoins: 520, paletteIdx: 11, desc: '奢华紫晶穹顶纹饰配流金星带，5 星藏家级梦幻大房主装。', quote: '欢迎来到紫晶星殿！整栋双层洋房都闪耀着学霸星辉！' },
  { slug: 'matcha-tatami', name: '抹茶晨露竹韵壁纸', assetPath: './art/cabin/room-garden-terrace.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 3, priceCoins: 58, paletteIdx: 12, desc: '淡雅抹茶青配浅木框线，安静质朴，让人立刻沉心思考。', quote: '抹茶晨露壁纸铺好啦，像在安静的竹林书院里晨读一样舒心！' },
  { slug: 'blueberry-milk', name: '蓝莓奶昔梦境壁纸', assetPath: './art/cabin/room-starry.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 3, priceCoins: 78, paletteIdx: 13, desc: '蓝莓浅蓝与鲜奶油双色拼接墙面，柔和又充满童趣。', quote: '蓝莓奶昔主题上线，连做英语拼写都像在吃甜筒一样轻快！' },
  { slug: 'honey-sunroom', name: '蜂蜜向阳花房壁纸', assetPath: './art/cabin/room-cream.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 3, priceCoins: 64, paletteIdx: 14, desc: '蜂蜜暖金与象牙白交错的向阳墙纸，每天一进屋就元气满满。', quote: '暖融融的蜂蜜阳光洒满地板，今天也要把错题统统消灭！' },
  { slug: 'crimson-sakura', name: '晚樱绮梦绘卷壁纸', assetPath: './art/cabin/room-sweetcool.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 4, priceCoins: 210, paletteIdx: 15, desc: '晚樱绯粉与深紫蕾丝勾边融合的浪漫壁纸，华丽又甜美。', quote: '晚樱绮梦卷轴展开，快邀请小伙伴一起来房间里合影留念吧！' },
  { slug: 'cloud-nursery', name: '绵云晴日粉墙壁纸', assetPath: './art/cabin/room-cream.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 3, priceCoins: 48, paletteIdx: 1, desc: '软绵绵的奶粉色云朵暗纹墙纸，像把棉花糖揉进了墙面里。', quote: '软乎乎的绵云墙面换好啦，烦恼碰到棉花糖墙都会弹走！' },
  { slug: 'lavender-breeze', name: '薰衣草风铃壁纸', assetPath: './art/cabin/room-garden-terrace.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 4, priceCoins: 145, paletteIdx: 2, desc: '玻璃花房染上淡雅薰衣草紫雾，仿佛能听见窗边风铃叮当响。', quote: '薰衣草微风吹过露台，背完这组知识点我们就去吹吹风吧！' },
  { slug: 'ocean-pearl', name: '珍珠珊瑚海湾壁纸', assetPath: './art/cabin/room-garden-terrace.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 4, priceCoins: 170, paletteIdx: 6, desc: '人鱼珍珠贝壳与蔚蓝玻璃穹顶相映，清新如海底童话宫殿。', quote: '欢迎潜入珍珠海湾小屋，静静探索生物与地理的海洋奥秘！' },
  { slug: 'vanilla-stripe', name: '香草条纹暖居壁纸', assetPath: './art/cabin/room-cream.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 3, priceCoins: 52, paletteIdx: 4, desc: '经典香草奶黄细条纹壁纸，百搭各类奶油木质与甜酷家具。', quote: '香草条纹最百搭啦，不管摆什么家具都像杂志封面一样整齐！' },
  { slug: 'nebula-observatory', name: '星云穹顶天文壁纸', assetPath: './art/cabin/room-starry.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 5, priceCoins: 550, paletteIdx: 11, desc: '繁星轨道与紫金星云交错的天文穹顶壁纸，终极星空收藏。', quote: '整座星云天文台为你点亮，向着全科满星的星辰大海进发！' },
  { slug: 'mint-macaron', name: '马卡龙薄荷屋壁纸', assetPath: './art/cabin/room-living-candy.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 3, priceCoins: 82, paletteIdx: 3, desc: '薄荷绿糖霜护墙与奶油弧顶组合，清凉解腻的法式甜点屋。', quote: '马卡龙薄荷屋清爽登场，思路也像薄荷糖一样透亮清晰！' },
  { slug: 'golden-autumn', name: '秋日枫糖绘本壁纸', assetPath: './art/cabin/room-garden-terrace.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 4, priceCoins: 155, paletteIdx: 7, desc: '暖金枫糖色阳光透进玻璃廊，像童话镇最诗意的金色秋天。', quote: '秋日枫糖光晕洒满露台，读一首古诗再合适不过啦！' },
  { slug: 'crystal-frost', name: '水晶雪境星屋壁纸', assetPath: './art/cabin/room-starry.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 4, priceCoins: 220, paletteIdx: 10, desc: '冰晶雪花浮雕与澄蓝夜空交辉，像住进水晶八音盒里。', quote: '水晶雪境小屋晶莹剔透，把每一道易错点都看得清清楚楚！' },
  { slug: 'berry-check', name: '莓果甜格子壁纸', assetPath: './art/cabin/room-living-candy.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 3, priceCoins: 88, paletteIdx: 15, desc: '树莓粉紫格子搭配奶油蕾丝线脚，活泼明快又充满活力。', quote: '莓果甜格子墙面铺好啦，给大房子注入双倍多巴胺活力！' },
  { slug: 'twilight-opera', name: '暮光星纱歌剧壁纸', assetPath: './art/cabin/room-sweetcool.webp', slot: 'room', category: 'furniture', roomZone: 'wall', zIndex: 1, posPct: { left: 0, top: 0, width: 100 }, starTier: 5, priceCoins: 495, paletteIdx: 8, desc: '垂坠星纱幔帐与玫瑰暮光穹顶的盛大剧场主题墙面，典雅华贵。', quote: '暮光歌剧大厅拉开帷幕，今天的主角就是认真学习的你！' },
];

// ============================================================================
// 2. cat-window: 景观魔法窗 (2 legacy + 28 new = 30)
// ============================================================================
const WINDOW_NEW: readonly CabinBlueprint[] = [
  { slug: 'sakura-arch', name: '樱花蕾丝童话拱窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 5, priceCoins: 340, paletteIdx: 0, desc: '奶油粉白立体花瓣拱窗，窗外飘落柔美樱花瓣与微光云影。', quote: '推开樱花童话拱窗，花瓣随风飘进来，记得顺便远眺二十秒哦！' },
  { slug: 'taro-sakura', name: '香芋紫藤花格窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 4, priceCoins: 150, paletteIdx: 2, desc: '垂坠淡紫藤花簇的梦幻双开格窗，微风拂过自带香气。', quote: '紫藤花串轻轻摇曳，学习累了就站在窗边伸个大懒腰吧！' },
  { slug: 'mint-breeze', name: '薄荷晴风百叶拱窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 3, priceCoins: 55, paletteIdx: 3, desc: '薄荷绿漆面圆拱花窗，框住一片澄澈清凉的夏日天空。', quote: '清爽的海风从薄荷拱窗吹进来，大脑立刻清醒透亮！' },
  { slug: 'peach-cloud', name: '蜜桃云霞观景窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 3, priceCoins: 62, paletteIdx: 4, desc: '蜜桃奶油窗框配软蓬云朵窗帘，框住最甜的晚霞天际线。', quote: '窗外飘过一朵蜜桃味的晚霞云，加油再攻克一关吧！' },
  { slug: 'midnight-stained', name: '午夜星芒彩绘拱窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 5, priceCoins: 420, paletteIdx: 5, desc: '甜酷暗紫星夜窗棂镶嵌彩绘玻璃，月光穿过投下梦幻光斑。', quote: '彩绘玻璃把月光拆成了七彩光谱，像极了物理光学小实验！' },
  { slug: 'aurora-skylight', name: '极光冰晶天幕窗', assetPath: './art/cabin/win-moon.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 5, priceCoins: 460, paletteIdx: 6, desc: '通透冰蓝拱窗倒映着璀璨极光带，宛如极地观测站的魔法舷窗。', quote: '极光在窗外轻轻舞动，闭眼深呼吸三秒，灵感马上报到！' },
  { slug: 'caramel-sunbeam', name: '焦糖暖阳落地拱窗', assetPath: './art/cabin/win-sunny.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 3, priceCoins: 50, paletteIdx: 7, desc: '焦糖原木雕花圆窗，每天清晨第一缕温柔日光都会从这里溜进来。', quote: '暖阳透过焦糖木窗格，在书桌上画出一排整齐的小方格！' },
  { slug: 'rose-balcony', name: '玫瑰花环童话窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 4, priceCoins: 175, paletteIdx: 8, desc: '缠满粉红小玫瑰的拱形木窗，窗台还停着软糯棉花云。', quote: '玫瑰花环窗台传来阵阵清香，每一朵小花都在为你鼓掌！' },
  { slug: 'forest-vine', name: '青提藤蔓森林窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 3, priceCoins: 68, paletteIdx: 9, desc: '绿意盎然的攀援花藤环绕窗框，带来森林精灵般的清新视界。', quote: '看看窗外的翠绿藤蔓，放松睫状肌，护眼又高效！' },
  { slug: 'silver-crescent', name: '银月星轨观测窗', assetPath: './art/cabin/win-moon.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 4, priceCoins: 190, paletteIdx: 10, desc: '银蓝雕花观测圆窗，精准锁定夜晚最亮的那一轮弯月。', quote: '月亮今晚格外明亮，把知识点过一遍就可以安心休息啦！' },
  { slug: 'amethyst-comet', name: '紫晶流星祈愿窗', assetPath: './art/cabin/win-moon.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 5, priceCoins: 510, paletteIdx: 11, desc: '紫晶镶边星穹窗，每隔片刻就能看见一颗流星悄然划过。', quote: '快看，一颗紫晶流星划过窗前！许个一次通关的小愿望吧！' },
  { slug: 'matcha-bamboo', name: '抹茶听竹轩窗', assetPath: './art/cabin/win-sunny.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 3, priceCoins: 58, paletteIdx: 12, desc: '抹茶青竹纹雅致窗棂，窗外云淡风轻，带着古诗意境。', quote: '风吹翠竹沙沙作响，背古诗的感觉一下子就出来啦！' },
  { slug: 'blueberry-sky', name: '蓝莓晴空泡泡窗', assetPath: './art/cabin/win-sunny.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 3, priceCoins: 74, paletteIdx: 13, desc: '蓝莓蓝弧形玻璃窗，像潜艇又像童话飞艇的透明观景舱。', quote: '星际飞艇观景窗已就绪，下一站准备飞往哪一科的星海呢？' },
  { slug: 'honey-meadow', name: '蜂蜜向日葵花窗', assetPath: './art/cabin/win-sunny.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 3, priceCoins: 65, paletteIdx: 14, desc: '暖金向日葵配色圆拱窗，无论外面阴晴都能收获阳光好心情。', quote: '向阳花窗永远朝着太阳微笑，你认真解题的样子也一样闪亮！' },
  { slug: 'crimson-dusk', name: '绯樱晚风雕花窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 4, priceCoins: 205, paletteIdx: 15, desc: '绯红樱枝斜倚在雕花窗沿，晚风轻吹花瓣翩跹起舞。', quote: '绯樱在窗边悄悄探头，夸你今天的正确率又创新高啦！' },
  { slug: 'cotton-pink', name: '棉花糖粉云圆窗', assetPath: './art/cabin/win-sunny.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 3, priceCoins: 48, paletteIdx: 1, desc: '嫩粉色圆润窗框，像咬了一口的草莓棉花糖一样软糯可爱。', quote: '棉花糖云朵慢悠悠飘过，慢慢想，不用急着抢答哦！' },
  { slug: 'lavender-moon', name: '薰衣草弯月轩窗', assetPath: './art/cabin/win-moon.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 4, priceCoins: 140, paletteIdx: 2, desc: '薰衣草紫纱帘配弯月夜空，给卧室带来安稳甜美的梦境。', quote: '轻轻拉上薰衣草纱帘，点亮小灯，安静整理今天的错题本吧。' },
  { slug: 'coral-porthole', name: '海蓝珍珠舷窗', assetPath: './art/cabin/win-sunny.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 4, priceCoins: 165, paletteIdx: 6, desc: '水色玻璃与珍珠镶边的海景圆窗，听得见远处浪花轻拍声。', quote: '海风带着咸咸的清新味道吹进屋里，疲惫感一下子消散啦！' },
  { slug: 'vanilla-lace', name: '香草蕾丝双开窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 3, priceCoins: 82, paletteIdx: 14, desc: '奶油香草色双开雕花窗，缀着精细花边，典雅又温馨。', quote: '推开香草蕾丝双开窗，让新鲜空气和好心情一起住进来！' },
  { slug: 'starlight-rose', name: '星辉玫瑰圆拱窗', assetPath: './art/cabin/win-moon.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 4, priceCoins: 215, paletteIdx: 8, desc: '玫瑰粉金边框包裹璀璨夜星，浪漫得像童话城堡的塔楼窗。', quote: '塔楼的星辉玫瑰窗为你亮着，每一颗星星都记着你的努力！' },
  { slug: 'dew-clover', name: '四叶草晨雾花窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 3, priceCoins: 76, paletteIdx: 12, desc: '缀着幸运四叶草浮雕的清透玻璃窗，送你整天好运气。', quote: '四叶草花窗送来好运加持，今天遇到的难题一定迎刃而解！' },
  { slug: 'galaxy-prism', name: '银河棱镜全景窗', assetPath: './art/cabin/win-moon.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 5, priceCoins: 540, paletteIdx: 11, desc: '能够折射星河七彩微光的顶级水晶全景窗，5 星镇房之宝。', quote: '整片星河在棱镜玻璃上流转，你的知识星图也在越点越亮！' },
  { slug: 'amber-autumn', name: '琥珀暖枫观景窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 3, priceCoins: 88, paletteIdx: 7, desc: '暖琥珀色调的秋日童话花窗，窗边飘落金黄枫叶剪影。', quote: '一片金黄枫叶落在窗台，提醒你收获的季节就在前方！' },
  { slug: 'cobalt-nebula', name: '深蓝星云双拱窗', assetPath: './art/cabin/win-moon.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 4, priceCoins: 180, paletteIdx: 13, desc: '钴蓝星云夜色透过圆拱窗格洒下，神秘又宁静。', quote: '凝望深蓝星云十秒钟，混乱的思路立刻排成整齐队列！' },
  { slug: 'berry-gothic', name: '甜酷紫莓蝴蝶窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 4, priceCoins: 230, paletteIdx: 5, desc: '黑莓紫蕾丝拱门配粉晶蝶结装饰，甜酷公主房的完美窗景。', quote: '紫莓蝴蝶窗开启夜间模式，星光与花香一起陪伴你的夜晚！' },
  { slug: 'mint-dewdrop', name: '冰薄荷露珠晴窗', assetPath: './art/cabin/win-sunny.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 3, priceCoins: 46, paletteIdx: 3, desc: '冰薄荷绿清透圆窗，窗玻璃挂着晶莹剔透的晨露反光。', quote: '露珠在窗边闪闪发亮，清晨背单词记忆效率翻倍哦！' },
  { slug: 'peach-starfall', name: '桃粉流星夜光窗', assetPath: './art/cabin/win-moon.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 4, priceCoins: 168, paletteIdx: 4, desc: '桃粉晚霞渐入星夜的奇幻双色窗，昼夜之美同时珍藏。', quote: '桃粉星夜交界处的天空最温柔，祝你今天满载而归！' },
  { slug: 'celestial-palace', name: '穹顶圣辉花园窗', assetPath: './art/shop/shop-window-sakura.webp', slot: 'window', category: 'furniture', roomZone: 'wall', interactionKind: 'window', zIndex: 10, posPct: { left: 8, top: 7, width: 22 }, starTier: 5, priceCoins: 560, paletteIdx: 10, desc: '镶嵌鎏金星环与透明花瓣玻璃的殿堂级魔法窗，流光溢彩。', quote: '穹顶圣辉花窗缓缓展开，整片童话星海都成了你的窗外风景！' },
];

// ============================================================================
// 3. cat-bed: 公主床与睡窝 (2 legacy + 28 new = 30)
// ============================================================================
const BED_NEW: readonly CabinBlueprint[] = [
  { slug: 'cloud-canopy', name: '云朵纱幔公主床', assetPath: './art/shop/shop-bed-cloud-canopy.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 5, priceCoins: 380, paletteIdx: 0, desc: '垂挂半透明粉白星空纱幔与柔软云朵靠枕的旗舰级 3D 公主床。', quote: '躺进云朵纱幔公主床，连梦里都在轻轻飘着草莓棉花云！' },
  { slug: 'sakura-canopy', name: '樱粉蝴蝶结架子床', assetPath: './art/shop/shop-bed-cloud-canopy.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 4, priceCoins: 185, paletteIdx: 1, desc: '樱花粉丝绸床幔配蓬松双层羽绒被，甜美到让人忍不住打滚。', quote: '樱粉架子床已经铺平被角，学完今天任务就来安心睡个好觉！' },
  { slug: 'taro-canopy', name: '香芋梦境星纱床', assetPath: './art/shop/shop-bed-cloud-canopy.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 4, priceCoins: 210, paletteIdx: 2, desc: '淡雅香芋紫星纱垂落四柱，床上点缀软绵星星小抱枕。', quote: '香芋星纱轻轻晃动，把白天的所有辛苦都温柔抚平啦！' },
  { slug: 'mint-nest', name: '薄荷冰沙懒人睡窝', assetPath: './art/cabin/bed-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 58, top: 44, width: 28 }, starTier: 3, priceCoins: 62, paletteIdx: 3, desc: '清凉薄荷色软包睡窝配冰激凌圆抱枕，午休小憩超舒爽。', quote: '钻进薄荷懒人睡窝闭目养神十分钟，醒来思路比冰沙还清爽！' },
  { slug: 'peach-puff-bed', name: '蜜桃舒芙蕾软床', assetPath: './art/shop/shop-bed-cloud-canopy.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 3, priceCoins: 88, paletteIdx: 4, desc: '软绵蜜桃奶油蓬蓬被套，踩上去像跌进刚出炉的云朵蛋糕。', quote: '蜜桃舒芙蕾软床向你招手：今天表现超棒，值得一个甜甜的美梦！' },
  { slug: 'midnight-queen', name: '午夜星冠甜酷大床', assetPath: './art/cabin/bed-devil-lace.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 5, priceCoins: 460, paletteIdx: 5, desc: '黑莓丝绒雕花床头配暗紫蕾丝被罩，气场满分的甜酷主卧神床。', quote: '午夜星冠大床已铺好丝绒被，甜酷学霸也要保证充足睡眠哦！' },
  { slug: 'aurora-cradle', name: '极光水晶摇篮床', assetPath: './art/shop/shop-bed-cloud-canopy.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 5, priceCoins: 510, paletteIdx: 6, desc: '冰蓝透明星纱像极光垂落床畔，自带柔和助眠星尘光晕。', quote: '极光水晶摇篮床轻轻摇曳，愿你在梦里也能轻松串联全部考点！' },
  { slug: 'caramel-cottage-bed', name: '焦糖暖木单人床', assetPath: './art/cabin/bed-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 58, top: 44, width: 28 }, starTier: 3, priceCoins: 52, paletteIdx: 7, desc: '温暖焦糖色格纹厚棉被配圆鼓鼓星星靠垫，质朴又安稳。', quote: '盖上厚厚的焦糖格子被，暖融融地充好电明天继续冲关！' },
  { slug: 'rose-velvet-bed', name: '玫瑰丝绒蕾丝床', assetPath: './art/cabin/bed-devil-lace.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 4, priceCoins: 225, paletteIdx: 8, desc: '玫瑰绯粉丝绒床屏缀满珍珠荷叶边，华丽又柔软。', quote: '玫瑰丝绒床轻轻散出花香，累了就拉小人偶上来盖被小憩吧！' },
  { slug: 'clover-nap-pod', name: '青提森林午睡窝', assetPath: './art/cabin/bed-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 58, top: 44, width: 28 }, starTier: 3, priceCoins: 58, paletteIdx: 9, desc: '清脆青提绿绒布圆窝，靠着毛绒月亮抱枕看课外书最惬意。', quote: '窝在青提午睡窝里翻几页名著导读，轻松又长知识！' },
  { slug: 'silver-moon-canopy', name: '银月星河帷幔床', assetPath: './art/shop/shop-bed-cloud-canopy.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 5, priceCoins: 490, paletteIdx: 10, desc: '银蓝星幕纱帘环绕整张大床，仿佛枕着一弯银月入眠。', quote: '银月星河帷幔轻轻合上，今晚一定能睡个香甜的好觉！' },
  { slug: 'amethyst-lace-bed', name: '紫晶蝶结公主床', assetPath: './art/cabin/bed-devil-lace.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 4, priceCoins: 235, paletteIdx: 11, desc: '透亮紫晶蝶结床头镶嵌星光金边，精致得像童话王宫寝具。', quote: '紫晶蝶结公主床准备完毕，欢迎把最喜欢的玩偶都摆上床头！' },
  { slug: 'matcha-cloud-bed', name: '抹茶奶盖软绵床', assetPath: './art/shop/shop-bed-cloud-canopy.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 3, priceCoins: 76, paletteIdx: 12, desc: '抹茶浅绿配厚实奶白被套，清爽自然，越看越放松。', quote: '抹茶奶盖软床蓬松弹润，午后小睡十五分钟最提神！' },
  { slug: 'blueberry-star-nest', name: '蓝莓奶云圆睡窝', assetPath: './art/cabin/bed-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 58, top: 44, width: 28 }, starTier: 3, priceCoins: 66, paletteIdx: 13, desc: '蓝莓浅蓝圆筒状毛绒窝，四周环绕护腰软垫，安全感满格。', quote: '缩进蓝莓圆睡窝里听一首轻音乐，压力瞬间清零！' },
  { slug: 'honey-bear-bed', name: '蜂蜜小熊棉被床', assetPath: './art/cabin/bed-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 58, top: 44, width: 28 }, starTier: 3, priceCoins: 72, paletteIdx: 14, desc: '蜂蜜奶黄色厚绒睡窝配圆耳朵靠枕，暖萌得像小熊冬眠窝。', quote: '蜂蜜小熊暖被已经烘热啦，早睡早起才能记忆力超群！' },
  { slug: 'crimson-ribbon-bed', name: '晚樱丝带甜酷床', assetPath: './art/cabin/bed-devil-lace.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 4, priceCoins: 198, paletteIdx: 15, desc: '晚樱绯粉与深紫蕾丝碰撞的梦幻大床，自带精致蝴蝶结床尾。', quote: '晚樱丝带床铺得整整齐齐，睡前默背两句古诗记忆更牢哦！' },
  { slug: 'plush-slumber-nest', name: '毛绒熊堆懒人窝', assetPath: './art/shop/shop-plush-bear-pile.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 58, top: 46, width: 26 }, starTier: 4, priceCoins: 145, paletteIdx: 0, desc: '由数十只软萌奶油小熊靠垫堆叠而成的超级治愈午睡角。', quote: '扑进毛绒熊堆里打个滚，整个人都被软绵绵的拥抱包围啦！' },
  { slug: 'pink-bear-nest', name: '草莓熊软垫睡角', assetPath: './art/shop/shop-plush-bear-pile.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 58, top: 46, width: 26 }, starTier: 3, priceCoins: 82, paletteIdx: 1, desc: '粉嫩草莓熊毛绒抱枕城堡，软到坐下去就不想起来。', quote: '草莓熊软垫角暖呼呼的，读完一篇英语短文来靠一会儿吧！' },
  { slug: 'taro-bear-nest', name: '香芋熊云朵抱枕堆', assetPath: './art/shop/shop-plush-bear-pile.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 58, top: 46, width: 26 }, starTier: 3, priceCoins: 86, paletteIdx: 2, desc: '香芋淡紫绒毛熊靠垫山，甜酷卧室里最受欢迎的秘密基地。', quote: '香芋小熊们排排坐好，随时准备听你分享今天的新收获！' },
  { slug: 'mint-bear-nest', name: '薄荷熊软绵午睡堆', assetPath: './art/shop/shop-plush-bear-pile.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 58, top: 46, width: 26 }, starTier: 3, priceCoins: 78, paletteIdx: 3, desc: '海盐薄荷色毛绒熊靠垫阵，清爽不闷热，四季都好躺。', quote: '薄荷小熊靠垫弹性满格，靠着它背地理山脉图超轻松！' },
  { slug: 'peach-lace-princess', name: '蜜桃珍珠蕾丝床', assetPath: './art/cabin/bed-devil-lace.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 4, priceCoins: 176, paletteIdx: 4, desc: '蜜桃暖橘色调蕾丝公主床，床头挂着圆润珍珠小串珠。', quote: '蜜桃珍珠床散发暖甜光晕，祝你今晚做个摘星星的美梦！' },
  { slug: 'starlight-canopy-gold', name: '流金星辉王冠大床', assetPath: './art/shop/shop-bed-cloud-canopy.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 5, priceCoins: 560, paletteIdx: 14, desc: '流金穹顶挂帘与云朵厚床垫的梦幻顶配床，全屋最耀眼的睡梦殿堂。', quote: '流金星辉王冠床闪耀登场，只有坚持打卡的小冠军配得上它！' },
  { slug: 'sky-ribbon-bed', name: '晴空丝带云端床', assetPath: './art/cabin/bed-devil-lace.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 4, priceCoins: 162, paletteIdx: 6, desc: '晴空淡蓝丝带与云白荷叶边交织的轻盈软床，仿佛睡在云端。', quote: '闭上眼睛就像乘着晴空白云飘在天空里，好舒服呀！' },
  { slug: 'lavender-star-nest', name: '薰衣草星梦软窝', assetPath: './art/cabin/bed-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 58, top: 44, width: 28 }, starTier: 3, priceCoins: 68, paletteIdx: 2, desc: '薰衣草浅紫懒人圆垫配弯月靠枕，安神助眠的温柔角落。', quote: '薰衣草清香萦绕在软窝旁，放松肩膀休息五分钟吧！' },
  { slug: 'rose-cloud-canopy', name: '玫瑰云霞纱幔床', assetPath: './art/shop/shop-bed-cloud-canopy.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 4, priceCoins: 230, paletteIdx: 8, desc: '玫瑰粉霞双层床幔缀着发光小星灯，浪漫氛围直接拉满。', quote: '玫瑰星灯轻轻亮起，给努力一整天的你道一声晚安！' },
  { slug: 'berry-plush-mountain', name: '黑莓甜酷抱枕山', assetPath: './art/shop/shop-plush-bear-pile.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 58, top: 46, width: 26 }, starTier: 4, priceCoins: 158, paletteIdx: 5, desc: '午夜黑莓与樱花粉撞色毛绒小熊抱枕堆，甜酷卧室必入软装。', quote: '黑莓小熊抱枕山软弹无比，快把紫莓酱拖过来一起窝着！' },
  { slug: 'cocoa-biscuit-bed', name: '可可饼干格纹床', assetPath: './art/cabin/bed-devil-lace.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 3, priceCoins: 92, paletteIdx: 7, desc: '酥脆曲奇焦糖色与奶白蕾丝组合的暖系公主床，温馨又复古。', quote: '可可饼干床香甜暖和，躺上去像被刚烤好的饼干香气拥抱！' },
  { slug: 'nebula-royal-canopy', name: '银河皇室纱帐大床', assetPath: './art/shop/shop-bed-cloud-canopy.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 42, width: 32 }, starTier: 5, priceCoins: 540, paletteIdx: 11, desc: '紫晶星空纱帐配流金星星吊饰，童话镇最高规格的 5 星梦幻主床。', quote: '银河皇室大床已经点亮星幕，睡醒之后战斗力满格复活！' },
];

// ============================================================================
// 4. cat-desk: 专注书桌工坊 (2 legacy + 28 new = 30)
// ============================================================================
const DESK_NEW: readonly CabinBlueprint[] = [
  { slug: 'sweetcool-star', name: '甜酷星光小恶魔书桌', assetPath: './art/shop/shop-desk-sweetcool.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 5, priceCoins: 390, paletteIdx: 0, desc: '黑莓紫晶拱门书架配樱粉爱心椅背的 3D 旗舰专注学习桌。', quote: '坐上甜酷星光书桌，数学压轴和物理光学瞬间思路清晰！' },
  { slug: 'castle-bookshelf', name: '童话城堡魔法书柜', assetPath: './art/shop/shop-bookshelf-castle.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 8, top: 38, width: 26 }, starTier: 5, priceCoins: 360, paletteIdx: 0, desc: '尖顶城堡造型多层 3D 书柜，整整齐齐排满七科探险秘籍。', quote: '童话城堡书柜里藏着全部知识点，随时翻开温故知新！' },
  { slug: 'sakura-study-desk', name: '樱粉蝴蝶结书桌', assetPath: './art/shop/shop-desk-sweetcool.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 4, priceCoins: 175, paletteIdx: 1, desc: '樱花粉烤漆桌面搭配多层收纳格与心形护眼台灯架。', quote: '樱粉书桌桌面一尘不染，把草稿纸摆好咱们稳稳算分！' },
  { slug: 'taro-arch-desk', name: '香芋星轨双层书桌', assetPath: './art/shop/shop-desk-sweetcool.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 4, priceCoins: 195, paletteIdx: 2, desc: '香芋淡紫桌面印着精致星轨刻度，自带收纳抽屉与小笔筒。', quote: '香芋星轨书桌开启专注结界，今天一次性拿下三个三星关！' },
  { slug: 'mint-oak-desk', name: '薄荷清新护眼书桌', assetPath: './art/cabin/desk-oak.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 3, priceCoins: 55, paletteIdx: 3, desc: '薄荷浅绿配原木桌腿的护眼书桌，清爽不反光，长学不累。', quote: '薄荷书桌自带护眼滤镜，默写单词又快又准！' },
  { slug: 'peach-craft-desk', name: '蜜桃手账手作书桌', assetPath: './art/cabin/desk-oak.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 3, priceCoins: 64, paletteIdx: 4, desc: '蜜桃杏奶色宽敞书桌，足够同时摊开课本、错题本和彩色荧光笔。', quote: '把错因用荧光笔标出来，蜜桃手账书桌陪你越写越有条理！' },
  { slug: 'midnight-lab-desk', name: '午夜星云物理实验桌', assetPath: './art/shop/shop-desk-sweetcool.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 5, priceCoins: 450, paletteIdx: 5, desc: '午夜黑莓与紫晶荧光线条打造的科学实验书桌，酷感十足。', quote: '物理实验桌电源接通！透镜成像和密度天平规律一键掌握！' },
  { slug: 'aurora-research-desk', name: '极光冰蓝科研桌', assetPath: './art/cabin/desk-nebula.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 4, priceCoins: 215, paletteIdx: 6, desc: '冰蓝流光桌面配星盘支架，像极地科考站里的迷你智慧桌。', quote: '极光科研桌进入推演模式，一步步把已知条件列出来吧！' },
  { slug: 'caramel-scholar-desk', name: '焦糖实木学霸书桌', assetPath: './art/cabin/desk-oak.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 3, priceCoins: 58, paletteIdx: 7, desc: '温润焦糖色实木书桌，抽屉里放着整套直尺、圆规与三角板。', quote: '几何作图工具全在抽屉里，画辅助线的时候最趁手啦！' },
  { slug: 'rose-castle-bookcase', name: '玫瑰塔楼童话书柜', assetPath: './art/shop/shop-bookshelf-castle.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 8, top: 38, width: 26 }, starTier: 4, priceCoins: 188, paletteIdx: 8, desc: '玫瑰绯粉屋顶的双塔书架，每层都摆着装帧精美的典藏书。', quote: '玫瑰塔楼书柜满满当当，每一本书都是你亲手解锁的勋章！' },
  { slug: 'clover-study-table', name: '青提绿意专注课桌', assetPath: './art/cabin/desk-oak.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 3, priceCoins: 60, paletteIdx: 9, desc: '青提嫩绿烤漆桌板，清新自然，适合生物地理识图特训。', quote: '青提专注课桌已擦亮，生物识图热区一定百发百中！' },
  { slug: 'silver-observatory-desk', name: '银月星算魔法桌', assetPath: './art/cabin/desk-nebula.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 4, priceCoins: 205, paletteIdx: 10, desc: '银蓝星图纹样书桌，桌面自带防滑绒垫与精密刻度尺。', quote: '银月星算桌帮你校准每一步计算，绝不漏掉负号和括号！' },
  { slug: 'amethyst-castle-shelf', name: '紫晶穹顶魔法书塔', assetPath: './art/shop/shop-bookshelf-castle.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 8, top: 38, width: 26 }, starTier: 5, priceCoins: 520, paletteIdx: 11, desc: '紫晶星冠尖顶的 5 星藏书塔，仿佛藏着整片学海的奥秘。', quote: '紫晶魔法书塔绽放微光，翻开任意一页都能找到解题钥匙！' },
  { slug: 'matcha-writing-desk', name: '抹茶书院临摹桌', assetPath: './art/cabin/desk-oak.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 3, priceCoins: 68, paletteIdx: 12, desc: '抹茶青雅致桌面配笔架与镇纸，特别适合语文古诗默写。', quote: '静下心来一笔一画写清易错偏旁，古诗默写稳拿满分！' },
  { slug: 'blueberry-coding-desk', name: '蓝莓星图智慧桌', assetPath: './art/shop/shop-desk-sweetcool.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 4, priceCoins: 165, paletteIdx: 13, desc: '蓝莓蓝白撞色科技感学习桌，收纳格里摆满精致小手办。', quote: '蓝莓智慧桌启动思维导图模式，历史时间线一秒理顺！' },
  { slug: 'honey-castle-shelf', name: '蜂蜜童话城堡书架', assetPath: './art/shop/shop-bookshelf-castle.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 8, top: 38, width: 26 }, starTier: 4, priceCoins: 155, paletteIdx: 14, desc: '暖金蜂蜜色童话尖塔书柜，把学习区装点得像温暖绘本屋。', quote: '蜂蜜城堡书架暖洋洋的，每读完一张知识卡就多点亮一扇小窗！' },
  { slug: 'crimson-academy-desk', name: '晚樱学院雕花书桌', assetPath: './art/shop/shop-desk-sweetcool.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 4, priceCoins: 225, paletteIdx: 15, desc: '晚樱绯粉与深紫雕花学院风书桌，优雅又干练。', quote: '晚樱学院书桌陪你认真审题，把每一个陷阱选项都一眼识破！' },
  { slug: 'mint-castle-shelf', name: '海盐薄荷城堡书柜', assetPath: './art/shop/shop-bookshelf-castle.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 8, top: 38, width: 26 }, starTier: 3, priceCoins: 88, paletteIdx: 3, desc: '清爽海盐薄荷绿城堡造型书架，装满自然博物与地理图册。', quote: '薄荷城堡书柜打开啦，中国地形三大阶梯和山脉全在这里！' },
  { slug: 'pink-nebula-desk', name: '草莓星云绘梦桌', assetPath: './art/cabin/desk-nebula.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 3, priceCoins: 84, paletteIdx: 1, desc: '草莓粉紫渐变星云桌面，既能专心写卷子又能画插画。', quote: '草莓星云书桌软萌又好用，把今日学习目标一项项打勾吧！' },
  { slug: 'peach-castle-shelf', name: '蜜桃糖霜书塔柜', assetPath: './art/shop/shop-bookshelf-castle.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 8, top: 38, width: 26 }, starTier: 3, priceCoins: 92, paletteIdx: 4, desc: '蜜桃奶油糖霜色的迷你城堡书塔，连书立都是小桃子造型。', quote: '蜜桃书塔把英语词汇本分类放好，查词复习超级顺手！' },
  { slug: 'lavender-nebula-desk', name: '薰衣草星盘书桌', assetPath: './art/cabin/desk-nebula.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 3, priceCoins: 78, paletteIdx: 2, desc: '薰衣草紫星空书桌，附带迷你旋转星盘与静音桌面时钟。', quote: '静静听着秒针轻走，在薰衣草星盘桌前稳步攻克新章节！' },
  { slug: 'aurora-castle-shelf', name: '极光水晶书阁塔', assetPath: './art/shop/shop-bookshelf-castle.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 8, top: 38, width: 26 }, starTier: 5, priceCoins: 480, paletteIdx: 6, desc: '冰蓝透明水晶屋顶的童话书阁，每一层都透出柔和冰蓝灯带。', quote: '极光书阁塔点亮柔光灯带，像一座装满智慧水晶的魔法宝库！' },
  { slug: 'berry-castle-shelf', name: '暗夜莓果古堡书柜', assetPath: './art/shop/shop-bookshelf-castle.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 8, top: 38, width: 26 }, starTier: 4, priceCoins: 235, paletteIdx: 5, desc: '黑莓暗紫与粉金星徽装饰的哥特甜酷风古堡书柜。', quote: '暗夜古堡书柜气场拉满，把错题封印进书架就再也不怕它啦！' },
  { slug: 'clover-castle-shelf', name: '翡翠森林精灵书柜', assetPath: './art/shop/shop-bookshelf-castle.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 8, top: 38, width: 26 }, starTier: 3, priceCoins: 95, paletteIdx: 9, desc: '青提翡翠绿童话树屋风书柜，散发自然森系气息。', quote: '精灵书柜整理好全部自然笔记，生物实验步骤倒背如流！' },
  { slug: 'rose-nebula-desk', name: '玫瑰星轨学霸书桌', assetPath: './art/cabin/desk-nebula.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 4, priceCoins: 168, paletteIdx: 8, desc: '玫瑰粉与流金星轨交织的梦想学习桌，自带满满仪式感。', quote: '坐在玫瑰星轨书桌前，感觉每一道难题都能开出花来！' },
  { slug: 'vanilla-oak-desk', name: '香草奶油折叠书桌', assetPath: './art/cabin/desk-oak.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 3, priceCoins: 45, paletteIdx: 14, desc: '圆润倒角香草奶油桌面，轻巧简约，任何房间都能轻松摆下。', quote: '香草书桌干干净净，只放一支笔和本子，专注力最不容易分散！' },
  { slug: 'starlight-master-desk', name: '星穹全科冠军工坊桌', assetPath: './art/shop/shop-desk-sweetcool.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 25, posPct: { left: 6, top: 44, width: 28 }, starTier: 5, priceCoins: 580, paletteIdx: 11, desc: '紫金流光雕花双层冠军书桌，配独立星环笔座与荣耀铭牌。', quote: '星穹全科冠军工坊桌已激活！稳扎稳打，冲向最终大满贯！' },
  { slug: 'silver-castle-shelf', name: '月华星语藏书塔', assetPath: './art/shop/shop-bookshelf-castle.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 8, top: 38, width: 26 }, starTier: 4, priceCoins: 200, paletteIdx: 10, desc: '银月蓝白尖顶藏书塔，像把整座星光学院图书馆搬回了二楼。', quote: '月华藏书塔轻轻发亮，随时欢迎你来查阅任意学科宝典！' },
];

// ============================================================================
// 5. cat-vanity: 梳妆台与衣柜 (6 legacy + 24 new = 30)
// ============================================================================
const VANITY_NEW: readonly CabinBlueprint[] = [
  { slug: 'star-vanity', name: '星光梦幻贝壳梳妆台', assetPath: './art/shop/shop-vanity-star.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 25, posPct: { left: 10, top: 42, width: 24 }, starTier: 5, priceCoins: 380, paletteIdx: 0, desc: '粉紫奶油雕花星月镜框与闪耀梳妆灯泡打造的 3D 旗舰梳妆台。', quote: '星光梳妆台亮起柔光灯，快点开衣橱换上一套闪亮新穿搭！' },
  { slug: 'boutique-rack', name: '精品裙装展示衣架', assetPath: './art/shop/shop-wardrobe-rack.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 23, posPct: { left: 68, top: 34, width: 24 }, starTier: 5, priceCoins: 350, paletteIdx: 0, desc: '挂满蓬蓬纱裙与精致蝴蝶结衣架的童话精品屋开放式衣橱架。', quote: '精品展示衣架推出来啦，每一条连衣裙都在等你试穿！' },
  { slug: 'heart-wall-mirror', name: '童话爱心浮雕挂镜', assetPath: './art/shop/shop-mirror-heart.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', interactionKind: 'dressup', zIndex: 14, posPct: { left: 38, top: 14, width: 20 }, starTier: 4, priceCoins: 160, paletteIdx: 0, desc: '奶油粉金翅膀与珍珠点缀的 3D 立体爱心壁挂魔镜，轻点直通换装间。', quote: '爱心魔镜照一照，今天的好气色和自信笑容都满分！' },
  { slug: 'sakura-vanity', name: '樱粉奶油蝴蝶梳妆台', assetPath: './art/shop/shop-vanity-star.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 25, posPct: { left: 10, top: 42, width: 24 }, starTier: 4, priceCoins: 175, paletteIdx: 1, desc: '樱花粉烤漆与蝴蝶结拉手组合的公主梳妆桌，附带软绒圆凳。', quote: '樱粉梳妆台准备就绪，挑个蝴蝶结发箍搭配今日造型吧！' },
  { slug: 'taro-vanity', name: '香芋星月魔法妆台', assetPath: './art/shop/shop-vanity-star.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 25, posPct: { left: 10, top: 42, width: 24 }, starTier: 4, priceCoins: 190, paletteIdx: 2, desc: '香芋淡紫雕花魔镜台，抽屉里整齐放着发卡、项链与星尘贴纸。', quote: '香芋魔法妆台闪烁紫光，点一下立刻开启百变换装秀！' },
  { slug: 'mint-rack', name: '薄荷清新挂衣架', assetPath: './art/shop/shop-wardrobe-rack.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 23, posPct: { left: 68, top: 34, width: 24 }, starTier: 3, priceCoins: 65, paletteIdx: 3, desc: '海盐薄荷绿金属衣架，下层置物筐还能放厚底玛丽珍鞋。', quote: '薄荷挂衣架把春夏裙装排得整整齐齐，找衣服超省心！' },
  { slug: 'peach-rack', name: '蜜桃奶油穿搭衣架', assetPath: './art/shop/shop-wardrobe-rack.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 23, posPct: { left: 68, top: 34, width: 24 }, starTier: 3, priceCoins: 72, paletteIdx: 4, desc: '蜜桃奶霜色调的双层服装展示架，挂着最常穿的元气针织衫。', quote: '蜜桃穿搭衣架每天帮你挑好今日幸运色！' },
  { slug: 'midnight-vanity', name: '午夜黑莓星辉魔镜台', assetPath: './art/shop/shop-vanity-star.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 25, posPct: { left: 10, top: 42, width: 24 }, starTier: 5, priceCoins: 460, paletteIdx: 5, desc: '黑莓紫黑烤漆镶嵌樱粉霓虹小灯，甜酷卧室的标志性妆台。', quote: '午夜黑莓魔镜亮起星粉光环，甜酷小恶魔变身开始！' },
  { slug: 'aurora-wardrobe', name: '极光琉璃双开衣柜', assetPath: './art/cabin/wardrobe-starry.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 23, posPct: { left: 68, top: 32, width: 24 }, starTier: 5, priceCoins: 440, paletteIdx: 6, desc: '冰蓝琉璃门板折射极光星辉，内置超大容量百变衣橱。', quote: '打开极光琉璃衣柜，240 件百变穿搭任你自由混搭！' },
  { slug: 'caramel-wardrobe', name: '焦糖曲奇实木衣柜', assetPath: './art/cabin/wardrobe-starry.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 23, posPct: { left: 68, top: 32, width: 24 }, starTier: 3, priceCoins: 78, paletteIdx: 7, desc: '温暖焦糖色原木雕花大衣柜，散发淡淡雪松清香。', quote: '焦糖大衣柜稳稳收纳你的全部收藏，一件都不会落灰！' },
  { slug: 'rose-heart-mirror', name: '玫瑰流金心形壁镜', assetPath: './art/shop/shop-mirror-heart.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', interactionKind: 'dressup', zIndex: 14, posPct: { left: 38, top: 14, width: 20 }, starTier: 3, priceCoins: 68, paletteIdx: 8, desc: '玫瑰绯红雕花边框与金色皇冠顶饰的精致挂镜。', quote: '玫瑰壁镜夸你：今天也穿得超级有品位呀！' },
  { slug: 'clover-heart-mirror', name: '青提森林花蔓壁镜', assetPath: './art/shop/shop-mirror-heart.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', interactionKind: 'dressup', zIndex: 14, posPct: { left: 38, top: 14, width: 20 }, starTier: 3, priceCoins: 55, paletteIdx: 9, desc: '嫩绿花藤缠绕的清透爱心镜，让墙面瞬间充满春意。', quote: '森林花蔓壁镜映出元气满满的微笑！' },
  { slug: 'silver-mirror', name: '月光银翼水晶挂镜', assetPath: './art/shop/shop-mirror-heart.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', interactionKind: 'dressup', zIndex: 14, posPct: { left: 38, top: 14, width: 20 }, starTier: 4, priceCoins: 148, paletteIdx: 10, desc: '银月光晕流转的水晶爱心壁镜，自带柔和补光效果。', quote: '银翼魔镜轻轻闪烁，快来看看新入手的头饰搭不搭吧！' },
  { slug: 'amethyst-rack', name: '紫晶丝绒精品衣架', assetPath: './art/shop/shop-wardrobe-rack.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 23, posPct: { left: 68, top: 34, width: 24 }, starTier: 4, priceCoins: 215, paletteIdx: 11, desc: '紫晶鎏金雕花展示架，挂着最珍贵的 5 星礼服裙与披风。', quote: '紫晶精品架亮起展柜射灯，每件礼服都像艺术品一样耀眼！' },
  { slug: 'matcha-vanity', name: '抹茶奶霜雅致妆台', assetPath: './art/cabin/vanity-berry.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 25, posPct: { left: 10, top: 42, width: 24 }, starTier: 3, priceCoins: 82, paletteIdx: 12, desc: '清新抹茶绿配奶油白圆镜，简约温柔的治愈系梳妆台。', quote: '抹茶妆台清清爽爽，配一套奶油系裙装刚刚好！' },
  { slug: 'blueberry-vanity', name: '蓝莓星糖化妆台', assetPath: './art/shop/shop-vanity-star.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 25, posPct: { left: 10, top: 42, width: 24 }, starTier: 3, priceCoins: 92, paletteIdx: 13, desc: '蓝莓浅蓝星糖镜框，点缀发光小星星，俏皮又灵动。', quote: '蓝莓星糖妆台嘀嘀亮灯，欢迎体验 14 层零穿模穿搭魔法！' },
  { slug: 'honey-heart-mirror', name: '蜂蜜星芒爱心镜', assetPath: './art/shop/shop-mirror-heart.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', interactionKind: 'dressup', zIndex: 14, posPct: { left: 38, top: 14, width: 20 }, starTier: 3, priceCoins: 58, paletteIdx: 14, desc: '蜂蜜暖金色雕花爱心壁镜，为奶油卧室添一抹明亮高光。', quote: '暖金爱心镜照出闪闪发亮的你，今天也要自信满分！' },
  { slug: 'crimson-wardrobe', name: '晚樱蕾丝盛装衣柜', assetPath: './art/cabin/wardrobe-starry.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 23, posPct: { left: 68, top: 32, width: 24 }, starTier: 4, priceCoins: 220, paletteIdx: 15, desc: '晚樱绯粉配深紫雕花的复古公主衣柜，推开门就像走进童话更衣室。', quote: '晚樱盛装衣柜开启，换上一套新战袍去征服下一座星海吧！' },
  { slug: 'pink-wardrobe', name: '草莓奶油双门衣柜', assetPath: './art/cabin/wardrobe-starry.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 23, posPct: { left: 68, top: 32, width: 24 }, starTier: 3, priceCoins: 86, paletteIdx: 1, desc: '嫩粉草莓奶油漆面大衣柜，门把手上系着迷你绸缎蝴蝶结。', quote: '草莓衣柜里满满都是甜美礼服，快点开试试新搭配吧！' },
  { slug: 'berry-heart-mirror', name: '黑莓小恶魔魔镜', assetPath: './art/shop/shop-mirror-heart.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', interactionKind: 'dressup', zIndex: 14, posPct: { left: 38, top: 14, width: 20 }, starTier: 4, priceCoins: 180, paletteIdx: 5, desc: '午夜黑莓配樱粉翼纹的酷炫心形挂镜，甜酷女孩的心头好。', quote: '小恶魔魔镜发话啦：今天这套甜酷混搭绝对全场最佳！' },
  { slug: 'rose-boutique-rack', name: '玫瑰秀场礼服挂架', assetPath: './art/shop/shop-wardrobe-rack.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 23, posPct: { left: 68, top: 34, width: 24 }, starTier: 4, priceCoins: 170, paletteIdx: 8, desc: '玫瑰金弧形衣架，顶部雕着迷你蝴蝶结，宛如巴黎童话橱窗。', quote: '玫瑰秀场挂架已就位，大房子瞬间变身星光时尚工坊！' },
  { slug: 'sky-vanity-star', name: '晴空云镜梳妆台', assetPath: './art/shop/shop-vanity-star.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 25, posPct: { left: 10, top: 42, width: 24 }, starTier: 4, priceCoins: 165, paletteIdx: 6, desc: '晴空浅蓝星光梳妆台，桌面摆着云朵香水瓶与珍珠首饰盒。', quote: '晴空梳妆台心情大好，快给星柚和紫莓酱换个新发型吧！' },
  { slug: 'lavender-rack', name: '薰衣草花边衣帽架', assetPath: './art/shop/shop-wardrobe-rack.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 23, posPct: { left: 68, top: 34, width: 24 }, starTier: 3, priceCoins: 76, paletteIdx: 2, desc: '淡雅薰衣草色挂衣架，轻盈通透，方便随手取用披风与帽子。', quote: '薰衣草衣帽架飘着淡香，换装前先来挑顶喜欢的贝雷帽吧！' },
  { slug: 'royal-star-vanity', name: '穹顶星冠皇室妆台', assetPath: './art/shop/shop-vanity-star.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'dressup', zIndex: 25, posPct: { left: 10, top: 42, width: 24 }, starTier: 5, priceCoins: 550, paletteIdx: 11, desc: '紫金双辉雕花大镜面配水晶球灯串，5 星顶配梦幻梳妆殿堂。', quote: '皇室星冠妆台点亮星尘光幕，闪耀变身时刻正式开启！' },
];

// ============================================================================
// 6. cat-sofa: 云朵沙发与椅凳 (1 legacy + 29 new = 30)
// ============================================================================
const SOFA_NEW: readonly CabinBlueprint[] = [
  { slug: 'strawberry-cloud', name: '草莓云朵双人沙发', assetPath: './art/shop/shop-sofa-cloud.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 46, width: 28 }, starTier: 5, priceCoins: 350, paletteIdx: 0, desc: '圆滚滚的 3D 草莓奶油云朵造型双人沙发，缀满可爱小莓果靠枕。', quote: '陷进草莓云朵沙发里歇一歇，像坐在甜丝丝的奶油慕斯上！' },
  { slug: 'lavender-egg-chair', name: '薰衣草星纱吊篮蛋椅', assetPath: './art/shop/shop-chair-egg.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 26, top: 38, width: 24 }, starTier: 5, priceCoins: 370, paletteIdx: 0, desc: '香芋淡紫藤编弧形蛋壳吊椅，内衬厚实毛绒软垫与月亮抱枕。', quote: '窝进蛋壳吊椅轻轻晃呀晃，背单词都变得像摇篮曲一样悦耳！' },
  { slug: 'sakura-cloud-sofa', name: '樱粉棉花糖沙发', assetPath: './art/shop/shop-sofa-cloud.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 46, width: 28 }, starTier: 4, priceCoins: 165, paletteIdx: 1, desc: '粉嫩樱花云朵泡芙沙发，扶手圆润饱满，坐感超有弹性。', quote: '樱粉棉花糖沙发欢迎你和小伙伴一起坐下来聊聊今天的新知识！' },
  { slug: 'taro-cloud-sofa', name: '香芋奶盖云沙发', assetPath: './art/shop/shop-sofa-cloud.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 46, width: 28 }, starTier: 4, priceCoins: 180, paletteIdx: 2, desc: '香芋软紫绒面云朵沙发，搭配奶油蕾丝小抱枕，温柔又高级。', quote: '香芋奶盖沙发软乎乎的，客厅瞬间有了绘本绘影馆的感觉！' },
  { slug: 'mint-cloud-sofa', name: '海盐薄荷云朵沙发', assetPath: './art/shop/shop-sofa-cloud.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 46, width: 28 }, starTier: 3, priceCoins: 68, paletteIdx: 3, desc: '清爽薄荷绿蓬蓬沙发，像把夏日蓝天里的白云搬进了客厅。', quote: '坐在薄荷云沙发上喝口水，眼睛和心情都清凉了一大截！' },
  { slug: 'peach-cloud-sofa', name: '蜜桃泡芙休闲沙发', assetPath: './art/shop/shop-sofa-cloud.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 46, width: 28 }, starTier: 3, priceCoins: 72, paletteIdx: 4, desc: '暖杏蜜桃绒布云朵沙发，蓬松饱满，是午后阅读的最佳席位。', quote: '蜜桃泡芙沙发松软回弹，读一篇名著故事刚刚好！' },
  { slug: 'midnight-velvet-sofa', name: '黑莓丝绒甜酷沙发', assetPath: './art/shop/shop-sofa-cloud.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 46, width: 28 }, starTier: 5, priceCoins: 430, paletteIdx: 5, desc: '午夜黑莓丝绒配粉紫爱心抱枕的甜酷主沙发，气场与软萌兼具。', quote: '黑莓甜酷沙发气场全开，邀请全屋萌宠一起上沙发开会吧！' },
  { slug: 'aurora-egg-chair', name: '极光冰蓝水晶蛋椅', assetPath: './art/shop/shop-chair-egg.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 26, top: 38, width: 24 }, starTier: 5, priceCoins: 460, paletteIdx: 6, desc: '冰蓝晶莹镂空星纹吊椅，微光在椅背流转如极光轻拂。', quote: '坐进极光蛋椅轻轻一荡，灵感像雪花一样纷纷落进脑海！' },
  { slug: 'caramel-cream-sofa', name: '焦糖舒芙蕾单人凳', assetPath: './art/cabin/bed-cream.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 60, top: 46, width: 26 }, starTier: 3, priceCoins: 48, paletteIdx: 7, desc: '焦糖奶黄小巧单人软沙发，像一块松软的厚松饼坐垫。', quote: '焦糖松饼沙发稳稳接住疲惫，歇三分钟马上元气满血！' },
  { slug: 'rose-egg-chair', name: '玫瑰云霞吊篮椅', assetPath: './art/shop/shop-chair-egg.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 26, top: 38, width: 24 }, starTier: 4, priceCoins: 195, paletteIdx: 8, desc: '玫瑰粉金藤编蛋壳椅，挂着丝带小花球，梦幻又慵懒。', quote: '玫瑰吊篮椅晃出温柔弧线，把今天的好成绩好好回味一下！' },
  { slug: 'clover-egg-chair', name: '青提藤编阳光蛋椅', assetPath: './art/shop/shop-chair-egg.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 26, top: 38, width: 24 }, starTier: 3, priceCoins: 82, paletteIdx: 9, desc: '青提嫩绿田园风吊椅，摆在花园露台最搭绿植花房。', quote: '阳光蛋椅微风习习，连小猫咪都想跳上来打个盹呢！' },
  { slug: 'silver-cloud-sofa', name: '月华星绒贵妃沙发', assetPath: './art/shop/shop-sofa-cloud.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 46, width: 28 }, starTier: 4, priceCoins: 210, paletteIdx: 10, desc: '银月蓝紫细绒云朵沙发，优雅安静，仿佛漂浮在星云之上。', quote: '月华贵妃沙发温柔承托，复盘完今日错题来这里发会儿呆吧！' },
  { slug: 'amethyst-egg-chair', name: '紫晶星冠悬浮蛋椅', assetPath: './art/shop/shop-chair-egg.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 26, top: 38, width: 24 }, starTier: 5, priceCoins: 510, paletteIdx: 11, desc: '紫晶雕花蛋壳吊椅配流金星环底座，5 星收藏级梦幻座椅。', quote: '坐上紫晶悬浮蛋椅，感觉自己像童话星海里的小领航员！' },
  { slug: 'matcha-sofa-mini', name: '抹茶奶豆腐懒人椅', assetPath: './art/cabin/bed-cream.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 60, top: 46, width: 26 }, starTier: 3, priceCoins: 52, paletteIdx: 12, desc: '抹茶嫩绿方块泡芙坐凳，清新护眼，怎么摆都好看。', quote: '抹茶软凳Q弹舒适，给客厅添了一抹舒心自然绿！' },
  { slug: 'blueberry-egg-chair', name: '蓝莓果酱摇摇椅', assetPath: './art/shop/shop-chair-egg.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 26, top: 38, width: 24 }, starTier: 3, priceCoins: 88, paletteIdx: 13, desc: '蓝莓酸奶蓝紫双色吊篮蛋椅，轻盈灵动，童趣满满。', quote: '蓝莓摇摇椅荡呀荡，快乐多巴胺和好心情一起冒泡！' },
  { slug: 'honey-cloud-sofa', name: '蜂蜜吐司蓬蓬沙发', assetPath: './art/shop/shop-sofa-cloud.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 46, width: 28 }, starTier: 3, priceCoins: 76, paletteIdx: 14, desc: '暖金蜂蜜吐司色厚实云朵沙发，像刚烤好的奶香小面包。', quote: '蜂蜜吐司沙发软绵暖和，冬天窝在里面看书太幸福啦！' },
  { slug: 'crimson-cloud-sofa', name: '晚樱丝绒浪漫沙发', assetPath: './art/shop/shop-sofa-cloud.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 46, width: 28 }, starTier: 4, priceCoins: 198, paletteIdx: 15, desc: '绯红晚樱配暗紫蕾丝边的大号沙发，甜美中藏着酷炫细节。', quote: '晚樱丝绒沙发华丽登场，快邀请星团子和紫莓酱来并排坐！' },
  { slug: 'pink-egg-chair', name: '樱花蜜桃绒毛蛋椅', assetPath: './art/shop/shop-chair-egg.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 26, top: 38, width: 24 }, starTier: 4, priceCoins: 155, paletteIdx: 1, desc: '樱粉绒面蛋壳吊椅配软乎乎毛球流苏，一坐就不想离开。', quote: '樱花蛋椅软绵绵地包住你，听首轻音乐放松一下吧！' },
  { slug: 'mint-egg-chair', name: '薄荷冰晶露台蛋椅', assetPath: './art/shop/shop-chair-egg.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 26, top: 38, width: 24 }, starTier: 3, priceCoins: 84, paletteIdx: 3, desc: '薄荷冰绿细藤蛋椅，透气清爽，摆在窗边吹风一绝。', quote: '薄荷露台蛋椅轻轻晃动，远眺窗外白云保护明亮双眼！' },
  { slug: 'peach-egg-chair', name: '蜜桃奶油摇篮椅', assetPath: './art/shop/shop-chair-egg.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 26, top: 38, width: 24 }, starTier: 3, priceCoins: 78, paletteIdx: 4, desc: '蜜桃杏仁色软垫吊椅，暖呼呼的色调把每个角落都照甜。', quote: '坐进蜜桃摇篮椅里歇口气，下一关一定势如破竹！' },
  { slug: 'berry-egg-chair', name: '小恶魔翼纹黑莓蛋椅', assetPath: './art/shop/shop-chair-egg.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 26, top: 38, width: 24 }, starTier: 4, priceCoins: 230, paletteIdx: 5, desc: '黑莓紫暗调蛋壳椅缀着粉紫爱心垫，甜酷客厅的焦点座椅。', quote: '小恶魔蛋椅微微晃动，甜酷气场瞬间拉满整间屋子！' },
  { slug: 'sky-pudding-chair', name: '晴空云朵软布凳', assetPath: './art/cabin/bed-cream.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 60, top: 46, width: 26 }, starTier: 3, priceCoins: 46, paletteIdx: 6, desc: '晴空淡蓝圆鼓鼓云朵坐凳，小巧百搭，书房客厅都能摆。', quote: '晴空云朵凳轻巧又柔软，随时给来串门的小伙伴留个座！' },
  { slug: 'rose-puff-chair', name: '玫瑰奶油马卡龙凳', assetPath: './art/cabin/bed-cream.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 60, top: 46, width: 26 }, starTier: 3, priceCoins: 54, paletteIdx: 8, desc: '双层马卡龙夹心造型的玫瑰粉软坐凳，甜到心坎里。', quote: '坐在马卡龙软凳上，感觉自己像住在法式甜品童话镇！' },
  { slug: 'taro-puff-chair', name: '香芋雪媚娘软坐垫', assetPath: './art/cabin/bed-cream.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 60, top: 46, width: 26 }, starTier: 3, priceCoins: 50, paletteIdx: 2, desc: '软糯糯的香芋雪媚娘造型大号地垫沙发，随手一放就超可爱。', quote: '香芋雪媚娘坐垫Q弹软糯，小萌宠最爱趴在上面打呼噜！' },
  { slug: 'honey-egg-chair', name: '蜂蜜琥珀星光蛋椅', assetPath: './art/shop/shop-chair-egg.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 26, top: 38, width: 24 }, starTier: 4, priceCoins: 168, paletteIdx: 14, desc: '暖金蜂蜜色藤编蛋椅，阳光照上来像一颗发光的琥珀糖果。', quote: '窝在蜂蜜蛋椅里晒太阳，今天的每一分努力都在闪闪发光！' },
  { slug: 'silver-egg-chair', name: '银月星尘悬空椅', assetPath: './art/shop/shop-chair-egg.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 26, top: 38, width: 24 }, starTier: 4, priceCoins: 205, paletteIdx: 10, desc: '银月蓝白流线型吊椅，宛如悬在银河间的静谧小船。', quote: '银月悬空椅载你漫游星海，把零散的知识点连成星座吧！' },
  { slug: 'blueberry-cloud-sofa', name: '蓝莓奶云转角沙发', assetPath: './art/shop/shop-sofa-cloud.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 46, width: 28 }, starTier: 4, priceCoins: 172, paletteIdx: 13, desc: '蓝莓酸奶撞色大号云朵沙发，坐下四位小伙伴也绰绰有余。', quote: '蓝莓云沙发宽敞舒适，全屋小伙伴一起来开周末茶话会！' },
  { slug: 'clover-cloud-sofa', name: '青提奶霜森系沙发', assetPath: './art/shop/shop-sofa-cloud.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 46, width: 28 }, starTier: 3, priceCoins: 90, paletteIdx: 9, desc: '青提浅绿配奶白抱枕的田园云沙发，满眼清新的森林治愈色。', quote: '坐在青提森系沙发上，仿佛听见微风吹过绿叶的沙沙声！' },
  { slug: 'imperial-cloud-sofa', name: '流光星殿天鹅绒沙发', assetPath: './art/shop/shop-sofa-cloud.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'sleep', zIndex: 24, posPct: { left: 56, top: 46, width: 28 }, starTier: 5, priceCoins: 540, paletteIdx: 11, desc: '紫晶天鹅绒云朵皇室沙发，镶嵌星光金扣与丝绸滚边，5 星客厅王座。', quote: '流光天鹅绒沙发闪耀客厅中央，欢迎全科探险家归来歇息！' },
];

// ============================================================================
// 7. cat-dessert: 甜品饮品下午茶 (1 legacy + 29 new = 30)
// ============================================================================
const DESSERT_NEW: readonly CabinBlueprint[] = [
  { slug: 'boba-bar', name: '黑巧波霸甜品吧台', assetPath: './art/shop/shop-boba-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 5, priceCoins: 380, paletteIdx: 0, desc: '粉白糖果造型 3D 奶茶甜品吧台，陈列珍珠波霸、舒芙蕾与奶油杯。', quote: '叮咚！今日份全糖去冰星光波霸奶茶现做完成，请慢用！' },
  { slug: 'tea-cart', name: '粉彩双层下午茶推车', assetPath: './art/shop/shop-tea-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 28, top: 52, width: 26 }, starTier: 5, priceCoins: 350, paletteIdx: 0, desc: '推着走遍四个房间的 3D 粉彩甜点餐车，满载马卡龙与果茶壶。', quote: '下午茶推车叮当驶来，学完一组微关就来块草莓小蛋糕奖励自己！' },
  { slug: 'sakura-boba-bar', name: '樱花草莓波霸柜台', assetPath: './art/shop/shop-boba-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 4, priceCoins: 185, paletteIdx: 1, desc: '樱花粉奶油吧台，特供草莓大福、樱花冻与热鲜奶波霸。', quote: '樱花草莓饮品上桌啦，酸酸甜甜让大脑立刻元气回归！' },
  { slug: 'taro-boba-bar', name: '香芋泥波霸甜饮站', assetPath: './art/shop/shop-boba-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 4, priceCoins: 195, paletteIdx: 2, desc: '香芋紫奶油吧台，绵密芋泥配软糯珍珠，紫莓酱的最爱。', quote: '香芋波霸浓香顺滑，拉紫莓酱来喝一杯马上星星眼！' },
  { slug: 'mint-tea-cart', name: '海盐薄荷冰饮推车', assetPath: './art/shop/shop-tea-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 28, top: 52, width: 26 }, starTier: 3, priceCoins: 68, paletteIdx: 3, desc: '清爽薄荷蓝绿冷饮推车，摆着青柠气泡水与薄荷冰淇淋球。', quote: '冰冰凉凉的海盐气泡水咕嘟冒泡，一扫所有困倦！' },
  { slug: 'peach-tea-cart', name: '蜜桃乌龙茶点车', assetPath: './art/shop/shop-tea-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 28, top: 52, width: 26 }, starTier: 3, priceCoins: 72, paletteIdx: 4, desc: '暖杏蜜桃色双层推车，温热乌龙茶配现烤桃子派香气四溢。', quote: '蜜桃乌龙刚泡好，配一块酥皮果派慢慢品尝吧！' },
  { slug: 'midnight-cocoa-bar', name: '黑莓可可魔法酒吧台', assetPath: './art/shop/shop-boba-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 5, priceCoins: 450, paletteIdx: 5, desc: '午夜黑莓与紫晶霓虹灯装饰的甜酷特饮吧，专供热可可与浆果慕斯。', quote: '热可可表面撒满星星棉花糖，甜酷星夜派对开场啦！' },
  { slug: 'aurora-soda-bar', name: '极光气泡苏打冰吧', assetPath: './art/shop/shop-boba-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 5, priceCoins: 470, paletteIdx: 6, desc: '冰蓝透亮星空苏打饮品吧，杯中星光冰块微微发亮。', quote: '喝一口极光星空苏打，感觉全科思路像银河一样清澈！' },
  { slug: 'caramel-pudding-table', name: '焦糖布丁甜点圆桌', assetPath: './art/cabin/table-dessert.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 3, priceCoins: 56, paletteIdx: 7, desc: '摆满晃悠悠焦糖烤布丁与松饼塔的奶油下午茶圆桌。', quote: '焦糖布丁duang duang晃动，庆祝你又攻克了一座难关！' },
  { slug: 'rose-macaron-cart', name: '玫瑰马卡龙礼遇车', assetPath: './art/shop/shop-tea-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 28, top: 52, width: 26 }, starTier: 4, priceCoins: 176, paletteIdx: 8, desc: '玫瑰粉金雕花甜点车，摆着三层玫瑰覆盆子马卡龙塔。', quote: '酥脆马卡龙入口即化，每一口都是认真学习的甜蜜回礼！' },
  { slug: 'clover-matcha-cart', name: '青提果冻甜品推车', assetPath: './art/shop/shop-tea-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 28, top: 52, width: 26 }, starTier: 3, priceCoins: 64, paletteIdx: 9, desc: '青提翡翠绿透明果冻与果茶组合的清爽推车，清甜解腻。', quote: '青提冻冻晶莹剔透，看着就觉得眼睛和心情都放松啦！' },
  { slug: 'silver-starlight-bar', name: '月华星尘糖果吧', assetPath: './art/shop/shop-boba-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 4, priceCoins: 210, paletteIdx: 10, desc: '银月蓝白玻璃糖罐排满台面，里面全是发光星星硬糖。', quote: '每拿一颗三星期中星，就奖励自己一颗月华星星糖！' },
  { slug: 'amethyst-cake-bar', name: '紫晶皇家蛋糕沙龙', assetPath: './art/shop/shop-boba-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 5, priceCoins: 530, paletteIdx: 11, desc: '紫晶鎏金双层甜点展示柜，陈列童话镇最高规格庆功蛋糕。', quote: '紫晶庆功蛋糕端上桌啦！全员一起为今日进步干杯！' },
  { slug: 'matcha-parfait-table', name: '抹茶芭菲茶歇桌', assetPath: './art/cabin/table-dessert.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 3, priceCoins: 58, paletteIdx: 12, desc: '抹茶红豆芭菲与玄米茶点齐聚的雅致圆茶桌，清香宜人。', quote: '淡淡抹茶香飘满客厅，喝杯暖茶再继续下一轮探索！' },
  { slug: 'blueberry-mousse-table', name: '蓝莓慕斯下午茶桌', assetPath: './art/cabin/table-dessert.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 3, priceCoins: 62, paletteIdx: 13, desc: '蓝莓果酱芝士蛋糕配鲜奶昔的清爽茶桌，酸甜提神。', quote: '蓝莓护眼又美味，咬一口芝士慕斯继续满分起飞！' },
  { slug: 'honey-waffle-bar', name: '蜂蜜华夫饼暖饮吧', assetPath: './art/shop/shop-boba-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 4, priceCoins: 158, paletteIdx: 14, desc: '现烤蜂蜜格子华夫饼与热牛奶吧台，香味能飘到二楼书房。', quote: '刚出炉的蜂蜜华夫饼外酥里软，香气把小伙伴们都吸引过来啦！' },
  { slug: 'crimson-berry-cart', name: '晚樱树莓甜点车', assetPath: './art/shop/shop-tea-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 28, top: 52, width: 26 }, starTier: 4, priceCoins: 192, paletteIdx: 15, desc: '绯红树莓派与樱花茶壶的梦幻推车，精致华美。', quote: '树莓甜点车缓缓停在客厅中央，快来挑一块你喜欢的塔派吧！' },
  { slug: 'pink-cake-table', name: '草莓奶油三层茶桌', assetPath: './art/cabin/table-dessert.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 3, priceCoins: 52, paletteIdx: 1, desc: '嫩粉蕾丝桌布铺着三层草莓甜点架，拍照打卡最出片。', quote: '三层草莓塔已经摆好，快把小人偶拖到茶桌旁开动吧！' },
  { slug: 'taro-crepe-table', name: '香芋千层甜品圆桌', assetPath: './art/cabin/table-dessert.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 3, priceCoins: 60, paletteIdx: 2, desc: '香芋奶油千层蛋糕与紫薯拿铁的温柔茶歇桌。', quote: '每一层千层饼皮都像你稳稳打下的知识地基一样扎实！' },
  { slug: 'mint-gelato-bar', name: '薄荷意式冰激凌吧', assetPath: './art/shop/shop-boba-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 4, priceCoins: 162, paletteIdx: 3, desc: '六色冰激凌雪球柜台配脆皮华夫筒，夏日感拉满。', quote: '薄荷巧克力脆筒双球免费续杯，庆祝今天又拿下每日金星！' },
  { slug: 'peach-scone-table', name: '蜜桃司康奶油茶桌', assetPath: './art/cabin/table-dessert.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 3, priceCoins: 54, paletteIdx: 4, desc: '暖烘烘的蜜桃果酱司康配英式奶油茶点，温馨惬意。', quote: '下午茶时间到！吃块蜜桃司康再把英语阅读冲过去！' },
  { slug: 'berry-donut-table', name: '黑莓甜甜圈派对桌', assetPath: './art/cabin/table-dessert.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 4, priceCoins: 145, paletteIdx: 5, desc: '撒满紫晶糖针的黑莓甜甜圈塔，甜酷风下午茶主角。', quote: '黑莓甜甜圈闪着糖霜微光，咬一口烦恼全变成零！' },
  { slug: 'sky-macaron-table', name: '晴空云朵茶点桌', assetPath: './art/cabin/table-dessert.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 3, priceCoins: 66, paletteIdx: 6, desc: '海蓝云朵糖霜杯子蛋糕与蓝柑气泡饮的晴朗圆茶桌。', quote: '云朵杯子蛋糕软绵绵的，像把晴空心情一口吃进肚子里！' },
  { slug: 'caramel-tea-cart', name: '焦糖玛奇朵手推车', assetPath: './art/shop/shop-tea-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 28, top: 52, width: 26 }, starTier: 3, priceCoins: 86, paletteIdx: 7, desc: '焦糖暖木手推甜点车，装着肉桂卷、热鲜奶与小饼干罐。', quote: '暖香焦糖热鲜奶送达，冬天学习手脚都暖融融的！' },
  { slug: 'rose-boba-bar', name: '玫瑰芝士奶盖饮吧', assetPath: './art/shop/shop-boba-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 4, priceCoins: 215, paletteIdx: 8, desc: '玫瑰绯红与奶油白双色饮品吧，顶部缀着闪亮星糖招牌。', quote: '芝士奶盖厚厚一层，喝完这杯灵感值直接爆表！' },
  { slug: 'matcha-tea-cart', name: '宇治抹茶和果子车', assetPath: './art/shop/shop-tea-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 28, top: 52, width: 26 }, starTier: 3, priceCoins: 82, paletteIdx: 12, desc: '淡绿抹茶主题双层餐车，陈列花朵造型精致和果子与热茶。', quote: '精致花朵茶点轻轻摆开，享受一段宁静的课间仪式感吧！' },
  { slug: 'blueberry-tea-cart', name: '蓝莓酸奶冰沙推车', assetPath: './art/shop/shop-tea-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 28, top: 52, width: 26 }, starTier: 3, priceCoins: 78, paletteIdx: 13, desc: '蓝莓紫蓝果昔推车，配鲜果杯与迷你星星吸管。', quote: '酸甜蓝莓果昔满杯送上，提神醒脑还超护眼！' },
  { slug: 'honey-tea-cart', name: '蜂蜜柠檬花园餐车', assetPath: './art/shop/shop-tea-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 28, top: 52, width: 26 }, starTier: 3, priceCoins: 74, paletteIdx: 14, desc: '暖金蜂蜜柠檬主题露台茶车，清香四溢，适合花园下午茶。', quote: '蜂蜜柠檬微酸带甜，补充维C继续元气满满地探索吧！' },
  { slug: 'starlight-banquet-bar', name: '星夜童话甜品总殿', assetPath: './art/shop/shop-boba-bar.webp', slot: 'desk', category: 'furniture', roomZone: 'floor', interactionKind: 'eat_drink', zIndex: 26, posPct: { left: 26, top: 52, width: 28 }, starTier: 5, priceCoins: 560, paletteIdx: 15, desc: '集合全店招牌蛋糕、波霸、马卡龙与星光喷泉的 5 星豪华甜品殿。', quote: '童话甜品总殿盛大开业！全栋大房子的小伙伴全都欢呼起来啦！' },
];

// ============================================================================
// 8. cat-garden: 绿植花园与秋千 (3 legacy + 27 new = 30)
// ============================================================================
const GARDEN_NEW: readonly CabinBlueprint[] = [
  { slug: 'sakura-fountain', name: '樱花精灵拱门喷泉', assetPath: './art/shop/shop-fountain-garden.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 24, posPct: { left: 22, top: 38, width: 26 }, starTier: 5, priceCoins: 390, paletteIdx: 0, desc: '绽放樱花簇与晶莹星光水柱的 3D 童话花园拱门许愿喷泉。', quote: '清脆的水花声在露台响起，投入一枚星愿祝福今天全对！' },
  { slug: 'pink-fountain', name: '粉樱玫瑰许愿池', assetPath: './art/shop/shop-fountain-garden.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 24, posPct: { left: 22, top: 38, width: 26 }, starTier: 4, priceCoins: 195, paletteIdx: 1, desc: '粉白樱花缠绕的双层石雕许愿泉，水面泛起柔和粉光涟漪。', quote: '许愿池水波荡漾，把今日错题都冲洗成稳稳的得分点！' },
  { slug: 'taro-fountain', name: '香芋紫藤水景拱门', assetPath: './art/shop/shop-fountain-garden.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 24, posPct: { left: 22, top: 38, width: 26 }, starTier: 4, priceCoins: 215, paletteIdx: 2, desc: '垂挂淡紫藤花的水景拱门，像童话精灵聚会的秘密花园。', quote: '紫藤花拱门下清风徐徐，看一眼美景心情立刻明媚起来！' },
  { slug: 'mint-fountain', name: '薄荷露珠森林喷泉', assetPath: './art/shop/shop-fountain-garden.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 24, posPct: { left: 22, top: 38, width: 26 }, starTier: 4, priceCoins: 168, paletteIdx: 3, desc: '薄荷翡翠绿青苔与清冽泉水交融的森系露台小喷泉。', quote: '叮咚泉水滋润着满屋绿植，护眼清新氛围直接满格！' },
  { slug: 'peach-swing', name: '蜜桃云朵花环秋千', assetPath: './art/cabin/swing-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 22, top: 32, width: 24 }, starTier: 3, priceCoins: 82, paletteIdx: 4, desc: '缀满蜜桃小花朵的暖色藤编吊篮秋千，荡起来温柔又轻盈。', quote: '荡起蜜桃花环秋千，把英语短语在微风里轻声读出来吧！' },
  { slug: 'midnight-swing', name: '午夜星纱黑莓秋千', assetPath: './art/cabin/swing-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 22, top: 32, width: 24 }, starTier: 5, priceCoins: 440, paletteIdx: 5, desc: '黑莓紫藤条缠绕发光樱粉小灯串的甜酷夜光秋千。', quote: '夜光秋千在露台划出紫金星弧，酷炫又治愈！' },
  { slug: 'aurora-fountain', name: '极光水晶冰泉拱门', assetPath: './art/shop/shop-fountain-garden.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 24, posPct: { left: 22, top: 38, width: 26 }, starTier: 5, priceCoins: 480, paletteIdx: 6, desc: '透明冰蓝水晶雕琢的花园涌泉，水雾里藏着微小彩虹。', quote: '冰泉水雾折射出迷你彩虹，刚好复习一遍光的色散规律！' },
  { slug: 'caramel-monstera', name: '焦糖陶盆龟背竹', assetPath: './art/cabin/plant-monstera.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', zIndex: 22, posPct: { left: 82, top: 46, width: 16 }, starTier: 3, priceCoins: 48, paletteIdx: 7, desc: '暖陶色手工花盆里的舒展阔叶绿植，自然质朴超百搭。', quote: '焦糖陶盆里的叶片又长高了一截，每天看它一眼舒缓眼疲劳！' },
  { slug: 'rose-swing', name: '玫瑰花架星光秋千', assetPath: './art/cabin/swing-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 22, top: 32, width: 24 }, starTier: 4, priceCoins: 185, paletteIdx: 8, desc: '盛开粉玫瑰的浪漫吊椅秋千，轻晃间仿佛花瓣漫天飞舞。', quote: '坐在玫瑰秋千上吹吹晚风，今天真是充实又美好的一天！' },
  { slug: 'clover-monstera', name: '翡翠嫩芽雨林盆栽', assetPath: './art/cabin/plant-monstera.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', zIndex: 22, posPct: { left: 82, top: 46, width: 16 }, starTier: 3, priceCoins: 46, paletteIdx: 9, desc: '翠亮青提绿大叶雨林绿植，仿佛把热带植物园角落搬进家。', quote: '叶片光合作用活力满格，给全屋输送满满清新氧气！' },
  { slug: 'silver-swing', name: '银月轻雾云端秋千', assetPath: './art/cabin/swing-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 22, top: 32, width: 24 }, starTier: 4, priceCoins: 205, paletteIdx: 10, desc: '银月蓝白藤编弯月秋千，像挂在云朵边缘的童话摇篮。', quote: '乘着银月秋千荡向星空，所有难题都变得轻飘飘的！' },
  { slug: 'amethyst-fountain', name: '紫晶星河童话水殿', assetPath: './art/shop/shop-fountain-garden.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 24, posPct: { left: 22, top: 38, width: 26 }, starTier: 5, priceCoins: 540, paletteIdx: 11, desc: '紫晶雕花大拱门与星辉涌泉池，5 星露台核心景观奇观。', quote: '紫晶水殿折射万千星芒，露台瞬间变身仙境后花园！' },
  { slug: 'matcha-shelf', name: '抹茶垂蔓植物壁架', assetPath: './art/cabin/wall-shelf.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', zIndex: 12, posPct: { left: 40, top: 10, width: 22 }, starTier: 3, priceCoins: 52, paletteIdx: 12, desc: '抹茶青木架摆着迷你多肉、绿萝与自然标本瓶，文艺清新。', quote: '垂蔓绿萝悄悄往下长了一厘米，陪伴你见证每一次进步！' },
  { slug: 'blueberry-plant', name: '蓝莓露水琉璃花盆', assetPath: './art/cabin/plant-monstera.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', zIndex: 22, posPct: { left: 82, top: 46, width: 16 }, starTier: 3, priceCoins: 55, paletteIdx: 13, desc: '蓝莓釉色陶瓷花盆里的鲜亮观叶植物，点亮露台角落。', quote: '蓝莓釉盆闪着温润瓷光，给绿植浇浇水也给自己充充电！' },
  { slug: 'honey-fountain', name: '蜂蜜向阳花园涌泉', assetPath: './art/shop/shop-fountain-garden.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 24, posPct: { left: 22, top: 38, width: 26 }, starTier: 4, priceCoins: 178, paletteIdx: 14, desc: '暖金色雕花太阳喷泉，流水在阳光下闪烁碎金光芒。', quote: '暖金水花欢快跃动，为你今天坚持学习的好习惯点赞！' },
  { slug: 'crimson-fountain', name: '晚樱绮梦花瀑拱泉', assetPath: './art/shop/shop-fountain-garden.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 24, posPct: { left: 22, top: 38, width: 26 }, starTier: 5, priceCoins: 495, paletteIdx: 15, desc: '绯红晚樱盛放的花园拱门水瀑，华美浪漫如绘本终章。', quote: '晚樱花瀑轻落水面，整座萌宠乐园都美成了童话明信片！' },
  { slug: 'pink-plant', name: '樱粉釉盆小绿植', assetPath: './art/cabin/plant-monstera.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', zIndex: 22, posPct: { left: 82, top: 46, width: 16 }, starTier: 3, priceCoins: 45, paletteIdx: 1, desc: '嫩粉圆肚花盆配舒展绿叶，小巧可爱，卧室书房都能摆。', quote: '粉嘟嘟的小花盆里藏着勃勃生机，每天看一眼好舒心！' },
  { slug: 'taro-plant', name: '香芋星纹阔叶盆栽', assetPath: './art/cabin/plant-monstera.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', zIndex: 22, posPct: { left: 82, top: 46, width: 16 }, starTier: 3, priceCoins: 50, paletteIdx: 2, desc: '香芋淡紫釉面花盆配青翠叶片，柔和撞色尽显格调。', quote: '香芋花盆与紫莓卧房绝配，静静守护你明亮清澈的双眼！' },
  { slug: 'mint-swing', name: '薄荷清新藤编秋千', assetPath: './art/cabin/swing-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 22, top: 32, width: 24 }, starTier: 3, priceCoins: 86, paletteIdx: 3, desc: '海盐薄荷绿圆弧吊篮秋千，附带凉爽棉麻坐垫与星星串灯。', quote: '坐在薄荷秋千上轻轻摇晃，连夏日的燥热都被吹跑啦！' },
  { slug: 'peach-shelf', name: '蜜桃鲜花壁挂花架', assetPath: './art/cabin/wall-shelf.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', zIndex: 12, posPct: { left: 40, top: 10, width: 22 }, starTier: 3, priceCoins: 58, paletteIdx: 4, desc: '蜜桃奶油原木花架，摆满迷你风铃草与干花小束。', quote: '蜜桃花架上的小花迎着阳光盛开，给你送来好心情！' },
  { slug: 'sky-swing', name: '晴空极光飘带秋千', assetPath: './art/cabin/swing-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 22, top: 32, width: 24 }, starTier: 4, priceCoins: 160, paletteIdx: 6, desc: '晴空冰蓝飘带环绕的梦幻弯月秋千，像飞翔在云端之上。', quote: '轻轻一蹬飞向晴空云朵，今天也要做最勇敢的小探险家！' },
  { slug: 'caramel-swing', name: '焦糖秋叶藤编秋千', assetPath: './art/cabin/swing-star.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 25, posPct: { left: 22, top: 32, width: 24 }, starTier: 3, priceCoins: 80, paletteIdx: 7, desc: '复古焦糖藤条编织的森系吊篮秋千，暖光串灯氛围感十足。', quote: '秋叶秋千暖洋洋的，在微风里闭目休息一分钟吧！' },
  { slug: 'rose-shelf', name: '玫瑰蔓藤壁挂花架', assetPath: './art/cabin/wall-shelf.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', zIndex: 12, posPct: { left: 40, top: 10, width: 22 }, starTier: 3, priceCoins: 64, paletteIdx: 8, desc: '玫瑰粉雕花壁挂木架，摆着迷你花瓶与童话园艺绘本。', quote: '玫瑰壁架把空白墙面变成了一幅鲜活的小花园画卷！' },
  { slug: 'clover-fountain', name: '翡翠森林四叶喷泉', assetPath: './art/shop/shop-fountain-garden.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 24, posPct: { left: 22, top: 38, width: 26 }, starTier: 4, priceCoins: 172, paletteIdx: 9, desc: '青提翡翠绿林间涌泉，雕着幸运四叶草花纹，生机勃勃。', quote: '四叶喷泉叮咚作响，把好运和绿意一起送到你身边！' },
  { slug: 'silver-plant', name: '月华水晶盆栽花树', assetPath: './art/cabin/plant-monstera.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', zIndex: 22, posPct: { left: 82, top: 46, width: 16 }, starTier: 3, priceCoins: 62, paletteIdx: 10, desc: '银月瓷盆里闪烁露珠光泽的奇幻绿植，静谧雅致。', quote: '月光下的叶片闪烁柔和露光，提醒你劳逸结合不熬夜！' },
  { slug: 'berry-shelf', name: '紫莓夜花壁挂架', assetPath: './art/cabin/wall-shelf.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', zIndex: 12, posPct: { left: 40, top: 10, width: 22 }, starTier: 4, priceCoins: 142, paletteIdx: 5, desc: '暗紫甜酷壁挂花架，摆着黑莓干花束与微光荧光小瓶。', quote: '甜酷花园壁架把夜光森林的神秘感悄悄藏进了卧室里！' },
  { slug: 'celestial-garden-arch', name: '星穹圣树许愿泉', assetPath: './art/shop/shop-fountain-garden.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'swing', zIndex: 24, posPct: { left: 22, top: 38, width: 26 }, starTier: 5, priceCoins: 560, paletteIdx: 10, desc: '银蓝与流金交织的殿堂级童话许愿泉，5 星花园镇园之宝。', quote: '星穹许愿泉洒下璀璨星雨，祝你每一次考试都超常发挥！' },
];

// ============================================================================
// 9. cat-lamp: 星月灯饰与壁炉 (4 legacy + 26 new = 30)
// ============================================================================
const LAMP_NEW: readonly CabinBlueprint[] = [
  { slug: 'star-chandelier', name: '星月水晶童话吊灯', assetPath: './art/shop/shop-chandelier-star.webp', slot: 'lamp', category: 'furniture', roomZone: 'wall', interactionKind: 'lamp', zIndex: 28, posPct: { left: 46, top: 6, width: 16 }, starTier: 5, priceCoins: 380, paletteIdx: 0, desc: '垂挂弯月水晶与粉金星芒的 3D 旗舰童话吊灯，点亮全房梦幻柔光。', quote: '叮！星月水晶吊灯点亮，整间屋子瞬间像星空舞会大厅一样璀璨！' },
  { slug: 'moon-floor-lamp', name: '弯月流光落地灯', assetPath: './art/shop/shop-moon-lamp-floor.webp', slot: 'lamp', category: 'furniture', roomZone: 'floor', interactionKind: 'lamp', zIndex: 28, posPct: { left: 84, top: 34, width: 14 }, starTier: 5, priceCoins: 350, paletteIdx: 0, desc: '修长鎏金弧柱托举一轮暖光弯月与吊坠小星的 3D 标志性落地灯。', quote: '弯月落地灯散出温柔护眼暖光，夜读复盘也丝毫不刺眼！' },
  { slug: 'sakura-chandelier', name: '樱粉星钻公主吊灯', assetPath: './art/shop/shop-chandelier-star.webp', slot: 'lamp', category: 'furniture', roomZone: 'wall', interactionKind: 'lamp', zIndex: 28, posPct: { left: 46, top: 6, width: 16 }, starTier: 4, priceCoins: 185, paletteIdx: 1, desc: '樱花粉晶珠串成的童话花苞吊灯，光晕甜美柔和。', quote: '樱粉吊灯洒下粉色星芒，给卧室镀上一层糖霜柔光！' },
  { slug: 'taro-floor-lamp', name: '香芋星月落地灯', assetPath: './art/shop/shop-moon-lamp-floor.webp', slot: 'lamp', category: 'furniture', roomZone: 'floor', interactionKind: 'lamp', zIndex: 28, posPct: { left: 84, top: 34, width: 14 }, starTier: 4, priceCoins: 172, paletteIdx: 2, desc: '香芋淡紫灯身配暖白弯月灯罩，温柔点亮阅读一角。', quote: '香芋月光灯亮起，静谧又梦幻，陪你专心梳理思维导图！' },
  { slug: 'mint-mushroom-lamp', name: '薄荷露珠蘑菇灯', assetPath: './art/cabin/lamp-mushroom.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'lamp', zIndex: 28, posPct: { left: 86, top: 36, width: 12 }, starTier: 3, priceCoins: 48, paletteIdx: 3, desc: '清凉薄荷绿波点蘑菇护眼台灯，软萌圆润不占空间。', quote: '啪嗒！薄荷蘑菇灯点亮护眼微光，看题干清清楚楚！' },
  { slug: 'peach-fireplace', name: '蜜桃奶油雕花壁炉', assetPath: './art/cabin/fireplace-cozy.webp', slot: 'lamp', category: 'furniture', roomZone: 'floor', interactionKind: 'lamp', zIndex: 22, posPct: { left: 8, top: 44, width: 22 }, starTier: 4, priceCoins: 165, paletteIdx: 4, desc: '蜜桃奶霜色调石膏壁炉，炉膛跳动着橘金色安心暖焰。', quote: '蜜桃壁炉暖融融地跳起小火苗，把冬天的寒意全挡在门外！' },
  { slug: 'midnight-chandelier', name: '午夜紫晶古堡吊灯', assetPath: './art/shop/shop-chandelier-star.webp', slot: 'lamp', category: 'furniture', roomZone: 'wall', interactionKind: 'lamp', zIndex: 28, posPct: { left: 46, top: 6, width: 16 }, starTier: 5, priceCoins: 460, paletteIdx: 5, desc: '黑莓紫晶镶嵌星光金环的甜酷奢华吊灯，氛围感拉满。', quote: '午夜古堡吊灯华丽点亮，甜酷星夜主题瞬间灵魂上线！' },
  { slug: 'aurora-floor-lamp', name: '极光冰晶弯月立灯', assetPath: './art/shop/shop-moon-lamp-floor.webp', slot: 'lamp', category: 'furniture', roomZone: 'floor', interactionKind: 'lamp', zIndex: 28, posPct: { left: 84, top: 34, width: 14 }, starTier: 5, priceCoins: 430, paletteIdx: 6, desc: '冰蓝透亮水晶弯月落地灯，散发澄澈柔和的极光微芒。', quote: '极光落地灯点亮清澈冰蓝微光，像把极地星夜留在了书房！' },
  { slug: 'caramel-fireplace', name: '焦糖暖木童话壁炉', assetPath: './art/cabin/fireplace-cozy.webp', slot: 'lamp', category: 'furniture', roomZone: 'floor', interactionKind: 'lamp', zIndex: 22, posPct: { left: 8, top: 44, width: 22 }, starTier: 3, priceCoins: 92, paletteIdx: 7, desc: '焦糖木纹壁炉架摆着松果与小蜡烛，像北欧童话雪屋一样温暖。', quote: '噼啪噼啪！暖木壁炉燃起橘红星火，烘暖整间客厅！' },
  { slug: 'rose-floor-lamp', name: '玫瑰丝带弯月落地灯', assetPath: './art/shop/shop-moon-lamp-floor.webp', slot: 'lamp', category: 'furniture', roomZone: 'floor', interactionKind: 'lamp', zIndex: 28, posPct: { left: 84, top: 34, width: 14 }, starTier: 4, priceCoins: 195, paletteIdx: 8, desc: '玫瑰绯粉缎带缠绕的浪漫弯月立灯，温柔得像童话路灯。', quote: '玫瑰弯月立灯亮啦，为努力学习的你铺出一条星光大道！' },
  { slug: 'clover-mushroom-lamp', name: '青提精灵蘑菇台灯', assetPath: './art/cabin/lamp-mushroom.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'lamp', zIndex: 28, posPct: { left: 86, top: 36, width: 12 }, starTier: 3, priceCoins: 52, paletteIdx: 9, desc: '青提嫩绿森林小蘑菇夜灯，点亮后透出萤火虫般的柔光。', quote: '森林蘑菇灯亮起萤火柔光，保护双眼不疲劳！' },
  { slug: 'silver-chandelier', name: '银月星河水晶吊灯', assetPath: './art/shop/shop-chandelier-star.webp', slot: 'lamp', category: 'furniture', roomZone: 'wall', interactionKind: 'lamp', zIndex: 28, posPct: { left: 46, top: 6, width: 16 }, starTier: 4, priceCoins: 220, paletteIdx: 10, desc: '银月蓝白多棱水晶垂坠吊灯，静谧清透，书房必备。', quote: '银月水晶吊灯折射星河碎光，照亮每一页笔记！' },
  { slug: 'amethyst-fireplace', name: '紫晶星焰魔法壁炉', assetPath: './art/cabin/fireplace-cozy.webp', slot: 'lamp', category: 'furniture', roomZone: 'floor', interactionKind: 'lamp', zIndex: 22, posPct: { left: 8, top: 44, width: 22 }, starTier: 5, priceCoins: 510, paletteIdx: 11, desc: '紫晶雕花奢华壁炉，跳动着梦幻粉紫星光魔法焰。', quote: '紫晶星焰轻轻舞动，不烫手只暖心，甜酷城堡的梦幻壁炉！' },
  { slug: 'matcha-planet-lamp', name: '抹茶星环小夜灯', assetPath: './art/cabin/lamp-planet.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'lamp', zIndex: 28, posPct: { left: 86, top: 39, width: 12 }, starTier: 3, priceCoins: 58, paletteIdx: 12, desc: '抹茶青柔光行星台灯，自带缓慢旋转的奶油星环。', quote: '抹茶行星灯温柔亮起，安静陪伴你的晚间复习时光！' },
  { slug: 'blueberry-planet-lamp', name: '蓝莓银河行星灯', assetPath: './art/cabin/lamp-planet.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'lamp', zIndex: 28, posPct: { left: 86, top: 39, width: 12 }, starTier: 3, priceCoins: 64, paletteIdx: 13, desc: '蓝莓深蓝球面刻满细小星辰，点亮后投射出迷你星空。', quote: '蓝莓星球旋转发光，把整个太阳系装进书桌一角！' },
  { slug: 'honey-chandelier', name: '蜂蜜鎏金星光吊灯', assetPath: './art/shop/shop-chandelier-star.webp', slot: 'lamp', category: 'furniture', roomZone: 'wall', interactionKind: 'lamp', zIndex: 28, posPct: { left: 46, top: 6, width: 16 }, starTier: 4, priceCoins: 205, paletteIdx: 14, desc: '暖金蜂蜜色星月吊灯，把客厅照得金灿灿暖洋洋。', quote: '蜂蜜星光吊灯洒下满屋金辉，每一颗星星都在为你喝彩！' },
  { slug: 'crimson-floor-lamp', name: '晚樱绯梦弯月立灯', assetPath: './art/shop/shop-moon-lamp-floor.webp', slot: 'lamp', category: 'furniture', roomZone: 'floor', interactionKind: 'lamp', zIndex: 28, posPct: { left: 84, top: 34, width: 14 }, starTier: 4, priceCoins: 215, paletteIdx: 15, desc: '晚樱绯红与紫金勾边打造的梦幻立灯，华丽又浪漫。', quote: '晚樱弯月立灯轻轻亮起，给卧室披上童话夜色！' },
  { slug: 'pink-mushroom-lamp', name: '草莓奶油蘑菇灯', assetPath: './art/cabin/lamp-mushroom.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'lamp', zIndex: 28, posPct: { left: 86, top: 36, width: 12 }, starTier: 3, priceCoins: 46, paletteIdx: 1, desc: '草莓粉嫩波点小蘑菇灯，轻拍灯帽就能切换亮度。', quote: '草莓蘑菇灯啪嗒亮起，暖粉光线让房间一下子变甜啦！' },
  { slug: 'taro-planet-lamp', name: '香芋星环小夜灯', assetPath: './art/cabin/lamp-planet.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'lamp', zIndex: 28, posPct: { left: 86, top: 39, width: 12 }, starTier: 3, priceCoins: 68, paletteIdx: 2, desc: '香芋紫发光小星球灯，星环上镶着三颗迷你星糖钻。', quote: '香芋星环灯转起温柔光圈，照亮你刚记住的新公式！' },
  { slug: 'mint-floor-lamp', name: '薄荷星辉落地灯', assetPath: './art/shop/shop-moon-lamp-floor.webp', slot: 'lamp', category: 'furniture', roomZone: 'floor', interactionKind: 'lamp', zIndex: 28, posPct: { left: 84, top: 34, width: 14 }, starTier: 3, priceCoins: 88, paletteIdx: 3, desc: '薄荷清凉配色弯月立灯，自然护眼色温，书房客厅皆宜。', quote: '薄荷月光柔和护眼，再也不怕晚上看书光线暗啦！' },
  { slug: 'peach-floor-lamp', name: '蜜桃暖阳弯月立灯', assetPath: './art/shop/shop-moon-lamp-floor.webp', slot: 'lamp', category: 'furniture', roomZone: 'floor', interactionKind: 'lamp', zIndex: 28, posPct: { left: 84, top: 34, width: 14 }, starTier: 3, priceCoins: 84, paletteIdx: 4, desc: '蜜桃奶油月牙立灯，垂挂星星吊坠，温馨又治愈。', quote: '蜜桃弯月灯散出暖甜微光，把每个晚上的复盘都照得暖呼呼！' },
  { slug: 'berry-planet-lamp', name: '黑莓暗夜土星灯', assetPath: './art/cabin/lamp-planet.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'lamp', zIndex: 28, posPct: { left: 86, top: 39, width: 12 }, starTier: 4, priceCoins: 148, paletteIdx: 5, desc: '黑莓紫黑星体配樱粉发光星环，甜酷桌面灵魂摆件。', quote: '黑莓土星灯微微亮起，酷炫又专注，继续冲刺下一关！' },
  { slug: 'sky-fireplace', name: '晴空冰雪水晶壁炉', assetPath: './art/cabin/fireplace-cozy.webp', slot: 'lamp', category: 'furniture', roomZone: 'floor', interactionKind: 'lamp', zIndex: 22, posPct: { left: 8, top: 44, width: 22 }, starTier: 4, priceCoins: 180, paletteIdx: 6, desc: '冰蓝白瓷雕花壁炉，暖光火苗与清爽外表形成绝妙反差。', quote: '冰晶壁炉里跃动着温暖光焰，既梦幻又安心！' },
  { slug: 'rose-mushroom-lamp', name: '玫瑰晶露蘑菇灯', assetPath: './art/cabin/lamp-mushroom.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'lamp', zIndex: 28, posPct: { left: 86, top: 36, width: 12 }, starTier: 3, priceCoins: 54, paletteIdx: 8, desc: '玫瑰粉红渐变蘑菇台灯，点亮后像一盏童话森林小花灯。', quote: '玫瑰蘑菇灯亮起温柔光斑，伴你稳稳记住每个易错词！' },
  { slug: 'gold-mushroom-lamp', name: '蜂蜜暖阳蘑菇灯', assetPath: './art/cabin/lamp-mushroom.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'lamp', zIndex: 28, posPct: { left: 86, top: 36, width: 12 }, starTier: 3, priceCoins: 50, paletteIdx: 14, desc: '蜂蜜琥珀暖光蘑菇台灯，色温柔和，最适合床头夜读。', quote: '蜂蜜蘑菇灯轻轻发亮，睡前翻两页好词好句刚刚好！' },
  { slug: 'imperial-chandelier', name: '穹顶圣辉星冠吊灯', assetPath: './art/shop/shop-chandelier-star.webp', slot: 'lamp', category: 'furniture', roomZone: 'wall', interactionKind: 'lamp', zIndex: 28, posPct: { left: 46, top: 6, width: 16 }, starTier: 5, priceCoins: 570, paletteIdx: 11, desc: '紫金双层水晶大吊灯，垂挂九颗弯月星芒坠饰，全屋最华贵灯王。', quote: '穹顶星冠吊灯大放异彩，整栋双层星屋瞬间璀璨如童话星宫！' },
];

// ============================================================================
// 10. cat-hobby: 乐器画架与学习好物 (7 legacy + 23 new = 30)
// ============================================================================
const HOBBY_NEW: readonly CabinBlueprint[] = [
  { slug: 'pastel-piano', name: '马卡龙奶油立式钢琴', assetPath: './art/shop/shop-piano-pastel.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'music', zIndex: 25, posPct: { left: 72, top: 44, width: 22 }, starTier: 5, priceCoins: 390, paletteIdx: 0, desc: '粉蓝奶油撞色 3D 童话立式钢琴，轻点琴键飘出叮咚星光乐章。', quote: '叮咚叮咚！奶油钢琴弹起一段轻快旋律，把疲惫全吹散！' },
  { slug: 'fairy-harp', name: '星光精灵鎏金竖琴', assetPath: './art/shop/shop-music-harp.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'music', zIndex: 25, posPct: { left: 76, top: 44, width: 18 }, starTier: 5, priceCoins: 370, paletteIdx: 0, desc: '雕花弯月与星辰弦框的 3D 精灵竖琴，拨动琴弦即响起空灵天籁。', quote: '指尖轻拨星光竖琴，清澈音符像星星一样洒满房间！' },
  { slug: 'artist-easel', name: '彩虹云朵小画家画架', assetPath: './art/shop/shop-art-easel.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 76, top: 46, width: 18 }, starTier: 4, priceCoins: 175, paletteIdx: 0, desc: '摆着彩虹调色盘与童话风景画布的 3D 木质画架，激发无限创意。', quote: '拿起画笔把学到的科学原理画成漫画，记忆力翻倍飙升！' },
  { slug: 'study-globe', name: '星轨天球地理仪', assetPath: './art/shop/shop-study-globe.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'study', zIndex: 28, posPct: { left: 48, top: 44, width: 16 }, starTier: 4, priceCoins: 185, paletteIdx: 0, desc: '鎏金星环环绕透蓝星球的 3D 精致地球仪，地理经纬一转就懂。', quote: '轻轻转动星轨地球仪，秦岭淮河与经纬网格一眼记牢！' },
  { slug: 'sakura-piano', name: '樱粉奶油小钢琴', assetPath: './art/shop/shop-piano-pastel.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'music', zIndex: 25, posPct: { left: 72, top: 44, width: 22 }, starTier: 4, priceCoins: 205, paletteIdx: 1, desc: '樱花粉烤漆公主钢琴，琴谱架上放着专属星光圆舞曲乐谱。', quote: '樱粉钢琴奏响春风圆舞曲，庆祝你又解锁一座新站点！' },
  { slug: 'taro-harp', name: '香芋梦境星弦竖琴', assetPath: './art/shop/shop-music-harp.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'music', zIndex: 25, posPct: { left: 76, top: 44, width: 18 }, starTier: 4, priceCoins: 192, paletteIdx: 2, desc: '香芋淡紫雕花琴身配金丝琴弦，浪漫优雅的客厅乐器。', quote: '香芋竖琴轻轻和鸣，学累了听一曲最能舒缓大脑！' },
  { slug: 'mint-easel', name: '薄荷田园写生画架', assetPath: './art/shop/shop-art-easel.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 76, top: 46, width: 18 }, starTier: 3, priceCoins: 68, paletteIdx: 3, desc: '海盐薄荷绿三脚画架，画布上描绘着翠绿山谷与晴空云海。', quote: '在薄荷画架前画一张思维导图，知识结构一目了然！' },
  { slug: 'peach-globe', name: '蜜桃暖金探险地球仪', assetPath: './art/shop/shop-study-globe.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'study', zIndex: 28, posPct: { left: 48, top: 44, width: 16 }, starTier: 3, priceCoins: 74, paletteIdx: 4, desc: '暖杏蜜桃配色复古地球仪，标注了各大山脉、河流与航线。', quote: '转动蜜桃地球仪，环游世界的同时把地理气候全拿下！' },
  { slug: 'midnight-piano', name: '午夜黑莓星夜钢琴', assetPath: './art/shop/shop-piano-pastel.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'music', zIndex: 25, posPct: { left: 72, top: 44, width: 22 }, starTier: 5, priceCoins: 460, paletteIdx: 5, desc: '黑莓紫晶烤漆搭配粉金星徽琴盖，甜酷范十足的殿堂级钢琴。', quote: '午夜钢琴奏出酷炫爵士星光曲，全屋小伙伴都跟着打起拍子！' },
  { slug: 'aurora-globe', name: '极光冰蓝全息地球仪', assetPath: './art/shop/shop-study-globe.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'study', zIndex: 28, posPct: { left: 48, top: 44, width: 16 }, starTier: 5, priceCoins: 440, paletteIdx: 6, desc: '透亮冰蓝发光球体附带双层极光星环，地理物理双科灵感神器。', quote: '极光地球仪旋转发光，经纬度与季节更替瞬间透彻明白！' },
  { slug: 'caramel-gramophone', name: '焦糖复古留声八音盒', assetPath: './art/cabin/gramophone-retro.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'music', zIndex: 27, posPct: { left: 74, top: 44, width: 16 }, starTier: 3, priceCoins: 62, paletteIdx: 7, desc: '焦糖铜金喇叭口复古唱片机，轻轻拨针便飘出治愈旋律。', quote: '黑胶唱片缓缓旋转，温柔音乐让背诵时光格外惬意！' },
  { slug: 'rose-guitar', name: '玫瑰星钻甜酷吉他', assetPath: './art/cabin/guitar-sweetcool.webp', slot: 'wall', category: 'furniture', roomZone: 'prop', interactionKind: 'music', zIndex: 26, posPct: { left: 80, top: 46, width: 15 }, starTier: 3, priceCoins: 78, paletteIdx: 8, desc: '玫瑰绯红心形琴身迷你电吉他，背带点缀星光亮片。', quote: '玫瑰吉他扫出元气和弦，为今天的满分通关欢呼吧！' },
  { slug: 'clover-easel', name: '青提森林水彩画架', assetPath: './art/shop/shop-art-easel.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 76, top: 46, width: 18 }, starTier: 3, priceCoins: 64, paletteIdx: 9, desc: '青提嫩绿森系水彩画架，旁边挂着小水桶和精致笔刷。', quote: '用五彩水彩给知识点涂上颜色，记住它们轻而易举！' },
  { slug: 'silver-harp', name: '月华水晶天空竖琴', assetPath: './art/shop/shop-music-harp.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'music', zIndex: 25, posPct: { left: 76, top: 44, width: 18 }, starTier: 5, priceCoins: 490, paletteIdx: 10, desc: '银月蓝白流线琴架配发光星尘弦，宛如云端仙子珍藏的乐器。', quote: '月华竖琴流淌出星河般清澈的乐音，整个心境都沉静下来！' },
  { slug: 'amethyst-orrery', name: '紫晶星象浑天仪', assetPath: './art/cabin/crystal-orrery.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'study', zIndex: 28, posPct: { left: 48, top: 44, width: 16 }, starTier: 5, priceCoins: 520, paletteIdx: 11, desc: '紫晶多环精密星象仪，展示行星运行与光影折射奥秘。', quote: '紫晶浑天仪精准转动，带你领略宇宙和物理定律的和谐之美！' },
  { slug: 'matcha-globe', name: '抹茶山川地理球', assetPath: './art/shop/shop-study-globe.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'study', zIndex: 28, posPct: { left: 48, top: 44, width: 16 }, starTier: 3, priceCoins: 72, paletteIdx: 12, desc: '淡雅抹茶绿陆地浮雕地球仪，山脉盆地起伏触手可及。', quote: '摸摸浮雕山脉，中国三大阶梯地形分布立刻刻进脑海！' },
  { slug: 'blueberry-piano', name: '蓝莓星糖立式钢琴', assetPath: './art/shop/shop-piano-pastel.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'music', zIndex: 25, posPct: { left: 72, top: 44, width: 22 }, starTier: 4, priceCoins: 198, paletteIdx: 13, desc: '蓝莓酸奶蓝白双色可爱钢琴，琴凳下藏着满满一格乐谱。', quote: '蓝莓钢琴弹响轻快节拍，休息五分钟跟着节拍活动一下手指！' },
  { slug: 'honey-harp', name: '蜂蜜流金诗意竖琴', assetPath: './art/shop/shop-music-harp.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'music', zIndex: 25, posPct: { left: 76, top: 44, width: 18 }, starTier: 4, priceCoins: 180, paletteIdx: 14, desc: '琥珀暖金色古典迷你竖琴，音色柔和醇厚，诗意满满。', quote: '蜂蜜竖琴伴着古诗吟诵，韵律感一下子就记牢啦！' },
  { slug: 'crimson-easel', name: '晚樱绘本创作画架', assetPath: './art/shop/shop-art-easel.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'study', zIndex: 24, posPct: { left: 76, top: 46, width: 18 }, starTier: 4, priceCoins: 152, paletteIdx: 15, desc: '晚樱绯红雕花画架，配着梦幻油画棒与金边画框。', quote: '在晚樱画架上画下你的梦想大房子，一步步把它变成现实！' },
  { slug: 'pink-gramophone', name: '草莓甜心唱片机', assetPath: './art/cabin/gramophone-retro.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'music', zIndex: 27, posPct: { left: 74, top: 44, width: 16 }, starTier: 3, priceCoins: 66, paletteIdx: 1, desc: '草莓粉嫩烤漆留声机，放一张童话黑胶就能循环播放好运歌。', quote: '草莓唱片机转起来啦，轻柔旋律陪伴你快乐复习！' },
  { slug: 'sky-guitar', name: '晴空极光电吉他', assetPath: './art/cabin/guitar-sweetcool.webp', slot: 'wall', category: 'furniture', roomZone: 'prop', interactionKind: 'music', zIndex: 26, posPct: { left: 80, top: 46, width: 15 }, starTier: 3, priceCoins: 82, paletteIdx: 6, desc: '晴空冰蓝渐变电吉他，清脆电音让整个房间充满青春活力。', quote: '晴空电吉他刷出清亮和弦，全科冲刺能量值瞬间满格！' },
  { slug: 'rose-globe', name: '玫瑰星云天体仪', assetPath: './art/shop/shop-study-globe.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'study', zIndex: 28, posPct: { left: 48, top: 44, width: 16 }, starTier: 4, priceCoins: 170, paletteIdx: 8, desc: '玫瑰粉金经纬环托举璀璨天球，浪漫又富有探索精神。', quote: '玫瑰天体仪指向星海新坐标，准备出发解锁下一站吧！' },
  { slug: 'celestial-grand-piano', name: '星穹圣乐皇家钢琴', assetPath: './art/shop/shop-piano-pastel.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'music', zIndex: 25, posPct: { left: 72, top: 44, width: 22 }, starTier: 5, priceCoins: 560, paletteIdx: 11, desc: '紫晶鎏金皇室典藏钢琴，每一枚琴键都闪耀着星光微芒。', quote: '皇家钢琴奏响胜利交响曲，献给坚持不懈的星海小冠军！' },
];

// ============================================================================
// 11. cat-pet: 萌宠伙伴与水母缸 (7 legacy + 23 new = 30)
// ============================================================================
const PET_NEW: readonly CabinBlueprint[] = [
  { slug: 'star-owl', name: '星蝶结软萌猫头鹰', assetPath: './art/shop/shop-pet-owl.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 18 }, starTier: 5, priceCoins: 380, paletteIdx: 0, desc: '头戴粉紫星星蝴蝶结、眼神智慧又圆滚滚的 3D 黏土猫头鹰博士。', quote: '咕咕！猫头鹰博士拍拍小翅膀：审清题干关键词，这一题绝对稳拿！' },
  { slug: 'red-panda', name: '蓬尾小浣熊团子', assetPath: './art/shop/shop-pet-redpanda.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 18 }, starTier: 5, priceCoins: 360, paletteIdx: 0, desc: '拖着毛茸茸条纹大尾巴、爱举起小爪子给你加油的 3D 黏土小熊猫。', quote: '嗷呜！小熊猫挥舞毛绒大尾巴为你加油打气，活力满满！' },
  { slug: 'jelly-aquarium', name: '星光幻彩水母生态缸', assetPath: './art/shop/shop-aquarium-jelly.webp', slot: 'pet', category: 'pet', roomZone: 'floor', interactionKind: 'pet_play', zIndex: 26, posPct: { left: 66, top: 48, width: 20 }, starTier: 5, priceCoins: 420, paletteIdx: 0, desc: '透明拱顶玻璃缸里漂浮着发光粉紫小水母与气泡珊瑚的 3D 梦幻缸。', quote: '粉紫小水母在星光水波里一伸一缩，看十秒钟心都静下来啦！' },
  { slug: 'sakura-owl', name: '樱粉糖霜猫头鹰', assetPath: './art/shop/shop-pet-owl.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 18 }, starTier: 4, priceCoins: 175, paletteIdx: 1, desc: '樱花粉羽毛软嘟嘟的小猫头鹰，最喜欢停在书架旁陪你背课文。', quote: '咕咕！樱粉猫头鹰眨眨大眼睛，把古诗背诵进度记进小本本！' },
  { slug: 'taro-jelly-tank', name: '香芋星尘水母缸', assetPath: './art/shop/shop-aquarium-jelly.webp', slot: 'pet', category: 'pet', roomZone: 'floor', interactionKind: 'pet_play', zIndex: 26, posPct: { left: 66, top: 48, width: 20 }, starTier: 4, priceCoins: 210, paletteIdx: 2, desc: '香芋紫柔光水母观赏缸，缸底缀满发光贝壳与星星鹅卵石。', quote: '香芋小水母跳起慢舞，伴着咕噜气泡声复习超治愈！' },
  { slug: 'mint-bunny', name: '薄荷雪球垂耳兔', assetPath: './art/cabin/pet-bunny.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 18 }, starTier: 3, priceCoins: 68, paletteIdx: 3, desc: '清凉薄荷奶白色垂耳小兔，蹦蹦跳跳像一颗会撒娇的薄荷雪球。', quote: '薄荷兔竖起耳朵听你读英语，发音真标准呀！' },
  { slug: 'peach-redpanda', name: '蜜桃奶油小熊猫', assetPath: './art/shop/shop-pet-redpanda.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 18 }, starTier: 4, priceCoins: 168, paletteIdx: 4, desc: '蜜桃暖橘绒毛的小熊猫团子，抱着小星星饼干对你甜甜微笑。', quote: '小熊猫递给你一颗好运小饼干，加油攻克下一关！' },
  { slug: 'midnight-owl', name: '午夜星翼猫头鹰', assetPath: './art/shop/shop-pet-owl.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 18 }, starTier: 5, priceCoins: 460, paletteIdx: 5, desc: '午夜黑莓与紫晶羽翼的甜酷猫头鹰守护神，自带星光魔法光环。', quote: '午夜猫头鹰睁开明亮星眸，帮你扫清题干里所有隐蔽陷阱！' },
  { slug: 'aurora-jelly-tank', name: '极光蓝海月光水母缸', assetPath: './art/shop/shop-aquarium-jelly.webp', slot: 'pet', category: 'pet', roomZone: 'floor', interactionKind: 'pet_play', zIndex: 26, posPct: { left: 66, top: 48, width: 20 }, starTier: 5, priceCoins: 490, paletteIdx: 6, desc: '澄澈极光蓝荧光水母生态缸，像把深海奇景搬进童话客厅。', quote: '冰蓝海月水母缓缓舒展触须，整个房间都温柔静谧起来！' },
  { slug: 'caramel-shiba', name: '焦糖布丁胖柴犬', assetPath: './art/cabin/pet-shiba.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 18 }, starTier: 3, priceCoins: 64, paletteIdx: 7, desc: '烤吐司般圆润的焦糖微笑柴犬，摇着卷卷尾巴等你回家。', quote: '汪汪！焦糖柴犬原地转了两圈，祝你今天全对拿大星！' },
  { slug: 'rose-fox', name: '玫瑰云尾小灵狐', assetPath: './art/cabin/pet-fox.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 19 }, starTier: 4, priceCoins: 205, paletteIdx: 8, desc: '玫瑰霞色蓬松大尾小灵狐，聪慧机灵，最擅长数学逻辑推理。', quote: '小灵狐轻点鼻尖：把题目倒推一步，答案马上浮出水面！' },
  { slug: 'clover-hamster', name: '青提奶球胖仓鼠', assetPath: './art/cabin/pet-hamster.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 16 }, starTier: 3, priceCoins: 52, paletteIdx: 9, desc: '抱着小瓜子的青提色圆滚仓鼠，跑起来像一团小毛球。', quote: '吱吱！胖仓鼠把今天攒的星币全都帮你数得明明白白！' },
  { slug: 'silver-fox', name: '银月星尾冰晶狐', assetPath: './art/cabin/pet-fox.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 19 }, starTier: 5, priceCoins: 510, paletteIdx: 10, desc: '银月蓝白流光大尾小雪狐，周身环绕细碎冰晶星辉。', quote: '冰晶狐轻轻甩动星尾，送给你最冷静清晰的考场心态！' },
  { slug: 'amethyst-batcat', name: '紫晶星翼小魔猫', assetPath: './art/cabin/pet-batcat.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 18 }, starTier: 5, priceCoins: 530, paletteIdx: 11, desc: '紫晶透明小蝠翼与金星项圈的 5 星传说小魔猫，萌酷双修。', quote: '喵噗！紫晶小魔猫盘旋一圈，给你施加 100% 专注守护魔法！' },
  { slug: 'matcha-cat', name: '抹茶团子三花猫', assetPath: './art/cabin/pet-cat.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 18 }, starTier: 3, priceCoins: 58, paletteIdx: 12, desc: '蜷在抹茶绿小窝里眯眼打呼噜的奶萌猫咪，安静又乖巧。', quote: '呼噜呼噜……抹茶小猫枕着爪子听你朗读，太安心啦！' },
  { slug: 'blueberry-owl', name: '蓝莓星糖小鸮', assetPath: './art/shop/shop-pet-owl.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 18 }, starTier: 3, priceCoins: 88, paletteIdx: 13, desc: '蓝莓浅蓝圆嘟嘟猫头鹰宝宝，头顶翘着两撮呆毛。', quote: '咕咕！蓝莓小鸮飞来送上一句鼓励：慢工出细活，你超棒！' },
  { slug: 'honey-cattree', name: '蜂蜜云朵豪华猫爬架', assetPath: './art/cabin/cat-tree.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'pet_play', zIndex: 24, posPct: { left: 66, top: 36, width: 22 }, starTier: 4, priceCoins: 155, paletteIdx: 14, desc: '蜂蜜奶油色多层猫爬游乐塔，挂着星星毛绒球和瞭望台。', quote: '全屋小动物都争着爬上最高层瞭望台看你通关呢！' },
  { slug: 'crimson-redpanda', name: '晚樱绯尾小熊猫', assetPath: './art/shop/shop-pet-redpanda.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 18 }, starTier: 4, priceCoins: 185, paletteIdx: 15, desc: '晚樱绯粉毛色配奶白脸颊的可爱小熊猫，爱抱着小花篮。', quote: '晚樱小熊猫朝你比个大赞：今天的错题复仇大获全胜！' },
  { slug: 'pink-jelly-tank', name: '樱花气泡水母缸', assetPath: './art/shop/shop-aquarium-jelly.webp', slot: 'pet', category: 'pet', roomZone: 'floor', interactionKind: 'pet_play', zIndex: 26, posPct: { left: 66, top: 48, width: 20 }, starTier: 4, priceCoins: 198, paletteIdx: 1, desc: '粉嫩樱花光影水母玻璃缸，迷你水母像绽放的水中花朵。', quote: '樱花小水母吐出一串爱心小泡泡，为你加油打气！' },
  { slug: 'mint-jelly-tank', name: '海盐薄荷水母缸', assetPath: './art/shop/shop-aquarium-jelly.webp', slot: 'pet', category: 'pet', roomZone: 'floor', interactionKind: 'pet_play', zIndex: 26, posPct: { left: 66, top: 48, width: 20 }, starTier: 3, priceCoins: 95, paletteIdx: 3, desc: '海盐薄荷清透海洋风生态缸，点亮夏日清凉深海微光。', quote: '看着水母慢悠悠游过，焦躁的心情立刻变得平平静静！' },
  { slug: 'peach-hamster', name: '蜜桃麻薯小仓鼠', assetPath: './art/cabin/pet-hamster.webp', slot: 'pet', category: 'pet', roomZone: 'pet', interactionKind: 'pet_play', zIndex: 35, posPct: { left: 68, top: 68, width: 16 }, starTier: 3, priceCoins: 48, paletteIdx: 4, desc: '软绵蜜桃色圆滚滚麻薯仓鼠，两颊塞满能量小坚果。', quote: '吱吱！麻薯仓鼠蹦了两下，说你今天的专注度满星啦！' },
  { slug: 'pink-cattree', name: '草莓棉花糖猫爬架', assetPath: './art/cabin/cat-tree.webp', slot: 'bed', category: 'furniture', roomZone: 'floor', interactionKind: 'pet_play', zIndex: 24, posPct: { left: 66, top: 36, width: 22 }, starTier: 3, priceCoins: 86, paletteIdx: 1, desc: '草莓粉白绒毛多层猫爬架，挂着粉色小鱼干与月亮吊坠。', quote: '猫咪和小熊猫都在草莓爬架上开起了茶话会！' },
  { slug: 'starlight-jelly-palace', name: '星穹银河皇家水母缸', assetPath: './art/shop/shop-aquarium-jelly.webp', slot: 'pet', category: 'pet', roomZone: 'floor', interactionKind: 'pet_play', zIndex: 26, posPct: { left: 66, top: 48, width: 20 }, starTier: 5, priceCoins: 560, paletteIdx: 11, desc: '紫金流光星轨底座托举整座梦幻水母宫殿，5 星萌宠收藏巅峰。', quote: '银河水母们集体亮起星光裙摆，为你献上盛大的通关礼花！' },
];

// ============================================================================
// 12. cat-decor: 地毯墙饰与荣誉藏品 (10 legacy + 20 new = 30)
// ============================================================================
const DECOR_NEW: readonly CabinBlueprint[] = [
  { slug: 'starlight-rug', name: '星月流光云绒圆毯', assetPath: './art/shop/shop-rug-starlight.webp', slot: 'rug', category: 'furniture', roomZone: 'rug', zIndex: 15, posPct: { left: 31, top: 69, width: 38 }, starTier: 5, priceCoins: 340, paletteIdx: 0, desc: '绣着发光弯月与粉紫星云的 3D 厚实长毛绒圆形地毯。', quote: '踩上星月云绒毯软绵绵的，整间屋子的氛围瞬间高级起来！' },
  { slug: 'sakura-rug', name: '樱粉星梦长绒圆毯', assetPath: './art/shop/shop-rug-starlight.webp', slot: 'rug', category: 'furniture', roomZone: 'rug', zIndex: 15, posPct: { left: 31, top: 69, width: 38 }, starTier: 4, priceCoins: 155, paletteIdx: 1, desc: '樱花粉与奶油白交织的星月花边地毯，温柔点亮地板中央。', quote: '樱粉圆毯铺好啦，赤脚踩在上面像走在樱花云朵里！' },
  { slug: 'taro-rug', name: '香芋银河星轨地毯', assetPath: './art/shop/shop-rug-starlight.webp', slot: 'rug', category: 'furniture', roomZone: 'rug', zIndex: 15, posPct: { left: 31, top: 69, width: 38 }, starTier: 4, priceCoins: 168, paletteIdx: 2, desc: '香芋淡紫毛绒圆毯配星辰刺绣，甜酷卧室绝佳地板软装。', quote: '香芋星轨毯软呼呼的，把小人偶摆在上面特别出片！' },
  { slug: 'mint-rug', name: '海盐薄荷云朵地毯', assetPath: './art/shop/shop-rug-starlight.webp', slot: 'rug', category: 'furniture', roomZone: 'rug', zIndex: 15, posPct: { left: 31, top: 69, width: 38 }, starTier: 3, priceCoins: 64, paletteIdx: 3, desc: '海盐薄荷绿圆毯缀着白色星星边，清爽透亮。', quote: '薄荷圆毯铺在书桌下，看一眼心情立刻清凉舒畅！' },
  { slug: 'peach-rug', name: '蜜桃雏菊编织地毯', assetPath: './art/cabin/rug-daisy.webp', slot: 'rug', category: 'furniture', roomZone: 'rug', zIndex: 15, posPct: { left: 31, top: 69, width: 38 }, starTier: 3, priceCoins: 52, paletteIdx: 4, desc: '蜜桃奶油色调立体小花圆毯，温暖又充满田园童趣。', quote: '蜜桃花毯暖洋洋的，每次回星屋都像被温柔拥抱！' },
  { slug: 'midnight-rug', name: '午夜黑莓星阵圆毯', assetPath: './art/shop/shop-rug-starlight.webp', slot: 'rug', category: 'furniture', roomZone: 'rug', zIndex: 15, posPct: { left: 31, top: 69, width: 38 }, starTier: 5, priceCoins: 420, paletteIdx: 5, desc: '午夜黑莓与紫晶流光交错的魔法星阵地毯，甜酷气场十足。', quote: '星阵地毯展开魔法微光，专注Buff已经给你加满！' },
  { slug: 'aurora-rug', name: '极光冰蓝星芒地毯', assetPath: './art/shop/shop-rug-starlight.webp', slot: 'rug', category: 'furniture', roomZone: 'rug', zIndex: 15, posPct: { left: 31, top: 69, width: 38 }, starTier: 4, priceCoins: 185, paletteIdx: 6, desc: '澄澈冰蓝星月绒毯，像把一片静谧的极光冰湖铺在房中。', quote: '极光冰蓝毯宁静清透，特别适合放在二楼书房中央！' },
  { slug: 'caramel-poster', name: '焦糖航海星图挂画', assetPath: './art/cabin/wall-poster.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', zIndex: 12, posPct: { left: 40, top: 10, width: 22 }, starTier: 3, priceCoins: 48, paletteIdx: 7, desc: '复古焦糖羊皮纸质感的星海航路手绘挂画，文艺耐看。', quote: '沿着星图航线稳步前行，七大学科岛屿全在你的掌握之中！' },
  { slug: 'rose-gacha-booth', name: '玫瑰星糖梦幻扭蛋机', assetPath: './art/cabin/gacha-booth.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'trophy', zIndex: 25, posPct: { left: 74, top: 38, width: 20 }, starTier: 4, priceCoins: 210, paletteIdx: 8, desc: '玫瑰粉金限定涂装客厅扭蛋机台，摆在客厅里赏心悦目。', quote: '玫瑰星糖扭蛋机叮当响起，攒够扭蛋币就来抽未拥有新品！' },
  { slug: 'clover-rug', name: '青提四叶草花绒毯', assetPath: './art/cabin/rug-daisy.webp', slot: 'rug', category: 'furniture', roomZone: 'rug', zIndex: 15, posPct: { left: 31, top: 69, width: 38 }, starTier: 3, priceCoins: 55, paletteIdx: 9, desc: '青提嫩绿编织圆地毯，踏上去像踩在柔软的春日草坪上。', quote: '把青提草坪毯铺在露台，萌宠们全都开心得打起滚来！' },
  { slug: 'silver-cabinet', name: '银月典藏荣誉展柜', assetPath: './art/cabin/trophy-cabinet.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'trophy', zIndex: 23, posPct: { left: 66, top: 34, width: 24 }, starTier: 4, priceCoins: 225, paletteIdx: 10, desc: '银月蓝白玻璃门高阶荣誉展柜，内置柔和博物馆级展灯。', quote: '打开银月荣誉展柜，每一座奖杯都记录着你闪闪发光的成长！' },
  { slug: 'amethyst-hourglass', name: '紫晶秘境时光沙漏', assetPath: './art/cabin/trophy-star-hourglass.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'trophy', zIndex: 28, posPct: { left: 46, top: 44, width: 15 }, starTier: 5, priceCoins: 460, paletteIdx: 11, desc: '紫晶雕花鎏金沙漏摆件，流淌着细碎星粉，见证专注时光。', quote: '每一粒流淌的星沙，都化成了你扎扎实实的真本领！' },
  { slug: 'matcha-poster', name: '抹茶博物植物挂画', assetPath: './art/cabin/wall-poster.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', zIndex: 12, posPct: { left: 40, top: 10, width: 22 }, starTier: 3, priceCoins: 46, paletteIdx: 12, desc: '淡雅抹茶绿木框手绘博物挂画，给书房增添清新自然气息。', quote: '博物挂画里的每一条曲线都透着自然与科学的灵巧之美！' },
  { slug: 'blueberry-rug', name: '蓝莓星旋绒毛圆毯', assetPath: './art/cabin/rug-galaxy.webp', slot: 'rug', category: 'furniture', roomZone: 'rug', zIndex: 15, posPct: { left: 31, top: 69, width: 38 }, starTier: 3, priceCoins: 68, paletteIdx: 13, desc: '蓝莓蓝紫旋涡星云地毯，毛绒厚实，自带深邃星空感。', quote: '站上蓝莓星旋地毯，向着今日全科满星稳步出发！' },
  { slug: 'honey-mirror-trophy', name: '蜂蜜流金明镜摆件', assetPath: './art/cabin/trophy-mistake-mirror.webp', slot: 'lamp', category: 'furniture', roomZone: 'prop', interactionKind: 'trophy', zIndex: 28, posPct: { left: 52, top: 44, width: 16 }, starTier: 4, priceCoins: 195, paletteIdx: 14, desc: '暖金雕花水晶台镜藏品，提醒自己每复盘一道错题就更耀眼一分。', quote: '流金明镜照见你的坚持，今天的你比昨天更棒啦！' },
  { slug: 'crimson-rug', name: '晚樱流光盛典圆毯', assetPath: './art/shop/shop-rug-starlight.webp', slot: 'rug', category: 'furniture', roomZone: 'rug', zIndex: 15, posPct: { left: 31, top: 69, width: 38 }, starTier: 4, priceCoins: 190, paletteIdx: 15, desc: '绯红晚樱配流金星月刺绣的华丽大圆毯，惊艳全场。', quote: '晚樱盛典圆毯一铺开，整个房间立刻有了节日庆典的感觉！' },
  { slug: 'pink-plush-corner', name: '草莓软熊抱枕装饰堆', assetPath: './art/shop/shop-plush-bear-pile.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', zIndex: 24, posPct: { left: 32, top: 56, width: 22 }, starTier: 3, priceCoins: 85, paletteIdx: 1, desc: '摆在飘窗或墙角的粉嫩小熊毛绒装饰堆，可爱度瞬间爆表。', quote: '小熊装饰堆朝你挥挥爪子：加油，我们都在这里等你凯旋！' },
  { slug: 'sky-poster', name: '极光星舰探索挂画', assetPath: './art/cabin/wall-poster.webp', slot: 'wall', category: 'furniture', roomZone: 'wall', zIndex: 12, posPct: { left: 40, top: 10, width: 22 }, starTier: 3, priceCoins: 54, paletteIdx: 6, desc: '冰蓝极光星舰航线艺术画，点燃对浩瀚科学的好奇心。', quote: '星舰航线指向下一座知识星球，系好安全带准备起飞吧！' },
  { slug: 'gold-cabinet', name: '流金皇室奖杯陈列柜', assetPath: './art/cabin/trophy-cabinet.webp', slot: 'wall', category: 'furniture', roomZone: 'floor', interactionKind: 'trophy', zIndex: 23, posPct: { left: 66, top: 34, width: 24 }, starTier: 5, priceCoins: 510, paletteIdx: 14, desc: '流金雕花双门荣耀展柜，专用于收藏全科满冠纪念藏品。', quote: '皇室荣耀展柜闪耀金光，等你把一座座成长奖杯放满每一格！' },
  { slug: 'starlight-royal-rug', name: '星穹圣辉皇冠圆毯', assetPath: './art/shop/shop-rug-starlight.webp', slot: 'rug', category: 'furniture', roomZone: 'rug', zIndex: 15, posPct: { left: 31, top: 69, width: 38 }, starTier: 5, priceCoins: 550, paletteIdx: 11, desc: '紫金流光双环星月大圆毯，5 星终极软装藏品，璀璨夺目。', quote: '星穹圣辉圆毯铺就荣耀之路，祝你一路稳稳奔向理想目标！' },
];

/**
 * 312 brand-new expanded cabin items (combined with 48 legacy cabin items = exact 360 cabin items
 * across 12 categories x 30 items each).
 */
export const EXPANDED_CABIN_ITEMS: readonly ExpandedCabinItemDef[] = [
  ...buildExpandedItems('cat-room', ROOM_NEW),
  ...buildExpandedItems('cat-window', WINDOW_NEW),
  ...buildExpandedItems('cat-bed', BED_NEW),
  ...buildExpandedItems('cat-desk', DESK_NEW),
  ...buildExpandedItems('cat-vanity', VANITY_NEW),
  ...buildExpandedItems('cat-sofa', SOFA_NEW),
  ...buildExpandedItems('cat-dessert', DESSERT_NEW),
  ...buildExpandedItems('cat-garden', GARDEN_NEW),
  ...buildExpandedItems('cat-lamp', LAMP_NEW),
  ...buildExpandedItems('cat-hobby', HOBBY_NEW),
  ...buildExpandedItems('cat-pet', PET_NEW),
  ...buildExpandedItems('cat-decor', DECOR_NEW),
];
