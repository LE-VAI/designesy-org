import type { Metadata } from 'next';
import Link from 'next/link';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { CheckGrid } from '../../lib/check-grid';
import { checkItemsFromStrings } from '../../lib/check-items';
import { pageMeta } from '../../lib/site-meta';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { AgentActions } from '../../lib/agent-actions';
import { FIELD_CHECKS, sinceReview } from '../../lib/field-checks';
import '../../waveb.css';
import '../packet.css';
import { designReviewKit } from '../../lib/kits/design-review';
import { labs } from '../../lib/labs';

export const metadata: Metadata = pageMeta({
  title: 'Acoustics field check',
  description:
    'Public Design Review of Lab Four · Acoustics in the Kit One output format: eight dimensions, holds, tensions, corrections, and verification.',
  path: '/review/acoustics',
  ogTitle: 'Acoustics · field check',
  ogDescription:
    'Lab Four reviewed with Use Kit One · Design Review. Pass with notes: acoustic rules adopted in contract v0.3.0.',
  twitterDescription: 'Design Review of Lab Four · designesy.org/review/acoustics',
});

const DIMENSIONS = [
  {
    num: '01',
    title: 'Purpose',
    observation:
      'Acoustics states a single job: make interaction sound a token system. The live artifact (cue grid), thesis, three principles, nine mapping rules, builder prompt, review checklist, provenance, and anti-patterns all serve that job.',
    judgment:
      'Purpose is clear and earns the form. The lab is an inspectable set of sound tokens with named roles, verified on the live cue grid.',
    action: 'Keep. Do not add ambient audio demos that dilute the interaction-only thesis.',
  },
  {
    num: '02',
    title: 'Clarity',
    observation:
      'Primary path is immediate: Lab Four eyebrow, title Acoustics, lede, then the live cue grid with the Sound switch. Every token is expressed with a name, a Cuelume cue, a character, and a role.',
    judgment:
      'Primary value proposition is discoverable. The cue grid demonstrates the thesis by doing it. Each token pairs a human name with a machine cue identifier.',
    action: 'Keep. Preserve the cue grid as the first thing the reader encounters after the lede.',
  },
  {
    num: '03',
    title: 'Context',
    observation:
      'Built for the public designesy.org surface: dark foundation, shared topbar, Cuelume engine wired via data-cuelume-* attributes. The cue grid assumes desktop and mobile browsers with Web Audio support. Silent fallback handles browsers that block audio.',
    judgment:
      'Context fits a public lab. The cue grid is the demo; the silent fallback is the accessibility safety net. No ambient audio means no context where sound would be intrusive.',
    action: 'Keep. Document the test that proves the silent fallback.',
  },
  {
    num: '04',
    title: 'Inclusion',
    observation:
      'Sound is opt-in via a single toggle and muted by default for every visitor; preference is stored in localStorage under designesy:sound. Reduced motion also keeps sound off until enabled. No focus-event sounds, so screen reader users navigate without acoustic bombardment. Toggle is keyboard-accessible with aria-pressed. Silent fallback when Web Audio is blocked. Volume is fixed; mute is the only control.',
    judgment:
      'Structural inclusion is strong. The accessibility section documents five protections: reduced-motion proxy, no focus sounds, keyboard toggle, silent fallback, and fixed gain. Every protection is a deliberate design decision.',
    action: 'Keep all five accessibility protections. Do not add volume sliders; mute is the contract.',
  },
  {
    num: '05',
    title: 'System coherence',
    observation:
      'Values cite the acoustic token module: nineteen --cue:* tokens map to nineteen Cuelume cues. The contract adopted the nine mapping rules in v0.3.0. The token reference page (/acoustic-tokens) and machine export (/acoustic-tokens.json) are the single source. Cuelume v0.2.2 is the documented engine.',
    judgment:
      'Strong coherence. Acoustics extends the existing token system into the sound dimension without inventing a second architecture. Every cue traces to a token; every token traces to this document.',
    action: 'Keep lab demo, contract.acoustics, acoustic-tokens module, and live cue grid synchronized after adoption.',
  },
  {
    num: '06',
    title: 'Durability',
    observation:
      'Full lab anatomy is present: thesis, live artifact, principle, portable contract, token reference, accessibility, implementation notes, review checklist, provenance, anti-patterns, remix notes, and verification. Builder prompt is remixable. Rules are engine-agnostic in principle: the token model survives a Cuelume upgrade.',
    judgment:
      'Durable as a lab package and as contract material. Risk is engine coupling: if Cuelume v0.2.2 breaks or is abandoned, the token model survives but the cue synthesis needs a replacement engine.',
    action: 'When the Cuelume engine upgrades or changes, update the cue grid and verify all nineteen tokens still fire correctly.',
  },
  {
    num: '07',
    title: 'Delight',
    observation:
      'The cue grid is quiet by default: you enable sound, then hover. The sounds are subtle: tick for nav, sparkle for brand, chime for invitation, press for action. No sound is louder than the action it confirms. The toggle itself is a small, intentional gesture.',
    judgment:
      'Delight is earned through restraint. The absence of sound is the default experience; the presence of sound is the earned one. This is the thesis made audible.',
    action: 'Keep restraint. Reject proposals for ambient beds, loading sounds, or mood audio.',
  },
  {
    num: '08',
    title: 'Responsibility',
    observation:
      'No dark pattern in acoustics. Sound is opt-in. Reduced motion is a respected proxy. The toggle stores preference locally, with no server tracking of sound usage. Silent fallback means blocked Web Audio degrades invisibly. Anti-patterns list eight explicit prohibitions.',
    judgment:
      'Status is explicit: live experiment whose rules are contract material. The eight anti-patterns are a standing guardrail. No open tensions remain; the system is complete as designed.',
    action: 'Keep status language accurate. Future cue additions require a token entry before markup wiring.',
  },
];

const HOLDS = [
  'Thesis is sharp: sound is a token, never unmapped decoration',
  'Live artifact (cue grid) demonstrates every token with the Sound switch',
  'Nineteen tokens, nineteen roles, one documented engine; no unmapped sounds',
  'Full lab anatomy shipped (thesis through verification)',
  'Public name is human and premium: Acoustics',
  'Nine mapping rules adopted into design system contract v0.3.0',
  'Five accessibility protections documented and verified',
  'Eight anti-patterns explicitly prohibited',
];

const TENSIONS = [
  {
    title: 'No field check existed until now',
    meta: 'Acoustics was the only lab without a Kit One field check page; this page closes that gap',
  },
  {
    title: 'Cuelume engine coupling',
    meta: 'Token model is portable; cue synthesis depends on Cuelume v0.2.2. An engine upgrade or abandonment requires re-verification of all nineteen cues',
  },
];

const CORRECTIONS = [
  {
    title: 'Create this field check page · applied',
    meta: 'Lab Four now has the same Kit One field check as Labs One, Two, and Three (fixed 2026-08-01)',
  },
  {
    title: 'Add Acoustics to labs.ts machine export',
    meta: 'Acoustics entry in lib/labs.ts with 9 contract rules, engine, and field_check URL; JSON export at /labs/acoustics.json (fixed 2026-08-01)',
  },
  {
    title: 'Add Acoustics card to review hub',
    meta: 'Field checks grid on /review now includes Lab Four alongside Labs One, Two, and Three (fixed 2026-08-01)',
  },
  {
    title: 'Version future acoustic changes',
    meta: 'New cues or mapping rules require a contract bump after ' + CONTRACT_VERSION + ', never silent edits',
  },
  {
    title: 'Keep machine export and live cue grid aligned',
    meta: 'acoustic-tokens.ts, /acoustic-tokens.json, and the cue grid on /labs/acoustics must show the same nineteen tokens',
  },
];

const VERIFICATION = [
  'Live route inspected: /labs/acoustics structure, cue grid, the Sound switch, status language',
  'Cuelume data-cuelume-* attributes confirmed on every interactive element in the cue grid',
  'Sound is muted by default (including under prefers-reduced-motion); the toggle still works when enabled',
  'No focus-event sounds: keyboard navigation through the cue grid is silent',
  'Silent fallback when Web Audio is blocked (no errors, no visual change)',
  'Compared to design system contract v0.3.0 acoustic section: nine mapping rules match',
  'Compared to Use Kit One · Design Review output format: eight dimensions, holds, tensions, corrections',
  'Checked anti-patterns: no ambient audio, no loading sounds, no focus sounds, no randomization',
  'Checked naming: Acoustics remains human product language; Cuelume is attributed',
];

const REVIEWED = FIELD_CHECKS.acoustics.reviewed;

const SUMMARY =
  'Acoustics is a considered lab. The cue grid confirms all nineteen tokens fire their named Cuelume sounds on hover (fine pointer) and press. Sound is muted by default (including under reduced motion); the toggle remains functional. No focus-event sounds fire during keyboard navigation. Silent fallback handles blocked Web Audio without errors. Nine mapping rules are adopted into design system contract v0.3.0. Five accessibility protections are documented and verified. Eight anti-patterns are explicitly prohibited. Two tensions remain: this field check page did not exist until now (resolved by this page), and Cuelume engine coupling is a durability risk. Acoustic rules are adopted; remaining work is engine maintenance and synchronization.';

const SOURCES = [
  {
    href: '/labs/acoustics',
    title: 'Lab Four · Acoustics',
    meta: 'Artifact under review',
    role: `Artifact · lab v${labs.acoustics.version}`,
  },
  {
    href: '/kits/design-review',
    title: 'Use Kit One · Design Review',
    meta: 'Method and output format',
    role: `Method · kit v${designReviewKit.version}`,
  },
  {
    href: '/contracts/design-system',
    title: 'Design system contract',
    meta: 'Governing tokens · acoustic section adopted in v0.3.0',
    role: `Rules · now ${CONTRACT_VERSION}`,
  },
  {
    href: '/acoustic-tokens',
    title: 'Acoustic token reference',
    meta: 'Nineteen cues, nineteen roles: the sound parallel to the visual token system',
    role: 'Reference',
  },
  {
    href: '/review/poise',
    title: 'Field check · Poise',
    meta: 'Prior field check pattern (Lab One)',
    role: 'Prior review',
  },
  {
    href: '/review',
    title: 'Review surface',
    meta: 'Eight dimensions doctrine',
    role: 'Doctrine',
  },
];

export default function AcousticsFieldCheckPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page rv-packet">
        <section className="surface-header fade-up">
          <p className="surface-eyebrow">
            <Link href="/review" className="lab-crumb">
              Review
            </Link>
            <span aria-hidden="true"> · </span>
            Field check
          </p>
          <h1 className="surface-title" data-scramble>Acoustics</h1>
          <p className="surface-lede">
            Lab Four reviewed with Use Kit One · Design Review.
          </p>
          <p className="surface-note">
            This packet applies the public Design Review kit to a single live
            experiment. Outcome leads with consequences:
            what holds, what stays open, and what to do next.
          </p>
          <div className="lab-meta fade-up fade-up-delay-1">
            <span className="status-badge status-badge--warn">Pass with notes</span>
            <span className="lab-meta-item">Kit · Design Review</span>
            <span className="lab-meta-item">Artifact · /labs/acoustics</span>
            <span className="lab-meta-item">Reviewed · {REVIEWED}</span>
          </div>
        </section>

        <section className="doctrine-section fade-up" id="summary">
          <h2 className="doctrine-heading">Summary</h2>
          <div className="definition definition-split" data-copy={SUMMARY} data-copy-label="summary">
            <div className="definition-face">
              <p className="definition-label">Outcome</p>
              <p>{SUMMARY}</p>
            </div>
            <div className="definition-side">
              <span className="row-side-chip" data-state="warn">
                Pass with notes
              </span>
              <dl>
                <div>
                  <dt>Kit</dt>
                  <dd>Design Review v{designReviewKit.version}</dd>
                </div>
                <div>
                  <dt>Artifact</dt>
                  <dd>/labs/acoustics</dd>
                </div>
                <div>
                  <dt>Adopted</dt>
                  <dd>Contract v0.3.0</dd>
                </div>
                <div>
                  <dt>Reviewed</dt>
                  <dd>{REVIEWED}</dd>
                </div>
                <div>
                  <dt>Since review</dt>
                  <dd>{sinceReview(REVIEWED)}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="doctrine-section fade-up" id="inputs">
          <h2 className="doctrine-heading">Inputs used</h2>
          <div className="row-stack" role="list">
            <div className="row" role="listitem">
              <span className="row-index">01</span>
              <span className="row-body">
                <span className="row-title">Artifact</span>
                <span className="row-meta">
                  https://www.designesy.org/labs/acoustics
                </span>
              </span>
              <span className="row-side">
                <span className="row-side-line">{'{{ARTIFACT}}'}</span>
              </span>
            </div>
            <div className="row" role="listitem">
              <span className="row-index">02</span>
              <span className="row-body">
                <span className="row-title">Purpose claim</span>
                <span className="row-meta">
                  Make interaction sound a token system
                </span>
              </span>
              <span className="row-side">
                <span className="row-side-line">{'{{PURPOSE}}'}</span>
              </span>
            </div>
            <div className="row" role="listitem">
              <span className="row-index">03</span>
              <span className="row-body">
                <span className="row-title">Audience and context</span>
                <span className="row-meta">
                  Public builders, agents, and reviewers on designesy.org
                </span>
              </span>
              <span className="row-side">
                <span className="row-side-line">{'{{CONTEXT}}'}</span>
              </span>
            </div>
            <div className="row" role="listitem">
              <span className="row-index">04</span>
              <span className="row-body">
                <span className="row-title">Governing rules</span>
                <span className="row-meta">
                  Contract v0.3.0 acoustic section · Kit One Design Review · Cuelume v0.2.2
                </span>
              </span>
              <span className="row-side">
                <span className="row-side-line">{'{{RULES}}'}</span>
              </span>
            </div>
          </div>
        </section>

        <section className="doctrine-section fade-up" id="dimensions">
          <h2 className="doctrine-heading">Dimension findings</h2>
          <p className="surface-note">
            Each dimension in Kit One format: observation, judgment, action.
          </p>
          <div className="principle-list">
            {DIMENSIONS.map((d) => (
              <div className="principle" key={d.num}>
                <span className="principle-num">{d.num}</span>
                <div className="principle-body">
                  <h3>{d.title}</h3>
                  <p>
                    <strong>Observation.</strong>{' '}
                    {d.observation}
                  </p>
                  <p>
                    <strong>Judgment.</strong>{' '}
                    {d.judgment}
                  </p>
                  <p>
                    Action · {d.action}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="doctrine-section fade-up" id="holds">
          <h2 className="doctrine-heading">Holds</h2>
          <CheckGrid items={checkItemsFromStrings(HOLDS)} readonly />
        </section>

        <section className="doctrine-section fade-up" id="tensions">
          <h2 className="doctrine-heading">Tensions</h2>
          <CheckGrid items={TENSIONS} readonly />
        </section>

        <section className="doctrine-section fade-up" id="corrections">
          <h2 className="doctrine-heading">Corrections</h2>
          <CheckGrid items={CORRECTIONS} readonly />
        </section>

        <section className="doctrine-section fade-up" id="verification">
          <h2 className="doctrine-heading">Verification performed</h2>
          <CheckGrid items={checkItemsFromStrings(VERIFICATION)} readonly />
        </section>

        <section className="doctrine-section fade-up" id="sources">
          <h2 className="doctrine-heading">Sources used</h2>
          <div className="row-stack" role="list">
            {SOURCES.map((item, i) => (
              <div role="listitem" key={item.href}>
                <Link
                  href={item.href}
                  className="row"
                  data-cuelume-hover="bloom"
                  data-cuelume-press
                >
                  <span className="row-index">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="row-body">
                    <span className="row-title">{item.title}</span>
                    <span className="row-meta">{item.meta}</span>
                  </span>
                  <span className="row-side">
                    <span className="row-side-line">{item.role}</span>
                    <span className="row-side-arrow" aria-hidden="true" />
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Related</h2>
          <div className="row-stack" role="list">
            <div role="listitem">
              <Link
                href="/labs/acoustics"
                className="row"
                data-cuelume-hover="bloom"
                data-cuelume-press
              >
                <span className="row-index">01</span>
                <span className="row-body">
                  <span className="row-title">Open Lab Four · Acoustics</span>
                  <span className="row-meta">Live artifact</span>
                </span>
                <span className="row-side">
                  <span className="row-side-line">/labs/acoustics</span>
                  <span className="row-side-arrow" aria-hidden="true" />
                </span>
              </Link>
            </div>
            <div role="listitem">
              <Link
                href="/acoustic-tokens"
                className="row"
                data-cuelume-hover="bloom"
                data-cuelume-press
              >
                <span className="row-index">02</span>
                <span className="row-body">
                  <span className="row-title">Acoustic token reference</span>
                  <span className="row-meta">Nineteen cues, nineteen roles</span>
                </span>
                <span className="row-side">
                  <span className="row-side-line">/acoustic-tokens</span>
                  <span className="row-side-arrow" aria-hidden="true" />
                </span>
              </Link>
            </div>
            <div role="listitem">
              <Link
                href="/review/cadence"
                className="row"
                data-cuelume-hover="bloom"
                data-cuelume-press
              >
                <span className="row-index">03</span>
                <span className="row-body">
                  <span className="row-title">Field check · Cadence</span>
                  <span className="row-meta">Prior field check pattern (Lab Three)</span>
                </span>
                <span className="row-side">
                  <span className="row-side-line">/review/cadence</span>
                  <span className="row-side-arrow" aria-hidden="true" />
                </span>
              </Link>
            </div>
            <div role="listitem">
              <Link
                href="/kits/design-review"
                className="row"
                data-cuelume-hover="bloom"
                data-cuelume-press
              >
                <span className="row-index">04</span>
                <span className="row-body">
                  <span className="row-title">Use Kit One · Design Review</span>
                  <span className="row-meta">Run the same method on your work</span>
                </span>
                <span className="row-side">
                  <span className="row-side-line">/kits/design-review</span>
                  <span className="row-side-arrow" aria-hidden="true" />
                </span>
              </Link>
            </div>
          </div>
        </section>

        <div className="status-note">
          Field check of Lab Four · Acoustics using Use Kit One · Design Review.
          Outcome: pass with notes. Institutional quality discipline. It is not
          a client report. Acoustic rules are adopted into contract v0.3.0;
          remaining notes are engine coupling awareness and synchronization.
        </div>
        <AgentActions mdPath="/review/acoustics.md" label="the acoustics review" />
      </main>

      <Footer />
    </>
  );
}