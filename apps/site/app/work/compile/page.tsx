import type { Metadata } from 'next';
import Link from 'next/link';
import '../../waveb.css';
import '../work.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { BuildReadout, InputList, SourceList, type Input, type Source } from '../case-instrument';

export const metadata: Metadata = pageMeta({
  title: 'Compile: case study',
  description:
    'Principle compiler, a VAI tool: takes plain language and compiles it into verifiable design contracts. Demonstrates the Sources to Contracts to Tools chain.',
  path: '/work/compile',
  ogTitle: 'Compile · case study',
  ogDescription:
    'A principle compiled into tokens, a test, and a checklist. Built, verified, hosted. From contract to tool.',
  twitterDescription: 'Compile case study · designesy.org/work/compile',
  type: 'article',
});

const DIMENSIONS = [
  {
    num: '01',
    title: 'Purpose',
    observation:
      'Compile states a single thesis: a principle can be compiled into tokens, a test, and a checklist, the same way source code compiles into a binary. Nearby tools do other jobs: palette tools give swatches, Lighthouse checks performance, linters check syntax. Compile starts from a plain-language principle and outputs a verifiable contract.',
    judgment:
      'Purpose is sharp. The tool demonstrates the Sources to Principles to Contracts to Tools chain end to end.',
    action: 'Keep. The thesis is the moat; do not dilute it with generic design-tool features.',
  },
  {
    num: '02',
    title: 'Clarity',
    observation:
      'One input. Four output tabs: Contract, Verify, Review, Anti-patterns. A live preview shows compiled tokens applied to a UI skeleton. Exportable as a ZIP (contract.md, verify.js, tokens.css, README.txt).',
    judgment:
      'Clarity is strong. The tool does one thing and shows its work. The four-tab structure maps to the contract contents list.',
    action: 'Keep the four-tab structure. Do not add tabs that do not map to contract contents.',
  },
  {
    num: '03',
    title: 'Context',
    observation:
      'Self-contained single index.html, no framework, no CDN, no backend. Follows the Tile and Continuity deployment pattern. Pending hosting at the July review; now live on GitHub Pages at le-vai.github.io/compile.',
    judgment:
      'Context is ready. The zero-dependency static deployment pattern holds up across desktop and mobile.',
    action: 'Keep the static page and its share image live.',
  },
  {
    num: '04',
    title: 'Inclusion',
    observation:
      'Dark default, reduced-motion safe, mobile responsive. System font stack. No required audio or motion. Compilation engine covers seven design domains: motion, color, typography, spacing, shape, interaction, acoustic.',
    judgment:
      'Inclusion is structural. The seven-domain coverage makes acoustic and interaction first-class domains.',
    action: 'Keep the seven-domain coverage. The acoustic domain is a Designesy differentiator.',
  },
  {
    num: '05',
    title: 'System coherence',
    observation:
      'At review, the compilation engine derived tokens from Designesy DESIGN.md v0.2.0; it has used the VAI token system since 2026-08-01. The output contract structure followed the Designesy contract contents list, and the review checklist generated the eight Designesy review dimensions.',
    judgment:
      'Coherence is the strongest dimension. The tool is the pipeline made visible: a principle goes in, a contract comes out.',
    action: 'Keep the DESIGN.md derivation explicit. When the contract moves to ' + CONTRACT_VERSION + ', update the compilation engine.',
  },
  {
    num: '06',
    title: 'Durability',
    observation:
      'A full brief documents intent, thesis, feel, what it does, the seven-domain engine and the substitute test. A status log tracks every build item (all built) and what remained at review (share image, hosting).',
    judgment:
      'Durable as a built artifact. The documentation is the most complete of any tool in the set.',
    action: 'Keep the hosted static page, brief, and share image aligned.',
  },
  {
    num: '07',
    title: 'Delight',
    observation:
      'The delight moment is watching a plain-language principle compile into a structured contract with tokens, a verification script, and a review checklist. The live preview showing tokens applied to a UI skeleton makes the abstraction visible.',
    judgment:
      'Delight is earned: the tool makes the abstract concrete. Watching a principle become a contract is a genuine aha moment.',
    action: 'Keep the live preview. The preview is the demo: it shows the tool thinking.',
  },
  {
    num: '08',
    title: 'Responsibility',
    observation:
      'The tool includes a substitute test: four things you might do instead (ChatGPT, Figma tokens, Lighthouse, eslint) and why each fails to substitute. A local path leak in compiled output was found and fixed 2026-07-13.',
    judgment:
      'The substitute test names what the tool does not cover. The path leak is documented as a fixed issue.',
    action: 'Keep the substitute test visible. Document the security fix as a resolved issue.',
  },
];

const HOLDS = [
  'Thesis: compile plain-language principles into verifiable design contracts',
  'Seven-domain compilation engine: motion, color, typography, spacing, shape, interaction, acoustic',
  'Nine test principles compiled across seven domains at review (2026-07-13)',
  'Zero-dependency deployment pattern, the same as Tile and Continuity',
  'Security fix documented: local path leak in compiled output, found and fixed 2026-07-13',
];

const TENSIONS = [
  {
    title: 'Live as a VAI tool',
    meta: 'Live at le-vai.github.io/compile with its share image. Compile carries the VAI identity, so this review links it as a VAI tool.',
  },
  {
    title: 'DESIGN.md derivation is v0.2.0',
    meta: 'The compilation engine derives from v0.2.0 and needs an update when the contract moves to ' + CONTRACT_VERSION,
  },
];

const CORRECTIONS = [
  {
    title: 'Host as a static page · APPLIED',
    meta: 'Deployed the single index.html with its share image at le-vai.github.io/compile',
  },
  {
    title: 'Update compilation engine to ' + CONTRACT_VERSION,
    meta: 'When the contract reconciles to DTCG ' + CONTRACT_VERSION + ', update the token derivation',
  },
];

const VERIFICATION = [
  'Local build inspected: compilation engine, four output tabs, live preview, ZIP export',
  'Nine test principles compiled across seven domains (2026-07-13); each detected its domains and produced anti-patterns, and nonsense input fell back to motion and interaction',
  'Security audit 2026-07-13: local path leak found, fixed, verified clean',
  'Compared to design system contract v0.2.0 token derivation',
  'Compared to Use Kit One Design Review output format',
  'Deployment pattern verified: matches Tile and Continuity exactly',
];

const INPUTS: Input[] = [
  {
    title: 'Artifact',
    meta: 'Self-contained single index.html: no framework, no CDN, no backend',
    side: ['Local build', 'GitHub Pages · live'],
  },
  {
    title: 'Purpose claim',
    meta: 'Compile a principle into tokens, a test, and a checklist; no substitute exists',
    side: ['1 input · 4 output tabs'],
  },
  {
    title: 'Audience and context',
    meta: 'Builders and agents who need verifiable design contracts from plain language',
    side: ['Live at le-vai.github.io/compile'],
  },
  {
    title: 'Governing rules',
    meta: 'Kit One Design Review',
    side: ['Contract v0.2.0'],
  },
];

const SOURCES: Source[] = [
  {
    href: 'https://le-vai.github.io/compile/',
    title: 'Compile · live artifact',
    meta: 'A VAI tool: principle compiler',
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
    href: '/work/tile',
    title: 'Tile · case study',
    meta: 'Comparison: a shipped tool',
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

export default function CompileCaseStudyPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page">
        <section className="wb-hero">
          <div className="wb-label">
            <Link href="/work" className="wb-link">Work</Link>
            {' · Case study · Reviewed 2026-07-13'}
          </div>
          <h1 className="wb-h1">Compile</h1>
          <p className="wb-lede">
            Principle compiler: turns plain language into verifiable design
            contracts.
          </p>
          <p className="wb-note">
            A tool that takes any plain-language design principle and compiles
            it into tokens, anti-patterns, a review checklist, and a portable
            verification script. A VAI tool, reviewed here as part of the
            Sources to Contracts to Tools chain. Live at{' '}
            <a className="wb-link" href="https://le-vai.github.io/compile/">le-vai.github.io/compile</a>.
          </p>
          <div className="wb-actions">
            <Link href="/kits/design-review" className="wb-btn wb-btn--primary" data-cuelume-press>
              Use Kit One
            </Link>
            <Link href="/work" className="wb-btn wb-btn--secondary" data-cuelume-press>
              All case studies
            </Link>
          </div>
        </section>

        <section className="wb-section" id="summary" aria-labelledby="summary-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="summary-h">Summary</h2>
              <p className="wb-label">Outcome · ready for review</p>
              <p className="wb-prose">
                Compile is the most complete tool in the set. The thesis is
                focused: compile plain-language principles into verifiable
                design contracts. The seven-domain engine covers motion,
                color, typography, spacing, shape, interaction, and acoustic.
                A local path leak in compiled output was found and fixed
                2026-07-13. At review,
                the only remaining work was hosting, packaging, and
                publication; it has since been hosted.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <dl className="cs-meta-list">
                <div className="cs-meta-pair">
                  <dt className="wb-label">Verdict</dt>
                  <dd className="cs-meta-val">Ready for review</dd>
                </div>
                <div className="cs-meta-pair">
                  <dt className="wb-label">Kit</dt>
                  <dd className="cs-meta-val">Design Review</dd>
                </div>
                <div className="cs-meta-pair">
                  <dt className="wb-label">Artifact</dt>
                  <dd className="wb-mono">le-vai.github.io/compile</dd>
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
            <h2 className="wb-h2" id="engagement-h">Verification evidence</h2>
            <p className="wb-note">Local build · 9 test principles · 7 design domains · 2026-07-13</p>
          </div>
          <BuildReadout
            label="Build verification for Compile, 2026-07-13: nine test principles compiled across seven design domains"
            target="Local build"
            date="2026-07-13"
            passed={9}
            total={9}
            domains={['motion', 'color', 'typography', 'spacing', 'shape', 'interaction', 'acoustic']}
            note="All nine compiled."
            verdictWord="compiled"
            legend="compiled"
            caption="Nine test principles compiled across seven design domains. A security audit found a local path leak in compiled contract output (embedding internal source paths), fixed to reference public designesy.org URLs. Verified clean after fix."
          />
        </section>

        <section className="wb-section" id="inputs" aria-labelledby="inputs-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="inputs-h">Inputs used</h2>
            <p className="wb-note">Artifact, claim, audience, and governing contract at review.</p>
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

        <section className="wb-section" id="holds" aria-labelledby="holds-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="holds-h">Holds</h2>
            <p className="wb-note">Five verified properties that hold from the review.</p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <ol className="cs-list">
                {HOLDS.slice(0, 3).map((item, i) => (
                  <li className="cs-list-item" key={item}>
                    <span className="cs-list-num">{String(i + 1).padStart(2, '0')}</span>
                    <span className="cs-list-text">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="wb-cell wb-wall">
              <ol className="cs-list" start={4}>
                {HOLDS.slice(3).map((item, i) => (
                  <li className="cs-list-item" key={item}>
                    <span className="cs-list-num">{String(i + 4).padStart(2, '0')}</span>
                    <span className="cs-list-text">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="wb-section" id="tensions" aria-labelledby="tensions-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="tensions-h">Tensions</h2>
            <p className="wb-note">Open brand and contract-version boundaries.</p>
          </div>
          <div className="wb-grid-2">
            {TENSIONS.map((item, idx) => (
              <div className={`wb-cell${idx % 2 === 1 ? ' wb-wall' : ''}`} key={item.title}>
                <h3 className="wb-h3">{item.title}</h3>
                <p className="wb-prose">{item.meta}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" id="corrections" aria-labelledby="corrections-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="corrections-h">Corrections</h2>
            <p className="wb-note">Applied hosting action and pending contract derivation update.</p>
          </div>
          <div className="wb-grid-2">
            {CORRECTIONS.map((item, idx) => (
              <div className={`wb-cell${idx % 2 === 1 ? ' wb-wall' : ''}`} key={item.title}>
                <h3 className="wb-h3">{item.title}</h3>
                <p className="wb-prose">{item.meta}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" id="verification" aria-labelledby="verification-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="verification-h">Verification performed</h2>
            <p className="wb-note">Six build, security, and contract checks run on 2026-07-13.</p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <ol className="cs-list">
                {VERIFICATION.slice(0, 3).map((item, i) => (
                  <li className="cs-list-item" key={item}>
                    <span className="cs-list-num">{String(i + 1).padStart(2, '0')}</span>
                    <span className="cs-list-text">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="wb-cell wb-wall">
              <ol className="cs-list" start={4}>
                {VERIFICATION.slice(3).map((item, i) => (
                  <li className="cs-list-item" key={item}>
                    <span className="cs-list-num">{String(i + 4).padStart(2, '0')}</span>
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
            <p className="wb-note">Live artifact, review kit, contract, and sibling study.</p>
          </div>
          <SourceList items={SOURCES} />
        </section>

        <section className="wb-section" aria-label="Case study summary and markdown export">
          <div className="wb-closing">
            <p className="wb-note">
              Case study of Compile using Use Kit One · Design Review. Outcome:
              ready for review. The most complete tool in the set: the seven-domain
              engine works, and the security fix is verified. Hosted since the
              review, as a VAI tool.
            </p>
            <AgentActions mdPath="/work/compile.md" label="the compile case study" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
