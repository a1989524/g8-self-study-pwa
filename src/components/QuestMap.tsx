import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Gift,
  Lock,
  Play,
  Shield,
  Star,
  Zap,
} from 'lucide-react';
import type {
  AppStateV1,
  KnowledgeSubject,
  LevelNode,
  MilestoneChest,
  QuestSubjectTab,
  StationGroup,
} from '../core/types';
import {
  LEVEL_BY_ID,
  getRecommendedNextLevel,
  getRevengeQueue,
  getStationsBySubject,
  isLevelUnlocked,
} from '../data/levelMap';
import { type AppIconName, MASCOT_PATHS } from '../data/iconManifest';
import { playChestOpen, playTap } from '../core/soundEngine';
import { AppIcon } from './AppIcon';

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
}

const SUBJECT_TABS: Array<{
  key: QuestSubjectTab;
  icon: AppIconName;
  label: string;
  accent: string;
}> = [
  { key: 'bio', icon: 'subj-bio', label: '生物', accent: '#0F766E' },
  { key: 'geo', icon: 'subj-geo', label: '地理', accent: '#0284C7' },
  { key: 'history', icon: 'subj-history', label: '历史', accent: '#9A3412' },
  { key: 'physics', icon: 'subj-physics', label: '物理', accent: '#1E40AF' },
  { key: 'english', icon: 'subj-english', label: '英语', accent: '#7C3AED' },
  { key: 'chinese', icon: 'subj-chinese', label: '语文', accent: '#D97706' },
  { key: 'math', icon: 'subj-math', label: '数学', accent: '#1D4ED8' },
];

const SERPENTINE_OFFSETS = [0, 48, 64, 0, -48, -64] as const;
const SPARKLE_RAYS = [0, 45, 90, 135, 180, 225, 270, 315] as const;

function renderStarsRow(stars: number): React.ReactNode {
  return (
    <span className="quest-node-stars" aria-label={`${stars} 颗星`}>
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          size={13}
          fill={n <= stars ? '#f59e0b' : 'none'}
          color={n <= stars ? '#d97706' : '#cbd5e1'}
          strokeWidth={2.4}
        />
      ))}
    </span>
  );
}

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
}) => {
  const soundEnabled = state.settings.soundEnabled;
  const stations = useMemo(() => getStationsBySubject(activeSubject), [activeSubject]);
  const recommended = useMemo(
    () => getRecommendedNextLevel(state, activeSubject),
    [state, activeSubject]
  );
  const revengeQueue = useMemo(
    () => getRevengeQueue(state, activeSubject),
    [state, activeSubject]
  );

  const [stationOverrides, setStationOverrides] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'gold' } | null>(null);
  const [burstChestId, setBurstChestId] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setStationOverrides({});
  }, [activeSubject]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  const showToast = (text: string, tone: 'info' | 'gold' = 'info') => {
    setToast({ text, tone });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3600);
  };

  const dailyClearedCount = state.dailyLevelsCleared?.[dateKey]?.length ?? 0;
  const dailyTarget = Math.max(1, state.settings.dailyLevelTarget ?? 6);
  const dailyPct = Math.min(100, Math.round((dailyClearedCount / dailyTarget) * 100));
  const dailyGoalMet = dailyClearedCount >= dailyTarget;

  const savedLevel =
    state.savedSession && state.savedSession.levelId
      ? LEVEL_BY_ID[state.savedSession.levelId]
      : undefined;

  const activeSubjectMeta =
    SUBJECT_TABS.find((t) => t.key === activeSubject) ?? SUBJECT_TABS[0]!;
  const isTwinSubject =
    activeSubject === 'bio' ||
    activeSubject === 'geo' ||
    activeSubject === 'history' ||
    activeSubject === 'physics';

  const isStationOpen = (st: StationGroup): boolean => {
    const explicit = stationOverrides[st.id];
    if (explicit !== undefined) return explicit;
    return st.id === recommended.stationId;
  };

  const toggleStation = (st: StationGroup) => {
    playTap(soundEnabled);
    const nextOpen = !isStationOpen(st);
    setStationOverrides((prev) => ({
      ...prev,
      [st.id]: nextOpen,
    }));
  };

  const handleNodeClick = (node: LevelNode) => {
    const unlocked = isLevelUnlocked(node.id, state);
    if (!unlocked) {
      playTap(soundEnabled);
      if (node.kind === 'boss') {
        showToast('先通关本站全部标准微关即可解锁守关 Boss（或请家长在家长中心开启自由跳关）', 'info');
      } else {
        showToast('先通过上一关即可解锁（或请家长在家长中心开启自由跳关）', 'info');
      }
      return;
    }
    playTap(soundEnabled);
    onStartLevel(node.id);
  };

  const handleChestClick = (chest: MilestoneChest, isReady: boolean, isClaimed: boolean) => {
    if (isClaimed) {
      playTap(soundEnabled);
      showToast(`${chest.title} 已开启过啦（+${chest.coins} 能量币 +1 扭蛋币已入账）`, 'info');
      return;
    }
    if (!isReady) {
      playTap(soundEnabled);
      showToast('先通关本阶段前面 3 关即可解锁这个能量宝箱', 'info');
      return;
    }
    playChestOpen(soundEnabled);
    onClaimChest(chest);
    setBurstChestId(chest.id);
    if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => {
      setBurstChestId(null);
    }, 1050);
    showToast(`能量宝箱开启！获得 +${chest.coins} 能量币 +1 扭蛋币`, 'gold');
  };

  const claimedChestsSet = useMemo(
    () => new Set(state.claimedChests ?? []),
    [state.claimedChests]
  );

  const renderLevelNode = (
    node: LevelNode,
    stationAccent: string,
    offsetPx: number,
    isBoss: boolean
  ) => {
    const progress = state.levelProgress?.[node.id];
    const isCleared = (progress?.completedCount ?? 0) > 0;
    const stars = progress?.stars ?? 0;
    const unlocked = isLevelUnlocked(node.id, state);
    const isRecommended = node.id === recommended.id;

    let stateClass = 'quest-node-locked';
    if (isRecommended) {
      stateClass = 'quest-node-active';
    } else if (isCleared) {
      stateClass = 'quest-node-cleared';
    } else if (unlocked) {
      stateClass = 'quest-node-unlocked';
    }

    const rowStyle = {
      '--node-offset': `${offsetPx}px`,
      '--station-accent': stationAccent,
    } as React.CSSProperties;

    return (
      <div key={node.id} className="quest-node-block" style={rowStyle}>
        <div className="quest-node-row">
          <button
            type="button"
            className={`quest-node ${stateClass} ${isBoss ? 'quest-node-boss' : ''}`}
            data-testid={`level-node-${node.id}`}
            aria-label={`${node.title}${isCleared ? `，已通关 ${stars} 星` : unlocked ? '，可挑战' : '，未解锁'}`}
            onClick={() => handleNodeClick(node)}
          >
            {isBoss ? (
              <Shield size={28} strokeWidth={2.3} />
            ) : !unlocked ? (
              <Lock size={22} strokeWidth={2.3} />
            ) : isCleared ? (
              <span className="quest-node-num">{node.indexInStation}</span>
            ) : (
              <Play size={24} fill="currentColor" strokeWidth={2} />
            )}
          </button>

          <div className="quest-node-meta">
            <div className="quest-node-title">
              {isBoss ? (
                <>
                  <AppIcon name="boss-shield" size={16} /> {node.title}
                </>
              ) : (
                `第 ${node.indexInStation} 关 · ${node.title}`
              )}
            </div>
            {isCleared ? (
              <div className="quest-node-sub">
                {renderStarsRow(stars)}
                <span>可重温巩固</span>
              </div>
            ) : !unlocked ? (
              <div className="quest-node-sub">待解锁 · 约 {node.estMinutes} 分钟</div>
            ) : !isRecommended ? (
              <div className="quest-node-sub">已解锁 · 约 {node.estMinutes} 分钟</div>
            ) : null}
          </div>
        </div>

        {isRecommended && (
          <div className="quest-focus-card" style={{ borderColor: stationAccent }}>
            <div className="quest-focus-head">
              <span
                className="quest-focus-tag"
                style={{ background: stationAccent, color: '#ffffff' }}
              >
                {isBoss ? '单元守关挑战' : '当前主线推荐'}
              </span>
              <span className="quest-focus-est">约 {node.estMinutes} 分钟</span>
            </div>
            <div className="quest-focus-title">{node.title}</div>
            <div className="quest-focus-sub">{node.subtitle}</div>
            <button
              type="button"
              className="quest-btn-3d primary quest-focus-cta"
              data-testid="btn-start-recommended"
              style={
                {
                  '--btn-bg': stationAccent,
                } as React.CSSProperties
              }
              onClick={() => {
                playTap(soundEnabled);
                onStartLevel(node.id);
              }}
            >
              <Play size={19} fill="currentColor" />
              {isBoss
                ? `挑战守关 Boss（约 ${node.estMinutes} 分钟）`
                : `开始第 ${node.indexInStation} 关（约 ${node.estMinutes} 分钟）`}
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderChestNode = (chest: MilestoneChest, offsetPx: number) => {
    const isClaimed = claimedChestsSet.has(chest.id);
    const isReady =
      !isClaimed &&
      chest.requiredLevelIds.every((id) => (state.levelProgress?.[id]?.completedCount ?? 0) > 0);
    const isBursting = burstChestId === chest.id;

    const rowStyle = {
      '--node-offset': `${offsetPx}px`,
    } as React.CSSProperties;

    return (
      <div key={chest.id} className="quest-node-block" style={rowStyle}>
        <div className="quest-node-row">
          <div className="quest-chest-anchor">
            <button
              type="button"
              className={`quest-node quest-node-chest ${
                isReady ? 'quest-chest-ready' : isClaimed ? 'quest-chest-claimed' : 'quest-chest-locked'
              }`}
              data-testid={`chest-node-${chest.id}`}
              aria-label={`${chest.title}${isReady ? '，可领取' : isClaimed ? '，已领取' : '，未解锁'}`}
              onClick={() => handleChestClick(chest, isReady, isClaimed)}
            >
              <Gift size={24} strokeWidth={2.2} />
            </button>
            {isBursting && (
              <div className="sparkle-burst" aria-hidden="true">
                {SPARKLE_RAYS.map((deg) => (
                  <span
                    key={deg}
                    className="sparkle-dot"
                    style={{ '--sparkle-angle': `${deg}deg` } as React.CSSProperties}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="quest-node-meta">
            <div className="quest-node-title">
              <AppIcon name="chest" size={16} /> {chest.title}
            </div>
            <div className="quest-node-sub">
              {isReady
                ? `点一下领 +${chest.coins} 币 +1 扭蛋币！`
                : isClaimed
                  ? `已开启 · +${chest.coins} 币 +1 蛋`
                  : `通关前 3 关可领 +${chest.coins} 币 +1 蛋`}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="quest-page" data-testid="quest-map">
      {/* Top 7-subject compact capsule strip */}
      <div className="quest-subject-strip" role="tablist" aria-label="选择闯关学科">
        {SUBJECT_TABS.map((item) => {
          const isActive = item.key === activeSubject;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid={`subject-tab-${item.key}`}
              className={`subject-pill ${isActive ? 'active' : ''}`}
              style={
                isActive
                  ? ({ '--pill-accent': item.accent } as React.CSSProperties)
                  : undefined
              }
              onClick={() => {
                playTap(soundEnabled);
                onSelectSubject(item.key);
              }}
            >
              <AppIcon name={item.icon} size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Daily light goal strip */}
      <div className="quest-goal-bar" data-testid="daily-goal-bar">
        <div className="quest-goal-top">
          <span className="quest-goal-text">
            <img
              src={MASCOT_PATHS.wave}
              width={34}
              height={34}
              className="quest-goal-mascot"
              alt=""
              aria-hidden="true"
            />
            <span>
              今日轻目标：已完成 <strong>{dailyClearedCount}</strong> / {dailyTarget} 关 · 每关约 5 分钟
            </span>
          </span>
          {dailyGoalMet && (
            <span className="quest-goal-star-pill" style={{ gap: 4 }}>
              <AppIcon name="star" size={14} />
              <span>今日金星已点亮</span>
            </span>
          )}
        </div>
        <div className="progress-track quest-goal-track">
          <div
            className="progress-fill"
            style={{
              width: `${dailyPct}%`,
              background: dailyGoalMet ? '#d97706' : activeSubjectMeta.accent,
            }}
          />
        </div>
      </div>

      {/* Conditional Quick Banners (zero clutter when absent) */}
      {(savedLevel || revengeQueue.length > 0 || isTwinSubject) && (
        <div className="quest-banner-stack">
          {savedLevel && (
            <button
              type="button"
              className="quest-quick-banner resume"
              data-testid="btn-resume-session"
              onClick={() => {
                playTap(soundEnabled);
                onResumeSession();
              }}
            >
              <span className="quest-quick-main">
                <Play size={18} fill="currentColor" />
                <span>继续未完成的关卡：{savedLevel.title}（一键续传）</span>
              </span>
              <span className="quest-quick-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span>继续</span>
                <AppIcon name="play" size={13} />
              </span>
            </button>
          )}

          {revengeQueue.length > 0 && (
            <button
              type="button"
              className="quest-quick-banner revenge"
              data-testid="btn-revenge-blitz"
              onClick={() => {
                playTap(soundEnabled);
                onStartRevenge(
                  activeSubject,
                  revengeQueue.map((q) => q.id)
                );
              }}
            >
              <span className="quest-quick-main">
                <AppIcon name="sparkle" size={18} />
                <span>顺路复仇 · {revengeQueue.length} 题秒清（双倍成长）</span>
              </span>
              <span className="quest-quick-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span>去秒清</span>
                <AppIcon name="lightning" size={14} />
              </span>
            </button>
          )}

          {isTwinSubject && (
            <div className="quest-twin-row">
              <button
                type="button"
                className="quest-btn-3d neutral sm quest-twin-btn"
                data-testid="btn-twin-blitz"
                onClick={() => {
                  playTap(soundEnabled);
                  onOpenTwinBlitz(activeSubject);
                }}
              >
                <Zap size={16} color="#d97706" />
                <span>3 分钟双胞胎闪电战</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Gentle inline toast (locked hint or chest celebration) */}
      {toast && (
        <div
          className={`quest-toast ${toast.tone === 'gold' ? 'gold' : 'info'}`}
          role="status"
          onClick={() => setToast(null)}
        >
          {toast.text}
        </div>
      )}

      {/* Main Centered Single-Column Style A Serpentine Explorer Map */}
      <div className="quest-map">
        {stations.map((station) => {
          const open = isStationOpen(station);
          const clearedInStation = station.levels.filter(
            (lvl) => (state.levelProgress?.[lvl.id]?.completedCount ?? 0) > 0
          ).length;
          const bossCleared = Boolean(
            station.bossLevel &&
              (state.levelProgress?.[station.bossLevel.id]?.completedCount ?? 0) > 0
          );

          const chestByAfterId = new Map<string, MilestoneChest>();
          for (const chest of station.chests) {
            chestByAfterId.set(chest.afterLevelId, chest);
          }

          let stepIdx = 0;

          return (
            <section key={station.id} className="quest-station-card">
              <button
                type="button"
                className="quest-station-banner"
                data-testid={`station-banner-${station.id}`}
                aria-expanded={open}
                style={{ '--station-accent': station.accent } as React.CSSProperties}
                onClick={() => toggleStation(station)}
              >
                <div className="quest-station-left">
                  <div className="quest-station-title">{station.title}</div>
                  <div className="quest-station-sub">{station.subtitle}</div>
                </div>
                <div className="quest-station-right">
                  {bossCleared && (
                    <span
                      className="quest-station-boss-badge"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <AppIcon name="boss-shield" size={14} />
                      <span>金章已亮</span>
                    </span>
                  )}
                  <span className="quest-station-progress">
                    已通 {clearedInStation} / {station.levels.length} 关
                  </span>
                  <span className="quest-station-chevron" aria-hidden="true">
                    {open ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                  </span>
                </div>
              </button>

              {open && (
                <div className="quest-path-canvas">
                  {station.levels.map((lvl) => {
                    const lvlOffset =
                      SERPENTINE_OFFSETS[stepIdx % SERPENTINE_OFFSETS.length] ?? 0;
                    stepIdx += 1;
                    const afterChest = chestByAfterId.get(lvl.id);
                    const chestOffset = afterChest
                      ? (SERPENTINE_OFFSETS[stepIdx % SERPENTINE_OFFSETS.length] ?? 0)
                      : 0;
                    if (afterChest) {
                      stepIdx += 1;
                    }
                    return (
                      <React.Fragment key={lvl.id}>
                        {renderLevelNode(lvl, station.accent, lvlOffset, false)}
                        {afterChest && renderChestNode(afterChest, chestOffset)}
                      </React.Fragment>
                    );
                  })}

                  {station.bossLevel &&
                    renderLevelNode(station.bossLevel, station.accent, 0, true)}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
