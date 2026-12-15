import type { GachaStarTier } from '../core/types';
import type {
  DollLayerSlot,
  DollTheme,
  DollWardrobeItemDef,
} from '../core/dollRig';
import type { WardrobeShopCategoryId } from './cabinCatalogExpanded';

interface WardrobeBlueprint {
  slug: string;
  slot: DollLayerSlot;
  name: string;
  desc: string;
  theme: DollTheme;
  starTier: GachaStarTier;
  priceCoins: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  styleVariant: string;
  isFullHood?: boolean;
  blocksFullHood?: boolean;
  conflictsWith?: readonly DollLayerSlot[];
}

function buildWardrobeItems(
  shopCategoryId: WardrobeShopCategoryId,
  prefix: string,
  blueprints: readonly WardrobeBlueprint[]
): DollWardrobeItemDef[] {
  return blueprints.map((bp) => ({
    id: `dw-${prefix}-${bp.slug}`,
    slot: bp.slot,
    shopCategoryId,
    name: bp.name,
    description: bp.desc,
    theme: bp.theme,
    starTier: bp.starTier,
    priceCoins: bp.priceCoins,
    acquireMode: 'shop_or_gacha',
    ...(bp.isFullHood ? { isFullHood: true } : {}),
    ...(bp.blocksFullHood ? { blocksFullHood: true } : {}),
    ...(bp.conflictsWith ? { conflictsWith: bp.conflictsWith } : {}),
    swatchColors: [bp.primaryColor, bp.secondaryColor] as const,
    primaryColor: bp.primaryColor,
    secondaryColor: bp.secondaryColor,
    accentColor: bp.accentColor,
    styleVariant: bp.styleVariant,
  }));
}

/** Map any DollLayerSlot to its exact WardrobeShopCategoryId among the 8 wardrobe categories. */
export function resolveWardrobeShopCategory(slot: DollLayerSlot): WardrobeShopCategoryId {
  switch (slot) {
    case 'headwear':
      return 'cat-headwear';
    case 'hair_front':
    case 'hair_back':
      return 'cat-hair';
    case 'eyewear':
      return 'cat-eyewear';
    case 'neck':
      return 'cat-neck';
    case 'dress':
      return 'cat-dress';
    case 'top':
    case 'bottom':
      return 'cat-tops-bottoms';
    case 'shoes':
    case 'back_wing':
      return 'cat-shoes-wings';
    case 'hand':
    case 'aura':
      return 'cat-hand-aura';
  }
}

// ============================================================================
// 13. cat-headwear: 头饰与小恶魔兜帽 (6 legacy + 24 new = 30)
// ============================================================================
const HEADWEAR_NEW: readonly WardrobeBlueprint[] = [
  { slug: 'sakura-devil-hood', slot: 'headwear', name: '樱粉甜酷恶魔兜帽', desc: '樱花粉丝绒尖耳兜帽配黑莓绒球与星光钻徽，甜中带酷。', theme: 'sweetcool', starTier: 5, priceCoins: 360, primaryColor: '#F472B6', secondaryColor: '#1E1B2E', accentColor: '#FDE68A', styleVariant: 'devil_hood', isFullHood: true },
  { slug: 'taro-bunny-hood', slot: 'headwear', name: '香芋垂耳软兔兜帽', desc: '香芋淡紫绒毛长兔耳兜帽，耳尖系着奶油小蝴蝶结。', theme: 'sweetcool', starTier: 5, priceCoins: 390, primaryColor: '#A855F7', secondaryColor: '#FBCFE8', accentColor: '#FFFDF9', styleVariant: 'bunny_hood', isFullHood: true },
  { slug: 'cream-bunny-hood', slot: 'headwear', name: '奶油蜜桃垂耳兜帽', desc: '奶白色软绵绵兔耳连体兜帽，内衬点缀蜜桃粉波点。', theme: 'cream', starTier: 4, priceCoins: 175, primaryColor: '#FFFDF9', secondaryColor: '#FB923C', accentColor: '#F472B6', styleVariant: 'bunny_hood', isFullHood: true },
  { slug: 'aurora-devil-hood', slot: 'headwear', name: '极光冰蓝恶魔兜帽', desc: '冰蓝星纱质感小恶魔兜帽，尖耳边缘闪耀银蓝星辉。', theme: 'starry', starTier: 5, priceCoins: 440, primaryColor: '#38BDF8', secondaryColor: '#1E3A8A', accentColor: '#FEF08A', styleVariant: 'devil_hood', isFullHood: true },
  { slug: 'mint-bunny-hood', slot: 'headwear', name: '薄荷雪球兔耳兜帽', desc: '海盐薄荷绿毛绒兔耳兜帽，清凉软糯，零穿模贴合后发。', theme: 'cream', starTier: 4, priceCoins: 165, primaryColor: '#5EEAD4', secondaryColor: '#0F766E', accentColor: '#FFFDF9', styleVariant: 'bunny_hood', isFullHood: true },
  { slug: 'berry-witch-hat', slot: 'headwear', name: '紫莓星月尖顶巫师帽', desc: '午夜紫黑丝绒宽檐魔法师尖帽，帽带镶着金色弯月。', theme: 'starry', starTier: 5, priceCoins: 480, primaryColor: '#2E1065', secondaryColor: '#A855F7', accentColor: '#FDE68A', styleVariant: 'witch_hat', blocksFullHood: true },
  { slug: 'sakura-witch-hat', slot: 'headwear', name: '樱雪糖霜小魔女帽', desc: '粉白蕾丝荷叶边魔法尖帽，缀着甜美大蝴蝶结。', theme: 'sweetcool', starTier: 4, priceCoins: 210, primaryColor: '#EC4899', secondaryColor: '#FDF2F8', accentColor: '#FDE68A', styleVariant: 'witch_hat', blocksFullHood: true },
  { slug: 'crystal-tiara', slot: 'headwear', name: '极光水晶公主发冠', desc: '银蓝冰晶雕琢的星河王冠，顶端嵌着澄澈泪滴水钻。', theme: 'starry', starTier: 5, priceCoins: 520, primaryColor: '#93C5FD', secondaryColor: '#3B82F6', accentColor: '#FFFFFF', styleVariant: 'crown', blocksFullHood: true },
  { slug: 'rose-tiara', slot: 'headwear', name: '玫瑰绯金女王小冠', desc: '玫瑰金细雕花公主发冠，中央闪烁树莓红宝石。', theme: 'sweetcool', starTier: 4, priceCoins: 195, primaryColor: '#F43F5E', secondaryColor: '#FDE68A', accentColor: '#FFFDF9', styleVariant: 'crown', blocksFullHood: true },
  { slug: 'sakura-lace-band', slot: 'headwear', name: '樱花珍珠蕾丝发箍', desc: '双层樱粉奶油荷叶边发箍，精致点缀圆润小珍珠。', theme: 'cream', starTier: 3, priceCoins: 58, primaryColor: '#F9A8D4', secondaryColor: '#FFFDF9', accentColor: '#DB2777', styleVariant: 'lace_band', blocksFullHood: true },
  { slug: 'mint-lace-band', slot: 'headwear', name: '海盐薄荷蝶结发箍', desc: '清爽薄荷绿绸缎褶皱发箍，百搭各种浅色连衣裙。', theme: 'cream', starTier: 3, priceCoins: 52, primaryColor: '#2DD4BF', secondaryColor: '#F0FDFA', accentColor: '#FDE68A', styleVariant: 'lace_band', blocksFullHood: true },
  { slug: 'sky-lace-band', slot: 'headwear', name: '晴空云朵花边发箍', desc: '晴空淡蓝波点布艺发箍，轻巧甜美充满学院活力。', theme: 'common', starTier: 3, priceCoins: 48, primaryColor: '#60A5FA', secondaryColor: '#EFF6FF', accentColor: '#FDE68A', styleVariant: 'lace_band', blocksFullHood: true },
  { slug: 'berry-headphones', slot: 'headwear', name: '紫莓猫耳发光耳麦', desc: '午夜紫黑发光猫耳无线耳机，听英语听力专注度满格。', theme: 'sweetcool', starTier: 4, priceCoins: 185, primaryColor: '#4C1D95', secondaryColor: '#F472B6', accentColor: '#FDE68A', styleVariant: 'headphones', blocksFullHood: true },
  { slug: 'sakura-headphones', slot: 'headwear', name: '草莓奶盖头戴耳机', desc: '粉白马卡龙配色软耳罩耳机，久戴也软绵舒适。', theme: 'cream', starTier: 3, priceCoins: 76, primaryColor: '#F472B6', secondaryColor: '#FFFDF9', accentColor: '#FBCFE8', styleVariant: 'headphones', blocksFullHood: true },
  { slug: 'sky-headphones', slot: 'headwear', name: '晴空音律无线耳麦', desc: '冰蓝银白金属质感潮酷耳麦，音质清透动听。', theme: 'starry', starTier: 3, priceCoins: 82, primaryColor: '#38BDF8', secondaryColor: '#E0F2FE', accentColor: '#6366F1', styleVariant: 'headphones', blocksFullHood: true },
  { slug: 'taro-beret', slot: 'headwear', name: '香芋星徽画家贝雷帽', desc: '软糯香芋紫呢绒贝雷帽，斜戴尽显文艺甜酷气质。', theme: 'sweetcool', starTier: 3, priceCoins: 64, primaryColor: '#C084FC', secondaryColor: '#4C1D95', accentColor: '#FDE68A', styleVariant: 'beret', blocksFullHood: true },
  { slug: 'cocoa-beret', slot: 'headwear', name: '焦糖曲奇绒毛贝雷帽', desc: '暖焦糖色英伦格纹贝雷帽，缀着一颗金铜小星扣。', theme: 'cream', starTier: 3, priceCoins: 55, primaryColor: '#D97706', secondaryColor: '#FEF3C7', accentColor: '#78350F', styleVariant: 'beret', blocksFullHood: true },
  { slug: 'crimson-beret', slot: 'headwear', name: '晚樱绯红缎带贝雷帽', desc: '树莓绯红丝绒贝雷帽，帽檐垂落精致珍珠链。', theme: 'sweetcool', starTier: 4, priceCoins: 148, primaryColor: '#E11D48', secondaryColor: '#FFE4E6', accentColor: '#FDE68A', styleVariant: 'beret', blocksFullHood: true },
  { slug: 'matcha-beret', slot: 'headwear', name: '抹茶四叶草贝雷帽', desc: '清新抹茶浅绿毛呢贝雷帽，别着幸运四叶草徽章。', theme: 'cream', starTier: 3, priceCoins: 50, primaryColor: '#34D399', secondaryColor: '#ECFDF5', accentColor: '#065F46', styleVariant: 'beret', blocksFullHood: true },
  { slug: 'nebula-goggles', slot: 'headwear', name: '星云紫晶探险护目镜', desc: '紫晶渐变双镜片蒸汽朋克风护目镜，探索科学星海标配。', theme: 'starry', starTier: 4, priceCoins: 155, primaryColor: '#7C3AED', secondaryColor: '#C4B5FD', accentColor: '#FDE68A', styleVariant: 'goggles' },
  { slug: 'mint-goggles', slot: 'headwear', name: '薄荷海风飞行护目镜', desc: '海盐薄荷蓝清透双镜飞行护目镜，元气满满。', theme: 'common', starTier: 3, priceCoins: 62, primaryColor: '#14B8A6', secondaryColor: '#CCFBF1', accentColor: '#F59E0B', styleVariant: 'goggles' },
  { slug: 'peach-devil-hood', slot: 'headwear', name: '蜜桃糖心恶魔兜帽', desc: '暖蜜桃橙粉撞色尖耳兜帽，俏皮软萌不失甜酷范。', theme: 'cream', starTier: 4, priceCoins: 205, primaryColor: '#FB923C', secondaryColor: '#FFF7ED', accentColor: '#F472B6', styleVariant: 'devil_hood', isFullHood: true },
  { slug: 'silver-witch-hat', slot: 'headwear', name: '月华星河大魔导帽', desc: '银月蓝白流光尖顶魔法帽，帽尖挂着迷你星尘挂坠。', theme: 'starry', starTier: 5, priceCoins: 540, primaryColor: '#3B82F6', secondaryColor: '#E0F2FE', accentColor: '#FDE68A', styleVariant: 'witch_hat', blocksFullHood: true },
  { slug: 'imperial-halo-crown', slot: 'headwear', name: '穹顶紫金至臻皇冠', desc: '紫晶与流金双环交错的殿堂级皇冠，5 星顶配收藏头饰。', theme: 'starry', starTier: 5, priceCoins: 580, primaryColor: '#F59E0B', secondaryColor: '#7C3AED', accentColor: '#FEF08A', styleVariant: 'crown', blocksFullHood: true },
];

// ============================================================================
// 14. cat-hair: 前发刘海与后发造型 (7 legacy + 23 new = 30: 11 hair_front + 12 hair_back)
// ============================================================================
const HAIR_NEW: readonly WardrobeBlueprint[] = [
  // 11 hair_front
  { slug: 'sakura-bangs', slot: 'hair_front', name: '樱粉糖霜齐刘海', desc: '樱花粉挑染奶油高光的软萌碎齐刘海，减龄又显白。', theme: 'cream', starTier: 3, priceCoins: 58, primaryColor: '#F472B6', secondaryColor: '#FBCFE8', accentColor: '#FFFDF9', styleVariant: 'sweet_bangs' },
  { slug: 'mint-air-bangs', slot: 'hair_front', name: '海盐薄荷空气刘海', desc: '清透薄荷绿渐变空气感微卷刘海，清爽灵动。', theme: 'cream', starTier: 3, priceCoins: 64, primaryColor: '#2DD4BF', secondaryColor: '#99F6E4', accentColor: '#FFFFFF', styleVariant: 'air_curls' },
  { slug: 'aurora-hime', slot: 'hair_front', name: '极光冰蓝公主切刘海', desc: '冰蓝渐入星夜靛的干练公主切刘海，自带星光高光。', theme: 'starry', starTier: 4, priceCoins: 165, primaryColor: '#38BDF8', secondaryColor: '#1E3A8A', accentColor: '#E0F2FE', styleVariant: 'hime_cut' },
  { slug: 'peach-side-swept', slot: 'hair_front', name: '蜜桃蜂蜜斜分刘海', desc: '暖蜜桃橙金微卷斜分刘海，温柔修饰脸颊线条。', theme: 'cream', starTier: 3, priceCoins: 52, primaryColor: '#FB923C', secondaryColor: '#FED7AA', accentColor: '#FFFBEB', styleVariant: 'side_swept' },
  { slug: 'berry-braid-bangs', slot: 'hair_front', name: '黑莓星编发刘海', desc: '午夜黑莓发色侧编细巧麻花刘海，别着樱粉小星卡。', theme: 'sweetcool', starTier: 4, priceCoins: 185, primaryColor: '#2E1065', secondaryColor: '#A855F7', accentColor: '#F472B6', styleVariant: 'braid_bangs' },
  { slug: 'silver-air-bangs', slot: 'hair_front', name: '月华银白羽感刘海', desc: '银月霜白泛淡紫柔光的轻盈羽感刘海，仙气飘飘。', theme: 'starry', starTier: 5, priceCoins: 360, primaryColor: '#E2E8F0', secondaryColor: '#94A3B8', accentColor: '#C084FC', styleVariant: 'air_curls' },
  { slug: 'cocoa-sweet-bangs', slot: 'hair_front', name: '焦糖可可元气刘海', desc: '经典焦糖可可棕自然碎刘海，温柔百搭各种风格。', theme: 'common', starTier: 3, priceCoins: 46, primaryColor: '#92400E', secondaryColor: '#D97706', accentColor: '#FEF3C7', styleVariant: 'sweet_bangs' },
  { slug: 'rose-hime', slot: 'hair_front', name: '玫瑰绯红姬发刘海', desc: '玫瑰绯粉渐变紫红的华丽姬发式刘海，气场拉满。', theme: 'sweetcool', starTier: 4, priceCoins: 195, primaryColor: '#E11D48', secondaryColor: '#FDA4AF', accentColor: '#FDE68A', styleVariant: 'hime_cut' },
  { slug: 'lavender-side-swept', slot: 'hair_front', name: '薰衣草云雾斜刘海', desc: '柔雾香芋紫偏分长鬓角刘海，散发浪漫学院氛围。', theme: 'sweetcool', starTier: 3, priceCoins: 76, primaryColor: '#A855F7', secondaryColor: '#DDD6FE', accentColor: '#F9A8D4', styleVariant: 'side_swept' },
  { slug: 'gold-braid-bangs', slot: 'hair_front', name: '流金星语编织刘海', desc: '蜂蜜流金色细麻花编发刘海，点缀发光小星珠。', theme: 'cream', starTier: 4, priceCoins: 172, primaryColor: '#F59E0B', secondaryColor: '#FDE68A', accentColor: '#FFFBEB', styleVariant: 'braid_bangs' },
  { slug: 'nebula-galaxy-bangs', slot: 'hair_front', name: '星河幻彩流光刘海', desc: '深紫与极光青双色挑染星尘刘海，5 星稀有发型前发。', theme: 'starry', starTier: 5, priceCoins: 440, primaryColor: '#4C1D95', secondaryColor: '#38BDF8', accentColor: '#FDE68A', styleVariant: 'hime_cut' },
  // 12 hair_back
  { slug: 'sakura-twintails', slot: 'hair_back', name: '樱雪双马尾卷发', desc: '粉嫩樱花大波浪双马尾，发尾卷度蓬松灵动。', theme: 'cream', starTier: 4, priceCoins: 178, primaryColor: '#F472B6', secondaryColor: '#FBCFE8', accentColor: '#FFFDF9', styleVariant: 'twintails' },
  { slug: 'aurora-long-waves', slot: 'hair_back', name: '极光冰蓝长波浪', desc: '如冰川瀑布般柔顺的冰蓝渐变长卷发，自带清冷仙气。', theme: 'starry', starTier: 5, priceCoins: 420, primaryColor: '#38BDF8', secondaryColor: '#6366F1', accentColor: '#E0F2FE', styleVariant: 'long_waves' },
  { slug: 'mint-ponytail', slot: 'hair_back', name: '薄荷元气高马尾', desc: '利落跳跃的薄荷青绿高扎马尾，洋溢运动少女活力。', theme: 'cream', starTier: 3, priceCoins: 68, primaryColor: '#2DD4BF', secondaryColor: '#0D9488', accentColor: '#FEF3C7', styleVariant: 'high_ponytail' },
  { slug: 'peach-buns', slot: 'hair_back', name: '蜜桃双丸子团子头', desc: '圆滚滚的蜜桃杏奶双丸子头，系着软萌蝴蝶结发带。', theme: 'cream', starTier: 3, priceCoins: 74, primaryColor: '#FB923C', secondaryColor: '#FDBA74', accentColor: '#F472B6', styleVariant: 'odango_buns' },
  { slug: 'berry-buns', slot: 'hair_back', name: '黑莓紫晶双团子头', desc: '午夜黑莓配紫晶丝带的双丸子发型，俏皮又甜酷。', theme: 'sweetcool', starTier: 4, priceCoins: 162, primaryColor: '#1E1B2E', secondaryColor: '#A855F7', accentColor: '#F472B6', styleVariant: 'odango_buns' },
  { slug: 'silver-twintails', slot: 'hair_back', name: '银月星河超长双马尾', desc: '银月霜白渐入香芋紫的梦幻及腰双马尾，5 星人气款。', theme: 'starry', starTier: 5, priceCoins: 480, primaryColor: '#E2E8F0', secondaryColor: '#A855F7', accentColor: '#FDE68A', styleVariant: 'twintails' },
  { slug: 'cocoa-short-bob', slot: 'hair_back', name: '焦糖布丁内扣短发', desc: '蓬松饱满的焦糖可可内扣短发，温柔日常又乖巧。', theme: 'common', starTier: 3, priceCoins: 50, primaryColor: '#92400E', secondaryColor: '#B45309', accentColor: '#FDE68A', styleVariant: 'short_bob' },
  { slug: 'rose-braids', slot: 'hair_back', name: '玫瑰金丝双麻花辫', desc: '树莓玫瑰色精致双麻花长辫，编入闪耀星光金缎带。', theme: 'sweetcool', starTier: 4, priceCoins: 215, primaryColor: '#E11D48', secondaryColor: '#FB7185', accentColor: '#FDE68A', styleVariant: 'starry_braids' },
  { slug: 'taro-ponytail', slot: 'hair_back', name: '香芋蝴蝶结高马尾', desc: '香芋软紫高扎大马尾，搭配立体星糖蝴蝶结发圈。', theme: 'sweetcool', starTier: 3, priceCoins: 86, primaryColor: '#A855F7', secondaryColor: '#DDD6FE', accentColor: '#F472B6', styleVariant: 'high_ponytail' },
  { slug: 'honey-braids', slot: 'hair_back', name: '蜂蜜向阳田园双辫', desc: '蜂蜜暖金色蓬松麻花双辫，发尾扎着雏菊小花结。', theme: 'cream', starTier: 3, priceCoins: 82, primaryColor: '#F59E0B', secondaryColor: '#FEF08A', accentColor: '#FFFDF9', styleVariant: 'starry_braids' },
  { slug: 'midnight-long-waves', slot: 'hair_back', name: '暗夜莓果鎏金长发', desc: '午夜黑莓丝绸般大波浪长发，发尾挑染樱花粉光晕。', theme: 'sweetcool', starTier: 4, priceCoins: 225, primaryColor: '#1E1B2E', secondaryColor: '#6D28D9', accentColor: '#F472B6', styleVariant: 'long_waves' },
  { slug: 'celestial-galaxy-waves', slot: 'hair_back', name: '星穹银河梦幻长卷发', desc: '揉入星云紫、极光蓝与细碎星尘高光的 5 星传说级长发。', theme: 'starry', starTier: 5, priceCoins: 560, primaryColor: '#312E81', secondaryColor: '#C084FC', accentColor: '#FDE68A', styleVariant: 'long_waves' },
];

// ============================================================================
// 15. cat-eyewear: 眼镜与甜酷面饰 (4 legacy + 26 new = 30)
// ============================================================================
const EYEWEAR_NEW: readonly WardrobeBlueprint[] = [
  { slug: 'taro-heart-shades', slot: 'eyewear', name: '香芋紫晶心形墨镜', desc: '半透明香芋紫心形太阳镜，甜酷街拍氛围感十足。', theme: 'sweetcool', starTier: 3, priceCoins: 68, primaryColor: '#A855F7', secondaryColor: '#E9D5FF', accentColor: '#FDE68A', styleVariant: 'heart_shades' },
  { slug: 'mint-heart-shades', slot: 'eyewear', name: '薄荷冰沙心形墨镜', desc: '冰透薄荷绿渐变心形墨镜，夏日清爽感满分。', theme: 'cream', starTier: 3, priceCoins: 62, primaryColor: '#2DD4BF', secondaryColor: '#CCFBF1', accentColor: '#FFFDF9', styleVariant: 'heart_shades' },
  { slug: 'peach-heart-shades', slot: 'eyewear', name: '蜜桃果冻心形墨镜', desc: '蜜桃橘粉果冻镜片心形墨镜，俏皮可爱又亮眼。', theme: 'cream', starTier: 3, priceCoins: 58, primaryColor: '#FB923C', secondaryColor: '#FED7AA', accentColor: '#FFF7ED', styleVariant: 'heart_shades' },
  { slug: 'midnight-heart-shades', slot: 'eyewear', name: '午夜黑莓炫酷墨镜', desc: '暗黑紫框配玫红渐层心形镜片，酷感直接拉满。', theme: 'sweetcool', starTier: 4, priceCoins: 165, primaryColor: '#1E1B2E', secondaryColor: '#EC4899', accentColor: '#FDE68A', styleVariant: 'heart_shades' },
  { slug: 'aurora-heart-shades', slot: 'eyewear', name: '极光星钻心形墨镜', desc: '冰蓝晶钻镶边心形墨镜，折射璀璨星芒高光。', theme: 'starry', starTier: 5, priceCoins: 360, primaryColor: '#38BDF8', secondaryColor: '#BAE6FD', accentColor: '#FFFFFF', styleVariant: 'heart_shades' },
  { slug: 'silver-round-glasses', slot: 'eyewear', name: '银丝星光圆框眼镜', desc: '极细银月金属圆框平光镜，自带学霸书卷气质。', theme: 'common', starTier: 3, priceCoins: 52, primaryColor: '#94A3B8', secondaryColor: '#E0F2FE', accentColor: '#FFFFFF', styleVariant: 'round_glasses' },
  { slug: 'sakura-round-glasses', slot: 'eyewear', name: '樱粉细框学院眼镜', desc: '温柔玫瑰粉细圆框眼镜，戴上立刻元气满满。', theme: 'cream', starTier: 3, priceCoins: 56, primaryColor: '#F472B6', secondaryColor: '#FDF2F8', accentColor: '#FDE68A', styleVariant: 'round_glasses' },
  { slug: 'cocoa-round-glasses', slot: 'eyewear', name: '焦糖玳瑁书院眼镜', desc: '经典复古焦糖圆框眼镜，文艺知性超百搭。', theme: 'common', starTier: 3, priceCoins: 48, primaryColor: '#B45309', secondaryColor: '#FEF3C7', accentColor: '#F59E0B', styleVariant: 'round_glasses' },
  { slug: 'berry-cat-glasses', slot: 'eyewear', name: '紫莓尖翘猫眼眼镜', desc: '甜酷微翘猫眼框眼镜，镜角点缀两颗迷你星钻。', theme: 'sweetcool', starTier: 4, priceCoins: 155, primaryColor: '#4C1D95', secondaryColor: '#F472B6', accentColor: '#FDE68A', styleVariant: 'cat_glasses' },
  { slug: 'sakura-cat-glasses', slot: 'eyewear', name: '樱雪糖心猫眼眼镜', desc: '奶油粉白撞色俏皮猫眼眼镜，时尚灵动。', theme: 'cream', starTier: 3, priceCoins: 76, primaryColor: '#EC4899', secondaryColor: '#FCE7F3', accentColor: '#FFFDF9', styleVariant: 'cat_glasses' },
  { slug: 'mint-cat-glasses', slot: 'eyewear', name: '海盐薄荷猫眼眼镜', desc: '清爽薄荷绿细边猫眼眼镜，戴上眼神更显机灵。', theme: 'cream', starTier: 3, priceCoins: 72, primaryColor: '#14B8A6', secondaryColor: '#CCFBF1', accentColor: '#FEF08A', styleVariant: 'cat_glasses' },
  { slug: 'gold-cat-glasses', slot: 'eyewear', name: '流金星辉猫眼眼镜', desc: '流金雕花猫眼眼镜，镜角垂落细巧星星小流苏。', theme: 'starry', starTier: 4, priceCoins: 190, primaryColor: '#D97706', secondaryColor: '#FEF08A', accentColor: '#A855F7', styleVariant: 'cat_glasses' },
  { slug: 'mint-bandage', slot: 'eyewear', name: '薄荷四叶草创可贴', desc: '贴在脸颊上的清凉薄荷绿四叶草小创可贴，元气十足。', theme: 'cream', starTier: 3, priceCoins: 45, primaryColor: '#5EEAD4', secondaryColor: '#FFFFFF', accentColor: '#0F766E', styleVariant: 'star_bandage' },
  { slug: 'taro-bandage', slot: 'eyewear', name: '香芋爱心小创可贴', desc: '香芋软紫底色印着迷你紫晶爱心的俏皮面贴。', theme: 'sweetcool', starTier: 3, priceCoins: 48, primaryColor: '#C084FC', secondaryColor: '#FAF5FF', accentColor: '#F472B6', styleVariant: 'star_bandage' },
  { slug: 'peach-bandage', slot: 'eyewear', name: '蜜桃小熊创可贴', desc: '暖蜜桃色波点小熊创可贴，软萌治愈感满分。', theme: 'cream', starTier: 3, priceCoins: 46, primaryColor: '#FDBA74', secondaryColor: '#FFF7ED', accentColor: '#EA580C', styleVariant: 'star_bandage' },
  { slug: 'berry-bandage', slot: 'eyewear', name: '黑莓小恶魔面贴', desc: '黑莓紫暗调创可贴缀着樱粉弯月小贴纸，甜酷减龄。', theme: 'sweetcool', starTier: 3, priceCoins: 54, primaryColor: '#312E81', secondaryColor: '#F472B6', accentColor: '#FDE68A', styleVariant: 'star_bandage' },
  { slug: 'sakura-blush-gems', slot: 'eyewear', name: '樱花眼下星钻面饰', desc: '贴于双颊高光处的粉白小珍珠与迷你星芒钻贴。', theme: 'cream', starTier: 4, priceCoins: 142, primaryColor: '#F472B6', secondaryColor: '#FFFDF9', accentColor: '#FDE68A', styleVariant: 'blush_gems' },
  { slug: 'aurora-blush-gems', slot: 'eyewear', name: '极光冰泪水钻面饰', desc: '冰蓝晶莹星泪水钻贴面，在灯光下闪烁微光。', theme: 'starry', starTier: 4, priceCoins: 175, primaryColor: '#38BDF8', secondaryColor: '#E0F2FE', accentColor: '#FFFFFF', styleVariant: 'blush_gems' },
  { slug: 'amethyst-blush-gems', slot: 'eyewear', name: '紫晶星尘微光面饰', desc: '紫晶碎钻与弯月亮片错落点缀双颊，舞台感十足。', theme: 'sweetcool', starTier: 4, priceCoins: 188, primaryColor: '#A855F7', secondaryColor: '#F9A8D4', accentColor: '#FDE68A', styleVariant: 'blush_gems' },
  { slug: 'gold-blush-gems', slot: 'eyewear', name: '流金星芒精灵面饰', desc: '细闪流金小星星与珍珠露珠组合的精灵面妆贴。', theme: 'starry', starTier: 5, priceCoins: 340, primaryColor: '#F59E0B', secondaryColor: '#FEF08A', accentColor: '#FFFDF9', styleVariant: 'blush_gems' },
  { slug: 'sakura-monocle', slot: 'eyewear', name: '樱粉蝶结星链单片镜', desc: '樱粉金边浪漫单片镜，垂坠精致蝴蝶结珍珠链。', theme: 'sweetcool', starTier: 4, priceCoins: 205, primaryColor: '#EC4899', secondaryColor: '#FBCFE8', accentColor: '#FDE68A', styleVariant: 'moon_monocle' },
  { slug: 'aurora-monocle', slot: 'eyewear', name: '极光冰晶天文单片镜', desc: '冰蓝水晶镜片配银星链条的奇幻侦探单片镜。', theme: 'starry', starTier: 5, priceCoins: 420, primaryColor: '#38BDF8', secondaryColor: '#BAE6FD', accentColor: '#6366F1', styleVariant: 'moon_monocle' },
  { slug: 'rose-monocle', slot: 'eyewear', name: '玫瑰绯钻复古单片镜', desc: '玫瑰绯红宝石镶边古董单片镜，优雅高贵。', theme: 'sweetcool', starTier: 4, priceCoins: 220, primaryColor: '#E11D48', secondaryColor: '#FFE4E6', accentColor: '#FDE68A', styleVariant: 'moon_monocle' },
  { slug: 'emerald-monocle', slot: 'eyewear', name: '翡翠森林博物单片镜', desc: '翡翠绿水晶镜片配四叶草金链，探索自然奥秘利器。', theme: 'cream', starTier: 4, priceCoins: 168, primaryColor: '#10B981', secondaryColor: '#D1FAE5', accentColor: '#F59E0B', styleVariant: 'moon_monocle' },
  { slug: 'midnight-monocle', slot: 'eyewear', name: '午夜星穹大侦探单片镜', desc: '黑莓紫金雕花单片镜，透出睿智星光，5 星人气面饰。', theme: 'starry', starTier: 5, priceCoins: 480, primaryColor: '#3B0764', secondaryColor: '#C084FC', accentColor: '#FDE68A', styleVariant: 'moon_monocle' },
  { slug: 'celestial-prism-glasses', slot: 'eyewear', name: '星穹七彩棱镜圣光镜', desc: '镶嵌紫金双星环的 5 星顶配梦幻眼镜，洞悉每道压轴题。', theme: 'starry', starTier: 5, priceCoins: 550, primaryColor: '#7C3AED', secondaryColor: '#38BDF8', accentColor: '#FDE68A', styleVariant: 'cat_glasses' },
];

// ============================================================================
// 16. cat-neck: 领结项链与颈饰 (3 legacy + 27 new = 30)
// ============================================================================
const NECK_NEW: readonly WardrobeBlueprint[] = [
  { slug: 'sakura-choker', slot: 'neck', name: '樱粉蕾丝珍珠颈环', desc: '双层樱粉蕾丝花边颈环，正中垂挂透亮小珍珠爱心。', theme: 'sweetcool', starTier: 3, priceCoins: 56, primaryColor: '#F472B6', secondaryColor: '#FFFDF9', accentColor: '#FDE68A', styleVariant: 'lace_choker' },
  { slug: 'taro-choker', slot: 'neck', name: '香芋星月丝绒颈环', desc: '香芋紫丝绒细颈带配星光金弯月坠饰，温柔甜酷。', theme: 'sweetcool', starTier: 3, priceCoins: 62, primaryColor: '#A855F7', secondaryColor: '#E9D5FF', accentColor: '#FDE68A', styleVariant: 'lace_choker' },
  { slug: 'crimson-choker', slot: 'neck', name: '玫瑰绯钻哥特颈环', desc: '黑莓蕾丝配树莓红宝石吊坠的华丽甜酷颈环。', theme: 'sweetcool', starTier: 4, priceCoins: 165, primaryColor: '#1E1B2E', secondaryColor: '#E11D48', accentColor: '#FDE68A', styleVariant: 'lace_choker' },
  { slug: 'aurora-choker', slot: 'neck', name: '极光水晶星辰颈环', desc: '冰蓝星纱蕾丝颈环，坠着一颗晶莹剔透的四芒星。', theme: 'starry', starTier: 4, priceCoins: 185, primaryColor: '#38BDF8', secondaryColor: '#E0F2FE', accentColor: '#FFFFFF', styleVariant: 'lace_choker' },
  { slug: 'mint-bow', slot: 'neck', name: '薄荷海盐双层领结', desc: '清爽薄荷绿与奶白拼接的学院风双层缎带蝴蝶结。', theme: 'cream', starTier: 3, priceCoins: 48, primaryColor: '#2DD4BF', secondaryColor: '#FFFDF9', accentColor: '#0F766E', styleVariant: 'ribbon_bow' },
  { slug: 'sky-bow', slot: 'neck', name: '晴空水手绸缎领结', desc: '晴空蓝白双金线水手领结，元气百搭所有学院裙。', theme: 'starry', starTier: 3, priceCoins: 52, primaryColor: '#3B82F6', secondaryColor: '#EFF6FF', accentColor: '#FDE68A', styleVariant: 'ribbon_bow' },
  { slug: 'berry-bow', slot: 'neck', name: '紫莓丝绒大蝴蝶结', desc: '午夜黑莓渐入香芋紫的大号甜酷丝绒领结，坠着粉心扣。', theme: 'sweetcool', starTier: 4, priceCoins: 145, primaryColor: '#2E1065', secondaryColor: '#C084FC', accentColor: '#F472B6', styleVariant: 'ribbon_bow' },
  { slug: 'rose-bow', slot: 'neck', name: '玫瑰金丝公主领结', desc: '玫瑰绯粉绸缎叠层蝴蝶结，系带末端绣着金星。', theme: 'sweetcool', starTier: 4, priceCoins: 158, primaryColor: '#F43F5E', secondaryColor: '#FFE4E6', accentColor: '#FDE68A', styleVariant: 'ribbon_bow' },
  { slug: 'honey-bow', slot: 'neck', name: '蜂蜜格纹奶油领结', desc: '暖金蜂蜜苏格兰格纹领结，复古可爱又提气色。', theme: 'cream', starTier: 3, priceCoins: 54, primaryColor: '#F59E0B', secondaryColor: '#FEF3C7', accentColor: '#92400E', styleVariant: 'ribbon_bow' },
  { slug: 'matcha-bow', slot: 'neck', name: '抹茶奶霜小蝴蝶结', desc: '淡雅抹茶青绸带蝴蝶结，缀着奶油白迷你珍珠扣。', theme: 'cream', starTier: 3, priceCoins: 46, primaryColor: '#34D399', secondaryColor: '#ECFDF5', accentColor: '#FFFDF9', styleVariant: 'ribbon_bow' },
  { slug: 'sakura-scarf', slot: 'neck', name: '樱粉云朵毛绒围巾', desc: '软绵绵的樱花粉针织小围巾，尾端挂着两颗白毛球。', theme: 'cream', starTier: 3, priceCoins: 64, primaryColor: '#F9A8D4', secondaryColor: '#FFFDF9', accentColor: '#EC4899', styleVariant: 'cozy_scarf' },
  { slug: 'taro-scarf', slot: 'neck', name: '香芋格纹学院围巾', desc: '香芋淡紫格子软绒围巾，像冬日魔法学院的暖心校服配饰。', theme: 'sweetcool', starTier: 3, priceCoins: 68, primaryColor: '#A855F7', secondaryColor: '#F3E8FF', accentColor: '#FDE68A', styleVariant: 'cozy_scarf' },
  { slug: 'mint-scarf', slot: 'neck', name: '薄荷条纹针织领巾', desc: '薄荷绿奶白条纹轻薄小领巾，清甜元气超耐看。', theme: 'cream', starTier: 3, priceCoins: 55, primaryColor: '#5EEAD4', secondaryColor: '#F0FDFA', accentColor: '#0D9488', styleVariant: 'cozy_scarf' },
  { slug: 'midnight-scarf', slot: 'neck', name: '星夜蓝金魔法围巾', desc: '深蓝星空绒布围巾绣着流金星轨，学院派学霸最爱。', theme: 'starry', starTier: 4, priceCoins: 172, primaryColor: '#1E3A8A', secondaryColor: '#6366F1', accentColor: '#FDE68A', styleVariant: 'cozy_scarf' },
  { slug: 'cocoa-scarf', slot: 'neck', name: '焦糖曲奇厚绒围巾', desc: '暖焦糖与奶杏双色格子围巾，软糯暖和治愈感满格。', theme: 'cream', starTier: 3, priceCoins: 60, primaryColor: '#D97706', secondaryColor: '#FEF3C7', accentColor: '#78350F', styleVariant: 'cozy_scarf' },
  { slug: 'pearl-sakura', slot: 'neck', name: '樱雪双层珍珠项链', desc: '光泽温润的粉白双层小珍珠链，搭配一颗迷你樱花吊坠。', theme: 'cream', starTier: 4, priceCoins: 168, primaryColor: '#FFFDF9', secondaryColor: '#FBCFE8', accentColor: '#EC4899', styleVariant: 'pearl_necklace' },
  { slug: 'pearl-aurora', slot: 'neck', name: '极光星海珍珠项圈', desc: '冰蓝人鱼珠与月光银星串联的梦幻项链，晶莹透亮。', theme: 'starry', starTier: 5, priceCoins: 360, primaryColor: '#BAE6FD', secondaryColor: '#38BDF8', accentColor: '#FFFFFF', styleVariant: 'pearl_necklace' },
  { slug: 'pearl-amethyst', slot: 'neck', name: '紫晶皇家珍珠项链', desc: '奶白圆珠与透亮紫晶菱钻交替排列的奢华公主项饰。', theme: 'starry', starTier: 5, priceCoins: 420, primaryColor: '#E9D5FF', secondaryColor: '#7C3AED', accentColor: '#FDE68A', styleVariant: 'pearl_necklace' },
  { slug: 'pearl-gold', slot: 'neck', name: '流金星语珍珠项链', desc: '星光金链扣着圆润奶油珍珠与弯月挂坠，优雅大方。', theme: 'cream', starTier: 4, priceCoins: 195, primaryColor: '#FDE68A', secondaryColor: '#FFFDF9', accentColor: '#D97706', styleVariant: 'pearl_necklace' },
  { slug: 'bell-cat-pink', slot: 'neck', name: '草莓猫铃铛丝带项圈', desc: '嫩粉绸缎项圈正中挂着一颗清脆叮当的金色小猫铃铛。', theme: 'sweetcool', starTier: 3, priceCoins: 72, primaryColor: '#F472B6', secondaryColor: '#FDE68A', accentColor: '#FFFDF9', styleVariant: 'bell_collar' },
  { slug: 'bell-cat-berry', slot: 'neck', name: '黑莓小恶魔铃铛项圈', desc: '午夜黑莓丝带缀着紫晶星铃，甜酷少女与猫团子皆宜。', theme: 'sweetcool', starTier: 4, priceCoins: 152, primaryColor: '#1E1B2E', secondaryColor: '#C084FC', accentColor: '#FDE68A', styleVariant: 'bell_collar' },
  { slug: 'bell-cat-mint', slot: 'neck', name: '薄荷糖果小铃项圈', desc: '薄荷绿荷叶边项圈配清脆小银铃，走起路来叮当响。', theme: 'cream', starTier: 3, priceCoins: 58, primaryColor: '#2DD4BF', secondaryColor: '#E2E8F0', accentColor: '#FFFDF9', styleVariant: 'bell_collar' },
  { slug: 'bell-cat-peach', slot: 'neck', name: '蜜桃蝴蝶小铃项圈', desc: '蜜桃暖橘丝带与金色铃铛的软萌组合，活力满满。', theme: 'cream', starTier: 3, priceCoins: 60, primaryColor: '#FB923C', secondaryColor: '#FEF08A', accentColor: '#FFF7ED', styleVariant: 'bell_collar' },
  { slug: 'silver-choker', slot: 'neck', name: '银月霜花蕾丝颈环', desc: '银蓝霜花刺绣细颈环，镶着一颗弯月蓝晶吊坠。', theme: 'starry', starTier: 4, priceCoins: 205, primaryColor: '#60A5FA', secondaryColor: '#EFF6FF', accentColor: '#FDE68A', styleVariant: 'lace_choker' },
  { slug: 'lavender-pearl', slot: 'neck', name: '薰衣草星露珍珠链', desc: '淡紫琉璃珠与奶白珍珠交织的温柔公主项链。', theme: 'sweetcool', starTier: 4, priceCoins: 178, primaryColor: '#C084FC', secondaryColor: '#FFFDF9', accentColor: '#F472B6', styleVariant: 'pearl_necklace' },
  { slug: 'crimson-star-bow', slot: 'neck', name: '晚樱绯光星钻领结', desc: '晚樱绯红天鹅绒大领结，中央嵌着星光金翼徽章。', theme: 'sweetcool', starTier: 5, priceCoins: 460, primaryColor: '#BE123C', secondaryColor: '#FDA4AF', accentColor: '#FDE68A', styleVariant: 'ribbon_bow' },
  { slug: 'celestial-star-collar', slot: 'neck', name: '星穹圣辉紫金星领', desc: '流金星芒与紫晶宝石编织的 5 星顶配殿堂级颈饰。', theme: 'starry', starTier: 5, priceCoins: 540, primaryColor: '#7C3AED', secondaryColor: '#FDE68A', accentColor: '#F472B6', styleVariant: 'pearl_necklace' },
];

// ============================================================================
// 17. cat-dress: 童话与甜酷连衣裙 (3 legacy + 27 new = 30)
// ============================================================================
const DRESS_NEW: readonly WardrobeBlueprint[] = [
  { slug: 'sakura-princess', slot: 'dress', name: '樱雪蕾丝蛋糕公主裙', desc: '三层樱花粉奶油荷叶纱裙，腰间系着立体绸缎蝴蝶结。', theme: 'cream', starTier: 5, priceCoins: 380, primaryColor: '#F472B6', secondaryColor: '#FFFDF9', accentColor: '#FDE68A', styleVariant: 'princess_lace', conflictsWith: ['top', 'bottom'] },
  { slug: 'taro-lolita', slot: 'dress', name: '香芋星糖洛丽塔裙', desc: '香芋软紫高腰蓬蓬裙，胸前排满奶油珍珠扣与小星纹。', theme: 'sweetcool', starTier: 5, priceCoins: 410, primaryColor: '#A855F7', secondaryColor: '#FAF5FF', accentColor: '#F472B6', styleVariant: 'berry_lolita', conflictsWith: ['top', 'bottom'] },
  { slug: 'mint-sailor', slot: 'dress', name: '海盐薄荷学院水手裙', desc: '薄荷绿双白线清爽水手领连衣裙，裙摆轻盈百褶。', theme: 'cream', starTier: 3, priceCoins: 76, primaryColor: '#14B8A6', secondaryColor: '#F0FDFA', accentColor: '#FDE68A', styleVariant: 'sailor_dress', conflictsWith: ['top', 'bottom'] },
  { slug: 'peach-tulip', slot: 'dress', name: '蜜桃郁金香精灵裙', desc: '花瓣层叠剪裁的蜜桃奶油精灵裙，转身像绽放的花朵。', theme: 'cream', starTier: 4, priceCoins: 175, primaryColor: '#FB923C', secondaryColor: '#FFF7ED', accentColor: '#F472B6', styleVariant: 'fairy_tulip', conflictsWith: ['top', 'bottom'] },
  { slug: 'aurora-starlight-gown', slot: 'dress', name: '极光星河长纱礼服裙', desc: '冰蓝星纱层叠晕染极光微芒，5 星童话舞会主角礼服。', theme: 'starry', starTier: 5, priceCoins: 480, primaryColor: '#38BDF8', secondaryColor: '#1E3A8A', accentColor: '#FEF08A', styleVariant: 'starlight_gown', conflictsWith: ['top', 'bottom'] },
  { slug: 'midnight-lolita', slot: 'dress', name: '午夜黑莓蕾丝洋装', desc: '深邃黑莓与玫粉荷叶边交织的甜酷洋装，酷炫又精致。', theme: 'sweetcool', starTier: 5, priceCoins: 450, primaryColor: '#1E1B2E', secondaryColor: '#EC4899', accentColor: '#E9D5FF', styleVariant: 'berry_lolita', conflictsWith: ['top', 'bottom'] },
  { slug: 'caramel-puff', slot: 'dress', name: '焦糖布丁奶油茶会裙', desc: '焦糖奶黄格纹配蓬松白围裙，像童话烘焙屋小店长。', theme: 'cream', starTier: 3, priceCoins: 68, primaryColor: '#D97706', secondaryColor: '#FFFBEB', accentColor: '#78350F', styleVariant: 'cream_puff', conflictsWith: ['top', 'bottom'] },
  { slug: 'rose-princess', slot: 'dress', name: '玫瑰绯红丝绒公主裙', desc: '玫瑰绯红丝绒上身配多层奶油金边纱裙，复古华美。', theme: 'sweetcool', starTier: 4, priceCoins: 215, primaryColor: '#E11D48', secondaryColor: '#FFE4E6', accentColor: '#FDE68A', styleVariant: 'princess_lace', conflictsWith: ['top', 'bottom'] },
  { slug: 'clover-tulip', slot: 'dress', name: '青提森林四叶精灵裙', desc: '青提翡翠绿花瓣裙摆缀着幸运小花朵，森系满分。', theme: 'cream', starTier: 3, priceCoins: 82, primaryColor: '#34D399', secondaryColor: '#ECFDF5', accentColor: '#FDE68A', styleVariant: 'fairy_tulip', conflictsWith: ['top', 'bottom'] },
  { slug: 'silver-starlight-gown', slot: 'dress', name: '银月星尘梦境礼服', desc: '银月蓝白星纱礼服，裙摆撒满发光细星辰，高贵典雅。', theme: 'starry', starTier: 5, priceCoins: 510, primaryColor: '#60A5FA', secondaryColor: '#EFF6FF', accentColor: '#FDE68A', styleVariant: 'starlight_gown', conflictsWith: ['top', 'bottom'] },
  { slug: 'amethyst-princess', slot: 'dress', name: '紫晶琉璃梦幻公主裙', desc: '透亮紫晶纱裙配鎏金星环腰带，闪耀星光质感。', theme: 'starry', starTier: 4, priceCoins: 230, primaryColor: '#7C3AED', secondaryColor: '#EDE9FE', accentColor: '#FDE68A', styleVariant: 'princess_lace', conflictsWith: ['top', 'bottom'] },
  { slug: 'matcha-sailor', slot: 'dress', name: '抹茶书院清风连衣裙', desc: '淡雅抹茶青学院水手领裙装，清爽文艺又端庄。', theme: 'cream', starTier: 3, priceCoins: 64, primaryColor: '#10B981', secondaryColor: '#F0FDF4', accentColor: '#FEF3C7', styleVariant: 'sailor_dress', conflictsWith: ['top', 'bottom'] },
  { slug: 'blueberry-puff', slot: 'dress', name: '蓝莓酸奶蓬蓬蛋糕裙', desc: '蓝莓浅蓝与鲜奶白双色蛋糕蓬蓬裙，活泼减龄。', theme: 'starry', starTier: 3, priceCoins: 78, primaryColor: '#6366F1', secondaryColor: '#EEF2FF', accentColor: '#FBCFE8', styleVariant: 'cream_puff', conflictsWith: ['top', 'bottom'] },
  { slug: 'honey-tulip', slot: 'dress', name: '蜂蜜向日葵花瓣裙', desc: '暖金向阳花瓣连衣裙，穿上立刻点亮整个房间的阳光。', theme: 'cream', starTier: 3, priceCoins: 88, primaryColor: '#F59E0B', secondaryColor: '#FEF9C3', accentColor: '#FFFDF9', styleVariant: 'fairy_tulip', conflictsWith: ['top', 'bottom'] },
  { slug: 'crimson-lolita', slot: 'dress', name: '晚樱绯梦盛装洋装', desc: '晚樱绯红与午夜紫撞色洛丽塔长裙，精致度拉满。', theme: 'sweetcool', starTier: 4, priceCoins: 225, primaryColor: '#BE123C', secondaryColor: '#FDF2F8', accentColor: '#FDE68A', styleVariant: 'berry_lolita', conflictsWith: ['top', 'bottom'] },
  { slug: 'pink-sailor', slot: 'dress', name: '草莓甜心水手连衣裙', desc: '草莓奶粉色水手领配双条白蕾丝边，校园甜妹必入。', theme: 'cream', starTier: 3, priceCoins: 72, primaryColor: '#F472B6', secondaryColor: '#FFF1F2', accentColor: '#FFFDF9', styleVariant: 'sailor_dress', conflictsWith: ['top', 'bottom'] },
  { slug: 'taro-sailor', slot: 'dress', name: '香芋星夜水手连衣裙', desc: '香芋紫学院水手裙配樱粉弯月领结，温柔又俏皮。', theme: 'sweetcool', starTier: 3, priceCoins: 84, primaryColor: '#9333EA', secondaryColor: '#F5F3FF', accentColor: '#F9A8D4', styleVariant: 'sailor_dress', conflictsWith: ['top', 'bottom'] },
  { slug: 'mint-princess', slot: 'dress', name: '薄荷冰晶童话公主裙', desc: '薄荷浅绿多层薄纱公主裙，腰间缀着冰晶星星挂饰。', theme: 'cream', starTier: 4, priceCoins: 168, primaryColor: '#2DD4BF', secondaryColor: '#FFFFFF', accentColor: '#FDE68A', styleVariant: 'princess_lace', conflictsWith: ['top', 'bottom'] },
  { slug: 'peach-puff', slot: 'dress', name: '蜜桃舒芙蕾蛋糕裙', desc: '暖杏蜜桃层叠泡泡纱裙，软萌如法式甜品小精灵。', theme: 'cream', starTier: 3, priceCoins: 74, primaryColor: '#FDBA74', secondaryColor: '#FFFDF9', accentColor: '#F472B6', styleVariant: 'cream_puff', conflictsWith: ['top', 'bottom'] },
  { slug: 'sky-tulip', slot: 'dress', name: '晴空云朵花瓣精灵裙', desc: '晴空蓝白渐变花瓣精灵短裙，轻盈得仿佛乘风飞舞。', theme: 'starry', starTier: 4, priceCoins: 160, primaryColor: '#60A5FA', secondaryColor: '#EFF6FF', accentColor: '#FFFFFF', styleVariant: 'fairy_tulip', conflictsWith: ['top', 'bottom'] },
  { slug: 'rose-starlight-gown', slot: 'dress', name: '玫瑰云霞星光晚礼服', desc: '玫瑰粉霞渐变星尘长纱礼服，宛如童话盛典小公主。', theme: 'sweetcool', starTier: 4, priceCoins: 235, primaryColor: '#EC4899', secondaryColor: '#FDF2F8', accentColor: '#FDE68A', styleVariant: 'starlight_gown', conflictsWith: ['top', 'bottom'] },
  { slug: 'lavender-puff', slot: 'dress', name: '薰衣草花海蓬蓬裙', desc: '薰衣草紫雾蓬蓬裙，裙摆绣着一圈精致小花蕾丝。', theme: 'sweetcool', starTier: 3, priceCoins: 92, primaryColor: '#C084FC', secondaryColor: '#FAF5FF', accentColor: '#FFFDF9', styleVariant: 'cream_puff', conflictsWith: ['top', 'bottom'] },
  { slug: 'cocoa-lolita', slot: 'dress', name: '可可茶话会复古洋装', desc: '焦糖可可与奶油蕾丝碰撞的古典甜点师洋装。', theme: 'cream', starTier: 4, priceCoins: 185, primaryColor: '#92400E', secondaryColor: '#FEF3C7', accentColor: '#F472B6', styleVariant: 'berry_lolita', conflictsWith: ['top', 'bottom'] },
  { slug: 'mint-tulip', slot: 'dress', name: '薄荷晨露花仙连衣裙', desc: '薄荷嫩绿透明花瓣层叠裙，清新灵动如林间花仙。', theme: 'cream', starTier: 4, priceCoins: 155, primaryColor: '#34D399', secondaryColor: '#F0FDFA', accentColor: '#FDE68A', styleVariant: 'fairy_tulip', conflictsWith: ['top', 'bottom'] },
  { slug: 'midnight-starlight-gown', slot: 'dress', name: '黑莓银河星幕长裙', desc: '午夜深紫渐入银河星点的华贵长礼服，5 星甜酷天花板。', theme: 'starry', starTier: 5, priceCoins: 520, primaryColor: '#2E1065', secondaryColor: '#7C3AED', accentColor: '#FDE68A', styleVariant: 'starlight_gown', conflictsWith: ['top', 'bottom'] },
  { slug: 'gold-princess', slot: 'dress', name: '流金向阳皇室公主裙', desc: '星光香槟金与象牙白丝绸拼接的皇家庆典蓬蓬裙。', theme: 'cream', starTier: 5, priceCoins: 495, primaryColor: '#F59E0B', secondaryColor: '#FFFBEB', accentColor: '#F472B6', styleVariant: 'princess_lace', conflictsWith: ['top', 'bottom'] },
  { slug: 'celestial-empress-gown', slot: 'dress', name: '星穹圣辉至臻大礼服', desc: '紫金星轨与极光薄纱交辉的殿堂级 5 星终极收藏礼服裙。', theme: 'starry', starTier: 5, priceCoins: 580, primaryColor: '#6D28D9', secondaryColor: '#F472B6', accentColor: '#FEF08A', styleVariant: 'starlight_gown', conflictsWith: ['top', 'bottom'] },
];

// ============================================================================
// 18. cat-tops-bottoms: 上衣与百褶下装 (6 legacy + 24 new = 30: 12 top + 12 bottom)
// ============================================================================
const TOPS_BOTTOMS_NEW: readonly WardrobeBlueprint[] = [
  // 12 top
  { slug: 'sakura-puff-tee', slot: 'top', name: '樱粉甜心泡泡袖短袖', desc: '樱花粉软绵泡泡袖T恤，胸口印着闪亮小星星爱心。', theme: 'cream', starTier: 3, priceCoins: 48, primaryColor: '#F472B6', secondaryColor: '#FFFDF9', accentColor: '#FDE68A', styleVariant: 'puff_tee', conflictsWith: ['dress'] },
  { slug: 'mint-sailor-blouse', slot: 'top', name: '海盐薄荷水手衬衫', desc: '薄荷绿奶白拼色水手领短衬衫，清凉干练超好搭。', theme: 'cream', starTier: 3, priceCoins: 58, primaryColor: '#2DD4BF', secondaryColor: '#FFFFFF', accentColor: '#0F766E', styleVariant: 'sailor_blouse', conflictsWith: ['dress'] },
  { slug: 'taro-hoodie', slot: 'top', name: '香芋星糖宽松卫衣', desc: '软糯香芋紫连帽休闲卫衣，胸前绣着弯月星徽。', theme: 'sweetcool', starTier: 3, priceCoins: 68, primaryColor: '#A855F7', secondaryColor: '#F3E8FF', accentColor: '#FDE68A', styleVariant: 'nebula_hoodie', conflictsWith: ['dress'] },
  { slug: 'peach-cardigan', slot: 'top', name: '蜜桃奶油针织开衫', desc: '暖杏蜜桃色麻花针织开衫，配奶油蕾丝小翻领。', theme: 'cream', starTier: 3, priceCoins: 62, primaryColor: '#FDBA74', secondaryColor: '#FFF7ED', accentColor: '#EC4899', styleVariant: 'knit_cardigan', conflictsWith: ['dress'] },
  { slug: 'berry-capelet', slot: 'top', name: '黑莓紫晶披肩小上衣', desc: '午夜黑莓短上衣配荷叶边小斗篷披肩，甜酷氛围拉满。', theme: 'sweetcool', starTier: 4, priceCoins: 175, primaryColor: '#1E1B2E', secondaryColor: '#A855F7', accentColor: '#F472B6', styleVariant: 'capelet_top', conflictsWith: ['dress'] },
  { slug: 'aurora-hoodie', slot: 'top', name: '极光冰蓝星云卫衣', desc: '冰蓝渐入靛紫的潮酷卫衣，印着发光极光星座图。', theme: 'starry', starTier: 4, priceCoins: 165, primaryColor: '#38BDF8', secondaryColor: '#4F46E5', accentColor: '#FEF08A', styleVariant: 'nebula_hoodie', conflictsWith: ['dress'] },
  { slug: 'rose-capelet', slot: 'top', name: '玫瑰珍珠斗篷衬衫', desc: '玫瑰绯粉公主袖衬衫配奶白荷叶小披肩，优雅甜美。', theme: 'sweetcool', starTier: 4, priceCoins: 190, primaryColor: '#EC4899', secondaryColor: '#FFFDF9', accentColor: '#FDE68A', styleVariant: 'capelet_top', conflictsWith: ['dress'] },
  { slug: 'cocoa-cardigan', slot: 'top', name: '焦糖学院针织马甲衫', desc: '复古焦糖色针织开衫内搭白衬衫，英伦书院感满满。', theme: 'common', starTier: 3, priceCoins: 64, primaryColor: '#B45309', secondaryColor: '#FFFBEB', accentColor: '#F59E0B', styleVariant: 'knit_cardigan', conflictsWith: ['dress'] },
  { slug: 'sky-sailor-blouse', slot: 'top', name: '晴空星徽水手上衣', desc: '晴空蓝白双金边学院水手衬衫，百搭任何百褶裙。', theme: 'starry', starTier: 3, priceCoins: 56, primaryColor: '#3B82F6', secondaryColor: '#EFF6FF', accentColor: '#FDE68A', styleVariant: 'sailor_blouse', conflictsWith: ['dress'] },
  { slug: 'matcha-puff-tee', slot: 'top', name: '抹茶云朵泡泡短袖', desc: '清新抹茶浅绿泡泡袖小衫，点缀奶油小花扣。', theme: 'cream', starTier: 3, priceCoins: 46, primaryColor: '#34D399', secondaryColor: '#ECFDF5', accentColor: '#FFFDF9', styleVariant: 'puff_tee', conflictsWith: ['dress'] },
  { slug: 'silver-capelet', slot: 'top', name: '银月星纱魔法斗篷衫', desc: '银月蓝白星纱斗篷上衣，领口镶嵌星辰金扣，5 星收藏。', theme: 'starry', starTier: 5, priceCoins: 380, primaryColor: '#60A5FA', secondaryColor: '#E0F2FE', accentColor: '#FDE68A', styleVariant: 'capelet_top', conflictsWith: ['dress'] },
  { slug: 'imperial-berry-capelet', slot: 'top', name: '紫金星冠皇室披肩衫', desc: '紫晶丝绒配流金刺绣短披肩的 5 星顶配甜酷上衣。', theme: 'starry', starTier: 5, priceCoins: 460, primaryColor: '#4C1D95', secondaryColor: '#FDE68A', accentColor: '#F472B6', styleVariant: 'capelet_top', conflictsWith: ['dress'] },
  // 12 bottom
  { slug: 'sakura-plaid', slot: 'bottom', name: '樱粉奶油学院百褶裙', desc: '樱花粉白格纹细百褶短裙，腰侧系着小蝴蝶结。', theme: 'cream', starTier: 3, priceCoins: 52, primaryColor: '#F472B6', secondaryColor: '#FFFDF9', accentColor: '#DB2777', styleVariant: 'plaid_skirt', conflictsWith: ['dress'] },
  { slug: 'mint-plaid', slot: 'bottom', name: '海盐薄荷格纹百褶裙', desc: '清爽薄荷绿与奶白交织的学院百褶裙，元气十足。', theme: 'cream', starTier: 3, priceCoins: 50, primaryColor: '#2DD4BF', secondaryColor: '#F0FDFA', accentColor: '#0F766E', styleVariant: 'plaid_skirt', conflictsWith: ['dress'] },
  { slug: 'sky-plaid', slot: 'bottom', name: '晴空蓝白水手百褶裙', desc: '经典晴空蓝双金边百褶短裙，清透学院风标配。', theme: 'starry', starTier: 3, priceCoins: 54, primaryColor: '#3B82F6', secondaryColor: '#EFF6FF', accentColor: '#FDE68A', styleVariant: 'plaid_skirt', conflictsWith: ['dress'] },
  { slug: 'peach-tiered', slot: 'bottom', name: '蜜桃三层蛋糕蓬蓬裙', desc: '蜜桃奶油三层荷叶花边蛋糕短裙，软萌蓬松。', theme: 'cream', starTier: 3, priceCoins: 72, primaryColor: '#FB923C', secondaryColor: '#FFF7ED', accentColor: '#F472B6', styleVariant: 'tiered_skirt', conflictsWith: ['dress'] },
  { slug: 'taro-tiered', slot: 'bottom', name: '香芋星纱层叠蓬蓬裙', desc: '香芋紫与樱粉渐变三层纱裙，转圈圈自带星光波浪。', theme: 'sweetcool', starTier: 4, priceCoins: 162, primaryColor: '#A855F7', secondaryColor: '#FBCFE8', accentColor: '#FFFDF9', styleVariant: 'tiered_skirt', conflictsWith: ['dress'] },
  { slug: 'midnight-tiered', slot: 'bottom', name: '黑莓蕾丝蛋糕短裙', desc: '午夜黑莓丝绒叠加樱粉蕾丝边的甜酷层叠短裙。', theme: 'sweetcool', starTier: 4, priceCoins: 185, primaryColor: '#1E1B2E', secondaryColor: '#EC4899', accentColor: '#C084FC', styleVariant: 'tiered_skirt', conflictsWith: ['dress'] },
  { slug: 'cocoa-culottes', slot: 'bottom', name: '焦糖丝带复古裙裤', desc: '焦糖暖棕色高腰蝴蝶结灯笼裙裤，俏皮又利落。', theme: 'common', starTier: 3, priceCoins: 58, primaryColor: '#B45309', secondaryColor: '#FEF3C7', accentColor: '#D97706', styleVariant: 'ribbon_culottes', conflictsWith: ['dress'] },
  { slug: 'berry-culottes', slot: 'bottom', name: '紫莓链饰甜酷裙裤', desc: '深紫黑莓百褶裙裤配星光金腰链，帅气不失可爱。', theme: 'sweetcool', starTier: 4, priceCoins: 155, primaryColor: '#3B0764', secondaryColor: '#A855F7', accentColor: '#FDE68A', styleVariant: 'ribbon_culottes', conflictsWith: ['dress'] },
  { slug: 'sakura-shorts', slot: 'bottom', name: '樱雪云朵南瓜短裤', desc: '蓬松嫩粉花苞南瓜短裤，裤口系着奶白细丝带。', theme: 'cream', starTier: 3, priceCoins: 62, primaryColor: '#F9A8D4', secondaryColor: '#FFFDF9', accentColor: '#EC4899', styleVariant: 'pumpkin_shorts', conflictsWith: ['dress'] },
  { slug: 'aurora-shorts', slot: 'bottom', name: '极光星芒灯笼短裤', desc: '冰蓝星纱质感蓬松灯笼短裤，镶嵌星光金边纹。', theme: 'starry', starTier: 4, priceCoins: 170, primaryColor: '#38BDF8', secondaryColor: '#1E3A8A', accentColor: '#FDE68A', styleVariant: 'pumpkin_shorts', conflictsWith: ['dress'] },
  { slug: 'rose-tiered-royal', slot: 'bottom', name: '玫瑰星钻舞会蓬蓬裙', desc: '玫瑰绯红配流金蕾丝花边的 5 星豪华舞会半身裙。', theme: 'sweetcool', starTier: 5, priceCoins: 390, primaryColor: '#E11D48', secondaryColor: '#FFE4E6', accentColor: '#FDE68A', styleVariant: 'tiered_skirt', conflictsWith: ['dress'] },
  { slug: 'celestial-galaxy-skirt', slot: 'bottom', name: '星穹银河渐变半身裙', desc: '深蓝紫星云渐层网纱配流金弯月腰饰的 5 星珍藏半裙。', theme: 'starry', starTier: 5, priceCoins: 480, primaryColor: '#312E81', secondaryColor: '#C084FC', accentColor: '#FDE68A', styleVariant: 'tiered_skirt', conflictsWith: ['dress'] },
];

// ============================================================================
// 19. cat-shoes-wings: 鞋袜与小恶魔翅翼 (6 legacy + 24 new = 30: 12 shoes + 12 back_wing)
// ============================================================================
const SHOES_WINGS_NEW: readonly WardrobeBlueprint[] = [
  // 12 shoes
  { slug: 'sakura-mary-jane', slot: 'shoes', name: '樱粉蝴蝶结玛丽珍鞋', desc: '樱花粉漆皮圆头厚底玛丽珍鞋，配奶白花边堆堆袜。', theme: 'cream', starTier: 3, priceCoins: 52, primaryColor: '#F472B6', secondaryColor: '#FFFDF9', accentColor: '#FDE68A', styleVariant: 'mary_jane' },
  { slug: 'taro-mary-jane', slot: 'shoes', name: '香芋厚底小羊皮鞋', desc: '香芋淡紫双搭扣玛丽珍鞋，甜酷日常百搭神鞋。', theme: 'sweetcool', starTier: 3, priceCoins: 58, primaryColor: '#A855F7', secondaryColor: '#FAF5FF', accentColor: '#F472B6', styleVariant: 'mary_jane' },
  { slug: 'mint-sneaker', slot: 'shoes', name: '薄荷云朵厚底运动鞋', desc: '海盐薄荷绿与云白拼色厚底老爹鞋，轻盈弹跳感满满。', theme: 'cream', starTier: 3, priceCoins: 64, primaryColor: '#2DD4BF', secondaryColor: '#FFFFFF', accentColor: '#FDE68A', styleVariant: 'cloud_sneaker' },
  { slug: 'peach-sneaker', slot: 'shoes', name: '蜜桃泡泡软底板鞋', desc: '蜜桃奶油撞色圆头小板鞋配条纹中筒袜，活力满分。', theme: 'cream', starTier: 3, priceCoins: 56, primaryColor: '#FB923C', secondaryColor: '#FFF7ED', accentColor: '#F472B6', styleVariant: 'cloud_sneaker' },
  { slug: 'sky-sneaker', slot: 'shoes', name: '晴空星云轻跑鞋', desc: '晴空蓝白星纹厚底休闲鞋，走遍七大知识奇境不累脚。', theme: 'starry', starTier: 3, priceCoins: 68, primaryColor: '#38BDF8', secondaryColor: '#EFF6FF', accentColor: '#6366F1', styleVariant: 'cloud_sneaker' },
  { slug: 'midnight-boots', slot: 'shoes', name: '午夜黑莓系带马丁靴', desc: '午夜黑莓厚底酷炫短靴，鞋扣镶着樱粉小爱心。', theme: 'sweetcool', starTier: 4, priceCoins: 175, primaryColor: '#1E1B2E', secondaryColor: '#F472B6', accentColor: '#FDE68A', styleVariant: 'lace_boots' },
  { slug: 'rose-boots', slot: 'shoes', name: '玫瑰丝绒蕾丝短靴', desc: '玫瑰绯红丝绒中筒靴，靴口缀满奶油荷叶花边。', theme: 'sweetcool', starTier: 4, priceCoins: 185, primaryColor: '#E11D48', secondaryColor: '#FFE4E6', accentColor: '#FDE68A', styleVariant: 'lace_boots' },
  { slug: 'cocoa-loafers', slot: 'shoes', name: '焦糖学院星扣乐福鞋', desc: '焦糖复古小皮鞋配白色学院中筒袜，端庄文艺。', theme: 'common', starTier: 3, priceCoins: 54, primaryColor: '#92400E', secondaryColor: '#FFFBEB', accentColor: '#F59E0B', styleVariant: 'star_loafers' },
  { slug: 'berry-loafers', slot: 'shoes', name: '紫莓金星学院小皮鞋', desc: '黑莓紫晶厚底乐福鞋，鞋面扣着闪亮星光金徽。', theme: 'sweetcool', starTier: 4, priceCoins: 148, primaryColor: '#3B0764', secondaryColor: '#F3E8FF', accentColor: '#FDE68A', styleVariant: 'star_loafers' },
  { slug: 'sakura-ballet', slot: 'shoes', name: '樱雪丝带芭蕾舞鞋', desc: '交叉樱粉丝带缠绕脚踝的柔美童话芭蕾舞鞋。', theme: 'cream', starTier: 4, priceCoins: 165, primaryColor: '#F9A8D4', secondaryColor: '#FFFDF9', accentColor: '#EC4899', styleVariant: 'ribbon_ballet' },
  { slug: 'aurora-ballet', slot: 'shoes', name: '极光水晶星带舞鞋', desc: '透亮冰蓝水晶质感丝带舞鞋，每一步都自带星光。', theme: 'starry', starTier: 5, priceCoins: 380, primaryColor: '#38BDF8', secondaryColor: '#E0F2FE', accentColor: '#FFFFFF', styleVariant: 'ribbon_ballet' },
  { slug: 'celestial-star-boots', slot: 'shoes', name: '星穹紫金星翼长靴', desc: '紫晶丝绒配流金小翅膀装饰的 5 星顶配梦幻舞靴。', theme: 'starry', starTier: 5, priceCoins: 490, primaryColor: '#6D28D9', secondaryColor: '#FDE68A', accentColor: '#F472B6', styleVariant: 'lace_boots' },
  // 12 back_wing
  { slug: 'sakura-bat-wings', slot: 'back_wing', name: '樱粉甜心小蝠翼', desc: '粉白马卡龙配色软萌小蝠翼，打破暗黑刻板印象。', theme: 'sweetcool', starTier: 4, priceCoins: 178, primaryColor: '#F472B6', secondaryColor: '#FBCFE8', accentColor: '#FFFDF9', styleVariant: 'bat_wings' },
  { slug: 'aurora-bat-wings', slot: 'back_wing', name: '极光冰晶小恶魔翼', desc: '半透明冰蓝晶莹蝠翼，边沿闪耀细巧极光星辉。', theme: 'starry', starTier: 5, priceCoins: 420, primaryColor: '#38BDF8', secondaryColor: '#BAE6FD', accentColor: '#6366F1', styleVariant: 'bat_wings' },
  { slug: 'crimson-bat-wings', slot: 'back_wing', name: '玫瑰绯红星夜蝠翼', desc: '黑莓外框配玫瑰绯红渐层翼膜，甜酷霸气双在线。', theme: 'sweetcool', starTier: 4, priceCoins: 215, primaryColor: '#1E1B2E', secondaryColor: '#E11D48', accentColor: '#FDE68A', styleVariant: 'bat_wings' },
  { slug: 'sakura-fairy-wings', slot: 'back_wing', name: '樱花水晶蝴蝶仙翼', desc: '半透明樱花粉闪粉精灵蝶翼，阳光下泛起彩虹微光。', theme: 'cream', starTier: 5, priceCoins: 390, primaryColor: '#F9A8D4', secondaryColor: '#FDF2F8', accentColor: '#FDE68A', styleVariant: 'fairy_wings' },
  { slug: 'mint-fairy-wings', slot: 'back_wing', name: '薄荷露珠森灵蝶翼', desc: '透亮薄荷青绿花脉精灵翅，轻盈灵动如林间花仙。', theme: 'cream', starTier: 4, priceCoins: 168, primaryColor: '#2DD4BF', secondaryColor: '#CCFBF1', accentColor: '#FEF08A', styleVariant: 'fairy_wings' },
  { slug: 'taro-fairy-wings', slot: 'back_wing', name: '香芋星梦蝴蝶仙翼', desc: '香芋紫与冰蓝渐变的幻彩蝶翼，自带星星脉纹。', theme: 'starry', starTier: 4, priceCoins: 198, primaryColor: '#A855F7', secondaryColor: '#E0F2FE', accentColor: '#FDE68A', styleVariant: 'fairy_wings' },
  { slug: 'cream-angel-wings', slot: 'back_wing', name: '云朵奶霜小天使翼', desc: '圆润蓬松的奶白色毛绒小天使翅膀，软萌治愈。', theme: 'cream', starTier: 4, priceCoins: 185, primaryColor: '#FFFDF9', secondaryColor: '#FEF3C7', accentColor: '#F472B6', styleVariant: 'angel_wings' },
  { slug: 'gold-angel-wings', slot: 'back_wing', name: '流金星辉圣洁羽翼', desc: '星光香槟金层叠羽翼，尾羽闪烁细碎金芒，5 星稀有。', theme: 'starry', starTier: 5, priceCoins: 460, primaryColor: '#FDE68A', secondaryColor: '#FFFBEB', accentColor: '#F59E0B', styleVariant: 'angel_wings' },
  { slug: 'sakura-back-bow', slot: 'back_wing', name: '樱粉巨型绸缎背结', desc: '垂坠长飘带的浪漫樱粉大蝴蝶结，背影也能美成焦点。', theme: 'cream', starTier: 3, priceCoins: 76, primaryColor: '#F472B6', secondaryColor: '#FCE7F3', accentColor: '#FFFDF9', styleVariant: 'ribbon_bow_back' },
  { slug: 'berry-back-bow', slot: 'back_wing', name: '紫莓蕾丝双层背结', desc: '黑莓香芋撞色大背结，缀满珍珠与小星吊坠。', theme: 'sweetcool', starTier: 3, priceCoins: 88, primaryColor: '#3B0764', secondaryColor: '#C084FC', accentColor: '#F472B6', styleVariant: 'ribbon_bow_back' },
  { slug: 'pink-heart-tail', slot: 'back_wing', name: '蜜桃粉心小恶魔尾', desc: '俏皮卷翘的粉白恶魔小尾巴，尾尖缀着亮晶晶糖心。', theme: 'sweetcool', starTier: 3, priceCoins: 82, primaryColor: '#EC4899', secondaryColor: '#FBCFE8', accentColor: '#FDE68A', styleVariant: 'heart_tail' },
  { slug: 'celestial-aurora-wings', slot: 'back_wing', name: '星穹极光至臻六翼', desc: '紫晶与极光蓝交织的 5 星顶配星海幻翼，惊艳全场。', theme: 'starry', starTier: 5, priceCoins: 560, primaryColor: '#7C3AED', secondaryColor: '#38BDF8', accentColor: '#FEF08A', styleVariant: 'angel_wings' },
];

// ============================================================================
// 20. cat-hand-aura: 手持法杖与周身星环 (7 legacy + 23 new = 30: 11 hand + 12 aura)
// ============================================================================
const HAND_AURA_NEW: readonly WardrobeBlueprint[] = [
  // 11 hand
  { slug: 'sakura-wand', slot: 'hand', name: '樱花水晶魔法权杖', desc: '粉白羽翼环抱樱花晶钻的少女魔法权杖，挥动洒下花瓣。', theme: 'cream', starTier: 4, priceCoins: 175, primaryColor: '#F472B6', secondaryColor: '#FBCFE8', accentColor: '#FDE68A', styleVariant: 'star_wand' },
  { slug: 'aurora-wand', slot: 'hand', name: '极光冰星大魔导杖', desc: '冰蓝水晶弯月托举发光星辰的 5 星奇幻魔杖。', theme: 'starry', starTier: 5, priceCoins: 420, primaryColor: '#38BDF8', secondaryColor: '#6366F1', accentColor: '#FEF08A', styleVariant: 'star_wand' },
  { slug: 'mint-boba', slot: 'hand', name: '海盐薄荷奶盖波霸', desc: '冰爽薄荷蓝绿渐变奶盖波霸杯，配星星粗吸管。', theme: 'cream', starTier: 3, priceCoins: 52, primaryColor: '#2DD4BF', secondaryColor: '#F0FDFA', accentColor: '#0F766E', styleVariant: 'boba_tea' },
  { slug: 'strawberry-boba', slot: 'hand', name: '草莓芝士波霸奶茶', desc: '满杯新鲜草莓果粒配厚芝士奶盖，甜滋滋能量补给。', theme: 'cream', starTier: 3, priceCoins: 56, primaryColor: '#FB7185', secondaryColor: '#FFF1F2', accentColor: '#FDE68A', styleVariant: 'boba_tea' },
  { slug: 'cream-plush-bear', slot: 'hand', name: '奶油蜜桃抱抱小熊', desc: '软绵绵的奶油小熊玩偶，系着蜜桃粉小领结陪你闯关。', theme: 'cream', starTier: 3, priceCoins: 68, primaryColor: '#FDE68A', secondaryColor: '#FFFBEB', accentColor: '#F472B6', styleVariant: 'plush_bear' },
  { slug: 'berry-plush-bear', slot: 'hand', name: '紫莓甜酷小恶魔熊', desc: '午夜紫黑软绒小熊玩偶，顶着一对迷你粉角超可爱。', theme: 'sweetcool', starTier: 4, priceCoins: 155, primaryColor: '#3B0764', secondaryColor: '#C084FC', accentColor: '#F472B6', styleVariant: 'plush_bear' },
  { slug: 'star-lantern', slot: 'hand', name: '星月琉璃手提灯笼', desc: '提在手心的暖金琉璃星灯，照亮每一条童话探险路。', theme: 'starry', starTier: 4, priceCoins: 185, primaryColor: '#F59E0B', secondaryColor: '#FEF08A', accentColor: '#A855F7', styleVariant: 'lantern_orb' },
  { slug: 'aurora-lantern', slot: 'hand', name: '极光水晶星尘提灯', desc: '悬浮冰蓝星火的水晶魔法灯笼，静谧梦幻。', theme: 'starry', starTier: 4, priceCoins: 198, primaryColor: '#38BDF8', secondaryColor: '#E0F2FE', accentColor: '#6366F1', styleVariant: 'lantern_orb' },
  { slug: 'sakura-parasol', slot: 'hand', name: '樱雪蕾丝迷你洋伞', desc: '精致粉白双层荷叶边洛丽塔小洋伞，优雅出片神器。', theme: 'cream', starTier: 4, priceCoins: 210, primaryColor: '#F472B6', secondaryColor: '#FFFDF9', accentColor: '#FDE68A', styleVariant: 'parasol_mini' },
  { slug: 'berry-parasol', slot: 'hand', name: '午夜星纱甜酷洋伞', desc: '午夜黑莓与香芋紫蕾丝边小洋伞，甜酷气质拉满。', theme: 'sweetcool', starTier: 5, priceCoins: 390, primaryColor: '#1E1B2E', secondaryColor: '#A855F7', accentColor: '#F472B6', styleVariant: 'parasol_mini' },
  { slug: 'gold-star-book', slot: 'hand', name: '星穹全科典藏魔法书', desc: '鎏金浮雕封面的厚重星图典籍，翻开满页闪光公式。', theme: 'starry', starTier: 5, priceCoins: 460, primaryColor: '#4C1D95', secondaryColor: '#FDE68A', accentColor: '#38BDF8', styleVariant: 'star_book' },
  // 12 aura
  { slug: 'sakura-petals', slot: 'aura', name: '樱吹雪落瓣星阵', desc: '温柔樱花花瓣随风环绕周身轻旋，春日绘本氛围拉满。', theme: 'cream', starTier: 4, priceCoins: 195, primaryColor: '#F472B6', secondaryColor: '#FBCFE8', accentColor: '#FFFDF9', styleVariant: 'sakura_petals' },
  { slug: 'aurora-ribbons', slot: 'aura', name: '极光冰蓝流彩星带', desc: '冰蓝与紫晶交织的极光光带在周身曼妙舒展，5 星收藏。', theme: 'starry', starTier: 5, priceCoins: 450, primaryColor: '#38BDF8', secondaryColor: '#A855F7', accentColor: '#E0F2FE', styleVariant: 'aurora_ribbons' },
  { slug: 'bubble-pearls', slot: 'aura', name: '人鱼梦幻彩泡光环', desc: '折射七彩微光的透明珍珠泡泡轻盈漂浮，清新灵动。', theme: 'cream', starTier: 3, priceCoins: 88, primaryColor: '#5EEAD4', secondaryColor: '#BAE6FD', accentColor: '#FBCFE8', styleVariant: 'bubble_pearls' },
  { slug: 'mint-clover-aura', slot: 'aura', name: '薄荷四叶幸运星阵', desc: '清凉薄荷绿星光粒子与四叶草微光环绕，带来满分好运。', theme: 'cream', starTier: 3, priceCoins: 76, primaryColor: '#34D399', secondaryColor: '#CCFBF1', accentColor: '#FDE68A', styleVariant: 'bubble_pearls' },
  { slug: 'peach-blossom-aura', slot: 'aura', name: '蜜桃云霞暖阳花环', desc: '暖杏蜜桃光晕伴随落英星芒飘舞，温柔又元气。', theme: 'cream', starTier: 3, priceCoins: 84, primaryColor: '#FB923C', secondaryColor: '#FED7AA', accentColor: '#F472B6', styleVariant: 'sakura_petals' },
  { slug: 'midnight-bat-aura', slot: 'aura', name: '午夜紫晶甜酷星阵', desc: '黑莓紫晶光环配樱粉爱心闪光粒子，紫莓酱专属气场。', theme: 'sweetcool', starTier: 5, priceCoins: 420, primaryColor: '#6D28D9', secondaryColor: '#F472B6', accentColor: '#FDE68A', styleVariant: 'sweet_hearts' },
  { slug: 'rose-ribbon-aura', slot: 'aura', name: '玫瑰流金舞会星带', desc: '玫瑰绯粉与流金丝带交错盘旋，华丽浪漫如星光红毯。', theme: 'sweetcool', starTier: 4, priceCoins: 225, primaryColor: '#EC4899', secondaryColor: '#FDE68A', accentColor: '#FFE4E6', styleVariant: 'aurora_ribbons' },
  { slug: 'silver-moon-aura', slot: 'aura', name: '银月霜辉星轨光环', desc: '银月蓝白双层精密天体星轨环绕，冷静睿智。', theme: 'starry', starTier: 4, priceCoins: 210, primaryColor: '#60A5FA', secondaryColor: '#E0F2FE', accentColor: '#FFFFFF', styleVariant: 'star_moon' },
  { slug: 'honey-sun-aura', slot: 'aura', name: '蜂蜜向阳暖金光晕', desc: '暖融融蜂蜜金星芒环绕周身，驱散一切学习小烦恼。', theme: 'cream', starTier: 3, priceCoins: 92, primaryColor: '#F59E0B', secondaryColor: '#FEF3C7', accentColor: '#FFFDF9', styleVariant: 'champion_halo' },
  { slug: 'taro-bubble-aura', slot: 'aura', name: '香芋星糖梦幻气泡', desc: '香芋淡紫与樱花粉糖果色星光泡泡轻轻上浮。', theme: 'sweetcool', starTier: 3, priceCoins: 86, primaryColor: '#C084FC', secondaryColor: '#FBCFE8', accentColor: '#FFFDF9', styleVariant: 'bubble_pearls' },
  { slug: 'crimson-sakura-aura', slot: 'aura', name: '晚樱绮梦流光花阵', desc: '绯红晚樱花瓣与紫金星环齐舞的 5 星限定级美学光环。', theme: 'sweetcool', starTier: 5, priceCoins: 510, primaryColor: '#E11D48', secondaryColor: '#C084FC', accentColor: '#FDE68A', styleVariant: 'sakura_petals' },
  { slug: 'celestial-supreme-aura', slot: 'aura', name: '星穹万象至臻大星环', desc: '汇聚紫金星轨、极光流带与弯月星雨的 5 星镇店至宝光环。', theme: 'starry', starTier: 5, priceCoins: 580, primaryColor: '#7C3AED', secondaryColor: '#38BDF8', accentColor: '#FEF08A', styleVariant: 'aurora_ribbons' },
];

/**
 * 198 brand-new wardrobe items (combined with 42 legacy wardrobe items = exact 240 wardrobe items
 * across 8 categories x 30 items each; plus 360 cabin items = exact 600 shop items).
 */
export const EXPANDED_DOLL_WARDROBE_ITEMS: readonly DollWardrobeItemDef[] = [
  ...buildWardrobeItems('cat-headwear', 'hw', HEADWEAR_NEW),
  ...buildWardrobeItems('cat-hair', 'hr', HAIR_NEW),
  ...buildWardrobeItems('cat-eyewear', 'ey', EYEWEAR_NEW),
  ...buildWardrobeItems('cat-neck', 'nk', NECK_NEW),
  ...buildWardrobeItems('cat-dress', 'dr', DRESS_NEW),
  ...buildWardrobeItems('cat-tops-bottoms', 'tb', TOPS_BOTTOMS_NEW),
  ...buildWardrobeItems('cat-shoes-wings', 'sw', SHOES_WINGS_NEW),
  ...buildWardrobeItems('cat-hand-aura', 'ha', HAND_AURA_NEW),
];
