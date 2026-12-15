import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Play, RotateCcw, Sparkles } from 'lucide-react';
import type { OcclusionQuestion } from '../core/types';
import { playCorrect, playTap } from '../core/soundEngine';
import { AppIcon } from './AppIcon';

const CIRCLED_NUMS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';

export interface DiagramPreviewProps {
  svgMarkup: string;
  occlusion: OcclusionQuestion;
  onStartDiagramDrill?: () => void;
  /** Default true: shows all labeled answers immediately; false starts in self-test mask mode */
  defaultRevealed?: boolean;
  compact?: boolean;
  /** 'reference' (default) = full legend + 3 action buttons; 'explore' = Zen interactive tap-to-reveal */
  mode?: 'reference' | 'explore';
  /** Fired once when all hotspots have been explored in mode="explore" */
  onAllExplored?: () => void;
  /** Enable subtle Web Audio tap/chime feedback in explore mode */
  soundEnabled?: boolean;
}

export const DiagramPreview: React.FC<DiagramPreviewProps> = ({
  svgMarkup,
  occlusion,
  onStartDiagramDrill,
  defaultRevealed = true,
  compact = false,
  mode = 'reference',
  onAllExplored,
  soundEnabled = false,
}) => {
  const [allRevealed, setAllRevealed] = useState<boolean>(
    mode === 'explore' ? false : defaultRevealed
  );
  const [revealedNums, setRevealedNums] = useState<number[]>([]);
  const [activeExploreNum, setActiveExploreNum] = useState<number | null>(null);
  const exploredFiredRef = useRef<boolean>(false);

  useEffect(() => {
    setAllRevealed(mode === 'explore' ? false : defaultRevealed);
    setRevealedNums([]);
    setActiveExploreNum(null);
    exploredFiredRef.current = false;
  }, [occlusion.id, defaultRevealed, mode]);

  const toggleSingleHotspot = (num: number) => {
    if (mode === 'explore') {
      setActiveExploreNum(num);
      const isAlready = revealedNums.includes(num);
      if (isAlready) {
        playTap(soundEnabled);
        return;
      }
      const next = [...revealedNums, num];
      setRevealedNums(next);
      const total = occlusion.hotspots.length;
      if (total > 0 && next.length >= total && !exploredFiredRef.current) {
        exploredFiredRef.current = true;
        playCorrect(soundEnabled, 3);
        onAllExplored?.();
      } else {
        playTap(soundEnabled);
      }
      return;
    }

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

  const totalHotspots = occlusion.hotspots.length;
  const revealedCount = allRevealed ? totalHotspots : revealedNums.length;
  const allExploreDone = mode === 'explore' && totalHotspots > 0 && revealedNums.length >= totalHotspots;
  const activeExploreHotspot =
    mode === 'explore' && activeExploreNum !== null
      ? occlusion.hotspots.find((h) => h.num === activeExploreNum) ?? null
      : null;

  if (mode === 'explore') {
    return (
      <div
        className={`diagram-preview-box diagram-explore-box ${compact ? 'compact' : ''}`}
        data-testid={`diagram-preview-${occlusion.diagramId}`}
        data-mode="explore"
      >
        <div
          className="diagram-preview-bar"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginBottom: 10,
          }}
        >
          <strong style={{ fontSize: '1.02em', color: 'var(--ink-main)' }}>
            {occlusion.diagramTitle}
          </strong>
          <span
            className={`badge ${allExploreDone ? 'badge-done' : 'badge-main'}`}
            data-testid="explore-progress-badge"
          >
            {allExploreDone ? (
              <>
                <AppIcon name="sparkle" size={15} /> 全部 {totalHotspots} 处已点亮！
              </>
            ) : (
              `已探秘 ${revealedCount} / ${totalHotspots}`
            )}
          </span>
        </div>

        <div className="occlusion-wrap" style={{ marginBottom: 10 }}>
          <div dangerouslySetInnerHTML={{ __html: svgMarkup }} />
          {occlusion.hotspots.map((hs) => {
            const isShown = revealedNums.includes(hs.num);
            const isSelected = activeExploreNum === hs.num;
            const circled = CIRCLED_NUMS[hs.num - 1] ?? `#${hs.num}`;
            const shownPrefix = CIRCLED_NUMS[hs.num - 1] ?? `${hs.num}.`;
            return (
              <button
                key={hs.num}
                type="button"
                className={`hotspot-pill ${isShown ? 'solved' : 'explore-pulse'} ${isSelected ? 'active' : ''}`}
                style={{
                  left: `${hs.xPct}%`,
                  top: `${hs.yPct}%`,
                  ...(isShown
                    ? {}
                    : {
                        background: '#fffbeb',
                        borderColor: '#f59e0b',
                        color: '#b45309',
                      }),
                }}
                onClick={() => toggleSingleHotspot(hs.num)}
                aria-label={
                  isShown
                    ? `标号 ${hs.num}：${hs.displayAnswer}`
                    : `标号 ${hs.num}（点击点亮揭秘）`
                }
              >
                {isShown ? `${shownPrefix} ${hs.displayAnswer}` : circled}
              </button>
            );
          })}
        </div>

        <div
          className="diagram-explore-reveal-bar"
          data-testid="explore-reveal-bar"
          style={{
            minHeight: 48,
            padding: '10px 14px',
            borderRadius: 12,
            border: `1.5px solid ${allExploreDone ? '#86efac' : '#99f6e4'}`,
            background: allExploreDone ? '#f0fdf4' : '#f0fdfa',
            color: 'var(--ink-main)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: '0.95em',
          }}
        >
          {activeExploreHotspot ? (
            <>
              <span
                style={{
                  fontWeight: 800,
                  color: '#0f766e',
                  fontSize: '1.08em',
                  flexShrink: 0,
                }}
              >
                {CIRCLED_NUMS[activeExploreHotspot.num - 1] ?? `${activeExploreHotspot.num}.`}
              </span>
              <span style={{ lineHeight: 1.45 }}>
                <strong>{activeExploreHotspot.displayAnswer}</strong>
                {activeExploreHotspot.hint ? (
                  <span style={{ color: 'var(--ink-sub)' }}> · {activeExploreHotspot.hint}</span>
                ) : null}
              </span>
            </>
          ) : (
            <span
              style={{
                color: 'var(--ink-sub)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <AppIcon name="pointer" size={16} /> 点击图上闪动的编号气泡，逐个翻开结构名称
            </span>
          )}
        </div>

        {allExploreDone && (
          <div
            data-testid="explore-complete-toast"
            style={{
              marginTop: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color: '#15803d',
              fontWeight: 700,
              fontSize: '0.9em',
            }}
          >
            <Sparkles size={16} /> 全图探索完成！每个位置的名称都看清楚啦，继续下一步吧！
          </div>
        )}
      </div>
    );
  }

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
