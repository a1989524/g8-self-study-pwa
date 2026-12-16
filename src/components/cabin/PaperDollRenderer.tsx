import React, { useId } from 'react';
import type { DollOutfitState } from '../../core/types';
import {
  DEFAULT_DOLL_OUTFITS,
  DOLL_CHARACTER_BY_ID,
  DOLL_WARDROBE_BY_ID,
  type DollCharacterDef,
  type DollExpression,
  type DollLayerSlot,
  type DollTheme,
  type DollWardrobeItemDef,
} from '../../core/dollRig';

// ============================================================================
// V4 3D CLAY BASE DOLLS & DRESS VARIANTS (512x512 RGBA, centerX=256, y=25..480)
// ============================================================================
type DollIdKey = 'berry' | 'yuzu' | 'dango' | 'nightcat';

const CLAY_DOLL_ASSETS = {
  berry: {
    default: './art/dolls/doll-berry.webp',
    sweetcool: './art/dolls/doll-berry.webp',
    starry: './art/dolls/doll-berry-starry.webp',
    cream: './art/dolls/doll-berry-cream.webp',
  },
  yuzu: {
    default: './art/dolls/doll-yuzu.webp',
    cream: './art/dolls/doll-yuzu.webp',
    sweetcool: './art/dolls/doll-yuzu-sweetcool.webp',
    starry: './art/dolls/doll-yuzu-starry.webp',
  },
  dango: {
    default: './art/dolls/doll-dango.webp',
  },
  nightcat: {
    default: './art/dolls/doll-nightcat.webp',
  },
} as const;

// ============================================================================
// V4 12 TRANSPARENT 3D CLAY ACCESSORY OVERLAYS (320x320 tight RGBA WebP)
// ============================================================================
type Acc3dKey =
  | 'devil_ears'
  | 'crown'
  | 'beret'
  | 'lace_band'
  | 'headphones'
  | 'goggles'
  | 'heart_shades'
  | 'wing_devil'
  | 'wing_angel'
  | 'neck_bow'
  | 'hand_boba'
  | 'hand_wand';

interface Acc3dMeta {
  path: string;
  /** Native dominant hue (0..360) of the 3D WebP asset for clean hue-rotate tinting. */
  baseHue: number;
  /** True for cream/white/gold low-chroma assets so tinting stays soft and clay-like. */
  softBase?: boolean;
}

const ACC3D_ASSETS: Readonly<Record<Acc3dKey, Acc3dMeta>> = {
  devil_ears: { path: './art/dolls/acc3d-devil-ears.webp', baseHue: 300 },
  crown: { path: './art/dolls/acc3d-crown.webp', baseHue: 44, softBase: true },
  beret: { path: './art/dolls/acc3d-beret.webp', baseHue: 24, softBase: true },
  lace_band: { path: './art/dolls/acc3d-lace-band.webp', baseHue: 274 },
  headphones: { path: './art/dolls/acc3d-headphones.webp', baseHue: 168 },
  goggles: { path: './art/dolls/acc3d-goggles.webp', baseHue: 32 },
  heart_shades: { path: './art/dolls/acc3d-heart-shades.webp', baseHue: 344 },
  wing_devil: { path: './art/dolls/acc3d-wing-devil.webp', baseHue: 318 },
  wing_angel: { path: './art/dolls/acc3d-wing-angel.webp', baseHue: 42, softBase: true },
  neck_bow: { path: './art/dolls/acc3d-neck-bow.webp', baseHue: 334 },
  hand_boba: { path: './art/dolls/acc3d-hand-boba.webp', baseHue: 276 },
  hand_wand: { path: './art/dolls/acc3d-hand-wand.webp', baseHue: 44, softBase: true },
};

/** Signature item IDs that already match their 3D WebP asset's exact native palette (0 CSS filter). */
const NATIVE_PALETTE_ITEM_IDS = new Set<string>([
  'dw-head-devil-hood',
  'dw-head-star-crown',
  'dw-head-cream-beret',
  'dw-head-moon-lace',
  'dw-head-mint-headphones',
  'dw-head-amber-goggles',
  'dw-eye-heart-shades',
  'dw-back-bat-wings',
  'dw-neck-lace-choker',
  'dw-hand-boba-tea',
  'dw-hand-star-wand',
  'dw-sw-cream-angel-wings',
]);

// ============================================================================
// PER-CHARACTER 512x512 PIXEL ANCHOR TABLE (CALIBRATED FROM #207 MEASURED BBOX)
// ============================================================================
interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
  rotate?: number;
}

interface CharacterAnchorSpec {
  shadowCy: number;
  shadowRx: number;
  headTopY: number;
  eyeY: number;
  neckY: number;
  backY: number;
  handX: number;
  handY: number;
  headwear: Readonly<
    Record<'devil_ears' | 'crown' | 'beret' | 'lace_band' | 'headphones' | 'goggles', RectBox>
  >;
  eyewear: Readonly<Record<'heart_shades' | 'goggles', RectBox>>;
  neck: RectBox;
  backWing: Readonly<Record<'wing_devil' | 'wing_angel', RectBox>>;
  hand: Readonly<Record<'hand_boba' | 'hand_wand', RectBox>>;
}

/**
 * Calibrated strictly against the measured 512x512 RGBA sprite anchors:
 * - berry (incl. starry/cream): headTopY=25, head 127..384 (w=258), eyeY=172, neckY=244, backY=305, rightHand (364, 336)
 * - yuzu  (incl. sweetcool/starry): headTopY=25, head 131..379 (w=249), eyeY=169, neckY=240, backY=305, rightHand (362, 342)
 * - dango: headTopY=116 (25..96 is star antenna!), head 136..375 (w=240), eyeY=220, neckY=306, backY=350, rightHand (388, 372)
 * - nightcat: headTopY=66 (crown between ears), head 108..404 (w=296), eyeY=184, neckY=272, backY=285, rightPaw (364, 335)
 */
const CHARACTER_ANCHORS: Readonly<Record<DollIdKey, CharacterAnchorSpec>> = {
  berry: {
    shadowCy: 482,
    shadowRx: 88,
    headTopY: 25,
    eyeY: 172,
    neckY: 244,
    backY: 305,
    handX: 364,
    handY: 336,
    headwear: {
      devil_ears: { x: 138, y: -12, w: 236, h: 236 },
      crown: { x: 182, y: -32, w: 148, h: 148 },
      beret: { x: 148, y: -34, w: 216, h: 216 },
      lace_band: { x: 136, y: -4, w: 240, h: 240 },
      headphones: { x: 122, y: 4, w: 268, h: 268 },
      goggles: { x: 156, y: 4, w: 200, h: 200 },
    },
    eyewear: {
      heart_shades: { x: 167, y: 82, w: 178, h: 178 },
      goggles: { x: 170, y: 84, w: 172, h: 172 },
    },
    neck: { x: 204, y: 222, w: 104, h: 104 },
    backWing: {
      wing_devil: { x: 86, y: 135, w: 340, h: 340 },
      wing_angel: { x: 84, y: 133, w: 344, h: 344 },
    },
    hand: {
      hand_boba: { x: 312, y: 254, w: 132, h: 132, rotate: 8 },
      hand_wand: { x: 284, y: 200, w: 186, h: 186, rotate: 16 },
    },
  },
  yuzu: {
    shadowCy: 482,
    shadowRx: 86,
    headTopY: 25,
    eyeY: 169,
    neckY: 240,
    backY: 305,
    handX: 362,
    handY: 342,
    headwear: {
      devil_ears: { x: 140, y: -10, w: 232, h: 232 },
      crown: { x: 183, y: -30, w: 146, h: 146 },
      beret: { x: 151, y: -32, w: 210, h: 210 },
      lace_band: { x: 138, y: -2, w: 236, h: 236 },
      headphones: { x: 125, y: 4, w: 262, h: 262 },
      goggles: { x: 158, y: 4, w: 196, h: 196 },
    },
    eyewear: {
      heart_shades: { x: 169, y: 80, w: 174, h: 174 },
      goggles: { x: 172, y: 82, w: 168, h: 168 },
    },
    neck: { x: 206, y: 220, w: 100, h: 100 },
    backWing: {
      wing_devil: { x: 90, y: 139, w: 332, h: 332 },
      wing_angel: { x: 88, y: 137, w: 336, h: 336 },
    },
    hand: {
      hand_boba: { x: 310, y: 260, w: 132, h: 132, rotate: 8 },
      hand_wand: { x: 282, y: 206, w: 186, h: 186, rotate: 16 },
    },
  },
  dango: {
    shadowCy: 482,
    shadowRx: 102,
    headTopY: 116,
    eyeY: 220,
    neckY: 306,
    backY: 350,
    handX: 388,
    handY: 372,
    headwear: {
      // Strictly anchored to headTopY=116 (never floating on the y=25..96 star antenna)
      devil_ears: { x: 142, y: 66, w: 228, h: 228 },
      crown: { x: 188, y: 37, w: 136, h: 136 },
      beret: { x: 158, y: 34, w: 196, h: 196 },
      lace_band: { x: 142, y: 74, w: 228, h: 228 },
      headphones: { x: 129, y: 92, w: 254, h: 254 },
      goggles: { x: 163, y: 69, w: 186, h: 186 },
    },
    eyewear: {
      heart_shades: { x: 158, y: 122, w: 196, h: 196 },
      goggles: { x: 162, y: 126, w: 188, h: 188 },
    },
    neck: { x: 186, y: 266, w: 140, h: 140 },
    backWing: {
      wing_devil: { x: 72, y: 166, w: 368, h: 368 },
      wing_angel: { x: 68, y: 162, w: 376, h: 376 },
    },
    hand: {
      hand_boba: { x: 328, y: 290, w: 134, h: 134, rotate: 8 },
      hand_wand: { x: 304, y: 238, w: 186, h: 186, rotate: 16 },
    },
  },
  nightcat: {
    shadowCy: 482,
    shadowRx: 108,
    headTopY: 66,
    eyeY: 184,
    neckY: 272,
    backY: 285,
    handX: 364,
    handY: 335,
    headwear: {
      // Anchored to crown between the two tall cat ears (headTopY=66)
      devil_ears: { x: 134, y: 18, w: 244, h: 244 },
      crown: { x: 187, y: -3, w: 138, h: 138 },
      beret: { x: 157, y: -6, w: 198, h: 198 },
      lace_band: { x: 130, y: 26, w: 252, h: 252 },
      headphones: { x: 108, y: 42, w: 296, h: 296 },
      goggles: { x: 154, y: 20, w: 204, h: 204 },
    },
    eyewear: {
      heart_shades: { x: 148, y: 76, w: 216, h: 216 },
      goggles: { x: 152, y: 80, w: 208, h: 208 },
    },
    neck: { x: 184, y: 228, w: 144, h: 144 },
    backWing: {
      wing_devil: { x: 56, y: 85, w: 400, h: 400 },
      wing_angel: { x: 52, y: 81, w: 408, h: 408 },
    },
    hand: {
      hand_boba: { x: 312, y: 255, w: 132, h: 132, rotate: 8 },
      hand_wand: { x: 284, y: 201, w: 186, h: 186, rotate: 16 },
    },
  },
};

// ============================================================================
// COLOR & HARMONIOUS CSS FILTER HELPERS (FOR 240-ITEM PALETTE DIFFERENTIATION)
// ============================================================================
function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const cleaned = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  const r = parseInt(cleaned.slice(0, 2), 16) / 255;
  const g = parseInt(cleaned.slice(2, 4), 16) / 255;
  const b = parseInt(cleaned.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) {
    return { h: 0, s: 0, l };
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s, l };
}

function getItemPalette(itemId: string): {
  c1: string;
  c2: string;
  c3: string;
  variant: string;
  theme: DollTheme;
} {
  const def = DOLL_WARDROBE_BY_ID[itemId];
  return {
    c1: def?.primaryColor ?? def?.swatchColors[0] ?? '#A855F7',
    c2: def?.secondaryColor ?? def?.swatchColors[1] ?? '#FBCFE8',
    c3: def?.accentColor ?? '#FDE68A',
    variant: def?.styleVariant ?? 'default',
    theme: def?.theme ?? 'common',
  };
}

function pickChromaticTargetColor(item: DollWardrobeItemDef): { h: number; s: number; l: number } | null {
  const candidates = [
    item.primaryColor,
    item.swatchColors[0],
    item.secondaryColor,
    item.swatchColors[1],
    item.accentColor,
  ];
  for (const hex of candidates) {
    if (!hex) continue;
    const hsl = hexToHsl(hex);
    if (hsl && hsl.s >= 0.22 && hsl.l >= 0.16 && hsl.l <= 0.88) {
      return hsl;
    }
  }
  const fallbackHex = item.primaryColor ?? item.swatchColors[0];
  return fallbackHex ? hexToHsl(fallbackHex) : null;
}

/**
 * Computes a refined CSS filter for a 3D accessory overlay so all 240 colorways
 * stay visually distinct while preserving soft clay shading.
 */
function computeAccessoryCssFilter(
  item: DollWardrobeItemDef | undefined,
  accKey: Acc3dKey
): string | undefined {
  if (!item || NATIVE_PALETTE_ITEM_IDS.has(item.id)) return undefined;
  const meta = ACC3D_ASSETS[accKey];
  const primaryHsl = hexToHsl(item.primaryColor ?? item.swatchColors[0]);
  const target = pickChromaticTargetColor(item);
  if (!target) return undefined;

  let deltaHue = ((target.h - meta.baseHue + 540) % 360) - 180;
  // Keep soft neutral clay bases (gold crown / cream beret / white angel wing) tasteful
  if (meta.softBase && target.s < 0.25) {
    deltaHue = Math.round(deltaHue * 0.35);
  } else {
    deltaHue = Math.round(deltaHue);
  }

  let saturate = 1;
  let brightness = 1;

  if (primaryHsl) {
    if (primaryHsl.l < 0.22) {
      // Dark blackberry / midnight colorway
      brightness = 0.85;
      saturate = 1.08;
    } else if (primaryHsl.l > 0.86) {
      // Cream / pearl / snow colorway
      brightness = 1.07;
      saturate = 0.78;
    } else if (target.s > 0.65) {
      saturate = meta.softBase ? 1.24 : 1.12;
      brightness = 1.01;
    }
  }

  if (Math.abs(deltaHue) <= 5 && Math.abs(saturate - 1) < 0.04 && Math.abs(brightness - 1) < 0.03) {
    return undefined;
  }

  const parts: string[] = [];
  if (Math.abs(deltaHue) > 5) parts.push(`hue-rotate(${deltaHue}deg)`);
  if (Math.abs(saturate - 1) >= 0.04) parts.push(`saturate(${saturate.toFixed(2)})`);
  if (Math.abs(brightness - 1) >= 0.03) parts.push(`brightness(${brightness.toFixed(2)})`);
  return parts.length > 0 ? parts.join(' ') : undefined;
}

/**
 * Resolves the active 3D clay base asset for berry/yuzu/dango/nightcat based on
 * currently equipped dress/top/bottom theme, plus a subtle skin-safe CSS filter
 * so switching items within the same theme still gives crisp visual feedback.
 */
function resolveClayBaseVisual(
  dollId: DollIdKey,
  dressId: string | undefined,
  topId: string | undefined,
  bottomId: string | undefined,
  hairFrontId: string | undefined,
  hairBackId: string | undefined,
  shoesId: string | undefined
): { assetPath: string; cssFilter?: string } {
  if (dollId === 'dango') {
    return { assetPath: CLAY_DOLL_ASSETS.dango.default };
  }
  if (dollId === 'nightcat') {
    return { assetPath: CLAY_DOLL_ASSETS.nightcat.default };
  }

  const dressItem = dressId ? DOLL_WARDROBE_BY_ID[dressId] : undefined;
  const topItem = topId ? DOLL_WARDROBE_BY_ID[topId] : undefined;
  const bottomItem = bottomId ? DOLL_WARDROBE_BY_ID[bottomId] : undefined;
  const hairFrontItem = hairFrontId ? DOLL_WARDROBE_BY_ID[hairFrontId] : undefined;
  const hairBackItem = hairBackId ? DOLL_WARDROBE_BY_ID[hairBackId] : undefined;
  const shoesItem = shoesId ? DOLL_WARDROBE_BY_ID[shoesId] : undefined;

  const primaryGarment = dressItem ?? topItem ?? bottomItem;
  const garmentTheme: DollTheme = primaryGarment?.theme ?? (dollId === 'yuzu' ? 'cream' : 'sweetcool');

  let assetPath: string;
  if (dollId === 'berry') {
    if (garmentTheme === 'starry') {
      assetPath = CLAY_DOLL_ASSETS.berry.starry;
    } else if (garmentTheme === 'cream') {
      assetPath = CLAY_DOLL_ASSETS.berry.cream;
    } else {
      assetPath = CLAY_DOLL_ASSETS.berry.sweetcool;
    }
  } else {
    if (garmentTheme === 'sweetcool') {
      assetPath = CLAY_DOLL_ASSETS.yuzu.sweetcool;
    } else if (garmentTheme === 'starry') {
      assetPath = CLAY_DOLL_ASSETS.yuzu.starry;
    } else {
      assetPath = CLAY_DOLL_ASSETS.yuzu.cream;
    }
  }

  // Keep default outfit 100% untouched native 3D render
  const defLayers = DEFAULT_DOLL_OUTFITS[dollId]?.equippedLayers ?? {};
  const isDefaultBodyOutfit =
    (dressId || undefined) === (defLayers.dress || undefined) &&
    (topId || undefined) === (defLayers.top || undefined) &&
    (bottomId || undefined) === (defLayers.bottom || undefined) &&
    (hairFrontId || undefined) === (defLayers.hair_front || undefined) &&
    (hairBackId || undefined) === (defLayers.hair_back || undefined) &&
    (shoesId || undefined) === (defLayers.shoes || undefined);

  if (isDefaultBodyOutfit) {
    return { assetPath };
  }

  // Gentle, skin-safe tinting (clamped strictly to +-12deg hue) to distinguish same-theme pieces
  const styleSource = primaryGarment ?? hairBackItem ?? hairFrontItem ?? shoesItem;
  if (!styleSource) return { assetPath };

  const target = pickChromaticTargetColor(styleSource);
  if (!target) return { assetPath };

  // Deterministic micro-shift within [-12deg, +12deg] guided by item hue so skin always stays natural
  let hash = 0;
  const key = `${dressId ?? ''}|${topId ?? ''}|${bottomId ?? ''}|${hairBackId ?? ''}|${hairFrontId ?? ''}|${shoesId ?? ''}`;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  const signedSeed = ((Math.abs(hash) % 21) - 10); // -10..+10
  const hueOffset = Math.max(-12, Math.min(12, Math.round(signedSeed + (target.h > 180 ? -2 : 2))));
  const sat = target.s > 0.6 ? 1.07 : target.s < 0.25 ? 0.94 : 1.02;
  const bri = target.l > 0.72 ? 1.03 : target.l < 0.28 ? 0.96 : 1.0;

  const parts: string[] = [];
  if (Math.abs(hueOffset) >= 2) parts.push(`hue-rotate(${hueOffset}deg)`);
  if (Math.abs(sat - 1) >= 0.02) parts.push(`saturate(${sat.toFixed(2)})`);
  if (Math.abs(bri - 1) >= 0.02) parts.push(`brightness(${bri.toFixed(2)})`);

  return {
    assetPath,
    cssFilter: parts.length > 0 ? parts.join(' ') : undefined,
  };
}

// ============================================================================
// ITEM-TO-3D-ACCESSORY MAPPERS (COVERS ALL 240 ITEMS ACROSS ALL 5 ACC SLOTS)
// ============================================================================
function resolveHeadwearAccKey(
  item: DollWardrobeItemDef,
  dollId?: DollIdKey
): 'devil_ears' | 'crown' | 'beret' | 'lace_band' | 'headphones' | 'goggles' {
  const id = item.id;
  const v = item.styleVariant ?? '';

  // Nightcat already has sculpted tall cat ears: map its default devil-hood to the purple lace headband
  // positioned cleanly on the crown between its ears (headTopY=66) to avoid double-ear overlap.
  if (dollId === 'nightcat' && id === 'dw-head-devil-hood') {
    return 'lace_band';
  }

  if (id === 'dw-head-devil-hood' || v === 'devil_hood' || v === 'bunny_hood') return 'devil_ears';
  if (id === 'dw-head-star-crown' || v === 'crown') return 'crown';
  if (id === 'dw-head-cream-beret' || v === 'beret' || v === 'witch_hat') return 'beret';
  if (id === 'dw-head-moon-lace' || v === 'lace_band') return 'lace_band';
  if (id === 'dw-head-mint-headphones' || v === 'headphones') return 'headphones';
  if (id === 'dw-head-amber-goggles' || v === 'goggles') return 'goggles';

  if (item.theme === 'sweetcool') return 'devil_ears';
  if (item.theme === 'starry') return 'crown';
  if (item.theme === 'cream') return 'beret';
  return 'lace_band';
}

function resolveEyewearAccKey(item: DollWardrobeItemDef): 'heart_shades' | 'goggles' {
  const id = item.id;
  const v = item.styleVariant ?? '';
  if (id === 'dw-eye-round-glasses' || id === 'dw-eye-moon-monocle' || v === 'round_glasses' || v === 'moon_monocle') {
    return 'goggles';
  }
  return 'heart_shades';
}

function resolveBackWingAccKey(item: DollWardrobeItemDef): 'wing_devil' | 'wing_angel' {
  const id = item.id;
  const v = item.styleVariant ?? '';
  if (id === 'dw-back-bat-wings' || id === 'dw-back-heart-tail' || v === 'bat_wings' || v === 'heart_tail') {
    return 'wing_devil';
  }
  if (
    id === 'dw-back-star-cape' ||
    v === 'angel_wings' ||
    v === 'fairy_wings' ||
    v === 'ribbon_bow_back'
  ) {
    return 'wing_angel';
  }
  return item.theme === 'sweetcool' ? 'wing_devil' : 'wing_angel';
}

function resolveHandAccKey(item: DollWardrobeItemDef): 'hand_boba' | 'hand_wand' {
  const id = item.id;
  const v = item.styleVariant ?? '';
  if (id === 'dw-hand-boba-tea' || v === 'boba_tea' || v === 'plush_bear') {
    return 'hand_boba';
  }
  return 'hand_wand';
}

// ============================================================================
// PUBLIC COMPONENT PROPS
// ============================================================================
export interface PaperDollRendererProps {
  dollId?: string;
  outfit?: DollOutfitState;
  equippedLayers?: Record<string, string>;
  expression?: DollExpression;
  size?: number | string;
  isHeld?: boolean;
  isSleeping?: boolean;
  animateIdle?: boolean;
  showShadow?: boolean;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

export interface WardrobeItemSwatchProps {
  itemId: string;
  size?: number;
  className?: string;
}

// ============================================================================
// VECTOR SPARKLE & STARDUST HELPERS (FOR LAYER 1 & 14 GLOWING AURA PARTICLES)
// ============================================================================
function sparklePath(cx: number, cy: number, rOuter: number, rInner: number): string {
  return [
    `M ${cx} ${cy - rOuter}`,
    `Q ${cx + rInner} ${cy - rInner} ${cx + rOuter} ${cy}`,
    `Q ${cx + rInner} ${cy + rInner} ${cx} ${cy + rOuter}`,
    `Q ${cx - rInner} ${cy + rInner} ${cx - rOuter} ${cy}`,
    `Q ${cx - rInner} ${cy - rInner} ${cx} ${cy - rOuter} Z`,
  ].join(' ');
}

function heartPath(cx: number, cy: number, s: number): string {
  return [
    `M ${cx} ${cy + 9 * s}`,
    `C ${cx - 12 * s} ${cy + 2 * s}, ${cx - 13 * s} ${cy - 8 * s}, ${cx - 6 * s} ${cy - 10 * s}`,
    `C ${cx - 2 * s} ${cy - 11 * s}, ${cx} ${cy - 7 * s}, ${cx} ${cy - 5 * s}`,
    `C ${cx} ${cy - 7 * s}, ${cx + 2 * s} ${cy - 11 * s}, ${cx + 6 * s} ${cy - 10 * s}`,
    `C ${cx + 13 * s} ${cy - 8 * s}, ${cx + 12 * s} ${cy + 2 * s}, ${cx} ${cy + 9 * s} Z`,
  ].join(' ');
}

function crescentPath(cx: number, cy: number, r: number): string {
  const x1 = cx + r * 0.32;
  const y1 = cy - r * 0.92;
  const x2 = cx + r * 0.32;
  const y2 = cy + r * 0.92;
  return `M ${x1} ${y1} A ${r} ${r} 0 1 0 ${x2} ${y2} A ${r * 0.76} ${r * 0.76} 0 1 1 ${x1} ${y1} Z`;
}

// ============================================================================
// SHARED SVG DEFS (GRADIENTS & GLOW FILTERS FOR AURA / CLAY SHADOW)
// ============================================================================
function renderSharedDefs(uid: string): React.ReactNode {
  return (
    <defs>
      <linearGradient id={`${uid}-sakura`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FBCFE8" />
        <stop offset="48%" stopColor="#F472B6" />
        <stop offset="100%" stopColor="#DB2777" />
      </linearGradient>

      <linearGradient id={`${uid}-amethyst`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#E9D5FF" />
        <stop offset="42%" stopColor="#A855F7" />
        <stop offset="100%" stopColor="#6B21A8" />
      </linearGradient>

      <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FEF9C3" />
        <stop offset="45%" stopColor="#FDE68A" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>

      <radialGradient id={`${uid}-aura-glow-star`} cx="50%" cy="48%" r="50%">
        <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.42" />
        <stop offset="55%" stopColor="#A855F7" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
      </radialGradient>

      <radialGradient id={`${uid}-aura-glow-heart`} cx="50%" cy="48%" r="50%">
        <stop offset="0%" stopColor="#F472B6" stopOpacity="0.36" />
        <stop offset="58%" stopColor="#C084FC" stopOpacity="0.2" />
        <stop offset="100%" stopColor="#C084FC" stopOpacity="0" />
      </radialGradient>

      <radialGradient id={`${uid}-aura-glow-champ`} cx="50%" cy="46%" r="50%">
        <stop offset="0%" stopColor="#FEF9C3" stopOpacity="0.52" />
        <stop offset="58%" stopColor="#F59E0B" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
      </radialGradient>

      <filter id={`${uid}-soft-shadow`} x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#1E1B2E" floodOpacity="0.18" />
      </filter>

      <filter id={`${uid}-acc-shadow`} x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#1E1B2E" floodOpacity="0.16" />
      </filter>

      <filter id={`${uid}-glow`} x="-25%" y="-25%" width="150%" height="150%">
        <feGaussianBlur stdDeviation="3.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
}

// ============================================================================
// LAYER 1 & LAYER 14: GLOWING STARDUST AURA PARTICLES
// ============================================================================
function renderAuraBack(auraId: string | undefined, uid: string): React.ReactNode {
  if (!auraId) return null;
  switch (auraId) {
    case 'dw-aura-star-moon':
      return (
        <g data-layer="aura-back" data-item-id={auraId}>
          <circle cx="256" cy="256" r="206" fill={`url(#${uid}-aura-glow-star)`} />
          <ellipse
            cx="256"
            cy="264"
            rx="192"
            ry="74"
            fill="none"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="3.5"
            strokeDasharray="12 8"
            opacity="0.72"
            transform="rotate(-18 256 264)"
          />
          <ellipse
            cx="256"
            cy="264"
            rx="178"
            ry="62"
            fill="none"
            stroke="#C084FC"
            strokeWidth="2.5"
            opacity="0.65"
            transform="rotate(14 256 264)"
          />
          <circle
            cx="256"
            cy="244"
            r="156"
            fill="none"
            stroke="#E9D5FF"
            strokeWidth="1.6"
            strokeDasharray="4 10"
            opacity="0.55"
          />
        </g>
      );
    case 'dw-aura-sweet-hearts':
      return (
        <g data-layer="aura-back" data-item-id={auraId}>
          <circle cx="256" cy="258" r="202" fill={`url(#${uid}-aura-glow-heart)`} />
          <circle
            cx="256"
            cy="256"
            r="164"
            fill="none"
            stroke="#F472B6"
            strokeWidth="2.5"
            strokeDasharray="8 8"
            opacity="0.55"
          />
          <circle cx="106" cy="212" r="18" fill="#FBCFE8" opacity="0.38" />
          <circle cx="408" cy="236" r="22" fill="#E9D5FF" opacity="0.38" />
          <circle cx="128" cy="360" r="14" fill="#DDD6FE" opacity="0.4" />
          <circle cx="386" cy="148" r="13" fill="#FBCFE8" opacity="0.44" />
        </g>
      );
    case 'dw-aura-champion-halo':
      return (
        <g data-layer="aura-back" data-item-id={auraId}>
          <circle cx="256" cy="244" r="204" fill={`url(#${uid}-aura-glow-champ)`} />
          <circle
            cx="256"
            cy="202"
            r="138"
            fill="none"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="5"
            opacity="0.72"
          />
          <circle
            cx="256"
            cy="202"
            r="152"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="2"
            strokeDasharray="6 10"
            opacity="0.82"
          />
          <path d={crescentPath(256, 54, 14)} fill={`url(#${uid}-gold)`} opacity="0.9" />
        </g>
      );
    default: {
      const { c1, c2, c3, variant } = getItemPalette(auraId);
      if (variant === 'aurora_ribbons') {
        return (
          <g data-layer="aura-back" data-item-id={auraId}>
            <circle cx="256" cy="256" r="204" fill={c1} opacity="0.16" />
            <path
              d="M 66 290 C 138 196, 374 196, 446 290"
              fill="none"
              stroke={c1}
              strokeWidth="14"
              strokeLinecap="round"
              opacity="0.34"
            />
            <path
              d="M 80 240 C 166 330, 346 330, 432 240"
              fill="none"
              stroke={c2}
              strokeWidth="10"
              strokeLinecap="round"
              opacity="0.38"
            />
            <ellipse
              cx="256"
              cy="256"
              rx="184"
              ry="72"
              fill="none"
              stroke={c3}
              strokeWidth="3"
              strokeDasharray="10 8"
              opacity="0.72"
              transform="rotate(-14 256 256)"
            />
          </g>
        );
      }
      if (variant === 'sakura_petals') {
        return (
          <g data-layer="aura-back" data-item-id={auraId}>
            <circle cx="256" cy="256" r="198" fill={c2} opacity="0.22" />
            <circle
              cx="256"
              cy="256"
              r="168"
              fill="none"
              stroke={c1}
              strokeWidth="2.4"
              strokeDasharray="7 9"
              opacity="0.58"
            />
            <ellipse cx="106" cy="186" rx="14" ry="8" fill={c1} opacity="0.45" transform="rotate(-32 106 186)" />
            <ellipse cx="408" cy="202" rx="14" ry="8" fill={c2} opacity="0.55" transform="rotate(28 408 202)" />
            <ellipse cx="122" cy="364" rx="12" ry="7" fill={c1} opacity="0.48" transform="rotate(24 122 364)" />
            <ellipse cx="392" cy="356" rx="13" ry="7" fill={c3} opacity="0.52" transform="rotate(-22 392 356)" />
          </g>
        );
      }
      if (variant === 'bubble_pearls') {
        return (
          <g data-layer="aura-back" data-item-id={auraId}>
            <circle cx="256" cy="256" r="196" fill={c1} opacity="0.16" />
            <circle cx="102" cy="204" r="22" fill={c2} fillOpacity="0.32" stroke={c1} strokeWidth="2.5" />
            <circle cx="410" cy="218" r="26" fill={c1} fillOpacity="0.26" stroke={c3} strokeWidth="2.5" />
            <circle cx="124" cy="354" r="16" fill={c3} fillOpacity="0.35" stroke={c1} strokeWidth="2" />
            <circle cx="388" cy="144" r="15" fill={c2} fillOpacity="0.38" stroke="#FFFFFF" strokeWidth="2" />
          </g>
        );
      }
      return (
        <g data-layer="aura-back" data-item-id={auraId}>
          <circle cx="256" cy="254" r="200" fill={c1} opacity="0.16" />
          <ellipse
            cx="256"
            cy="260"
            rx="188"
            ry="70"
            fill="none"
            stroke={c1}
            strokeWidth="3.5"
            strokeDasharray="10 7"
            opacity="0.72"
            transform="rotate(-16 256 260)"
          />
          <ellipse
            cx="256"
            cy="260"
            rx="172"
            ry="58"
            fill="none"
            stroke={c2}
            strokeWidth="2.6"
            opacity="0.65"
            transform="rotate(14 256 260)"
          />
          <path d={crescentPath(256, 56, 13)} fill={c3} opacity="0.88" />
        </g>
      );
    }
  }
}

function renderAuraFront(
  auraId: string | undefined,
  animateIdle: boolean,
  uid: string
): React.ReactNode {
  if (!auraId) return null;
  const floatCls = animateIdle ? 'pd-aura-float' : undefined;

  switch (auraId) {
    case 'dw-aura-star-moon':
      return (
        <g data-layer="aura-front" data-item-id={auraId} className={floatCls} filter={`url(#${uid}-glow)`}>
          <path d={crescentPath(88, 128, 16)} fill={`url(#${uid}-gold)`} />
          <path d={sparklePath(424, 118, 16, 4.2)} fill={`url(#${uid}-gold)`} />
          <path d={sparklePath(102, 378, 13, 3.6)} fill="#C084FC" />
          <path d={sparklePath(412, 374, 14, 3.8)} fill="#F472B6" />
          <path d={sparklePath(140, 74, 9, 2.5)} fill="#FFFDF9" />
          <path d={sparklePath(378, 76, 10, 2.8)} fill="#FDE68A" />
          <circle cx="84" cy="264" r="4.5" fill="#FDE68A" />
          <circle cx="430" cy="252" r="4.5" fill="#E9D5FF" />
        </g>
      );
    case 'dw-aura-sweet-hearts':
      return (
        <g data-layer="aura-front" data-item-id={auraId} className={floatCls} filter={`url(#${uid}-glow)`}>
          <path d={heartPath(96, 146, 1.35)} fill={`url(#${uid}-sakura)`} stroke="#FFFDF9" strokeWidth="2" />
          <path d={heartPath(416, 152, 1.25)} fill={`url(#${uid}-amethyst)`} stroke="#FFFDF9" strokeWidth="2" />
          <path d={heartPath(112, 374, 1.05)} fill="#F9A8D4" stroke="#FFFDF9" strokeWidth="1.8" />
          <path d={heartPath(404, 368, 1.15)} fill={`url(#${uid}-sakura)`} stroke="#FFFDF9" strokeWidth="1.8" />
          <path d={sparklePath(136, 94, 10, 2.8)} fill="#FDE68A" />
          <path d={sparklePath(384, 94, 11, 3)} fill="#FFFDF9" />
          <path d={sparklePath(86, 266, 9, 2.4)} fill="#F472B6" />
          <path d={sparklePath(426, 272, 9, 2.4)} fill="#C084FC" />
        </g>
      );
    case 'dw-aura-champion-halo':
      return (
        <g data-layer="aura-front" data-item-id={auraId} className={floatCls} filter={`url(#${uid}-glow)`}>
          <path d={sparklePath(96, 134, 15, 4.2)} fill={`url(#${uid}-gold)`} />
          <path d={sparklePath(416, 134, 15, 4.2)} fill={`url(#${uid}-gold)`} />
          <path d={sparklePath(120, 384, 12, 3.2)} fill="#FEF9C3" />
          <path d={sparklePath(392, 384, 12, 3.2)} fill="#F472B6" />
          <path d={crescentPath(418, 256, 11)} fill="#FDE68A" />
          <path d={crescentPath(94, 256, 11)} fill="#FDE68A" />
          <circle cx="176" cy="64" r="4" fill="#FFFDF9" />
          <circle cx="336" cy="64" r="4" fill="#FFFDF9" />
        </g>
      );
    default: {
      const { c1, c2, c3, variant } = getItemPalette(auraId);
      if (variant === 'sakura_petals') {
        return (
          <g data-layer="aura-front" data-item-id={auraId} className={floatCls} filter={`url(#${uid}-glow)`}>
            <ellipse cx="94" cy="142" rx="11" ry="6" fill={c1} transform="rotate(-28 94 142)" />
            <ellipse cx="416" cy="148" rx="11" ry="6" fill={c2} transform="rotate(32 416 148)" />
            <ellipse cx="108" cy="378" rx="10" ry="5.5" fill={c2} transform="rotate(20 108 378)" />
            <ellipse cx="404" cy="370" rx="10" ry="5.5" fill={c1} transform="rotate(-26 404 370)" />
            <path d={sparklePath(136, 92, 10, 2.8)} fill={c3} />
            <path d={sparklePath(382, 96, 10, 2.8)} fill={c3} />
          </g>
        );
      }
      if (variant === 'bubble_pearls') {
        return (
          <g data-layer="aura-front" data-item-id={auraId} className={floatCls} filter={`url(#${uid}-glow)`}>
            <circle cx="96" cy="146" r="12" fill={c1} fillOpacity="0.45" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="416" cy="154" r="14" fill={c2} fillOpacity="0.42" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="114" cy="376" r="9" fill={c3} fillOpacity="0.48" stroke="#FFFFFF" strokeWidth="1.8" />
            <circle cx="402" cy="364" r="11" fill={c1} fillOpacity="0.45" stroke="#FFFFFF" strokeWidth="1.8" />
            <path d={sparklePath(134, 96, 9, 2.5)} fill="#FFFFFF" />
            <path d={sparklePath(384, 98, 9, 2.5)} fill={c3} />
          </g>
        );
      }
      return (
        <g data-layer="aura-front" data-item-id={auraId} className={floatCls} filter={`url(#${uid}-glow)`}>
          <path d={crescentPath(90, 132, 14)} fill={c3} />
          <path d={sparklePath(420, 122, 15, 4)} fill={c1} />
          <path d={sparklePath(106, 378, 12, 3.4)} fill={c2} />
          <path d={sparklePath(410, 372, 13, 3.6)} fill={c3} />
          <circle cx="86" cy="260" r="4.5" fill={c2} />
          <circle cx="428" cy="252" r="4.5" fill={c1} />
        </g>
      );
    }
  }
}

// ============================================================================
// 3D CLAY TRANSPARENT ACCESSORY OVERLAY RENDERER
// ============================================================================
function renderAcc3dImage(
  layerName: string,
  itemId: string,
  accKey: Acc3dKey,
  box: RectBox,
  uid: string
): React.ReactNode {
  const item = DOLL_WARDROBE_BY_ID[itemId];
  const assetPath = ACC3D_ASSETS[accKey].path;
  const cssFilter = computeAccessoryCssFilter(item, accKey);
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const rotateTransform = box.rotate ? `rotate(${box.rotate} ${cx} ${cy})` : undefined;

  return (
    <g
      data-layer={layerName}
      data-item-id={itemId}
      data-acc3d-key={accKey}
      filter={`url(#${uid}-acc-shadow)`}
    >
      <image
        href={assetPath}
        x={box.x}
        y={box.y}
        width={box.w}
        height={box.h}
        preserveAspectRatio="xMidYMid meet"
        transform={rotateTransform}
        style={cssFilter ? { filter: cssFilter } : undefined}
      />
    </g>
  );
}

// ============================================================================
// LAYER 5: SUBTLE EXPRESSION FX OVERLAY ON 3D CLAY BASE
// ============================================================================
function renderClayExpressionFx(
  expression: DollExpression,
  anchor: CharacterAnchorSpec,
  uid: string
): React.ReactNode {
  if (expression === 'sleep') {
    const zBaseY = Math.max(88, anchor.headTopY + 72);
    return (
      <g className="pd-zzz" data-layer="clay-sleep-fx">
        <text
          x="356"
          y={zBaseY}
          fontSize="30"
          fontWeight="900"
          fill="#7C3AED"
          stroke="#FFFDF9"
          strokeWidth="4.5"
          paintOrder="stroke"
        >
          Z
        </text>
        <text
          x="382"
          y={zBaseY - 26}
          fontSize="22"
          fontWeight="900"
          fill="#A855F7"
          stroke="#FFFDF9"
          strokeWidth="3.5"
          paintOrder="stroke"
        >
          z
        </text>
      </g>
    );
  }
  if (expression === 'starry') {
    const sy = anchor.eyeY - 24;
    return (
      <g data-layer="clay-starry-fx" filter={`url(#${uid}-glow)`}>
        <path d={sparklePath(132, sy, 13, 3.6)} fill="#FDE68A" />
        <path d={sparklePath(380, sy + 4, 12, 3.2)} fill="#F472B6" />
        <path d={sparklePath(154, sy + 36, 7.5, 2.2)} fill="#FFFDF9" />
        <path d={sparklePath(358, sy - 22, 8, 2.2)} fill="#FEF08A" />
      </g>
    );
  }
  if (expression === 'wink') {
    const wy = anchor.eyeY - 12;
    return (
      <g data-layer="clay-wink-fx" filter={`url(#${uid}-glow)`}>
        <path d={sparklePath(366, wy, 11, 3)} fill="#F472B6" />
        <path d={sparklePath(386, wy + 22, 7.5, 2)} fill="#FDE68A" />
      </g>
    );
  }
  if (expression === 'think') {
    const ty = Math.max(70, anchor.headTopY + 52);
    return (
      <g data-layer="clay-think-fx" filter={`url(#${uid}-acc-shadow)`}>
        <circle cx="352" cy={ty + 34} r="5.5" fill="#FFFDF9" stroke="#C084FC" strokeWidth="2" />
        <circle cx="366" cy={ty + 18} r="8" fill="#FFFDF9" stroke="#C084FC" strokeWidth="2" />
        <ellipse cx="394" cy={ty - 4} rx="22" ry="15" fill="#FFFDF9" stroke="#A855F7" strokeWidth="2.5" />
        <circle cx="385" cy={ty - 4} r="2.6" fill="#A855F7" />
        <circle cx="394" cy={ty - 4} r="2.6" fill="#EC4899" />
        <circle cx="403" cy={ty - 4} r="2.6" fill="#A855F7" />
      </g>
    );
  }
  return null;
}

// ============================================================================
// MAIN 14-LAYER PERMANENT 3D CLAY PAPER DOLL RENDERER
// ============================================================================
export const PaperDollRenderer: React.FC<PaperDollRendererProps> = ({
  dollId: dollIdProp,
  outfit,
  equippedLayers: equippedLayersProp,
  expression: expressionProp,
  size = 240,
  isHeld = false,
  isSleeping = false,
  animateIdle = true,
  showShadow = true,
  className,
  style,
  ariaLabel,
}) => {
  const rawUid = useId();
  const uid = `pd-${rawUid.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const resolvedDollId = dollIdProp ?? outfit?.dollId ?? 'berry';
  const charDef: DollCharacterDef =
    DOLL_CHARACTER_BY_ID[resolvedDollId] ?? DOLL_CHARACTER_BY_ID['berry']!;
  const safeDollId: DollIdKey = charDef.id;
  const anchor = CHARACTER_ANCHORS[safeDollId];

  const layers: Record<string, string> = equippedLayersProp ?? outfit?.equippedLayers ?? {};
  const rawExpression: DollExpression = expressionProp ?? outfit?.expression ?? 'happy';
  const effectiveSleeping = isSleeping || rawExpression === 'sleep';
  const effectiveExpression: DollExpression = effectiveSleeping ? 'sleep' : rawExpression;

  // Filter layers by character slot compatibility so zero invalid layers can clip
  const getSlotItem = (slot: DollLayerSlot): string | undefined => {
    if (!charDef.supportedSlots.includes(slot)) return undefined;
    const itemId = layers[slot];
    if (!itemId) return undefined;
    const item = DOLL_WARDROBE_BY_ID[itemId];
    return item && item.slot === slot ? item.id : undefined;
  };

  const auraId = getSlotItem('aura');
  const backWingId = getSlotItem('back_wing');
  const hairBackId = getSlotItem('hair_back');
  const shoesId = getSlotItem('shoes');
  const bottomId = getSlotItem('bottom');
  const dressId = getSlotItem('dress');
  const topId = dressId ? undefined : getSlotItem('top');
  const effectiveBottomId = dressId ? undefined : bottomId;
  const neckId = getSlotItem('neck');
  const hairFrontId = getSlotItem('hair_front');
  const eyewearId = getSlotItem('eyewear');
  const headwearId = getSlotItem('headwear');
  const handId = getSlotItem('hand');

  const headwearDef = headwearId ? DOLL_WARDROBE_BY_ID[headwearId] : undefined;
  const isHoodActive = Boolean(headwearDef?.isFullHood);

  // 100% permanent 3D clay base figurine for all 4 characters (never falls back to flat SVG)
  const clayVisual = resolveClayBaseVisual(
    safeDollId,
    dressId,
    topId,
    effectiveBottomId,
    hairFrontId,
    hairBackId,
    shoesId
  );

  // Render a dedicated glossy 3D star cheek bandage whenever star-bandage eyewear is equipped (on ANY doll)
  const isStarBandageEyewear =
    eyewearId === 'dw-eye-star-bandage' ||
    (eyewearId ? DOLL_WARDROBE_BY_ID[eyewearId]?.styleVariant === 'star_bandage' : false);

  const activeLayerList = [
    auraId,
    backWingId,
    hairBackId,
    shoesId,
    effectiveBottomId,
    topId,
    dressId,
    neckId,
    hairFrontId,
    eyewearId,
    headwearId,
    effectiveSleeping ? undefined : handId,
  ].filter((id): id is string => Boolean(id));

  const dimension = typeof size === 'number' ? `${size}px` : size;

  const backWingDef = backWingId ? DOLL_WARDROBE_BY_ID[backWingId] : undefined;
  const backWingKey = backWingDef ? resolveBackWingAccKey(backWingDef) : undefined;

  const eyewearDef = eyewearId ? DOLL_WARDROBE_BY_ID[eyewearId] : undefined;
  const eyewearKey = eyewearDef ? resolveEyewearAccKey(eyewearDef) : undefined;

  const headwearKey = headwearDef ? resolveHeadwearAccKey(headwearDef, safeDollId) : undefined;

  const handDef = handId ? DOLL_WARDROBE_BY_ID[handId] : undefined;
  const handKey = handDef ? resolveHandAccKey(handDef) : undefined;

  return (
    <svg
      viewBox="0 0 512 512"
      width={dimension}
      height={dimension}
      role="img"
      aria-label={ariaLabel ?? `${charDef.name}（${charDef.title}）`}
      className={className ? `paper-doll-svg ${className}` : 'paper-doll-svg'}
      style={{ display: 'block', overflow: 'visible', userSelect: 'none', ...style }}
      data-testid="paper-doll-renderer"
      data-doll-id={safeDollId}
      data-clay-base="true"
      data-clay-asset={clayVisual.assetPath}
      data-expression={effectiveExpression}
      data-hood-active={isHoodActive ? 'true' : 'false'}
      data-sleeping={effectiveSleeping ? 'true' : 'false'}
      data-held={isHeld ? 'true' : 'false'}
      data-active-layers={activeLayerList.join(',')}
    >
      <style>{`
        @keyframes pdBreathe {
          0%, 100% { transform: translateY(0px) scaleY(1); }
          50% { transform: translateY(-2.5px) scaleY(1.012); }
        }
        @keyframes pdAuraFloat {
          0%, 100% { transform: translateY(0px); opacity: 0.96; }
          50% { transform: translateY(-5px); opacity: 1; }
        }
        @keyframes pdHeldSwing {
          0%, 100% { transform: translateY(-10px) rotate(-2.5deg); }
          50% { transform: translateY(-14px) rotate(2.5deg); }
        }
        @keyframes pdZzz {
          0%, 100% { transform: translateY(0px); opacity: 0.65; }
          50% { transform: translateY(-6px); opacity: 1; }
        }
        .pd-breathe { transform-origin: 256px 468px; animation: pdBreathe 3.4s ease-in-out infinite; }
        .pd-aura-float { animation: pdAuraFloat 3.6s ease-in-out infinite; }
        .pd-held-body { transform-origin: 256px 140px; animation: pdHeldSwing 1.4s ease-in-out infinite; }
        .pd-zzz { animation: pdZzz 2.4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .pd-breathe, .pd-aura-float, .pd-held-body, .pd-zzz {
            animation: none !important;
          }
        }
      `}</style>

      {renderSharedDefs(uid)}

      {/* Layer 1: Ground Shadow + Back Aura Halo */}
      <g data-render-layer="1">
        {showShadow && (
          <ellipse
            cx="256"
            cy={anchor.shadowCy}
            rx={isHeld ? Math.round(anchor.shadowRx * 0.72) : anchor.shadowRx}
            ry={isHeld ? 10 : 15}
            fill="#1E1B2E"
            opacity={isHeld ? 0.1 : 0.18}
          />
        )}
        {renderAuraBack(auraId, uid)}
      </g>

      {/* Main animated character stack (Layers 2 - 13) */}
      <g className={isHeld ? 'pd-held-body' : animateIdle ? 'pd-breathe' : undefined}>
        {/* Layer 2: Back Wing (3D clay transparent overlay behind body base) */}
        <g data-render-layer="2">
          {backWingId &&
            backWingKey &&
            renderAcc3dImage('back_wing', backWingId, backWingKey, anchor.backWing[backWingKey], uid)}
        </g>

        {/* Layer 3: Hair Back ribbon / celestial tie accents behind 3D clay body */}
        <g data-render-layer="3">
          {hairBackId && (() => {
            const pal = getItemPalette(hairBackId);
            const ry = anchor.headTopY + 122;
            return (
              <g
                data-layer="hair_back"
                data-item-id={hairBackId}
                data-hood-tucked={isHoodActive ? 'true' : 'false'}
                opacity={isHoodActive ? 0.5 : 0.92}
              >
                <path
                  d={`M 142 ${ry} C 110 ${ry - 18}, 100 ${ry + 18}, 126 ${ry + 44} C 138 ${ry + 30}, 144 ${ry + 16}, 148 ${ry + 4} Z`}
                  fill={pal.c1}
                  stroke={pal.c2}
                  strokeWidth="3"
                />
                <path
                  d={`M 370 ${ry} C 402 ${ry - 18}, 412 ${ry + 18}, 386 ${ry + 44} C 374 ${ry + 30}, 368 ${ry + 16}, 364 ${ry + 4} Z`}
                  fill={pal.c1}
                  stroke={pal.c2}
                  strokeWidth="3"
                />
                <circle cx="134" cy={ry + 6} r="7" fill={pal.c3} opacity="0.9" />
                <circle cx="378" cy={ry + 6} r="7" fill={pal.c3} opacity="0.9" />
              </g>
            );
          })()}
        </g>

        {/* Layer 4: Permanent 3D Clay Figurine Base (1:1 aligned to 512x512 coordinate space) */}
        <g data-render-layer="4">
          <image
            href={clayVisual.assetPath}
            x="0"
            y="0"
            width="512"
            height="512"
            preserveAspectRatio="xMidYMid meet"
            data-layer="clay_figurine_base"
            filter={`url(#${uid}-soft-shadow)`}
            style={clayVisual.cssFilter ? { filter: clayVisual.cssFilter } : undefined}
          />
        </g>

        {/* Layer 5: Dynamic Expression Subtle FX Overlay */}
        <g data-render-layer="5">
          {renderClayExpressionFx(effectiveExpression, anchor, uid)}
        </g>

        {/* Layer 6: Shoes 3D glossy ankle bow & charm accents */}
        <g data-render-layer="6">
          {shoesId && (() => {
            const pal = getItemPalette(shoesId);
            const sy = anchor.shadowCy - 24;
            return (
              <g data-layer="shoes" data-item-id={shoesId} filter={`url(#${uid}-soft-shadow)`}>
                <ellipse cx="222" cy={sy} rx="14" ry="8" fill={pal.c1} stroke="#FFFDF9" strokeWidth="2.2" />
                <circle cx="222" cy={sy} r="4.2" fill={pal.c3} />
                <ellipse cx="290" cy={sy} rx="14" ry="8" fill={pal.c1} stroke="#FFFDF9" strokeWidth="2.2" />
                <circle cx="290" cy={sy} r="4.2" fill={pal.c3} />
              </g>
            );
          })()}
        </g>

        {/* Layer 7: Bottom waist ribbon & skirt hem charm accent */}
        <g data-render-layer="7">
          {effectiveBottomId && (() => {
            const pal = getItemPalette(effectiveBottomId);
            const by = anchor.neckY + 98;
            return (
              <g data-layer="bottom" data-item-id={effectiveBottomId} filter={`url(#${uid}-soft-shadow)`}>
                <rect x="206" y={by - 7} width="100" height="14" rx="7" fill={pal.c1} stroke="#FFFDF9" strokeWidth="2.2" opacity="0.92" />
                <path
                  d={`M 256 ${by - 9} L 260 ${by - 2} L 267 ${by} L 260 ${by + 3} L 256 ${by + 10} L 252 ${by + 3} L 245 ${by} L 252 ${by - 2} Z`}
                  fill={pal.c3}
                  stroke="#FFFDF9"
                  strokeWidth="1.4"
                />
              </g>
            );
          })()}
        </g>

        {/* Layer 8: Dress / Top chest brooch & shimmer medallion */}
        <g data-render-layer="8">
          {(dressId || topId) && (() => {
            const activeGarmentId = (dressId ?? topId)!;
            const pal = getItemPalette(activeGarmentId);
            const cy = anchor.neckY + 56;
            return (
              <g
                data-layer={dressId ? 'dress' : 'top'}
                data-item-id={activeGarmentId}
                filter={`url(#${uid}-soft-shadow)`}
              >
                <path
                  d={`M 232 ${cy} Q 244 ${cy - 12} 256 ${cy} Q 268 ${cy - 12} 280 ${cy} Q 268 ${cy + 12} 256 ${cy + 2} Q 244 ${cy + 12} 232 ${cy} Z`}
                  fill={pal.c1}
                  stroke="#FFFDF9"
                  strokeWidth="2.2"
                  opacity="0.94"
                />
                <circle cx="256" cy={cy} r="6.5" fill={pal.c3} stroke="#FFFDF9" strokeWidth="1.8" />
                {dressId && (
                  <path
                    d={`M 192 ${anchor.neckY + 132} Q 256 ${anchor.neckY + 146} 320 ${anchor.neckY + 132}`}
                    fill="none"
                    stroke={pal.c3}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray="6 9"
                    opacity="0.78"
                  />
                )}
              </g>
            );
          })()}
        </g>

        {/* Layer 9: Neck Accessories (3D clay transparent overlay anchored to neckY) */}
        <g data-render-layer="9">
          {neckId && renderAcc3dImage('neck', neckId, 'neck_bow', anchor.neck, uid)}
        </g>

        {/* Layer 10: Hair Front glossy star/pearl hairpin clips */}
        <g data-render-layer="10">
          {hairFrontId && (() => {
            const pal = getItemPalette(hairFrontId);
            const hy = anchor.headTopY + 96;
            return (
              <g data-layer="hair_front" data-item-id={hairFrontId} filter={`url(#${uid}-soft-shadow)`}>
                <rect
                  x="170"
                  y={hy}
                  width="34"
                  height="11"
                  rx="5.5"
                  transform={`rotate(-14 187 ${hy + 5})`}
                  fill={pal.c1}
                  stroke="#FFFDF9"
                  strokeWidth="2.2"
                />
                <circle cx="180" cy={hy + 6} r="4.2" fill={pal.c3} />
                <circle cx="194" cy={hy + 3} r="3.4" fill={pal.c2} />
              </g>
            );
          })()}
        </g>

        {/* Layer 11: Eyewear (3D star cheek bandage OR 3D clay glasses/goggles overlay) */}
        <g data-render-layer="11">
          {eyewearId &&
            (isStarBandageEyewear ? (() => {
              const pal = getItemPalette(eyewearId);
              const bx = 296;
              const by = anchor.eyeY + 26;
              return (
                <g
                  data-layer="eyewear"
                  data-item-id={eyewearId}
                  transform={`rotate(-16 ${bx + 18} ${by + 8})`}
                  filter={`url(#${uid}-soft-shadow)`}
                >
                  <rect
                    x={bx}
                    y={by}
                    width="38"
                    height="17"
                    rx="8.5"
                    fill={pal.c1}
                    stroke="#FFFDF9"
                    strokeWidth="2.2"
                  />
                  <rect x={bx + 11} y={by + 3} width="16" height="11" rx="3" fill={pal.c2} opacity="0.85" />
                  <path
                    d={`M ${bx + 19} ${by + 3.5} L ${bx + 20.8} ${by + 7.2} L ${bx + 24.6} ${by + 7.6} L ${bx + 21.8} ${by + 10.2} L ${bx + 22.5} ${by + 13.8} L ${bx + 19} ${by + 12} L ${bx + 15.5} ${by + 13.8} L ${bx + 16.2} ${by + 10.2} L ${bx + 13.4} ${by + 7.6} L ${bx + 17.2} ${by + 7.2} Z`}
                    fill={pal.c3}
                  />
                </g>
              );
            })() : eyewearKey ? (
              renderAcc3dImage('eyewear', eyewearId, eyewearKey, anchor.eyewear[eyewearKey], uid)
            ) : null)}
        </g>

        {/* Layer 12: Headwear (3D clay transparent overlay anchored to headTopY) */}
        <g data-render-layer="12">
          {headwearId &&
            headwearKey &&
            renderAcc3dImage('headwear', headwearId, headwearKey, anchor.headwear[headwearKey], uid)}
        </g>

        {/* Layer 13: Hand Props (3D clay transparent overlay anchored to right hand; auto-hidden while sleeping) */}
        <g data-render-layer="13">
          {!effectiveSleeping &&
            handId &&
            handKey &&
            renderAcc3dImage('hand', handId, handKey, anchor.hand[handKey], uid)}
        </g>
      </g>

      {/* Layer 14: Foreground 5-Star Stardust Aura */}
      <g data-render-layer="14">{renderAuraFront(auraId, animateIdle, uid)}</g>
    </svg>
  );
};

// ============================================================================
// 3D CLAY WARDROBE ITEM SWATCH (FOR ALL 240 WARDROBE & SHOP CARDS)
// ============================================================================
function resolveGarmentSwatchPreview(item: DollWardrobeItemDef): {
  assetPath: string;
  imgX: number;
  imgY: number;
  imgW: number;
  imgH: number;
  cssFilter?: string;
} {
  // Choose the most iconic 3D clay dress/character showcase per theme & slot
  let assetPath: string;
  if (item.theme === 'starry') {
    assetPath =
      item.slot === 'hair_front' || item.slot === 'hair_back' || item.slot === 'shoes'
        ? CLAY_DOLL_ASSETS.yuzu.starry
        : CLAY_DOLL_ASSETS.berry.starry;
  } else if (item.theme === 'cream') {
    assetPath =
      item.slot === 'top' || item.slot === 'bottom'
        ? CLAY_DOLL_ASSETS.berry.cream
        : CLAY_DOLL_ASSETS.yuzu.cream;
  } else if (item.theme === 'sweetcool') {
    assetPath =
      item.slot === 'dress' ? CLAY_DOLL_ASSETS.yuzu.sweetcool : CLAY_DOLL_ASSETS.berry.sweetcool;
  } else {
    assetPath = CLAY_DOLL_ASSETS.berry.cream;
  }

  // Crop / frame cleanly onto the relevant 3D garment zone inside the 160x160 swatch stage
  let imgX = 0;
  let imgY = 0;
  let imgW = 160;
  let imgH = 160;

  switch (item.slot) {
    case 'dress':
      // Zoomed showcase of the full 3D dress & skirt silhouette
      imgX = -56;
      imgY = -114;
      imgW = 272;
      imgH = 272;
      break;
    case 'top':
      // Zoomed showcase of the 3D blouse/cardigan upper bodice
      imgX = -82;
      imgY = -140;
      imgW = 324;
      imgH = 324;
      break;
    case 'bottom':
      // Zoomed showcase of the 3D pleated/tiered skirt lower half
      imgX = -86;
      imgY = -204;
      imgW = 332;
      imgH = 332;
      break;
    case 'shoes':
      // Zoomed showcase of the 3D clay Mary Janes / socks at the base
      imgX = -112;
      imgY = -298;
      imgW = 384;
      imgH = 384;
      break;
    case 'hair_front':
    case 'hair_back':
      // Zoomed showcase of the 3D sculpted hairstyle & bangs
      imgX = -46;
      imgY = -4;
      imgW = 252;
      imgH = 252;
      break;
    default:
      break;
  }

  const target = pickChromaticTargetColor(item);
  let cssFilter: string | undefined;
  if (target) {
    const baseHue = item.theme === 'starry' ? 232 : item.theme === 'cream' ? 32 : 292;
    const rawDelta = ((target.h - baseHue + 540) % 360) - 180;
    const clampedDelta =
      item.slot === 'hair_front' || item.slot === 'hair_back'
        ? Math.max(-22, Math.min(22, Math.round(rawDelta * 0.35)))
        : Math.max(-36, Math.min(36, Math.round(rawDelta * 0.45)));
    const sat = target.s > 0.6 ? 1.12 : target.s < 0.25 ? 0.9 : 1.02;
    if (Math.abs(clampedDelta) > 4 || Math.abs(sat - 1) >= 0.04) {
      cssFilter = `hue-rotate(${clampedDelta}deg) saturate(${sat.toFixed(2)})`;
    }
  }

  return { assetPath, imgX, imgY, imgW, imgH, cssFilter };
}

export const WardrobeItemSwatch: React.FC<WardrobeItemSwatchProps> = ({
  itemId,
  size = 64,
  className,
}) => {
  const rawUid = useId();
  const uid = `sw-${rawUid.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const item = DOLL_WARDROBE_BY_ID[itemId];
  if (!item) return null;

  const c1 = item.primaryColor ?? item.swatchColors[0] ?? '#A855F7';
  const c2 = item.secondaryColor ?? item.swatchColors[1] ?? '#FBCFE8';
  const c3 = item.accentColor ?? '#FDE68A';

  // Aura items render their signature glowing stardust rings & particles on a 512x512 stage
  if (item.slot === 'aura') {
    return (
      <svg
        viewBox="36 36 440 440"
        width={size}
        height={size}
        aria-hidden="true"
        className={className}
        style={{ display: 'block', overflow: 'visible', pointerEvents: 'none' }}
        data-swatch-item-id={item.id}
        data-swatch-3d="aura"
      >
        {renderSharedDefs(uid)}
        <circle cx="256" cy="256" r="196" fill={c2} opacity="0.16" />
        {renderAuraBack(item.id, uid)}
        {renderAuraFront(item.id, false, uid)}
      </svg>
    );
  }

  // 5 accessory slots directly render their 3D clay transparent overlay WebP on a starry pedestal
  let directAccKey: Acc3dKey | null = null;
  if (item.slot === 'headwear') directAccKey = resolveHeadwearAccKey(item);
  else if (item.slot === 'eyewear') directAccKey = resolveEyewearAccKey(item);
  else if (item.slot === 'neck') directAccKey = 'neck_bow';
  else if (item.slot === 'back_wing') directAccKey = resolveBackWingAccKey(item);
  else if (item.slot === 'hand') directAccKey = resolveHandAccKey(item);

  if (directAccKey) {
    const accPath = ACC3D_ASSETS[directAccKey].path;
    const cssFilter = computeAccessoryCssFilter(item, directAccKey);
    return (
      <svg
        viewBox="0 0 160 160"
        width={size}
        height={size}
        aria-hidden="true"
        className={className}
        style={{ display: 'block', overflow: 'visible', pointerEvents: 'none' }}
        data-swatch-item-id={item.id}
        data-swatch-3d={directAccKey}
      >
        <defs>
          <radialGradient id={`${uid}-disc`} cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor={c2} stopOpacity="0.46" />
            <stop offset="68%" stopColor={c1} stopOpacity="0.18" />
            <stop offset="100%" stopColor={c1} stopOpacity="0" />
          </radialGradient>
          <filter id={`${uid}-sw-shadow`} x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#1E1B2E" floodOpacity="0.22" />
          </filter>
        </defs>
        <circle cx="80" cy="82" r="70" fill={`url(#${uid}-disc)`} />
        <ellipse cx="80" cy="138" rx="44" ry="8" fill={c1} opacity="0.16" />
        <path d={sparklePath(22, 26, 7, 2)} fill={c3} opacity="0.88" />
        <path d={sparklePath(138, 30, 5.5, 1.6)} fill={c1} opacity="0.72" />
        <image
          href={accPath}
          x="12"
          y="10"
          width="136"
          height="136"
          preserveAspectRatio="xMidYMid meet"
          filter={`url(#${uid}-sw-shadow)`}
          style={cssFilter ? { filter: cssFilter } : undefined}
        />
      </svg>
    );
  }

  // Dress / top / bottom / shoes / hair slots render crisp zoomed 3D clay figurine previews
  const garmentPreview = resolveGarmentSwatchPreview(item);
  return (
    <svg
      viewBox="0 0 160 160"
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
      style={{ display: 'block', overflow: 'visible', pointerEvents: 'none' }}
      data-swatch-item-id={item.id}
      data-swatch-3d={item.slot}
    >
      <defs>
        <radialGradient id={`${uid}-gdisc`} cx="50%" cy="44%" r="54%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="56%" stopColor={c2} stopOpacity="0.34" />
          <stop offset="100%" stopColor={c1} stopOpacity="0.18" />
        </radialGradient>
        <clipPath id={`${uid}-clip`}>
          <circle cx="80" cy="80" r="68" />
        </clipPath>
        <filter id={`${uid}-gshadow`} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#1E1B2E" floodOpacity="0.2" />
        </filter>
      </defs>
      <circle
        cx="80"
        cy="80"
        r="70"
        fill={`url(#${uid}-gdisc)`}
        stroke={c1}
        strokeOpacity="0.32"
        strokeWidth="2.5"
      />
      <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-gshadow)`}>
        <image
          href={garmentPreview.assetPath}
          x={garmentPreview.imgX}
          y={garmentPreview.imgY}
          width={garmentPreview.imgW}
          height={garmentPreview.imgH}
          preserveAspectRatio="xMidYMid meet"
          style={garmentPreview.cssFilter ? { filter: garmentPreview.cssFilter } : undefined}
        />
      </g>
      <path d={sparklePath(22, 24, 7, 2)} fill={c3} opacity="0.92" />
      <circle cx="136" cy="134" r="7" fill={c1} stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="122" cy="142" r="5" fill={c2} stroke="#FFFFFF" strokeWidth="1.6" />
    </svg>
  );
};
