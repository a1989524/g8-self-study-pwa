import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CABIN_CATALOG } from '../src/data/cabinCatalog';
import { ICON_PATHS, MASCOT_PATHS } from '../src/data/iconManifest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOFTWARE_ROOT = path.resolve(__dirname, '..');

describe('[ZERO-EMOJI & 76-ASSET DISK GATE] 全站源码零 Emoji 与 76 张生图磁盘完整性硬门禁', () => {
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

  it('全部 76 张独立生图资源（44 图标/勋章 + 5 吉祥物 + 24 星屋图鉴 + 3 PWA 图标）磁盘存在、非空且总 WebP 体积 < 2.0 MB', () => {
    const publicRoot = path.join(SOFTWARE_ROOT, 'public');
    const artRoot = path.join(publicRoot, 'art');

    const allRelativePaths = new Set([
      ...Object.values(ICON_PATHS),
      ...Object.values(MASCOT_PATHS),
      ...CABIN_CATALOG.map((item) => item.assetPath),
      './apple-touch-icon.png',
      './icon-192.png',
      './icon-512.png',
    ]);
    expect(allRelativePaths.size).toBe(76);

    for (const rel of allRelativePaths) {
      const abs = path.resolve(publicRoot, rel.replace(/^\.\//, ''));
      expect(fs.existsSync(abs), `Missing bespoke asset on disk: ${rel}`).toBe(true);
      const stat = fs.statSync(abs);
      expect(stat.size, `Empty/corrupt asset on disk: ${rel}`).toBeGreaterThan(500);
    }

    let totalArtBytes = 0;
    let totalArtFiles = 0;
    const walkArt = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkArt(full);
        else {
          totalArtFiles += 1;
          totalArtBytes += fs.statSync(full).size;
        }
      }
    };
    walkArt(artRoot);
    expect(totalArtFiles).toBe(73);
    expect(totalArtBytes).toBeLessThan(2 * 1024 * 1024);
  });
});
