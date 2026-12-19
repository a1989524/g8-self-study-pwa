import type { CabinItemDef, V6Placement } from './types';
import {
  resolveV6AssetEntry,
  type V6AssetEntry,
  type V6FoleyMaterial,
  type V6FootprintMode,
  type V6SurfaceSlotDef,
} from '../data/v6AssetManifest';
import {
  V6_FLOOR_HEIGHT_PX,
  V6_FLOOR_WIDTH_PX,
  clampV6PlacementCoords,
  resolveV6ItemDef,
} from './v6HouseMigration';

/**
 * Calibrated base width (in 1920x768 G3 panoramic world px) anchored on the Unpacking
 * minimum-legible-object principle so tabletop lamps, desks, beds, rugs, windows, and dolls
 * share crisp, generous storybook diorama proportions with zero tiny-sticker crowding.
 */
export function getV6ItemBaseWidthPx(item: CabinItemDef, isStackedOnSurface = false): number {
  const path = item.assetPath;
  if (item.roomZone === 'rug') return 320;
  if (item.roomZone === 'pet') return isStackedOnSurface ? 82 : 108;
  if (item.roomZone === 'wall') {
    if (path.includes('shop-chandelier-star')) return 168;
    if (path.includes('shop-mirror-heart')) return 146;
    if (path.includes('wall-shelf')) return 188;
    if (item.slot === 'window' || path.includes('win-')) return 192;
    return 154;
  }
  if (item.roomZone === 'prop') {
    const base =
      item.id === 'crystal-orrery' ||
      item.id === 'trophy-galaxy-globe' ||
      item.id === 'trophy-aurora-prism' ||
      path.includes('shop-study-globe')
        ? 106
        : item.id === 'gramophone-retro' || item.id === 'guitar-sweetcool'
          ? 118
          : 94;
    return isStackedOnSurface ? Math.round(base * 0.78) : base;
  }

  // Floor furniture
  if (path.includes('bed-devil-lace') || path.includes('shop-bed-cloud-canopy')) return 268;
  if (path.includes('bed-cream') || path.includes('shop-sofa-cloud')) return 234;
  if (path.includes('bed-star')) return 216;
  if (path.includes('desk-nebula') || path.includes('desk-oak') || path.includes('shop-desk-sweetcool')) {
    return 224;
  }
  if (path.includes('vanity-berry') || path.includes('shop-vanity-star')) return 188;
  if (path.includes('wardrobe-starry') || path.includes('trophy-cabinet') || path.includes('shop-bookshelf-castle')) {
    return 202;
  }
  if (path.includes('table-dessert')) return 166;
  if (path.includes('fireplace-cozy')) return 208;
  if (path.includes('plant-monstera')) return isStackedOnSurface ? 92 : 130;
  if (path.includes('lamp-')) return isStackedOnSurface ? 72 : 98;
  if (path.includes('shop-piano-pastel')) return 216;
  if (path.includes('shop-boba-bar') || path.includes('shop-tea-bar')) return 208;
  if (path.includes('swing-star')) return 196;
  if (path.includes('gacha-booth')) return 162;
  if (path.includes('cat-tree')) return 168;
  return isStackedOnSurface ? 88 : 178;
}

export function getV6PlacementRenderBoxPx(
  placement: V6Placement,
  item: CabinItemDef | undefined,
  manifest?: V6AssetEntry
): { widthPx: number; heightPx: number } {
  const isSurfaceChild = placement.layer === 'surface' && Boolean(placement.parentInstanceId);
  const baseW = item ? getV6ItemBaseWidthPx(item, isSurfaceChild) : 140;
  const scale = placement.scale ?? 1;
  let widthPx = Math.round(baseW * scale);
  const aspect = manifest?.aspectRatio ?? 1;
  let rawHeightPx = Math.round(widthPx / Math.max(0.25, aspect));

  // Cap tall ceiling items & floor lamps proportionally on the 768px-tall panoramic wall
  if (placement.layer === 'ceiling' && item?.assetPath.includes('chandelier') && rawHeightPx > 160) {
    rawHeightPx = 160;
    widthPx = Math.round(rawHeightPx * aspect);
  } else if (placement.layer === 'ceiling' && item?.assetPath.includes('swing-star') && rawHeightPx > 330) {
    rawHeightPx = 330;
    widthPx = Math.round(rawHeightPx * aspect);
  } else if (item?.assetPath.includes('moon-lamp-floor') && rawHeightPx > 250) {
    rawHeightPx = 250;
    widthPx = Math.round(rawHeightPx * aspect);
  }
  const heightPx =
    placement.layer === 'rug' ? Math.min(rawHeightPx, 140) : rawHeightPx;
  return { widthPx, heightPx };
}

export interface V6ShadowEllipse {
  id: string;
  /** Center X in px relative to placement render box left (0..widthPx) */
  cxPx: number;
  /** Center Y in px relative to placement render box top (anchored near heightPx) */
  cyPx: number;
  /** Horizontal radius in px */
  rxPx: number;
  /** Vertical radius in px */
  ryPx: number;
  /** Peak shadow alpha (0..1) */
  opacity: number;
  /** CSS blur radius in px */
  blurPx: number;
  kind: 'foot' | 'body';
}

/**
 * Compute grounded contact-AO & soft-projection shadow ellipses for a placement.
 * - `legs`: 2 crisp foot-anchored AO ovals under actual left/right legs + 1 subtle under-body wash
 *   (permanently fixes floating single belly ellipses under four-legged beds/desks/vanities/wardrobes).
 * - `wide`: 1 soft outer ground wash + 1 tight bottom contact seam (sofas, fireplaces, cabinets, bars).
 * - `oval`: 1 calibrated contact oval (pedestal tables, pets, lamps, plants, globes).
 * - `wall` / `ceiling` / `rug`: returns [] (no floor shadow).
 */
export function computeV6ShadowFootprints(
  placement: V6Placement,
  asset?: V6AssetEntry,
  box?: { widthPx: number; heightPx: number }
): V6ShadowEllipse[] {
  if (
    placement.layer === 'wall' ||
    placement.layer === 'ceiling' ||
    placement.layer === 'rug'
  ) {
    return [];
  }

  const itemDef = resolveV6ItemDef(placement.itemId);
  const resolvedAsset = asset ?? (itemDef ? resolveV6AssetEntry(itemDef.assetPath) : undefined);
  const swRatio = resolvedAsset?.shadowWidthRatio ?? 0.78;
  const shRatio = resolvedAsset?.shadowHeightRatio ?? 0.16;
  if (swRatio <= 0.01 || shRatio <= 0.01) {
    return [];
  }

  const renderBox = box ?? getV6PlacementRenderBoxPx(placement, itemDef, resolvedAsset);
  const w = Math.max(16, renderBox.widthPx);
  const h = Math.max(16, renderBox.heightPx);
  const isSurface = placement.layer === 'surface';
  const alphaMul = isSurface ? 0.76 : 1.0;
  const ryMul = isSurface ? 0.78 : 1.0;
  const mode: V6FootprintMode = resolvedAsset?.footprintMode ?? 'oval';

  if (mode === 'legs') {
    const spread = Math.max(0.45, Math.min(0.9, resolvedAsset?.legSpreadRatio ?? 0.76));
    const halfSpreadPx = (w * spread) / 2;
    const centerX = w / 2;
    const footRx = Math.round(Math.max(12, w * 0.14) * 10) / 10;
    const footRy = Math.round(Math.max(4.5, w * 0.042 * ryMul) * 10) / 10;
    const bodyRx = Math.round(Math.max(18, halfSpreadPx * 0.96) * 10) / 10;
    const bodyRy = Math.round(Math.max(6, w * 0.055 * ryMul) * 10) / 10;

    return [
      {
        id: `${placement.instanceId}-sh-body`,
        cxPx: Math.round(centerX * 10) / 10,
        cyPx: Math.round((h - 2) * 10) / 10,
        rxPx: bodyRx,
        ryPx: bodyRy,
        opacity: Math.round(0.12 * alphaMul * 100) / 100,
        blurPx: 8,
        kind: 'body',
      },
      {
        id: `${placement.instanceId}-sh-foot-l`,
        cxPx: Math.round((centerX - halfSpreadPx) * 10) / 10,
        cyPx: Math.round((h - 1) * 10) / 10,
        rxPx: footRx,
        ryPx: footRy,
        opacity: Math.round(0.35 * alphaMul * 100) / 100,
        blurPx: 3,
        kind: 'foot',
      },
      {
        id: `${placement.instanceId}-sh-foot-r`,
        cxPx: Math.round((centerX + halfSpreadPx) * 10) / 10,
        cyPx: Math.round((h - 1) * 10) / 10,
        rxPx: footRx,
        ryPx: footRy,
        opacity: Math.round(0.35 * alphaMul * 100) / 100,
        blurPx: 3,
        kind: 'foot',
      },
    ];
  }

  if (mode === 'wide') {
    const outerRx = Math.round((w * swRatio * 0.5) * 10) / 10;
    const outerRy = Math.round(Math.max(8, w * shRatio * 0.48 * ryMul) * 10) / 10;
    const contactRx = Math.round((w * swRatio * 0.43) * 10) / 10;
    const contactRy = Math.round(Math.max(4.5, w * shRatio * 0.26 * ryMul) * 10) / 10;

    return [
      {
        id: `${placement.instanceId}-sh-body`,
        cxPx: Math.round((w / 2) * 10) / 10,
        cyPx: Math.round((h - 1) * 10) / 10,
        rxPx: outerRx,
        ryPx: outerRy,
        opacity: Math.round(0.17 * alphaMul * 100) / 100,
        blurPx: 7,
        kind: 'body',
      },
      {
        id: `${placement.instanceId}-sh-foot`,
        cxPx: Math.round((w / 2) * 10) / 10,
        cyPx: Math.round((h - 1) * 10) / 10,
        rxPx: contactRx,
        ryPx: contactRy,
        opacity: Math.round(0.32 * alphaMul * 100) / 100,
        blurPx: 2,
        kind: 'foot',
      },
    ];
  }

  // 'oval' default (pedestal tables, pets, tabletop lamps, plants)
  return [
    {
      id: `${placement.instanceId}-sh-foot`,
      cxPx: Math.round((w / 2) * 10) / 10,
      cyPx: Math.round((h - 1) * 10) / 10,
      rxPx: Math.round((w * swRatio * 0.46) * 10) / 10,
      ryPx: Math.round(Math.max(5.5, w * shRatio * 0.42 * ryMul) * 10) / 10,
      opacity: Math.round(0.28 * alphaMul * 100) / 100,
      blurPx: 4,
      kind: 'foot',
    },
  ];
}

/**
 * Layered depth sorting that permanently resolves both V5 bugs:
 * 1) No `lamp zIndex = 268` override (night glow renders in a separate blend overlay);
 * 2) Rugs stay strictly below the shadow layer (z=180) so dolls/pets on rugs retain their shadows;
 * 3) Surface children inherit `parentZ + 4`, so lamps/orreries on desks NEVER disappear behind desks.
 */
export function computeV6PlacementZIndex(
  placement: V6Placement,
  allById: Readonly<Record<string, V6Placement>>,
  depth = 0
): number {
  if (placement.layer === 'ceiling') return 1400;
  if (placement.layer === 'wall') return 60 + Math.round(placement.yPct);
  if (placement.layer === 'rug') {
    return Math.min(172, 110 + Math.round(Math.max(0, placement.yPct - 60) * 1.4));
  }

  if (placement.layer === 'surface' && placement.parentInstanceId && depth < 3) {
    const parent = allById[placement.parentInstanceId];
    if (parent) {
      const parentZ = computeV6PlacementZIndex(parent, allById, depth + 1);
      const uTieBreak = Math.round((placement.surfaceU ?? 0.5) * 4);
      return parentZ + 4 + uTieBreak;
    }
  }

  // High-resolution Y-Sort band for floor furniture and pets (yPct 64..95 -> 940..1250)
  return 300 + Math.round(placement.yPct * 10);
}

/** Compute Y-Sort Z-index for a 3D character doll standing at `yPct` on the floor plane. */
export function computeV6DollZIndex(yPct: number): number {
  return 300 + Math.round(yPct * 10) + 2;
}

/**
 * Compute the visual top Y (in world px) of a parent furniture/ceiling placement.
 * Ceiling items (`layer === 'ceiling'`) use top-anchor (`translate(-50%, 0)`), while
 * floor/wall/rug items use bottom-anchor (`translate(-50%, -100%)`).
 */
export function getV6ParentTopWorldY(
  parent: Pick<V6Placement, 'layer' | 'yPct'>,
  parentBox: { heightPx: number },
  floorHeightPx: number = V6_FLOOR_HEIGHT_PX
): number {
  const anchorY = (parent.yPct / 100) * floorHeightPx;
  return parent.layer === 'ceiling' ? anchorY : anchorY - parentBox.heightPx;
}

/**
 * Resolve exact world percentage `(xPct, yPct)` of a child stacked on a parent's surface slot,
 * so dragging the parent furniture moves all stacked children in real-time lockstep.
 */
export function resolveV6PlacementWorldPct(
  placement: V6Placement,
  allById: Readonly<Record<string, V6Placement>>,
  floorWidthPx: number = V6_FLOOR_WIDTH_PX,
  floorHeightPx: number = V6_FLOOR_HEIGHT_PX
): { xPct: number; yPct: number; attachedToParent: boolean } {
  if (placement.layer !== 'surface' || !placement.parentInstanceId) {
    return { xPct: placement.xPct, yPct: placement.yPct, attachedToParent: false };
  }
  const parent = allById[placement.parentInstanceId];
  if (!parent) {
    return { xPct: placement.xPct, yPct: placement.yPct, attachedToParent: false };
  }
  const parentDef = resolveV6ItemDef(parent.itemId);
  const parentManifest = parentDef ? resolveV6AssetEntry(parentDef.assetPath) : undefined;
  const slot =
    parentManifest?.surfaceSlots?.find((s) => s.id === placement.surfaceSlotId) ??
    parentManifest?.surfaceSlots?.[0];
  if (!slot) {
    return { xPct: placement.xPct, yPct: placement.yPct, attachedToParent: false };
  }

  const parentBox = getV6PlacementRenderBoxPx(parent, parentDef, parentManifest);
  const parentCenterX = (parent.xPct / 100) * floorWidthPx;
  const parentTopY = getV6ParentTopWorldY(parent, parentBox, floorHeightPx);
  const parentLeftX = parentCenterX - parentBox.widthPx / 2;

  const u = Math.max(0, Math.min(1, placement.surfaceU ?? 0.5));
  const effectiveU = parent.flipped ? 1 - u : u;
  const slotSpanU = slot.uMin + effectiveU * (slot.uMax - slot.uMin);

  const childWorldX = parentLeftX + slotSpanU * parentBox.widthPx;
  const childWorldY = parentTopY + slot.topYPct * parentBox.heightPx;

  return {
    xPct: Math.round((childWorldX / floorWidthPx) * 1000) / 10,
    yPct: Math.round((childWorldY / floorHeightPx) * 1000) / 10,
    attachedToParent: true,
  };
}

export interface SurfaceSlotHitResult {
  parentInstanceId: string;
  slot: V6SurfaceSlotDef;
  surfaceU: number;
  snapXPct: number;
  snapYPct: number;
  distancePx: number;
}

/**
 * Determine whether an item can be magnetically placed on secondary furniture surfaces
 * (lamps, orreries, globes, trophies, pets, plushies, small plants, gramophones).
 */
export function isV6ItemStackable(itemId: string): boolean {
  const def = resolveV6ItemDef(itemId);
  if (!def) return false;
  const manifest = resolveV6AssetEntry(def.assetPath);
  if (manifest !== undefined) {
    return manifest.stackable;
  }
  return def.roomZone === 'pet';
}

export function getV6ItemFoleyMaterial(itemId: string): V6FoleyMaterial {
  const def = resolveV6ItemDef(itemId);
  if (!def) return 'wood';
  const manifest = resolveV6AssetEntry(def.assetPath);
  return manifest?.material ?? 'wood';
}

/**
 * Magnetic hit-test for dropping a stackable item onto any desk, vanity, shelf, bed, or table surface.
 */
export function findBestSurfaceSlotHit(
  dragItemId: string,
  worldX: number,
  worldY: number,
  floorPlacements: readonly V6Placement[],
  excludeInstanceId?: string,
  floorWidthPx: number = V6_FLOOR_WIDTH_PX,
  floorHeightPx: number = V6_FLOOR_HEIGHT_PX,
  snapRadiusPx = 42
): SurfaceSlotHitResult | null {
  if (!isV6ItemStackable(dragItemId)) return null;

  let best: SurfaceSlotHitResult | null = null;

  for (const candidate of floorPlacements) {
    if (candidate.instanceId === excludeInstanceId) continue;
    if (candidate.layer === 'surface' || candidate.layer === 'rug') continue;

    const parentDef = resolveV6ItemDef(candidate.itemId);
    if (!parentDef) continue;
    const parentManifest = resolveV6AssetEntry(parentDef.assetPath);
    if (!parentManifest?.surfaceSlots || parentManifest.surfaceSlots.length === 0) continue;

    const parentBox = getV6PlacementRenderBoxPx(candidate, parentDef, parentManifest);
    const parentCenterX = (candidate.xPct / 100) * floorWidthPx;
    const parentTopY = getV6ParentTopWorldY(candidate, parentBox, floorHeightPx);
    const parentLeftX = parentCenterX - parentBox.widthPx / 2;

    for (const slot of parentManifest.surfaceSlots) {
      const occupiedCount = floorPlacements.filter(
        (p) =>
          p.instanceId !== excludeInstanceId &&
          p.parentInstanceId === candidate.instanceId &&
          p.surfaceSlotId === slot.id
      ).length;
      if (occupiedCount >= slot.maxItems) continue;

      const xMinPx = parentLeftX + slot.uMin * parentBox.widthPx;
      const xMaxPx = parentLeftX + slot.uMax * parentBox.widthPx;
      const surfaceYPx = parentTopY + slot.topYPct * parentBox.heightPx;

      const clampedX = Math.max(xMinPx, Math.min(xMaxPx, worldX));
      const dx = worldX - clampedX;
      const dy = worldY - surfaceYPx;
      const dist = Math.hypot(dx, dy);

      if (dist <= snapRadiusPx && (!best || dist < best.distancePx)) {
        const rawU = (clampedX - xMinPx) / Math.max(1, xMaxPx - xMinPx);
        const surfaceU = Math.round((candidate.flipped ? 1 - rawU : rawU) * 100) / 100;
        const clamped = clampV6PlacementCoords(
          'surface',
          (clampedX / floorWidthPx) * 100,
          (surfaceYPx / floorHeightPx) * 100
        );
        best = {
          parentInstanceId: candidate.instanceId,
          slot,
          surfaceU,
          snapXPct: clamped.xPct,
          snapYPct: clamped.yPct,
          distancePx: dist,
        };
      }
    }
  }

  return best;
}
