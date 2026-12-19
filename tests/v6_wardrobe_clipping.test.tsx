import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  CHARACTER_ANCHORS,
  PaperDollRenderer,
  resolveHeadwearBox,
} from '../src/components/cabin/PaperDollRenderer';
import {
  DEFAULT_DOLL_OUTFITS,
  DOLL_CHARACTERS,
  DOLL_WARDROBE_CATALOG,
  equipDollLayer,
} from '../src/core/dollRig';
import type { DollOutfitState } from '../src/core/types';

async function loadNodeBuiltins(): Promise<{
  execFileSync: (file: string, args: string[], opts: { encoding: 'utf8' }) => string;
  resolvePath: (...segments: string[]) => string;
  dirname: (p: string) => string;
  fileURLToPath: (url: string) => string;
}> {
  const cpId = ['node', 'child_process'].join(':');
  const pathId = ['node', 'path'].join(':');
  const urlId = ['node', 'url'].join(':');
  const [cpMod, pathMod, urlMod] = await Promise.all([
    import(/* @vite-ignore */ cpId),
    import(/* @vite-ignore */ pathId),
    import(/* @vite-ignore */ urlId),
  ]);
  return {
    execFileSync: cpMod.execFileSync,
    resolvePath: pathMod.resolve,
    dirname: pathMod.dirname,
    fileURLToPath: urlMod.fileURLToPath,
  };
}

describe('[FEAT-V6-WARDROBE] G3 换装零穿模与 3D 黏土配饰校准回归锁', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('1. 彻底移除 Layer 3/6/7/8/10 五处扁平 2D SVG 贴片，保留 3D 黏土底图切换、星星创可贴、光环与表情特效', () => {
    const starryDress = DOLL_WARDROBE_CATALOG.find((i) => i.slot === 'dress' && i.theme === 'starry')!;
    const topItem = DOLL_WARDROBE_CATALOG.find((i) => i.slot === 'top')!;
    const bottomItem = DOLL_WARDROBE_CATALOG.find((i) => i.slot === 'bottom')!;
    const shoesItem = DOLL_WARDROBE_CATALOG.find((i) => i.slot === 'shoes')!;
    const hairFrontItem = DOLL_WARDROBE_CATALOG.find((i) => i.slot === 'hair_front')!;
    const hairBackItem = DOLL_WARDROBE_CATALOG.find((i) => i.slot === 'hair_back')!;

    // Case A: top + bottom + shoes + hair_front + hair_back + star_bandage + aura + starry expression
    let berryTopBottom: DollOutfitState = {
      ...DEFAULT_DOLL_OUTFITS['berry']!,
      expression: 'starry',
      equippedLayers: { ...DEFAULT_DOLL_OUTFITS['berry']!.equippedLayers },
    };
    berryTopBottom = equipDollLayer(berryTopBottom, topItem.id, 'top');
    berryTopBottom = equipDollLayer(berryTopBottom, bottomItem.id, 'bottom');
    berryTopBottom = equipDollLayer(berryTopBottom, shoesItem.id, 'shoes');
    berryTopBottom = equipDollLayer(berryTopBottom, hairFrontItem.id, 'hair_front');
    berryTopBottom = equipDollLayer(berryTopBottom, hairBackItem.id, 'hair_back');
    berryTopBottom = equipDollLayer(berryTopBottom, 'dw-eye-star-bandage', 'eyewear');
    berryTopBottom = equipDollLayer(berryTopBottom, 'dw-aura-star-moon', 'aura');

    act(() => {
      root.render(React.createElement(PaperDollRenderer, { dollId: 'berry', outfit: berryTopBottom }));
    });

    for (const renderLayer of ['3', '6', '7', '8', '10']) {
      const group = container.querySelector(`g[data-render-layer="${renderLayer}"]`);
      expect(group, `Missing render layer ${renderLayer}`).not.toBeNull();
      const flatShapes = group!.querySelectorAll('path, rect, ellipse, circle, polygon');
      expect(flatShapes.length, `Flat 2D SVG patch leaked into layer ${renderLayer}`).toBe(0);
    }

    // Preserves star bandage, aura back/front, and starry expression FX
    expect(container.querySelector('g[data-layer="eyewear"][data-item-id="dw-eye-star-bandage"] rect')).not.toBeNull();
    expect(container.querySelector('g[data-layer="aura-back"]')).not.toBeNull();
    expect(container.querySelector('g[data-layer="aura-front"]')).not.toBeNull();
    expect(container.querySelector('g[data-layer="clay-starry-fx"]')).not.toBeNull();

    // Case B: switching to starry dress swaps 3D clay base asset with zero 2D dress patches
    const berryStarryDress = equipDollLayer(berryTopBottom, starryDress.id, 'dress');
    act(() => {
      root.render(React.createElement(PaperDollRenderer, { dollId: 'berry', outfit: berryStarryDress }));
    });
    const svg = container.querySelector('[data-testid="paper-doll-renderer"]');
    expect(svg!.getAttribute('data-clay-asset')).toBe('./art/dolls/doll-berry-starry.webp');
    const layer8 = container.querySelector('g[data-render-layer="8"]');
    expect(layer8!.querySelectorAll('path, rect, ellipse, circle').length).toBe(0);
  });

  it('2. 防双眼镜叠压：headwear=goggles 与 eyewear 同戴时自动上移避让，星团子绝无双镜碰撞', () => {
    const dangoSolo: DollOutfitState = {
      dollId: 'dango',
      expression: 'happy',
      equippedLayers: {
        headwear: 'dw-head-amber-goggles',
      },
    };
    const dangoDualShades = equipDollLayer(dangoSolo, 'dw-eye-heart-shades', 'eyewear');
    const dangoDualGoggles = equipDollLayer(dangoSolo, 'dw-eye-round-glasses', 'eyewear');

    act(() => {
      root.render(React.createElement(PaperDollRenderer, { dollId: 'dango', outfit: dangoSolo }));
    });
    const soloImg = container.querySelector('g[data-layer="headwear"] image');
    expect(soloImg).not.toBeNull();
    const soloY = Number(soloImg!.getAttribute('y'));

    for (const [label, outfit] of [
      ['goggles+heart_shades', dangoDualShades],
      ['goggles+round_glasses', dangoDualGoggles],
    ] as const) {
      act(() => {
        root.render(React.createElement(PaperDollRenderer, { dollId: 'dango', outfit }));
      });
      const hwGroup = container.querySelector('g[data-layer="headwear"]');
      const hwImg = hwGroup?.querySelector('image');
      const ewImg = container.querySelector('g[data-layer="eyewear"] image');
      expect(hwGroup?.getAttribute('data-goggles-avoidance'), label).toBe('true');
      expect(hwImg, label).not.toBeNull();
      expect(ewImg, label).not.toBeNull();

      const hwY = Number(hwImg!.getAttribute('y'));
      const hwH = Number(hwImg!.getAttribute('height'));
      const ewY = Number(ewImg!.getAttribute('y'));
      const ewH = Number(ewImg!.getAttribute('height'));

      // Forehead goggles must shift upward when eyewear is equipped
      expect(hwY, `${label} goggles did not shift up`).toBeLessThan(soloY);

      // Opaque vertical bounds of acc3d-goggles (y=101..218/320) vs eyewear (top >= 98/320) must have positive clearance
      const foreheadOpaqueBottom = hwY + hwH * (218 / 320);
      const eyewearOpaqueTop = ewY + ewH * (98 / 320);
      expect(
        eyewearOpaqueTop - foreheadOpaqueBottom,
        `${label} dual lenses overlap!`
      ).toBeGreaterThanOrEqual(8);
    }

    // Pure helper verifies upward shift across all 4 characters
    for (const char of DOLL_CHARACTERS) {
      const baseBox = resolveHeadwearBox(char.id, 'goggles', false);
      const shiftedBox = resolveHeadwearBox(char.id, 'goggles', true);
      expect(shiftedBox.y, `${char.id} goggles shift`).toBeLessThan(baseBox.y);
    }
  });

  it('3. 四角色锚点校准：nightcat lace_band 收窄至 164..176 居中落于双耳间，berry/yuzu 眼镜缩尺不压刘海，领结贴合衣领', () => {
    // Nightcat lace_band narrowed to [164, 176], centered at x=256, and crown-clipped above forehead/ears
    const ncLace = CHARACTER_ANCHORS.nightcat.headwear.lace_band;
    expect(ncLace.w).toBeGreaterThanOrEqual(164);
    expect(ncLace.w).toBeLessThanOrEqual(176);
    expect(ncLace.x + ncLace.w / 2).toBe(256);
    expect(ncLace.clipMaxY).toBeDefined();
    expect(ncLace.clipMaxY!).toBeLessThanOrEqual(112);

    act(() => {
      root.render(
        React.createElement(PaperDollRenderer, {
          dollId: 'nightcat',
          outfit: DEFAULT_DOLL_OUTFITS['nightcat']!,
        })
      );
    });
    const ncHeadImg = container.querySelector('g[data-layer="headwear"] image');
    expect(ncHeadImg).not.toBeNull();
    expect(Number(ncHeadImg!.getAttribute('width'))).toBe(ncLace.w);
    expect(ncHeadImg!.getAttribute('clip-path')).toMatch(/^url\(#/);

    // Berry & Yuzu eyewear shrunk to avoid cutting into bangs (opaque top >= 142)
    for (const id of ['berry', 'yuzu'] as const) {
      const shades = CHARACTER_ANCHORS[id].eyewear.heart_shades;
      const goggles = CHARACTER_ANCHORS[id].eyewear.goggles;
      expect(shades.w, `${id} heart_shades width`).toBeLessThanOrEqual(156);
      expect(goggles.w, `${id} eyewear goggles width`).toBeLessThanOrEqual(152);
      expect(shades.y + shades.h * (98 / 320), `${id} shades below bangs`).toBeGreaterThanOrEqual(142);
      expect(goggles.y + goggles.h * (101 / 320), `${id} goggles below bangs`).toBeGreaterThanOrEqual(143);
    }

    // Neck bow sits cleanly on collar across all 4 characters (below chin, not floating mid-chest)
    const chinBottom: Record<'berry' | 'yuzu' | 'dango' | 'nightcat', number> = {
      berry: 232,
      yuzu: 228,
      dango: 294,
      nightcat: 266,
    };
    for (const id of ['berry', 'yuzu', 'dango', 'nightcat'] as const) {
      const neck = CHARACTER_ANCHORS[id].neck;
      expect(neck.x + neck.w / 2, `${id} neck centered`).toBe(256);
      const bowOpaqueTop = neck.y + neck.h * (42 / 320);
      expect(bowOpaqueTop, `${id} neck bow below chin`).toBeGreaterThanOrEqual(chinBottom[id]);
      expect(neck.w, `${id} neck bow compact proportion`).toBeLessThanOrEqual(100);
    }
  });

  it('4. 资产像素级校验：新 acc3d-neck-bow.webp 320x320 顶部无后环透明 + doll-berry.webp 512x512 左脚踝白袜缺口已无缝修补', async () => {
    const { execFileSync, resolvePath, dirname, fileURLToPath } = await loadNodeBuiltins();
    const testDir = dirname(fileURLToPath(import.meta.url));
    const publicDollsDir = resolvePath(testDir, '../public/art/dolls');
    const bowPath = resolvePath(publicDollsDir, 'acc3d-neck-bow.webp');
    const berryPath = resolvePath(publicDollsDir, 'doll-berry.webp');
    const pyScript = [
      'import json, sys',
      'from PIL import Image',
      'import numpy as np',
      'bow = Image.open(sys.argv[1]).convert("RGBA")',
      'ba = np.asarray(bow)',
      'berry = Image.open(sys.argv[2]).convert("RGBA")',
      'bra = np.asarray(berry)',
      'res = {',
      '  "bowSize": list(bow.size),',
      '  "bowTop36MaxAlpha": int(ba[:36, :, 3].max()),',
      '  "bowCenterMaxAlpha": int(ba[100:220, 80:240, 3].max()),',
      '  "berrySize": list(berry.size),',
      '  "berryAnkleMinAlpha": int(bra[432:445, 210:222, 3].min()),',
      '}',
      'print(json.dumps(res))',
    ].join('\n');

    const raw = execFileSync('python', ['-c', pyScript, bowPath, berryPath], {
      encoding: 'utf8',
    });
    const metrics = JSON.parse(raw.trim()) as {
      bowSize: [number, number];
      bowTop36MaxAlpha: number;
      bowCenterMaxAlpha: number;
      berrySize: [number, number];
      berryAnkleMinAlpha: number;
    };

    expect(metrics.bowSize).toEqual([320, 320]);
    expect(metrics.bowTop36MaxAlpha).toBe(0);
    expect(metrics.bowCenterMaxAlpha).toBeGreaterThanOrEqual(250);
    expect(metrics.berrySize).toEqual([512, 512]);
    expect(metrics.berryAnkleMinAlpha).toBeGreaterThanOrEqual(245);
  });
});
