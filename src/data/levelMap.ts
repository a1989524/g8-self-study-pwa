import { State } from 'ts-fsrs';
import { ensureCardDates, getDueQuestionIds } from '../core/fsrsEngine';
import { getLocalDateKey } from '../core/storage';
import type {
  AppStateV1,
  BioGeoSubject,
  DrillQuestion,
  KnowledgePoint,
  LevelNode,
  MilestoneChest,
  QuestSubjectTab,
  StationGroup,
  StudyBlockId,
  SubjectKey,
  SubjectMasterySummary,
} from '../core/types';
import { BIO8A_OBJECTIVES, BIO8A_OCCLUSIONS } from './bio8a';
import { BIO8A_KNOWLEDGE } from './bio8aKnowledge';
import { QUESTION_BY_ID } from './catalog';
import { CHINESE8A_OBJECTIVES, CHINESE8A_POETRY_CARDS } from './chinese8a';
import { ENGLISH_220_WORDS } from './english220';
import { GEO8A_OBJECTIVES, GEO8A_OCCLUSIONS } from './geo8a';
import { GEO8A_KNOWLEDGE } from './geo8aKnowledge';
import { HISTORY8A_HUNTS, PHYSICS8A_PHET_TASKS } from './histPhys8a';
import { MATH_PAPERS_META, MATH_V1_V10_OBJECTIVES } from './mathV1to10';

const BIO_STATION_ACCENTS = ['#0F766E', '#0D9488', '#059669', '#16A34A', '#047857'] as const;
const GEO_STATION_ACCENTS = ['#0284C7', '#0369A1', '#0EA5E9', '#2563EB', '#0891B2', '#0F766E'] as const;
const ENG_STATION_ACCENTS = ['#7C3AED', '#6D28D9', '#8B5CF6', '#9333EA', '#4F46E5'] as const;
const CHN_STATION_ACCENTS = ['#B45309', '#D97706', '#EA580C'] as const;
const MATH_STATION_ACCENTS = ['#1D4ED8', '#2563EB', '#3B82F6', '#4338CA', '#1E40AF'] as const;
const HP_STATION_ACCENTS = ['#0369A1', '#0284C7'] as const;

const CHEST_COINS = 15;
const BOSS_QUESTION_TARGET = 6;

const SUBJECT_TO_BLOCK: Record<QuestSubjectTab, StudyBlockId> = {
  bio: 'block1_biogeo',
  geo: 'block1_biogeo',
  chinese: 'block2_chinese',
  math: 'block3_math',
  english: 'block4_english',
  hist_phys: 'block5_rotate',
};

const TAB_TO_SUBJECT_KEYS: Record<QuestSubjectTab, SubjectKey[]> = {
  bio: ['bio'],
  geo: ['geo'],
  english: ['english'],
  chinese: ['chinese'],
  math: ['math'],
  hist_phys: ['history', 'physics'],
};

/** Map a QuestSubjectTab to its underlying StudyBlockId for DailyReceipt aggregation. */
export function getBlockIdForSubject(subject: QuestSubjectTab): StudyBlockId {
  return SUBJECT_TO_BLOCK[subject];
}

function questionDifficultyRank(q: DrillQuestion): number {
  if (q.kind === 'occlusion') return 2;
  if (q.level === 'L1') return 0;
  if (q.level === 'L2') return 1;
  if (q.level === 'L3') return 3;
  return 1;
}

function buildChestsForStation(
  subject: QuestSubjectTab,
  stationId: string,
  levels: LevelNode[]
): MilestoneChest[] {
  const chests: MilestoneChest[] = [];
  for (let i = 2; i < levels.length; i += 3) {
    const anchor = levels[i];
    if (!anchor) continue;
    const reqLevels = levels.slice(i - 2, i + 1).map((l) => l.id);
    const chestNo = chests.length + 1;
    chests.push({
      id: `${stationId}-chest-${chestNo}`,
      subject,
      stationId,
      afterLevelId: anchor.id,
      title: `阶段能量宝箱 · 第 ${chestNo} 箱`,
      coins: CHEST_COINS,
      requiredLevelIds: reqLevels,
    });
  }
  return chests;
}

/** Pick up to `targetCount` interleaved cross-level questions for a station Boss challenge. */
function pickInterleavedBossQuestions(
  levels: LevelNode[],
  targetCount: number = BOSS_QUESTION_TARGET,
  preferHigherLevel: boolean = false
): string[] {
  const buckets = levels.map((lvl) => {
    const ids = [...lvl.questionIds];
    if (preferHigherLevel) {
      ids.sort((a, b) => {
        const qa = QUESTION_BY_ID[a];
        const qb = QUESTION_BY_ID[b];
        const ra = qa ? questionDifficultyRank(qa) : 0;
        const rb = qb ? questionDifficultyRank(qb) : 0;
        return rb - ra;
      });
    }
    return ids;
  });

  const picked: string[] = [];
  const seen = new Set<string>();
  let round = 0;
  while (picked.length < targetCount) {
    let addedInRound = false;
    for (const bucket of buckets) {
      if (picked.length >= targetCount) break;
      const candidate = bucket[round];
      if (candidate && !seen.has(candidate)) {
        seen.add(candidate);
        picked.push(candidate);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }
  return picked;
}

function buildBioGeoStations(
  subject: BioGeoSubject,
  kps: KnowledgePoint[],
  questions: DrillQuestion[],
  accents: readonly string[]
): StationGroup[] {
  const sortedKps = [...kps].sort((a, b) => a.order - b.order);
  const questionsByKp = new Map<string, DrillQuestion[]>();
  for (const q of questions) {
    if (!q.kpId) continue;
    const arr = questionsByKp.get(q.kpId) ?? [];
    arr.push(q);
    questionsByKp.set(q.kpId, arr);
  }

  const chapterOrder: string[] = [];
  const chapterKps = new Map<string, KnowledgePoint[]>();
  for (const kp of sortedKps) {
    if (!chapterKps.has(kp.chapter)) {
      chapterOrder.push(kp.chapter);
      chapterKps.set(kp.chapter, []);
    }
    chapterKps.get(kp.chapter)!.push(kp);
  }

  return chapterOrder.map((chapter, idx) => {
    const stationOrder = idx + 1;
    const stationId = `${subject}-st-${stationOrder}`;
    const list = chapterKps.get(chapter) ?? [];
    const accent = accents[idx % accents.length] ?? '#0F766E';

    const levels: LevelNode[] = list.map((kp, i) => {
      const rawQs = questionsByKp.get(kp.id) ?? [];
      const sortedQs = [...rawQs].sort(
        (a, b) => questionDifficultyRank(a) - questionDifficultyRank(b)
      );
      const diagSet = new Set<string>();
      if (kp.diagramId) diagSet.add(kp.diagramId);
      for (const q of sortedQs) {
        if (q.kind === 'occlusion') {
          diagSet.add(q.diagramId);
        }
      }
      const diagramIds = Array.from(diagSet);
      const qCount = sortedQs.length;
      const estMinutes = Math.max(
        4,
        Math.min(8, Math.round(qCount * 0.75 + (diagramIds.length > 0 ? 1.5 : 1)))
      );

      return {
        id: `${subject}-${kp.id.toLowerCase()}`,
        subject,
        stationId,
        stationTitle: chapter,
        indexInStation: i + 1,
        globalIndex: 0,
        title: kp.title,
        subtitle: `${kp.section} · ${qCount} 题${diagramIds.length > 0 ? ` · ${diagramIds.length} 张识图` : ''}`,
        estMinutes,
        kind: 'lesson',
        kpId: kp.id,
        diagramIds: diagramIds.length > 0 ? diagramIds : undefined,
        questionIds: sortedQs.map((q) => q.id),
        unitIndex: stationOrder,
      };
    });

    const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, true);
    const bossDiagSet = new Set<string>();
    for (const qId of bossQIds) {
      const q = QUESTION_BY_ID[qId];
      if (q && q.kind === 'occlusion') {
        bossDiagSet.add(q.diagramId);
      }
    }

    const bossLevel: LevelNode = {
      id: `${stationId}-boss`,
      subject,
      stationId,
      stationTitle: chapter,
      indexInStation: levels.length + 1,
      globalIndex: 0,
      title: `${chapter} · 守关 Boss`,
      subtitle: `跨节交错综合挑战 · ${bossQIds.length} 题`,
      estMinutes: 6,
      kind: 'boss',
      diagramIds: bossDiagSet.size > 0 ? Array.from(bossDiagSet) : undefined,
      questionIds: bossQIds,
      unitIndex: stationOrder,
    };

    const totalQs = levels.reduce((sum, l) => sum + l.questionIds.length, 0);
    return {
      id: stationId,
      subject,
      order: stationOrder,
      title: `第 ${stationOrder} 站 · ${chapter}`,
      subtitle: `${levels.length} 个微关 · 共 ${totalQs} 题`,
      accent,
      levels,
      chests: buildChestsForStation(subject, stationId, levels),
      bossLevel,
    };
  });
}

function buildEnglishStations(): StationGroup[] {
  const weekOrder: string[] = [];
  const wordsByWeek = new Map<string, typeof ENGLISH_220_WORDS>();
  for (const w of ENGLISH_220_WORDS) {
    if (!wordsByWeek.has(w.weekLabel)) {
      weekOrder.push(w.weekLabel);
      wordsByWeek.set(w.weekLabel, []);
    }
    wordsByWeek.get(w.weekLabel)!.push(w);
  }

  return weekOrder.map((weekLabel, wIdx) => {
    const stationOrder = wIdx + 1;
    const stationId = `eng-st-${stationOrder}`;
    const words = wordsByWeek.get(weekLabel) ?? [];
    const accent = ENG_STATION_ACCENTS[wIdx % ENG_STATION_ACCENTS.length] ?? '#7C3AED';
    const levels: LevelNode[] = [];

    if (weekLabel === '不规则动词') {
      // 25 irregular verbs -> 5 levels of 5 words each
      for (let i = 0; i < words.length; i += 5) {
        const chunk = words.slice(i, i + 5);
        const groupNo = Math.floor(i / 5) + 1;
        const preview = chunk
          .slice(0, 3)
          .map((w) => w.word)
          .join(' / ');
        levels.push({
          id: `eng-irr-${String(groupNo).padStart(2, '0')}`,
          subject: 'english',
          stationId,
          stationTitle: weekLabel,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: `不规则动词 · 第 ${groupNo} 组`,
          subtitle: `${chunk.length} 词（${preview}…）`,
          estMinutes: 6,
          kind: 'lesson',
          questionIds: chunk.map((w) => w.id),
          unitIndex: stationOrder,
        });
      }
    } else {
      // Group by day chapter (W1D1..W4D5, 11 words each) and split 5 + 6 -> 10 levels/week
      const dayOrder: string[] = [];
      const wordsByDay = new Map<string, typeof ENGLISH_220_WORDS>();
      for (const w of words) {
        if (!wordsByDay.has(w.chapter)) {
          dayOrder.push(w.chapter);
          wordsByDay.set(w.chapter, []);
        }
        wordsByDay.get(w.chapter)!.push(w);
      }

      for (let dIdx = 0; dIdx < dayOrder.length; dIdx++) {
        const dayChap = dayOrder[dIdx]!;
        const dayWords = wordsByDay.get(dayChap) ?? [];
        const dayCode = `w${stationOrder}d${dIdx + 1}`;
        const splitAt = Math.floor(dayWords.length / 2); // 11 -> 5 and 6
        const parts = [
          { suffix: 'a', label: '上', slice: dayWords.slice(0, splitAt) },
          { suffix: 'b', label: '下', slice: dayWords.slice(splitAt) },
        ];
        for (const part of parts) {
          if (part.slice.length === 0) continue;
          const preview = part.slice
            .slice(0, 3)
            .map((w) => w.word)
            .join(' / ');
          levels.push({
            id: `eng-${dayCode}-${part.suffix}`,
            subject: 'english',
            stationId,
            stationTitle: weekLabel,
            indexInStation: levels.length + 1,
            globalIndex: 0,
            title: `${weekLabel} Day ${dIdx + 1}（${part.label}）`,
            subtitle: `${part.slice.length} 词（${preview}…）`,
            estMinutes: 6,
            kind: 'lesson',
            questionIds: part.slice.map((w) => w.id),
            unitIndex: stationOrder,
          });
        }
      }
    }

    const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, false);
    const bossLevel: LevelNode = {
      id: `${stationId}-boss`,
      subject: 'english',
      stationId,
      stationTitle: weekLabel,
      indexInStation: levels.length + 1,
      globalIndex: 0,
      title: `${weekLabel} · 词汇混测 Boss`,
      subtitle: `听音拼写终极复检 · ${bossQIds.length} 词`,
      estMinutes: 6,
      kind: 'boss',
      questionIds: bossQIds,
      unitIndex: stationOrder,
    };

    const stationTitle =
      weekLabel === '不规则动词'
        ? `第 ${stationOrder} 站 · 八上高频不规则动词`
        : `第 ${stationOrder} 站 · ${weekLabel} 核心高频词`;

    return {
      id: stationId,
      subject: 'english',
      order: stationOrder,
      title: stationTitle,
      subtitle: `${levels.length} 个微关 · 共 ${words.length} 词`,
      accent,
      levels,
      chests: buildChestsForStation('english', stationId, levels),
      bossLevel,
    };
  });
}

function buildChineseStations(): StationGroup[] {
  // Station 1: Unit 3 poems & prose (YW-POEM-01..10)
  const unit3Poems = CHINESE8A_POETRY_CARDS.slice(0, 10);
  // Station 2: Unit 6 poems, ci & Mencius (YW-POEM-11..16)
  const unit6Poems = CHINESE8A_POETRY_CARDS.slice(10);

  const st1Id = 'ch-st-1';
  const st1Title = '第 1 站 · 第三单元 唐诗与文言名句';
  const st1Levels: LevelNode[] = unit3Poems.map((p, idx) => ({
    id: `ch-poem-${String(idx + 1).padStart(2, '0')}`,
    subject: 'chinese',
    stationId: st1Id,
    stationTitle: '第三单元 · 唐诗与文言名句',
    indexInStation: idx + 1,
    globalIndex: 0,
    title: `《${p.workTitle}》· ${p.tag.replace(/^《[^》]+》/, '').trim() || '默写'}`,
    subtitle: `${p.author} · 易错偏旁 ${p.radicalAlerts.length} 处`,
    estMinutes: 5,
    kind: 'lesson',
    questionIds: [p.id],
    unitIndex: 1,
  }));
  const st1BossQIds = pickInterleavedBossQuestions(
    [st1Levels[0]!, st1Levels[2]!, st1Levels[3]!, st1Levels[5]!, st1Levels[7]!, st1Levels[9]!],
    6,
    false
  );
  const st1Boss: LevelNode = {
    id: `${st1Id}-boss`,
    subject: 'chinese',
    stationId: st1Id,
    stationTitle: '第三单元 · 唐诗与文言名句',
    indexInStation: st1Levels.length + 1,
    globalIndex: 0,
    title: '第三单元古诗文 · 守关 Boss',
    subtitle: `高危易错名句抽测 · ${st1BossQIds.length} 句`,
    estMinutes: 6,
    kind: 'boss',
    questionIds: st1BossQIds,
    unitIndex: 1,
  };

  const st2Id = 'ch-st-2';
  const st2Title = '第 2 站 · 第六单元 古诗词与孟子';
  const st2Levels: LevelNode[] = unit6Poems.map((p, idx) => ({
    id: `ch-poem-${String(idx + 11).padStart(2, '0')}`,
    subject: 'chinese',
    stationId: st2Id,
    stationTitle: '第六单元 · 古诗词与孟子',
    indexInStation: idx + 1,
    globalIndex: 0,
    title: `《${p.workTitle}》· ${p.tag.replace(/^《[^》]+》/, '').trim() || '默写'}`,
    subtitle: `${p.author} · 易错偏旁 ${p.radicalAlerts.length} 处`,
    estMinutes: 5,
    kind: 'lesson',
    questionIds: [p.id],
    unitIndex: 2,
  }));
  const st2BossQIds = st2Levels.map((l) => l.questionIds[0]!);
  const st2Boss: LevelNode = {
    id: `${st2Id}-boss`,
    subject: 'chinese',
    stationId: st2Id,
    stationTitle: '第六单元 · 古诗词与孟子',
    indexInStation: st2Levels.length + 1,
    globalIndex: 0,
    title: '第六单元古诗文 · 守关 Boss',
    subtitle: `全篇名句通关抽测 · ${st2BossQIds.length} 句`,
    estMinutes: 6,
    kind: 'boss',
    questionIds: st2BossQIds,
    unitIndex: 2,
  };

  const st3Id = 'ch-st-3';
  const st3Title = '第 3 站 · 字形实词与《红星照耀中国》';
  const objMeta = [
    { title: '偏旁辨形与多音字排雷', subtitle: '《黄鹤楼》《三峡》《野望》高频字形 · 5 题' },
    { title: '标点规则与第三单元实词', subtitle: '选择问句 + 盖/但/奔/阙/轩邈 · 5 题' },
    { title: '第六单元实词与《红星》人物（上）', subtitle: '《愚公》《孟子》+ 斯诺/贺龙/周恩来 · 5 题' },
    { title: '《红星》人物（下）与文学常识', subtitle: '彭德怀/毛泽东/红小鬼 + 结尾段公式 · 5 题' },
  ] as const;
  const st3Levels: LevelNode[] = objMeta.map((meta, idx) => {
    const chunk = CHINESE8A_OBJECTIVES.slice(idx * 5, idx * 5 + 5);
    return {
      id: `ch-obj-${String(idx + 1).padStart(2, '0')}`,
      subject: 'chinese',
      stationId: st3Id,
      stationTitle: '字形实词与《红星照耀中国》',
      indexInStation: idx + 1,
      globalIndex: 0,
      title: meta.title,
      subtitle: meta.subtitle,
      estMinutes: 5,
      kind: 'lesson',
      questionIds: chunk.map((q) => q.id),
      unitIndex: 3,
    };
  });
  const st3BossQIds = pickInterleavedBossQuestions(st3Levels, BOSS_QUESTION_TARGET, false);
  const st3Boss: LevelNode = {
    id: `${st3Id}-boss`,
    subject: 'chinese',
    stationId: st3Id,
    stationTitle: '字形实词与《红星照耀中国》',
    indexInStation: st3Levels.length + 1,
    globalIndex: 0,
    title: '语文客观防坑 · 守关 Boss',
    subtitle: `字形 + 文言实词 + 名著混测 · ${st3BossQIds.length} 题`,
    estMinutes: 6,
    kind: 'boss',
    questionIds: st3BossQIds,
    unitIndex: 3,
  };

  return [
    {
      id: st1Id,
      subject: 'chinese',
      order: 1,
      title: st1Title,
      subtitle: `${st1Levels.length} 首名篇手写自查`,
      accent: CHN_STATION_ACCENTS[0],
      levels: st1Levels,
      chests: buildChestsForStation('chinese', st1Id, st1Levels),
      bossLevel: st1Boss,
    },
    {
      id: st2Id,
      subject: 'chinese',
      order: 2,
      title: st2Title,
      subtitle: `${st2Levels.length} 首名篇手写自查`,
      accent: CHN_STATION_ACCENTS[1],
      levels: st2Levels,
      chests: buildChestsForStation('chinese', st2Id, st2Levels),
      bossLevel: st2Boss,
    },
    {
      id: st3Id,
      subject: 'chinese',
      order: 3,
      title: st3Title,
      subtitle: `${st3Levels.length} 个微关 · 共 ${CHINESE8A_OBJECTIVES.length} 题`,
      accent: CHN_STATION_ACCENTS[2],
      levels: st3Levels,
      chests: buildChestsForStation('chinese', st3Id, st3Levels),
      bossLevel: st3Boss,
    },
  ];
}

function buildMathStations(): StationGroup[] {
  const stationNames = [
    { title: 'V01–V02 · 排雷扫盲保底（上）', subtitle: '第一阶保底双卷 · 6 个微关（34 题）' },
    { title: 'V03–V04 · 排雷收官 & 仿真入门', subtitle: '基础过渡到南开仿真 · 6 个微关（34 题）' },
    { title: 'V05–V06 · 南开 1:1 仿真（中）', subtitle: '第二阶标准仿真双卷 · 6 个微关（34 题）' },
    { title: 'V07–V08 · 仿真收官 & 押题开启', subtitle: '高阶仿真转冲刺 · 6 个微关（34 题）' },
    { title: 'V09–V10 · 考前全真押题冲刺', subtitle: '第三阶终极压轴双卷 · 6 个微关（34 题）' },
  ] as const;

  const stations: StationGroup[] = [];
  for (let sIdx = 0; sIdx < 5; sIdx++) {
    const stationOrder = sIdx + 1;
    const stationId = `math-st-${stationOrder}`;
    const papers = MATH_PAPERS_META.slice(sIdx * 2, sIdx * 2 + 2);
    const metaInfo = stationNames[sIdx]!;
    const accent = MATH_STATION_ACCENTS[sIdx % MATH_STATION_ACCENTS.length] ?? '#1D4ED8';
    const levels: LevelNode[] = [];

    for (const paper of papers) {
      const paperQs = MATH_V1_V10_OBJECTIVES.filter((q) => q.paperCode === paper.code).sort(
        (a, b) => (a.qNo ?? 0) - (b.qNo ?? 0)
      );
      const partDefs: Array<{
        part: 1 | 2 | 3;
        label: string;
        rangeLabel: string;
        qs: typeof paperQs;
        estMinutes: number;
      }> = [
        {
          part: 1,
          label: '基础选',
          rangeLabel: 'Q1–Q6',
          qs: paperQs.filter((q) => (q.qNo ?? 0) >= 1 && (q.qNo ?? 0) <= 6),
          estMinutes: 8,
        },
        {
          part: 2,
          label: '进阶选',
          rangeLabel: 'Q7–Q12',
          qs: paperQs.filter((q) => (q.qNo ?? 0) >= 7 && (q.qNo ?? 0) <= 12),
          estMinutes: 8,
        },
        {
          part: 3,
          label: '填空冲刺',
          rangeLabel: 'Q13–Q17',
          qs: paperQs.filter((q) => (q.qNo ?? 0) >= 13 && (q.qNo ?? 0) <= 17),
          estMinutes: 9,
        },
      ];

      for (const pDef of partDefs) {
        levels.push({
          id: `math-${paper.code.toLowerCase()}-p${pDef.part}`,
          subject: 'math',
          stationId,
          stationTitle: metaInfo.title,
          indexInStation: levels.length + 1,
          globalIndex: 0,
          title: `${paper.code} · ${pDef.label}（${pDef.rangeLabel}）`,
          subtitle: `${paper.title} · ${pDef.qs.length} 题（草稿纸演算）`,
          estMinutes: pDef.estMinutes,
          kind: 'lesson',
          questionIds: pDef.qs.map((q) => q.id),
          mathPaperCode: paper.code,
          mathPart: pDef.part,
          unitIndex: stationOrder,
        });
      }
    }

    const bossQIds = pickInterleavedBossQuestions(levels, BOSS_QUESTION_TARGET, false);
    const bossLevel: LevelNode = {
      id: `${stationId}-boss`,
      subject: 'math',
      stationId,
      stationTitle: metaInfo.title,
      indexInStation: levels.length + 1,
      globalIndex: 0,
      title: `${metaInfo.title.split('·')[0]?.trim() ?? '双卷'} · 守关 Boss`,
      subtitle: `双卷抽题小测 · ${bossQIds.length} 题`,
      estMinutes: 8,
      kind: 'boss',
      questionIds: bossQIds,
      mathPaperCode: papers[1]?.code ?? papers[0]?.code,
      unitIndex: stationOrder,
    };

    stations.push({
      id: stationId,
      subject: 'math',
      order: stationOrder,
      title: `第 ${stationOrder} 站 · ${metaInfo.title}`,
      subtitle: metaInfo.subtitle,
      accent,
      levels,
      chests: buildChestsForStation('math', stationId, levels),
      bossLevel,
    });
  }
  return stations;
}

function buildHistPhysStations(): StationGroup[] {
  const histStationId = 'hp-st-1';
  const histTitles = [
    { title: '两次鸦片战争与天津开埠', subtitle: '第一单元 · 第 1–2 课开卷寻宝（2 题）' },
    { title: '洋务运动与甲午中日战争', subtitle: '第二单元上 · 第 4–5 课开卷寻宝（2 题）' },
    { title: '戊戌变法与《辛丑条约》', subtitle: '第二单元下 · 第 6–7 课开卷寻宝（2 题）' },
    { title: '辛亥革命与新文化运动', subtitle: '第三/四单元 · 第 8–12 课开卷寻宝（2 题）' },
    { title: '五四运动与红军长征转折', subtitle: '第四/五单元 · 第 13–17 课开卷寻宝（2 题）' },
    { title: '抗日战争与人民解放战争', subtitle: '第六/七单元 · 第 18–24 课开卷寻宝（2 题）' },
  ] as const;

  const histLevels: LevelNode[] = histTitles.map((meta, idx) => {
    const chunk = HISTORY8A_HUNTS.slice(idx * 2, idx * 2 + 2);
    return {
      id: `hp-hist-${String(idx + 1).padStart(2, '0')}`,
      subject: 'hist_phys',
      stationId: histStationId,
      stationTitle: '八上历史 · 时间轴开卷寻宝',
      indexInStation: idx + 1,
      globalIndex: 0,
      title: meta.title,
      subtitle: meta.subtitle,
      estMinutes: 6,
      kind: 'lesson',
      questionIds: chunk.map((q) => q.id),
      unitIndex: idx + 1,
    };
  });

  const histBossQIds = pickInterleavedBossQuestions(histLevels, BOSS_QUESTION_TARGET, false);
  const histBoss: LevelNode = {
    id: `${histStationId}-boss`,
    subject: 'hist_phys',
    stationId: histStationId,
    stationTitle: '八上历史 · 时间轴开卷寻宝',
    indexInStation: histLevels.length + 1,
    globalIndex: 0,
    title: '八上近代史 · 时间轴守关 Boss',
    subtitle: `全册 6 时期翻书定位挑战 · ${histBossQIds.length} 题`,
    estMinutes: 7,
    kind: 'boss',
    questionIds: histBossQIds,
    unitIndex: 1,
  };

  const physStationId = 'hp-st-2';
  const physLevels: LevelNode[] = PHYSICS8A_PHET_TASKS.map((task, idx) => ({
    id: `hp-phys-${String(idx + 1).padStart(2, '0')}`,
    subject: 'hist_phys',
    stationId: physStationId,
    stationTitle: '八上物理 · PhET 动手实验室',
    indexInStation: idx + 1,
    globalIndex: 0,
    title: task.title,
    subtitle: `${task.chapter} · ${task.questions.length} 条观察记录`,
    estMinutes: 7,
    kind: 'lesson',
    questionIds: [],
    physicsTaskId: task.id,
    unitIndex: idx + 1,
  }));

  return [
    {
      id: histStationId,
      subject: 'hist_phys',
      order: 1,
      title: '第 1 站 · 八上历史 时间轴寻宝',
      subtitle: `${histLevels.length} 个微关 · 共 ${HISTORY8A_HUNTS.length} 题`,
      accent: HP_STATION_ACCENTS[0],
      levels: histLevels,
      chests: buildChestsForStation('hist_phys', histStationId, histLevels),
      bossLevel: histBoss,
    },
    {
      id: physStationId,
      subject: 'hist_phys',
      order: 2,
      title: '第 2 站 · 八上物理 PhET 动手实验',
      subtitle: `${physLevels.length} 个交互仿真观察实验`,
      accent: HP_STATION_ACCENTS[1],
      levels: physLevels,
      chests: buildChestsForStation('hist_phys', physStationId, physLevels),
    },
  ];
}

const RAW_STATIONS: StationGroup[] = [
  ...buildBioGeoStations('bio', BIO8A_KNOWLEDGE, [...BIO8A_OCCLUSIONS, ...BIO8A_OBJECTIVES], BIO_STATION_ACCENTS),
  ...buildBioGeoStations('geo', GEO8A_KNOWLEDGE, [...GEO8A_OCCLUSIONS, ...GEO8A_OBJECTIVES], GEO_STATION_ACCENTS),
  ...buildEnglishStations(),
  ...buildChineseStations(),
  ...buildMathStations(),
  ...buildHistPhysStations(),
];

// Assign deterministic 1-based globalIndex across all standard lesson levels (and boss nodes)
let runningGlobalIndex = 0;
const STANDARD_NODES: LevelNode[] = [];
const ALL_INDEXED_NODES: Record<string, LevelNode> = {};
const STATION_BY_ID: Record<string, StationGroup> = {};
const STANDARD_BY_SUBJECT: Record<QuestSubjectTab, LevelNode[]> = {
  bio: [],
  geo: [],
  english: [],
  chinese: [],
  math: [],
  hist_phys: [],
};

for (const station of RAW_STATIONS) {
  STATION_BY_ID[station.id] = station;
  for (const level of station.levels) {
    runningGlobalIndex += 1;
    level.globalIndex = runningGlobalIndex;
    STANDARD_NODES.push(level);
    ALL_INDEXED_NODES[level.id] = level;
    STANDARD_BY_SUBJECT[level.subject].push(level);
  }
  if (station.bossLevel) {
    station.bossLevel.globalIndex = runningGlobalIndex;
    ALL_INDEXED_NODES[station.bossLevel.id] = station.bossLevel;
  }
}

/** All stations across all 6 quest tabs in deterministic curriculum order. */
export const ALL_STATIONS: StationGroup[] = RAW_STATIONS;

/** All standard short levels across the 6 quest tabs (100% disjoint cover of ALL_QUESTIONS + 4 PhET tasks). */
export const ALL_LEVEL_NODES: LevelNode[] = STANDARD_NODES;

/** O(1) lookup for every LevelNode (both standard lesson levels and station Boss levels). */
export const LEVEL_BY_ID: Record<string, LevelNode> = ALL_INDEXED_NODES;

export function getStationsBySubject(subject: QuestSubjectTab): StationGroup[] {
  return ALL_STATIONS.filter((st) => st.subject === subject);
}

function isLevelCleared(levelId: string, state: AppStateV1): boolean {
  return (state.levelProgress?.[levelId]?.completedCount ?? 0) > 0;
}

/**
 * Determine whether a level (standard or Boss) is unlocked for the student:
 * - First standard level of every subject is always unlocked.
 * - Any already-cleared level remains unlocked.
 * - `settings.freeJumpUnlocked === true` unlocks everything immediately.
 * - Standard levels unlock once the immediately preceding standard level in the same subject is cleared.
 * - Station Boss levels unlock once all standard levels in that station are cleared (or freeJumpUnlocked).
 */
export function isLevelUnlocked(levelId: string, state: AppStateV1): boolean {
  const node = LEVEL_BY_ID[levelId];
  if (!node) return false;
  if (state.settings.freeJumpUnlocked) return true;
  if (isLevelCleared(levelId, state)) return true;

  if (node.kind === 'boss') {
    const station = STATION_BY_ID[node.stationId];
    if (!station) return false;
    return station.levels.every((lvl) => isLevelCleared(lvl.id, state));
  }

  const subjectLevels = STANDARD_BY_SUBJECT[node.subject];
  const idx = subjectLevels.findIndex((lvl) => lvl.id === levelId);
  if (idx <= 0) return true;
  const prevLevel = subjectLevels[idx - 1];
  return prevLevel ? isLevelCleared(prevLevel.id, state) : true;
}

/** Recommend the next best level in a subject: first uncleared lesson/boss, else lowest-star level for polish. */
export function getRecommendedNextLevel(state: AppStateV1, subject: QuestSubjectTab): LevelNode {
  const stations = getStationsBySubject(subject);
  for (const st of stations) {
    for (const lvl of st.levels) {
      if (!isLevelCleared(lvl.id, state)) {
        return lvl;
      }
    }
    if (st.bossLevel && !isLevelCleared(st.bossLevel.id, state)) {
      return st.bossLevel;
    }
  }

  // All levels cleared: suggest the standard level with lowest stars / accuracy for mastery polish
  const subjectLevels = STANDARD_BY_SUBJECT[subject];
  let bestCandidate = subjectLevels[0]!;
  let lowestScore = Number.POSITIVE_INFINITY;
  for (const lvl of subjectLevels) {
    const rec = state.levelProgress?.[lvl.id];
    const score = (rec?.stars ?? 0) * 1000 + (rec?.bestAccuracyPct ?? 0);
    if (score < lowestScore) {
      lowestScore = score;
      bestCandidate = lvl;
    }
  }
  return bestCandidate;
}

/**
 * Return up to 4 "revenge" review questions for a subject:
 * 1) Yesterday's first-try wrong questions in this subject
 * 2) Due FSRS cards in this subject (highest wrongCount & earliest due first)
 */
export function getRevengeQueue(
  state: AppStateV1,
  subject: QuestSubjectTab,
  now: Date = new Date()
): DrillQuestion[] {
  const subjectKeys = new Set<SubjectKey>(TAB_TO_SUBJECT_KEYS[subject]);
  const picked: DrillQuestion[] = [];
  const seen = new Set<string>();
  const MAX_ITEMS = 4;

  const pushIfMatch = (qId: string) => {
    if (picked.length >= MAX_ITEMS || seen.has(qId)) return;
    const q = QUESTION_BY_ID[qId];
    if (!q || !subjectKeys.has(q.subject)) return;
    seen.add(qId);
    picked.push(q);
  };

  // 1) Yesterday's first-try mistakes (skip if already reviewed & postponed beyond now)
  const nowMs = now.getTime();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);
  const yDaily = state.dailyRecords[yesterdayKey];
  if (yDaily) {
    for (const block of Object.values(yDaily.blockResults)) {
      if (!block) continue;
      for (const qId of block.firstTryWrongIds) {
        const rec = state.fsrsCards[qId];
        if (rec && ensureCardDates(rec.card, now).due.getTime() > nowMs) {
          continue;
        }
        pushIfMatch(qId);
      }
    }
  }

  // 2) Due FSRS cards (already sorted by highest wrongCount then earliest due)
  for (const sk of subjectKeys) {
    const dueIds = getDueQuestionIds(state.fsrsCards, now, sk);
    for (const qId of dueIds) {
      pushIfMatch(qId);
    }
  }

  return picked;
}

/**
 * Compute 4-tier Khan-style mastery summary for a subject tab's star ring:
 * - unseen: never practiced yet
 * - learning: FSRS interval < 2 days (e.g. missed / T+1 pending)
 * - familiar: first-pass correct (Review state, reps === 1, 2 <= scheduled_days < 7)
 * - mastered: confirmed across reviews (reps >= 2 with scheduled_days >= 2) or rated easy (scheduled_days >= 7)
 */
export function computeSubjectMastery(
  state: AppStateV1,
  subject: QuestSubjectTab
): SubjectMasterySummary {
  const subjectLevels = STANDARD_BY_SUBJECT[subject];
  let total = 0;
  let unseen = 0;
  let learning = 0;
  let familiar = 0;
  let mastered = 0;

  const seenQuestions = new Set<string>();
  for (const lvl of subjectLevels) {
    for (const qId of lvl.questionIds) {
      if (seenQuestions.has(qId)) continue;
      seenQuestions.add(qId);
      total += 1;

      const rec = state.fsrsCards[qId];
      if (!rec) {
        unseen += 1;
        continue;
      }
      const c = ensureCardDates(rec.card);
      if (c.state !== State.Review || c.scheduled_days < 2) {
        learning += 1;
      } else if (c.reps >= 2 || c.scheduled_days >= 7) {
        mastered += 1;
      } else {
        familiar += 1;
      }
    }

    if (lvl.physicsTaskId) {
      total += 1;
      const lp = state.levelProgress?.[lvl.id];
      if (!lp || lp.completedCount === 0) {
        unseen += 1;
      } else if (lp.completedCount >= 2 || lp.stars === 3) {
        mastered += 1;
      } else {
        familiar += 1;
      }
    }
  }

  const pct =
    total > 0
      ? Math.round(((mastered + familiar * 0.65 + learning * 0.25) / total) * 100)
      : 0;

  return { total, unseen, learning, familiar, mastered, pct };
}
