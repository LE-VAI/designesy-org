import type { Metadata } from 'next';
import '../waveb.css';
import './graph.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { graph } from '../lib/graph';
import { CONTRACT_VERSION } from '../lib/design-system-contract';
import { AgentActions } from '../lib/agent-actions';
import { RouteLink } from '../lib/route-link';
import { ProvenanceChain, type ChainStage } from './provenance-chain';

export const metadata: Metadata = pageMeta({
  title: 'Graph: provenance chain',
  description:
    'The living knowledge tree: how sources become shipped work through the Designesy pipeline. Source to Observation to Claim to Tension to Principle to Pattern to Contract Rule to Token to Verification to Shipped Work.',
  path: '/graph',
  ogTitle: 'Graph · Designesy',
  ogDescription:
    'Provenance chain from source to shipped work, with public examples at every stage.',
  twitterDescription: 'Provenance graph · designesy.org/graph',
});

type Stage = (typeof graph.chain)[number]['stage'];

// Where each stage's public examples can be read on this site: the side pane's
// data. Each route renders the examples it is listed for (the DTCG research,
// Cuelume and the DTCG gap on /acoustic-tokens; better-typography on
// /labs/cadence; press scale 0.97 and "louder than the action" on /labs/poise;
// the motion purpose line on /contracts/motion; the three open tensions on
// /contracts/design-system and dual-source drift on /review/takt; the
// principles on /docs; labs, field checks and case studies on /labs, /review
// and /work; press settle, concentric radii and the rem scale on
// /contracts/design-system; --ease-out and the radius on /contracts and
// --cue:action on /acoustic-tokens; the field checks on /review and the
// keyboard path on /review/keyboard; the shipped work on /work). Keyed by the
// stage's own name, so a renamed or added stage fails the type check rather
// than rendering an empty pane.
const STAGE_ROUTES: Record<Stage, readonly string[]> = {
  Source: ['/acoustic-tokens', '/labs/cadence'],
  Observation: ['/acoustic-tokens', '/labs/poise'],
  Claim: ['/contracts/motion', '/labs/poise'],
  Tension: ['/contracts/design-system', '/review/takt'],
  Principle: ['/docs'],
  Pattern: ['/labs', '/review', '/work'],
  'Contract Rule': ['/contracts/design-system'],
  'Token / Component / Behavior': ['/contracts', '/acoustic-tokens'],
  'Verification Artifact': ['/review', '/review/keyboard'],
  'Shipped Work': ['/work', '/work/designesy-org'],
};

const STAGES: ChainStage[] = graph.chain.map((s) => ({
  stage: s.stage,
  description: s.description,
  examples: s.public_examples,
  routes: STAGE_ROUTES[s.stage],
}));

// Counts derived from the data above, never restated by hand.
const EXAMPLE_COUNT = STAGES.reduce((n, s) => n + s.examples.length, 0);
const ROUTE_COUNT = new Set(STAGES.flatMap((s) => s.routes)).size;

const BOUNDARIES = [
  {
    title: 'Curated, versioned, read-only',
    body: 'A knowledge graph of design concepts: curated, versioned, and read-only.',
  },
  {
    title: 'Hand-selected examples',
    body: 'Examples are hand-selected rather than live-streamed from production.',
  },
  {
    title: 'A companion surface',
    body: 'Companion to the contract and review surfaces.',
  },
];

const RELATED = [
  { href: '/contracts/design-system', title: `Design system contract ${CONTRACT_VERSION}`, meta: 'Contract rules and tokens' },
  { href: '/review', title: 'Review surface', meta: 'Verification artifacts' },
  { href: '/work', title: 'Work · case studies', meta: 'Shipped work' },
  { href: '/graph.json', title: 'Machine export', meta: 'graph.json' },
  { href: '/docs', title: 'Docs', meta: 'Architecture and eight layers' },
];

export default function GraphPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page graph-page">
        <section className="wb-hero">
          <h1 className="wb-h1">Provenance chain</h1>
          <p className="wb-lede">How sources become shipped work.</p>
          <p className="wb-note">
            {graph.description} The Graph prevents design knowledge from
            becoming anonymous taste: every shipped artifact should trace
            backwards through this chain to a source.
          </p>
          <div className="wb-actions">
            <a href="#chain" className="wb-btn wb-btn--primary">
              Walk the chain
            </a>
            <a href="/graph.json" className="wb-btn wb-btn--secondary">
              Download graph.json
            </a>
          </div>
        </section>

        <section className="wb-section" aria-label="The chain in numbers">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Stages</p>
              <p className="wb-figure">{STAGES.length}</p>
              <p className="wb-note">From {STAGES[0].stage} to {STAGES[STAGES.length - 1].stage}.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Public examples</p>
              <p className="wb-figure">{EXAMPLE_COUNT}</p>
              <p className="wb-note">Drawn from real evidence, at every stage.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Routes on this site</p>
              <p className="wb-figure">{ROUTE_COUNT}</p>
              <p className="wb-note">Where the examples can be read today.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Graph version</p>
              <p className="wb-figure">{graph.version}</p>
              <p className="wb-note">Compiles into design system contract {CONTRACT_VERSION}.</p>
            </div>
          </div>
        </section>

        <section className="wb-section" id="chain" aria-labelledby="graph-chain-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="graph-chain-h">
              The chain
            </h2>
            <p className="wb-note">
              Ten stages from source to shipped work. Each stage has public
              examples drawn from real evidence. Select a stage to read its
              examples and the routes where they live.
            </p>
          </div>
          <ProvenanceChain stages={STAGES} />
        </section>

        <section className="wb-section" id="boundaries" aria-labelledby="graph-bound-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="graph-bound-h">
              Boundaries
            </h2>
            <p className="wb-note">What the Graph is, and what it does not claim to be.</p>
          </div>
          <ul className="wb-grid-4 graph-bounds">
            {BOUNDARIES.map((b, i) => (
              <li key={b.title} className={`wb-cell${i > 0 ? ' wb-wall' : ''}`}>
                <h3 className="wb-h3">{b.title}</h3>
                <p className="wb-note">{b.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="wb-section" id="sources" aria-labelledby="graph-related-h">
          <h2 className="wb-h2" id="graph-related-h">
            Related
          </h2>
          <ul className="wb-grid-4 graph-related">
            {RELATED.map((r, i) => (
              <li key={r.href} className={`wb-cell${i % 4 !== 0 ? ' wb-wall' : ''}`}>
                <p className="wb-mono">{r.href}</p>
                <h3 className="wb-h3">
                  <RouteLink href={r.href} className="wb-link">
                    {r.title}
                  </RouteLink>
                </h3>
                <p className="wb-note">{r.meta}</p>
              </li>
            ))}
            <li className="wb-cell wb-wall">
              <p className="wb-label">Export this page</p>
              <AgentActions mdPath="/graph.md" label="the graph page" />
            </li>
          </ul>
          <p className="wb-note">
            Provenance chain v{graph.version}. Each stage links to routes on
            this site.
          </p>
        </section>
      </main>

      <Footer />
    </>
  );
}
