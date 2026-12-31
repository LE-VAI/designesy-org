import type { Metadata } from 'next';
import Link from 'next/link';
import '../../waveb.css';
import '../work.css';
import './designesy-org-case.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { AgentActions } from '../../lib/agent-actions';
import { CaseTitle, ScoreDelta, SourceList, StateMove, type Source } from '../case-instrument';

export const metadata: Metadata = pageMeta({
  title: 'designesy.org: D to A case study',
  description:
    'The publisher scored itself, got a D, fixed the gaps, and published the grade. Before and after scores from /api/score: D 67.4 to A 96.3.',
  path: '/work/designesy-org',
  type: 'article',
  ogTitle: 'designesy.org · D to A · Designesy',
  ogDescription:
    'The same engine that grades every other site graded the publisher. D 67.4 → A 96.3: the fixes, the delta table, and the lessons.',
  twitterDescription: 'designesy.org D to A case study · designesy.org/work/designesy-org',
});

const BEFORE_SCORE = 67.4;
const AFTER_SCORE = 96.3;
const BEFORE_COUNTS = { pass: 12, fail: 9, warn: 2, skip: 3 };
const AFTER_COUNTS = { pass: 23, fail: 0, warn: 0, skip: 3 };

const DELTA = [
  { id: 'v01', item: 'Token values match live site :root foundation', before: 'FAIL', after: 'PASS' },
  { id: 'v05', item: 'focus-visible present on all interactive elements', before: 'FAIL', after: 'PASS' },
  { id: 'v06', item: 'Reduced-motion tiering (Tier 1/2/3) not a kill switch', before: 'FAIL', after: 'PASS' },
  { id: 'v11', item: 'No raw hex colors in component CSS', before: 'FAIL', after: 'PASS' },
  { id: 'v14', item: 'Cadence typography contract-diff', before: 'FAIL', after: 'PASS' },
  { id: 'v18', item: 'text-wrap: balance + pretty both present', before: 'WARN', after: 'PASS' },
  { id: 'v19', item: 'tabular-nums: 8 instances across the live CSS', before: 'FAIL', after: 'PASS' },
  { id: 'v08', item: 'Poise interaction rules match live /labs/poise', before: 'FAIL', after: 'PASS' },
  { id: 'v09', item: 'Poise keyboard-path published', before: 'FAIL', after: 'PASS' },
  { id: 'v10', item: 'Takt rules match CSS', before: 'FAIL', after: 'PASS' },
];

const SUMMARY =
  'designesy.org was scored by its own engine and received a D. Failures clustered in four areas: token discipline (raw hex values, unscaled spacing), keyboard affordance (missing focus-visible rings), reduced-motion handling (a global disable instead of tiered motion), and Cadence typography (missing text-wrap, tabular-nums, and font-synthesis guards). Resolving all 9 failures and 2 warnings moved the score from D 67.4 to A 96.3 (+28.9 points).';

const SOURCES: Source[] = [
  {
    href: '/score?url=designesy.org',
    title: 'Score designesy.org now',
    meta: 'Run the live engine against the publisher',
  },
  {
    href: '/contracts/design-system',
    title: 'Design system contract ' + CONTRACT_VERSION,
    meta: 'The standard the score runs against',
  },
  {
    href: '/learn/why-we-built-a-public-design-score',
    title: 'Why a public score',
    meta: 'The argument this case study is evidence for',
  },
  {
    href: '/work',
    title: 'Work · case studies',
    meta: 'Index',
  },
];

const LESSONS = [
  'A score counts once it is public: running the engine against the publisher is the only honest test',
  '9 failures is recoverable; the contract is reachable from a low baseline',
  'The largest single jump came from token discipline: replacing raw hex values and unscaled spacing moved 4 checks at once',
  'A SKIP is not a pass: the 3 browser-only checks remained SKIP because static HTML/CSS analysis cannot run a browser check',
  'v02 and v04 require a browser, and v21 requires PSI or CDP; each is reported as unrun',
];

export default function DesignesyOrgCaseStudy() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page dorg-case-page">
        <section className="wb-hero">
          <div className="wb-label">
            <Link href="/work" className="wb-link">Work</Link>
            {' · Before/after case study · 2026-07-25'}
          </div>
          <CaseTitle name="designesy.org" tail="D to A" />
          <p className="wb-lede">
            The publisher scores itself, fixes the gaps, and publishes the
            grade.
          </p>
          <p className="wb-note">
            The same /api/score engine that grades every other site graded
            designesy.org. The result was a D: 9 failures, 2 warnings, 3
            skips. The fixes were real: token discipline, focus-visible
            rings, reduced-motion tiering, Cadence typography rules, and the
            static halves of the Poise/Takt checks. The score is now A,
            verified on the same terms as everyone else&rsquo;s.
          </p>
          <div className="wb-actions">
            <Link href="/score?url=designesy.org" className="wb-btn wb-btn--primary" data-cuelume-press>
              Score designesy.org now
            </Link>
            <Link href="/work" className="wb-btn wb-btn--secondary" data-cuelume-press>
              All case studies
            </Link>
          </div>
        </section>

        <section className="wb-section" id="summary" aria-labelledby="summary-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="summary-h">Summary</h2>
            <p className="wb-note">Artifact · designesy.org · Date · 2026-07-25</p>
          </div>
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">After</p>
              <p className="wb-figure">{`A ${AFTER_SCORE}`}</p>
              <p className="wb-note">
                {`${AFTER_COUNTS.pass} pass · ${AFTER_COUNTS.warn} warn · ${AFTER_COUNTS.fail} fail · ${AFTER_COUNTS.skip} skip`}
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Before</p>
              <p className="wb-figure">{`D ${BEFORE_SCORE}`}</p>
              <p className="wb-note">
                {`${BEFORE_COUNTS.pass} pass · ${BEFORE_COUNTS.warn} warn · ${BEFORE_COUNTS.fail} fail · ${BEFORE_COUNTS.skip} skip`}
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Gain</p>
              <p className="wb-figure">{`+${(AFTER_SCORE - BEFORE_SCORE).toFixed(1)}`}</p>
              <p className="wb-note">Points gained from resolving all 9 failures and 2 warnings.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Scored</p>
              <p className="wb-figure">2026-07-25</p>
              <p className="wb-note">Captured from the live /api/score endpoint.</p>
            </div>
          </div>
          <p className="wb-prose">{SUMMARY}</p>
        </section>

        <section className="wb-section" id="score-delta" aria-labelledby="score-delta-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="score-delta-h">Score delta</h2>
            <p className="wb-note">Scored by /api/score on 2026-07-25.</p>
          </div>
          <ScoreDelta
            label="Score delta for designesy.org: before and after, scored by /api/score on 2026-07-25"
            host="designesy.org"
            date="2026-07-25"
            runs={[
              { label: 'Before', note: `D · ${BEFORE_SCORE}`, counts: BEFORE_COUNTS },
              { label: 'After', note: `A · ${AFTER_SCORE}`, counts: AFTER_COUNTS },
            ]}
            before={BEFORE_SCORE}
            after={AFTER_SCORE}
            note={
              <>
                <span className="sr-only">{`Grade D, ${BEFORE_SCORE}, to grade A, ${AFTER_SCORE}: `}</span>
                <b>{`+${(AFTER_SCORE - BEFORE_SCORE).toFixed(1)}`}</b>
                {` points. +${AFTER_COUNTS.pass - BEFORE_COUNTS.pass} pass, -${BEFORE_COUNTS.fail - AFTER_COUNTS.fail} fail, -${BEFORE_COUNTS.warn - AFTER_COUNTS.warn} warn; the ${AFTER_COUNTS.skip} browser-only checks remain SKIP (unrun).`}
              </>
            }
          />
        </section>

        <section className="wb-section" id="checks-moved" aria-labelledby="checks-moved-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="checks-moved-h">Checks that moved</h2>
            <p className="wb-note">
              Every check that changed status between the before and after
              score. The fix that moved each one is documented in the
              corrections section.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Checks that moved">
            <table className="wb-table">
              <caption className="sr-only">Checks that changed status between the before and after score.</caption>
              <thead>
                <tr>
                  <th scope="col">Check</th>
                  <th scope="col">What moved</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {DELTA.map((d) => (
                  <tr key={d.id}>
                    <th scope="row" className="wb-mono cs-nowrap">{d.id}</th>
                    <td>{d.item}</td>
                    <td className="cs-nowrap">
                      <StateMove before={d.before} after={d.after} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="corrections" aria-labelledby="corrections-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="corrections-h">Corrections</h2>
              <p className="wb-label">The fix</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-prose">
                Replaced raw hex values with contract tokens across component
                CSS. Added focus-visible rings on every interactive element,
                tiered reduced-motion (Tier 1 remove, Tier 2 soften ≤200ms,
                Tier 3 keep; never a kill switch). Implemented the Cadence
                typography rules: text-wrap balance + pretty, tabular-nums in
                numeric contexts, font-synthesis guards, skip-ink on
                underlines. Fixed the Poise interaction, Poise keyboard-path,
                and Takt feel checks, which had been failing rather than
                unrun.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" id="lessons" aria-labelledby="lessons-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="lessons-h">Lessons</h2>
            <p className="wb-note">Five findings from scoring the publisher on its own engine.</p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <ol className="cs-list">
                {LESSONS.slice(0, 3).map((item, i) => (
                  <li className="cs-list-item" key={item}>
                    <span className="cs-list-num">{String(i + 1).padStart(2, '0')}</span>
                    <span className="cs-list-text">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="wb-cell wb-wall">
              <ol className="cs-list" start={4}>
                {LESSONS.slice(3).map((item, i) => (
                  <li className="cs-list-item" key={item}>
                    <span className="cs-list-num">{String(i + 4).padStart(2, '0')}</span>
                    <span className="cs-list-text">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="wb-section" id="remaining" aria-labelledby="remaining-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="remaining-h">What is still open</h2>
              <p className="wb-label">Unrun checks</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-prose">
                Three checks remain SKIP: v02 (responsive overflow at 4
                viewports), v04 (sound toggle aria-pressed flip), and v21
                (Core Web Vitals). All three require a browser path. The audit
                endpoint at /api/score/audit returns SKIP with diagnostic strings
                until ENABLE_BROWSER_AUDIT=1 and PSI_API_KEY are configured on the
                deployment.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" id="sources" aria-labelledby="sources-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="sources-h">Sources</h2>
            <p className="wb-note">Live re-score route, contract specification, and essay context.</p>
          </div>
          <SourceList items={SOURCES} />
        </section>

        <section className="wb-section" aria-label="Case study summary and markdown export">
          <div className="wb-closing">
            <p className="wb-note">
              Case study · designesy.org · D to A. Before and after scores from
              /api/score, captured 2026-07-25. Three browser-only checks remain
              SKIP (unrun on the current deployment).
            </p>
            <AgentActions mdPath="/work/designesy-org.md" label="the designesy.org case study" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
