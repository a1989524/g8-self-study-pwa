import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const LEGACY_KATEX_FONT_FILE_RE = /(?:^|\/)KaTeX_[^/]+\.(?:woff|ttf)$/i;
const LEGACY_KATEX_SRC_ENTRY_RE =
  /,?\s*url\(\s*['"]?[^)'"]*KaTeX_[^)'"]*\.(?:woff|ttf)['"]?\s*\)(?:\s*format\(\s*['"]?(?:woff|truetype)['"]?\s*\))?/gi;

function stripLegacyKatexFontsFromCss(css: string): string {
  if (!css.includes('KaTeX_')) return css;
  return css.replace(/@font-face\s*\{[^}]*\}/g, (block) => {
    if (!block.includes('KaTeX_')) return block;
    return block
      .replace(LEGACY_KATEX_SRC_ENTRY_RE, '')
      .replace(/src\s*:\s*,+/g, 'src:')
      .replace(/,\s*(?=[;}])/g, '');
  });
}

/**
 * Remove legacy KaTeX .woff and .ttf font files during production build while keeping
 * all modern .woff2 fonts (100% supported by iPadOS Safari & evergreen browsers), and
 * prune deleted fallback URLs from @font-face declarations to prevent 404 requests.
 */
function stripLegacyKatexFonts(): Plugin {
  return {
    name: 'strip-legacy-katex-fonts',
    apply: 'build',
    generateBundle(_options, bundle) {
      for (const [fileName, output] of Object.entries(bundle)) {
        if (output.type === 'asset' && LEGACY_KATEX_FONT_FILE_RE.test(fileName)) {
          delete bundle[fileName];
        }
      }

      for (const [fileName, output] of Object.entries(bundle)) {
        if (output.type !== 'asset' || !fileName.endsWith('.css')) continue;
        if (typeof output.source === 'string') {
          output.source = stripLegacyKatexFontsFromCss(output.source);
        } else {
          const decoded = new TextDecoder('utf-8').decode(output.source);
          const rewritten = stripLegacyKatexFontsFromCss(decoded);
          if (rewritten !== decoded) {
            output.source = new TextEncoder().encode(rewritten);
          }
        }
      }
    },
  };
}

export function resolveManualChunk(id: string): string | undefined {
  const normalized = id.replace(/\\/g, '/');

  if (normalized.includes('/node_modules/')) {
    if (
      normalized.includes('/node_modules/react/') ||
      normalized.includes('/node_modules/react-dom/') ||
      normalized.includes('/node_modules/scheduler/')
    ) {
      return 'vendor-react';
    }
    if (normalized.includes('/node_modules/ts-fsrs/')) {
      return 'vendor-fsrs';
    }
    if (normalized.includes('/node_modules/katex/')) {
      return 'vendor-katex';
    }
    if (normalized.includes('/node_modules/lucide-react/')) {
      return 'vendor-icons';
    }
    return undefined;
  }

  if (normalized.includes('/src/data/')) {
    if (/\/src\/data\/(?:math8aKnowledge|mathDeepExpand)/.test(normalized)) {
      return 'subject-math-deep';
    }
    if (/\/src\/data\/physicsDeepExpand/.test(normalized)) {
      return 'subject-physics-deep';
    }
    if (/\/src\/data\/chineseDeepExpand/.test(normalized)) {
      return 'subject-chinese-deep';
    }
    if (/\/src\/data\/historyDeepExpand/.test(normalized)) {
      return 'subject-history-deep';
    }
    if (/\/src\/data\/(?:cabinCatalogExpanded|dollCatalogExpanded)/.test(normalized)) {
      return 'catalog-shop-600';
    }
    if (/\/src\/data\/bio8a/.test(normalized)) return 'subject-bio';
    if (/\/src\/data\/geo8a/.test(normalized)) return 'subject-geo';
    if (/\/src\/data\/history8a/.test(normalized)) return 'subject-history';
    if (/\/src\/data\/physics8a/.test(normalized)) return 'subject-physics';
    if (/\/src\/data\/(?:english220|englishGrammar)/.test(normalized)) return 'subject-english';
    if (/\/src\/data\/chinese8a/.test(normalized)) return 'subject-chinese';
    if (/\/src\/data\/(?:mathV1to10|mathChapters)/.test(normalized)) return 'subject-math';
  }

  return undefined;
}

export default defineConfig({
  base: './',
  plugins: [react(), stripLegacyKatexFonts()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 4096,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: resolveManualChunk,
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx,mjs}'],
  },
});
