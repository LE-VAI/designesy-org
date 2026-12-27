/**
 * Designesy design system contract v0.4.10: machine + human source.
 * Values must match the live site token foundation in globals.css :root.
 * When CSS and this file disagree, the live styles win until revised.
 * v0.1.1 adopts Lab One · Poise interaction rules (adopted 2026-07-12).
 * v0.1.2 adopts Lab Two · Takt interface-feel rules (2026-07-13).
 * v0.1.3 adopts Lab Three · Cadence typography rules (2026-07-13).
 * v0.3.0 adopts duration scale + verification from external source ingests (2026-07-13).
 * v0.3.0 reconciles with on-disk core contract v0.3.0: W3C DTCG token format,
 *   spring physics, full acoustic cue enumeration, 10 non-negotiable motion
 *   standards, motion anti-patterns, entrance scale tokens (2026-07-15).
 * v0.4.0 adds the copywriting section from detail.design gap signal +
 *   NN/g, Polaris, IBM Carbon, Microsoft Fluent, Apple HIG, Atlassian
 *   research (2026-07-30). Codifiable principles become verification checks;
 *   non-codifiable principles are governance.
 * v0.4.1 is an editorial revision (2026-09-28): the contract text follows the
 *   public-copy rules; no rule, value, token or check changed.
 * v0.4.2 is the alignment pass (2026-10-04): one shell edge at every width,
 *   the 12-column grid with its 7|5 seam, the material and elevation recipes,
 *   and the accessibility tokens the WCAG 2.2 AA pass introduced. It adds
 *   public tokens and rewords the reduced-motion tiering; no check was
 *   removed and no value was silently changed.
 * v0.4.3 is the text-contrast pass (2026-10-09): every status, grade and
 *   activation hue gains a text token, --<hue>-ink, that meets 4.5:1 on every
 *   surface in both themes, and the light --muted-dim tier darkens to clear
 *   the raised and lifted planes. Hues stay for marks and tints; no check,
 *   weight or verdict changed.
 * v0.4.4 is the identity v1 colour system (2026-10-11).
 * v0.4.5 is the type pass (2026-10-12): Atkinson Hyperlegible Mono replaces
 *   Geist Mono as the mono face, and the six type-scale
 *   tokens (--text-label to --text-h1, a Major Third on a 16px root) join
 *   :root and this contract. No check, weight or verdict changed.
 * v0.4.6 adds verification check v46 (2026-10-13, engine 1.4.0): type sizes
 *   come from the scale the :root type tokens declare. Fluid clamp() type is
 *   accepted as written; static sizes between steps and sizes under the
 *   smallest token WARN. No weight or existing verdict changed.
 * v0.4.7 declares what the site ships (2026-10-15): eleven color-mix() tints,
 *   the xs and full radii, every fluid type size as a named clamp() and every
 *   line height as a named leading join :root and this contract, and the
 *   rules read them; --live, which nothing declared or read, is retired.
 *   Some rules move: the copied button's edge onto --signal-rim, and five
 *   3px corners onto --radius-sm. No check, weight or verdict changed.
 * v0.4.8 updates light surfaces to studio mineral (#F7F7F5, #F2F2EE, #ECECE8)
 *   and sets --muted-dim to #848790 dark / #62626C light (2026-12-05).
 * v0.4.9 restores the Obsidian dark ground ladder (--paper #010102,
 *   --surface #0a0a0c, --surface-raised #121216, --surface-lifted #16161b)
 *   while retaining --muted-dim #848790 dark and the light studio mineral
 *   surfaces (2026-12-14). No check, weight or verdict changed.
 * v0.4.10 recolours status and grades to identity v1 (2026-12-16): pass is
 *   Azure with grade A, a warning is an Activated Orange ring, fail is grade
 *   F's red, and C is mid grey; no status or grade is yellow, lime or green.
 *   Four tokens no rendered element used are retired. No check, weight or
 *   verdict changed.
 * v0.4.11 is the floor and mask token pass (2026-12-24): --floor-bounce,
 *   --floor-navy, --mask-opaque and --mask-mid join :root and this contract,
 *   and the floor gradients and topbar mask read them. Rendered output is
 *   unchanged; no check, weight or verdict changed.
 */

import {
  CATEGORY_WEIGHTS,
  CHECKS,
  ENGINE_CHECK_COUNT,
  ENGINE_MANUAL_CHECK_COUNT,
  ENGINE_SCORED_CHECK_COUNT,
  ENGINE_VERSION,
} from './check-definitions';

export const designSystemContract = {
  id: 'designesy.design-system',
  version: '0.4.12',
  status: 'public',
  name: 'Designesy design system',
  public_url: 'https://www.designesy.org/contracts/design-system',
  full_contract_url: 'https://www.designesy.org/contracts#design-system-contract',
  machine_url: 'https://www.designesy.org/contracts/design-system.json',
  updated: '2026-12-27',
  schema_hints: {
    colors: 'primitive + semantic color roles',
    typography: 'type rules and stacks',
    rounded: 'radius tokens',
    spacing: 'layout spacing and breakpoints',
    components: 'behavior and states',
    interaction: 'Poise-adopted contact rules',
    takt: 'Takt-adopted interface-feel rules',
    cadence: 'Cadence-adopted typography rules',
    duration: 'duration scale cross-referenced against transitions.dev',
    motion_standards: 'Ten non-negotiable motion standards (§16)',
    springs: 'Spring physics tokens via custom $type: spring',
    acoustic: 'Acoustic cue tokens via custom $type: sound (net-new vs W3C DTCG)',
    copywriting: 'UX copywriting principles from NN/g, Polaris, Carbon, Fluent, HIG, Krehel /better-writing (v0.4.0)',
    verification_checks: 'every engine check by id, category, type, threshold, and weight, from the engine registry',
  },
  provenance: {
    implementation: 'designesy.org (Next.js App Router)',
    token_source: 'Live site design tokens (:root)',
    doctrine:
      'Designesy design doctrine: public surface carries operational values only',
    motion_references:
      'Short settle and easing language adapted into --ease-out, --ease-in-out, --ease-drawer. Frequency gate, press scale 0.97, and unseen-details-compound principle cross-referenced against Kowalski /emil-design-eng (Linear, ex-Vercel). Spring physics (damping 1.0, response 0.3 to 0.4) and interruptibility principles cross-referenced against Kowalski /apple-design (Apple WWDC Designing Fluid Interfaces). Anti-over-animation Gate (Frequency, Purpose, Speed, Function) cross-referenced against Kowalski /find-animation-opportunities. Animation authoring: 7-step build sequence, Never Ship table (13 auto-blocks), tool selection hierarchy, and tooltip-instant pattern cross-referenced against Kowalski /animate (the authoring complement to /review-animations).',
    interaction_audio: 'Cuelume v0.2.2; preference owned by Designesy',
    first_lab: {
      name: 'Poise',
      url: 'https://www.designesy.org/labs/poise',
      role: 'Source lab for interaction rules adopted in v0.1.1',
    },
    second_lab: {
      name: 'Takt',
      url: 'https://www.designesy.org/labs/takt',
      role: 'Source lab for interface-feel rules adopted in v0.1.2',
    },
    third_lab: {
      name: 'Cadence',
      url: 'https://www.designesy.org/labs/cadence',
      role: 'Source lab for typography rules adopted in v0.1.3',
    },
    external_ingests: [
      {
        name: 'Amicro',
        author: 'Kiyotaka (@SubhanHQ)',
        url: 'https://amicro.vercel.app',
        role: 'Micro-transitions library: informed Takt stagger and press rules',
      },
      {
        name: 'better-ui skill',
        author: 'Jakub Krehel (@jakubkrehel)',
        url: 'https://github.com/jakubkrehel/skills',
        role: '13 interface polish principles: source for concentric radii, press scale, image outlines, hit areas',
        license: 'MIT',
      },
      {
        name: 'better-typography skill',
        author: 'Jakub Krehel (@jakubkrehel)',
        url: 'https://github.com/jakubkrehel/skills',
        role: '18 typography principles: source for font smoothing, scale, leading, tracking, measure, wrapping, numbers, selection',
        license: 'MIT',
      },
      {
        name: 'agent-skills',
        author: 'Addy Osmani (@addyosmani)',
        url: 'https://github.com/addyosmani/agent-skills',
        role: 'Anti-rationalization table pattern + verification checklist methodology: informed Design Review kit rationalization section',
        license: 'MIT',
      },
      {
        name: 'Taste Skill',
        author: 'Leon (@Leonxlnx)',
        url: 'https://github.com/Leonxlnx/taste-skill',
        role: 'Pre-flight checklist methodology: gap audit against our 8-dimension review; Core Web Vitals and button contrast checks adopted',
        license: 'MIT',
      },
      {
        name: 'transitions.dev',
        author: 'Jakub Antalik (@Jakubantalik)',
        url: 'https://transitions.dev',
        role: 'Transition gallery: duration scale cross-referenced; press scale values validated (0.96/0.97 match); easing curves confirmed compatible. A gallery reference rather than a formal standard.',
      },
      {
        name: 'detail.design',
        author: 'detail.design',
        url: 'https://detail.design',
        role: 'Copywriting gap source: pattern catalog organizing UI decisions by discipline (Design, Accessibility, Copywriting, Motion, Optimization). The Copywriting discipline gap triggered the v0.4.0 contract section. Patterns are inspiration; the taxonomy structure is the value.',
      },
      {
        name: 'NN/g UI Copy Guidelines',
        author: 'Nielsen Norman Group',
        url: 'https://www.nngroup.com/articles/ui-copy/',
        role: 'Button text 2 to 4 words, verb-first, remove articles, ellipsis convention, avoid generic OK/Submit. Error message guidelines: what happened + what to do + what to expect. Source for copywriting checks v38 to v41.',
      },
      {
        name: 'Polaris Content Guidelines',
        author: 'Shopify',
        url: 'https://polaris.shopify.com/content/error-messages',
        role: 'Error messages: explain what\'s wrong + what to do, be specific, don\'t overapologize, avoid "invalid" jargon. Source for error-message copywriting principle.',
      },
      {
        name: 'IBM Carbon Writing Style',
        author: 'IBM',
        url: 'https://carbondesignsystem.com/guidelines/content/writing-style/',
        role: 'Sentence case for all UI text, second person (you/your), active voice, no please/thank you, simplest term. Source for sentence-case and voice principles.',
      },
      {
        name: 'better-colors skill',
        author: 'Jakub Krehel (@jakubkrehel)',
        url: 'https://github.com/jakubkrehel/skills',
        role: 'OKLCH palette generation, contrast checking, gamut mapping, and theming principles: cross-referenced against contract color tokens. Confirms OKLCH-first approach for wide-gamut color discipline.',
        license: 'MIT',
      },
      {
        name: 'better-accessibility skill',
        author: 'Jakub Krehel (@jakubkrehel)',
        url: 'https://github.com/jakubkrehel/skills',
        role: 'Focus management, keyboard navigation, ARIA patterns, form accessibility, screen-reader semantics, hit area floors, and motion reduction: cross-referenced against contract accessibility rules and WCAG 2.2 AA verification checks.',
        license: 'MIT',
      },
      {
        name: 'better-layout skill',
        author: 'Jakub Krehel (@jakubkrehel)',
        url: 'https://github.com/jakubkrehel/skills',
        role: 'Structure, grouping, alignment, reading order, progressive disclosure, and breakpoint discipline: cross-referenced against contract layout tokens and grid rules.',
        license: 'MIT',
      },
      {
        name: 'better-writing skill',
        author: 'Jakub Krehel (@jakubkrehel)',
        url: 'https://github.com/jakubkrehel/skills',
        role: '12 UX writing principles: verb-first buttons (source for copywriting check v38), descriptive link text (source for check v40), one capitalization policy with sentence-case default (source for check v41), errors that say how to fix next to where it broke (no blame, no oops, no exclamation marks), empty states that orient and point forward with one clear next action, placeholders as examples not labels, settings that describe the ON state, consistent flow vocabulary (Get Started → Continue → Done), plain words over clever ones, address the reader directly as you. Cross-referenced against contract copywriting checks v38-v41 and NN/g + Polaris error-message sources. Complements better-typography (which owns how text renders; better-writing owns what text says).',
        license: 'MIT',
      },
      {
        name: 'emil-design-eng skill',
        author: 'Emil Kowalski (@emilkowalski)',
        url: 'https://github.com/emilkowalski/skills',
        role: 'Animation philosophy and motion craft: frequency gate (never animate keyboard-initiated or high-frequency actions), custom Bézier over bare ease, origin-aware animations, press scale 0.97, unseen-details-compound principle. Cross-referenced against contract ten_standards and motion rules. Kowalski is on the Web team at Linear (ex-Vercel design team).',
        license: 'MIT',
      },
      {
        name: 'review-animations skill',
        author: 'Emil Kowalski (@emilkowalski)',
        url: 'https://github.com/emilkowalski/skills',
        role: 'Strict animation review rules: correct curve selection, duration bounds, property restriction (transform/opacity/filter only), interruptibility, and reduced-motion mandatory handling. Cross-referenced against contract motion verification and anti-patterns. Complements Krehel /better-ui for the motion-specific dimension.',
        license: 'MIT',
      },
      {
        name: 'apple-design skill',
        author: 'Emil Kowalski (@emilkowalski)',
        url: 'https://github.com/emilkowalski/skills',
        role: 'Apple WWDC design principles distilled for web: spring physics (damping 1.0 critically damped, response 0.3 to 0.4), interruptibility, velocity handoff, momentum projection, rubber-banding, translucent materials, multimodal feedback (causality + harmony + utility), and reduced-motion as gentler feedback not a kill switch. Spring values cross-referenced against contract springs (default damping 1.0, response 0.4). Source: Designing Fluid Interfaces (WWDC 2018) + Principles of Great Design (WWDC 2026).',
        license: 'MIT',
      },
      {
        name: 'find-animation-opportunities skill',
        author: 'Emil Kowalski (@emilkowalski)',
        url: 'https://github.com/emilkowalski/skills',
        role: 'Anti-over-animation discipline: the 4-question Gate (Frequency, Purpose, Speed, Function). Frequency gate: 100+/day or keyboard-initiated = never animate. Purpose must be named: feedback, spatial consistency, state indication, preventing jarring change, explanation, or delight (rare-tier only). Speed budget: press 100 to 160ms, tooltips 125 to 200ms, dropdowns 150 to 250ms, modals 200 to 500ms. Function: decoration on functional data hinders. Cross-referenced against contract ten_standards keyboard-still rule and anti-patterns_caution.',
        license: 'MIT',
      },
      {
        name: 'animate skill',
        author: 'Emil Kowalski (@emilkowalski)',
        url: 'https://github.com/emilkowalski/skills',
        role: 'Animation authoring: the 7-step build sequence (should it animate? → purpose → tool → properties → easing/duration → interruption/exit → reduced-motion/hover gating). Tool selection hierarchy: CSS transition → @starting-style → CSS animation → WAAPI → Motion (cheapest that works). Never Ship table: 13 auto-block items including transition:all, scale(0), ease-in on UI, keyframes on rapidly-triggered elements, Motion x/y/scale shorthands (not hardware-accelerated; use full transform string), ungated :hover motion. Tooltip-instant pattern: once one tooltip is open, neighbors open at 0ms duration. RECIPES.md: 12 ready-to-build component implementations (button press, dropdown, tooltip, modal, drawer, toast, accordion, stagger, hold-to-confirm, tab indicator, scroll reveal, drag-to-dismiss). The authoring complement to review-animations (the checking skill).',
        license: 'MIT',
      },
    ],
    adoption: {
      version: '0.1.1',
      date: '2026-07-12',
      from_lab: 'Poise',
      field_check: 'https://www.designesy.org/review/poise',
      keyboard_proof: 'https://www.designesy.org/review/poise/keyboard',
      note: 'Explicit adoption of Lab One portable rules into contract material',
    },
  },
  colors: {
    ink: { token: '--ink', value: '#f5f5f7', role: 'Primary text / foreground' },
    muted: { token: '--muted', value: '#a0a0a0', role: 'Secondary text' },
    muted_dim: {
      token: '--muted-dim',
      value: '#848790',
      role: 'Tertiary / meta text: clears 4.5:1 on paper, surface and raised in dark (on lifted planes the dim tier rides --muted); light #62626C clears 4.5:1 on all four light surfaces',
    },
    paper: { token: '--paper', value: '#050608', role: 'Page canvas background (light: #F7F7F5 studio mineral)' },
    well: { token: '--well', value: '#010102', role: 'Recessed negative-depth well (light: #EFEFED)' },
    surface: { token: '--surface', value: '#0B0D11', role: 'Card / panel base (light: #ffffff)' },
    surface_raised: {
      token: '--surface-raised',
      value: '#12151B',
      role: 'Elevated surface (light: #ffffff)',
    },
    surface_lifted: {
      token: '--surface-lifted',
      value: '#191D25',
      role: 'Lifted / hover panel (light: #EFEFED)',
    },
    signal: {
      token: '--signal',
      value: '#0A94FF',
      role: 'Brand accent (internal token name; public products avoid this vocabulary)',
    },
    signal_light: {
      token: '--signal-light',
      value: '#36A7FF',
      role: 'Accent hover / focus lift',
    },
    activation: {
      token: '--activation',
      value: '#F56B00',
      role: 'Activated Orange, the exact RGB inverse of --signal: live moments (a scan running, the live monitor, the activated mark), filled. A warning takes the same hue as --warn, drawn as a ring and never filled. Selection is blue',
    },
    activation_ink: {
      token: '--activation-ink',
      value: 'var(--activation)',
      role: 'Activation used as text: --activation on dark (6.94:1 on paper, 6.00:1 on lifted); on light #B04D00 (5.20:1 on paper, 4.56:1 on lifted). Light --activation itself (#F56B00, 3.01:1 on white) is for fills only',
    },
    signal_access: {
      token: '--signal-access',
      value: '#0A94FF · light: #016ABB',
      role: 'Accessible signal: text, links and focus. Dark is Azure itself (5.75:1 or more on every dark surface); light is Deep Azure #016ABB (4.71 to 5.55:1 on the four light surfaces)',
    },
    signal_text: {
      token: '--signal-text',
      value: 'var(--signal-access)',
      role: 'Signal used as text: --signal-access in both themes. --signal itself is a fill; on light it is 3.14:1 on white and never text',
    },
    paper_on_signal: {
      token: '--paper-on-signal',
      value: '#010102',
      role: 'Text on an Azure fill, and only that: ink, 6.65:1 on Azure. White on Azure is 3.14:1 and is not used',
    },
    paper_white: {
      token: '--paper-white',
      value: '#FFFFFF',
      role: 'The constant white, the same in both themes: the dark increase-contrast ink, text on red fills (5.56:1 on #ca2323), shimmer and shine highlights',
    },
    signal_deep: {
      token: '--signal-deep',
      value: '#016ABB',
      role: 'Deep Azure: Azure\'s own 251° hue, darker. Links, focus and selected states on light surfaces (4.71 to 5.55:1 on all four). Never a button fill',
    },
    signal_teal: {
      token: '--signal-teal',
      value: '#2CEBCA',
      role: 'Gradient end only (Azure to Teal, on black or white). Never a standalone colour, never behind body text, never paired with the activation colour',
    },
    cta_bg: {
      token: '--cta-bg',
      value: '#016ABB',
      role: 'Primary filled button fill (D203): Deep Azure in both themes (5.51:1 WCAG 2.2 AA with --cta-ink)',
    },
    cta_bg_hover: {
      token: '--cta-bg-hover',
      value: '#0158A0',
      role: 'Primary filled button hover/active fill (D203): darker Deep Azure in both themes',
    },
    cta_ink: {
      token: '--cta-ink',
      value: '#FFFFFF',
      role: 'Primary filled button label (D203): crisp white on --cta-bg, 5.51:1 in both themes',
    },
    action: {
      token: '--action',
      value: 'var(--cta-bg) · #016ABB',
      role: 'Primary action fill: Deep Azure in both themes (D203)',
    },
    on_action: {
      token: '--on-action',
      value: 'var(--cta-ink) · #FFFFFF',
      role: 'Primary action label: crisp white on --action, 5.51:1 in both themes (D203)',
    },
    action_pressed: {
      token: '--action-pressed',
      value: 'var(--cta-bg-hover) · #0158A0',
      role: 'Primary action hover and pressed fill (D203)',
    },
    ok: {
      token: '--ok',
      value: '#0A94FF',
      role: 'Verification status: pass, the colour of grade A (light #016ABB, grade A\'s light fill). Status colour sits on the mark (dot, lamp, rim, bar); the words pass, warn and fail are ink',
    },
    ok_ink: {
      token: '--ok-ink',
      value: 'var(--ok)',
      role: 'Pass status used as text: --ok on dark (6.65:1 on paper, 5.75:1 on lifted); on light, grade A\'s letter #005AA0 (6.59:1 on paper, 5.97:1 on lifted). Light --ok itself (#016ABB, 4.69:1 on lifted) is for icons, dots, bars and tints',
    },
    warn: {
      token: '--warn',
      value: '#F56B00',
      role: 'Verification status: warn, drawn as an unfilled ring (Activated Orange; a filled Orange means live). Light #B04D00, the ember ink (4.54:1 on lifted), because Activated Orange is under 3:1 on light',
    },
    warn_ink: {
      token: '--warn-ink',
      value: 'var(--warn)',
      role: 'Warn used as text: --warn on dark (6.94:1 on paper, 6.00:1 on lifted); on light, --warn mixed 88% with --ink in oklab (#9c4710, 5.89:1 on paper, 5.34:1 on lifted, 4.55:1 on its own 12% tint)',
    },
    error: {
      token: '--error',
      value: '#ef4444',
      role: 'Verification status: fail, the red of grade F in both themes (light #dc2626)',
    },
    error_ink: {
      token: '--error-ink',
      value: 'color-mix(in srgb, var(--error) 92%, var(--ink))',
      role: 'Fail status used as text: on dark, --error with 8% of --ink (#ef5252, 5.96:1 on paper, 5.15:1 on lifted, 4.57:1 on its own 12% tint); on light, --error mixed 70% toward --ink in oklab (#9e2c29, 6.88:1 on paper, 6.23:1 on lifted). Light --error itself (#dc2626, 4.08:1 on lifted) is for icons, dots, bars and tints, never text',
    },
    grade_a: {
      token: '--grade-a',
      value: '#0A94FF',
      role: 'Grade scale A (≥90%): Azure. Score emblem, constellation, badge; pass marks share it. Light #016ABB (4.69:1 on lifted), because Azure is under 3:1 on light',
    },
    grade_b: {
      token: '--grade-b',
      value: '#36A7FF',
      role: 'Grade scale B (≥80%): Light Azure, score emblem arc. Light #058ce2 (3.03:1 on lifted)',
    },
    grade_c: {
      token: '--grade-c',
      value: '#a0a0a0',
      role: 'Grade scale C (≥70%): mid grey, the value of --muted, score emblem arc; its letter is ink. Light #555560 (6.21:1 on lifted)',
    },
    grade_d: {
      token: '--grade-d',
      value: '#FB7185',
      role: 'Grade scale D (≥60%): rose, score emblem arc (light #C9216C). Off orange, which is the brand\'s activation colour',
    },
    grade_f: {
      token: '--grade-f',
      value: '#ef4444',
      role: 'Grade scale F (<60%): red, score emblem arc',
    },
    grade_a_ink: {
      token: '--grade-a-ink',
      value: 'var(--grade-a)',
      role: 'Grade A used as text: --grade-a on dark (6.65:1 on paper, 5.75:1 on lifted); light #005AA0 (6.59:1 on paper, 5.97:1 on lifted). Light --grade-a itself (#016ABB) is for arcs, borders and tints',
    },
    grade_b_ink: {
      token: '--grade-b-ink',
      value: 'var(--grade-b)',
      role: 'Grade B used as text: --grade-b on dark (8.08:1 on paper, 6.98:1 on lifted); light #016ABB (5.18:1 on paper, 4.69:1 on lifted), 0.059 from A\'s letter in OKLab. Light --grade-b itself (#058ce2, 3.03:1 on lifted) is for arcs, borders and tints',
    },
    grade_c_ink: {
      token: '--grade-c-ink',
      value: 'var(--ink)',
      role: 'Grade C used as text: ink in both themes (dark 19.16:1 on paper, light #1a1a1e 14.65:1 on lifted). The C letter sits beside its grey fill, never on it',
    },
    grade_d_ink: {
      token: '--grade-d-ink',
      value: 'var(--grade-d)',
      role: 'Grade D used as text: --grade-d on dark (7.75:1 on paper, 6.70:1 on lifted); light #BE1F67 (5.47:1 on paper, 4.95:1 on lifted). Light --grade-d itself (#C9216C, 4.53:1 on lifted) is for arcs, borders and tints',
    },
    grade_f_ink: {
      token: '--grade-f-ink',
      value: '#ef5252',
      role: 'Grade F used as text: #ef5252 on dark (5.79:1 on paper, 4.82:1 on lifted #191D25); light #CD2323 (5.07:1 on paper, 4.72:1 on lifted). Light --grade-f itself (#dc2626) is for arcs, borders and tints',
    },
    signal_pos: {
      token: '--signal-pos',
      value: 'var(--ok)',
      role: 'Positive signal points in the score breakdown: the pass colour in both themes',
    },
    ok_chip: {
      token: '--ok-chip',
      value: 'color-mix(in srgb, var(--ok) 72%, var(--ink))',
      role: 'Pass and hold chip text, held to 4.5:1 on the chip (dark #4caffd, light #08548f)',
    },
    warn_chip: {
      token: '--warn-chip',
      value: 'color-mix(in srgb, var(--warn) 70%, var(--ink))',
      role: 'Warn chip text (dark #f5944a, light #833e09)',
    },
    error_chip: {
      token: '--error-chip',
      value: 'color-mix(in srgb, var(--error) 82%, var(--ink))',
      role: 'Fail chip text (dark #f06464, light #b92425)',
    },
    ok_rim: {
      token: '--ok-rim',
      value: 'color-mix(in srgb, var(--ok) 28%, var(--line))',
      role: 'Pass chip edge',
    },
    warn_rim: {
      token: '--warn-rim',
      value: 'color-mix(in srgb, var(--warn) 28%, var(--line))',
      role: 'Warn chip edge',
    },
    error_rim: {
      token: '--error-rim',
      value: 'color-mix(in srgb, var(--error) 28%, var(--line))',
      role: 'Fail chip edge',
    },
    signal_wash: {
      token: '--signal-wash',
      value: 'color-mix(in srgb, var(--signal) 8%, var(--surface))',
      role: 'Featured surface: an Azure wash on --surface',
    },
    signal_wash_raised: {
      token: '--signal-wash-raised',
      value: 'color-mix(in srgb, var(--signal) 8%, var(--surface-raised))',
      role: 'The same wash on a raised surface (the copied state)',
    },
    signal_rim: {
      token: '--signal-rim',
      value: 'color-mix(in srgb, var(--signal-access) 45%, var(--line))',
      role: 'Featured and copied edge',
    },
    surface_selected: {
      token: '--surface-selected',
      value: 'color-mix(in srgb, var(--ink) 8%, var(--surface-lifted))',
      role: 'The selected tile in a segmented control (dark)',
    },
    surface_raised_hover: {
      token: '--surface-raised-hover',
      value: 'color-mix(in srgb, var(--surface-raised) 70%, var(--surface-hover))',
      role: 'Hover on a raised cell',
    },
    error_text: {
      token: '--error-text',
      value: '#fecaca',
      role: 'Light red-200 for error text on dark error surfaces (14.42:1 on paper); light value is --error-ink (#9e2c29, 7.13:1 on paper)',
    },
    amber_notice: {
      token: '--amber-notice',
      value: 'var(--warn-ink)',
      role: 'The score drawer\'s remediation heading: the warn text colour in both themes (dark #F56B00, 6.94:1 on paper; light #9c4710, 5.89:1 on paper)',
    },
    shimmer_1: {
      token: '--shimmer-1',
      value: '#f1f7ff',
      role: 'Wordmark shimmer gradient stop 1: decorative animation',
    },
    shimmer_2: {
      token: '--shimmer-2',
      value: '#e1effe',
      role: 'Wordmark shimmer gradient stop 2: decorative animation',
    },
    shimmer_3: {
      token: '--shimmer-3',
      value: '#0286e9',
      role: 'Wordmark shimmer gradient stop 3: decorative animation',
    },
    shimmer_4: {
      token: '--shimmer-4',
      value: '#7cbafd',
      role: 'Wordmark shimmer gradient stop 4: decorative animation',
    },
    shimmer_5: {
      token: '--shimmer-5',
      value: '#d3e7fe',
      role: 'Wordmark shimmer gradient stop 5: decorative animation',
    },
  },
  surfaces_and_lines: {
    surface_soft: {
      token: '--surface-soft',
      value: 'rgba(255, 255, 255, 0.03)',
      role: 'Soft fill / note background',
    },
    surface_hover: {
      token: '--surface-hover',
      value: 'rgba(255, 255, 255, 0.06)',
      role: 'Hover wash',
    },
    line: {
      token: '--line',
      value: 'rgba(255, 255, 255, 0.07)',
      role: 'Default architectural hairline border (light: rgba(15, 18, 24, 0.08))',
    },
    line_strong: {
      token: '--line-strong',
      value: 'rgba(255, 255, 255, 0.22)',
      role: 'Emphasized border',
    },
    line_faint: {
      token: '--line-faint',
      value: 'rgba(255, 255, 255, 0.07)',
      role: 'Subtle divider aligned with --line',
    },
    signal_dim: {
      token: '--signal-dim',
      value: 'rgba(10, 148, 255, 0.14) · light: rgba(10, 148, 255, 0.08)',
      role: 'Accent wash / badge fill',
    },
    surface_gradient: {
      token: '--surface-gradient',
      value: 'linear-gradient(180deg, rgba(255,255,255,0.045), rgba(255,255,255,0.012))',
      role: 'Surface depth wash (card interiors)',
    },
    surface_card_gradient: {
      token: '--surface-card-gradient',
      value: 'linear-gradient(135deg, #0d0d11 0%, var(--surface) 100%)',
      role: 'Card interior gradient',
    },
    inner_light: {
      token: '--inner-light',
      value: 'inset 0 1px 0 rgba(255,255,255,0.055)',
      role: 'Inner top-edge highlight',
    },
    signal_glow: {
      token: '--signal-glow',
      value: '0 0 60px rgba(54,167,255,0.18), 0 0 24px rgba(54,167,255,0.28)',
      role: 'Accent glow (border and focus only, never a button fill; v22)',
    },
    signal_gradient: {
      token: '--signal-gradient',
      value: 'linear-gradient(135deg, #0A94FF 0%, #0A94FF 35%, #2CEBCA 100%)',
      role: 'Signature gradient, Azure to Teal, on black or white grounds only; one per view; never behind body text (borders and focus, never a button fill)',
    },
    /* Ambient-field family — deliberately separate from the signal family.
       The field paints thousands of dots across the whole viewport, so when it
       borrowed --signal/--signal-light it competed with the buttons, links, and
       focus rings those tokens exist for, and the accent stopped being
       parsimonious. These tokens let the field carry ambient texture without
       spending the accent budget. Dark keeps the bright palette (additive blue
       on near-black reads as depth); light carries a quieter, de-saturated one
       at reduced ink weight, because the same alpha that whispers on near-black
       is the loudest element on near-white. */
    field_dot_1: {
      token: '--field-dot-1',
      value: '#0A94FF · light: #4FA9F5',
      role: 'Ambient field dot: primary hue',
    },
    field_dot_2: {
      token: '--field-dot-2',
      value: '#36A7FF · light: #86C3F7',
      role: 'Ambient field dot: secondary hue',
    },
    field_dot_3: {
      token: '--field-dot-3',
      value: '#7CC4FF · light: #B5DAFA',
      role: 'Ambient field dot: tertiary hue (bright variant derived from it)',
    },
    field_alpha: {
      token: '--field-alpha',
      value: '1 · light: 0.45',
      role: 'Ambient-field ink multiplier: the theme lever for field weight; density, motion, and cursor dwell are unaffected',
    },
  },
  shadows: {
    sm: {
      token: '--shadow-sm',
      value: '0 1px 3px rgba(0, 0, 0, 0.4)',
    },
    md: {
      token: '--shadow-md',
      value: '0 8px 30px rgba(0, 0, 0, 0.35)',
    },
    lg: {
      token: '--shadow-lg',
      value: '0 24px 80px rgba(0, 0, 0, 0.5)',
    },
  },
  // Material system. Glass is the operating layer and nothing else: only the
  // surfaces you command, floating over content that moves beneath them, are
  // translucent. Everything you read is an opaque, top-lit instrument whose
  // depth comes from surface lightness, one straight-down light and light
  // pooling beneath it, never from blur. Values read "dark · light: x" where
  // the light theme differs. --shadow-sm/md/lg keep their published values;
  // they are not aliases of the elevation steps.
  materials: {
    mat_base: { token: '--mat-base', value: 'var(--paper)', role: 'Tier 0: the page plane and the ambient field' },
    mat_reading: {
      token: '--mat-reading',
      value: 'var(--surface)',
      role: 'Tier 1, opaque reading surface: principle cells, pillars, surface cards, history and state panels',
    },
    mat_instrument: {
      token: '--mat-instrument',
      value: 'linear-gradient(180deg, var(--surface-lifted), var(--surface-raised)) · light: linear-gradient(180deg, #ffffff, var(--surface-raised))',
      role: 'Tier 2, opaque instrument body: the score console, the Drift instrument, the health panel, the inspection window',
    },
    mat_float: {
      token: '--mat-float',
      value: 'var(--surface-lifted) · light: #ffffff',
      role: 'Tier 3, opaque floating element over static content; also the reduced-transparency fallback for all glass',
    },
    glass_thin: {
      token: '--glass-thin',
      value: 'color-mix(in srgb, var(--surface-raised) 80%, transparent) · light: color-mix(in srgb, var(--surface) 84%, transparent)',
      role: 'Thin glass tint, header capsule only. Text on it is --ink only (7.2:1 worst case)',
    },
    glass_regular: {
      token: '--glass-regular',
      value: 'color-mix(in srgb, var(--surface-raised) 88%, transparent) · light: color-mix(in srgb, var(--surface) 92%, transparent)',
      role: 'Regular glass tint for every text-bearing glass surface: command slab, palette, drawer, popovers, dock pills, verdict HUD. --muted is allowed on it (5.2:1 worst case)',
    },
    glass_filter_thin: {
      token: '--glass-filter-thin',
      value: 'blur(16px) saturate(140%) · light: blur(16px)',
      role: 'Backdrop recipe for thin glass; the light theme drops saturate',
    },
    glass_filter_regular: {
      token: '--glass-filter-regular',
      value: 'blur(24px) saturate(140%) · light: blur(24px) · coarse pointer: blur(16px)',
      role: 'Backdrop recipe for regular glass. Blur is capped at 24px (cost scales with radius times area) and steps down on coarse pointers',
    },
    glass_grain: {
      token: '--glass-grain',
      value: 'static SVG feTurbulence noise (data URI), used at opacity .035 with mix-blend-mode: overlay',
      role: 'Grain on a glass ::after: kills banding and turns a blur into a material. Glass only, never animated',
    },
    rim: {
      token: '--rim',
      value: 'linear-gradient(180deg, rgb(255 255 255 / 0.14), rgb(255 255 255 / 0.05) 38%, rgb(255 255 255 / 0.03)) · light: linear-gradient(180deg, rgb(255 255 255 / 0.95), rgb(0 25 51 / 0.08) 40%, rgb(0 25 51 / 0.11))',
      role: 'The 1px top-lit edge on every tier-1+ surface, painted on a masked ::before',
    },
    rim_hot: {
      token: '--rim-hot',
      value: 'linear-gradient(180deg, rgb(255 255 255 / 0.24), rgb(255 255 255 / 0.08) 38%, rgb(255 255 255 / 0.05)) · light: linear-gradient(180deg, rgb(255 255 255 / 1), rgb(0 25 51 / 0.12) 40%, rgb(0 25 51 / 0.16))',
      role: 'Rim on hover and focus-visible, on a second pre-rendered layer whose opacity crossfades',
    },
    specular: {
      token: '--specular',
      value: 'inset 0 1px 0 rgb(255 255 255 / 0.07) · light: inset 0 1px 0 rgb(255 255 255 / 0.9)',
      role: 'Inner top highlight that pairs with --rim',
    },
    elev_1: {
      token: '--elev-1',
      value: '0 1px 1px rgb(0 0 0 / 0.3), 0 2px 4px rgb(0 0 0 / 0.22) · light: rgb(1 40 76) at 0.06 / 0.05',
      role: 'Elevation 1: reading cards. Every x offset is 0 (one light, straight down)',
    },
    elev_2: {
      token: '--elev-2',
      value: '0 1px 1px rgb(0 0 0 / 0.28), 0 4px 8px -2px rgb(0 0 0 / 0.3), 0 12px 24px -8px rgb(0 0 0 / 0.36) · light: rgb(1 40 76) at 0.06 / 0.07 / 0.09',
      role: 'Elevation 2: instruments and paired panels',
    },
    elev_3: {
      token: '--elev-3',
      value: '0 2px 2px rgb(0 0 0 / 0.26), 0 8px 16px -4px rgb(0 0 0 / 0.32), 0 24px 48px -12px rgb(0 0 0 / 0.42), 0 48px 96px -32px rgb(0 0 0 / 0.55) · light: rgb(1 40 76) at 0.05 / 0.07 / 0.1 / 0.14',
      role: 'Elevation 3: floating controls and objects (command slab, popovers, verdict HUD)',
    },
    elev_4: {
      token: '--elev-4',
      value: '0 2px 4px rgb(0 0 0 / 0.3), 0 16px 32px -8px rgb(0 0 0 / 0.4), 0 40px 80px -16px rgb(0 0 0 / 0.5), 0 80px 140px -40px rgb(0 0 0 / 0.6) · light: rgb(1 40 76) at 0.06 / 0.1 / 0.14 / 0.18',
      role: 'Elevation 4: transient overlays only (find palette, mobile drawer)',
    },
    floor_pool: {
      token: '--floor-pool',
      value: 'radial-gradient(ellipse 58% 66% at 50% 42%, color-mix(in oklch, var(--floor-bounce) 14%, transparent) 0%, color-mix(in oklch, var(--floor-bounce) 8.8%, transparent) 26%, color-mix(in oklch, var(--floor-bounce) 3.8%, transparent) 54%, color-mix(in oklch, var(--floor-bounce) 1%, transparent) 78%, transparent 100%) · light: radial-gradient(ellipse 58% 66% at 50% 42%, color-mix(in srgb, var(--floor-navy) 16%, transparent) 0%, color-mix(in srgb, var(--floor-navy) 9.5%, transparent) 26%, color-mix(in srgb, var(--floor-navy) 4%, transparent) 54%, color-mix(in srgb, var(--floor-navy) 1%, transparent) 78%, transparent 100%)',
      role: 'Floor under a standing object, one per viewport. Luminous in dark mode, where a dark pool cannot be seen; a navy shadow in light mode',
    },
    floor_bounce: {
      token: '--floor-bounce',
      value: 'oklch(0.55 0.2 251)',
      role: 'Dark-theme floor wash base: the signal-hued bounce light --floor-pool and the verdict-card floor gradient mix at each stop alpha',
    },
    floor_navy: {
      token: '--floor-navy',
      value: 'rgb(1 40 76)',
      role: 'Light-theme floor wash base: the material-system navy --floor-pool and the verdict-card floor gradient mix at each stop alpha',
    },
    mask_opaque: {
      token: '--mask-opaque',
      value: '#000',
      role: 'Opaque stop of the topbar fade mask; masks read alpha only',
    },
    mask_mid: {
      token: '--mask-mid',
      value: 'rgb(0 0 0 / 0.5)',
      role: 'Half-alpha mid stop of the topbar fade mask',
    },
    glow_signal: {
      token: '--glow-signal',
      value: '0 18px 44px -26px var(--signal-light)',
      role: 'Coloured light meaning "this surface is active" (focused or running); faded in on a layer, gone at rest',
    },
    glow_contact: {
      token: '--glow-contact',
      value: 'radial-gradient(240px circle at var(--spot-x, 50%) var(--spot-y, 0%), color-mix(in srgb, var(--signal-access) 12%, transparent), transparent 62%) · light: 8%',
      role: 'Hover light at the point of contact. A surface re-declares it on itself so its own --spot-x / --spot-y apply',
    },
    mat_t_in: {
      token: '--mat-t-in',
      value: 'var(--duration-quick) var(--ease-out)',
      role: 'Material state entry (150ms), under the 200ms reduced-motion opacity allowance',
    },
    mat_t_out: {
      token: '--mat-t-out',
      value: 'var(--duration-fast) var(--ease-out)',
      role: 'Material state exit (250ms)',
    },
    // The instrument palette (app/instrument.css): the wells, status fills and
    // the legacy instrument glass shared by the homepage console and the
    // engine instruments. --lv-glass was 74-82% alpha with no blur; all five
    // surfaces that painted with it moved to --mat-instrument or
    // --glass-regular, and it is now a deprecated alias of --mat-instrument.
    instrument_palette: {
      lv_glass: {
        token: '--lv-glass',
        value: 'var(--mat-instrument)',
        role: 'Deprecated alias of --mat-instrument (no rule paints with it); kept so older references resolve to the opaque instrument body, not the old translucent fill',
      },
      lv_glass_ring: { token: '--lv-glass-ring', value: 'rgba(255, 255, 255, 0.09) · light: rgba(0, 25, 51, 0.09)', role: 'Instrument outer ring' },
      lv_glass_edge: { token: '--lv-glass-edge', value: 'rgba(255, 255, 255, 0.07) · light: rgba(255, 255, 255, 0.9)', role: 'Instrument inner top edge' },
      lv_glass_shadow: {
        token: '--lv-glass-shadow',
        value: '0 44px 110px -44px rgba(0, 0, 0, 0.85), 0 14px 36px -16px rgba(0, 0, 0, 0.55) · light: 0 36px 80px -36px rgba(1, 40, 76, 0.28), 0 10px 26px -14px rgba(1, 40, 76, 0.16)',
        role: 'Instrument drop shadow',
      },
      lv_sheen: { token: '--lv-sheen', value: 'rgba(255, 255, 255, 0.3) · light: rgba(255, 255, 255, 0.95)', role: 'The single specular sheen line on an instrument' },
      lv_well: { token: '--lv-well', value: 'rgba(255, 255, 255, 0.035) · light: rgba(0, 25, 51, 0.035)', role: 'Recessed well fill (inputs, tracks)' },
      lv_well_line: { token: '--lv-well-line', value: 'rgba(255, 255, 255, 0.1) · light: rgba(0, 25, 51, 0.1)', role: 'Recessed well outline' },
      lv_pass_a: { token: '--lv-pass-a', value: '#36A7FF', role: 'Pass fill, light stop (both themes)' },
      lv_pass_b: { token: '--lv-pass-b', value: '#0A94FF', role: 'Pass fill, deep stop (both themes); ink on the gradient 6.65 to 8.08:1' },
      lv_pass_glow: { token: '--lv-pass-glow', value: 'rgba(54, 167, 255, 0.55) · light: rgba(1, 106, 187, 0.22)', role: 'Pass glow' },
      lv_warn_a: { token: '--lv-warn-a', value: '#FD823E · light: #F56B00', role: 'Warn, light stop of the Activated Orange pair (the warn lamp itself is a ring in the deep stop)' },
      lv_warn_b: { token: '--lv-warn-b', value: '#F56B00 · light: #B04D00', role: 'Warn ring and deep stop' },
      lv_fail_a: { token: '--lv-fail-a', value: '#ff5553 · light: #ee3b36', role: 'Fail fill, light stop' },
      lv_fail_b: { token: '--lv-fail-b', value: '#ef4444 · light: #dc2626', role: 'Fail fill, deep stop: grade F\'s red' },
      lv_hatch: { token: '--lv-hatch', value: 'rgba(255, 255, 255, 0.2) · light: rgba(0, 25, 51, 0.22)', role: 'Hatching for skipped or person-checked cells: the drawing convention for a different material' },
      lv_head: { token: '--lv-head', value: '#36A7FF · light: #0A94FF', role: 'Inspection highlight: the element outline and tag fill in the inspection demo' },
      lv_head_ink: {
        token: '--lv-head-ink',
        value: '#010102',
        role: 'Text on a --lv-head fill: 8.08:1 on the dark head, 6.65:1 on the light head',
      },
      lv_ink_accent: { token: '--lv-ink-accent', value: 'var(--signal-access)', role: 'Accent text on an instrument' },
      lv_shine: {
        token: '--lv-shine',
        value: 'color-mix(in srgb, var(--paper-white) 34%, transparent)',
        role: 'The one specular highlight on lit cells',
      },
      lv_shine_soft: {
        token: '--lv-shine-soft',
        value: 'color-mix(in srgb, var(--paper-white) 26%, transparent)',
        role: 'Softer specular highlight on lit cells',
      },
    },
  },
  rounded: {
    xs: {
      token: '--radius-xs',
      value: '2px',
      role: 'Micro marks: legend swatches, track segments, the reticle',
    },
    default: { token: '--radius', value: '6px', role: 'Default corner radius' },
    sm: {
      token: '--radius-sm',
      value: '4px',
      role: 'Compact controls / nav chips',
    },
    // Intermediate tier. This sits BETWEEN sm (4) and lg (12) and is not one of
    // the four steps the published scale advertises — it exists because four
    // call sites had already hardcoded an 8px fallback against it. Documented
    // rather than rounded to a scale step so the contract states what the site
    // actually ships, and so `--radius-md` resolves rather than reading as a
    // fabricated token to the drift engine's d02 check.
    md: {
      token: '--radius-md',
      value: '8px',
      role: 'Intermediate corner radius (a documented 8px tier outside the 4-step public scale)',
    },
    lg: {
      token: '--radius-lg',
      value: '12px',
      role: 'Cards / panels / large surfaces',
    },
    xl: {
      token: '--radius-xl',
      value: '16px',
      role: 'Hero / modal / flagship surfaces',
    },
    full: {
      token: '--radius-full',
      value: '9999px',
      role: 'Pills and fully round ends',
    },
  },
  layout: {
    max_width: { token: '--maxw', value: '1080px', role: 'Content shell max width' },
    max_width_wide: {
      token: '--maxw-wide',
      value: '1200px',
      role: '1200px 4-rail architectural shell width (x = 120 / 426 / 732 / 1038 at 1440px)',
    },
    max_width_shell: {
      token: '--maxw-shell',
      value: 'clamp(var(--maxw-wide), calc(var(--maxw-wide) + (100vw - 1440px) / 2), 1560px)',
      role: 'Shell chrome on very large viewports: exactly --maxw-wide up to a 1440px viewport, then grows at half the viewport rate to 1560px. Header, main and footer share it so their edges agree. Prose never rides it: body copy keeps --maxw and its measure caps (additive only)',
    },
    // One shell box: --maxw-shell is the CONTENT box on every page wrapper and
    // the header pill, and the gutter sits outside it. Before this the token
    // meant three different boxes, so edges agreed only by coincidence.
    shell_gutter: {
      token: '--shell-gutter',
      value: 'clamp(var(--space-16), 4vw, var(--space-24))',
      role: 'The one outer gutter: page wrappers pad by it and the header pill insets by it, so pill edges equal content edges at every width (16px on a phone, 24px from a 600px viewport)',
    },
    shell_outer: {
      token: '--shell-outer',
      value: 'calc(var(--maxw-shell) + 2 * var(--shell-gutter))',
      role: 'max-width of every page wrapper, so its content box equals --maxw-shell equals the header pill',
    },
    grid_gutter: {
      token: '--grid-gutter',
      value: 'var(--space-16)',
      role: 'Column gap of the 12-column grid; the same 16px the Four ways and pillar grids use',
    },
    grid_12: {
      token: '--grid-12',
      value: '[full-start] repeat(5, minmax(0, 1fr)) [mirror] repeat(2, minmax(0, 1fr)) [split] repeat(5, minmax(0, 1fr)) [full-end]',
      role: 'The one track list. split is line 8 (the 7|5 seam, the 7-line); mirror is line 6 (the 5|7 seam). Spans switch at @container g12 (width >= 64rem), a literal because custom properties are invalid in query conditions',
    },
    track_split: {
      token: '--track-split',
      value: 'calc((100% - 11 * var(--grid-gutter)) * 7 / 12 + 6 * var(--grid-gutter))',
      role: 'First track of a face/side card or title bar: 7 columns and 6 gaps of its own content box, so the side pane divider lands on the 7-line. Its element carries no horizontal padding or border',
    },
    z_index: {
      z_content: { token: '--z-content', value: '1', role: 'In-flow content lifted above the page background layers' },
      z_sticky: { token: '--z-sticky', value: '10', role: 'Sticky elements inside content' },
      z_chrome: { token: '--z-chrome', value: '100', role: 'Site chrome: the header capsule' },
      z_popover: { token: '--z-popover', value: '120', role: 'Popovers anchored to chrome (senses panel)' },
      z_scrim: { token: '--z-scrim', value: '150', role: 'Dim layer under a drawer or dialog' },
      z_drawer: { token: '--z-drawer', value: '200', role: 'Mobile navigation drawer' },
      z_modal: { token: '--z-modal', value: '300', role: 'Modal dialogs and the find palette: always above the chrome' },
      z_toast: { token: '--z-toast', value: '400', role: 'Transient notices above everything' },
    },
    shell_horizontal: 'var(--shell-gutter): clamp(1rem, 4vw, 1.5rem), outside the --maxw-shell content box',
    // Read by /contracts section 05 and the agent skill. Layout switches on
    // container width (the component's own box), so the grid line is a
    // container query; the viewport queries left are the chrome's and a few
    // older blocks' (demo racks, pricing, the home hero use 860px and 560px).
    section_vertical: 'clamp(2.5rem, 5vw, 3.5rem) doctrine · clamp(3.5rem, 8vw, 6.5rem) bands',
    card_padding: '1 to 1.5rem',
    grid_gap: '1rem (--grid-gutter), one gutter',
    control_min_height: '44px buttons, sense toggles and preference switches',
    breakpoints: {
      grids: '@container 64rem (mid tiers 34 to 48rem; 57rem for the inspection demo)',
      topbar: '720px',
      single_column: '560px viewport on older blocks; layouts stack on their own container width',
    },
    // ── Spacing scale tokens (added 2026-08-12, closes drift d04) ──────────
    // 4px-base scale with off-grid values for specific component needs.
    // Named by pixel value: --space-N = Npx. Fine-grained values use
    // --space-fine-NNN (in hundredths of rem) for sub-rem micro-adjustments.
    spacing_scale: {
      space_0: { token: '--space-0', value: '0', role: 'Zero spacing' },
      space_1: { token: '--space-1', value: '0.0625rem', role: '1px: hairline borders, micro adjustments' },
      space_2: { token: '--space-2', value: '0.125rem', role: '2px' },
      space_3: { token: '--space-3', value: '0.1875rem', role: '3px' },
      space_4: { token: '--space-4', value: '0.25rem', role: '4px: tight badge/card padding' },
      space_5: { token: '--space-5', value: '0.3125rem', role: '5px' },
      space_6: { token: '--space-6', value: '0.375rem', role: '6px' },
      space_7: { token: '--space-7', value: '0.4375rem', role: '7px: off-grid, badge padding' },
      space_8: { token: '--space-8', value: '0.5rem', role: '8px: default tight gap, small padding' },
      space_9: { token: '--space-9', value: '0.5625rem', role: '9px: off-grid' },
      space_10: { token: '--space-10', value: '0.625rem', role: '10px' },
      space_11: { token: '--space-11', value: '0.6875rem', role: '11px: off-grid' },
      space_12: { token: '--space-12', value: '0.75rem', role: '12px: medium padding, card padding' },
      space_13: { token: '--space-13', value: '0.8125rem', role: '13px: off-grid' },
      space_14: { token: '--space-14', value: '0.875rem', role: '14px' },
      space_15: { token: '--space-15', value: '0.9375rem', role: '15px: off-grid' },
      space_16: { token: '--space-16', value: '1rem', role: '16px: base spacing unit, standard padding' },
      space_17: { token: '--space-17', value: '1.0625rem', role: '17px: off-grid' },
      space_18: { token: '--space-18', value: '1.125rem', role: '18px' },
      space_19: { token: '--space-19', value: '1.1875rem', role: '19px: off-grid' },
      space_20: { token: '--space-20', value: '1.25rem', role: '20px: large padding, section gaps' },
      space_21: { token: '--space-21', value: '1.3125rem', role: '21px: off-grid' },
      space_22: { token: '--space-22', value: '1.375rem', role: '22px' },
      space_24: { token: '--space-24', value: '1.5rem', role: '24px: section padding, large gaps' },
      space_28: { token: '--space-28', value: '1.75rem', role: '28px' },
      space_32: { token: '--space-32', value: '2rem', role: '32px: big section gaps' },
      space_35: { token: '--space-35', value: '2.1875rem', role: '35px: off-grid, layout spacing' },
      space_36: { token: '--space-36', value: '2.25rem', role: '36px' },
      space_40: { token: '--space-40', value: '2.5rem', role: '40px' },
      space_44: { token: '--space-44', value: '2.75rem', role: '44px: off-grid, large section spacing' },
      space_48: { token: '--space-48', value: '3rem', role: '48px: hero spacing, major section breaks' },
      space_56: { token: '--space-56', value: '3.5rem', role: '56px' },
      space_64: { token: '--space-64', value: '4rem', role: '64px: large vertical rhythm' },
      space_72: { token: '--space-72', value: '4.5rem', role: '72px: extra-large vertical rhythm' },
      space_88: { token: '--space-88', value: '5.5rem', role: '88px: major hero spacing' },
      space_104: { token: '--space-104', value: '6.5rem', role: '104px: large hero section padding' },
      space_112: { token: '--space-112', value: '7rem', role: '112px: maximum vertical rhythm' },
      // Fine spacing — sub-rem micro-adjustments for optical alignment
      space_fine_02: { token: '--space-fine-02', value: '0.02rem', role: 'Fine micro-adjustment (0.32px)' },
      space_fine_10: { token: '--space-fine-10', value: '0.1rem', role: 'Fine micro-adjustment (1.6px)' },
      space_fine_12: { token: '--space-fine-12', value: '0.12rem', role: 'Fine micro-adjustment (1.92px)' },
      space_fine_15: { token: '--space-fine-15', value: '0.15rem', role: 'Fine micro-adjustment (2.4px)' },
      space_fine_20: { token: '--space-fine-20', value: '0.2rem', role: 'Fine micro-adjustment (3.2px)' },
      space_fine_30: { token: '--space-fine-30', value: '0.3rem', role: 'Fine micro-adjustment (4.8px)' },
      space_fine_32: { token: '--space-fine-32', value: '0.32rem', role: 'Fine micro-adjustment (5.12px)' },
      space_fine_35: { token: '--space-fine-35', value: '0.35rem', role: 'Fine micro-adjustment (5.6px)' },
      space_fine_40: { token: '--space-fine-40', value: '0.4rem', role: 'Fine micro-adjustment (6.4px)' },
      space_fine_42: { token: '--space-fine-42', value: '0.42rem', role: 'Fine micro-adjustment (6.72px)' },
      space_fine_45: { token: '--space-fine-45', value: '0.45rem', role: 'Fine micro-adjustment (7.2px)' },
      space_fine_55: { token: '--space-fine-55', value: '0.55rem', role: 'Fine micro-adjustment (8.8px)' },
      space_fine_60: { token: '--space-fine-60', value: '0.6rem', role: 'Fine micro-adjustment (9.6px)' },
      space_fine_65: { token: '--space-fine-65', value: '0.65rem', role: 'Fine micro-adjustment (10.4px)' },
      space_fine_68: { token: '--space-fine-68', value: '0.68rem', role: 'Fine micro-adjustment (10.88px)' },
      space_fine_70: { token: '--space-fine-70', value: '0.7rem', role: 'Fine micro-adjustment (11.2px)' },
      space_fine_80: { token: '--space-fine-80', value: '0.8rem', role: 'Fine micro-adjustment (12.8px)' },
      space_fine_85: { token: '--space-fine-85', value: '0.85rem', role: 'Fine micro-adjustment (13.6px)' },
      space_fine_95: { token: '--space-fine-95', value: '0.95rem', role: 'Fine micro-adjustment (15.2px)' },
      space_fine_110: { token: '--space-fine-110', value: '1.1rem', role: 'Fine micro-adjustment (17.6px)' },
      space_fine_120: { token: '--space-fine-120', value: '1.2rem', role: 'Fine micro-adjustment (19.2px)' },
      space_fine_130: { token: '--space-fine-130', value: '1.3rem', role: 'Fine micro-adjustment (20.8px)' },
      space_fine_135: { token: '--space-fine-135', value: '1.35rem', role: 'Fine micro-adjustment (21.6px)' },
      space_fine_140: { token: '--space-fine-140', value: '1.4rem', role: 'Fine micro-adjustment (22.4px)' },
      space_fine_220: { token: '--space-fine-220', value: '2.2rem', role: 'Fine micro-adjustment (35.2px)' },
      // Additional values from component CSS files
      space_fine_03: { token: '--space-fine-03', value: '0.03rem', role: 'Fine micro-adjustment (0.48px)' },
      space_fine_05: { token: '--space-fine-05', value: '0.05rem', role: 'Fine micro-adjustment (0.8px)' },
      space_fine_22: { token: '--space-fine-22', value: '0.22rem', role: 'Fine micro-adjustment (3.52px)' },
      space_fine_34: { token: '--space-fine-34', value: '0.34rem', role: 'Fine micro-adjustment (5.44px)' },
      space_fine_105: { token: '--space-fine-105', value: '1.05rem', role: 'Fine micro-adjustment (16.8px): clamp min' },
      space_fine_115: { token: '--space-fine-115', value: '1.15rem', role: 'Fine micro-adjustment (18.4px)' },
      space_fine_160: { token: '--space-fine-160', value: '1.6rem', role: 'Fine micro-adjustment (25.6px)' },
      space_fine_28: { token: '--space-fine-28', value: '0.28rem', role: 'Fine micro-adjustment (4.48px): off-grid component gap' },
      space_fine_90: { token: '--space-fine-90', value: '0.9rem', role: 'Fine micro-adjustment (14.4px): off-grid component gap' },
      space_96: { token: '--space-96', value: '6rem', role: '96px: large vertical spacing' },
      space_144: { token: '--space-144', value: '9rem', role: '144px: extra-large vertical spacing' },
    },
  },
  motion: {
    duration: { token: '--duration', value: '0.6s', role: 'Primary entrance duration' },
    duration_quick: { token: '--duration-quick', value: '150ms', role: 'Close, swap, tooltip (transitions.dev cross-ref)' },
    duration_fast: { token: '--duration-fast', value: '250ms', role: 'Open, hover transition, icon swap' },
    duration_medium: { token: '--duration-medium', value: '350ms', role: 'Panel close, toast' },
    duration_slow: { token: '--duration-slow', value: '400ms', role: 'Panel open, skeleton reveal' },
    ease: {
      token: '--ease',
      value: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
      role: 'Default ease',
    },
    ease_out: {
      token: '--ease-out',
      value: 'cubic-bezier(0.23, 1, 0.32, 1)',
      role: 'Exit / settle',
    },
    ease_in_out: {
      token: '--ease-in-out',
      value: 'cubic-bezier(0.77, 0, 0.175, 1)',
      role: 'Symmetric motion',
    },
    ease_drawer: {
      token: '--ease-drawer',
      value: 'cubic-bezier(0.32, 0.72, 0, 1)',
      role: 'Drawer / panel slide',
    },
    rules: [
      'Entrance: fadeUp 0.6s --ease-out, rising 12px from scale(0.98), with staggered delays (0.08s steps)',
      'Interactive settle: scale(0.97) at ~160ms --ease-out (Poise · adopted v0.1.1)',
      'Hover is gated: reading-card contact (rim heat, contact light) runs only under (hover: hover) and (pointer: fine), other hover motion under (hover: hover), so touch gets no fake hover (Poise · adopted v0.1.1)',
      'Wordmark mark: opacity breath only (~3.2s --ease-in-out); no blur, glow, or gradient decoration (Poise · adopted v0.1.1)',
      'prefers-reduced-motion: reduce is tiered: travel stops, fades and transitions of 200ms or less stay, motion demos play on request; sound defaults off (Poise · adopted v0.1.1)',
    ],
    entrance: {
      min_scale: { value: 0.9, description: 'Minimum entrance scale: never animate from scale(0)' },
      default_scale: { value: 0.95, description: 'Default entrance scale: scale + opacity, never scale(0)' },
    },
    stagger: {
      interval: { value: '30-80ms', description: 'Stagger between sequential items: lower bound 30ms' },
    },
    springs: {
      default: { damping: 1.0, response: 0.4, description: 'Default spring physics for natural motion' },
      momentum: { damping: 0.8, response: 0.3, description: 'Momentum spring for continued motion' },
    },
    ten_standards: [
      'Easing is deliberate: use contract cubicBezier tokens instead of bare CSS keywords',
      'Properties are explicit: never transition:all; name exact properties',
      'Entrances have opacity: animate from scale(0.9 to 0.97) + opacity, never scale(0)',
      'Keyboard is still: no motion on keyboard-initiated or 100+/day actions',
      'Layout is not animated: never animate width, height, margin, padding, top, left; use transform and opacity',
      'Touch is gated: :hover motion on touch-visible surfaces requires explicit gating',
      'Duration is bounded: UI animation stays at or below 300ms unless justified',
      'Reduced-motion is handled: every movement animation has a prefers-reduced-motion path',
      'Press is asymmetric: press and release use asymmetric timing',
      'Easing is never ease-in: no ease-in on any UI interaction; deceleration or custom curves only',
    ],
    anti_patterns_block: [
      'Using ease-in on any UI interaction',
      'Using transition: all instead of explicit properties',
      'Animating from scale(0) instead of scale(0.9-0.97) + opacity',
      'Animating on keyboard-initiated or 100+/day actions',
      'Animating layout properties: width, height, margin, padding, top, left',
      'Ungated :hover motion on touch-visible surfaces',
    ],
    anti_patterns_caution: [
      'UI animation duration exceeding 300ms without stated justification',
      'Using bare CSS easing keywords on deliberate animation',
      'Missing prefers-reduced-motion handling on movement animations',
      'Symmetric enter/exit timing on press-and-release or hold interactions',
    ],
  },
  interaction: {
    source_lab: 'Poise',
    adopted_in: '0.1.1',
    state_tokens: {
      hover_fill: {
        token: '--hover-fill',
        value: 'var(--surface-hover)',
        role: 'Interactive hover wash',
      },
      press_fill: {
        token: '--press-fill',
        value: 'var(--surface-soft)',
        role: 'Press / active fill',
      },
      focus_ring: {
        token: '--focus-ring',
        value: 'var(--signal-access)',
        role: 'Keyboard focus indicator color',
      },
    },
    rules: [
      'Wordmark mark may use opacity breath only; never blur, glow, or gradient decoration',
      'Interactive press settle: scale(0.97) at ~160ms with --ease-out',
      'Sound preference key designesy:sound; Designesy owns preference; audio engine only applies it',
      'Reduced motion disables non-essential animation and defaults sound off',
      'Hover translation only under fine pointer + hover-capable media',
      'Public product names stay human and premium; internal token names may differ',
      'If the response is louder than the action, it fails',
    ],
    verification: [
      'https://www.designesy.org/labs/poise',
      'https://www.designesy.org/review/poise',
      'https://www.designesy.org/review/poise/keyboard',
    ],
  },
  takt: {
    source_lab: 'Takt',
    adopted_in: '0.1.2',
    rules: [
      'Concentric border radius: outerRadius = innerRadius + padding on every nested pair',
      'Press scale 0.96 on cells and buttons and 0.985 on cards and rows, never below 0.95',
      'Image outlines: 1px at 0.1 opacity, pure black in light mode, pure white in dark mode (never tinted neutrals)',
      'Minimum hit area: 44px for touch, 40px for desktop (extend with pseudo-element when needed)',
      'Stagger enter animations: ~80 to 100ms per semantic chunk; skip animation on page load',
      'Soften exits: small fixed translateY, softer than enter (no full-height collapse)',
      'Never use transition: all (every transition names its specific properties)',
      'Spare will-change: only transform, opacity, or filter (only when a stutter was observed)',
    ],
    verified_against: 'Live CSS audit (47,680 bytes): all transitions, scales, will-change, radii, outlines parsed',
    verification: [
      'https://www.designesy.org/labs/takt',
      'https://www.designesy.org/review/takt',
    ],
    unverified: [
      'Image outline rule: no image surfaces on designesy.org yet',
      'Mobile hit area 44px unverified; desktop 40px confirmed',
    ],
  },
  cadence: {
    source_lab: 'Cadence',
    adopted_in: '0.1.3',
    rules: [
      'Font smoothing on root: -webkit-font-smoothing: antialiased + -moz-osx-font-smoothing: grayscale',
      'Rem-based scale: every text size is a rem multiple of the 16px root (never px)',
      'Line-height by role: headings 1.05 to 1.1, body 1.5 to 1.6, display 1 (never a single global line-height)',
      'Tracking by size: negative for headings (-0.02 to -0.04em), positive for labels (0.03 to 0.18em), zero for body',
      'Cap the measure: body text 520 to 580px max, layout shell 1080px (text wider than 75ch loses readers)',
      'Wrap deliberately: text-wrap: balance on headings, text-wrap: pretty on body',
      'Tabular numbers: font-variant-numeric: tabular-nums for all data, stats, and numerical tables',
      'Selection: ::selection styled with a token color (never default browser blue)',
      'user-select: none on UI chrome (buttons, labels, meta); body text stays selectable',
      '16px input floor on mobile: inputs never below 16px to avoid iOS auto-zoom',
      'Three faces, no decorative display fonts: Fraunces for headlines, Schibsted Grotesk for interface and reading, Atkinson Hyperlegible Mono for data (amended from the v0.1.3 system-stack rule; the mono face changed in v0.4.5)',
    ],
    verified_against: 'Live CSS audit (48,755 bytes): font smoothing, line-heights, letter-spacing, text-wrap, tabular-nums, ::selection, user-select, rem scale, font-synthesis, text-underline-position, text-decoration-skip-ink, logical inline properties all parsed',
    verification: [
      'https://www.designesy.org/labs/cadence',
      'https://www.designesy.org/review/cadence',
    ],
    unverified: [
      'Block-axis logical properties (margin-block-start/end) not yet migrated; only inline-axis (margin-inline, padding-inline) is done',
      'border-left decorative accents not yet migrated to border-inline-start; the visual regression risk needs testing',
      'inset left/right positioning not yet migrated to inset-inline; absolute positioning needs case-by-case review',
    ],
  },
  typography: {
    font_stacks: {
      sans: {
        token: '--sans',
        value:
          "var(--font-sans), -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, Helvetica, sans-serif",
        role: "Primary UI and body stack: Schibsted Grotesk, self-hosted at build time via next/font (--font-sans). A newsroom-commissioned grotesque drawn for sustained reading, chosen to share Fraunces's editorial register. Replaced Geist 2026-09-16 (anti-slop rule S1 flags geist as an overused family). System fonts cover fallback.",
      },
      serif: {
        token: '--serif',
        value:
          "var(--font-display), 'Iowan Old Style', 'Palatino Linotype', 'Times New Roman', serif",
        role: 'Editorial serif for headlines, the cue for trust and authority. Fraunces, self-hosted at build time via next/font (--font-display), with opsz + SOFT + WONK axes.',
      },
      display: {
        token: '--display',
        value: 'var(--serif)',
        role: 'Display/headline face: Fraunces (aliased to --serif). Hybrid system: serif headlines + sans UI.',
      },
      mono: {
        token: '--mono',
        value:
          "var(--font-mono), ui-monospace, 'SF Mono', 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, monospace",
        role: "Mono stack for labels, URLs, timestamps, score units, check IDs and token names: Atkinson Hyperlegible Mono, self-hosted at build time via next/font (--font-mono). The Braille Institute's low-vision face (SIL OFL 1.1): every confusable pair (0/O, 1/l/I, 5/S, 8/B) is drawn distinct, which is what a host, a check ID or a score needs, since none can be guessed from context. Replaced Geist Mono in v0.4.5 (2026-10-12). Its advance is 0.632em (Geist Mono 0.6em), so tight mono surfaces were re-fitted for the 5.3% wider run.",
      },
    },
    body: '16px / 1.55, Schibsted Grotesk (system sans fallback for other scripts)',
    headings: 'Fraunces Variable, weight 700, line-height 1.08, letter-spacing -0.02em',
    hero_wordmark: 'clamp(3.2rem, 3.2rem + 2.5vw, 5.5rem) (--text-wordmark-hero), weight 800, tracking -0.04em',
    eyebrows:
      '--text-label (0.8rem), weight 600, uppercase, letter-spacing 0.18em, muted-dim',
    lede: '1.1 to 1.5rem, weight 500, ink: one clear claim',
    supporting_note: '--text-body (1rem), muted, max-width ~520 to 580px',
    rule: 'Hybrid system: Fraunces serif for headlines (authority), Schibsted Grotesk for interface and reading (precision), Atkinson Hyperlegible Mono for data (systems). Three faces and no more; no single-sans: the 2026 anti-pattern.',
    scale: {
      rule: 'Major Third (x1.25) on a 16px root, no two adjacent steps closer than 25%: each step is 1.25 times the one below, 1.25^n rem rounded to three decimals. Text sizes come from these six tokens; below --text-lead, hierarchy comes from weight and colour, not more sizes. --text-label is the floor for all text, mono uppercase included. Display titles keep their fluid clamp() sizes. A fixed-size graphic whose words also reach assistive technology (the live badge, the role="img" instrument drawings) is exempt from the floor.',
      label: {
        token: '--text-label',
        value: '0.8rem',
        role: 'Labels, meta, captions and mono uppercase (12.8px, tracked 0.06 to 0.08em). The floor: no text is smaller.',
      },
      body: {
        token: '--text-body',
        value: '1rem',
        role: 'Reading and interface text (16px), and the floor for reading text.',
      },
      lead: {
        token: '--text-lead',
        value: '1.25rem',
        role: 'Lead paragraphs, card titles and secondary readouts (20px).',
      },
      h3: {
        token: '--text-h3',
        value: '1.563rem',
        role: 'Third-level headings (25px).',
      },
      h2: {
        token: '--text-h2',
        value: '1.953rem',
        role: 'Second-level headings (31.25px).',
      },
      h1: {
        token: '--text-h1',
        value: '2.441rem',
        role: 'The in-content h1 floor (39px). Page titles use the display clamp, Fraunces 700.',
      },
    },
    // Fluid sizes as shipped (v0.4.7): each role's token holds the exact
    // clamp() its rules use, with the two ends it reaches (narrow and wide,
    // at a 16px root) and the rules that read it.
    fluid: {
      title: {
        token: '--text-title',
        value: 'clamp(2rem, 1.45rem + 2.9vw, 4.25rem)',
        role: 'Page titles',
        narrow: '32px',
        wide: '68px',
        selectors: ['globals.css .surface-title', 'engine.css .eg-title'],
      },
      lede: {
        token: '--text-lede',
        value: 'clamp(1.05rem, 1rem + 0.3vw, 1.2rem)',
        role: 'Page ledes and the home hero\'s sub-line',
        narrow: '16.8px',
        wide: '19.2px',
        selectors: ['globals.css .surface-lede', 'home.css .home .hero-sub'],
      },
      thesis: {
        token: '--text-thesis',
        value: 'clamp(1.06rem, 1rem + 0.35vw, 1.24rem)',
        role: 'The engine page\'s thesis line',
        narrow: '16.96px',
        wide: '19.84px',
        selectors: ['engine.css .eg-thesis'],
      },
      sub: {
        token: '--text-sub',
        value: 'clamp(1rem, 1rem + 0.1vw, 1.1rem)',
        role: 'The hero sub-line',
        narrow: '16px',
        wide: '17.6px',
        selectors: ['home.css .hero-sub'],
      },
      card_title: {
        token: '--text-card-title',
        value: 'clamp(1.3rem, 1.15rem + 0.75vw, 1.55rem)',
        role: 'Lab card titles',
        narrow: '20.8px',
        wide: '24.8px',
        selectors: ['globals.css .lab-card-title'],
      },
      run_title: {
        token: '--text-run-title',
        value: 'clamp(1.25rem, 1.15rem + 0.4vw, 1.5rem)',
        role: 'The empty-run title on the score page',
        narrow: '20px',
        wide: '24px',
        selectors: ['globals.css .score-empty-run-title'],
      },
      section: {
        token: '--text-section',
        value: 'clamp(1.875rem, 1.875rem + 1.1vw, 2.75rem)',
        role: 'Section titles',
        narrow: '30px',
        wide: '44px',
        selectors: ['home.css .section-title'],
      },
      home_section: {
        token: '--text-home-section',
        value: 'clamp(1.75rem, 1.1rem + 1.6vw, 2.441rem)',
        role: 'Home section headings',
        narrow: '28px',
        wide: '39.056px',
        selectors: ['home.css .home .home-title--section'],
      },
      statement: {
        token: '--text-statement',
        value: 'clamp(1.75rem, 1.1rem + 1.6vw, 2.441rem)',
        role: 'The home statement heading',
        narrow: '28px',
        wide: '39.056px',
        selectors: ['home.css .home .home-title--statement'],
      },
      compact: {
        token: '--text-compact',
        value: 'clamp(1.75rem, 1.1rem + 1.6vw, 2.441rem)',
        role: 'Compact home headings',
        narrow: '28px',
        wide: '39.056px',
        selectors: ['home.css .home .home-title--compact'],
      },
      hero: {
        token: '--text-hero',
        value: 'clamp(2.35rem, 2.35rem + 3.2vw, 4.9rem)',
        role: 'The hero display',
        narrow: '37.6px',
        wide: '78.4px',
        selectors: ['home.css .hero-display'],
      },
      hero_phone: {
        token: '--text-hero-phone',
        value: 'clamp(1.75rem, 1.4rem + 2.4vw, 3.2rem)',
        role: 'The hero display on phones',
        narrow: '28px',
        wide: '51.2px',
        selectors: ['home.css .hero-display (phone media query)'],
      },
      home_hero: {
        token: '--text-home-hero',
        value: 'clamp(2.375rem, 1.2rem + 3.6vw, 4.25rem)',
        role: 'The home hero display',
        narrow: '38px',
        wide: '68px',
        selectors: ['home.css .home .hero-display'],
      },
      home_hero_phone: {
        token: '--text-home-hero-phone',
        value: 'clamp(2.375rem, 1.2rem + 3.6vw, 4.25rem)',
        role: 'The home hero display at 560px and narrower',
        narrow: '38px',
        wide: '68px',
        selectors: ['home-lvl.css .home .hero-display (max-width 560px)'],
      },
      panel_title: {
        token: '--text-panel-title',
        value: 'clamp(1.55rem, 1.3rem + 1vw, 2.1rem)',
        role: 'Instrument panel headings',
        narrow: '24.8px',
        wide: '33.6px',
        selectors: ['engine.css .eg-h2'],
      },
      readout: {
        token: '--text-readout',
        value: 'clamp(2.441rem, 1.5rem + 2.5vw, 3.25rem)',
        role: 'The grade numeral on the readout scale',
        narrow: '39.06px',
        wide: '52px',
        selectors: ['globals.css .rs-readout'],
      },
      console_grade: {
        token: '--text-console-grade',
        value: 'clamp(1.75rem, 1.1rem + 1.6vw, 2.441rem)',
        role: 'The grade in the home verify console',
        narrow: '28px',
        wide: '39.056px',
        selectors: ['home-lvl.css .vc-grade'],
      },
      engine_grade: {
        token: '--text-engine-grade',
        value: 'clamp(2.441rem, 2.8rem + 1.5vw, 3.6rem)',
        role: 'The grade in the score instrument',
        narrow: '39.06px',
        wide: '57.6px',
        selectors: ['engine.css .eg-grade'],
      },
      figure: {
        token: '--text-figure',
        value: 'clamp(2.5rem, 2.1rem + 0.6vw, 3rem)',
        role: 'Key figures on contract pages',
        narrow: '40px',
        wide: '48px',
        selectors: ['contracts.css .kv-figure-num'],
      },
      fidelity: {
        token: '--text-fidelity',
        value: 'clamp(1.5rem, min(1.6rem + 9cqi, 18.519cqi - 0.556rem), 4.25rem)',
        role: 'The contract fidelity numeral, sized to its container',
        narrow: '24px',
        wide: '68px',
        selectors: ['score/contract/contract.css .cf-num'],
      },
      fidelity_null: {
        token: '--text-fidelity-null',
        value: 'clamp(1.5rem, 1.2rem + 3cqi, 2.1rem)',
        role: 'The contract readout when there is no score',
        narrow: '24px',
        wide: '33.6px',
        selectors: ['score/contract/contract.css .cf-null'],
      },
      stat: {
        token: '--text-stat',
        value: 'clamp(0.9375rem, 4.6cqi, 1.625rem)',
        role: 'Data stats, sized to their container',
        narrow: '15px',
        wide: '26px',
        selectors: ['data.css .dx-stats dd'],
      },
      stat_solo: {
        token: '--text-stat-solo',
        value: 'clamp(1.5rem, 5vw, 1.625rem)',
        role: 'A data stat with no unit line',
        narrow: '24px',
        wide: '26px',
        selectors: ['data.css .dx-stats:not(:has(dd small)) dd', 'data.css .dx-stats-rail dd'],
      },
      orb_title: {
        token: '--text-orb-title',
        value: 'clamp(2.25rem, 2rem + 1.4vw, 3.5rem)',
        role: 'The Orb lab\'s hero title',
        narrow: '36px',
        wide: '56px',
        selectors: ['labs/poise/orb/orb.css .orb-hero-title'],
      },
      wordmark: {
        token: '--text-wordmark',
        value: 'clamp(2.4rem, 2.4rem + 1.8vw, 3.8rem)',
        role: 'The Poise lab wordmark',
        narrow: '38.4px',
        wide: '60.8px',
        selectors: ['labs/poise/poise.css .poise-wordmark'],
      },
      wordmark_demo: {
        token: '--text-wordmark-demo',
        value: 'clamp(1.8rem, 1.8rem + 1.3vw, 2.8rem)',
        role: 'The Poise wordmark in a demo cell',
        narrow: '28.8px',
        wide: '44.8px',
        selectors: ['globals.css .demo-cell .poise-wordmark'],
      },
      wordmark_hero: {
        token: '--text-wordmark-hero',
        value: 'clamp(3.2rem, 3.2rem + 2.5vw, 5.5rem)',
        role: 'The Poise lab\'s hero wordmark',
        narrow: '51.2px',
        wide: '88px',
        selectors: ['labs/poise/poise.css .wordmark-hero'],
      },
    },
    // Line heights as shipped (v0.4.7): a bare ratio per role. heading and
    // body are the values `headings` and `body` above state in prose.
    leading: {
      numeral: { token: '--leading-numeral', value: '0.9', role: 'Grade and score numerals, set solid' },
      single: { token: '--leading-single', value: '1', role: 'Single-line interface text: triggers, icon glyphs, compact buttons' },
      title: { token: '--leading-title', value: '1.02', role: 'Page titles and the hero display, set nearly solid' },
      display: { token: '--leading-display', value: '1.06', role: 'The hero display on phones' },
      heading: { token: '--leading-heading', value: '1.08', role: 'Headings' },
      figure: { token: '--leading-figure', value: '1.1', role: 'Short display figures: index names and instrument tile grades' },
      step: { token: '--leading-step', value: '1.12', role: 'Step titles in the home inspect sequence' },
      segment: { token: '--leading-segment', value: '1.15', role: 'Options in a segmented control' },
      tight: { token: '--leading-tight', value: '1.2', role: 'Navigation links, tallies and action buttons that can wrap' },
      snug: { token: '--leading-snug', value: '1.25', role: 'Short titles on empty states' },
      compact: { token: '--leading-compact', value: '1.3', role: 'Short headings in lists and prompt cards' },
      card: { token: '--leading-card', value: '1.35', role: 'Card titles and small section headings' },
      cell_title: { token: '--leading-cell-title', value: '1.38', role: 'Titles in result cells' },
      lede: { token: '--leading-lede', value: '1.4', role: 'Ledes and keyboard hints' },
      cell_meta: { token: '--leading-cell-meta', value: '1.42', role: 'Meta lines in result cells and the verdict line' },
      meta: { token: '--leading-meta', value: '1.45', role: 'Secondary text: descriptions, row meta, side details' },
      prose: { token: '--leading-prose', value: '1.5', role: 'Definitions and checklists' },
      body: { token: '--leading-body', value: '1.55', role: 'Body text' },
      note: { token: '--leading-note', value: '1.6', role: 'Supporting notes and principle paragraphs' },
      reading: { token: '--leading-reading', value: '1.65', role: 'Long-form paragraphs on the brand, data and engine pages' },
      figure_tight: { token: '--leading-figure-tight', value: '1.05', role: 'Prices, type specimens and the empty contract readout' },
      fidelity: { token: '--leading-fidelity', value: '0.92', role: 'The contract fidelity numeral' },
    },
    cadence_adopted: 'v0.1.3: font smoothing on root, rem-based scale, line-height by role, tracking by size, measure cap, text-wrap balance+pretty, tabular numbers, ::selection with --signal, user-select on UI chrome, 16px input floor',
    font_synthesis: 'none set on :root: prevents fake browser weights (fixed 2026-07-15)',
    text_underline_position: 'from-font set on :root: aligns underlines to font metrics (fixed 2026-07-15)',
    text_decoration_skip_ink: 'auto set on :root: skips descenders for readability (fixed 2026-07-15)',
  },
  acoustic: {
    adopted_in: '0.3.0',
    engine: 'Cuelume v0.2.2 (MIT)',
    preference_key: 'designesy:sound',
    reduced_motion_proxy: true,
    token_type: 'Custom $type: sound via $extensions.designesy; net-new relative to W3C DTCG 2025.10',
    cues: [
      { token: '--cue:brand', cue: 'sparkle', role: 'Brand wordmark contact' },
      { token: '--cue:nav', cue: 'tick', role: 'Navigation and wayfinding' },
      { token: '--cue:invite', cue: 'chime', role: 'Primary invitation / machine surfaces' },
      { token: '--cue:action', cue: 'press', role: 'Pointer-down on actionable surfaces' },
      { token: '--cue:resolve', cue: 'release', role: 'Pointer-up default resolve' },
      { token: '--cue:complete', cue: 'success', role: 'High-value resolve' },
      { token: '--cue:reveal', cue: 'bloom', role: 'Content / experiment reveal' },
      { token: '--cue:list', cue: 'whisper', role: 'Dense list / surface scan' },
      { token: '--cue:switch', cue: 'toggle', role: 'State toggle' },
      { token: '--cue:contact', cue: 'droplet', role: 'Contact / outbound mail' },
    ],
    mapping_rules: [
      'Brand marks earn sparkle: hero wordmark, topbar logo, footer mark',
      'One primary cue family per role: do not randomize per page',
      'Hover sounds are fine-pointer only; touch maps hover cue to single tap',
      'No ambient audio: Cuelume is interaction-only',
      'No focus sounds: sounds fire on pointer and click, never on focus',
      'Every cue must trace to the acoustic token document',
    ],
  },
  semantic: {
    surface_roles:
      'paper = page void · surface = default panel · surface-raised = hover/emphasis · surface-soft = quiet note · surface-hover = interactive wash',
    line_roles:
      'line = default structure · line-strong = active/emphasis · line-faint = quiet subdivision',
    accent_roles:
      'signal = brand action and wordmark mark · signal-light = hover/focus · signal-dim = badge/wash · activation = reserved highlight · signal-glow/signal-gradient = border/focus effects only (never button fill)',
    status_roles: 'ok = pass · warn = warn · error = fail',
    state_roles:
      'hover-fill = interactive hover wash · press-fill = press/active fill · focus-ring = keyboard focus indicator',
    type_roles:
      'ink = primary claim · muted = supporting body · muted-dim = eyebrows, meta, footers',
    local_scope_aliases: {
      fg: {
        token: '--fg',
        value: 'var(--signal-access)',
        role: 'Local-scope alias for search-match highlight text in cmdk (alias of --signal-access)',
        added_in: '0.4.0-drift-2026-08-12',
      },
      text: {
        token: '--text',
        value: 'var(--ink)',
        role: 'Local-scope alias for default body text where callers expected a separate name (alias of --ink)',
        added_in: '0.4.0-drift-2026-08-12',
      },
      ink_soft: {
        token: '--ink-soft',
        value: 'var(--muted-dim)',
        role: 'Local-scope alias for dimmed ink used in tertiary meta (hero proof caveat): alias of --muted-dim',
        added_in: '0.4.0-drift-2026-08-12',
      },
      surface_2: {
        token: '--surface-2',
        value: 'var(--surface-raised)',
        role: 'Local-scope alias for intermediate surface tier (tab-active state): alias of --surface-raised',
        added_in: '0.4.0-drift-2026-08-12',
      },
      motion_short: {
        token: '--motion-short',
        value: 'var(--duration-quick)',
        role: 'Local-scope alias for quick micro-motion duration (150ms): alias of --duration-quick',
        added_in: '0.4.0-drift-2026-08-12',
      },
      ease_quiet: {
        token: '--ease-quiet',
        value: 'cubic-bezier(0.4, 0, 0.2, 1)',
        role: 'Local-scope alias for softer ease used in muted-motion transitions (Material Design standard curve)',
        added_in: '0.4.0-drift-2026-08-12',
      },
    },
  },
  copywriting: {
    adopted_in: '0.4.0',
    source_signal: 'detail.design Copywriting discipline gap + NN/g, Polaris, IBM Carbon, Microsoft Fluent, Apple HIG, Atlassian research',
    principles: [
      // ── Button text (codifiable — checks v38, v39) ──────────────────────
      'Button copy is a verb phrase (or a recognized single-word command), never a bare noun: "Save changes" not "Changes", "Delete file" not "File"',
      'Button text is ≤ 4 words; articles (a/an/the) removed for scannability',
      'Generic confirmation labels (OK, Submit, Continue, Yes/No) are rejected for confirmation dialogs: the label must state the action',
      'Commands that open a further-input dialog end with an ellipsis (…); immediate commands do not',
      // ── Error messages (codifiable subset — structural check) ───────────
      'Error messages state what happened, what to do, and what to expect next, beyond a bare "An error occurred"',
      'Error messages use plain language: no jargon, no exposed error codes, no blame words (invalid, illegal, incorrect)',
      'Error messages don\'t overapologize and don\'t introduce "we/us" unless the system caused the error',
      // ── Empty states (codifiable — structural check) ─────────────────────
      'Empty states offer a clear next action (a button or link with a verb) alongside the message',
      // ── Link text (codifiable — check v40) ───────────────────────────────
      'Link text describes the destination; never bare "click here / learn more / read more / here"',
      // ── General microcopy (codifiable — check v41) ───────────────────────
      'All UI text uses sentence case, never title case or ALL CAPS (except eyebrows, per the typography contract)',
      'No trailing period on buttons, labels, radio/checkbox text, tab text; periods only on full sentences (tooltips, error bodies, dialog bodies)',
      'Active voice, except when the system is the subject of an error',
      'Second person (you/your) for user-facing copy; "I/me" never used for the app\'s voice; "we" only when the system is the actor',
      'No "please / thank you" in standard UI, except when the user is genuinely inconvenienced',
      // ── Voice & tone (governance — not automated) ────────────────────────
      'Voice is constant; tone adapts to the user\'s emotional state: error tone is economical and direct, never humorous',
      'Don\'t blame the user: error messages describe the problem and the fix, never the user\'s mistake',
    ],
    verification: [
      'v38: Button text is a verb phrase or recognized command (not a bare noun)',
      'v39: No trailing period on button text, labels, or tab text',
      'v40: Link text is descriptive (not bare "click here", "learn more", "here")',
      'v41: No ALL CAPS UI text (except eyebrow labels per typography contract)',
    ],
    governance: [
      'Error message completeness (what happened + what to do + what to expect): human review using NN/g 12-guideline rubric',
      'Empty-state next-action presence: human review if no automated DOM check',
      'Voice and tone consistency: human review against Mailchimp-style voice-and-tone guide',
      'Consistency map: one canonical label per action across the product (no "Sign in" vs "Log in")',
    ],
    tooling: [
      'Vale (errata-ai/vale): YAML-rule prose linter; ships Microsoft Writing Style Guide + Google Developer Docs Style Guide implementations',
      'textlint: pluggable rule engine for custom checks (button verb phrase, label ≤ 4 words, no trailing period)',
      'alex: inclusive/insensitive-language linter for the blame-words subset',
    ],
  },
  components: [
    {
      name: 'Primary button',
      states:
        'default signal fill · hover signal-light · active scale(0.97) · focus-visible 2px signal-light',
    },
    {
      name: 'Ghost button',
      states:
        'transparent + line-strong · hover surface-hover · active scale(0.97)',
    },
    {
      name: 'Nav link',
      states:
        'muted · hover ink + surface-hover · sticky topbar blur when scrolled',
    },
    {
      name: 'Card / pillar',
      states:
        'reading material (--mat-reading) + top-lit rim + elev-1 · fine-pointer hover heats the rim and adds contact light, no lift · active scale(0.99)',
    },
    {
      name: 'Sound toggle',
      states:
        'switch with a visible Sound label and an On/Off state word · aria-pressed sync · Cuelume setEnabled(true|false)',
    },
    {
      name: 'Definition block',
      states:
        'reading material + top-lit rim + elev-1 · a copyable one heats its rim and draws a 3px signal edge on hover, focus or copy · label 12px uppercase muted',
    },
  ],
  accessibility: [
    'html lang="en"; meaningful page titles via metadata template',
    'Focus-visible: a 2px solid outline on every control, --signal-light at a 3px offset over a --signal-dim halo by default; cards and dense lists tune the offset, and reading cards draw it in --signal-access',
    'Sound control is named by its visible label and exposes aria-pressed',
    'Decorative glyphs use aria-hidden where text is already labeled',
    'Prefer semantic landmarks: sticky header, main, footer',
    'Do not rely on color alone for state',
    'Respect prefers-reduced-motion, tiered: travel stops, opacity fades and transitions of 200ms or less stay, and a motion demo plays on request',
    'Scroll padding-top 4.5rem (72px) for sticky topbar anchors',
  ],
  anti_patterns: [
    'Glowing blobs, random gradients, or sparkle decoration',
    'Hard-coded hex in components when a role token exists',
    'Using --activation as general decoration',
    'Publishing taste language without operational rules',
    'Multiple simultaneous accent colors competing with --signal',
    'Touch targets under ~32px',
    'Animation that cannot be reduced',
    'Public product names that sound like research demos or AI jargon',
    'Button text that is a bare noun without a verb ("Settings" alone for a destructive action)',
    'Generic error messages ("An error occurred", "Something went wrong") with no remediation',
    'Link text that is "click here", "learn more", "read more", or "here" without destination context',
    'ALL CAPS body text or button text (except eyebrow labels per typography contract)',
  ],
  implementation: [
    'Single live token source of truth: no secondary theme framework',
    'Server-rendered by default; client only for sound, bind, and preference controls',
    'metadataBase is https://www.designesy.org (apex redirects); public label is Designesy',
    'Interaction audio via Cuelume with middle-click guard',
    'Sitemap and robots follow standard site conventions',
    'Production deploys from the main branch',
    'Drift rule: every new public UI change cites a contract token or open tension',
  ],
  verification: [
    'Token values match the live site :root foundation',
    'Routes render without horizontal overflow at 375px, 720px, 860px, 1080px+',
    'Primary interactive elements show focus-visible rings',
    'Sound toggle flips aria-pressed and applies the audio preference',
    'prefers-reduced-motion disables entrance and wordmark breath',
    'Contrast remains readable for ink, muted, and accent on paper',
    'No public surface displays internal control-plane naming',
    'Poise interaction rules match live /labs/poise and contract.interaction',
    'Poise keyboard-path verification remains published and current',
    'Takt interface-feel rules match live CSS and contract.takt',
    'No transition:all in the live stylesheet',
    'will-change restricted to transform and opacity only',
    'Press scale 0.96 on cells, 0.985 on cards/rows, both above the 0.95 floor',
    'Cadence typography rules match live CSS and contract.cadence',
    'Font smoothing: antialiased + grayscale on :root confirmed',
    'Rem-based scale: all text sizes in rem, root at 16px confirmed',
    'Line-height by role: headings 1.08, body 1.55 confirmed',
    'text-wrap: balance + pretty both present in live CSS',
    'tabular-nums: 8 instances across the live CSS',
    '::selection styled with var(--signal) instead of the browser default',
    'Core Web Vitals plausible: LCP < 2.5s, INP < 200ms, CLS < 0.1 (Taste Skill pre-flight)',
    'Primary button text passes WCAG AA 4.5:1 contrast against --signal fill (Taste Skill pre-flight)',
    'Duration tokens --duration-quick through --duration-slow present in :root (transitions.dev cross-ref)',
    'Button text is a verb phrase or recognized command, never a bare noun (copywriting v38)',
    'No trailing period on button text, labels, or tab text (copywriting v39)',
    'Link text is descriptive, never bare "click here", "learn more", "here" (copywriting v40)',
    'No ALL CAPS UI text except eyebrow labels (copywriting v41)',
  ],
  // The checks the engine runs, enumerated from its own registry
  // (lib/check-definitions), so this export and /api/score cannot disagree.
  // `verification` above is the human checklist and names few checks by id;
  // this is the machine list an agent or a CI gate can bind to.
  verification_checks: {
    count: ENGINE_CHECK_COUNT,
    scored: ENGINE_SCORED_CHECK_COUNT,
    manual: ENGINE_MANUAL_CHECK_COUNT,
    engine_version: ENGINE_VERSION,
    endpoint: 'https://www.designesy.org/api/score',
    category_weights: CATEGORY_WEIGHTS,
    checks: CHECKS.map(({ id, item, category, type, threshold, pass, fail, warn, ceiling, weight }) => ({
      id,
      item,
      category,
      type,
      threshold,
      pass,
      fail,
      warn,
      ceiling,
      weight,
    })),
  },
  open_tensions: [
    'Light theme is partly contracted: materials, field and instrument tokens carry light values, the color roles do not; the dark technical foundation is provisional',
    '--activation exists but has limited public surface usage',
    'Four ways cards keep their flat line borders, no elevation and their hover tilt; whether they take the rim, --elev-3 and a floor pool is still open',
    'Two score controls (the action button and the engine tile) still rise 1px on hover, outside the no-lift rule',
    'The row and check-cell arrows nudge under (hover: hover) alone, without the fine-pointer gate Poise asks for',
    'Human contract page and machine export remain dual sources until a single generator owns both',
    'Keyboard-path verification packets cover Poise only; other public routes have none yet',
    'Inline-axis logical properties (margin-inline, padding-inline) applied; block-axis and border-inline remain physical (Cadence partial migration)',
    'Block-axis logical properties (margin-block-start/end) not yet migrated; only inline-axis is done',
    'border-left decorative accents not yet migrated to border-inline-start; the visual regression risk needs testing',
  ],
  adoption_history: [
    {
      version: '0.1.0',
      date: '2026-07-12',
      summary: 'First public design system contract: tokens, motion, components, verification',
    },
    {
      version: '0.1.1',
      date: '2026-07-12',
      summary:
        'Adopted Lab One · Poise interaction rules: wordmark breath, press settle, sound preference, reduced motion, hover media, naming discipline',
      from_lab: 'Poise',
      evidence: [
        'https://www.designesy.org/labs/poise',
        'https://www.designesy.org/review/poise',
        'https://www.designesy.org/review/poise/keyboard',
      ],
    },
    {
      version: '0.1.2',
      date: '2026-07-13',
      summary:
        'Adopted Lab Two · Takt interface-feel rules: concentric radii, press scale (0.96/0.985), image outlines, hit area floor, stagger rhythm, no transition:all, spare will-change. Rules compiled from external design intelligence (Amicro, Krehel /better-ui, /better-accessibility for hit area floors) and verified on live CSS.',
      from_lab: 'Takt',
      evidence: [
        'https://www.designesy.org/labs/takt',
        'https://www.designesy.org/review/takt',
      ],
    },
    {
      version: '0.1.3',
      date: '2026-07-13',
      summary:
        'Adopted Lab Three · Cadence typography rules: font smoothing on root, rem-based scale, line-height by role, tracking by size, measure cap, text-wrap balance+pretty, tabular numbers, ::selection with --signal, user-select on UI chrome, 16px input floor. Rules compiled from external typography intelligence (Krehel /better-typography, /better-layout for reading order and measure) and verified on live CSS. Three open tensions documented: font-synthesis, logical properties, underline-from-font.',
      from_lab: 'Cadence',
      evidence: [
        'https://www.designesy.org/labs/cadence',
        'https://www.designesy.org/review/cadence',
      ],
    },
    {
      version: '0.1.4',
      date: '2026-07-13',
      summary:
        'Adopted duration scale (transitions.dev cross-ref), Core Web Vitals + button contrast verification (Taste Skill gap audit), anti-rationalization methodology (agent-skills pattern). Duration tokens --duration-quick (150ms) through --duration-slow (400ms) added to :root. Three external ingests added to provenance: agent-skills (Osmani), Taste Skill (Leon), transitions.dev (Antalik). No lab source: this is a direct contract refinement from external source ingests.',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/contracts/skill',
      ],
    },
    {
      version: '0.3.0',
      date: '2026-07-15',
      summary:
        'Reconciled with on-disk core contract v0.4.0. Spring physics tokens added (default + momentum). Full acoustic cue enumeration added (19 cues via custom $type: sound). Ten Non-Negotiable Motion Standards added as §16. Motion anti-patterns formalized (6 block-on-sight + 4 caution). Entrance scale tokens added (min 0.9, default 0.95). Stagger interval token added (30ms lower bound). font-synthesis: none and text-underline-position: from-font confirmed fixed and removed from open tensions. W3C DTCG 2025.10 token format alignment documented.',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/contracts#design-system-contract',
      ],
    },
    {
      version: '0.4.0',
      date: '2026-07-30',
      summary:
        'Added copywriting section from detail.design gap source + NN/g, Polaris, IBM Carbon, Microsoft Fluent, Apple HIG, Atlassian research. 16 principles across button text, error messages, empty states, link text, general microcopy, and voice & tone. 4 codifiable principles become verification checks (v38 to v41): button verb phrase, no trailing period on buttons, descriptive link text, no ALL CAPS. 12 non-codifiable principles are governance. Tooling: Vale, textlint, alex. detail.design added to provenance as gap-signal source. 4 anti-patterns added (bare-noun buttons, generic errors, bare link text, ALL CAPS). Copywriting category weight: 8.',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.nngroup.com/articles/ui-copy/',
        'https://polaris.shopify.com/content/error-messages',
        'https://carbondesignsystem.com/guidelines/content/writing-style/',
        'https://learn.microsoft.com/en-us/windows/apps/design/style/writing-style',
        'https://detail.design',
      ],
    },
    {
      version: '0.4.1',
      date: '2026-09-28',
      summary:
        'Editorial revision. The contract text follows the public-copy rules: a colon or parentheses in place of em dashes, the positive claim in place of rhetorical negation pivots, and number ranges written with "to". No rule, value, token or check changed. The sibling contracts took the same pass and keep their versions.',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/changelog',
      ],
    },
    {
      version: '0.4.2',
      date: '2026-10-04',
      summary:
        'Alignment pass. One shell edge at every width so the header, the wrappers and the footer share the content edges; a 12-column grid with a named 7|5 seam for the instrument and page layouts; the material, elevation and floor recipes as tokens instead of per-component values; the accessibility tint tokens and the `--signal-text` text-safe role the WCAG 2.2 AA pass required; and the reduced-motion tiering reworded to state what it now does (movement stops, fades and short transitions stay). Adds public tokens; removes no check.',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/contracts/a11y.json',
        'https://www.designesy.org/changelog',
      ],
    },
    {
      version: '0.4.3',
      date: '2026-10-09',
      summary:
        'Text-contrast pass. A rendered sweep of every public page in both themes found 230 text elements under WCAG AA in the light theme and 11 in the dark, nearly all a colour meant for marks used as text. Every status, grade and activation hue now has a text token, --<hue>-ink: equal to the hue in the dark theme and mixed toward --ink in oklab in the light theme (--warn-ink, --ok-ink, --error-ink, --grade-a-ink to --grade-f-ink, --activation-ink), each at least 4.5:1 on paper, surface, raised and lifted. Light --muted-dim moves from #70707a to #686872. Hues stay for dots, bars, borders and tints. No check, weight or verdict changed.',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/changelog',
      ],
    },
    {
      version: '0.4.4',
      date: '2026-10-11',
      summary:
        'Identity v1 colour system. Azure #0A94FF replaces #0133cb as --signal; light text, links, focus and selected states take Deep Azure #016ABB (--signal-access, --signal-deep); text on an Azure fill is ink #010102 (--paper-on-signal, 6.65:1); --paper-white #FFFFFF is the constant white for the increase-contrast ink, text on red fills and highlights. Activated Orange #F56B00 replaces #fecc34 (light text #B04D00). New tokens: --signal-deep, --signal-teal, --action, --on-action, --action-pressed, --paper-white. Grade D moves to rose (#FB7185 dark, #C9216C light; light text #BE1F67); the light grade text tokens are measured values, each at least 4.6:1 on paper, surface, raised and lifted. The instrument pass gradient and inspection head move to the Azure family. Shimmer stops, glows and light navy shadows move to Azure\'s 251 degree hue. No check, weight or verdict changed.',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
      ],
    },
    {
      version: '0.4.5',
      date: '2026-10-12',
      summary:
        "Type pass. Atkinson Hyperlegible Mono, the Braille Institute's low-vision face (SIL OFL 1.1), replaces Geist Mono as the mono face (--font-mono) for labels, URLs, timestamps, score units and code: every confusable pair (0/O, 1/l/I, 5/S, 8/B) is drawn distinct. Its advance is 0.632em against 0.6em, so tight mono surfaces were re-fitted. The type scale enters :root and the contract as six tokens on a Major Third (x1.25) over a 16px root, no two adjacent steps closer than 25%: --text-label 0.8rem (the floor for all text, mono uppercase included), --text-body 1rem, --text-lead 1.25rem, --text-h3 1.563rem, --text-h2 1.953rem, --text-h1 2.441rem. The eyebrow and supporting-note entries now name the label and body steps the site already sets. No check, weight or verdict changed.",
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/brand',
      ],
    },
    {
      version: '0.4.6',
      date: '2026-10-13',
      summary:
        "Verification check v46, type sizes come from the scale (engine 1.4.0). v16 asks for rem but cannot tell a rem on the type scale from one between steps; v46 reads the scale from the page's own :root type tokens (their values plus their median ratio) and judges every static rem or px font-size against it: off the scale when it sits more than 2.5% from every step, under the floor when it is smaller than the smallest type token. Deliberate fluid type, a clamp(), min() or max() that moves with a viewport or container unit, is accepted as written, and only its lower bound is held to the floor. WARN only. The registry grows from 44 to 45 checks, 42 of them scored. No weight or existing verdict changed.",
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/methodology',
      ],
    },
    {
      version: '0.4.7',
      date: '2026-10-15',
      summary:
        'The contract declares what the site ships. Eleven color-mix() tints of contract tokens join :root and the colors: the chip text (--ok-chip, --warn-chip, --error-chip), the chip edges (--ok-rim, --warn-rim, --error-rim), the Azure washes and their edge (--signal-wash, --signal-wash-raised, --signal-rim) and two surface states (--surface-selected, --surface-raised-hover). Each keeps the mix its rules wrote, so it follows its source tokens in both themes. The radius scale gains xs (2px) and full (9999px). Every fluid type size becomes a --text-<role> token holding the exact clamp() it ships (typography.fluid, 29 roles), and every line height a --leading-<role> ratio (typography.leading, 22 roles); the 16px line of the 12.8px label step stays a length, the same ratio as the 1.25 leading. The rules read the tokens, and nothing on screen moves but two: the copied button\'s edge reads --signal-rim (45% instead of 40%, and Deep Azure in the light theme), and the status badge, the score card category, the report check status, the mini cell mark and the matrix cell read --radius-sm (4px, were 3px). The hero_wordmark prose now states the clamp the site ships. --live is retired: no stylesheet declared or read it. No check, weight or verdict changed.',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/DESIGN.md',
      ],
    },
    {
      version: '0.4.8',
      date: '2026-12-05',
      summary:
        'Surface ladder and atmosphere pass. Dark surfaces lift off dead black onto a 4-step architectural charcoal ladder (--paper #07080B, --surface #0E1015, --surface-raised #14171F, --surface-lifted #181B22, with --muted-dim #848790 holding WCAG AA on paper, surface and raised). Light surfaces warm to studio mineral (--paper #F7F7F5, --surface #ffffff, --surface-raised #F2F2EE, --surface-lifted #ECECE8, with --muted-dim #62626C clearing 4.5:1 on all four surfaces). The 56px technical wireframe grid and body noise overlay give way to a single wide-radius directional OKLCH ambient light plane and quiet architectural border-x viewport rails. No check, weight or verdict changed.',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/DESIGN.md',
      ],
    },
    {
      version: '0.4.9',
      date: '2026-12-14',
      summary:
        'Obsidian dark ground restoration and motion subtraction. Dark surfaces return to the Obsidian ladder (--paper #010102, --surface #0a0a0c, --surface-raised #121216, --surface-lifted #16161b) while keeping dark --muted-dim #848790 (clearing 4.5:1 across all four dark planes) and the light studio mineral ladder (#F7F7F5 to #ECECE8). The fixed radial hero wash and matching topbar wash are removed so pages sit cleanly on the base ground. Secondary micro-effects (primary hover outer halo, button pseudo-element ring and sweep, nav link underline pseudo-element, card tap shake, and bouncy check scale) are removed or quieted to a 0.95 entry. No check, weight or verdict changed.',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/DESIGN.md',
        'https://www.designesy.org/changelog',
      ],
    },
    {
      version: '0.4.10',
      date: '2026-12-16',
      summary:
        'Status and grade colours follow identity v1, and no status or grade is yellow, lime or green. Pass takes Azure #0A94FF with grade A (light #016ABB, text #005AA0); a warning is an Activated Orange #F56B00 ring, the ember #B04D00 on light, and a filled Orange still means live; fail is grade F\'s red #ef4444 in dark. Grades run A Azure, B Light Azure #36A7FF (light #058ce2), C mid grey with an ink letter, D rose and F red. Status words pass, warn and fail on the engine pages are ink, with the colour on the lamp. The live badge letters and the shields colours recolour for every site that embeds them. --grade-b-light, --grade-d-glow, --text-metric and --text-report-grade, which no rendered element used, are retired. No check, weight or verdict changed.',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/DESIGN.md',
        'https://www.designesy.org/changelog',
      ],
    },
    {
      version: '0.4.11',
      date: '2026-12-24',
      summary:
        'Floor and mask token pass. Four tokens join :root and the contract: --floor-bounce (oklch(0.55 0.2 251)) and --floor-navy (rgb(1 40 76)) are the dark-theme signal-hued light and the light-theme navy shadow that --floor-pool and the verdict-card floor gradient mix at each stop alpha with color-mix(); --mask-opaque (#000) and --mask-mid (rgb(0 0 0 / 0.5)) are the topbar fade mask stops. The gradients and the mask read the tokens, and rendered output is unchanged. No check, weight or verdict changed.',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/DESIGN.md',
        'https://www.designesy.org/changelog',
      ],
    },
    {
      version: '0.4.12',
      date: '2026-12-27',
      summary:
        'Obsidian dark default and 4-rail architectural facelift pass (D195-D197). Dark canvas lifts to #050608 with #010102 recessed --well, #0B0D11 / #12151B / #191D25 surface steps, and rgba(255, 255, 255, 0.07) hairlines; Studio Mineral light pairs #F7F7F5 canvas, #FFFFFF surfaces, #EFEFED well, and rgba(15, 18, 24, 0.08) hairlines. Shell width moves to 1200px (4 shared-wall X-rails), topbar goes solid 64px, footer moves to 4 static columns, and home hero/section clamps guarantee mobile H1 (38px) > H2 (28px).',
      evidence: [
        'https://www.designesy.org/contracts/design-system.json',
        'https://www.designesy.org/DESIGN.md',
        'https://www.designesy.org/changelog',
      ],
    },
  ],
  promotion_candidates: {
    from_lab: null,
    target_version: null,
    status: 'none',
    rules: [] as readonly string[],
    note: 'No open promotion candidates. Poise rules adopted in v0.1.1. Takt rules adopted in v0.1.2. Cadence rules adopted in v0.1.3.',
  },
} as const;

export type DesignSystemContract = typeof designSystemContract;

/**
 * The contract version in DISPLAY form, for every surface that shows it.
 *
 * The contract object stores the bare semver (`'0.4.0'`); consumers display the
 * prefixed form (`'v0.4.0'`). Deriving here means a version bump is one edit in
 * one file, and it is impossible for /api/score, /api/score/checks, the docs,
 * the opengraph images and the hero to disagree about which contract they are
 * describing.
 *
 * Why this exists at all: the same string was written by hand in 65 files, 145
 * times. `api/score/route.ts` alone carried four `contractVersion: 'v0.4.0'`
 * literals in its response payloads -- machine-readable values a client may
 * gate on. One bump of the contract and those four keep reporting the old
 * version, so a caller would be told the engine scored against a contract it no
 * longer uses.
 *
 * NOT every occurrence of "v0.4.0" should become this. Four describe OTHER
 * SOFTWARE -- `@google/design.md` (a third-party package, three places) and a
 * Lottie-spec reference to `designesy-core.v0.4.0`. Wiring those here would
 * silently make a dependency's version track ours.
 */
export const CONTRACT_VERSION = 'v' + designSystemContract.version;
