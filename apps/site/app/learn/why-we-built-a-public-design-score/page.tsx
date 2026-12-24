import type { Metadata } from 'next';
import Link from 'next/link';
import '../learn.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { CheckGrid } from '../../lib/check-grid';
import { checkItemsFromStrings } from '../../lib/check-items';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { BASELINE_IDS } from '../../lib/own-contract/baseline';
import { FIDELITY_IDS } from '../../lib/own-contract/formula';

export const metadata: Metadata = pageMeta({
  title: 'Why we built a public design score',
  description:
    'A score is a contract you can run. Making it public forces honesty: the same checks that score your site score ours, with the same thresholds.',
  path: '/learn/why-we-built-a-public-design-score',
  type: 'article',
  ogTitle: 'Why a public design score · Designesy',
  ogDescription:
    'A score is a contract you can run. Making it public forces the same checks to grade your site and ours.',
  twitterDescription:
    'Why Designesy publishes its own score · designesy.org/learn',
});

const REASONS = [
  {
    num: '01',
    title: 'A private score is not a score',
    desc: `A score kept inside a tool, a team, or a vendor dashboard is a metric. A contract that anyone can run against their own site, and that designesy.org runs against its own, is public. The first one can drift; the second one cannot. Other sites are checked against the contract they publish or paste; without one, they get the ${BASELINE_IDS.length} baseline findings and no grade.`,
  },
  {
    num: '02',
    title: 'The same checks grade everyone',
    desc: `The engine that checks your site against your contract (${FIDELITY_IDS.length} fidelity checks and ${BASELINE_IDS.length} baseline checks) is the engine designesy.org runs against its own contract. The same thresholds, the same check definitions, the same findings. designesy.org's own grade is public; an outside site gets a grade only when it supplies a contract. If we ever fail our own contract, the score says so on the same surface.`,
  },
  {
    num: '03',
    title: 'A grade is comparable; a diff is not',
    desc: 'Visual regression returns a pixel delta that only means something against a baseline. A contract check returns findings against the system a site chose, so the result is comparable where the contract is comparable; a grade only exists where a contract exists.',
  },
  {
    num: '04',
    title: 'It forces the contract to be publishable',
    desc: 'You cannot publish a score against a contract you cannot publish. The score is downstream of the contract. Making the score public required making the contract public first, which is the larger commitment the score is a proxy for.',
  },
];

export default function WhyPublicScorePage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="surface-page learn-article">
        <section className="surface-header fade-up">
          <p className="surface-eyebrow" data-scramble>Learn · Position</p>
          <h1 className="surface-title" data-scramble>Why a public score</h1>
          <p className="surface-lede">
            A score is a contract you can run.
          </p>
          <p className="surface-note">
            The /score engine checks a page against a contract: designesy.org&rsquo;s own
            contract for designesy.org, the contract you supply for your site, or
            the {BASELINE_IDS.length} baseline checks when no contract is present.
            This article is the short version of why we made that choice, and what it costs.
          </p>
          <AgentActions mdPath="/learn/why-we-built-a-public-design-score.md" label="the public score article" />
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">The four reasons</h2>
          <div className="principle-list">
            {REASONS.map((r) => (
              <div className="principle" key={r.num}>
                <span className="principle-num">{r.num}</span>
                <div className="principle-body">
                  <h3>{r.title}</h3>
                  <p>{r.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">What it costs</h2>
          <div className="doctrine-cols">
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink)', marginBottom: '0.75rem' }}>
                We give up
              </h3>
              <CheckGrid items={checkItemsFromStrings([
                'The ability to quietly score our own site higher than yours',
                'A private threshold we could tune without publishing the change',
                'A score that flatters the publisher: the universal vendor sin',
              ], { avoid: true })} />
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink)', marginBottom: '0.75rem' }}>
                We get
              </h3>
              <CheckGrid items={checkItemsFromStrings([
                'A score visitors can verify by running it themselves',
                'A contract that has to remain publishable to remain valid',
                'A grade on designesy.org that can fall, and has',
                'A runnable category definition',
              ])} />
            </div>
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">The honest MANUAL and N/A</h2>
          <div className="definition">
            <p className="definition-label">Transparency rule</p>
            <p>
              When the engine cannot run a check because it needs a live
              browser (viewport overflow, sound toggle, Core Web Vitals), it
              returns a MANUAL status with a diagnostic string. When a check
              is not applicable because the site lacks the convention (no
              DESIGN.md, no tokens, no buttons), it returns N/A. It does not
              silently pass. A public score that hides its gaps is worse than
              no score.
            </p>
          </div>
          <p className="surface-note">
            This is why the audit endpoint returns honest MANUALs until env
            vars are set, and why the static score never claims a check it
            did not run. The grade is only as good as the visibility behind
            it.
          </p>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Run it</h2>
          <div className="row-stack" role="list">
            <div role="listitem">
              <Link
                href="/score?url=designesy.org"
                className="row"
                data-cuelume-hover="bloom"
                data-cuelume-press
              >
                <span className="row-index">01</span>
                <span className="row-body">
                  <span className="row-title">Score designesy.org</span>
                  <span className="row-meta">The verifier against its own publisher</span>
                </span>
                <span className="row-side">
                  <span className="row-side-line">/score?url=designesy.org</span>
                  <span className="row-side-arrow" aria-hidden="true" />
                </span>
              </Link>
            </div>
            <div role="listitem">
              <Link
                href="/score"
                className="row"
                data-cuelume-hover="bloom"
                data-cuelume-press
              >
                <span className="row-index">02</span>
                <span className="row-body">
                  <span className="row-title">Check a page against your contract</span>
                  <span className="row-meta">Run the {FIDELITY_IDS.length} fidelity and {BASELINE_IDS.length} baseline checks against your own site</span>
                </span>
                <span className="row-side">
                  <span className="row-side-line">/score</span>
                  <span className="row-side-arrow" aria-hidden="true" />
                </span>
              </Link>
            </div>
            <div role="listitem">
              <Link
                href="/learn/what-is-design-verification"
                className="row"
                data-cuelume-hover="bloom"
                data-cuelume-press
              >
                <span className="row-index">03</span>
                <span className="row-body">
                  <span className="row-title">What is design verification?</span>
                  <span className="row-meta">The category definition this score belongs to</span>
                </span>
                <span className="row-side">
                  <span className="row-side-line">/learn/what-is-design-verification</span>
                  <span className="row-side-arrow" aria-hidden="true" />
                </span>
              </Link>
            </div>
          </div>
        </section>

        <div className="status-note">
          The score is the artifact; this article is the language around it.
          If you cite it, cite /api/score and /contracts/design-system as the
          primary sources rather than this page.
        </div>
      </main>

      <Footer />
    </>
  );
}