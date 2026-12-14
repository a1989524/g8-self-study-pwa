import { describe, expect, it } from 'vitest';
import {
  ALL_KNOWLEDGE_POINTS,
  ALL_QUESTIONS,
  BIO8A_KNOWLEDGE,
  BLOCK_DEFINITIONS,
  GEO8A_KNOWLEDGE,
  KNOWLEDGE_BY_ID,
  OCCLUSION_BY_DIAGRAM_ID,
  QUESTION_BY_ID,
  buildBlockQueue,
  buildSectionDrillQueue,
  getBioGeoChapters,
} from '../src/data/catalog';
import { OCCLUSION_SVGS } from '../src/data/diagrams';
import { MATH_V1_V10_OBJECTIVES } from '../src/data/mathV1to10';
import { ENGLISH_220_WORDS } from '../src/data/english220';
import { BIO8A_OCCLUSIONS, BIO8A_OBJECTIVES } from '../src/data/bio8a';
import { GEO8A_OCCLUSIONS, GEO8A_OBJECTIVES } from '../src/data/geo8a';
import { CHINESE8A_POETRY_CARDS, CHINESE8A_OBJECTIVES } from '../src/data/chinese8a';
import { HISTORY8A_HUNTS } from '../src/data/histPhys8a';
import { gradeFill, gradeOcclusionHotspot } from '../src/core/gradingEngine';
import { scheduleQuestionReview } from '../src/core/fsrsEngine';
import type { FillQuestion, StoredCardRecord } from '../src/core/types';

describe('全科脱敏题库与矢量图完整性契约', () => {
  it('所有题号全局唯一，覆盖生物、地理、语文、英语、数学、历史六大块且保留全部旧版核心 ID 顺序', () => {
    const ids = ALL_QUESTIONS.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(BIO8A_OCCLUSIONS.length).toBe(15);
    expect(BIO8A_OBJECTIVES.length).toBe(185);
    expect(BIO8A_OCCLUSIONS.length + BIO8A_OBJECTIVES.length).toBe(200);
    expect(BIO8A_KNOWLEDGE.length).toBe(30);
    expect(GEO8A_OCCLUSIONS.length).toBe(18);
    expect(GEO8A_OBJECTIVES.length).toBe(168);
    expect(GEO8A_OCCLUSIONS.length + GEO8A_OBJECTIVES.length).toBe(186);
    expect(GEO8A_KNOWLEDGE.length).toBe(36);
    expect(CHINESE8A_POETRY_CARDS.length).toBe(16);
    expect(CHINESE8A_OBJECTIVES.length).toBe(20);
    expect(ENGLISH_220_WORDS.length).toBe(245);
    expect(MATH_V1_V10_OBJECTIVES.length).toBe(170);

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
  });

  it('每道图像遮挡题均能匹配有效 SVG 矢量图、热区坐标合法、viewBox 统一且图内文字不泄题', () => {
    const allOcclusions = [...BIO8A_OCCLUSIONS, ...GEO8A_OCCLUSIONS];
    const bioHotspotCount = BIO8A_OCCLUSIONS.reduce((sum, q) => sum + q.hotspots.length, 0);
    const geoHotspotCount = GEO8A_OCCLUSIONS.reduce((sum, q) => sum + q.hotspots.length, 0);
    expect(allOcclusions.length).toBe(33);
    expect(bioHotspotCount).toBe(84);
    expect(geoHotspotCount).toBe(86);
    expect(bioHotspotCount + geoHotspotCount).toBe(170);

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
    ];
    for (const diagramId of newDiagramIds) {
      const svg = OCCLUSION_SVGS[diagramId] ?? '';
      expect(svg, `Missing new SVG ${diagramId}`).toBeTruthy();
      expect(svg, `New SVG ${diagramId} must declare viewBox="0 0 600 320"`).toContain('viewBox="0 0 600 320"');
    }

    for (const q of allOcclusions) {
      const svg = OCCLUSION_SVGS[q.diagramId] ?? '';
      expect(svg, `Missing SVG for ${q.diagramId}`).toBeTruthy();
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

  it('所有地生填空题（fill）的 displayAnswer（含去括注）与首位 accepted 均可通过 gradeFill 判定', () => {
    const fillQuestions = [...BIO8A_OBJECTIVES, ...GEO8A_OBJECTIVES].filter(
      (q): q is FillQuestion => q.kind === 'fill'
    );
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

  it('数学 V01–V10 前 17 题零详答泄露、零八下超纲词、且所有填空均有合法可输入答案', () => {
    const forbidden = ['勾股定理', '二次根式', '一次函数', '正比例函数', '多边形内角和', '十字相乘'];
    for (const q of MATH_V1_V10_OBJECTIVES) {
      expect(q.explanation).toBeUndefined();
      for (const word of forbidden) {
        expect(q.prompt).not.toContain(word);
      }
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

  it('所有学科 tag 不包含个人历史错题备注，古诗与语文名著/辨形 tag 不泄题', () => {
    for (const q of [...CHINESE8A_POETRY_CARDS, ...CHINESE8A_OBJECTIVES, ...BIO8A_OBJECTIVES, ...GEO8A_OBJECTIVES]) {
      expect(q.tag, `${q.id} tag contains personal note`).not.toMatch(/曾全白|曾错写/);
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

  it('多轮推进学习能遍历生物、地理、语文（含全部名著题）与历史 100% 题库，无永久不可达题目', () => {
    const t0 = new Date('2026-12-14T09:00:00+08:00');
    const seen = new Set<string>();
    const cards: Record<string, StoredCardRecord> = {};

    const simulateBlock = (blockId: 'block1_biogeo' | 'block2_chinese' | 'block5_rotate', bioGeoMode: 'bio' | 'geo', rounds: number) => {
      for (let r = 0; r < rounds; r++) {
        const { queue } = buildBlockQueue({
          blockId,
          fsrsCards: cards,
          bioGeoMode,
          mathPaperCode: 'V01',
          rotateMode: 'history',
          todayWrongIds: [],
          now: t0,
        });
        for (const q of queue) {
          seen.add(q.id);
          cards[q.id] = scheduleQuestionReview(cards[q.id], q.id, q.subject, 'good', t0);
        }
      }
    };

    const bioRounds = Math.ceil(Math.max(BIO8A_OCCLUSIONS.length / 2, BIO8A_OBJECTIVES.length / 8)) + 1;
    const geoRounds = Math.ceil(Math.max(GEO8A_OCCLUSIONS.length / 2, GEO8A_OBJECTIVES.length / 8)) + 1;
    simulateBlock('block1_biogeo', 'bio', bioRounds);
    simulateBlock('block1_biogeo', 'geo', geoRounds);
    simulateBlock('block2_chinese', 'bio', 5);
    simulateBlock('block5_rotate', 'bio', 3);

    for (const q of [
      ...BIO8A_OCCLUSIONS,
      ...BIO8A_OBJECTIVES,
      ...GEO8A_OCCLUSIONS,
      ...GEO8A_OBJECTIVES,
      ...CHINESE8A_POETRY_CARDS,
      ...CHINESE8A_OBJECTIVES,
      ...HISTORY8A_HUNTS,
    ]) {
      expect(seen.has(q.id), `Unreachable question: ${q.id}`).toBe(true);
    }
  });

  it('全部 6 个每日学习块均能生成非空闯关队列', () => {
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
  });

  it('地生 66 个知识点与全部 386 题、33 张交互矢量图双向对齐且无孤立点', () => {
    expect(ALL_KNOWLEDGE_POINTS.length).toBe(66);
    const kpIds = ALL_KNOWLEDGE_POINTS.map((kp) => kp.id);
    expect(new Set(kpIds).size).toBe(kpIds.length);

    const linkedCounts: Record<string, number> = {};
    for (const kp of ALL_KNOWLEDGE_POINTS) {
      expect(kp.id).toMatch(kp.subject === 'bio' ? /^SW-K\d{2}$/ : /^DL-K\d{2}$/);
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
      ...GEO8A_OCCLUSIONS,
      ...GEO8A_OBJECTIVES,
    ];
    expect(allBioGeo.length).toBe(386);

    for (const q of allBioGeo) {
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

    // Reverse bidirectional reachability: every one of the 33 occlusion diagrams MUST be reachable
    // in KnowledgeHub via kp.diagramId or an occlusion question attached to kp.id (zero silent loss)
    const reachableDiagramIds = new Set<string>();
    const questionsByKpId = new Map<string, typeof allBioGeo>();
    for (const q of allBioGeo) {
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
    for (const occ of [...BIO8A_OCCLUSIONS, ...GEO8A_OCCLUSIONS]) {
      expect(
        reachableDiagramIds.has(occ.diagramId),
        `Diagram ${occ.diagramId} (${occ.id}) is not reachable from any KnowledgeHub card`
      ).toBe(true);
    }
    expect(reachableDiagramIds.size).toBe(33);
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

  it('getBioGeoChapters 与 buildSectionDrillQueue 精准按章/节/梯度筛选并优先排布到期错题', () => {
    const bioChapters = getBioGeoChapters('bio');
    const geoChapters = getBioGeoChapters('geo');
    expect(bioChapters.length).toBeGreaterThanOrEqual(4);
    expect(geoChapters.length).toBeGreaterThanOrEqual(5);

    const bioKpTotal = bioChapters.reduce(
      (sum, c) => sum + c.sections.reduce((s, sec) => s + sec.knowledgeIds.length, 0),
      0
    );
    const geoKpTotal = geoChapters.reduce(
      (sum, c) => sum + c.sections.reduce((s, sec) => s + sec.knowledgeIds.length, 0),
      0
    );
    expect(bioKpTotal).toBe(30);
    expect(geoKpTotal).toBe(36);

    // Chapter & section question totals must partition the bank cleanly with zero cross-chapter double counting
    expect(bioChapters.reduce((sum, c) => sum + c.questionCount, 0)).toBe(
      BIO8A_OCCLUSIONS.length + BIO8A_OBJECTIVES.length
    );
    expect(geoChapters.reduce((sum, c) => sum + c.questionCount, 0)).toBe(
      GEO8A_OCCLUSIONS.length + GEO8A_OBJECTIVES.length
    );
    for (const c of [...bioChapters, ...geoChapters]) {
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
});
