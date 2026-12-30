import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { RouteLink } from '../../lib/route-link';
import '../../waveb.css';
import './design-system.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { designSystemContract } from '../../lib/design-system-contract';
import { ENGINE_CHECK_COUNT } from '../../hero-stats';
import { ENGINE_SCORED_CHECK_COUNT } from '../../lib/check-definitions';
import { BASELINE_IDS } from '../../lib/own-contract/baseline';
import { FIDELITY_IDS } from '../../lib/own-contract/formula';
import { pageMeta } from '../../lib/site-meta';
import { JsonLd, creativeWorkJsonLd } from '../../lib/json-ld';
import { AgentActions } from '../../lib/agent-actions';
import { ACTION_PAIR, CONTRAST_FLOOR, EASES, MATRIX, MOTION_BOUND_MS, RUNGS } from './bench-values';
import { TimingLadder } from './timing-ladder';
import { ColourRoles } from './colour-roles';

export const metadata: Metadata = pageMeta({
  title: 'Design system contract: reference format',
  description:
    `Designesy design system contract v${designSystemContract.version}: a reference format for AI-readable design contracts. Richer than DESIGN.md: ${ENGINE_CHECK_COUNT} verification checks, acoustic cues, takt, copywriting, anti-generic tells, and provenance. Lab One · Poise, Lab Two · Takt, Lab Three · Cadence, Lab Four · Acoustics.`,
  path: '/contracts/design-system',
  ogTitle: `Design system contract · v${designSystemContract.version}: reference format`,
  ogDescription:
    `A reference format for AI-readable design contracts. Input plus verification: tokens and prose, and ${ENGINE_CHECK_COUNT} checks (${ENGINE_SCORED_CHECK_COUNT} automated) that test whether the output passes. Richer than DESIGN.md.`,
  twitterDescription:
    'A reference format for AI-readable design contracts: input + verification. designesy.org/contracts/design-system',
});

// The contract's ten parts. Each opens its full table in the published
// contract on /contracts (section ids set there).
const SECTIONS = [
  { title: 'Colors', meta: 'Primitive and semantic color roles', href: '/contracts#primitive-tokens' },
  { title: 'Typography', meta: 'Stacks, scale, and type rules', href: '/contracts#typography-rules' },
  { title: 'Rounded', meta: 'Radius scale and surface rules', href: '/contracts#shape-and-surface' },
  { title: 'Spacing', meta: 'Layout spacing and container switches', href: '/contracts#spacing-and-layout' },
  { title: 'Motion', meta: 'Duration, easing, reduced-motion', href: '/contracts#motion-and-reduced-motion' },
  { title: 'Components', meta: 'Behavior and states', href: '/contracts#component-states' },
  { title: 'Accessibility', meta: 'Focus, preference, landmarks', href: '/contracts#accessibility-requirements' },
  { title: 'Copywriting', meta: `UX copy principles (v${designSystemContract.copywriting.adopted_in})`, href: '/contracts#09e-copywriting' },
  { title: 'Acoustics', meta: `Cue tokens and mapping rules (v${designSystemContract.acoustic.adopted_in})`, href: '/contracts#acoustic-tokens' },
  { title: 'Verification', meta: 'How to know the system still holds', href: '/contracts#verification-criteria' },
];

// Surfaces: where the contract is published, applied and checked.
type Surface = { href: string; title: string; meta: string };

const SURFACES: Surface[] = [
  {
    href: '/contracts#design-system-contract',
    title: 'Human contract',
    meta: 'The full published contract, every table on one page',
  },
  {
    href: '/contracts/design-system.json',
    title: 'Machine export',
    meta: 'This contract as JSON for agents and checkers',
  },
  {
    href: '/contracts/skill',
    title: 'Agent skill',
    meta: 'SKILL.md format for AI coding agents',
  },
  {
    href: '/open',
    title: 'Open design intelligence',
    meta: 'Package catalog · this contract is entry one',
  },
  {
    href: '/labs/poise',
    title: 'Lab One · Poise',
    meta: `Source lab · interaction rules adopted in v${designSystemContract.interaction.adopted_in}`,
  },
  {
    href: '/labs/takt',
    title: 'Lab Two · Takt',
    meta: `Source lab · interface-feel rules adopted in v${designSystemContract.takt.adopted_in}`,
  },
  {
    href: '/labs/cadence',
    title: 'Lab Three · Cadence',
    meta: `Source lab · typography rules adopted in v${designSystemContract.cadence.adopted_in}`,
  },
  {
    href: '/labs/acoustics',
    title: 'Lab Four · Acoustics',
    meta: `Source lab · interaction-sound rules adopted in v${designSystemContract.acoustic.adopted_in}`,
  },
  {
    href: '/review/poise',
    title: 'Field check · Poise',
    meta: 'Kit One review that supported adoption',
  },
  {
    href: '/review/takt',
    title: 'Field check · Takt',
    meta: 'Kit One review that supported adoption',
  },
  {
    href: '/review/cadence',
    title: 'Field check · Cadence',
    meta: 'Kit One review that supported adoption',
  },
  {
    href: '/review/acoustics',
    title: 'Field check · Acoustics',
    meta: 'Kit One review of Lab Four',
  },
  {
    href: '/review/designesy-org',
    title: 'Public review',
    meta: 'Field check of designesy.org against this contract',
  },
  {
    href: '/score',
    title: 'Live verification',
    meta: `Check a live page against your own contract, or against this one: ${FIDELITY_IDS.length} fidelity checks, ${BASELINE_IDS.length} baseline checks`,
  },
];

// The comparison's "Not covered" cells name an absence in DESIGN.md.
const ABSENT = 'Not covered';

const COMPARISON: { layer: string; designMd: string; ours: string }[] = [
  { layer: 'Tokens', designMd: 'YAML frontmatter', ours: 'DTCG 2025.10 JSON + CORS endpoint' },
  { layer: 'Rationale prose', designMd: '9 markdown sections', ours: 'Adoption narratives + lab provenance' },
  { layer: 'Verification', designMd: 'CLI linter + WCAG contrast', ours: `${ENGINE_CHECK_COUNT} checks (${ENGINE_SCORED_CHECK_COUNT} automated), live score engine` },
  { layer: 'Anti-generic detection', designMd: ABSENT, ours: '12 anti-generic tells (AI sameness)' },
  { layer: 'Acoustic cues', designMd: ABSENT, ours: '10 named cue tokens + mapping rules' },
  { layer: 'Interface-feel (takt)', designMd: ABSENT, ours: 'Press scale, hit area, stagger rhythm' },
  { layer: 'Copywriting', designMd: ABSENT, ours: '16 UX copy principles, 4 as checks (v38 to v41)' },
  { layer: 'Motion', designMd: 'Duration + easing', ours: 'Spring physics + 3-tier reduced-motion' },
  { layer: 'Provenance', designMd: ABSENT, ours: 'Source labs, adopted_in versions, external ingests' },
  { layer: 'Live proof', designMd: ABSENT, ours: `designesy.org/score: your contract or the ${BASELINE_IDS.length} baseline checks` },
  { layer: 'Agent skill', designMd: 'Reads the markdown', ours: 'SKILL.md format + MCP contract endpoint' },
];

// The five adopted labs. Each opens as one disclosure: its adoption note, then
// its portable rules as a list.
type LabRules = { id: string; name: string; adoptedIn: string; rules: readonly string[]; note: ReactNode };

export default function DesignSystemContractPage() {
  const c = designSystemContract;

  const LABS: LabRules[] = [
    {
      id: 'poise',
      name: 'Poise',
      adoptedIn: c.interaction.adopted_in,
      rules: c.interaction.rules,
      note: (
        <>
          Lab One portable rules are contract material: wordmark breath, press settle, sound preference ownership,
          reduced motion, hover media discipline, and human public naming. Motion philosophy cross-referenced against
          Kowalski /emil-design-eng (Linear, ex-Vercel): frequency gate and unseen-details-compound principle. Spring
          physics and interruptibility cross-referenced against Kowalski /apple-design (Apple WWDC). Anti-over-animation
          Gate (Frequency, Purpose, Speed, Function) cross-referenced against Kowalski /find-animation-opportunities.
          Animation authoring (7-step build sequence and Never Ship table) cross-referenced against Kowalski /animate.
          Silence was not adoption; that version was the explicit order.
        </>
      ),
    },
    {
      id: 'takt',
      name: 'Takt',
      adoptedIn: c.takt.adopted_in,
      rules: c.takt.rules,
      note: (
        <>
          Lab Two portable rules are contract material: concentric radii, press scale (0.96 for cells, 0.985 for
          cards), image outlines, hit area floor, stagger rhythm, no transition:all, and spare will-change. Rules
          compiled from external design intelligence (Amicro, Krehel /better-ui, /better-accessibility for hit area
          floors) and verified on live CSS. Silence was not adoption; this version is the explicit order.
        </>
      ),
    },
    {
      id: 'cadence',
      name: 'Cadence',
      adoptedIn: c.cadence.adopted_in,
      rules: c.cadence.rules,
      note: (
        <>
          Lab Three portable rules are contract material: font smoothing on root, rem-based scale, line-height by role,
          tracking by size, measure cap, text-wrap balance and pretty, tabular numbers, ::selection with --signal,
          user-select on UI chrome, and 16px input floor. Rules compiled from external typography intelligence (Krehel
          /better-typography, /better-layout for reading order and measure) and verified on live CSS. Three open
          tensions were documented at adoption: font-synthesis and underline-from-font have since closed, and logical
          properties stays open. Silence was not adoption; this version is the explicit order.
        </>
      ),
    },
    {
      id: 'acoustics',
      name: 'Acoustics',
      adoptedIn: c.acoustic.adopted_in,
      rules: c.acoustic.mapping_rules,
      note: (
        <>
          Lab Four portable rules are contract material: ten named cue tokens (--cue:brand through --cue:contact), one
          primary cue family per role, opt-in sound with localStorage preference, fine-pointer hover discipline, no
          focus sounds, no ambient audio, silent fallback when Web Audio is blocked, and reduced-motion as an
          acoustic-reduction proxy. Engine: {c.acoustic.engine}. Silence was not adoption; this version is the explicit
          order.
        </>
      ),
    },
    {
      id: 'copywriting',
      name: 'Copywriting',
      adoptedIn: c.copywriting.adopted_in,
      rules: c.copywriting.principles,
      note: (
        <>
          UX copy principles from NN/g, Polaris, IBM Carbon, Microsoft Fluent, Apple HIG, and Atlassian. Gap source:{' '}
          <a className="wb-link" href="https://detail.design">
            detail.design
          </a>{' '}
          Copywriting discipline. 16 principles across button text, error messages, empty states, link text, general
          microcopy, and voice &amp; tone. 4 codifiable principles are verification checks (v38 to v41); 12 are
          governance. Verb-first buttons, descriptive links, and one capitalization policy cross-referenced against
          Krehel /better-writing. Empty states, placeholder-as-example, and toggle ON-state labeling from Krehel
          /better-writing. Tooling: Vale, textlint, alex.
        </>
      ),
    },
  ];

  return (
    <>
      <JsonLd
        data={creativeWorkJsonLd({
          name: `${c.name} contract`,
          description:
            `A reference format for AI-readable design contracts: tokens, motion, components, ${ENGINE_CHECK_COUNT} verification checks, acoustic cues, takt, copywriting, and adopted Poise + Takt + Cadence + Acoustics rules. Richer than DESIGN.md.`,
          url: c.public_url,
          version: c.version,
          related: [c.machine_url, 'https://www.designesy.org/open', 'https://www.designesy.org/score'],
        })}
      />
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page ds-page" data-pagefind-meta="priority:high">
        <section className="wb-hero">
          <h1 className="wb-h1">Design system contract</h1>
          <p className="wb-lede">A reference format for AI-readable design contracts, version {c.version}.</p>
          <p className="wb-note">
            The DESIGN.md format is the input layer: tokens and prose an agent reads to generate UI. This contract is
            input <em>plus</em> verification: {ENGINE_CHECK_COUNT} checks ({ENGINE_SCORED_CHECK_COUNT} automated) that
            test whether the generated output passes. Acoustic cues, takt interface-feel, copywriting principles,
            anti-generic tells, and provenance tracking have no DESIGN.md equivalent.
          </p>
          <p className="wb-note">
            Version {c.version} · {c.status} · updated {c.updated}
          </p>
          <div className="wb-actions">
            <Link className="wb-btn wb-btn--primary" href="/export/dtcg" data-cuelume-press>
              Open DTCG tokens export
            </Link>
            <Link className="wb-btn wb-btn--secondary" href="/contracts#design-system-contract" data-cuelume-press>
              Full contract
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ds-what-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="ds-what-h">
                What this contract is
              </h2>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-prose">
                A Designesy contract answers exact value, role, application, behavior, avoidance, and verification. It
                is public artifact discipline. It is not legal advice or a client service agreement.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" id="timing" aria-labelledby="ds-timing-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ds-timing-h">
              Timing
            </h2>
            <p className="wb-note">
              The five durations on one scale, at true speed. Pick a curve, then play the marks or drag the time. The
              line marks {MOTION_BOUND_MS}ms, the bound for interface motion; the longer steps are for the panels and
              entrances their roles name.
            </p>
          </div>
          <TimingLadder rungs={RUNGS} eases={EASES} bound={MOTION_BOUND_MS} />
        </section>

        <section className="wb-section" id="colour-roles" aria-labelledby="ds-colour-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ds-colour-h">
              Colour roles
            </h2>
            <p className="wb-note">
              Each text role on each plane of the dark canvas, from the well up the tonal ladder, with the contrast the
              contract&apos;s values give. Press a cell to draw that pair and measure it in your browser. Status and
              grade colours are on{' '}
              <Link className="wb-link" href="/contracts#design-system-contract">
                the full contract
              </Link>
              ; brand pairs are measured on{' '}
              <Link className="wb-link" href="/brand">
                /brand
              </Link>
              .
            </p>
          </div>
          <ColourRoles matrix={MATRIX} action={ACTION_PAIR} floor={CONTRAST_FLOOR} />
        </section>

        <section className="wb-section" aria-labelledby="ds-beyond-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ds-beyond-h">
              Beyond DESIGN.md: the verification layer
            </h2>
            <p className="wb-note">
              The DESIGN.md format (alpha, Apache-2.0) is a strong input format: YAML tokens + markdown prose that an
              agent reads to generate UI. Designesy extends that model with layers DESIGN.md does not carry. They are
              complementary: DESIGN.md is the brief; this contract is the brief and the proof.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Designesy contract and DESIGN.md">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col">Layer</th>
                  <th scope="col">DESIGN.md</th>
                  <th scope="col">This contract</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.layer}>
                    <th scope="row">{row.layer}</th>
                    <td>{row.designMd}</td>
                    <td>{row.ours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="wb-note">
            The gap DESIGN.md leaves open is the same gap every AI coding agent leaves open:{' '}
            <strong>generation is not verification</strong>. An agent can read a token file and still ship hardcoded
            hex, broken contrast, or the AI-default look. The {ENGINE_CHECK_COUNT}-check engine closes that gap.
            Developers report that 42% of the code they commit is now AI-generated or assisted (Sonar, State of Code
            Developer Survey, January 2026), so the score is the compliance layer: it checks the shipped design against
            the rules the agent was given.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="ds-contents-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ds-contents-h">
              Contents
            </h2>
            <p className="wb-note">The contract&apos;s ten parts. Each opens its full table in the published contract.</p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Contract contents">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col">Part</th>
                  <th scope="col">What it holds</th>
                </tr>
              </thead>
              <tbody>
                {SECTIONS.map((s) => (
                  <tr key={s.title}>
                    <th scope="row">
                      <Link className="wb-link" href={s.href}>
                        {s.title}
                      </Link>
                    </th>
                    <td>{s.meta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ds-surfaces-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ds-surfaces-h">
              Surfaces
            </h2>
            <p className="wb-note">Where the contract is published, where its rules came from, and where it is checked.</p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Contract surfaces">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col">Surface</th>
                  <th scope="col">What it is</th>
                </tr>
              </thead>
              <tbody>
                {SURFACES.map((s) => (
                  <tr key={s.href}>
                    <th scope="row">
                      <RouteLink className="wb-link" href={s.href}>
                        {s.title}
                      </RouteLink>
                    </th>
                    <td>{s.meta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ds-labs-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ds-labs-h">
              Adopted lab rules
            </h2>
            <p className="wb-note">
              Five rule sets the contract took in from its labs, each with the version it arrived in. Open one to read
              its adoption note and its rules.
            </p>
          </div>
          <div>
            {LABS.map((lab) => (
              <details className="wb-details" key={lab.id} id={lab.id}>
                <summary className="wb-summary">
                  {lab.name}, adopted in v{lab.adoptedIn} ({lab.rules.length} rules)
                </summary>
                <div className="wb-details-body">
                  <p className="wb-prose">{lab.note}</p>
                  <ul className="wb-prose ds-rules">
                    {lab.rules.map((rule) => (
                      <li key={rule}>{rule}</li>
                    ))}
                  </ul>
                </div>
              </details>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-label="Machine export">
          <div className="wb-closing">
            <p className="wb-note">
              Design system contract v{c.version}: a reference format for AI-readable design contracts. Input plus
              verification: {ENGINE_CHECK_COUNT} checks ({ENGINE_SCORED_CHECK_COUNT} automated) on top of tokens and
              prose. Live styles remain authoritative when they and this contract disagree. Human and machine surfaces
              stay synchronized at{' '}
              <a className="wb-link" href="/contracts/design-system.json">
                /contracts/design-system.json
              </a>
              .
            </p>
            <AgentActions mdPath="/contracts/design-system.md" label="the design system contract" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
