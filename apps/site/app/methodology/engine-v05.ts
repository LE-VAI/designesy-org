/* /methodology: the page's statement of the Contract v0.5 dual-axis engine.

   Every number the page prints about the craft axis and the composite is
   here, and only here. The site cannot import packages/score/src (the Next
   build compiles apps/site only), so this module is held to the engine by a
   build-time check instead: scripts/check-methodology-engine.mjs imports the
   real packages/score/src/craft/evaluator.ts and compares
     - the craft categories, their checks and weights (CRAFT_CATEGORY_WEIGHTS),
     - the verdict bands (CRAFT_BAND_RANGES) and the verdict points,
     - computeCraftCap and computeDualAxisComposite, run against the rules
       below over a grid of inputs, so a changed coefficient or cap fails,
     - the hygiene cap, the ship gate and the D205 to D207 alignment limits,
       read from the evaluator's source,
   and stops the build on any difference. This file imports nothing, so the
   check can load it with Node's own type stripping.

   The hygiene axis's hard-fail ceilings and floor are not stated here: the
   page reads them by running the site engine's own scoreArithmetic at build
   time (ceilings.ts). */

export type CraftVerdict = 'PASS' | 'WARN' | 'FAIL';
export type CraftCategoryId = 'box_entropy' | 'grid_rhythm' | 'color_purity' | 'type_cadence';

/** The four craft categories, their three checks each, and their weights (sum 100). */
export const CRAFT_CATEGORIES: ReadonlyArray<{ id: CraftCategoryId; name: string; weight: number; checks: string[] }> = [
  { id: 'box_entropy', name: 'Box entropy', weight: 25, checks: ['t01', 't02', 't03'] },
  { id: 'grid_rhythm', name: 'Grid rhythm', weight: 30, checks: ['t04', 't05', 't06'] },
  { id: 'color_purity', name: 'Colour purity', weight: 20, checks: ['t07', 't08', 't09'] },
  { id: 'type_cadence', name: 'Type cadence', weight: 25, checks: ['t10', 't11', 't12'] },
];

/** What each craft check reads from the rendered page, in the words of its evidence line. */
export const CRAFT_CHECKS: Record<string, { name: string; reads: string }> = {
  t01: { name: 'Box density', reads: 'Bordered and surface containers per 1000px, the most bordered boxes in one fold, and hairlines including pseudo-elements.' },
  t02: { name: 'Nesting depth', reads: 'How deep boxes nest inside boxes, and how many sit three or more deep.' },
  t03: { name: 'Pills and radii', reads: 'Pills and badges per 1000px, and how many distinct corner radii the page uses.' },
  t04: { name: 'Shared rails', reads: 'How many clustered left edges (X rails) the content keeps, and the share the top four hold.' },
  t05: { name: 'Proximity', reads: 'Section padding over the gap inside a section (ρ Gestalt): groups must read as groups.' },
  t06: { name: 'Baselines', reads: 'Row baseline skew across table and ledger rows, and how much the gutters vary.' },
  t07: { name: 'Gradient mud', reads: 'Every rendered gradient: OKLCH mud, chromatic stops and banding per step.' },
  t08: { name: 'Blur and glow', reads: 'Backdrop-blur surfaces, chromatic glows in both themes, and gradient elements per viewport.' },
  t09: { name: 'Border colours', reads: 'How many border colours the page uses, the share that is loud, and retired yellow or lime.' },
  t10: { name: 'Mono share', reads: 'Monospace text elements and characters as a share of all text, and mono capitals per section.' },
  t11: { name: 'Type scale', reads: 'Display size over body size, distinct type tuples, lines over 78 characters, and text under 12.8px.' },
  t12: { name: 'Fold one', reads: 'Display optical size and tracking, body controls in the first viewport, and whether the fold cuts the main instrument.' },
};

/** A verdict's continuous band (the subscore range it must sit in) and its discrete points. */
export const CRAFT_BANDS: Record<CraftVerdict, { from: number; to: number; points: number }> = {
  PASS: { from: 85.0, to: 100.0, points: 1.0 },
  WARN: { from: 50.0, to: 84.9, points: 0.5 },
  FAIL: { from: 0.0, to: 49.9, points: 0.0 },
};

/** Cap_craft: the craft axis's own ceiling, by its score and how many of t01 to t12 fail. */
export const CRAFT_CAP_RULES: ReadonlyArray<{ when: string; cap: number }> = [
  { when: 'S_craft under 40 and 4 or more craft FAILs', cap: 65.0 },
  { when: 'S_craft under 60, or 2 or more craft FAILs', cap: 70.0 },
  { when: 'Exactly 1 craft FAIL', cap: 89.9 },
  { when: 'No craft FAIL', cap: 100.0 },
];

/** computeCraftCap, as the page states it. The drift check runs this beside the engine's. */
export function statedCraftCap(craft: number, fails: number): number {
  if (craft < 40.0 && fails >= 4) return 65.0;
  if (craft < 60.0 || fails >= 2) return 70.0;
  if (fails === 1) return 89.9;
  return 100.0;
}

/** The composite's coefficients: the blend, and how far it may run past the craft axis. */
export const COMPOSITE = { hygieneWeight: 0.55, craftWeight: 0.45, craftLead: 15.0 };

/** Cap_hygiene: the hygiene axis's ceiling on the composite. */
export const HYGIENE_CAP_RULES: ReadonlyArray<{ when: string; cap: number }> = [
  { when: 'A WCAG contrast FAIL', cap: 65.0 },
  { when: 'Accessibility under 60%', cap: 70.0 },
  { when: 'Any hygiene FAIL', cap: 89.9 },
  { when: 'No hygiene FAIL', cap: 100.0 },
];

const round1 = (v: number) => Math.floor(v * 10.0 + 0.5) / 10.0;

/** computeDualAxisComposite's S_comp, as the page states it. */
export function statedComposite(hygiene: number, craft: number, hygieneCap: number, craftFails: number): number {
  return round1(
    Math.min(
      COMPOSITE.hygieneWeight * hygiene + COMPOSITE.craftWeight * craft,
      hygieneCap,
      craft + COMPOSITE.craftLead,
      statedCraftCap(craft, craftFails),
    ),
  );
}

/** The letter for a score on either axis or the composite. */
export const GRADE_FLOORS: ReadonlyArray<{ grade: string; from: number }> = [
  { grade: 'A', from: 90 },
  { grade: 'B', from: 80 },
  { grade: 'C', from: 70 },
  { grade: 'D', from: 60 },
  { grade: 'F', from: 0 },
];

/** The ship gate: continuous S_craft at or above this, no craft FAIL, and the alignment gates pass. */
export const SHIP_GATE = { minCraft: 90.0, maxCraftFails: 0 };

/** The permanent D205 to D207 alignment, collision and hero-parity gates, as
    one gate: every limit must hold. The engine names the set, not each row. */
export const ALIGNMENT_LIMITS = {
  textOverlapCount: 0,
  topbarSpreadPx: 1.5,
  subgridSkewPx: 1.0,
  colWidthRatio: 1.05,
  railDriftPx: 1.0,
  heroDeltaPx: 4.0,
};

const L = ALIGNMENT_LIMITS;
const px = (n: number) => `${n.toFixed(1)}px or less`;

/** The gates in words, in the order the evaluator tests them; each limit from ALIGNMENT_LIMITS. */
export const ALIGNMENT_GATES: ReadonlyArray<{ reads: string; limit: string }> = [
  { reads: 'Text boxes that overlap other text', limit: String(L.textOverlapCount) },
  { reads: 'Vertical spread of the top bar item centres', limit: px(L.topbarSpreadPx) },
  { reads: 'Row skew inside the verdict console subgrid', limit: px(L.subgridSkewPx) },
  { reads: 'Width ratio of the verdict console columns', limit: `${L.colWidthRatio.toFixed(2)} or less` },
  { reads: 'Drift of card edges off their rail', limit: px(L.railDriftPx) },
  { reads: 'Hero top baseline against its sibling, where measured', limit: px(L.heroDeltaPx) },
];
