// /benchmarks: designesy beside hallmark and slop-eval, the two closest tools,
// and the wider field. Everything about designesy is read from the engine
// registry and its own seed row; everything about the other tools is the
// research of 2026-08-01, dated where it is shown.

import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './benchmarks.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { ENGINE_CHECK_COUNT } from '../hero-stats';
import { BASELINE_IDS } from '../lib/own-contract/baseline';
import { FIDELITY_IDS } from '../lib/own-contract/formula';
import { AgentActions } from '../lib/agent-actions';
import { CATEGORY_WEIGHTS, CHECKS as REGISTRY, ENGINE_MANUAL_CHECK_COUNT } from '../lib/check-definitions';
import { display } from '../lib/engine/types';
import { byUrl, SELF_URL, SCORES_DATE, SCORES_ENGINE_VERSION, fmt } from '../lib/data/cohort';
import { NotMeasured } from '../lib/data/figure';
import { unbroken } from '../lib/data/unbroken';

export const metadata: Metadata = pageMeta({
  title: 'Benchmarks',
  description:
    'Designesy vs hallmark vs slop-eval: a side-by-side benchmark of design verification engines. What each catches that the others do not, plus the wider emerging landscape.',
  path: '/benchmarks',
  ogDescription:
    'Three tools, three questions: hallmark prevents slop, slop-eval scores slop, Designesy verifies contract conformance, plus the wider landscape.',
  twitterDescription:
    'Competitive benchmark · designesy.org/benchmarks',
});

const RESEARCHED = '2026-08-01';
const SELF = byUrl(SELF_URL);
const CATEGORIES = Object.keys(CATEGORY_WEIGHTS).length;
const MANUAL_ITEMS = REGISTRY.filter((c) => c.type === 'manual').map((c) => c.id);

const TOOLS: { attr: string; d: string | null; h: string; s: string }[] = [
  {
    attr: 'Question it answers',
    d: 'Does this conform to the contracted design system?',
    h: 'Does this look AI-generated?',
    s: 'How much slop does this design contain?',
  },
  { attr: 'Kind', d: 'Contract conformance verification', h: 'Anti-slop gate at generation time', s: 'Anti-slop evaluation skill' },
  { attr: 'Delivery', d: 'URL API and MCP tools an agent can call', h: 'Agent skill (a prompt-encoded rule set)', s: 'Agent skill (a deterministic scoring script)' },
  { attr: 'Checks', d: `${ENGINE_CHECK_COUNT} in ${CATEGORIES} categories`, h: '57 binary gates and 6 pre-emit axes', s: '108 tells in 6 families and 2 positive axes' },
  { attr: 'License', d: 'See designesy.org', h: 'MIT', s: 'Apache-2.0' },
  { attr: `GitHub stars, ${RESEARCHED}`, d: null, h: '20.5k', s: '40 (parent repository)' },
];

// Where the three overlap: designesy check, then the others' equivalents.
const SHARED = [
  { d: 'v06, v22', what: 'Contrast (WCAG AA and APCA)', h: 'gates 40, 41', s: 'X5 (critical)' },
  { d: 'v03', what: 'Focus-visible rings', h: 'gate 26', s: 'X14' },
  { d: 'v05', what: 'prefers-reduced-motion', h: 'gate 27', s: 'none' },
  { d: 'v11', what: 'No transition: all', h: 'gate 10', s: 'none' },
  { d: 'v28', what: 'Reading width 45 to 75ch', h: 'gate 25', s: 'none' },
  { d: 'v26', what: 'At most 3 font families', h: 'gate 37', s: 'none' },
  { d: 'v02', what: 'No horizontal scroll', h: 'gate 34', s: 'none' },
  { d: 'v24', what: 'Touch targets 44px and up (WCAG 2.5.5)', h: 'gate 26, in part', s: 'none' },
];

const DESIGNESY_ONLY = [
  { id: 'v01', what: 'Token values match the live :root foundation (contract to live conformance)' },
  { id: 'v08, v09, v10', what: 'Poise and Takt verification: the interaction-feel contract' },
  { id: 'v12', what: 'will-change kept to transform and opacity' },
  { id: 'v13', what: 'Press scales 0.96 and 0.985, above the 0.95 floor' },
  { id: 'v14', what: 'Cadence typography rules match the contract' },
  { id: 'v15', what: 'Font smoothing: antialiased and grayscale' },
  { id: 'v16', what: 'A rem-based scale with a 16px root' },
  { id: 'v17', what: 'Line-height by role (headings 1.08, body 1.55)' },
  { id: 'v18', what: 'text-wrap: balance and pretty both present' },
  { id: 'v19', what: 'tabular-nums in 8 places or more' },
  { id: 'v20', what: '::selection styled in the brand accent' },
  { id: 'v21', what: 'Core Web Vitals (LCP 2.5s or less, INP 200ms or less, CLS 0.1 or less), measured by the full audit in a browser; the static score marks it manual' },
  { id: 'v23', what: 'Duration tokens, --duration-quick to --duration-slow' },
  { id: 'x01, x02, x03', what: 'font-synthesis, text-underline-position and skip-ink' },
  { id: 'v27', what: 'Input font size of 16px or more (no iOS zoom)' },
  { id: 'v29', what: 'Token layers, primitive to semantic to component (DSAF A1.1)' },
  { id: 'v34', what: 'AI-disclosure readiness (EU AI Act Article 50, which applies from 2 August 2026)' },
  { id: 'v35', what: 'Forced-colors readiness' },
  { id: 'v36', what: 'Unicode security: UTS #39 confusables in token names and CSS' },
  { id: 'v37', what: 'DESIGN.md spec layer (DESIGN.md format lint)' },
];

const THEIRS_ONLY = [
  { what: 'AI-slop look: purple gradients, centred heroes, fake chrome', where: 'hallmark 1 to 7, 42, 43, 45, 47; slop-eval C1 to C15, T1 to T10, K1 to K27, L1 to L21' },
  { what: 'Structural variety across pages', where: 'hallmark 8, 20, 21, 32, 57; slop-eval L15, L19, L21, axis 7' },
  { what: 'Signature and uniqueness, a positive rubric', where: 'slop-eval axis 7 (a 7-element formula, weighted 3 times)' },
  { what: 'Cohesion, a positive rubric', where: 'slop-eval axis 8 (4 checks)' },
  { what: 'Invented metrics and fake copy', where: 'hallmark 46; slop-eval W3' },
  { what: 'AI fingerprints in navigation and footer', where: 'hallmark 42, 43; slop-eval L14, L20, K12' },
  { what: 'Re-drawn UI chrome: fake browser bars, phone frames', where: 'hallmark 47; slop-eval K7, K16' },
  { what: 'Token improvisation: inline hex that bypasses the token block', where: 'hallmark 48; slop-eval C9, C10' },
  { what: 'Hover boop, hover lift and hover scale', where: 'hallmark 11; slop-eval M2, M4' },
  { what: 'Dead controls and fake interactivity', where: 'slop-eval M8 (critical)' },
  { what: 'Pre-emit self-critique on 6 axes scored 1 to 5', where: 'hallmark' },
];

const FIELD = [
  { name: 'Impeccable', approach: '46 AI-slop tells, in the slop-eval lineage', note: 'The largest tell catalogue, community-sourced' },
  { name: 'design-slop-cop', approach: '14 anti-slop patterns, rule-based', note: 'Light and fast, with a focused set' },
  { name: 'anti-slop-design', approach: 'Design-quality guardrails', note: 'Lints before output instead of scoring after' },
  { name: 'Atlassian ADS MCP', approach: 'A design-system MCP server (v0.21.1)', note: 'Benchmarked against design.md: fewer tokens, lower variance' },
];

const SOURCES = [
  { what: 'Designesy score', where: `designesy.org's own score, measured ${SCORES_DATE}, engine ${SCORES_ENGINE_VERSION}` },
  { what: 'hallmark, 57 gates', where: 'github.com/Nutlope/hallmark, skills/hallmark/references/slop-test.md' },
  { what: 'slop-eval, 108 tells', where: 'github.com/fabricioctelles/skills, skills/slop-eval/references/tells.md' },
  { what: 'slop-eval scoring', where: 'github.com/fabricioctelles/skills, skills/slop-eval/SKILL.md' },
  { what: 'slop-eval upstream', where: 'pols.dev/slop.md' },
  { what: '@google/design.md', where: 'npmjs.com/package/@google/design.md (v0.4.0 at research date, Apache 2.0)' },
];

export default function BenchmarksPage() {
  return (
    <>
      <Topbar />
      <main id="main-content" data-pagefind-body className="wb-page benchmarks-page">
        <section className="wb-hero">
          <div className="wb-label">
            3 tools · researched {RESEARCHED} · {SELF ? `self-score ${fmt(SELF.score)} ${SELF.grade}` : 'self-score'}
          </div>
          <h1 className="wb-h1">Benchmarks</h1>
          <p className="wb-lede">
            Three tools, three questions. hallmark stops slop as a design is
            generated, slop-eval scores slop after the fact, and Designesy
            verifies a site against a versioned contract. Where they overlap,
            and what each one catches alone.
          </p>
          <div className="wb-actions">
            <Link href="/benchmarks/slop-off" className="wb-btn wb-btn--primary">
              Slop Off 115-page audit
            </Link>
            <Link href="/methodology" className="wb-btn wb-btn--secondary">
              Read the methodology
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="Benchmark overview">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Tools compared</p>
              <p className="wb-figure">3</p>
              <p className="wb-note">Designesy, hallmark, and slop-eval, researched {RESEARCHED}.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Designesy checks</p>
              <p className="wb-figure">{ENGINE_CHECK_COUNT}</p>
              <p className="wb-note">Across {CATEGORIES} categories, including {ENGINE_MANUAL_CHECK_COUNT} browser-manual.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Shared overlap</p>
              <p className="wb-figure">{SHARED.length} checks</p>
              <p className="wb-note">Designesy checks with an equivalent in hallmark or slop-eval.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Self-score</p>
              <p className="wb-figure">{SELF ? `${fmt(SELF.score)} ${SELF.grade}` : 'Not scored'}</p>
              <p className="wb-note">Measured {SCORES_DATE} on designesy.org, engine {SCORES_ENGINE_VERSION}.</p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="bm-tools-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="bm-tools-h">
              The three tools
            </h2>
            <p className="wb-note">
              Designesy from its registry; the others as researched on {RESEARCHED}.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="The three tools comparison">
            <table className="wb-table">
              <caption className="sr-only">
                Designesy, hallmark and slop-eval compared, attribute by attribute.
              </caption>
              <thead>
                <tr>
                  <th scope="col"><span className="sr-only">Attribute</span></th>
                  <th scope="col">Designesy</th>
                  <th scope="col">hallmark</th>
                  <th scope="col">slop-eval</th>
                </tr>
              </thead>
              <tbody>
                {TOOLS.map((t) => (
                  <tr key={t.attr}>
                    <th scope="row">{unbroken(t.attr)}</th>
                    <td>{t.d === null ? <NotMeasured /> : unbroken(t.d)}</td>
                    <td>{unbroken(t.h)}</td>
                    <td>{unbroken(t.s)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="wb-prose">
            A full pipeline can use all three: hallmark while a design is
            generated, slop-eval to score what exists, Designesy to verify the
            result against the contract. Of the three, only Designesy scores a
            URL through an API, which is what CI and automated pipelines call.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="bm-shared-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="bm-shared-h">
              Where they overlap
            </h2>
            <p className="wb-note">
              {SHARED.length} Designesy checks with an equivalent in either tool.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Shared checks overlap">
            <table className="wb-table">
              <caption className="sr-only">
                Designesy checks with an equivalent in hallmark or slop-eval.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Check</th>
                  <th scope="col">What it asks</th>
                  <th scope="col">hallmark</th>
                  <th scope="col">slop-eval</th>
                </tr>
              </thead>
              <tbody>
                {SHARED.map((r) => (
                  <tr key={r.d}>
                    <th scope="row" className="wb-mono" style={{ whiteSpace: 'nowrap' }}>{r.d}</th>
                    <td>{r.what}</td>
                    <td>{r.h}</td>
                    <td>{r.s}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="bm-ours-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="bm-ours-h">
              What Designesy checks that they do not
            </h2>
            <p className="wb-note">
              {DESIGNESY_ONLY.length} checks with no hallmark or slop-eval equivalent.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Designesy-only checks">
            <table className="wb-table">
              <caption className="sr-only">
                Designesy checks with no hallmark or slop-eval equivalent.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Check</th>
                  <th scope="col">What it verifies</th>
                </tr>
              </thead>
              <tbody>
                {DESIGNESY_ONLY.map((c) => (
                  <tr key={c.id}>
                    <th scope="row" className="wb-mono" style={{ whiteSpace: 'nowrap' }}>{c.id}</th>
                    <td>{unbroken(c.what)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="bm-theirs-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="bm-theirs-h">
              What they check that Designesy does not
            </h2>
            <p className="wb-note">
              The gaps: how a design looks, which the contract leaves to them.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="hallmark and slop-eval only checks">
            <table className="wb-table">
              <caption className="sr-only">
                Checks in hallmark or slop-eval that Designesy does not run.
              </caption>
              <thead>
                <tr>
                  <th scope="col">What it checks</th>
                  <th scope="col">Where it lives</th>
                </tr>
              </thead>
              <tbody>
                {THEIRS_ONLY.map((c) => (
                  <tr key={c.what}>
                    <th scope="row">{unbroken(c.what)}</th>
                    <td>{unbroken(c.where)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="bm-self-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="bm-self-h">
              On designesy.org itself
            </h2>
            <p className="wb-note">
              Measured {SCORES_DATE}.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Each tool on designesy.org">
            <table className="wb-table">
              <caption className="sr-only">
                Each tool on designesy.org.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Tool</th>
                  <th scope="col">Result</th>
                  <th scope="col">What it found</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Designesy</th>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {SELF ? `${SELF.grade} ${fmt(SELF.score)}` : 'Not scored'}
                  </td>
                  <td>
                    {SELF
                      ? `${SELF.pass} pass, ${SELF.warn} warn, ${SELF.fail} fail, ${SELF.skip} skipped. ${ENGINE_MANUAL_CHECK_COUNT} manual checks (${MANUAL_ITEMS.join(', ')}) need a browser, so they sit outside the score.`
                      : ''}
                  </td>
                </tr>
                <tr>
                  <th scope="row">hallmark</th>
                  <td style={{ whiteSpace: 'nowrap' }}>Not run</td>
                  <td>
                    A skill with no URL API. Expected to flag near-pure black and white, zero-chroma neutrals and the navigation structure.
                  </td>
                </tr>
                <tr>
                  <th scope="row">slop-eval</th>
                  <td style={{ whiteSpace: 'nowrap' }}>Not run</td>
                  <td>
                    A skill with no URL API. Expected to flag the cool charcoal dark theme, the mono house voice (minor), and to pass the focus states.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="bm-field-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="bm-field-h">
              The wider field
            </h2>
            <p className="wb-note">
              Newer entrants worth tracking, as of {RESEARCHED}.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="The wider field">
            <table className="wb-table">
              <caption className="sr-only">
                Newer design-verification tools, as of {RESEARCHED}.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Tool</th>
                  <th scope="col">Approach</th>
                  <th scope="col">What sets it apart</th>
                </tr>
              </thead>
              <tbody>
                {FIELD.map((f) => (
                  <tr key={f.name}>
                    <th scope="row">{f.name}</th>
                    <td>{unbroken(f.approach)}</td>
                    <td>{unbroken(f.note)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="wb-prose">
            mcpservers.org indexed 81 design-related MCP servers on {RESEARCHED}.
            The Designesy MCP server has 17 tools; see the{' '}
            <Link href="/docs/mcp" className="wb-link">MCP docs</Link>.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="bm-src-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="bm-src-h">
              Sources
            </h2>
            <p className="wb-note">
              Primary repositories, specs, and self-score provenance as of {RESEARCHED}.
            </p>
          </div>
          <dl className="wb-grid-2">
            {SOURCES.map((s, idx) => (
              <div key={s.what} className={`wb-cell${idx % 2 === 1 ? ' wb-wall' : ''}`}>
                <dt className="wb-h3">{s.what}</dt>
                <dd className="wb-prose" style={{ margin: 0 }}>{unbroken(display(s.where))}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="wb-section" aria-labelledby="bm-next-h">
          <h2 className="wb-h2" id="bm-next-h">Next steps</h2>
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-mono" style={{ margin: 0 }}>/benchmarks/slop-off</p>
              <h3 className="wb-h3">
                <Link href="/benchmarks/slop-off" className="wb-link">
                  Slop Off 115-page audit
                </Link>
              </h3>
              <p className="wb-note">
                A dated 2026-12-06 record of WCAG 2.2 AA and {BASELINE_IDS.length} baseline-check results across five models; the Standard scope was retired.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-mono" style={{ margin: 0 }}>/methodology</p>
              <h3 className="wb-h3">
                <Link href="/methodology" className="wb-link">
                  The methodology
                </Link>
              </h3>
              <p className="wb-note">
                Every Designesy check, its weight and how it is decided.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-mono" style={{ margin: 0 }}>/score</p>
              <h3 className="wb-h3">
                <Link href="/score" className="wb-link">
                  Check a site
                </Link>
              </h3>
              <p className="wb-note">
                Run the engine on a URL against your own contract ({FIDELITY_IDS.length} fidelity checks), or read the {BASELINE_IDS.length} baseline checks.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Export this page</p>
              <AgentActions mdPath="/benchmarks.md" label="the benchmarks page" />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
