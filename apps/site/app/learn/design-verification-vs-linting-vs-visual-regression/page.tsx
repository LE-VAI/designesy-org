import type { Metadata } from 'next';
import Link from 'next/link';
import '../../waveb.css';
import '../learn.css';
import './compare.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { DataTable } from '../../lib/data/figure';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';

export const metadata: Metadata = pageMeta({
  title: 'Design verification vs design linting vs visual regression',
  description:
    'Three adjacent practices, three different questions. Token drift, baseline diffing, and contract conformance, plus where each one fails alone.',
  path: '/learn/design-verification-vs-linting-vs-visual-regression',
  type: 'article',
  ogTitle: 'Verification vs linting vs regression · Designesy',
  ogDescription:
    'Three adjacent practices, three different questions, and where each one fails alone. The case for layering them.',
  twitterDescription:
    'Design verification vs linting vs regression · designesy.org/learn',
});

const PRACTICES = [
  {
    num: '01',
    name: 'Design linting',
    question: 'Does the source use the tokens?',
    input: 'Source files: CSS, TS, JSX',
    output: 'Warnings, fixes, inline suggestions',
    scope: 'Token misuse, magic numbers, raw hex',
    fails: 'It cannot see what shipped. A linter that passes in CI does not protect the visitor who receives a different CSS bundle than the one linted.',
  },
  {
    num: '02',
    name: 'Visual regression',
    question: 'Did the pixels change?',
    input: 'Screenshots, before and after',
    output: 'Pixel diffs, masked regions, flake flags',
    scope: 'Layout drift, unexpected reflow, removed elements',
    fails: 'It needs a baseline to diff against. New work has no baseline, and a pixel-perfect diff can mask a contract violation that happens to look the same.',
  },
  {
    num: '03',
    name: 'Design verification',
    question: 'Does the live site keep the contract?',
    input: 'A live URL: the HTML and CSS its server sends',
    output: 'Per-check contract findings, with a fidelity grade when a contract is provided',
    scope: 'Tokens, rules, behavior, and verification: all four contract layers',
    fails: 'It cannot inspect what it cannot fetch. Pages behind auth, paywalls, or bot challenges are scored on what the verifier can receive.',
  },
];

// The four rows of the side-by-side, in reading order. The practices are the
// table's columns, so one attribute reads across all three (compare.css).
const ATTRIBUTES = [
  { key: 'question', label: 'Question' },
  { key: 'input', label: 'Input' },
  { key: 'output', label: 'Output' },
  { key: 'scope', label: 'Scope' },
] as const;

const READ_NEXT = [
  {
    href: '/learn/what-is-design-verification',
    title: 'What is design verification?',
    desc: 'The category definition article',
    path: '/learn/what-is-design-verification',
  },
  {
    href: '/learn/why-we-built-a-public-design-score',
    title: 'Why a public score',
    desc: 'The argument for publishing designesy.org’s own grade',
    path: '/learn/why-we-built-a-public-design-score',
  },
];

export default function ComparisonPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page learn-compare">
        <section className="wb-hero">
          <h1 className="wb-h1">Verification vs linting vs regression</h1>
          <p className="wb-lede">
            Three adjacent practices, three different questions.
          </p>
          <p className="wb-note">
            Design linting, visual regression, and design verification are
            often grouped together as &ldquo;design quality tooling.&rdquo;
            They answer different questions, take different inputs, and fail
            in different places. This article is the side-by-side.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="compare-questions-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="compare-questions-h">The three questions</h2>
            <p className="wb-note">
              Each practice compared across the question it asks, its input, its
              output, and its scope.
            </p>
          </div>
          <div className="wb-table-wrap learn-compare-table">
            <DataTable
              caption="Design linting, visual regression and design verification compared, attribute by attribute."
              head={[<span key="h" className="sr-only">Attribute</span>, ...PRACTICES.map((p) => p.name)]}
              rows={ATTRIBUTES.map((a) => [a.label, ...PRACTICES.map((p) => p[a.key])])}
              stack="rows"
            />
          </div>
          <div className="learn-compare-fails">
            <h3 className="learn-compare-fails-title">Where each fails alone</h3>
            {PRACTICES.map((p) => (
              <p className="wb-prose" key={p.num}>
                <strong>{p.name}.</strong> {p.fails}
              </p>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-labelledby="compare-layer-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="compare-layer-h">Why they layer</h2>
            <p className="wb-note">
              Linting catches token drift at authoring time. Regression
              catches pixel drift at shipping time. Verification catches
              contract drift at visitor time.
            </p>
          </div>
          <p className="wb-prose">
            Each one fails where the others succeed, which is why mature teams
            run all three. Verification needs only a URL and a published
            contract, so it can score a site you do not control. Linting needs
            the source, and regression needs a baseline captured earlier. A
            visitor, a reviewer, a procurement team, or a design system author
            evaluating someone else&rsquo;s site usually has only the URL. Of
            the three practices, verification is the one that takes a URL alone
            and returns findings; with a contract it returns a grade.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="compare-next-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="compare-next-h">Read next</h2>
            <p className="wb-note">
              The category definition and the case for a public self-score.
            </p>
          </div>
          <ul className="learn-index-list">
            {READ_NEXT.map((item) => (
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

        <section className="wb-section" aria-label="Citations and machine actions">
          <div className="wb-closing">
            <p className="wb-note">
              Citations: the design system contract ({CONTRACT_VERSION}) for
              verification scope, and the /score endpoint for the runnable
              artifact.
            </p>
            <AgentActions mdPath="/learn/design-verification-vs-linting-vs-visual-regression.md" label="the verification vs linting article" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
