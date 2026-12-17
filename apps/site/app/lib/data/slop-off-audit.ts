// Empirical 115-page deterministic audit of the public Slop Off benchmark
// (https://tryjuice.ai/slop-off: 23 prompts across 5 models = 115 standalone
// HTML pages), measured 2026-12-06 with @designesy/score (scope universal),
// Designesy Drift Radar (d01 to d12, scope universal), and Chromium +
// axe-core 4.12.1 (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa).

import { ENGINE_CHECK_COUNT } from '../check-definitions';

export const SLOP_OFF_AUDIT_DATE = '2026-12-06';
/** The contract the measuring engine shipped: npm @designesy/score 0.9.3
 *  carries v0.4.6. A measurement keeps the version it was taken with; later
 *  contract versions changed no check, weight or verdict. */
export const SLOP_OFF_AUDIT_CONTRACT = 'v0.4.6';

export interface ModelAuditRow {
  key: 'juice' | 'astra' | 'opus' | 'gemini' | 'muse';
  name: string;
  vendorSlopFreePct: number;
  vendorFlawChecksFailedPct: number;
  scoreMean: number;
  scoreMedian: number;
  scoreMin: number;
  scoreMax: number;
  grades: { A: number; B: number; C: number; D: number; F: number };
  hardFailPages: number;
  hardFailTotal: number;
  a11yFloorPages: number;
  driftMean: number;
  driftMedian: number;
  avgRootTokens: number;
  combinedStaticMean: number;
  combinedStaticMedian: number;
  avgSlop: number;
  avgOriginality: number;
  axeCleanPages: number;
  axeViolationRules: number;
  axeViolationNodes: number;
  axeMedianNodes: number;
  axeContrastPages: number;
  axeContrastNodes: number;
  mobile375OverflowPages: number;
  bothGatesCleanPages: number;
}

export const SLOP_OFF_MODELS: ModelAuditRow[] = [
  {
    key: 'juice',
    name: 'Juice-1',
    vendorSlopFreePct: 92,
    vendorFlawChecksFailedPct: 17.7,
    scoreMean: 75.1,
    scoreMedian: 70.0,
    scoreMin: 56.3,
    scoreMax: 94.2,
    grades: { A: 1, B: 6, C: 12, D: 3, F: 1 },
    hardFailPages: 19,
    hardFailTotal: 31,
    a11yFloorPages: 9,
    driftMean: 92.0,
    driftMedian: 92,
    avgRootTokens: 18.8,
    combinedStaticMean: 81.4,
    combinedStaticMedian: 79.8,
    avgSlop: 3.35,
    avgOriginality: 6.43,
    axeCleanPages: 2,
    axeViolationRules: 34,
    axeViolationNodes: 224,
    axeMedianNodes: 5,
    axeContrastPages: 18,
    axeContrastNodes: 195,
    mobile375OverflowPages: 0,
    bothGatesCleanPages: 0,
  },
  {
    key: 'astra',
    name: 'GPT-6.2 Astra',
    vendorSlopFreePct: 58,
    vendorFlawChecksFailedPct: 25.2,
    scoreMean: 83.5,
    scoreMedian: 87.9,
    scoreMin: 70.0,
    scoreMax: 96.8,
    grades: { A: 6, B: 9, C: 8, D: 0, F: 0 },
    hardFailPages: 12,
    hardFailTotal: 14,
    a11yFloorPages: 7,
    driftMean: 76.0,
    driftMedian: 75,
    avgRootTokens: 7.7,
    combinedStaticMean: 80.7,
    combinedStaticMedian: 82.6,
    avgSlop: 2.09,
    avgOriginality: 4.65,
    axeCleanPages: 1,
    axeViolationRules: 37,
    axeViolationNodes: 533,
    axeMedianNodes: 19,
    axeContrastPages: 21,
    axeContrastNodes: 503,
    mobile375OverflowPages: 1,
    bothGatesCleanPages: 0,
  },
  {
    key: 'opus',
    name: 'Claude Opus 5.5',
    vendorSlopFreePct: 58,
    vendorFlawChecksFailedPct: 28.5,
    scoreMean: 71.1,
    scoreMedian: 70.0,
    scoreMin: 53.2,
    scoreMax: 89.9,
    grades: { A: 0, B: 4, C: 8, D: 9, F: 2 },
    hardFailPages: 20,
    hardFailTotal: 26,
    a11yFloorPages: 3,
    driftMean: 88.8,
    driftMedian: 88,
    avgRootTokens: 7.3,
    combinedStaticMean: 77.7,
    combinedStaticMedian: 76.8,
    avgSlop: 7.13,
    avgOriginality: 3.04,
    axeCleanPages: 2,
    axeViolationRules: 28,
    axeViolationNodes: 222,
    axeMedianNodes: 4,
    axeContrastPages: 17,
    axeContrastNodes: 193,
    mobile375OverflowPages: 0,
    bothGatesCleanPages: 0,
  },
  {
    key: 'gemini',
    name: 'Gemini 4 Carbon',
    vendorSlopFreePct: 67,
    vendorFlawChecksFailedPct: 30.7,
    scoreMean: 69.0,
    scoreMedian: 70.0,
    scoreMin: 54.9,
    scoreMax: 79.1,
    grades: { A: 0, B: 0, C: 14, D: 7, F: 2 },
    hardFailPages: 23,
    hardFailTotal: 63,
    a11yFloorPages: 8,
    driftMean: 81.3,
    driftMedian: 83,
    avgRootTokens: 16.9,
    combinedStaticMean: 73.6,
    combinedStaticMedian: 74.9,
    avgSlop: 2.35,
    avgOriginality: 3.91,
    axeCleanPages: 0,
    axeViolationRules: 43,
    axeViolationNodes: 325,
    axeMedianNodes: 7,
    axeContrastPages: 18,
    axeContrastNodes: 275,
    mobile375OverflowPages: 5,
    bothGatesCleanPages: 0,
  },
  {
    key: 'muse',
    name: 'Muse Spark 1.3',
    vendorSlopFreePct: 38,
    vendorFlawChecksFailedPct: 36.1,
    scoreMean: 67.4,
    scoreMedian: 67.5,
    scoreMin: 50.0,
    scoreMax: 84.5,
    grades: { A: 0, B: 3, C: 5, D: 11, F: 4 },
    hardFailPages: 23,
    hardFailTotal: 47,
    a11yFloorPages: 2,
    driftMean: 79.3,
    driftMedian: 79,
    avgRootTokens: 14.9,
    combinedStaticMean: 71.9,
    combinedStaticMedian: 71.9,
    avgSlop: 6.52,
    avgOriginality: 4.57,
    axeCleanPages: 2,
    axeViolationRules: 51,
    axeViolationNodes: 195,
    axeMedianNodes: 7,
    axeContrastPages: 17,
    axeContrastNodes: 118,
    mobile375OverflowPages: 4,
    bothGatesCleanPages: 0,
  },
];

export const STATIC_FAIL_BREAKDOWN = [
  { id: 'v03', what: 'Visible :focus-visible keyboard rings', juice: 12, astra: 0, opus: 18, gemini: 23, muse: 23 },
  { id: 'v27', what: 'Input font-size 16px floor (prevents iOS auto-zoom)', juice: 10, astra: 12, opus: 3, gemini: 14, muse: 12 },
  { id: 'v11', what: 'No transition: all in stylesheet', juice: 2, astra: 2, opus: 2, gemini: 22, muse: 0 },
  { id: 'v13', what: 'Active press scale at or above 0.95 floor', juice: 5, astra: 0, opus: 1, gemini: 3, muse: 2 },
  { id: 'v25', what: 'Single h1 and unskipped heading levels', juice: 0, astra: 0, opus: 2, gemini: 1, muse: 7 },
  { id: 'v06', what: 'Declared :root ink and muted contrast', juice: 1, astra: 0, opus: 0, gemini: 0, muse: 3 },
  { id: 'v26', what: 'At most 3 font families', juice: 1, astra: 0, opus: 0, gemini: 0, muse: 0 },
  { id: 'd03', what: 'Inline color sprawl bypassing tokens (Drift)', juice: 2, astra: 14, opus: 3, gemini: 5, muse: 11 },
  { id: 'd04', what: 'Hardcoded spacing sprawl (Drift)', juice: 3, astra: 23, opus: 7, gemini: 18, muse: 22 },
  { id: 'd05', what: 'Palette color drift (Drift)', juice: 0, astra: 13, opus: 0, gemini: 0, muse: 0 },
];

export const AXE_RULE_BREAKDOWN = [
  { rule: 'color-contrast', what: 'Rendered text contrast below WCAG AA', juice: '18 (195)', astra: '21 (503)', opus: '17 (193)', gemini: '18 (275)', muse: '17 (118)' },
  { rule: 'label-content-name-mismatch', what: 'Visible label missing from accessible name', juice: '4 (5)', astra: '12 (23)', opus: '3 (3)', gemini: '9 (11)', muse: '7 (9)' },
  { rule: 'aria-prohibited-attr', what: 'ARIA attribute disallowed on element role', juice: '2 (4)', astra: '3 (6)', opus: '2 (2)', gemini: '3 (3)', muse: '3 (3)' },
  { rule: 'target-size', what: 'WCAG 2.2 AA touch target below 24px', juice: '3 (9)', astra: '0 (0)', opus: '0 (0)', gemini: '0 (0)', muse: '0 (0)' },
  { rule: 'aria-hidden-focus', what: 'Focusable element inside aria-hidden subtree', juice: '2 (5)', astra: '0 (0)', opus: '0 (0)', gemini: '2 (2)', muse: '0 (0)' },
  { rule: 'aria-required-children', what: 'Missing required ARIA child roles', juice: '1 (1)', astra: '1 (1)', opus: '1 (1)', gemini: '5 (5)', muse: '3 (3)' },
];

export const CATEGORY_SCORE_MEANS = [
  { kind: 'Landing pages (n = 14)', juice: 75.5, astra: 87.4, opus: 75.1, gemini: 71.3, muse: 71.7 },
  { kind: 'Web apps (n = 3)', juice: 65.4, astra: 70.0, opus: 64.3, gemini: 66.9, muse: 55.7 },
  { kind: 'iOS screens (n = 6)', juice: 79.0, astra: 81.3, opus: 65.1, gemini: 64.7, muse: 63.2 },
];

export const SLOP_OFF_EXPORT = {
  schema: 'designesy.benchmark.slop-off.v1',
  audited_at: SLOP_OFF_AUDIT_DATE,
  source_benchmark: 'https://tryjuice.ai/slop-off',
  corpus: {
    briefs: 23,
    models: 5,
    total_pages: 115,
    breakdown: { landing: 14, 'web-app': 3, ios: 6 },
    url_pattern: 'https://tryjuice.ai/slop-off-pages/{brief.id}-{model.key}.html',
  },
  engines: {
    score: `@designesy/score@0.9.3 (contract ${SLOP_OFF_AUDIT_CONTRACT}, scope=universal, ${ENGINE_CHECK_COUNT} checks)`,
    drift: 'Designesy Drift Radar (d01 to d12, scope=universal)',
    accessibility: 'axe-core@4.12.1 in Chromium (tags: wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa)',
  },
  headline: {
    pages_passing_both_zero_static_fail_and_zero_axe: 0,
    total_pages: 115,
    live_parity_spot_checks: {
      score: ['f04-juice (86.5 B)', 'f04-opus (70.8 C)', 'f04-gemini (70.0 C)'],
      drift: ['f04-juice (86 B)', 'f04-astra (83 B)'],
    },
    photo_scheme_asymmetry: {
      juice_pages_using_juice_photo_uri: 21,
      competitor_pages_using_juice_photo_uri: 0,
      competitor_pages_using_unsplash: { astra: 19, muse: 19, gemini: 14, opus: 10 },
    },
  },
  models: SLOP_OFF_MODELS,
  static_fail_counts: STATIC_FAIL_BREAKDOWN,
  axe_rule_counts: AXE_RULE_BREAKDOWN,
  category_means: CATEGORY_SCORE_MEANS,
  caveats: [
    'Offline Chromium axe-core runs replaced images with a neutral 800x600 SVG placeholder and aborted external font requests for deterministic execution; live photography under hero text overlays can shift individual color-contrast counts.',
    'Combined static score (0.625 x Score + 0.375 x Drift) re-normalizes Designesy composite weights (0.5 Score + 0.3 Drift + 0.2 Readiness) over the two engines applicable to standalone HTML files.',
    'Designesy evaluates deterministic contract conformance, token cohesion, and WCAG 2.2 AA accessibility; subjective visual taste remains a separate aesthetic layer.',
  ],
};
