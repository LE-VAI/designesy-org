// /changelog — contract changes organized by design dimension.
//
// Pattern from Artificial Analysis: "Designesy's changelog could be organized
// by dimension tabs: Tokens, Motion, Typography, Acoustic, Takt, Cadence,
// Verification, Components — mirroring how AA organizes by modality. Each
// contract version bump gets a changelog entry under the relevant dimension."
//
// The log reads newest first, with a live filter for each design dimension
// (changelog-filters.tsx). Each entry shows version, date, what changed,
// which checks were added/modified, and the rationale. The page sits on the
// Wave B surface system (waveb.css): unboxed rows, one hairline colour,
// radii 0 / 8px / 16px.

import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import '../waveb.css';
import './changelog.css';
import { ChangelogFilters, type FilterTab } from './changelog-filters';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { CONTRACT_VERSION, ENGINE_CHECK_COUNT } from '../hero-stats';
import { CATEGORY_WEIGHTS } from '../lib/check-definitions';
import { AgentActions } from '../lib/agent-actions';

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: 'Contract changelog',
  description:
    'Every contract change, newest first, with a filter for each design dimension. Track what was added, modified, and removed across versions: Tokens, Motion, Cadence, Accessibility, Takt, Poise, Acoustics, Copywriting, Identity, Security, Semantic, Verification.',
  path: '/changelog',
  ogTitle: 'Contract changelog · Designesy',
  ogDescription:
    'Design contract changes by dimension. Every version bump, every new check, every rule adoption, filterable by design dimension.',
  twitterDescription: 'Contract changelog · designesy.org/changelog',
});

// ── Dimensions ──────────────────────────────────────────────────────────────

type Dimension =
  | 'tokens'
  | 'motion'
  | 'cadence'
  | 'accessibility'
  | 'takt'
  | 'poise'
  | 'acoustics'
  | 'copywriting'
  | 'identity'
  | 'security'
  | 'semantic'
  | 'verification'
  | 'all';

const DIMENSION_LABELS: Record<Dimension, string> = {
  all: 'All dimensions',
  tokens: 'Tokens',
  motion: 'Motion',
  cadence: 'Cadence',
  accessibility: 'Accessibility',
  takt: 'Takt',
  poise: 'Poise',
  acoustics: 'Acoustics',
  copywriting: 'Copywriting',
  identity: 'Identity',
  security: 'Security',
  semantic: 'Semantic',
  verification: 'Verification',
};

// Every dimension value renders in the one colour (.changelog-dimension in
// changelog.css). Accessibility used to take --ok and Security --error, so an
// entry that ADDED a security check read as a failure: a category never
// borrows a state colour; its label names it.

// ── Category weight, stated as the engine applies it ─────────────────────────
// Weights are relative and sum to 117 (methodology): a category's share of the
// score is its weight over the total. Entries used to call a weight of 18 "18%"
// and a weight of 15 "the highest single category" beside the 18. Derived from
// CATEGORY_WEIGHTS, so a reweighting cannot leave the prose behind.
const WEIGHT_TOTAL = Object.values(CATEGORY_WEIGHTS).reduce((a, b) => a + b, 0);
const HEAVIEST = Math.max(...Object.values(CATEGORY_WEIGHTS));
function weightOf(category: string): string {
  const w = CATEGORY_WEIGHTS[category];
  const share = Math.round((w / WEIGHT_TOTAL) * 1000) / 10;
  return `Weight ${w} of ${WEIGHT_TOTAL} (${share}% of the score)${w === HEAVIEST ? ', the heaviest category' : ''}.`;
}

// ── Changelog entries ───────────────────────────────────────────────────────

interface ChangelogEntry {
  version: string;
  date: string;
  dimension: Dimension;
  change: 'added' | 'modified' | 'removed' | 'adopted' | 'deprecated';
  title: string;
  description: string;
  checks?: string[];
  rationale: string;
  source?: string;
}

const CHANGELOG: ChangelogEntry[] = [
  // ── v0.4.12: Obsidian dark default and the 4-rail facelift ──
  {
    version: 'v0.4.12',
    date: '2026-12-27',
    dimension: 'tokens',
    change: 'modified',
    title: 'Obsidian dark default and the 4-rail facelift',
    description:
      'The dark canvas lifts to #050608, with #010102 as the recessed --well, #0B0D11, #12151B and #191D25 as the surface steps, and rgba(255, 255, 255, 0.07) hairlines. Studio Mineral light pairs a #F7F7F5 canvas with #FFFFFF surfaces, an #EFEFED well and rgba(15, 18, 24, 0.08) hairlines. The shell moves to 1200px on four shared-wall rails, the topbar goes solid at 64px, the footer moves to four static columns, and the home hero and section clamps keep the mobile H1 (38px) above the H2 (28px).',
    rationale:
      'One canvas, one well and a short tonal ladder give every page the same planes to sit on, and four shared rails give every page the same edges. The check count stays 45.',
    source: 'Designesy design system contract v0.4.12 (D195 to D197)',
  },

  // ── v0.1.0 — Initial contract ──
  {
    version: 'v0.1.0',
    date: '2026-06-15',
    dimension: 'tokens',
    change: 'added',
    title: 'Initial token architecture checks',
    description:
      'Two scored checks for token presence: --paper foundation variable at :root, and token layer depth (primitive → semantic → component).',
    checks: ['v01', 'v02'],
    rationale:
      `Token architecture is the substrate: without a root surface variable and layered tokens, every other dimension is ad-hoc. ${weightOf('tokens')}`,
    source: 'Designesy design system contract v0.1.0',
  },
  {
    version: 'v0.1.0',
    date: '2026-06-15',
    dimension: 'motion',
    change: 'added',
    title: 'Initial motion hygiene checks',
    description:
      'Four checks: no transition:all, will-change restricted to transform/opacity, prefers-reduced-motion block present, duration tokens declared.',
    checks: ['v05', 'v06', 'v07', 'v08'],
    rationale:
      'Motion hygiene is the most violated dimension in the cohort. transition:all causes layout thrashing; missing reduced-motion is an accessibility failure.',
    source: 'Designesy design system contract v0.1.0',
  },
  {
    version: 'v0.1.0',
    date: '2026-06-15',
    dimension: 'accessibility',
    change: 'added',
    title: 'WCAG 2.2 AA primitives',
    description:
      'Six checks: contrast ratios, touch targets (44px), heading hierarchy, input font floor (16px), button-text contrast, forced-colors readiness.',
    checks: ['v11', 'v12', 'v13', 'v14', 'v15', 'v16'],
    rationale:
      `Accessibility carries the a11y floor: if this category scores below 60%, the overall grade is capped at C. ${weightOf('accessibility')}`,
    source: 'WCAG 2.2 AA, APCA contrast model',
  },
  {
    version: 'v0.1.0',
    date: '2026-06-15',
    dimension: 'identity',
    change: 'added',
    title: 'Document identity checks',
    description:
      'Two checks: semantic HTML landmarks (h1, title, meta description, main/header/nav) and AI-disclosure readiness per EU AI Act Art 50.',
    checks: ['v07', 'v34'],
    rationale:
      'Document identity is the machine-readable surface: without landmarks and meta, the page is opaque to both screen readers and AI agents.',
    source: 'EU AI Act Article 50, HTML landmark spec',
  },
  {
    version: 'v0.1.0',
    date: '2026-06-15',
    dimension: 'security',
    change: 'added',
    title: 'Unicode security check (UTS #39)',
    description:
      'One check: UTS #39 confusable detection in token names and CSS identifiers. Prevents Cyrillic/Greek homoglyph shadowing attacks.',
    checks: ['v36'],
    rationale:
      'Homoglyph attacks in CSS identifiers can spoof brand colors and redirect trust, and a linter that reads values does not read names.',
    source: 'Unicode Technical Standard #39',
  },
  {
    version: 'v0.1.0',
    date: '2026-06-15',
    dimension: 'verification',
    change: 'added',
    title: 'Deterministic 40-check engine',
    description:
      'The scoring engine itself: CSS extraction, :root custom property parsing, 40 checks across 14 weighted categories, A-F grade bands.',
    rationale:
      'The engine is the moat: deterministic, open, and reproducible. No LLM, no human judgment, no survey. The same engine scores every site identically.',
    source: 'Designesy engine v1.0',
  },

  // ── v0.1.1 — Poise adopted ──
  {
    version: 'v0.1.1',
    date: '2026-06-28',
    dimension: 'poise',
    change: 'adopted',
    title: 'Poise interaction rules adopted',
    description:
      'Lab One interaction rules promoted to contract: hover lifts with @media (hover: hover) guards, press settle scales, keyboard-path documentation, sound-toggle aria-pressed.',
    checks: ['v09', 'v10'],
    rationale:
      'Poise is interaction poise: the difference between a site that feels considered and one that feels janky. Hover guards prevent touch-device flash; press scales provide tactile feedback.',
    source: 'Lab One · Poise interaction experiments',
  },

  // ── v0.1.2 — Takt adopted ──
  {
    version: 'v0.1.2',
    date: '2026-07-05',
    dimension: 'takt',
    change: 'adopted',
    title: 'Takt interface-feel rules adopted',
    description:
      'Lab Two interface-feel rules promoted to contract: stagger enter animation-delays, soften exit transforms with ease-out, concentric border-radius sets. Named after the German word for precise, musical timing.',
    checks: ['v19', 'v20'],
    rationale:
      'Takt is the musicality of interaction: the timing and scaling that makes a press feel intentional. Press scales above the 0.95 floor: 0.96 cells, 0.985 cards, 0.995 surfaces.',
    source: 'Lab Two · Takt interface-feel experiments',
  },

  // ── v0.1.3 — Cadence adopted ──
  {
    version: 'v0.1.3',
    date: '2026-07-12',
    dimension: 'cadence',
    change: 'adopted',
    title: 'Cadence typography rules adopted',
    description:
      'Lab Three typography rules promoted to contract: font-smoothing, rem-based sizes, line-height, text-wrap (balance/pretty), tabular-nums, selection styling, font-synthesis, underline-position, skip-ink. 12 checks, the largest category.',
    checks: ['v14', 'v15', 'v16', 'v17', 'v18', 'v19', 'v20', 'v26', 'v28', 'x01', 'x02', 'x03'],
    rationale:
      `Cadence is typography rendering discipline: the difference between type that looks crisp and type that looks fuzzy. ${weightOf('cadence')} Most sites fail here because font-synthesis and text-wrap are rarely declared.`,
    source: 'Lab Three · Cadence typography experiments, NY Times editorial reference',
  },

  // ── v0.3.0 — Acoustics adopted ──
  {
    version: 'v0.3.0',
    date: '2026-07-20',
    dimension: 'acoustics',
    change: 'adopted',
    title: 'Acoustic mapping rules adopted',
    description:
      'Lab Four acoustic mapping rules promoted to contract: interaction sound synthesis via Web Audio API, acoustic tokens for press/hover/settle sounds, sound-toggle aria-pressed, reduced-motion tiering for acoustic events.',
    rationale:
      'Acoustics is the frontier: most design systems have no acoustic layer at all. The contract defines acoustic tokens the same way it defines motion tokens: named, typed, and tiered for reduced-motion.',
    source: 'Lab Four · Acoustic mapping, Cuelume v0.2.2 engine',
  },

  // ── v0.4.0 — Copywriting adopted + engine upgrades ──
  {
    version: 'v0.4.0',
    date: '2026-07-28',
    dimension: 'copywriting',
    change: 'adopted',
    title: 'UX copy principles adopted',
    description:
      'Four heuristic checks: button verb phrases (no "Click Here"), no trailing periods on interactive elements, descriptive link text (WCAG 2.4.4), no ALL CAPS in body copy. Grounded in NN/g, Microsoft Fluent, IBM Carbon, and WCAG.',
    checks: ['v38', 'v39', 'v40', 'v41'],
    rationale:
      `Copy is design: "Click Here" is an accessibility failure and a usability smell. ${weightOf('copywriting')} New in v0.4.0.`,
    source: 'NN/g, Microsoft Fluent, IBM Carbon, WCAG 2.4.4',
  },
  {
    version: 'v0.4.0',
    date: '2026-07-28',
    dimension: 'verification',
    change: 'modified',
    title: 'Engine upgraded to 40 checks',
    description:
      'Engine expanded from 36 to 40 checks. Copywriting category added (4 checks). Accessibility floor enforced: if accessibility scores below 60%, overall grade capped at C. Twelve anti-slop rules now subtract up to 20 points. Seven originality signals add up to 8 points.',
    rationale:
      'The engine must evolve with the contract. Each version bump adds precision: the anti-slop rules catch generic AI-generated patterns that pass individual checks but fail as a composition.',
    source: 'Designesy engine v1.0, contract v0.4.0',
  },
  {
    version: 'v0.4.0',
    date: '2026-07-28',
    dimension: 'verification',
    change: 'added',
    title: 'Spec-layer integration (DESIGN.md)',
    description:
      'New check: validates the DESIGN.md spec file with the DESIGN.md format\'s linter. Integrates the spec layer beneath designesy\'s own contract verification.',
    checks: ['v37'],
    rationale:
      'DESIGN.md is the AI-agent-facing spec file. With it, AI coding tools build from your system instead of around it. The check validates its presence and structure.',
    source: 'Google @google/design.md CLI linter',
  },

  // ── v0.4.0 — Independence firewall ──
  {
    version: 'v0.4.0',
    date: '2026-07-28',
    dimension: 'verification',
    change: 'added',
    title: 'Independence firewall + compliance_index_version',
    description:
      'Public commitment: Designesy does not accept payment for scores, methodology changes, or leaderboard placement. API responses now include compliance_index_version field (currently "1.0") for machine-consumable CI pipeline integration.',
    rationale:
      'The trust asset must be structurally non-monetizable. Pattern from Artificial Analysis (independence firewall) and Arena (structural neutrality). The compliance_index_version field makes scores machine-consumable for CI pipelines.',
    source: 'Artificial Analysis independence firewall, Arena structural neutrality',
  },

  // ── v0.4.0 (engine 1.12.0) — Semantic category wired ──
  {
    version: 'v0.4.0',
    date: '2026-08-30',
    dimension: 'semantic',
    change: 'added',
    title: 'Semantic category wired: v42 + v43',
    description:
      'The semantic category carried a reserved weight (12) with zero checks since v0.3.0. Two deterministic checks now score it: v42 measures the role-named vs hue-named share of :root color tokens; v43 checks status-state coverage (ok/warn/error/info). Engine grows 40 → 42 checks.',
    checks: ['v42', 'v43'],
    rationale:
      'The contract\'s own palette is fully role-named (--ink, --paper, --surface, --signal, --ok/--warn/--error): color named by meaning rather than wavelength. Role-based naming is the documented best practice (zeroheight naming guide, Material 3), but nothing scored it. Both checks are WARN-only (style craft with no user harm) and self-SKIP when a site has no color tokens.',
    source: 'Designesy contract colors section, zeroheight naming guide 2026, Material 3 design tokens',
  },

  // ── v0.4.1: editorial revision ──
  {
    version: 'v0.4.1',
    date: '2026-09-28',
    dimension: 'all',
    change: 'modified',
    title: 'Editorial revision: the contract text follows the public-copy rules',
    description:
      'The contract modules and the /contracts pages were revised together. A colon or parentheses replaces the em dash, the positive claim replaces rhetorical negation pivots, and number ranges read "to". No rule, value, token or check changed. The sibling contracts took the same pass and keep their versions.',
    rationale:
      'The contract asks product copy to state its claim plainly and to write ranges a screen reader can read: an unspaced en dash is skipped, so a range written with one is heard as two bare numbers. A patch version marks text that changed while every rule stayed the same.',
    source: 'Designesy public-copy rules, GOV.UK style guide, plainlanguage.gov, NVDA symbol handling',
  },

  // ── v0.4.2: alignment pass ──
  {
    version: 'v0.4.2',
    date: '2026-10-04',
    dimension: 'tokens',
    change: 'added',
    title: 'One shell edge, a 12-column grid, and the accessibility tint tokens',
    description:
      'The header, the page wrappers and the footer now share the content edges at every width, so nothing sits on a different gutter than the thing above it. A 12-column grid with a named 7|5 seam replaces the per-page split rules. The material, elevation and floor recipes became tokens rather than values repeated per component. The WCAG 2.2 AA pass added the accessibility tint tokens, including --signal-text as the text-safe role for the brand blue. The reduced-motion tiering is stated as it now behaves: movement stops, opacity fades and transitions of 200ms or less stay.',
    rationale:
      'The site described one alignment system and implemented four, and the disagreement was invisible to every automated check because none of them compared one region\'s edge to another\'s. The accessibility tokens close a measured contrast failure: the brand blue as text read 2.0 to 2.3 to 1 in dark mode against a 4.5 to 1 minimum. Naming the motion tiering settles a documented conflict between two readings of the same clause.',
    source: 'Designesy a11y contract v0.1.1, WCAG 2.2 AA (2.4.11, 1.4.3, 2.5.8), edge-contract measurements',
  },

  // ── v0.4.2 (engine 1.1.0): baseline fixes ──
  {
    version: 'v0.4.2 · engine 1.1.0',
    date: '2026-10-08',
    dimension: 'verification',
    change: 'modified',
    title: 'Engine 1.1.0: four baseline fixes',
    description:
      'v05 passes a site that declares its motion only inside prefers-reduced-motion: no-preference, provided the block opts into motion; an empty block, or one that only switches motion off, still warns. v27 reads N/A on a page with no text input, textarea or select when its CSS sets no input font size. v14 and v18 join the optional tier, so an external site that does not adopt the Cadence rules is skipped on them. The MCP token validator checks against the 13 types DTCG 2025.10 defines. Scored on pages captured from the 30 leaderboard sites on 2026-10-08, 21 change at least one verdict.',
    checks: ['v05', 'v14', 'v18', 'v27'],
    rationale:
      'Each fix removes a verdict the engine could not defend. Gating motion behind no-preference is a recommended way to honour reduced motion; a page with no field gives iOS nothing to zoom into; and v14 and v18 judged external sites on Designesy taste under the scope meant to be fair to them. The engine version moves so a score from before the fix and one from after it can be told apart.',
    source: 'Media Queries Level 5 (prefers-reduced-motion), DTCG Format Module 2025.10, engine 1.1.0 entry in CHANGELOG.md',
  },

  // ── v0.4.3: text-contrast pass ──
  {
    version: 'v0.4.3',
    date: '2026-10-09',
    dimension: 'tokens',
    change: 'added',
    title: 'Text tokens for every status and grade colour',
    description:
      'Each status, grade and activation hue gains a text token, --<hue>-ink: the hue itself in the dark theme, and in the light theme the hue mixed toward ink until it reads at 4.5 to 1 or better on every surface. Light --muted-dim darkens from #70707a to #686872. Dots, bars, borders and tints keep the hue.',
    rationale:
      'A rendered sweep of every public page found 230 text elements under WCAG AA in the light theme and 11 in the dark. Nearly all were one mistake repeated: a colour chosen to mark a state (3 to 1 is enough for an icon) used to write the word for it (text needs 4.5 to 1). A text token per hue makes the right choice the default, and the site build now fails on a bare hue used as text.',
    source: 'WCAG 2.2 SC 1.4.3 and 1.4.11, rendered contrast sweep of designesy.org (2026-10-08), CSS Color 5 color-mix()',
  },

  // ── v0.4.3 (engine 1.2.0): two checks found on this site ──
  {
    version: 'v0.4.3 · engine 1.2.0',
    date: '2026-10-09',
    dimension: 'verification',
    change: 'added',
    title: 'Engine 1.2.0: status text contrast and paused entrances',
    description:
      'v44 measures every status color a stylesheet uses as text, in every theme it declares, and fails a status-named color with a hue that reads under 4.5 to 1 (3 to 1 for large text, an icon or a bar) on a surface the stylesheet attests; where it cannot attest the surface, or the text is white or grey, it warns. v45 fails an entrance that starts at opacity 0 and stays held invisible when a visitor pauses motion. Every score gains both, so the engine runs 44 checks. The S2 and S8 anti-slop rules stop deducting for components and prose, and the npm engine caps scores by the same accessibility floor as the site.',
    checks: ['v44', 'v45'],
    rationale:
      'Both defects shipped on this site and passed every check the engine had: the CSS was valid and the default view looked right. The light warning color wrote status words at 3.51 to 1, and the pause control emptied whole pages for the visitors who had asked for less motion. A check that catches its own author is the one worth publishing.',
    source: 'WCAG 2.2 SC 1.4.3 and 2.2.2, CSS Animations Level 1 (animation-play-state), engine 1.2.0 entry in CHANGELOG.md',
  },

  // ── v0.4.4 (engine 1.3.0): no A beside a failing check ──
  {
    version: 'v0.4.4 · engine 1.3.0',
    date: '2026-10-11',
    dimension: 'verification',
    change: 'modified',
    title: 'Engine 1.3.0: no A while any check fails',
    description:
      'A page with a failing check can no longer score an A: any FAIL caps the score at 89.9, a B, and every cap applies after the originality lift, which can carry a score up to a cap but never past it. v44, status colors used as text, caps at 65 as v06 does. v34 fails only a chat surface that names itself a chatbot or an AI assistant; a live-chat widget, an ad tag or page text about AI is at most a review item, and its text cites California SB 1001 and Colorado SB 26-189 and names Article 50(1) as a duty on the provider of the AI system. v06 and v22 read oklch(), space-syntax rgb() and hsl(), 8-digit hex, and tokens declared as :root, :host. v42 and v43 follow var() aliases, and hue-named primitives that role tokens alias form the palette layer, which sits outside the role share.',
    checks: ['v06', 'v22', 'v34', 'v42', 'v43', 'v44'],
    rationale:
      'The engine could report its own failing WCAG contrast check and an A for the same page, and its review printed Block and Grade A together. A grade beside its own failing verdict says two things at once, so the engine takes the stricter reading.',
    source: 'WCAG 2.2 SC 1.4.3 and 1.4.11, EU AI Act Article 50, California Bus. & Prof. Code §17940-17943, Colorado SB 26-189, CSS Color 4, engine 1.3.0 entry in CHANGELOG.md',
  },

  // ── v0.4.4: identity v1 colour system ──
  {
    version: 'v0.4.4',
    date: '2026-10-11',
    dimension: 'tokens',
    change: 'modified',
    title: 'Identity v1 colour system',
    description:
      'Azure #0A94FF replaces the previous blue as --signal. In the light theme, text, links, focus and selected states take Deep Azure #016ABB (--signal-access, --signal-deep), and text on an Azure fill is ink #010102 (--paper-on-signal, 6.65 to 1). Activated Orange #F56B00 replaces the previous yellow (light text #B04D00), and grade D moves to rose. New tokens: --signal-deep, --signal-teal, --action, --on-action, --action-pressed and --paper-white.',
    rationale:
      'The contract states the identity v1 colour system that designesy.org serves. It changes token values only: no check, weight or verdict changed.',
    source: 'Designesy design system contract v0.4.4, adoption history',
  },

  // ── v0.4.5: the mono face and the type scale ──
  {
    version: 'v0.4.5',
    date: '2026-10-12',
    dimension: 'cadence',
    change: 'modified',
    title: 'Atkinson Hyperlegible Mono and the type scale',
    description:
      'Atkinson Hyperlegible Mono replaces Geist Mono for labels, URLs, timestamps, score units and code. The type scale becomes six tokens on a Major Third over a 16px root: --text-label 0.8rem, the floor for all text, --text-body 1rem, --text-lead 1.25rem, --text-h3 1.563rem, --text-h2 1.953rem and --text-h1 2.441rem, no two adjacent steps closer than 25%.',
    rationale:
      "The mono text on this site is the text a reader cannot guess from context: hosts, check IDs, scores and dates. Atkinson Hyperlegible Mono is the Braille Institute's face for low-vision readers, and it draws every confusable pair (0 and O, 1, l and I, 5 and S, 8 and B) distinct. Named sizes replace one-off values, so a page cannot drift off the scale. No check, weight or verdict changed.",
    source: 'Designesy design system contract v0.4.5, adoption history; Atkinson Hyperlegible Mono 2.001 (SIL Open Font License 1.1)',
  },

  // ── v0.4.5 (engine 1.3.1): accuracy fixes ──
  {
    version: 'v0.4.5 · engine 1.3.1',
    date: '2026-10-12',
    dimension: 'verification',
    change: 'modified',
    title: 'Engine 1.3.1: four checks read what the page renders',
    description:
      'v26 no longer counts a face named with the word fallback, such as a metric-matched stand-in drawn only until the real face loads, as a typeface choice. v27 reads font-size: var(--token) in a field rule through the :root tokens, so a field set to a 1rem token is the 16px floor it renders as, and one set to a 0.875rem token fails. v38 drops the keycaps a button marks up as kbd, and plain ctrl+s style hints in any case, from button labels, and accepts Get, Set, Try and a short list of call-to-action verbs (Flip, Learn, Sign, Join, Expand, Select, Read). v43 counts --destructive, the error role in shadcn/ui, as an error colour. The npm engine stops after three redirects instead of following a loop.',
    checks: ['v26', 'v27', 'v38', 'v43'],
    rationale:
      'Each defect was a warning on a page that was right, this site among them: four families counted where three render, a 16px input read as unset, and a keycap button read as the words ctrl and i. A warning on correct work teaches readers to ignore warnings. v42 is unchanged: Tailwind v4 writes only the theme variables a project uses, so a sheet full of hue-named tokens is using them.',
    source: 'engine 1.3.1 entry in CHANGELOG.md; Tailwind CSS v4 theme documentation (only used CSS variables are generated); shadcn/ui theming (--destructive)',
  },

  // ── v0.4.5: this site's own accessibility gate ──
  {
    version: 'v0.4.5',
    date: '2026-10-13',
    dimension: 'verification',
    change: 'modified',
    title: "This site's accessibility gate now runs its axe rules",
    description:
      'The accessibility sweep that runs on each change to designesy.org filtered axe-core by the tag wcag2a2a, which axe does not have. Given an unknown tag, axe runs no rules and reports no violations, so from its first run on 2026-10-04 to 2026-10-13 the axe half of the gate could not fail; its heading and landmark checks still ran. The sweep now runs the five tags the accessibility contract names (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa) and fails any page where axe runs no rules. Re-run on 2026-10-13 on all 70 routes, light theme at 1440px: no violations at any impact level.',
    rationale:
      'A sweep that runs no rules reports the same result as one that passes, so a run with no rules is now a failure. Scores of other sites are untouched: the engine does not use this sweep. The 0 violations figure on /docs/mcp comes from a separate sweep on 2026-10-11 with the five tags, 140 page scans in the light and dark themes, so it stands.',
    source: 'designesy-org pull request 316; axe-core 4.12.1 (runOnly with an unknown tag evaluates no rules)',
  },

  // ── Guardrails contract v0.1.1: two unversioned edits, versioned ──
  {
    version: 'guardrails v0.1.1',
    date: '2026-10-13',
    dimension: 'verification',
    change: 'modified',
    title: 'Guardrails contract 0.1.1: the adoption figures and the DESIGN.md wording',
    description:
      'Two edits shipped under 0.1.0 without a version. On 2026-10-12 the adoption signal moved to the 2026 zeroheight report for the hand-synced figure (60%, where it had said 40%: 40% is the share of teams with a token pipeline), and the designMd bundle line named the open DESIGN.md format without the vendor. On 2026-10-13 token adoption moved to the 2026 report\'s 86% (84% is the 2025 report\'s figure, and the 2025 report does not date the 56% it rose from).',
    rationale:
      'Every contract change is versioned and dated in this changelog. These two were not, so 0.1.1 records them. No rule, threshold or weight changed.',
    source: 'Designesy guardrails contract v0.1.1; zeroheight Design Systems Report 2026 (report.zeroheight.com)',
  },

  // ── AI Readiness contract v0.1.1: the DESIGN.md format, named as a format ──
  {
    version: 'readiness v0.1.1',
    date: '2026-10-13',
    dimension: 'verification',
    change: 'modified',
    title: 'Readiness contract 0.1.1: the DESIGN.md format named without the vendor',
    description:
      'r05 and the readiness signal list now say "the DESIGN.md format" where they said "the @google/design.md standard" and "Google design.md standard". The readiness check reports r05 under the same new name. The package name stays where it is an install command, a code sample or a source citation.',
    rationale:
      'Wording only: the DESIGN.md format is the thing a site serves, and the package is one tool that lints it. No rule, threshold or weight changed.',
    source: 'Designesy AI readiness contract v0.1.1',
  },

  // ── Guardrails contract v0.1.2: the DESIGN.md format, named once ──
  {
    version: 'guardrails v0.1.2',
    date: '2026-10-13',
    dimension: 'verification',
    change: 'modified',
    title: 'Guardrails contract 0.1.2: the DESIGN.md format, named once',
    description:
      'The method line now says the bundle generates "a file in the open DESIGN.md format", where 0.1.1 read "the DESIGN.md file (the open DESIGN.md format)".',
    rationale:
      'Wording only: the name appeared twice in one phrase. No rule, threshold or weight changed.',
    source: 'Designesy guardrails contract v0.1.2',
  },

  // ── Guardrails contract v0.1.3: g06 names the DESIGN.md format ──
  {
    version: 'guardrails v0.1.3',
    date: '2026-10-13',
    dimension: 'verification',
    change: 'modified',
    title: 'Guardrails contract 0.1.3: g06 names the DESIGN.md format',
    description:
      'The g06 check now reads "DESIGN.md emitted: the open DESIGN.md format (google-labs-code/design.md)", where it read "DESIGN.md emitted: Google open spec (google-labs-code/design.md)". The guardrails report shows the new name.',
    rationale:
      'Wording only: the DESIGN.md format is the thing the bundle emits, and the repository stays as its source. No rule, threshold or weight changed.',
    source: 'Designesy guardrails contract v0.1.3',
  },

  // ── Review-findings schema: description wording ──
  {
    version: 'review-findings schema 1.0',
    date: '2026-10-13',
    dimension: 'verification',
    change: 'modified',
    title: 'Review-findings schema: description wording',
    description:
      'The schema description and the token-path field description name the DESIGN.md format where they said "Google design.md".',
    rationale:
      'review-findings schema: description wording; schemaVersion 1.0 unchanged, no field or constraint changed.',
    source: 'Designesy review-findings schema (/specs/review-findings.json)',
  },

  // ── Sibling contract versions with no entry until 2026-10-13 ──
  // Each entry is dated the day its version reached main. Where edits shipped
  // under the previous version without a bump, the next version records them.

  // ── Accessibility contract v0.1.1: the tiered reduced-motion rule ──
  {
    version: 'a11y v0.1.1',
    date: '2026-10-03',
    dimension: 'accessibility',
    change: 'modified',
    title: 'Accessibility contract 0.1.1: a10 tests what moves under reduced motion',
    description:
      'a10 changed. Under 0.1.0 it read "prefers-reduced-motion disables animations" and passed when a reduced-motion rule was present, failing when it was missing. Under 0.1.1 it passes only when nothing translates, rotates, scales or pans for longer than 200 ms or in a loop under reduce, and fails when movement continues. Opacity-only fades may continue, and demos whose motion is the content play on request. Edits that shipped under 0.1.0 without a version are recorded here too: on 2026-08-03 a11 named internal control-plane names where it said internal naming, and the full_contract_path field, which carried an internal file path, left the export; on 2026-08-30 the named axe-core version moved from 4.12.1 to 4.13.0; on 2026-09-28 an editorial pass replaced em dashes.',
    rationale:
      'This version changed a rule: a10 used to pass on the presence of a reduced-motion block and now passes on what moves under reduce, as the motion contract requires.',
    source: 'Designesy a11y contract v0.1.1; designesy-org pull request 173 (66f51e5), with commits fb550a4, 7f6d098, d2cc52e and pull request 153 (3d62df0)',
  },

  // ── Monitor contract v0.1.1: m09 and m10 ──
  {
    version: 'monitor v0.1.1',
    date: '2026-10-10',
    dimension: 'verification',
    change: 'modified',
    title: 'Monitor contract 0.1.1: m09 reads the contract version a run is scored against',
    description:
      'm09 changed: it compares the design contract version the run is scored against (the version designesy_score reports), where 0.1.0 read the scanned site\'s own DTCG or agent.json version, which on designesy.org is the catalog version. Snapshots do not record that version yet, so a change between runs is stated rather than compared. An edit that shipped under 0.1.0 without a version is recorded here too: on 2026-08-02 m10 changed from a webhook, email or Slack alert to an email alert, and an alert_delivery section says when email is sent and that alerts show on the page when it is not. On 2026-09-28 an editorial pass replaced em dashes.',
    rationale:
      'Rules changed: what m09 compares, and the delivery channel m10 checks.',
    source: 'Designesy monitor contract v0.1.1; designesy-org pull request 254 (f4f9a51), with commit b1e1e66 and pull request 153 (3d62df0)',
  },

  // ── Tokens contract v0.1.1: the checks match the engine ──
  {
    version: 'tokens v0.1.1',
    date: '2026-10-10',
    dimension: 'tokens',
    change: 'modified',
    title: 'Tokens contract 0.1.1: the checks match the engine, and a SKIP is not scored',
    description:
      'Edits that shipped under 0.1.0 without a version come first. On 2026-08-30 the ten checks were replaced with the ten that designesy_tokens_score runs: t01 $schema declared, t02 token groups, t03 $type, t04 $value, t05 structured colour, t06 standard types, t07 namespaced custom types, t08 dimension units, t09 nested groups, t10 no deprecated patterns. $schema moved from SHOULD to MUST, scoring counted a WARN as 0 where it had counted 0.5, and the five rules the engine does not check moved to documented_not_engine_wired. Before that, on 2026-08-03 the full_contract_path field, which carried an internal file path, left the export, and on 2026-08-09 a live_export line was added. On 2026-09-28 an editorial pass replaced em dashes. The 0.1.1 edit itself: a SKIP is not scored (it had counted in the denominator, so a clean file with no custom types scored 90), and live_export reports the DTCG export at 100 with t07 SKIP.',
    rationale:
      'Rules changed: the check list, the $schema requirement and the scoring formula. Each edit is recorded here because none had a version or a changelog line when it shipped.',
    source: 'Designesy tokens contract v0.1.1; designesy-org pull request 254 (f4f9a51), with commits 7f6d098, ed99914, 7f8e7d4 and pull request 153 (3d62df0)',
  },

  // ── Tokens contract v0.1.2: a WARN counts half ──
  {
    version: 'tokens v0.1.2',
    date: '2026-10-11',
    dimension: 'tokens',
    change: 'modified',
    title: 'Tokens contract 0.1.2: a WARN counts half, and t08 reads aliases',
    description:
      'Scoring counts a WARN as 0.5 where 0.1.1 counted it 0: score = (PASS + 0.5 × WARN) / scored checks × 100, as in the motion contract, the score engine and the npm validator. t08 resolves a {group.token} alias to the dimension it points at, and a $root token is checked like any other. The open item on aliases now says t08 resolves them on dimension tokens and that checking every alias target type is not wired. live_export states 9 PASS, 0 WARN, 0 FAIL and t07 SKIP, and describes the export\'s DTCG values.',
    rationale:
      'Rules changed: the WARN weight in the scoring formula, and how t08 reads aliases.',
    source: 'Designesy tokens contract v0.1.2; designesy-org pull request 258 (e10ed5f)',
  },

  // ── Accessibility contract v0.1.2: the five axe-core tags ──
  {
    version: 'a11y v0.1.2',
    date: '2026-10-12',
    dimension: 'accessibility',
    change: 'modified',
    title: 'Accessibility contract 0.1.2: the five axe-core tags a WCAG 2.2 AA run needs',
    description:
      'axe_tag and a01 now list wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa, and the Playwright and CLI commands pass all five. 0.1.1 named wcag22aa as if it included the others, and its commands passed wcag2a, wcag21aa and wcag22aa. axe-core tags are not cumulative: wcag22aa alone marks only the WCAG 2.2 AA additions. rules_in_scope changed from "~75+ rules" to a count: 70 axe-core 4.13.0 rules carry one of the five tags (counted on 2026-10-11).',
    rationale:
      'This changed what a01 measures: a run with the 0.1.1 tags left out the rules tagged wcag2aa and wcag21a. The pass and fail conditions (0 violations, any violation) did not change.',
    source: 'Designesy a11y contract v0.1.2; designesy-org pull request 281 (83d1bcf)',
  },

  // ── Monitor contract v0.1.2: m01 asks for history ──
  {
    version: 'monitor v0.1.2',
    date: '2026-10-12',
    dimension: 'verification',
    change: 'modified',
    title: 'Monitor contract 0.1.2: m01 asks for history, and a first run is not scored on it',
    description:
      'm01 changed from "Schedule registered: URL + cadence recorded" to "History supplied": the request carries earlier runs to compare against, and nothing is scheduled or stored on the server. With no history m01 is N/A, because a first run sets the baseline. Scoring does not count that SKIP: the score is points over scored checks, where it divided by 10.',
    rationale:
      'Rules changed: m01 checks what the engine does, which is compare against history passed in, and the scoring denominator.',
    source: 'Designesy monitor contract v0.1.2; designesy-org pull request 281 (83d1bcf)',
  },

  // ── Monitor contract v0.1.3: m02 and the cadence ──
  {
    version: 'monitor v0.1.3',
    date: '2026-10-12',
    dimension: 'verification',
    change: 'modified',
    title: 'Monitor contract 0.1.3: m02 measures freshness against the cadence',
    description:
      'm02 changed. It passes when the newest supplied run is within one cadence window (daily, weekly or monthly; weekly by default), warns between one and two windows, fails past two, and is N/A with no history or no usable timestamp. In 0.1.2 it said only that the last run fell within the cadence window. A SKIP of m02 on a first run is not scored. Earlier the same day, pull request 283 corrected how the contract describes monitor: each call re-runs the drift checks and compares the result with the history the caller passes in, nothing is scheduled, and the server keeps no history. In the same edit two quoted sources were re-quoted and re-attributed, a third was removed, and the competitor line became a description of the method.',
    rationale:
      'Rules changed: the m02 thresholds, and the scoring of a first run. The description edit from pull request 283 changed no check.',
    source: 'Designesy monitor contract v0.1.3; designesy-org pull requests 297 (7190efc) and 283 (6d75289)',
  },

  // ── Monitor contract v0.1.4: alert email is off unless switched on ──
  {
    version: 'monitor v0.1.4',
    date: '2026-10-23',
    dimension: 'verification',
    change: 'modified',
    title: 'Monitor contract 0.1.4: alert email is off unless the server switches it on',
    description:
      'alert_delivery adds a condition: a server sends an alert email only when MONITOR_EMAIL_ENABLED is exactly "true" and, as before, an alert fires, the request names an email and RESEND_API_KEY is set. The switch is off unless set to exactly "true", because nothing confirms that an address belongs to the person who asked for the mail. m10 and the open questions name the switch. With it off and an alert fired, m10 says the alert was surfaced in-UI and that email alerts are off on the server. The m10 row now matches the engine: it passes when an alert is delivered, held back by the cooldown or surfaced in-UI, warns when a send fails, and never fails.',
    rationale:
      'Rules changed: when an alert email is sent. No check is added. m10 stays PASS when an alert is only surfaced in-UI, so the one score change is a request whose send would have failed (WARN) that now sends nothing (PASS).',
    source: 'Designesy monitor contract v0.1.4',
  },

  // ── Monitor contract v0.1.5: alert email is retired, m10 is not scored ──
  {
    version: 'monitor v0.1.5',
    date: '2026-10-23',
    dimension: 'verification',
    change: 'modified',
    title: 'Monitor contract 0.1.5: alert email is retired, and m10 is not scored',
    description:
      'alert_delivery changed: alerts come back in the result (alerts[]), and the monitor sends no email under any setting. An email field in a request, of any type, is accepted and ignored, and no address is returned. m10 (alert delivered) is N/A on every run and is not scored; the ids m01 to m10 stay. The history a request carries is checked for shape and bounds (a score from 0 to 100, a grade from A to F, drift check ids d01 to d12, PASS, FAIL, WARN or SKIP, string lengths, at most 12 checks a run, at most 1000 runs, and a body of at most 512 KB), and a malformed history is refused with a 400 that names the field. Only what a check reads is required (each run\'s score, token count and checks, and each check\'s id and status), so a run trimmed to those is still answered. Before, a history of [{}] crashed the route, and a non-numeric score such as "x" broke the m03, m04 and m07 deltas.',
    rationale:
      'Rules changed: m10 and the scoring. m10 passed on every run unless a send was tried and failed, so leaving it out takes a PASS out of the score: a stable site moves from 90 (A) to 89 (B) on its third run or later and from 95 to 94 on its second, and a first run stays at 100. No check is added or removed.',
    source: 'Designesy monitor contract v0.1.5',
  },

  // ── Compare contract v0.1.1: the editorial pass, versioned ──
  {
    version: 'compare v0.1.1',
    date: '2026-10-13',
    dimension: 'verification',
    change: 'modified',
    title: 'Compare contract 0.1.1: the 2026-09-28 editorial pass, versioned',
    description:
      'One edit shipped under 0.1.0 without a version. On 2026-09-28 em dashes became colons or parentheses in source_authority, the diff dimensions, every check, the scoring note, the validation tools, relationship_to_core and open_questions. The purpose says "instead of file uploads", the scoring note says the score reflects diff completeness "rather than design quality, which is the /score surface", and token-value-changed is "the core drift indicator" where it said signal.',
    rationale:
      'Every contract change is versioned and dated in this changelog. This one was not, so 0.1.1 records it. No rule, threshold or weight changed.',
    source: 'Designesy compare contract v0.1.1; designesy-org pull request 153 (3d62df0)',
  },

  // ── Components contract v0.1.1: one obligation, punctuated ──
  {
    version: 'components v0.1.1',
    date: '2026-10-13',
    dimension: 'verification',
    change: 'modified',
    title: 'Components contract 0.1.1: the card hover obligation, punctuated',
    description:
      'One edit shipped under 0.1.0 without a version. On 2026-09-28 the Card / pillar hover obligation became "fine pointer only: gated on (hover: hover) and (pointer: fine)", with a colon where it had an em dash. This export also reads the design-system contract: its contract_version, component list, press scales and accessibility list follow that contract, and this changelog records those changes under the design-system versions.',
    rationale:
      'Punctuation only. No rule, binding, threshold or weight changed.',
    source: 'Designesy components contract v0.1.1; designesy-org pull request 153 (3d62df0)',
  },

  // ── Drift contract v0.1.1: wording and two citations ──
  {
    version: 'drift v0.1.1',
    date: '2026-10-13',
    dimension: 'verification',
    change: 'modified',
    title: 'Drift contract 0.1.1: the purpose, two citations and the editorial pass',
    description:
      'Two edits shipped under 0.1.0 without a version. On 2026-09-28 em dashes became colons or parentheses across the drift modes, the twelve checks, the validation tools and open_questions, and silent_breaking_changes says consumers inherit the change "without notice" where it said signal. On 2026-10-12 the purpose dropped the line calling drift "the named 2026 design-system crisis" and now says AI-generated UI can drift off the tokens a site declares, and source_authority dropped two entries: the attribution of the four-mode taxonomy, and a drift-rate figure (23% in 8 weeks without formal review, 4% with it). The DRIFT_CHECK_COUNT export added on 2026-09-24 changed no served text.',
    rationale:
      'Wording and citations only: the four drift modes, the twelve checks, their thresholds and the scoring are unchanged. No rule, threshold or weight changed.',
    source: 'Designesy drift contract v0.1.1; designesy-org pull requests 153 (3d62df0) and 283 (6d75289)',
  },

  // ── Motion contract v0.1.1: wording and one field ──
  {
    version: 'motion v0.1.1',
    date: '2026-10-13',
    dimension: 'motion',
    change: 'modified',
    title: 'Motion contract 0.1.1: an internal name and path out, and the editorial pass',
    description:
      'Three edits shipped under 0.1.0 without a version. On 2026-08-03 an open question that named an internal rule ID now names the HyperFrames quality gate in plain words, and the full_contract_path field, which carried an internal file path, left the export. On 2026-09-28 the purpose dropped the words "not ornament", standard 1 says to use contract cubicBezier tokens "instead of bare CSS keywords", and em dashes became colons across the Lottie fields, the version notes, the reduced-motion notes and relationship_to_core.',
    rationale:
      'Wording, and one field removed from the export. The ten motion standards, the checks, their thresholds and the scoring are unchanged. No rule, threshold or weight changed.',
    source: 'Designesy motion contract v0.1.1; commits fb550a4 and 7f6d098, designesy-org pull request 153 (3d62df0)',
  },

  // ── Report contract v0.1.1: the engine count and the editorial pass ──
  {
    version: 'report v0.1.1',
    date: '2026-10-13',
    dimension: 'verification',
    change: 'modified',
    title: 'Report contract 0.1.1: the score engine count, read from the engine',
    description:
      'Three edits shipped under 0.1.0 without a version. On 2026-08-30 the composition, the score dimension, rp02 and relationship_to_core moved from a 40-check to a 42-check score engine. On 2026-09-24 those four places began reading the engine\'s check count instead of a typed number, with the same served text, and the count has since followed engine releases. On 2026-09-28 em dashes became colons or parentheses throughout, the rp08 warn band reads "20 to 30 points" where it used a dash, and "clearer signal" became "clearer result". This version also drops the "2026 crisis" claim from the weighting rationale, as drift\'s purpose did in #283: drift is second because it measures how far AI-generated UI departs from its declared system.',
    rationale:
      'The weights (score 0.5, drift 0.3, readiness 0.2), the eight synthesis checks, the coherence thresholds (20 and 30 points) and the grade bands are unchanged. The check count states the size of the score engine, which the engine entries above record. No rule, threshold or weight changed.',
    source: 'Designesy report contract v0.1.1; commit fe77f42, designesy-org pull requests 119 (d53eeae) and 153 (3d62df0)',
  },

  // ── v0.4.6 (engine 1.4.0): type sizes come from the scale ──
  {
    version: 'v0.4.6 · engine 1.4.0',
    date: '2026-10-13',
    dimension: 'verification',
    change: 'added',
    title: 'Engine 1.4.0: type sizes come from the scale (v46)',
    description:
      "A new check, v46, reads the type scale from a page's own :root type tokens (their values plus their median ratio) and judges every static rem or px font-size against it: off the scale when it sits more than 2.5% from every step, under the floor when it is smaller than the smallest type token. Deliberate fluid type, a clamp(), min() or max() that moves with a viewport or container unit, is accepted as written; only its lower bound is held to the floor. It WARNs, it never FAILs. The registry grows to 45 checks, 42 scored.",
    checks: ['v16', 'v46'],
    rationale:
      "v16 asks for rem and cannot tell a rem on the scale from one between steps, so a page could pass it while its sizes drifted off the scale its own tokens declare. Measured on this site the day it shipped: v46 WARNs on 7 sizes under the 12.8px floor and 7 between steps, the display numerals and home rules this site's own type gate lists as deliberate exceptions. Fluid section titles pass as written.",
    source: 'The design-system contract type scale (a Major Third on a 16px root, 12.8px floor), CSS Values 4 (clamp, min, max, viewport and container units), engine 1.4.0 entry in CHANGELOG.md',
  },

  // ── v0.4.6 (engine 1.4.1): v27 reads the rule it scores; v37 renamed ──
  {
    version: 'v0.4.6 · engine 1.4.1',
    date: '2026-10-13',
    dimension: 'verification',
    change: 'modified',
    title: 'Engine 1.4.1: v27 reads a field only in its own rule',
    description:
      'v27 found the word input, textarea or select and then the next rule, across a closing brace, so "select" in user-select: none made the following rule a field rule and a 12px caption failed the page. It now reads each font-size against the selector of the rule it sits in. A class that names a field still counts, and select { font-size: 14px } still fails. v37 is renamed "DESIGN.md spec-layer validation (DESIGN.md format lint)", and its fix text names the format\'s linter; the install and run commands are unchanged.',
    checks: ['v27', 'v37'],
    rationale:
      'A FAIL on a page whose fields are right is a wrong reading, and it caps the grade. Removing it raises the affected scores: measured on the leaderboard cohort on the same bytes, two sites move up, one by a full grade where the false FAIL had pulled its accessibility checks under the 60% cap. No score goes down. The leaderboard showed the new scores from its next re-score. This site stays 100 A, and a real field under 16px still fails.',
    source: 'engine 1.4.1 entry in CHANGELOG.md',
  },

  // ── v0.4.6 (engine 1.5.0): score a page against your own contract ──
  {
    version: 'v0.4.6 · engine 1.5.0',
    date: '2026-10-14',
    dimension: 'verification',
    change: 'added',
    title: 'Engine 1.5.0: score a page against your own contract',
    description:
      'POST /api/score takes an optional contract: your DESIGN.md or DTCG token file, pasted or linked. The answer is two numbers that are never blended. Contract fidelity reads your contract: palette, type scale, line heights, radius, spacing, contrast pairs, aliases and token use (f01 to f14). The baseline reads no contract: focus rings, reduced motion, headings, inputs, button and link copy, identity. A contract the engine cannot read answers with each problem, its path and line. The formula is published at /api/score/checks/own-contract.',
    rationale:
      "A team's own design system is the contract its pages are meant to follow, and the Designesy score measures Designesy's. Fidelity answers how closely a page follows the team's own; the baseline keeps the universal checks every site is held to, without Designesy's own taste checks, slop or originality. Requests without a contract are unchanged: no legacy verdict, detail or score moves, measured on the calibration corpus and on every legacy request the gate replays.",
    source: 'engine 1.5.0 entry in CHANGELOG.md; W3C Design Tokens Format Module 2025.10; the DESIGN.md format (alpha); WCAG 2.2 SC 1.4.3 and 2.5.8',
  },

  // ── v0.4.6 (engine 1.5.1): linear-time matching and capped reads ──
  {
    version: 'v0.4.6 · engine 1.5.1',
    date: '2026-10-15',
    dimension: 'verification',
    change: 'modified',
    title: 'Engine 1.5.1: scoring time grows in step with the page',
    description:
      "The patterns that read a page's CSS and HTML now read each run of text once. Some retried from every place a match could start, so a long run of the right characters could hold a scoring request for many seconds. Each rewrite returns exactly what its pattern returned. v27 now finds the rule each font-size declaration sits in from one index of the sheet, where it read backwards once per declaration. The CSS rule parser reads at most 16 levels of nesting and closes at most 4 blocks left open at the end of a sheet, and the hosted engine reads at most 8 MiB of a page's HTML and 16 MiB of its stylesheets.",
    rationale:
      'A scoring request should take time in proportion to the page it reads. Re-scored on the same bytes before release, every leaderboard result is identical. The parser bounds sit well above the deepest nesting in the cohort, so only a malformed or hostile sheet reaches them. No check, weight or ceiling moved.',
    source: 'engine 1.5.1 entry in CHANGELOG.md',
  },

  // ── v0.4.6 (engine 1.5.2): v46 reads the font shorthand ──
  {
    version: 'v0.4.6 · engine 1.5.2',
    date: '2026-10-15',
    dimension: 'verification',
    change: 'modified',
    title: 'Engine 1.5.2: v46 reads the font shorthand',
    description:
      'v46 read only font-size, so a size set through the font shorthand, such as font: 500 0.66rem/1 var(--mono), sat outside the check. It now takes the size from the shorthand: the first length, size keyword or size function ahead of the line-height slash and the family. A weight has no unit and a family is no length, so neither is read as a size. System font keywords (caption, menu) and inherit set no measurable size and are skipped. font-size is read exactly as before. The scan, the size test and the selector of each finding read the sheet once, so v46 takes time in step with the sheet.',
    checks: ['v46'],
    rationale:
      "This site's own hero console was sized through the shorthand, down to 8.8px under a 12.8px floor, and v46 never saw it: measuring the rendered page found the gap. Re-scored on the leaderboard cohort on the same bytes, no score or grade moves (v46 WARNs, it never FAILs); v46 measures more sizes on three sites, this one included, fewer on none, and finds new sub-floor or off-scale sizes on two.",
    source: 'engine 1.5.2 entry in CHANGELOG.md; CSS Fonts 4 (the font shorthand); the design-system contract type scale (12.8px floor)',
  },

  // ── v0.4.7 (engine 1.5.4): the engine reads the page the site served ──
  {
    version: 'v0.4.7 · engine 1.5.4',
    date: '2026-10-24',
    dimension: 'verification',
    change: 'modified',
    title: 'Engine 1.5.4: the engine reads the page the site served, decoded',
    description:
      "Three fixes to how a page and its stylesheets are fetched, in every copy of the fetch code. A stylesheet href resolves against the URL that answered, after a redirect or a fallback www. or http:// address. It resolved against the URL given, so a page that had moved had its sheets asked of the host it moved away from. A body sent with Content-Encoding gzip, deflate or br is decoded before it is read, within the read's byte cap and a byte budget a page's stylesheets share, and the site's and the npm engine's requests name those three codings in Accept-Encoding. The offline Python engine asks for identity and decodes gzip and deflate only. A body that does not decode is left unread, and an error page keeps its status. A link that writes its href before rel=stylesheet is read.",
    rationale:
      'A score describes the page a browser shows. Compressed bytes, or an HTML page fetched in place of a stylesheet, gave the checks nothing to read. No check, rule, weight or ceiling changed: a score moves only for a page reached through a redirect or a fallback address, served compressed, or linking a stylesheet with its href first.',
    source: 'engine 1.5.4 entry in CHANGELOG.md; RFC 9110 section 12.5.3',
  },

  // ── v0.4.7 (engine 1.5.4): a read lets go of its signal, the MCP route's own reads end at 15 s ──
  {
    version: 'v0.4.7 · engine 1.5.4',
    date: '2026-10-25',
    dimension: 'verification',
    change: 'modified',
    title: 'Fetch bounds: a finished read lets go of its signal, and every URL the MCP route reads for itself ends at 15 s',
    description:
      'Three changes to how the site\'s server reads a URL. A read removes the abort listener it adds to its caller\'s signal once it resolves, fails or its request errors. It left the listener there, and Node keeps an AbortSignal.timeout that has a listener alive until its timer fires, so the read\'s request and body stayed in memory until then; readiness r04 and the MCP route\'s reads pass such a signal. Every URL the MCP route reads for itself now ends 15 s after it starts, DNS checks and redirects included, with the error "Fetch timed out after 15 s": the url of designesy_tokens_score and designesy_motion_score, and the designesy.org documents the seven read-only tools serve. The URL guard\'s own 15 s timeout fires only when the socket goes quiet, so a server sending one byte a second kept a call open with nothing to end it before the function\'s 300 s limit; these reads keep that 15 s idle timeout as well, so a server that pauses is waited for as long as before. The guard now joins a body\'s chunks once, into a buffer of the body\'s own size, and hands a reader that buffer, where the Response copied the bytes it was given: on Node 24.15.0, one read of an 8 MiB body peaks at 16 MiB with the score route\'s reader, down from 32, and at 24 MiB with an arrayBuffer() read, down from 32.',
    rationale:
      'A read that has settled leaves nothing on its caller\'s signal, and no URL the MCP route reads for itself can hold a call open past 15 s. No check, rule, weight or ceiling changed, no score moves and no version moves; each tool keeps its result and error shapes. A new gate, check-fetch-bounds, runs the real URL guard and MCP route against a local server, with hosts that send one byte a second, and the fetch-layer gate now times the 204, 205 and 304 reads and a 999 status on a connection held open.',
    source: 'fetch bounds entry in CHANGELOG.md',
  },

  // ── v0.4.7 (engine 1.5.4): each URL the MCP route reads for itself and each readiness read has a byte limit ──
  {
    version: 'v0.4.7 · engine 1.5.4',
    date: '2026-10-25',
    dimension: 'verification',
    change: 'modified',
    title: 'Read limits: each URL the MCP route reads for itself and each URL the readiness checks read holds 4 MiB, or 16 MiB for a Lottie file',
    description:
      'Each URL the hosted MCP route reads for itself, and each URL the readiness checks read, now passes the URL guard a byte limit of its own, counted after decoding when a 2xx body is compressed and as sent for any other body, and the guard ends the request one byte past it. The url of designesy_motion_score is held to 16 MiB. The url of designesy_tokens_score, the seven documents the read-only tools read from this site, every readiness probe and r04\'s read of a tools/list answer are held to 4 MiB. Past its limit, an MCP read fails with "Fetch failed: the response is over the 16 MiB read limit" (4 MiB for the others), and a readiness check reports WARN with a detail that names the file and says it is larger than the 4 MiB read limit and was not read. The status is read first, so a 404 with a large body still fails as "Fetch failed: 404" in the MCP tools and is still judged as a 404 by the readiness checks that need an ok response. An error or redirect body is held to the same limit: of a 500 or a 302 whose body is 20 MiB, a read with a 4 MiB limit now receives 4,259,833 bytes, and designesy_motion_score, whose limit is 16 MiB, receives 16,842,745 of such a 500 (Node 24.15.0 on Windows), where all 20,971,520 arrived before. The MCP tools\' errors, the verdicts of the readiness checks that need an ok response, and the next hop are as before. r10, which reads the page scanned whatever its status, is WARN for an error page past the limit. Before, a body sent with no content coding was read whole however long it was, and a compressed body that decoded past 4 MiB failed: in the MCP tools with an error that named no limit, and in readiness as a file not found or, for the page scanned, a scan that could not fetch it. So a gzip, deflate or br Lottie file that decodes to more than 4 MiB and at most 16 MiB, which failed before, is now read and scored.',
    rationale:
      'A tool or a check reads a file whole or says it did not read it. The limits sit above the largest files measured: Lottie files of 8,873,709 and 4,713,147 bytes, token files of 1,674,878 bytes (@primer/primitives 11.10.0, dist/styleLint/functional/themes/light.json) and 1,039,520 bytes (@adobe/spectrum-tokens 15.6.0, dist/json/variables.json), the seven documents the read-only tools read from this site at 100,907 bytes or less, and this site\'s home page at 392,045 bytes. No check, rule, weight or grade boundary changed and no version moves. A result changes only for a file past its limit, and for a compressed Lottie file that decodes to more than 4 MiB and at most 16 MiB, which is now scored. Readiness results and reports are cached under new keys, so none made before the limit is served.',
    source: 'read limits entry in CHANGELOG.md',
  },

  // ── v0.4.7 (engine 1.5.4): a POST carries its body, and a quiet server no longer ends a read early ──
  {
    version: 'v0.4.7 · engine 1.5.4',
    date: '2026-10-25',
    dimension: 'verification',
    change: 'modified',
    title: 'Requests and deadlines: a POST through the URL guard carries its body, and a quiet server no longer ends a read before its deadline',
    description:
      'The URL guard ended each request without writing the body its caller passed. Readiness r04 is the only caller that passes one, so its tools/list POST reached every endpoint empty, and an endpoint that reads the request, as one built with mcp-handler does, answered 400: r04 reported WARN for an endpoint that lists its tools. The guard now sends a string or byte body with its length, and on such an endpoint r04 moves from WARN to PASS, reached directly or through a 307 or 308, which raises the readiness score by 5. A 301, 302, 303, 307 or 308 is followed with the method and body fetch would use: a 303 to any method but GET or HEAD, or a 301 or 302 to a POST, becomes a GET with no body, which such an endpoint answers 405, so r04 stays WARN there. A quiet server no longer ends a read before its deadline. Node\'s global agent gives each socket an idle timeout of 5 s, or on a connection kept alive from an earlier answer, 1 s less than the Keep-Alive timeout that answer gave when that is 2 to 5 s. For a socket a read is using, the agent only sets it, and the URL guard ended the read when it fired, so a readiness probe, r04, a page or stylesheet read by the score, drift, guardrails, monitor or compare route, and a contract URL in contract mode, each with an 8 s deadline, failed early when its server went quiet. For a read given a signal, the guard now turns that idle timeout off. Such a file or page is now read: a check that reported it as not found judges it, and a page that was unreachable is scored. When the URL given is that slow and a later candidate URL answers, the page read is now the URL given\'s, so a score can move either way. One whose server stays quiet past 8 s still fails, and the score route now says the request timed out, where it said the request failed at the network level. The drift, guardrails, monitor and compare routes read a page\'s stylesheets one after another, and now ask for none once 20 s have passed since the first, as the score route\'s stylesheet phase ends at 20 s, so a page of many quiet stylesheets cannot hold them past their 60 s limit. A compare run, which then scores both URLs, can still reach its 60 s limit, as it could before. A report\'s composite moves with its score, drift and readiness results: r04 moving from WARN to PASS raises it by 1 when all three engines return a score (by 2 in a few cases, from floating-point rounding), and by 1, 2 or 5 when an engine returns no score and the report weighs the others again. Against a server that stays quiet or answers late, a run can now take longer than the published designesy-mcp package waits for it (20 s for a score, 30 s for the others), and that package then returns its timeout error: a readiness scan of a site that answers its page at once and is quiet for every other file took 40.1 s, where it took 25.2 s. Against a server that sends one byte a second, runs already took that long, and a drift, guardrails or monitor run of a site whose URL does so, and whose page at its www. host links 8 stylesheets that do so, now takes 28.0 s, where it took 72.0 s. Readiness, report, drift, guardrails, monitor and compare results are cached under new keys, so none made before this change is served.',
    rationale:
      'r04 asks an endpoint for its tool list, so the request has to carry the question, and a quiet server no longer ends a read before the deadline its caller set. No check, rule, weight or grade boundary changed and no version moves. The score route\'s /DESIGN.md read has a deadline of its own of 5 s, so it moves only on a connection kept alive from an answer that gave a Keep-Alive timeout of 2 to 5 s, and only when it is asked for before the agent ends that connection unused, and the MCP route\'s reads, which had a 15 s idle timeout of their own, end at their 15 s deadline as before. This site\'s own r04 is answered in-process, as before.',
    source: 'requests and deadlines entry in CHANGELOG.md',
  },

  // ── Site: the mute cue plays to its end ──
  {
    version: 'v0.4.7',
    date: '2026-11-04',
    dimension: 'acoustics',
    change: 'modified',
    title: 'The sound switch plays its whole cue when it mutes',
    description:
      'Turning sound off plays the toggle cue and then turns the cuelume sound engine off. From cuelume 0.2.6, turning the engine off fades whatever is still sounding within 15 ms, and the site turned it off in the same click, so on cuelume 0.2.8 the cue that confirms a mute was cut to a click. The site now waits for the cue before it turns the engine off. The wait is 39 ms: the end of the longest layer in the recipe cuelume ships for the cue, 38.5 ms, rounded up to a whole millisecond. The cue as the site plays it, at normal emphasis, lasts 34.9 ms. Turning sound back on inside the wait cancels the mute, so the engine stays on and the switch says on. The switch, the html data-audio attribute and the stored preference change in the click, as before. For those 39 ms the engine is still on, so another cue that starts inside them, such as a hover cue, can still sound.',
    rationale:
      'A sound switch confirms each change with a cue, and the mute cue was cut short. No check, scoring rule, weight or ceiling changed, no score moves and no version moves. A new gate, check-sound-mute, runs the real sound preference hook with cuelume, React and the clock stood in for.',
    source: 'sound mute cue entry in CHANGELOG.md; cuelume 0.2.8 (src/audio/output.ts and src/sounds/recipes.ts)',
  },

  // ── Site: audio starts without a cue ──
  {
    version: 'v0.4.7',
    date: '2026-11-04',
    dimension: 'acoustics',
    change: 'modified',
    title: 'Audio starts without a cue',
    description:
      "Browsers start Web Audio only after a user gesture, so the site starts the cuelume sound engine during one, and a cue played later from a hover or a timer can sound. It did that by playing the tick cue on the first pointerdown, a cue of its own: with sound on, the tick played alone, or on a press control together with that control's press cue. The site now calls cuelume's unlock(), added in cuelume 0.2.6, which starts the engine and plays nothing. Unlike a cue, unlock() starts the engine whether or not sound is on, so the site skips it while the html data-audio attribute says off. It counts as done only once unlock() reports that audio has started. Before, the first pointerdown used it up even when the tick played nothing: with sound off, or on a first touch, which the browser does not yet count as a user gesture. A touch or a pen first becomes one at its pointerup, so the site now tries there too.",
    rationale:
      "Starting the sound engine should make no sound of its own, and a page with sound off should start no audio from it. No check, scoring rule, weight or ceiling changed, no score moves and no version moves. Acoustic mapping rule 8, on /acoustic-tokens, in /acoustic-tokens.json, on /labs/acoustics and in docs/acoustic-tokens.md, now describes unlock(), and the acoustic token document stays 0.2.0. The extended cues keep a sound engine of their own, which this change does not touch, so the error cue on the 404 and error pages and the copy button's cues could still sound while sound was off, as before. The sound switch entry closes that gap. A new gate, check-audio-unlock, runs the real cuelume binder with cuelume, React and the page stood in for.",
    source: 'audio unlock entry in CHANGELOG.md; cuelume 0.2.8 (src/audio/engine.ts)',
  },

  // ── Site: the extended cues and the score form follow the sound switch ──
  {
    version: 'v0.4.7',
    date: '2026-11-04',
    dimension: 'acoustics',
    change: 'modified',
    title: 'The extended cues and the score form follow the sound switch',
    description:
      "The extended cues are the site's own cues outside the cuelume sound engine: error, warning, info, blocked, retry, the check ticks, the processing loop and the grade reveal. They play on a Web Audio context of their own, so turning the engine off never reached them, and nothing on the copy button's or the binder's path checked the sound preference first: the copy button's cues and the error cue on the 404 and error pages could sound while sound was off, the gap the audio unlock entry names, and the processing loop kept pulsing after a mute. Each extended cue now checks the sound switch before it touches audio, through the html data-audio attribute a sound control writes when it mounts and in each click, and plays nothing while it says off, with no audio context made or resumed. On a page with no sound control, the cues read the stored preference as a sound control does when it mounts: a stored on or off decides, and with neither, or with storage that cannot be read, sound is on unless reduced motion is set. A processing loop stops at its next pulse after a mute, at most 500 ms later, and does not start while sound is off. The score form kept a reading of the preference of its own, which said off under reduced motion even after the visitor had turned sound on, and off whenever storage could not be read. It now plays every cue of its own through the extended cues and follows the same switch. Under reduced motion it still skips the count-up and its check ticks, and the grade reveal, which played at the end of the count-up, now plays when the result lands.",
    rationale:
      'One switch decides what the site plays, and a visitor who turns sound on under reduced motion hears the score form as they hear the rest of the site. No check, scoring rule, weight or ceiling changed, no score moves and no version moves. A cue already sounding at a mute plays to its end, and each tab follows its own switch. A new gate, check-sound-switch, runs the real extended cues, the sound preference hook and the score form with the audio context, the page, storage and React stood in for.',
    source: 'sound switch entry in CHANGELOG.md',
  },

  // ── Tokens contract v0.1.3: types as the format assigns them ──
  {
    version: 'tokens v0.1.3',
    date: '2026-10-21',
    dimension: 'tokens',
    change: 'modified',
    title: 'Tokens contract 0.1.3: a token takes the type of its group, and $schema is Designesy policy',
    description:
      'A token with no $type of its own takes the type of the token it references, else the closest $type on the groups above it, a group\'s $extends included, as the 2025.10 Format Module assigns it. Until 0.1.3 only a $type written on the token counted, so 13 of the 93 valid files in the DTCG 2025.10 test suite failed t03 and scored 50 to 71; none of the 93 now fails t03 or t06. A token written { $type, $ref } is counted, and a $ref that is a JSON Pointer is no longer a deprecated pattern; t10 reports a $ref that is not one. t04 fails a token with both $value and $ref, or a JSON Pointer that names nothing in the file or loops. The whole file is read, where a top-level group named tokens was scored alone. A missing $schema is a t01 WARN named as Designesy policy, where it was a FAIL that said DTCG requires it. t08 expects { value, unit } in px or rem and reports a string such as "16px" as the legacy form, which t10 also lists. With no tokens, t03 is N/A.',
    rationale:
      'Rules changed: how a token\'s type is found, what counts as a token and as its value, the t01 verdict on a missing $schema, the dimension form t08 accepts and the $ref that t10 reports. The checks misread valid DTCG files and stated requirements the format does not make.',
    source: 'tokens contract 0.1.3 entry in CHANGELOG.md; Design Tokens Format Module 2025.10, sections 5.2.2, 6.7.3, 7.1.2, 7.2.3, 7.5.1 and 8.2',
  },

  // ── v0.4.8: studio mineral light ladder and dim contrast lift ──
  {
    version: 'v0.4.8',
    date: '2026-12-05',
    dimension: 'tokens',
    change: 'modified',
    title: 'Studio mineral light ladder and dim contrast tokens',
    description:
      'Light surfaces move to warm studio mineral (--paper #F7F7F5, --surface #ffffff, --surface-raised #F2F2EE, --surface-lifted #ECECE8) with --muted-dim #62626C clearing 4.5 to 1 across all four planes; dark --muted-dim lifts to #848790. Dark surfaces stepped to charcoal (#07080B to #181B22) before returning to Obsidian in v0.4.9.',
    rationale:
      'Warm mineral light planes reduce glare while keeping every tertiary label above WCAG AA contrast on paper, surface, raised and lifted cards.',
    source: 'Designesy design system contract v0.4.8',
  },

  // ── v0.4.9: Obsidian dark ground restoration and motion subtraction ──
  {
    version: 'v0.4.9',
    date: '2026-12-14',
    dimension: 'tokens',
    change: 'modified',
    title: 'Obsidian dark ground restoration and ambient wash removal',
    description:
      'Dark surfaces return to the Obsidian register (--paper #010102, --surface #0a0a0c, --surface-raised #121216, --surface-lifted #16161b) while keeping dark --muted-dim #848790 (5.01 to 1 or better on every dark plane) and the light studio mineral ladder. The fixed radial ambient plane behind the hero and its matching topbar wash are removed, along with redundant button hover halos, underline pseudo-elements, card tap shake and bouncy check scaling.',
    rationale:
      'High-contrast Obsidian ground keeps the Azure accent and white type crisp with zero haze behind the centerpiece. Removing redundant micro-effects holds interaction feedback to state changes that carry meaning.',
    source: 'Designesy design system contract v0.4.9',
  },

  // ── v0.4.10: status and grade colours follow identity v1 ──
  {
    version: 'v0.4.10',
    date: '2026-12-16',
    dimension: 'tokens',
    change: 'modified',
    title: 'Status and grade colours follow identity v1',
    description:
      'Status and grade colours follow identity v1, and no status or grade is yellow, lime or green. Pass takes Azure #0A94FF with grade A (light #016ABB, text #005AA0); a warning is an Activated Orange #F56B00 ring, the ember #B04D00 on light, and a filled Orange still means live; fail is grade F\'s red #ef4444 in dark. Grades run A Azure, B Light Azure #36A7FF (light #058ce2), C mid grey with an ink letter, D rose and F red. Status words pass, warn and fail on the engine pages are ink, with the colour on the lamp. The live badge letters and the shields colours recolour for every site that embeds them. --grade-b-light, --grade-d-glow, --text-metric and --text-report-grade, which no rendered element used, are retired. No check, weight or verdict changed.',
    rationale:
      'Identity v1 has no green, lime or yellow. Good grades now speak in the brand colour and the failing end keeps its alarm colours. Shape tells a warning from a pass, so Azure leads and the filled flame never reads as a warning, and colour is never the only cue.',
    source: 'Designesy design system contract v0.4.10',
  },

  // ── v0.4.11: floor and mask token pass ──
  {
    version: 'v0.4.11',
    date: '2026-12-24',
    dimension: 'tokens',
    change: 'added',
    title: 'Floor and mask token pass',
    description:
      'Four tokens join :root and the contract: --floor-bounce (oklch(0.55 0.2 251)) and --floor-navy (rgb(1 40 76)) are the dark-theme signal-hued light and the light-theme navy shadow that --floor-pool and the verdict-card floor gradient mix at each stop alpha with color-mix(); --mask-opaque (#000) and --mask-mid (rgb(0 0 0 / 0.5)) are the topbar fade mask stops. The gradients and the mask read the tokens, and rendered output is unchanged. No check, weight or verdict changed.',
    rationale:
      'The floor washes and the topbar fade mask wrote their colors inline. Naming their bases and stops as role tokens keeps the rendered values identical while the tokens stay the only place a color is written.',
    source: 'Designesy design system contract v0.4.11',
  },

  // ── v0.4.10 (engine 1.5.5): remediation copy and DESIGN.md linter version ──
  {
    version: 'v0.4.10 · engine 1.5.5',
    date: '2026-12-19',
    dimension: 'verification',
    change: 'modified',
    title: 'Engine 1.5.5: remediation copy and DESIGN.md linter v0.5.0 receipt alignment',
    description:
      'Updates remediation prose on three checks and aligns the own-contract receipt linter version with the installed @google/design.md 0.5.0 package. v36 removes an unbacked comparative claim while keeping its Unicode UTS #39 confusable guidance; v37 names linter v0.5.0; v40 replaces the withdrawn leaderboard link-text example with "Read the methodology"; and own-contract receipts report @google/design.md 0.5.0. No check, rule, weight, ceiling or verdict moved.',
    checks: ['v36', 'v37', 'v40'],
    rationale:
      'Remediation guidance and own-contract receipts now state the exact @google/design.md version the runtime executes and cite live routes.',
    source: 'engine 1.5.5 entry in CHANGELOG.md; @google/design.md 0.5.0',
  },

  // ── v0.4.10 (engine 2.0.0): a site is graded against a contract only ──
  {
    version: 'v0.4.10 · engine 2.0.0',
    date: '2026-12-23',
    dimension: 'verification',
    change: 'modified',
    title: 'Engine 2.0.0: a site is graded against a contract only',
    description:
      'POST /api/score without a contract, for any site other than designesy.org, answers the 18 baseline checks as findings with no score and no grade, and names the site\'s own /DESIGN.md when it publishes one, so the page can be scored against it. designesy.org keeps its Strict score against Designesy\'s own contract. Contract mode and every check, threshold, weight and ceiling are unchanged.',
    rationale:
      'A grade measures a page against a design contract. A site that sends its own DESIGN.md or DTCG tokens is graded against its own system, and every site still gets the baseline findings every page needs.',
    source: 'engine 2.0.0 entry in CHANGELOG.md; contract-mode spec §16',
  },

  // ── v0.4.10 (engine 2.0.0): the universal scope retires ──
  {
    version: 'v0.4.10 · engine 2.0.0',
    date: '2026-12-23',
    dimension: 'verification',
    change: 'deprecated',
    title: 'scope universal retires on 2027-01-22',
    description:
      'A request that names scope universal gets the answer without a grade, with Deprecation, Sunset and Link headers, until 2027-01-22, and 400 scope_retired from then on. Strict rules (scope contract) apply to designesy.org only.',
    rationale:
      'Standard rules graded every site against Designesy\'s own patterns with the absent ones set aside. A site\'s own contract measures it against the system it chose.',
    source: 'engine 2.0.0 entry in CHANGELOG.md; contract-mode spec §16',
  },
];

// ── Sorted by date descending ───────────────────────────────────────────────

const SORTED_CHANGELOG = [...CHANGELOG].sort((a, b) => b.date.localeCompare(a.date));

// Index of each dimension's newest entry: the one its link above jumps to.
const FIRST_OF_DIMENSION = new Set(
  SORTED_CHANGELOG.map((e, i) => SORTED_CHANGELOG.findIndex((f) => f.dimension === e.dimension) === i ? i : -1).filter((i) => i >= 0),
);

// ── Filter tabs, derived from the dimension labels ──────────────────────────
// One tab per dimension that has an entry, in DIMENSION_LABELS order, after
// "All". The list used to be typed by hand and left Semantic out. An entry
// whose dimension is "all" applies to the contract as a whole: it shows under
// the All filter.

const DIMENSION_COUNTS = CHANGELOG.reduce<Record<string, number>>((acc, e) => {
  acc[e.dimension] = (acc[e.dimension] ?? 0) + 1;
  return acc;
}, {});

const FILTER_TABS: FilterTab[] = [
  { dim: 'all', label: 'All', count: CHANGELOG.length },
  ...(Object.keys(DIMENSION_LABELS) as Dimension[])
    .filter((d) => d !== 'all' && (DIMENSION_COUNTS[d] ?? 0) > 0)
    .map((d) => ({ dim: d, label: DIMENSION_LABELS[d], count: DIMENSION_COUNTS[d] })),
];

const CHANGE_LABELS: Record<ChangelogEntry['change'], string> = {
  added: 'Added',
  modified: 'Modified',
  removed: 'Removed',
  adopted: 'Adopted',
  deprecated: 'Deprecated',
};

// The version summary: one row per contract or engine release.
const VERSIONS: { version: string; date: string; checks: number; title: string; summary: string }[] = [
  { version: 'v0.1.0', date: '2026-06-15', checks: 22, title: 'Initial contract', summary: 'Tokens, motion, accessibility, identity, security. Deterministic engine.' },
  { version: 'v0.1.1', date: '2026-06-28', checks: 24, title: 'Poise adopted', summary: 'Interaction rules adopted from Lab One.' },
  { version: 'v0.1.2', date: '2026-07-05', checks: 26, title: 'Takt adopted', summary: 'Interface-feel rules adopted from Lab Two.' },
  { version: 'v0.1.3', date: '2026-07-12', checks: 38, title: 'Cadence adopted', summary: `Typography rules adopted from Lab Three. 12 checks, the largest category. ${weightOf('cadence')}` },
  { version: 'v0.3.0', date: '2026-07-20', checks: 38, title: 'Acoustics adopted', summary: 'Mapping rules adopted from Lab Four. Cuelume v0.2.2 sound engine.' },
  { version: 'v0.4.0', date: '2026-07-28', checks: 40, title: 'Copywriting adopted', summary: '4 copywriting checks. Spec-layer integration (DESIGN.md). Independence firewall + compliance_index_version.' },
  { version: 'v0.4.0 · engine 1.12.0', date: '2026-08-30', checks: 42, title: 'Semantic category wired', summary: 'v42 color vocabulary + v43 status colors. Reserved weight 12 now scored.' },
  { version: 'v0.4.1', date: '2026-09-28', checks: 42, title: 'Editorial revision', summary: 'The contract text follows the public-copy rules. No rule, value, token or check changed.' },
  { version: 'v0.4.2', date: '2026-10-04', checks: 42, title: 'Alignment pass', summary: 'One shell edge at every width, a 12-column grid with its 7|5 seam, material and elevation recipes as tokens, the accessibility tint tokens, and the reduced-motion tiering stated as it now behaves. Adds public tokens.' },
  { version: 'v0.4.3', date: '2026-10-09', checks: 42, title: 'Text-contrast pass', summary: 'Every status, grade and activation colour gains a text token that reads at 4.5 to 1 or better in both themes; light --muted-dim darkens. No check or verdict changed.' },
  { version: 'v0.4.2 · engine 1.1.0', date: '2026-10-08', checks: 42, title: 'Engine baseline fixes', summary: 'v05 accepts opt-in motion, v27 skips pages with no field, v14 and v18 become optional for external sites, and the token validator uses the 13 DTCG types. The contract is unchanged.' },
  { version: 'v0.4.3 · engine 1.2.0', date: '2026-10-09', checks: 44, title: 'Status text and paused entrances', summary: 'v44 status colors used as text meet contrast in every theme; v45 pausing motion keeps content visible. S2 and S8 stop firing on components and prose. The contract is unchanged.' },
  { version: 'v0.4.4 · engine 1.3.0', date: '2026-10-11', checks: 44, title: 'No A beside a failing check', summary: 'Any FAIL caps the score at 89.9 and a v44 FAIL at 65; v34 fails only a named AI chat surface; v06 and v22 read CSS Color 4; v42 and v43 follow aliases. The contract is unchanged.' },
  { version: 'v0.4.4', date: '2026-10-11', checks: 44, title: 'Identity v1 colour system', summary: 'Azure replaces the old blue as --signal, with Deep Azure for light-theme text and new action tokens. Token values only: no check, weight or verdict changed.' },
  { version: 'v0.4.5', date: '2026-10-12', checks: 44, title: 'Mono face and type scale', summary: 'Atkinson Hyperlegible Mono replaces Geist Mono, and the six --text-* steps of the Major Third join the contract. No check, weight or verdict changed.' },
  { version: 'v0.4.5 · engine 1.3.1', date: '2026-10-12', checks: 44, title: 'Four checks read what renders', summary: 'v26 skips fallback faces, v27 reads var() font sizes, v38 reads kbd keycaps as hints and knows Get, Set and Try, v43 counts --destructive. The contract is unchanged.' },
  { version: 'v0.4.6 · engine 1.4.0', date: '2026-10-13', checks: 45, title: 'Type sizes come from the scale', summary: 'v46 judges every static font size against the type scale a page declares in its own :root tokens: off the scale more than 2.5% from every step, or under the floor below the smallest token. Fluid type passes as written.' },
  { version: 'v0.4.6 · engine 1.4.1', date: '2026-10-13', checks: 45, title: 'v27 reads its own rule', summary: 'v27 stops carrying "select" from user-select into the next rule; v37 is named for the DESIGN.md format. The contract is unchanged.' },
  { version: 'v0.4.6 · engine 1.5.0', date: '2026-10-14', checks: 45, title: 'Your own contract', summary: 'POST /api/score takes your own DESIGN.md or DTCG file and answers with contract fidelity and a baseline, never blended. Requests without a contract are unchanged. The contract is unchanged.' },
  { version: 'v0.4.6 · engine 1.5.1', date: '2026-10-15', checks: 45, title: 'Linear-time matching', summary: 'Every pattern that read a page now reads each run once and returns what it returned, so scoring time grows in step with the page. The rule parser and the hosted reads are bounded. The contract is unchanged.' },
  { version: 'v0.4.6 · engine 1.5.2', date: '2026-10-15', checks: 45, title: 'v46 reads the font shorthand', summary: 'v46 takes the size from font: as well as font-size, so a sub-floor size set through the shorthand is listed, and it reads a sheet in linear time. No score moves. The contract is unchanged.' },
  { version: 'v0.4.7 · engine 1.5.4', date: '2026-10-24', checks: 45, title: 'Pages read as served', summary: 'Stylesheet links resolve against the URL that answered, compressed bodies are decoded within the read caps and a page budget, and links that write href first are read. No check, weight or ceiling moved. The contract is unchanged.' },
  { version: 'v0.4.8', date: '2026-12-05', checks: 45, title: 'Studio mineral light ladder', summary: 'Light surfaces move to studio mineral (#F7F7F5 to #ECECE8) and --muted-dim lifts to #848790 dark and #62626C light. No check, weight or verdict changed.' },
  { version: 'v0.4.9', date: '2026-12-14', checks: 45, title: 'Obsidian ground restoration', summary: 'Dark surfaces return to the Obsidian ladder (#010102 to #16161b), ambient radial hero washes are removed, and redundant hover halos and tap shake are retired. No check, weight or verdict changed.' },
  { version: 'v0.4.10', date: '2026-12-16', checks: 45, title: 'Identity v1 status colours', summary: 'Pass is Azure with grade A, a warning is an Orange ring, fail is grade F red, and grades run Azure, Light Azure, grey, rose and red. No status or grade is yellow, lime or green. No check, weight or verdict changed.' },
  { version: 'v0.4.10 · engine 1.5.5', date: '2026-12-19', checks: 45, title: 'Remediation copy and linter 0.5.0', summary: 'v36, v37 and v40 remediation prose and own-contract receipts align with @google/design.md 0.5.0 and live routes. No check, weight or verdict changed.' },
  { version: 'v0.4.10 · engine 2.0.0', date: '2026-12-23', checks: 45, title: 'Graded against a contract only', summary: 'A site other than designesy.org that sends no contract gets the 18 baseline checks as findings with no grade, and scope universal retires on 2027-01-22. No check, weight or ceiling changed.' },
  { version: 'v0.4.11', date: '2026-12-24', checks: 45, title: 'Floor and mask token pass', summary: 'Four tokens join :root and the contract for the floor wash bases and the topbar fade mask stops, and the gradients and mask read them. Rendered output is unchanged. No check, weight or verdict changed.' },
  { version: 'v0.4.12', date: '2026-12-27', checks: 45, title: 'Obsidian dark default and the 4-rail facelift', summary: 'The dark canvas lifts to #050608 with a #010102 well and #0B0D11 to #191D25 surface steps; Studio Mineral light pairs a #F7F7F5 canvas with #FFFFFF surfaces. The shell moves to 1200px on four shared rails, with a solid 64px topbar and a four-column footer. The check count stays 45.' },
];

// Oldest first, by date. Array.prototype.sort is stable, so releases that
// share a date keep the order written above (v0.4.3 on 2026-10-09 used to
// sit before engine 1.1.0 on 2026-10-08).
const VERSIONS_BY_DATE = [...VERSIONS].sort((a, b) => a.date.localeCompare(b.date));

// The current contract's newest entry, for the "Latest contract" band.
const LATEST = SORTED_CHANGELOG.find((e) => e.version === CONTRACT_VERSION) ?? SORTED_CHANGELOG[0];

function SecHead({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  return (
    <div className="wb-sec-head">
      <h2 className="wb-h2" id={id}>
        {title}
      </h2>
      {children ?? <div />}
    </div>
  );
}

// ── Component ───────────────────────────────────────────────────────────────

export default function ChangelogPage() {
  return (
    <>
      <Topbar scrolled />
      <main id="main-content" data-pagefind-body className="wb-page cl-page" data-pagefind-meta="priority:high">
        <section className="wb-hero">
          <h1 className="wb-h1">Contract changelog</h1>
          <p className="wb-note">
            {`Every contract change, newest first, with a filter for each design dimension. Track what was added, modified, adopted and deprecated across versions, from the initial v0.1.0 contract through the current ${CONTRACT_VERSION} contract and its ${ENGINE_CHECK_COUNT}-check engine.`}
          </p>
          <p className="wb-note">
            Pattern from Artificial Analysis: a changelog organized by modality, here the design dimension. Each entry
            shows the version, date, what changed, which checks were affected, and the rationale.
          </p>
        </section>

        <section className="wb-section" id="latest" aria-labelledby="cl-latest-h">
          <SecHead id="cl-latest-h" title="Latest contract">
            <p className="wb-note">
              {`The newest entry is ${LATEST.title.toLowerCase()}, adopted ${LATEST.date}.`}
            </p>
          </SecHead>
          <dl className="cl-facts wb-grid-4">
            <div className="wb-cell">
              <dt className="wb-label">Contract</dt>
              <dd className="wb-figure">{CONTRACT_VERSION}</dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt className="wb-label">Engine checks</dt>
              <dd className="wb-figure">{ENGINE_CHECK_COUNT}</dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt className="wb-label">Log entries</dt>
              <dd className="wb-figure">{CHANGELOG.length}</dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt className="wb-label">Releases</dt>
              <dd className="wb-figure">{VERSIONS.length}</dd>
            </div>
          </dl>
          <p className="wb-note">{LATEST.rationale}</p>
        </section>

        {/* The log, newest entry first. #changelog-log rises without fading
            (check-lcp-entrance): the newest entry can be the largest text on
            the page, and an entrance from opacity 0 would hold LCP back. */}
        <section id="changelog-log" className="wb-section" aria-labelledby="cl-log-h">
          <SecHead id="cl-log-h" title="Log">
            <p className="wb-note">
              Each entry names its version, date, dimension, the kind of change and the checks it touched.
            </p>
          </SecHead>

          <ChangelogFilters tabs={FILTER_TABS} />

          {/* Every entry stays in the server HTML (and the search index);
              a filter only sets the hidden attribute on the rows. */}
          <ol className="cl-log">
            {SORTED_CHANGELOG.map((entry, i) => (
              <li
                key={`${entry.version}-${entry.dimension}-${i}`}
                className="cl-entry wb-grid-2"
                data-dimension={entry.dimension}
                // The dimension filters link to a dimension's newest entry;
                // ids must be unique, so only that entry carries one.
                id={FIRST_OF_DIMENSION.has(i) ? `dim-${entry.dimension}` : undefined}
              >
                <div className="cl-entry-body">
                  <h3 className="wb-h3">{entry.title}</h3>
                  <p className="cl-desc">{entry.description}</p>
                  <p className="cl-why">{entry.rationale}</p>
                  {entry.source && <p className="cl-source">{`Source: ${entry.source}`}</p>}
                </div>

                <div className="cl-entry-side wb-wall">
                  <dl className="cl-meta">
                    <div>
                      <dt>Version</dt>
                      <dd className="cl-version">{entry.version}</dd>
                    </div>
                    <div>
                      <dt>Date</dt>
                      <dd>
                        <time dateTime={entry.date}>{entry.date}</time>
                      </dd>
                    </div>
                    <div>
                      <dt>Dimension</dt>
                      <dd>{DIMENSION_LABELS[entry.dimension]}</dd>
                    </div>
                    <div>
                      <dt>Change</dt>
                      <dd>{CHANGE_LABELS[entry.change]}</dd>
                    </div>
                  </dl>

                  {entry.checks && entry.checks.length > 0 && (
                    <div className="changelog-entry-checks">
                      <span className="cl-checks-label">Checks</span>
                      {entry.checks.map((check) => (
                        <Link key={check} href={`/methodology#check-${check}`} className="changelog-check">
                          {check}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="wb-section" id="versions" aria-labelledby="cl-versions-h">
          <SecHead id="cl-versions-h" title="Version summary">
            <p className="wb-note">{`${VERSIONS.length} releases, oldest first, with the engine check count each shipped with.`}</p>
          </SecHead>
          <div className="wb-table-wrap" data-scroll-region="Version summary">
            <table className="wb-table cl-versions">
              <caption className="sr-only">Each contract and engine release: its version, date, check count and what changed.</caption>
              <thead>
                <tr>
                  <th scope="col">Version</th>
                  <th scope="col" className="is-num">
                    Date
                  </th>
                  <th scope="col" className="is-num">
                    Checks
                  </th>
                  <th scope="col">What changed</th>
                </tr>
              </thead>
              <tbody>
                {VERSIONS_BY_DATE.map((v) => (
                  <tr key={v.version}>
                    <th scope="row">{v.version}</th>
                    <td className="is-num">
                      <time dateTime={v.date}>{v.date}</time>
                    </td>
                    <td className="is-num">{v.checks}</td>
                    <td>
                      <span className="cl-v-title">{v.title}</span>
                      {` ${v.summary}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-label="Use the changelog">
          <div className="wb-closing">
            <p className="wb-note">
              The changelog is also published as Markdown for agents and readers who want the whole log in one file.
            </p>
            <AgentActions mdPath="/changelog.md" label="the changelog" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
