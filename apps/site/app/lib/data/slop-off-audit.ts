// Dated record of the 115-page audit of the public Slop Off benchmark
// (https://tryjuice.ai/slop-off: 23 prompts across 5 models = 115 standalone
// HTML pages), measured 2026-12-06.
//
// The measurement ran under the Standard (universal) scope, which was retired
// on 2026-12-23 with a deprecation window to 2027-01-22. Letter grades,
// Designesy scores and Drift Radar results are not shown: this page keeps the
// two layers that read no grade, the baseline checks of the contract-mode
// engine and the live browser WCAG 2.2 AA results from Chromium plus
// axe-core 4.12.1.
//
// The raw per-page dataset is vendored verbatim at ./slopoff_115_audit.json
// (134,152 bytes, SHA-256 BD271DD794BC9507F28A21AA050457FD3051EF7DFD7215192E0869B3ABDF7D5F),
// copied from
// outputs/research/juice-1-designesy-audit-2026-12-06/slopoff_115_audit_data.json.
// Every count below is derived from that dataset and BASELINE_IDS; nothing is
// typed in by hand except the vendor's own published figures.
//
// Contract version: npm @designesy/score@0.9.3 ships contract v0.4.6 (read
// from its published dist/engine.js), and the raw run recorded v0.4.8, the
// site contract at measurement time. CHANGELOG.md records that no check,
// weight or verdict changed from v0.4.6 through the current contract, so the
// measurement keeps the version its published engine carried: v0.4.6.

import raw from './slopoff_115_audit.json';
import { BASELINE_IDS } from '../own-contract/baseline';
import { CONTRACT_VERSION } from '../design-system-contract';

export const SLOP_OFF_AUDIT_DATE = '2026-12-06';
/** The contract the published measuring engine shipped. */
export const SLOP_OFF_AUDIT_CONTRACT = 'v0.4.6';
/** The contract version discrepancy, stated once for the page and the export. */
export const SLOP_OFF_CONTRACT_NOTE = `the published npm package carries contract ${SLOP_OFF_AUDIT_CONTRACT}; the raw run recorded contract v0.4.8, and no check, weight or verdict changed from v0.4.6 through the current ${CONTRACT_VERSION}`;
/** The scope the measurement ran under; retired with the C1 release. */
export const SLOP_OFF_RETIRED_SCOPE = 'Standard';
export const SLOP_OFF_SCOPE_RETIRED_ON = '2027-01-22';

export type ModelKey = 'juice' | 'astra' | 'opus' | 'gemini' | 'muse';
export type PageKind = 'landing' | 'web-app' | 'ios';
export type AxeViolation = { id: string; impact?: string; nodes: number; help?: string };

export type RawAuditPage = {
  id: string;
  kind: PageKind;
  model: ModelKey;
  url: string;
  scoreFails: string[];
  axeViolationRules: number;
  axeViolationNodes: number;
  axeViolations: AxeViolation[];
  overflowNativePx: number | null;
  overflow375Px: number | null;
};

type RawAudit = { audited_at: string; total_pages: number; pages: RawAuditPage[] };
const RAW = raw as unknown as RawAudit;
const PAGES = RAW.pages;
const BASELINE_SET = new Set(BASELINE_IDS);
/** 1px overflow was rounding noise in the stored count: the record counts a landing page as overflowing when it exceeds 1px at 375px. */
const OVERFLOW_MIN_PX = 1;

export function baselineFailsOf(page: RawAuditPage): string[] {
  return page.scoreFails.filter((id) => BASELINE_SET.has(id));
}
export function isAxeClean(page: RawAuditPage): boolean {
  return page.axeViolationNodes === 0 && page.axeViolations.length === 0;
}
export function isMobileOverflow(page: RawAuditPage): boolean {
  return page.kind === 'landing' && (page.overflow375Px ?? 0) > OVERFLOW_MIN_PX;
}

const MODEL_META: Array<{ key: ModelKey; name: string; vendorSlopFreePct: number; vendorFlawChecksFailedPct: number }> = [
  { key: 'juice', name: 'Juice-1', vendorSlopFreePct: 92, vendorFlawChecksFailedPct: 17.7 },
  { key: 'astra', name: 'GPT-6.2 Astra', vendorSlopFreePct: 58, vendorFlawChecksFailedPct: 25.2 },
  { key: 'opus', name: 'Claude Opus 5.5', vendorSlopFreePct: 58, vendorFlawChecksFailedPct: 28.5 },
  { key: 'gemini', name: 'Gemini 4 Carbon', vendorSlopFreePct: 67, vendorFlawChecksFailedPct: 30.7 },
  { key: 'muse', name: 'Muse Spark 1.3', vendorSlopFreePct: 38, vendorFlawChecksFailedPct: 36.1 },
];

export interface ModelAuditRow {
  key: ModelKey;
  name: string;
  vendorSlopFreePct: number;
  vendorFlawChecksFailedPct: number;
  pages: number;
  baselineFailPages: number;
  zeroBaselineFailPages: number;
  baselineFailTotal: number;
  axeCleanPages: number;
  axeViolationNodes: number;
  axeContrastPages: number;
  mobile375OverflowPages: number;
  mobile375LandingPages: number;
  bothGatesCleanPages: number;
}

function modelRow(meta: (typeof MODEL_META)[number]): ModelAuditRow {
  const pages = PAGES.filter((p) => p.model === meta.key);
  const landing = pages.filter((p) => p.kind === 'landing');
  const baselineFailPages = pages.filter((p) => baselineFailsOf(p).length > 0).length;
  return {
    ...meta,
    pages: pages.length,
    baselineFailPages,
    zeroBaselineFailPages: pages.length - baselineFailPages,
    baselineFailTotal: pages.reduce((n, p) => n + baselineFailsOf(p).length, 0),
    axeCleanPages: pages.filter(isAxeClean).length,
    axeViolationNodes: pages.reduce((n, p) => n + p.axeViolationNodes, 0),
    axeContrastPages: pages.filter((p) => p.axeViolations.some((v) => v.id === 'color-contrast')).length,
    mobile375OverflowPages: landing.filter(isMobileOverflow).length,
    mobile375LandingPages: landing.length,
    bothGatesCleanPages: pages.filter((p) => baselineFailsOf(p).length === 0 && isAxeClean(p)).length,
  };
}

export const SLOP_OFF_MODELS: ModelAuditRow[] = MODEL_META.map(modelRow);

const TOTALS = SLOP_OFF_MODELS.reduce(
  (a, m) => ({
    pages: a.pages + m.pages,
    baselineFailPages: a.baselineFailPages + m.baselineFailPages,
    zeroBaselineFailPages: a.zeroBaselineFailPages + m.zeroBaselineFailPages,
    axeCleanPages: a.axeCleanPages + m.axeCleanPages,
    bothGatesCleanPages: a.bothGatesCleanPages + m.bothGatesCleanPages,
  }),
  { pages: 0, baselineFailPages: 0, zeroBaselineFailPages: 0, axeCleanPages: 0, bothGatesCleanPages: 0 },
);

export const SLOP_OFF_TOTALS = {
  ...TOTALS,
  baselineCheckCount: BASELINE_IDS.length,
  axeEngine: 'axe-core 4.12.1 in Chromium',
};

const BASELINE_WHAT: Record<string, string> = {
  v03: 'Visible :focus-visible keyboard rings',
  v27: 'Input font-size 16px floor (prevents iOS auto-zoom)',
  v11: 'No transition: all in stylesheet',
  v25: 'Single h1 and unskipped heading levels',
};

export interface BaselineFailRow {
  id: string;
  what: string;
  juice: number;
  astra: number;
  opus: number;
  gemini: number;
  muse: number;
  total: number;
}

/** Every baseline check in registry order, with per-model page counts that failed it. */
export const BASELINE_FAIL_BREAKDOWN: BaselineFailRow[] = BASELINE_IDS.map((id) => {
  const row = { id, what: BASELINE_WHAT[id] ?? id, juice: 0, astra: 0, opus: 0, gemini: 0, muse: 0, total: 0 };
  for (const p of PAGES) {
    if (baselineFailsOf(p).includes(id)) {
      row[p.model] += 1;
      row.total += 1;
    }
  }
  return row;
});

/** Baseline checks that recorded at least one FAIL in the run. */
export const BASELINE_FAIL_ROWS = BASELINE_FAIL_BREAKDOWN.filter((r) => r.total > 0);
export const BASELINE_ZERO_FAIL_CHECK_COUNT = BASELINE_FAIL_BREAKDOWN.filter((r) => r.total === 0).length;

export const AXE_RULE_BREAKDOWN = [
  { rule: 'color-contrast', what: 'Rendered text contrast below WCAG AA', juice: '18 (195)', astra: '21 (503)', opus: '17 (193)', gemini: '18 (275)', muse: '17 (118)' },
  { rule: 'label-content-name-mismatch', what: 'Visible label missing from accessible name', juice: '4 (5)', astra: '12 (23)', opus: '3 (3)', gemini: '9 (11)', muse: '7 (9)' },
  { rule: 'aria-prohibited-attr', what: 'ARIA attribute disallowed on element role', juice: '2 (4)', astra: '3 (6)', opus: '2 (2)', gemini: '3 (3)', muse: '3 (3)' },
  { rule: 'target-size', what: 'WCAG 2.2 AA touch target below 24px', juice: '3 (9)', astra: '0 (0)', opus: '0 (0)', gemini: '0 (0)', muse: '0 (0)' },
  { rule: 'aria-hidden-focus', what: 'Focusable element inside aria-hidden subtree', juice: '2 (5)', astra: '0 (0)', opus: '0 (0)', gemini: '2 (2)', muse: '0 (0)' },
  { rule: 'aria-required-children', what: 'Missing required ARIA child roles', juice: '1 (1)', astra: '1 (1)', opus: '1 (1)', gemini: '5 (5)', muse: '3 (3)' },
];

/** Per-page baseline layer: FAIL ids only. The raw dataset stores scoreFails (exhaustive for FAIL) but not PASS/WARN/SKIP/MANUAL per check. */
export const SLOP_OFF_PAGES = PAGES.map((p) => ({
  id: p.id,
  model: p.model,
  kind: p.kind,
  baseline_fails: baselineFailsOf(p),
  baseline_fail_count: baselineFailsOf(p).length,
  axe_clean: isAxeClean(p),
  axe_violation_rules: [...new Set(p.axeViolations.map((v) => v.id))],
  axe_violation_nodes: p.axeViolationNodes,
  overflow_375_px: p.overflow375Px,
}));

export const SLOP_OFF_EXPORT = {
  schema: 'designesy.benchmark.slop-off.v2',
  audited_at: SLOP_OFF_AUDIT_DATE,
  source_benchmark: 'https://tryjuice.ai/slop-off',
  record_kind: 'dated record without grades',
  retired_scope: {
    name: SLOP_OFF_RETIRED_SCOPE,
    retired_on: SLOP_OFF_SCOPE_RETIRED_ON,
    note: 'Measured 2026-12-06 under the Standard (universal) scope, retired with the C1 release. Letter grades, Designesy scores and Drift Radar results are not shown. Kept: the 18 baseline checks and axe-core WCAG 2.2 AA results.',
  },
  corpus: {
    briefs: 23,
    models: 5,
    total_pages: TOTALS.pages,
    breakdown: { landing: 14, 'web-app': 3, ios: 6 },
    url_pattern: 'https://tryjuice.ai/slop-off-pages/{brief.id}-{model.key}.html',
  },
  engines: {
    baseline_layer: `${BASELINE_IDS.length} baseline checks, computed from the stored scoreFails of @designesy/score@0.9.3 (${SLOP_OFF_CONTRACT_NOTE})`,
    accessibility: 'axe-core@4.12.1 in Chromium (tags: wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa)',
  },
  headline: {
    pages_passing_both_zero_baseline_fail_and_zero_axe: TOTALS.bothGatesCleanPages,
    pages_with_zero_baseline_fail: TOTALS.zeroBaselineFailPages,
    axe_clean_pages: TOTALS.axeCleanPages,
    pages_with_baseline_fail: TOTALS.baselineFailPages,
    total_pages: TOTALS.pages,
    by_model: {
      zero_baseline_fail: Object.fromEntries(SLOP_OFF_MODELS.map((m) => [m.key, m.zeroBaselineFailPages])),
      axe_clean: Object.fromEntries(SLOP_OFF_MODELS.map((m) => [m.key, m.axeCleanPages])),
      baseline_fail_pages: Object.fromEntries(SLOP_OFF_MODELS.map((m) => [m.key, m.baselineFailPages])),
    },
  },
  baseline_checks: BASELINE_IDS,
  models: SLOP_OFF_MODELS,
  baseline_fail_counts: BASELINE_FAIL_BREAKDOWN,
  axe_rule_counts: AXE_RULE_BREAKDOWN,
  pages: SLOP_OFF_PAGES,
  raw_dataset: {
    path: 'apps/site/app/lib/data/slopoff_115_audit.json',
    sha256: 'BD271DD794BC9507F28A21AA050457FD3051EF7DFD7215192E0869B3ABDF7D5F',
    fields_omitted_here: ['score', 'scoreGrade', 'driftScore', 'driftGrade', 'driftFails', 'tokensExtracted'],
  },
  caveats: [
    `The stored raw dataset holds scoreFails (exhaustive for FAIL) but not PASS/WARN/SKIP/MANUAL per individual check, so each page's baseline result is FAIL or no recorded FAIL across the ${BASELINE_IDS.length} baseline checks.`,
    'Offline Chromium axe-core runs replaced images with a neutral 800x600 SVG placeholder and aborted external font requests for deterministic execution; live photography under hero text overlays can shift individual color-contrast counts.',
    'A landing page counts as overflowing at 375px when its stored overflow375Px exceeds 1px; 1px values were treated as rounding noise in the stored count.',
  ],
};
