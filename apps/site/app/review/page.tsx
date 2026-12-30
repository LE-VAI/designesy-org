import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import '../waveb.css';
import './review.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { CONTRACT_VERSION } from '../lib/design-system-contract';
import { AgentActions } from '../lib/agent-actions';
import { designReviewKit } from '../lib/kits/design-review';
import { FIELD_CHECK_LIST, outcomeLabel, versionsSince } from '../lib/field-checks';

export const metadata: Metadata = pageMeta({
  title: 'Review',
  description:
    'Designesy Review: quality gate for interfaces, systems, and agent output. Eight dimensions and dated public field checks.',
  path: '/review',
  ogDescription:
    'Review leads with consequences instead of personal taste. Eight dimensions and dated public field checks.',
  twitterDescription: 'Quality gate for public artifacts · designesy.org/review',
});

// The dimensions are the kit's own (lib/kits/design-review), so this page and
// the kit it hands off cannot list different questions.
const DIMENSIONS = designReviewKit.dimensions;

const STANDARD = 'The artifact should feel considered after it becomes functional.';

// "Review against": each row's last cell is the version that carries its rules.
const REVIEW_AGAINST = [
  { href: '/contracts/design-system', title: 'Design system contract', meta: 'Human home and machine export · Poise, Takt, Cadence, Acoustics', side: `now ${CONTRACT_VERSION}` },
  { href: '/labs/poise', title: 'Lab One · Poise', meta: 'Restrained interaction', side: 'adopted v0.1.1' },
  { href: '/labs/takt', title: 'Lab Two · Takt', meta: 'Interface feel', side: 'adopted v0.1.2' },
  { href: '/labs/cadence', title: 'Lab Three · Cadence', meta: 'Text rhythm', side: 'adopted v0.1.3' },
  { href: '/labs/acoustics', title: 'Lab Four · Acoustics', meta: 'Interaction sound', side: 'adopted v0.3.0' },
  { href: '/kits/design-review', title: 'Use Kit One · Design Review', meta: 'Runnable package of these dimensions', side: `kit v${designReviewKit.version}` },
];

const REVIEW_CHECKS = [
  'Separate observed behavior from derived judgment',
  'Name tradeoffs',
  'Identify hidden burdens',
  'Check missing states',
  'Verify accessibility, responsiveness, keyboard flow',
  'Check persistence, performance, and source provenance',
  'Recommend concrete corrections',
];

const OLDEST = FIELD_CHECK_LIST.reduce((a, c) => (c.reviewed < a ? c.reviewed : a), FIELD_CHECK_LIST[0].reviewed);

function SecHead({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  return (
    <div className="wb-sec-head">
      <h2 className="wb-h2" id={id}>
        {title}
      </h2>
      {children ?? <div />}
    </div>
  );
}

export default function ReviewPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page rv-index">
        <section className="wb-hero">
          <h1 className="wb-h1">Review</h1>
          <p className="wb-lede">Review leads with consequences and evidence.</p>
          <p className="wb-note">
            Designesy Review is the quality-control layer for interfaces, products, artifacts, identity systems, design
            systems, agent output, and environmental or experiential design. It evaluates purpose, clarity, context,
            inclusion, system coherence, durability, delight, responsibility, and verification proof.
          </p>
          <div className="wb-actions">
            <Link className="wb-btn wb-btn--primary" href="/kits/design-review" data-cuelume-press>
              Open the review kit
            </Link>
          </div>
        </section>

        <section className="wb-section" id="field-checks" aria-labelledby="rv-ledger-h">
          <SecHead id="rv-ledger-h" title="Field checks">
            <p className="wb-note">
              {FIELD_CHECK_LIST.length} published field checks. Each is a dated record: it shows the day it was reviewed and
              how many contract versions have been adopted since. The contract is now {CONTRACT_VERSION}.
            </p>
          </SecHead>
          <div className="wb-table-wrap" data-scroll-region="Published field checks">
            <table className="wb-table rv-ledger">
              <caption className="sr-only">
                Published field checks: what each reviewed, when, how many contract versions have shipped since, and its
                outcome.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Field check</th>
                  <th scope="col">Subject</th>
                  <th scope="col" className="is-num">
                    Reviewed
                  </th>
                  <th scope="col" className="is-num">
                    Versions since
                  </th>
                  <th scope="col">Outcome</th>
                </tr>
              </thead>
              <tbody>
                {FIELD_CHECK_LIST.map((c) => (
                  <tr key={c.href}>
                    <th scope="row">
                      <Link className="wb-link" href={c.href}>
                        {c.title}
                      </Link>
                    </th>
                    <td>{c.kind}</td>
                    <td className="is-num">
                      {c.reviewed}
                      {c.checkedAgain && <span className="rv-again">{`checked again ${c.checkedAgain}`}</span>}
                    </td>
                    <td className="is-num">{versionsSince(c.reviewed)}</td>
                    <td>{outcomeLabel(c.outcome)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="wb-note">
            Field checks publish when an artifact is live enough to judge; the oldest is from {OLDEST}. A check that is
            checked again keeps its findings as reviewed and says what changed. Empty slots are not advertised as upcoming
            reviews.
          </p>
        </section>

        <section className="wb-section" id="dimensions" aria-labelledby="rv-dims-h">
          <SecHead id="rv-dims-h" title="Review dimensions">
            <p className="wb-note">The {DIMENSIONS.length} questions every field check answers, from Use Kit One.</p>
          </SecHead>
          <div className="wb-table-wrap" data-scroll-region="Review dimensions">
            <table className="wb-table">
              <caption className="sr-only">The review dimensions and the question each asks.</caption>
              <thead>
                <tr>
                  <th scope="col" className="rv-num">
                    No.
                  </th>
                  <th scope="col">Dimension</th>
                  <th scope="col">What it asks</th>
                </tr>
              </thead>
              <tbody>
                {DIMENSIONS.map((d) => (
                  <tr key={d.num}>
                    <td className="rv-num">{d.num}</td>
                    <th scope="row">{d.title}</th>
                    <td>{d.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="stance" aria-labelledby="rv-stance-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="rv-stance-h">
                Agent review stance
              </h2>
              <p className="wb-note">What an agent or reviewer does on every pass.</p>
            </div>
            <div className="wb-cell wb-wall">
              <ol className="rv-list">
                {REVIEW_CHECKS.map((c) => (
                  <li key={c} className="wb-prose">
                    {c}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="wb-section" id="quality-bar" aria-labelledby="rv-bar-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="rv-bar-h">
                Quality bar
              </h2>
              <p className="wb-lede">{STANDARD}</p>
              <p className="wb-note">
                Functional is the baseline. Considered is the bar. An artifact is ready when every dimension has been
                checked, tradeoffs have been named, and the remaining tensions are documented in the open.
              </p>
            </div>
            <dl className="wb-cell wb-wall rv-facts">
              <div>
                <dt>Baseline</dt>
                <dd>Functional</dd>
              </div>
              <div>
                <dt>Bar</dt>
                <dd>Considered</dd>
              </div>
              <div>
                <dt>Checked</dt>
                <dd>{DIMENSIONS.length} dimensions</dd>
              </div>
              <div>
                <dt>Method</dt>
                <dd>Kit One v{designReviewKit.version}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="wb-section" id="kit" aria-labelledby="rv-kit-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="rv-kit-h">
                Use this as a kit
              </h2>
              <p className="wb-note">
                Kit One · Design Review is the portable package of these dimensions for agents and teams: prompt, output
                format, verification, and anti-patterns, ready to hand off as a shareable path.
              </p>
              <p>
                <Link className="wb-link" href="/kits/design-review">
                  Open Kit One · Design Review
                </Link>
              </p>
            </div>
            {/* Read from the kit record /kits/design-review.json serves, so the
                facts cannot drift from the package. */}
            <dl className="wb-cell wb-wall rv-facts">
              <div>
                <dt>Status</dt>
                <dd>Live</dd>
              </div>
              <div>
                <dt>Version</dt>
                <dd>v{designReviewKit.version}</dd>
              </div>
              <div>
                <dt>Dimensions</dt>
                <dd>{designReviewKit.dimensions.length}</dd>
              </div>
              <div>
                <dt>Permission</dt>
                <dd>{designReviewKit.permission.split(' · ')[0]}</dd>
              </div>
              <div>
                <dt>Machine export</dt>
                <dd>design-review.json</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="wb-section" id="review-against" aria-labelledby="rv-against-h">
          <SecHead id="rv-against-h" title="Review against">
            <p className="wb-note">The rules a field check reads, and the version that carries each.</p>
          </SecHead>
          <div className="wb-table-wrap" data-scroll-region="Review against">
            <table className="wb-table">
              <caption className="sr-only">The sources a review is judged against, and their versions.</caption>
              <thead>
                <tr>
                  <th scope="col">Source</th>
                  <th scope="col">What it carries</th>
                  <th scope="col" className="is-num">
                    Version
                  </th>
                </tr>
              </thead>
              <tbody>
                {REVIEW_AGAINST.map((r) => (
                  <tr key={r.href}>
                    <th scope="row">
                      <Link className="wb-link" href={r.href}>
                        {r.title}
                      </Link>
                    </th>
                    <td>{r.meta}</td>
                    <td className="is-num">{r.side}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-label="About review">
          <div className="wb-closing">
            <p className="wb-note">
              Review language and quality discipline for public artifacts. Published reviews live under /review. Each field
              check is a dated record: it shows its review date and how many contract versions have been adopted since.
            </p>
            <AgentActions mdPath="/review.md" label="the review index" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
