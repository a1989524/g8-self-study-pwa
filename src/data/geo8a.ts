import type { ChoiceQuestion, FillQuestion, OcclusionQuestion } from '../core/types';
import { GEO8A_PART1_OBJECTIVES, GEO8A_PART1_OCCLUSIONS } from './geo8aPart1';
import { GEO8A_PART2_OBJECTIVES, GEO8A_PART2_OCCLUSIONS } from './geo8aPart2';

export { GEO8A_KNOWLEDGE } from './geo8aKnowledge';

/**
 * Legacy-first deterministic ordering:
 * - First 5 occlusions preserve exact MVP IDs and order:
 *   GEO-OCC-STEPS, GEO-OCC-QINLING, GEO-OCC-CONTOUR, GEO-OCC-COMPASS, GEO-OCC-JJT
 * - Followed by the 7 v2 occlusions and 6 v3 gap-fill occlusions in chapter order (18 total, 86 hotspots).
 */
const OCCLUSION_ORDER = [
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
  'GEO-OCC-EARTH',
  'GEO-OCC-PROV',
  'GEO-OCC-MTGRID',
  'GEO-OCC-CLIMMAP',
  'GEO-OCC-MINOCEAN',
  'GEO-OCC-TJLOCAL',
] as const;

const allOcclusions = [...GEO8A_PART1_OCCLUSIONS, ...GEO8A_PART2_OCCLUSIONS];
const occById = new Map(allOcclusions.map((q) => [q.id, q] as const));

export const GEO8A_OCCLUSIONS: OcclusionQuestion[] = [
  ...OCCLUSION_ORDER.map((id) => occById.get(id)).filter((q): q is OcclusionQuestion => Boolean(q)),
  ...allOcclusions.filter((q) => !OCCLUSION_ORDER.includes(q.id as (typeof OCCLUSION_ORDER)[number])),
];

function parseGeoNum(id: string): number {
  const m = id.match(/^GEO-(\d+)$/);
  return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER;
}

/**
 * Preserves exact legacy IDs GEO-01 .. GEO-120 in original order,
 * followed by GEO-121 .. GEO-168 across all 5 chapters + foundation (168 objectives total).
 */
export const GEO8A_OBJECTIVES: Array<ChoiceQuestion | FillQuestion> = [
  ...GEO8A_PART1_OBJECTIVES,
  ...GEO8A_PART2_OBJECTIVES,
].sort((a, b) => parseGeoNum(a.id) - parseGeoNum(b.id));
