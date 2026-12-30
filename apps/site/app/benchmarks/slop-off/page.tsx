import type { Metadata } from 'next';
import Link from 'next/link';
import '../../waveb.css';
import './slop-off.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { unbroken } from '../../lib/data/unbroken';
import { BASELINE_IDS } from '../../lib/own-contract/baseline';
import { FIDELITY_IDS } from '../../lib/own-contract/formula';
import {
  SLOP_OFF_AUDIT_DATE,
  SLOP_OFF_AUDIT_CONTRACT,
  SLOP_OFF_CONTRACT_NOTE,
  SLOP_OFF_RETIRED_SCOPE,
  SLOP_OFF_SCOPE_RETIRED_ON,
  SLOP_OFF_MODELS,
  SLOP_OFF_TOTALS,
  BASELINE_FAIL_ROWS,
  BASELINE_FAIL_BREAKDOWN,
  BASELINE_ZERO_FAIL_CHECK_COUNT,
  AXE_RULE_BREAKDOWN,
  SLOP_OFF_PAGES,
} from '../../lib/data/slop-off-audit';
import { SlopOffPagesTable } from './slop-off-table';

const MODEL_ORDER = ['juice', 'astra', 'opus', 'gemini', 'muse'] as const;
const zeroBaselineByModel = MODEL_ORDER.map((k) => SLOP_OFF_MODELS.find((m) => m.key === k)?.zeroBaselineFailPages ?? 0);
const axeCleanByModel = MODEL_ORDER.map((k) => SLOP_OFF_MODELS.find((m) => m.key === k)?.axeCleanPages ?? 0);

export const metadata: Metadata = pageMeta({
  title: 'Slop Off 115-page deterministic audit',
  description: `All 115 public one-shot HTML pages from MagicPath Slop Off (23 prompts across 5 models), measured ${SLOP_OFF_AUDIT_DATE} under the Standard scope, retired ${SLOP_OFF_SCOPE_RETIRED_ON}. Dated record: zero of 115 pages pass both zero baseline-check FAILs and zero axe-core 4.12.1 WCAG 2.2 AA violations; ${SLOP_OFF_TOTALS.zeroBaselineFailPages} pages have zero baseline FAILs and ${SLOP_OFF_TOTALS.axeCleanPages} are axe-clean, none both.`,
  path: '/benchmarks/slop-off',
  ogTitle: 'Slop Off 115-page audit · Designesy',
  ogDescription:
    'Taste generates. Contracts verify. Dated 2026-12-06 record, no grades: 0 of 115 one-shot AI UI pages across Juice-1, GPT-6.2 Astra, Claude Opus 5.5, Gemini 4 Carbon, and Muse Spark 1.3 pass both zero baseline-check FAILs and zero WCAG 2.2 AA violations.',
  twitterDescription: '115-page deterministic audit · designesy.org/benchmarks/slop-off',
});

const METHODOLOGY = [
  {
    what: 'Corpus',
    where:
      'All 115 public HTML files at tryjuice.ai/slop-off-pages/{brief.id}-{model.key}.html (14 landing pages, 3 web apps, 6 iOS screens across 5 models), fetched HTTP 200 on 2026-12-06 with inline style blocks and zero Tailwind CDN dependencies.',
  },
  {
    what: 'Baseline layer & contract versions',
    where: `Measured with @designesy/score 0.9.3 (which shipped historical contract ${SLOP_OFF_AUDIT_CONTRACT}) under the ${SLOP_OFF_RETIRED_SCOPE} scope, retired ${SLOP_OFF_SCOPE_RETIRED_ON}. Historical audit record: ${SLOP_OFF_CONTRACT_NOTE}. Live site contract is ${CONTRACT_VERSION}; the ${BASELINE_IDS.length} baseline checks are identical across all three versions.`,
  },
  {
    what: 'Browser WCAG 2.2 AA',
    where:
      'Headless Chromium running axe-core 4.12.1 with tags wcag2a, wcag2aa, wcag21a, wcag21aa, and wcag22aa at native benchmark viewports (1440x1800 landing, 1440x1100 web app, 393x852 iOS) plus 375px mobile overflow checks on all 14 landing pages.',
  },
  {
    what: 'Offline image note',
    where:
      'Chromium runs substituted a neutral 800x600 SVG placeholder for images and aborted external font requests so all 115 runs execute deterministically. Live photography underneath hero text can shift individual contrast counts.',
  },
  {
    what: 'Benchmark photography asymmetry',
    where:
      'In the public Slop Off HTML files, 21 of 23 Juice-1 pages reference curated local photos via a proprietary juice-photo: URI rewritten by the host viewer; 0 of 92 competitor pages use juice-photo: (19 Astra, 19 Muse, 14 Gemini, and 10 Opus pages link external Unsplash URLs).',
  },
  {
    what: 'Raw dataset',
    where:
      'The raw per-page dataset (115 pages, one object each) is vendored in the repository at apps/site/app/lib/data/slopoff_115_audit.json and its SHA-256 is recorded in the machine export. It stores scoreFails (exhaustive for FAIL) but not PASS, WARN, SKIP or MANUAL per individual check.',
  },
  {
    what: 'Machine export',
    where: 'Dated JSON summary with per-page baseline and axe results served with CORS at /benchmarks/slop-off.json.',
  },
];

export default function SlopOffAuditPage() {
  return (
    <>
      <Topbar />
      <main id="main-content" data-pagefind-body className="wb-page slop-off-page">
        <section className="wb-hero">
          <div className="wb-label">
            Benchmarks · dated {SLOP_OFF_AUDIT_DATE} · historical audit contract v0.4.8 (live site {CONTRACT_VERSION})
          </div>
          <h1 className="wb-h1">Slop Off 115-page audit</h1>
          <p className="wb-lede">
            All 115 public one-shot HTML pages from MagicPath&rsquo;s Slop Off
            benchmark (23 prompts across 5 models), measured {SLOP_OFF_AUDIT_DATE}.
            Zero of 115 pages pass both zero baseline-check FAILs and zero WCAG
            2.2 AA violations.
          </p>
          <div className="wb-actions">
            <Link href="/docs/mcp" className="wb-btn wb-btn--primary">
              Install the MCP gate
            </Link>
            <a href="/benchmarks/slop-off.json" className="wb-btn wb-btn--secondary">
              Download JSON dataset
            </a>
          </div>
        </section>

        <section className="wb-section" aria-label="Headline audit findings">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Pages audited</p>
              <p className="wb-figure">115</p>
              <p className="wb-note">23 paired prompts across 5 frontier models.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Pass both gates</p>
              <p className="wb-figure">0 of 115</p>
              <p className="wb-note">Zero pages clear baseline checks and WCAG 2.2 AA together.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Zero baseline FAILs</p>
              <p className="wb-figure">{SLOP_OFF_TOTALS.zeroBaselineFailPages} of 115</p>
              <p className="wb-note">{SLOP_OFF_TOTALS.baselineFailPages} pages carry at least one baseline FAIL.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">WCAG 2.2 AA clean</p>
              <p className="wb-figure">{SLOP_OFF_TOTALS.axeCleanPages} of 115</p>
              <p className="wb-note">Measured in headless Chromium with axe-core 4.12.1.</p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="so-master-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="so-master-h">
              Five models across 115 pages
            </h2>
            <p className="wb-note">
              23 paired prompts per model, measured {SLOP_OFF_AUDIT_DATE}; the{' '}
              {SLOP_OFF_RETIRED_SCOPE} scope was retired {SLOP_OFF_SCOPE_RETIRED_ON},
              so letter grades are omitted.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Five models summary">
            <table className="wb-table">
              <caption className="sr-only">
                Five models across vendor slop-free percentage, baseline-check failing pages, axe-core WCAG 2.2 AA, and 375px mobile overflow.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  <th scope="col" className="is-num">Vendor</th>
                  <th scope="col" className="is-num">Baseline-fail pages</th>
                  <th scope="col" className="is-num">axe clean (pages/nodes)</th>
                  <th scope="col" className="is-num">375px overflow</th>
                </tr>
              </thead>
              <tbody>
                {SLOP_OFF_MODELS.map((m) => (
                  <tr key={m.key}>
                    <th scope="row">{unbroken(m.name)}</th>
                    <td className="is-num">{m.vendorSlopFreePct}%</td>
                    <td className="is-num">{m.baselineFailPages} of {m.pages}</td>
                    <td className="is-num">{m.axeCleanPages}/{m.pages} ({m.axeViolationNodes})</td>
                    <td className="is-num">{m.mobile375OverflowPages}/{m.mobile375LandingPages}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="wb-prose">
            Zero of 115 pages across all five models pass both zero
            baseline-check FAILs and zero axe-core 4.12.1 WCAG 2.2 AA
            violations. {SLOP_OFF_TOTALS.zeroBaselineFailPages} pages have zero
            baseline FAILs (Juice {zeroBaselineByModel[0]}, Astra{' '}
            {zeroBaselineByModel[1]}, Opus {zeroBaselineByModel[2]}, Gemini{' '}
            {zeroBaselineByModel[3]}, Muse {zeroBaselineByModel[4]});{' '}
            {SLOP_OFF_TOTALS.axeCleanPages} pages are axe-clean (Juice{' '}
            {axeCleanByModel[0]}, Astra {axeCleanByModel[1]}, Opus{' '}
            {axeCleanByModel[2]}, Gemini {axeCleanByModel[3]}, Muse{' '}
            {axeCleanByModel[4]}); none is both.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="so-fails-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="so-fails-h">
              Baseline checks that failed, by model
            </h2>
            <p className="wb-note">
              Pages failing each baseline check out of 23 per model ({BASELINE_IDS.length} baseline checks; historical {SLOP_OFF_RETIRED_SCOPE} scope).
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Baseline check fails">
            <table className="wb-table">
              <caption className="sr-only">
                Baseline-check FAIL counts per model out of 23 pages.
              </caption>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Check</th>
                  <th scope="col" className="is-num">Juice</th>
                  <th scope="col" className="is-num">Astra</th>
                  <th scope="col" className="is-num">Opus</th>
                  <th scope="col" className="is-num">Gem 4</th>
                  <th scope="col" className="is-num">Muse</th>
                </tr>
              </thead>
              <tbody>
                {BASELINE_FAIL_ROWS.map((r) => (
                  <tr key={r.id}>
                    <th scope="row" className="wb-mono">{r.id}</th>
                    <td>{unbroken(r.what)}</td>
                    <td className="is-num">{r.juice}</td>
                    <td className="is-num">{r.astra}</td>
                    <td className="is-num">{r.opus}</td>
                    <td className="is-num">{r.gemini}</td>
                    <td className="is-num">{r.muse}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="wb-prose">
            {SLOP_OFF_TOTALS.baselineFailPages} of 115 pages carry at least one
            baseline FAIL; {SLOP_OFF_TOTALS.zeroBaselineFailPages} carry none.
            The other {BASELINE_ZERO_FAIL_CHECK_COUNT} baseline checks recorded
            zero FAILs across all 115 pages. Juice-1&rsquo;s{' '}
            {SLOP_OFF_MODELS[0].baselineFailPages} failing pages carry{' '}
            {SLOP_OFF_MODELS[0].baselineFailTotal} baseline FAILs in all:{' '}
            {BASELINE_FAIL_BREAKDOWN.find((r) => r.id === 'v03')?.juice} omit
            visible keyboard focus rings (v03),{' '}
            {BASELINE_FAIL_BREAKDOWN.find((r) => r.id === 'v27')?.juice} set
            form inputs below the 16px iOS Safari auto-zoom floor (v27), and{' '}
            {BASELINE_FAIL_BREAKDOWN.find((r) => r.id === 'v11')?.juice} use
            transition: all (v11).
          </p>
        </section>

        <section className="wb-section" aria-labelledby="so-axe-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="so-axe-h">
              Live browser WCAG 2.2 AA violations
            </h2>
            <p className="wb-note">
              Pages failing (total DOM nodes) in Chromium with axe-core 4.12.1.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="WCAG 2.2 AA violations">
            <table className="wb-table">
              <caption className="sr-only">
                Top axe-core 4.12.1 WCAG 2.2 AA violation rules by model (pages and DOM nodes).
              </caption>
              <thead>
                <tr>
                  <th scope="col">Rule</th>
                  <th scope="col">What it catches</th>
                  <th scope="col" className="is-num">Juice</th>
                  <th scope="col" className="is-num">Astra</th>
                  <th scope="col" className="is-num">Opus</th>
                  <th scope="col" className="is-num">Gem 4</th>
                  <th scope="col" className="is-num">Muse</th>
                </tr>
              </thead>
              <tbody>
                {AXE_RULE_BREAKDOWN.map((r) => (
                  <tr key={r.rule}>
                    <th scope="row" className="wb-mono">{r.rule}</th>
                    <td>{unbroken(r.what)}</td>
                    <td className="is-num">{r.juice}</td>
                    <td className="is-num">{r.astra}</td>
                    <td className="is-num">{r.opus}</td>
                    <td className="is-num">{r.gemini}</td>
                    <td className="is-num">{r.muse}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="wb-prose">
            Twenty-one of 23 Juice-1 pages fail live WCAG 2.2 AA checks (224 DOM
            nodes, 18 pages failing color contrast). Juice-1 is the sole model
            failing WCAG 2.2 AA target-size (3 pages, 9 nodes), while clearing
            form labels, button names, image alt attributes, and link names with
            zero violations across all 23 pages.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="so-pages-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="so-pages-h">
              Per-page baseline results
            </h2>
            <p className="wb-note">
              Filter all 115 pages by model or surface type, browse 15 rows per
              page, or expand all 115 rows at once.
            </p>
          </div>
          <SlopOffPagesTable pages={SLOP_OFF_PAGES} />
          <p className="wb-prose">
            A baseline check is recorded as FAIL when its id appears in the
            page&rsquo;s stored scoreFails and belongs to the{' '}
            {BASELINE_IDS.length} baseline checks. The stored dataset does not
            carry PASS, WARN, SKIP or MANUAL per individual check, so
            &ldquo;none&rdquo; means no recorded baseline FAIL.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="so-meth-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="so-meth-h">
              Methodology and reproducibility
            </h2>
            <p className="wb-note">
              Fixed conditions so any team can re-derive every number from the
              public files and the vendored dataset.
            </p>
          </div>
          <dl className="wb-grid-2">
            {METHODOLOGY.map((s, idx) => (
              <div key={s.what} className={`wb-cell${idx % 2 === 1 ? ' wb-wall' : ''}`}>
                <dt className="wb-h3">{s.what}</dt>
                <dd className="wb-prose" style={{ margin: 0 }}>{unbroken(s.where)}</dd>
              </div>
            ))}
          </dl>
          <p className="wb-prose">
            Measured {SLOP_OFF_AUDIT_DATE} under historical audit contract v0.4.8
            (published engine {SLOP_OFF_AUDIT_CONTRACT}; live site contract{' '}
            {CONTRACT_VERSION}; {SLOP_OFF_RETIRED_SCOPE} scope retired{' '}
            {SLOP_OFF_SCOPE_RETIRED_ON}). Machine JSON:{' '}
            <a href="/benchmarks/slop-off.json" className="wb-link">
              /benchmarks/slop-off.json
            </a>
            . Wire the same deterministic gate on the{' '}
            <Link href="/docs/mcp" className="wb-link">
              MCP server page
            </Link>
            , or load{' '}
            <a href="/skills/verify/SKILL.md" className="wb-link">
              designesy-verify SKILL.md
            </a>
            .
          </p>
        </section>

        <section className="wb-section" aria-labelledby="so-next-h">
          <h2 className="wb-h2" id="so-next-h">Next steps</h2>
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-mono" style={{ margin: 0 }}>/docs/mcp</p>
              <h3 className="wb-h3">
                <Link href="/docs/mcp" className="wb-link">
                  Add the verification gate
                </Link>
              </h3>
              <p className="wb-note">One-click Cursor install, agent-plugins.org 1.0 zip, and the verify SKILL.md.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-mono" style={{ margin: 0 }}>/score</p>
              <h3 className="wb-h3">
                <Link href="/score" className="wb-link">
                  Check a page against your contract
                </Link>
              </h3>
              <p className="wb-note">Run the {FIDELITY_IDS.length} fidelity and {BASELINE_IDS.length} baseline checks on demand.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-mono" style={{ margin: 0 }}>/benchmarks</p>
              <h3 className="wb-h3">
                <Link href="/benchmarks" className="wb-link">
                  All benchmarks
                </Link>
              </h3>
              <p className="wb-note">Designesy compared against hallmark, slop-eval, and the wider field.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Export this page</p>
              <AgentActions mdPath="/benchmarks/slop-off.md" label="the Slop Off audit page" />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
