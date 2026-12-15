import { State } from 'ts-fsrs';
import { getEffectiveMistakeList } from '../core/mistakeBook';
import type { AppStateV1, QuestSubjectTab } from '../core/types';
import type { AppIconName } from './iconManifest';
import { LEVEL_BY_ID } from './levelMap';

export type AchievementDimension =
  | 'three_star'
  | 'mistake_buster'
  | 'streak'
  | 'weak_subject_comeback'
  | 'all_subject_boss'
  | 'cabin_eye_care';

export type AchievementTierIndex = 1 | 2 | 3 | 4;

export interface AchievementDef {
  id: string;
  dimension: AchievementDimension;
  dimensionLabel: string;
  tier: AchievementTierIndex;
  title: string;
  desc: string;
  target: number;
  unit: string;
  icon: AppIconName;
  rewardCoins: number;
  rewardGachaTokens: number;
  /** Achievement-exclusive 5-star trophy/furniture or wardrobe item unlocked upon claiming */
  unlockItemId?: string;
  unlockItemName?: string;
}

export interface AchievementProgress {
  def: AchievementDef;
  current: number;
  target: number;
  pct: number;
  unlocked: boolean;
  claimed: boolean;
  canClaim: boolean;
}

export const ACHIEVEMENT_DIMENSIONS: ReadonlyArray<{
  key: AchievementDimension;
  label: string;
  icon: AppIconName;
}> = [
  { key: 'three_star', label: '三星学霸', icon: 'star' },
  { key: 'mistake_buster', label: '错题克星', icon: 'badge-revenge' },
  { key: 'streak', label: '坚持打卡', icon: 'flame' },
  { key: 'weak_subject_comeback', label: '薄弱科逆袭', icon: 'lightning' },
  { key: 'all_subject_boss', label: '全科探险家与 Boss', icon: 'badge-boss' },
  { key: 'cabin_eye_care', label: '星屋收藏与护眼自律', icon: 'cabin' },
];

/**
 * 24 tiered achievements across 6 dimensions x 4 tiers.
 * Tier 4 finals grant achievement-exclusive 5-star trophy/furniture items.
 */
export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  /* ==================== 1. 三星学霸（1 / 10 / 30 / 60） ==================== */
  {
    id: 'ach-star-1',
    dimension: 'three_star',
    dimensionLabel: '三星学霸',
    tier: 1,
    title: '初摘三星',
    desc: '在任意 1 个关卡中拿到 3 星满星评价',
    target: 1,
    unit: '关',
    icon: 'star',
    rewardCoins: 15,
    rewardGachaTokens: 0,
  },
  {
    id: 'ach-star-10',
    dimension: 'three_star',
    dimensionLabel: '三星学霸',
    tier: 2,
    title: '十星闪烁',
    desc: '累计在 10 个不同关卡中斩获 3 星满星',
    target: 10,
    unit: '关',
    icon: 'star',
    rewardCoins: 30,
    rewardGachaTokens: 1,
  },
  {
    id: 'ach-star-30',
    dimension: 'three_star',
    dimensionLabel: '三星学霸',
    tier: 3,
    title: '星河领航员',
    desc: '累计在 30 个不同关卡中斩获 3 星满星，解锁限定 5 星换装光环',
    target: 30,
    unit: '关',
    icon: 'trophy',
    rewardCoins: 55,
    rewardGachaTokens: 2,
    unlockItemId: 'dw-aura-champion-halo',
    unlockItemName: '星穹学霸圣辉环',
  },
  {
    id: 'ach-star-60',
    dimension: 'three_star',
    dimensionLabel: '三星学霸',
    tier: 4,
    title: '三星满冠学霸',
    desc: '累计在 60 个不同关卡中斩获 3 星满星，解锁限定 5 星奖杯架',
    target: 60,
    unit: '关',
    icon: 'trophy',
    rewardCoins: 90,
    rewardGachaTokens: 3,
    unlockItemId: 'trophy-crown-shelf',
    unlockItemName: '星冠荣誉奖杯架',
  },

  /* ==================== 2. 错题克星（5 / 20 / 50 / 100） ==================== */
  {
    id: 'ach-mistake-5',
    dimension: 'mistake_buster',
    dimensionLabel: '错题克星',
    tier: 1,
    title: '错题清道夫',
    desc: '累计复盘并彻底清零 5 道历史错题',
    target: 5,
    unit: '题',
    icon: 'badge-revenge',
    rewardCoins: 15,
    rewardGachaTokens: 0,
  },
  {
    id: 'ach-mistake-20',
    dimension: 'mistake_buster',
    dimensionLabel: '错题克星',
    tier: 2,
    title: '排雷能手',
    desc: '累计复盘并彻底清零 20 道历史错题',
    target: 20,
    unit: '题',
    icon: 'badge-revenge',
    rewardCoins: 30,
    rewardGachaTokens: 1,
  },
  {
    id: 'ach-mistake-50',
    dimension: 'mistake_buster',
    dimensionLabel: '错题克星',
    tier: 3,
    title: '漏洞终结者',
    desc: '累计复盘并彻底清零 50 道历史错题，解锁限定 5 星换装单片镜',
    target: 50,
    unit: '题',
    icon: 'magnifier',
    rewardCoins: 55,
    rewardGachaTokens: 2,
    unlockItemId: 'dw-eye-moon-monocle',
    unlockItemName: '弯月星辉单片镜',
  },
  {
    id: 'ach-mistake-100',
    dimension: 'mistake_buster',
    dimensionLabel: '错题克星',
    tier: 4,
    title: '百题不倒魔镜',
    desc: '累计复盘并彻底清零 100 道错题，解锁限定 5 星明镜奖杯',
    target: 100,
    unit: '题',
    icon: 'trophy',
    rewardCoins: 90,
    rewardGachaTokens: 3,
    unlockItemId: 'trophy-mistake-mirror',
    unlockItemName: '星穹明镜奖杯',
  },

  /* ==================== 3. 坚持打卡（3 / 7 / 14 / 30 天） ==================== */
  {
    id: 'ach-streak-3',
    dimension: 'streak',
    dimensionLabel: '坚持打卡',
    tier: 1,
    title: '三日新芽',
    desc: '连续学习打卡 3 天（周容错盾护航不断签）',
    target: 3,
    unit: '天',
    icon: 'flame',
    rewardCoins: 15,
    rewardGachaTokens: 0,
  },
  {
    id: 'ach-streak-7',
    dimension: 'streak',
    dimensionLabel: '坚持打卡',
    tier: 2,
    title: '满周星火',
    desc: '连续学习打卡 7 天，养成稳稳的每日小步节奏',
    target: 7,
    unit: '天',
    icon: 'flame',
    rewardCoins: 30,
    rewardGachaTokens: 1,
  },
  {
    id: 'ach-streak-14',
    dimension: 'streak',
    dimensionLabel: '坚持打卡',
    tier: 3,
    title: '半月恒星',
    desc: '突破双周大关，连续学习打卡满 14 天',
    target: 14,
    unit: '天',
    icon: 'calendar',
    rewardCoins: 55,
    rewardGachaTokens: 2,
  },
  {
    id: 'ach-streak-30',
    dimension: 'streak',
    dimensionLabel: '坚持打卡',
    tier: 4,
    title: '满月时光沙漏',
    desc: '连续学习打卡满 30 天，解锁限定 5 星流光星月沙漏',
    target: 30,
    unit: '天',
    icon: 'hourglass',
    rewardCoins: 100,
    rewardGachaTokens: 3,
    unlockItemId: 'trophy-star-hourglass',
    unlockItemName: '流光星月沙漏',
  },

  /* ==================== 4. 薄弱科逆袭（物理/数学/英语） ==================== */
  {
    id: 'ach-comeback-1',
    dimension: 'weak_subject_comeback',
    dimensionLabel: '薄弱科逆袭',
    tier: 1,
    title: '物理零基破冰',
    desc: '成功通关 3 个八上物理探险微关，迈出零基础第一步',
    target: 3,
    unit: '关',
    icon: 'subj-physics',
    rewardCoins: 20,
    rewardGachaTokens: 1,
  },
  {
    id: 'ach-comeback-2',
    dimension: 'weak_subject_comeback',
    dimensionLabel: '薄弱科逆袭',
    tier: 2,
    title: '物数英合力突围',
    desc: '在物理、数学、英语三科合计通关 12 个关卡',
    target: 12,
    unit: '关',
    icon: 'lightning',
    rewardCoins: 35,
    rewardGachaTokens: 1,
  },
  {
    id: 'ach-comeback-3',
    dimension: 'weak_subject_comeback',
    dimensionLabel: '薄弱科逆袭',
    tier: 3,
    title: '薄弱科高星逆袭',
    desc: '在物理、数学、英语三科累计拿到 2 星及以上达 24 关',
    target: 24,
    unit: '关',
    icon: 'sparkle',
    rewardCoins: 60,
    rewardGachaTokens: 2,
  },
  {
    id: 'ach-comeback-4',
    dimension: 'weak_subject_comeback',
    dimensionLabel: '薄弱科逆袭',
    tier: 4,
    title: '主科逆袭极光冠',
    desc: '在物理、数学、英语三科合计通关 45 关，解锁限定 5 星极光棱镜座',
    target: 45,
    unit: '关',
    icon: 'trophy',
    rewardCoins: 95,
    rewardGachaTokens: 3,
    unlockItemId: 'trophy-aurora-prism',
    unlockItemName: '极光逆袭棱镜座',
  },

  /* ==================== 5. 全科探险家与 Boss ==================== */
  {
    id: 'ach-explorer-1',
    dimension: 'all_subject_boss',
    dimensionLabel: '全科探险家与 Boss',
    tier: 1,
    title: '初探三科岛屿',
    desc: '在至少 3 个不同学科各点亮 1 个探险关卡',
    target: 3,
    unit: '科',
    icon: 'map',
    rewardCoins: 20,
    rewardGachaTokens: 0,
  },
  {
    id: 'ach-explorer-2',
    dimension: 'all_subject_boss',
    dimensionLabel: '全科探险家与 Boss',
    tier: 2,
    title: '七科全图启航',
    desc: '生物、地理、历史、物理、英语、语文、数学 7 科全部开荒点亮',
    target: 7,
    unit: '科',
    icon: 'badge-station',
    rewardCoins: 40,
    rewardGachaTokens: 1,
  },
  {
    id: 'ach-explorer-3',
    dimension: 'all_subject_boss',
    dimensionLabel: '全科探险家与 Boss',
    tier: 3,
    title: '守关 Boss 猎手',
    desc: '累计击败 5 位各学科单元守关 Boss',
    target: 5,
    unit: '位',
    icon: 'badge-boss',
    rewardCoins: 60,
    rewardGachaTokens: 2,
  },
  {
    id: 'ach-explorer-4',
    dimension: 'all_subject_boss',
    dimensionLabel: '全科探险家与 Boss',
    tier: 4,
    title: '星海全图征服者',
    desc: '累计击败 15 位单元守关 Boss，解锁限定 5 星漫游地球仪',
    target: 15,
    unit: '位',
    icon: 'trophy',
    rewardCoins: 100,
    rewardGachaTokens: 3,
    unlockItemId: 'trophy-galaxy-globe',
    unlockItemName: '星海漫游地球仪',
  },

  /* ==================== 6. 星屋收藏与护眼自律 ==================== */
  {
    id: 'ach-cabin-1',
    dimension: 'cabin_eye_care',
    dimensionLabel: '星屋收藏与护眼自律',
    tier: 1,
    title: '星屋初装达人',
    desc: '星屋累计收藏 6 件家具、萌宠或换装装扮',
    target: 6,
    unit: '件',
    icon: 'cabin',
    rewardCoins: 15,
    rewardGachaTokens: 0,
  },
  {
    id: 'ach-cabin-2',
    dimension: 'cabin_eye_care',
    dimensionLabel: '星屋收藏与护眼自律',
    tier: 2,
    title: '护眼远眺小卫士',
    desc: '累计响应护眼休息远眺提醒达 5 次，学习护眼两不误',
    target: 5,
    unit: '次',
    icon: 'eye-rest',
    rewardCoins: 25,
    rewardGachaTokens: 1,
  },
  {
    id: 'ach-cabin-3',
    dimension: 'cabin_eye_care',
    dimensionLabel: '星屋收藏与护眼自律',
    tier: 3,
    title: '星屋梦想藏家',
    desc: '星屋累计收藏 16 件家具、萌宠或换装装扮',
    target: 16,
    unit: '件',
    icon: 'sparkle',
    rewardCoins: 45,
    rewardGachaTokens: 2,
  },
  {
    id: 'ach-cabin-4',
    dimension: 'cabin_eye_care',
    dimensionLabel: '星屋收藏与护眼自律',
    tier: 4,
    title: '护眼自律星灯师',
    desc: '累计响应护眼休息远眺提醒达 20 次，解锁限定 5 星极光护眼灯',
    target: 20,
    unit: '次',
    icon: 'eye-rest',
    rewardCoins: 80,
    rewardGachaTokens: 3,
    unlockItemId: 'trophy-starlight-lamp',
    unlockItemName: '星护极光护眼灯',
  },
];

export const ACHIEVEMENT_BY_ID: Record<string, AchievementDef> = Object.fromEntries(
  ACHIEVEMENT_DEFS.map((def) => [def.id, def])
);

const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;
const MAX_STREAK_LOOKBACK_DAYS = 3650;

function parseDateKeyToUtcMs(dateKey: string): number | null {
  const match = DATE_KEY_RE.exec(dateKey.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const ms = Date.UTC(year, month - 1, day);
  const dt = new Date(ms);
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

function formatUtcMsToDateKey(utcMs: number): string {
  const dt = new Date(utcMs);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Collect every active study / weekly-shield check-in date key <= endDateKey
 * across full historical `dailyLevelsCleared` and `dailyRecords`.
 */
function collectActiveCheckInDateSet(state: AppStateV1, endUtcMs: number): Set<string> {
  const active = new Set<string>();

  for (const [key, levels] of Object.entries(state.dailyLevelsCleared ?? {})) {
    if (!Array.isArray(levels) || levels.length === 0) continue;
    const ms = parseDateKeyToUtcMs(key);
    if (ms !== null && ms <= endUtcMs) {
      active.add(formatUtcMsToDateKey(ms));
    }
  }

  for (const [key, rec] of Object.entries(state.dailyRecords ?? {})) {
    if (!rec) continue;
    const hasClearedBlock = Object.values(rec.blockResults ?? {}).some((b) =>
      Boolean(b && b.cleared)
    );
    const hasActivity =
      Boolean(rec.usedWeeklyShield) ||
      Boolean(rec.goldStarAwarded) ||
      hasClearedBlock ||
      (Array.isArray(rec.physicsCheckedIds) && rec.physicsCheckedIds.length > 0);
    if (!hasActivity) continue;
    const ms = parseDateKeyToUtcMs(key);
    if (ms !== null && ms <= endUtcMs) {
      active.add(formatUtcMsToDateKey(ms));
    }
  }

  return active;
}

/**
 * Compute full unbroken check-in streak ending on `endDateKey` (or the immediately
 * preceding day if `endDateKey` has not been checked in yet).
 * - Removes the legacy 7-day window cap by scanning all historical `dailyLevelsCleared` + `dailyRecords`.
 * - Weekly shield days (`dailyRecords[k].usedWeeklyShield === true`) seamlessly preserve the streak.
 */
export function computeFullStreakDays(state: AppStateV1, endDateKey: string): number {
  const endUtcMs = parseDateKeyToUtcMs(endDateKey);
  if (endUtcMs === null) return 0;

  const activeSet = collectActiveCheckInDateSet(state, endUtcMs);
  if (activeSet.size === 0) return 0;

  const todayKey = formatUtcMsToDateKey(endUtcMs);
  let cursorMs = endUtcMs;
  if (!activeSet.has(todayKey)) {
    cursorMs = endUtcMs - MS_PER_DAY;
    if (!activeSet.has(formatUtcMsToDateKey(cursorMs))) {
      return 0;
    }
  }

  let streak = 0;
  for (let i = 0; i < MAX_STREAK_LOOKBACK_DAYS; i++) {
    const key = formatUtcMsToDateKey(cursorMs);
    if (!activeSet.has(key)) {
      break;
    }
    streak += 1;
    cursorMs -= MS_PER_DAY;
  }
  return streak;
}

function computeLongestStreakDays(state: AppStateV1, endDateKey: string): number {
  const endUtcMs = parseDateKeyToUtcMs(endDateKey);
  if (endUtcMs === null) return 0;

  const activeSet = collectActiveCheckInDateSet(state, endUtcMs);
  if (activeSet.size === 0) return 0;

  const sortedUtcDays = Array.from(activeSet)
    .map((k) => parseDateKeyToUtcMs(k))
    .filter((ms): ms is number => ms !== null)
    .sort((a, b) => a - b);

  let best = 0;
  let run = 0;
  let prevMs: number | null = null;
  for (const ms of sortedUtcDays) {
    if (prevMs !== null && Math.round((ms - prevMs) / MS_PER_DAY) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prevMs = ms;
  }
  return best;
}

function countResolvedMistakes(state: AppStateV1): number {
  const effective = getEffectiveMistakeList(state);
  const explicitBook = state.mistakeBook ?? {};
  let resolved = 0;
  for (const rec of effective) {
    if (rec.status === 'resolved') {
      resolved += 1;
      continue;
    }
    // Backward compatibility for legacy saves without mistakeBook entries:
    // if the card has already reached stable Review state with >= 2 reps, count as cleared.
    if (!explicitBook[rec.questionId]) {
      const cardRec = state.fsrsCards[rec.questionId];
      if (cardRec && cardRec.card.state === State.Review && cardRec.card.reps >= 2) {
        resolved += 1;
      }
    }
  }
  return resolved;
}

/**
 * Evaluate all 24 tiered achievements against current `state` and `dateKey`.
 */
export function evaluateAchievements(
  state: AppStateV1,
  dateKey: string
): AchievementProgress[] {
  const lp = state.levelProgress ?? {};
  const claimedMap = state.claimedAchievements ?? {};

  // 1. Three-star clears across all levels (standard + boss)
  let threeStarCount = 0;
  let physicsCleared = 0;
  let focusCleared = 0;
  let focusTwoStar = 0;
  const clearedSubjects = new Set<QuestSubjectTab>();
  const clearedBossIds = new Set<string>();
  const focusSubjects = new Set<QuestSubjectTab>(['physics', 'math', 'english']);

  for (const [levelId, rec] of Object.entries(lp)) {
    if (!rec || rec.completedCount <= 0) continue;
    const realNode = LEVEL_BY_ID[levelId];
    if (!realNode) continue;
    if (rec.stars >= 3) {
      threeStarCount += 1;
    }
    const subj = realNode.subject;
    clearedSubjects.add(subj);
    if (subj === 'physics') {
      physicsCleared += 1;
    }
    if (focusSubjects.has(subj)) {
      focusCleared += 1;
      if (rec.stars >= 2) {
        focusTwoStar += 1;
      }
    }
    if (realNode.kind === 'boss') {
      clearedBossIds.add(levelId);
    }
  }

  // 2. Resolved mistakes (via getEffectiveMistakeList)
  const resolvedMistakes = countResolvedMistakes(state);

  // 3. Full-history streak days (active or historical best up to dateKey)
  const currentStreak = computeFullStreakDays(state, dateKey);
  const longestStreak = computeLongestStreakDays(state, dateKey);
  const bestStreak = Math.max(currentStreak, longestStreak);

  // 4. Cabin collection & eye-rest discipline
  const ownedCabinCount = new Set(
    (state.starCabin?.ownedItemIds ?? []).filter(
      (id) => typeof id === 'string' && id.trim().length > 0
    )
  ).size;

  let eyeRestTotal = 0;
  for (const count of Object.values(state.dailyEyeRestPrompts ?? {})) {
    if (typeof count === 'number' && Number.isFinite(count) && count > 0) {
      eyeRestTotal += Math.floor(count);
    }
  }

  const metricById: Record<string, number> = {
    'ach-star-1': threeStarCount,
    'ach-star-10': threeStarCount,
    'ach-star-30': threeStarCount,
    'ach-star-60': threeStarCount,

    'ach-mistake-5': resolvedMistakes,
    'ach-mistake-20': resolvedMistakes,
    'ach-mistake-50': resolvedMistakes,
    'ach-mistake-100': resolvedMistakes,

    'ach-streak-3': bestStreak,
    'ach-streak-7': bestStreak,
    'ach-streak-14': bestStreak,
    'ach-streak-30': bestStreak,

    'ach-comeback-1': physicsCleared,
    'ach-comeback-2': focusCleared,
    'ach-comeback-3': focusTwoStar,
    'ach-comeback-4': focusCleared,

    'ach-explorer-1': clearedSubjects.size,
    'ach-explorer-2': clearedSubjects.size,
    'ach-explorer-3': clearedBossIds.size,
    'ach-explorer-4': clearedBossIds.size,

    'ach-cabin-1': ownedCabinCount,
    'ach-cabin-2': eyeRestTotal,
    'ach-cabin-3': ownedCabinCount,
    'ach-cabin-4': eyeRestTotal,
  };

  return ACHIEVEMENT_DEFS.map((def) => {
    const rawCurrent = metricById[def.id] ?? 0;
    const current = Math.max(0, rawCurrent);
    const target = Math.max(1, def.target);
    const pct = Math.min(100, Math.round((Math.min(current, target) / target) * 100));
    const claimed = Boolean(claimedMap[def.id]);
    const unlocked = claimed || current >= target;
    return {
      def,
      current,
      target,
      pct,
      unlocked,
      claimed,
      canClaim: unlocked && !claimed,
    };
  });
}
