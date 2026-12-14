import React, { useMemo } from 'react';
import {
  Award,
  Calendar,
  Compass,
  Flame,
  Gift,
  Shield,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { State } from 'ts-fsrs';
import type { AppStateV1, QuestSubjectTab } from '../core/types';
import {
  ALL_LEVEL_NODES,
  ALL_STATIONS,
  computeSubjectMastery,
} from '../data/levelMap';
import { playTap } from '../core/soundEngine';

export interface StarHouseProps {
  state: AppStateV1;
  dateKey: string;
  onSubmitWishRequest: (wishId: string) => void;
  notice?: string | null;
}

const SUBJECT_RING_META: Array<{
  key: QuestSubjectTab;
  emoji: string;
  label: string;
  color: string;
}> = [
  { key: 'bio', emoji: '🌿', label: '生物', color: '#0F766E' },
  { key: 'geo', emoji: '🌏', label: '地理', color: '#0284C7' },
  { key: 'history', emoji: '📜', label: '历史', color: '#9A3412' },
  { key: 'physics', emoji: '⚡', label: '物理', color: '#1E40AF' },
  { key: 'english', emoji: '🔤', label: '英语', color: '#7C3AED' },
  { key: 'chinese', emoji: '📖', label: '语文', color: '#D97706' },
  { key: 'math', emoji: '📐', label: '数学', color: '#1D4ED8' },
];

const RING_RADIUS = 36;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function buildRecentSevenDays(
  endDateKey: string
): Array<{ dateKey: string; shortLabel: string; weekday: string; isToday: boolean }> {
  const parts = endDateKey.split('-').map(Number);
  const now = new Date();
  const y = parts[0] && parts[0] > 2000 ? parts[0] : now.getFullYear();
  const m = parts[1] && parts[1] >= 1 && parts[1] <= 12 ? parts[1] - 1 : now.getMonth();
  const d = parts[2] && parts[2] >= 1 && parts[2] <= 31 ? parts[2] : now.getDate();
  const base = new Date(y, m, d);
  const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'] as const;

  const days: Array<{
    dateKey: string;
    shortLabel: string;
    weekday: string;
    isToday: boolean;
  }> = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;
    days.push({
      dateKey: key,
      shortLabel: `${dt.getMonth() + 1}/${dt.getDate()}`,
      weekday: `周${WEEKDAYS[dt.getDay()] ?? ''}`,
      isToday: offset === 0,
    });
  }
  return days;
}

function getMasteryStageLabel(pct: number): { text: string; tone: 'explore' | 'familiar' | 'solid' } {
  if (pct >= 75) return { text: '稳固', tone: 'solid' };
  if (pct >= 30) return { text: '熟悉', tone: 'familiar' };
  return { text: '探索中', tone: 'explore' };
}

export const StarHouse: React.FC<StarHouseProps> = ({
  state,
  dateKey,
  onSubmitWishRequest,
  notice,
}) => {
  const dailyTarget = Math.max(1, state.settings.dailyLevelTarget ?? 6);
  const recentDays = useMemo(() => buildRecentSevenDays(dateKey), [dateKey]);

  const subjectMasteries = useMemo(
    () =>
      SUBJECT_RING_META.map((meta) => ({
        ...meta,
        summary: computeSubjectMastery(state, meta.key),
      })),
    [state]
  );

  const stats = useMemo(() => {
    const lp = state.levelProgress ?? {};
    const standardCleared = ALL_LEVEL_NODES.filter(
      (lvl) => (lp[lvl.id]?.completedCount ?? 0) > 0
    ).length;

    const bossCleared = ALL_STATIONS.filter(
      (st) => st.bossLevel && (lp[st.bossLevel.id]?.completedCount ?? 0) > 0
    ).length;

    const fullStationsCleared = ALL_STATIONS.filter(
      (st) =>
        st.levels.length > 0 &&
        st.levels.every((lvl) => (lp[lvl.id]?.completedCount ?? 0) > 0)
    ).length;

    const dailyMap = state.dailyLevelsCleared ?? {};
    let maxDailyClears = 0;
    for (const list of Object.values(dailyMap)) {
      if (list.length > maxDailyClears) maxDailyClears = list.length;
    }

    // Active consecutive days ending at today (or yesterday if today hasn't started yet)
    let streakDays = 0;
    for (let i = recentDays.length - 1; i >= 0; i--) {
      const day = recentDays[i]!;
      const count = dailyMap[day.dateKey]?.length ?? 0;
      if (count > 0) {
        streakDays += 1;
      } else if (i === recentDays.length - 1) {
        // Still allow counting streak up through yesterday if today has 0 so far
        continue;
      } else {
        break;
      }
    }

    const hasRevengeCleared =
      Object.values(state.dailyRecords).some((rec) =>
        Object.values(rec.blockResults).some((b) => Boolean(b?.cleared && b.isT1ReviewBonus))
      ) ||
      Object.values(state.fsrsCards).some(
        (c) => c.wrongCount > 0 && c.card.state === State.Review && c.card.reps >= 1
      );

    return {
      standardCleared,
      totalStandard: ALL_LEVEL_NODES.length,
      bossCleared,
      fullStationsCleared,
      maxDailyClears,
      streakDays,
      hasRevengeCleared,
      claimedChestsCount: state.claimedChests?.length ?? 0,
    };
  }, [state, recentDays]);

  const badges = useMemo(
    () => [
      {
        id: 'first-clear',
        title: '初探首关',
        desc: '通关任意 1 个探险微关',
        unlocked: stats.standardCleared >= 1,
        icon: Compass,
      },
      {
        id: 'three-in-day',
        title: '连闯 3 关',
        desc: '单日完成至少 3 个微关',
        unlocked: stats.maxDailyClears >= 3,
        icon: Flame,
      },
      {
        id: 'full-station',
        title: '单站全通',
        desc: '任一探险站标准关全部点亮',
        unlocked: stats.fullStationsCleared >= 1,
        icon: Trophy,
      },
      {
        id: 'revenge-clear',
        title: '复仇清零',
        desc: '把曾经的错题攻克转稳',
        unlocked: stats.hasRevengeCleared,
        icon: Sparkles,
      },
      {
        id: 'boss-hunter',
        title: '守关克星',
        desc: '击败任意 1 个单元守关 Boss',
        unlocked: stats.bossCleared >= 1,
        icon: Shield,
      },
      {
        id: 'chest-finder',
        title: '宝箱猎人',
        desc: '开启 1 个阶段能量宝箱',
        unlocked: stats.claimedChestsCount >= 1,
        icon: Gift,
      },
    ],
    [stats]
  );

  const pendingWishIds = useMemo(() => {
    const set = new Set<string>();
    for (const req of state.wishRequests ?? []) {
      if (req.status === 'pending') set.add(req.wishId);
    }
    return set;
  }, [state.wishRequests]);

  return (
    <div className="star-house" data-testid="star-house">
      {/* Compact Wallet & Exploration Overview */}
      <section className="card star-hero-card">
        <div className="star-hero-top">
          <div>
            <div className="star-eyebrow">
              <Award size={16} /> 我的探险星屋
            </div>
            <h2 className="star-hero-title">
              已攻克 {stats.standardCleared} / {stats.totalStandard} 个微关
            </h2>
            <p className="star-hero-sub">
              历史累计赚取 {state.wallet.lifetimeCoins} 能量币 · {state.wallet.lifetimeStars} 颗真懂金星
            </p>
          </div>
          <div className="star-wallet-pills">
            <div className="star-wallet-chip coins">
              <span className="star-wallet-num">🪙 {state.wallet.coins}</span>
              <span className="star-wallet-lbl">当前能量币</span>
            </div>
            <div className="star-wallet-chip stars">
              <span className="star-wallet-num">★ {state.wallet.goldStars}</span>
              <span className="star-wallet-lbl">当前真懂金星</span>
            </div>
          </div>
        </div>
      </section>

      {/* 7-Subject 4-Tier Mastery Star Rings */}
      <section className="card">
        <div className="star-section-head">
          <h3 className="star-section-title">
            <Star size={19} color="#d97706" fill="#f59e0b" /> 7 科四阶熟练度星环
          </h3>
          <span className="star-section-meta">探索中 → 熟悉 → 稳固</span>
        </div>

        <div className="mastery-grid">
          {subjectMasteries.map(({ key, emoji, label, color, summary }) => {
            const stage = getMasteryStageLabel(summary.pct);
            const dashOffset = RING_CIRCUMFERENCE * (1 - Math.min(100, summary.pct) / 100);
            return (
              <div
                key={key}
                className="mastery-ring-card"
                data-testid={`mastery-ring-${key}`}
              >
                <div className="mastery-ring-wrap">
                  <svg
                    className="mastery-ring"
                    viewBox="0 0 96 96"
                    width="86"
                    height="86"
                    role="img"
                    aria-label={`${label}熟练度 ${summary.pct}%`}
                  >
                    <circle
                      cx="48"
                      cy="48"
                      r={RING_RADIUS}
                      fill="none"
                      stroke="#ebe5d8"
                      strokeWidth="9"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r={RING_RADIUS}
                      fill="none"
                      stroke={color}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 48 48)"
                    />
                  </svg>
                  <div className="mastery-ring-center">
                    <span className="mastery-ring-pct">{summary.pct}%</span>
                  </div>
                </div>

                <div className="mastery-ring-info">
                  <div className="mastery-ring-head">
                    <span className="mastery-ring-name">
                      {emoji} {label}
                    </span>
                    <span className={`mastery-stage-tag ${stage.tone}`}>{stage.text}</span>
                  </div>
                  <div className="mastery-ring-counts">
                    <span style={{ whiteSpace: 'nowrap' }}>稳固 {summary.mastered}</span>
                    <span aria-hidden="true">·</span>
                    <span style={{ whiteSpace: 'nowrap' }}>熟悉 {summary.familiar}</span>
                    <span aria-hidden="true">·</span>
                    <span style={{ whiteSpace: 'nowrap' }}>探索 {summary.learning}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Last 7 Days Streak Calendar */}
      <section className="card">
        <div className="star-section-head">
          <h3 className="star-section-title">
            <Calendar size={19} color="#0f766e" /> 最近 7 天探险足迹
          </h3>
          <span className="star-streak-pill">
            <Flame size={15} color="#ea580c" /> 连续活跃 {stats.streakDays} 天
          </span>
        </div>

        <div className="streak-calendar" data-testid="streak-calendar">
          {recentDays.map((day) => {
            const count = state.dailyLevelsCleared?.[day.dateKey]?.length ?? 0;
            const metTarget = count >= dailyTarget;
            return (
              <div
                key={day.dateKey}
                className={`streak-day ${count > 0 ? 'active' : ''} ${
                  metTarget ? 'gold' : ''
                } ${day.isToday ? 'today' : ''}`}
              >
                <span className="streak-weekday">{day.isToday ? '今天' : day.weekday}</span>
                <span className="streak-circle">
                  {metTarget ? '★' : count > 0 ? count : '·'}
                </span>
                <span className="streak-count">{count > 0 ? `${count} 关` : day.shortLabel}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Milestone Badges Wall */}
      <section className="card">
        <div className="star-section-head">
          <h3 className="star-section-title">
            <Trophy size={19} color="#0f766e" /> 探险阶段勋章
          </h3>
          <span className="star-section-meta">
            已点亮 {badges.filter((b) => b.unlocked).length} / {badges.length}
          </span>
        </div>

        <div className="badge-wall">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.id}
                className={`explorer-badge ${badge.unlocked ? 'unlocked' : 'locked'}`}
              >
                <div className="explorer-badge-icon">
                  <Icon size={22} />
                </div>
                <div className="explorer-badge-body">
                  <div className="explorer-badge-title">{badge.title}</div>
                  <div className="explorer-badge-desc">{badge.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Wishlist Progress (Child Read-Only + Request Only) */}
      <section className="card" data-testid="star-house-wishlist">
        <div className="star-section-head">
          <h3 className="star-section-title">
            <Gift size={19} color="#d97706" /> 心愿进度条
          </h3>
          <span className="star-section-meta">达标后提交申请，由家长晚间验收核销</span>
        </div>

        {notice && (
          <div className="feedback-banner info" style={{ marginTop: 0, marginBottom: 14 }}>
            {notice}
          </div>
        )}

        <div className="wish-progress-list">
          {state.wishlist.map((wish) => {
            const isPending = pendingWishIds.has(wish.id);
            const starNeed = wish.costStars;
            const coinNeed = wish.costCoins;
            const starPct =
              starNeed > 0 ? Math.min(100, Math.round((state.wallet.goldStars / starNeed) * 100)) : 100;
            const coinPct =
              coinNeed > 0 ? Math.min(100, Math.round((state.wallet.coins / coinNeed) * 100)) : 100;
            const overallPct =
              starNeed > 0 && coinNeed > 0
                ? Math.round((starPct + coinPct) / 2)
                : starNeed > 0
                  ? starPct
                  : coinPct;

            const canAfford =
              state.wallet.goldStars >= starNeed && state.wallet.coins >= coinNeed;

            const lackParts: string[] = [];
            if (state.wallet.goldStars < starNeed) {
              lackParts.push(`★ ${starNeed - state.wallet.goldStars} 金星`);
            }
            if (state.wallet.coins < coinNeed) {
              lackParts.push(`🪙 ${coinNeed - state.wallet.coins} 币`);
            }

            return (
              <div key={wish.id} className="wish-progress-card">
                <div className="wish-progress-top">
                  <div className="wish-progress-info">
                    <div className="wish-progress-title">{wish.title}</div>
                    <div className="wish-progress-req">
                      {starNeed > 0 && <span>★ {starNeed} 金星</span>}
                      {coinNeed > 0 && <span>🪙 {coinNeed} 能量币</span>}
                      {wish.note && <span className="wish-progress-note">· {wish.note}</span>}
                    </div>
                  </div>

                  <div className="wish-progress-action">
                    {isPending ? (
                      <span
                        className="wish-pending-pill"
                        data-testid={`wish-pending-${wish.id}`}
                      >
                        ⏳ 已申请，等家长今晚验收核销
                      </span>
                    ) : canAfford ? (
                      <button
                        type="button"
                        className="quest-btn-3d amber sm"
                        data-testid={`btn-request-wish-${wish.id}`}
                        onClick={() => {
                          playTap(state.settings.soundEnabled);
                          onSubmitWishRequest(wish.id);
                        }}
                      >
                        ✨ 申请今晚兑现
                      </button>
                    ) : (
                      <span className="wish-lack-pill">还差 {lackParts.join(' / ')}</span>
                    )}
                  </div>
                </div>

                <div className="progress-track wish-bar-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${overallPct}%`,
                      background: canAfford ? '#d97706' : '#0f766e',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {state.redemptions.length > 0 && (
          <div className="wish-history-box">
            <div className="wish-history-title">最近已兑现的心愿</div>
            {state.redemptions.slice(0, 5).map((r) => (
              <div key={r.id} className="wish-history-row">
                <span>
                  ✓ {r.dateKey} · <strong>{r.rewardTitle}</strong>
                </span>
                <span className="wish-history-cost">
                  {r.costStars > 0 ? `★${r.costStars} ` : ''}
                  {r.costCoins > 0 ? `🪙${r.costCoins}` : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
