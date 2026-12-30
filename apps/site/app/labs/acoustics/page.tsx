import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { sounds } from 'cuelume';
import '../../waveb.css';
import './acoustics.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { SoundSwitch } from '../../lib/preference-switch';
import { pageMeta } from '../../lib/site-meta';
import { acousticTokens } from '../../lib/acoustic-tokens';
import { AgentActions } from '../../lib/agent-actions';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { FORMAT, STANDARDS_FACTS } from '../../acoustic-tokens/token-format';
import { CopyText, CueRack } from './cue-rack';
import { routeFor } from './cue-routes';

export const metadata: Metadata = pageMeta({
  title: 'Acoustics',
  description:
    'Lab Four: interaction sound as a token system. Nineteen cues, nineteen roles, one documented engine. The sound parallel to the visual token system, made inspectable.',
  path: '/labs/acoustics',
  ogTitle: 'Acoustics · Lab Four · Designesy',
  ogDescription:
    'Interaction sound as a token system. Nineteen cues, nineteen roles, Cuelume v0.2.2 + cuelume-extend. No sound without a token name and rationale.',
  twitterDescription:
    'Interaction sound lab: nineteen cues, nineteen roles. designesy.org/labs/acoustics',
});

const ANATOMY_DONE = [
  'Thesis',
  'Live artifact: cue rack',
  'Principle: three rules',
  'Portable contract: nine mapping rules',
  'Implementation notes: builder prompt',
  'Review checklist: what to inspect',
  'Provenance: Cuelume + W3C DTCG context',
  'Anti-patterns: what acoustics is not',
  'Remix notes: how to adapt',
  'Verification: evidence on designesy.org',
];

const REVIEW_CHECKS = [
  'Does every sound trace to a named token in this document?',
  'Is sound opt-in, with preference stored and respected across sessions?',
  'Does sound default off under prefers-reduced-motion?',
  'Are hover sounds fine-pointer only, with touch mapped to a single tap?',
  'Are focus events silent, with no hover cues fired on keyboard focus?',
  'Is there a silent fallback when Web Audio is blocked or unavailable?',
  'Is the toggle keyboard-accessible with aria-pressed state?',
  'Is there any ambient audio, background music, or mood bed? (Must be none.)',
  'Does every value cite a contract token or an open tension?',
];

const ANTI = [
  'Ambient background music or mood beds',
  'Loading sounds that play without a user gesture',
  'Hover sounds on touch devices (false hover)',
  'Focus-event sounds that bombard screen reader users',
  'Randomized cues: a different sound per page for the same role',
  'Unmapped sounds: any audio without a token name and rationale here',
  'Volume sliders as a substitute for a clean mute toggle',
  'Audio that cannot be silenced by reduced-motion preference',
];

const PROVENANCE = [
  'Cuelume v0.2.2 (MIT, Daniel Belyi) + cuelume-extend v0.2.0: interaction audio engine',
  'W3C Design Tokens Format Module 2025.10: the acoustic type is net-new',
  'Designesy design system contract v0.3.0: acoustic section adopted',
  'Site-wide integration: data-cuelume-* attributes on every interactive element',
  'Preference storage: localStorage key designesy:sound, owned by Designesy',
];

const PROMPT = `Build interaction audio as a token system.

Rules:
1. Every sound maps to a named token (--cue:role). No unmapped sounds anywhere.
2. One primary cue family per role. Nav stays tick. Brand stays sparkle. Do not randomize.
3. Sound is opt-in via a single toggle; store preference in localStorage; default off when prefers-reduced-motion.
4. Hover sounds fire on fine-pointer only. On touch, map the same hover cue to a single tap.
5. No focus sounds. Sounds fire on pointer and click, never on focus events.
6. No ambient audio: interaction-only. No background music, no loading sounds, no mood beds.
7. Silent fallback when Web Audio is blocked. No errors, no visual degradation.
8. Reduced motion is an acoustic-reduction proxy. The user can still enable sound manually.
9. Every cue must trace to a token document. A sound in the markup without a token here is a contract violation.`;

// The rack plays each token's cue by name (cue-routes.ts). A token with no
// route would be a silent cell, and a cuelume route must name a recipe the
// installed cuelume ships, so the build stops on either.
const ROUTE_FAULTS = acousticTokens.tokens.flatMap((t) => {
  const route = routeFor(t.cuelume_cue);
  if (!route) return [`${t.token} (${t.cuelume_cue}): no route`];
  if (route.kind === 'cuelume' && !(sounds as readonly string[]).includes(route.sound)) {
    return [`${t.token} (${t.cuelume_cue}): cuelume ships no "${route.sound}"`];
  }
  return [];
});
if (ROUTE_FAULTS.length) {
  throw new Error(`/labs/acoustics: cue routes do not resolve: ${ROUTE_FAULTS.join('; ')}`);
}
const ROUTED = acousticTokens.tokens.length;

const CUES = acousticTokens.tokens.map((t) => ({
  token: t.token,
  cue: t.cuelume_cue,
  role: t.interaction_role,
  character: t.character.replace(/\.$/, ''),
  where: t.where_used,
}));

const PRINCIPLES = [
  {
    num: '01',
    title: 'Every sound has a name',
    body: 'A sound without a token is a contract violation. Nineteen cues, nineteen roles, documented here. If a new interaction needs audio, add a token before adding the sound.',
  },
  {
    num: '02',
    title: 'Preference is part of craft',
    body: 'Sound is opt-in. The toggle stores preference in localStorage; reduced motion defaults it off. The user can always enable or mute. Silent fallback means blocked Web Audio degrades invisibly.',
  },
  {
    num: '03',
    title: 'One cue family per role',
    body: 'Nav stays tick. Brand stays sparkle. Dense lists stay whisper. Do not randomize per page without updating this document. Consistency is the product quality; surprise is the failure.',
  },
];

const A11Y = [
  { title: 'Reduced motion turns sound off', body: acousticTokens.accessibility.reduced_motion_sound_off },
  { title: 'No focus sounds', body: acousticTokens.accessibility.no_focus_sounds },
  { title: 'The toggle is keyboard-accessible', body: acousticTokens.accessibility.toggle_keyboard_accessible },
  { title: 'Silent fallback', body: acousticTokens.accessibility.silent_fallback },
  { title: 'Volume is not adjustable', body: acousticTokens.accessibility.volume_not_adjustable },
];

const VERIFICATION = [
  'The cue rack renders on /labs/acoustics with the Sound switch',
  `Every cue cell is a button that plays its own documented cue on a press, Enter or Space; the build checks that all ${ROUTED} cue names route to a sound the installed engine ships`,
  'Each press lights the cell and writes the cue to the readout, so the rack reads with sound off',
  'Sound defaults off under prefers-reduced-motion; the toggle still works',
  'No hover or focus sounds in the rack: keyboard navigation through it is silent',
  'Silent fallback when Web Audio is blocked (no errors, no visual change)',
  'All nineteen tokens map to the acoustic-tokens module and the /acoustic-tokens.json export',
  'The AI Studio Director link to /labs/acoustics resolves (no 404)',
];

function Rules({ items }: { items: readonly string[] }) {
  return (
    <ul className="wb-prose ac-list">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

/** A heading on the left rail, its content behind the wall on the right. */
function Split({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="wb-section" aria-labelledby={id}>
      <div className="wb-grid-2">
        <div className="wb-cell">
          <h2 className="wb-h2" id={id}>
            {title}
          </h2>
        </div>
        <div className="wb-cell wb-wall">{children}</div>
      </div>
    </section>
  );
}

export default function AcousticsLabPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page ac-page">
        <section className="wb-hero">
          <h1 className="wb-h1">Acoustics</h1>
          <p className="wb-lede">Interaction sound as a token system.</p>
          <p className="wb-note">
            Acoustics studies the sound parallel to the visual token system. Nineteen cues, nineteen interaction roles,
            one documented engine. No sound appears on a Designesy surface without a token name and a rationale here. If
            the sound is louder than the action it confirms, it fails.
          </p>
          <p className="wb-note">
            Lab Four · live · public experiment · adopted in contract v0.3.0 · engine {acousticTokens.engine}
          </p>
        </section>

        <Split id="ac-thesis-h" title="Thesis">
          <p className="wb-prose">
            Sound is a token. Each cue has a name, a role, and a character. The system is interaction-only: no ambient
            audio, no mood beds, no unmapped sounds. Preference is user-owned; reduced motion is an acoustic-reduction
            proxy.
          </p>
        </Split>

        <section className="wb-section" aria-labelledby="ac-principle-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ac-principle-h">
              Principle
            </h2>
            <p className="wb-note">Three rules every cue on the site follows.</p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Three acoustics principles">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col" className="ac-num">
                    No.
                  </th>
                  <th scope="col">Rule</th>
                  <th scope="col">What it asks</th>
                </tr>
              </thead>
              <tbody>
                {PRINCIPLES.map((p) => (
                  <tr key={p.num}>
                    <td className="ac-num">{p.num}</td>
                    <th scope="row">{p.title}</th>
                    <td>{p.body}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="demo" aria-labelledby="ac-demo-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ac-demo-h">
              Live artifact
            </h2>
            <p className="wb-note">
              Turn sound on, then press a cue. Each press also shows the cue under the rack, so it reads with sound off.
              Notice what does not happen: no ambient bed, no sound on hover or focus, no randomization.
            </p>
          </div>
          <div className="ac-pref">
            <SoundSwitch />
            <p className="wb-note">
              Preference stored under <span className="wb-mono">designesy:sound</span>. Muted by default until you turn
              it on.
            </p>
          </div>
          <CueRack cues={CUES} />
        </section>

        <section className="wb-section" aria-labelledby="ac-contract-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ac-contract-h">
              Portable contract
            </h2>
            <p className="wb-note">
              {acousticTokens.mapping_rules.length} mapping rules adopted into design system contract v0.3.0. Source:{' '}
              <Link className="wb-link" href="/contracts/design-system">
                design system contract {CONTRACT_VERSION}
              </Link>
              ,{' '}
              <Link className="wb-link" href="/acoustic-tokens">
                token reference page
              </Link>
              ,{' '}
              <a className="wb-link" href="/acoustic-tokens.json">
                machine export
              </a>
              .
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Acoustic mapping rules">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col" className="ac-num">
                    Rule
                  </th>
                  <th scope="col">What it maps</th>
                </tr>
              </thead>
              <tbody>
                {acousticTokens.mapping_rules.map((rule, i) => (
                  <tr key={i}>
                    <td className="ac-num">{String(i + 1).padStart(2, '0')}</td>
                    <td>{rule}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ac-ref-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ac-ref-h">
              Token reference
            </h2>
            <p className="wb-note">
              Nineteen cues, nineteen interaction roles, one documented engine. Every sound on a Designesy surface traces
              to a token here.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Acoustic token reference">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col">Token</th>
                  <th scope="col">Cue</th>
                  <th scope="col">Character</th>
                  <th scope="col">Role</th>
                  <th scope="col">Where</th>
                </tr>
              </thead>
              <tbody>
                {acousticTokens.tokens.map((t) => (
                  <tr key={t.token}>
                    <th scope="row" className="ac-token">
                      {t.token}
                    </th>
                    <td>{t.cuelume_cue}</td>
                    <td>{t.character}</td>
                    <td>{t.interaction_role}</td>
                    <td>{t.where_used}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ac-a11y-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ac-a11y-h">
              Accessibility
            </h2>
            <p className="wb-note">Five requirements, each stated by the token document.</p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Acoustics accessibility">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col">Requirement</th>
                  <th scope="col">What it means</th>
                </tr>
              </thead>
              <tbody>
                {A11Y.map((r) => (
                  <tr key={r.title}>
                    <th scope="row">{r.title}</th>
                    <td>{r.body}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ac-impl-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ac-impl-h">
              Implementation notes
            </h2>
            <p className="wb-note">A builder prompt for interaction audio as a token system.</p>
          </div>
          <div className="wb-cell">
            <CopyText text={PROMPT} label="builder prompt" />
            <pre className="ac-prompt">{PROMPT}</pre>
          </div>
        </section>

        <Split id="ac-review-h" title="Review checklist">
          <Rules items={REVIEW_CHECKS} />
        </Split>

        <Split id="ac-provenance-h" title="Provenance">
          <Rules items={PROVENANCE} />
        </Split>

        <Split id="ac-anti-h" title="Anti-patterns">
          <Rules items={ANTI} />
        </Split>

        <Split id="ac-remix-h" title="Remix notes">
          <p className="wb-prose">
            Reuse the token model on any Designesy surface. Add a new cue by extending the acoustic-tokens module before
            wiring the sound into markup: the token document is the source of truth, and the attribute follows it. Do not
            remix interaction cues into ambient beds or loading sounds; Cuelume is interaction-only. If a new role needs
            audio, start from the closest existing cue family before inventing a new character.
          </p>
        </Split>

        <Split id="ac-anatomy-h" title="Lab anatomy coverage">
          <Rules items={ANATOMY_DONE} />
        </Split>

        <Split id="ac-verify-h" title="Verification">
          <Rules items={VERIFICATION} />
        </Split>

        <section className="wb-section" aria-labelledby="ac-standards-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ac-standards-h">
              Standards context
            </h2>
            <p className="wb-note">{acousticTokens.standards_context.proposed_type}</p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <pre className="wb-pre">
                <code>{FORMAT}</code>
              </pre>
            </div>
            <dl className="wb-cell wb-wall ac-facts">
              {STANDARDS_FACTS.map((f) => (
                <div key={f.term} className="ac-fact">
                  <dt>{f.term}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="wb-section" aria-label="About this lab">
          <div className="wb-closing">
            <p className="wb-note">
              Acoustics is Lab Four: a public experiment whose nineteen-cue token system was adopted into design system
              contract v0.3.0. The lab remains the inspectable source demo. Token reference lives at /acoustic-tokens;
              machine export at /acoustic-tokens.json.
            </p>
            <AgentActions mdPath="/labs/acoustics.md" label="the Acoustics lab" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
