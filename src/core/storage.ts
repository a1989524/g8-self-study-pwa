import { ensureCardDates } from './fsrsEngine';
import {
  CABIN_ITEM_BY_ID,
  DEFAULT_STAR_CABIN,
  STARTER_CABIN_ITEM_IDS,
} from '../data/cabinCatalog';
import type {
  AppStateV1,
  BatchDraftAnswer,
  CabinSlotId,
  LevelProgressRecord,
  QuestSubjectTab,
  SavedQuestSession,
  StarCabinState,
  StoredCardRecord,
  WishRequestRecord,
  WishRewardItem,
} from './types';

export const STORAGE_KEY = 'g8_self_study_pwa_state_v1';
export const DEFAULT_PARENT_PIN = '2026';

const PARENT_PIN_SALT_A = 'G8-PARENT-PIN-V1-A::';
const PARENT_PIN_SALT_B = '::G8-QUEST-LOCK-B-2026';

const VALID_QUEST_SUBJECTS = new Set<QuestSubjectTab>([
  'bio',
  'geo',
  'history',
  'physics',
  'english',
  'chinese',
  'math',
]);

const VALID_SESSION_PHASES = new Set<SavedQuestSession['phase']>([
  'learn',
  'play',
  'challenge',
]);

const VALID_WISH_STATUSES = new Set<WishRequestRecord['status']>([
  'pending',
  'approved',
  'rejected',
]);

function fnv1a32(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

/** Salted FNV-1a parent PIN digest (never stores plaintext PIN in state or JSON backups). */
export function hashParentPin(pin: string): string {
  const normalized = pin.trim();
  const h1 = fnv1a32(`${PARENT_PIN_SALT_A}${normalized}`);
  const h2 = fnv1a32(`${normalized}${PARENT_PIN_SALT_B}`);
  return `fnv1a:${h1}${h2}`;
}

/** Verify a user-entered parent PIN against storedHash (defaults to DEFAULT_PARENT_PIN when omitted). */
export function verifyParentPin(pin: string, storedHash?: string): boolean {
  const expected =
    typeof storedHash === 'string' && storedHash.trim().length > 0
      ? storedHash.trim()
      : hashParentPin(DEFAULT_PARENT_PIN);
  return hashParentPin(pin) === expected;
}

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
    note: '与家长约定好周末白天时段兑换',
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

function isNonNegInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0;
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
      freeJumpUnlocked: false,
      dailyLevelTarget: 6,
      cabinUnlockAfterLevels: 0,
    },
    wallet: {
      coins: 0,
      goldStars: 0,
      lifetimeCoins: 0,
      lifetimeStars: 0,
      gachaTokens: 1,
      lifetimeGachaTokens: 1,
    },
    weeklyShield: {
      weekKey: getIsoWeekKey(now),
      remaining: 1,
    },
    fsrsCards: {},
    dailyRecords: {},
    wishlist: DEFAULT_WISHLIST,
    redemptions: [],
    parentPinHash: hashParentPin(DEFAULT_PARENT_PIN),
    levelProgress: {},
    claimedChests: [],
    wishRequests: [],
    mathHelpIds: [],
    savedSession: null,
    lastActiveSubject: 'bio',
    dailyLevelsCleared: {},
    starCabin: cloneDefaultStarCabin(),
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

function sanitizeUniqueStrings(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim().length > 0 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function sanitizeLevelProgress(raw: unknown): Record<string, LevelProgressRecord> {
  if (!isPlainObject(raw)) return {};
  const out: Record<string, LevelProgressRecord> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!isPlainObject(val)) continue;
    const rawStars = val['stars'];
    const stars =
      typeof rawStars === 'number' && Number.isInteger(rawStars) && rawStars >= 0 && rawStars <= 3
        ? (rawStars as 0 | 1 | 2 | 3)
        : 0;
    const bestAccuracyPct = isNonNegFinite(val['bestAccuracyPct'])
      ? Math.min(100, Math.round(val['bestAccuracyPct']))
      : 0;
    const completedCount = isNonNegFinite(val['completedCount'])
      ? Math.floor(val['completedCount'])
      : 0;
    const levelId =
      typeof val['levelId'] === 'string' && val['levelId'].trim().length > 0
        ? val['levelId']
        : key;
    const lastPlayedAt =
      typeof val['lastPlayedAt'] === 'string' ? val['lastPlayedAt'] : '';
    out[key] = {
      levelId,
      stars,
      bestAccuracyPct,
      completedCount,
      lastPlayedAt,
    };
  }
  return out;
}

function sanitizeWishRequests(raw: unknown): WishRequestRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: WishRequestRecord[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const status = item['status'];
    if (
      typeof item['id'] === 'string' &&
      item['id'].trim().length > 0 &&
      typeof item['wishId'] === 'string' &&
      item['wishId'].trim().length > 0 &&
      typeof item['wishTitle'] === 'string' &&
      item['wishTitle'].trim().length > 0 &&
      isNonNegFinite(item['costStars']) &&
      isNonNegFinite(item['costCoins']) &&
      typeof item['requestedAt'] === 'string' &&
      typeof item['dateKey'] === 'string' &&
      typeof status === 'string' &&
      VALID_WISH_STATUSES.has(status as WishRequestRecord['status'])
    ) {
      out.push({
        id: item['id'],
        wishId: item['wishId'],
        wishTitle: item['wishTitle'],
        costStars: item['costStars'],
        costCoins: item['costCoins'],
        requestedAt: item['requestedAt'],
        dateKey: item['dateKey'],
        status: status as WishRequestRecord['status'],
      });
    }
  }
  return out;
}

function sanitizeDraftAnswers(raw: unknown): Record<string, BatchDraftAnswer> | undefined {
  if (!isPlainObject(raw)) return undefined;
  const out: Record<string, BatchDraftAnswer> = {};
  for (const [qId, val] of Object.entries(raw)) {
    if (!isPlainObject(val)) continue;
    const draft: BatchDraftAnswer = {};
    if (Array.isArray(val['selectedOpts'])) {
      draft.selectedOpts = val['selectedOpts'].filter(
        (x): x is string => typeof x === 'string' && x.length > 0
      );
    }
    if (typeof val['textVal'] === 'string') {
      draft.textVal = val['textVal'];
    }
    if (isPlainObject(val['occAnswers'])) {
      const occ: Record<number, string> = {};
      for (const [numKey, ans] of Object.entries(val['occAnswers'])) {
        const num = Number(numKey);
        if (Number.isInteger(num) && num > 0 && typeof ans === 'string' && ans.trim().length > 0) {
          occ[num] = ans;
        }
      }
      if (Object.keys(occ).length > 0) draft.occAnswers = occ;
    }
    if (val['histChoiceIdx'] === 0 || val['histChoiceIdx'] === 1) {
      draft.histChoiceIdx = val['histChoiceIdx'];
    }
    if (isNonNegFinite(val['histElapsedSec'])) {
      draft.histElapsedSec = Math.floor(val['histElapsedSec']);
    }
    if (typeof val['poetryReady'] === 'boolean') {
      draft.poetryReady = val['poetryReady'];
    }
    if (Array.isArray(val['poetryWrongChars'])) {
      draft.poetryWrongChars = sanitizeUniqueStrings(val['poetryWrongChars']);
    }
    if (typeof val['mathPinned'] === 'boolean') {
      draft.mathPinned = val['mathPinned'];
    }
    if (typeof val['guidedSkip'] === 'boolean') {
      draft.guidedSkip = val['guidedSkip'];
    }
    if (Object.keys(draft).length > 0) {
      out[qId] = draft;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeSavedSession(raw: unknown): SavedQuestSession | null {
  if (!isPlainObject(raw)) return null;
  const phase = raw['phase'];
  if (
    typeof raw['levelId'] !== 'string' ||
    raw['levelId'].trim().length === 0 ||
    typeof phase !== 'string' ||
    !VALID_SESSION_PHASES.has(phase as SavedQuestSession['phase']) ||
    !isNonNegFinite(raw['stepIndex'])
  ) {
    return null;
  }
  const answersSoFar: Record<string, boolean> = {};
  if (isPlainObject(raw['answersSoFar'])) {
    for (const [k, v] of Object.entries(raw['answersSoFar'])) {
      if (typeof v === 'boolean') answersSoFar[k] = v;
    }
  }
  const draftAnswers = sanitizeDraftAnswers(raw['draftAnswers']);
  return {
    levelId: raw['levelId'],
    phase: phase as SavedQuestSession['phase'],
    stepIndex: Math.floor(raw['stepIndex']),
    answersSoFar,
    wrongIds: sanitizeUniqueStrings(raw['wrongIds']),
    ...(draftAnswers ? { draftAnswers } : {}),
    startedAt: typeof raw['startedAt'] === 'string' ? raw['startedAt'] : '',
    savedAt: typeof raw['savedAt'] === 'string' ? raw['savedAt'] : '',
  };
}

function cloneDefaultStarCabin(): StarCabinState {
  return {
    ownedItemIds: [...DEFAULT_STAR_CABIN.ownedItemIds],
    equipped: { ...DEFAULT_STAR_CABIN.equipped },
    lampOn: DEFAULT_STAR_CABIN.lampOn,
    mascotName: DEFAULT_STAR_CABIN.mascotName,
  };
}

function sanitizeStarCabin(raw: unknown): StarCabinState {
  if (!isPlainObject(raw)) {
    return cloneDefaultStarCabin();
  }
  const ownedSet = new Set<string>(STARTER_CABIN_ITEM_IDS);
  if (Array.isArray(raw['ownedItemIds'])) {
    for (const itemId of raw['ownedItemIds']) {
      if (typeof itemId === 'string' && CABIN_ITEM_BY_ID[itemId]) {
        ownedSet.add(itemId);
      }
    }
  }

  let equipped: Partial<Record<CabinSlotId, string>> = {};
  const rawEquipped = raw['equipped'];
  if (rawEquipped === undefined || rawEquipped === null) {
    equipped = { ...DEFAULT_STAR_CABIN.equipped };
  } else if (isPlainObject(rawEquipped)) {
    for (const [slotKey, itemId] of Object.entries(rawEquipped)) {
      if (typeof itemId !== 'string' || !ownedSet.has(itemId)) continue;
      const def = CABIN_ITEM_BY_ID[itemId];
      if (def && def.slot === slotKey) {
        equipped[def.slot] = itemId;
      }
    }
  } else {
    equipped = { ...DEFAULT_STAR_CABIN.equipped };
  }
  if (!equipped.room) {
    equipped.room = DEFAULT_STAR_CABIN.equipped.room;
  }

  const lampOn =
    typeof raw['lampOn'] === 'boolean' ? raw['lampOn'] : DEFAULT_STAR_CABIN.lampOn;
  const mascotName =
    typeof raw['mascotName'] === 'string' && raw['mascotName'].trim().length > 0
      ? raw['mascotName'].trim().slice(0, 24)
      : DEFAULT_STAR_CABIN.mascotName;

  return {
    ownedItemIds: Array.from(ownedSet),
    equipped,
    lampOn,
    mascotName,
  };
}

function sanitizeDailyLevelsCleared(raw: unknown): Record<string, string[]> {
  if (!isPlainObject(raw)) return {};
  const out: Record<string, string[]> = {};
  for (const [dateKey, ids] of Object.entries(raw)) {
    out[dateKey] = sanitizeUniqueStrings(ids);
  }
  return out;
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
  const mergedSettings = {
    ...defaults.settings,
    ...(isPlainObject(parsed.settings) ? parsed.settings : {}),
  };
  mergedSettings.freeJumpUnlocked = Boolean(mergedSettings.freeJumpUnlocked);
  mergedSettings.dailyLevelTarget =
    isNonNegFinite(mergedSettings.dailyLevelTarget) && mergedSettings.dailyLevelTarget >= 1
      ? Math.floor(mergedSettings.dailyLevelTarget)
      : defaults.settings.dailyLevelTarget;
  const rawCabinUnlock = mergedSettings.cabinUnlockAfterLevels;
  mergedSettings.cabinUnlockAfterLevels =
    rawCabinUnlock === 0 || rawCabinUnlock === 3 || rawCabinUnlock === 6
      ? rawCabinUnlock
      : 0;

  const rawWallet: Record<string, unknown> = isPlainObject(parsed.wallet) ? parsed.wallet : {};
  const hasRawGacha = Object.prototype.hasOwnProperty.call(rawWallet, 'gachaTokens');
  const gachaTokens = isNonNegInt(rawWallet['gachaTokens'])
    ? rawWallet['gachaTokens']
    : hasRawGacha
      ? 0
      : 1;
  const hasRawLifetimeGacha = Object.prototype.hasOwnProperty.call(
    rawWallet,
    'lifetimeGachaTokens'
  );
  const lifetimeGachaTokens = isNonNegInt(rawWallet['lifetimeGachaTokens'])
    ? rawWallet['lifetimeGachaTokens']
    : hasRawLifetimeGacha
      ? gachaTokens
      : Math.max(1, gachaTokens);

  const rawLastSubject = parsed.lastActiveSubject as unknown;
  const lastActiveSubject: QuestSubjectTab =
    rawLastSubject === 'hist_phys'
      ? 'history'
      : typeof rawLastSubject === 'string' &&
          VALID_QUEST_SUBJECTS.has(rawLastSubject as QuestSubjectTab)
        ? (rawLastSubject as QuestSubjectTab)
        : 'bio';

  const parentPinHash =
    typeof parsed.parentPinHash === 'string' && parsed.parentPinHash.trim().length > 0
      ? parsed.parentPinHash.trim()
      : defaults.parentPinHash;

  const parentPinResetAt =
    typeof parsed.parentPinResetAt === 'string' && parsed.parentPinResetAt.trim().length > 0
      ? parsed.parentPinResetAt.trim()
      : undefined;

  return {
    ...defaults,
    ...parsed,
    settings: mergedSettings,
    wallet: {
      ...defaults.wallet,
      ...parsed.wallet,
      gachaTokens,
      lifetimeGachaTokens,
    },
    weeklyShield,
    fsrsCards: cards,
    dailyRecords: isPlainObject(parsed.dailyRecords) ? parsed.dailyRecords : {},
    wishlist: sanitizeWishlist(parsed.wishlist),
    redemptions: Array.isArray(parsed.redemptions) ? parsed.redemptions : [],
    parentPinHash,
    parentPinResetAt,
    levelProgress: sanitizeLevelProgress(parsed.levelProgress),
    claimedChests: sanitizeUniqueStrings(parsed.claimedChests),
    wishRequests: sanitizeWishRequests(parsed.wishRequests),
    mathHelpIds: sanitizeUniqueStrings(parsed.mathHelpIds),
    savedSession: sanitizeSavedSession(parsed.savedSession),
    lastActiveSubject,
    dailyLevelsCleared: sanitizeDailyLevelsCleared(parsed.dailyLevelsCleared),
    starCabin: sanitizeStarCabin(parsed.starCabin),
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
