import type { Metadata } from 'next';
import Link from 'next/link';
import '../../waveb.css';
import '../learn.css';
import './why.css';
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

// What the choice costs, both sides as checklists a reader can tick through.
const GIVE_UP = [
  'The ability to quietly score our own site higher than yours',
  'A private threshold we could tune without publishing the change',
  'A score that flatters the publisher: the universal vendor sin',
];

const GET = [
  'A score visitors can verify by running it themselves',
  'A contract that has to remain publishable to remain valid',
  'A grade on designesy.org that can fall, and has',
  'A runnable category definition',
];

const RUN_IT = [
  {
    href: '/score?url=designesy.org',
    title: 'Score designesy.org',
    desc: 'The verifier against its own publisher',
    path: '/score?url=designesy.org',
  },
  {
    href: '/score',
    title: 'Check a page against your contract',
    desc: `Run the ${FIDELITY_IDS.length} fidelity and ${BASELINE_IDS.length} baseline checks against your own site`,
    path: '/score',
  },
  {
    href: '/learn/what-is-design-verification',
    title: 'What is design verification?',
    desc: 'The category definition this score belongs to',
    path: '/learn/what-is-design-verification',
  },
];

export default function WhyPublicScorePage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page learn-why">
        <section className="wb-hero">
          <h1 className="wb-h1">Why a public score</h1>
          <p className="wb-lede">
            A score is a contract you can run.
          </p>
          <p className="wb-note">
            The /score engine checks a page against a contract: designesy.org&rsquo;s own
            contract for designesy.org, the contract you supply for your site, or
            the {BASELINE_IDS.length} baseline checks when no contract is present.
            This article is the short version of why we made that choice, and what it costs.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="why-reasons-h">
          <h2 className="wb-h2" id="why-reasons-h">The four reasons</h2>
          <div className="wb-grid-2 learn-why-list" role="list">
            {REASONS.map((r, i) => (
              <div className={i % 2 ? 'wb-cell wb-wall' : 'wb-cell'} role="listitem" key={r.num}>
                <p className="wb-label">{r.num}</p>
                <h3 className="wb-h3">{r.title}</h3>
                <p className="wb-prose">{r.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-labelledby="why-costs-h">
          <h2 className="wb-h2" id="why-costs-h">What it costs</h2>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h3 className="wb-h3" id="why-give-up-h">We give up</h3>
              <CheckGrid
                labelledBy="why-give-up-h"
                items={checkItemsFromStrings(GIVE_UP, { avoid: true })}
              />
            </div>
            <div className="wb-cell wb-wall">
              <h3 className="wb-h3" id="why-get-h">We get</h3>
              <CheckGrid labelledBy="why-get-h" items={checkItemsFromStrings(GET)} />
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="why-manual-h">
          <h2 className="wb-h2" id="why-manual-h">The honest MANUAL and N/A</h2>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <p className="wb-label">Transparency rule</p>
              <p className="wb-prose learn-why-ink">
                When the engine cannot run a check because it needs a live
                browser (viewport overflow, sound toggle, Core Web Vitals), it
                returns a MANUAL status with a diagnostic string. When a check
                is not applicable because the site lacks the convention (no
                DESIGN.md, no tokens, no buttons), it returns N/A. It does not
                silently pass. A public score that hides its gaps is worse than
                no score.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-prose">
                This is why the audit endpoint returns honest MANUALs until env
                vars are set, and why the static score never claims a check it
                did not run. The grade is only as good as the visibility behind
                it.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="why-run-h">
          <h2 className="wb-h2" id="why-run-h">Run it</h2>
          <ul className="learn-index-list">
            {RUN_IT.map((item) => (
              <li className="learn-index-item" key={item.href}>
                <Link href={item.href} className="learn-index-row" data-cuelume-press>
                  <span className="learn-index-main">
                    <span className="learn-index-title">{item.title}</span>
                    <span className="learn-index-lede">{item.desc}</span>
                  </span>
                  <span className="learn-index-meta">
                    <span className="learn-index-detail">{item.path}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="wb-section" aria-label="Citation and machine actions">
          <div className="wb-closing">
            <p className="wb-note">
              The score is the artifact; this article is the language around it.
              If you cite it, cite /api/score and /contracts/design-system as the
              primary sources rather than this page.
            </p>
            <AgentActions mdPath="/learn/why-we-built-a-public-design-score.md" label="the public score article" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
