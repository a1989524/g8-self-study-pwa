import React from 'react';
import { BookOpen, CheckCircle2, Play, Sun, Sunset, ExternalLink, Coffee } from 'lucide-react';
import type { AppStateV1, BioGeoSubject, StudyBlockId } from '../core/types';
import { BLOCK_DEFINITIONS, MATH_PAPERS_META } from '../data/catalog';
import { BIO8A_OBJECTIVES, BIO8A_OCCLUSIONS } from '../data/bio8a';
import { GEO8A_OBJECTIVES, GEO8A_OCCLUSIONS } from '../data/geo8a';
import { getDueQuestionIds } from '../core/fsrsEngine';
import { buildDailyReceipt } from '../core/rewardEngine';
import { AppIcon } from './AppIcon';

interface TodayBoardProps {
  state: AppStateV1;
  dateKey: string;
  onStartBlock: (blockId: StudyBlockId) => void;
  onUpdateSettings: (patch: Partial<AppStateV1['settings']>) => void;
  onOpenReceipt: () => void;
  onOpenKnowledgeHub?: (subject?: BioGeoSubject) => void;
}

export const TodayBoard: React.FC<TodayBoardProps> = ({
  state,
  dateKey,
  onStartBlock,
  onUpdateSettings,
  onOpenReceipt,
  onOpenKnowledgeHub,
}) => {
  const bioOccCount = BIO8A_OCCLUSIONS.length;
  const bioTotalCount = bioOccCount + BIO8A_OBJECTIVES.length;
  const geoOccCount = GEO8A_OCCLUSIONS.length;
  const geoTotalCount = geoOccCount + GEO8A_OBJECTIVES.length;
  const daily = state.dailyRecords[dateKey];
  const receipt = buildDailyReceipt(state, dateKey);
  const now = new Date();
  const dueAll = getDueQuestionIds(state.fsrsCards, now).length;
  const dueBioGeo = getDueQuestionIds(
    state.fsrsCards,
    now,
    state.settings.bioGeoDayMode
  ).length;
  const dueChinese = getDueQuestionIds(state.fsrsCards, now, 'chinese').length;
  const dueEnglish = getDueQuestionIds(state.fsrsCards, now, 'english').length;

  const morningBlocks = BLOCK_DEFINITIONS.filter((b) => b.slot === 'morning');
  const afternoonBlocks = BLOCK_DEFINITIONS.filter((b) => b.slot === 'afternoon');

  const renderBlockCard = (block: (typeof BLOCK_DEFINITIONS)[number]) => {
    const res = daily?.blockResults[block.id];
    const isCleared = Boolean(res?.cleared);
    const dueCount =
      block.id === 'block1_biogeo'
        ? dueBioGeo
        : block.id === 'block2_chinese'
          ? dueChinese
          : block.id === 'block4_english'
            ? dueEnglish
            : block.id === 'block6_review'
              ? dueAll
              : 0;

    return (
      <div
        key={block.id}
        className={`block-card ${isCleared ? 'cleared' : ''}`}
        data-testid={`block-card-${block.id}`}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span className={`badge ${block.isMain ? 'badge-main' : 'badge-bonus'}`}>
              {block.isMain ? '主线必做' : '进阶收口'}
            </span>
            <span className="badge" style={{ background: 'var(--bg-soft)', color: 'var(--ink-sub)' }}>
              约 {block.targetMinutes} 分钟
            </span>
            {dueCount > 0 && (
              <span className="badge badge-due">到期复习 {dueCount} 题</span>
            )}
            {isCleared && (
              <span className="badge badge-done">
                <CheckCircle2 size={14} /> 已通关 +{res?.coinsAwarded ?? 0} 币
              </span>
            )}
          </div>
        </div>

        <h3 style={{ margin: '4px 0 0', color: block.accent, fontSize: '1.08em' }}>
          {block.title}
        </h3>
        <div style={{ fontSize: '0.86em', color: 'var(--ink-sub)' }}>{block.subtitle}</div>

        {/* Inline quick selectors for flexible blocks */}
        {block.id === 'block1_biogeo' && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${state.settings.bioGeoDayMode === 'bio' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.86em' }}
              onClick={() => onUpdateSettings({ bioGeoDayMode: 'bio' })}
            >
              主攻八上生物（{bioTotalCount}题含{bioOccCount}图）
            </button>
            <button
              type="button"
              className={`btn ${state.settings.bioGeoDayMode === 'geo' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.86em' }}
              onClick={() => onUpdateSettings({ bioGeoDayMode: 'geo' })}
            >
              主攻八上地理（{geoTotalCount}题含{geoOccCount}图）
            </button>
            {onOpenKnowledgeHub && (
              <button
                type="button"
                className="btn btn-ghost"
                style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.84em', color: '#0f766e' }}
                onClick={() => onOpenKnowledgeHub(state.settings.bioGeoDayMode)}
              >
                <BookOpen size={15} /> 按章/节进知识点库
              </button>
            )}
          </div>
        )}

        {block.id === 'block3_math' && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <label htmlFor="math-paper-select" style={{ fontSize: '0.85em', fontWeight: 700 }}>
              选择期末卷：
            </label>
            <select
              id="math-paper-select"
              value={state.settings.selectedMathPaper}
              onChange={(e) => onUpdateSettings({ selectedMathPaper: e.target.value })}
              style={{
                minHeight: 38,
                padding: '4px 10px',
                borderRadius: 10,
                border: '1.5px solid var(--border-soft)',
                background: '#fff',
                fontWeight: 700,
              }}
            >
              {MATH_PAPERS_META.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.code} · {m.title}（前17题）
                </option>
              ))}
            </select>
            <a
              href="https://www.geogebra.org/mathpractice/zh-CN"
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: '0.82em', color: '#1d4ed8', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}
            >
              GeoGebra 代数步进 <ExternalLink size={13} />
            </a>
          </div>
        )}

        {block.id === 'block5_rotate' && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {(
              [
                ['history', '历史 45秒寻宝'],
                ['physics', '物理 PhET 实验表'],
                ['biogeo_review', '地生副科二刷'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                className={`btn ${state.settings.rotateBlockMode === mode ? 'btn-primary' : 'btn-ghost'}`}
                style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.85em' }}
                onClick={() => onUpdateSettings({ rotateBlockMode: mode })}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div
          style={{
            fontSize: '0.8em',
            color: 'var(--ink-muted)',
            background: 'var(--bg-soft)',
            padding: '8px 10px',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <AppIcon name="pencil" size={15} />
          <span>{block.paperTip}</span>
        </div>

        <div style={{ marginTop: 'auto', paddingTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.82em', color: 'var(--ink-sub)' }}>
            {res
              ? `首作 ${res.firstTryCorrectCount}/${res.totalQuestions}（${Math.round((res.firstTryCorrectCount / Math.max(1, res.totalQuestions)) * 100)}%）`
              : '尚未开始'}
          </span>
          <button
            type="button"
            className={`btn ${isCleared ? 'btn-ghost' : 'btn-primary'}`}
            data-testid={`start-${block.id}`}
            onClick={() => onStartBlock(block.id)}
          >
            <Play size={16} />
            {isCleared ? '再练巩固' : '开始闯关'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div data-testid="today-board">
      {/* Daily Progress Hero */}
      <div className="card" style={{ background: 'linear-gradient(135deg, #f0fdfa 0%, #fffdf9 100%)', borderColor: '#99f6e4' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <div
              style={{
                fontSize: '0.85em',
                fontWeight: 700,
                color: 'var(--emerald)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <AppIcon name="calendar" size={16} />
              <span>{dateKey} · 6 小时独自在家 3＋3 短跑作战板</span>
            </div>
            <h2 style={{ margin: '4px 0 6px' }}>
              已完成 {receipt.clearedBlockCount} / 6 块 · 今日能量 {receipt.totalCoinsEarned} 币
            </h2>
            <div
              style={{
                fontSize: '0.88em',
                color: 'var(--ink-sub)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {receipt.unlockedEarlyOff ? (
                <>
                  <AppIcon name="celebrate" size={17} />
                  <span>
                    全部 6 块高质量通关！已解锁【提前下班权】＋【真懂金星】＋今晚 40 分钟娱乐！
                  </span>
                </>
              ) : receipt.unlockedEntertainmentMins > 0 ? (
                <>
                  <AppIcon name="check" size={17} />
                  <span>
                    4 个主线块已达标，解锁今晚 {receipt.unlockedEntertainmentMins}{' '}
                    分钟正当娱乐！再清剩余块即可拿今日真懂金星。
                  </span>
                </>
              ) : (
                <span>
                  完成 4 个主线块（或满 40 币）解锁今晚 40 分钟娱乐；全清 6 块且 ≥ 65
                  币解锁【提前下班＋真懂金星】！
                </span>
              )}
            </div>
          </div>
          <button className="btn btn-amber" onClick={onOpenReceipt}>
            查看今日下班回执单
          </button>
        </div>
        <div className="progress-track" style={{ marginTop: 12 }}>
          <div className="progress-fill" style={{ width: `${Math.round((receipt.clearedBlockCount / 6) * 100)}%` }} />
        </div>
      </div>

      {/* Morning 3 Blocks */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '18px 0 10px', fontWeight: 800, color: '#0f766e' }}>
        <Sun size={20} /> 上午黄金 3 块（建议 09:00–12:00，每块中间远眺走动 10 分钟）
      </div>
      <div className="grid-2">{morningBlocks.map(renderBlockCard)}</div>

      {/* Midday Rest Divider */}
      <div
        className="card"
        style={{
          marginTop: 16,
          background: '#fffbeb',
          borderColor: '#fde68a',
          padding: '12px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <Coffee size={22} color="#b45309" />
        <div>
          <strong>午休护眼隔离段（12:00–14:15，不计入 6 小时）</strong>：吃午饭＋强制闭眼躺睡 30–40 分钟＋室内轻活动，杜绝下午大脑宕机。
        </div>
      </div>

      {/* Afternoon 3 Blocks */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '18px 0 10px', fontWeight: 800, color: '#b45309' }}>
        <Sunset size={20} /> 下午轮换与收口 3 块（建议 14:15–17:30，全部清零即可提前下班！）
      </div>
      <div className="grid-2">{afternoonBlocks.map(renderBlockCard)}</div>
    </div>
  );
};
