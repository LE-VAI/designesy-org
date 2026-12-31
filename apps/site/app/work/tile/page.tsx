import type { Metadata } from 'next';
import Link from 'next/link';
import '../../waveb.css';
import '../work.css';
import './tile-case.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { AgentActions } from '../../lib/agent-actions';
import { InputList, SourceList, ViewsReadout, type Input, type Source } from '../case-instrument';

export const metadata: Metadata = pageMeta({
  title: 'Tile: case study',
  description:
    'Interactive series composer reviewed against the design system contract. 617 views, 3 likes, 1 reply: the only post in 24 hours to break out of the noise floor.',
  path: '/work/tile',
  ogTitle: 'Tile · case study',
  ogDescription:
    'One story, many tiles, shared spine. Shipped, published, reviewed: 617 views on X (24 h, 2026-07-13).',
  twitterDescription: 'Tile case study · designesy.org/work/tile',
  type: 'article',
});

const DIMENSIONS = [
  {
    num: '01',
    title: 'Purpose',
    observation:
      'Tile states a single job: compose a series grid that stays related without template repetition or multi-post filler. The tool, the spine, the roles, and the export all serve that job.',
    judgment:
      'Purpose is sharp and earns the form. The tool is a composition instrument with a shared spine.',
    action: 'Keep. Do not add template presets that dilute the spine model.',
  },
  {
    num: '02',
    title: 'Clarity',
    observation:
      'Primary path is immediate: pick a look, pick an accent, compose tiles, download set. Human language leads (Opening, Main point, Proof, Detail, Ending) in place of role jargon.',
    judgment:
      'Primary action is discoverable. The tool does not explain itself before it works. One screen, one job.',
    action: 'Keep the human-language labels. Do not expose grammar terminology in the public UI.',
  },
  {
    num: '03',
    title: 'Context',
    observation:
      'Self-contained single index.html, no framework, no CDN, no backend. Deployed on GitHub Pages. Screen-records cleanly in 10 to 20 seconds. Works on desktop and mobile.',
    judgment:
      'Context fit is strong: the deployment pattern is minimal and portable. No dependency risk.',
    action: 'Keep the zero-dependency deployment pattern. Document it as the reference for future tools.',
  },
  {
    num: '04',
    title: 'Inclusion',
    observation:
      'Dark default with four look options (Dark, Paper, Slate, Night). Six accent options including Muted. No required audio, no required motion. Keyboard-navigable controls.',
    judgment:
      'Inclusion is structural: look options and accent variety are first-class. No dark-pattern defaults.',
    action: 'Keep the look variety. Add a reduced-motion audit when motion is introduced.',
  },
  {
    num: '05',
    title: 'System coherence',
    observation:
      'Visual system aligns with VAI brand: dark default, VAI yellow accent #FFC400. The Designesy colours are deliberately kept out of the VAI surface. The tool follows the same deployment pattern as Continuity.',
    judgment:
      'Coherent within the VAI surface. The Designesy graduation path is documented: first as a VAI tool, then contract, then series production for Designesy public surfaces.',
    action: 'Keep the VAI/Designesy separation explicit. When Tile graduates to Designesy /labs, switch from VAI yellow to Designesy tokens.',
  },
  {
    num: '06',
    title: 'Durability',
    observation:
      'A full brief documents intent, feel, parts, ratios, spine, export, and graduation path. A status log tracks publication state. A hosting note records the live URL, repo, and OG image. The tool is self-contained and will not break from dependency drift.',
    judgment:
      'Durable as a shipped artifact. Documentation is complete enough for another builder to remix or maintain.',
    action: 'Keep the brief and the status log synchronized. When the tool changes, update both.',
  },
  {
    num: '07',
    title: 'Delight',
    observation:
      'Re-harmonizing the whole set from one spine change is the delight moment. No glow, no bounce, no particle trail. The emotional quality is precision.',
    judgment:
      'Delight is earned. The tool feels good to use because the composition model is strong.',
    action: 'Keep restraint. Reject proposals to add animations or effects that do not serve composition.',
  },
  {
    num: '08',
    title: 'Responsibility',
    observation:
      'No dark pattern in the tool. Export is plain: ordered PNGs, set.json, README.txt, with no watermark or lock-in. Publication on X used a one-word root post with a screen recording.',
    judgment:
      'Export format shows the tool as it is. The publication format was chosen to show the tool honestly.',
    action: 'Keep the publication format. Do not add engagement hooks to the tool or the post copy.',
  },
];

const FINDINGS = [
  'Purpose is sharp: compose a series grid that stays related without template energy',
  'Zero-dependency deployment: single index.html, no framework, no CDN',
  'Human-language labels lead in place of grammar jargon',
  'Full documentation: a brief, a status log and a hosting note',
  'Published on X: 617 views (24 h, 2026-07-13)',
  'Designesy graduation path documented and gated',
  'Built on the VAI surface; graduating to Designesy requires token reconciliation',
  'No machine export yet; tile.json would make the tool machine-consumable',
  'Single engagement data point: 617 views is one post on one day',
];

const INPUTS: Input[] = [
  {
    title: 'Artifact',
    meta: 'Self-contained single index.html on GitHub Pages: no framework, no CDN, no backend',
    side: ['le-vai.github.io/tile'],
  },
  {
    title: 'Purpose claim',
    meta: 'Compose a series grid that stays related without template energy',
    side: ['Series composer'],
  },
  {
    title: 'Audience and context',
    meta: 'Public builders and creators on X',
    side: ["Founder's account on X"],
  },
  {
    title: 'Governing rules',
    meta: 'Kit One Design Review · VAI brand boundary',
    side: [`Contract ${CONTRACT_VERSION}`],
  },
];

const SOURCES: Source[] = [
  {
    href: 'https://le-vai.github.io/tile/',
    title: 'Tile · live artifact',
    meta: 'Interactive series composer',
  },
  {
    href: '/kits/design-review',
    title: 'Use Kit One · Design Review',
    meta: 'Method and output format',
  },
  {
    href: '/contracts/design-system',
    title: 'Design system contract ' + CONTRACT_VERSION,
    meta: 'Governing tokens',
  },
  {
    href: '/review',
    title: 'Review surface',
    meta: 'Eight dimensions doctrine',
  },
  {
    href: '/work',
    title: 'Work · case studies',
    meta: 'Index',
  },
];

export default function TileCaseStudyPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page tile-case-page">
        <section className="wb-hero">
          <div className="wb-label">
            <Link href="/work" className="wb-link">Work</Link>
            {' · Case study · Reviewed 2026-07-13'}
          </div>
          <h1 className="wb-h1">Tile</h1>
          <p className="wb-lede">
            Interactive series composer: one story, many tiles, shared spine.
          </p>
          <p className="wb-note">
            A self-contained tool for composing visual tile series from one
            spine. Published on X with a one-word root post and screen
            recording. Reviewed against the design system contract using Use
            Kit One.
          </p>
          <div className="wb-actions">
            <a href="https://le-vai.github.io/tile/" className="wb-btn wb-btn--primary" data-cuelume-press>
              Open live artifact
            </a>
            <Link href="/kits/design-review" className="wb-btn wb-btn--secondary" data-cuelume-press>
              Use Kit One
            </Link>
          </div>
        </section>

        <section className="wb-section" id="summary" aria-labelledby="summary-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="summary-h">Summary</h2>
              <p className="wb-label">Outcome · pass with notes</p>
              <p className="wb-prose">
                Tile is a considered tool. The live artifact proves a composition
                model: one spine, many tiles, human-language roles, zero
                dependencies. Published with a one-word root post and screen
                recording, it earned 617 views on X, the only post in 24 hours
                to break out of the 20 to 60 view noise floor. Remaining work:
                Designesy graduation, machine export, and format re-testing.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <dl className="cs-meta-list">
                <div className="cs-meta-pair">
                  <dt className="wb-label">Verdict</dt>
                  <dd className="cs-meta-val cs-meta-val--warn">Pass with notes</dd>
                </div>
                <div className="cs-meta-pair">
                  <dt className="wb-label">Kit</dt>
                  <dd className="cs-meta-val">Design Review</dd>
                </div>
                <div className="cs-meta-pair">
                  <dt className="wb-label">Artifact</dt>
                  <dd className="wb-mono">le-vai.github.io/tile</dd>
                </div>
                <div className="cs-meta-pair">
                  <dt className="wb-label">Reviewed</dt>
                  <dd className="cs-meta-val">2026-07-13</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="wb-section" id="engagement" aria-labelledby="engagement-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="engagement-h">Engagement</h2>
            <p className="wb-note">First 24 hours on X against the 20 to 60 view noise floor, 2026-07-13.</p>
          </div>
          <ViewsReadout
            label="Engagement for Tile on X, 2026-07-13: views in the first 24 hours against the 20 to 60 view noise floor"
            date="2026-07-13"
            lamp="none"
            posts={[
              { label: 'Root post', views: 617 },
              { label: 'Try-it reply', views: 61 },
            ]}
            floor={[20, 60]}
            max={700}
            readout={{ label: 'Root post', views: 617, sub: '3 likes · 1 reply' }}
            note="The only post in 24 hours to break out of the 20 to 60 view noise floor."
            caption="The root post outperformed every other post type in the same period (quote-post, brand repost, founder narrative, text build note). The try-it reply drew 61 views and 1 like."
          />
        </section>

        <section className="wb-section" id="inputs" aria-labelledby="inputs-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="inputs-h">Inputs used</h2>
            <p className="wb-note">Artifact, purpose claim, audience, and governing rules.</p>
          </div>
          <InputList items={INPUTS} />
        </section>

        <section className="wb-section" id="dimensions" aria-labelledby="dimensions-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="dimensions-h">Dimension findings</h2>
            <p className="wb-note">Each dimension in Kit One format: observation, judgment, action.</p>
          </div>
          <div className="wb-grid-2">
            {DIMENSIONS.map((d, idx) => (
              <div className={`wb-cell${idx % 2 === 1 ? ' wb-wall' : ''}`} key={d.num}>
                <h3 className="wb-h3">{`${d.num} · ${d.title}`}</h3>
                <p className="wb-prose">
                  <strong>Observation.</strong> {d.observation}
                </p>
                <p className="wb-prose">
                  <strong>Judgment.</strong> {d.judgment}
                </p>
                <p className="wb-note">{`Action · ${d.action}`}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" id="findings" aria-labelledby="findings-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="findings-h">Findings</h2>
            <p className="wb-note">Nine findings and open graduation tasks from the review.</p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <ol className="cs-list">
                {FINDINGS.slice(0, 5).map((item, i) => (
                  <li className="cs-list-item" key={item}>
                    <span className="cs-list-num">{String(i + 1).padStart(2, '0')}</span>
                    <span className="cs-list-text">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="wb-cell wb-wall">
              <ol className="cs-list" start={6}>
                {FINDINGS.slice(5).map((item, i) => (
                  <li className="cs-list-item" key={item}>
                    <span className="cs-list-num">{String(i + 6).padStart(2, '0')}</span>
                    <span className="cs-list-text">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="wb-section" id="sources" aria-labelledby="sources-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="sources-h">Sources used</h2>
            <p className="wb-note">Live artifact, review method, governing contract, and index.</p>
          </div>
          <SourceList items={SOURCES} />
        </section>

        <section className="wb-section" aria-label="Case study summary and markdown export">
          <div className="wb-closing">
            <p className="wb-note">
              Case study · Tile. Outcome: pass with notes. Shipped tool with
              617 views on a one-word product demo. Remaining: Designesy
              graduation, machine export, format re-testing.
            </p>
            <AgentActions mdPath="/work/tile.md" label="the tile case study" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
