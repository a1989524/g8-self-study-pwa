import type { Card as FsrsCard } from 'ts-fsrs';

export type SubjectKey =
  | 'bio'
  | 'geo'
  | 'chinese'
  | 'math'
  | 'english'
  | 'history'
  | 'physics';

export type StudyBlockId =
  | 'block1_biogeo'
  | 'block2_chinese'
  | 'block3_math'
  | 'block4_english'
  | 'block5_rotate'
  | 'block6_review';

export type QuestionKind =
  | 'mc'
  | 'multi_mc'
  | 'fill'
  | 'occlusion'
  | 'poetry_self_check'
  | 'english_type'
  | 'math_mc'
  | 'math_fill'
  | 'history_hunt';

export type BioGeoSubject = 'bio' | 'geo';
export type KnowledgeSubject = 'bio' | 'geo' | 'history' | 'physics';
export type ExtendedKnowledgeSubject = KnowledgeSubject | 'chinese' | 'english' | 'math';

export type QuestionLevel = 'L1' | 'L2' | 'L3';
export type SubjectTier = 'L1' | 'L2' | 'L3';
export type GachaStarTier = 3 | 4 | 5;

export type KnowledgeTier = 'must' | 'stretch';

/** Error attribution codes: P=prerequisite gap, R=rule confusion, F=terminology typo / map reading slip */
export type ErrorTrapCategory = 'P' | 'R' | 'F';

export interface WorkedExampleSpec {
  scenario: string;
  steps: string[];
  fadeStepIdx: number;
  takeaway: string;
}

export interface WrongChoiceSnapshot {
  selectedOpts?: string[];
  textVal?: string;
  wrongOccAnswers?: Record<number, string>;
  histChoiceIdx?: number;
  histElapsedSec?: number;
  poetryWrongChars?: string[];
  guidedSkip?: boolean;
  levelId?: string;
  at: string;
}

export interface MistakeRecord {
  questionId: string;
  subject: SubjectKey;
  levelId?: string;
  firstWrongAt: string;
  lastWrongAt: string;
  wrongCount: number;
  status: 'active' | 'resolved';
  resolvedAt?: string;
  lastWrong: WrongChoiceSnapshot;
  recentHistory?: WrongChoiceSnapshot[];
}

export interface AchievementClaimRecord {
  claimedAt: string;
  rewardGranted: boolean;
}

export interface TownPlacement {
  instanceId: string;
  itemId: string;
  roomId: string;
  xPct: number;
  yPct: number;
  scale?: number;
  flipped?: boolean;
  zBoost?: number;
}

export type V6FloorId = 'floor-1' | 'floor-2' | 'floor-3' | 'floor-4';

export type V6PlacementLayer = 'rug' | 'floor' | 'surface' | 'wall' | 'ceiling';

export interface V6FloorSurfaceTheme {
  wallpaperId: string;
  flooringId: string;
}

export interface V6Placement {
  instanceId: string;
  itemId: string;
  floorId: V6FloorId;
  /** Horizontal anchor across panoramic floor width (0..100%) */
  xPct: number;
  /** Ground/surface contact anchor along floor height (0..100%; floor/rug >= 60% baseboard) */
  yPct: number;
  layer: V6PlacementLayer;
  scale?: number;
  flipped?: boolean;
  /** Parent furniture instanceId when stacked on a secondary surface (desk/vanity/bed/shelf) */
  parentInstanceId?: string;
  surfaceSlotId?: string;
  /** Normalized horizontal position within parent surface slot span (0..1) */
  surfaceU?: number;
}

export interface DollOutfitState {
  dollId: string;
  equippedLayers: Record<string, string>;
  expression?: 'happy' | 'wink' | 'starry' | 'sleep' | 'think';
}

export interface BaseQuestion {
  id: string;
  subject: SubjectKey;
  blockId: StudyBlockId;
  kind: QuestionKind;
  chapter: string;
  /** Optional exact textbook section title aligned with KnowledgePoint.section */
  section?: string;
  /** Optional linked KnowledgePoint id (e.g. "SW-K01" / "DL-K01") for post-answer summary cards */
  kpId?: string;
  /** Optional three-tier difficulty ladder: L1 recall/terms, L2 diagram/contrast, L3 scenario/multi */
  level?: QuestionLevel;
  /** Optional error attribution tag for targeted remediation */
  errorCategory?: ErrorTrapCategory;
  tag: string;
  prompt: string;
  explanation?: string;
  /** Optional three-step progressive hint ladder */
  stepHints?: [string, string, string];
  /** Optional faded worked example attached to this question */
  workedExample?: WorkedExampleSpec;
}

export type DrillQuestionBase = BaseQuestion;

export interface RedGreenPair {
  /** Common misconception or false rule */
  wrong: string;
  /** Correct principle or positive example */
  right: string;
  /** One-sentence causal explanation */
  why: string;
}

export interface TypoRedline {
  /** Canonical exam term */
  correct: string;
  /** Common miswritten form or colloquial substitute */
  wrongExample: string;
  /** Radical / character / concept distinction hint */
  tip: string;
}

export interface KnowledgePoint<S extends ExtendedKnowledgeSubject = KnowledgeSubject> {
  /** Globally unique id: SW-Kxx (bio), DL-Kxx (geo), LS-Kxx (history), WL-Kxx (physics) */
  id: string;
  subject: S;
  /** Textbook unit or foundational module label */
  unit: string;
  /** Textbook chapter title aligned verbatim with question.chapter */
  chapter: string;
  /** Textbook section title aligned verbatim with question.section */
  section: string;
  /** Deterministic curriculum sort key (e.g. 101, 102, 201...) */
  order: number;
  /** Concise title (8-20 CJK chars) */
  title: string;
  /** must = exam passing baseline; stretch = high-score synthesis */
  tier: KnowledgeTier;
  /** Plain-language everyday intuition model (1-2 sentences) */
  intuition: string;
  /** Textbook-free core bullet takeaways (3-5 concise lines) */
  corePoints: string[];
  /** One-line exam mnemonic */
  mnemonic: string;
  /** 1-3 red/green misconception-vs-truth contrast pairs */
  redGreenPairs: RedGreenPair[];
  /** High-risk exam terminology spelling redlines */
  typoRedlines?: TypoRedline[];
  /** Optional interactive SVG id; must exist in OCCLUSION_SVGS and OCCLUSION_BY_DIAGRAM_ID */
  diagramId?: string;
  /** Optional exam focus tags (e.g. regional/high-frequency labels) */
  examTags?: string[];
  /** Optional open-book textbook locator coordinates (History open-book exam anchor) */
  openBookCoord?: string;
  /** Optional physics formula triangle / unit conversion ladder summary */
  formulaCard?: string;
  /** Optional linked PhET simulation task id (e.g. WL-PHET-01) */
  phetTaskId?: string;
  /** Optional faded worked example attached to this knowledge point */
  workedExample?: WorkedExampleSpec;
  /** Optional built-in interactive physics micro-lab identifier */
  labId?: 'motion' | 'sound' | 'phase' | 'optics' | 'lens' | 'density';
}

export type ExtendedKnowledgePoint = KnowledgePoint<ExtendedKnowledgeSubject>;

export interface ChoiceQuestion extends BaseQuestion {
  kind: 'mc' | 'multi_mc' | 'math_mc';
  options: string[];
  /** Single letter like 'A' or sorted letters like 'ABC' for multi_mc */
  answer: string;
  figUrl?: string;
  paperCode?: string;
  qNo?: number;
}

export interface FillQuestion extends BaseQuestion {
  kind: 'fill' | 'math_fill';
  /** Accepted canonical answers (normalized before comparison) */
  accepted: string[];
  displayAnswer: string;
  placeholder?: string;
  figUrl?: string;
  paperCode?: string;
  qNo?: number;
}

export interface OcclusionHotspot {
  num: number;
  /** Percentage coordinates (0-100) relative to SVG viewBox */
  xPct: number;
  yPct: number;
  accepted: string[];
  displayAnswer: string;
  hint?: string;
}

export interface OcclusionQuestion extends BaseQuestion {
  kind: 'occlusion';
  diagramId: string;
  diagramTitle: string;
  hotspots: OcclusionHotspot[];
}

export interface PoetrySelfCheckQuestion extends BaseQuestion {
  kind: 'poetry_self_check';
  workTitle: string;
  author: string;
  /** Full line to memorize and handwrite on paper */
  targetSentence: string;
  /** High-risk characters in targetSentence to enlarge and highlight in red */
  radicalAlerts: Array<{
    char: string;
    note: string;
  }>;
}

export interface EnglishTypeQuestion extends BaseQuestion {
  kind: 'english_type';
  word: string;
  syllables: string;
  chinese: string;
  example: string;
  weekLabel: string;
}

export interface HistoryHuntQuestion extends BaseQuestion {
  kind: 'history_hunt';
  unitLesson: string;
  yearOrPeriod: string;
  keyFact: string;
  trapNote: string;
  targetSeconds: number;
}

export type DrillQuestion =
  | ChoiceQuestion
  | FillQuestion
  | OcclusionQuestion
  | PoetrySelfCheckQuestion
  | EnglishTypeQuestion
  | HistoryHuntQuestion;

export interface PhysicsObservationTask {
  id: string;
  title: string;
  chapter: string;
  simName: string;
  simUrl: string;
  steps: string[];
  questions: Array<{
    q: string;
    expected: string;
  }>;
}

export interface LetterDiffItem {
  char: string;
  status: 'match' | 'wrong' | 'missing' | 'extra';
  expected?: string;
}

export interface QuestionOutcome {
  questionId: string;
  firstTryCorrect: boolean;
  attempts: number;
  elapsedMs: number;
  wrongDetail?: string;
  timestamp: string;
}

export interface BlockSessionResult {
  blockId: StudyBlockId;
  dateKey: string;
  startedAt: string;
  completedAt: string;
  durationSec: number;
  totalQuestions: number;
  firstTryCorrectCount: number;
  firstTryWrongIds: string[];
  isT1ReviewBonus: boolean;
  blindGuessTriggered: boolean;
  cleared: boolean;
  coinsAwarded: number;
}

export interface WishRewardItem {
  id: string;
  title: string;
  costStars: number;
  costCoins: number;
  note: string;
}

export interface RedemptionRecord {
  id: string;
  dateKey: string;
  rewardTitle: string;
  costStars: number;
  costCoins: number;
}

export interface DailyRecord {
  dateKey: string;
  blockResults: Partial<Record<StudyBlockId, BlockSessionResult>>;
  totalCoinsEarned: number;
  goldStarAwarded: boolean;
  usedWeeklyShield: boolean;
  physicsCheckedIds: string[];
  activeMinutes: number;
  /** Number of rewarded daily revenge completions credited on this dateKey (capped at 1/day) */
  revengeRewardCount?: number;
}

export interface DailyReceipt {
  dateKey: string;
  clearedBlockCount: number;
  totalMainBlocksCleared: number;
  firstTryAccuracyPct: number;
  activeMinutes: number;
  totalCoinsEarned: number;
  goldStarAwarded: boolean;
  unlockedEntertainmentMins: number;
  unlockedEarlyOff: boolean;
  firstTryWrongIds: string[];
  checksum: string;
}

export type PlayTimeEarnRatio = 0 | 3 | 5 | 8;

export interface PlayTimeBankState {
  dateKey: string;
  studyCarrySec: number;
  remainingPlaySec: number;
  totalEarnedSecToday: number;
  totalSpentSecToday: number;
}

export interface AppSettings {
  largeText: boolean;
  soundEnabled: boolean;
  speechRate: number;
  selectedMathPaper: string;
  bioGeoDayMode: 'bio' | 'geo';
  rotateBlockMode: 'history' | 'physics' | 'biogeo_review';
  dailyEntertainmentMins: number;
  weeklyStarTarget: number;
  /** Parent-unlocked free level jump across all stations */
  freeJumpUnlocked?: boolean;
  /** Daily standard-level target for earning the daily Gold Star (default: 6) */
  dailyLevelTarget?: number;
  /** Daily cleared levels required before Star Cabin decoration/gacha unlocks (0 = always unlocked) */
  cabinUnlockAfterLevels?: 0 | 3 | 6;
  /** Optional daily soft time limit for Star Cabin play in minutes (0 = no limit) */
  cabinDailySoftLimitMins?: 0 | 10 | 15 | 20;
  /** Optional eye-rest reminder interval measured in cleared levels */
  eyeRestIntervalLevels?: 3 | 4;
  /** Minimum dwell seconds before turning pages on knowledge & quiz screens (default: 15) */
  minPageDwellSec?: 0 | 10 | 15 | 20 | 30;
  /** Study-to-play time bank earn ratio: study N mins for 1 min of Star House play (0 = unlimited, default: 5) */
  playTimeEarnRatio?: PlayTimeEarnRatio;
}

export type QuestSubjectTab =
  | 'bio'
  | 'geo'
  | 'history'
  | 'physics'
  | 'english'
  | 'chinese'
  | 'math';

export type LevelNodeKind = 'lesson' | 'boss';

export interface LevelNode {
  id: string;
  subject: QuestSubjectTab;
  stationId: string;
  stationTitle: string;
  indexInStation: number;
  globalIndex: number;
  title: string;
  subtitle: string;
  estMinutes: number;
  kind: LevelNodeKind;
  kpId?: string;
  diagramIds?: string[];
  questionIds: string[];
  physicsTaskId?: string;
  mathPaperCode?: string;
  mathPart?: 1 | 2 | 3;
  unitIndex?: number;
}

export interface MilestoneChest {
  id: string;
  subject: QuestSubjectTab;
  stationId: string;
  afterLevelId: string;
  title: string;
  coins: number;
  requiredLevelIds: string[];
}

export interface StationGroup {
  id: string;
  subject: QuestSubjectTab;
  order: number;
  title: string;
  subtitle: string;
  accent: string;
  levels: LevelNode[];
  chests: MilestoneChest[];
  bossLevel?: LevelNode;
}

export interface LevelProgressRecord {
  levelId: string;
  stars: 0 | 1 | 2 | 3;
  bestAccuracyPct: number;
  completedCount: number;
  lastPlayedAt: string;
}

export interface WishRequestRecord {
  id: string;
  wishId: string;
  wishTitle: string;
  costStars: number;
  costCoins: number;
  requestedAt: string;
  dateKey: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface BatchDraftAnswer {
  selectedOpts?: string[];
  textVal?: string;
  occAnswers?: Record<number, string>;
  histChoiceIdx?: number;
  histElapsedSec?: number;
  poetryReady?: boolean;
  poetryWrongChars?: string[];
  mathPinned?: boolean;
  guidedSkip?: boolean;
}

export interface SavedQuestSession {
  levelId: string;
  phase: 'learn' | 'play' | 'challenge';
  stepIndex: number;
  answersSoFar: Record<string, boolean>;
  wrongIds: string[];
  draftAnswers?: Record<string, BatchDraftAnswer>;
  startedAt: string;
  savedAt: string;
}

export interface MathFormulaTip {
  id: string;
  matchTags: string[];
  title: string;
  coreFormula: string;
  toyExample: string;
  firstStepHint: string;
  avoidTrap: string;
}

export interface ChineseGuideCard {
  id: string;
  title: string;
  bullets: string[];
  mnemonic: string;
}

export interface TwinContrastDeck {
  id: string;
  subject: KnowledgeSubject;
  title: string;
  leftLabel: string;
  rightLabel: string;
  items: Array<{
    id: string;
    text: string;
    side: 'left' | 'right';
    why: string;
  }>;
}

export interface SubjectMasterySummary {
  total: number;
  unseen: number;
  learning: number;
  familiar: number;
  mastered: number;
  pct: number;
}

export interface StoredCardRecord {
  questionId: string;
  subject: SubjectKey;
  card: FsrsCard;
  wrongCount: number;
  lastWrongChars?: string[];
}

export type CabinSlotId =
  | 'room'
  | 'window'
  | 'desk'
  | 'bed'
  | 'rug'
  | 'lamp'
  | 'wall'
  | 'pet'
  | 'hat'
  | 'neck'
  | 'eyewear'
  | 'hand';

export type CabinTheme = 'cream' | 'starry' | 'common';

export type CabinRarity = 'starter' | 'cozy' | 'rare';

export interface CabinItemDef {
  id: string;
  slot: CabinSlotId;
  category: 'furniture' | 'pet' | 'outfit';
  theme: CabinTheme;
  name: string;
  description: string;
  priceCoins: number;
  rarity: CabinRarity;
  assetPath: string;
  zIndex: number;
  posPct: {
    left: number;
    top: number;
    width: number;
  };
  interactQuote: string;
  starTier?: GachaStarTier;
  acquireMode?: 'shop_or_gacha' | 'achievement' | 'starter';
  roomZone?: 'floor' | 'wall' | 'rug' | 'pet' | 'prop';
  interactionKind?:
    | 'sleep'
    | 'study'
    | 'eat_drink'
    | 'dressup'
    | 'pet_play'
    | 'music'
    | 'swing'
    | 'lamp'
    | 'window'
    | 'trophy';
}

export interface StarCabinState {
  ownedItemIds: string[];
  equipped: Partial<Record<CabinSlotId, string>>;
  lampOn: boolean;
  mascotName: string;
  placements?: TownPlacement[];
  dollOutfits?: Record<string, DollOutfitState>;
  activeDollId?: string;
  gachaPity4?: number;
  gachaPity5?: number;
  townLayoutVersion?: number;
  /** V6 panoramic single-floor placements (kept cleanly isolated from V5 placements until cutover) */
  v6Placements?: V6Placement[];
  /** Immutable snapshot of V5 placements captured once prior to V6 migration for one-click rollback */
  legacyPlacementsV5Backup?: TownPlacement[];
  /** Per-floor modular wallpaper & flooring theme selections */
  v6FloorThemes?: Partial<Record<V6FloorId, V6FloorSurfaceTheme>>;
  /** Active V6 panoramic floor */
  v6ActiveFloorId?: V6FloorId;
}

export interface AppStateV1 {
  schemaVersion: 1;
  updatedAt: string;
  settings: AppSettings;
  wallet: {
    coins: number;
    goldStars: number;
    lifetimeCoins: number;
    lifetimeStars: number;
    gachaTokens?: number;
    lifetimeGachaTokens?: number;
  };
  weeklyShield: {
    weekKey: string;
    remaining: number;
  };
  fsrsCards: Record<string, StoredCardRecord>;
  dailyRecords: Record<string, DailyRecord>;
  wishlist: WishRewardItem[];
  redemptions: RedemptionRecord[];
  /** Salted FNV-1a hash of the 4-digit parent PIN (never stores plaintext) */
  parentPinHash?: string;
  /** ISO timestamp when the parent PIN was reset via forgot-PIN flow (audit alert in ParentCenter) */
  parentPinResetAt?: string;
  /** Per-level mastery stars, best accuracy, and clear count */
  levelProgress?: Record<string, LevelProgressRecord>;
  /** Claimed milestone chest IDs (idempotent) */
  claimedChests?: string[];
  /** Child-submitted wish requests awaiting parent approval */
  wishRequests?: WishRequestRecord[];
  /** Math question IDs pinned with red-flag for evening 7-min parent walkthrough */
  mathHelpIds?: string[];
  /** Paused mid-level checkpoint for seamless resume */
  savedSession?: SavedQuestSession | null;
  /** Last visited subject tab on the QuestMap */
  lastActiveSubject?: QuestSubjectTab;
  /** Distinct level IDs cleared per local dateKey (YYYY-MM-DD) */
  dailyLevelsCleared?: Record<string, string[]>;
  /** Interactive Star Cabin inventory, equipped slots, lamp state, and mascot name */
  starCabin?: StarCabinState;
  /** Structured mistake snapshots and resolution tracking keyed by questionId */
  mistakeBook?: Record<string, MistakeRecord>;
  /** Per-subject learner difficulty tier (L1/L2/L3) */
  subjectTier?: Partial<Record<QuestSubjectTab, SubjectTier>>;
  /** Claimed achievement records keyed by achievementId (idempotent) */
  claimedAchievements?: Record<string, AchievementClaimRecord>;
  /** ISO timestamp of the latest JSON backup export */
  lastBackupAt?: string;
  /** Total cleared level count at the time of the latest JSON backup */
  lastBackupClearedLevels?: number;
  /** Minutes spent in Star Cabin per local dateKey (YYYY-MM-DD) */
  dailyCabinMinutes?: Record<string, number>;
  /** Eye-rest prompt count triggered per local dateKey (YYYY-MM-DD) */
  dailyEyeRestPrompts?: Record<string, number>;
  /** Study-to-play time bank state for Star House anti-addiction countdown & hard lock */
  playTimeBank?: PlayTimeBankState;
}
