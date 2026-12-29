import type { Metadata } from 'next';
import Link from 'next/link';
import './cadence.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { CheckGrid } from '../../lib/check-grid';
import { checkItemsFromStrings } from '../../lib/check-items';
import { ToggleRow } from '../../lib/toggle-row';
import { CopyPrompt } from '../../lib/copy-prompt';
import { DemoCell, DemoGrid } from '../../lib/demo-cell';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { CONTRACT_VERSION, designSystemContract } from '../../lib/design-system-contract';
import { designReviewKit } from '../../lib/kits/design-review';
import { labs } from '../../lib/labs';
import { AdoptedTally } from '../adopted-tally';
import { parseClamp, type LadderRow } from './ladder-data';
import { MeasureRig, TypeLadder } from './type-ladder';

export const metadata: Metadata = pageMeta({
  title: 'Cadence',
  description:
    'Lab Three covers text rhythm: font declaration, scale, leading, tracking, measure, wrapping, numbers, and selection. Rules compiled from external typography intelligence.',
  path: '/labs/cadence',
  ogTitle: 'Cadence · Lab Three · Designesy',
  ogDescription:
    'The rhythm of text on a page. Font declaration, scale, leading, tracking, measure, wrapping, tabular numbers, and selection styling: portable rules with exact values.',
  twitterDescription:
    'Text rhythm as portable rules: scale, leading, tracking, measure, wrapping, numbers. designesy.org/labs/cadence',
});

/**
 * Lab anatomy coverage — confirms every required lab section is present.
 */
const ANATOMY_DONE = [
  'Live artifact: this page is the demo',
  'Thesis: what cadence means here',
  'Principle: five rules with exact values',
  'Portable contract: rules agents can cite',
  'Implementation notes: builder prompt',
  'Review checklist: what to inspect',
  'Provenance: external sources ingested',
  'Anti-patterns: what cadence is not',
  'Remix notes: how to adapt',
  'Lab anatomy coverage',
  'Verification: evidence on designesy.org',
  'Field check: reviewed with Kit One',
];

const PRINCIPLES = [
  {
    num: '01',
    title: 'Font declaration on root',
    body: 'Set font-smoothing on the root element: -webkit-font-smoothing: antialiased and -moz-osx-font-smoothing: grayscale. Set font-synthesis: none to prevent the browser from synthesizing fake weights. Name each face with a system fallback stack, and keep decorative display fonts out of public UI.',
  },
  {
    num: '02',
    title: 'Scale, measure, and leading',
    body: 'Every size is a rem multiple of the 16px root; text never uses px. Line-height by role: 1.05 to 1.1 for headings, 1.5 to 1.6 for body, 1 for display. Cap the measure: 520 to 580px for body text, 1080px for the layout shell. Text wider than 75 characters loses the reader.',
  },
  {
    num: '03',
    title: 'Tracking by size',
    body: 'Letter-spacing is negative for large text (-0.02em to -0.04em) and positive for small caps and labels (0.03em to 0.18em). Body text at 16px gets zero tracking. The pattern is mechanical: bigger type tightens, smaller type loosens.',
  },
  {
    num: '04',
    title: 'Wrap, numbers, and selection',
    body: 'text-wrap: balance on headings, text-wrap: pretty on body. The browser handles line breaking without JavaScript. Tabular numbers (font-variant-numeric: tabular-nums) for all data, stats, and numerical tables. Style ::selection with a token color, never default browser blue.',
  },
  {
    num: '05',
    title: 'Direction and underlines',
    body: 'Use logical properties (margin-inline, padding-inline, inset-inline) instead of physical ones so the layout is direction-ready. Set text-underline-position: from-font and text-decoration-skip-ink: auto so underlines align to font metrics and skip descenders. Inputs never below 16px on mobile to avoid iOS auto-zoom.',
  },
];

const CONTRACT_RULES = [
  { title: 'Font smoothing on root', meta: 'antialiased + grayscale on :root, with no subpixel rendering noise' },
  { title: 'Rem-based scale', meta: 'Every text size is a rem multiple of the 16px root, never px' },
  { title: 'Line-height by role', meta: 'Headings 1.05 to 1.1, body 1.5 to 1.6, display 1; never a single global line-height' },
  { title: 'Tracking by size', meta: 'Negative for headings (-0.02 to -0.04em), positive for labels (0.03 to 0.18em), zero for body' },
  { title: 'Cap the measure', meta: 'Body text 520 to 580px max, layout shell 1080px. Text wider than 75ch loses readers' },
  { title: 'Wrap deliberately', meta: 'text-wrap: balance on headings, text-wrap: pretty on body' },
  { title: 'Tabular numbers', meta: 'font-variant-numeric: tabular-nums for data, stats, and numerical tables' },
  { title: 'Selection and user-select', meta: '::selection styled with a token color, user-select: none on UI chrome' },
  { title: '16px input floor', meta: 'Inputs never below 16px on mobile, which avoids iOS auto-zoom' },
  { title: 'Three faces, no decorative display fonts', meta: 'Fraunces for headlines, Schibsted Grotesk for interface and reading, Atkinson Hyperlegible Mono for data (amended from the v0.1.3 system-stack rule; the mono face changed in v0.4.5)' },
];

const REVIEW_CHECKS = [
  'Font-smoothing is set on :root (antialiased + grayscale)',
  'Every text size uses rem; no px font sizes',
  'Line-height differs by role: headings ~1.08, body ~1.55, display 1',
  'Letter-spacing is negative on headings, positive on labels, zero on body',
  'Body text is capped at 520 to 580px or 75ch maximum',
  'text-wrap: balance on headings, text-wrap: pretty on body',
  'Tabular numbers on every numerical table, stat, or data column',
  '::selection is styled with a token color instead of browser default blue',
  'user-select: none on UI chrome (buttons, labels, meta), while text stays selectable',
  'Inputs are at least 16px on mobile to prevent iOS auto-zoom',
];

const PROVENANCE = [
  'Jakub Krehel (@jakubkrehel): /better-typography skill, 18 typography principles, MIT',
  'Font smoothing on root · Krehel /better-typography principle 15',
  'Line-height by role · Krehel /better-typography principle 5',
  'Letter-spacing by size · Krehel /better-typography principle 6',
  'Cap the measure · Krehel /better-typography principle 7',
  'text-wrap: balance + pretty · Krehel /better-typography principle 8',
  'Tabular numbers · Krehel /better-typography principle 9',
  '::selection styling · Krehel /better-typography principle 17',
  'user-select: none on UI · Krehel /better-typography principle 18',
  'Cross-referenced against Designesy design system contract v0.1.2; adopted into v0.1.3',
];

const ANTI = [
  'Pixel-based font sizes, which break user zoom and accessibility',
  'Single global line-height for all text',
  'Positive letter-spacing on headings or negative on labels',
  'Full-width body text with no max-width cap',
  'Default browser ::selection blue',
  'Proportional numbers in data tables and stats',
  'Inputs below 16px on mobile (triggers iOS auto-zoom)',
  'Invented decorative display fonts for public UI',
  'font-synthesis left at default (browser synthesizes fake weights)',
  'Physical properties (margin-left, padding-right) instead of logical ones',
];

/**
 * The field check's facts for the card's side pane, read from /review/cadence
 * (its Holds and Tensions lists and its Date line). Dimensions and the kit
 * version come from the kit record, so they cannot drift from the kit.
 */
const FIELD_CHECK = { holds: 7, openTensions: 2, reviewed: '2026-07-13' };

/* Build-time ladder rows sourced from designSystemContract.typography against
   the Lookdev Major Third scale (6 fixed steps + 2 primary fluid display roles).
   Fails the build if any fluid clamp drifts from its contract narrow/wide bounds. */
const TYPE = designSystemContract.typography;
const SCALE_SPEC = [
  { key: 'label', role: 'Label and machine strings', face: 'Atkinson Hyperlegible Mono', faceVar: '--mono', weight: 400, leading: '--leading-prose', leadingValue: 1.5, tracking: '0' },
  { key: 'body', role: 'Body reading and UI', face: 'Schibsted Grotesk', faceVar: '--sans', weight: 400, leading: '--leading-body', leadingValue: 1.55, tracking: '0' },
  { key: 'lead', role: 'Lead and card claims', face: 'Schibsted Grotesk', faceVar: '--sans', weight: 600, leading: '--leading-prose', leadingValue: 1.5, tracking: '-0.01em' },
  { key: 'h3', role: 'Sub-section heading', face: 'Schibsted Grotesk', faceVar: '--sans', weight: 600, leading: '--leading-compact', leadingValue: 1.3, tracking: '-0.01em' },
  { key: 'h2', role: 'Section heading', face: 'Fraunces', faceVar: '--display', weight: 700, leading: '--leading-heading', leadingValue: 1.08, tracking: '-0.02em' },
  { key: 'h1', role: 'In-content display floor', face: 'Fraunces', faceVar: '--display', weight: 700, leading: '--leading-heading', leadingValue: 1.08, tracking: '-0.02em' },
] as const;

const FIXED_ROWS: LadderRow[] = SCALE_SPEC.map((spec, i) => {
  const step = TYPE.scale[spec.key];
  const rem = parseFloat(step.value);
  const below = i > 0 ? parseFloat(TYPE.scale[SCALE_SPEC[i - 1].key].value) : null;
  return {
    id: `scale-${spec.key}`,
    token: step.token,
    role: spec.role,
    face: spec.face,
    faceVar: spec.faceVar,
    weight: spec.weight,
    leading: spec.leading,
    leadingValue: spec.leadingValue,
    tracking: spec.tracking,
    rem,
    ratio: below ? (rem / below).toFixed(2) : null,
    clampValue: null,
    min: rem,
    remTerm: rem,
    vwTerm: 0,
    max: rem,
  };
});

const FLUID_SPEC = [
  { key: 'home_section', role: 'Fluid section heading', face: 'Fraunces', faceVar: '--display', weight: 700, leading: '--leading-heading', leadingValue: 1.08, tracking: '-0.02em' },
  { key: 'title', role: 'Fluid page display title', face: 'Fraunces', faceVar: '--display', weight: 700, leading: '--leading-title', leadingValue: 1.02, tracking: '-0.025em' },
] as const;

const FLUID_ROWS: LadderRow[] = FLUID_SPEC.map((spec) => {
  const role = TYPE.fluid[spec.key];
  const terms = role && parseClamp(role.value);
  if (
    !terms ||
    Math.abs(terms.min * 16 - parseFloat(role.narrow)) > 0.05 ||
    Math.abs(terms.max * 16 - parseFloat(role.wide)) > 0.05
  ) {
    throw new Error(`/labs/cadence: the type ladder cannot read fluid role "${spec.key}" from the contract.`);
  }
  return {
    id: `fluid-${spec.key}`,
    token: role.token,
    role: spec.role,
    face: spec.face,
    faceVar: spec.faceVar,
    weight: spec.weight,
    leading: spec.leading,
    leadingValue: spec.leadingValue,
    tracking: spec.tracking,
    rem: null,
    ratio: null,
    clampValue: role.value,
    ...terms,
  };
});

const LADDER_ROWS: LadderRow[] = [...FIXED_ROWS, ...FLUID_ROWS];

const RIG_TEXT =
  'Cadence is the rhythm of text on a page: the accumulated result of font choice, scale, leading, tracking, measure, and wrapping working together. Legibility is the floor. Cadence is the sense that text was composed, that someone chose every size, spacing, and line break with intent. Cadence is what separates a page that reads from one that merely contains words.';

/** A field-check outcome as a state: a clean pass, a pass with notes (warn),
 *  or anything else (fail). */
function verdictState(outcome: string): 'pass' | 'warn' | 'fail' {
  if (outcome === 'pass') return 'pass';
  return outcome.startsWith('pass') ? 'warn' : 'fail';
}

/**
 * Related surfaces. Each row's datum (a version) and its route stand in the
 * side pane behind the 7-line; the face keeps the title and one line.
 */
const RELATED = [
  {
    href: '/labs/poise',
    title: 'Lab One · Poise',
    meta: 'Restrained interaction: motion, sound, reduced motion',
    datum: `contract v${labs.poise.adopted_in_contract}`,
  },
  {
    href: '/labs/takt',
    title: 'Lab Two · Takt',
    meta: 'Interface feel: radii, press scale, hit areas, stagger',
    datum: `contract v${labs.takt.adopted_in_contract}`,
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
    href: '/labs/acoustics',
    title: 'Lab Four · Acoustics',
    meta: 'Interaction sound: nineteen cues, nineteen roles, Cuelume v0.2.2',
    datum: `contract v${labs.acoustics.adopted_in_contract}`,
  },
];

const BUILDER_PROMPT = `You are working with Designesy Lab Three: Cadence.

Authority: designesy.org is the canonical public source for Designesy open design intelligence. Cadence is Lab Three: text rhythm as portable rules with exact values.

Permission: read-only by default. Inspect, review, and report. Do not edit files, deploy changes, or claim write authority the operator did not grant.

Goal: Review the target interface for cadence (the rhythm and readability of text on the page). Check every rule below and report which pass, which fail, and which are not applicable.

Rules (each with an exact value):
  1. Font smoothing: antialiased + grayscale on :root
  2. Rem-based scale: every text size is a rem multiple of 16px root
  3. Line-height by role: headings 1.05 to 1.1, body 1.5 to 1.6, display 1
  4. Tracking by size: negative headings, positive labels, zero body
  5. Cap the measure: body 520 to 580px, shell 1080px, never >75ch
  6. Wrap deliberately: balance on headings, pretty on body
  7. Tabular numbers: tabular-nums on all data, stats, and tables
  8. Selection: ::selection styled with a token color
  9. user-select: none on UI chrome, text stays selectable
  10. 16px input floor on mobile

Open tensions (not yet fully verified on designesy.org):
  - Block-axis logical properties partly migrated (padding-block, margin-block)
  - border-inline-start used once; decorative borders still physical
  - inset-inline used in places; most absolute positioning still left/right
  - Measure wider than rule 5: notes cap at 660px, page shell at 1180px to 1560px

Resolved tensions (v0.1.3 CSS fixes applied):
  - font-synthesis: none now set on body
  - text-underline-position: from-font now set on body
  - text-decoration-skip-ink: auto now set on body
  - Inline-axis logical properties (margin-inline, padding-inline) applied

Output format:
  For each rule, provide a Before/After table:
  | Rule | Current | Fix (if needed) |
  Group by rule heading. Omit rules that have no findings.
  Express all fixes in the target project's styling system.

Provenance: rules compiled from external design intelligence (Jakub Krehel /better-typography, MIT), cross-referenced against contract v0.1.2, and adopted into design system contract v0.1.3.

Primary lab page: https://www.designesy.org/labs/cadence
Design system contract: https://www.designesy.org/contracts/design-system
Design Review kit: https://www.designesy.org/kits/design-review`;

export default function CadenceLabPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="surface-page cadence-page">
        <section className="surface-header fade-up">
          <p className="surface-eyebrow">
            <Link href="/labs" data-cuelume-press="tick">
              Labs
            </Link>
            {' · Lab Three'}
          </p>
          <h1 className="surface-title">Cadence</h1>
          <p className="surface-lede">
            Text rhythm: the flow of words across a surface. Font
            declaration, scale, leading, tracking, measure, wrapping,
            numbers, and selection.
          </p>
          <p className="surface-note">
            Lab Three studies the typographic decisions that make text feel
            composed rather than placed. Rules are compiled from external
            typography intelligence and cross-referenced against the Designesy
            contract. The Verification section below lists the rules checked
            on designesy.org and marks the ones the site does not meet. You
            are reading the live artifact right now.
          </p>
          <div className="lab-meta fade-up fade-up-delay-1">
            <span className="status-badge">Live</span>
            <span className="lab-meta-item">
              Status · v0.1
            </span>
            <span className="lab-meta-item">
              Contract · {CONTRACT_VERSION}
            </span>
            <span className="lab-meta-item">
              Field check · {labs.cadence.field_check.outcome}
            </span>
          </div>
          <AgentActions mdPath="/labs/cadence.md" label="the Cadence lab" />
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Live artifact</h2>
          <div className="definition">
            <p className="definition-label">This page is the demo</p>
            <p>
              Every line you are reading demonstrates cadence. Three
              self-hosted faces carry it: Fraunces for headlines, Schibsted
              Grotesk for interface and reading, Atkinson Hyperlegible Mono
              for data. Font smoothing is set on body. The scale is rem-based,
              with body text at 16px. Leading comes from tokens: 1.55 on body
              text, 1.5 in this paragraph, 1.08 on section headings and 1.02
              on the page title. Tracking is set in em: -0.025em on the page
              title, -0.02em on section headings and 0.18em on the eyebrow
              above the title. Headings use text-wrap: balance and paragraphs
              use text-wrap: pretty. Principle numbers, check indexes and the
              status strip use tabular-nums, and ::selection is styled with
              --signal. Select any text on this page to see it.
            </p>
          </div>

          <DemoGrid>
            <div className="cad-bench">
              <TypeLadder rows={LADDER_ROWS} />
              <MeasureRig text={RIG_TEXT} />
            </div>

            <DemoCell label="Tracking by size" note="Negative headings · zero body · positive labels">
              <div className="demo-tracking">
                <div className="demo-tracking-row">
                  <span>-0.02em</span>
                  <span className="demo-tracking-heading">Heading</span>
                </div>
                <div className="demo-tracking-row">
                  <span>0</span>
                  <span className="demo-tracking-body">Body text at rest</span>
                </div>
                <div className="demo-tracking-row">
                  <span>+0.12em</span>
                  <span className="demo-tracking-label">Label</span>
                </div>
              </div>
            </DemoCell>

            <DemoCell label="Line-height by role" note="Headings 1.05 to 1.1 · body 1.5 to 1.6">
              <div className="demo-leading">
                <div className="demo-leading-block">
                  <span className="demo-leading-tag">1.08 · heading</span>
                  <p className="demo-heading-lh">The rhythm of text composed with intent</p>
                </div>
                <div className="demo-leading-block">
                  <span className="demo-leading-tag">1.55 · body</span>
                  <p className="demo-body-lh">Cadence is what separates a page that reads from one that merely contains words. Every line-height is chosen by role.</p>
                </div>
              </div>
            </DemoCell>

            <DemoCell label="Tabular numbers" note="font-variant-numeric: tabular-nums">
              <div className="demo-numbers">
                <div className="demo-num-table demo-num-tabular">
                  <span className="demo-num-table-title">Tabular</span>
                  <div className="demo-num-row"><span className="label">Jan</span><span>1,240</span></div>
                  <div className="demo-num-row"><span className="label">Feb</span><span>83</span></div>
                  <div className="demo-num-row"><span className="label">Mar</span><span>10,902</span></div>
                </div>
                <div className="demo-num-table demo-num-proportional">
                  <span className="demo-num-table-title">Proportional</span>
                  <div className="demo-num-row"><span className="label">Jan</span><span>1,240</span></div>
                  <div className="demo-num-row"><span className="label">Feb</span><span>83</span></div>
                  <div className="demo-num-row"><span className="label">Mar</span><span>10,902</span></div>
                </div>
              </div>
            </DemoCell>

            <DemoCell label="Selection" note="::selection styled with --signal">
              <p className="demo-select-hint">Select the text below</p>
              <p className="demo-select">
                Designesy turns design knowledge into living systems.
              </p>
            </DemoCell>
          </DemoGrid>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Thesis</h2>
          <div className="definition">
            <p className="definition-label">What cadence means here</p>
            <p>{RIG_TEXT}</p>
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Principle</h2>
          <div className="principle-list">
            {PRINCIPLES.map((p) => (
              <div className="principle" key={p.num}>
                <span className="principle-num">{p.num}</span>
                <div className="principle-body">
                  <h3>{p.title}</h3>
                  <p>{p.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Portable contract</h2>
          <AdoptedTally
            total={CONTRACT_RULES.length}
            lede={
              <>
                Rules agents can cite when proposing or reviewing typographic
                changes. Each rule has an exact value. Check a rule off as your
                surface adopts it.
              </>
            }
          >
            <div className="row-stack" role="list">
              {CONTRACT_RULES.map((rule, i) => (
                <ToggleRow key={rule.title} index={String(i + 1).padStart(2, '0')}>
                  <span className="row-body">
                    <span className="row-title">{rule.title}</span>
                    <span className="row-meta">{rule.meta}</span>
                  </span>
                </ToggleRow>
              ))}
            </div>
          </AdoptedTally>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Implementation notes</h2>
          <CopyPrompt>{BUILDER_PROMPT}</CopyPrompt>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Review checklist</h2>
          <CheckGrid items={checkItemsFromStrings(REVIEW_CHECKS)} />
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Provenance</h2>
          <CheckGrid items={checkItemsFromStrings(PROVENANCE)} />
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Anti-patterns</h2>
          <CheckGrid
            items={checkItemsFromStrings(ANTI, { avoid: true })}
          />
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Remix notes</h2>
          <p className="surface-note">
            These rules are system-agnostic: express them in Tailwind, plain
            CSS, CSS-in-JS, or any other styling system. The values are exact;
            the syntax is yours to adapt. When a rule conflicts with an existing
            design system, name the tension explicitly rather than silently
            overriding it. If your project self-hosts web fonts, add
            font-display: swap and preload the woff2; the system stack then serves as the
            fallback.
          </p>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Lab anatomy coverage</h2>
          <CheckGrid dense items={checkItemsFromStrings(ANATOMY_DONE)} />
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Verification</h2>
          <CheckGrid
            items={[
              { title: 'Font smoothing: antialiased + grayscale, set on body', meta: 'The rule names the root element. The site sets both properties on body, one level down.', status: 'pass with notes' },
              { title: 'Rem-based scale: all sizes in rem, root at 16px', status: 'pass' },
              { title: 'Line-height: section headings 1.08, body 1.55, page title 1.02', meta: 'The rule asks 1.05 to 1.1 for headings and 1 for display. The page title sits between the two.', status: 'pass with notes' },
              { title: 'Letter-spacing: negative headings (-0.02 to -0.04em), positive labels (0.03 to 0.18em), zero for body', meta: 'Body text is at zero. Counted by value, eight of the 204 letter-spacing values in the site stylesheets sit outside those ranges: input fields and action buttons on the home and tool pages (-0.005em), the home page step titles (-0.015em) and sample logo (-0.01em), the contract readout labels where the readout is narrow (0.02em), and three that never apply. Eleven subheads on the contracts page carry -0.005em inline. The Studio and Back pill labels sit at zero to match each other. Ten heading styles sit at zero, nine of them at 16px or smaller.', status: 'pass with notes' },
              { title: 'Measure: notes cap at 66ch (660px), page shell at 1180px to 1560px', meta: 'The rule asks 520 to 580px for body text and a 1080px shell. A full line of a note is 660px wide and holds about 90 characters. Principle text has no cap of its own and reaches 100 characters on a 2560px screen. The shell grows with the screen.', status: 'fail' },
              { title: 'text-wrap: balance + pretty, both present', status: 'pass' },
              { title: 'tabular-nums: set per component (principle numbers, check indexes, status strips)', status: 'pass' },
              { title: '::selection styled with var(--signal) instead of the browser default', status: 'pass' },
              { title: 'user-select: none, present on UI chrome', status: 'pass' },
              { title: 'font-synthesis: none, set on body', status: 'pass' },
              { title: 'text-underline-position: from-font, set on body', status: 'pass' },
              { title: 'text-decoration-skip-ink: auto, set on body', status: 'pass' },
              { title: 'Logical inline properties: margin-inline and padding-inline applied', status: 'pass' },
              { title: 'Block-axis logical properties: partly migrated (open tension)', status: 'fail' },
              { title: 'border-inline-start used once; border-left accents remain (open tension)', status: 'fail' },
              {
                title: 'Field check with Kit One · Design Review',
                meta: `Reviewed ${FIELD_CHECK.reviewed}. The rows above are newer, and some differ from it.`,
                status: labs.cadence.field_check.outcome,
                href: '/review/cadence',
              },
            ]}
          />
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Field check</h2>
          <Link
            className="lab-card is-split"
            href="/review/cadence"
            data-cuelume-press
          >
            <div className="lab-card-panes">
              <div className="lab-card-face">
                <div className="lab-card-top">
                  <span className="row-side-chip" data-state={verdictState(labs.cadence.field_check.outcome)}>
                    {labs.cadence.field_check.outcome}
                  </span>
                </div>
                <h3 className="lab-card-title">Field check · Cadence</h3>
                <p className="lab-card-lede">
                  Lab Three reviewed with Use Kit One · Design Review
                </p>
                <p className="lab-card-desc">
                  Eight-dimension inspection of typography rules on
                  designesy.org. Evidence for contract adoption.
                </p>
                <span className="lab-card-arrow">
                  Open field check <span aria-hidden="true">→</span>
                </span>
              </div>
              <dl className="lab-card-side">
                <div>
                  <dt>Dimensions</dt>
                  <dd>{designReviewKit.dimensions.length}</dd>
                </div>
                <div>
                  <dt>Holds</dt>
                  <dd>{FIELD_CHECK.holds}</dd>
                </div>
                <div>
                  <dt>Open tensions</dt>
                  <dd>{FIELD_CHECK.openTensions}</dd>
                </div>
                <div>
                  <dt>Reviewed</dt>
                  <dd>{FIELD_CHECK.reviewed}</dd>
                </div>
                <div>
                  <dt>Method</dt>
                  <dd>Kit One v{designReviewKit.version}</dd>
                </div>
              </dl>
            </div>
          </Link>
          <div className="row-stack" role="list" style={{ marginTop: '1.5rem' }}>
            {RELATED.map((row, i) => (
              <div role="listitem" key={row.href}>
                <Link
                  className="row"
                  href={row.href}
                  data-cuelume-press
                >
                  <span className="row-index">{String(i + 1).padStart(2, '0')}</span>
                  <span className="row-body">
                    <span className="row-title">{row.title}</span>
                    <span className="row-meta">{row.meta}</span>
                  </span>
                  <span className="row-side">
                    <span className="row-side-line">{row.datum}</span>
                    <span className="row-side-line">{row.href}</span>
                    <span className="row-side-arrow" aria-hidden="true" />
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </section>

        <div className="status-note">
          Lab Three · Cadence studies text rhythm as portable rules. Rules
          compiled from external typography intelligence (Jakub Krehel
          /better-typography) and adopted into design system contract v0.1.3.
          Field check lives at /review/cadence.
        </div>
      </main>

      <Footer />
    </>
  );
}