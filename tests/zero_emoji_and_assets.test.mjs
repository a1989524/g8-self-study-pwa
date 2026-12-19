import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CABIN_CATALOG, MIGA_ROOMS_META } from '../src/data/cabinCatalog';
import {
  V6_ASSET_MANIFEST,
  V6_BACKDROP_ASSETS,
  V6_CLEANED_ASSET_PATHS,
} from '../src/data/v6AssetManifest';
import { ICON_PATHS, MASCOT_PATHS } from '../src/data/iconManifest';
import { FAIRYTALE_MAP_THEMES } from '../src/components/map/mapThemes';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOFTWARE_ROOT = path.resolve(__dirname, '..');

describe('[ZERO-EMOJI & 174-ASSET DISK GATE] 全站源码零 Emoji 与 V5 171 张 WebP + 3 PWA 图标磁盘完整性硬门禁', () => {
  it('全站 src/ 下所有 .ts/.tsx/.css 及 index.html 严格 0 Emoji 字符', () => {
    const srcRoot = path.join(SOFTWARE_ROOT, 'src');
    const files = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx|css)$/.test(entry.name)) files.push(full);
      }
    };
    walk(srcRoot);
    files.push(path.join(SOFTWARE_ROOT, 'index.html'));
    expect(files.length).toBeGreaterThanOrEqual(45);

    // Match all pictographic emoji, dingbats, geometric play/star/misc symbols, and VS16;
    // exclude pure mathematical bidirectional arrow ↔ (U+2194) used in physics/geography formulas.
    const emojiRegex = /[\u2600-\u27BF\u2300-\u23FF\u2B50\u2B55\u25B6\u25C0\uFE0F]|\p{Extended_Pictographic}/gu;
    const hits = [];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const lines = content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        const matches = (line.match(emojiRegex) ?? []).filter((ch) => ch !== '↔');
        if (matches.length > 0) {
          hits.push(`${path.relative(SOFTWARE_ROOT, file)}:${idx + 1} -> ${matches.join('')}`);
        }
      });
    }
    expect(hits, `Emoji found:\n${hits.join('\n')}`).toEqual([]);
  });

  it('全部 174 张独立生图资源（171 张 public/art/**/*.webp + 3 个 PWA 图标，含 V4/V5 4F 新图）磁盘 100% 存在、src 引用 0 断链且体积健康', () => {
    const publicRoot = path.join(SOFTWARE_ROOT, 'public');
    const artRoot = path.join(publicRoot, 'art');
    const srcRoot = path.join(SOFTWARE_ROOT, 'src');

    const v2NewAssets = [
      './art/cabin/room-sweetcool.webp',
      './art/cabin/bed-devil-lace.webp',
      './art/cabin/vanity-berry.webp',
      './art/cabin/wardrobe-starry.webp',
      './art/cabin/trophy-cabinet.webp',
      './art/cabin/table-dessert.webp',
      './art/cabin/gramophone-retro.webp',
      './art/cabin/cat-tree.webp',
      './art/cabin/swing-star.webp',
      './art/cabin/crystal-orrery.webp',
      './art/cabin/gacha-booth.webp',
      './art/cabin/plant-monstera.webp',
      './art/cabin/fireplace-cozy.webp',
      './art/cabin/guitar-sweetcool.webp',
      './art/cabin/pet-batcat.webp',
      './art/cabin/pet-bunny.webp',
      './art/cabin/pet-hamster.webp',
      './art/cabin/pet-fox.webp',
      './art/cabin/trophy-mistake-mirror.webp',
      './art/cabin/trophy-star-hourglass.webp',
    ];
    expect(v2NewAssets.length).toBe(20);

    const mapPanoramaPaths = new Set();
    const mapLandmarkPaths = new Set();
    for (const theme of Object.values(FAIRYTALE_MAP_THEMES)) {
      for (const pano of theme.biomePanoramas) {
        mapPanoramaPaths.add(pano.imagePath);
      }
      mapLandmarkPaths.add(theme.landmarkImage);
      mapLandmarkPaths.add(theme.bossCastleImage);
      mapLandmarkPaths.add(theme.shrineImage);
    }
    expect(mapPanoramaPaths.size).toBe(18);
    expect(mapLandmarkPaths.size).toBe(9);

    const v3HouseAndDollAssets = [
      './art/cabin/room-living-candy.webp',
      './art/cabin/room-garden-terrace.webp',
      './art/dolls/doll-berry.webp',
      './art/dolls/doll-yuzu.webp',
    ];

    const v4NewAssets = [
      './art/cabin/house-elevator-4floor.webp',
      './art/cabin/house-rooftop-attic.webp',
      './art/cabin/room-observatory-loft.webp',
      './art/cabin/room-bakery-playroom.webp',
      './art/cabin/room-closet-boutique.webp',
      './art/cabin/room-studio-music.webp',
      './art/dolls/doll-berry-cream.webp',
      './art/dolls/doll-berry-starry.webp',
      './art/dolls/doll-dango.webp',
      './art/dolls/doll-nightcat.webp',
      './art/dolls/doll-yuzu-starry.webp',
      './art/dolls/doll-yuzu-sweetcool.webp',
      './art/dolls/acc3d-beret.webp',
      './art/dolls/acc3d-crown.webp',
      './art/dolls/acc3d-devil-ears.webp',
      './art/dolls/acc3d-goggles.webp',
      './art/dolls/acc3d-hand-boba.webp',
      './art/dolls/acc3d-hand-wand.webp',
      './art/dolls/acc3d-headphones.webp',
      './art/dolls/acc3d-heart-shades.webp',
      './art/dolls/acc3d-lace-band.webp',
      './art/dolls/acc3d-neck-bow.webp',
      './art/dolls/acc3d-wing-angel.webp',
      './art/dolls/acc3d-wing-devil.webp',
    ];
    expect(v4NewAssets.length).toBe(24);

    const allRegisteredWebp = new Set([
      ...Object.values(ICON_PATHS),
      ...Object.values(MASCOT_PATHS),
      ...CABIN_CATALOG.map((item) => item.assetPath),
      ...MIGA_ROOMS_META.map((room) => room.defaultRoomBgAsset),
      ...mapPanoramaPaths,
      ...mapLandmarkPaths,
      ...v3HouseAndDollAssets,
      ...v4NewAssets,
      ...V6_CLEANED_ASSET_PATHS,
    ]);
    expect(V6_BACKDROP_ASSETS.length).toBe(4);
    for (const bg of V6_BACKDROP_ASSETS) {
      expect(bg.width).toBe(1920);
      expect(bg.height).toBe(768);
      expect(bg.horizonYPct).toBe(60);
    }
    expect(V6_ASSET_MANIFEST['./art/cabin/win-sunny.webp']).toBeDefined();
    expect(V6_ASSET_MANIFEST['./art/cabin/win-moon.webp']).toBeDefined();
    expect(V6_ASSET_MANIFEST['./art/cabin-v6/win-observatory.webp']).toBeDefined();
    expect(V6_ASSET_MANIFEST['./art/cabin-v6/win-garden.webp']).toBeDefined();
    // 56 legacy cleaned sprites + 2 G3 3D windows + 4 full-bleed 1920x768 3D backdrops = 62
    expect(V6_CLEANED_ASSET_PATHS.length).toBe(62);
    expect(allRegisteredWebp.size).toBe(233);

    const allRelativePaths = new Set([
      ...allRegisteredWebp,
      './apple-touch-icon.png',
      './icon-192.png',
      './icon-512.png',
    ]);
    expect(allRelativePaths.size).toBe(236);

    for (const rel of [...v2NewAssets, ...v4NewAssets]) {
      expect(allRegisteredWebp.has(rel), `New asset not registered in catalog: ${rel}`).toBe(true);
      const abs = path.resolve(publicRoot, rel.replace(/^\.\//, ''));
      expect(fs.existsSync(abs), `Missing new asset on disk: ${rel}`).toBe(true);
      const stat = fs.statSync(abs);
      expect(stat.size, `Empty/corrupt asset on disk: ${rel}`).toBeGreaterThan(500);
      expect(stat.size, `Oversized WebP asset on disk: ${rel}`).toBeLessThan(200 * 1024);
    }

    for (const rel of allRelativePaths) {
      const abs = path.resolve(publicRoot, rel.replace(/^\.\//, ''));
      expect(fs.existsSync(abs), `Missing bespoke asset on disk: ${rel}`).toBe(true);
      const stat = fs.statSync(abs);
      expect(stat.size, `Empty/corrupt asset on disk: ${rel}`).toBeGreaterThan(500);
      if (rel.endsWith('.webp')) {
        expect(stat.size, `Oversized WebP asset on disk: ${rel}`).toBeLessThan(200 * 1024);
      }
    }

    // Scan every ./art/**/*.webp reference across Software/src/ -> 100% must exist on disk
    const srcArtRefs = new Set();
    const walkSrc = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkSrc(full);
        else if (/\.(ts|tsx|css)$/.test(entry.name)) {
          const content = fs.readFileSync(full, 'utf8');
          for (const match of content.matchAll(/\.\/art\/[a-z0-9/_-]+\.webp/g)) {
            srcArtRefs.add(match[0]);
          }
        }
      }
    };
    walkSrc(srcRoot);
    expect(srcArtRefs.size).toBe(233);
    for (const ref of srcArtRefs) {
      const abs = path.resolve(publicRoot, ref.replace(/^\.\//, ''));
      expect(fs.existsSync(abs), `Broken ./art reference in src/: ${ref}`).toBe(true);
    }

    let totalArtBytes = 0;
    const diskArtPaths = new Set();
    const walkArt = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkArt(full);
        else {
          const rel = './art/' + path.relative(artRoot, full).split(path.sep).join('/');
          diskArtPaths.add(rel);
          totalArtBytes += fs.statSync(full).size;
        }
      }
    };
    walkArt(artRoot);
    expect(diskArtPaths.size).toBe(233);
    for (const diskRel of diskArtPaths) {
      expect(
        srcArtRefs.has(diskRel),
        `Orphan unreferenced art file on disk: ${diskRel}`
      ).toBe(true);
    }
    // 171 V5 WebP (~3.38 MB) + 58 V6 cleaned sprites (~0.90 MB) + 4 full-bleed 1920x768 3D backdrops (~0.32 MB) -> strictly < 5.2 MB
    expect(totalArtBytes).toBeLessThan(5.2 * 1024 * 1024);
  });
});
