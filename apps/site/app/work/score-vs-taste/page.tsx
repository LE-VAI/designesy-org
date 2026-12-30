import type { Metadata } from 'next';
import Link from 'next/link';
import '../../waveb.css';
import '../work.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { AgentActions } from '../../lib/agent-actions';
import { CaseTitle, ScoreDelta, SourceList, StateMove, type Source } from '../case-instrument';

export const metadata: Metadata = pageMeta({
  title: '100% Score vs. 22% Taste: Fixing the Design Verification Paradox',
  description:
    'Our static contract scorer gave designesy.org an A (100%) while grading Stripe and Linear at 66.9 to 70. Here is the exact arithmetic that broke, the twelve DOM geometry checks in Contract v0.5, and the live before-and-after receipts (F 20.8 to A 91.9).',
  path: '/work/score-vs-taste',
  type: 'article',
  ogTitle: '100% Score vs. 22% Taste: Fixing the Design Verification Paradox · Designesy',
  ogDescription:
    'Why static stylesheet hygiene passed box soup, how twelve computed-DOM checks close the gap, and the live receipts from c0884e4a (F 20.8) to 46b53745 (A 91.9).',
  twitterDescription: '100% Score vs. 22% Taste · designesy.org/work/score-vs-taste',
});

const BEFORE_CRAFT_DISCRETE = 16.7;
const BEFORE_CRAFT_SANDBOXED = 20.8;
const BEFORE_CRAFT_CONTINUOUS = 21.4;
const BEFORE_LEGACY_REPORTED = 100.0;
const BEFORE_HYGIENE_RAW = 98.1;
const BEFORE_COUNTS = { pass: 1, fail: 9, warn: 2, skip: 0 };

const AFTER_CRAFT_CONTINUOUS = 91.9;
const AFTER_CRAFT_DISCRETE = 90.8;
const AFTER_COMPOSITE_CONTINUOUS = 95.3;
const AFTER_COUNTS = { pass: 10, fail: 0, warn: 2, skip: 0 };

const BENCHMARKS = [
  {
    host: 'designesy.org (c0884e4a, before)',
    legacy: '100.0 A (98.1 raw + 8 lift)',
    craft: '16.7 F discrete / 21.4 F continuous',
    note: '39 PASS, 3 WARN (v14, v16, v17), 0 FAIL; +8 bonus erased 3 cadence warnings',
  },
  {
    host: 'designesy.org (46b53745, after)',
    legacy: '98.1 A hygiene (no +8 lift)',
    craft: '90.8 A discrete / 91.9 A continuous',
    note: '10 PASS, 2 WARN (t04, t11), 0 FAIL; 0px alignment drift across all 5 shell rails',
  },
  {
    host: 'stripe.com',
    legacy: '66.9 D (v0.4.0) / 70.0 C (v0.4.7)',
    craft: 'Reference tier (0 axe violations)',
    note: '81.8 raw, -19 static slop hits, capped at 70.0 by v27 mock-UI inputs (a11yPct 50.0%)',
  },
  {
    host: 'linear.app',
    legacy: '69.5 D (v0.4.0) / 70.0 C (v0.4.7)',
    craft: 'Reference tier (0 critical contrast blocks)',
    note: '79.3 raw, 82.3 post-lift, capped at 70.0 by v27 mock-UI inputs (a11yPct 40.0%)',
  },
  {
    host: 'ai-brand-monitoring.lovable.app',
    legacy: '83.8 B',
    craft: 'One-shot template scaffold',
    note: '19 checks skipped (active weight 96/117); avoided v27 with zero static input tags',
  },
  {
    host: 'arngren.net',
    legacy: '61.1 D',
    craft: '323 axe violations (93 contrast failures)',
    note: '25 checks skipped (active weight 75/117); passed absence rules for transitions and fonts',
  },
];

const FIVE_MATH_BUGS = [
  {
    id: 'bug-01',
    title: 'Zero 2D rendered-DOM geometry (0 of 45 checks)',
    detail:
      'Every automated check in the legacy 45-check engine parsed raw HTML strings and stylesheet tokens. None called getBoundingClientRect(), measured alignment rails, or counted bordered boxes per 1000px.',
  },
  {
    id: 'bug-02',
    title: 'Self-referential +8 craft bonus masking (98.1 + 8.0 -> 100.0)',
    detail:
      'On designesy.org (39 PASS, 3 WARN, 0 FAIL), the raw weighted score was 98.1% with cadence at 88.5%. Adding +8 originality bonus points for CSS syntax presence clamped the final grade to 100.0 A.',
  },
  {
    id: 'bug-03',
    title: 'False-positive static step-ceilings on Stripe and Linear',
    detail:
      'Check v27 flagged 8px to 15px illustrative mock-UI inputs inside product diagrams as iOS auto-zoom failures, dropping a11yPct to 50.0% on Stripe and 40.0% on Linear and triggering the 70.0 C floor.',
  },
  {
    id: 'bug-04',
    title: 'Denominator shrinkage rewarding omission (SKIP exclusion)',
    detail:
      'Skipped checks dropped from both numerator and denominator. A template skipping 19 checks scored 83.8 B on 96/117 active weight, and arngren.net skipped 25 checks to land at 61.1 D.',
  },
  {
    id: 'bug-05',
    title: 'The .eyebrow exemption loophole in v41',
    detail:
      'Check v41 exempted eyebrow and label classes from all-caps scanning, allowing 52 uppercase monospace labels across seven sections while still reporting PASS.',
  },
];

const XRAY_METRICS = [
  'Bordered containers: 186 bordered (22.42/1000px) reduced to 3 four-sided boxes (1.16/1000px D_box)',
  'Pills and radii: 71 pills and 16 distinct radii reduced to 0 pills and 2 non-pill radii',
  'Monospace share: 67.9% mono text elements and 52 uppercase mono labels reduced to 16.2% mono and 0 caps labels',
  'Typographic tuples: 77 distinct computed type tuples reduced to 14 (0 text elements under 12.8px)',
  'Optical sizing: Hero H1 moved from 73.6px pinned at opsz 32 / SOFT 40 to automatic optical sizing (E_opsz 0.000, SOFT 0)',
  'Surface discipline: 3 non-modal blurs, 13 gradients, and 9 border colors reduced to 0 blurs, 0 gradients, and 1 border color',
  'Alignment gates: 0 text overlaps, 0.0px topbar spread, 0.0px subgrid skew, 0.0px card-edge rail drift, 0.0px hero top delta',
];

const CRAFT_CHECKS = [
  { id: 't01', item: 'Bordered and surface container density (D_box 1.16/1000px, 8 bordered max in fold)', before: 'FAIL', after: 'PASS' },
  { id: 't02', item: 'Nested card-in-card container depth (max depth 2, 0 nodes at depth >= 3)', before: 'FAIL', after: 'PASS' },
  { id: 't03', item: 'Pill proliferation (0 pills) and border-radius entropy (2 non-pill radii)', before: 'FAIL', after: 'PASS' },
  { id: 't04', item: 'Structural X-axis rail clustering (7 rails, 0.87 top-4 alignment share)', before: 'FAIL', after: 'WARN' },
  { id: 't05', item: 'Vertical spacing cadence and Gestalt proximity ratio (rho_Gestalt 6.00)', before: 'WARN', after: 'PASS' },
  { id: 't06', item: 'Multi-column subgrid alignment and gutter unison (0.0px skew, 0.00px std)', before: 'WARN', after: 'PASS' },
  { id: 't07', item: 'OKLCH hue-path mud dip and 8-bit banding check (0 gradients rendered)', before: 'PASS', after: 'PASS' },
  { id: 't08', item: 'Decorative glow, backdrop-blur, and gradient budget (0 blurs, 0 glows, 0 gradients)', before: 'FAIL', after: 'PASS' },
  { id: 't09', item: 'Surface-to-border contrast discipline (1 border color, 0 retired yellow/lime hits)', before: 'FAIL', after: 'PASS' },
  { id: 't10', item: 'Monospace label-to-prose ratio (16.2% mono elements, 0.00 caps labels/section)', before: 'FAIL', after: 'PASS' },
  { id: 't11', item: 'Display-to-body scale separation, 14 type tuples, 0 text under 12.8px', before: 'FAIL', after: 'WARN' },
  { id: 't12', item: 'Variable-font optical sizing (E_opsz 0.000, SOFT 0) and clean Fold-1 framing', before: 'FAIL', after: 'PASS' },
];

const SUMMARY =
  'On 2026-12-27 (commit c0884e4a), our static scorer graded designesy.org 100.0 A while grading Stripe at 66.9 D to 70.0 C and Linear at 69.5 D to 70.0 C. Five mathematical defects caused the inversion, led by zero rendered-DOM geometry checks and an 8-point craft bonus that masked three cadence warnings. Contract v0.5 splits Conformance Hygiene from a 12-check Structural Craft layer (t01-t12) and enforces a non-compensatory composite ceiling. On the frozen c0884e4a capture, designesy.org scored 20.8 F sandboxed (16.7 F discrete, 21.4 F continuous). After shipping Slice 1, Wave B, and Wave C (commit 46b53745, live capture 2026-12-29), production designesy.org scores 91.9 A continuous (90.8 A discrete, 95.3 A composite) with 10 PASS, 2 WARN, 0 FAIL, and 0.0px alignment drift.';

const SOURCES: Source[] = [
  {
    href: '/score?url=designesy.org',
    title: 'Score designesy.org now',
    meta: 'Run the live verification engine against the site',
  },
  {
    href: '/contracts/design-system',
    title: 'Design system contract ' + CONTRACT_VERSION,
    meta: 'Published contract specification and version history',
  },
  {
    href: '/methodology',
    title: 'Scoring methodology',
    meta: 'How fidelity checks, baseline checks, and ceilings are computed',
  },
  {
    href: '/work',
    title: 'Work · case studies',
    meta: 'Index of verified public case studies',
  },
];

export default function ScoreVsTasteCaseStudy() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page svt-page">
        <section className="wb-hero">
          <div className="wb-label">
            <Link href="/work" className="wb-link">Work</Link>
            {' · Contract v0.5 self-audit · Verified 2026-12-29'}
          </div>
          <CaseTitle
            name="Why Our Own Engine Scored Our Site 100% While Our Eyes Scored It 22%"
            tail="And How We Fixed Both"
          />
          <p className="wb-lede">
            Our static contract scorer gave designesy.org an A (100%) while grading Stripe and
            Linear at 66.9 to 70. Here is the exact arithmetic that broke, the twelve DOM geometry
            checks we added in Contract v0.5, and the live before-and-after receipts from
            rebuilding our own site.
          </p>
          <p className="wb-note">
            Before telemetry traces to the frozen 2026-12-27 capture at commit c0884e4a (F 20.8).
            After telemetry traces to the live production capture on 2026-12-29 at commit 46b53745
            (A 91.9 continuous, A 90.8 discrete, A 95.3 composite).
          </p>
          <div className="wb-actions">
            <Link href="/score?url=designesy.org" className="wb-btn wb-btn--primary" data-cuelume-press>
              Score designesy.org now
            </Link>
            <Link href="/methodology" className="wb-btn wb-btn--secondary" data-cuelume-press>
              Scoring methodology
            </Link>
          </div>
        </section>

        <section className="wb-section" id="confession-receipt" aria-labelledby="confession-receipt-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="confession-receipt-h">01 · The confession receipt</h2>
            <p className="wb-note">We built a design linter that graded ourselves 100% and Stripe 66.9</p>
          </div>
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Before craft</p>
              <p className="wb-figure">{`F ${BEFORE_CRAFT_SANDBOXED}`}</p>
              <p className="wb-note">
                {`${BEFORE_CRAFT_DISCRETE} discrete · ${BEFORE_CRAFT_CONTINUOUS} continuous`}
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">After craft</p>
              <p className="wb-figure">{`A ${AFTER_CRAFT_CONTINUOUS}`}</p>
              <p className="wb-note">
                {`A ${AFTER_CRAFT_DISCRETE} discrete · ${AFTER_COUNTS.pass} pass / ${AFTER_COUNTS.warn} warn / ${AFTER_COUNTS.fail} fail`}
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Composite</p>
              <p className="wb-figure">{`A ${AFTER_COMPOSITE_CONTINUOUS}`}</p>
              <p className="wb-note">Non-compensatory v0.5 ceiling.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Legacy</p>
              <p className="wb-figure">{`A ${BEFORE_LEGACY_REPORTED.toFixed(1)}`}</p>
              <p className="wb-note">{`${BEFORE_HYGIENE_RAW.toFixed(1)} raw + 8 lift on c0884e4a.`}</p>
            </div>
          </div>
          <p className="wb-prose">{SUMMARY}</p>
          <div className="wb-table-wrap" data-scroll-region="Benchmark inversion table">
            <table className="wb-table">
              <caption className="sr-only">Legacy static scores versus Contract v0.5 craft readings across six sites.</caption>
              <thead>
                <tr>
                  <th scope="col">Host</th>
                  <th scope="col">Legacy score</th>
                  <th scope="col">Contract v0.5 craft</th>
                  <th scope="col">Notes</th>
                </tr>
              </thead>
              <tbody>
                {BENCHMARKS.map((row) => (
                  <tr key={row.host}>
                    <th scope="row">{row.host}</th>
                    <td>{row.legacy}</td>
                    <td>{row.craft}</td>
                    <td>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="five-math-bugs" aria-labelledby="five-math-bugs-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="five-math-bugs-h">02 · The five math bugs</h2>
            <p className="wb-note">
              Why stylesheet hygiene passed box soup while penalizing frontier production interfaces.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="The five math bugs">
            <table className="wb-table">
              <caption className="sr-only">Five mathematical defects in the legacy static scorer.</caption>
              <thead>
                <tr>
                  <th scope="col">No.</th>
                  <th scope="col">Defect</th>
                  <th scope="col">Mechanism</th>
                </tr>
              </thead>
              <tbody>
                {FIVE_MATH_BUGS.map((bug, i) => (
                  <tr key={bug.id}>
                    <td className="cs-td-num">{String(i + 1).padStart(2, '0')}</td>
                    <th scope="row">{bug.title}</th>
                    <td>{bug.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="forensic-xray" aria-labelledby="forensic-xray-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="forensic-xray-h">03 · Forensic X-ray: before vs. after</h2>
            <p className="wb-note">
              Measured in headless Chromium at 1440x900 dark on commit c0884e4a (2026-12-27) vs. live
              production commit 46b53745 (2026-12-29).
            </p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <ol className="cs-list">
                {XRAY_METRICS.slice(0, 4).map((item, i) => (
                  <li className="cs-list-item" key={item}>
                    <span className="cs-list-num">{String(i + 1).padStart(2, '0')}</span>
                    <span className="cs-list-text">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="wb-cell wb-wall">
              <ol className="cs-list" start={5}>
                {XRAY_METRICS.slice(4).map((item, i) => (
                  <li className="cs-list-item" key={item}>
                    <span className="cs-list-num">{String(i + 5).padStart(2, '0')}</span>
                    <span className="cs-list-text">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="wb-section" id="contract-v05-geometry" aria-labelledby="contract-v05-geometry-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="contract-v05-geometry-h">04 · Contract v0.5 geometry layer</h2>
            <p className="wb-note">
              Twelve deterministic computed-DOM checks (t01-t12) weighted across box entropy (25),
              grid rhythm (30), color purity (20), and type cadence (25).
            </p>
          </div>
          <ScoreDelta
            label="Contract v0.5 Structural Craft before (c0884e4a, F 20.8) and after (46b53745, A 91.9) on designesy.org"
            host="designesy.org"
            date="2026-12-29"
            runs={[
              { label: 'Before (c0884e4a)', note: `F · ${BEFORE_CRAFT_SANDBOXED}`, counts: BEFORE_COUNTS },
              { label: 'After (46b53745)', note: `A · ${AFTER_CRAFT_CONTINUOUS}`, counts: AFTER_COUNTS },
            ]}
            before={BEFORE_CRAFT_SANDBOXED}
            after={AFTER_CRAFT_CONTINUOUS}
            note={
              <>
                <span className="sr-only">
                  {`Grade F (${BEFORE_CRAFT_SANDBOXED} sandboxed, ${BEFORE_CRAFT_DISCRETE} discrete, ${BEFORE_CRAFT_CONTINUOUS} continuous) to Grade A (${AFTER_CRAFT_CONTINUOUS} continuous, ${AFTER_CRAFT_DISCRETE} discrete): `}
                </span>
                {'Moved from '}
                <b>1 pass, 2 warn, 9 fail</b>
                {' to '}
                <b>10 pass, 2 warn, 0 fail</b>
                {' across t01-t12, with 0.0px alignment drift across all five shell rails.'}
              </>
            }
          />
          <div className="wb-table-wrap" data-scroll-region="Contract v0.5 geometry checks">
            <table className="wb-table">
              <caption className="sr-only">Contract v0.5 computed-DOM geometry checks before and after remediation.</caption>
              <thead>
                <tr>
                  <th scope="col">Check</th>
                  <th scope="col">Computed-DOM check</th>
                  <th scope="col">Move</th>
                </tr>
              </thead>
              <tbody>
                {CRAFT_CHECKS.map((check) => (
                  <tr key={check.id}>
                    <th scope="row" className="wb-mono cs-nowrap">{check.id}</th>
                    <td>{check.item}</td>
                    <td className="cs-nowrap">
                      <StateMove before={check.before} after={check.after} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="two-axes-one-ceiling" aria-labelledby="two-axes-one-ceiling-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="two-axes-one-ceiling-h">05 · Two axes, one ceiling</h2>
              <p className="wb-label">Conformance measures promises. Craft measures geometry.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-prose">
                Contract v0.5 reports an explicit 2-tuple (S_hygiene, S_craft) and removes the +8
                originality bonus from Conformance Hygiene. Any composite grade is gated by a
                non-compensatory ceiling: S_comp = min(0.55 * S_hygiene + 0.45 * S_craft,
                Cap_hygiene, S_craft + 15, Cap_craft). High token hygiene can never rescue a chaotic
                layout into an A or B badge.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" id="kept-vs-ripped" aria-labelledby="kept-vs-ripped-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="kept-vs-ripped-h">06 · What we kept vs. what we ripped out</h2>
              <p className="wb-label">Keep the brand physics. Delete defensive CSS.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-prose">
                We kept Identity v1 intact: Obsidian dark ground, Authority Azure (#0A94FF),
                Activated Orange (#F56B00) as exact 255-RGB polarity inverse, the modular mark and
                outlined wordmark, and the Fraunces, Schibsted Grotesk, and Atkinson Hyperlegible
                Mono trio. We stripped over 4,000 net lines of defensive CSS in Slice 1, retired the
                62-pill scrolling footer marquees in favor of a static 4-column navigation footer,
                locked the homepage onto four continuous Swiss vertical rails, restored automatic
                Fraunces optical sizing (opsz auto, SOFT 0), and extended the architectural lift
                across all 7 core secondary routes in Wave B (8/8 routes at or above 90 A).
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" id="verify-yourself" aria-labelledby="verify-yourself-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="verify-yourself-h">07 · Verify it yourself</h2>
            <p className="wb-note">Re-run the receipts</p>
          </div>
          <p className="wb-prose">Run the public CLI directly against production:</p>
          <pre className="wb-pre">
            <code data-scroll-region="Score CLI verification command">
              npx @designesy/score@latest https://www.designesy.org --contract https://www.designesy.org/DESIGN.md
            </code>
          </pre>
          <p className="wb-prose">
            Live production telemetry captured 2026-12-29T01:14:58Z at commit 46b53745 verified
            S_craft 91.9 A (90.8 A discrete), S_comp 95.3 A, 0 text overlaps, and 0.0px rail
            drift across desktop dark, desktop light, and 390px mobile.
          </p>
        </section>

        <section className="wb-section" id="sources" aria-labelledby="sources-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="sources-h">Sources</h2>
            <p className="wb-note">Live verification engine, contract specification, methodology, and index.</p>
          </div>
          <SourceList items={SOURCES} />
        </section>

        <section className="wb-section" aria-label="Case study summary and markdown export">
          <div className="wb-closing">
            <p className="wb-note">
              Case study · designesy.org · 100% Score vs. 22% Taste. Before telemetry captured
              2026-12-27 at commit c0884e4a (F 20.8); live after telemetry captured 2026-12-29 at
              commit 46b53745 (A 91.9 continuous, A 90.8 discrete).
            </p>
            <AgentActions mdPath="/work/score-vs-taste.md" label="the score-vs-taste case study" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
