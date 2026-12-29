/**
 * Case study data — shared between /work (index) and /work/{slug} (detail).
 *
 * The before/after pattern extends the existing case study shape with
 * beforeScore / afterScore / gradeBefore / gradeAfter fields. Scores are
 * real values captured from the live /api/score endpoint on 2026-07-25.
 * The "after" field is null when the fix has not been applied — the case
 * study then reads as "before only" and the detail page labels the after
 * section "pending" rather than inventing a number.
 *
 * Citation rule: every before/after number traces to /api/score output.
 * The slug, artifact URL, and review date are the provenance trail.
 */

export type CaseStudy = {
  slug: string;
  title: string;
  lede: string;
  status: 'Shipped · live' | 'Built · pending hosting' | 'Verified · public' | 'Before only';
  badge: string;
  artifact: string;
  date: string;
  metrics: string;
  summary: string;
  /** Real before-score from /api/score (e.g. 67.4). null = no before captured. */
  beforeScore: number | null;
  /** Letter grade at before-score (e.g. 'D'). */
  gradeBefore: string | null;
  /** Real after-score from /api/score after the fix was applied. null = pending. */
  afterScore: number | null;
  /** Letter grade at after-score. */
  gradeAfter: string | null;
  /** Pass/fail/warn/skip counts at the before-score, for the delta table. */
  beforeCounts?: { pass: number; fail: number; warn: number; skip: number };
  afterCounts?: { pass: number; fail: number; warn: number; skip: number };
  /** Which checks changed between before and after (ids + direction). */
  deltaChecks?: Array<{ id: string; item: string; before: string; after: string }>;
  /** The fix that moved the score, if any. */
  fix?: string;
};

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: 'tile',
    title: 'Tile',
    lede: 'Interactive series composer: one story, many tiles, shared spine.',
    status: 'Shipped · live',
    badge: 'Pass with notes',
    artifact: 'le-vai.github.io/tile',
    date: '2026-07-13',
    metrics: '617 views · 3 likes · 1 reply',
    summary:
      'A self-contained tool that lets you compose a series of visual tiles from one spine. Published on X with a one-word root post and screen recording. The only post in 24 hours to break out of the noise floor, by a wide margin.',
    beforeScore: null,
    gradeBefore: null,
    afterScore: null,
    gradeAfter: null,
  },
  {
    slug: 'compile',
    title: 'Compile',
    lede: 'Principle compiler: turns plain language into verifiable design contracts.',
    status: 'Shipped · live',
    badge: 'Ready for review',
    artifact: 'le-vai.github.io/compile',
    date: '2026-07-13',
    metrics: '9 verification tests passed · 7 design domains',
    summary:
      'A tool that takes any plain-language design principle and compiles it into tokens, anti-patterns, a review checklist, and a portable verification script. Self-documents to the 10-cell Lab anatomy. Built, locally verified across seven domains, and hosted on GitHub Pages as a VAI tool.',
    beforeScore: null,
    gradeBefore: null,
    afterScore: null,
    gradeAfter: null,
  },
  {
    slug: 'continuity',
    title: 'Continuity',
    lede: 'Founder narrative article, published as a single X post.',
    status: 'Shipped · live',
    badge: 'Needs revision',
    artifact: 'le-vai.github.io/continuity',
    date: '2026-07-12',
    metrics: 'Underperformed relative to Tile',
    summary:
      'A founder-narrative article published as a single X post with preview URL. The multi-post thread was withdrawn; a single-post revision was published 2026-07-12. The single-post version underperformed a one-word product demo in the same period.',
    beforeScore: null,
    gradeBefore: null,
    afterScore: null,
    gradeAfter: null,
  },
  {
    slug: 'designesy-org',
    title: 'designesy.org · D to A',
    lede: 'The publisher scores itself, fixes the gaps, and publishes the grade.',
    status: 'Verified · public',
    badge: 'A · 96.3',
    artifact: 'designesy.org',
    date: '2026-07-25',
    metrics: 'D 67.4 → A 96.3 · +28.9 points',
    summary:
      'Designesy scored its own public surface and got a D. The same engine that grades every other site graded the publisher. The gaps were real: missing focus-visible, no reduced-motion tiering, raw hex values, magic numbers in spacing. The fixes were real too, and the score is now A, verified on the same terms as everyone else.',
    beforeScore: 67.4,
    gradeBefore: 'D',
    afterScore: 96.3,
    gradeAfter: 'A',
    beforeCounts: { pass: 12, fail: 9, warn: 2, skip: 3 },
    afterCounts: { pass: 23, fail: 0, warn: 0, skip: 3 },
    fix: 'Replaced raw hex with contract tokens, added focus-visible rings, tiered reduced-motion, implemented Cadence typography rules (text-wrap, tabular-nums, font-synthesis), and shipped the static halves of the Poise/Takt checks.',
    deltaChecks: [
      { id: 'v01', item: 'Token values match live site :root foundation', before: 'FAIL', after: 'PASS' },
      { id: 'v05', item: 'focus-visible present on all interactive elements', before: 'FAIL', after: 'PASS' },
      { id: 'v06', item: 'Reduced-motion tiering (Tier 1/2/3) not a kill switch', before: 'FAIL', after: 'PASS' },
      { id: 'v11', item: 'No raw hex colors in component CSS', before: 'FAIL', after: 'PASS' },
      { id: 'v14', item: 'Cadence typography contract-diff', before: 'SKIP', after: 'PASS' },
      { id: 'v18', item: 'text-wrap: balance + pretty both present', before: 'WARN', after: 'PASS' },
      { id: 'v19', item: 'tabular-nums: 8 instances across the live CSS', before: 'SKIP', after: 'PASS' },
      { id: 'v08', item: 'Poise interaction rules match live /labs/poise', before: 'SKIP', after: 'PASS' },
      { id: 'v09', item: 'Poise keyboard-path published', before: 'SKIP', after: 'PASS' },
      { id: 'v10', item: 'Takt rules match CSS', before: 'SKIP', after: 'PASS' },
    ],
  },
  {
    slug: 'score-vs-taste',
    title: '100% Score vs. 22% Taste',
    lede: 'Our static engine graded designesy.org 100% (A) while grading Stripe and Linear at 66.9 to 70. Here is the math that broke and the twelve DOM geometry checks we built to fix it.',
    status: 'Verified · public',
    badge: 'A · 91.9',
    artifact: 'designesy.org (c0884e4a -> 46b53745)',
    date: '2026-12-29',
    metrics: 'Craft F 20.8 → A 91.9 · +71.1 points',
    summary:
      'On 2026-12-27 (commit c0884e4a), our static 45-check scorer awarded designesy.org 100.0 (A) by adding an 8-point originality bonus onto a 98.1 raw score, while rendered Chromium telemetry recorded 186 bordered elements, 11 competing X-rails, 67.9% monospace text elements, and 77 type tuples (20.8 F under Contract v0.5). After retiring the +8 bonus, adding t01-t12 DOM craft checks, and rebuilding on a 4-rail Obsidian grid (commit 46b53745), live production scores 91.9 A continuous (90.8 A discrete, 95.3 A composite) with 10 PASS, 2 WARN, 0 FAIL.',
    beforeScore: 20.8,
    gradeBefore: 'F',
    afterScore: 91.9,
    gradeAfter: 'A',
    beforeCounts: { pass: 1, fail: 9, warn: 2, skip: 0 },
    afterCounts: { pass: 10, fail: 0, warn: 2, skip: 0 },
    deltaChecks: [
      { id: 't01', item: 'Bordered and surface container density (186 bordered -> 3 four-sided boxes)', before: 'FAIL', after: 'PASS' },
      { id: 't02', item: 'Nested card-in-card container depth (depth 3 -> max depth 2)', before: 'FAIL', after: 'PASS' },
      { id: 't03', item: 'Pill proliferation and border-radius entropy (71 pills -> 0 pills)', before: 'FAIL', after: 'PASS' },
      { id: 't04', item: 'Structural X-axis rail clustering (11 rails -> 7 rails, 0.87 top-4 share)', before: 'FAIL', after: 'WARN' },
      { id: 't08', item: 'Backdrop-blur and gradient budget (3 blurs, 13 gradients -> 0 / 0)', before: 'FAIL', after: 'PASS' },
      { id: 't09', item: 'Surface-to-border contrast soup (9 border colors -> 1 border color)', before: 'FAIL', after: 'PASS' },
      { id: 't10', item: 'Monospace label-to-prose ratio (67.9% mono, 52 caps -> 16.2%, 0 caps)', before: 'FAIL', after: 'PASS' },
      { id: 't11', item: 'Type-tuple sprawl and rendered measure (77 tuples -> 14 tuples)', before: 'FAIL', after: 'WARN' },
      { id: 't12', item: 'Optical sizing and Fold-1 framing (opsz 32 -> E_opsz 0.000, SOFT 0)', before: 'FAIL', after: 'PASS' },
    ],
    fix: 'Retired the +8 craft bonus from Conformance Hygiene, patched legacy false positives (v16, v24, v27, v38, v41, v44), added 12 computed-DOM geometry checks (t01-t12), and rebuilt designesy.org on a 4-rail Obsidian grid across Slice 1 and Wave B.',
  },
];

/** Find a case study by slug. Returns undefined if not found. */
export function getCaseStudy(slug: string): CaseStudy | undefined {
  return CASE_STUDIES.find((c) => c.slug === slug);
}