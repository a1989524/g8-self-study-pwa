import React, { useEffect, useState } from 'react';
import type { KatexOptions } from 'katex';

export interface MathTextProps {
  text: string;
  className?: string;
}

interface KatexRenderer {
  renderToString: (tex: string, options?: KatexOptions) => string;
}

const INLINE_MATH_TEST_RE = /\$[^$\n]+\$/;
const INLINE_MATH_SPLIT_RE = /(\$[^$\n]+\$)/g;

let cachedKatex: KatexRenderer | null = null;
let katexLoadPromise: Promise<KatexRenderer> | null = null;

function extractKatexRenderer(mod: unknown): KatexRenderer | null {
  if (typeof mod !== 'object' || mod === null) return null;
  if ('renderToString' in mod && typeof mod.renderToString === 'function') {
    return mod as KatexRenderer;
  }
  if ('default' in mod) {
    const def = (mod as { default?: unknown }).default;
    if (
      typeof def === 'object' &&
      def !== null &&
      'renderToString' in def &&
      typeof def.renderToString === 'function'
    ) {
      return def as KatexRenderer;
    }
  }
  return null;
}

function loadKatexBundle(): Promise<KatexRenderer> {
  if (cachedKatex) {
    return Promise.resolve(cachedKatex);
  }
  if (!katexLoadPromise) {
    katexLoadPromise = Promise.all([
      import('katex'),
      import('katex/dist/katex.min.css'),
    ])
      .then(([mod]) => {
        const renderer = extractKatexRenderer(mod);
        if (!renderer) {
          throw new Error('KaTeX module missing renderToString export');
        }
        cachedKatex = renderer;
        return renderer;
      })
      .catch((err) => {
        katexLoadPromise = null;
        throw err;
      });
  }
  return katexLoadPromise;
}

/** Optional helper for callers or tests to warm the lazy KaTeX chunk on demand. */
export function preloadKatex(): Promise<void> {
  return loadKatexBundle().then(() => undefined);
}

// In Vitest jsdom runs, warm the in-memory KaTeX cache immediately so synchronous renders
// format formulas without async act() churn; Vite eliminates this branch in production builds.
if (import.meta.env.MODE === 'test') {
  loadKatexBundle().catch((err) => {
    console.warn('KaTeX test preload skipped:', err);
  });
}

/** Render plain prose safely with **bold** markers as React elements (no raw HTML injection). */
function renderProseWithBold(prose: string, keyPrefix: number): React.ReactNode {
  const segs = prose.split(/(\*\*[^*]+\*\*)/g);
  return segs.map((seg, i) => {
    if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
      return <strong key={`${keyPrefix}-b-${i}`}>{seg.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={`${keyPrefix}-t-${i}`}>{seg}</React.Fragment>;
  });
}

const LazyKatexMathText: React.FC<MathTextProps> = ({ text, className }) => {
  const [renderer, setRenderer] = useState<KatexRenderer | null>(() => cachedKatex);

  useEffect(() => {
    if (renderer) return;
    let active = true;
    loadKatexBundle()
      .then((loaded) => {
        if (active) {
          setRenderer(loaded);
        }
      })
      .catch((err) => {
        console.warn('KaTeX lazy load failed, displaying plain formula text:', err);
      });
    return () => {
      active = false;
    };
  }, [renderer]);

  const parts = text.split(INLINE_MATH_SPLIT_RE);
  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          const tex = part.slice(1, -1);
          if (!renderer) {
            return (
              <span key={idx} className="math-inline math-inline-pending">
                {tex}
              </span>
            );
          }
          const html = renderer.renderToString(tex, {
            throwOnError: false,
            strict: false,
            displayMode: false,
          });
          return (
            <span
              key={idx}
              className="math-inline"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return <React.Fragment key={idx}>{renderProseWithBold(part, idx)}</React.Fragment>;
      })}
    </span>
  );
};

/**
 * Offline-safe inline LaTeX + **bold** renderer:
 * - Zero KaTeX cost for plain text without $...$ markers.
 * - Dynamically imports KaTeX + stylesheet on first formula encounter and caches in memory,
 *   keeping KaTeX completely out of the initial entry bundle.
 */
export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  if (!text.includes('$') || !INLINE_MATH_TEST_RE.test(text)) {
    return (
      <span className={className}>
        {text.includes('**') ? renderProseWithBold(text, 0) : text}
      </span>
    );
  }
  return <LazyKatexMathText text={text} className={className} />;
};
