import type {
  DrillQuestion,
  ExtendedKnowledgePoint,
  OcclusionQuestion,
  PhysicsObservationTask,
  QuestSubjectTab,
} from '../core/types';

export interface MathPaperMetaItem {
  code: string;
  title: string;
  tier: string;
}

export interface SubjectDataBundle {
  subject: QuestSubjectTab;
  questions: DrillQuestion[];
  knowledgePoints: ExtendedKnowledgePoint[];
  occlusions: OcclusionQuestion[];
  questionById: Record<string, DrillQuestion>;
  knowledgeById: Record<string, ExtendedKnowledgePoint>;
  occlusionByDiagramId: Record<string, OcclusionQuestion>;
  physicsTasks?: PhysicsObservationTask[];
  mathPapersMeta?: readonly MathPaperMetaItem[];
  loadedAt: number;
}

export interface SubjectExtensionPayload {
  questions?: readonly DrillQuestion[];
  knowledgePoints?: readonly ExtendedKnowledgePoint[];
  occlusions?: readonly OcclusionQuestion[];
}

export type SubjectExtensionLoader = () => Promise<SubjectExtensionPayload>;

interface IdleDeadlineLike {
  didTimeout: boolean;
  timeRemaining: () => number;
}

interface IdleHostLike {
  requestIdleCallback?: (
    callback: (deadline: IdleDeadlineLike) => void,
    options?: { timeout?: number }
  ) => number;
}

const subjectDataCache = new Map<QuestSubjectTab, SubjectDataBundle>();
const inFlightLoads = new Map<QuestSubjectTab, Promise<SubjectDataBundle>>();
const subjectExtensions = new Map<QuestSubjectTab, SubjectExtensionLoader[]>();
const scheduledPrefetches = new Set<QuestSubjectTab>();

function dedupeQuestionsInOrder(list: readonly DrillQuestion[]): DrillQuestion[] {
  const seen = new Set<string>();
  const out: DrillQuestion[] = [];
  for (const q of list) {
    if (!seen.has(q.id)) {
      seen.add(q.id);
      out.push(q);
    }
  }
  return out;
}

function dedupeKnowledgeInOrder(
  list: readonly ExtendedKnowledgePoint[]
): ExtendedKnowledgePoint[] {
  const seen = new Set<string>();
  const out: ExtendedKnowledgePoint[] = [];
  for (const kp of list) {
    if (!seen.has(kp.id)) {
      seen.add(kp.id);
      out.push(kp);
    }
  }
  return out;
}

function dedupeOcclusionsInOrder(list: readonly OcclusionQuestion[]): OcclusionQuestion[] {
  const seen = new Set<string>();
  const out: OcclusionQuestion[] = [];
  for (const occ of list) {
    if (!seen.has(occ.diagramId)) {
      seen.add(occ.diagramId);
      out.push(occ);
    }
  }
  return out;
}

function finalizeBundle(
  subject: QuestSubjectTab,
  raw: {
    questions: readonly DrillQuestion[];
    knowledgePoints: readonly ExtendedKnowledgePoint[];
    occlusions: readonly OcclusionQuestion[];
    physicsTasks?: PhysicsObservationTask[];
    mathPapersMeta?: readonly MathPaperMetaItem[];
  }
): SubjectDataBundle {
  const questions = dedupeQuestionsInOrder(raw.questions);
  const knowledgePoints = dedupeKnowledgeInOrder(raw.knowledgePoints);
  const occlusions = dedupeOcclusionsInOrder(raw.occlusions);

  const questionById: Record<string, DrillQuestion> = Object.fromEntries(
    questions.map((q) => [q.id, q])
  );
  const knowledgeById: Record<string, ExtendedKnowledgePoint> = Object.fromEntries(
    knowledgePoints.map((kp) => [kp.id, kp])
  );
  const occlusionByDiagramId: Record<string, OcclusionQuestion> = Object.fromEntries(
    occlusions.map((occ) => [occ.diagramId, occ])
  );

  return {
    subject,
    questions,
    knowledgePoints,
    occlusions,
    questionById,
    knowledgeById,
    occlusionByDiagramId,
    physicsTasks: raw.physicsTasks,
    mathPapersMeta: raw.mathPapersMeta,
    loadedAt: Date.now(),
  };
}

async function resolveRegisteredExtensions(
  subject: QuestSubjectTab
): Promise<SubjectExtensionPayload[]> {
  const loaders = subjectExtensions.get(subject);
  if (!loaders || loaders.length === 0) return [];
  return Promise.all(loaders.map((loader) => loader()));
}

async function fetchSubjectBundle(subject: QuestSubjectTab): Promise<SubjectDataBundle> {
  const questions: DrillQuestion[] = [];
  const knowledgePoints: ExtendedKnowledgePoint[] = [];
  const occlusions: OcclusionQuestion[] = [];
  let physicsTasks: PhysicsObservationTask[] | undefined;
  let mathPapersMeta: readonly MathPaperMetaItem[] | undefined;

  switch (subject) {
    case 'bio': {
      const [bioMod, bioKpMod, extraMod] = await Promise.all([
        import('./bio8a'),
        import('./bio8aKnowledge'),
        import('./hbgeoExpand'),
      ]);
      occlusions.push(...bioMod.BIO8A_OCCLUSIONS);
      questions.push(
        ...bioMod.BIO8A_OCCLUSIONS,
        ...bioMod.BIO8A_OBJECTIVES,
        ...extraMod.BIO8A_EXTRA_QUESTIONS
      );
      knowledgePoints.push(...bioKpMod.BIO8A_KNOWLEDGE);
      break;
    }

    case 'geo': {
      const [geoMod, geoKpMod, extraMod] = await Promise.all([
        import('./geo8a'),
        import('./geo8aKnowledge'),
        import('./hbgeoExpand'),
      ]);
      occlusions.push(...geoMod.GEO8A_OCCLUSIONS);
      questions.push(
        ...geoMod.GEO8A_OCCLUSIONS,
        ...geoMod.GEO8A_OBJECTIVES,
        ...extraMod.GEO8A_EXTRA_QUESTIONS
      );
      knowledgePoints.push(...geoKpMod.GEO8A_KNOWLEDGE);
      break;
    }

    case 'history': {
      const [histMod, histKpMod, extraMod, historyDeepMod] = await Promise.all([
        import('./history8a'),
        import('./history8aKnowledge'),
        import('./hbgeoExpand'),
        import('./historyDeepExpand'),
      ]);
      occlusions.push(...histMod.HISTORY8A_OCCLUSIONS);
      questions.push(
        ...histMod.HISTORY8A_ALL_HUNTS,
        ...histMod.HISTORY8A_OCCLUSIONS,
        ...histMod.HISTORY8A_OBJECTIVES,
        ...extraMod.HISTORY8A_EXTRA_QUESTIONS,
        ...historyDeepMod.HISTORY8A_DEEP_QUESTIONS
      );
      knowledgePoints.push(...histKpMod.HISTORY8A_KNOWLEDGE);
      break;
    }

    case 'physics': {
      const [physMod, physKpMod, taskMod, physDeepMod] = await Promise.all([
        import('./physics8a'),
        import('./physics8aKnowledge'),
        import('./histPhys8a'),
        import('./physicsDeepExpand'),
      ]);
      occlusions.push(...physMod.PHYSICS8A_OCCLUSIONS);
      questions.push(
        ...physMod.PHYSICS8A_OCCLUSIONS,
        ...physMod.PHYSICS8A_OBJECTIVES,
        ...physDeepMod.PHYSICS8A_DEEP_QUESTIONS
      );
      knowledgePoints.push(...physKpMod.PHYSICS8A_KNOWLEDGE);
      physicsTasks = taskMod.PHYSICS8A_PHET_TASKS;
      break;
    }

    case 'chinese': {
      const [chnMod, chnKpMod, chnDeepMod] = await Promise.all([
        import('./chinese8a'),
        import('./chinese8aKnowledge'),
        import('./chineseDeepExpand'),
      ]);
      questions.push(
        ...chnMod.CHINESE8A_POETRY_CARDS,
        ...chnMod.CHINESE8A_OBJECTIVES,
        ...chnDeepMod.CHINESE8A_DEEP_QUESTIONS
      );
      knowledgePoints.push(...chnKpMod.CHINESE8A_KNOWLEDGE_POINTS);
      break;
    }

    case 'english': {
      const [wordsMod, grammarMod] = await Promise.all([
        import('./english220'),
        import('./englishGrammar'),
      ]);
      questions.push(
        ...wordsMod.ENGLISH_220_WORDS,
        ...grammarMod.ENGLISH8A_GRAMMAR_QUESTIONS
      );
      knowledgePoints.push(...grammarMod.ENGLISH8A_KNOWLEDGE_POINTS);
      break;
    }

    case 'math': {
      const [papersMod, chaptersMod, mathKpMod, mathDeepMod] = await Promise.all([
        import('./mathV1to10'),
        import('./mathChaptersL1'),
        import('./math8aKnowledge'),
        import('./mathDeepExpand'),
      ]);
      questions.push(
        ...papersMod.MATH_V1_V10_OBJECTIVES,
        ...chaptersMod.MATH8A_L1_CHAPTER_QUESTIONS,
        ...mathDeepMod.MATH8A_DEEP_QUESTIONS
      );
      knowledgePoints.push(...mathKpMod.MATH8A_KNOWLEDGE_POINTS);
      mathPapersMeta = papersMod.MATH_PAPERS_META;
      break;
    }
  }

  const extensions = await resolveRegisteredExtensions(subject);
  for (const ext of extensions) {
    if (ext.occlusions && ext.occlusions.length > 0) {
      occlusions.push(...ext.occlusions);
    }
    if (ext.questions && ext.questions.length > 0) {
      questions.push(...ext.questions);
    }
    if (ext.knowledgePoints && ext.knowledgePoints.length > 0) {
      knowledgePoints.push(...ext.knowledgePoints);
    }
  }

  return finalizeBundle(subject, {
    questions,
    knowledgePoints,
    occlusions,
    physicsTasks,
    mathPapersMeta,
  });
}

/**
 * Dynamically load and cache a single subject's question bank and knowledge points.
 * Concurrent callers for the same subject share one in-flight dynamic import Promise.
 */
export function loadSubjectData(subject: QuestSubjectTab): Promise<SubjectDataBundle> {
  const cached = subjectDataCache.get(subject);
  if (cached) {
    return Promise.resolve(cached);
  }

  const existingPromise = inFlightLoads.get(subject);
  if (existingPromise) {
    return existingPromise;
  }

  const loadPromise = fetchSubjectBundle(subject)
    .then((bundle) => {
      subjectDataCache.set(subject, bundle);
      inFlightLoads.delete(subject);
      return bundle;
    })
    .catch((err) => {
      inFlightLoads.delete(subject);
      throw err;
    });

  inFlightLoads.set(subject, loadPromise);
  return loadPromise;
}

/** Synchronously return a previously loaded subject bundle if already in memory. */
export function getCachedSubjectData(
  subject: QuestSubjectTab
): SubjectDataBundle | undefined {
  return subjectDataCache.get(subject);
}

/** Check whether a subject's data chunk has finished loading into memory. */
export function isSubjectDataLoaded(subject: QuestSubjectTab): boolean {
  return subjectDataCache.has(subject);
}

/**
 * Register an optional dynamic extension loader for a subject (for example,
 * math8aKnowledge / mathDeepExpand / physicsDeepExpand / chineseDeepExpand / historyDeepExpand)
 * without coupling the core loader before those files are wired in.
 */
export function registerSubjectExtension(
  subject: QuestSubjectTab,
  loader: SubjectExtensionLoader
): void {
  const list = subjectExtensions.get(subject) ?? [];
  if (!list.includes(loader)) {
    list.push(loader);
    subjectExtensions.set(subject, list);
  }
  subjectDataCache.delete(subject);
  inFlightLoads.delete(subject);
}

function scheduleIdleWork(task: () => void, timeoutMs: number): void {
  const idleHost = globalThis as unknown as IdleHostLike;
  if (typeof idleHost.requestIdleCallback === 'function') {
    idleHost.requestIdleCallback(() => task(), { timeout: timeoutMs });
    return;
  }
  setTimeout(task, Math.min(timeoutMs, 160));
}

/**
 * Warm a subject's dynamic chunk in the background via requestIdleCallback
 * (falling back safely to setTimeout on iPadOS Safari when requestIdleCallback is absent).
 */
export function prefetchSubjectData(
  subject: QuestSubjectTab,
  timeoutMs: number = 1800
): void {
  if (
    subjectDataCache.has(subject) ||
    inFlightLoads.has(subject) ||
    scheduledPrefetches.has(subject)
  ) {
    return;
  }

  scheduledPrefetches.add(subject);
  scheduleIdleWork(() => {
    scheduledPrefetches.delete(subject);
    if (subjectDataCache.has(subject) || inFlightLoads.has(subject)) return;
    void loadSubjectData(subject).catch(() => undefined);
  }, timeoutMs);
}

/** Stagger background idle prefetching for a list of secondary subjects. */
export function prefetchSubjectsInBackground(
  subjects: readonly QuestSubjectTab[],
  baseTimeoutMs: number = 1500
): void {
  subjects.forEach((subject, idx) => {
    prefetchSubjectData(subject, baseTimeoutMs + idx * 600);
  });
}

/** Clear one or all cached subject bundles (primarily for tests or hot extension registration). */
export function clearSubjectDataCache(subject?: QuestSubjectTab): void {
  if (subject) {
    subjectDataCache.delete(subject);
    inFlightLoads.delete(subject);
    scheduledPrefetches.delete(subject);
    return;
  }
  subjectDataCache.clear();
  inFlightLoads.clear();
  scheduledPrefetches.clear();
}
