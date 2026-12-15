import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FlaskConical,
  Layers,
  Lightbulb,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { State } from 'ts-fsrs';
import type {
  DrillQuestion,
  ExtendedKnowledgePoint,
  KnowledgePoint,
  KnowledgeSubject,
  KnowledgeTier,
  OcclusionQuestion,
  QuestionLevel,
  StoredCardRecord,
} from '../core/types';
import { ensureCardDates, getDueQuestionIds } from '../core/fsrsEngine';
import { CHINESE8A_KNOWLEDGE_POINTS } from '../data/chinese8aKnowledge';
import { CHINESE8A_OBJECTIVES, CHINESE8A_POETRY_CARDS } from '../data/chinese8a';
import {
  ENGLISH8A_GRAMMAR_QUESTIONS,
  ENGLISH8A_KNOWLEDGE_POINTS,
} from '../data/englishGrammar';
import { AppIcon } from './AppIcon';
import { DiagramPreview } from './DiagramPreview';
import {
  PhysicsMicroLab,
  getPhysicsLabIdForKp,
  type PhysicsLabId,
} from './physics/PhysicsMicroLabs';

export type KnowledgeHubSubject = KnowledgeSubject | 'chinese' | 'english';

export interface KnowledgeHubProps {
  knowledgePoints: ReadonlyArray<KnowledgePoint | ExtendedKnowledgePoint>;
  allQuestions: DrillQuestion[];
  occlusionsByDiagram: Record<string, OcclusionQuestion>;
  svgByDiagram: Record<string, string>;
  fsrsCards: Record<string, StoredCardRecord>;
  onStartPractice: (opts: {
    title: string;
    paperTip: string;
    queue: DrillQuestion[];
  }) => void;
  initialSubject?: KnowledgeHubSubject;
  practiceNotice?: string | null;
}

const KH_SUBJECTS: Array<{
  key: KnowledgeHubSubject;
  label: string;
  shortName: string;
}> = [
  { key: 'bio', label: '八上生物', shortName: '八上生物' },
  { key: 'geo', label: '八上地理', shortName: '八上地理' },
  { key: 'history', label: '八上历史（开卷）', shortName: '八上历史' },
  { key: 'physics', label: '八上物理', shortName: '八上物理' },
  { key: 'chinese', label: '八上语文', shortName: '八上语文' },
  { key: 'english', label: '八上英语', shortName: '八上英语' },
];

const PHYSICS_LAB_TITLES: Record<PhysicsLabId, string> = {
  motion: 's-t / v-t 双图同步小车实验室',
  sound: '声波实时示波器（音调 vs 响度）',
  phase: '海波熔化与水沸腾曲线实验室',
  optics: '光反射、平面镜与折射光路仪',
  lens: '凸透镜成像 5 区间实时光路仪',
  density: '虚拟天平、量筒与 m-V 斜率实验室',
};

type LevelFilter = 'ALL' | QuestionLevel;
type TierFilter = 'ALL' | KnowledgeTier;

interface SectionGroup {
  section: string;
  minOrder: number;
  points: ExtendedKnowledgePoint[];
  questions: DrillQuestion[];
}

interface ChapterGroup {
  chapter: string;
  unit: string;
  minOrder: number;
  sections: SectionGroup[];
  questions: DrillQuestion[];
}

const LEVEL_ORDER: Record<QuestionLevel, number> = {
  L1: 1,
  L2: 2,
  L3: 3,
};

function isMasteredRecord(rec: StoredCardRecord | undefined, now: Date): boolean {
  if (!rec) return false;
  const c = ensureCardDates(rec.card, now);
  return c.state === State.Review && c.reps >= 1 && c.scheduled_days >= 2;
}

function getPaperTip(subject: KnowledgeHubSubject): string {
  if (subject === 'bio') {
    return '专名写错会考判 0 分！遇到易错专名先在草稿纸手写一遍偏旁再提交。';
  }
  if (subject === 'geo') {
    return '先盯准指向标、比例尺与等高线数值，拿不准的区域先在草稿纸画简图定位！';
  }
  if (subject === 'history') {
    return '天津历史为开卷考！先记单元目录书签坐标，落笔抄写盯紧“香港岛”“君主专制”“戊戌”等 1 字红线！';
  }
  if (subject === 'chinese') {
    return '古诗文默写先在横线本手写完再核偏旁红线；文言断句与阅读先圈关键词，按踩分模板逐格作答！';
  }
  if (subject === 'english') {
    return '语法题先圈时间标志词与动词家族，不定代词形容词后置、主将从现三单别漏 s，词形填空先判词性！';
  }
  return '先看清图像纵轴与单位阶梯（1 m/s = 3.6 km/h、1 g/cm³ = 1000 kg/m³），防把响度音调、熔化融化写混！';
}

function isHubQuestionForSubject(q: DrillQuestion, subject: KnowledgeHubSubject): boolean {
  if (q.subject !== subject) return false;
  if (subject === 'english' && q.kind === 'english_type') return false;
  return true;
}

/**
 * Deterministic adaptive queue builder for chapter/section/KP sprints:
 * 1) Due FSRS review cards (highest wrongCount & earliest due first)
 * 2) Unseen questions (occlusion diagrams first, then L1 -> L2 -> L3)
 * 3) Seen-not-yet-due questions (earliest due first)
 */
function buildPracticeQueue(
  pool: DrillQuestion[],
  fsrsCards: Record<string, StoredCardRecord>,
  levelFilter: LevelFilter,
  now: Date,
  limit?: number
): DrillQuestion[] {
  const filtered =
    levelFilter === 'ALL'
      ? pool
      : pool.filter((q) => {
          if (q.level) return q.level === levelFilter;
          // Legacy fallback when level is absent: occlusion -> L2, fill/history_hunt -> L1, multi_mc -> L3, mc -> L2
          if (q.kind === 'occlusion') return levelFilter === 'L2';
          if (q.kind === 'fill' || q.kind === 'history_hunt' || q.kind === 'poetry_self_check') {
            return levelFilter === 'L1';
          }
          if (q.kind === 'multi_mc') return levelFilter === 'L3';
          return levelFilter === 'L2';
        });

  if (filtered.length === 0) return [];

  const nowMs = now.getTime();
  const due: DrillQuestion[] = [];
  const unseen: DrillQuestion[] = [];
  const seenLater: DrillQuestion[] = [];

  for (const q of filtered) {
    const rec = fsrsCards[q.id];
    if (!rec) {
      unseen.push(q);
    } else if (ensureCardDates(rec.card, now).due.getTime() <= nowMs) {
      due.push(q);
    } else {
      seenLater.push(q);
    }
  }

  due.sort((a, b) => {
    const ra = fsrsCards[a.id]!;
    const rb = fsrsCards[b.id]!;
    if (rb.wrongCount !== ra.wrongCount) return rb.wrongCount - ra.wrongCount;
    return ensureCardDates(ra.card, now).due.getTime() - ensureCardDates(rb.card, now).due.getTime();
  });

  unseen.sort((a, b) => {
    const aOcc = a.kind === 'occlusion' ? 0 : 1;
    const bOcc = b.kind === 'occlusion' ? 0 : 1;
    if (aOcc !== bOcc) return aOcc - bOcc;
    const aLvl = a.level ? LEVEL_ORDER[a.level] : 2;
    const bLvl = b.level ? LEVEL_ORDER[b.level] : 2;
    return aLvl - bLvl;
  });

  seenLater.sort((a, b) => {
    const ta = ensureCardDates(fsrsCards[a.id]!.card, now).due.getTime();
    const tb = ensureCardDates(fsrsCards[b.id]!.card, now).due.getTime();
    return ta - tb;
  });

  const combined = [...due, ...unseen, ...seenLater];
  return typeof limit === 'number' && limit > 0 ? combined.slice(0, limit) : combined;
}

function dedupeQuestions(list: DrillQuestion[]): DrillQuestion[] {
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

function matchesSearch(kp: ExtendedKnowledgePoint, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  if (
    kp.id.toLowerCase().includes(q) ||
    kp.title.toLowerCase().includes(q) ||
    kp.chapter.toLowerCase().includes(q) ||
    kp.section.toLowerCase().includes(q) ||
    kp.unit.toLowerCase().includes(q) ||
    kp.intuition.toLowerCase().includes(q) ||
    kp.mnemonic.toLowerCase().includes(q)
  ) {
    return true;
  }
  if (kp.openBookCoord && kp.openBookCoord.toLowerCase().includes(q)) return true;
  if (kp.formulaCard && kp.formulaCard.toLowerCase().includes(q)) return true;
  if (kp.corePoints.some((p) => p.toLowerCase().includes(q))) return true;
  if (kp.examTags?.some((t) => t.toLowerCase().includes(q))) return true;
  if (
    kp.redGreenPairs.some(
      (rg) =>
        rg.wrong.toLowerCase().includes(q) ||
        rg.right.toLowerCase().includes(q) ||
        rg.why.toLowerCase().includes(q)
    )
  ) {
    return true;
  }
  if (
    kp.typoRedlines?.some(
      (tr) =>
        tr.correct.toLowerCase().includes(q) ||
        tr.wrongExample.toLowerCase().includes(q) ||
        tr.tip.toLowerCase().includes(q)
    )
  ) {
    return true;
  }
  if (
    kp.workedExample &&
    (kp.workedExample.scenario.toLowerCase().includes(q) ||
      kp.workedExample.takeaway.toLowerCase().includes(q) ||
      kp.workedExample.steps.some((step) => step.toLowerCase().includes(q)))
  ) {
    return true;
  }
  return false;
}

export const KnowledgeHub: React.FC<KnowledgeHubProps> = ({
  knowledgePoints,
  allQuestions,
  occlusionsByDiagram,
  svgByDiagram,
  fsrsCards,
  onStartPractice,
  initialSubject = 'bio',
  practiceNotice,
}) => {
  const [subject, setSubject] = useState<KnowledgeHubSubject>(initialSubject);
  const [tierFilter, setTierFilter] = useState<TierFilter>('ALL');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('ALL');
  const [searchText, setSearchText] = useState('');
  const [collapsedChapters, setCollapsedChapters] = useState<Record<string, boolean>>({});
  const [diagramOpenOverrides, setDiagramOpenOverrides] = useState<Record<string, boolean>>({});
  const [workedExampleOpenMap, setWorkedExampleOpenMap] = useState<Record<string, boolean>>({});
  const [physicsLabOpenMap, setPhysicsLabOpenMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSubject(initialSubject);
  }, [initialSubject]);

  const now = useMemo(() => new Date(), [fsrsCards]);

  // Merge passed KPs with Chinese (32 cards) & English (12 cards) by unique ID
  const mergedKnowledgePoints = useMemo<ExtendedKnowledgePoint[]>(() => {
    const seen = new Set<string>();
    const combined: ExtendedKnowledgePoint[] = [];
    const appendUnique = (list: ReadonlyArray<ExtendedKnowledgePoint>) => {
      for (const kp of list) {
        if (seen.has(kp.id)) continue;
        seen.add(kp.id);
        combined.push(kp);
      }
    };
    appendUnique(knowledgePoints);
    appendUnique(CHINESE8A_KNOWLEDGE_POINTS);
    appendUnique(ENGLISH8A_KNOWLEDGE_POINTS);
    return combined;
  }, [knowledgePoints]);

  // Merge passed questions with Chinese poetry/objectives & English grammar/reading bank by unique ID
  const mergedQuestions = useMemo<DrillQuestion[]>(() => {
    const seen = new Set<string>();
    const combined: DrillQuestion[] = [];
    const appendUnique = (list: ReadonlyArray<DrillQuestion>) => {
      for (const q of list) {
        if (seen.has(q.id)) continue;
        seen.add(q.id);
        combined.push(q);
      }
    };
    appendUnique(allQuestions);
    appendUnique(CHINESE8A_POETRY_CARDS);
    appendUnique(CHINESE8A_OBJECTIVES);
    appendUnique(ENGLISH8A_GRAMMAR_QUESTIONS);
    return combined;
  }, [allQuestions]);

  // Subject totals for top switcher
  const subjectStats = useMemo(() => {
    const calc = (subj: KnowledgeHubSubject) => {
      const kps = mergedKnowledgePoints.filter((k) => k.subject === subj);
      const qs = mergedQuestions.filter((q) => isHubQuestionForSubject(q, subj));
      const qsIdSet = new Set(qs.map((q) => q.id));
      const mastered = qs.filter((q) => isMasteredRecord(fsrsCards[q.id], now)).length;
      const dueIds = getDueQuestionIds(fsrsCards, now, subj).filter((id) => qsIdSet.has(id));
      return {
        kpCount: kps.length,
        qCount: qs.length,
        mastered,
        dueIds,
      };
    };
    return {
      bio: calc('bio'),
      geo: calc('geo'),
      history: calc('history'),
      physics: calc('physics'),
      chinese: calc('chinese'),
      english: calc('english'),
    };
  }, [mergedKnowledgePoints, mergedQuestions, fsrsCards, now]);

  const currentStats = subjectStats[subject];
  const currentSubjectMeta = KH_SUBJECTS.find((s) => s.key === subject) ?? KH_SUBJECTS[0]!;

  // Index questions by kpId, section, chapter for O(1) lookups
  const subjectQuestions = useMemo(
    () => mergedQuestions.filter((q) => isHubQuestionForSubject(q, subject)),
    [mergedQuestions, subject]
  );

  const questionsByKp = useMemo(() => {
    const map = new Map<string, DrillQuestion[]>();
    for (const q of subjectQuestions) {
      if (!q.kpId) continue;
      const arr = map.get(q.kpId) ?? [];
      arr.push(q);
      map.set(q.kpId, arr);
    }
    return map;
  }, [subjectQuestions]);

  // Build ordered Chapter -> Section -> KnowledgePoint tree
  const chapters = useMemo<ChapterGroup[]>(() => {
    const trimmedQuery = searchText.trim();
    const filteredKps = mergedKnowledgePoints
      .filter((kp) => kp.subject === subject)
      .filter((kp) => (tierFilter === 'ALL' ? true : kp.tier === tierFilter))
      .filter((kp) => matchesSearch(kp, trimmedQuery))
      .sort((a, b) => a.order - b.order);

    const chapterMap = new Map<string, ChapterGroup>();

    for (const kp of filteredKps) {
      let chap = chapterMap.get(kp.chapter);
      if (!chap) {
        chap = {
          chapter: kp.chapter,
          unit: kp.unit,
          minOrder: kp.order,
          sections: [],
          questions: [],
        };
        chapterMap.set(kp.chapter, chap);
      }
      chap.minOrder = Math.min(chap.minOrder, kp.order);

      let sec = chap.sections.find((s) => s.section === kp.section);
      if (!sec) {
        sec = {
          section: kp.section,
          minOrder: kp.order,
          points: [],
          questions: [],
        };
        chap.sections.push(sec);
      }
      sec.minOrder = Math.min(sec.minOrder, kp.order);
      sec.points.push(kp);
    }

    const result = Array.from(chapterMap.values()).sort((a, b) => a.minOrder - b.minOrder);

    for (const chap of result) {
      chap.sections.sort((a, b) => a.minOrder - b.minOrder);
      const chapPool: DrillQuestion[] = [];

      for (const sec of chap.sections) {
        const kpIds = new Set(sec.points.map((p) => p.id));
        const secMatched = subjectQuestions.filter(
          (q) => q.section === sec.section || (q.kpId !== undefined && kpIds.has(q.kpId))
        );
        sec.questions = dedupeQuestions(secMatched);
        chapPool.push(...sec.questions);
      }

      const directChapQs = subjectQuestions.filter((q) => q.chapter === chap.chapter);
      chap.questions = dedupeQuestions([...chapPool, ...directChapQs]);
    }

    return result;
  }, [mergedKnowledgePoints, subject, tierFilter, searchText, subjectQuestions]);

  const isChapterOpen = (chapterKey: string, idx: number): boolean => {
    if (searchText.trim().length > 0) return true;
    const explicit = collapsedChapters[chapterKey];
    if (explicit !== undefined) return !explicit;
    return idx === 0;
  };

  const toggleChapter = (chapterKey: string, currentOpen: boolean) => {
    setCollapsedChapters((prev) => ({
      ...prev,
      [chapterKey]: currentOpen,
    }));
  };

  const setAllChaptersOpen = (open: boolean) => {
    const next: Record<string, boolean> = {};
    for (const c of chapters) {
      next[`${subject}::${c.chapter}`] = !open;
    }
    setCollapsedChapters(next);
  };

  const launchDrill = (title: string, pool: DrillQuestion[], limit?: number) => {
    const queue = buildPracticeQueue(pool, fsrsCards, levelFilter, now, limit);
    if (queue.length === 0) return;
    onStartPractice({
      title,
      paperTip: getPaperTip(subject),
      queue,
    });
  };

  const handleDueReview = () => {
    const dueSet = new Set(currentStats.dueIds);
    const duePool = subjectQuestions.filter((q) => dueSet.has(q.id));
    if (duePool.length === 0) return;
    const queue = buildPracticeQueue(duePool, fsrsCards, 'ALL', now, 15);
    onStartPractice({
      title: `${currentSubjectMeta.shortName} · 到期错题清零（${queue.length} 题）`,
      paperTip: getPaperTip(subject),
      queue,
    });
  };

  const masteryPct =
    currentStats.qCount > 0
      ? Math.round((currentStats.mastered / currentStats.qCount) * 100)
      : 0;

  const levelSuffix =
    levelFilter === 'ALL'
      ? ''
      : levelFilter === 'L1'
        ? '·L1'
        : levelFilter === 'L2'
          ? '·L2'
          : '·L3';

  return (
    <div data-testid="knowledge-hub">
      {practiceNotice && (
        <div className="feedback-banner ok" style={{ marginTop: 0, marginBottom: 14 }}>
          <CheckCircle2 size={18} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
          {practiceNotice}
        </div>
      )}

      {/* Hero + Subject Switcher + Mastery Overview */}
      <div className="card kh-hero">
        <div className="kh-hero-top">
          <div>
            <div className="kh-eyebrow">
              <BookOpen size={17} /> 2025/2026 新版人教八上 · 脱课本精讲 ＋ 标图预览 ＋ 分节阶梯专测
            </div>
            <h2 style={{ margin: '4px 0 4px' }}>六科核心知识点库</h2>
            <div style={{ fontSize: '0.86em', color: 'var(--ink-sub)' }}>
              覆盖八上生物、地理、历史（开卷目录锚点）、物理（新版 28 节公式阶梯与 6 大离线微实验室）、语文（32 卡文言/阅读/字词）与英语（12 卡核心语法语篇）；全部作答自动同步 FSRS 记忆曲线。
            </div>
          </div>

          <div className="kh-subject-tabs" role="tablist" aria-label="六科学科切换">
            {KH_SUBJECTS.map((item) => {
              const st = subjectStats[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={subject === item.key}
                  className={`btn ${subject === item.key ? 'btn-primary' : 'btn-ghost'}`}
                  data-testid={`kh-tab-${item.key}`}
                  onClick={() => setSubject(item.key)}
                >
                  {item.label}（{st.kpCount}点 · {st.qCount}题）
                </button>
              );
            })}
          </div>
        </div>

        <div className="kh-mastery-row">
          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86em', fontWeight: 700, marginBottom: 6 }}>
              <span>{currentSubjectMeta.label} FSRS 稳定掌握度</span>
              <span style={{ color: 'var(--emerald)' }}>
                {currentStats.mastered} / {currentStats.qCount} 题（{masteryPct}%）
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${masteryPct}%` }} />
            </div>
          </div>

          {currentStats.dueIds.length > 0 && (
            <button
              type="button"
              className="btn btn-amber"
              style={{ flexShrink: 0 }}
              onClick={handleDueReview}
            >
              <RotateCcw size={17} /> 清零本科到期复习（{currentStats.dueIds.length} 题）
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="card kh-toolbar">
        <div className="kh-search-wrap">
          <Search size={18} className="kh-search-icon" />
          <input
            type="text"
            className="text-input kh-search-input"
            value={searchText}
            placeholder="搜知识点、口诀、坐标、公式、文言或语法（如：晶状体、等高线、南京条约、凸透镜、三峡、不定代词）"
            onChange={(e) => setSearchText(e.target.value)}
            aria-label="搜索四科知识点"
          />
          {searchText && (
            <button
              type="button"
              className="btn btn-ghost kh-clear-btn"
              onClick={() => setSearchText('')}
              aria-label="清空搜索"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="kh-filter-row">
          <div className="kh-filter-group">
            <span className="kh-filter-label">考点分层：</span>
            {(
              [
                ['ALL', '全部考点'],
                ['must', '必拿保底'],
                ['stretch', '冲良拔高'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`btn kh-chip-btn ${tierFilter === key ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setTierFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="kh-filter-group">
            <span className="kh-filter-label">专测梯度：</span>
            {(
              [
                ['ALL', '全部梯度'],
                ['L1', 'L1 识记专名'],
                ['L2', 'L2 识图辨析'],
                ['L3', 'L3 情境综合'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`btn kh-chip-btn ${levelFilter === key ? 'btn-amber' : 'btn-ghost'}`}
                onClick={() => setLevelFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {chapters.length > 1 && (
            <div className="kh-filter-group" style={{ marginLeft: 'auto' }}>
              <button
                type="button"
                className="btn btn-ghost kh-chip-btn"
                onClick={() => setAllChaptersOpen(true)}
              >
                全部展开
              </button>
              <button
                type="button"
                className="btn btn-ghost kh-chip-btn"
                onClick={() => setAllChaptersOpen(false)}
              >
                全部折叠
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Empty State */}
      {chapters.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '32px 20px' }}>
          <p style={{ fontWeight: 700, marginTop: 0 }}>
            当前筛选条件下暂无匹配的知识点。
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setTierFilter('ALL');
              setLevelFilter('ALL');
              setSearchText('');
            }}
          >
            重置筛选条件
          </button>
        </div>
      ) : (
        chapters.map((chap, chapIdx) => {
          const chapterKey = `${subject}::${chap.chapter}`;
          const open = isChapterOpen(chapterKey, chapIdx);
          const chapMastered = chap.questions.filter((q) =>
            isMasteredRecord(fsrsCards[q.id], now)
          ).length;
          const chapTotal = chap.questions.length;
          const chapPct = chapTotal > 0 ? Math.round((chapMastered / chapTotal) * 100) : 0;
          const chapSprintQueue = buildPracticeQueue(
            chap.questions,
            fsrsCards,
            levelFilter,
            now,
            15
          );
          const chapKpCount = chap.sections.reduce((acc, s) => acc + s.points.length, 0);

          return (
            <section key={chapterKey} className="card kh-chapter-card">
              <div className="kh-chapter-header">
                <button
                  type="button"
                  className="kh-chapter-toggle"
                  onClick={() => toggleChapter(chapterKey, open)}
                  aria-expanded={open}
                >
                  {open ? <ChevronDown size={22} /> : <ChevronRight size={22} />}
                  <div style={{ textAlign: 'left', minWidth: 0 }}>
                    <div className="kh-chapter-unit">{chap.unit}</div>
                    <h3 className="kh-chapter-title">{chap.chapter}</h3>
                    <div className="kh-chapter-stats">
                      <span>{chap.sections.length} 节 · {chapKpCount} 个知识点</span>
                      <span>·</span>
                      <span style={{ color: 'var(--emerald)', fontWeight: 700 }}>
                        掌握 {chapMastered}/{chapTotal} 题（{chapPct}%）
                      </span>
                    </div>
                  </div>
                </button>

                <div className="kh-chapter-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={chapSprintQueue.length === 0}
                    onClick={() =>
                      launchDrill(
                        `${chap.chapter}${levelSuffix} 按章专测（${chapSprintQueue.length} 题）`,
                        chap.questions,
                        15
                      )
                    }
                  >
                    <Play size={16} />
                    按章专测{levelSuffix}（{chapSprintQueue.length}题）
                  </button>
                </div>
              </div>

              <div className="progress-track" style={{ height: 8, marginTop: 10 }}>
                <div className="progress-fill" style={{ width: `${chapPct}%` }} />
              </div>

              {open && (() => {
                const seenDiagramsInChapter = new Set<string>();
                return (
                <div className="kh-sections-wrap">
                  {chap.sections.map((sec) => {
                    const secMastered = sec.questions.filter((q) =>
                      isMasteredRecord(fsrsCards[q.id], now)
                    ).length;
                    const secTotal = sec.questions.length;
                    const secQueue = buildPracticeQueue(
                      sec.questions,
                      fsrsCards,
                      levelFilter,
                      now
                    );

                    return (
                      <div key={sec.section} className="kh-section-block">
                        <div className="kh-section-header">
                          <div style={{ minWidth: 0 }}>
                            <div className="kh-section-title">
                              <Layers size={17} color="#0f766e" />
                              <span>{sec.section}</span>
                            </div>
                            <div style={{ fontSize: '0.82em', color: 'var(--ink-sub)', marginTop: 2 }}>
                              本节 {sec.points.length} 个精讲点 · 已掌握 {secMastered} / {secTotal} 题
                            </div>
                          </div>

                          <button
                            type="button"
                            className="btn btn-amber"
                            disabled={secQueue.length === 0}
                            onClick={() =>
                              launchDrill(
                                `${sec.section}${levelSuffix} 按节专测（${secQueue.length} 题）`,
                                sec.questions
                              )
                            }
                          >
                            <Play size={16} />
                            按节专测{levelSuffix}（{secQueue.length}题）
                          </button>
                        </div>

                        <div className="kh-kp-list">
                          {sec.points.map((kp) => {
                            const directQs = questionsByKp.get(kp.id) ?? [];
                            const diagIdList: string[] = [];
                            if (kp.diagramId) diagIdList.push(kp.diagramId);
                            for (const q of directQs) {
                              if (q.kind === 'occlusion' && !diagIdList.includes(q.diagramId)) {
                                diagIdList.push(q.diagramId);
                              }
                            }
                            const diagItems = diagIdList
                              .map((diagramId) => {
                                const diagOcc = occlusionsByDiagram[diagramId];
                                const diagSvg = svgByDiagram[diagramId];
                                if (!diagOcc || !diagSvg) return null;
                                const isFirstOccurrence = !seenDiagramsInChapter.has(diagramId);
                                seenDiagramsInChapter.add(diagramId);
                                const overrideKey = `${kp.id}::${diagramId}`;
                                const showDiag =
                                  diagramOpenOverrides[overrideKey] !== undefined
                                    ? diagramOpenOverrides[overrideKey]!
                                    : isFirstOccurrence;
                                return { diagramId, diagOcc, diagSvg, overrideKey, showDiag };
                              })
                              .filter((item): item is NonNullable<typeof item> => item !== null);
                            const kpPool = dedupeQuestions(directQs);
                            const kpMastered = kpPool.filter((q) =>
                              isMasteredRecord(fsrsCards[q.id], now)
                            ).length;
                            const kpQueue = buildPracticeQueue(
                              kpPool,
                              fsrsCards,
                              levelFilter,
                              now
                            );
                            const isWorkedExampleOpen = Boolean(workedExampleOpenMap[kp.id]);
                            const physicsLabId: PhysicsLabId | null =
                              kp.subject === 'physics'
                                ? (getPhysicsLabIdForKp(kp.id, kp.chapter) ?? kp.labId ?? null)
                                : null;
                            const isPhysicsLabOpen = Boolean(physicsLabOpenMap[kp.id]);

                            return (
                              <article
                                key={kp.id}
                                className="kh-kp-card"
                                data-testid={`kp-card-${kp.id}`}
                              >
                                <div className="kh-kp-head">
                                  <div className="kh-kp-badges">
                                    <span className="badge badge-kp-id">{kp.id}</span>
                                    <span
                                      className={`badge ${kp.tier === 'must' ? 'badge-must' : 'badge-stretch'}`}
                                    >
                                      {kp.tier === 'must' ? '必拿保底' : '冲良拔高'}
                                    </span>
                                    {kp.examTags?.map((tag) => (
                                      <span key={tag} className="badge badge-section">
                                        {tag}
                                      </span>
                                    ))}
                                    <span className="badge badge-done">
                                      掌握 {kpMastered}/{kpPool.length}
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    className="btn btn-ghost"
                                    style={{ padding: '6px 14px', fontSize: '0.86em' }}
                                    disabled={kpQueue.length === 0}
                                    onClick={() =>
                                      launchDrill(
                                        `${kp.id} ${kp.title}${levelSuffix}（${kpQueue.length} 题）`,
                                        kpPool
                                      )
                                    }
                                  >
                                    <Play size={15} />
                                    只练本点（{kpQueue.length}题）
                                  </button>
                                </div>

                                <h4 className="kh-kp-title">{kp.title}</h4>

                                {/* History Open-Book Textbook Anchor */}
                                {kp.openBookCoord && (
                                  <div
                                    className="open-book-coord-card"
                                    data-testid={`kp-coord-${kp.id}`}
                                  >
                                    <div className="open-book-coord-head">
                                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                        <AppIcon name="open-book" size={16} /> 开卷速查坐标
                                      </span>
                                      <span className="open-book-coord-tip">记目录书签、不背整段课文</span>
                                    </div>
                                    <div className="open-book-coord-body">{kp.openBookCoord}</div>
                                  </div>
                                )}

                                {/* Physics Formula & Zero-Vertical Unit Ladder */}
                                {kp.formulaCard && (
                                  <div
                                    className="physics-formula-card"
                                    data-testid={`kp-formula-${kp.id}`}
                                  >
                                    <div className="physics-formula-head">
                                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                        <AppIcon name="ruler" size={16} /> 公式与零竖式单位阶梯
                                      </span>
                                    </div>
                                    <div className="physics-formula-body">{kp.formulaCard}</div>
                                  </div>
                                )}

                                {/* Plain-language intuition */}
                                <div className="kh-kp-intuition">
                                  <Lightbulb size={18} className="kh-inline-ico" />
                                  <div>
                                    <strong>白话破冰：</strong>
                                    {kp.intuition}
                                  </div>
                                </div>

                                {/* Core textbook-free takeaways */}
                                <ul className="kh-kp-points">
                                  {kp.corePoints.map((pt, idx) => (
                                    <li key={idx}>{pt}</li>
                                  ))}
                                </ul>

                                {/* High-density mnemonic */}
                                <div className="kh-kp-mnemonic">
                                  <Sparkles size={17} className="kh-inline-ico" />
                                  <div>
                                    <strong>秒记口诀：</strong>
                                    <span>{kp.mnemonic}</span>
                                  </div>
                                </div>

                                {/* Red / Green contrast table */}
                                {kp.redGreenPairs.length > 0 && (
                                  <div className="kh-rg-block">
                                    <div className="kh-sub-label">红绿灯易混辨析（先排雷，再记真规律）</div>
                                    <div className="kh-rg-list">
                                      {kp.redGreenPairs.map((pair, idx) => (
                                        <div key={idx} className="kh-rg-row">
                                          <div className="kh-rg-pair-grid">
                                            <div className="kh-rg-wrong">
                                              <span className="kh-rg-tag err">红灯误区</span>
                                              <span>{pair.wrong}</span>
                                            </div>
                                            <div className="kh-rg-right">
                                              <span className="kh-rg-tag ok">绿灯正解</span>
                                              <span>{pair.right}</span>
                                            </div>
                                          </div>
                                          <div className="kh-rg-why">因果点破：{pair.why}</div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Exam terminology spelling redlines */}
                                {kp.typoRedlines && kp.typoRedlines.length > 0 && (
                                  <div className="kh-typo-block">
                                    <div className="kh-sub-label" style={{ color: '#991b1b' }}>
                                      <AlertTriangle size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
                                      考试专名错别字 0 分红线
                                    </div>
                                    <div className="kh-typo-list">
                                      {kp.typoRedlines.map((tr, idx) => (
                                        <div key={idx} className="kh-typo-chip">
                                          <span className="kh-typo-ok">正：{tr.correct}</span>
                                          <span className="kh-typo-err">误：{tr.wrongExample}</span>
                                          <span className="kh-typo-tip">{tr.tip}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Zero-foundation 4-step worked example collapsible card */}
                                {kp.workedExample && kp.workedExample.steps.length > 0 && (
                                  <div
                                    className="kh-worked-example-wrap"
                                    data-testid={`kp-worked-example-${kp.id}`}
                                    style={{ marginTop: 12 }}
                                  >
                                    <button
                                      type="button"
                                      className="btn btn-ghost"
                                      data-testid={`btn-toggle-worked-example-${kp.id}`}
                                      aria-expanded={isWorkedExampleOpen}
                                      onClick={() =>
                                        setWorkedExampleOpenMap((prev) => ({
                                          ...prev,
                                          [kp.id]: !isWorkedExampleOpen,
                                        }))
                                      }
                                      style={{
                                        width: '100%',
                                        justifyContent: 'flex-start',
                                        textAlign: 'left',
                                        borderColor: '#ddd6fe',
                                        background: '#f5f3ff',
                                        color: '#4c1d95',
                                        fontWeight: 700,
                                      }}
                                    >
                                      {isWorkedExampleOpen ? (
                                        <ChevronDown size={18} />
                                      ) : (
                                        <ChevronRight size={18} />
                                      )}
                                      <ClipboardList size={16} />
                                      <span>
                                        {isWorkedExampleOpen ? '收起' : '展开'}零基础{' '}
                                        {kp.workedExample.steps.length} 步示范例题
                                      </span>
                                    </button>

                                    {isWorkedExampleOpen && (
                                      <div
                                        data-testid={`kp-worked-example-body-${kp.id}`}
                                        style={{
                                          marginTop: 8,
                                          padding: '12px 14px',
                                          borderRadius: 12,
                                          border: '1.5px solid #ddd6fe',
                                          background: '#faf8ff',
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: 10,
                                        }}
                                      >
                                        <div
                                          style={{
                                            fontSize: '0.92em',
                                            color: '#1e1b4b',
                                            fontWeight: 700,
                                            lineHeight: 1.55,
                                          }}
                                        >
                                          <span
                                            style={{
                                              display: 'inline-block',
                                              marginRight: 8,
                                              padding: '1px 8px',
                                              borderRadius: 999,
                                              background: '#ede9fe',
                                              color: '#5b21b6',
                                              fontSize: '0.84em',
                                              fontWeight: 800,
                                            }}
                                          >
                                            示范原题
                                          </span>
                                          {kp.workedExample.scenario}
                                        </div>

                                        <ol
                                          style={{
                                            margin: 0,
                                            padding: 0,
                                            listStyle: 'none',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: 7,
                                          }}
                                        >
                                          {kp.workedExample.steps.map((stepText, stepIdx) => {
                                            const isFadeCheckpoint =
                                              stepIdx === kp.workedExample!.fadeStepIdx;
                                            return (
                                              <li
                                                key={stepIdx}
                                                style={{
                                                  display: 'flex',
                                                  alignItems: 'flex-start',
                                                  gap: 8,
                                                  padding: '8px 10px',
                                                  borderRadius: 10,
                                                  background: isFadeCheckpoint
                                                    ? '#fffbeb'
                                                    : '#ffffff',
                                                  border: `1px solid ${
                                                    isFadeCheckpoint ? '#fcd34d' : '#e9d5ff'
                                                  }`,
                                                  fontSize: '0.88em',
                                                  lineHeight: 1.55,
                                                  color: 'var(--ink-main)',
                                                }}
                                              >
                                                <span
                                                  style={{
                                                    flexShrink: 0,
                                                    minWidth: 22,
                                                    height: 22,
                                                    borderRadius: 999,
                                                    background: isFadeCheckpoint
                                                      ? '#d97706'
                                                      : '#6d28d9',
                                                    color: '#ffffff',
                                                    fontSize: '0.8em',
                                                    fontWeight: 800,
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    marginTop: 1,
                                                  }}
                                                >
                                                  {stepIdx + 1}
                                                </span>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                  {isFadeCheckpoint && (
                                                    <span
                                                      style={{
                                                        display: 'inline-block',
                                                        marginRight: 6,
                                                        padding: '1px 7px',
                                                        borderRadius: 999,
                                                        background: '#fef3c7',
                                                        color: '#92400e',
                                                        fontSize: '0.82em',
                                                        fontWeight: 800,
                                                      }}
                                                    >
                                                      关键先想一步
                                                    </span>
                                                  )}
                                                  <span>{stepText}</span>
                                                </div>
                                              </li>
                                            );
                                          })}
                                        </ol>

                                        <div
                                          style={{
                                            display: 'flex',
                                            alignItems: 'flex-start',
                                            gap: 7,
                                            padding: '8px 12px',
                                            borderRadius: 10,
                                            background: '#ecfdf5',
                                            border: '1px solid #a7f3d0',
                                            color: '#065f46',
                                            fontSize: '0.86em',
                                            fontWeight: 700,
                                          }}
                                        >
                                          <Sparkles size={15} className="kh-inline-ico" />
                                          <span>迁移要点：{kp.workedExample.takeaway}</span>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Built-in offline interactive Physics Micro-Lab (one-click expand) */}
                                {physicsLabId && (
                                  <div
                                    className="kh-physics-lab-wrap"
                                    data-testid={`kp-physics-lab-wrap-${kp.id}`}
                                    style={{ marginTop: 12 }}
                                  >
                                    <button
                                      type="button"
                                      className="btn btn-ghost"
                                      data-testid={`btn-toggle-physics-lab-${kp.id}`}
                                      aria-expanded={isPhysicsLabOpen}
                                      onClick={() =>
                                        setPhysicsLabOpenMap((prev) => ({
                                          ...prev,
                                          [kp.id]: !isPhysicsLabOpen,
                                        }))
                                      }
                                      style={{
                                        width: '100%',
                                        justifyContent: 'flex-start',
                                        textAlign: 'left',
                                        borderColor: '#93c5fd',
                                        background: '#eff6ff',
                                        color: '#1e40af',
                                        fontWeight: 700,
                                      }}
                                    >
                                      {isPhysicsLabOpen ? (
                                        <ChevronDown size={18} />
                                      ) : (
                                        <ChevronRight size={18} />
                                      )}
                                      <FlaskConical size={16} />
                                      <span>
                                        {isPhysicsLabOpen ? '收起' : '一键展开'}离线互动微实验：
                                        {PHYSICS_LAB_TITLES[physicsLabId]}
                                      </span>
                                    </button>

                                    {isPhysicsLabOpen && (
                                      <div style={{ marginTop: 10 }}>
                                        <PhysicsMicroLab labId={physicsLabId} />
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Linked interactive vector diagram previews (supports multi-diagram KPs) */}
                                {diagItems.map(({ diagOcc, diagSvg, overrideKey, showDiag }) => (
                                  <div key={overrideKey} className="kh-diagram-wrap">
                                    <button
                                      type="button"
                                      className="btn btn-ghost kh-diagram-toggle"
                                      onClick={() =>
                                        setDiagramOpenOverrides((prev) => ({
                                          ...prev,
                                          [overrideKey]: !showDiag,
                                        }))
                                      }
                                    >
                                      {showDiag ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                      <span>
                                        {showDiag ? '收起' : '展开'}交互矢量标准图解：{diagOcc.diagramTitle}
                                      </span>
                                    </button>
                                    {showDiag && (
                                      <DiagramPreview
                                        svgMarkup={diagSvg}
                                        occlusion={diagOcc}
                                        defaultRevealed={true}
                                        onStartDiagramDrill={() =>
                                          onStartPractice({
                                            title: `交互识图专测 · ${diagOcc.diagramTitle}`,
                                            paperTip: getPaperTip(subject),
                                            queue: [diagOcc],
                                          })
                                        }
                                      />
                                    )}
                                  </div>
                                ))}
                              </article>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                );
              })()}
            </section>
          );
        })
      )}
    </div>
  );
};
