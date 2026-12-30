import type { Metadata } from 'next';
import Link from 'next/link';
import '../../waveb.css';
import '../learn.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { DataTable } from '../../lib/data/figure';
import { pageMeta } from '../../lib/site-meta';
import { CONTRACT_VERSION, designSystemContract } from '../../lib/design-system-contract';
import { AgentActions } from '../../lib/agent-actions';
import { CHECKS, ENGINE_CHECK_COUNT, ENGINE_SCORED_CHECK_COUNT } from '../../lib/check-definitions';
import { BASELINE_IDS } from '../../lib/own-contract/baseline';

export const metadata: Metadata = pageMeta({
  title: 'What is design verification?',
  description:
    'Design verification is the automated evaluation of a live site against a published design system contract. What it is, the four-part contract it runs against, and the three checks that distinguish it from adjacent practices.',
  path: '/learn/what-is-design-verification',
  type: 'article',
  ogTitle: 'What is design verification? · Designesy',
  ogDescription:
    'The automated evaluation of a live site against a published design system contract: defined, distinguished from linting and regression, and made runnable.',
  twitterDescription:
    'Design verification, defined · designesy.org/learn/what-is-design-verification',
});

const CONTRACT_LAYERS = [
  {
    num: '01',
    name: 'Tokens',
    desc: 'Named values (color, type, spacing, radius, motion, depth) that a site promises to use and no others. Drift here is the cheapest problem to catch.',
  },
  {
    num: '02',
    name: 'Rules',
    desc: 'Anti-patterns and required patterns the contract forbids or mandates: no raw hex, no magic numbers, focus-visible everywhere a pointer can go.',
  },
  {
    num: '03',
    name: 'Behavior',
    desc: 'How an interface responds to touch, keyboard, sound, and reduced-motion preferences. Poise, Takt, Cadence, and Acoustics are the names Designesy gives these layers.',
  },
  {
    num: '04',
    name: 'Verification',
    desc: `A runnable checklist (${ENGINE_CHECK_COUNT} checks in Designesy's case, ${ENGINE_SCORED_CHECK_COUNT} of them automated) that checks a live URL against a contract's tokens, rules, and behavior and returns findings; it returns a grade only when a contract is supplied.`,
  },
];

// The promise the figure follows: a hover that answers quickly and names what
// it moves. Each value below is read from the contract module or the check
// registry, so the figure cannot print a value the site no longer ships. A
// missing rule or check stops the build.
const MOTION = designSystemContract.motion;
const EXPLICIT_RULE = MOTION.ten_standards.find((s) => s.includes('transition:all'));
const RULE_CHECK = CHECKS.find((c) => c.id === 'v11');
if (!EXPLICIT_RULE || !RULE_CHECK) {
  throw new Error('The design verification article traces the transition:all rule and check v11, and one of them is missing.');
}
const EXPLICIT = EXPLICIT_RULE;
const CHECK_V11 = RULE_CHECK;

// One row per practice; the last is the one this article defines. The columns
// are the three properties that set verification apart (what a practice reads,
// what it measures against, what it returns) and when it runs.
const PRACTICES = [
  ['Design linting', 'Source files', 'The linter\'s token rules', 'Warnings about token misuse', 'In CI, before the site ships'],
  ['Visual regression', 'Screenshots, before and after', 'A baseline captured earlier', 'Pixel differences: what drifted', 'After a change, against that baseline'],
  ['Heuristic review', 'The interface, as a reviewer sees it', 'The reviewer\'s judgment', 'Findings in prose, with no grade', 'When a reviewer runs it'],
  [
    'Design verification',
    'The HTML and CSS a live URL sends',
    'A published, versioned contract',
    `Per-check findings (${BASELINE_IDS.length} baseline checks without a contract, or a fidelity grade with one)`,
    'Against production, the same way every time',
  ],
];

const WHERE_TO_SEE_IT = [
  {
    href: '/score',
    title: 'Check a URL',
    desc: `Check any live site against your own contract, or read the ${BASELINE_IDS.length} baseline checks, including this one`,
    path: '/score',
  },
  {
    href: '/contracts/design-system',
    title: 'Read the contract',
    desc: `Designesy design system ${CONTRACT_VERSION}: tokens, rules, behavior, verification`,
    path: '/contracts/design-system',
  },
  {
    href: '/learn/design-verification-vs-linting-vs-visual-regression',
    title: 'Comparison article',
    desc: 'Design verification vs design linting vs visual regression',
    path: '/learn/design-verification-vs-linting-vs-visual-regression',
  },
  {
    href: '/learn/why-we-built-a-public-design-score',
    title: 'Why a public score',
    desc: 'The argument for publishing designesy.org’s own grade',
    path: '/learn/why-we-built-a-public-design-score',
  },
];

export default function WhatIsDesignVerificationPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page learn-what-is">
        <section className="wb-hero">
          <h1 className="wb-h1">What is design verification?</h1>
          <p className="wb-lede">
            The automated evaluation of a live site against a published design
            system contract.
          </p>
          <p className="wb-note">
            Design verification sits between three established practices (design
            linting, visual regression, and heuristic design review) and does
            something none of them do alone: it asks whether a live
            site keeps the promises its own design system makes, and returns
            findings any visitor can read, and a grade when the site or visitor supplies a contract.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="def-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="def-h">Working definition</h2>
            <p className="wb-note">
              Design verification is the automated evaluation of a live site
              against a published design system contract, returning per-check
              findings, with a contract fidelity score and grade only when a contract is present.
            </p>
          </div>
          <p className="wb-prose">
            Three words in that sentence do the work. <strong>Automated</strong>{' '}
            means the same checks run the same way for every URL, with no
            human reviewer in the loop. <strong>Live</strong> means the input is the
            site your visitors receive, rather than a source tree or a screenshot.{' '}
            <strong>Published contract</strong> means the standard is public,
            versioned, and citable: the same one for every site it scores.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="layers-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="layers-h">The four-part contract</h2>
            <p className="wb-note">
              A design system contract, in the verification sense, goes beyond a
              Figma library: it is a layered agreement a site makes about how it
              will look, feel, and behave, plus a checklist that scores
              whether it keeps that agreement.
            </p>
          </div>
          <div className="learn-trace">
            <div className="learn-trace-station">
              <span className="learn-trace-node" aria-hidden="true" />
              <h3>{CONTRACT_LAYERS[0].name}</h3>
              <p>{CONTRACT_LAYERS[0].desc}</p>
              <p className="learn-trace-value">
                The promise as a token: <code>{MOTION.duration_fast.token}</code> is{' '}
                <code>{MOTION.duration_fast.value}</code> and <code>{MOTION.ease_out.token}</code> is{' '}
                <code>{MOTION.ease_out.value}</code>.
              </p>
            </div>
            <div className="learn-trace-station">
              <span className="learn-trace-node" aria-hidden="true" />
              <h3>{CONTRACT_LAYERS[1].name}</h3>
              <p>{CONTRACT_LAYERS[1].desc}</p>
              <p className="learn-trace-value">As a rule: {EXPLICIT}.</p>
            </div>
            <div className="learn-trace-station">
              <span className="learn-trace-node" aria-hidden="true" />
              <h3>{CONTRACT_LAYERS[2].name}</h3>
              <p>{CONTRACT_LAYERS[2].desc}</p>
              <p className="learn-trace-value">
                As behavior: a hover whose transition names what it moves, for example{' '}
                <code>transition: transform {MOTION.duration_fast.token} {MOTION.ease_out.token}</code>.
              </p>
            </div>
            <div className="learn-trace-station" data-terminal>
              <span className="learn-trace-node" aria-hidden="true" />
              <h3>{CONTRACT_LAYERS[3].name}</h3>
              <p>{CONTRACT_LAYERS[3].desc}</p>
              <p className="learn-trace-value">
                As a check: <code>{CHECK_V11.id}</code> reads the stylesheet a site ships. Pass:{' '}
                {CHECK_V11.pass}. Fail: {CHECK_V11.fail}. Of the four layers, the check reads the
                rule; the token and the behavior are the site&apos;s to keep.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="distinguishes-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="distinguishes-h">What distinguishes it</h2>
            <p className="wb-note">
              Three properties, each absent from at least one adjacent practice:
              what it reads, what it measures against, and what it returns.
            </p>
          </div>
          <div className="wb-table-wrap learn-practices">
            <DataTable
              caption="Design linting, visual regression, heuristic review and design verification compared."
              head={['Practice', 'Reads', 'Measures against', 'Returns', 'Runs']}
              rows={PRACTICES}
              stack="rows"
            />
          </div>
        </section>

        <section className="wb-section" aria-labelledby="matters-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="matters-h">Why it matters</h2>
            <p className="wb-note">
              A design system without verification is a document. A verified
              design system is a contract. The difference is whether anyone
              can run the same checks against the same URL and get the same
              grade, including the people who wrote the contract.
            </p>
          </div>
          <p className="wb-prose">
            This is why Designesy publishes its own score. The /score engine runs
            designesy.org against its own contract every time a visitor asks, the
            same definition your site can use. The same checks that grade
            designesy.org run on your site when you supply your contract; without
            one your site gets the {BASELINE_IDS.length} baseline findings.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="see-it-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="see-it-h">Where to see it</h2>
            <p className="wb-note">
              The live verifier, the published contract, and the companion articles.
            </p>
          </div>
          <ul className="learn-index-list">
            {WHERE_TO_SEE_IT.map((item) => (
              <li className="learn-index-item" key={item.href}>
                <Link
                  href={item.href}
                  className="learn-index-row"
                  data-cuelume-press
                >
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
              This is a category-defining article. If you cite it, cite the
              contract version ({CONTRACT_VERSION}) and the score endpoint
              (/api/score) as the primary sources.
            </p>
            <AgentActions mdPath="/learn/what-is-design-verification.md" label="the design verification article" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
