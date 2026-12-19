import { ensureCardDates } from './fsrsEngine';
import { DOLL_CHARACTER_BY_ID, DOLL_WARDROBE_BY_ID } from './dollRig';
import {
  DAILY_STARTER_PLAY_SEC,
  DEFAULT_PLAY_TIME_RATIO,
  ensureTodayTimeBank,
  normalizePlayTimeRatio,
} from './timeBank';
import {
  CABIN_ITEM_BY_ID,
  DEFAULT_STAR_CABIN,
  STARTER_CABIN_ITEM_IDS,
} from '../data/cabinCatalog';
import { LEVEL_BY_ID } from '../data/levelMap';
import type {
  AchievementClaimRecord,
  AppStateV1,
  BatchDraftAnswer,
  CabinSlotId,
  DollOutfitState,
  LevelProgressRecord,
  MistakeRecord,
  PlayTimeBankState,
  QuestSubjectTab,
  SavedQuestSession,
  StarCabinState,
  StoredCardRecord,
  SubjectKey,
  SubjectTier,
  TownPlacement,
  V6FloorId,
  V6FloorSurfaceTheme,
  V6Placement,
  V6PlacementLayer,
  WishRequestRecord,
  WishRewardItem,
  WrongChoiceSnapshot,
} from './types';

export const STORAGE_KEY = 'g8_self_study_pwa_state_v1';
export const DRAFT_SESSION_STORAGE_KEY = 'g8_saved_session_v1';
export const DEFAULT_PARENT_PIN = '2026';

const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024;
const QUOTA_PRUNE_RETENTION_DAYS = 180;
const MAX_SNAPSHOT_TEXT_LEN = 120;
const MAX_MISTAKE_HISTORY = 3;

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

const VALID_SUBJECT_KEYS = new Set<SubjectKey>([
  'bio',
  'geo',
  'chinese',
  'math',
  'english',
  'history',
  'physics',
]);

const VALID_SUBJECT_TIERS = new Set<SubjectTier>(['L1', 'L2', 'L3']);

const VALID_DOLL_EXPRESSIONS = new Set<NonNullable<DollOutfitState['expression']>>([
  'happy',
  'wink',
  'starry',
  'sleep',
  'think',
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

const VALID_V6_FLOOR_IDS = new Set<V6FloorId>(['floor-1', 'floor-2', 'floor-3', 'floor-4']);

const VALID_V6_LAYERS = new Set<V6PlacementLayer>(['rug', 'floor', 'surface', 'wall', 'ceiling']);

/**
 * Lossless V1 -> V2 Chinese level ID migration map:
 * Maps all 16 legacy V1 poetry levels (ch-poem-01..16) and 4 objective levels (ch-obj-01..04)
 * to their exact V2 `ch-yw-*` level IDs defined in `src/data/levelMap.ts`.
 */
export const LEGACY_CHINESE_LEVEL_ID_MAP: Readonly<Record<string, string>> = {
  'ch-poem-01': 'ch-yw-k15-poem',
  'ch-poem-02': 'ch-yw-k15-poem',
  'ch-poem-03': 'ch-yw-k15-poem',
  'ch-poem-04': 'ch-yw-k15-poem',
  'ch-poem-05': 'ch-yw-k15-poem',
  'ch-poem-06': 'ch-yw-k16-poem',
  'ch-poem-07': 'ch-yw-k16-poem',
  'ch-poem-08': 'ch-yw-k06-p2',
  'ch-poem-09': 'ch-yw-k08-p2',
  'ch-poem-10': 'ch-yw-k09-p2',
  'ch-poem-11': 'ch-yw-k17-poem',
  'ch-poem-12': 'ch-yw-k17-poem',
  'ch-poem-13': 'ch-yw-k17-poem',
  'ch-poem-14': 'ch-yw-k18-poem',
  'ch-poem-15': 'ch-yw-k18-poem',
  'ch-poem-16': 'ch-yw-k12-p2',
  'ch-obj-01': 'ch-yw-k01',
  'ch-obj-02': 'ch-yw-k04',
  'ch-obj-03': 'ch-yw-k21',
  'ch-obj-04': 'ch-yw-k22',
};

function migrateLegacyLevelId(levelId: string): string {
  return LEGACY_CHINESE_LEVEL_ID_MAP[levelId] ?? levelId;
}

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
      minPageDwellSec: 15,
      playTimeEarnRatio: DEFAULT_PLAY_TIME_RATIO,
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
    mistakeBook: {},
    subjectTier: {},
    claimedAchievements: {},
    dailyCabinMinutes: {},
    dailyEyeRestPrompts: {},
    playTimeBank: ensureTodayTimeBank(undefined, getLocalDateKey(now)),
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
    const rawLevelId =
      typeof val['levelId'] === 'string' && val['levelId'].trim().length > 0
        ? val['levelId'].trim()
        : key;
    const lastPlayedAt =
      typeof val['lastPlayedAt'] === 'string' ? val['lastPlayedAt'] : '';

    const mappedFromKey = LEGACY_CHINESE_LEVEL_ID_MAP[key];
    const mappedFromId = LEGACY_CHINESE_LEVEL_ID_MAP[rawLevelId];
    const targetKey = mappedFromKey ?? mappedFromId ?? key;
    const targetLevelId = mappedFromKey ?? mappedFromId ?? rawLevelId;

    const existing = out[targetKey];
    if (existing) {
      out[targetKey] = {
        levelId: targetLevelId,
        stars: Math.max(existing.stars, stars) as 0 | 1 | 2 | 3,
        bestAccuracyPct: Math.max(existing.bestAccuracyPct, bestAccuracyPct),
        completedCount: Math.max(existing.completedCount, completedCount),
        lastPlayedAt:
          existing.lastPlayedAt >= lastPlayedAt ? existing.lastPlayedAt : lastPlayedAt,
      };
    } else {
      out[targetKey] = {
        levelId: targetLevelId,
        stars,
        bestAccuracyPct,
        completedCount,
        lastPlayedAt,
      };
    }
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
  const rawLevelId = raw['levelId'].trim();
  const mappedLevelId = migrateLegacyLevelId(rawLevelId);
  const targetNode = LEVEL_BY_ID[mappedLevelId];
  if (!targetNode) {
    return null;
  }
  const rawStepIndex = Math.floor(raw['stepIndex']);
  const safeStepIndex =
    mappedLevelId !== rawLevelId && phase === 'challenge'
      ? Math.min(rawStepIndex, Math.max(0, targetNode.questionIds.length - 1))
      : rawStepIndex;
  const answersSoFar: Record<string, boolean> = {};
  if (isPlainObject(raw['answersSoFar'])) {
    for (const [k, v] of Object.entries(raw['answersSoFar'])) {
      if (typeof v === 'boolean') answersSoFar[k] = v;
    }
  }
  const draftAnswers = sanitizeDraftAnswers(raw['draftAnswers']);
  return {
    levelId: mappedLevelId,
    phase: phase as SavedQuestSession['phase'],
    stepIndex: safeStepIndex,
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

function sanitizeTownPlacements(raw: unknown): TownPlacement[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: TownPlacement[] = [];
  const seenIds = new Set<string>();
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const instanceId = typeof item['instanceId'] === 'string' ? item['instanceId'].trim() : '';
    const itemId = typeof item['itemId'] === 'string' ? item['itemId'].trim() : '';
    const roomId = typeof item['roomId'] === 'string' ? item['roomId'].trim() : '';
    const xPct = item['xPct'];
    const yPct = item['yPct'];
    if (
      !instanceId ||
      seenIds.has(instanceId) ||
      !itemId ||
      !roomId ||
      typeof xPct !== 'number' ||
      !Number.isFinite(xPct) ||
      typeof yPct !== 'number' ||
      !Number.isFinite(yPct)
    ) {
      continue;
    }
    seenIds.add(instanceId);
    const placement: TownPlacement = {
      instanceId,
      itemId,
      roomId,
      xPct: Math.max(0, Math.min(100, xPct)),
      yPct: Math.max(0, Math.min(100, yPct)),
    };
    if (
      typeof item['scale'] === 'number' &&
      Number.isFinite(item['scale']) &&
      item['scale'] > 0
    ) {
      placement.scale = Math.max(0.2, Math.min(3, item['scale']));
    }
    if (typeof item['flipped'] === 'boolean') {
      placement.flipped = item['flipped'];
    }
    if (typeof item['zBoost'] === 'number' && Number.isInteger(item['zBoost'])) {
      placement.zBoost = item['zBoost'];
    }
    out.push(placement);
  }
  return out;
}

function sanitizeV6Placements(raw: unknown): V6Placement[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: V6Placement[] = [];
  const seenIds = new Set<string>();
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const instanceId = typeof item['instanceId'] === 'string' ? item['instanceId'].trim() : '';
    const itemId = typeof item['itemId'] === 'string' ? item['itemId'].trim() : '';
    const floorId = typeof item['floorId'] === 'string' ? item['floorId'].trim() : '';
    const layer = typeof item['layer'] === 'string' ? item['layer'].trim() : '';
    const xPct = item['xPct'];
    const yPct = item['yPct'];
    if (
      !instanceId ||
      seenIds.has(instanceId) ||
      !itemId ||
      !VALID_V6_FLOOR_IDS.has(floorId as V6FloorId) ||
      !VALID_V6_LAYERS.has(layer as V6PlacementLayer) ||
      typeof xPct !== 'number' ||
      !Number.isFinite(xPct) ||
      typeof yPct !== 'number' ||
      !Number.isFinite(yPct)
    ) {
      continue;
    }
    seenIds.add(instanceId);
    const placement: V6Placement = {
      instanceId,
      itemId,
      floorId: floorId as V6FloorId,
      xPct: Math.max(0, Math.min(100, xPct)),
      yPct: Math.max(0, Math.min(100, yPct)),
      layer: layer as V6PlacementLayer,
    };
    if (
      typeof item['scale'] === 'number' &&
      Number.isFinite(item['scale']) &&
      item['scale'] > 0
    ) {
      placement.scale = Math.max(0.25, Math.min(2.5, item['scale']));
    }
    if (typeof item['flipped'] === 'boolean') {
      placement.flipped = item['flipped'];
    }
    if (typeof item['parentInstanceId'] === 'string' && item['parentInstanceId'].trim().length > 0) {
      placement.parentInstanceId = item['parentInstanceId'].trim();
    }
    if (typeof item['surfaceSlotId'] === 'string' && item['surfaceSlotId'].trim().length > 0) {
      placement.surfaceSlotId = item['surfaceSlotId'].trim();
    }
    if (
      typeof item['surfaceU'] === 'number' &&
      Number.isFinite(item['surfaceU'])
    ) {
      placement.surfaceU = Math.max(0, Math.min(1, item['surfaceU']));
    }
    out.push(placement);
  }

  // Linear integrity pass: demote orphan, self-referencing, or cross-floor surface children safely to floor
  const byId = new Map<string, V6Placement>(out.map((p) => [p.instanceId, p]));
  for (const p of out) {
    if (p.layer !== 'surface') continue;
    const parent = p.parentInstanceId ? byId.get(p.parentInstanceId) : undefined;
    if (
      !parent ||
      parent.instanceId === p.instanceId ||
      parent.floorId !== p.floorId ||
      parent.layer === 'surface'
    ) {
      p.layer = 'floor';
      p.yPct = Math.max(64, Math.min(95, p.yPct));
      delete p.parentInstanceId;
      delete p.surfaceSlotId;
      delete p.surfaceU;
    }
  }

  return out;
}

function sanitizeV6FloorThemes(
  raw: unknown
): Partial<Record<V6FloorId, V6FloorSurfaceTheme>> | undefined {
  if (!isPlainObject(raw)) return undefined;
  const out: Partial<Record<V6FloorId, V6FloorSurfaceTheme>> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!VALID_V6_FLOOR_IDS.has(k as V6FloorId) || !isPlainObject(v)) continue;
    const wallpaperId =
      typeof v['wallpaperId'] === 'string' ? v['wallpaperId'].trim() : '';
    const flooringId =
      typeof v['flooringId'] === 'string' ? v['flooringId'].trim() : '';
    if (wallpaperId && flooringId) {
      out[k as V6FloorId] = { wallpaperId, flooringId };
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeDollOutfits(raw: unknown): Record<string, DollOutfitState> | undefined {
  if (!isPlainObject(raw)) return undefined;
  const out: Record<string, DollOutfitState> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!isPlainObject(val)) continue;
    const dollId =
      typeof val['dollId'] === 'string' && val['dollId'].trim().length > 0
        ? val['dollId'].trim()
        : key.trim();
    if (!dollId) continue;
    const equippedLayers: Record<string, string> = {};
    if (isPlainObject(val['equippedLayers'])) {
      for (const [layerKey, itemId] of Object.entries(val['equippedLayers'])) {
        if (
          layerKey.trim().length > 0 &&
          typeof itemId === 'string' &&
          itemId.trim().length > 0
        ) {
          equippedLayers[layerKey] = itemId.trim();
        }
      }
    }
    const outfit: DollOutfitState = {
      dollId,
      equippedLayers,
    };
    const expr = val['expression'];
    if (
      typeof expr === 'string' &&
      VALID_DOLL_EXPRESSIONS.has(expr as NonNullable<DollOutfitState['expression']>)
    ) {
      outfit.expression = expr as NonNullable<DollOutfitState['expression']>;
    }
    out[key] = outfit;
  }
  return out;
}

function sanitizeStarCabin(raw: unknown): StarCabinState {
  if (!isPlainObject(raw)) {
    return cloneDefaultStarCabin();
  }
  const ownedSet = new Set<string>(STARTER_CABIN_ITEM_IDS);
  if (Array.isArray(raw['ownedItemIds'])) {
    for (const itemId of raw['ownedItemIds']) {
      if (
        typeof itemId === 'string' &&
        (Boolean(CABIN_ITEM_BY_ID[itemId]) ||
          Boolean(DOLL_WARDROBE_BY_ID[itemId]) ||
          Boolean(DOLL_CHARACTER_BY_ID[itemId]) ||
          (itemId.startsWith('doll-') && Boolean(DOLL_CHARACTER_BY_ID[itemId.slice(5)])))
      ) {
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

  const result: StarCabinState = {
    ownedItemIds: Array.from(ownedSet),
    equipped,
    lampOn,
    mascotName,
  };

  const placements = sanitizeTownPlacements(raw['placements']);
  if (placements !== undefined) {
    result.placements = placements;
  }
  const dollOutfits = sanitizeDollOutfits(raw['dollOutfits']);
  if (dollOutfits !== undefined) {
    result.dollOutfits = dollOutfits;
  }
  if (typeof raw['activeDollId'] === 'string' && raw['activeDollId'].trim().length > 0) {
    result.activeDollId = raw['activeDollId'].trim();
  }
  if (isNonNegInt(raw['gachaPity4'])) {
    result.gachaPity4 = raw['gachaPity4'];
  }
  if (isNonNegInt(raw['gachaPity5'])) {
    result.gachaPity5 = raw['gachaPity5'];
  }
  if (isNonNegInt(raw['townLayoutVersion'])) {
    result.townLayoutVersion = raw['townLayoutVersion'];
  }

  const v6Placements = sanitizeV6Placements(raw['v6Placements']);
  if (v6Placements !== undefined) {
    result.v6Placements = v6Placements;
  }
  const legacyBackup = sanitizeTownPlacements(raw['legacyPlacementsV5Backup']);
  if (legacyBackup !== undefined) {
    result.legacyPlacementsV5Backup = legacyBackup;
  }
  const v6FloorThemes = sanitizeV6FloorThemes(raw['v6FloorThemes']);
  if (v6FloorThemes !== undefined) {
    result.v6FloorThemes = v6FloorThemes;
  }
  const rawActiveFloor = raw['v6ActiveFloorId'];
  if (typeof rawActiveFloor === 'string' && VALID_V6_FLOOR_IDS.has(rawActiveFloor as V6FloorId)) {
    result.v6ActiveFloorId = rawActiveFloor as V6FloorId;
  }

  return result;
}

function sanitizeWrongChoiceSnapshot(raw: unknown): WrongChoiceSnapshot | null {
  if (!isPlainObject(raw) || typeof raw['at'] !== 'string' || raw['at'].trim().length === 0) {
    return null;
  }
  const snap: WrongChoiceSnapshot = {
    at: raw['at'].trim(),
  };
  if (Array.isArray(raw['selectedOpts'])) {
    const opts = sanitizeUniqueStrings(raw['selectedOpts']);
    if (opts.length > 0) snap.selectedOpts = opts;
  }
  if (typeof raw['textVal'] === 'string') {
    const trimmed = raw['textVal'].trim();
    if (trimmed.length > 0) {
      snap.textVal = trimmed.slice(0, MAX_SNAPSHOT_TEXT_LEN);
    }
  }
  if (isPlainObject(raw['wrongOccAnswers'])) {
    const occ: Record<number, string> = {};
    for (const [k, v] of Object.entries(raw['wrongOccAnswers'])) {
      const num = Number(k);
      if (Number.isInteger(num) && num > 0 && typeof v === 'string') {
        occ[num] = v.trim().slice(0, MAX_SNAPSHOT_TEXT_LEN);
      }
    }
    if (Object.keys(occ).length > 0) snap.wrongOccAnswers = occ;
  }
  if (raw['histChoiceIdx'] === 0 || raw['histChoiceIdx'] === 1) {
    snap.histChoiceIdx = raw['histChoiceIdx'];
  }
  if (isNonNegFinite(raw['histElapsedSec'])) {
    snap.histElapsedSec = Math.floor(raw['histElapsedSec']);
  }
  if (Array.isArray(raw['poetryWrongChars'])) {
    const chars = sanitizeUniqueStrings(raw['poetryWrongChars']);
    if (chars.length > 0) snap.poetryWrongChars = chars;
  }
  if (typeof raw['guidedSkip'] === 'boolean') {
    snap.guidedSkip = raw['guidedSkip'];
  }
  if (typeof raw['levelId'] === 'string' && raw['levelId'].trim().length > 0) {
    snap.levelId = migrateLegacyLevelId(raw['levelId'].trim());
  }
  return snap;
}

function sanitizeMistakeBook(raw: unknown): Record<string, MistakeRecord> {
  if (!isPlainObject(raw)) return {};
  const out: Record<string, MistakeRecord> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!isPlainObject(val)) continue;
    const rawSubject = val['subject'];
    if (
      typeof rawSubject !== 'string' ||
      !VALID_SUBJECT_KEYS.has(rawSubject as SubjectKey)
    ) {
      continue;
    }
    const rawStatus = val['status'];
    if (rawStatus !== 'active' && rawStatus !== 'resolved') {
      continue;
    }
    const lastWrong = sanitizeWrongChoiceSnapshot(val['lastWrong']);
    if (!lastWrong) continue;

    const questionId =
      typeof val['questionId'] === 'string' && val['questionId'].trim().length > 0
        ? val['questionId'].trim()
        : key;
    const firstWrongAt =
      typeof val['firstWrongAt'] === 'string' && val['firstWrongAt'].trim().length > 0
        ? val['firstWrongAt'].trim()
        : lastWrong.at;
    const lastWrongAt =
      typeof val['lastWrongAt'] === 'string' && val['lastWrongAt'].trim().length > 0
        ? val['lastWrongAt'].trim()
        : lastWrong.at;
    const wrongCount =
      isNonNegInt(val['wrongCount']) && val['wrongCount'] >= 1 ? val['wrongCount'] : 1;

    const record: MistakeRecord = {
      questionId,
      subject: rawSubject as SubjectKey,
      firstWrongAt,
      lastWrongAt,
      wrongCount,
      status: rawStatus,
      lastWrong,
    };

    if (typeof val['levelId'] === 'string' && val['levelId'].trim().length > 0) {
      record.levelId = migrateLegacyLevelId(val['levelId'].trim());
    }
    if (
      rawStatus === 'resolved' &&
      typeof val['resolvedAt'] === 'string' &&
      val['resolvedAt'].trim().length > 0
    ) {
      record.resolvedAt = val['resolvedAt'].trim();
    }
    if (Array.isArray(val['recentHistory'])) {
      const hist: WrongChoiceSnapshot[] = [];
      for (const h of val['recentHistory']) {
        const clean = sanitizeWrongChoiceSnapshot(h);
        if (clean) hist.push(clean);
      }
      if (hist.length > 0) {
        record.recentHistory = hist.slice(-MAX_MISTAKE_HISTORY);
      }
    }

    out[key] = record;
  }
  return out;
}

function sanitizeSubjectTier(raw: unknown): Partial<Record<QuestSubjectTab, SubjectTier>> {
  if (!isPlainObject(raw)) return {};
  const out: Partial<Record<QuestSubjectTab, SubjectTier>> = {};
  for (const [subj, tier] of Object.entries(raw)) {
    if (
      VALID_QUEST_SUBJECTS.has(subj as QuestSubjectTab) &&
      typeof tier === 'string' &&
      VALID_SUBJECT_TIERS.has(tier as SubjectTier)
    ) {
      out[subj as QuestSubjectTab] = tier as SubjectTier;
    }
  }
  return out;
}

function sanitizeClaimedAchievements(raw: unknown): Record<string, AchievementClaimRecord> {
  if (!isPlainObject(raw)) return {};
  const out: Record<string, AchievementClaimRecord> = {};
  for (const [id, val] of Object.entries(raw)) {
    if (!id.trim() || !isPlainObject(val)) continue;
    if (typeof val['claimedAt'] === 'string' && typeof val['rewardGranted'] === 'boolean') {
      out[id] = {
        claimedAt: val['claimedAt'],
        rewardGranted: val['rewardGranted'],
      };
    }
  }
  return out;
}

function sanitizeDailyNumberMap(raw: unknown, integerOnly: boolean): Record<string, number> {
  if (!isPlainObject(raw)) return {};
  const out: Record<string, number> = {};
  for (const [dateKey, val] of Object.entries(raw)) {
    if (!dateKey.trim() || !isNonNegFinite(val)) continue;
    out[dateKey] = integerOnly ? Math.floor(val) : Math.round(val * 100) / 100;
  }
  return out;
}

function sanitizeDailyLevelsCleared(raw: unknown): Record<string, string[]> {
  if (!isPlainObject(raw)) return {};
  const out: Record<string, string[]> = {};
  for (const [dateKey, ids] of Object.entries(raw)) {
    const cleaned = sanitizeUniqueStrings(ids).map((id) => migrateLegacyLevelId(id));
    out[dateKey] = Array.from(new Set(cleaned));
  }
  return out;
}

function sanitizePlayTimeBank(raw: unknown, todayDateKey: string): PlayTimeBankState {
  if (!isPlainObject(raw)) {
    return ensureTodayTimeBank(undefined, todayDateKey);
  }
  const rawDateKey = typeof raw['dateKey'] === 'string' ? raw['dateKey'].trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDateKey) || rawDateKey !== todayDateKey) {
    return ensureTodayTimeBank(undefined, todayDateKey);
  }
  return {
    dateKey: rawDateKey,
    studyCarrySec: isNonNegFinite(raw['studyCarrySec']) ? Math.floor(raw['studyCarrySec']) : 0,
    remainingPlaySec: isNonNegFinite(raw['remainingPlaySec'])
      ? Math.floor(raw['remainingPlaySec'])
      : DAILY_STARTER_PLAY_SEC,
    totalEarnedSecToday: isNonNegFinite(raw['totalEarnedSecToday'])
      ? Math.floor(raw['totalEarnedSecToday'])
      : 0,
    totalSpentSecToday: isNonNegFinite(raw['totalSpentSecToday'])
      ? Math.floor(raw['totalSpentSecToday'])
      : 0,
  };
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
  const rawCabinSoftLimit = mergedSettings.cabinDailySoftLimitMins;
  if (
    rawCabinSoftLimit === 0 ||
    rawCabinSoftLimit === 10 ||
    rawCabinSoftLimit === 15 ||
    rawCabinSoftLimit === 20
  ) {
    mergedSettings.cabinDailySoftLimitMins = rawCabinSoftLimit;
  } else {
    delete mergedSettings.cabinDailySoftLimitMins;
  }
  const rawEyeRest = mergedSettings.eyeRestIntervalLevels;
  if (rawEyeRest === 3 || rawEyeRest === 4) {
    mergedSettings.eyeRestIntervalLevels = rawEyeRest;
  } else {
    delete mergedSettings.eyeRestIntervalLevels;
  }
  const rawMinDwell = mergedSettings.minPageDwellSec;
  mergedSettings.minPageDwellSec =
    rawMinDwell === 0 ||
    rawMinDwell === 10 ||
    rawMinDwell === 15 ||
    rawMinDwell === 20 ||
    rawMinDwell === 30
      ? rawMinDwell
      : 15;
  mergedSettings.playTimeEarnRatio = normalizePlayTimeRatio(mergedSettings.playTimeEarnRatio);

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

  const lastBackupAt =
    typeof parsed.lastBackupAt === 'string' && parsed.lastBackupAt.trim().length > 0
      ? parsed.lastBackupAt.trim()
      : undefined;

  const lastBackupClearedLevels = isNonNegInt(parsed.lastBackupClearedLevels)
    ? parsed.lastBackupClearedLevels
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
    mistakeBook: sanitizeMistakeBook(parsed.mistakeBook),
    subjectTier: sanitizeSubjectTier(parsed.subjectTier),
    claimedAchievements: sanitizeClaimedAchievements(parsed.claimedAchievements),
    ...(lastBackupAt !== undefined ? { lastBackupAt } : { lastBackupAt: undefined }),
    ...(lastBackupClearedLevels !== undefined
      ? { lastBackupClearedLevels }
      : { lastBackupClearedLevels: undefined }),
    dailyCabinMinutes: sanitizeDailyNumberMap(parsed.dailyCabinMinutes, false),
    dailyEyeRestPrompts: sanitizeDailyNumberMap(parsed.dailyEyeRestPrompts, true),
    playTimeBank: sanitizePlayTimeBank(parsed.playTimeBank, getLocalDateKey(now)),
  };
}

function isQuotaExceededError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const rec = err as { name?: unknown; code?: unknown; message?: unknown };
  if (rec.name === 'QuotaExceededError' || rec.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
    return true;
  }
  if (rec.code === 22 || rec.code === 1014) {
    return true;
  }
  if (typeof rec.message === 'string' && rec.message.includes('QuotaExceededError')) {
    return true;
  }
  return false;
}

function isDateKeyOlderThanCutoff(dateKey: string, cutoffMs: number): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return false;
  const ts = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
  return Number.isFinite(ts) && ts < cutoffMs;
}

function pruneOldDailyDataForQuota(
  state: AppStateV1,
  now: Date
): { pruned: AppStateV1; removedCount: number } {
  const cutoffMs = now.getTime() - QUOTA_PRUNE_RETENTION_DAYS * 86400 * 1000;
  let removedCount = 0;

  const nextDailyRecords: AppStateV1['dailyRecords'] = {};
  for (const [dateKey, rec] of Object.entries(state.dailyRecords)) {
    if (isDateKeyOlderThanCutoff(dateKey, cutoffMs)) {
      removedCount += 1;
    } else {
      nextDailyRecords[dateKey] = rec;
    }
  }

  let nextDailyCabinMinutes: Record<string, number> | undefined;
  if (state.dailyCabinMinutes) {
    nextDailyCabinMinutes = {};
    for (const [dateKey, mins] of Object.entries(state.dailyCabinMinutes)) {
      if (isDateKeyOlderThanCutoff(dateKey, cutoffMs)) {
        removedCount += 1;
      } else {
        nextDailyCabinMinutes[dateKey] = mins;
      }
    }
  }

  return {
    pruned: {
      ...state,
      dailyRecords: nextDailyRecords,
      ...(nextDailyCabinMinutes !== undefined
        ? { dailyCabinMinutes: nextDailyCabinMinutes }
        : {}),
    },
    removedCount,
  };
}

export function saveDraftSession(
  session: SavedQuestSession | null,
  now: Date = new Date()
): boolean {
  if (session === null) {
    return clearDraftSession();
  }
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  const serialized = JSON.stringify(session);
  try {
    window.localStorage.setItem(DRAFT_SESSION_STORAGE_KEY, serialized);
    return true;
  } catch (err) {
    if (isQuotaExceededError(err)) {
      try {
        const rawMain = window.localStorage.getItem(STORAGE_KEY);
        if (rawMain) {
          const parsedMain = importStateJson(rawMain, now);
          if (parsedMain.ok) {
            const { pruned, removedCount } = pruneOldDailyDataForQuota(parsedMain.state, now);
            if (removedCount > 0) {
              window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pruned));
            }
          }
        }
        window.localStorage.setItem(DRAFT_SESSION_STORAGE_KEY, serialized);
        return true;
      } catch (retryErr) {
        console.warn(
          'Failed to persist draft session even after pruning >180d daily records:',
          retryErr
        );
        return false;
      }
    }
    console.warn('Failed to persist draft session to localStorage:', err);
    return false;
  }
}

export function loadDraftSession(): SavedQuestSession | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(DRAFT_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return sanitizeSavedSession(parsed);
  } catch (err) {
    console.warn('Failed to read draft session from localStorage:', err);
    return null;
  }
}

export function clearDraftSession(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    window.localStorage.removeItem(DRAFT_SESSION_STORAGE_KEY);
    return true;
  } catch (err) {
    console.warn('Failed to clear draft session from localStorage:', err);
    return false;
  }
}

/** Estimate localStorage occupancy percentage relative to a 5 MB quota (UTF-16 2 bytes/char). */
export function estimateStorageUsagePct(): number {
  if (typeof window === 'undefined' || !window.localStorage) {
    return 0;
  }
  try {
    let totalBytes = 0;
    const len = window.localStorage.length;
    for (let i = 0; i < len; i++) {
      const key = window.localStorage.key(i);
      if (key === null) continue;
      const val = window.localStorage.getItem(key) ?? '';
      totalBytes += (key.length + val.length) * 2;
    }
    const pct = (totalBytes / STORAGE_QUOTA_BYTES) * 100;
    return Math.min(100, Math.max(0, Number(pct.toFixed(1))));
  } catch (err) {
    console.warn('Failed to estimate localStorage usage:', err);
    return 0;
  }
}

export function loadState(now: Date = new Date()): AppStateV1 {
  const draftSession = loadDraftSession();
  if (typeof window === 'undefined' || !window.localStorage) {
    const init = createInitialState(now);
    return draftSession ? { ...init, savedSession: draftSession } : init;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const init = createInitialState(now);
      return draftSession ? { ...init, savedSession: draftSession } : init;
    }
    const res = importStateJson(raw, now);
    const hydrated = res.ok ? res.state : createInitialState(now);
    return draftSession ? { ...hydrated, savedSession: draftSession } : hydrated;
  } catch (err) {
    console.warn('localStorage unavailable, fallback to initial state:', err);
    const init = createInitialState(now);
    return draftSession ? { ...init, savedSession: draftSession } : init;
  }
}

export function saveStateWithQuotaGuard(
  state: AppStateV1,
  now: Date = new Date()
): { ok: boolean; warning?: string } {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ok: false, warning: '当前环境不支持本地存储，请及时导出 JSON 备份。' };
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      const { pruned, removedCount } = pruneOldDailyDataForQuota(state, now);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pruned));
        return {
          ok: true,
          warning:
            removedCount > 0
              ? `本地存储空间接近上限，已自动清理 ${removedCount} 条超过 180 天的旧记录并完成保存，建议尽快导出 JSON 备份。`
              : '本地存储空间接近上限，已自动重试保存成功，建议尽快导出 JSON 备份。',
        };
      } catch (retryErr) {
        console.warn('Failed to persist state even after pruning >180d records:', retryErr);
        return {
          ok: false,
          warning: '本地存储空间已满，清理 180 天前旧记录后仍无法保存，请立即导出 JSON 备份。',
        };
      }
    }
    console.warn('Failed to persist state to localStorage:', err);
    return {
      ok: false,
      warning: '写入本地存储失败（可能处于无痕模式或存储受限），请及时导出 JSON 备份。',
    };
  }
}

export function saveState(state: AppStateV1): boolean {
  return saveStateWithQuotaGuard(state).ok;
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
