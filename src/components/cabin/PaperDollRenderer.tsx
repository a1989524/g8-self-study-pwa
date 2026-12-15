import React, { useId } from 'react';
import type { DollOutfitState } from '../../core/types';
import {
  DEFAULT_DOLL_OUTFITS,
  DOLL_CHARACTER_BY_ID,
  DOLL_WARDROBE_BY_ID,
  type DollCharacterDef,
  type DollExpression,
  type DollLayerSlot,
} from '../../core/dollRig';

const CLAY_DOLL_BASE_ASSET: Readonly<Record<string, string>> = {
  berry: './art/dolls/doll-berry.webp',
  yuzu: './art/dolls/doll-yuzu.webp',
};

const CORE_CLAY_OVERRIDE_SLOTS: readonly DollLayerSlot[] = [
  'headwear',
  'hair_front',
  'hair_back',
  'neck',
  'dress',
  'top',
  'bottom',
  'shoes',
];

function isSignatureClayLook(
  dollId: string,
  layers: Record<string, string>
): boolean {
  if (!CLAY_DOLL_BASE_ASSET[dollId]) return false;
  const defLayers = DEFAULT_DOLL_OUTFITS[dollId]?.equippedLayers ?? {};
  for (const slot of CORE_CLAY_OVERRIDE_SLOTS) {
    const cur = layers[slot] || undefined;
    const base = defLayers[slot] || undefined;
    if (cur !== base) return false;
  }
  return true;
}

function getItemPalette(itemId: string): {
  c1: string;
  c2: string;
  c3: string;
  variant: string;
} {
  const def = DOLL_WARDROBE_BY_ID[itemId];
  return {
    c1: def?.primaryColor ?? def?.swatchColors[0] ?? '#A855F7',
    c2: def?.secondaryColor ?? def?.swatchColors[1] ?? '#FBCFE8',
    c3: def?.accentColor ?? '#FDE68A',
    variant: def?.styleVariant ?? 'default',
  };
}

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

const SWATCH_VIEWBOX_BY_SLOT: Readonly<Record<DollLayerSlot, string>> = {
  headwear: '92 14 328 232',
  hair_front: '142 78 228 184',
  hair_back: '92 78 328 340',
  eyewear: '156 144 200 116',
  neck: '184 238 144 92',
  dress: '148 254 216 176',
  top: '164 256 184 114',
  bottom: '164 320 184 108',
  shoes: '184 382 144 96',
  back_wing: '94 226 324 214',
  hand: '296 226 168 176',
  aura: '44 36 424 424',
};

/** Helper: crisp 4-point diamond star path centered at (cx, cy). */
function sparklePath(cx: number, cy: number, rOuter: number, rInner: number): string {
  return [
    `M ${cx} ${cy - rOuter}`,
    `Q ${cx + rInner} ${cy - rInner} ${cx + rOuter} ${cy}`,
    `Q ${cx + rInner} ${cy + rInner} ${cx} ${cy + rOuter}`,
    `Q ${cx - rInner} ${cy + rInner} ${cx - rOuter} ${cy}`,
    `Q ${cx - rInner} ${cy - rInner} ${cx} ${cy - rOuter} Z`,
  ].join(' ');
}

/** Helper: plump glossy heart path centered near (cx, cy) scaled by s. */
function heartPath(cx: number, cy: number, s: number): string {
  return [
    `M ${cx} ${cy + 9 * s}`,
    `C ${cx - 12 * s} ${cy + 2 * s}, ${cx - 13 * s} ${cy - 8 * s}, ${cx - 6 * s} ${cy - 10 * s}`,
    `C ${cx - 2 * s} ${cy - 11 * s}, ${cx} ${cy - 7 * s}, ${cx} ${cy - 5 * s}`,
    `C ${cx} ${cy - 7 * s}, ${cx + 2 * s} ${cy - 11 * s}, ${cx + 6 * s} ${cy - 10 * s}`,
    `C ${cx + 13 * s} ${cy - 8 * s}, ${cx + 12 * s} ${cy + 2 * s}, ${cx} ${cy + 9 * s} Z`,
  ].join(' ');
}

/** Helper: cute crescent moon path centered at (cx, cy) with radius r. */
function crescentPath(cx: number, cy: number, r: number): string {
  const x1 = cx + r * 0.32;
  const y1 = cy - r * 0.92;
  const x2 = cx + r * 0.32;
  const y2 = cy + r * 0.92;
  return `M ${x1} ${y1} A ${r} ${r} 0 1 0 ${x2} ${y2} A ${r * 0.76} ${r * 0.76} 0 1 1 ${x1} ${y1} Z`;
}

// ============================================================================
// SHARED SVG DEFS (uniquely namespaced per instance via useId)
// ============================================================================
function renderSharedDefs(uid: string, charDef: DollCharacterDef): React.ReactNode {
  const p = charDef.palette;
  return (
    <defs>
      <radialGradient id={`${uid}-skin`} cx="44%" cy="32%" r="68%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
        <stop offset="32%" stopColor={p.skin} />
        <stop offset="100%" stopColor={p.skinShadow} />
      </radialGradient>

      <radialGradient id={`${uid}-dango-body`} cx="40%" cy="28%" r="72%">
        <stop offset="0%" stopColor={charDef.id === 'nightcat' ? '#583F85' : '#F0FDFA'} />
        <stop offset="48%" stopColor={p.skin} />
        <stop offset="100%" stopColor={p.skinShadow} />
      </radialGradient>

      <radialGradient id={`${uid}-cheek`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={p.cheek} stopOpacity="0.62" />
        <stop offset="70%" stopColor={p.cheek} stopOpacity="0.22" />
        <stop offset="100%" stopColor={p.cheek} stopOpacity="0" />
      </radialGradient>

      <linearGradient id={`${uid}-eye-iris`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={p.eyeDeep} />
        <stop offset="52%" stopColor={p.eyeMain} />
        <stop offset="100%" stopColor={p.eyeAccent} />
      </linearGradient>

      <linearGradient id={`${uid}-berry-dark`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#352B52" />
        <stop offset="52%" stopColor="#1E1B2E" />
        <stop offset="100%" stopColor="#141122" />
      </linearGradient>

      <linearGradient id={`${uid}-berry-hair`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#261D3D" />
        <stop offset="58%" stopColor="#3B235E" />
        <stop offset="100%" stopColor="#A855F7" />
      </linearGradient>

      <linearGradient id={`${uid}-cream-hair`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FEF3C7" />
        <stop offset="55%" stopColor="#FCD34D" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>

      <linearGradient id={`${uid}-starry-hair`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#1E1B4B" />
        <stop offset="52%" stopColor="#4C1D95" />
        <stop offset="100%" stopColor="#C084FC" />
      </linearGradient>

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

      <linearGradient id={`${uid}-cream-silk`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="60%" stopColor="#FFFDF9" />
        <stop offset="100%" stopColor="#F3E8FF" />
      </linearGradient>

      <linearGradient id={`${uid}-nebula`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#C084FC" />
        <stop offset="52%" stopColor="#818CF8" />
        <stop offset="100%" stopColor="#38BDF8" />
      </linearGradient>

      <linearGradient id={`${uid}-mint`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#CCFBF1" />
        <stop offset="55%" stopColor="#5EEAD4" />
        <stop offset="100%" stopColor="#0D9488" />
      </linearGradient>

      <linearGradient id={`${uid}-amber-glass`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.92" />
        <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.82" />
        <stop offset="100%" stopColor="#B45309" stopOpacity="0.88" />
      </linearGradient>

      <linearGradient id={`${uid}-star-cape`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#4C1D95" stopOpacity="0.88" />
        <stop offset="55%" stopColor="#6D28D9" stopOpacity="0.72" />
        <stop offset="100%" stopColor="#A855F7" stopOpacity="0.48" />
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
        <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#1E1B2E" floodOpacity="0.16" />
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
// LAYER 1: GROUND SHADOW & BACK AURA HALO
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
          <path
            d={crescentPath(256, 54, 14)}
            fill={`url(#${uid}-gold)`}
            opacity="0.9"
          />
        </g>
      );
    default: {
      const { c1, c2, c3, variant } = getItemPalette(auraId);
      if (variant === 'aurora_ribbons') {
        return (
          <g data-layer="aura-back" data-item-id={auraId}>
            <circle cx="256" cy="256" r="204" fill={c1} opacity="0.16" />
            <path d="M 66 290 C 138 196, 374 196, 446 290" fill="none" stroke={c1} strokeWidth="14" strokeLinecap="round" opacity="0.34" />
            <path d="M 80 240 C 166 330, 346 330, 432 240" fill="none" stroke={c2} strokeWidth="10" strokeLinecap="round" opacity="0.38" />
            <ellipse cx="256" cy="256" rx="184" ry="72" fill="none" stroke={c3} strokeWidth="3" strokeDasharray="10 8" opacity="0.72" transform="rotate(-14 256 256)" />
          </g>
        );
      }
      if (variant === 'sakura_petals') {
        return (
          <g data-layer="aura-back" data-item-id={auraId}>
            <circle cx="256" cy="256" r="198" fill={c2} opacity="0.22" />
            <circle cx="256" cy="256" r="168" fill="none" stroke={c1} strokeWidth="2.4" strokeDasharray="7 9" opacity="0.58" />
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
          <ellipse cx="256" cy="260" rx="188" ry="70" fill="none" stroke={c1} strokeWidth="3.5" strokeDasharray="10 7" opacity="0.72" transform="rotate(-16 256 260)" />
          <ellipse cx="256" cy="260" rx="172" ry="58" fill="none" stroke={c2} strokeWidth="2.6" opacity="0.65" transform="rotate(14 256 260)" />
          <path d={crescentPath(256, 56, 13)} fill={c3} opacity="0.88" />
        </g>
      );
    }
  }
}

// ============================================================================
// LAYER 2: BACK WING / TAIL / CAPE
// ============================================================================
function renderBackWing(itemId: string | undefined, uid: string): React.ReactNode {
  if (!itemId) return null;
  switch (itemId) {
    case 'dw-back-bat-wings':
      return (
        <g data-layer="back_wing" data-item-id={itemId} filter={`url(#${uid}-soft-shadow)`}>
          {/* Left wing */}
          <path
            d="M 226 296 C 186 246, 132 248, 108 276 C 122 292, 120 310, 114 326 C 134 320, 152 330, 160 348 C 176 334, 198 334, 224 334 Z"
            fill={`url(#${uid}-berry-dark)`}
            stroke="#141122"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 218 302 C 184 266, 142 268, 124 284 C 135 296, 134 309, 130 318 C 146 314, 158 320, 165 332 C 178 322, 198 322, 218 324 Z"
            fill={`url(#${uid}-amethyst)`}
            opacity="0.72"
          />
          <path
            d="M 216 300 C 178 272, 148 276, 128 286"
            fill="none"
            stroke="#F9A8D4"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.75"
          />
          {/* Right wing */}
          <path
            d="M 286 296 C 326 246, 380 248, 404 276 C 390 292, 392 310, 398 326 C 378 320, 360 330, 352 348 C 336 334, 314 334, 288 334 Z"
            fill={`url(#${uid}-berry-dark)`}
            stroke="#141122"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 294 302 C 328 266, 370 268, 388 284 C 377 296, 378 309, 382 318 C 366 314, 354 320, 347 332 C 334 322, 314 322, 294 324 Z"
            fill={`url(#${uid}-amethyst)`}
            opacity="0.72"
          />
          <path
            d="M 296 300 C 334 272, 364 276, 384 286"
            fill="none"
            stroke="#F9A8D4"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.75"
          />
        </g>
      );

    case 'dw-back-heart-tail':
      return (
        <g data-layer="back_wing" data-item-id={itemId} filter={`url(#${uid}-soft-shadow)`}>
          <path
            d="M 264 366 C 328 388, 396 362, 388 312 C 384 286, 362 280, 354 294"
            fill="none"
            stroke="#1E1B2E"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M 264 366 C 328 388, 396 362, 388 312 C 384 286, 362 280, 354 294"
            fill="none"
            stroke="#A855F7"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.72"
          />
          <g transform="translate(352, 294) rotate(-24)">
            <path
              d={heartPath(0, 0, 1.9)}
              fill={`url(#${uid}-sakura)`}
              stroke="#2E1065"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <ellipse cx="-6" cy="-7" rx="4.5" ry="2.6" fill="#FFFFFF" opacity="0.75" />
          </g>
          <path d={sparklePath(398, 272, 8, 2.2)} fill="#FDE68A" />
          <path d={sparklePath(322, 310, 6, 1.8)} fill="#F472B6" />
        </g>
      );

    case 'dw-back-star-cape':
      return (
        <g data-layer="back_wing" data-item-id={itemId}>
          <path
            d="M 206 276 Q 154 334, 134 422 Q 196 444, 256 436 Q 316 444, 378 422 Q 358 334, 306 276 Z"
            fill={`url(#${uid}-star-cape)`}
            stroke="#3B0764"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M 140 412 Q 198 432, 256 424 Q 314 432, 372 412"
            fill="none"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="3.5"
            strokeDasharray="8 6"
            strokeLinecap="round"
          />
          <path d={sparklePath(172, 376, 8, 2)} fill="#FDE68A" opacity="0.92" />
          <path d={sparklePath(340, 384, 7, 1.8)} fill="#FDE68A" opacity="0.92" />
          <path d={sparklePath(162, 330, 5, 1.4)} fill="#F9A8D4" opacity="0.88" />
          <path d={sparklePath(348, 336, 5.5, 1.5)} fill="#E9D5FF" opacity="0.88" />
          <path d={crescentPath(330, 404, 7)} fill="#FDE68A" opacity="0.9" />
        </g>
      );

    default: {
      const { c1, c2, c3, variant } = getItemPalette(itemId);
      if (variant === 'fairy_wings') {
        return (
          <g data-layer="back_wing" data-item-id={itemId} filter={`url(#${uid}-soft-shadow)`}>
            <path d="M 228 292 C 174 226, 102 232, 110 292 C 116 322, 166 330, 224 322 Z" fill={c1} fillOpacity="0.78" stroke={c2} strokeWidth="3.5" />
            <path d="M 226 324 C 174 330, 126 364, 146 394 C 168 410, 206 378, 228 344 Z" fill={c2} fillOpacity="0.75" stroke={c1} strokeWidth="3" />
            <path d="M 284 292 C 338 226, 410 232, 402 292 C 396 322, 346 330, 288 322 Z" fill={c1} fillOpacity="0.78" stroke={c2} strokeWidth="3.5" />
            <path d="M 286 324 C 338 330, 386 364, 366 394 C 344 410, 306 378, 284 344 Z" fill={c2} fillOpacity="0.75" stroke={c1} strokeWidth="3" />
            <path d={sparklePath(148, 282, 8, 2.2)} fill={c3} />
            <path d={sparklePath(364, 282, 8, 2.2)} fill={c3} />
          </g>
        );
      }
      if (variant === 'angel_wings') {
        return (
          <g data-layer="back_wing" data-item-id={itemId} filter={`url(#${uid}-soft-shadow)`}>
            <path d="M 226 290 C 174 242, 116 254, 114 298 C 122 314, 134 320, 128 334 C 148 340, 164 346, 168 358 C 190 354, 210 344, 226 334 Z" fill={c1} stroke={c3} strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M 286 290 C 338 242, 396 254, 398 298 C 390 314, 378 320, 384 334 C 364 340, 348 346, 344 358 C 322 354, 302 344, 286 334 Z" fill={c1} stroke={c3} strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M 140 296 Q 176 286 212 308 M 372 296 Q 336 286 300 308" fill="none" stroke={c2} strokeWidth="4" strokeLinecap="round" opacity="0.82" />
            <path d={sparklePath(152, 276, 7, 2)} fill={c3} />
            <path d={sparklePath(360, 276, 7, 2)} fill={c3} />
          </g>
        );
      }
      if (variant === 'ribbon_bow_back') {
        return (
          <g data-layer="back_wing" data-item-id={itemId} filter={`url(#${uid}-soft-shadow)`}>
            <path d="M 226 316 C 170 278, 130 308, 152 346 C 174 366, 210 350, 228 334 Z" fill={c1} stroke="#2E1065" strokeWidth="3.5" />
            <path d="M 286 316 C 342 278, 382 308, 360 346 C 338 366, 302 350, 284 334 Z" fill={c1} stroke="#2E1065" strokeWidth="3.5" />
            <path d="M 220 340 L 178 424 L 204 416 L 234 350 Z" fill={c2} stroke="#2E1065" strokeWidth="3" />
            <path d="M 292 340 L 334 424 L 308 416 L 278 350 Z" fill={c2} stroke="#2E1065" strokeWidth="3" />
            <circle cx="176" cy="322" r="8" fill={c3} opacity="0.82" />
            <circle cx="336" cy="322" r="8" fill={c3} opacity="0.82" />
          </g>
        );
      }
      if (variant === 'heart_tail') {
        return (
          <g data-layer="back_wing" data-item-id={itemId} filter={`url(#${uid}-soft-shadow)`}>
            <path d="M 264 366 C 328 388, 396 362, 388 312 C 384 286, 362 280, 354 294" fill="none" stroke={c1} strokeWidth="11" strokeLinecap="round" />
            <path d="M 264 366 C 328 388, 396 362, 388 312 C 384 286, 362 280, 354 294" fill="none" stroke={c2} strokeWidth="4.5" strokeLinecap="round" />
            <g transform="translate(352, 294) rotate(-24)">
              <path d={heartPath(0, 0, 1.9)} fill={c2} stroke={c1} strokeWidth="3.5" strokeLinejoin="round" />
              <path d={sparklePath(0, -14, 6, 1.8)} fill={c3} />
            </g>
          </g>
        );
      }
      return (
        <g data-layer="back_wing" data-item-id={itemId} filter={`url(#${uid}-soft-shadow)`}>
          <path d="M 226 296 C 186 246, 132 248, 108 276 C 122 292, 120 310, 114 326 C 134 320, 152 330, 160 348 C 176 334, 198 334, 224 334 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M 218 302 C 184 266, 142 268, 124 284 C 135 296, 134 309, 130 318 C 146 314, 158 320, 165 332 C 178 322, 198 322, 218 324 Z" fill={c2} opacity="0.78" />
          <path d="M 286 296 C 326 246, 380 248, 404 276 C 390 292, 392 310, 398 326 C 378 320, 360 330, 352 348 C 336 334, 314 334, 288 334 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M 294 302 C 328 266, 370 268, 388 284 C 377 296, 378 309, 382 318 C 366 314, 354 320, 347 332 C 334 322, 314 322, 294 324 Z" fill={c2} opacity="0.78" />
          <path d={sparklePath(154, 282, 6, 1.8)} fill={c3} />
          <path d={sparklePath(358, 282, 6, 1.8)} fill={c3} />
        </g>
      );
    }
  }
}

// ============================================================================
// LAYER 3: HAIR BACK & FULL-HOOD BACK LINING
// ============================================================================
function renderHairBack(
  itemId: string | undefined,
  isHoodActive: boolean,
  uid: string
): React.ReactNode {
  if (!itemId) return null;
  switch (itemId) {
    case 'dw-hairb-twintails':
      return (
        <g data-layer="hair_back" data-item-id={itemId} data-hood-tucked={isHoodActive ? 'true' : 'false'}>
          {/* Upper crown volume (tucked strictly inside hood outline when isHoodActive) */}
          {!isHoodActive && (
            <ellipse
              cx="256"
              cy="176"
              rx="102"
              ry="96"
              fill={`url(#${uid}-berry-hair)`}
              stroke="#141122"
              strokeWidth="4"
            />
          )}
          {/* Left twin-tail */}
          <path
            d={
              isHoodActive
                ? 'M 178 216 C 146 232, 120 278, 118 336 C 117 372, 134 398, 152 394 C 144 374, 152 356, 166 346 C 166 312, 174 268, 188 234 Z'
                : 'M 170 176 C 122 194, 102 264, 108 338 C 111 378, 132 406, 154 396 C 144 374, 152 354, 170 342 C 166 300, 170 242, 184 202 Z'
            }
            fill={`url(#${uid}-berry-hair)`}
            stroke="#141122"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 140 276 C 128 310, 130 344, 140 368"
            fill="none"
            stroke="#C084FC"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.58"
          />
          {/* Right twin-tail */}
          <path
            d={
              isHoodActive
                ? 'M 334 216 C 366 232, 392 278, 394 336 C 395 372, 378 398, 360 394 C 368 374, 360 356, 346 346 C 346 312, 338 268, 324 234 Z'
                : 'M 342 176 C 390 194, 410 264, 404 338 C 401 378, 380 406, 358 396 C 368 374, 360 354, 342 342 C 346 300, 342 242, 328 202 Z'
            }
            fill={`url(#${uid}-berry-hair)`}
            stroke="#141122"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 372 276 C 384 310, 382 344, 372 368"
            fill="none"
            stroke="#C084FC"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.58"
          />
          {/* Sakura ribbon hair ties (only outside hood) */}
          {!isHoodActive && (
            <>
              <circle cx="164" cy="186" r="10" fill={`url(#${uid}-sakura)`} stroke="#2E1065" strokeWidth="3" />
              <circle cx="348" cy="186" r="10" fill={`url(#${uid}-sakura)`} stroke="#2E1065" strokeWidth="3" />
            </>
          )}
        </g>
      );

    case 'dw-hairb-cream-waves':
      return (
        <g data-layer="hair_back" data-item-id={itemId} data-hood-tucked={isHoodActive ? 'true' : 'false'}>
          <path
            d={
              isHoodActive
                ? 'M 176 218 C 154 268, 152 332, 168 376 C 188 396, 222 396, 256 392 C 290 396, 324 396, 344 376 C 360 332, 358 268, 336 218 Z'
                : 'M 156 172 C 138 242, 138 326, 160 378 C 184 402, 220 402, 256 396 C 292 402, 328 402, 352 378 C 374 326, 374 242, 356 172 C 350 106, 310 80, 256 80 C 202 80, 162 106, 156 172 Z'
            }
            fill={`url(#${uid}-cream-hair)`}
            stroke="#78350F"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 176 286 C 168 320, 174 352, 190 374"
            fill="none"
            stroke="#FFFBEB"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.65"
          />
          <path
            d="M 336 286 C 344 320, 338 352, 322 374"
            fill="none"
            stroke="#FFFBEB"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.65"
          />
        </g>
      );

    case 'dw-hairb-short-bob':
      return (
        <g data-layer="hair_back" data-item-id={itemId} data-hood-tucked={isHoodActive ? 'true' : 'false'}>
          <path
            d={
              isHoodActive
                ? 'M 174 212 C 166 244, 174 274, 200 282 L 312 282 C 338 274, 346 244, 338 212 Z'
                : 'M 156 172 C 146 226, 158 274, 196 286 L 316 286 C 354 274, 366 226, 356 172 C 350 108, 312 82, 256 82 C 200 82, 162 108, 156 172 Z'
            }
            fill={`url(#${uid}-berry-hair)`}
            stroke="#141122"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 172 224 C 170 250, 180 266, 198 274"
            fill="none"
            stroke="#F472B6"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.52"
          />
          <path
            d="M 340 224 C 342 250, 332 266, 314 274"
            fill="none"
            stroke="#F472B6"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.52"
          />
        </g>
      );

    case 'dw-hairb-starry-braids':
      return (
        <g data-layer="hair_back" data-item-id={itemId} data-hood-tucked={isHoodActive ? 'true' : 'false'}>
          {!isHoodActive && (
            <ellipse
              cx="256"
              cy="176"
              rx="102"
              ry="94"
              fill={`url(#${uid}-starry-hair)`}
              stroke="#141122"
              strokeWidth="4"
            />
          )}
          {/* Left braid segments */}
          {[0, 1, 2, 3, 4].map((idx) => (
            <ellipse
              key={`lb-${idx}`}
              cx={164 - idx * 3}
              cy={240 + idx * 32}
              rx={16 - idx * 0.8}
              ry={20}
              fill={`url(#${uid}-starry-hair)`}
              stroke="#141122"
              strokeWidth="3.5"
              transform={`rotate(${idx % 2 === 0 ? -12 : 12} ${164 - idx * 3} ${240 + idx * 32})`}
            />
          ))}
          {/* Right braid segments */}
          {[0, 1, 2, 3, 4].map((idx) => (
            <ellipse
              key={`rb-${idx}`}
              cx={348 + idx * 3}
              cy={240 + idx * 32}
              rx={16 - idx * 0.8}
              ry={20}
              fill={`url(#${uid}-starry-hair)`}
              stroke="#141122"
              strokeWidth="3.5"
              transform={`rotate(${idx % 2 === 0 ? 12 : -12} ${348 + idx * 3} ${240 + idx * 32})`}
            />
          ))}
          {/* Interlaced starlight gold ribbon + end star clips */}
          <path
            d="M 172 246 Q 152 266 168 288 Q 148 312 162 338 Q 144 362 154 384"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M 340 246 Q 360 266 344 288 Q 364 312 350 338 Q 368 362 358 384"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d={sparklePath(152, 392, 10, 3)} fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="1.5" />
          <path d={sparklePath(360, 392, 10, 3)} fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="1.5" />
        </g>
      );

    default: {
      const { c1, c2, c3, variant } = getItemPalette(itemId);
      if (variant === 'high_ponytail') {
        return (
          <g data-layer="hair_back" data-item-id={itemId} data-hood-tucked={isHoodActive ? 'true' : 'false'}>
            {!isHoodActive && (
              <>
                <ellipse cx="256" cy="176" rx="100" ry="92" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" />
                <path d="M 278 102 C 350 94, 404 166, 396 276 C 392 326, 372 362, 348 352 C 360 318, 358 264, 336 226 C 326 184, 302 138, 272 118 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" strokeLinejoin="round" />
                <path d="M 358 186 C 372 226, 374 276, 362 318" fill="none" stroke={c2} strokeWidth="5" strokeLinecap="round" opacity="0.72" />
                <circle cx="294" cy="112" r="12" fill={c3} stroke="#1E1B2E" strokeWidth="2.8" />
              </>
            )}
            {isHoodActive && (
              <path d="M 180 218 L 332 218 L 324 276 L 188 276 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.5" />
            )}
          </g>
        );
      }
      if (variant === 'odango_buns') {
        return (
          <g data-layer="hair_back" data-item-id={itemId} data-hood-tucked={isHoodActive ? 'true' : 'false'}>
            {!isHoodActive && (
              <>
                <circle cx="158" cy="120" r="36" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" />
                <circle cx="354" cy="120" r="36" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" />
                <path d="M 142 146 Q 162 158 180 144 M 332 144 Q 350 158 370 146" fill="none" stroke={c3} strokeWidth="5.5" strokeLinecap="round" />
                <ellipse cx="256" cy="178" rx="100" ry="90" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" />
              </>
            )}
            <path d="M 176 218 C 166 254, 178 282, 208 288 L 304 288 C 334 282, 346 254, 336 218 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.5" />
          </g>
        );
      }
      if (variant === 'short_bob') {
        return (
          <g data-layer="hair_back" data-item-id={itemId} data-hood-tucked={isHoodActive ? 'true' : 'false'}>
            <path
              d={
                isHoodActive
                  ? 'M 174 212 C 166 244, 174 274, 200 282 L 312 282 C 338 274, 346 244, 338 212 Z'
                  : 'M 156 172 C 146 226, 158 274, 196 286 L 316 286 C 354 274, 366 226, 356 172 C 350 108, 312 82, 256 82 C 200 82, 162 108, 156 172 Z'
              }
              fill={c1}
              stroke="#1E1B2E"
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <path d="M 172 224 C 170 250, 180 266, 198 274 M 340 224 C 342 250, 332 266, 314 274" fill="none" stroke={c2} strokeWidth="4" strokeLinecap="round" opacity="0.65" />
          </g>
        );
      }
      if (variant === 'starry_braids') {
        return (
          <g data-layer="hair_back" data-item-id={itemId} data-hood-tucked={isHoodActive ? 'true' : 'false'}>
            {!isHoodActive && (
              <ellipse cx="256" cy="176" rx="102" ry="94" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" />
            )}
            {[0, 1, 2, 3, 4].map((idx) => (
              <React.Fragment key={`vb-${idx}`}>
                <ellipse cx={164 - idx * 3} cy={240 + idx * 32} rx={16 - idx * 0.8} ry={20} fill={idx % 2 === 0 ? c1 : c2} stroke="#1E1B2E" strokeWidth="3.2" />
                <ellipse cx={348 + idx * 3} cy={240 + idx * 32} rx={16 - idx * 0.8} ry={20} fill={idx % 2 === 0 ? c1 : c2} stroke="#1E1B2E" strokeWidth="3.2" />
              </React.Fragment>
            ))}
            <path d={sparklePath(152, 392, 9, 2.8)} fill={c3} stroke="#1E1B2E" strokeWidth="1.5" />
            <path d={sparklePath(360, 392, 9, 2.8)} fill={c3} stroke="#1E1B2E" strokeWidth="1.5" />
          </g>
        );
      }
      if (variant === 'twintails') {
        return (
          <g data-layer="hair_back" data-item-id={itemId} data-hood-tucked={isHoodActive ? 'true' : 'false'}>
            {!isHoodActive && (
              <ellipse cx="256" cy="176" rx="102" ry="94" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" />
            )}
            <path
              d={
                isHoodActive
                  ? 'M 178 216 C 146 232, 120 278, 118 336 C 117 372, 134 398, 152 394 C 144 374, 152 356, 166 346 C 166 312, 174 268, 188 234 Z'
                  : 'M 170 176 C 122 194, 102 264, 108 338 C 111 378, 132 406, 154 396 C 144 374, 152 354, 170 342 C 166 300, 170 242, 184 202 Z'
              }
              fill={c1}
              stroke="#1E1B2E"
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <path
              d={
                isHoodActive
                  ? 'M 334 216 C 366 232, 392 278, 394 336 C 395 372, 378 398, 360 394 C 368 374, 360 356, 346 346 C 346 312, 338 268, 324 234 Z'
                  : 'M 342 176 C 390 194, 410 264, 404 338 C 401 378, 380 406, 358 396 C 368 374, 360 354, 342 342 C 346 300, 342 242, 328 202 Z'
              }
              fill={c1}
              stroke="#1E1B2E"
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <path d="M 140 276 C 128 310, 130 344, 140 368 M 372 276 C 384 310, 382 344, 372 368" fill="none" stroke={c2} strokeWidth="4.5" strokeLinecap="round" opacity="0.72" />
            {!isHoodActive && (
              <>
                <circle cx="164" cy="186" r="10" fill={c3} stroke="#1E1B2E" strokeWidth="2.6" />
                <circle cx="348" cy="186" r="10" fill={c3} stroke="#1E1B2E" strokeWidth="2.6" />
              </>
            )}
          </g>
        );
      }
      return (
        <g data-layer="hair_back" data-item-id={itemId} data-hood-tucked={isHoodActive ? 'true' : 'false'}>
          <path
            d={
              isHoodActive
                ? 'M 176 218 C 154 268, 152 332, 168 376 C 188 396, 222 396, 256 392 C 290 396, 324 396, 344 376 C 360 332, 358 268, 336 218 Z'
                : 'M 156 172 C 138 242, 138 326, 160 378 C 184 402, 220 402, 256 396 C 292 402, 328 402, 352 378 C 374 326, 374 242, 356 172 C 350 106, 310 80, 256 80 C 202 80, 162 106, 156 172 Z'
            }
            fill={c1}
            stroke="#1E1B2E"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <path d="M 176 286 C 168 320, 174 352, 190 374 M 336 286 C 344 320, 338 352, 322 374" fill="none" stroke={c2} strokeWidth="5" strokeLinecap="round" opacity="0.72" />
          <path d={sparklePath(186, 360, 6, 1.8)} fill={c3} />
          <path d={sparklePath(326, 360, 6, 1.8)} fill={c3} />
        </g>
      );
    }
  }
}

/** Layer 3 back lining for full devil/bunny hoods so they wrap around the head with depth. */
function renderFullHoodBackLining(
  headwearId: string | undefined,
  isDango: boolean,
  uid: string
): React.ReactNode {
  if (!headwearId) return null;
  const hwDef = DOLL_WARDROBE_BY_ID[headwearId];
  if (!hwDef?.isFullHood) return null;
  const fillVal =
    headwearId === 'dw-head-devil-hood'
      ? `url(#${uid}-berry-dark)`
      : hwDef.primaryColor ?? `url(#${uid}-berry-dark)`;
  if (isDango) {
    return (
      <g data-layer="hood-back-lining" data-item-id={headwearId}>
        <ellipse
          cx="256"
          cy="266"
          rx="126"
          ry="116"
          fill={fillVal}
          stroke="#141122"
          strokeWidth="4.5"
        />
      </g>
    );
  }
  return (
    <g data-layer="hood-back-lining" data-item-id={headwearId}>
      <path
        d="M 152 178 C 150 112, 196 82, 256 82 C 316 82, 362 112, 360 178 C 358 228, 336 266, 294 274 L 218 274 C 176 266, 154 228, 152 178 Z"
        fill={fillVal}
        stroke="#141122"
        strokeWidth="4.5"
      />
    </g>
  );
}

// ============================================================================
// LAYER 4: BODY BASE (CHIBI GIRL & DANGO)
// ============================================================================
function renderChibiBodyBase(
  charDef: DollCharacterDef,
  isHeld: boolean,
  uid: string
): React.ReactNode {
  const outline = charDef.palette.outline;
  return (
    <g data-layer="body_base" data-doll-body="chibi_girl">
      {/* Legs */}
      <g className={isHeld ? 'pd-held-legs' : undefined}>
        <rect
          x="222"
          y="376"
          width="26"
          height="68"
          rx="13"
          fill={`url(#${uid}-skin)`}
          stroke={outline}
          strokeWidth="3.5"
        />
        <rect
          x="264"
          y="376"
          width="26"
          height="68"
          rx="13"
          fill={`url(#${uid}-skin)`}
          stroke={outline}
          strokeWidth="3.5"
        />
      </g>

      {/* Arms */}
      <path
        d="M 214 282 C 194 300, 182 322, 178 344 C 176 355, 190 360, 198 350 C 206 334, 214 316, 224 302 Z"
        fill={`url(#${uid}-skin)`}
        stroke={outline}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M 298 282 C 318 300, 334 318, 342 336 C 346 346, 334 356, 324 348 C 314 334, 304 316, 290 302 Z"
        fill={`url(#${uid}-skin)`}
        stroke={outline}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Base Torso (with clean minimalist cream slip underneath so unequipped stays cute) */}
      <path
        d="M 218 274 C 216 310, 214 352, 212 384 C 234 392, 278 392, 300 384 C 298 352, 296 310, 294 274 Z"
        fill={`url(#${uid}-cream-silk)`}
        stroke={outline}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Neck */}
      <rect
        x="243"
        y="246"
        width="26"
        height="34"
        rx="11"
        fill={`url(#${uid}-skin)`}
        stroke={outline}
        strokeWidth="3.5"
      />
      {/* Chin shadow on neck */}
      <ellipse cx="256" cy="260" rx="12" ry="5" fill={charDef.palette.skinShadow} opacity="0.85" />

      {/* Ears */}
      <ellipse
        cx="166"
        cy="196"
        rx="11"
        ry="15"
        fill={`url(#${uid}-skin)`}
        stroke={outline}
        strokeWidth="3.5"
      />
      <ellipse
        cx="346"
        cy="196"
        rx="11"
        ry="15"
        fill={`url(#${uid}-skin)`}
        stroke={outline}
        strokeWidth="3.5"
      />

      {/* Chibi Head Silhouette */}
      <path
        d="M 256 96 C 314 96, 348 134, 346 188 C 345 228, 314 256, 256 258 C 198 256, 167 228, 166 188 C 164 134, 198 96, 256 96 Z"
        fill={`url(#${uid}-skin)`}
        stroke={outline}
        strokeWidth="4"
      />
      {/* Subtle clay specular dome shine on forehead */}
      <ellipse cx="222" cy="128" rx="22" ry="9" fill="#FFFFFF" opacity="0.38" transform="rotate(-14 222 128)" />

      {/* Plump Cheeks Blush */}
      <ellipse cx="192" cy="218" rx="18" ry="10" fill={`url(#${uid}-cheek)`} />
      <ellipse cx="320" cy="218" rx="18" ry="10" fill={`url(#${uid}-cheek)`} />
      <path d="M 186 218 L 191 214 M 194 219 L 199 215" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.72" />
      <path d="M 314 218 L 319 214 M 322 219 L 327 215" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.72" />
    </g>
  );
}

function renderDangoBodyBase(
  charDef: DollCharacterDef,
  isHoodActive: boolean,
  isHeld: boolean,
  uid: string
): React.ReactNode {
  const outline = charDef.palette.outline;
  const isNightCat = charDef.id === 'nightcat';

  return (
    <g data-layer="body_base" data-doll-body="dango">
      {/* Cute little bounce feet */}
      <g className={isHeld ? 'pd-held-legs' : undefined}>
        <ellipse
          cx="214"
          cy="424"
          rx="24"
          ry="14"
          fill={charDef.palette.skinShadow}
          stroke={outline}
          strokeWidth="4"
        />
        <ellipse
          cx="298"
          cy="424"
          rx="24"
          ry="14"
          fill={charDef.palette.skinShadow}
          stroke={outline}
          strokeWidth="4"
        />
      </g>

      {/* Top ears / star sprout (hidden gracefully when full hood wraps head) */}
      {!isHoodActive &&
        (isNightCat ? (
          <g>
            {/* Left plush devil-cat ear */}
            <path
              d="M 174 206 C 162 158, 174 128, 194 124 C 214 134, 224 156, 228 184 Z"
              fill={`url(#${uid}-dango-body)`}
              stroke={outline}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <path
              d="M 182 192 C 176 164, 184 146, 195 142 C 206 149, 212 164, 214 182 Z"
              fill={`url(#${uid}-sakura)`}
            />
            {/* Right plush devil-cat ear */}
            <path
              d="M 338 206 C 350 158, 338 128, 318 124 C 298 134, 288 156, 284 184 Z"
              fill={`url(#${uid}-dango-body)`}
              stroke={outline}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <path
              d="M 330 192 C 336 164, 328 146, 317 142 C 306 149, 300 164, 298 182 Z"
              fill={`url(#${uid}-sakura)`}
            />
          </g>
        ) : (
          <g>
            <path
              d="M 256 162 C 254 138, 260 124, 270 116"
              fill="none"
              stroke={outline}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d={sparklePath(272, 112, 13, 4.2)}
              fill={`url(#${uid}-gold)`}
              stroke={outline}
              strokeWidth="2.5"
            />
          </g>
        ))}

      {/* Main plump 2.5D mochi clay dome */}
      <path
        d="M 256 160 C 328 160, 372 214, 372 294 C 372 374, 328 424, 256 424 C 184 424, 140 374, 140 294 C 140 214, 184 160, 256 160 Z"
        fill={`url(#${uid}-dango-body)`}
        stroke={outline}
        strokeWidth="4.5"
      />

      {/* Clay top highlight */}
      <ellipse
        cx="216"
        cy="204"
        rx="34"
        ry="15"
        fill="#FFFFFF"
        opacity={isNightCat ? 0.16 : 0.55}
        transform="rotate(-18 216 204)"
      />

      {/* NightCat crescent forehead emblem + soft belly patch */}
      {isNightCat && (
        <>
          <ellipse cx="256" cy="364" rx="58" ry="42" fill="#4C3575" opacity="0.55" />
          <path d={crescentPath(256, 214, 10)} fill={`url(#${uid}-gold)`} />
          <path
            d="M 164 294 L 184 296 M 166 306 L 184 305 M 348 294 L 328 296 M 346 306 L 328 305"
            stroke="#C084FC"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.7"
          />
        </>
      )}

      {/* Stubby little mochi paws */}
      <ellipse
        cx="154"
        cy="326"
        rx="20"
        ry="15"
        fill={`url(#${uid}-dango-body)`}
        stroke={outline}
        strokeWidth="4"
        transform="rotate(-24 154 326)"
      />
      <ellipse
        cx="358"
        cy="326"
        rx="20"
        ry="15"
        fill={`url(#${uid}-dango-body)`}
        stroke={outline}
        strokeWidth="4"
        transform="rotate(24 358 326)"
      />

      {/* Soft blush cheeks */}
      <ellipse cx="192" cy="298" rx="19" ry="10" fill={`url(#${uid}-cheek)`} />
      <ellipse cx="320" cy="298" rx="19" ry="10" fill={`url(#${uid}-cheek)`} />
    </g>
  );
}

// ============================================================================
// LAYER 5: DYNAMIC 5-EXPRESSION FACE
// ============================================================================
function renderExpressionFace(
  charDef: DollCharacterDef,
  expression: DollExpression,
  animateIdle: boolean,
  uid: string
): React.ReactNode {
  const isDango = charDef.bodyType === 'dango';
  const dy = isDango ? 80 : 0;
  const outline = charDef.palette.outline;
  const isNightCat = charDef.id === 'nightcat';
  const lashColor = isNightCat ? '#E9D5FF' : outline;
  const mouthStroke = isNightCat ? '#FBCFE8' : '#831843';
  const blinkClass =
    animateIdle && expression !== 'sleep' && expression !== 'wink' ? 'pd-blink-eyes' : undefined;

  const renderOpenGemEye = (cx: number, cy: number, starry: boolean) => (
    <g>
      {/* White sclera soft crescent */}
      <ellipse cx={cx} cy={cy} rx="16.5" ry="18.5" fill="#FFFFFF" />
      {/* Multi-stop glossy iris */}
      <ellipse cx={cx} cy={cy + 1} rx="13.5" ry="16" fill={`url(#${uid}-eye-iris)`} />
      {/* Deep pupil */}
      <ellipse cx={cx} cy={cy + 1} rx="7.5" ry="9" fill={charDef.palette.eyeDeep} />
      {/* Lower luminous crescent */}
      <path
        d={`M ${cx - 8} ${cy + 9} Q ${cx} ${cy + 15} ${cx + 8} ${cy + 9}`}
        fill="none"
        stroke={charDef.palette.eyeAccent}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.88"
      />
      {/* Glossy main & secondary highlights */}
      <circle cx={cx - 5.5} cy={cy - 6} r="4.8" fill="#FFFFFF" />
      <circle cx={cx + 5.5} cy={cy + 5.5} r="2.2" fill="#FFFFFF" opacity="0.92" />
      {/* Starry diamond glint */}
      {starry && (
        <path
          d={sparklePath(cx, cy, 8.5, 2.4)}
          fill="#FEF9C3"
          stroke="#F59E0B"
          strokeWidth="0.9"
        />
      )}
      {/* Curved upper lash */}
      <path
        d={`M ${cx - 18} ${cy - 6} Q ${cx} ${cy - 22} ${cx + 18} ${cy - 6}`}
        fill="none"
        stroke={lashColor}
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </g>
  );

  const renderClosedArcEye = (cx: number, cy: number, mode: 'wink' | 'sleep') =>
    mode === 'wink' ? (
      <path
        d={`M ${cx - 15} ${cy + 2} Q ${cx} ${cy - 12} ${cx + 15} ${cy + 2}`}
        fill="none"
        stroke={lashColor}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    ) : (
      <path
        d={`M ${cx - 15} ${cy + 2} Q ${cx} ${cy + 12} ${cx + 15} ${cy + 2}`}
        fill="none"
        stroke={lashColor}
        strokeWidth="4"
        strokeLinecap="round"
      />
    );

  return (
    <g data-layer="expression_face" data-expression={expression} transform={`translate(0, ${dy})`}>
      {/* Eyebrows (chibi_girl only; dango looks cuter without heavy brows) */}
      {!isDango && (
        <g stroke={outline} strokeWidth="2.8" strokeLinecap="round" fill="none" opacity="0.85">
          {expression === 'think' ? (
            <>
              <path d="M 200 165 Q 216 158 230 164" />
              <path d="M 282 161 Q 296 153 312 161" />
            </>
          ) : expression === 'sleep' ? (
            <>
              <path d="M 200 167 Q 216 164 230 167" />
              <path d="M 282 167 Q 296 164 312 167" />
            </>
          ) : (
            <>
              <path d="M 200 164 Q 216 157 230 163" />
              <path d="M 282 163 Q 296 157 312 164" />
            </>
          )}
        </g>
      )}

      {/* Eyes */}
      <g className={blinkClass} style={{ transformOrigin: `256px 194px` }}>
        {expression === 'sleep' ? (
          <>
            {renderClosedArcEye(216, 194, 'sleep')}
            {renderClosedArcEye(296, 194, 'sleep')}
          </>
        ) : expression === 'wink' ? (
          <>
            {renderOpenGemEye(216, 194, false)}
            {renderClosedArcEye(296, 194, 'wink')}
          </>
        ) : expression === 'starry' ? (
          <>
            {renderOpenGemEye(216, 194, true)}
            {renderOpenGemEye(296, 194, true)}
          </>
        ) : expression === 'think' ? (
          <g transform="translate(3, -3)">
            {renderOpenGemEye(216, 194, false)}
            {renderOpenGemEye(296, 194, false)}
          </g>
        ) : (
          <>
            {renderOpenGemEye(216, 194, false)}
            {renderOpenGemEye(296, 194, false)}
          </>
        )}
      </g>

      {/* Tiny soft nose dot (chibi_girl) */}
      {!isDango && <circle cx="256" cy="213" r="1.8" fill={charDef.palette.skinShadow} />}

      {/* Mouth */}
      {expression === 'happy' && (
        <path
          d="M 244 227 Q 250 234 256 227 Q 262 234 268 227"
          fill="none"
          stroke={mouthStroke}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {expression === 'wink' && (
        <path
          d="M 245 225 Q 256 240 267 225 Z"
          fill="#F472B6"
          stroke={mouthStroke}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      )}
      {expression === 'starry' && (
        <path
          d="M 244 225 Q 256 242 268 225 Q 256 228 244 225 Z"
          fill="#F472B6"
          stroke={mouthStroke}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      )}
      {expression === 'sleep' && (
        <g>
          <path
            d="M 250 229 Q 256 234 262 229"
            fill="none"
            stroke={mouthStroke}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {/* Peaceful sleep bubble + clean geometric Z letters (zero emoji) */}
          <circle cx="272" cy="228" r="7" fill="#E0F2FE" opacity="0.72" stroke="#93C5FD" strokeWidth="1.8" />
          <circle cx="270" cy="226" r="2" fill="#FFFFFF" opacity="0.88" />
          <g className={animateIdle ? 'pd-zzz' : undefined} fill="#A855F7" fontWeight="800">
            <text x="344" y="152" fontSize="18">
              Z
            </text>
            <text x="364" y="132" fontSize="14" opacity="0.8">
              z
            </text>
          </g>
        </g>
      )}
      {expression === 'think' && (
        <g>
          <path
            d="M 248 231 Q 256 227 264 230"
            fill="none"
            stroke={mouthStroke}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="348" cy="146" r="5" fill="#E9D5FF" stroke="#A855F7" strokeWidth="2" />
          <circle cx="362" cy="132" r="8" fill="#FAF5FF" stroke="#A855F7" strokeWidth="2" />
        </g>
      )}
    </g>
  );
}

// ============================================================================
// LAYER 6: SHOES & SOCKS (CHIBI GIRL)
// ============================================================================
function renderShoes(itemId: string | undefined, isHeld: boolean, uid: string): React.ReactNode {
  if (!itemId) return null;
  const wrapClass = isHeld ? 'pd-held-legs' : undefined;

  switch (itemId) {
    case 'dw-shoe-mary-jane':
      return (
        <g data-layer="shoes" data-item-id={itemId} className={wrapClass}>
          {/* Left & Right cream lace socks */}
          {[221, 263].map((x, idx) => (
            <g key={`mj-${idx}`}>
              <rect
                x={x}
                y="398"
                width="28"
                height="44"
                rx="8"
                fill={`url(#${uid}-cream-silk)`}
                stroke="#2E1065"
                strokeWidth="3"
              />
              {/* Scalloped lace sock top */}
              <path
                d={`M ${x} 402 Q ${x + 7} 394 ${x + 14} 402 Q ${x + 21} 394 ${x + 28} 402`}
                fill="#FFFFFF"
                stroke="#C084FC"
                strokeWidth="2"
              />
              {/* Chunky blackberry platform Mary Jane */}
              <path
                d={`M ${x - 7} 444 C ${x - 7} 430, ${x + 35} 430, ${x + 35} 444 L ${x + 35} 456 C ${x + 35} 462, ${x - 7} 462, ${x - 7} 456 Z`}
                fill={`url(#${uid}-berry-dark)`}
                stroke="#141122"
                strokeWidth="3.5"
              />
              {/* Platform sole stripe */}
              <line x1={x - 5} y1="454" x2={x + 33} y2="454" stroke="#A855F7" strokeWidth="2.5" />
              {/* Mary Jane ankle strap + pink heart buckle */}
              <rect x={x - 2} y="432" width="32" height="6" rx="3" fill="#2E1065" stroke="#141122" strokeWidth="2" />
              <path d={heartPath(x + 14, 436, 0.45)} fill="#F472B6" />
              {/* Specular glossy toe highlight */}
              <ellipse cx={x + 8} cy="444" rx="6" ry="2.5" fill="#FFFFFF" opacity="0.45" />
            </g>
          ))}
        </g>
      );

    case 'dw-shoe-cream-cloud':
      return (
        <g data-layer="shoes" data-item-id={itemId} className={wrapClass}>
          {[221, 263].map((x, idx) => (
            <g key={`cc-${idx}`}>
              {/* Peach-cream striped cozy socks */}
              <rect x={x} y="398" width="28" height="44" rx="8" fill="#FFFDF9" stroke="#78350F" strokeWidth="3" />
              <line x1={x + 2} y1="410" x2={x + 26} y2="410" stroke="#F9A8D4" strokeWidth="4" />
              <line x1={x + 2} y1="422" x2={x + 26} y2="422" stroke="#FDE68A" strokeWidth="4" />
              {/* Cloud puff shoes */}
              <path
                d={`M ${x - 8} 446 C ${x - 8} 431, ${x + 36} 431, ${x + 36} 446 C ${x + 36} 461, ${x - 8} 461, ${x - 8} 446 Z`}
                fill="#FFFDF9"
                stroke="#78350F"
                strokeWidth="3.5"
              />
              {/* Fluffy cloud rim puffs */}
              <circle cx={x + 4} cy="435" r="7" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="2" />
              <circle cx={x + 14} cy="433" r="8" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="2" />
              <circle cx={x + 24} cy="435" r="7" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="2" />
              {/* Blush sole */}
              <path d={`M ${x - 6} 454 Q ${x + 14} 460 ${x + 34} 454`} fill="none" stroke="#F472B6" strokeWidth="4" strokeLinecap="round" />
            </g>
          ))}
        </g>
      );

    case 'dw-shoe-star-boots':
      return (
        <g data-layer="shoes" data-item-id={itemId} className={wrapClass}>
          {[219, 261].map((x, idx) => (
            <g key={`sb-${idx}`}>
              <path
                d={`M ${x + 1} 404 L ${x + 31} 404 L ${x + 34} 444 C ${x + 38} 448, ${x + 38} 461, ${x + 30} 461 L ${x - 4} 461 C ${x - 10} 461, ${x - 10} 448, ${x - 2} 444 Z`}
                fill={`url(#${uid}-starry-hair)`}
                stroke="#141122"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              {/* Gold crisscross laces */}
              <path
                d={`M ${x + 9} 414 L ${x + 23} 422 M ${x + 23} 414 L ${x + 9} 422 M ${x + 9} 426 L ${x + 23} 434 M ${x + 23} 426 L ${x + 9} 434`}
                stroke="#FDE68A"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path d={sparklePath(x + 16, 408, 6, 1.8)} fill="#FDE68A" />
              <line x1={x - 6} y1="454" x2={x + 34} y2="454" stroke="#141122" strokeWidth="4" strokeLinecap="round" />
            </g>
          ))}
        </g>
      );

    default: {
      const { c1, c2, c3, variant } = getItemPalette(itemId);
      const isTallBoot = variant === 'lace_boots';
      return (
        <g data-layer="shoes" data-item-id={itemId} className={isHeld ? 'pd-held-legs' : undefined}>
          {[221, 263].map((x) => (
            <g key={`vshoe-${x}`}>
              <rect
                x={x}
                y={isTallBoot ? 392 : 400}
                width="28"
                height={isTallBoot ? 34 : 26}
                rx="8"
                fill={isTallBoot ? c1 : c2}
                stroke="#1E1B2E"
                strokeWidth="3"
              />
              <path
                d={`M ${x - 6} 426 Q ${x + 14} 418 ${x + 34} 426 L ${x + 34} 448 Q ${x + 14} 458 ${x - 6} 448 Z`}
                fill={c1}
                stroke="#1E1B2E"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <line x1={x - 5} y1="450" x2={x + 33} y2="450" stroke={c2} strokeWidth="4" strokeLinecap="round" />
              {variant === 'ribbon_ballet' && (
                <path d={`M ${x + 4} 404 L ${x + 24} 420 M ${x + 24} 404 L ${x + 4} 420`} stroke={c1} strokeWidth="2.8" strokeLinecap="round" />
              )}
              <circle cx={x + 14} cy="434" r="4.5" fill={c3} stroke="#1E1B2E" strokeWidth="1.4" />
            </g>
          ))}
        </g>
      );
    }
  }
}

// ============================================================================
// LAYER 7: BOTTOM (CHIBI GIRL)
// ============================================================================
function renderBottom(itemId: string | undefined, uid: string): React.ReactNode {
  if (!itemId) return null;
  switch (itemId) {
    case 'dw-bot-puff-skirt':
      return (
        <g data-layer="bottom" data-item-id={itemId}>
          {/* Cream lace under-hem */}
          <path
            d="M 186 394 Q 198 408 210 396 Q 222 409 236 397 Q 256 410 276 397 Q 290 409 302 396 Q 314 408 326 394 L 316 376 L 196 376 Z"
            fill="#FFFDF9"
            stroke="#A855F7"
            strokeWidth="2.5"
          />
          {/* Lower tier blackberry-plum puff skirt */}
          <path
            d="M 218 336 L 294 336 C 314 352, 326 376, 328 394 C 282 404, 230 404, 184 394 C 186 376, 198 352, 218 336 Z"
            fill={`url(#${uid}-berry-dark)`}
            stroke="#141122"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Upper tier ruffled peplum */}
          <path
            d="M 218 336 L 294 336 C 306 348, 314 362, 316 372 C 296 379, 276 375, 256 380 C 236 375, 216 379, 196 372 C 198 362, 206 348, 218 336 Z"
            fill={`url(#${uid}-amethyst)`}
            stroke="#2E1065"
            strokeWidth="3"
          />
          {/* Waistband + tiny pink bow */}
          <rect x="216" y="332" width="80" height="10" rx="5" fill="#1E1B2E" stroke="#141122" strokeWidth="2.5" />
          <path d={heartPath(256, 338, 0.55)} fill="#F472B6" />
        </g>
      );

    case 'dw-bot-plaid-skirt':
      return (
        <g data-layer="bottom" data-item-id={itemId}>
          <path
            d="M 218 334 L 294 334 L 324 396 Q 256 408 188 396 Z"
            fill="#A855F7"
            stroke="#2E1065"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Tartan plaid grid stripes */}
          <g stroke="#FBCFE8" strokeWidth="2.5" opacity="0.65">
            <line x1="202" y1="364" x2="310" y2="364" />
            <line x1="194" y1="382" x2="318" y2="382" />
            <line x1="234" y1="336" x2="218" y2="397" />
            <line x1="256" y1="336" x2="256" y2="401" />
            <line x1="278" y1="336" x2="294" y2="397" />
          </g>
          <g stroke="#2E1065" strokeWidth="2" opacity="0.5">
            <line x1="224" y1="336" x2="204" y2="396" />
            <line x1="245" y1="336" x2="236" y2="399" />
            <line x1="267" y1="336" x2="276" y2="399" />
            <line x1="288" y1="336" x2="308" y2="396" />
          </g>
          {/* Waistband + gold hip chain */}
          <rect x="216" y="330" width="80" height="10" rx="4" fill="#2E1065" stroke="#141122" strokeWidth="2.5" />
          <path d="M 284 340 Q 298 358 310 352" fill="none" stroke="#FDE68A" strokeWidth="2.8" strokeDasharray="3 2" />
          <path d={sparklePath(298, 356, 6, 1.8)} fill="#FDE68A" />
        </g>
      );

    case 'dw-bot-starry-shorts':
      return (
        <g data-layer="bottom" data-item-id={itemId}>
          {/* Left & right puffy bloomer legs */}
          <path
            d="M 218 334 L 256 334 L 256 390 C 234 402, 202 396, 196 376 C 194 358, 204 342, 218 334 Z"
            fill={`url(#${uid}-starry-hair)`}
            stroke="#141122"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M 294 334 L 256 334 L 256 390 C 278 402, 310 396, 316 376 C 318 358, 308 342, 294 334 Z"
            fill={`url(#${uid}-starry-hair)`}
            stroke="#141122"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Gold cuffs & pink bows */}
          <path d="M 204 384 Q 228 394 252 386" fill="none" stroke="#FDE68A" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 260 386 Q 284 394 308 384" fill="none" stroke="#FDE68A" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="206" cy="382" r="5" fill="#F472B6" />
          <circle cx="306" cy="382" r="5" fill="#F472B6" />
          <path d={sparklePath(226, 362, 5.5, 1.6)} fill="#FDE68A" />
          <path d={sparklePath(286, 366, 5.5, 1.6)} fill="#FDE68A" />
          <rect x="216" y="330" width="80" height="10" rx="5" fill="#1E1B4B" stroke="#141122" strokeWidth="2.5" />
        </g>
      );

    default: {
      const { c1, c2, c3, variant } = getItemPalette(itemId);
      if (variant === 'pumpkin_shorts' || variant === 'ribbon_culottes') {
        return (
          <g data-layer="bottom" data-item-id={itemId}>
            <path d="M 218 334 L 256 334 L 256 390 C 234 402, 202 396, 196 376 C 194 358, 204 342, 218 334 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
            <path d="M 294 334 L 256 334 L 256 390 C 278 402, 310 396, 316 376 C 318 358, 308 342, 294 334 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
            <path d="M 204 384 Q 228 394 252 386 M 260 386 Q 284 394 308 384" fill="none" stroke={c2} strokeWidth="3.5" strokeLinecap="round" />
            <rect x="216" y="330" width="80" height="10" rx="5" fill={c2} stroke="#1E1B2E" strokeWidth="2.4" />
            <path d={sparklePath(256, 336, 6, 1.8)} fill={c3} />
          </g>
        );
      }
      if (variant === 'plaid_skirt') {
        return (
          <g data-layer="bottom" data-item-id={itemId}>
            <path d="M 218 334 L 294 334 L 324 396 Q 256 408 188 396 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
            <g stroke={c2} strokeWidth="2.5" opacity="0.72">
              <line x1="202" y1="364" x2="310" y2="364" />
              <line x1="194" y1="382" x2="318" y2="382" />
              <line x1="234" y1="336" x2="218" y2="397" />
              <line x1="256" y1="336" x2="256" y2="401" />
              <line x1="278" y1="336" x2="294" y2="397" />
            </g>
            <rect x="216" y="330" width="80" height="10" rx="4" fill={c2} stroke="#1E1B2E" strokeWidth="2.4" />
            <path d={sparklePath(298, 354, 6, 1.8)} fill={c3} />
          </g>
        );
      }
      return (
        <g data-layer="bottom" data-item-id={itemId}>
          <path d="M 186 394 Q 204 408 222 396 Q 240 409 256 397 Q 272 409 290 396 Q 308 408 326 394 L 316 376 L 196 376 Z" fill={c2} stroke={c1} strokeWidth="2.4" />
          <path d="M 218 336 L 294 336 C 314 352, 326 376, 328 394 C 282 404, 230 404, 184 394 C 186 376, 198 352, 218 336 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
          <path d="M 218 336 L 294 336 C 306 348, 314 362, 316 372 C 296 379, 276 375, 256 380 C 236 375, 216 379, 196 372 C 198 362, 206 348, 218 336 Z" fill={c2} opacity="0.86" stroke="#1E1B2E" strokeWidth="2.6" />
          <rect x="216" y="332" width="80" height="10" rx="5" fill={c1} stroke="#1E1B2E" strokeWidth="2.4" />
          <path d={heartPath(256, 338, 0.58)} fill={c3} />
        </g>
      );
    }
  }
}

// ============================================================================
// LAYER 8: TOP OR DRESS (CHIBI GIRL)
// ============================================================================
function renderTopOrDress(
  dressId: string | undefined,
  topId: string | undefined,
  uid: string
): React.ReactNode {
  if (dressId) {
    switch (dressId) {
      case 'dw-dress-devil-princess':
        return (
          <g data-layer="dress" data-item-id={dressId}>
            {/* Puff sleeves */}
            <ellipse cx="206" cy="292" rx="18" ry="16" fill={`url(#${uid}-berry-dark)`} stroke="#141122" strokeWidth="3.5" />
            <ellipse cx="306" cy="292" rx="18" ry="16" fill={`url(#${uid}-berry-dark)`} stroke="#141122" strokeWidth="3.5" />
            <path d="M 192 300 Q 206 310 218 300" fill="none" stroke="#FFFDF9" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 294 300 Q 306 310 320 300" fill="none" stroke="#FFFDF9" strokeWidth="3.5" strokeLinecap="round" />

            {/* White scalloped lace petticoat under-hem */}
            <path
              d="M 176 398 Q 190 416 206 402 Q 222 418 238 404 Q 256 420 274 404 Q 290 418 306 402 Q 322 416 336 398 L 322 374 L 190 374 Z"
              fill="#FFFDF9"
              stroke="#C084FC"
              strokeWidth="2.5"
            />
            {/* Multi-tier voluminous princess skirt */}
            <path
              d="M 218 332 L 294 332 C 322 352, 336 378, 338 400 C 284 412, 228 412, 174 400 C 176 378, 190 352, 218 332 Z"
              fill={`url(#${uid}-berry-dark)`}
              stroke="#141122"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* Lavender inner tulle swag */}
            <path
              d="M 218 334 L 294 334 C 310 352, 318 370, 320 384 C 296 394, 276 382, 256 394 C 236 382, 216 394, 192 384 C 194 370, 202 352, 218 334 Z"
              fill={`url(#${uid}-amethyst)`}
              opacity="0.82"
              stroke="#2E1065"
              strokeWidth="2.8"
            />
            {/* Fitted velvet bodice + cream lace ruffled bib */}
            <path
              d="M 218 274 L 294 274 L 296 336 L 216 336 Z"
              fill={`url(#${uid}-berry-dark)`}
              stroke="#141122"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path
              d="M 234 274 L 278 274 L 272 328 L 240 328 Z"
              fill={`url(#${uid}-cream-silk)`}
              stroke="#C084FC"
              strokeWidth="2.2"
            />
            {/* Delicate lavender corset lacing */}
            <path
              d="M 244 288 L 268 298 M 268 288 L 244 298 M 244 304 L 268 314 M 268 304 L 244 314"
              stroke="#A855F7"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Plump sakura satin waist bow */}
            <path d="M 256 336 L 236 324 C 228 330, 228 344, 238 348 Z" fill={`url(#${uid}-sakura)`} stroke="#831843" strokeWidth="2.5" />
            <path d="M 256 336 L 276 324 C 284 330, 284 344, 274 348 Z" fill={`url(#${uid}-sakura)`} stroke="#831843" strokeWidth="2.5" />
            <path d="M 250 342 L 240 368 M 262 342 L 272 368" stroke="#F472B6" strokeWidth="5" strokeLinecap="round" />
            <circle cx="256" cy="336" r="7" fill="#FBCFE8" stroke="#831843" strokeWidth="2.5" />
          </g>
        );

      case 'dw-dress-star-sailor':
        return (
          <g data-layer="dress" data-item-id={dressId}>
            {/* Short sailor sleeves */}
            <path d="M 218 276 L 194 304 L 214 314 L 224 296 Z" fill="#1E3A8A" stroke="#141122" strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M 294 276 L 318 304 L 298 314 L 288 296 Z" fill="#1E3A8A" stroke="#141122" strokeWidth="3.5" strokeLinejoin="round" />
            {/* Pleated starry navy skirt */}
            <path
              d="M 218 332 L 294 332 L 330 402 Q 256 414 182 402 Z"
              fill="#1E3A8A"
              stroke="#141122"
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            {/* Twin starlight gold skirt border bands */}
            <path d="M 188 392 Q 256 404 324 392" fill="none" stroke="#FDE68A" strokeWidth="3.5" />
            <path d="M 193 383 Q 256 395 319 383" fill="none" stroke="#FDE68A" strokeWidth="2" />
            {/* Cream sailor bodice */}
            <path
              d="M 218 274 L 294 274 L 294 334 L 218 334 Z"
              fill={`url(#${uid}-cream-silk)`}
              stroke="#141122"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Deep navy sailor collar with double gold trim */}
            <path
              d="M 214 274 L 256 312 L 298 274 L 288 268 L 256 294 L 224 268 Z"
              fill="#1E3A8A"
              stroke="#141122"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path d="M 222 276 L 256 305 L 290 276" fill="none" stroke="#FDE68A" strokeWidth="2.5" />
            {/* Sakura ribbon tie + gold crescent */}
            <path d="M 256 302 L 240 294 L 242 310 Z M 256 302 L 272 294 L 270 310 Z" fill={`url(#${uid}-sakura)`} stroke="#831843" strokeWidth="2" />
            <path d="M 252 306 L 246 326 M 260 306 L 266 326" stroke="#F472B6" strokeWidth="4.5" strokeLinecap="round" />
            <path d={crescentPath(256, 303, 4.5)} fill="#FDE68A" />
          </g>
        );

      case 'dw-dress-cream-puff':
        return (
          <g data-layer="dress" data-item-id={dressId}>
            {/* Ruffle shoulder caps */}
            <ellipse cx="208" cy="288" rx="16" ry="13" fill="#FFFDF9" stroke="#B45309" strokeWidth="3" />
            <ellipse cx="304" cy="288" rx="16" ry="13" fill="#FFFDF9" stroke="#B45309" strokeWidth="3" />
            {/* Bottom cake-tier cream skirt */}
            <path
              d="M 216 322 L 296 322 C 320 344, 334 374, 336 400 Q 256 416 176 400 C 178 374, 192 344, 216 322 Z"
              fill={`url(#${uid}-cream-silk)`}
              stroke="#92400E"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Peach scallop middle ruffle */}
            <path
              d="M 192 368 Q 208 380 224 368 Q 240 380 256 368 Q 272 380 288 368 Q 304 380 320 368"
              fill="none"
              stroke="#F9A8D4"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Bodice */}
            <path
              d="M 218 274 L 294 274 L 296 328 L 216 328 Z"
              fill="#FFFBEB"
              stroke="#92400E"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* High-waist peach satin sash */}
            <rect x="215" y="316" width="82" height="12" rx="6" fill={`url(#${uid}-sakura)`} stroke="#9D174D" strokeWidth="2.5" />
            <circle cx="256" cy="322" r="6" fill="#FEF3C7" stroke="#9D174D" strokeWidth="2" />
            {/* Tiny golden star hem accents */}
            <path d={sparklePath(214, 392, 5.5, 1.6)} fill="#F59E0B" />
            <path d={sparklePath(256, 396, 6, 1.8)} fill="#F59E0B" />
            <path d={sparklePath(298, 392, 5.5, 1.6)} fill="#F59E0B" />
          </g>
        );

      default: {
        const { c1, c2, c3, variant } = getItemPalette(dressId);
        const isLongGown = variant === 'starlight_gown' || variant === 'princess_lace';
        return (
          <g data-layer="dress" data-item-id={dressId}>
            <ellipse cx="204" cy="292" rx="18" ry="16" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
            <ellipse cx="308" cy="292" rx="18" ry="16" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
            <path
              d={
                isLongGown
                  ? 'M 172 408 Q 194 422 216 410 Q 236 422 256 410 Q 276 422 296 410 Q 318 422 340 408 L 326 386 L 186 386 Z'
                  : 'M 182 396 Q 202 410 222 398 Q 240 410 256 398 Q 272 410 290 398 Q 310 410 330 396 L 318 378 L 194 378 Z'
              }
              fill={c2}
              stroke="#1E1B2E"
              strokeWidth="2.6"
            />
            <path
              d={
                isLongGown
                  ? 'M 218 274 L 294 274 L 300 326 C 324 348, 338 380, 342 408 C 288 420, 224 420, 170 408 C 174 380, 188 348, 212 326 Z'
                  : 'M 218 274 L 294 274 L 298 326 C 318 346, 330 374, 332 396 C 284 408, 228 408, 180 396 C 182 374, 194 346, 214 326 Z'
              }
              fill={c1}
              stroke="#1E1B2E"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {variant === 'sailor_dress' ? (
              <path d="M 216 274 L 256 312 L 296 274 Z" fill={c2} stroke="#1E1B2E" strokeWidth="2.6" />
            ) : (
              <path d="M 232 276 L 280 276 L 290 388 Q 256 396 222 388 Z" fill={c2} opacity="0.88" stroke={c1} strokeWidth="2" />
            )}
            <rect x="214" y="324" width="84" height="12" rx="6" fill={c2} stroke="#1E1B2E" strokeWidth="2.4" />
            <path d={heartPath(256, 330, 0.72)} fill={c3} stroke="#1E1B2E" strokeWidth="1.6" />
            <path d={sparklePath(214, 378, 6, 1.8)} fill={c3} />
            <path d={sparklePath(298, 378, 6, 1.8)} fill={c3} />
          </g>
        );
      }
    }
  }

  if (topId) {
    switch (topId) {
      case 'dw-top-devil-tee':
        return (
          <g data-layer="top" data-item-id={topId}>
            {/* Puffed blackberry short sleeves */}
            <ellipse cx="206" cy="292" rx="17" ry="15" fill={`url(#${uid}-berry-dark)`} stroke="#141122" strokeWidth="3.5" />
            <ellipse cx="306" cy="292" rx="17" ry="15" fill={`url(#${uid}-berry-dark)`} stroke="#141122" strokeWidth="3.5" />
            {/* Fitted blackberry bodice */}
            <path
              d="M 218 274 L 294 274 L 296 340 Q 256 348 216 340 Z"
              fill={`url(#${uid}-berry-dark)`}
              stroke="#141122"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Cream lace collar trim */}
            <path
              d="M 232 275 Q 244 288 256 286 Q 268 288 280 275"
              fill="none"
              stroke="#FFFDF9"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* Chest amethyst crystal heart + tiny mini-wings graphic */}
            <path
              d="M 241 312 C 231 304, 224 308, 228 318 C 233 316, 238 318, 241 318 Z"
              fill="#C084FC"
            />
            <path
              d="M 271 312 C 281 304, 288 308, 284 318 C 279 316, 274 318, 271 318 Z"
              fill="#C084FC"
            />
            <path d={heartPath(256, 314, 1.15)} fill={`url(#${uid}-sakura)`} stroke="#E9D5FF" strokeWidth="1.8" />
          </g>
        );

      case 'dw-top-nebula-hoodie':
        return (
          <g data-layer="top" data-item-id={topId}>
            {/* Relaxed nebula sleeves */}
            <path
              d="M 218 274 C 194 288, 180 314, 178 336 L 198 342 C 204 326, 212 310, 222 298 Z"
              fill={`url(#${uid}-nebula)`}
              stroke="#312E81"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path
              d="M 294 274 C 318 288, 332 314, 334 336 L 314 342 C 308 326, 300 310, 290 298 Z"
              fill={`url(#${uid}-nebula)`}
              stroke="#312E81"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Cozy boxy hoodie torso */}
            <path
              d="M 214 274 L 298 274 L 304 344 Q 256 352 208 344 Z"
              fill={`url(#${uid}-nebula)`}
              stroke="#312E81"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Front pocket */}
            <path
              d="M 232 322 L 280 322 L 286 340 Q 256 346 226 340 Z"
              fill="#4C1D95"
              opacity="0.28"
              stroke="#E9D5FF"
              strokeWidth="2"
            />
            {/* Drawstrings + crescent emblem */}
            <path d="M 246 278 L 244 304 M 266 278 L 268 304" stroke="#FFFDF9" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="244" cy="305" r="2.6" fill="#FDE68A" />
            <circle cx="268" cy="305" r="2.6" fill="#FDE68A" />
            <path d={crescentPath(256, 306, 8)} fill="#FDE68A" />
            <path d={sparklePath(263, 301, 4.5, 1.3)} fill="#FFFDF9" />
          </g>
        );

      case 'dw-top-cream-cardigan':
        return (
          <g data-layer="top" data-item-id={topId}>
            {/* Long cozy knit sleeves */}
            <path
              d="M 218 276 C 194 292, 182 316, 179 336 L 198 342 C 204 326, 212 312, 222 298 Z"
              fill="#FEF3C7"
              stroke="#92400E"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path
              d="M 294 276 C 318 292, 330 316, 333 336 L 314 342 C 308 326, 300 312, 290 298 Z"
              fill="#FEF3C7"
              stroke="#92400E"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Cardigan body */}
            <path
              d="M 216 274 L 296 274 L 300 342 Q 256 348 212 342 Z"
              fill="#FFFBEB"
              stroke="#92400E"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Peter-Pan lace collar */}
            <path
              d="M 230 274 C 232 292, 248 294, 256 284 C 264 294, 280 292, 282 274 Z"
              fill="#FFFFFF"
              stroke="#F472B6"
              strokeWidth="2.4"
            />
            {/* Center knit placket & star-gold buttons */}
            <line x1="256" y1="286" x2="256" y2="342" stroke="#D97706" strokeWidth="2" />
            <circle cx="256" cy="298" r="3.8" fill="#FDE68A" stroke="#92400E" strokeWidth="1.5" />
            <circle cx="256" cy="314" r="3.8" fill="#F9A8D4" stroke="#92400E" strokeWidth="1.5" />
            <circle cx="256" cy="330" r="3.8" fill="#FDE68A" stroke="#92400E" strokeWidth="1.5" />
          </g>
        );

      default: {
        const { c1, c2, c3, variant } = getItemPalette(topId);
        const longSleeves = variant === 'nebula_hoodie' || variant === 'knit_cardigan';
        return (
          <g data-layer="top" data-item-id={topId}>
            {longSleeves ? (
              <>
                <path d="M 218 274 C 194 288, 180 314, 178 336 L 198 342 C 204 326, 212 310, 222 298 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
                <path d="M 294 274 C 318 288, 332 314, 334 336 L 314 342 C 308 326, 300 310, 290 298 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
              </>
            ) : (
              <>
                <ellipse cx="205" cy="292" rx="17" ry="15" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
                <ellipse cx="307" cy="292" rx="17" ry="15" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
              </>
            )}
            <path d="M 216 274 L 296 274 L 300 342 Q 256 350 212 342 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
            {variant === 'capelet_top' && (
              <path d="M 214 274 L 298 274 L 318 314 Q 256 326 194 314 Z" fill={c2} stroke="#1E1B2E" strokeWidth="2.8" />
            )}
            {variant === 'sailor_blouse' && (
              <path d="M 220 274 L 256 308 L 292 274 Z" fill={c2} stroke="#1E1B2E" strokeWidth="2.4" />
            )}
            {variant !== 'capelet_top' && variant !== 'sailor_blouse' && (
              <path d="M 230 274 Q 256 292 282 274" fill="none" stroke={c2} strokeWidth="4" strokeLinecap="round" />
            )}
            <path d={sparklePath(256, 314, 8, 2.4)} fill={c3} stroke="#1E1B2E" strokeWidth="1.4" />
          </g>
        );
      }
    }
  }

  return null;
}

// ============================================================================
// LAYER 9: NECK ACCESSORIES
// ============================================================================
function renderNeck(itemId: string | undefined, isDango: boolean, uid: string): React.ReactNode {
  if (!itemId) return null;
  const transform = isDango ? 'translate(256, 344) scale(1.16) translate(-256, -272)' : undefined;

  let content: React.ReactNode = null;
  switch (itemId) {
    case 'dw-neck-lace-choker':
      content = (
        <g>
          {/* Scalloped lace bottom edge */}
          <path
            d="M 230 274 Q 237 284 244 276 Q 250 286 256 277 Q 262 286 268 276 Q 275 284 282 274"
            fill="#FAF5FF"
            stroke="#A855F7"
            strokeWidth="2"
          />
          {/* Velvet choker band */}
          <path
            d="M 228 264 Q 256 276 284 264 L 284 274 Q 256 286 228 274 Z"
            fill={`url(#${uid}-berry-dark)`}
            stroke="#141122"
            strokeWidth="2.8"
          />
          {/* Faceted amethyst crystal heart pendant */}
          <circle cx="256" cy="278" r="3.2" fill="#FDE68A" />
          <path
            d={heartPath(256, 289, 1.05)}
            fill={`url(#${uid}-amethyst)`}
            stroke="#FDE68A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <ellipse cx="252" cy="285" rx="3" ry="1.8" fill="#FFFFFF" opacity="0.72" />
        </g>
      );
      break;

    case 'dw-neck-peach-bow':
      content = (
        <g>
          {/* Ribbon tails */}
          <path d="M 250 276 L 234 304 L 246 300 L 254 278 Z" fill={`url(#${uid}-sakura)`} stroke="#831843" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M 262 276 L 278 304 L 266 300 L 258 278 Z" fill={`url(#${uid}-sakura)`} stroke="#831843" strokeWidth="2.4" strokeLinejoin="round" />
          {/* Double satin bow loops */}
          <path
            d="M 254 272 L 222 258 C 212 266, 214 284, 228 286 L 254 276 Z"
            fill={`url(#${uid}-sakura)`}
            stroke="#831843"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M 258 272 L 290 258 C 300 266, 298 284, 284 286 L 258 276 Z"
            fill={`url(#${uid}-sakura)`}
            stroke="#831843"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Inner cream highlights */}
          <path d="M 244 273 L 226 266 M 268 273 L 286 266" stroke="#FFFDF9" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
          {/* Pearl knot */}
          <circle cx="256" cy="274" r="8" fill="#FFFDF9" stroke="#831843" strokeWidth="2.5" />
          <circle cx="254" cy="272" r="2.6" fill="#FDE68A" />
        </g>
      );
      break;

    case 'dw-neck-sun-scarf':
      content = (
        <g>
          {/* Fluttering scarf tail */}
          <path
            d="M 268 274 C 284 290, 294 308, 298 324 L 276 322 C 272 308, 266 292, 256 280 Z"
            fill="#FB923C"
            stroke="#7C2D12"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <line x1="274" y1="304" x2="292" y2="306" stroke="#FEF3C7" strokeWidth="4" />
          {/* Wrapped plush collar */}
          <path
            d="M 222 262 C 242 274, 270 274, 290 262 C 296 274, 290 288, 278 288 C 260 294, 252 294, 234 288 C 222 288, 216 274, 222 262 Z"
            fill="#FB923C"
            stroke="#7C2D12"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path d="M 234 274 Q 256 284 278 274" fill="none" stroke="#FEF3C7" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      );
      break;

    default: {
      const { c1, c2, c3, variant } = getItemPalette(itemId);
      if (variant === 'cozy_scarf') {
        content = (
          <g>
            <path d="M 222 258 C 234 276, 278 276, 290 258 C 294 274, 290 288, 280 292 C 266 298, 246 298, 232 292 C 222 288, 218 274, 222 258 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3" />
            <path d="M 264 282 L 284 282 L 288 322 L 266 322 Z" fill={c1} stroke="#1E1B2E" strokeWidth="2.8" />
            <path d="M 234 274 Q 256 284 278 274" fill="none" stroke={c2} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="277" cy="316" r="5" fill={c3} />
          </g>
        );
      } else if (variant === 'pearl_necklace') {
        content = (
          <g>
            {[232, 240, 248, 256, 264, 272, 280].map((px, i) => (
              <circle
                key={`prl-${px}`}
                cx={px}
                cy={268 + Math.sin((i / 6) * Math.PI) * 10}
                r="4.2"
                fill={i % 2 === 0 ? c1 : c2}
                stroke="#1E1B2E"
                strokeWidth="1.5"
              />
            ))}
            <path d={sparklePath(256, 288, 7.5, 2.2)} fill={c3} stroke="#1E1B2E" strokeWidth="1.5" />
          </g>
        );
      } else if (variant === 'bell_collar') {
        content = (
          <g>
            <rect x="230" y="262" width="52" height="12" rx="6" fill={c1} stroke="#1E1B2E" strokeWidth="2.8" />
            <circle cx="256" cy="282" r="9" fill={c2} stroke="#1E1B2E" strokeWidth="2.4" />
            <line x1="250" y1="284" x2="262" y2="284" stroke="#1E1B2E" strokeWidth="2" strokeLinecap="round" />
            <circle cx="256" cy="284" r="2.2" fill={c3} />
          </g>
        );
      } else if (variant === 'ribbon_bow') {
        content = (
          <g>
            <path d="M 254 274 L 236 306 L 246 302 L 256 280 Z" fill={c2} stroke="#1E1B2E" strokeWidth="2.2" />
            <path d="M 258 274 L 276 306 L 266 302 L 256 280 Z" fill={c2} stroke="#1E1B2E" strokeWidth="2.2" />
            <path d="M 254 276 C 234 260, 220 272, 224 284 C 228 294, 244 290, 254 280 Z" fill={c1} stroke="#1E1B2E" strokeWidth="2.8" />
            <path d="M 258 276 C 278 260, 292 272, 288 284 C 284 294, 268 290, 258 280 Z" fill={c1} stroke="#1E1B2E" strokeWidth="2.8" />
            <circle cx="256" cy="278" r="7" fill={c3} stroke="#1E1B2E" strokeWidth="2.2" />
          </g>
        );
      } else {
        content = (
          <g>
            <rect x="232" y="262" width="48" height="11" rx="5.5" fill={c1} stroke="#1E1B2E" strokeWidth="2.8" />
            <path d={heartPath(256, 282, 0.9)} fill={c2} stroke={c3} strokeWidth="2" />
          </g>
        );
      }
      break;
    }
  }

  return (
    <g data-layer="neck" data-item-id={itemId} transform={transform}>
      {content}
    </g>
  );
}

// ============================================================================
// LAYER 10: HAIR FRONT / BANGS (CHIBI GIRL)
// ============================================================================
function renderHairFront(itemId: string | undefined, uid: string): React.ReactNode {
  if (!itemId) return null;
  switch (itemId) {
    case 'dw-hairf-sweet-bangs':
      return (
        <g data-layer="hair_front" data-item-id={itemId}>
          {/* Main forehead crown & choppy sweet bangs (strictly above eye center y=194) */}
          <path
            d="M 164 178 C 166 116, 206 90, 256 90 C 306 90, 346 116, 348 178 C 344 198, 342 222, 336 236 C 328 222, 326 196, 324 170 L 310 176 L 302 152 L 284 174 L 272 150 L 256 175 L 240 150 L 228 174 L 210 152 L 202 176 L 188 170 C 186 196, 184 222, 176 236 C 170 222, 168 198, 164 178 Z"
            fill={`url(#${uid}-berry-hair)`}
            stroke="#141122"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          {/* Glossy anime hair halo shine */}
          <path
            d="M 196 132 Q 222 122 246 130 M 268 130 Q 292 122 316 132"
            fill="none"
            stroke="#E9D5FF"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.58"
          />
        </g>
      );

    case 'dw-hairf-cream-curls':
      return (
        <g data-layer="hair_front" data-item-id={itemId}>
          <path
            d="M 164 180 C 166 114, 206 88, 256 88 C 306 88, 346 114, 348 180 C 346 208, 340 232, 330 242 C 324 224, 324 198, 320 170 C 302 172, 280 166, 260 150 C 258 164, 254 168, 250 150 C 230 166, 210 172, 192 170 C 188 198, 188 224, 182 242 C 172 232, 166 208, 164 180 Z"
            fill={`url(#${uid}-cream-hair)`}
            stroke="#78350F"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <path
            d="M 200 130 Q 228 118 250 128 M 266 128 Q 290 118 314 130"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity="0.65"
          />
        </g>
      );

    case 'dw-hairf-starry-hime':
      return (
        <g data-layer="hair_front" data-item-id={itemId}>
          {/* Classic sleek hime cut: crisp cheek-level sidelocks + straight bangs */}
          <path
            d="M 164 182 C 166 114, 206 88, 256 88 C 306 88, 346 114, 348 182 L 348 242 L 326 242 L 324 166 L 296 168 L 288 156 L 280 168 L 232 168 L 224 156 L 216 168 L 188 166 L 186 242 L 164 242 Z"
            fill={`url(#${uid}-starry-hair)`}
            stroke="#141122"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <path
            d="M 196 134 Q 256 118 316 134"
            fill="none"
            stroke="#C084FC"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.62"
          />
          <path d={sparklePath(226, 146, 5.5, 1.5)} fill="#FDE68A" opacity="0.88" />
          <path d={sparklePath(288, 148, 4.5, 1.3)} fill="#F9A8D4" opacity="0.88" />
        </g>
      );

    default: {
      const { c1, c2, c3, variant } = getItemPalette(itemId);
      if (variant === 'hime_cut') {
        return (
          <g data-layer="hair_front" data-item-id={itemId}>
            <path d="M 164 182 C 166 114, 206 88, 256 88 C 306 88, 346 114, 348 182 L 348 242 L 326 242 L 324 166 L 296 168 L 288 156 L 280 168 L 232 168 L 224 156 L 216 168 L 188 166 L 186 242 L 164 242 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
            <path d="M 196 134 Q 256 118 316 134" fill="none" stroke={c2} strokeWidth="4.8" strokeLinecap="round" opacity="0.72" />
            <path d={sparklePath(224, 146, 5.5, 1.6)} fill={c3} />
            <path d={sparklePath(288, 148, 5, 1.4)} fill={c3} />
          </g>
        );
      }
      if (variant === 'side_swept' || variant === 'braid_bangs') {
        return (
          <g data-layer="hair_front" data-item-id={itemId}>
            <path d="M 164 180 C 166 114, 206 88, 256 88 C 306 88, 346 114, 348 180 C 344 206, 338 232, 330 240 C 324 218, 322 192, 318 168 C 286 172, 248 160, 214 146 C 206 162, 198 170, 188 172 C 186 196, 184 222, 176 238 C 170 220, 166 198, 164 180 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
            <path d="M 196 130 Q 256 116 316 130" fill="none" stroke={c2} strokeWidth="5" strokeLinecap="round" opacity="0.68" />
            {variant === 'braid_bangs' && (
              <>
                <circle cx="292" cy="148" r="6" fill={c2} stroke="#1E1B2E" strokeWidth="2" />
                <path d={sparklePath(306, 154, 7, 2)} fill={c3} />
              </>
            )}
          </g>
        );
      }
      return (
        <g data-layer="hair_front" data-item-id={itemId}>
          <path d="M 164 178 C 166 116, 206 90, 256 90 C 306 90, 346 116, 348 178 C 344 198, 342 222, 336 236 C 328 222, 326 196, 324 170 L 310 176 L 302 152 L 284 174 L 272 150 L 256 175 L 240 150 L 228 174 L 210 152 L 202 176 L 188 170 C 186 196, 184 222, 176 236 C 170 222, 168 198, 164 178 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M 196 132 Q 222 122 246 130 M 268 130 Q 292 122 316 132" fill="none" stroke={c2} strokeWidth="5" strokeLinecap="round" opacity="0.68" />
        </g>
      );
    }
  }
}

// ============================================================================
// LAYER 11: EYEWEAR & FACE ACCESSORIES
// ============================================================================
function renderEyewear(itemId: string | undefined, isDango: boolean, uid: string): React.ReactNode {
  if (!itemId) return null;
  const dy = isDango ? 80 : 0;

  let content: React.ReactNode = null;
  switch (itemId) {
    case 'dw-eye-heart-shades':
      content = (
        <g>
          {/* Delicate bridge & side temples */}
          <path d="M 244 190 Q 256 184 268 190" fill="none" stroke="#FFFDF9" strokeWidth="4" strokeLinecap="round" />
          <path d="M 186 188 L 168 190 M 326 188 L 344 190" stroke="#FFFDF9" strokeWidth="4" strokeLinecap="round" />
          {/* Left heart lens */}
          <path
            d={heartPath(216, 198, 2.35)}
            fill={`url(#${uid}-sakura)`}
            fillOpacity="0.72"
            stroke="#FFFDF9"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d="M 202 186 L 214 198" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
          {/* Right heart lens */}
          <path
            d={heartPath(296, 198, 2.35)}
            fill={`url(#${uid}-sakura)`}
            fillOpacity="0.72"
            stroke="#FFFDF9"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d="M 282 186 L 294 198" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
        </g>
      );
      break;

    case 'dw-eye-round-glasses':
      content = (
        <g>
          <path d="M 240 194 Q 256 188 272 194" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="3.5" />
          <path d="M 192 192 L 170 190 M 320 192 L 342 190" stroke={`url(#${uid}-gold)`} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="216" cy="194" r="24" fill="#E0F2FE" fillOpacity="0.22" stroke={`url(#${uid}-gold)`} strokeWidth="3.8" />
          <circle cx="296" cy="194" r="24" fill="#E0F2FE" fillOpacity="0.22" stroke={`url(#${uid}-gold)`} strokeWidth="3.8" />
          <path d="M 202 182 Q 208 176 216 178" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.78" />
          <path d="M 282 182 Q 288 176 296 178" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.78" />
        </g>
      );
      break;

    case 'dw-eye-star-bandage':
      content = (
        <g transform="translate(314, 218) rotate(-14)">
          <rect
            x="-17"
            y="-8.5"
            width="34"
            height="17"
            rx="8.5"
            fill="#FBCFE8"
            stroke="#DB2777"
            strokeWidth="2.2"
          />
          <rect x="-7" y="-7.5" width="14" height="15" rx="3" fill="#FFFDF9" opacity="0.88" />
          <path d={sparklePath(0, 0, 5.5, 1.7)} fill="#F59E0B" />
          <circle cx="-11.5" cy="-2.5" r="1.2" fill="#DB2777" opacity="0.55" />
          <circle cx="-11.5" cy="2.5" r="1.2" fill="#DB2777" opacity="0.55" />
          <circle cx="11.5" cy="-2.5" r="1.2" fill="#DB2777" opacity="0.55" />
          <circle cx="11.5" cy="2.5" r="1.2" fill="#DB2777" opacity="0.55" />
        </g>
      );
      break;

    case 'dw-eye-moon-monocle':
      content = (
        <g>
          {/* Draped golden chain */}
          <path
            d="M 321 198 C 334 214, 336 234, 326 250"
            fill="none"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="2.4"
            strokeDasharray="3 2.5"
          />
          <path d={crescentPath(327, 254, 6.5)} fill={`url(#${uid}-gold)`} />
          {/* Monocle lens & ornate rim */}
          <circle cx="296" cy="194" r="24" fill="#DDD6FE" fillOpacity="0.24" stroke={`url(#${uid}-gold)`} strokeWidth="4" />
          <path d={sparklePath(316, 178, 7, 2)} fill="#FDE68A" />
          <path d="M 282 184 Q 288 178 296 179" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.82" />
        </g>
      );
      break;

    default: {
      const { c1, c2, c3, variant } = getItemPalette(itemId);
      if (variant === 'heart_shades') {
        content = (
          <g>
            <path d="M 244 190 Q 256 184 268 190 M 186 188 L 168 190 M 326 188 L 344 190" fill="none" stroke={c2} strokeWidth="4" strokeLinecap="round" />
            <path d={heartPath(216, 198, 2.35)} fill={c1} fillOpacity="0.72" stroke={c2} strokeWidth="3.8" strokeLinejoin="round" />
            <path d={heartPath(296, 198, 2.35)} fill={c1} fillOpacity="0.72" stroke={c2} strokeWidth="3.8" strokeLinejoin="round" />
            <path d={sparklePath(320, 182, 5.5, 1.6)} fill={c3} />
          </g>
        );
      } else if (variant === 'cat_glasses') {
        content = (
          <g>
            <path d="M 242 194 Q 256 188 270 194" fill="none" stroke={c1} strokeWidth="3.5" />
            <path d="M 184 182 Q 214 178 242 192 Q 238 214 214 214 Q 190 212 184 182 Z" fill={c2} fillOpacity="0.28" stroke={c1} strokeWidth="3.8" strokeLinejoin="round" />
            <path d="M 328 182 Q 298 178 270 192 Q 274 214 298 214 Q 322 212 328 182 Z" fill={c2} fillOpacity="0.28" stroke={c1} strokeWidth="3.8" strokeLinejoin="round" />
            <path d={sparklePath(186, 182, 5.5, 1.6)} fill={c3} />
            <path d={sparklePath(326, 182, 5.5, 1.6)} fill={c3} />
          </g>
        );
      } else if (variant === 'blush_gems') {
        content = (
          <g>
            <path d={sparklePath(192, 218, 7, 2)} fill={c1} />
            <circle cx="206" cy="224" r="3.4" fill={c2} />
            <circle cx="182" cy="226" r="2.8" fill={c3} />
            <path d={sparklePath(320, 218, 7, 2)} fill={c1} />
            <circle cx="306" cy="224" r="3.4" fill={c2} />
            <circle cx="330" cy="226" r="2.8" fill={c3} />
          </g>
        );
      } else if (variant === 'star_bandage') {
        content = (
          <g transform="translate(314, 218) rotate(-14)">
            <rect x="-17" y="-8.5" width="34" height="17" rx="8.5" fill={c1} stroke="#1E1B2E" strokeWidth="2.2" />
            <rect x="-7" y="-7.5" width="14" height="15" rx="3" fill={c2} opacity="0.9" />
            <path d={sparklePath(0, 0, 5.5, 1.7)} fill={c3} />
          </g>
        );
      } else if (variant === 'moon_monocle') {
        content = (
          <g>
            <path d="M 321 198 C 334 214, 336 234, 326 250" fill="none" stroke={c3} strokeWidth="2.4" strokeDasharray="3 2.5" />
            <path d={crescentPath(327, 254, 6.5)} fill={c3} />
            <circle cx="296" cy="194" r="24" fill={c2} fillOpacity="0.28" stroke={c1} strokeWidth="4" />
            <path d={sparklePath(316, 178, 7, 2)} fill={c3} />
          </g>
        );
      } else {
        content = (
          <g>
            <path d="M 240 194 Q 256 188 272 194 M 192 192 L 170 190 M 320 192 L 342 190" fill="none" stroke={c1} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="216" cy="194" r="24" fill={c2} fillOpacity="0.25" stroke={c1} strokeWidth="3.8" />
            <circle cx="296" cy="194" r="24" fill={c2} fillOpacity="0.25" stroke={c1} strokeWidth="3.8" />
          </g>
        );
      }
      break;
    }
  }

  return (
    <g data-layer="eyewear" data-item-id={itemId} transform={`translate(0, ${dy})`}>
      {content}
    </g>
  );
}

// ============================================================================
// LAYER 12: HEADWEAR & FRONT DEVIL HOOD
// ============================================================================
function renderHeadwearFront(
  itemId: string | undefined,
  isDango: boolean,
  uid: string
): React.ReactNode {
  if (!itemId) return null;
  const transform = isDango
    ? 'translate(256, 162) scale(1.13, 1.04) translate(-256, -98)'
    : undefined;

  let content: React.ReactNode = null;
  switch (itemId) {
    case 'dw-head-devil-hood':
      content = (
        <g filter={`url(#${uid}-soft-shadow)`}>
          {/* Iconic Left Pointed Sweet-Cool Devil Ear */}
          <path
            d="M 184 114 C 154 78, 134 48, 122 32 C 156 38, 188 58, 222 92 Z"
            fill={`url(#${uid}-berry-dark)`}
            stroke="#141122"
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path
            d="M 184 102 C 162 76, 148 56, 138 44 C 162 50, 184 66, 206 90 Z"
            fill={`url(#${uid}-amethyst)`}
            opacity="0.72"
          />
          {/* Bouncy Sakura Pom-Pom on left tip */}
          <circle cx="118" cy="30" r="14" fill={`url(#${uid}-sakura)`} stroke="#2E1065" strokeWidth="3.2" />
          <circle cx="113" cy="25" r="4" fill="#FFFFFF" opacity="0.72" />

          {/* Iconic Right Pointed Sweet-Cool Devil Ear */}
          <path
            d="M 328 114 C 358 78, 378 48, 390 32 C 356 38, 324 58, 290 92 Z"
            fill={`url(#${uid}-berry-dark)`}
            stroke="#141122"
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path
            d="M 328 102 C 350 76, 364 56, 374 44 C 350 50, 328 66, 306 90 Z"
            fill={`url(#${uid}-amethyst)`}
            opacity="0.72"
          />
          {/* Bouncy Sakura Pom-Pom on right tip */}
          <circle cx="394" cy="30" r="14" fill={`url(#${uid}-sakura)`} stroke="#2E1065" strokeWidth="3.2" />
          <circle cx="389" cy="25" r="4" fill="#FFFFFF" opacity="0.72" />

          {/* Front Hood Cowl Arc framing face cleanly without covering eyes */}
          <path
            d="M 150 184 C 148 106, 196 76, 256 76 C 316 76, 364 106, 362 184 C 358 214, 348 238, 332 254 C 340 226, 344 196, 342 168 C 338 128, 304 114, 256 114 C 208 114, 174 128, 170 168 C 168 196, 172 226, 180 254 C 164 238, 154 214, 150 184 Z"
            fill={`url(#${uid}-berry-dark)`}
            stroke="#141122"
            strokeWidth="4.2"
            strokeLinejoin="round"
          />

          {/* Delicate Cream Scalloped Lace Inner Trim along forehead opening */}
          <path
            d="M 174 150 Q 186 130 202 132 Q 214 118 230 122 Q 244 112 256 118 Q 268 112 282 122 Q 298 118 310 132 Q 326 130 338 150"
            fill="none"
            stroke="#FFFDF9"
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Original Forehead Emblem: Amethyst Crystal Heart + Golden Crescent Sparkles (ZERO SKULLS) */}
          <ellipse cx="256" cy="96" rx="22" ry="15" fill="#2E1065" stroke="#C084FC" strokeWidth="2.2" />
          <path
            d={heartPath(256, 97, 1.1)}
            fill={`url(#${uid}-sakura)`}
            stroke="#FFFDF9"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d={sparklePath(236, 96, 5.5, 1.6)} fill="#FDE68A" />
          <path d={sparklePath(276, 96, 5.5, 1.6)} fill="#FDE68A" />
        </g>
      );
      break;

    case 'dw-head-moon-lace':
      content = (
        <g filter={`url(#${uid}-soft-shadow)`}>
          {/* Black pleated lace crown ruffles */}
          <path
            d="M 172 152 C 180 94, 214 78, 256 78 C 298 78, 332 94, 340 152"
            fill="none"
            stroke="#1E1B2E"
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray="1 10"
          />
          {/* Main headband arch */}
          <path
            d="M 170 156 C 176 98, 212 82, 256 82 C 300 82, 336 98, 342 156"
            fill="none"
            stroke={`url(#${uid}-berry-dark)`}
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M 174 152 C 180 102, 214 86, 256 86 C 298 86, 332 102, 338 152"
            fill="none"
            stroke="#C084FC"
            strokeWidth="2.5"
            strokeDasharray="6 6"
          />
          {/* Top Golden Crescent & Star Medallion */}
          <path d={crescentPath(256, 74, 15)} fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="2.2" />
          <path d={sparklePath(266, 68, 7.5, 2.2)} fill="#FFFDF9" />
          {/* Side Sakura Satin Bow */}
          <g transform="translate(194, 102) rotate(-26)">
            <path d="M 0 0 L -22 -12 C -28 -4, -26 10, -16 12 Z" fill={`url(#${uid}-sakura)`} stroke="#831843" strokeWidth="2.4" />
            <path d="M 0 0 L 22 -12 C 28 -4, 26 10, 16 12 Z" fill={`url(#${uid}-sakura)`} stroke="#831843" strokeWidth="2.4" />
            <circle cx="0" cy="0" r="6" fill="#FFFDF9" stroke="#831843" strokeWidth="2.2" />
          </g>
        </g>
      );
      break;

    case 'dw-head-star-crown':
      content = (
        <g transform="translate(256, 94) rotate(-5) translate(-256, -94)" filter={`url(#${uid}-soft-shadow)`}>
          <path
            d="M 206 102 L 214 54 L 238 78 L 256 40 L 274 78 L 298 54 L 306 102 Q 256 112 206 102 Z"
            fill={`url(#${uid}-gold)`}
            stroke="#92400E"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Pearl tips */}
          <circle cx="214" cy="52" r="5.5" fill="#FFFDF9" stroke="#92400E" strokeWidth="2" />
          <circle cx="256" cy="38" r="6.5" fill="#FFFDF9" stroke="#92400E" strokeWidth="2" />
          <circle cx="298" cy="52" r="5.5" fill="#FFFDF9" stroke="#92400E" strokeWidth="2" />
          {/* Central amethyst lozenge gem + flanking sakura gems */}
          <polygon points="256,66 266,80 256,94 246,80" fill={`url(#${uid}-amethyst)`} stroke="#FFFDF9" strokeWidth="2" />
          <circle cx="230" cy="86" r="5" fill="#F472B6" stroke="#FFFDF9" strokeWidth="1.5" />
          <circle cx="282" cy="86" r="5" fill="#F472B6" stroke="#FFFDF9" strokeWidth="1.5" />
        </g>
      );
      break;

    case 'dw-head-mint-headphones':
      content = (
        <g filter={`url(#${uid}-soft-shadow)`}>
          {/* Smooth clay headband over crown */}
          <path
            d="M 158 186 C 158 100, 198 78, 256 78 C 314 78, 354 100, 354 186"
            fill="none"
            stroke={`url(#${uid}-mint)`}
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d="M 162 184 C 162 104, 200 82, 256 82 C 312 82, 350 104, 350 184"
            fill="none"
            stroke="#0F766E"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Left plush earcup */}
          <rect x="142" y="168" width="24" height="52" rx="12" fill="#FFFDF9" stroke="#0F766E" strokeWidth="3" />
          <rect x="136" y="172" width="22" height="44" rx="11" fill={`url(#${uid}-mint)`} stroke="#0F766E" strokeWidth="3.2" />
          <path d={sparklePath(147, 194, 6, 1.8)} fill="#FEF9C3" />
          {/* Right plush earcup */}
          <rect x="346" y="168" width="24" height="52" rx="12" fill="#FFFDF9" stroke="#0F766E" strokeWidth="3" />
          <rect x="354" y="172" width="22" height="44" rx="11" fill={`url(#${uid}-mint)`} stroke="#0F766E" strokeWidth="3.2" />
          <path d={sparklePath(365, 194, 6, 1.8)} fill="#FEF9C3" />
        </g>
      );
      break;

    case 'dw-head-amber-goggles':
      content = (
        <g filter={`url(#${uid}-soft-shadow)`}>
          {/* Calibrated leather forehead strap (sits cleanly on brow y=126..148, zero eye clipping!) */}
          <path
            d="M 166 138 Q 256 124 346 138 L 346 150 Q 256 136 166 150 Z"
            fill="#78350F"
            stroke="#451A03"
            strokeWidth="3"
          />
          {/* Center brass bridge */}
          <rect x="246" y="132" width="20" height="14" rx="4" fill="#D97706" stroke="#451A03" strokeWidth="2.5" />
          {/* Left amber lens */}
          <circle cx="220" cy="138" r="24" fill="#B45309" stroke="#451A03" strokeWidth="3.5" />
          <circle cx="220" cy="138" r="18" fill={`url(#${uid}-amber-glass)`} stroke="#FEF3C7" strokeWidth="2" />
          <path d="M 210 128 L 222 140 M 216 124 L 226 134" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.82" />
          {/* Right amber lens */}
          <circle cx="292" cy="138" r="24" fill="#B45309" stroke="#451A03" strokeWidth="3.5" />
          <circle cx="292" cy="138" r="18" fill={`url(#${uid}-amber-glass)`} stroke="#FEF3C7" strokeWidth="2" />
          <path d="M 282 128 L 294 140 M 288 124 L 298 134" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.82" />
        </g>
      );
      break;

    case 'dw-head-cream-beret':
      content = (
        <g transform="translate(256, 98) rotate(-8) translate(-256, -98)" filter={`url(#${uid}-soft-shadow)`}>
          {/* Top beret stem */}
          <path d="M 256 54 Q 260 40 268 42" fill="none" stroke="#92400E" strokeWidth="5" strokeLinecap="round" />
          {/* Plump cream velvet puff */}
          <path
            d="M 164 114 C 154 74, 202 50, 260 52 C 322 54, 360 76, 348 114 C 326 130, 186 130, 164 114 Z"
            fill={`url(#${uid}-cream-silk)`}
            stroke="#92400E"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          {/* Subtle blush ribbon rim */}
          <path d="M 174 114 Q 256 128 338 114" fill="none" stroke="#F472B6" strokeWidth="5.5" strokeLinecap="round" />
          {/* Twin starlight gold star pins */}
          <path d={sparklePath(298, 92, 10, 3)} fill={`url(#${uid}-gold)`} stroke="#92400E" strokeWidth="1.6" />
          <path d={sparklePath(320, 100, 6.5, 2)} fill="#F472B6" stroke="#831843" strokeWidth="1.4" />
        </g>
      );
      break;

    default: {
      const { c1, c2, c3, variant } = getItemPalette(itemId);
      if (variant === 'devil_hood' || variant === 'bunny_hood') {
        const isBunny = variant === 'bunny_hood';
        content = (
          <g filter={`url(#${uid}-soft-shadow)`}>
            {isBunny ? (
              <>
                <ellipse cx="182" cy="86" rx="22" ry="56" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" transform="rotate(-24 182 86)" />
                <ellipse cx="182" cy="88" rx="11" ry="38" fill={c2} opacity="0.88" transform="rotate(-24 182 88)" />
                <ellipse cx="330" cy="86" rx="22" ry="56" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" transform="rotate(24 330 86)" />
                <ellipse cx="330" cy="88" rx="11" ry="38" fill={c2} opacity="0.88" transform="rotate(24 330 88)" />
              </>
            ) : (
              <>
                <path d="M 178 122 C 154 78, 134 52, 118 46 C 144 38, 186 58, 214 96 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" strokeLinejoin="round" />
                <path d="M 334 122 C 358 78, 378 52, 394 46 C 368 38, 326 58, 298 96 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" strokeLinejoin="round" />
                <circle cx="118" cy="46" r="12" fill={c2} stroke="#1E1B2E" strokeWidth="2.8" />
                <circle cx="394" cy="46" r="12" fill={c2} stroke="#1E1B2E" strokeWidth="2.8" />
              </>
            )}
            <path d="M 152 178 C 150 108, 194 76, 256 76 C 318 76, 362 108, 360 178 C 358 214, 344 244, 324 256 L 336 200 C 338 142, 304 106, 256 106 C 208 106, 174 142, 176 200 L 188 256 C 168 244, 154 214, 152 178 Z" fill={c1} stroke="#1E1B2E" strokeWidth="4" strokeLinejoin="round" />
            <path d={heartPath(256, 92, 0.95)} fill={c2} stroke={c3} strokeWidth="2" />
          </g>
        );
      } else if (variant === 'witch_hat') {
        content = (
          <g filter={`url(#${uid}-soft-shadow)`}>
            <ellipse cx="256" cy="112" rx="112" ry="24" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" />
            <path d="M 192 108 L 244 22 C 254 10, 274 20, 286 42 L 320 108 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.8" strokeLinejoin="round" />
            <path d="M 198 100 Q 256 114 314 100" fill="none" stroke={c2} strokeWidth="9" strokeLinecap="round" />
            <path d={crescentPath(256, 96, 11)} fill={c3} />
          </g>
        );
      } else if (variant === 'crown') {
        content = (
          <g filter={`url(#${uid}-soft-shadow)`}>
            <path d="M 206 108 L 214 66 L 236 86 L 256 54 L 276 86 L 298 66 L 306 108 Q 256 118 206 108 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
            <circle cx="256" cy="54" r="7" fill={c3} stroke="#1E1B2E" strokeWidth="2" />
            <path d={heartPath(256, 92, 0.8)} fill={c2} stroke={c3} strokeWidth="1.8" />
          </g>
        );
      } else if (variant === 'headphones') {
        content = (
          <g filter={`url(#${uid}-soft-shadow)`}>
            <path d="M 156 196 C 154 114, 196 80, 256 80 C 316 80, 358 114, 356 196" fill="none" stroke={c1} strokeWidth="13" strokeLinecap="round" />
            <ellipse cx="156" cy="196" rx="18" ry="30" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
            <ellipse cx="156" cy="196" rx="9" ry="18" fill={c2} />
            <ellipse cx="356" cy="196" rx="18" ry="30" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
            <ellipse cx="356" cy="196" rx="9" ry="18" fill={c2} />
            <path d={sparklePath(256, 80, 7, 2)} fill={c3} />
          </g>
        );
      } else if (variant === 'goggles') {
        content = (
          <g filter={`url(#${uid}-soft-shadow)`}>
            <path d="M 166 138 Q 256 124 346 138 L 346 150 Q 256 136 166 150 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3" />
            <circle cx="220" cy="138" r="23" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
            <circle cx="220" cy="138" r="16" fill={c2} stroke={c3} strokeWidth="2" />
            <circle cx="292" cy="138" r="23" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
            <circle cx="292" cy="138" r="16" fill={c2} stroke={c3} strokeWidth="2" />
          </g>
        );
      } else if (variant === 'beret') {
        content = (
          <g transform="translate(256, 98) rotate(-8) translate(-256, -98)" filter={`url(#${uid}-soft-shadow)`}>
            <path d="M 256 54 Q 260 40 268 42" fill="none" stroke="#1E1B2E" strokeWidth="5" strokeLinecap="round" />
            <path d="M 164 114 C 154 74, 202 50, 260 52 C 322 54, 360 76, 348 114 C 326 130, 186 130, 164 114 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.6" />
            <path d="M 174 114 Q 256 128 338 114" fill="none" stroke={c2} strokeWidth="5" strokeLinecap="round" />
            <path d={sparklePath(300, 92, 9, 2.8)} fill={c3} stroke="#1E1B2E" strokeWidth="1.5" />
          </g>
        );
      } else {
        content = (
          <g filter={`url(#${uid}-soft-shadow)`}>
            <path d="M 168 144 C 180 86, 224 72, 256 72 C 288 72, 332 86, 344 144 C 328 110, 290 92, 256 92 C 222 92, 184 110, 168 144 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.4" />
            <path d="M 186 116 Q 256 72 326 116" fill="none" stroke={c2} strokeWidth="6" strokeDasharray="8 6" strokeLinecap="round" />
            <path d={heartPath(256, 86, 1.05)} fill={c3} stroke="#1E1B2E" strokeWidth="2" />
          </g>
        );
      }
      break;
    }
  }

  return (
    <g data-layer="headwear" data-item-id={itemId} transform={transform}>
      {content}
    </g>
  );
}

// ============================================================================
// LAYER 13: HAND PROPS (AUTO-HIDDEN WHEN SLEEPING)
// ============================================================================
function renderHandProp(
  itemId: string | undefined,
  isDango: boolean,
  isSleeping: boolean,
  uid: string
): React.ReactNode {
  if (!itemId || isSleeping) return null;
  const transform = isDango ? 'translate(18, -10)' : undefined;

  let content: React.ReactNode = null;
  switch (itemId) {
    case 'dw-hand-star-wand':
      content = (
        <g transform="translate(342, 336) rotate(18)" filter={`url(#${uid}-soft-shadow)`}>
          {/* Ribbon streamers */}
          <path d="M 0 -54 Q -18 -34 -14 -14 M 0 -54 Q 18 -32 14 -12" fill="none" stroke="#F472B6" strokeWidth="4" strokeLinecap="round" />
          {/* Slender lavender-gold wand shaft */}
          <rect x="-4.5" y="-56" width="9" height="92" rx="4.5" fill={`url(#${uid}-amethyst)`} stroke="#2E1065" strokeWidth="2.8" />
          {/* Crescent moon + glowing gem star finial */}
          <path d={crescentPath(0, -76, 20)} fill={`url(#${uid}-gold)`} stroke="#92400E" strokeWidth="2.8" />
          <path d={sparklePath(6, -76, 12, 3.8)} fill={`url(#${uid}-sakura)`} stroke="#FFFDF9" strokeWidth="2" />
          <path d={sparklePath(-18, -94, 5.5, 1.6)} fill="#FDE68A" />
        </g>
      );
      break;

    case 'dw-hand-boba-tea':
      content = (
        <g transform="translate(352, 324) rotate(8)" filter={`url(#${uid}-soft-shadow)`}>
          {/* Sakura-pink boba straw */}
          <rect x="-4" y="-50" width="8" height="32" rx="3" fill={`url(#${uid}-sakura)`} stroke="#831843" strokeWidth="2.2" transform="rotate(10 0 -30)" />
          {/* Cup body */}
          <path d="M -20 -18 L 20 -18 L 15 30 Q 0 36 -15 30 Z" fill="#E9D5FF" stroke="#2E1065" strokeWidth="3" strokeLinejoin="round" />
          {/* Dark cocoa & taro gradient swirl */}
          <path d="M -17 -4 L 17 -4 L 14 28 Q 0 33 -14 28 Z" fill="#7E22CE" opacity="0.65" />
          {/* Glossy tapioca pearls */}
          <circle cx="-8" cy="22" r="4" fill="#1E1B2E" />
          <circle cx="0" cy="25" r="4" fill="#1E1B2E" />
          <circle cx="8" cy="22" r="4" fill="#1E1B2E" />
          <circle cx="-4" cy="15" r="3.5" fill="#1E1B2E" />
          <circle cx="6" cy="14" r="3.5" fill="#1E1B2E" />
          {/* Whipped cream dome lid */}
          <path d="M -22 -18 C -20 -34, 20 -34, 22 -18 Z" fill="#FFFDF9" stroke="#2E1065" strokeWidth="2.8" />
          {/* Cute heart cup sticker */}
          <path d={heartPath(0, 6, 0.72)} fill="#F472B6" stroke="#FFFDF9" strokeWidth="1.5" />
        </g>
      );
      break;

    case 'dw-hand-star-guitar':
      content = (
        <g transform="translate(358, 326) rotate(-26)" filter={`url(#${uid}-soft-shadow)`}>
          {/* Neck & Headstock */}
          <rect x="-5" y="-82" width="10" height="68" rx="3" fill="#2E1065" stroke="#141122" strokeWidth="2.6" />
          <path d="M -10 -96 L 10 -96 L 7 -76 L -7 -76 Z" fill={`url(#${uid}-sakura)`} stroke="#141122" strokeWidth="2.6" strokeLinejoin="round" />
          {/* Heart-shaped sweet-cool guitar body */}
          <path
            d={heartPath(0, 14, 3.1)}
            fill={`url(#${uid}-berry-dark)`}
            stroke="#141122"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Sakura pickguard */}
          <path d={heartPath(0, 16, 1.85)} fill={`url(#${uid}-sakura)`} opacity="0.92" />
          {/* Metallic bridge & strings */}
          <rect x="-11" y="18" width="22" height="7" rx="2" fill="#FDE68A" stroke="#78350F" strokeWidth="1.5" />
          <line x1="-2.5" y1="-80" x2="-2.5" y2="20" stroke="#E9D5FF" strokeWidth="1.2" />
          <line x1="0" y1="-80" x2="0" y2="20" stroke="#FDE68A" strokeWidth="1.2" />
          <line x1="2.5" y1="-80" x2="2.5" y2="20" stroke="#E9D5FF" strokeWidth="1.2" />
          <path d={sparklePath(0, 6, 7, 2)} fill="#FEF9C3" />
        </g>
      );
      break;

    case 'dw-hand-star-book':
      content = (
        <g transform="translate(352, 330) rotate(12)" filter={`url(#${uid}-soft-shadow)`}>
          {/* Bookmark ribbon */}
          <path d="M 6 24 L 6 42 L 11 36 L 16 42 L 16 24 Z" fill="#F472B6" stroke="#831843" strokeWidth="1.8" />
          {/* Cream page edge */}
          <rect x="-18" y="-26" width="40" height="52" rx="6" fill="#FFFDF9" stroke="#1E1B4B" strokeWidth="3" />
          {/* Starry indigo front cover */}
          <rect x="-22" y="-29" width="38" height="52" rx="6" fill={`url(#${uid}-starry-hair)`} stroke="#141122" strokeWidth="3" />
          {/* Gold spine trim & crescent-star emblem */}
          <line x1="-14" y1="-27" x2="-14" y2="21" stroke="#FDE68A" strokeWidth="2.6" />
          <path d={crescentPath(0, -4, 9)} fill={`url(#${uid}-gold)`} />
          <path d={sparklePath(6, -10, 4.5, 1.4)} fill="#FFFDF9" />
          <line x1="-8" y1="12" x2="10" y2="12" stroke="#C084FC" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
      break;

    default: {
      const { c1, c2, c3, variant } = getItemPalette(itemId);
      if (variant === 'plush_bear') {
        content = (
          <g transform="translate(352, 326) rotate(8)" filter={`url(#${uid}-soft-shadow)`}>
            <circle cx="-14" cy="-28" r="10" fill={c1} stroke="#1E1B2E" strokeWidth="2.8" />
            <circle cx="14" cy="-28" r="10" fill={c1} stroke="#1E1B2E" strokeWidth="2.8" />
            <circle cx="0" cy="-12" r="22" fill={c1} stroke="#1E1B2E" strokeWidth="3" />
            <ellipse cx="0" cy="18" rx="19" ry="20" fill={c1} stroke="#1E1B2E" strokeWidth="3" />
            <circle cx="-7" cy="-14" r="3" fill="#1E1B2E" />
            <circle cx="7" cy="-14" r="3" fill="#1E1B2E" />
            <ellipse cx="0" cy="-6" rx="7" ry="5" fill={c2} />
            <path d={heartPath(0, 16, 0.75)} fill={c3} />
          </g>
        );
      } else if (variant === 'lantern_orb') {
        content = (
          <g transform="translate(350, 326)" filter={`url(#${uid}-soft-shadow)`}>
            <path d="M -12 -30 C -12 -48, 12 -48, 12 -30" fill="none" stroke={c1} strokeWidth="3.5" />
            <rect x="-14" y="-32" width="28" height="8" rx="4" fill={c1} stroke="#1E1B2E" strokeWidth="2.4" />
            <circle cx="0" cy="0" r="24" fill={c2} fillOpacity="0.88" stroke={c1} strokeWidth="3.5" />
            <path d={sparklePath(0, 0, 11, 3.2)} fill={c3} />
            <rect x="-12" y="22" width="24" height="7" rx="3.5" fill={c1} stroke="#1E1B2E" strokeWidth="2.4" />
          </g>
        );
      } else if (variant === 'parasol_mini') {
        content = (
          <g transform="translate(358, 304) rotate(14)" filter={`url(#${uid}-soft-shadow)`}>
            <line x1="0" y1="-58" x2="0" y2="54" stroke={c3} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M -52 -16 C -42 -58, 42 -58, 52 -16 Q 26 -8 0 -16 Q -26 -8 -52 -16 Z" fill={c1} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M -46 -18 Q 0 -30 46 -18" fill="none" stroke={c2} strokeWidth="4.5" strokeDasharray="6 4" />
            <path d={sparklePath(0, -56, 7, 2)} fill={c3} />
          </g>
        );
      } else if (variant === 'boba_tea') {
        content = (
          <g transform="translate(352, 324) rotate(8)" filter={`url(#${uid}-soft-shadow)`}>
            <rect x="-4" y="-50" width="8" height="32" rx="3" fill={c3} stroke="#1E1B2E" strokeWidth="2" transform="rotate(10 0 -30)" />
            <path d="M -20 -18 L 20 -18 L 15 30 Q 0 36 -15 30 Z" fill={c2} stroke="#1E1B2E" strokeWidth="3" />
            <path d="M -17 -4 L 17 -4 L 14 28 Q 0 33 -14 28 Z" fill={c1} opacity="0.72" />
            <circle cx="-7" cy="22" r="3.8" fill="#1E1B2E" />
            <circle cx="1" cy="24" r="3.8" fill="#1E1B2E" />
            <circle cx="8" cy="21" r="3.8" fill="#1E1B2E" />
            <path d="M -22 -18 C -20 -34, 20 -34, 22 -18 Z" fill="#FFFDF9" stroke="#1E1B2E" strokeWidth="2.6" />
          </g>
        );
      } else if (variant === 'star_book') {
        content = (
          <g transform="translate(352, 330) rotate(12)" filter={`url(#${uid}-soft-shadow)`}>
            <rect x="-18" y="-26" width="40" height="52" rx="6" fill="#FFFDF9" stroke="#1E1B2E" strokeWidth="2.8" />
            <rect x="-22" y="-29" width="38" height="52" rx="6" fill={c1} stroke="#1E1B2E" strokeWidth="3" />
            <line x1="-14" y1="-27" x2="-14" y2="21" stroke={c2} strokeWidth="2.6" />
            <path d={sparklePath(2, -4, 9, 2.8)} fill={c3} />
          </g>
        );
      } else {
        content = (
          <g transform="translate(342, 336) rotate(18)" filter={`url(#${uid}-soft-shadow)`}>
            <path d="M 0 -54 Q -18 -34 -14 -14 M 0 -54 Q 18 -32 14 -12" fill="none" stroke={c2} strokeWidth="4" strokeLinecap="round" />
            <rect x="-4.5" y="-56" width="9" height="92" rx="4.5" fill={c1} stroke="#1E1B2E" strokeWidth="2.6" />
            <path d={crescentPath(0, -76, 19)} fill={c3} stroke="#1E1B2E" strokeWidth="2.4" />
            <path d={sparklePath(6, -76, 11, 3.4)} fill={c2} stroke="#FFFDF9" strokeWidth="1.8" />
          </g>
        );
      }
      break;
    }
  }

  return (
    <g data-layer="hand" data-item-id={itemId} transform={transform}>
      {content}
    </g>
  );
}

// ============================================================================
// LAYER 14: FOREGROUND 5-STAR STARDUST AURA
// ============================================================================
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
// MAIN 14-LAYER ZERO-CLIPPING PAPER DOLL RENDERER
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
  const charDef = DOLL_CHARACTER_BY_ID[resolvedDollId] ?? DOLL_CHARACTER_BY_ID['berry']!;
  const isDango = charDef.bodyType === 'dango';

  const layers: Record<string, string> = equippedLayersProp ?? outfit?.equippedLayers ?? {};
  const rawExpression: DollExpression = expressionProp ?? outfit?.expression ?? 'happy';
  const effectiveSleeping = isSleeping || rawExpression === 'sleep';
  const effectiveExpression: DollExpression = effectiveSleeping ? 'sleep' : rawExpression;

  // Filter layers by character compatibility so zero invalid layers can clip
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
  const useClayFigurineBase = !isDango && isSignatureClayLook(charDef.id, layers);
  const clayAssetPath = useClayFigurineBase ? CLAY_DOLL_BASE_ASSET[charDef.id] : undefined;
  const showEyewearOnClay =
    !useClayFigurineBase ||
    (Boolean(eyewearId) && !(charDef.id === 'berry' && eyewearId === 'dw-eye-star-bandage'));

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
      data-doll-id={charDef.id}
      data-clay-base={useClayFigurineBase ? 'true' : 'false'}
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
        @keyframes pdBlink {
          0%, 92%, 100% { transform: scaleY(1); }
          96% { transform: scaleY(0.08); }
        }
        @keyframes pdAuraFloat {
          0%, 100% { transform: translateY(0px); opacity: 0.96; }
          50% { transform: translateY(-5px); opacity: 1; }
        }
        @keyframes pdHeldSwing {
          0%, 100% { transform: translateY(-10px) rotate(-2.5deg); }
          50% { transform: translateY(-14px) rotate(2.5deg); }
        }
        @keyframes pdHeldLegs {
          0%, 100% { transform: rotate(-4deg); }
          50% { transform: rotate(4deg); }
        }
        @keyframes pdZzz {
          0%, 100% { transform: translateY(0px); opacity: 0.65; }
          50% { transform: translateY(-6px); opacity: 1; }
        }
        .pd-breathe { transform-origin: 256px 456px; animation: pdBreathe 3.4s ease-in-out infinite; }
        .pd-blink-eyes { animation: pdBlink 4.6s ease-in-out infinite; }
        .pd-aura-float { animation: pdAuraFloat 3.6s ease-in-out infinite; }
        .pd-held-body { transform-origin: 256px 140px; animation: pdHeldSwing 1.4s ease-in-out infinite; }
        .pd-held-legs { transform-origin: 256px 374px; animation: pdHeldLegs 0.7s ease-in-out infinite; }
        .pd-zzz { animation: pdZzz 2.4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .pd-breathe, .pd-blink-eyes, .pd-aura-float, .pd-held-body, .pd-held-legs, .pd-zzz {
            animation: none !important;
          }
        }
      `}</style>

      {renderSharedDefs(uid, charDef)}

      {/* Layer 1: Ground Shadow + Back Aura Halo */}
      <g data-render-layer="1">
        {showShadow && (
          <ellipse
            cx="256"
            cy={isDango ? 434 : 464}
            rx={isHeld ? 62 : isDango ? 96 : 84}
            ry={isHeld ? 10 : 15}
            fill="#1E1B2E"
            opacity={isHeld ? 0.1 : 0.18}
          />
        )}
        {renderAuraBack(auraId, uid)}
      </g>

      {/* Main animated character stack (Layers 2 - 13) */}
      <g className={isHeld ? 'pd-held-body' : animateIdle ? 'pd-breathe' : undefined}>
        {/* Layer 2: Back Wing / Devil Tail / Starry Cape */}
        <g data-render-layer="2">
          <g transform={isDango ? 'translate(256, 310) scale(1.06) translate(-256, -304)' : undefined}>
            {renderBackWing(backWingId, uid)}
          </g>
        </g>

        {/* Layer 3: Back Hair & Full-Hood Back Lining */}
        <g data-render-layer="3">
          {!isDango && !useClayFigurineBase && renderHairBack(hairBackId, isHoodActive, uid)}
          {!useClayFigurineBase && renderFullHoodBackLining(headwearId, isDango, uid)}
        </g>

        {/* Layer 4: Base Body (3D Clay Figurine for default Berry/Yuzu or 14-Layer Custom SVG Body) */}
        <g data-render-layer="4">
          {useClayFigurineBase && clayAssetPath ? (
            <image
              href={clayAssetPath}
              x="16"
              y="14"
              width="480"
              height="480"
              preserveAspectRatio="xMidYMid meet"
              data-layer="clay_figurine_base"
              filter={`url(#${uid}-soft-shadow)`}
            />
          ) : isDango ? (
            renderDangoBodyBase(charDef, isHoodActive, isHeld, uid)
          ) : (
            renderChibiBodyBase(charDef, isHeld, uid)
          )}
        </g>

        {/* Layer 5: Dynamic Expression Face (subtle FX overlay on 3D clay base; full SVG face in custom mode) */}
        <g data-render-layer="5">
          {useClayFigurineBase ? (
            effectiveSleeping ? (
              <g className="pd-zzz" data-layer="clay-sleep-fx">
                <text x="342" y="120" fontSize="28" fontWeight="900" fill="#7C3AED" stroke="#FFFDF9" strokeWidth="4" paintOrder="stroke">
                  Z
                </text>
                <text x="366" y="96" fontSize="21" fontWeight="900" fill="#A855F7" stroke="#FFFDF9" strokeWidth="3.5" paintOrder="stroke">
                  z
                </text>
              </g>
            ) : effectiveExpression === 'starry' ? (
              <g data-layer="clay-starry-fx">
                <path d={sparklePath(146, 126, 11, 3)} fill="#FDE68A" />
                <path d={sparklePath(366, 130, 10, 2.8)} fill="#F472B6" />
              </g>
            ) : null
          ) : (
            renderExpressionFace(charDef, effectiveExpression, animateIdle, uid)
          )}
        </g>

        {/* Layer 6: Shoes & Socks (chibi_girl custom mode) */}
        <g data-render-layer="6">{!isDango && !useClayFigurineBase && renderShoes(shoesId, isHeld, uid)}</g>

        {/* Layer 7: Bottom (chibi_girl custom mode, skipped if dress equipped) */}
        <g data-render-layer="7">{!isDango && !useClayFigurineBase && renderBottom(effectiveBottomId, uid)}</g>

        {/* Layer 8: Top or Dress (chibi_girl custom mode) */}
        <g data-render-layer="8">{!isDango && !useClayFigurineBase && renderTopOrDress(dressId, topId, uid)}</g>

        {/* Layer 9: Neck Accessories */}
        <g data-render-layer="9">{!useClayFigurineBase && renderNeck(neckId, isDango, uid)}</g>

        {/* Layer 10: Hair Front / Bangs (chibi_girl custom mode) */}
        <g data-render-layer="10">{!isDango && !useClayFigurineBase && renderHairFront(hairFrontId, uid)}</g>

        {/* Layer 11: Eyewear & Face Stickers */}
        <g data-render-layer="11">{showEyewearOnClay && renderEyewear(eyewearId, isDango, uid)}</g>

        {/* Layer 12: Headwear & Front Devil Hood */}
        <g data-render-layer="12">{!useClayFigurineBase && renderHeadwearFront(headwearId, isDango, uid)}</g>

        {/* Layer 13: Hand Props (auto-hidden while sleeping) */}
        <g data-render-layer="13">
          {renderHandProp(handId, isDango, effectiveSleeping, uid)}
        </g>
      </g>

      {/* Layer 14: Foreground 5-Star Stardust Aura */}
      <g data-render-layer="14">{renderAuraFront(auraId, animateIdle, uid)}</g>
    </svg>
  );
};

// ============================================================================
// INDIVIDUAL ITEM ZOOMED SVG SWATCH (FOR WARDROBE CARDS)
// ============================================================================
export const WardrobeItemSwatch: React.FC<WardrobeItemSwatchProps> = ({
  itemId,
  size = 64,
  className,
}) => {
  const rawUid = useId();
  const uid = `sw-${rawUid.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const item = DOLL_WARDROBE_BY_ID[itemId];
  const berry = DOLL_CHARACTER_BY_ID['berry']!;
  if (!item) return null;

  const viewBox = SWATCH_VIEWBOX_BY_SLOT[item.slot];

  return (
    <svg
      viewBox={viewBox}
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
      style={{ display: 'block', overflow: 'visible', pointerEvents: 'none' }}
      data-swatch-item-id={item.id}
    >
      {renderSharedDefs(uid, berry)}
      {item.slot === 'headwear' && (
        <>
          {renderFullHoodBackLining(item.id, false, uid)}
          {renderHeadwearFront(item.id, false, uid)}
        </>
      )}
      {item.slot === 'hair_front' && renderHairFront(item.id, uid)}
      {item.slot === 'hair_back' && renderHairBack(item.id, false, uid)}
      {item.slot === 'eyewear' && renderEyewear(item.id, false, uid)}
      {item.slot === 'neck' && renderNeck(item.id, false, uid)}
      {item.slot === 'dress' && renderTopOrDress(item.id, undefined, uid)}
      {item.slot === 'top' && renderTopOrDress(undefined, item.id, uid)}
      {item.slot === 'bottom' && renderBottom(item.id, uid)}
      {item.slot === 'shoes' && renderShoes(item.id, false, uid)}
      {item.slot === 'back_wing' && renderBackWing(item.id, uid)}
      {item.slot === 'hand' && renderHandProp(item.id, false, false, uid)}
      {item.slot === 'aura' && (
        <>
          {renderAuraBack(item.id, uid)}
          {renderAuraFront(item.id, false, uid)}
        </>
      )}
    </svg>
  );
};
