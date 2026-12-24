import type { Metadata } from 'next';
import Link from 'next/link';
import '../learn.css';
import './compare.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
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

// The five rows of the side-by-side, in reading order. Each card renders one
// line per row, so the rows line up across the three cards (compare.css).
const ATTRIBUTES = [
  { key: 'question', label: 'Question' },
  { key: 'input', label: 'Input' },
  { key: 'output', label: 'Output' },
  { key: 'scope', label: 'Scope' },
  { key: 'fails', label: 'Where it fails alone' },
] as const;

export default function ComparisonPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="surface-page learn-article">
        <section className="surface-header fade-up">
          <p className="surface-eyebrow" data-scramble>Learn · Comparison</p>
          <h1 className="surface-title" data-scramble>
            Verification vs linting vs regression
          </h1>
          <p className="surface-lede">
            Three adjacent practices, three different questions.
          </p>
          <p className="surface-note">
            Design linting, visual regression, and design verification are
            often grouped together as &ldquo;design quality tooling.&rdquo;
            They answer different questions, take different inputs, and fail
            in different places. This article is the side-by-side.
          </p>
          <AgentActions mdPath="/learn/design-verification-vs-linting-vs-visual-regression.md" label="the verification vs linting article" />
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">The three questions</h2>
          {/* The side-by-side: every card is asked the same five things, and
              from a 48rem list each card is a subgrid of the list's rows, so
              a label sits at one height in all three (compare.css). Each
              label is a <strong> in its own <p>, so the markdown twin keeps
              the comparison as "**Question** ..." lines. */}
          <div className="learn-compare">
            {PRACTICES.map((p) => (
              <div className="principle learn-compare-card" key={p.num}>
                <span className="principle-num">{p.num}</span>
                <div className="principle-body">
                  <h3>{p.name}</h3>
                  {ATTRIBUTES.map((a) => (
                    <p
                      key={a.key}
                      className="learn-compare-attr"
                      data-attr={a.key}
                    >
                      <strong className="learn-compare-key">{a.label}</strong> {p[a.key]}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Why they layer</h2>
          <div className="definition">
            <p className="definition-label">The argument</p>
            <p>
              Linting catches token drift at authoring time. Regression
              catches pixel drift at shipping time. Verification catches
              contract drift at visitor time. Each one fails where the
              others succeed, which is why mature teams run all three.
              Verification needs only a URL and a published contract, so it can
              score a site you do not control.
            </p>
          </div>
          <p className="surface-note">
            Linting needs the source, and regression needs a baseline captured
            earlier. A visitor, a reviewer, a procurement team, or a design
            system author evaluating someone else&rsquo;s site usually has only
            the URL. Of the three practices, verification is the one that takes
            a URL alone and returns findings; with a contract it returns a grade.
          </p>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Read next</h2>
          <div className="row-stack" role="list">
            <div role="listitem">
              <Link
                href="/learn/what-is-design-verification"
                className="row"
                data-cuelume-hover="bloom"
                data-cuelume-press
              >
                <span className="row-index">01</span>
                <span className="row-body">
                  <span className="row-title">What is design verification?</span>
                  <span className="row-meta">The category definition article</span>
                </span>
                <span className="row-side">
                  <span className="row-side-line">/learn/what-is-design-verification</span>
                  <span className="row-side-arrow" aria-hidden="true" />
                </span>
              </Link>
            </div>
            <div role="listitem">
              <Link
                href="/learn/why-we-built-a-public-design-score"
                className="row"
                data-cuelume-hover="bloom"
                data-cuelume-press
              >
                <span className="row-index">02</span>
                <span className="row-body">
                  <span className="row-title">Why a public score</span>
                  <span className="row-meta">The argument for publishing designesy.org&rsquo;s own grade</span>
                </span>
                <span className="row-side">
                  <span className="row-side-line">/learn/why-we-built-a-public-design-score</span>
                  <span className="row-side-arrow" aria-hidden="true" />
                </span>
              </Link>
            </div>
          </div>
        </section>

        <div className="status-note">
          Citations: the design system contract ({CONTRACT_VERSION}) for verification
          scope, and the /score endpoint for the runnable artifact.
        </div>
      </main>

      <Footer />
    </>
  );
}