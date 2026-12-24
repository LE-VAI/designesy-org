import type { Metadata } from 'next';
import Link from 'next/link';
import '../../instrument.css';
import '../../engine.css';
import '../../data.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { EngineHead, EngineNext } from '../../lib/engine/engine-page';
import { DataTable, NotMeasured } from '../../lib/data/figure';
import { unbroken } from '../../lib/data/unbroken';
import { BASELINE_IDS } from '../../lib/own-contract/baseline';
import { FIDELITY_IDS } from '../../lib/own-contract/formula';
import {
  SLOP_OFF_AUDIT_DATE,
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

const MODEL_LABELS: Record<string, string> = {
  juice: 'Juice-1',
  astra: 'Astra',
  opus: 'Opus',
  gemini: 'Gemini',
  muse: 'Muse',
};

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

const MASTER_COLS = [3, 1, 2, 2, 2, 2];
const FAIL_COLS = [1, 6, 1, 1, 1, 1, 1];
const PAGE_COLS = [1, 2, 5, 2, 2];

const METHODOLOGY = [
  {
    what: 'Corpus',
    where:
      'All 115 public HTML files at tryjuice.ai/slop-off-pages/{brief.id}-{model.key}.html (14 landing pages, 3 web apps, 6 iOS screens across 5 models), fetched HTTP 200 on 2026-12-06 with inline style blocks and zero Tailwind CDN dependencies.',
  },
  {
    what: 'Baseline layer',
    where: `Measured with @designesy/score 0.9.3 under the ${SLOP_OFF_RETIRED_SCOPE} scope, retired ${SLOP_OFF_SCOPE_RETIRED_ON}. The contract record: ${SLOP_OFF_CONTRACT_NOTE}. The ${BASELINE_IDS.length} baseline checks read no contract; each page's result is a FAIL or no recorded FAIL from the stored scoreFails.`,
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
      <Topbar scrolled />
      <main id="main-content" data-pagefind-body className="eg dx">
        <EngineHead
          route="/benchmarks/slop-off"
          name="Slop Off audit"
          thesis={`All 115 public one-shot HTML pages from MagicPath's Slop Off benchmark (23 prompts across 5 models), measured ${SLOP_OFF_AUDIT_DATE}. Dated record: zero of 115 pass both zero baseline-check FAILs and zero WCAG 2.2 AA violations; the ${SLOP_OFF_RETIRED_SCOPE} scope was retired.`}
          facts={['115 pages', '5 models', '0 of 115 on both gates', `measured ${SLOP_OFF_AUDIT_DATE}`]}
          contract={{ href: '/docs/mcp', label: 'install the MCP gate' }}
        >
          <AgentActions mdPath="/benchmarks/slop-off.md" label="the Slop Off audit page" />
        </EngineHead>

        <section className="eg-section" aria-labelledby="so-master-h">
          <div className="eg-section-head">
            <div>
              <h2 className="eg-h2" id="so-master-h">
                Five models across 115 pages
              </h2>
              <p className="eg-section-sub">
                23 paired prompts per model, measured <span className="dx-nowrap">{SLOP_OFF_AUDIT_DATE}</span>; {SLOP_OFF_RETIRED_SCOPE} scope retired {SLOP_OFF_SCOPE_RETIRED_ON}
              </p>
            </div>
          </div>
          <div className="dx-table-box">
            <DataTable
              caption="Five models across vendor slop-free percentage, baseline-check failing pages, axe-core WCAG 2.2 AA, and 375px mobile overflow."
              head={[
                'Model',
                'Vendor',
                'Baseline-fail pages',
                'axe clean (pages/nodes)',
                '375px ovfl',
              ]}
              cols={MASTER_COLS}
              numeric={[1, 2, 3, 4]}
              stack="rows"
              rows={SLOP_OFF_MODELS.map((m) => [
                unbroken(m.name),
                `${m.vendorSlopFreePct}%`,
                `${m.baselineFailPages} of ${m.pages}`,
                `${m.axeCleanPages}/${m.pages} (${m.axeViolationNodes})`,
                `${m.mobile375OverflowPages}/${m.mobile375LandingPages}`,
              ])}
            />
          </div>
          <p className="dx-lead dx-after">
            Zero of 115 pages across all five models pass both zero baseline-check FAILs and zero axe-core 4.12.1 WCAG 2.2 AA violations. {SLOP_OFF_TOTALS.zeroBaselineFailPages} pages have zero baseline FAILs (Juice {zeroBaselineByModel[0]}, Astra {zeroBaselineByModel[1]}, Opus {zeroBaselineByModel[2]}, Gemini {zeroBaselineByModel[3]}, Muse {zeroBaselineByModel[4]}); {SLOP_OFF_TOTALS.axeCleanPages} pages are axe-clean (Juice {axeCleanByModel[0]}, Astra {axeCleanByModel[1]}, Opus {axeCleanByModel[2]}, Gemini {axeCleanByModel[3]}, Muse {axeCleanByModel[4]}); none is both. {SLOP_OFF_TOTALS.baselineFailPages} of 115 pages carry at least one baseline FAIL. Letter grades and combined Designesy scores are no longer shown: they belong to the retired {SLOP_OFF_RETIRED_SCOPE} scope.
          </p>
        </section>

        <section className="eg-section" aria-labelledby="so-fails-h">
          <div className="eg-section-head">
            <div>
              <h2 className="eg-h2" id="so-fails-h">
                Baseline checks that failed, by model
              </h2>
              <p className="eg-section-sub">
                Pages failing each baseline check out of 23 per model ({BASELINE_IDS.length} baseline checks; measured under the retired {SLOP_OFF_RETIRED_SCOPE} scope)
              </p>
            </div>
          </div>
          <div className="dx-table-box">
            <DataTable
              caption="Baseline-check FAIL counts per model out of 23 pages."
              head={['ID', 'Check', 'Juice', 'Astra', 'Opus', 'Gem 4', 'Muse']}
              cols={FAIL_COLS}
              numeric={[2, 3, 4, 5, 6]}
              stack="rows"
              rows={BASELINE_FAIL_ROWS.map((r) => [
                <code key="id">{r.id}</code>,
                unbroken(r.what),
                String(r.juice),
                String(r.astra),
                String(r.opus),
                String(r.gemini),
                String(r.muse),
              ])}
            />
          </div>
          <p className="dx-lead dx-after">
            {SLOP_OFF_TOTALS.baselineFailPages} of 115 pages carry at least one baseline FAIL; {SLOP_OFF_TOTALS.zeroBaselineFailPages} carry none. The other {BASELINE_ZERO_FAIL_CHECK_COUNT} baseline checks recorded zero FAILs across all 115 pages. Juice-1&rsquo;s {SLOP_OFF_MODELS[0].baselineFailPages} failing pages carry {SLOP_OFF_MODELS[0].baselineFailTotal} baseline FAILs in all: {BASELINE_FAIL_BREAKDOWN.find((r) => r.id === 'v03')?.juice} omit visible keyboard focus rings (v03), {BASELINE_FAIL_BREAKDOWN.find((r) => r.id === 'v27')?.juice} set form inputs below the 16px iOS Safari auto-zoom floor (v27), and {BASELINE_FAIL_BREAKDOWN.find((r) => r.id === 'v11')?.juice} use transition: all (v11).
          </p>
        </section>

        <section className="eg-section" aria-labelledby="so-axe-h">
          <div className="eg-section-head">
            <div>
              <h2 className="eg-h2" id="so-axe-h">
                Live browser WCAG 2.2 AA violations
              </h2>
              <p className="eg-section-sub">Pages failing (total DOM nodes) in Chromium with axe-core 4.12.1</p>
            </div>
          </div>
          <div className="dx-table-box">
            <DataTable
              caption="Top axe-core 4.12.1 WCAG 2.2 AA violation rules by model (pages and DOM nodes)."
              head={['Rule', 'What it catches', 'Juice', 'Astra', 'Opus', 'Gem 4', 'Muse']}
              cols={FAIL_COLS}
              numeric={[2, 3, 4, 5, 6]}
              stack="rows"
              rows={AXE_RULE_BREAKDOWN.map((r) => [
                <code key="r">{r.rule}</code>,
                unbroken(r.what),
                r.juice,
                r.astra,
                r.opus,
                r.gemini,
                r.muse,
              ])}
            />
          </div>
          <p className="dx-lead dx-after">
            Twenty-one of 23 Juice-1 pages fail live WCAG 2.2 AA checks (224 DOM nodes, 18 pages failing color contrast). Juice-1 is the sole model failing WCAG 2.2 AA target-size (3 pages, 9 nodes). At the same time, Juice-1 clears form labels, button names, image alt attributes, and link names with zero violations across all 23 pages.
          </p>
        </section>

        <section className="eg-section" aria-labelledby="so-pages-h">
          <div className="eg-section-head">
            <div>
              <h2 className="eg-h2" id="so-pages-h">
                Per-page baseline results
              </h2>
              <p className="eg-section-sub">
                Each page&rsquo;s baseline FAIL ids ({BASELINE_IDS.length} baseline checks), axe violation nodes, and 375px overflow from the stored dataset
              </p>
            </div>
          </div>
          <div className="dx-table-box">
            <DataTable
              caption="Per-page baseline FAIL ids, axe-core violation nodes, and 375px overflow for all 115 pages."
              head={['Page', 'Model', 'Baseline FAILs', 'axe nodes', '375px overflow']}
              cols={PAGE_COLS}
              numeric={[3, 4]}
              stack="rows"
              rows={SLOP_OFF_PAGES.map((p) => [
                <code key="id">{p.id}</code>,
                MODEL_LABELS[p.model] ?? p.model,
                p.baseline_fails.length ? p.baseline_fails.join(', ') : 'none',
                String(p.axe_violation_nodes),
                p.overflow_375_px === null ? <NotMeasured key="ovfl" /> : `${p.overflow_375_px}px`,
              ])}
            />
          </div>
          <p className="dx-lead dx-after">
            A baseline check is recorded as FAIL when its id appears in the page&rsquo;s stored scoreFails and belongs to the {BASELINE_IDS.length} baseline checks. The stored dataset does not carry PASS, WARN, SKIP or MANUAL per individual check, so &ldquo;none&rdquo; means no recorded baseline FAIL. The raw dataset and its SHA-256 are in the machine export and the repository.
          </p>
        </section>

        <section className="eg-section" aria-labelledby="so-meth-h">
          <div className="eg-section-head">
            <div>
              <h2 className="eg-h2" id="so-meth-h">
                Methodology, caveats, and reproducibility
              </h2>
              <p className="eg-section-sub">
                Fixed conditions so any team can re-derive every number from the public files and the vendored dataset
              </p>
            </div>
          </div>
          <dl className="dx-defs">
            {METHODOLOGY.map((s) => (
              <div key={s.what}>
                <dt>{s.what}</dt>
                <dd>{unbroken(s.where)}</dd>
              </div>
            ))}
          </dl>
          <p className="dx-src">
            Measured {SLOP_OFF_AUDIT_DATE} under the {SLOP_OFF_RETIRED_SCOPE} scope, retired {SLOP_OFF_SCOPE_RETIRED_ON}. Machine JSON:{' '}
            <a href="/benchmarks/slop-off.json">/benchmarks/slop-off.json</a>. Wire the same deterministic gate into Cursor, Claude Code, Antigravity, Codex, or CI on the{' '}
            <Link href="/docs/mcp">MCP server page</Link>, or load the{' '}
            <a href="/skills/verify/SKILL.md">designesy-verify SKILL.md</a>.
          </p>
        </section>

        <EngineNext
          items={[
            { title: 'Add the verification gate', desc: 'One-click Cursor install, agent-plugins.org 1.0 zip, and the verify SKILL.md.', route: '/docs/mcp' },
            { title: 'Check a page against your contract', desc: `Run the ${FIDELITY_IDS.length} fidelity and ${BASELINE_IDS.length} baseline checks on demand.`, route: '/score' },
            { title: 'All benchmarks', desc: 'Designesy compared against hallmark, slop-eval, and the wider field.', route: '/benchmarks' },
          ]}
        />
      </main>
      <Footer />
    </>
  );
}
