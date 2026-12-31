import type { Metadata } from 'next';
import Link from 'next/link';
import '../../waveb.css';
import '../work.css';
import './continuity-case.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { InputList, SourceList, ViewsReadout, type Input, type Source } from '../case-instrument';

export const metadata: Metadata = pageMeta({
  title: 'Continuity: case study',
  description:
    'A founder-narrative article published as a single X post. Channel-format mismatch documented with eight-dimension review.',
  path: '/work/continuity',
  ogTitle: 'Continuity · case study',
  ogDescription:
    'A founder-narrative article reviewed against the design system contract. Outcome: channel-format mismatch.',
  twitterDescription: 'Continuity case study · designesy.org/work/continuity',
  type: 'article',
});

const DIMENSIONS = [
  {
    num: '01',
    title: 'Purpose',
    observation:
      'A founder-narrative article with a clear motive and coherent form.',
    judgment: 'Purpose is clear. Purpose does not guarantee reach.',
    action: 'Retain as a reference artifact. Do not re-publish the narrative format on X.',
  },
  {
    num: '02',
    title: 'Clarity',
    observation:
      'Clean structure, clear sections. Yellow-field addressing with black rounded cards, a distinct mode from the dark default.',
    judgment: 'Clarity is strong in the artifact. The publication format was the constraint; the writing held up.',
    action: 'Retain at the hosted URL as a reference.',
  },
  {
    num: '03',
    title: 'Context',
    observation:
      'Deployed on GitHub Pages and shared on X. The context is a feed rather than a reading surface, so the work has to land as a demo before it reads as an essay.',
    judgment: 'Channel-format mismatch. The artifact is sound; the distribution channel was wrong for this format.',
    action: 'Match format to channel. Keep the hosted URL as a profile reference.',
  },
  {
    num: '04',
    title: 'Inclusion',
    observation:
      'Yellow-field mode is a deliberate VAI surface choice: dark default with a toggle into yellow addressing. Article text is readable. No dark pattern.',
    judgment: 'Inclusion is sound. The dark/yellow toggle is an accessibility-aware choice.',
    action: 'Retain the dark/yellow toggle.',
  },
  {
    num: '05',
    title: 'System coherence',
    observation:
      'VAI yellow #FFC400 as the field, black rounded cards, VAI wordmark only. The Designesy colours are deliberately kept out. Deployment pattern matches Tile.',
    judgment: 'Coherent within the VAI surface. The yellow-field mode is a distinct address within the doctrine.',
    action: 'Retain as a VAI-specific surface option. Do not import into Designesy.',
  },
  {
    num: '06',
    title: 'Durability',
    observation:
      'Full documentation: the article and its drafts, a visual brief, a status log, build scripts, previews and renders. The article is final and hosted.',
    judgment: 'Durable as a reference artifact.',
    action: 'Retain at the hosted URL. Update the status log if the narrative is revised.',
  },
  {
    num: '07',
    title: 'Delight',
    observation:
      'Yellow-field mode is visually striking. Article voice is sincere. Feed-context delight requires immediate payoff, and a long backstory delays it.',
    judgment: 'Delight is present in the artifact but is channel-dependent.',
    action: 'Retain the artifact; change the distribution.',
  },
  {
    num: '08',
    title: 'Responsibility',
    observation:
      'Initial thread format withdrawn; single-post revision published 2026-07-12. Underperformance documented.',
    judgment: 'Outcome reported with the same rigor as a pass.',
    action: 'Retain the case study. Mismatches are as documented as successes.',
  },
];

const FINDINGS = [
  'Initial thread format withdrawn; single-post revision published 2026-07-12',
  'Channel-format mismatch: long-form narrative does not communicate in a scroll feed',
  'Artifact is durable as a reference; distribution channel was the constraint',
  'Yellow-field VAI surface mode is coherent and retained',
  'Full documentation preserved: the article and its drafts, visual brief, status log, build scripts',
  'Single engagement data point: the pattern is consistent, but the sample is too small to be statistically robust',
];

const INPUTS: Input[] = [
  {
    title: 'Artifact',
    meta: 'Long-form article on GitHub Pages: dark default with a yellow-field mode',
    side: ['le-vai.github.io/continuity'],
  },
  {
    title: 'Purpose claim',
    meta: 'Founder narrative article',
    side: ['1 X post · 2026-07-12'],
  },
  {
    title: 'Audience and context',
    meta: 'Public builders on X, in a feed context',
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
    href: 'https://le-vai.github.io/continuity/',
    title: 'Continuity · live artifact',
    meta: 'Founder narrative article',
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
    meta: 'Comparison: product demo format',
  },
  {
    href: '/work',
    title: 'Work · case studies',
    meta: 'Index',
  },
];

export default function ContinuityCaseStudyPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page continuity-case-page">
        <section className="wb-hero">
          <div className="wb-label">
            <Link href="/work" className="wb-link">Work</Link>
            {' · Case study · Reviewed 2026-07-12'}
          </div>
          <h1 className="wb-h1">Continuity</h1>
          <p className="wb-lede">
            A founder-narrative article published as a single X post.
          </p>
          <p className="wb-note">
            A long-form narrative article deployed on GitHub Pages and
            published to X. Initial thread format withdrawn; single-post
            revision published 2026-07-12. Outcome: channel-format mismatch.
          </p>
          <div className="wb-actions">
            <a href="https://le-vai.github.io/continuity/" className="wb-btn wb-btn--primary" data-cuelume-press>
              Open live artifact
            </a>
            <Link href="/work/tile" className="wb-btn wb-btn--secondary" data-cuelume-press>
              Compare with Tile
            </Link>
          </div>
        </section>

        <section className="wb-section" id="summary" aria-labelledby="summary-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="summary-h">Summary</h2>
              <p className="wb-label">Outcome · needs revision</p>
              <p className="wb-prose">
                A well-built artifact with a clear motive. The article is
                clearly written, the visual surface is coherent, and the
                deployment is solid. The publication format did not match the
                channel: a long backstory in a link card does not communicate
                in a scroll feed. Initial thread format withdrawn; single-post
                revision published 2026-07-12. The artifact is retained as a
                reference; the feed format is not reused.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <dl className="cs-meta-list">
                <div className="cs-meta-pair">
                  <dt className="wb-label">Verdict</dt>
                  <dd className="cs-meta-val cs-meta-val--warn">Needs revision</dd>
                </div>
                <div className="cs-meta-pair">
                  <dt className="wb-label">Kit</dt>
                  <dd className="cs-meta-val">Design Review</dd>
                </div>
                <div className="cs-meta-pair">
                  <dt className="wb-label">Artifact</dt>
                  <dd className="wb-mono">le-vai.github.io/continuity</dd>
                </div>
                <div className="cs-meta-pair">
                  <dt className="wb-label">Reviewed</dt>
                  <dd className="cs-meta-val">2026-07-12</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="wb-section" id="engagement" aria-labelledby="engagement-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="engagement-h">Engagement</h2>
            <p className="wb-note">24-hour X post comparison captured 2026-07-12.</p>
          </div>
          <ViewsReadout
            label="Engagement for Continuity on X, 2026-07-12: not in the top visible posts after 24 hours, beside Tile in the same period"
            date="2026-07-12"
            lamp="warn"
            posts={[
              { label: 'Continuity', views: null, absent: 'Not surfaced' },
              { label: 'Tile', views: 617 },
            ]}
            max={700}
            readout={{ label: 'After 24 hours', text: 'Not surfaced', sub: 'Tile, same period: 617 views' }}
            note="The feed format rewards shipped, visible product over narrative content."
            caption="Continuity did not surface in the top visible posts on the profile after 24 hours. Tile's product-demo format earned 617 views in the same period."
          />
        </section>

        <section className="wb-section" id="inputs" aria-labelledby="inputs-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="inputs-h">Inputs used</h2>
            <p className="wb-note">Artifact, claim, channel context, and governing rules.</p>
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
            <p className="wb-note">Six documented findings from the publication review.</p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <ol className="cs-list">
                {FINDINGS.slice(0, 3).map((item, i) => (
                  <li className="cs-list-item" key={item}>
                    <span className="cs-list-num">{String(i + 1).padStart(2, '0')}</span>
                    <span className="cs-list-text">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="wb-cell wb-wall">
              <ol className="cs-list" start={4}>
                {FINDINGS.slice(3).map((item, i) => (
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
            <p className="wb-note">Live artifact, review method, contract, and Tile comparison.</p>
          </div>
          <SourceList items={SOURCES} />
        </section>

        <section className="wb-section" aria-label="Case study summary and markdown export">
          <div className="wb-closing">
            <p className="wb-note">
              Case study · Continuity. Outcome: needs revision. Channel-format
              mismatch: the artifact is retained as a reference, and the feed
              format is retired.
            </p>
            <AgentActions mdPath="/work/continuity.md" label="the continuity case study" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
