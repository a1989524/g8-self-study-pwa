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

export type QuestionLevel = 'L1' | 'L2' | 'L3';

export type KnowledgeTier = 'must' | 'stretch';

/** Error attribution codes: P=prerequisite gap, R=rule confusion, F=terminology typo / map reading slip */
export type ErrorTrapCategory = 'P' | 'R' | 'F';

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

export interface KnowledgePoint {
  /** Globally unique id: SW-K01..SW-Kxx (bio) or DL-K01..DL-Kxx (geo) */
  id: string;
  subject: BioGeoSubject;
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
}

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

export interface AppSettings {
  largeText: boolean;
  soundEnabled: boolean;
  speechRate: number;
  selectedMathPaper: string;
  bioGeoDayMode: 'bio' | 'geo';
  rotateBlockMode: 'history' | 'physics' | 'biogeo_review';
  dailyEntertainmentMins: number;
  weeklyStarTarget: number;
}

export interface StoredCardRecord {
  questionId: string;
  subject: SubjectKey;
  card: FsrsCard;
  wrongCount: number;
  lastWrongChars?: string[];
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
  };
  weeklyShield: {
    weekKey: string;
    remaining: number;
  };
  fsrsCards: Record<string, StoredCardRecord>;
  dailyRecords: Record<string, DailyRecord>;
  wishlist: WishRewardItem[];
  redemptions: RedemptionRecord[];
}
