import { ensureCardDates } from './fsrsEngine';
import type { AppStateV1, StoredCardRecord, WishRewardItem } from './types';

export const STORAGE_KEY = 'g8_self_study_pwa_state_v1';

export const DEFAULT_WISHLIST: WishRewardItem[] = [
  {
    id: 'wish-weekend-grand',
    title: '周末大心愿（自选大餐 / 排球馆 / 小额零花）',
    costStars: 4,
    costCoins: 0,
    note: '周一至周五攒满 4 颗真懂金星（含 1 次容错盾）即可周末兑换',
  },
  {
    id: 'wish-extra-play',
    title: '周末加时自由娱乐 +30 分钟',
    costStars: 0,
    costCoins: 50,
    note: '不突破晚间 21:30 收手机红线，仅限周末白天使用',
  },
  {
    id: 'wish-small-treat',
    title: '自选奶茶 / 零食 / 喜欢的小文具',
    costStars: 2,
    costCoins: 30,
    note: '周中冲刺小激励，晚间核对回执后兑现',
  },
];

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNonNegFinite(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

function isValidDateInput(v: unknown): boolean {
  if (typeof v !== 'string' && typeof v !== 'number') return false;
  const d = new Date(v);
  return !Number.isNaN(d.getTime());
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createInitialState(now: Date = new Date()): AppStateV1 {
  return {
    schemaVersion: 1,
    updatedAt: now.toISOString(),
    settings: {
      largeText: true,
      soundEnabled: true,
      speechRate: 0.85,
      selectedMathPaper: 'V01',
      bioGeoDayMode: 'bio',
      rotateBlockMode: 'history',
      dailyEntertainmentMins: 40,
      weeklyStarTarget: 4,
    },
    wallet: {
      coins: 0,
      goldStars: 0,
      lifetimeCoins: 0,
      lifetimeStars: 0,
    },
    weeklyShield: {
      weekKey: getIsoWeekKey(now),
      remaining: 1,
    },
    fsrsCards: {},
    dailyRecords: {},
    wishlist: DEFAULT_WISHLIST,
    redemptions: [],
  };
}

function sanitizeWishlist(raw: unknown): WishRewardItem[] {
  if (!Array.isArray(raw)) return DEFAULT_WISHLIST;
  const valid: WishRewardItem[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    if (
      typeof item['id'] === 'string' &&
      item['id'].trim().length > 0 &&
      typeof item['title'] === 'string' &&
      item['title'].trim().length > 0 &&
      isNonNegFinite(item['costStars']) &&
      isNonNegFinite(item['costCoins'])
    ) {
      valid.push({
        id: item['id'],
        title: item['title'],
        costStars: item['costStars'],
        costCoins: item['costCoins'],
        note: typeof item['note'] === 'string' ? item['note'] : '',
      });
    }
  }
  return valid.length > 0 ? valid : DEFAULT_WISHLIST;
}

function hydrateState(parsed: AppStateV1, now: Date): AppStateV1 {
  const cards: Record<string, StoredCardRecord> = {};
  for (const [k, rec] of Object.entries(parsed.fsrsCards ?? {})) {
    cards[k] = {
      ...rec,
      card: ensureCardDates(rec.card, now),
    };
  }
  const currentWeek = getIsoWeekKey(now);
  const weeklyShield =
    parsed.weeklyShield?.weekKey === currentWeek && isNonNegFinite(parsed.weeklyShield.remaining)
      ? parsed.weeklyShield
      : { weekKey: currentWeek, remaining: 1 };

  const defaults = createInitialState(now);
  return {
    ...defaults,
    ...parsed,
    settings: { ...defaults.settings, ...(isPlainObject(parsed.settings) ? parsed.settings : {}) },
    wallet: { ...defaults.wallet, ...parsed.wallet },
    weeklyShield,
    fsrsCards: cards,
    dailyRecords: isPlainObject(parsed.dailyRecords) ? parsed.dailyRecords : {},
    wishlist: sanitizeWishlist(parsed.wishlist),
    redemptions: Array.isArray(parsed.redemptions) ? parsed.redemptions : [],
  };
}

export function loadState(now: Date = new Date()): AppStateV1 {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState(now);
    const res = importStateJson(raw, now);
    return res.ok ? res.state : createInitialState(now);
  } catch (err) {
    console.warn('localStorage unavailable, fallback to initial state:', err);
    return createInitialState(now);
  }
}

export function saveState(state: AppStateV1): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, exportStateJson(state));
    return true;
  } catch (err) {
    console.warn('Failed to persist state to localStorage:', err);
    return false;
  }
}

export function exportStateJson(state: AppStateV1): string {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(
  raw: string,
  now: Date = new Date()
): { ok: true; state: AppStateV1 } | { ok: false; error: string } {
  try {
    const obj: unknown = JSON.parse(raw);
    if (!isPlainObject(obj)) {
      return { ok: false, error: '备份文件不是有效的 JSON 对象。' };
    }
    if (obj['schemaVersion'] !== 1) {
      return { ok: false, error: '不支持的备份版本（期望 schemaVersion = 1）。' };
    }

    const wallet = obj['wallet'];
    if (!isPlainObject(wallet)) {
      return { ok: false, error: '备份文件缺少有效的 wallet 对象。' };
    }
    if (
      !isNonNegFinite(wallet['coins']) ||
      !isNonNegFinite(wallet['goldStars']) ||
      (wallet['lifetimeCoins'] !== undefined && !isNonNegFinite(wallet['lifetimeCoins'])) ||
      (wallet['lifetimeStars'] !== undefined && !isNonNegFinite(wallet['lifetimeStars']))
    ) {
      return { ok: false, error: '备份文件 wallet 数值字段非法。' };
    }

    if (obj['settings'] !== undefined && !isPlainObject(obj['settings'])) {
      return { ok: false, error: '备份文件 settings 字段格式非法。' };
    }
    if (obj['dailyRecords'] !== undefined && !isPlainObject(obj['dailyRecords'])) {
      return { ok: false, error: '备份文件 dailyRecords 字段格式非法。' };
    }

    const fsrsCards = obj['fsrsCards'];
    if (fsrsCards !== undefined) {
      if (!isPlainObject(fsrsCards)) {
        return { ok: false, error: '备份文件 fsrsCards 字段格式非法。' };
      }
      for (const [k, rec] of Object.entries(fsrsCards)) {
        if (!isPlainObject(rec) || !isPlainObject(rec['card'])) {
          return { ok: false, error: `备份文件 FSRS 卡片 ${k} 结构损坏。` };
        }
        if (!isValidDateInput(rec['card']['due'])) {
          return { ok: false, error: `备份文件 FSRS 卡片 ${k} 到期时间格式无效。` };
        }
        if (
          rec['card']['last_review'] !== undefined &&
          rec['card']['last_review'] !== null &&
          !isValidDateInput(rec['card']['last_review'])
        ) {
          return { ok: false, error: `备份文件 FSRS 卡片 ${k} 上次复习时间无效。` };
        }
      }
    }

    return { ok: true, state: hydrateState(obj as unknown as AppStateV1, now) };
  } catch (err) {
    return {
      ok: false,
      error: `JSON 解析失败：${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
