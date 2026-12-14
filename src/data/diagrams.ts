import { BIO_OCCLUSION_SVGS } from './diagramsBio';
import { GEO_OCCLUSION_SVGS } from './diagramsGeo';
import { HISTORY_OCCLUSION_SVGS } from './diagramsHist';
import { PHYSICS_OCCLUSION_SVGS } from './diagramsPhys';

export {
  BIO_OCCLUSION_SVGS,
  GEO_OCCLUSION_SVGS,
  HISTORY_OCCLUSION_SVGS,
  PHYSICS_OCCLUSION_SVGS,
};

/**
 * Aggregated interactive vector SVG diagrams for Grade 8A Biology (15), Geography (18),
 * History (7), and Physics (9) — 49 SVGs total.
 * All diagrams enforce viewBox="0 0 600 320", warm background #FFFDF9, and zero text spoilers.
 */
export const OCCLUSION_SVGS: Record<string, string> = {
  ...BIO_OCCLUSION_SVGS,
  ...GEO_OCCLUSION_SVGS,
  ...HISTORY_OCCLUSION_SVGS,
  ...PHYSICS_OCCLUSION_SVGS,
};
