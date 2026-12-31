import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './learn.css';
import './learn-hub.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { AgentActions } from '../lib/agent-actions';

export const metadata: Metadata = pageMeta({
  title: 'Learn: design verification',
  description:
    'Reference articles on design verification: what it is, how it differs from design linting and visual regression, and why a public design score matters.',
  path: '/learn',
  ogTitle: 'Learn · Designesy',
  ogDescription:
    'Reference articles on design verification: the category Designesy operates in. What it is, how it differs from adjacent practices, and why a public score matters.',
  twitterDescription: 'Reference articles on design verification · designesy.org/learn',
});

const ARTICLES = [
  {
    slug: 'what-is-design-verification',
    title: 'What is design verification?',
    lede:
      'The automated evaluation of a live site against a published design system contract, distinct from linting, regression, and heuristic review.',
    kind: 'Category definition',
    minutes: 6,
  },
  {
    slug: 'design-verification-vs-linting-vs-visual-regression',
    title: 'Design verification vs design linting vs visual regression',
    lede:
      'Three adjacent practices, three different questions. Token drift, baseline diffing, and contract conformance: where each one fails alone.',
    kind: 'Comparison',
    minutes: 5,
  },
  {
    slug: 'why-we-built-a-public-design-score',
    title: 'Why we built a public design score',
    lede:
      'A score is a contract you can run. Making it public forces honesty: the same checks that score your site score ours, with the same thresholds.',
    kind: 'Position',
    minutes: 4,
  },
  {
    slug: 'the-pause-button-that-emptied-our-pages',
    title: 'The pause button that emptied our pages',
    lede:
      'Our WCAG 2.2.2 pause control left 8 pages blank for the visitors who used it. How we found it, why every check passed, and the gate that now catches it.',
    kind: 'Case study',
    minutes: 3,
  },
];

export default function LearnPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page learn-hub">
        <section className="wb-hero">
          <h1 className="wb-h1">Design verification</h1>
          <p className="wb-lede">
            Reference articles on the category Designesy operates in.
          </p>
          <p className="wb-note">
            Design verification is the practice of evaluating a live site
            against a published design system contract. These articles define
            the practice, distinguish it from adjacent disciplines, and
            explain why Designesy publishes its own score on the same terms as
            everyone else&rsquo;s.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="learn-articles-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="learn-articles-h">Reference articles</h2>
            <p className="wb-note">
              Each article is single-purpose, citation-friendly, and written to
              be read once and referenced often.
            </p>
          </div>
          <ul className="learn-index-list">
            {ARTICLES.map((article) => (
              <li className="learn-index-item" key={article.slug}>
                <Link
                  href={`/learn/${article.slug}`}
                  className="learn-index-row"
                  data-cuelume-press
                >
                  <span className="learn-index-main">
                    <span className="learn-index-title">{article.title}</span>
                    <span className="learn-index-lede">{article.lede}</span>
                  </span>
                  <span className="learn-index-meta">
                    <span className="learn-index-kind">{article.kind}</span>
                    <span className="learn-index-detail">{article.minutes} min read</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="wb-section" aria-labelledby="learn-scope-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="learn-scope-h">What this is</h2>
            <p className="wb-note">
              Editorial scope for a small, slow reference library.
            </p>
          </div>
          <p className="wb-prose">
            Articles are added when the category needs a new anchor. Each one
            cites the contract, the verification kit, or the public score as
            its primary source.
          </p>
        </section>

        <section className="wb-section" aria-label="Collection note and machine actions">
          <div className="wb-closing">
            <p className="wb-note">
              The /learn collection is intentionally narrow. The live engines
              live at /score, /contracts, /labs, /kits, and /review; these
              articles are the language layer around them.
            </p>
            <AgentActions mdPath="/learn.md" label="the learn index" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
