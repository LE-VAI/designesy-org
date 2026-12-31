import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import '../../waveb.css';
import './takt.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { designReviewKit } from '../../lib/kits/design-review';
import { labs } from '../../lib/labs';
import { CopyText, RadiusBench, StaggerBench } from './takt-bench';
import { TAKT_BENCH } from './bench-values';

export const metadata: Metadata = pageMeta({
  title: 'Takt',
  description:
    'Lab Two covers interface feel: radius nesting, press scale, image outlines, hit areas, stagger rhythm. Rules compiled from external design intelligence.',
  path: '/labs/takt',
  ogTitle: 'Takt · Lab Two · Designesy',
  ogDescription:
    'How an interface feels under your hands. Concentric radii, press feedback, image outlines, hit areas, stagger rhythm: portable rules with exact values.',
  twitterDescription:
    'Interface feel as portable rules: concentric radii, press scale, hit areas, stagger rhythm. designesy.org/labs/takt',
});

/**
 * Lab anatomy coverage — confirms every required lab section is present.
 */
const ANATOMY_DONE = [
  'Live artifact: takt bench',
  'Thesis: what takt means here',
  'Principle: five rules with exact values',
  'Portable contract: rules agents can cite',
  'Implementation notes: builder prompt',
  'Review checklist: what to inspect',
  'Provenance: external sources ingested',
  'Anti-patterns: what takt is not',
  'Remix notes: how to adapt',
  'Lab anatomy coverage',
  'Verification: evidence on designesy.org',
  'Field check: reviewed with Kit One',
];

const PRINCIPLES = [
  {
    num: '01',
    title: 'Concentric border radius',
    body: 'Outer radius = inner radius + padding. Mismatched nested radii are the most common "feels off" cause. If an instrument has a 16px radius and 8px padding, the control inside needs exactly 8px.',
  },
  {
    num: '02',
    title: 'Scale on press',
    body: 'Always scale(0.96) on press, never below 0.95. The difference between "this feels alive" and "this feels broken" is 0.01. Provide a static escape hatch when the element is not a control.',
  },
  {
    num: '03',
    title: 'Image outlines instead of borders',
    body: '1px outline at 0.1 opacity: pure black in light mode, pure white in dark mode. Never tinted neutrals (slate, zinc) which read as dirt against a clean surface.',
  },
  {
    num: '04',
    title: 'Minimum hit area',
    body: '44×44px for touch, 40×40px for desktop. Extend with a pseudo-element when the visual target is smaller. Two elements\u2019 hit areas must never overlap.',
  },
  {
    num: '05',
    title: 'Stagger enter, soften exit',
    body: 'Break content into semantic chunks with ~100ms stagger delay. Exits are softer than enters: a small fixed translateY in place of a full-height collapse. Skip animation entirely on page load.',
  },
];

const CONTRACT_RULES = [
  { title: 'Concentric radii', meta: 'outerRadius = innerRadius + padding on every nested surface' },
  { title: 'Press scale', meta: 'scale(0.96) on active, never below 0.95, static escape hatch' },
  { title: 'Image outlines', meta: '1px at 0.1 opacity, pure black/white, never tinted neutrals' },
  { title: 'Hit area floor', meta: '44×44px touch, 40×40px desktop, pseudo-element extension' },
  { title: 'Stagger enters', meta: '~100ms delay per semantic chunk, skip on page load' },
  { title: 'Soften exits', meta: 'Small fixed translateY, softer than enter, no full collapse' },
  { title: 'No transition: all', meta: 'Specify exact properties: transform, opacity, filter only' },
  { title: 'Spare will-change', meta: 'Only transform/opacity/filter, only when stutter is observed' },
];

const REVIEW_CHECKS = [
  'Every nested radius pair satisfies outerRadius = innerRadius + padding',
  'Every interactive element scales to 0.96 on press (or provides a static escape)',
  'Image surfaces use outline not border, pure black/white at 0.1 opacity',
  'Every touch target is at least 44×44px (desktop 40×40px)',
  'Enter animations stagger by semantic chunk (~100ms) instead of arriving as one block',
  'Exit animations are softer than enters: a small translateY instead of a full collapse',
  'No transition: all anywhere; every transition names its properties',
  'will-change is absent unless a first-frame stutter was observed and fixed',
  'No two elements\u2019 hit areas overlap',
  'Animation is skipped on initial page load (initial={false} or equivalent)',
];

const PROVENANCE = [
  'Kiyotaka (@SubhanHQ): Amicro micro-transitions library, open source',
  'Jakub Krehel (@jakubkrehel): /better-ui skill, 13 interface polish principles, MIT',
  'Emil Kowalski (@emilkowalski): /emil-design-eng skill, motion craft and press scale 0.97, MIT',
  'Emil Kowalski (@emilkowalski): /apple-design skill, Apple WWDC spring physics and interruptibility, MIT',
  'Emil Kowalski (@emilkowalski): /find-animation-opportunities, anti-over-animation Gate (Frequency, Purpose, Speed, Function), MIT',
  'Emil Kowalski (@emilkowalski): /animate skill, 7-step build sequence and Never Ship table (13 auto-blocks), MIT',
  'Concentric radius rule · Krehel better-ui principle 1',
  'Press scale 0.96 · Krehel better-ui principle 9; 0.97 · Kowalski emil-design-eng',
  'Image outline rule · Krehel better-ui principle 8',
  'Hit area 44×44 · Krehel better-ui principle 13',
  'Stagger ~100ms · Krehel better-ui principle 5',
  'No transition: all · Krehel better-ui principle 11',
  'Spare will-change · Krehel better-ui principle 12',
  'Frequency gate · Kowalski emil-design-eng (no motion on keyboard-initiated or high-frequency actions)',
  'Spring physics · Kowalski apple-design (damping 1.0, response 0.3 to 0.4; matches contract springs)',
  'Never Ship table · Kowalski animate (13 auto-blocks including scale(0), ease-in on UI, keyframes on toasts, Motion x/y/scale shorthands)',
  'Cross-referenced against Designesy design system contract v0.1.1; adopted into v0.1.2',
];

const ANTI = [
  'Same border radius on parent and child',
  'Scale below 0.95 on press, which feels broken',
  'Tinted neutral borders on images (slate, zinc, gray)',
  'Touch targets smaller than 44×44px without pseudo-element extension',
  'All content animates as a single block on enter',
  'Exit animations that collapse height or feel heavier than the enter',
  'transition: all in any stylesheet',
  'will-change set permanently or on properties that never animate',
  'Overlapping hit areas on adjacent controls',
  'Enter animations on page load before user interaction',
];

/**
 * The field check's facts for the card's side pane, read from /review/takt
 * (its Holds and Tensions lists and its Date line). Dimensions and the kit
 * version come from the kit record, so they cannot drift from the kit.
 */
const FIELD_CHECK = { holds: 8, openTensions: 4, reviewed: '2026-07-13' };

/** Related surfaces, each with its datum: a version, or a field check's outcome. */
const RELATED: { href: string; title: string; meta: string; datum: string }[] = [
  {
    href: '/labs/poise',
    title: 'Lab One · Poise',
    meta: 'Restrained interaction: motion, sound, reduced motion',
    datum: `contract v${labs.poise.adopted_in_contract}`,
  },
  {
    href: '/contracts/design-system',
    title: 'Design system contract',
    meta: 'Tokens, interaction, takt, cadence, acoustics, verification',
    datum: CONTRACT_VERSION,
  },
  {
    href: '/kits/design-review',
    title: 'Use Kit One · Design Review',
    meta: 'Eight dimensions, portable agent prompt',
    datum: `v${designReviewKit.version}`,
  },
  {
    href: '/review/poise',
    title: 'Field check · Poise',
    meta: 'Lab One reviewed with Kit One',
    datum: labs.poise.field_check.outcome,
  },
  {
    href: '/labs/cadence',
    title: 'Lab Three · Cadence',
    meta: 'Text rhythm: scale, leading, tracking, measure',
    datum: `contract v${labs.cadence.adopted_in_contract}`,
  },
  {
    href: '/labs/acoustics',
    title: 'Lab Four · Acoustics',
    meta: 'Interaction sound: nineteen cues, nineteen roles, Cuelume v0.2.2',
    datum: `contract v${labs.acoustics.adopted_in_contract}`,
  },
];

const BUILDER_PROMPT = `You are working with Designesy Lab Two: Takt.

Authority: designesy.org is the canonical public source for Designesy open design intelligence. Takt is Lab Two: interface feel as portable rules with exact values.

Permission: read-only by default. Inspect, review, and report. Do not edit files, deploy changes, or claim write authority the operator did not grant.

Goal: Review the target interface for takt (the physical feel of surfaces under your hands). Check every rule below and report which pass, which fail, and which are not applicable.

Rules (each with an exact value):
  1. Concentric radii: outerRadius = innerRadius + padding on every nested pair
  2. Press scale: scale(0.96) on active, never below 0.95, static escape hatch
  3. Image outlines: 1px at 0.1 opacity, pure black/white, never tinted neutrals
  4. Hit area floor: 44×44px touch, 40×40px desktop, pseudo-element extension
  5. Stagger enters: ~100ms per semantic chunk, skip on page load
  6. Soften exits: small fixed translateY, softer than enter, no full collapse
  7. No transition: all; every transition names its properties
  8. Spare will-change: only transform/opacity/filter, only when stutter observed

Output format:
  For each rule, provide a Before/After table:
  | Rule | Current | Fix (if needed) |
  Group by rule heading. Omit rules that have no findings.
  Express all fixes in the target project's styling system.

Provenance: rules compiled from external design intelligence (Amicro, Jakub Krehel /better-ui, Emil Kowalski /emil-design-eng, /apple-design, /find-animation-opportunities, /animate), cross-referenced against contract v0.1.1, and adopted into design system contract v0.1.2.

Primary lab page: https://www.designesy.org/labs/takt
Design system contract: https://www.designesy.org/contracts/design-system
Design Review kit: https://www.designesy.org/kits/design-review`;

const RB = TAKT_BENCH.radius;
const SB = TAKT_BENCH.stagger;
const [, CONTROL, INSTRUMENT] = RB.steps;

/** Each check on designesy.org, as a result in words and the evidence behind it. */
const VERIFICATION: { check: string; held: boolean; note: string; href?: string }[] = [
  {
    check: 'Concentric radii',
    held: true,
    note: `The bench draws the locked scale: an instrument ${INSTRUMENT.px}px is a control ${CONTROL.px}px plus ${CONTROL.px}px of padding (${INSTRUMENT.px} = ${CONTROL.px} + ${CONTROL.px}). The page paints only the three steps.`,
  },
  {
    check: 'Press scale',
    held: false,
    note: 'The site ships 0.995, 0.992, 0.99, 0.985, 0.97, 0.96 and 0.9. The rule asks 0.96 and sets a floor of 0.95; the small cells on the score page, one per check, press under the floor, at 0.9.',
  },
  { check: 'Hit area', held: true, note: 'All nav links are at least 40×40px; every control on this page is at least 44px tall.' },
  {
    check: 'Stagger',
    held: true,
    note: `The bench's chunks enter ${SB.takt.from}ms apart by default, where the Takt range and the motion contract's range meet.`,
  },
  {
    check: 'Skip animation on page load',
    held: true,
    note: 'Nothing on this page moves on load. The bench moves only when one of its buttons is pressed.',
  },
  { check: 'No transition: all', held: true, note: 'Absent from globals.css; every transition names its properties.' },
  {
    check: 'Spare will-change',
    held: false,
    note: 'It stays on for the scroll progress bar and the nav drawer at 720px and below. The home page scene sets it only while it is near the screen. One more selector matches no element.',
  },
  {
    check: 'Field check with Kit One · Design Review',
    held: labs.takt.field_check.outcome.startsWith('pass'),
    note: `Reviewed ${FIELD_CHECK.reviewed}: ${labs.takt.field_check.outcome}. The rows above are newer, and some differ from it.`,
    href: '/review/takt',
  },
];

function Rules({ items }: { items: readonly string[] }) {
  return (
    <ul className="wb-prose tk-list">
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

export default function TaktLabPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page tk-page">
        <section className="wb-hero">
          <h1 className="wb-h1">Takt</h1>
          <p className="wb-lede">
            Interface feel: the physical sense of surfaces under your hands. Radius nesting, press feedback, image
            outlines, hit areas, stagger rhythm.
          </p>
          <p className="wb-note">
            Lab Two studies the small details that make an interface feel built rather than rendered. Rules are
            compiled from external design intelligence and cross-referenced against the Designesy contract. The
            Verification section below lists the rules checked on designesy.org and marks the ones the site does not
            meet.
          </p>
          <p className="wb-note">
            Lab Two · live · v0.1 · contract {CONTRACT_VERSION} · field check {labs.takt.field_check.outcome}
          </p>
        </section>

        <Split id="tk-thesis-h" title="Thesis">
          <p className="wb-prose">
            Takt is the beat: the rhythm an interface keeps when you touch it. Where Poise covers motion design, takt
            covers the physical feel of radius nesting that looks right, press feedback that feels alive, hit areas that
            never miss, and enter animations that breathe in sequence. Takt is what separates a surface that feels
            assembled from one that feels poured.
          </p>
        </Split>

        <section className="wb-section" aria-labelledby="tk-principle-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="tk-principle-h">
              Principle
            </h2>
            <p className="wb-note">Five rules, each with an exact value.</p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Five takt principles">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col" className="tk-num">
                    No.
                  </th>
                  <th scope="col">Rule</th>
                  <th scope="col">What it asks</th>
                </tr>
              </thead>
              <tbody>
                {PRINCIPLES.map((p) => (
                  <tr key={p.num}>
                    <td className="tk-num">{p.num}</td>
                    <th scope="row">{p.title}</th>
                    <td>{p.body}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="tk-bench-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="tk-bench-h">
              Live artifact
            </h2>
            <p className="wb-note">
              Two rules to push on. Every value comes from the contract, and nothing here moves until you press a
              button.
            </p>
          </div>
          <div className="tk-benches">
            <h3 className="wb-h3" id="tk-radius-h">
              Concentric radii on the 0 / {CONTROL.px} / {INSTRUMENT.px} scale
            </h3>
            <p className="wb-note">
              Outer radius = inner radius + padding. The scale has three steps: 0 for a shared wall, {CONTROL.px}px for
              a control, {INSTRUMENT.px}px for an instrument, so {INSTRUMENT.px} = {CONTROL.px} + {CONTROL.px}. Pick a
              surface and a padding from the 4px ramp; the bench works out the child.
            </p>
            <RadiusBench radius={RB} />
            <h3 className="wb-h3" id="tk-stagger-h">
              Stagger rhythm
            </h3>
            <p className="wb-note">
              Takt asks {SB.takt.from} to {SB.takt.to}ms per semantic chunk; the motion contract&apos;s stagger
              interval is {SB.motion.from} to {SB.motion.to}ms. Chunks enter over {SB.enter.ms}ms ({SB.enter.token},{' '}
              {SB.ease.token}), rising {SB.rise}px, and leave together over {SB.exit.ms}ms, sinking {SB.sink}px.
            </p>
            <StaggerBench stagger={SB} />
          </div>
        </section>

        <section className="wb-section" aria-labelledby="tk-contract-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="tk-contract-h">
              Portable contract
            </h2>
            <p className="wb-note">
              Rules agents can cite when proposing or reviewing interface changes. Each rule has an exact value.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Portable takt contract">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col">Rule</th>
                  <th scope="col">Exact value</th>
                </tr>
              </thead>
              <tbody>
                {CONTRACT_RULES.map((r) => (
                  <tr key={r.title}>
                    <th scope="row">{r.title}</th>
                    <td>{r.meta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="tk-impl-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="tk-impl-h">
              Implementation notes
            </h2>
            <p className="wb-note">A builder prompt that reviews any interface for these rules. It reads and reports; it edits nothing.</p>
          </div>
          <div className="wb-cell">
            <CopyText text={BUILDER_PROMPT} label="builder prompt" />
            <pre className="tk-prompt">{BUILDER_PROMPT}</pre>
          </div>
        </section>

        <Split id="tk-review-h" title="Review checklist">
          <Rules items={REVIEW_CHECKS} />
        </Split>

        <Split id="tk-provenance-h" title="Provenance">
          <Rules items={PROVENANCE} />
        </Split>

        <Split id="tk-anti-h" title="Anti-patterns">
          <Rules items={ANTI} />
        </Split>

        <Split id="tk-remix-h" title="Remix notes">
          <p className="wb-prose">
            These rules are system-agnostic: express them in Tailwind, plain CSS, CSS-in-JS, or any other styling
            system. The values are exact; the syntax is yours to adapt. When a rule conflicts with an existing design
            system, name the tension explicitly rather than silently overriding it.
          </p>
        </Split>

        <Split id="tk-anatomy-h" title="Lab anatomy coverage">
          <Rules items={ANATOMY_DONE} />
        </Split>

        <section className="wb-section" aria-labelledby="tk-verify-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="tk-verify-h">
              Verification
            </h2>
            <p className="wb-note">
              Each rule checked on designesy.org. {VERIFICATION.filter((v) => v.held).length} of {VERIFICATION.length}{' '}
              hold.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Takt verification">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col">Check</th>
                  <th scope="col">Result</th>
                  <th scope="col">Evidence</th>
                </tr>
              </thead>
              <tbody>
                {VERIFICATION.map((v) => (
                  <tr key={v.check}>
                    <th scope="row">
                      {v.href ? (
                        <Link className="wb-link" href={v.href}>
                          {v.check}
                        </Link>
                      ) : (
                        v.check
                      )}
                    </th>
                    <td>{v.held ? 'Holds' : 'Not held'}</td>
                    <td>{v.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="tk-field-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="tk-field-h">
              Field check
            </h2>
            <p className="wb-note">
              <Link className="wb-link" href="/review/takt">
                Field check · Takt
              </Link>
              : Lab Two reviewed with Use Kit One · Design Review on {FIELD_CHECK.reviewed}, {labs.takt.field_check.outcome}.
              {' '}
              {designReviewKit.dimensions.length} dimensions, {FIELD_CHECK.holds} holds, {FIELD_CHECK.openTensions} open
              tensions, Kit One v{designReviewKit.version}. Evidence for contract adoption.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Related surfaces">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col">Related</th>
                  <th scope="col">What it is</th>
                  <th scope="col">Version or outcome</th>
                </tr>
              </thead>
              <tbody>
                {RELATED.map((row) => (
                  <tr key={row.href}>
                    <th scope="row">
                      <Link className="wb-link" href={row.href}>
                        {row.title}
                      </Link>
                    </th>
                    <td>{row.meta}</td>
                    <td>{row.datum}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-label="About this lab">
          <div className="wb-closing">
            <p className="wb-note">
              Lab Two · Takt studies interface feel as portable rules. Rules compiled from external design intelligence
              (Amicro, Jakub Krehel /better-ui, Emil Kowalski /emil-design-eng, /apple-design,
              /find-animation-opportunities, /animate) and adopted into design system contract v0.1.2. Field check lives
              at /review/takt.
            </p>
            <AgentActions mdPath="/labs/takt.md" label="the Takt lab" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
