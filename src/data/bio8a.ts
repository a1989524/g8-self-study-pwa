import type { ChoiceQuestion, FillQuestion, OcclusionQuestion } from '../core/types';
import {
  BIO8A_U4_OBJECTIVES,
  BIO8A_U4_OBJECTIVES_EXTRA,
  BIO8A_U4_OCCLUSIONS,
  BIO8A_U4_OCCLUSIONS_EXTRA,
} from './bio8aU4';
import {
  BIO8A_U5_OBJECTIVES,
  BIO8A_U5_OBJECTIVES_EXTRA,
  BIO8A_U5_OCCLUSIONS,
  BIO8A_U5_OCCLUSIONS_EXTRA,
} from './bio8aU5';

/**
 * Aggregated Grade 8A Biology Image Occlusion Drills (15 diagrams, 84 hotspots).
 * Strictly preserves original 11 diagrams and order first (including legacy 5 IDs:
 * BIO-OCC-EYE, BIO-OCC-REFLEX, BIO-OCC-JOINT, BIO-OCC-CELL, BIO-OCC-IMMUNE),
 * followed by 4 gap-fill diagrams (MICROSCOPE, PHOTO, SECIMMUNE, RELATIONS).
 */
export const BIO8A_OCCLUSIONS: OcclusionQuestion[] = [
  ...BIO8A_U4_OCCLUSIONS,
  ...BIO8A_U5_OCCLUSIONS,
  ...BIO8A_U4_OCCLUSIONS_EXTRA,
  ...BIO8A_U5_OCCLUSIONS_EXTRA,
];

/**
 * Aggregated Grade 8A Biology Objective & Fill Drills (185 questions: BIO-01 ~ BIO-185).
 * Strictly preserves original BIO-01 ~ BIO-132 IDs and order first,
 * followed by 53 gap-fill items (BIO-133 ~ BIO-185). Total bio bank = 200 items.
 */
export const BIO8A_OBJECTIVES: Array<ChoiceQuestion | FillQuestion> = [
  ...BIO8A_U4_OBJECTIVES,
  ...BIO8A_U5_OBJECTIVES,
  ...BIO8A_U4_OBJECTIVES_EXTRA,
  ...BIO8A_U5_OBJECTIVES_EXTRA,
];
