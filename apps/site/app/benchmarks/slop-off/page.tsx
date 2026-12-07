import type { Metadata } from 'next';
import Link from 'next/link';
import '../../instrument.css';
import '../../engine.css';
import '../../data.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { ENGINE_CHECK_COUNT } from '../../hero-stats';
import { AgentActions } from '../../lib/agent-actions';
import { EngineHead, EngineNext } from '../../lib/engine/engine-page';
import { DataTable } from '../../lib/data/figure';
import { unbroken } from '../../lib/data/unbroken';
import {
  SLOP_OFF_AUDIT_DATE,
  SLOP_OFF_AUDIT_CONTRACT,
  SLOP_OFF_MODELS,
  STATIC_FAIL_BREAKDOWN,
  AXE_RULE_BREAKDOWN,
  CATEGORY_SCORE_MEANS,
} from '../../lib/data/slop-off-audit';

export const metadata: Metadata = pageMeta({
  title: 'Slop Off 115-page deterministic audit',
  description: `All 115 public one-shot HTML pages from MagicPath Slop Off (23 prompts across 5 models) audited with Designesy ${SLOP_OFF_AUDIT_CONTRACT}, Drift Radar, and Chromium axe-core 4.12.1. Zero of 115 pages pass both static contract checks and WCAG 2.2 AA.`,
  path: '/benchmarks/slop-off',
  ogTitle: 'Slop Off 115-page audit · Designesy',
  ogDescription:
    'Taste generates. Contracts verify. 0 of 115 one-shot AI UI pages across Juice-1, GPT-6.2 Astra, Claude Opus 5.5, Gemini 4 Carbon, and Muse Spark 1.3 pass both Designesy static gates and WCAG 2.2 AA.',
  twitterDescription: '115-page deterministic audit · designesy.org/benchmarks/slop-off',
});

const MASTER_COLS = [3, 1, 2, 2, 2, 2];
const FAIL_COLS = [1, 6, 1, 1, 1, 1, 1];
const CAT_COLS = [4, 2, 2, 1, 2, 1];

const METHODOLOGY = [
  {
    what: 'Corpus',
    where:
      'All 115 public HTML files at tryjuice.ai/slop-off-pages/{brief.id}-{model.key}.html (14 landing pages, 3 web apps, 6 iOS screens across 5 models), fetched HTTP 200 on 2026-12-06 with inline style blocks and zero Tailwind CDN dependencies.',
  },
  {
    what: 'Static contract engine',
    where: `@designesy/score 0.9.3 (contract ${SLOP_OFF_AUDIT_CONTRACT}, scope universal). Live API parity confirmed on f04-juice (86.5 B), f04-opus (70.8 C), and f04-gemini (70.0 C) against POST /api/score.`,
  },
  {
    what: 'Drift radar',
    where:
      'Designesy Drift Radar (d01 to d12, scope universal). Live API parity confirmed on f04-juice (86 B) and f04-astra (83 B) against POST /api/drift.',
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
    what: 'Machine export',
    where: 'Full JSON summary served with CORS at /benchmarks/slop-off.json.',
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
          thesis={`Taste generates. Contracts verify. All 115 public one-shot HTML pages from MagicPath's Slop Off benchmark (23 prompts across 5 models) scored with Designesy's ${ENGINE_CHECK_COUNT}-check contract engine, 12-check Drift Radar, and Chromium axe-core 4.12.1.`}
          facts={['115 pages', '5 models', '0 of 115 clean on both gates', `measured ${SLOP_OFF_AUDIT_DATE}`]}
          contract={{ href: '/docs/mcp', label: 'install the MCP gate' }}
        >
          <AgentActions mdPath="/benchmarks/slop-off.md" label="the Slop Off audit page" />
        </EngineHead>

        <section className="eg-section" aria-labelledby="so-master-h">
          <div className="eg-section-head">
            <div>
              <h2 className="eg-h2" id="so-master-h">
                Three-axis comparison across 115 pages
              </h2>
              <p className="eg-section-sub">
                23 paired prompts per model, scope universal, measured <span className="dx-nowrap">{SLOP_OFF_AUDIT_DATE}</span>
              </p>
            </div>
          </div>
          <div className="dx-table-box">
            <DataTable
              caption="Five models across vendor slop-free percentage, Designesy contract score, Drift Radar, axe-core WCAG 2.2 AA, and 375px mobile overflow."
              head={[
                'Model',
                'Vendor',
                'Score (med)',
                'Drift (tokens)',
                'axe clean (nodes)',
                '375px ovfl',
              ]}
              cols={MASTER_COLS}
              numeric={[1, 2, 3, 4, 5]}
              stack="rows"
              rows={SLOP_OFF_MODELS.map((m) => [
                unbroken(m.name),
                `${m.vendorSlopFreePct}%`,
                `${m.scoreMean.toFixed(1)} (${m.scoreMedian.toFixed(1)})`,
                `${m.driftMean.toFixed(1)} (${m.avgRootTokens.toFixed(1)})`,
                `${m.axeCleanPages}/23 (${m.axeViolationNodes})`,
                `${m.mobile375OverflowPages}/14`,
              ])}
            />
          </div>
          <p className="dx-lead dx-after">
            Zero of 115 pages across all five models pass both zero Designesy static failures and zero axe-core 4.12.1 WCAG 2.2 AA violations. Juice-1 leads Drift cohesion (92.0 mean, 18.8 custom properties per page), originality signals (6.43), reduced-motion support (23 of 23), and 375px overflow (0 of 14). GPT-6.2 Astra leads the {ENGINE_CHECK_COUNT}-check contract score (83.5 mean, 6 A grades, 17 wins and 4 losses head-to-head against Juice-1) by writing focus-visible rings on all 23 pages, while landing last on Drift (76.0) and rendered contrast (503 failing nodes).
          </p>
        </section>

        <section className="eg-section" aria-labelledby="so-cat-h">
          <div className="eg-section-head">
            <div>
              <h2 className="eg-h2" id="so-cat-h">
                Score by prompt category
              </h2>
              <p className="eg-section-sub">
                Mean @designesy/score {SLOP_OFF_AUDIT_CONTRACT} (scope universal) across landing pages, web apps, and iOS screens
              </p>
            </div>
          </div>
          <div className="dx-table-box">
            <DataTable
              caption="Mean Designesy score per model across landing, web-app, and iOS prompt groups."
              head={['Category', 'Juice-1', 'Astra', 'Opus', 'Gemini', 'Muse']}
              cols={CAT_COLS}
              numeric={[1, 2, 3, 4, 5]}
              stack="rows"
              rows={CATEGORY_SCORE_MEANS.map((r) => [
                unbroken(r.kind),
                r.juice.toFixed(1),
                r.astra.toFixed(1),
                r.opus.toFixed(1),
                r.gemini.toFixed(1),
                r.muse.toFixed(1),
              ])}
            />
          </div>
        </section>

        <section className="eg-section" aria-labelledby="so-fails-h">
          <div className="eg-section-head">
            <div>
              <h2 className="eg-h2" id="so-fails-h">
                Deterministic hard failures by check
              </h2>
              <p className="eg-section-sub">
                Pages failing each check out of 23 per model (Score {SLOP_OFF_AUDIT_CONTRACT} and Drift d01 to d12)
              </p>
            </div>
          </div>
          <div className="dx-table-box">
            <DataTable
              caption="Check-by-check hard FAIL counts per model out of 23 pages."
              head={['ID', 'Check', 'Juice', 'Astra', 'Opus', 'Gem 4', 'Muse']}
              cols={FAIL_COLS}
              numeric={[2, 3, 4, 5, 6]}
              stack="rows"
              rows={STATIC_FAIL_BREAKDOWN.map((r) => [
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
            Nineteen of 23 Juice-1 pages carry at least one static hard failure (31 failures in all): 12 omit keyboard focus-visible rings (v03), 10 set form inputs below the 16px iOS Safari auto-zoom floor (v27), and 5 drop active press scales below 0.95 (v13). On the Drift side, Juice-1 clears palette color drift on all 23 pages while GPT-6.2 Astra triggers spacing sprawl on 23 of 23 and palette drift on 13 of 23.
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
            Twenty-one of 23 Juice-1 pages fail live WCAG 2.2 AA checks (224 DOM nodes, 18 pages failing color contrast). Even Juice-1&apos;s highest static scorer (f24 Mise recipe: 94.2 A Score and 100 A Drift) ships 3 rendered contrast violations, while Juice-1 is the sole model failing WCAG 2.2 AA target-size (3 pages, 9 nodes). At the same time, Juice-1 clears form labels, button names, image alt attributes, and link names with zero violations across all 23 pages.
          </p>
        </section>

        <section className="eg-section" aria-labelledby="so-meth-h">
          <div className="eg-section-head">
            <div>
              <h2 className="eg-h2" id="so-meth-h">
                Methodology, caveats, and reproducibility
              </h2>
              <p className="eg-section-sub">
                Fixed conditions so any team can re-derive every number from the public files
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
            Machine JSON:{' '}
            <a href="/benchmarks/slop-off.json">/benchmarks/slop-off.json</a>. Wire the same deterministic gate into Cursor, Claude Code, Antigravity, Codex, or CI on the{' '}
            <Link href="/docs/mcp">MCP server page</Link>, or load the universal{' '}
            <a href="/skills/verify/SKILL.md">designesy-verify SKILL.md</a>.
          </p>
        </section>

        <EngineNext
          items={[
            { title: 'Add the verification gate', desc: 'One-click Cursor install, agent-plugins.org 1.0 zip, and universal verify SKILL.md.', route: '/docs/mcp' },
            { title: 'Score any URL', desc: `Run the same ${ENGINE_CHECK_COUNT}-check deterministic engine on demand.`, route: '/score' },
            { title: 'All benchmarks', desc: 'Designesy compared against hallmark, slop-eval, and the wider field.', route: '/benchmarks' },
          ]}
        />
      </main>
      <Footer />
    </>
  );
}
