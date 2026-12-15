import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Play, Zap } from 'lucide-react';
import type {
  AppStateV1,
  KnowledgeSubject,
  MilestoneChest,
  QuestSubjectTab,
  SubjectTier,
} from '../core/types';
import {
  ALL_LEVEL_NODES,
  LEVEL_BY_ID,
  getRecommendedNextLevel,
  getRevengeQueue,
  getStationsBySubject,
} from '../data/levelMap';
import { MASCOT_PATHS } from '../data/iconManifest';
import { getEffectiveMistakeList } from '../core/mistakeBook';
import { playTap } from '../core/soundEngine';
import { AppIcon } from './AppIcon';
import {
  ORDERED_SUBJECT_THEMES,
  getFairytaleMapTheme,
} from './map/mapThemes';
import {
  HorizontalFairytaleMap,
  type LevelMistakeSummary,
} from './map/HorizontalFairytaleMap';

export interface QuestMapProps {
  state: AppStateV1;
  dateKey: string;
  activeSubject: QuestSubjectTab;
  onSelectSubject: (subject: QuestSubjectTab) => void;
  onStartLevel: (levelId: string) => void;
  onResumeSession: () => void;
  onStartRevenge: (subject: QuestSubjectTab, questionIds: string[]) => void;
  onClaimChest: (chest: MilestoneChest) => void;
  onOpenTwinBlitz: (defaultSubject: KnowledgeSubject) => void;
  onOpenLevelMistakes?: (levelId: string) => void;
  onOpenMistakeBook?: () => void;
  activeTier?: SubjectTier;
  onChangeTier?: (subject: QuestSubjectTab, tier: SubjectTier) => void;
}

const TIER_OPTIONS: ReadonlyArray<{ key: SubjectTier; label: string; tip: string }> = [
  { key: 'L1', label: 'L1', tip: '稳固基础（首通允许 1 次提示冲 3 星）' },
  { key: 'L2', label: 'L2', tip: '标准提分' },
  { key: 'L3', label: 'L3', tip: '高阶冲刺' },
];

function buildQuestionToLevelIndex(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const node of ALL_LEVEL_NODES) {
    for (const qId of node.questionIds) {
      if (!(qId in map)) {
        map[qId] = node.id;
      }
    }
  }
  return map;
}

const QUESTION_TO_LEVEL_ID: Record<string, string> = buildQuestionToLevelIndex();

export const QuestMap: React.FC<QuestMapProps> = ({
  state,
  dateKey,
  activeSubject,
  onSelectSubject,
  onStartLevel,
  onResumeSession,
  onStartRevenge,
  onClaimChest,
  onOpenTwinBlitz,
  onOpenLevelMistakes,
  onOpenMistakeBook,
  activeTier,
  onChangeTier,
}) => {
  const soundEnabled = state.settings.soundEnabled;
  const activeTheme = useMemo(() => getFairytaleMapTheme(activeSubject), [activeSubject]);
  const stations = useMemo(() => getStationsBySubject(activeSubject), [activeSubject]);
  const recommended = useMemo(
    () => getRecommendedNextLevel(state, activeSubject),
    [state, activeSubject]
  );
  const revengeQueue = useMemo(
    () => getRevengeQueue(state, activeSubject),
    [state, activeSubject]
  );

  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'gold' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (text: string, tone: 'info' | 'gold' = 'info') => {
    setToast({ text, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3600);
  };

  // Compute active mistakes & math red-flag counts per level for current subject
  const { mistakeSummaryByLevel, subjectActiveMistakeCount } = useMemo(() => {
    const mathHelpSet = new Set(state.mathHelpIds ?? []);
    const allMistakes = getEffectiveMistakeList(state, QUESTION_TO_LEVEL_ID);
    const activeQIds = new Set<string>();
    const activeLevelIdByQId = new Map<string, string>();
    let subjectActive = 0;

    for (const rec of allMistakes) {
      const isMathPinned = mathHelpSet.has(rec.questionId);
      if (rec.status === 'active' || isMathPinned) {
        activeQIds.add(rec.questionId);
        if (rec.levelId) {
          activeLevelIdByQId.set(rec.questionId, rec.levelId);
        }
        if (rec.subject === activeSubject) {
          subjectActive += 1;
        }
      }
    }

    const summary: Record<string, LevelMistakeSummary> = {};
    const collectNodeMistakes = (nodeId: string, qIds: string[]) => {
      const matched = new Set<string>();
      for (const qId of qIds) {
        if (activeQIds.has(qId) || mathHelpSet.has(qId)) {
          matched.add(qId);
        }
      }
      for (const [qId, lvlId] of activeLevelIdByQId.entries()) {
        if (lvlId === nodeId) {
          matched.add(qId);
        }
      }
      if (matched.size > 0) {
        let mathPinned = 0;
        for (const qId of matched) {
          if (mathHelpSet.has(qId)) mathPinned += 1;
        }
        summary[nodeId] = { total: matched.size, mathPinned };
      }
    };

    for (const station of stations) {
      for (const lvl of station.levels) {
        collectNodeMistakes(lvl.id, lvl.questionIds);
      }
      if (station.bossLevel) {
        collectNodeMistakes(station.bossLevel.id, station.bossLevel.questionIds);
      }
    }

    return {
      mistakeSummaryByLevel: summary,
      subjectActiveMistakeCount: subjectActive,
    };
  }, [state, activeSubject, stations]);

  const dailyClearedCount = state.dailyLevelsCleared?.[dateKey]?.length ?? 0;
  const dailyTarget = Math.max(1, state.settings.dailyLevelTarget ?? 6);
  const dailyPct = Math.min(100, Math.round((dailyClearedCount / dailyTarget) * 100));
  const dailyGoalMet = dailyClearedCount >= dailyTarget;

  const effectiveTier: SubjectTier | undefined =
    activeTier ?? state.subjectTier?.[activeSubject];

  const savedLevel =
    state.savedSession && state.savedSession.levelId
      ? LEVEL_BY_ID[state.savedSession.levelId]
      : undefined;

  const isTwinSubject =
    activeSubject === 'bio' ||
    activeSubject === 'geo' ||
    activeSubject === 'history' ||
    activeSubject === 'physics';

  const handleOpenLevelMistakes = (levelId: string) => {
    if (onOpenLevelMistakes) {
      onOpenLevelMistakes(levelId);
      return;
    }
    if (onOpenMistakeBook) {
      onOpenMistakeBook();
      return;
    }
    showToast('本关错题已记录，可前往错题本集中回顾。', 'info');
  };

  return (
    <div
      className="quest-page fairytale-quest-page"
      data-testid="quest-map"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        width: '100%',
      }}
    >
      {/* Compact Minimalist Top HUD */}
      <div
        className="fairytale-map-hud"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          width: '100%',
        }}
      >
        {/* Row 1: Single-Row 7-Subject Island Capsules */}
        <div
          className="quest-subject-strip fairytale-subject-strip"
          role="tablist"
          aria-label="选择闯关学科"
          style={{
            maxWidth: '100%',
            margin: 0,
            gap: 6,
          }}
        >
          {ORDERED_SUBJECT_THEMES.map((item) => {
            const isActive = item.subject === activeSubject;
            return (
              <button
                key={item.subject}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`subject-tab-${item.subject}`}
                className={`subject-pill fairytale-subject-pill ${isActive ? 'active' : ''}`}
                style={
                  {
                    '--pill-accent': item.accent,
                    minHeight: 40,
                    padding: '6px 8px',
                    borderRadius: 12,
                    borderBottomWidth: 3,
                    fontSize: '0.88em',
                    background: isActive ? item.accent : '#ffffff',
                    color: isActive ? '#ffffff' : '#475569',
                    borderColor: isActive ? 'rgba(15, 23, 42, 0.22)' : '#e3ddd0',
                  } as React.CSSProperties
                }
                onClick={() => {
                  playTap(soundEnabled);
                  onSelectSubject(item.subject);
                }}
              >
                <AppIcon name={item.icon} size={18} />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Slim Unified Status + Conditional Action Pills (Zero Vertical Bloat) */}
        <div
          className="fairytale-hud-bar"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '7px 12px',
            borderRadius: 14,
            background: '#ffffff',
            border: '1.5px solid #e3ddd0',
            boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
          }}
        >
          {/* Compact Daily Goal Micro-Strip */}
          <div
            className="fairytale-goal-micro"
            data-testid="daily-goal-bar"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flex: '1 1 220px',
              minWidth: 0,
            }}
          >
            <img
              src={MASCOT_PATHS.wave}
              width={26}
              height={26}
              alt=""
              aria-hidden="true"
              style={{
                borderRadius: '50%',
                objectFit: 'contain',
                flexShrink: 0,
              }}
            />
            <div style={{ flex: '1 1 140px', minWidth: 0 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  fontSize: '0.8em',
                  fontWeight: 800,
                  color: '#1e293b',
                  marginBottom: 4,
                }}
              >
                <span style={{ whiteSpace: 'nowrap' }}>
                  今日轻目标：<strong>{dailyClearedCount}</strong> / {dailyTarget} 关
                </span>
                {dailyGoalMet && (
                  <span
                    className="quest-goal-star-pill"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      padding: '1px 7px',
                      fontSize: '0.88em',
                    }}
                  >
                    <AppIcon name="star" size={12} />
                    <span>今日金星已亮</span>
                  </span>
                )}
              </div>
              <div
                className="progress-track"
                style={{
                  height: 6,
                  borderRadius: 999,
                  background: '#ece6da',
                  overflow: 'hidden',
                }}
              >
                <div
                  className="progress-fill"
                  style={{
                    height: '100%',
                    width: `${dailyPct}%`,
                    borderRadius: 999,
                    background: dailyGoalMet ? '#d97706' : activeTheme.accent,
                    transition: 'width 0.25s ease',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right Action Cluster: Tier Badge + Mistake Book + Conditional Compact Pills */}
          <div
            className="fairytale-hud-actions"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {/* Optional Tier Switcher / Badge (L1 / L2 / L3) */}
            {(onChangeTier || effectiveTier) && (
              <div
                className="fairytale-tier-switcher"
                data-testid="tier-switcher"
                role="group"
                aria-label="当前学科难度档位"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 2,
                  padding: 2,
                  borderRadius: 999,
                  background: '#f5f0e6',
                  border: '1px solid #e3ddd0',
                }}
              >
                {TIER_OPTIONS.map((opt) => {
                  const selected = (effectiveTier ?? 'L1') === opt.key;
                  const interactive = Boolean(onChangeTier);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      data-testid={`tier-btn-${opt.key}`}
                      title={opt.tip}
                      aria-pressed={selected}
                      disabled={!interactive && !selected}
                      onClick={() => {
                        if (!onChangeTier) return;
                        playTap(soundEnabled);
                        onChangeTier(activeSubject, opt.key);
                      }}
                      style={{
                        minHeight: 28,
                        padding: '2px 9px',
                        borderRadius: 999,
                        border: 'none',
                        background: selected ? activeTheme.accent : 'transparent',
                        color: selected ? '#ffffff' : '#64748b',
                        fontSize: '0.74em',
                        fontWeight: 900,
                        cursor: interactive ? 'pointer' : 'default',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Optional Mistake Book Shortcut */}
            {onOpenMistakeBook && (
              <button
                type="button"
                data-testid="btn-open-mistake-book"
                onClick={() => {
                  playTap(soundEnabled);
                  onOpenMistakeBook();
                }}
                style={{
                  minHeight: 34,
                  padding: '5px 11px',
                  borderRadius: 999,
                  border:
                    subjectActiveMistakeCount > 0
                      ? '1.5px solid #fca5a5'
                      : '1.5px solid #e3ddd0',
                  background: subjectActiveMistakeCount > 0 ? '#fef2f2' : '#faf7f0',
                  color: subjectActiveMistakeCount > 0 ? '#b91c1c' : '#475569',
                  fontSize: '0.78em',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <BookOpen size={14} />
                <span>
                  错题本
                  {subjectActiveMistakeCount > 0 ? ` (${subjectActiveMistakeCount})` : ''}
                </span>
              </button>
            )}

            {/* Conditional Compact Resume Pill */}
            {savedLevel && (
              <button
                type="button"
                className="fairytale-compact-pill resume"
                data-testid="btn-resume-session"
                onClick={() => {
                  playTap(soundEnabled);
                  onResumeSession();
                }}
                style={{
                  minHeight: 34,
                  padding: '5px 12px',
                  borderRadius: 999,
                  border: '1.5px solid #10b981',
                  borderBottomWidth: 3,
                  background: '#ecfdf5',
                  color: '#065f46',
                  fontSize: '0.79em',
                  fontWeight: 900,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Play size={13} fill="currentColor" />
                <span>继续：{savedLevel.title}</span>
              </button>
            )}

            {/* Conditional Compact Revenge Blitz Pill */}
            {revengeQueue.length > 0 && (
              <button
                type="button"
                className="fairytale-compact-pill revenge"
                data-testid="btn-revenge-blitz"
                onClick={() => {
                  playTap(soundEnabled);
                  onStartRevenge(
                    activeSubject,
                    revengeQueue.map((q) => q.id)
                  );
                }}
                style={{
                  minHeight: 34,
                  padding: '5px 12px',
                  borderRadius: 999,
                  border: '1.5px solid #f59e0b',
                  borderBottomWidth: 3,
                  background: '#fffbeb',
                  color: '#92400e',
                  fontSize: '0.79em',
                  fontWeight: 900,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <AppIcon name="sparkle" size={14} />
                <span>顺路复仇 · {revengeQueue.length} 题</span>
              </button>
            )}

            {/* Conditional Compact Twin Blitz Pill */}
            {isTwinSubject && (
              <button
                type="button"
                className="fairytale-compact-pill twin"
                data-testid="btn-twin-blitz"
                onClick={() => {
                  playTap(soundEnabled);
                  onOpenTwinBlitz(activeSubject);
                }}
                style={{
                  minHeight: 34,
                  padding: '5px 11px',
                  borderRadius: 999,
                  border: '1.5px solid #fcd34d',
                  borderBottomWidth: 3,
                  background: '#fffdf7',
                  color: '#92400e',
                  fontSize: '0.79em',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Zap size={14} color="#d97706" />
                <span>双胞胎闪电战</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Gentle inline toast (locked hint or chest celebration) */}
      {toast && (
        <div
          className={`quest-toast ${toast.tone === 'gold' ? 'gold' : 'info'}`}
          role="status"
          onClick={() => setToast(null)}
          style={{
            maxWidth: '100%',
            margin: 0,
            padding: '8px 14px',
          }}
        >
          {toast.text}
        </div>
      )}

      {/* Main Horizontal Continuous Fairytale World Scroll Map */}
      <HorizontalFairytaleMap
        state={state}
        activeSubject={activeSubject}
        stations={stations}
        recommended={recommended}
        activeTier={effectiveTier}
        mistakeSummaryByLevel={mistakeSummaryByLevel}
        onStartLevel={onStartLevel}
        onClaimChest={onClaimChest}
        onOpenLevelMistakes={handleOpenLevelMistakes}
        onNotify={showToast}
      />
    </div>
  );
};
