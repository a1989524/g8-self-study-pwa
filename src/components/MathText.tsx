import React from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathTextProps {
  text: string;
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

/**
 * Offline-safe inline LaTeX + **bold** renderer: splits on $...$, renders formulas locally
 * via bundled KaTeX, and keeps all prose safely as React nodes.
 */
export const MathText: React.FC<MathTextProps> = ({ text }) => {
  const parts = text.split(/(\$[^$\n]+\$)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          const tex = part.slice(1, -1);
          const html = katex.renderToString(tex, {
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
    </>
  );
};
