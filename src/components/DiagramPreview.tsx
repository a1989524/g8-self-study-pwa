import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Play, RotateCcw } from 'lucide-react';
import type { OcclusionQuestion } from '../core/types';

const CIRCLED_NUMS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';

export interface DiagramPreviewProps {
  svgMarkup: string;
  occlusion: OcclusionQuestion;
  onStartDiagramDrill?: () => void;
  /** Default true: shows all labeled answers immediately; false starts in self-test mask mode */
  defaultRevealed?: boolean;
  compact?: boolean;
}

export const DiagramPreview: React.FC<DiagramPreviewProps> = ({
  svgMarkup,
  occlusion,
  onStartDiagramDrill,
  defaultRevealed = true,
  compact = false,
}) => {
  const [allRevealed, setAllRevealed] = useState<boolean>(defaultRevealed);
  const [revealedNums, setRevealedNums] = useState<number[]>([]);

  useEffect(() => {
    setAllRevealed(defaultRevealed);
    setRevealedNums([]);
  }, [occlusion.id, defaultRevealed]);

  const toggleSingleHotspot = (num: number) => {
    if (allRevealed) {
      // Clicking a pill in standard view switches to self-test mode with that pill hidden
      setAllRevealed(false);
      setRevealedNums(occlusion.hotspots.filter((h) => h.num !== num).map((h) => h.num));
      return;
    }
    setRevealedNums((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num]
    );
  };

  const handleSetAllRevealed = () => {
    setAllRevealed(true);
    setRevealedNums([]);
  };

  const handleSetSelfTest = () => {
    setAllRevealed(false);
    setRevealedNums([]);
  };

  const revealedCount = allRevealed ? occlusion.hotspots.length : revealedNums.length;

  return (
    <div
      className={`diagram-preview-box ${compact ? 'compact' : ''}`}
      data-testid={`diagram-preview-${occlusion.diagramId}`}
    >
      <div className="diagram-preview-bar">
        <div className="diagram-preview-title">
          <strong>{occlusion.diagramTitle}</strong>
          <span className="diagram-preview-meta">
            {allRevealed
              ? `标准图解模式 · 已显示全部 ${occlusion.hotspots.length} 处标注`
              : `遮挡自测模式 · 已翻开 ${revealedCount} / ${occlusion.hotspots.length}（点标号翻看）`}
          </span>
        </div>

        <div className="diagram-preview-actions">
          <button
            type="button"
            className={`btn ${allRevealed ? 'btn-primary' : 'btn-ghost'}`}
            style={{ padding: '6px 14px', fontSize: '0.86em' }}
            onClick={handleSetAllRevealed}
          >
            <Eye size={16} /> 显示标注
          </button>
          <button
            type="button"
            className={`btn ${!allRevealed ? 'btn-amber' : 'btn-ghost'}`}
            style={{ padding: '6px 14px', fontSize: '0.86em' }}
            onClick={handleSetSelfTest}
          >
            {allRevealed ? <EyeOff size={16} /> : <RotateCcw size={16} />}
            {allRevealed ? '遮挡自测' : '全部盖住'}
          </button>
          {onStartDiagramDrill && (
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '6px 14px', fontSize: '0.86em' }}
              onClick={onStartDiagramDrill}
            >
              <Play size={16} /> 进入默图专测
            </button>
          )}
        </div>
      </div>

      <div className="occlusion-wrap" style={{ marginBottom: 12 }}>
        <div dangerouslySetInnerHTML={{ __html: svgMarkup }} />
        {occlusion.hotspots.map((hs) => {
          const isShown = allRevealed || revealedNums.includes(hs.num);
          const circled = CIRCLED_NUMS[hs.num - 1] ?? `#${hs.num}`;
          const shownPrefix = CIRCLED_NUMS[hs.num - 1] ?? `${hs.num}.`;
          return (
            <button
              key={hs.num}
              type="button"
              className={`hotspot-pill ${isShown ? 'solved' : ''}`}
              style={{ left: `${hs.xPct}%`, top: `${hs.yPct}%` }}
              onClick={() => toggleSingleHotspot(hs.num)}
              aria-label={
                isShown
                  ? `标号 ${hs.num}：${hs.displayAnswer}（点击遮挡）`
                  : `标号 ${hs.num}（点击翻看标准标注）`
              }
            >
              {isShown ? `${shownPrefix} ${hs.displayAnswer}` : circled}
            </button>
          );
        })}
      </div>

      <div className="diagram-legend">
        {occlusion.hotspots.map((hs) => {
          const isShown = allRevealed || revealedNums.includes(hs.num);
          const circled = CIRCLED_NUMS[hs.num - 1] ?? `#${hs.num}`;
          return (
            <button
              key={hs.num}
              type="button"
              className={`diagram-legend-item ${isShown ? 'revealed' : 'masked'}`}
              onClick={() => toggleSingleHotspot(hs.num)}
            >
              <span className="diagram-legend-num">{circled}</span>
              <span className="diagram-legend-text">
                <strong>{isShown ? hs.displayAnswer : '点击翻看专名'}</strong>
                {hs.hint ? <span className="diagram-legend-hint"> · {hs.hint}</span> : null}
              </span>
            </button>
          );
        })}
      </div>

      {allRevealed && occlusion.explanation && (
        <div className="diagram-explain-note">
          <strong>图解主线：</strong>
          {occlusion.explanation}
        </div>
      )}
    </div>
  );
};
