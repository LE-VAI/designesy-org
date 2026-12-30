import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './docs.css';
import { Topbar } from '../lib/topbar';
import { DocsToc } from '../lib/docs-toc';
import { AgentActions } from '../lib/agent-actions';
import { Footer } from '../lib/footer';
import { pageMeta, LISTING_LINE } from '../lib/site-meta';
import { CONTRACT_VERSION } from '../lib/design-system-contract';
import selfReportRaw from './self-report.json';
import { fmtScore } from '../score/verdict';

// Self-report receipt data — regenerated from the live engines by
// scripts/rescore-leaderboard.mjs whenever that re-score is run by hand (its
// schedule was retired on 2026-10-23). Imported (not fetched) so this page
// stays static: no runtime request. The receipt prints generatedAt so a reader
// can see its age.
type EngineReading = {
  score: number;
  grade: string;
  pass: number;
  warn: number;
  fail: number;
  checks: number | null;
  tokenCount?: number;
  notes?: { id: string; status: string; detail: string }[];
};
type SelfReport = {
  generatedAt: string;
  formula: string;
  composite?: number;
  tokenCount?: number;
  engines: { score: EngineReading; drift?: EngineReading; readiness?: EngineReading };
};

const selfReport = selfReportRaw as SelfReport | null;
// Guard on the score engine, not the outer object: the receipt's sentence
// names all three readings, so a file missing one of them must fall back to
// the pointer rather than render "undefined/100".
const scoreEngine = selfReport?.engines.score;
const driftEngine = selfReport?.engines.drift;
const readinessEngine = selfReport?.engines.readiness;
const hasReceipt =
  typeof selfReport?.composite === 'number' && !!scoreEngine && !!driftEngine && !!readinessEngine;
const compositeGrade = (() => {
  const c = selfReport?.composite;
  if (typeof c !== 'number') return '–';
  return c >= 90 ? 'A' : c >= 80 ? 'B' : c >= 70 ? 'C' : c >= 60 ? 'D' : 'F';
})();
// Only the non-PASS entries are enumerated: a receipt that lists its passes
// too is a brochure, and the passes are what the section above already claims.
const driftNotes = (driftEngine?.notes ?? []).filter((n) => n.status !== 'PASS');
const readinessNotes = (readinessEngine?.notes ?? []).filter((n) => n.status !== 'PASS');
const reportedTokenCount = selfReport?.tokenCount ?? driftEngine?.tokenCount;

export const metadata: Metadata = pageMeta({
  title: 'Docs',
  description:
    'Designesy orientation: mission, nine operating principles, architecture layers, public voice, and paths to live engines.',
  path: '/docs',
  ogDescription:
    'Mission, principles, architecture, and public voice, with paths to live contract, labs, and review.',
  twitterDescription:
    'Orientation for a live design intelligence system · designesy.org/docs',
});

const LAYERS = [
  {
    num: '01',
    name: 'Core',
    desc: 'mission, doctrine, principles, quality bar',
    access: 'Public',
    where: 'this surface',
  },
  {
    num: '02',
    name: 'Open',
    desc: 'portable package catalog for people and agents',
    access: 'Public',
    where: '/open + open.json',
  },
  {
    num: '03',
    name: 'Contracts',
    desc: 'portable design agreements',
    access: 'Public',
    where: 'design system ' + CONTRACT_VERSION,
  },
  {
    num: '04',
    name: 'Labs',
    desc: 'experiments that compile into contracts',
    access: 'Public',
    where: 'Poise + Takt + Cadence + Acoustics',
  },
  {
    num: '05',
    name: 'Review',
    desc: 'quality-control layer for artifacts',
    access: 'Public',
    where: 'dimensions + field checks',
  },
  {
    num: '06',
    name: 'Kits',
    desc: 'portable instruction packages for people and agents',
    access: 'Public',
    where: 'Kit One Design Review + machine export',
  },
  {
    num: '07',
    name: 'Graph',
    desc: 'living knowledge tree with provenance',
    access: 'Public',
    where: '/graph and its machine export /graph.json',
  },
  {
    num: '08',
    name: 'Logs',
    desc: 'institutional memory, file-based',
    access: 'Internal',
    where: 'not a public feed',
  },
];

const START_GROUPS = [
  {
    heading: 'Open and contracts',
    items: [
      {
        href: '/open',
        title: 'Browse open design intelligence',
        meta: 'Human index and machine feed of portable packages',
      },
      {
        href: '/kits/design-review',
        title: 'Run Kit One · Design Review',
        meta: 'Portable review package · human + machine export',
      },
      {
        href: '/contracts/design-system',
        title: 'Read the design system contract',
        meta:
          'Portable values, roles, verification · ' +
          CONTRACT_VERSION +
          ' · Poise + Takt + Cadence + Acoustics adopted',
      },
      {
        href: '/contracts#design-system-contract',
        title: 'Read the full contract tables',
        meta: 'Complete human contract on /contracts',
      },
    ],
  },
  {
    heading: 'Labs',
    items: [
      {
        href: '/labs/poise',
        title: 'Study Lab One · Poise',
        meta: 'How Designesy responds when someone touches it',
      },
      {
        href: '/labs/takt',
        title: 'Study Lab Two · Takt',
        meta: 'How an interface feels under your hands',
      },
      {
        href: '/labs/cadence',
        title: 'Study Lab Three · Cadence',
        meta: 'The rhythm of text on a page',
      },
      {
        href: '/labs/acoustics',
        title: 'Study Lab Four · Acoustics',
        meta: 'Interaction sound as a token system',
      },
    ],
  },
  {
    heading: 'Field checks',
    items: [
      {
        href: '/review/poise',
        title: 'See field check · Poise',
        meta: 'Kit One applied to Lab One · pass with notes',
      },
      {
        href: '/review/takt',
        title: 'See field check · Takt',
        meta: 'Kit One applied to Lab Two · pass with notes',
      },
      {
        href: '/review/cadence',
        title: 'See field check · Cadence',
        meta: 'Kit One applied to Lab Three · pass with notes',
      },
      {
        href: '/review/acoustics',
        title: 'See field check · Acoustics',
        meta: 'Kit One applied to Lab Four · pass with notes',
      },
    ],
  },
  {
    heading: 'Surface and scope',
    items: [
      {
        href: '/review/designesy-org',
        title: 'Review the public surface',
        meta: 'designesy.org checked against its own contract',
      },
      {
        href: '/review/keyboard',
        title: 'Walk the keyboard path',
        meta: 'Site-wide skip link, tab order, focus-visible proof',
      },
      {
        href: '/privacy',
        title: 'Check the privacy scope',
        meta: 'What this surface collects, what it does not, open export scope',
      },
      {
        href: '/open/handoff',
        title: 'Take the open handoff pack',
        meta: 'Share copy, agent prompt, verification paths for /open',
      },
    ],
  },
];

const PRINCIPLES = [
  { num: '01', title: 'Purpose earns form', desc: 'Every meaningful element should have a job. Remove, merge, or demote anything that does not help the design act, communicate, withstand use, or create necessary feeling.' },
  { num: '02', title: 'Economy is intelligence', desc: 'Prefer fewer, stronger decisions over many weak flourishes. Reduction is valuable when it preserves user power while lowering cognitive, physical, emotional, or maintenance burden.' },
  { num: '03', title: 'Context is part of the object', desc: 'Design cannot be judged in isolation. The use environment, user state, device, bandwidth, culture, ability, maintenance model, and social setting are part of the design.' },
  { num: '04', title: 'Affordance should be felt', desc: 'The form should suggest the action. People should not need a lecture to discover primary use, especially for repeated or urgent tasks.' },
  { num: '05', title: 'Durability includes time and change', desc: 'Durability includes maintainability, adaptability, learnability, repairability, localization, and the ability to remain useful as conditions shift.' },
  { num: '06', title: 'Inclusion is structural', desc: 'Inclusion starts at the decision layer. Ask who can use the artifact, who has to work harder, who is excluded, and who pays the cost of ambiguity.' },
  { num: '07', title: 'Systems enable freedom', desc: 'Strong systems give parts shared logic so people and agents can recombine them confidently. Coherence should create room for expression instead of locking every surface into sameness.' },
  { num: '08', title: 'Delight must be earned', desc: 'Joy, beauty, play, surprise, and personality are legitimate design goals when they deepen trust, clarity, identity, learning, or emotional connection.' },
  { num: '09', title: 'Responsibility is a design material', desc: 'Equity, environment, economy, human development, and social consequence are design materials.' },
];

const VOICE_IMPLY = [
  'Design judgment made operational',
  'Principles with provenance',
  'Contracts that agents and teams can use',
  'Artifacts that can be inspected, copied, tested, remixed',
  'Creative infrastructure for people building better worlds',
  'A declarative interface: finished, restrained, factual',
];

const VOICE_AVOID = [
  'Generic AI SaaS language',
  'Shallow future-of-design clichés',
  'Vague promises with no operational mechanism',
  'Pretending Designesy is already a massive institution',
  'Reducing the mission to templates or a design blog',
  'Corporate care language that feels unearned',
  'Process narration presented as substance',
  'Discipline announced rather than demonstrated',
  'Defensive or confessional framing of outcomes',
];

const TOC_ITEMS = [
  { id: 'mission', label: 'Mission' },
  { id: 'quality-bar', label: 'Quality bar' },
  { id: 'start-here', label: 'Start here' },
  { id: 'operating-principles', label: 'Operating principles' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'public-voice', label: 'Public voice' },
  { id: 'declarative-voice-rule', label: 'Public posture' },
  { id: 'drift-score-acknowledged', label: 'Drift score acknowledged' },
];

export default function DocsPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page docs-page" data-pagefind-meta="priority:high">
        <section className="wb-hero">
          <h1 className="wb-h1">Docs</h1>
          <p className="wb-lede">{LISTING_LINE}</p>
          <p className="wb-note">
            Designesy turns sources into principles, principles into contracts,
            contracts into tools, and tools into better designed work. This is
            the public orientation layer: selected doctrine, language, and
            context for anyone who wants to understand what Designesy is and how
            it operates.
          </p>
          <div className="wb-actions">
            <Link href="/open" className="wb-btn wb-btn--primary">
              Browse open index
            </Link>
            <Link href="/docs/mcp" className="wb-btn wb-btn--secondary">
              MCP server
            </Link>
          </div>
        </section>

        <section className="wb-section wb-docs-toc-section" aria-label="Table of contents">
          <DocsToc items={TOC_ITEMS} />
        </section>

        <section id="mission" className="wb-section docs-anchor" aria-labelledby="mission-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="mission-h">Mission</h2>
              <p className="wb-label">Working sentence</p>
              <p className="wb-lede">
                Designesy turns design knowledge into living systems: sources
                become principles, principles become contracts, contracts become
                tools, and tools become better designed work.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Organization scope</p>
              <p className="wb-prose">
                Designesy is an organization first, broader than any company,
                brand, SaaS product, template shop, prompt library, or content
                site. It should be able to contain practical products, public
                resources, agent kits, labs, contracts, research systems, review
                systems, and creative infrastructure without being reduced to
                any one of them.
              </p>
            </div>
          </div>
        </section>

        <section id="quality-bar" className="wb-section docs-anchor" aria-labelledby="quality-bar-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="quality-bar-h">Quality bar</h2>
              <p className="wb-label">Standard</p>
              <p className="wb-lede">
                The artifact should feel considered after it becomes functional.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Public expectation</p>
              <p className="wb-prose">
                Functional is the baseline. Considered is the bar. Public work
                on this site is expected to cite a contract token or name an
                open tension; silence is not quality.
              </p>
            </div>
          </div>
        </section>

        <section id="start-here" className="wb-section docs-anchor" aria-labelledby="start-here-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="start-here-h">Start here</h2>
            <p className="wb-note">
              Orientation is useful only when it leads to live artifacts. These
              are the public engines on designesy.org today.
            </p>
          </div>
          <div className="wb-grid-4">
            {START_GROUPS.map((group, idx) => (
              <div
                key={group.heading}
                className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}
              >
                <h3 className="wb-label">{group.heading}</h3>
                <ul className="docs-dir-list">
                  {group.items.map((item) => (
                    <li key={item.href} className="docs-dir-item">
                      <Link href={item.href} className="wb-link">
                        {item.title}
                      </Link>
                      <p className="wb-note">{item.meta}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section id="operating-principles" className="wb-section docs-anchor" aria-labelledby="operating-principles-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="operating-principles-h">Operating principles</h2>
            <p className="wb-note">
              Nine operating principles governing contracts, labs, kits, and
              reviews across Designesy.
            </p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <ol className="docs-principle-list">
                {PRINCIPLES.slice(0, 5).map((p) => (
                  <li key={p.num} className="docs-principle-item">
                    <h3 className="wb-h3">
                      <span className="docs-principle-num">{p.num}</span>
                      {p.title}
                    </h3>
                    <p className="wb-prose">{p.desc}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="wb-cell wb-wall">
              <ol className="docs-principle-list" start={6}>
                {PRINCIPLES.slice(5).map((p) => (
                  <li key={p.num} className="docs-principle-item">
                    <h3 className="wb-h3">
                      <span className="docs-principle-num">{p.num}</span>
                      {p.title}
                    </h3>
                    <p className="wb-prose">{p.desc}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="architecture" className="wb-section docs-anchor" aria-labelledby="architecture-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="architecture-h">Architecture</h2>
              <p className="wb-label">System flow</p>
              <p className="wb-prose">
                Source → Observation → Claim → Tension → Principle → Pattern →
                Contract Rule → Token / Component / Behavior → Verification
                Artifact → Shipped Work
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Provenance</p>
              <p className="wb-prose">
                The Graph preserves provenance and prevents design knowledge
                from becoming anonymous taste. Every shipped artifact should
                trace back through this chain.
              </p>
            </div>
          </div>

          <h3 className="wb-h3">Eight layers</h3>
          <div className="wb-table-wrap" data-scroll-region="Eight architecture layers">
            <table className="wb-table docs-table">
              <caption className="sr-only">
                Eight Designesy architecture layers and their public standing.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="docs-idx-col">No.</th>
                  <th scope="col">Layer</th>
                  <th scope="col">Role</th>
                  <th scope="col">Standing</th>
                  <th scope="col">Surface</th>
                </tr>
              </thead>
              <tbody>
                {LAYERS.map((layer) => (
                  <tr key={layer.num}>
                    <td className="docs-idx-col">{layer.num}</td>
                    <td className="docs-layer-name">{layer.name}</td>
                    <td>{layer.desc}</td>
                    <td
                      className={
                        layer.access === 'Public'
                          ? 'docs-standing-public'
                          : 'docs-standing-internal'
                      }
                    >
                      {layer.access}
                    </td>
                    <td>{layer.where}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="public-voice" className="wb-section docs-anchor" aria-labelledby="public-voice-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="public-voice-h">Public voice</h2>
            <p className="wb-note">
              Designesy public language is direct, precise, and factual:
              technical without being cold, ambitious without hype, grounded in
              systems and built for people who ship real interfaces.
            </p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h3 className="wb-h3">What to imply</h3>
              <ul className="docs-voice-list">
                {VOICE_IMPLY.map((line) => (
                  <li key={line}>
                    <span className="docs-voice-mark" aria-hidden="true">✓</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="wb-cell wb-wall">
              <h3 className="wb-h3">What to avoid</h3>
              <ul className="docs-voice-list docs-voice-list--avoid">
                {VOICE_AVOID.map((line) => (
                  <li key={line}>
                    <span className="docs-voice-mark" aria-hidden="true">×</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="declarative-voice-rule" className="wb-section docs-anchor" aria-labelledby="public-posture-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="public-posture-h">Public posture</h2>
              <p className="wb-label">Interface standard</p>
              <p className="wb-lede">
                Public surfaces state what the artifact is, what changed, and
                what each check measured. Detailed execution logs live in
                machine JSON exports rather than UI prose.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Resolution</p>
              <p className="wb-prose">
                Every published principle, contract, lab, kit, and review
                surface resolves to a live route and a matching JSON export.
              </p>
            </div>
          </div>
        </section>

        <section id="drift-score-acknowledged" className="wb-section docs-anchor" aria-labelledby="drift-score-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="drift-score-h">Drift score acknowledged</h2>
            <p className="wb-note">
              Reading of /report?url=designesy.org
              {hasReceipt && selfReport ? ` · measured ${selfReport.generatedAt}` : ''}.
            </p>
          </div>

          {hasReceipt && selfReport && scoreEngine && driftEngine && readinessEngine ? (
            <>
              <div className="wb-grid-4">
                <div className="wb-cell">
                  <p className="wb-label">Combined score</p>
                  <p className="wb-figure">
                    {fmtScore(selfReport.composite as number)} {compositeGrade}
                  </p>
                  <p className="wb-note">
                    Weighted synthesis · {selfReport.formula}
                  </p>
                </div>
                <div className="wb-cell wb-wall">
                  <p className="wb-label">Design score</p>
                  <p className="wb-figure">
                    {scoreEngine.score} {scoreEngine.grade}
                  </p>
                  <p className="wb-note">
                    {scoreEngine.pass} PASS · {scoreEngine.warn} WARN · {scoreEngine.fail} FAIL
                  </p>
                </div>
                <div className="wb-cell wb-wall">
                  <p className="wb-label">Drift engine</p>
                  <p className="wb-figure">
                    {driftEngine.score} {driftEngine.grade}
                  </p>
                  <p className="wb-note">
                    {driftEngine.pass} PASS · {driftEngine.warn} WARN · {driftEngine.fail} FAIL of {driftEngine.checks} checks
                  </p>
                </div>
                <div className="wb-cell wb-wall">
                  <p className="wb-label">AI readiness</p>
                  <p className="wb-figure">
                    {readinessEngine.score} {readinessEngine.grade}
                  </p>
                  <p className="wb-note">
                    {readinessEngine.pass} PASS · {readinessEngine.warn} WARN · {readinessEngine.fail} FAIL of {readinessEngine.checks} checks
                  </p>
                </div>
              </div>

              <div className="docs-receipt-body">
                <p className="wb-prose">
                  The combined score, measured {selfReport.generatedAt}, is{' '}
                  <strong>
                    {compositeGrade} ({fmtScore(selfReport.composite as number)} /100)
                  </strong>
                  , a weighted synthesis of the design-score engine (
                  {scoreEngine.score}/100, {scoreEngine.grade}), the drift engine
                  ({driftEngine.score}/100, {driftEngine.grade}), and
                  AI-readiness ({readinessEngine.score}/100, {readinessEngine.grade}). Of
                  the {driftEngine.checks} drift checks, {driftEngine.pass} PASS,{' '}
                  {driftEngine.fail} FAIL, and {driftEngine.warn} WARN.
                  {driftNotes.length > 0 ? ' The non-PASS entries are:' : ''}
                </p>
                {driftNotes.map((n) => (
                  <p className="wb-prose" key={n.id}>
                    <strong>
                      {n.id} ({n.status}):
                    </strong>
                    {` ${n.detail}.`}
                  </p>
                ))}
                <p className="wb-prose">
                  The {driftEngine.pass} PASSes are the substance:{' '}
                  {reportedTokenCount ?? 'the'} custom properties registered at
                  :root resolve end to end, spacing clusters on a small set of
                  values, and z-index stays within 0 to 200. The drift engine
                  grew up alongside the site; where it counts aggressively, this
                  section says so rather than smoothing it over.
                </p>
                {readinessNotes.length > 0 && (
                  <p className="wb-prose">
                    AI-readiness shows {readinessEngine.pass} PASS and{' '}
                    {readinessEngine.warn} WARN:
                    {` ${readinessNotes.map((n) => `${n.id} (${n.detail})`).join('; ')}.`}
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="wb-prose">
              This section reads its figures from a generated file. The file is
              absent, so no numbers are asserted here; run the live report below
              for its combined score.
            </p>
          )}

          <p className="wb-note">
            <Link
              href="/report?url=https%3A%2F%2Fwww.designesy.org"
              className="wb-link"
            >
              Run the live report
            </Link>
            {' '}or read the{' '}
            <Link href="/drift" className="wb-link">
              drift engine methodology
            </Link>
            .
          </p>
        </section>

        <section className="wb-section" aria-label="Documentation summary and markdown exports">
          <div className="wb-closing">
            <p className="wb-note">
              This page is the orientation layer for designesy.org. Every
              surface linked above resolves to a live route and a matching
              machine export.
            </p>
            <AgentActions mdPath="/docs.md" label="the docs page" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
