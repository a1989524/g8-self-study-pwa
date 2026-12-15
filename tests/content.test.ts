import { describe, expect, it } from 'vitest';
import {
  CABIN_CATALOG,
  LEGACY_CABIN_CATEGORY_MAP,
  SHOP_20_CATEGORIES,
  STARTER_CABIN_ITEM_IDS,
  type ExpandedCabinItemDef,
} from '../src/data/cabinCatalog';
import { DOLL_WARDROBE_CATALOG } from '../src/core/dollRig';
import { resolveWardrobeShopCategory } from '../src/data/dollCatalogExpanded';
import { FAIRYTALE_MAP_THEMES } from '../src/components/map/mapThemes';
import { ICON_PATHS, MASCOT_PATHS } from '../src/data/iconManifest';
import {
  ALL_EXTENDED_KNOWLEDGE_POINTS,
  ALL_KNOWLEDGE_POINTS,
  ALL_QUESTIONS,
  BIO8A_EXTRA_QUESTIONS,
  BIO8A_KNOWLEDGE,
  BLOCK_DEFINITIONS,
  CHINESE8A_DEEP_QUESTIONS,
  CHINESE8A_KNOWLEDGE_POINTS,
  ENGLISH8A_GRAMMAR_QUESTIONS,
  ENGLISH8A_KNOWLEDGE_POINTS,
  GEO8A_EXTRA_QUESTIONS,
  GEO8A_KNOWLEDGE,
  HISTORY8A_ALL_HUNTS,
  HISTORY8A_DEEP_QUESTIONS,
  HISTORY8A_EXTRA_QUESTIONS,
  HISTORY8A_KNOWLEDGE,
  HISTORY8A_OBJECTIVES,
  HISTORY8A_OCCLUSIONS,
  KNOWLEDGE_BY_ID,
  MATH8A_DEEP_QUESTIONS,
  MATH8A_KNOWLEDGE_POINTS,
  MATH8A_L1_CHAPTER_QUESTIONS,
  OCCLUSION_BY_DIAGRAM_ID,
  PHYSICS8A_DEEP_QUESTIONS,
  PHYSICS8A_KNOWLEDGE,
  PHYSICS8A_OBJECTIVES,
  PHYSICS8A_OCCLUSIONS,
  QUESTION_BY_ID,
  buildBlockQueue,
  buildSectionDrillQueue,
  getBioGeoChapters,
} from '../src/data/catalog';
import {
  HISTORY_OCCLUSION_SVGS,
  OCCLUSION_SVGS,
  PHYSICS_OCCLUSION_SVGS,
} from '../src/data/diagrams';
import { MATH_V1_V10_OBJECTIVES } from '../src/data/mathV1to10';
import { ENGLISH_220_WORDS } from '../src/data/english220';
import { BIO8A_OCCLUSIONS, BIO8A_OBJECTIVES } from '../src/data/bio8a';
import { GEO8A_OCCLUSIONS, GEO8A_OBJECTIVES } from '../src/data/geo8a';
import { CHINESE8A_POETRY_CARDS, CHINESE8A_OBJECTIVES } from '../src/data/chinese8a';
import { HISTORY8A_HUNTS, PHYSICS8A_PHET_TASKS } from '../src/data/histPhys8a';
import { HISTORY8A_EXTRA_HUNTS } from '../src/data/history8a';
import { ALL_LEVEL_NODES, ALL_STATIONS, LEVEL_BY_ID } from '../src/data/levelMap';
import {
  CHINESE_GUIDE_CARDS,
  MATH_FORMULA_TIPS,
  TWIN_CONTRAST_DECKS,
} from '../src/data/microLessonsExtra';
import { gradeFill, gradeOcclusionHotspot } from '../src/core/gradingEngine';
import { scheduleQuestionReview } from '../src/core/fsrsEngine';
import type { FillQuestion, StoredCardRecord } from '../src/core/types';

describe('全科脱敏题库与矢量图完整性契约', () => {
  it('所有题号全局唯一，覆盖生/地/史/物/语/英/数七学科 V3 全库 3,670 题且保留全部旧版核心 ID 顺序', () => {
    const ids = ALL_QUESTIONS.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ALL_QUESTIONS.length).toBe(3670);
    expect(BIO8A_OCCLUSIONS.length).toBe(15);
    expect(BIO8A_OBJECTIVES.length).toBe(185);
    expect(BIO8A_EXTRA_QUESTIONS.length).toBe(60);
    expect(BIO8A_OCCLUSIONS.length + BIO8A_OBJECTIVES.length + BIO8A_EXTRA_QUESTIONS.length).toBe(260);
    expect(BIO8A_KNOWLEDGE.length).toBe(30);
    expect(GEO8A_OCCLUSIONS.length).toBe(18);
    expect(GEO8A_OBJECTIVES.length).toBe(168);
    expect(GEO8A_EXTRA_QUESTIONS.length).toBe(60);
    expect(GEO8A_OCCLUSIONS.length + GEO8A_OBJECTIVES.length + GEO8A_EXTRA_QUESTIONS.length).toBe(246);
    expect(GEO8A_KNOWLEDGE.length).toBe(36);
    expect(HISTORY8A_KNOWLEDGE.length).toBe(44);
    expect(HISTORY8A_HUNTS.length).toBe(12);
    expect(HISTORY8A_EXTRA_HUNTS.length).toBe(11);
    expect(HISTORY8A_ALL_HUNTS.length).toBe(23);
    expect(HISTORY8A_OCCLUSIONS.length).toBe(7);
    expect(HISTORY8A_OBJECTIVES.length).toBe(92);
    expect(HISTORY8A_EXTRA_QUESTIONS.length).toBe(64);
    expect(HISTORY8A_DEEP_QUESTIONS.length).toBe(396);
    expect(
      HISTORY8A_ALL_HUNTS.length +
        HISTORY8A_OCCLUSIONS.length +
        HISTORY8A_OBJECTIVES.length +
        HISTORY8A_EXTRA_QUESTIONS.length +
        HISTORY8A_DEEP_QUESTIONS.length
    ).toBe(582);
    expect(PHYSICS8A_KNOWLEDGE.length).toBe(46);
    expect(PHYSICS8A_OCCLUSIONS.length).toBe(9);
    expect(PHYSICS8A_OBJECTIVES.length).toBe(255);
    expect(PHYSICS8A_DEEP_QUESTIONS.length).toBe(400);
    expect(PHYSICS8A_OCCLUSIONS.length + PHYSICS8A_OBJECTIVES.length + PHYSICS8A_DEEP_QUESTIONS.length).toBe(664);
    expect(ALL_KNOWLEDGE_POINTS.length).toBe(156);
    expect(CHINESE8A_KNOWLEDGE_POINTS.length).toBe(54);
    expect(ENGLISH8A_KNOWLEDGE_POINTS.length).toBe(12);
    expect(MATH8A_KNOWLEDGE_POINTS.length).toBe(45);
    expect(ALL_EXTENDED_KNOWLEDGE_POINTS.length).toBe(267);
    expect(CHINESE8A_POETRY_CARDS.length).toBe(39);
    expect(CHINESE8A_OBJECTIVES.length).toBe(237);
    expect(CHINESE8A_DEEP_QUESTIONS.length).toBe(432);
    expect(
      CHINESE8A_POETRY_CARDS.length + CHINESE8A_OBJECTIVES.length + CHINESE8A_DEEP_QUESTIONS.length
    ).toBe(708);
    expect(ENGLISH_220_WORDS.length).toBe(245);
    expect(ENGLISH8A_GRAMMAR_QUESTIONS.length).toBe(220);
    expect(ENGLISH_220_WORDS.length + ENGLISH8A_GRAMMAR_QUESTIONS.length).toBe(465);
    expect(MATH_V1_V10_OBJECTIVES.length).toBe(170);
    expect(MATH8A_L1_CHAPTER_QUESTIONS.length).toBe(170);
    expect(MATH8A_DEEP_QUESTIONS.length).toBe(405);
    expect(
      MATH_V1_V10_OBJECTIVES.length + MATH8A_L1_CHAPTER_QUESTIONS.length + MATH8A_DEEP_QUESTIONS.length
    ).toBe(745);

    const subjectTotals: Record<string, number> = {};
    for (const q of ALL_QUESTIONS) {
      subjectTotals[q.subject] = (subjectTotals[q.subject] ?? 0) + 1;
    }
    expect(subjectTotals).toEqual({
      bio: 260,
      geo: 246,
      history: 582,
      physics: 664,
      english: 465,
      chinese: 708,
      math: 745,
    });

    // Legacy ID prefix preservation for FSRS localStorage backward compatibility
    expect(BIO8A_OCCLUSIONS.slice(0, 11).map((q) => q.id)).toEqual([
      'BIO-OCC-EYE',
      'BIO-OCC-REFLEX',
      'BIO-OCC-JOINT',
      'BIO-OCC-CELL',
      'BIO-OCC-IMMUNE',
      'BIO-OCC-EAR',
      'BIO-OCC-BRAIN',
      'BIO-OCC-ENDOCRINE',
      'BIO-OCC-FIRSTAID',
      'BIO-OCC-FOODWEB',
      'BIO-OCC-CARBON',
    ]);
    expect(GEO8A_OCCLUSIONS.slice(0, 12).map((q) => q.id)).toEqual([
      'GEO-OCC-STEPS',
      'GEO-OCC-QINLING',
      'GEO-OCC-CONTOUR',
      'GEO-OCC-COMPASS',
      'GEO-OCC-JJT',
      'GEO-OCC-BORDER',
      'GEO-OCC-MOUNTAINS',
      'GEO-OCC-CLIMATE',
      'GEO-OCC-RIVERS',
      'GEO-OCC-WATER',
      'GEO-OCC-RAILWAYS',
      'GEO-OCC-HAZARDS',
    ]);
    for (let i = 1; i <= 132; i++) {
      expect(BIO8A_OBJECTIVES[i - 1]?.id).toBe(`BIO-${String(i).padStart(2, '0')}`);
    }
    for (let i = 1; i <= 120; i++) {
      expect(GEO8A_OBJECTIVES[i - 1]?.id).toBe(`GEO-${String(i).padStart(2, '0')}`);
    }
    for (let i = 1; i <= 12; i++) {
      expect(HISTORY8A_HUNTS[i - 1]?.id).toBe(`LS-HUNT-${String(i).padStart(2, '0')}`);
    }
    for (let i = 13; i <= 23; i++) {
      expect(HISTORY8A_EXTRA_HUNTS[i - 13]?.id).toBe(`LS-HUNT-${String(i).padStart(2, '0')}`);
    }
  });

  it('全 49 张矢量图（生 15 + 地 18 + 史 7 + 物 9）双向匹配、viewBox 统一、259 热区合法且图内文字零泄题', () => {
    const allOcclusions = [
      ...BIO8A_OCCLUSIONS,
      ...GEO8A_OCCLUSIONS,
      ...HISTORY8A_OCCLUSIONS,
      ...PHYSICS8A_OCCLUSIONS,
    ];
    const bioHotspotCount = BIO8A_OCCLUSIONS.reduce((sum, q) => sum + q.hotspots.length, 0);
    const geoHotspotCount = GEO8A_OCCLUSIONS.reduce((sum, q) => sum + q.hotspots.length, 0);
    const histHotspotCount = HISTORY8A_OCCLUSIONS.reduce((sum, q) => sum + q.hotspots.length, 0);
    const physHotspotCount = PHYSICS8A_OCCLUSIONS.reduce((sum, q) => sum + q.hotspots.length, 0);
    expect(allOcclusions.length).toBe(49);
    expect(bioHotspotCount).toBe(84);
    expect(geoHotspotCount).toBe(86);
    expect(histHotspotCount).toBe(39);
    expect(physHotspotCount).toBe(50);
    expect(bioHotspotCount + geoHotspotCount + histHotspotCount + physHotspotCount).toBe(259);

    expect(Object.keys(HISTORY_OCCLUSION_SVGS).length).toBe(7);
    expect(Object.keys(PHYSICS_OCCLUSION_SVGS).length).toBe(9);
    const svgKeys = Object.keys(OCCLUSION_SVGS).sort();
    const occByDiagramKeys = Object.keys(OCCLUSION_BY_DIAGRAM_ID).sort();
    expect(svgKeys.length).toBe(49);
    expect(occByDiagramKeys).toEqual(svgKeys);

    const newDiagramIds = [
      'bio_microscope_body',
      'bio_photo_curve',
      'bio_secondary_immune',
      'bio_species_relations',
      'geo_earth_latlon',
      'geo_provinces_neighbors',
      'geo_mountain_grid',
      'geo_climate_overlay',
      'geo_mineral_ocean',
      'geo_tianjin_local',
      ...Object.keys(HISTORY_OCCLUSION_SVGS),
      ...Object.keys(PHYSICS_OCCLUSION_SVGS),
    ];
    for (const diagramId of newDiagramIds) {
      const svg = OCCLUSION_SVGS[diagramId] ?? '';
      expect(svg, `Missing new SVG ${diagramId}`).toBeTruthy();
      expect(svg, `New SVG ${diagramId} must declare viewBox="0 0 600 320"`).toContain('viewBox="0 0 600 320"');
    }

    for (const q of allOcclusions) {
      const svg = OCCLUSION_SVGS[q.diagramId] ?? '';
      expect(svg, `Missing SVG for ${q.diagramId}`).toBeTruthy();
      expect(OCCLUSION_BY_DIAGRAM_ID[q.diagramId]?.id, `Mismatch in OCCLUSION_BY_DIAGRAM_ID for ${q.diagramId}`).toBe(q.id);
      expect(svg).toContain('<svg');
      expect(svg, `SVG ${q.diagramId} must declare viewBox="0 0 600 320"`).toContain('viewBox="0 0 600 320"');
      expect(q.hotspots.length).toBeGreaterThanOrEqual(3);
      // Extract visible <text> contents inside SVG to assert zero answer spoiler
      const textChunks = Array.from(svg.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)).map((m) => m[1] ?? '');
      const visibleSvgText = textChunks.join(' ');
      for (const h of q.hotspots) {
        expect(h.xPct).toBeGreaterThanOrEqual(0);
        expect(h.xPct).toBeLessThanOrEqual(100);
        expect(h.yPct).toBeGreaterThanOrEqual(0);
        expect(h.yPct).toBeLessThanOrEqual(100);
        expect(h.accepted.length).toBeGreaterThan(0);
        expect(
          gradeOcclusionHotspot(h, h.displayAnswer),
          `${q.id} hotspot #${h.num} displayAnswer "${h.displayAnswer}" must pass gradeOcclusionHotspot`
        ).toBe(true);
        for (const acc of h.accepted) {
          if (acc.length >= 3) {
            expect(
              visibleSvgText,
              `SVG ${q.diagramId} leaked hotspot #${h.num} accepted variant "${acc}"`
            ).not.toContain(acc);
          }
        }
        const primaryAnswer = h.accepted[0]!;
        if (primaryAnswer.length >= 2) {
          expect(
            visibleSvgText,
            `SVG ${q.diagramId} leaked hotspot #${h.num} answer "${primaryAnswer}"`
          ).not.toContain(primaryAnswer);
        }
      }
    }
  });

  it('所有地生史物与英语词形填空题（fill）的 displayAnswer（含去括注）与首位 accepted 均可通过 gradeFill 判定', () => {
    const fillQuestions = [
      ...BIO8A_OBJECTIVES,
      ...BIO8A_EXTRA_QUESTIONS,
      ...GEO8A_OBJECTIVES,
      ...GEO8A_EXTRA_QUESTIONS,
      ...HISTORY8A_OBJECTIVES,
      ...HISTORY8A_EXTRA_QUESTIONS,
      ...HISTORY8A_DEEP_QUESTIONS,
      ...PHYSICS8A_OBJECTIVES,
      ...PHYSICS8A_DEEP_QUESTIONS,
      ...CHINESE8A_DEEP_QUESTIONS,
      ...ENGLISH8A_GRAMMAR_QUESTIONS,
    ].filter((q): q is FillQuestion => q.kind === 'fill');
    expect(fillQuestions.length).toBeGreaterThan(0);
    for (const q of fillQuestions) {
      expect(q.accepted.length, `${q.id} must have non-empty accepted list`).toBeGreaterThan(0);
      expect(
        gradeFill(q, q.accepted[0]!),
        `${q.id} accepted[0] "${q.accepted[0]}" must pass gradeFill`
      ).toBe(true);
      const canonicalDisplay = q.displayAnswer.replace(/（[^）]*）/g, '').trim();
      expect(
        gradeFill(q, q.displayAnswer) || gradeFill(q, canonicalDisplay),
        `${q.id} displayAnswer "${q.displayAnswer}" must pass gradeFill`
      ).toBe(true);
    }
  });

  it('全部 745 道数学题（V01–V10 170 题 + 章节扫盲/解答拆解 170 题 + V3 精讲深扩 405 题）与 45 张数学精讲卡 100% 零详答泄露、零八下超纲词（0 十字相乘、0 含参增根/含参无解/解为正数求参）、且所有填空均有合法可输入答案', () => {
    const forbidden = [
      '勾股定理',
      '二次根式',
      '一次函数',
      '正比例函数',
      '多边形内角和',
      '十字相乘',
      '含参增根',
    ];
    const parametricExtraneousRe =
      /含参增根|增根求参|含参无解|无解双情况|有增根.{0,12}[mkab]|无解.{0,14}[mkab]的|增根.{0,16}禁用值|分式方程解为正数|解为正数.{0,16}[mkab]的/;
    const allMathQuestions = [
      ...MATH_V1_V10_OBJECTIVES,
      ...MATH8A_L1_CHAPTER_QUESTIONS,
      ...MATH8A_DEEP_QUESTIONS,
    ];
    expect(allMathQuestions.length).toBe(745);
    for (const q of allMathQuestions) {
      expect(q.explanation, `${q.id} leaked explanation`).toBeUndefined();
      const serialized = JSON.stringify(q);
      for (const word of forbidden) {
        expect(q.prompt, `${q.id} leaked 8B term "${word}"`).not.toContain(word);
      }
      expect(
        serialized,
        `${q.id} leaked parametric rational-equation extraneous/no-solution/positive-root pattern`
      ).not.toMatch(parametricExtraneousRe);
      if (q.kind === 'math_mc') {
        expect(q.options.length).toBe(4);
        expect(q.answer).toMatch(/^[A-D]$/);
      } else if (q.kind === 'math_fill') {
        expect(q.accepted.length).toBeGreaterThan(0);
        for (const a of q.accepted) {
          expect(a, `${q.id} accepted contains TeX/dollar: ${a}`).not.toContain('\\');
          expect(a, `${q.id} accepted contains $: ${a}`).not.toContain('$');
          expect(a, `${q.id} accepted contains CJK parens: ${a}`).not.toMatch(/[（）]/);
        }
      }
    }
    expect(MATH8A_KNOWLEDGE_POINTS.length).toBe(45);
    for (const kp of MATH8A_KNOWLEDGE_POINTS) {
      expect(
        JSON.stringify(kp),
        `${kp.id} leaked parametric rational-equation extraneous/no-solution/positive-root pattern`
      ).not.toMatch(parametricExtraneousRe);
    }

    // Real student-typable regression assertions for dual-solution & commutative factorization items
    const mustPass: Array<[string, string[]]> = [
      ['MATH-V03-Q16', ['y^2-2y', 'y(y-2)', '(y-2)y']],
      ['MATH-V07-Q16', ['9或-7', '-7或9', '9,-7', '-7,9']],
      ['MATH-V10-Q16', ['66或114', '114或66', '66°或114°', '66,114']],
      ['MATH-V06-Q14', ['3(x+2)/(x-2)', '(3(x+2))/(x-2)', '(3x+6)/(x-2)']],
      ['MATH-V02-Q15', ['2x(y+3)(y-3)', '2x(y-3)(y+3)']],
      ['MATH-V02-Q16', ['(x+2)(x-2)^2', '(x-2)^2(x+2)']],
      ['MATH-V06-Q15', ['(x-y)(a+b)', '(a+b)(x-y)']],
    ];
    for (const [id, inputs] of mustPass) {
      const q = QUESTION_BY_ID[id] as FillQuestion | undefined;
      expect(q, `Missing ${id}`).toBeDefined();
      for (const inp of inputs) {
        expect(gradeFill(q!, inp), `${id} should accept "${inp}"`).toBe(true);
      }
    }
  });

  it('所有学科 tag 与全量内容不包含个人历史错题备注或 PII，古诗与语文名著/辨形 tag 不泄题', () => {
    for (const q of [
      ...CHINESE8A_POETRY_CARDS,
      ...CHINESE8A_OBJECTIVES,
      ...BIO8A_OBJECTIVES,
      ...BIO8A_EXTRA_QUESTIONS,
      ...GEO8A_OBJECTIVES,
      ...GEO8A_EXTRA_QUESTIONS,
      ...HISTORY8A_ALL_HUNTS,
      ...HISTORY8A_OCCLUSIONS,
      ...HISTORY8A_OBJECTIVES,
      ...HISTORY8A_EXTRA_QUESTIONS,
      ...HISTORY8A_DEEP_QUESTIONS,
      ...PHYSICS8A_OCCLUSIONS,
      ...PHYSICS8A_OBJECTIVES,
      ...PHYSICS8A_DEEP_QUESTIONS,
      ...CHINESE8A_DEEP_QUESTIONS,
      ...ENGLISH8A_GRAMMAR_QUESTIONS,
      ...MATH8A_L1_CHAPTER_QUESTIONS,
      ...MATH8A_DEEP_QUESTIONS,
    ]) {
      expect(q.tag, `${q.id} tag contains personal note`).not.toMatch(/曾全白|曾错写|该生专属/);
      expect(JSON.stringify(q), `${q.id} contains forbidden PII or solution token`).not.toMatch(
        /[A-Za-z]:\\(?:Users|code)|file:\/\/\/|(?<!\d)1[3-9]\d{9}(?!\d)|【标答】|【评分标准】|该生专属/i
      );
    }
    for (const q of CHINESE8A_POETRY_CARDS) {
      for (const al of q.radicalAlerts) {
        expect(q.tag, `${q.id} tag leaks alert char "${al.char}"`).not.toContain(al.char);
      }
    }
    for (const q of CHINESE8A_OBJECTIVES) {
      const idx = q.answer.charCodeAt(0) - 65;
      const ansText = q.options[idx] ?? '';
      if (ansText.length >= 2 && ansText.length <= 4 && !/[；;]/.test(ansText)) {
        expect(q.tag, `${q.id} tag leaks MC answer "${ansText}"`).not.toContain(ansText);
      }
    }
  });

  it('多轮推进学习能遍历生物、地理、语文（含全部名著题）、历史与物理 100% 题库，无永久不可达题目', () => {
    const t0 = new Date('2026-12-14T09:00:00+08:00');
    const seen = new Set<string>();
    const cards: Record<string, StoredCardRecord> = {};

    const simulateBlock = (
      blockId: 'block1_biogeo' | 'block2_chinese' | 'block5_rotate',
      bioGeoMode: 'bio' | 'geo',
      rotateMode: 'history' | 'physics' | 'biogeo_review',
      rounds: number
    ) => {
      for (let r = 0; r < rounds; r++) {
        const { queue } = buildBlockQueue({
          blockId,
          fsrsCards: cards,
          bioGeoMode,
          mathPaperCode: 'V01',
          rotateMode,
          todayWrongIds: [],
          now: t0,
        });
        for (const q of queue) {
          seen.add(q.id);
          cards[q.id] = scheduleQuestionReview(cards[q.id], q.id, q.subject, 'good', t0);
        }
      }
    };

    const bioRounds =
      Math.ceil(
        Math.max(
          BIO8A_OCCLUSIONS.length / 2,
          (BIO8A_OBJECTIVES.length + BIO8A_EXTRA_QUESTIONS.length) / 8
        )
      ) + 1;
    const geoRounds =
      Math.ceil(
        Math.max(
          GEO8A_OCCLUSIONS.length / 2,
          (GEO8A_OBJECTIVES.length + GEO8A_EXTRA_QUESTIONS.length) / 8
        )
      ) + 1;
    const chineseRounds =
      Math.ceil(Math.max(CHINESE8A_POETRY_CARDS.length / 4, CHINESE8A_OBJECTIVES.length / 8)) + 1;
    const histRounds =
      Math.ceil(
        Math.max(
          HISTORY8A_ALL_HUNTS.length / 4,
          HISTORY8A_OCCLUSIONS.length / 1,
          (HISTORY8A_OBJECTIVES.length + HISTORY8A_EXTRA_QUESTIONS.length) / 5
        )
      ) + 1;
    const physRounds =
      Math.ceil(Math.max(PHYSICS8A_OCCLUSIONS.length / 1, PHYSICS8A_OBJECTIVES.length / 7)) + 1;

    simulateBlock('block1_biogeo', 'bio', 'history', bioRounds);
    simulateBlock('block1_biogeo', 'geo', 'history', geoRounds);
    simulateBlock('block2_chinese', 'bio', 'history', chineseRounds);
    simulateBlock('block5_rotate', 'bio', 'history', histRounds);
    simulateBlock('block5_rotate', 'bio', 'physics', physRounds);

    for (const q of [
      ...BIO8A_OCCLUSIONS,
      ...BIO8A_OBJECTIVES,
      ...BIO8A_EXTRA_QUESTIONS,
      ...GEO8A_OCCLUSIONS,
      ...GEO8A_OBJECTIVES,
      ...GEO8A_EXTRA_QUESTIONS,
      ...CHINESE8A_POETRY_CARDS,
      ...CHINESE8A_OBJECTIVES,
      ...HISTORY8A_ALL_HUNTS,
      ...HISTORY8A_OCCLUSIONS,
      ...HISTORY8A_OBJECTIVES,
      ...HISTORY8A_EXTRA_QUESTIONS,
      ...PHYSICS8A_OCCLUSIONS,
      ...PHYSICS8A_OBJECTIVES,
    ]) {
      expect(seen.has(q.id), `Unreachable question: ${q.id}`).toBe(true);
    }
  });

  it('全部 6 个每日学习块均能生成非空闯关队列（含历史/物理轮换）', () => {
    expect(BLOCK_DEFINITIONS.length).toBe(6);
    for (const b of BLOCK_DEFINITIONS) {
      const { queue } = buildBlockQueue({
        blockId: b.id,
        fsrsCards: {},
        bioGeoMode: 'bio',
        mathPaperCode: 'V01',
        rotateMode: 'history',
        todayWrongIds: [],
      });
      expect(queue.length, `Empty queue for ${b.id}`).toBeGreaterThan(0);
    }
    const physRotate = buildBlockQueue({
      blockId: 'block5_rotate',
      fsrsCards: {},
      bioGeoMode: 'bio',
      mathPaperCode: 'V01',
      rotateMode: 'physics',
      todayWrongIds: [],
    });
    expect(physRotate.queue.length).toBeGreaterThan(0);
    expect(physRotate.queue.every((q) => q.subject === 'physics')).toBe(true);
  });

  it('七科 267 张知识卡（四科 156 + 语文 54 + 英语 12 + 数学 45）与全库题目、49 张交互矢量图双向对齐且无孤立点', () => {
    expect(BIO8A_KNOWLEDGE.length).toBe(30);
    expect(GEO8A_KNOWLEDGE.length).toBe(36);
    expect(HISTORY8A_KNOWLEDGE.length).toBe(44);
    expect(PHYSICS8A_KNOWLEDGE.length).toBe(46);
    expect(ALL_KNOWLEDGE_POINTS.length).toBe(156);
    expect(CHINESE8A_KNOWLEDGE_POINTS.length).toBe(54);
    expect(ENGLISH8A_KNOWLEDGE_POINTS.length).toBe(12);
    expect(MATH8A_KNOWLEDGE_POINTS.length).toBe(45);
    expect(ALL_EXTENDED_KNOWLEDGE_POINTS.length).toBe(267);
    const kpIds = ALL_EXTENDED_KNOWLEDGE_POINTS.map((kp) => kp.id);
    expect(new Set(kpIds).size).toBe(267);

    const idRegexBySubject = {
      bio: /^SW-K\d{2}$/,
      geo: /^DL-K\d{2}$/,
      history: /^LS-K\d{2}$/,
      physics: /^WL-K\d{2}$/,
    } as const;

    const linkedCounts: Record<string, number> = {};
    for (const kp of ALL_KNOWLEDGE_POINTS) {
      expect(kp.id).toMatch(idRegexBySubject[kp.subject]);
      expect(kp.intuition.trim().length).toBeGreaterThan(8);
      expect(kp.corePoints.length).toBeGreaterThanOrEqual(3);
      expect(kp.mnemonic.trim().length).toBeGreaterThan(4);
      expect(kp.redGreenPairs.length).toBeGreaterThanOrEqual(1);
      linkedCounts[kp.id] = 0;

      if (kp.diagramId) {
        expect(OCCLUSION_SVGS[kp.diagramId], `Missing SVG for KP ${kp.id}: ${kp.diagramId}`).toBeTruthy();
        expect(
          OCCLUSION_BY_DIAGRAM_ID[kp.diagramId],
          `Missing OcclusionQuestion for KP ${kp.id}: ${kp.diagramId}`
        ).toBeDefined();
      }
    }

    const allBioGeo = [
      ...BIO8A_OCCLUSIONS,
      ...BIO8A_OBJECTIVES,
      ...BIO8A_EXTRA_QUESTIONS,
      ...GEO8A_OCCLUSIONS,
      ...GEO8A_OBJECTIVES,
      ...GEO8A_EXTRA_QUESTIONS,
    ];
    expect(allBioGeo.length).toBe(506);

    const allFourSubjects = [
      ...allBioGeo,
      ...HISTORY8A_ALL_HUNTS,
      ...HISTORY8A_OCCLUSIONS,
      ...HISTORY8A_OBJECTIVES,
      ...HISTORY8A_EXTRA_QUESTIONS,
      ...HISTORY8A_DEEP_QUESTIONS,
      ...PHYSICS8A_OCCLUSIONS,
      ...PHYSICS8A_OBJECTIVES,
      ...PHYSICS8A_DEEP_QUESTIONS,
    ];
    expect(allFourSubjects.length).toBe(1752);

    for (const q of allFourSubjects) {
      expect(q.kpId, `Missing kpId on ${q.id}`).toBeTruthy();
      expect(q.section, `Missing section on ${q.id}`).toBeTruthy();
      expect(q.level, `Missing level on ${q.id}`).toMatch(/^L[123]$/);
      const kp = KNOWLEDGE_BY_ID[q.kpId!];
      expect(kp, `Unknown kpId ${q.kpId} on ${q.id}`).toBeDefined();
      expect(kp!.subject, `Subject mismatch on ${q.id}`).toBe(q.subject);
      expect(q.chapter, `Chapter mismatch on ${q.id}`).toBe(kp!.chapter);
      expect(q.section, `Section mismatch on ${q.id}`).toBe(kp!.section);
      linkedCounts[q.kpId!] = (linkedCounts[q.kpId!] ?? 0) + 1;
    }

    for (const kp of ALL_KNOWLEDGE_POINTS) {
      expect(linkedCounts[kp.id], `Orphan knowledge point with 0 questions: ${kp.id}`).toBeGreaterThan(0);
    }

    // Also verify Chinese 54 KPs + English 12 KPs + Math 45 KPs have zero orphans & zero broken kpId
    const extLinkedCounts: Record<string, number> = {};
    for (const kp of [
      ...CHINESE8A_KNOWLEDGE_POINTS,
      ...ENGLISH8A_KNOWLEDGE_POINTS,
      ...MATH8A_KNOWLEDGE_POINTS,
    ]) {
      extLinkedCounts[kp.id] = 0;
    }
    for (const q of [
      ...CHINESE8A_POETRY_CARDS,
      ...CHINESE8A_OBJECTIVES,
      ...CHINESE8A_DEEP_QUESTIONS,
      ...ENGLISH8A_GRAMMAR_QUESTIONS,
      ...MATH8A_DEEP_QUESTIONS,
    ]) {
      expect(q.kpId, `Missing kpId on ${q.id}`).toBeTruthy();
      expect(KNOWLEDGE_BY_ID[q.kpId!], `Unknown kpId ${q.kpId} on ${q.id}`).toBeDefined();
      extLinkedCounts[q.kpId!] = (extLinkedCounts[q.kpId!] ?? 0) + 1;
    }
    for (const kp of [
      ...CHINESE8A_KNOWLEDGE_POINTS,
      ...ENGLISH8A_KNOWLEDGE_POINTS,
      ...MATH8A_KNOWLEDGE_POINTS,
    ]) {
      expect(extLinkedCounts[kp.id], `Orphan extended KP: ${kp.id}`).toBeGreaterThan(0);
    }

    // Global kpId integrity across all 3,670 questions: every declared kpId must resolve in KNOWLEDGE_BY_ID
    for (const q of ALL_QUESTIONS) {
      if (q.kpId) {
        expect(KNOWLEDGE_BY_ID[q.kpId], `Broken kpId ${q.kpId} on ${q.id}`).toBeDefined();
      }
    }

    // Reverse bidirectional reachability: every one of the 49 occlusion diagrams MUST be reachable
    // in KnowledgeHub via kp.diagramId or an occlusion question attached to kp.id (zero silent loss)
    const reachableDiagramIds = new Set<string>();
    const questionsByKpId = new Map<string, typeof allFourSubjects>();
    for (const q of allFourSubjects) {
      if (!q.kpId) continue;
      const arr = questionsByKpId.get(q.kpId) ?? [];
      arr.push(q);
      questionsByKpId.set(q.kpId, arr);
    }
    for (const kp of ALL_KNOWLEDGE_POINTS) {
      if (kp.diagramId) reachableDiagramIds.add(kp.diagramId);
      for (const q of questionsByKpId.get(kp.id) ?? []) {
        if (q.kind === 'occlusion') {
          reachableDiagramIds.add(q.diagramId);
        }
      }
    }
    for (const occ of [
      ...BIO8A_OCCLUSIONS,
      ...GEO8A_OCCLUSIONS,
      ...HISTORY8A_OCCLUSIONS,
      ...PHYSICS8A_OCCLUSIONS,
    ]) {
      expect(
        reachableDiagramIds.has(occ.diagramId),
        `Diagram ${occ.diagramId} (${occ.id}) is not reachable from any KnowledgeHub card`
      ).toBe(true);
    }
    expect(reachableDiagramIds.size).toBe(49);
  });

  it('历史 44 点开卷坐标/防错契约、物理 46 点（含 2.5/3.5/5.5 跨学科 + 4 PhET + 零 $/**）与史物单选 A/B/C/D 20%–30% 分布均衡', () => {
    // History 44 knowledge points: openBookCoord + >=2 redGreenPairs + >=2 typoRedlines
    expect(HISTORY8A_KNOWLEDGE.length).toBe(44);
    for (const kp of HISTORY8A_KNOWLEDGE) {
      expect(kp.openBookCoord?.trim().length ?? 0, `${kp.id} missing openBookCoord`).toBeGreaterThan(6);
      expect(kp.redGreenPairs.length, `${kp.id} must have >=2 redGreenPairs`).toBeGreaterThanOrEqual(2);
      expect(kp.typoRedlines?.length ?? 0, `${kp.id} must have >=2 typoRedlines`).toBeGreaterThanOrEqual(2);
    }

    // Physics 46 knowledge points: includes 2.5 / 3.5 / 5.5 cross-disciplinary sections, formulaCard, 0 raw $/**, exact 4 PhET bindings
    expect(PHYSICS8A_KNOWLEDGE.length).toBe(46);
    const crossDisciplinary = PHYSICS8A_KNOWLEDGE.filter((kp) =>
      /\b(?:2\.5|3\.5|5\.5)\b/.test(kp.section)
    );
    expect(crossDisciplinary.length).toBe(3);
    expect(crossDisciplinary.some((kp) => kp.section.includes('2.5'))).toBe(true);
    expect(crossDisciplinary.some((kp) => kp.section.includes('3.5'))).toBe(true);
    expect(crossDisciplinary.some((kp) => kp.section.includes('5.5'))).toBe(true);

    const boundPhetIds: string[] = [];
    for (const kp of PHYSICS8A_KNOWLEDGE) {
      expect(kp.formulaCard?.trim().length ?? 0, `${kp.id} missing formulaCard`).toBeGreaterThan(6);
      const serialized = JSON.stringify(kp);
      expect(serialized, `${kp.id} leaked raw TeX "$"`).not.toContain('$');
      expect(serialized, `${kp.id} leaked raw Markdown "**"`).not.toContain('**');
      if (kp.phetTaskId) boundPhetIds.push(kp.phetTaskId);
    }
    expect(boundPhetIds.length).toBe(4);
    expect(new Set(boundPhetIds)).toEqual(new Set(PHYSICS8A_PHET_TASKS.map((t) => t.id)));

    // Zero raw $ or ** leaks in Physics questions as well (including V3 deep questions)
    for (const q of [...PHYSICS8A_OCCLUSIONS, ...PHYSICS8A_OBJECTIVES, ...PHYSICS8A_DEEP_QUESTIONS]) {
      const serialized = JSON.stringify(q);
      expect(serialized, `${q.id} leaked raw TeX "$"`).not.toContain('$');
      expect(serialized, `${q.id} leaked raw Markdown "**"`).not.toContain('**');
    }

    // Single-choice A/B/C/D answer balance strictly within [20%, 30%] for History & Physics (legacy & full V3)
    for (const [label, list] of [
      ['history', [...HISTORY8A_OBJECTIVES, ...HISTORY8A_DEEP_QUESTIONS]],
      ['physics', [...PHYSICS8A_OBJECTIVES, ...PHYSICS8A_DEEP_QUESTIONS]],
    ] as const) {
      const mcs = list.filter((q) => q.kind === 'mc');
      expect(mcs.length, `${label} should have MC questions`).toBeGreaterThanOrEqual(40);
      const counts: Record<'A' | 'B' | 'C' | 'D', number> = { A: 0, B: 0, C: 0, D: 0 };
      for (const q of mcs) {
        if (q.kind === 'mc') {
          expect(q.options.length, `${q.id} must have 4 options`).toBe(4);
          expect(q.answer, `${q.id} answer must be A-D`).toMatch(/^[A-D]$/);
          counts[q.answer as 'A' | 'B' | 'C' | 'D'] += 1;
        }
      }
      for (const letter of ['A', 'B', 'C', 'D'] as const) {
        const ratio = counts[letter] / mcs.length;
        expect(
          ratio,
          `${label} MC answer ${letter} ratio ${(ratio * 100).toFixed(1)}% out of [20%, 30%]`
        ).toBeGreaterThanOrEqual(0.2);
        expect(
          ratio,
          `${label} MC answer ${letter} ratio ${(ratio * 100).toFixed(1)}% out of [20%, 30%]`
        ).toBeLessThanOrEqual(0.3);
      }
    }
  });

  it('新增识图热区支持教材与口诀常见同义表达（等号/口诀/单位后缀/顿号变体）', () => {
    const checkHotspotSynonyms = (questionId: string, hotspotNum: number, inputs: string[]) => {
      const occ = [...BIO8A_OCCLUSIONS, ...GEO8A_OCCLUSIONS].find((q) => q.id === questionId);
      expect(occ, `Missing occlusion question ${questionId}`).toBeDefined();
      const hs = occ!.hotspots.find((h) => h.num === hotspotNum);
      expect(hs, `Missing hotspot #${hotspotNum} on ${questionId}`).toBeDefined();
      for (const inp of inputs) {
        expect(
          gradeOcclusionHotspot(hs!, inp),
          `${questionId} hotspot #${hotspotNum} must accept "${inp}"`
        ).toBe(true);
      }
    };

    checkHotspotSynonyms('BIO-OCC-PHOTO', 4, ['光合=呼吸', '光合速率=呼吸速率', '光合作用=呼吸作用', '光合强度=呼吸强度']);
    checkHotspotSynonyms('BIO-OCC-SECIMMUNE', 4, ['快多长', '快、多、长', '更快更高', '更快更高更长', '更快、更高、更长', '快多持久']);
    checkHotspotSynonyms('GEO-OCC-CLIMMAP', 2, ['400mm线', '400毫米线', '400mm等降水量线', '400毫米等降水量线']);
    checkHotspotSynonyms('GEO-OCC-CLIMMAP', 3, ['200mm线', '200毫米线', '200mm等降水量线', '200毫米等降水量线']);
    checkHotspotSynonyms('GEO-OCC-PROV', 5, ['朝鲜与越南', '越南与朝鲜', '朝鲜、越南', '越南、朝鲜']);
  });

  it('getBioGeoChapters 与 buildSectionDrillQueue 精准支持四科（生/地/史/物）按章/节/梯度筛选并优先排布到期错题', () => {
    const bioChapters = getBioGeoChapters('bio');
    const geoChapters = getBioGeoChapters('geo');
    const histChapters = getBioGeoChapters('history');
    const physChapters = getBioGeoChapters('physics');
    expect(bioChapters.length).toBeGreaterThanOrEqual(4);
    expect(geoChapters.length).toBeGreaterThanOrEqual(5);
    expect(histChapters.length).toBe(8);
    expect(physChapters.length).toBe(6);

    const sumKps = (chaps: ReturnType<typeof getBioGeoChapters>) =>
      chaps.reduce((sum, c) => sum + c.sections.reduce((s, sec) => s + sec.knowledgeIds.length, 0), 0);
    expect(sumKps(bioChapters)).toBe(30);
    expect(sumKps(geoChapters)).toBe(36);
    expect(sumKps(histChapters)).toBe(44);
    expect(sumKps(physChapters)).toBe(46);

    // Chapter & section question totals must partition the bank cleanly with zero cross-chapter double counting
    expect(bioChapters.reduce((sum, c) => sum + c.questionCount, 0)).toBe(
      BIO8A_OCCLUSIONS.length + BIO8A_OBJECTIVES.length + BIO8A_EXTRA_QUESTIONS.length
    );
    expect(geoChapters.reduce((sum, c) => sum + c.questionCount, 0)).toBe(
      GEO8A_OCCLUSIONS.length + GEO8A_OBJECTIVES.length + GEO8A_EXTRA_QUESTIONS.length
    );
    expect(histChapters.reduce((sum, c) => sum + c.questionCount, 0)).toBe(
      HISTORY8A_ALL_HUNTS.length +
        HISTORY8A_OCCLUSIONS.length +
        HISTORY8A_OBJECTIVES.length +
        HISTORY8A_EXTRA_QUESTIONS.length +
        HISTORY8A_DEEP_QUESTIONS.length
    );
    expect(physChapters.reduce((sum, c) => sum + c.questionCount, 0)).toBe(
      PHYSICS8A_OCCLUSIONS.length + PHYSICS8A_OBJECTIVES.length + PHYSICS8A_DEEP_QUESTIONS.length
    );
    for (const c of [...bioChapters, ...geoChapters, ...histChapters, ...physChapters]) {
      expect(c.sections.reduce((s, sec) => s + sec.questionCount, 0)).toBe(c.questionCount);
    }

    const targetKp = BIO8A_KNOWLEDGE[0]!;
    const kpQueue = buildSectionDrillQueue({
      subject: 'bio',
      kpId: targetKp.id,
      fsrsCards: {},
    });
    expect(kpQueue.length).toBeGreaterThan(0);
    expect(kpQueue.every((q) => q.kpId === targetKp.id)).toBe(true);

    const histKpQueue = buildSectionDrillQueue({
      subject: 'history',
      kpId: HISTORY8A_KNOWLEDGE[0]!.id,
      fsrsCards: {},
    });
    expect(histKpQueue.length).toBe(19);
    expect(histKpQueue.every((q) => q.kpId === 'LS-K01')).toBe(true);

    const physKpQueue = buildSectionDrillQueue({
      subject: 'physics',
      kpId: 'WL-K06',
      fsrsCards: {},
    });
    expect(physKpQueue.length).toBeGreaterThanOrEqual(10);
    expect(physKpQueue.every((q) => q.kpId === 'WL-K06')).toBe(true);

    const l1Queue = buildSectionDrillQueue({
      subject: 'geo',
      section: GEO8A_KNOWLEDGE[0]!.section,
      level: 'L1',
      fsrsCards: {},
    });
    expect(l1Queue.length).toBeGreaterThan(0);
    expect(l1Queue.every((q) => q.level === 'L1' && q.section === GEO8A_KNOWLEDGE[0]!.section)).toBe(true);

    // Due FSRS card in the section MUST surface first
    const secQs = buildSectionDrillQueue({
      subject: 'bio',
      section: BIO8A_KNOWLEDGE[3]!.section,
      fsrsCards: {},
    });
    expect(secQs.length).toBeGreaterThanOrEqual(2);
    const lastQ = secQs[secQs.length - 1]!;
    const day1 = new Date('2026-12-14T09:00:00+08:00');
    const day2 = new Date('2026-12-15T10:00:00+08:00');
    const cards: Record<string, StoredCardRecord> = {
      [lastQ.id]: scheduleQuestionReview(undefined, lastQ.id, 'bio', 'again', day1),
    };
    const prioritized = buildSectionDrillQueue({
      subject: 'bio',
      section: BIO8A_KNOWLEDGE[3]!.section,
      fsrsCards: cards,
      now: day2,
    });
    expect(prioritized[0]?.id).toBe(lastQ.id);
  });

  it('ALL_STATIONS（57 站 / 57 Boss）与 ALL_LEVEL_NODES（508 个标准微关）互斥覆盖 ALL_QUESTIONS 3,670/3,670 题（0 遗漏、0 重复）+ 4/4 物理 PhET + 49/49 SVG + 语文 8 站与物理 6 章全覆盖', () => {
    expect(ALL_STATIONS.length).toBe(57);
    expect(ALL_STATIONS.filter((st) => Boolean(st.bossLevel)).length).toBe(57);
    expect(ALL_LEVEL_NODES.length).toBe(508);
    expect(ALL_QUESTIONS.length).toBe(3670);

    const stationCountsBySubject: Record<string, number> = {};
    for (const st of ALL_STATIONS) {
      stationCountsBySubject[st.subject] = (stationCountsBySubject[st.subject] ?? 0) + 1;
    }
    expect(stationCountsBySubject).toEqual({
      bio: 5,
      geo: 6,
      history: 8,
      physics: 6,
      english: 9,
      chinese: 8,
      math: 15,
    });

    const levelIds = ALL_LEVEL_NODES.map((n) => n.id);
    expect(new Set(levelIds).size).toBe(508);

    const subjectLevelCounts: Record<string, number> = {};
    for (const lvl of ALL_LEVEL_NODES) {
      subjectLevelCounts[lvl.subject] = (subjectLevelCounts[lvl.subject] ?? 0) + 1;
    }
    expect(Object.values(subjectLevelCounts).reduce((a, b) => a + b, 0)).toBe(508);
    expect(subjectLevelCounts.bio).toBe(37);
    expect(subjectLevelCounts.geo).toBe(37);
    expect(subjectLevelCounts.english).toBe(85);
    expect(subjectLevelCounts.history).toBeGreaterThanOrEqual(44);
    expect(subjectLevelCounts.physics).toBeGreaterThanOrEqual(46);
    expect(subjectLevelCounts.chinese).toBeGreaterThanOrEqual(54);
    expect(subjectLevelCounts.math).toBeGreaterThanOrEqual(99);

    // Every standard level question must be mutually exclusive (0 duplicates, 0 omissions)
    const seenQIds = new Map<string, string>();
    const coveredDiagrams = new Set<string>();
    const coveredPhysicsTasks = new Set<string>();

    for (const lvl of ALL_LEVEL_NODES) {
      expect(lvl.kind).toBe('lesson');
      if (lvl.physicsTaskId) {
        expect(coveredPhysicsTasks.has(lvl.physicsTaskId), `Duplicate PhET task ${lvl.physicsTaskId}`).toBe(false);
        coveredPhysicsTasks.add(lvl.physicsTaskId);
      }
      expect(lvl.questionIds.length, `Standard level ${lvl.id} must have >=1 question`).toBeGreaterThan(0);

      // History levels with a hunt question must lead with the hunt question first
      if (lvl.subject === 'history') {
        const hasHunt = lvl.questionIds.some((id) => QUESTION_BY_ID[id]?.kind === 'history_hunt');
        if (hasHunt) {
          expect(QUESTION_BY_ID[lvl.questionIds[0]!]?.kind, `${lvl.id} must lead with history_hunt`).toBe(
            'history_hunt'
          );
        }
      }

      for (const qId of lvl.questionIds) {
        expect(QUESTION_BY_ID[qId], `Unknown question ${qId} in level ${lvl.id}`).toBeDefined();
        expect(
          seenQIds.has(qId),
          `Duplicate question ${qId} in ${lvl.id} (already in ${seenQIds.get(qId)})`
        ).toBe(false);
        seenQIds.set(qId, lvl.id);
      }
      for (const diagId of lvl.diagramIds ?? []) {
        expect(OCCLUSION_SVGS[diagId], `Missing SVG ${diagId} referenced by ${lvl.id}`).toBeTruthy();
        coveredDiagrams.add(diagId);
      }
    }

    // 1,084 / 1,084 exact partition
    expect(seenQIds.size).toBe(ALL_QUESTIONS.length);
    for (const q of ALL_QUESTIONS) {
      expect(seenQIds.has(q.id), `Omitted question ${q.id} from ALL_LEVEL_NODES`).toBe(true);
    }

    // 4 / 4 Physics PhET tasks bound to rich physics micro-lessons
    expect(PHYSICS8A_PHET_TASKS.length).toBe(4);
    expect(coveredPhysicsTasks.size).toBe(4);
    for (const task of PHYSICS8A_PHET_TASKS) {
      expect(coveredPhysicsTasks.has(task.id), `Omitted PhET task ${task.id}`).toBe(true);
    }

    // 49 / 49 SVGs including geo-dl-k10 dual-diagram merge
    const allSvgKeys = Object.keys(OCCLUSION_SVGS);
    expect(allSvgKeys.length).toBe(49);
    expect(coveredDiagrams.size).toBe(49);
    for (const key of allSvgKeys) {
      expect(coveredDiagrams.has(key), `Omitted SVG ${key} from ALL_LEVEL_NODES`).toBe(true);
    }
    const dlK10Level = LEVEL_BY_ID['geo-dl-k10'];
    expect(dlK10Level).toBeDefined();
    expect(dlK10Level?.diagramIds).toContain('geo_mountain_grid');
    expect(dlK10Level?.diagramIds).toContain('geo_mountains_basins');
    expect(dlK10Level?.diagramIds?.length).toBe(2);
  });

  it('MATH_FORMULA_TIPS 覆盖 340/340 数学题且 0 泄 V01–V10 原题题号、原题长答案或八下超纲词', () => {
    expect(MATH_FORMULA_TIPS.length).toBe(15);
    expect(MATH_V1_V10_OBJECTIVES.length).toBe(170);
    expect(MATH8A_L1_CHAPTER_QUESTIONS.length).toBe(170);

    // Every single one of the 340 math questions must match at least one tip via matchTags (not silent fallback)
    for (const q of [...MATH_V1_V10_OBJECTIVES, ...MATH8A_L1_CHAPTER_QUESTIONS]) {
      const tagLower = q.tag.toLowerCase();
      const matched = MATH_FORMULA_TIPS.some((tip) =>
        tip.matchTags.some((kw) => tagLower.includes(kw.toLowerCase()))
      );
      expect(matched, `Math question ${q.id} (tag: "${q.tag}") did not match any MATH_FORMULA_TIPS`).toBe(true);
    }

    const forbiddenTerms = [
      '勾股定理',
      '二次根式',
      '一次函数',
      '正比例函数',
      '多边形内角和',
      '十字相乘',
      '【标答】',
      '【评分标准】',
    ];
    const stripTexLen = (s: string): number =>
      s.replace(/\$|\\circ|\\text\{[^}]*\}|\\frac|\\times|\\pm|\\le|\\ge|\\neq|\s+/g, '').length;
    const longOriginalAnswers = MATH_V1_V10_OBJECTIVES.flatMap((q) => {
      if ('accepted' in q) {
        return [q.displayAnswer, ...q.accepted].filter((a) => stripTexLen(a) >= 7);
      }
      const idx = q.answer.charCodeAt(0) - 65;
      const opt = q.options[idx] ?? '';
      return stripTexLen(opt) >= 8 ? [opt] : [];
    });

    for (const tip of MATH_FORMULA_TIPS) {
      const combined = `${tip.title}\n${tip.coreFormula}\n${tip.toyExample}\n${tip.firstStepHint}\n${tip.avoidTrap}`;
      expect(combined, `${tip.id} leaked V01-V10 paper code`).not.toMatch(/\bV(?:0[1-9]|10)\b/i);
      expect(combined, `${tip.id} leaked MATH-V question ID`).not.toMatch(/MATH-V\d+/i);
      expect(combined, `${tip.id} leaked exam question number`).not.toMatch(/\bQ(?:0?[1-9]|1[0-7])\b/);
      for (const word of forbiddenTerms) {
        expect(combined, `${tip.id} leaked forbidden term "${word}"`).not.toContain(word);
      }
      for (const ans of longOriginalAnswers) {
        expect(combined, `${tip.id} leaked original math answer "${ans}"`).not.toContain(ans);
      }

      // Explicit anti-collision guards against previously identified V01-V10 overlaps
      expect(combined, `${tip.id} collided with triangle 4 & 9 prompt`).not.toMatch(/\$4\$[\s\S]{0,16}\$9\$/);
      expect(combined, `${tip.id} leaked symmetry axis count`).not.toContain('长方形有 $2$ 条');
      expect(combined, `${tip.id} leaked symmetry axis count`).not.toContain('正方形有 $4$ 条');
      expect(combined, `${tip.id} leaked symmetry axis count`).not.toContain('等边三角形有 $3$ 条');
      expect(combined, `${tip.id} collided with V04-Q05 monomial power`).not.toContain('$(2a^2)^3$');
      expect(combined, `${tip.id} collided with V02-Q03 denominator`).not.toContain('$x^2 + 1$');
      expect(combined, `${tip.id} collided with V02-Q03 denominator`).not.toContain('x^2+1');
    }

    // Generic collision check: triangle numeric pairs & concrete toy expressions in MATH_FORMULA_TIPS
    // must NOT collide with any MATH_V1_V10_OBJECTIVES prompt
    const allMathPromptsNorm = MATH_V1_V10_OBJECTIVES.map((q) => ({
      id: q.id,
      raw: q.prompt,
      compact: q.prompt.replace(/\s+/g, ''),
    }));
    const tip01 = MATH_FORMULA_TIPS.find((t) => t.id === 'math-tip-01')!;
    const sideMatch = tip01.toyExample.match(/两边长为\s*\$(\d+)\$\s*和\s*\$(\d+)\$/);
    expect(sideMatch, 'math-tip-01 should declare two numeric side lengths').not.toBeNull();
    const [, sideA, sideB] = sideMatch!;
    for (const mp of allMathPromptsNorm) {
      if (mp.raw.includes('三角形') && mp.raw.includes('两边')) {
        const hasBothSides =
          new RegExp(`\\$${sideA}\\$|(?<!\\d)${sideA}(?!\\d)`).test(mp.raw) &&
          new RegExp(`\\$${sideB}\\$|(?<!\\d)${sideB}(?!\\d)`).test(mp.raw);
        expect(
          hasBothSides,
          `math-tip-01 side pair (${sideA}, ${sideB}) collided with ${mp.id}`
        ).toBe(false);
      }
    }

    // Concrete parameterized toy sub-expressions (containing non-exponent digits + variables, e.g.
    // (3x^4)^2, 3m^2-12, x^2+kx+9, \frac{x-5}{x+2}, coordinate pairs like (2,-5)) must NOT collide with V01-V10 prompts
    for (const tip of MATH_FORMULA_TIPS) {
      const exprs = Array.from(tip.toyExample.matchAll(/\$([^$]+)\$/g)).map((m) => m[1]!.replace(/\s+/g, ''));
      for (const expr of exprs) {
        const lhs = expr.split('=')[0] ?? '';
        const lhsNoCmds = lhs.replace(/\\[a-zA-Z]+/g, '');
        const hasConcreteCoeff = /(?<!\^)\d/.test(lhsNoCmds);
        const isCoordPair = /^\(-?\d+,-?\d+\)$/.test(lhsNoCmds);
        if (
          (isCoordPair || (lhsNoCmds.length >= 5 && /[a-zA-Z]/.test(lhsNoCmds) && hasConcreteCoeff)) &&
          !lhs.includes('\\text')
        ) {
          const escapedLhs = lhs.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const boundaryRe = new RegExp(`(?<![0-9a-zA-Z])${escapedLhs}(?![0-9a-zA-Z])`);
          for (const mp of allMathPromptsNorm) {
            expect(
              boundaryRe.test(mp.compact),
              `${tip.id} toy expression "${lhs}" collided with ${mp.id}`
            ).toBe(false);
          }
        }
      }
    }
  });

  it('TWIN_CONTRAST_DECKS 共 16 组（生 5 + 地 3 + 史 4 + 物 4）且每组 ≥6 项，并校验历史关卡、时间轴与语文防坑名片完整对齐', () => {
    expect(TWIN_CONTRAST_DECKS.length).toBe(16);
    const deckSubjectCounts: Record<string, number> = {};
    const deckIds = new Set<string>();
    for (const deck of TWIN_CONTRAST_DECKS) {
      expect(deckIds.has(deck.id), `Duplicate twin deck id ${deck.id}`).toBe(false);
      deckIds.add(deck.id);
      deckSubjectCounts[deck.subject] = (deckSubjectCounts[deck.subject] ?? 0) + 1;
      expect(deck.items.length, `Twin deck ${deck.id} must have >= 6 items`).toBeGreaterThanOrEqual(6);
      const itemIds = new Set<string>();
      let leftCount = 0;
      let rightCount = 0;
      for (const item of deck.items) {
        expect(itemIds.has(item.id), `Duplicate item ${item.id} in ${deck.id}`).toBe(false);
        itemIds.add(item.id);
        expect(item.text.trim().length).toBeGreaterThan(2);
        expect(item.why.trim().length).toBeGreaterThan(4);
        if (item.side === 'left') leftCount++;
        else if (item.side === 'right') rightCount++;
      }
      expect(leftCount, `Twin deck ${deck.id} must have >=1 left item`).toBeGreaterThan(0);
      expect(rightCount, `Twin deck ${deck.id} must have >=1 right item`).toBeGreaterThan(0);
    }
    expect(deckSubjectCounts).toEqual({ bio: 5, geo: 3, history: 4, physics: 4 });

    for (const kp of HISTORY8A_KNOWLEDGE) {
      expect(LEVEL_BY_ID[`history-${kp.id.toLowerCase()}`], `Missing history level for ${kp.id}`).toBeDefined();
      expect(kp.openBookCoord && kp.openBookCoord.trim().length > 8, `Missing openBookCoord for ${kp.id}`).toBe(true);
    }
    for (const kp of PHYSICS8A_KNOWLEDGE) {
      expect(LEVEL_BY_ID[`physics-${kp.id.toLowerCase()}`], `Missing physics level for ${kp.id}`).toBeDefined();
      expect(kp.formulaCard && kp.formulaCard.trim().length > 4, `Missing formulaCard for ${kp.id}`).toBe(true);
    }

    // Legacy 4 Chinese guide cards remain valid fallbacks, while V2 Chinese 8 stations cover all 32 KPs
    expect(CHINESE_GUIDE_CARDS.length).toBe(4);
    for (const card of CHINESE_GUIDE_CARDS) {
      expect(card.bullets.length).toBeGreaterThanOrEqual(3);
    }
    const chineseLevelKpIds = new Set(
      ALL_LEVEL_NODES.filter((lvl) => lvl.subject === 'chinese').map((lvl) => lvl.kpId)
    );
    for (const kp of CHINESE8A_KNOWLEDGE_POINTS) {
      expect(chineseLevelKpIds.has(kp.id), `Missing V2 Chinese level for KP ${kp.id}`).toBe(true);
    }
  });

  it('[CABIN-MANIFEST-CONTRACT] 44 图标 + 5 吉祥物 + 360 星屋图鉴坐标合法、0 第三方版权词且数据层 0 Emoji', () => {
    const iconEntries = Object.entries(ICON_PATHS);
    const mascotEntries = Object.entries(MASCOT_PATHS);
    expect(iconEntries.length).toBe(44);
    expect(mascotEntries.length).toBe(5);
    expect(CABIN_CATALOG.length).toBe(360);
    expect(new Set(CABIN_CATALOG.map((i) => i.id)).size).toBe(360);
    expect(STARTER_CABIN_ITEM_IDS.length).toBe(4);

    const allArtPaths = new Set<string>([
      ...iconEntries.map(([, p]) => p),
      ...mascotEntries.map(([, p]) => p),
      ...CABIN_CATALOG.map((i) => i.assetPath),
    ]);
    expect(allArtPaths.size).toBe(118);
    for (const rel of allArtPaths) {
      expect(rel, `Asset path must be relative ./art/*.webp: ${rel}`).toMatch(/^\.\/art\/[a-z]+\/[a-z0-9-]+\.webp$/);
    }

    const forbiddenIp =
      /蛋仔|米家|米加|库洛米|Kuromi|三丽鸥|Sanrio|米哈游|原神|尘歌壶|多邻国|Duolingo|Eggy|Miga|Genshin/i;
    const emojiRegex = /[\u2600-\u27BF\u2300-\u23FF\u2B50\u2B55\u25B6\u25C0\uFE0F]|\p{Extended_Pictographic}/gu;
    for (const item of CABIN_CATALOG) {
      expect(item.posPct.left).toBeGreaterThanOrEqual(0);
      expect(item.posPct.left).toBeLessThanOrEqual(100);
      expect(item.posPct.top).toBeGreaterThanOrEqual(0);
      expect(item.posPct.top).toBeLessThanOrEqual(100);
      expect(item.posPct.width).toBeGreaterThan(0);
      expect(item.posPct.width).toBeLessThanOrEqual(100);
      const text = `${item.name} ${item.description} ${item.interactQuote}`;
      expect(text).not.toMatch(forbiddenIp);
      expect((text.match(emojiRegex) ?? []).filter((ch) => ch !== '↔')).toEqual([]);
    }

    // All 49 scientific SVGs must have 0 emoji characters
    for (const [diagId, svg] of Object.entries(OCCLUSION_SVGS)) {
      const hits = (svg.match(emojiRegex) ?? []).filter((ch) => ch !== '↔');
      expect(hits, `Emoji found in SVG ${diagId}`).toEqual([]);
    }
  });

  it('[SRC-IP-COMPLIANCE] 扫描整个 Software/src/ 用户可见中文与 UI 文案，0 处出现米加/库洛米/Kuromi/三丽鸥/Sanrio（允许内部组件文件名与 data-testid）', () => {
    const srcFiles = import.meta.glob<string>('../src/**/*.{ts,tsx,css}', {
      query: '?raw',
      import: 'default',
      eager: true,
    });
    const entries = Object.entries(srcFiles);
    expect(entries.length).toBeGreaterThanOrEqual(70);

    const forbiddenBrandRe = /米加|库洛米|Kuromi|三丽鸥|Sanrio/i;
    const forbiddenVisibleUiRe = /米加|库洛米|Kuromi|三丽鸥|Sanrio|\bMiga\b/i;
    const violations: string[] = [];

    for (const [relPath, content] of entries) {
      const lines = content.split(/\r?\n/);
      lines.forEach((rawLine, idx) => {
        // Allow the 8th-grade history idiom "小米加步枪" (millet + rifles), never third-party game brands
        const sanitizedLine = rawLine.replace(/小米加步枪/g, '');
        const brandHit = forbiddenBrandRe.exec(sanitizedLine);
        if (brandHit) {
          violations.push(`${relPath}:${idx + 1} matched "${brandHit[0]}"`);
        }
      });

      if (relPath.endsWith('.ts') || relPath.endsWith('.tsx')) {
        // Check user-visible UI attributes (aria-label / title / placeholder / alt), excluding data-testid
        for (const match of content.matchAll(
          /(?:aria-label|title|placeholder|alt)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi
        )) {
          const attrVal = (match[1] ?? match[2] ?? '').replace(/小米加步枪/g, '');
          const hit = forbiddenVisibleUiRe.exec(attrVal);
          if (hit) {
            violations.push(`${relPath} visible attribute matched "${hit[0]}": ${match[0]}`);
          }
        }
      }

      if (relPath.endsWith('.tsx')) {
        // Check user-visible JSX text nodes (internal filenames like MigaTownHouse & data-testid="miga-town-house" remain allowed)
        for (const match of content.matchAll(/>([^<>{}]+)</g)) {
          const textNode = (match[1] ?? '').trim().replace(/小米加步枪/g, '');
          if (!textNode) continue;
          const hit = forbiddenVisibleUiRe.exec(textNode);
          if (hit) {
            violations.push(`${relPath} JSX text matched "${hit[0]}": ${textNode.slice(0, 80)}`);
          }
        }
      }
    }

    expect(violations, `IP compliance violations in Software/src:\n${violations.join('\n')}`).toEqual([]);
  });

  it('[V3-SHOP-600-CONTRACT] 商城 20 大类每类严格 30 件、总计 600 件（360 小屋 + 240 穿搭）且 ID 全局唯一、0 版权词、0 Emoji', () => {
    expect(SHOP_20_CATEGORIES.length).toBe(20);
    const cabinCategories = SHOP_20_CATEGORIES.filter((c) => c.group === 'cabin');
    const wardrobeCategories = SHOP_20_CATEGORIES.filter((c) => c.group === 'wardrobe');
    expect(cabinCategories.length).toBe(12);
    expect(wardrobeCategories.length).toBe(8);

    expect(CABIN_CATALOG.length).toBe(360);
    expect(DOLL_WARDROBE_CATALOG.length).toBe(240);
    expect(CABIN_CATALOG.length + DOLL_WARDROBE_CATALOG.length).toBe(600);

    const allShopIds = [
      ...CABIN_CATALOG.map((i) => i.id),
      ...DOLL_WARDROBE_CATALOG.map((i) => i.id),
    ];
    expect(allShopIds.length).toBe(600);
    expect(new Set(allShopIds).size).toBe(600);

    const countsByCategory: Record<string, number> = {};
    for (const cat of SHOP_20_CATEGORIES) {
      expect(cat.count).toBe(30);
      countsByCategory[cat.id] = 0;
    }
    for (const item of CABIN_CATALOG as ExpandedCabinItemDef[]) {
      const catId = item.shopCategoryId ?? LEGACY_CABIN_CATEGORY_MAP[item.id];
      expect(catId, `Cabin item ${item.id} missing shopCategoryId`).toBeTruthy();
      expect(catId! in countsByCategory, `Cabin item ${item.id} has unknown category ${catId}`).toBe(true);
      countsByCategory[catId!] = (countsByCategory[catId!] ?? 0) + 1;
    }
    for (const item of DOLL_WARDROBE_CATALOG) {
      const catId = item.shopCategoryId ?? resolveWardrobeShopCategory(item.slot);
      expect(catId, `Wardrobe item ${item.id} missing shopCategoryId`).toBeTruthy();
      expect(catId in countsByCategory, `Wardrobe item ${item.id} has unknown category ${catId}`).toBe(true);
      countsByCategory[catId] = (countsByCategory[catId] ?? 0) + 1;
    }
    for (const cat of SHOP_20_CATEGORIES) {
      expect(countsByCategory[cat.id], `Category ${cat.id} (${cat.label}) must have exactly 30 items`).toBe(30);
    }

    const forbiddenIp =
      /蛋仔|米家|米加|库洛米|Kuromi|三丽鸥|Sanrio|米哈游|原神|尘歌壶|多邻国|Duolingo|Eggy|Miga|Genshin/i;
    const emojiRegex = /[\u2600-\u27BF\u2300-\u23FF\u2B50\u2B55\u25B6\u25C0\uFE0F]|\p{Extended_Pictographic}/gu;
    for (const item of DOLL_WARDROBE_CATALOG) {
      const text = `${item.name} ${item.description}`;
      expect(text, `Wardrobe item ${item.id} contains forbidden IP`).not.toMatch(forbiddenIp);
      expect((text.match(emojiRegex) ?? []).filter((ch) => ch !== '↔')).toEqual([]);
    }
  });

  it('[V3-MATH-45-KPS-CONTRACT] 数学 45 张精讲知识卡（SX-K01..SX-K45）完整挂载且 745 题 100% explanation===undefined、0 十字相乘、0 含参增根', () => {
    expect(MATH8A_KNOWLEDGE_POINTS.length).toBe(45);
    const forbiddenMathTerms = ['十字相乘', '含参增根', '勾股定理', '二次根式', '一次函数', '正比例函数'];
    for (let i = 1; i <= 45; i++) {
      const expectedId = `SX-K${String(i).padStart(2, '0')}`;
      const kp = MATH8A_KNOWLEDGE_POINTS[i - 1]!;
      expect(kp.id).toBe(expectedId);
      expect(kp.subject).toBe('math');
      expect(kp.intuition.trim().length).toBeGreaterThan(8);
      expect(kp.corePoints.length).toBeGreaterThanOrEqual(3);
      expect(kp.mnemonic.trim().length).toBeGreaterThan(4);
      expect(kp.redGreenPairs.length).toBeGreaterThanOrEqual(1);
      expect(kp.workedExample, `Math KP ${kp.id} missing workedExample`).toBeDefined();
      expect(kp.workedExample!.steps.length, `Math KP ${kp.id} workedExample steps < 3`).toBeGreaterThanOrEqual(3);
      expect(LEVEL_BY_ID[`math-${kp.id.toLowerCase()}`], `Missing math level for ${kp.id}`).toBeDefined();
      const serialized = JSON.stringify(kp);
      for (const word of forbiddenMathTerms) {
        expect(serialized, `Math KP ${kp.id} leaked forbidden term "${word}"`).not.toContain(word);
      }
    }

    const allMathQs = ALL_QUESTIONS.filter((q) => q.subject === 'math');
    expect(allMathQs.length).toBe(745);
    for (const q of allMathQs) {
      expect(q.explanation, `Math question ${q.id} must have explanation === undefined`).toBeUndefined();
      const serialized = JSON.stringify(q);
      expect(serialized, `Math question ${q.id} leaked 十字相乘`).not.toContain('十字相乘');
      expect(serialized, `Math question ${q.id} leaked 含参增根`).not.toContain('含参增根');
    }
  });

  it('[V3-FAIRYTALE-MAPS-CONTRACT] 7 科 FAIRYTALE_MAP_THEMES 的 18 张全景图 + 9 张地标图 100% 真实存在磁盘', () => {
    const themes = Object.values(FAIRYTALE_MAP_THEMES);
    expect(themes.length).toBe(7);

    const panoramaPaths = new Set<string>();
    const landmarkPaths = new Set<string>();
    for (const theme of themes) {
      expect(theme.biomePanoramas.length, `${theme.subject} must have >= 2 panoramas`).toBeGreaterThanOrEqual(2);
      for (const pano of theme.biomePanoramas) {
        expect(pano.zoneTitle.trim().length).toBeGreaterThan(0);
        panoramaPaths.add(pano.imagePath);
      }
      landmarkPaths.add(theme.landmarkImage);
      landmarkPaths.add(theme.bossCastleImage);
      landmarkPaths.add(theme.shrineImage);
    }

    expect(panoramaPaths.size).toBe(18);
    expect(landmarkPaths.size).toBe(9);

    const diskMapFiles = import.meta.glob<string>('../public/art/maps/*.webp', {
      query: '?url',
      import: 'default',
      eager: true,
    });
    const diskMapRelSet = new Set(
      Object.keys(diskMapFiles).map((k) => k.replace(/^\.\.\/public\//, './'))
    );
    expect(diskMapRelSet.size).toBe(27);
    for (const rel of [...panoramaPaths, ...landmarkPaths]) {
      expect(diskMapRelSet.has(rel), `Missing fairytale map asset on disk: ${rel}`).toBe(true);
    }
  });
});
