/**
 * Contract v0.5 — Compositional Craft (t01-t12), Non-Compensatory Dual-Axis
 * Composite Gate, D205-D207 Alignment Gates, +8 Lift Retirement, and 6 Legacy
 * Static Check Patches (v16, v24, v27, v38, v41, v44).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  scoreRawFromParts,
  evaluateCraftV05,
  computeDualAxisComposite,
  evaluateAlignmentGates,
  CRAFT_BAND_RANGES,
} from '../dist/index.js';

function shippedScoreArithmetic() {
  const src = readFileSync(new URL('../dist/engine.js', import.meta.url), 'utf8');
  const start = src.indexOf('function scoreArithmetic(');
  assert.ok(start >= 0, 'scoreArithmetic not found in dist/engine.js');
  let depth = 0;
  let i = src.indexOf('{', start);
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) break;
  }
  return new Function(`${src.slice(start, i + 1)}\nreturn scoreArithmetic;`)();
}

const BASE_HTML = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><title>Fixture</title>
<meta name="description" content="Contract v0.5 verification fixture.">
</head><body><main><h1>Fixture</h1><p>Body copy.</p></main></body></html>`;

// 1. Pre-facelift designesy.org telemetry fixture (2026-12-27 desktop 1440x900 dark)
const PRE_FACELIFT_DOM_METRICS = {
  scrollHeight: 8295,
  viewportHeightsTotal: 9.22,
  viewport: { width: 1440, height: 900 },
  sections: [1, 2, 3, 4, 5, 6, 7],
  boxSoup: {
    totalBoxedOrSurfaceContainers: 140,
    foldBorderedHistogram: { '1': 51, '2': 11, '3': 8, '6': 15, '7': 8, '8': 14, '9': 79 },
    dividerRulesCount: 50,
    maxBoxNestingDepth: 3,
    deeplyNestedBoxesDepth3Plus: [{}, {}, {}],
    pillsAndBadgesCount: 71,
    borderRadiiDistribution: [
      '4px', '50%', '6px', '3.552px', '8px', '9999px', '9.36px', '5.265px',
      '0px', '16px', '3.84px', '5.4px', '2px', '3.62304px', '8.1px', '12px',
    ].map((radius) => ({ radius })),
    clusteredStructuralXRailsCount: 11,
    clusteredStructuralXRails: [
      { anchorX: 122, totalCount: 42 },
      { anchorX: 144, totalCount: 16 },
      { anchorX: 485, totalCount: 4 },
      { anchorX: 520, totalCount: 2 },
      { anchorX: 524, totalCount: 4 },
      { anchorX: 543, totalCount: 3 },
      { anchorX: 620, totalCount: 2 },
      { anchorX: 712, totalCount: 6 },
      { anchorX: 732, totalCount: 2 },
      { anchorX: 927, totalCount: 3 },
      { anchorX: 941, totalCount: 2 },
    ],
    borderColorsDistribution: [
      { key: 'rgba(255, 255, 255, 0.12)', count: 94 },
      { key: 'rgb(245, 245, 247)', count: 49 },
      { key: 'rgba(255, 255, 255, 0.06)', count: 22 },
      { key: 'rgb(125, 131, 140)', count: 6 },
      { key: 'rgba(255, 255, 255, 0.22)', count: 5 },
      { key: 'rgb(160, 160, 160)', count: 4 },
      { key: 'rgb(238, 240, 243)', count: 4 },
      { key: 'rgba(255, 255, 255, 0.08)', count: 1 },
      { key: 'color(srgb 0.163505 0.634674 1 / 0.516863)', count: 1 },
    ],
  },
  typography: {
    fontFamilyElementCounts: {
      'Schibsted Grotesk': 180,
      Fraunces: 33,
      'Atkinson Hyperlegible Mono': 450,
    },
    characterCountsByFamily: {
      Fraunces: 686,
      SchibstedGrotesk: 6055,
      AtkinsonHyperlegibleMono: 3088,
    },
    monoShareOfAllTextElementsPct: 67.9,
    monoUppercaseLabelsCount: 52,
    displayToBodyRatio: 3.68,
    distinctTypeCombosCount: 77,
    textUnder12_8pxOutsideSvgCount: 0,
    textUnder12_8pxCount: 38,
    measureOver78chCount: 0,
    heroH1Computed: {
      fontSize: '73.6px',
      letterSpacing: '-1.472px',
      fontVariationSettings: '"SOFT" 40, "opsz" 32',
    },
  },
  colorAndEffects: {
    gradients: [],
    gradientsCount: 13,
    backdropFiltersCount: 3,
    boxShadows: [],
    bodyBackgroundColor: 'rgb(1, 1, 2)',
    yellowAmberLimeComputedCount: 0,
  },
  motionAndOrientation: {
    fold1InteractiveControls: [
      { rect: { top: 18 } }, { rect: { top: 18 } }, { rect: { top: 18 } },
      { rect: { top: 18 } }, { rect: { top: 18 } }, { rect: { top: 18 } },
      { rect: { top: 18 } }, { rect: { top: 442 } }, { rect: { top: 442 } },
      { rect: { top: 506 } }, { rect: { top: 546 } }, { rect: { top: 546 } },
      { rect: { top: 582 } }, { rect: { top: 836 } },
    ],
  },
  pseudoElements: {
    pseudoBordersCount: 7,
    pseudoGradients: [],
    pseudoBackdropFiltersCount: 1,
  },
};

// 2. Synthetic 45-line :root Box-Soup Canary (100.0 hygiene, 0.0 craft)
const BOX_SOUP_CANARY_DOM_METRICS = {
  scrollHeight: 4000,
  viewportHeightsTotal: 4.44,
  viewport: { width: 1440, height: 900 },
  sections: [1, 2, 3, 4],
  boxSoup: {
    totalBoxedOrSurfaceContainers: 240,
    foldBorderedHistogram: { '1': 64, '2': 58, '3': 62, '4': 56 },
    dividerRulesCount: 120,
    maxBoxNestingDepth: 4,
    deeplyNestedBoxesDepth3Plus: [{}, {}, {}, {}, {}],
    pillsAndBadgesCount: 80,
    borderRadiiDistribution: ['3px', '5px', '7px', '11px', '13px', '17px', '19px', '23px', '29px'].map((radius) => ({ radius })),
    clusteredStructuralXRailsCount: 18,
    clusteredStructuralXRails: Array.from({ length: 18 }, (_, i) => ({ anchorX: 13 + i * 47, totalCount: 3 })),
    borderColorsDistribution: [
      { key: 'rgb(245, 245, 247)', count: 90 },
      { key: 'rgba(255, 255, 255, 0.5)', count: 40 },
      { key: 'rgba(255, 255, 255, 0.3)', count: 30 },
      { key: 'rgba(255, 255, 255, 0.12)', count: 20 },
      { key: 'rgb(120, 120, 120)', count: 10 },
      { key: 'rgb(80, 80, 80)', count: 10 },
      { key: 'rgb(50, 50, 50)', count: 10 },
    ],
  },
  typography: {
    fontFamilyElementCounts: {
      'Atkinson Hyperlegible Mono': 340,
      'Schibsted Grotesk': 60,
    },
    characterCountsByFamily: {
      AtkinsonHyperlegibleMono: 8500,
      SchibstedGrotesk: 1500,
    },
    monoShareOfAllTextElementsPct: 85.0,
    monoUppercaseLabelsCount: 64,
    displayToBodyRatio: 1.4,
    distinctTypeCombosCount: 65,
    textUnder12_8pxOutsideSvgCount: 24,
    textUnder12_8pxCount: 24,
    measureOver78chCount: 6,
    heroH1Computed: {
      fontSize: '72px',
      letterSpacing: '2px',
      fontVariationSettings: '"SOFT" 80, "opsz" 12',
    },
  },
  colorAndEffects: {
    gradients: [
      {
        backgroundImage: 'linear-gradient(90deg, rgb(10, 148, 255), rgb(245, 107, 0), rgb(138, 43, 226), rgb(0, 255, 128), rgb(255, 0, 128))',
        rect: { w: 1200, h: 600 },
      },
    ],
    gradientsCount: 16,
    backdropFiltersCount: 6,
    boxShadows: [
      { boxShadow: '0px 0px 24px rgba(10, 148, 255, 0.6)' },
      { boxShadow: '0px 0px 28px rgba(245, 107, 0, 0.6)' },
      { boxShadow: '0px 0px 32px rgba(138, 43, 226, 0.6)' },
    ],
    bodyBackgroundColor: 'rgb(1, 1, 2)',
    yellowAmberLimeComputedCount: 4,
  },
  motionAndOrientation: {
    fold1InteractiveControls: Array.from({ length: 12 }, (_, i) => ({ rect: { top: 120 + i * 40 } })),
  },
  pseudoElements: {
    pseudoBordersCount: 30,
    pseudoGradients: [],
    pseudoBackdropFiltersCount: 2,
  },
};

const BOX_SOUP_CANARY_EXTRA = {
  sectionPaddingPx: [24, 24, 24],
  innerGapsPx: [24, 24, 24],
  ledgerRowBaselineSkewPx: [18.0],
  gutterStdDevPx: [12.0],
  rects: { verdictConsole: { y: 400, bottom: 1080 } },
};

// 3. Rebuilt Slice-1 designesy.org & Frontier 4-rail layout fixture (>= 90 A, 0 FAILs, D205-D207 PASS)
const FRONTIER_4RAIL_DOM_METRICS = {
  scrollHeight: 4200,
  viewportHeightsTotal: 4.67,
  viewport: { width: 1440, height: 900 },
  sections: [1, 2, 3, 4, 5],
  boxSoup: {
    totalBoxedOrSurfaceContainers: 14,
    foldBorderedHistogram: { '1': 5, '2': 4, '3': 3, '4': 2, '5': 2 },
    dividerRulesCount: 18,
    maxBoxNestingDepth: 2,
    deeplyNestedBoxesDepth3Plus: [],
    pillsAndBadgesCount: 2,
    borderRadiiDistribution: [{ radius: '0px' }, { radius: '4px' }, { radius: '8px' }, { radius: '12px' }],
    clusteredStructuralXRailsCount: 4,
    clusteredStructuralXRails: [
      { anchorX: 120, totalCount: 28 },
      { anchorX: 420, totalCount: 12 },
      { anchorX: 720, totalCount: 18 },
      { anchorX: 1020, totalCount: 10 },
    ],
    borderColorsDistribution: [
      { key: 'rgba(255, 255, 255, 0.08)', count: 16 },
      { key: 'rgba(255, 255, 255, 0.14)', count: 12 },
      { key: 'rgba(10, 148, 255, 0.4)', count: 2 },
    ],
  },
  typography: {
    fontFamilyElementCounts: {
      'Schibsted Grotesk': 160,
      Fraunces: 18,
      'Atkinson Hyperlegible Mono': 32,
    },
    characterCountsByFamily: {
      SchibstedGrotesk: 6400,
      Fraunces: 540,
      AtkinsonHyperlegibleMono: 620,
    },
    monoShareOfAllTextElementsPct: 15.2,
    monoUppercaseLabelsCount: 3,
    displayToBodyRatio: 4.0,
    distinctTypeCombosCount: 12,
    textUnder12_8pxOutsideSvgCount: 0,
    textUnder12_8pxCount: 0,
    measureOver78chCount: 0,
    heroH1Computed: {
      fontSize: '72px',
      letterSpacing: '-1.6px',
      fontVariationSettings: '"SOFT" 0, "opsz" 72',
    },
  },
  colorAndEffects: {
    gradients: [],
    gradientsCount: 0,
    backdropFiltersCount: 1,
    boxShadows: [],
    bodyBackgroundColor: 'rgb(1, 1, 2)',
    yellowAmberLimeComputedCount: 0,
  },
  motionAndOrientation: {
    fold1InteractiveControls: [
      { rect: { top: 20 } },
      { rect: { top: 20 } },
      { rect: { top: 420 } },
      { rect: { top: 420 } },
      { rect: { top: 520 } },
    ],
  },
  pseudoElements: {
    pseudoBordersCount: 4,
    pseudoGradients: [],
    pseudoBackdropFiltersCount: 0,
  },
};

const FRONTIER_4RAIL_EXTRA = {
  sectionPaddingPx: [128, 112, 128, 96, 112],
  innerGapsPx: [24, 28, 24, 32, 24],
  ledgerRowBaselineSkewPx: [0.0, 0.5, 0.0],
  gutterStdDevPx: [0.0, 0.2],
  modalBlursCount: 0,
  specimenContainersCount: 0,
  rects: { verdictConsole: { y: 120, bottom: 780 } },
  alignmentGates: {
    text_overlap_count: 0,
    topbar_center_y_spread_px: 0.5,
    verify_subgrid_row_skew_px: 0.0,
    verify_col_width_ratio: 1.0,
    card_edge_rail_drift_px: 0.0,
    hero_top_baseline_delta_px: 1.5,
    hero_top_parity_checked: true,
  },
};

describe('Contract v0.5 — Compositional Craft (t01-t12) & Non-Compensatory Gate', () => {
  it('gates Synthetic 45-line :root Box-Soup Canary (100.0 hygiene) to F (S_craft=0.0 -> 15.0 F)', () => {
    const res = evaluateCraftV05(BOX_SOUP_CANARY_DOM_METRICS, {
      extraDark: BOX_SOUP_CANARY_EXTRA,
      hygieneScore: 100.0,
      hygieneFails: 0,
    });
    assert.equal(res.counts.FAIL, 12, 'all 12 craft checks must FAIL on box-soup canary');
    assert.equal(res.S_craft_discrete, 0.0);
    assert.equal(res.grade_craft_discrete, 'F');
    assert.equal(res.composite.S_comp_discrete, 15.0);
    assert.equal(res.composite.grade_comp_discrete, 'F');
    assert.equal(res.shipGatePass, false);

    // Direct dual-axis composite check: 100 hygiene + 0 craft -> min(55, 100, 15, 65) = 15.0 F
    const comp = computeDualAxisComposite(100.0, 0.0, 100.0, 12);
    assert.equal(comp.S_comp, 15.0);
    assert.equal(comp.grade, 'F');
    assert.equal(comp.Cap_craft, 65.0);
  });

  it('scores Pre-facelift designesy.org telemetry fixture in [16.7..21.4] F -> composite [31.7..36.4] F', () => {
    const res = evaluateCraftV05(PRE_FACELIFT_DOM_METRICS, {
      extraDark: null,
      hygieneScore: 98.1,
      hygieneFails: 0,
    });
    assert.ok(res.S_craft_discrete >= 16.5 && res.S_craft_discrete <= 21.5, `discrete=${res.S_craft_discrete}`);
    assert.ok(res.S_craft_continuous >= 16.5 && res.S_craft_continuous <= 22.0, `continuous=${res.S_craft_continuous}`);
    assert.equal(res.grade_craft_discrete, 'F');
    assert.equal(res.grade_craft_continuous, 'F');
    assert.ok(res.composite.S_comp_discrete >= 31.5 && res.composite.S_comp_discrete <= 36.5, `comp_disc=${res.composite.S_comp_discrete}`);
    assert.ok(res.composite.S_comp_continuous >= 31.5 && res.composite.S_comp_continuous <= 37.0, `comp_cont=${res.composite.S_comp_continuous}`);
    assert.equal(res.composite.grade_comp_discrete, 'F');
    assert.equal(res.composite.grade_comp_continuous, 'F');
    assert.equal(res.shipGatePass, false);

    // Verify strict band invariant on every t01-t12 subscore
    for (const [cid, verdict] of Object.entries(res.verdicts)) {
      const [lo, hi] = CRAFT_BAND_RANGES[verdict];
      const sc = res.continuousSubscores[cid];
      assert.ok(sc >= lo && sc <= hi, `${cid}: ${sc} outside [${lo}, ${hi}] for ${verdict}`);
    }
  });

  it('scores Rebuilt Slice-1 & Frontier 4-rail layout >= 90 A with 0 FAILs and D205-D207 alignment PASS', () => {
    const res = evaluateCraftV05(FRONTIER_4RAIL_DOM_METRICS, {
      extraDark: FRONTIER_4RAIL_EXTRA,
      hygieneScore: 98.1,
      hygieneFails: 0,
    });
    assert.equal(res.counts.FAIL, 0);
    assert.equal(res.counts.PASS, 12);
    assert.ok(res.S_craft_continuous >= 95.0, `continuous=${res.S_craft_continuous}`);
    assert.equal(res.S_craft_discrete, 100.0);
    assert.equal(res.grade_craft_continuous, 'A');
    assert.ok(res.composite.S_comp_continuous >= 95.0);
    assert.equal(res.composite.grade_comp_continuous, 'A');
    assert.equal(res.alignmentGates.evaluated, true);
    assert.equal(res.alignmentGates.pass, true);
    assert.equal(res.shipGatePass, true);
  });

  it('enforces D205-D207 alignment/overlap gates and blocks shipGatePass on any drift or collision', () => {
    assert.equal(evaluateAlignmentGates({ text_overlap_count: 1 }).pass, false);
    assert.equal(evaluateAlignmentGates({ topbar_center_y_spread_px: 2.0 }).pass, false);
    assert.equal(evaluateAlignmentGates({ verify_subgrid_row_skew_px: 1.5 }).pass, false);
    assert.equal(evaluateAlignmentGates({ verify_col_width_ratio: 1.08 }).pass, false);
    assert.equal(evaluateAlignmentGates({ card_edge_rail_drift_px: 1.5 }).pass, false);
    assert.equal(evaluateAlignmentGates({ hero_top_delta_px: 5.0, hero_top_parity_checked: true }).pass, false);

    const drifted = evaluateCraftV05(FRONTIER_4RAIL_DOM_METRICS, {
      extraDark: {
        ...FRONTIER_4RAIL_EXTRA,
        alignmentGates: { ...FRONTIER_4RAIL_EXTRA.alignmentGates, card_edge_rail_drift_px: 2.0 },
      },
      hygieneScore: 98.1,
    });
    assert.equal(drifted.alignmentGates.pass, false);
    assert.equal(drifted.shipGatePass, false);
  });
});

describe('Contract v0.5 — Retirement of +8 Originality Inflation', () => {
  it('39 PASS + 3 WARN (cadence) reports 98.1, never inflated to 100.0 by +8 originality points', () => {
    const scoreArithmetic = shippedScoreArithmetic();
    // Exact designesy.org category distribution: 39 PASS + 3 WARN in cadence (13 cadence checks total)
    const checks = [
      ...Array.from({ length: 10 }, (_, i) => ({ id: `cad-p-${i}`, category: 'cadence', status: 'PASS' })),
      ...Array.from({ length: 3 }, (_, i) => ({ id: `cad-w-${i}`, category: 'cadence', status: 'WARN' })),
      ...Array.from({ length: 7 }, (_, i) => ({ id: `a11y-${i}`, category: 'accessibility', status: 'PASS' })),
      ...Array.from({ length: 2 }, (_, i) => ({ id: `sem-${i}`, category: 'semantic', status: 'PASS' })),
      ...Array.from({ length: 5 }, (_, i) => ({ id: `mot-${i}`, category: 'motion', status: 'PASS' })),
      ...Array.from({ length: 2 }, (_, i) => ({ id: `tok-${i}`, category: 'tokens', status: 'PASS' })),
      ...Array.from({ length: 2 }, (_, i) => ({ id: `takt-${i}`, category: 'takt', status: 'PASS' })),
      ...Array.from({ length: 2 }, (_, i) => ({ id: `poise-${i}`, category: 'poise', status: 'PASS' })),
      ...Array.from({ length: 2 }, (_, i) => ({ id: `id-${i}`, category: 'identity', status: 'PASS' })),
      { id: 'int-0', category: 'interaction', status: 'PASS' },
      { id: 'sec-0', category: 'security', status: 'PASS' },
      { id: 'spec-0', category: 'spec', status: 'PASS' },
      ...Array.from({ length: 4 }, (_, i) => ({ id: `copy-${i}`, category: 'copywriting', status: 'PASS' })),
    ];
    assert.equal(checks.filter((c) => c.status === 'PASS').length, 39);
    assert.equal(checks.filter((c) => c.status === 'WARN').length, 3);
    const res = scoreArithmetic(checks, 0, 8);
    assert.equal(res.score, 98.1, '39 PASS + 3 WARN must stay 98.1, never 100.0');
    assert.equal(res.categoryScores.cadence.score, 88.5);
  });

  it('retains originality as diagnostic metadata in scoreRawFromParts without inflating score', async () => {
    const css = `:root { --paper: #010102; --ink: #f5f5f7; --signal: #0a94ff; --duration-quick: 120ms; }
      @keyframes rise { from { opacity: 0; } to { opacity: 1; } }
      .a { transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1); font-size: clamp(1rem, 2vw, 2rem); }`;
    const r = await scoreRawFromParts({ html: BASE_HTML, css, scope: 'contract', offline: true });
    assert.ok(r.originality.points > 0, 'originality metadata is preserved');
    assert.ok(r.originality.signals.length > 0);
    assert.ok(r.score < 100, 'score is not inflated to 100 by originality points');
  });
});

describe('Contract v0.5 — 6 Legacy Static Check Patches (v16, v24, v27, v38, v41, v44)', () => {
  it('v27: excludes Stripe/Linear mock-UI <input> specimens (disabled, readonly, tabindex=-1, aria-hidden, data-contract-specimen)', async () => {
    const mockHtml = `<!doctype html><html lang="en"><head><title>Mock</title><meta name="description" content="Mock"></head>
      <body><main><h1>Mock</h1>
        <input type="text" disabled value="4242">
        <input type="text" readonly value="12/28">
        <input type="text" tabindex="-1" value="CVC">
        <input type="text" aria-hidden="true" value="name">
        <div aria-hidden="true"><input type="email" value="sample"></div>
        <div data-contract-specimen><input type="search" value="issues"></div>
      </main></body></html>`;
    const css = `.mock-ui input { font-size: 12px; }`;
    const r = await scoreRawFromParts({ html: mockHtml, css, scope: 'universal', offline: true });
    const v27 = r.checks.find((c) => c.id === 'v27');
    assert.equal(v27.status, 'SKIP', 'specimen-only mock inputs must SKIP instead of triggering 70 C a11y floor');

    // Specimen CSS selector rule is also ignored when a real interactive input exists with a 16px floor
    const mixedHtml = `<!doctype html><html lang="en"><head><title>Mixed</title><meta name="description" content="Mixed"></head>
      <body><main><h1>Mixed</h1><input type="email"><div data-contract-specimen><input type="text"></div></main></body></html>`;
    const mixedCss = `input { font-size: 16px; } [data-contract-specimen] input { font-size: 11px; }`;
    const rMixed = await scoreRawFromParts({ html: mixedHtml, css: mixedCss, scope: 'universal', offline: true });
    assert.equal(rMixed.checks.find((c) => c.id === 'v27').status, 'PASS');
  });

  it('v38: exempts <nav> and disclosure trigger buttons (aria-expanded, aria-haspopup, role=tab) on Stripe/Linear mega-menus', async () => {
    const navHtml = `<!doctype html><html lang="en"><head><title>Nav</title><meta name="description" content="Nav"></head>
      <body>
        <header><nav>
          <button type="button" aria-expanded="false">Products</button>
          <button type="button" aria-haspopup="menu">Solutions</button>
          <button type="button">Developers</button>
          <button type="button" role="tab">Resources</button>
        </nav></header>
        <main><h1>Home</h1><button type="button">Start building</button></main>
      </body></html>`;
    const r = await scoreRawFromParts({ html: navHtml, css: '', scope: 'universal', offline: true });
    assert.equal(r.checks.find((c) => c.id === 'v38').status, 'PASS');
  });

  it('v44: guards against GOV.UK self-paired identical fg === bg token aliases (WARN instead of 65 D FAIL)', async () => {
    const govukCss = `:root { --govuk-success-colour: #0f7a52; --paper: #ffffff; }
      body { background: var(--paper); }
      .govuk-panel--confirmation { background-color: var(--govuk-success-colour); color: var(--govuk-success-colour); }`;
    const r = await scoreRawFromParts({ html: BASE_HTML, css: govukCss, scope: 'universal', offline: true });
    const v44 = r.checks.find((c) => c.id === 'v44');
    assert.equal(v44.status, 'WARN', 'self-paired fg===bg token alias must WARN, not hard-cap at 65 D');
    assert.match(v44.detail, /self-paired/i);
  });

  it('v16: genuinely FAILs and fires ceiling 70 when root html/:root font-size < 16px', async () => {
    const badRootCss = `html { font-size: 62.5%; } body { font-size: 1.6rem; } p { font-size: 1.4rem; }`;
    const r = await scoreRawFromParts({ html: BASE_HTML, css: badRootCss, scope: 'contract', offline: true });
    const v16 = r.checks.find((c) => c.id === 'v16');
    assert.equal(v16.status, 'FAIL');
    assert.match(v16.detail, /10px < 16px/);
    assert.ok(r.score <= 70, `v16 FAIL must enforce 70 ceiling, got ${r.score}`);
  });

  it('v24: reads SKIP when static CSS has no explicit min-height/min-width, and genuinely FAILs below 24px (ceiling 75)', async () => {
    const noMinHeight = await scoreRawFromParts({ html: BASE_HTML, css: 'button { padding: 12px 20px; }', scope: 'universal', offline: true });
    assert.equal(noMinHeight.checks.find((c) => c.id === 'v24').status, 'SKIP');

    const tinyTarget = await scoreRawFromParts({ html: BASE_HTML, css: 'button { min-height: 18px; }', scope: 'contract', offline: true });
    assert.equal(tinyTarget.checks.find((c) => c.id === 'v24').status, 'FAIL');
    assert.ok(tinyTarget.score <= 75, `v24 FAIL must enforce 75 ceiling, got ${tinyTarget.score}`);
  });

  it('v41: caps exempted .eyebrow uppercase labels instead of unlimited exemption', async () => {
    const eyebrows = Array.from({ length: 12 }, (_, i) => `<p class="eyebrow">SECTION LABEL ${i}</p>`).join('');
    const html = `<!doctype html><html lang="en"><head><title>Caps</title><meta name="description" content="Caps"></head>
      <body><main><section><h1>Title</h1>${eyebrows}</section></main></body></html>`;
    const r = await scoreRawFromParts({ html, css: '', scope: 'contract', offline: true });
    assert.equal(r.checks.find((c) => c.id === 'v41').status, 'WARN');
  });
});
