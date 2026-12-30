// /methodology: how the engine turns a page into a verdict, and how that
// method is tested. Two axes: the hygiene axis, the checks the static engine
// runs on the HTML and CSS a site serves, and the craft axis, the twelve
// compositional checks t01 to t12 read from a rendered page. The composite
// joins them under caps that neither axis can buy past.
//
// Every number is read from the code, never retyped:
//   - the hygiene checks, weights and counts come from lib/check-definitions,
//     and the CHECKS prose below is held to it (drift stops the build);
//   - the hygiene caps (the hard-fail ceilings, the any-FAIL cap, the
//     accessibility floor) and the retired originality lift are read by
//     running the engine's own scoreArithmetic at build time (ceilings.ts);
//   - the craft axis and the composite are stated in engine-v05.ts, which
//     scripts/check-methodology-engine.mjs holds to packages/score's craft
//     evaluator in the build.
// The three validation reports in scripts/ are shown with the date each was
// generated. With the public leaderboard withdrawn (decided 2026-10-23) the
// page names no scored site: the studies show aggregate figures only.

import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import '../waveb.css';
import '../data.css';
import './methodology.css';
import { Topbar } from '../lib/topbar';
import { ReadAlong } from '../lib/read-along';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { AgentActions } from '../lib/agent-actions';
import { CONTRACT_VERSION } from '../lib/design-system-contract';
import {
  ENGINE_CHECK_COUNT,
  ENGINE_SCORED_CHECK_COUNT,
  ENGINE_MANUAL_CHECK_COUNT,
  ENGINE_VERSION,
  CATEGORY_WEIGHTS,
  CHECKS as REGISTRY,
} from '../lib/check-definitions';
import { display } from '../lib/engine/types';
import { GRADES, CATEGORY_LABELS, CATEGORY_ORDER, WEIGHT_TOTAL, fmt } from '../lib/data/cohort';
import { DataFigure } from '../lib/data/figure';
import { unbroken } from '../lib/data/unbroken';
import { BASELINE_IDS } from '../lib/own-contract/baseline';
import { SELF_HOSTS, UNIVERSAL_RETIREMENT } from '../lib/own-contract/no-contract';
import SENSITIVITY from '../../scripts/sensitivity-report.json';
import SCORE_DIFF from '../../scripts/score-diff-report.json';
import BLIND from '../../scripts/blind-comparison-report.json';
import {
  ALIGNMENT_GATES,
  COMPOSITE,
  CRAFT_BANDS,
  CRAFT_CAP_RULES,
  CRAFT_CATEGORIES,
  CRAFT_CHECKS,
  GRADE_FLOORS,
  HYGIENE_CAP_RULES,
  SHIP_GATE,
  statedComposite,
  type CraftVerdict,
} from './engine-v05';
import { A11Y_FLOOR, ANY_FAIL_CAP, CAP_ROWS, CEILINGS } from './ceilings';
import { CapScale, RowBars } from './figures';

const CRAFT_COUNT = Object.keys(CRAFT_CHECKS).length;

export const metadata: Metadata = pageMeta({
  title: 'Methodology',
  description: `How Designesy grades a page on two axes: ${ENGINE_CHECK_COUNT} hygiene checks on the HTML and CSS a site serves, ${CRAFT_COUNT} craft checks on the rendered page, and a composite capped so neither axis can buy past the other. Deterministic, no LLM.`,
  path: '/methodology',
  ogDescription: `The Designesy dual-axis method: ${ENGINE_CHECK_COUNT} hygiene checks, ${CRAFT_COUNT} craft checks, the composite and its caps, contract-first grading. Fully transparent, deterministic, no LLM.`,
  twitterDescription: `Designesy scoring methodology: ${ENGINE_CHECK_COUNT} hygiene checks, ${CRAFT_COUNT} craft checks, one capped composite · designesy.org/methodology`,
});

// ── Check definitions (mirror apps/site/app/api/score/route.ts) ──
interface CheckDef {
  id: string;
  item: string;
  category: string;
  how: string;
  skipReason?: string;
  manualReason?: string;
}

const CHECKS: CheckDef[] = [
  // ── Tokens (9%) ──
  {
    id: 'v01',
    item: 'Token values match live site :root foundation',
    category: 'tokens',
    how: 'Parses :root custom properties from the fetched CSS. Looks for --paper specifically: the contract names --paper, --ink, --muted, --surface, --surface-raised, --line, --signal, --signal-light, --signal-dim as the required foundation. PASS if --paper resolves to a value.',
  },
  {
    id: 'v29',
    item: 'Token architecture: primitive → semantic → component layers',
    category: 'tokens',
    how: 'Counts how many tokens are referenced via var() (aliasing) vs. raw values. A 2-tier or 3-tier aliasing structure (primitive → semantic → component) indicates a mature token system. PASS if at least 2 layers are detected.',
  },

  // ── Semantic (12%) ──
  {
    id: 'v42',
    item: 'Semantic color vocabulary: role-named tokens rather than hue-named',
    category: 'semantic',
    how: 'Classifies every color-valued token in :root by name: role words (ink, paper, surface, muted, danger, success, accent, border…) vs hue words (blue, slate, amber…) and numeric scale suffixes (-500). Brand coinages matching neither list are excluded from the share. PASS if ≥60% role-named with ≥3 distinct roles; WARN otherwise (WARN-only, because it is style craft with no user harm). SKIP if fewer than 4 color tokens. Mirrors the contract\'s own role-named palette.',
  },
  {
    id: 'v43',
    item: 'Semantic status colors: ok/warn/error/info state roles present',
    category: 'semantic',
    how: 'Scans color token names for the four status families: ok/success, warn/warning/caution, error/danger/fail, info/notice. PASS if ≥3 of 4 families are present; WARN otherwise (WARN-only). SKIP if the site declares no color tokens. The contract ships --ok, --warn, and --error for exactly this purpose.',
  },

  // ── Responsive (3%) ──
  {
    id: 'v02',
    item: 'Routes render without horizontal overflow at 375px, 720px, 860px, 1080px+',
    category: 'responsive',
    how: 'Requires rendering the page at four viewport widths and measuring scrollWidth > clientWidth. The static engine cannot do this.',
    manualReason: 'Requires a browser viewport trace: the engine fetches CSS, and overflow only exists in a rendered layout.',
  },

  // ── Interaction (6%) ──
  {
    id: 'v03',
    item: 'Primary interactive elements show focus-visible rings',
    category: 'interaction',
    how: 'Regex-searches the CSS for :focus-visible declarations. PASS if any :focus-visible rule is found. This is the keyboard-navigation visibility primitive: without it, Tab users cannot see where they are.',
  },

  // ── Poise (7%) ──
  {
    id: 'v04',
    item: 'Sound toggle flips aria-pressed and applies the audio preference',
    category: 'poise',
    how: 'Requires clicking a sound toggle and verifying aria-pressed flips and a [data-audio] attribute is applied. The static engine cannot interact with the DOM.',
    manualReason: 'Requires live DOM interaction; the engine does not execute JavaScript or click elements.',
  },
  {
    id: 'v08',
    item: 'Poise interaction rules match live /labs/poise and contract.interaction',
    category: 'poise',
    how: 'Verifies the static half: fine-pointer hover guard (@media hover: hover), press-settle scale ~0.97, opacity-only mark breath. The interaction-feel half requires a browser.',
  },
  {
    id: 'v09',
    item: 'Poise keyboard-path verification remains published and current',
    category: 'poise',
    how: 'Verifies the static half: 4 keyboard-affordance signals in the HTML/CSS (tabindex, accesskey, key bindings, focus management). Tab-order traversal requires a browser.',
  },

  // ── Motion (10%) ──
  {
    id: 'v05',
    item: 'prefers-reduced-motion disables entrance and wordmark breath',
    category: 'motion',
    how: 'Reads each @media (prefers-reduced-motion) block by its value. PASS if a reduce block declares rules, or if a no-preference block opts into motion (an animation, a transition, smooth scrolling or a view transition), which keeps that motion from anyone who asked for less. WARN if neither: an empty block, or a no-preference block that only switches motion off, honours nothing. This is the vestibular-safety primitive: without it, motion-sensitive users cannot use the site.',
  },
  {
    id: 'v11',
    item: 'No transition:all in the live stylesheet',
    category: 'motion',
    how: 'Regex-searches for transition: all (case-insensitive). FAIL if found. transition: all causes layout-thrash and surprises; the contract requires named properties only.',
  },
  {
    id: 'v12',
    item: 'will-change restricted to transform and opacity only',
    category: 'motion',
    how: 'Parses every will-change declaration. If any value contains anything other than transform or opacity (including auto), it WARNs. will-change on non-transform/opacity properties forces unnecessary layer promotion.',
  },
  {
    id: 'v23',
    item: 'Duration tokens --duration-quick through --duration-slow present in :root',
    category: 'motion',
    how: 'Checks :root for the 5 duration tokens: --duration, --duration-quick, --duration-fast, --duration-medium, --duration-slow. PASS if all 5 are declared. Hardcoded ms values in component CSS are the anti-pattern.',
  },
  {
    id: 'v45',
    item: 'Pausing motion keeps content visible',
    category: 'motion',
    how: 'Finds a pause that holds every element: animation-play-state: paused on * under an attribute or class on the document (html[data-motion="paused"]), or inside prefers-reduced-motion: reduce. Then finds each one-shot entrance whose first keyframe sets opacity 0 or visibility hidden, which the pause would hold invisible. PASS if every such entrance has an override under the pause (animation: none, animation-name: none, animation-play-state: running, or a negative animation-delay at least as long as the animation) for its selector or a compound it contains. FAIL if an entrance has none. WARN if the override exists but its selector or scope does not clearly match. N/A if no rule pauses every element. Found on this site: paused visitors got empty pages.',
  },

  // ── Accessibility (15%) — carries the a11y floor ──
  {
    id: 'v06',
    item: 'Contrast remains readable for ink, muted, and accent on paper (WCAG 2.1 + APCA)',
    category: 'accessibility',
    how: 'Resolves --paper, --ink, --muted, --muted-dim to RGB and computes WCAG 2.1 contrast ratios. PASS if all clear 4.5:1 (AA body text). WARN if any clear 3:1 but not 4.5:1. FAIL if any below 3:1. APCA Lc values are reported alongside.',
  },
  {
    id: 'v22',
    item: 'Primary button text passes WCAG AA contrast against --signal fill',
    category: 'accessibility',
    how: 'Resolves --signal to RGB, then tests --ink and --paper against it. PASS if the best ratio ≥ 4.5:1. WARN if ≥ 3:1 (large-text pass). FAIL if below 3:1. N/A if --signal is not declared or unresolvable.',
  },
  {
    id: 'v24',
    item: 'Touch targets ≥44px on interactive elements (WCAG 2.5.5 Enhanced)',
    category: 'accessibility',
    how: 'Searches CSS for min-height or min-width ≥ 44px on button/a/input/select selectors. PASS if found. 44px is WCAG 2.2 SC 2.5.5 Target Size (Enhanced), level AAA; the AA minimum, SC 2.5.8, is 24px, and the contract holds the stricter bar. Full verification needs a browser to measure rendered dimensions.',
  },
  {
    id: 'v25',
    item: 'Heading hierarchy: single h1, no skipped levels',
    category: 'accessibility',
    how: 'Parses the HTML for h1-h6 elements. PASS if exactly one h1 and no skipped levels (no h1→h3 jumps). Screen readers and SEO both rely on a logical heading outline.',
  },
  {
    id: 'v27',
    item: 'Input font-size ≥16px (prevents iOS Safari auto-zoom)',
    category: 'accessibility',
    how: 'Searches CSS for input/textarea/select font-size declarations. FAIL if one is below 16px, PASS if the 16px (1rem) floor is declared. With neither, WARN if the page has a text input, textarea or select; N/A if it has none, since nothing can zoom. Inputs below 16px trigger a layout-shift zoom on iPhone that breaks mobile UX.',
  },
  {
    id: 'v35',
    item: 'Forced-colors readiness: @media (forced-colors: active) block present',
    category: 'accessibility',
    how: 'Searches CSS for @media (forced-colors: active) and forced-color-adjust. PASS if both are present. Windows High Contrast Mode and Chrome forced-colors recolor the page; without this media query, critical UI becomes illegible.',
  },
  {
    id: 'v44',
    item: 'Status colors used as text meet contrast in every declared theme',
    category: 'accessibility',
    how: 'Finds the status colors (custom properties named ok, success, warn, warning, error, danger, info, grade-a to grade-f and the like, or a hue the stylesheet also paints as a mark) that a rule uses as text color, directly, through one alias or at reduced alpha. Resolves each in every declared theme (:root, [data-theme] or .dark/.light blocks, prefers-color-scheme blocks; a theme named by part of a compound theme selector also reads that compound’s tokens), including var() chains and color-mix() rounded to the 8-bit color a browser paints. Measures it on a surface the stylesheet attests: the background the rule or another rule for the same element sets, else the nearest ancestor’s in the same selector (a hovered button’s own fill, else its fill at rest), translucent fills composited, else the page background of that theme. PASS if every use clears 4.5:1 (3:1 for 24px, or 18.66px bold; 3:1 for a graphic: an svg, an icon or glyph, a progress bar, a color named for an icon, a currentColor fill) in every theme. FAIL if a color named as a status falls short where it has a hue (Oklch chroma 0.06 or more). WARN if white or grey text under a status name falls short (a general text-contrast miss: the status lives in the fill behind it), if a hue that counts only because the sheet also paints it as a mark falls short (its real surface may be a fill the static engine cannot see), if an ancestor in a hover, active, focus, expanded or open state paints no fill the sheet declares (the engine never FAILs a pairing it cannot attest), if a background cannot be resolved, or if alpha-reduced text clears only at full alpha. Disabled states are exempt, as WCAG 1.4.3 exempts inactive controls. N/A if no status color is used as text. Found on this site: light --warn as text measured 3.51:1.',
  },

  // ── Identity (6%) — engine returns these as category: 'identity' ──
  {
    id: 'v07',
    item: 'Semantic HTML foundation: single h1, title, meta description, landmark',
    category: 'identity',
    how: 'Parses HTML for: exactly one h1, a descriptive <title>, <meta name="description">, and at least one <main>/<header>/<nav> landmark. PASS if all 4 are present. WARN if 1-2 missing. FAIL if 3+ missing.',
  },
  {
    id: 'v34',
    item: 'AI-Disclosure Readiness (EU AI Act Art 50, effective 2026-08-02)',
    category: 'identity',
    how: 'Detects AI-interactive surfaces (chatbots, AI assistants) in the HTML. If detected, checks for disclosure signals (visible "AI" text, aria-label, meta generator, C2PA). PASS if no AI surface is detected (disclosure not required) or if disclosure is present. FAIL if an AI surface is detected without disclosure.',
  },

  // ── Takt (8%) ──
  {
    id: 'v10',
    item: 'Takt interface-feel rules match live CSS and contract.takt',
    category: 'takt',
    how: 'Verifies the static half: stagger enter animation-delay, soften exit transform ease-out, concentric border-radius set. Press-behavior and hit-area require a browser.',
  },
  {
    id: 'v13',
    item: 'Press scale 0.96 on cells, 0.985 on cards/rows (both above the 0.95 floor)',
    category: 'takt',
    how: 'Extracts every transform: scale() value in :active contexts. FAIL if any scale is 0 (a glitch rather than a press) or below 0.95. PASS if real press scales are found above 0.95. The 0.95 floor is the contract minimum; lower reads as a glitch.',
  },

  // ── Cadence (18%) — highest weight, most checks ──
  {
    id: 'v14',
    item: 'Cadence typography rules match live CSS and contract.cadence',
    category: 'cadence',
    how: 'Checks for the Cadence rule set: font-synthesis: none, text-underline-position: from-font, text-decoration-skip-ink: auto, -webkit-font-smoothing: antialiased, -moz-osx-font-smoothing: grayscale, root font-size: 16px, all sizes in rem. PASS if all present. These are Designesy Cadence rules, so without a contract their absence is SKIP in the baseline layer.',
  },
  {
    id: 'v15',
    item: 'Font smoothing: antialiased + grayscale on :root confirmed',
    category: 'cadence',
    how: 'Searches :root or html for -webkit-font-smoothing: antialiased and -moz-osx-font-smoothing: grayscale. PASS if both are present. Prevents subpixel rendering artifacts on dark backgrounds.',
  },
  {
    id: 'v16',
    item: 'Rem-based scale: all text sizes in rem, root at 16px confirmed',
    category: 'cadence',
    how: 'Counts rem-based vs px-based font-size declarations. PASS if the majority are rem and root is 16px. The 16px root is the Cadence floor: iOS Safari auto-zooms inputs below 16px.',
  },
  {
    id: 'v17',
    item: 'Line-height by role: headings 1.08, body 1.55 confirmed',
    category: 'cadence',
    how: 'Extracts line-height values from heading and body selectors. PASS if heading line-heights cluster near 1.08 and body line-heights near 1.55. Tight headings read as deliberate; relaxed body copy reads as confident.',
  },
  {
    id: 'v18',
    item: 'text-wrap: balance + pretty both present in live CSS',
    category: 'cadence',
    how: 'Searches for text-wrap: balance (headings) and text-wrap: pretty (paragraphs). PASS if both are present. Progressive enhancement: unsupported browsers ignore them. A Designesy Cadence rule, so without a contract its absence is SKIP in the baseline layer.',
  },
  {
    id: 'v19',
    item: 'tabular-nums: 8 instances across the live CSS',
    category: 'cadence',
    how: 'Counts font-feature-settings: "tnum" or font-variant-numeric: tabular-nums declarations. PASS if ≥ 8 instances (threshold for a site that takes numeric display seriously). Prevents digits from shifting width as values change.',
  },
  {
    id: 'v20',
    item: '::selection styled with var(--signal) instead of the browser default',
    category: 'cadence',
    how: 'Searches for ::selection rules using var(--signal). PASS if the selection color is the signal token instead of the browser default. The selection color is a small but loud brand surface.',
  },
  {
    id: 'v26',
    item: 'Font family count ≤3 (body + heading + mono)',
    category: 'cadence',
    how: 'Parses all font-family declarations and counts distinct families. PASS if ≤ 3. WARN if 4 or 5. FAIL if 6+. More than 3 families suggests inconsistency and hurts performance.',
  },
  {
    id: 'v46',
    item: 'Type sizes come from the scale',
    category: 'cadence',
    how: "Reads the type scale from the page's own :root type tokens (names such as --text-*, --font-size-*, --fs-* or --type-* whose value is a static rem or px length; a colour token such as --text-muted never counts), takes their values plus their median ratio as the steps, and the smallest token as the floor. Every static rem or px font-size is judged, and since engine 1.5.2 the size inside a font shorthand too (font: 500 0.8rem/1 var(--mono)): off the scale when it sits more than 2.5% from every step, under the floor when it is smaller than the smallest token. A clamp(), min() or max() that moves with a viewport or container unit is deliberate fluid type and is accepted as written; only its lower bound is held to the floor. Relative sizes (em, %, keywords) follow their parent and are not judged. WARN only; SKIP with fewer than three type tokens. v16 asks for rem; this asks whether each rem sits on the scale.",
  },
  {
    id: 'v28',
    item: 'Reading width 45-75ch on prose containers',
    category: 'cadence',
    how: 'Parses each CSS rule and keeps its selector alongside its ch value, then asks whether that selector actually targets prose: paragraph-like elements (p, article, li, blockquote) or prose-named classes (.prose, .lede, .measure, .note). Rules on structural selectors (grid, table, row, flex, pre, code) are excluded, because a measure on a grid narrows one track rather than fixing line length. PASS requires a prose-targeting rule in 45 to 75ch (66ch ideal). WARN covers three distinct states, reported separately: ch rules exist but none reach prose; prose rules exist but all are outside the band; or no ch rule at all. Lines longer than 75ch are hard to track; shorter than 45ch feels choppy. Method change 2026-09-17: v28 previously scanned the stylesheet for any max-width in ch units and passed if one value was in range, without checking which selector carried it, which let this site measure 108.6ch on three pages while scoring zero v28 warnings. The check now requires the measure to reach prose. Two other scored sites moved PASS to WARN under the corrected method, about 0.6 points each; recorded because a method change that moves published grades should be disclosed rather than applied silently.',
  },
  {
    id: 'x01',
    item: 'font-synthesis: none set (Cadence resolved tension)',
    category: 'cadence',
    how: 'Searches for font-synthesis: none. PASS if declared. WARN if font-synthesis is declared but not set to none, or if no rule is found. Prevents the browser from synthesizing bold/italic faces when the real weights are not loaded, a common cause of blurry headlines on Windows.',
  },
  {
    id: 'x02',
    item: 'text-underline-position: from-font set (Cadence resolved tension)',
    category: 'cadence',
    how: 'Searches for text-underline-position: from-font or under. PASS if declared. Uses the font designer\u2019s built-in underline position rather than the browser default, which is usually too low and clips descenders.',
  },
  {
    id: 'x03',
    item: 'text-decoration-skip-ink: auto set',
    category: 'cadence',
    how: 'Searches for text-decoration-skip-ink: auto or none. PASS if declared. Makes underlines skip the rounded parts of letters (g, j, p, q, y), a small typographic refinement that shows attention to craft.',
  },

  // ── Security (5%) — v0.4.0 ──
  {
    id: 'v36',
    item: 'Unicode Security: no UTS #39 confusable characters in token names or CSS identifiers',
    category: 'security',
    how: 'Scans token names, CSS class/id selectors, and url() refs for non-ASCII confusable characters (Cyrillic, Greek, fullwidth) using a Unicode confusable detector. PASS when 0 confusables. FAIL when token-name confusables found (shadowing risk, e.g. --соlor-bg with Cyrillic с vs --color-bg). WARN for class/id/url confusables. Provenance: Unicode Technical Standard #39, Unicode 16.0.0.',
  },

  // ── Spec (4%) — v0.4.0 ──
  {
    id: 'v37',
    item: 'DESIGN.md spec-layer validation (DESIGN.md format lint)',
    category: 'spec',
    how: 'Fetches /DESIGN.md from the target origin and runs the DESIGN.md format\'s linter (11 lint rules: broken token refs, missing primary colors, WCAG contrast, orphaned tokens, section order). PASS on clean lint. WARN on lint warnings. FAIL on lint errors. N/A if /DESIGN.md is not served; this is expected, as no public convention requires it yet.',
    skipReason: 'N/A if /DESIGN.md is not served at the target origin; no public convention requires it yet.',
  },

  // ── Copywriting (8%) — v0.4.0 ──
  {
    id: 'v38',
    item: 'Button text is a verb phrase or recognized command (not a bare noun)',
    category: 'copywriting',
    how: 'Parses button elements and checks if text starts with a verb or recognized command (Save, Cancel, Delete, Edit, Share, Close, Back, Next). WARN if buttons don\'t lead with a verb. N/A if no buttons found. Heuristic: review flagged buttons manually. Grounded in NN/g: "Lead with verbs or verb phrases that clearly outline what will happen after the command is selected."',
  },
  {
    id: 'v39',
    item: 'No trailing period on button text, labels, or tab text',
    category: 'copywriting',
    how: 'Searches button/label/tab elements for trailing periods (excludes ellipsis ...). WARN if found. N/A if no relevant elements. Microsoft Fluent: "Don\'t end text for buttons, radio buttons, labels, or checkboxes with a period." Periods are for full sentences in tooltips, error messages, and dialog bodies only.',
  },
  {
    id: 'v40',
    item: 'Link text is descriptive (not bare "click here", "learn more", "here")',
    category: 'copywriting',
    how: 'Parses anchor elements and checks link text against a blocklist of non-descriptive patterns (click here, here, learn more, read more, more, link, this, that, continue, see more, view details). WARN if matched. N/A if no anchors. WCAG 2.4.4 Link Purpose: link text should describe the destination.',
  },
  {
    id: 'v41',
    item: 'No ALL CAPS UI text except eyebrow labels',
    category: 'copywriting',
    how: 'Searches button/a/label/td/th/p/li/h1-h6 for ALL CAPS text (>3 letters), excluding elements with class containing "eyebrow"/"meta-label" or inline text-transform: uppercase. WARN if found. IBM Carbon: "All caps has been shown to be slower to read." Only eyebrow labels and acronyms should be uppercase.',
  },

  // ── Performance (6%) ──
  {
    id: 'v21',
    item: 'Core Web Vitals plausible: LCP < 2.5s, INP < 200ms, CLS < 0.1',
    category: 'performance',
    how: 'Requires a CDP/Playwright trace to measure LCP, INP, and CLS against the Google thresholds. The static engine cannot do this.',
    manualReason: 'Requires a CDP trace: the engine fetches HTML and CSS, and vitals need a rendered page with timing data.',
  },
];

// The prose above must document exactly the registry's checks, each in its
// registry category. Drift stops the build here, before it reaches a reader.
{
  const drift = [
    ...REGISTRY.filter((r) => !CHECKS.some((c) => c.id === r.id && c.category === r.category)).map((r) => `${r.id} (${r.category}) lacks prose`),
    ...CHECKS.filter((c) => !REGISTRY.some((r) => r.id === c.id)).map((c) => `${c.id} is not in the registry`),
  ];
  if (drift.length) throw new Error(`methodology: check prose has drifted from lib/check-definitions: ${drift.join('; ')}`);
}

const itemOf = (id: string) => REGISTRY.find((r) => r.id === id)?.item ?? id;
const label = (k: string) => CATEGORY_LABELS[k] ?? k;
const share = (w: number) => `${((w / WEIGHT_TOTAL) * 100).toFixed(1)}%`;

const MANUAL_CHECKS = ENGINE_MANUAL_CHECK_COUNT;
const SKIP_CHECKS = CHECKS.filter((c) => c.skipReason).length;
const scoredIn = (k: string) => REGISTRY.filter((r) => r.category === k && r.type === 'auto').length;
const checksIn = (k: string) => CHECKS.filter((c) => c.category === k);
const CATEGORY_COUNT = Object.keys(CATEGORY_WEIGHTS).length;

const CATEGORY_NOTES: Record<string, string> = {
  cadence:
    'Typography rendering discipline: font smoothing, rem scales, line-height, text-wrap, tabular figures, selection styling, font synthesis, underline position and skip-ink.',
  accessibility:
    'WCAG 2.2 AA primitives: contrast, touch targets, heading hierarchy, the input font floor, button text contrast, forced-colors readiness and status colors used as text in every theme. It carries the accessibility floor.',
  semantic:
    'Whether the color system speaks in roles (ink, surface, danger) or in hues (blue-500), and covers the status states. Wired on 2026-08-30, so batch runs before that date score it empty.',
  copywriting:
    'UX copy discipline: verb-led buttons, no trailing periods, descriptive link text, no all-caps. Heuristics grounded in NN/g, Microsoft Fluent, IBM Carbon and WCAG 2.4.4.',
  motion: 'Motion hygiene: no transition: all, will-change kept to transform and opacity, a reduced-motion block, duration tokens, and content that stays visible when motion is paused.',
  tokens: 'Token architecture: the --paper foundation, and whether tokens are layered from primitive to semantic to component.',
  takt: 'Interaction feel: press scales above the 0.95 floor (0.96 for cells, 0.985 for cards, 0.995 for surfaces). Named for the German word for precise, musical timing.',
  security: 'Unicode security: UTS #39 confusable detection in token names and CSS identifiers, against Cyrillic and Greek homoglyphs shadowing Latin names.',
  poise:
    'Interaction poise: hover lifts, press-settle, keyboard-path documentation and the sound toggle. The static half is read from CSS; the interaction half needs a browser.',
  identity: 'Document identity: semantic landmarks (h1, title, meta description, main, header, nav) and AI-disclosure readiness (EU AI Act, Article 50).',
  interaction: 'Focus visibility: :focus-visible rings declared.',
  performance: 'Core Web Vitals (LCP, INP, CLS). They need a CDP or Playwright trace, so the static engine marks them manual; the weight is held in reserve.',
  spec: 'The DESIGN.md spec layer: the DESIGN.md format’s linter, run when a site serves /DESIGN.md and not applicable otherwise.',
  responsive: 'Horizontal overflow at 375, 720, 860 and 1080 px and up. It needs a browser viewport, so the static engine marks it manual; the weight is held in reserve.',
};

const BAND_NOTES: Record<string, string> = {
  A: 'Ships the contract’s primitives and passes nearly every check the engine can run, with none failing.',
  B: 'A solid foundation, with a few checks missing or warned.',
  C: 'Clear gaps in cadence, motion or accessibility. The accessibility floor caps a site here.',
  D: 'Gaps across several categories.',
  F: 'Missing the primitives the contract reads: token systems, reduced-motion blocks, font-synthesis rules.',
};

// The grade bands, from the engine's own floors (engine-v05.ts, held to
// gradeForCraftScore). The site's grade list must name the same letters in
// the same order, or the build stops here.
if (GRADES.join('') !== GRADE_FLOORS.map((g) => g.grade).join('')) {
  throw new Error(`methodology: lib/data/cohort GRADES (${GRADES.join('')}) and the engine's grade floors (${GRADE_FLOORS.map((g) => g.grade).join('')}) disagree`);
}
const BANDS = GRADE_FLOORS.map((g, i) => {
  const above = GRADE_FLOORS[i - 1];
  const range = !above ? `${g.from} and up` : g.from === 0 ? `under ${above.from}` : `${g.from} to ${fmt(above.from - 0.1)}`;
  return { ...g, range };
});
const gradeAt = (score: number) => GRADE_FLOORS.find((g) => score >= g.from)?.grade ?? 'F';

// The hard-fail ceilings, grouped by the cap they set, for the formula.
const CAP_GROUPS = [...new Set(CEILINGS.map((c) => c.cap))].map((cap) => ({
  cap,
  ids: CEILINGS.filter((c) => c.cap === cap).map((c) => c.id),
}));

// A worked composite: strong hygiene, middling craft.
const EX = { hygiene: 98, craft: 60 };
const EX_BLEND = fmt(Math.round((COMPOSITE.hygieneWeight * EX.hygiene + COMPOSITE.craftWeight * EX.craft) * 10) / 10);
const EX_COMP = statedComposite(EX.hygiene, EX.craft, 100, 0);

// The scoring formula, line by line: a comment line starts with '#'.
const FORMULA: string[] = [
  '# Hygiene axis (S_hygiene): the static engine, on the HTML and CSS served',
  'checkWeight = CATEGORY_WEIGHTS[category] / count(scored checks in category)',
  'PASS → 1.0 × checkWeight    WARN → 0.5 × checkWeight    FAIL → 0',
  'MANUAL, N/A → left out of the total',
  'weighted = round( Σ points / Σ weights × 1000 ) / 10',
  'score = max( 0, weighted − min( Σ slop deductions, 20 ) )',
  '# Originality O1 to O7: reported with the result, adds 0',
  `if (a11yPct < ${A11Y_FLOOR.under}) score = min( score, ${fmt(A11Y_FLOOR.cap)} )`,
  `if (any check FAILs) score = min( score, ${fmt(ANY_FAIL_CAP)} )`,
  ...CAP_GROUPS.map((g) => `if (${g.ids.join(' | ')} FAIL) score = min( score, ${fmt(g.cap)} )`),
  '',
  '# Craft axis (S_craft): twelve checks on the rendered page',
  'categoryPct = mean( subscores of the category’s three checks )',
  `S_craft = Σ categoryWeight × categoryPct / 100    # weights ${CRAFT_CATEGORIES.map((c) => c.weight).join(' + ')} = 100`,
  '',
  '# The composite (S_comp): non-compensatory',
  `S_comp = round1( min( ${COMPOSITE.hygieneWeight} × S_hygiene + ${COMPOSITE.craftWeight} × S_craft,`,
  `                      Cap_hygiene, S_craft + ${fmt(COMPOSITE.craftLead)}, Cap_craft ) )`,
];

const STEPS = [
  { title: 'Weigh the checks', text: 'Each scored hygiene check carries its category’s weight, split across that category’s scored checks. Pass counts 1, warn 0.5, fail 0.' },
  { title: 'Subtract slop', text: 'Twelve anti-slop rules take up to 20 points off for recognisable template patterns.' },
  { title: 'Apply the floor', text: `Accessibility under ${A11Y_FLOOR.under}% caps the hygiene score at ${fmt(A11Y_FLOOR.cap)}, a ${gradeAt(A11Y_FLOOR.cap)}.` },
  { title: 'Apply the ceilings', text: `Any failing check caps the hygiene score at ${fmt(ANY_FAIL_CAP)}, a ${gradeAt(ANY_FAIL_CAP)}. ${CEILINGS.length} severe failures cap it at ${CAP_GROUPS.map((g) => fmt(g.cap)).join(', ')}.` },
  { title: 'Measure the craft', text: `${CRAFT_COUNT} compositional checks read the rendered page. Each gives a verdict and a subscore inside that verdict’s band, and the weighted subscores make S_craft.` },
  { title: 'Compose the verdict', text: `The two axes blend ${COMPOSITE.hygieneWeight} to ${COMPOSITE.craftWeight}, then the lowest of three caps binds: the hygiene cap, S_craft plus ${fmt(COMPOSITE.craftLead)}, and the craft cap.` },
];

// Validation reports (scripts/*.json), with their own dates.
const day = (iso: string) => iso.slice(0, 10);
type Knob = { label: string; gradeChanges: number; rankPositionsMoved: number; maxScoreDelta: number };
const KNOBS = Object.entries(SENSITIVITY.leaderboard as Record<string, Knob>).map(([key, k]) => ({ key, ...k }));
const MOVING = KNOBS.filter((k) => k.gradeChanges > 0).sort((a, b) => b.gradeChanges - a.gradeChanges || b.rankPositionsMoved - a.rankPositionsMoved);
const STILL = KNOBS.length - MOVING.length;
const knob = (key: string) => KNOBS.find((k) => k.key === key);
const UNIFORM = KNOBS.filter((k) => /^w[+-]/.test(k.key));
const OAT = KNOBS.filter((k) => k.key.startsWith('oat-'));
const OAT_MAX_FLIPS = Math.max(...OAT.map((k) => k.gradeChanges));
const OAT_MAX_DELTA = Math.max(...OAT.map((k) => k.maxScoreDelta));
// The method's judgment calls, ranked by the most grades any of their knobs
// moves in this report. Read from the data, because the order changes between
// runs: on 2026-09-28 slop came second; on 2026-10-12 originality and the bands
// both moved more grades than slop did.
const JUDGMENT_CALLS = ([
  ['the WARN credit', ['warn-0.25', 'warn-0.75']],
  ['the originality lift', ['orig+5']],
  ['the slop deduction', ['slop+5']],
  ['the grade bands', ['bands-tight', 'bands-loose']],
  ['the accessibility floor', ['a11y-50', 'a11y-70']],
  ['the ceilings', ['nocaps', 'no-anyfail']],
] as const)
  .map(([name, keys]) => ({ name, flips: Math.max(0, ...keys.map((k) => knob(k)?.gradeChanges ?? 0)) }))
  .filter((c) => c.flips > 0)
  .sort((a, b) => b.flips - a.flips);
const [TOP_CALL, ...NEXT_CALLS] = JUDGMENT_CALLS;

type DiffRow = { url: string; v030: { score: number; grade: string }; v040: { score: number; grade: string }; delta: number };
// A site the engine could not read on a run is an error row in that report,
// never scored (scripts/live-score.mjs). The page counts those rows and names
// no site: it shows each study's aggregate figures only.
const DIFF_ALL = SCORE_DIFF.rows as unknown as (DiffRow | { url: string; error: string })[];
const DIFF_ROWS = DIFF_ALL.filter((r): r is DiffRow => !('error' in r));
const DIFF_UNREAD = DIFF_ALL.filter((r) => 'error' in r);
const NUMBER_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
/** " Three sites are left out: the engine could not read them on that run." or "". */
const unread = (list: readonly unknown[] | undefined) => {
  const n = list?.length ?? 0;
  if (n === 0) return '';
  return n === 1
    ? ' One site is left out: the engine could not read it on that run.'
    : ` ${NUMBER_WORDS[n] ?? String(n)} sites are left out: the engine could not read them on that run.`;
};
const ORDER = 'FDCBA';
const DIFF_UP = DIFF_ROWS.filter((r) => ORDER.indexOf(r.v040.grade) > ORDER.indexOf(r.v030.grade)).length;
const DIFF_DOWN = DIFF_ROWS.filter((r) => ORDER.indexOf(r.v040.grade) < ORDER.indexOf(r.v030.grade)).length;
const DIFF_MAX_UP = Math.max(...DIFF_ROWS.map((r) => r.delta));
const DIFF_MAX_DOWN = Math.min(...DIFF_ROWS.map((r) => r.delta));

const K = BLIND.kappa;
const AXE = (BLIND.method.match(/axe-core [\d.]+/) ?? ['axe-core'])[0];

// The rule tables, as data: what the engine route implements for slop,
// originality and the hard-fail ceilings.
const SLOP_RULES = [
  { id: 'S1', name: 'Overused fonts', pattern: <>Inter, Roboto, Open Sans, Montserrat, Poppins, Lato, Space Grotesk, Instrument Serif or Geist in <code>font-family</code></>, sev: 5, trigger: <>1+ match in any <code>font-family</code></> },
  { id: 'S2', name: 'Full-page gradient', pattern: <>A multi-color <code>linear-gradient</code> on body or html, or a fixed or <code>inset: 0</code> overlay (1px hairlines excluded)</>, sev: 5, trigger: <>A gradient with <code>position: fixed</code>, <code>inset: 0</code> or <code>100vw</code>/<code>100vh</code> in the same block</> },
  { id: 'S3', name: 'Purple or violet gradient', pattern: <><code>linear-gradient</code> with any of #615fff, #8e51ff, #4f39f6, #7f22fe, #a855f7, #9333ea, #7c3aed, #6d28d9, #5b21b6, #4c1d95</>, sev: 4, trigger: <>1+ match in a <code>background</code> with a gradient</> },
  { id: 'S4', name: 'Gradient text', pattern: <><code>background-clip: text</code> over a gradient spanning two or more hue families (45° buckets; <code>var()</code> stops and neutrals ignored)</>, sev: 4, trigger: <>2+ distinct non-neutral hue families in the stops</> },
  { id: 'S5', name: 'Default palette hexes', pattern: <>3+ of #0f172a, #1e293b, #334155, #615fff, #8e51ff, #4f39f6, #7f22fe, #6366f1, #8b5cf6, #a78bfa, #0d6efd, #007bff</>, sev: 5, trigger: <>3+ hex matches in CSS</> },
  { id: 'S6', name: 'Repeated card grid', pattern: <>3+ classes matching <code>.(card|panel|tile|feature|item|box|cell|block)</code> on a repeating grid</>, sev: 5, trigger: <>3+ card-like classes and <code>grid-template-columns: repeat(auto-fit|auto-fill|N)</code></> },
  { id: 'S7', name: 'Emoji as icons', pattern: <>Emoji (U+1F300 to 1FAFF, 2600 to 27BF, 1F1E6 to 1F1FF) inside <code>&lt;button&gt;</code> or a CTA link</>, sev: 4, trigger: <>2+ emoji in buttons or CTAs</> },
  { id: 'S8', name: 'AI-pill badges', pattern: <>“AI-powered”, “Generate”, “Chat with AI”, “Powered by AI”, “Built with AI”, “AI-driven”</>, sev: 3, trigger: <>1+ match in the HTML text</> },
  { id: 'S9', name: 'Lorem ipsum', pattern: <>“lorem ipsum”, “dolor sit amet”, “consectetur adipiscing”, “sed do eiusmod”, “tempor incididunt”</>, sev: 5, trigger: <>1+ match in the HTML text</> },
  { id: 'S10', name: 'Single font family', pattern: <>One non-generic <code>font-family</code> on the whole page (serif, sans-serif, monospace and system-ui excluded)</>, sev: 4, trigger: <>Exactly one family name</> },
  { id: 'S11', name: 'Marketing buzzwords', pattern: <>2+ of the rule&apos;s word list (streamline, empower, world-class, enterprise-grade, next-generation, disrupt and similar)</>, sev: 3, trigger: <>2+ in the body text, tags stripped</> },
  { id: 'S12', name: 'Placeholder images', pattern: <>URLs from via.placeholder, placehold.co, placeholder.com, dummyimage, picsum.photos, loremflickr or unsplash.com/random</>, sev: 4, trigger: <>1+ match in the HTML</> },
];

const ORIGINALITY = [
  { id: 'O1', name: 'Bespoke easing', detection: <>Distinct <code>cubic-bezier()</code> curves outside the preset set (ease and its variants, Material, Tailwind v4, Bootstrap). A <code>linear()</code> spring with a body of 20+ characters counts as overshoot.</>, points: '1 for 1 to 2 curves · 3 for 3+ · +2 with overshoot · at most 5' },
  { id: 'O2', name: 'Modern layout', detection: <>How many of <code>clamp()</code>, <code>container-type</code> or <code>@container</code>, and <code>subgrid</code> are present</>, points: '1 for one · 2 for two or more' },
  { id: 'O3', name: 'Typographic detail', detection: <><code>font-feature-settings</code>, <code>font-variant-numeric</code>, <code>hanging-punctuation</code>, <code>text-underline-offset</code>, <code>font-optical-sizing</code></>, points: '1 for one · 2 for two or more' },
  { id: 'O4', name: 'Tiered reduced motion', detection: <>A <code>prefers-reduced-motion</code> query that is targeted, where a blanket <code>{'* { animation: none }'}</code> earns nothing</>, points: '1, when targeted' },
  { id: 'O5', name: 'Motion choreography', detection: <>Scroll-driven animation (<code>animation-timeline</code>, <code>view-timeline</code>, <code>animation-range</code>), view transitions, or named <code>@keyframes</code></>, points: '1 for 3+ named keyframes · 2 for scroll-driven or view transitions' },
  { id: 'O6', name: 'Bespoke iconography', detection: <>Inline <code>&lt;svg viewBox&gt;</code> or <code>&lt;symbol&gt;</code> elements, placed by hand rather than from an icon font</>, points: '1 for 3+ inline SVGs or 2+ symbols' },
  { id: 'O7', name: 'Semantic tokens', detection: <>Role-named custom properties such as <code className="dx-nowrap">--surface</code>, <code className="dx-nowrap">--ink</code>, <code className="dx-nowrap">--paper</code>, over hue names like <code className="dx-nowrap">--color-blue-500</code>. The shadcn fingerprint (6+ of its default names) scores zero.</>, points: '2 for 4+ · 4 for 8+ · +2 layering · +2 theming · at most 6' },
];


const TOC = [
  { id: 'scoring-math', label: 'How a score is made' },
  { id: 'contract-first', label: 'Contract-first grading' },
  { id: 'craft-axis', label: 'The craft axis' },
  { id: 'composite', label: 'The composite' },
  { id: 'category-weights', label: 'Category weights' },
  { id: 'grade-bands', label: 'Grade bands' },
  { id: 'a11y-floor', label: 'Accessibility floor' },
  { id: 'anti-slop', label: 'Anti-slop deduction' },
  { id: 'originality-lift', label: 'Originality, reported' },
  { id: 'hard-fail-ceilings', label: 'Hard-fail ceilings' },
  { id: 'what-engine-measures', label: 'What it measures' },
  { id: 'what-engine-skips', label: 'What it skips' },
  { id: 'validation', label: 'How the method is tested' },
  { id: 'checks', label: 'Every check' },
];

const VERDICTS: CraftVerdict[] = ['PASS', 'WARN', 'FAIL'];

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

/** A plain table on the Wave B surface: the first column a row header. */
function Table({ caption, head, rows, num = [] }: { caption: string; head: ReactNode[]; rows: ReactNode[][]; num?: number[] }) {
  return (
    <div className="wb-table-wrap" data-scroll-region={caption}>
      <table className="wb-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className={num.includes(i) ? 'is-num' : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) =>
                j === 0 ? (
                  <th key={j} scope="row">
                    {c}
                  </th>
                ) : (
                  <td key={j} className={num.includes(j) ? 'is-num' : undefined}>
                    {c}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Formula({ lines, label: name }: { lines: string[]; label: string }) {
  return (
    <pre className="wb-pre mc-formula">
      <code tabIndex={0} aria-label={name}>
        {lines.map((line, i) => {
          const at = line.indexOf('    # ');
          if (line.startsWith('#'))
            return (
              <span className="mc-c" key={i}>
                {line}
                {'\n'}
              </span>
            );
          return (
            <span key={i}>
              {at > 0 ? line.slice(0, at) : line}
              {at > 0 && <span className="mc-c">{line.slice(at)}</span>}
              {'\n'}
            </span>
          );
        })}
      </code>
    </pre>
  );
}

export default function MethodologyPage() {
  return (
    <>
      <Topbar scrolled />
      <main id="main-content" data-pagefind-body className="wb-page mc-page" data-pagefind-meta="priority:high">
        <section className="wb-hero">
          <h1 className="wb-h1">Methodology</h1>
          <p className="wb-lede">Two axes, one verdict, and caps that neither axis can buy past.</p>
          <p className="wb-note">
            The hygiene axis asks whether a site ships the contract’s primitives: {ENGINE_CHECK_COUNT} deterministic
            checks on the HTML and CSS it serves. The craft axis asks whether the page is composed: {CRAFT_COUNT} checks on
            the rendered page. No language model and no human judgment, only measurements anyone can re-run.
          </p>
          <p className="wb-note">
            {ENGINE_CHECK_COUNT} hygiene checks · {ENGINE_SCORED_CHECK_COUNT} scored · {MANUAL_CHECKS} manual · {SKIP_CHECKS}{' '}
            conditional · {CATEGORY_COUNT} categories · {CRAFT_COUNT} craft checks · engine {ENGINE_VERSION} · contract{' '}
            {CONTRACT_VERSION}
          </p>
          <div className="wb-actions">
            <Link className="wb-btn wb-btn--primary" href="/score" data-cuelume-press>
              Score a site
            </Link>
          </div>
          <details className="wb-details mc-toc">
            <summary className="wb-summary">On this page</summary>
            <ol className="mc-toc-list">
              {TOC.map((t) => (
                <li key={t.id}>
                  <a className="wb-link" href={`#${t.id}`}>
                    {t.label}
                  </a>
                </li>
              ))}
            </ol>
          </details>
        </section>

        <section className="wb-section" id="scoring-math" aria-labelledby="m-math-h">
          <SecHead id="m-math-h" title="How a score is made">
            <p className="wb-note">Six steps: four on the hygiene axis, one on the craft axis, one to compose them.</p>
          </SecHead>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <ReadAlong lang="en">
                <div className="mc-stack">
                  <p className="wb-prose">
                    The engine fetches the page’s HTML and every stylesheet it links, parses the :root custom properties, and
                    runs <strong>{ENGINE_CHECK_COUNT} deterministic checks</strong> across{' '}
                    <strong>{CATEGORY_COUNT} weighted categories</strong>. Each check returns PASS, WARN, FAIL, MANUAL or N/A.
                    Their weighted average, less an anti-slop deduction and under two caps, is the hygiene score.
                  </p>
                  <p className="wb-prose">
                    <strong>It reads the delivered response.</strong> The engine reads the HTML the server sends and the
                    stylesheets it links. It runs no JavaScript and waits for no hydration, so on a site that renders in the
                    browser every hygiene check reads the markup that arrives over the wire: a heading injected by script is
                    absent to it, and a token set at runtime is missing from the CSS it fetched.
                  </p>
                  <p className="wb-prose">
                    That is a deliberate trade. The score stays deterministic, reproducible and cheap: the same input yields
                    the same output, which is what makes a score comparable week to week. Every result carries a receipt with
                    retrieved_at, engine_version and a digest of the verdicts, so anyone can re-run the URL and confirm the
                    answer.
                  </p>
                  <p className="wb-prose">
                    MANUAL and N/A checks are left out of both numerator and denominator, as Lighthouse does with manual
                    audits, so no site is penalised for what the static engine cannot run or what does not apply. The{' '}
                    {MANUAL_CHECKS} manual checks need a browser viewport, a performance trace or live interaction; the{' '}
                    {SKIP_CHECKS === 1 ? 'conditional check applies' : `${SKIP_CHECKS} conditional checks apply`} only when a
                    site serves what it reads.
                  </p>
                </div>
              </ReadAlong>
            </div>
            <div className="wb-cell wb-wall">
              <h3 className="wb-h3">The pipeline, in order</h3>
              <ol className="mc-steps">
                {STEPS.map((s) => (
                  <li key={s.title}>
                    <h4 className="wb-label">{s.title}</h4>
                    <p className="wb-prose">{s.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="wb-cell">
            <h3 className="wb-h3">The formula</h3>
            <Formula lines={FORMULA} label="The scoring formula" />
            <p className="wb-note">
              round(… × 1000) / 10 and round1 keep one decimal place: 95.2, never 95.2347. Each ceiling’s value is read from
              the engine at build time.
            </p>
          </div>
        </section>

        <section className="wb-section" id="contract-first" aria-labelledby="m-contract-h">
          <SecHead id="m-contract-h" title="Contract-first grading">
            <p className="wb-note">Engine {ENGINE_VERSION} grades a page against a design contract, or gives no grade.</p>
          </SecHead>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <p className="wb-prose">
                A score says how closely a page keeps a contract, so it needs one. A team sends its own contract with the
                request and is scored against it. {[...SELF_HOSTS][0]} is held to Designesy’s own contract, under Strict rules.
              </p>
              <p className="wb-prose">
                Any other site that sends no contract gets the <strong>{BASELINE_IDS.length} baseline checks</strong> as
                findings, with no score and no grade, and its own /DESIGN.md when it publishes one, so a client can offer to
                score the page against it.
              </p>
            </div>
            <dl className="wb-cell wb-wall mc-defs">
              <div>
                <dt>With a contract</dt>
                <dd className="wb-prose">Every check, a hygiene score and a grade, against the contract sent.</dd>
              </div>
              <div>
                <dt>Without one</dt>
                <dd className="wb-prose">{BASELINE_IDS.length} baseline findings. No score, no grade.</dd>
              </div>
              <div>
                <dt>The universal scope</dt>
                <dd className="wb-prose">
                  Retired. Deprecated since {UNIVERSAL_RETIREMENT.since}, refused from {UNIVERSAL_RETIREMENT.sunset}.
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="wb-section" id="craft-axis" aria-labelledby="m-craft-h">
          <SecHead id="m-craft-h" title="The craft axis">
            <p className="wb-note">
              {CRAFT_COUNT} checks in {CRAFT_CATEGORIES.length} categories, read from the rendered page in a browser.
            </p>
          </SecHead>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <p className="wb-prose">
                A site can ship every primitive and still be a wall of boxes. The craft axis measures the composition: how many
                boxes the page draws and how deep they nest, whether its content keeps to a few shared rails, how many colours
                its borders use, how much of its text is mono, and what the first viewport holds.
              </p>
              <p className="wb-prose">
                Each check gives a verdict and a continuous subscore that must sit inside that verdict’s band. A category’s
                score is the mean of its three subscores, and S_craft is their weighted sum. A discrete S_craft from the
                verdict points is reported beside it; the ship gate reads the continuous one.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-prose">
                The evaluator ships in the score package (@designesy/score, evaluateCraftV05) and reads a browser’s
                measurements of the page. The static engine behind Score a site runs no browser, so its answer carries the
                hygiene axis.
              </p>
            </div>
          </div>

          <DataFigure
            id="m-craft"
            title="The weight each craft category carries"
            note="Out of 100. Each category holds three checks."
            source="Weights from engine-v05.ts, held to packages/score’s CRAFT_CATEGORY_WEIGHTS by the build."
            table={
              <Table
                caption="Craft categories, their checks and weights."
                head={['Category', 'Checks', 'Weight']}
                num={[2]}
                rows={CRAFT_CATEGORIES.map((c) => [c.name, c.checks.join(', '), c.weight])}
              />
            }
          >
            <RowBars
              max={Math.max(...CRAFT_CATEGORIES.map((c) => c.weight))}
              label={`Craft category weights out of 100: ${CRAFT_CATEGORIES.map((c) => `${c.name} ${c.weight}`).join(', ')}.`}
              rows={CRAFT_CATEGORIES.map((c) => ({
                key: c.id,
                label: c.name,
                meta: `${c.checks[0]} to ${c.checks[c.checks.length - 1]}`,
                value: c.weight,
                display: String(c.weight),
              }))}
            />
          </DataFigure>

          <Table
            caption="The twelve craft checks: what each reads from the rendered page."
            head={['Check', 'Category', 'What it reads']}
            rows={CRAFT_CATEGORIES.flatMap((cat) =>
              cat.checks.map((id) => [
                <span key="c">
                  <span className="mc-id">{id}</span>{` ${CRAFT_CHECKS[id].name}`}
                </span>,
                cat.name,
                CRAFT_CHECKS[id].reads,
              ]),
            )}
          />

          <div className="wb-cell">
            <h3 className="wb-h3">Verdict bands</h3>
            <Table
              caption="Craft verdicts: the subscore band each must sit in, and its points."
              head={['Verdict', 'Subscore band', 'Points']}
              num={[1, 2]}
              rows={VERDICTS.map((v) => [v, `${fmt(CRAFT_BANDS[v].from)} to ${fmt(CRAFT_BANDS[v].to)}`, fmt(CRAFT_BANDS[v].points)])}
            />
          </div>
        </section>

        <section className="wb-section" id="composite" aria-labelledby="m-comp-h">
          <SecHead id="m-comp-h" title="The composite">
            <p className="wb-note">Non-compensatory: a strong axis cannot buy back a weak one.</p>
          </SecHead>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <Formula
                label="The composite formula"
                lines={[
                  `S_comp = round1( min(`,
                  `  ${COMPOSITE.hygieneWeight} × S_hygiene + ${COMPOSITE.craftWeight} × S_craft,`,
                  `  Cap_hygiene,`,
                  `  S_craft + ${fmt(COMPOSITE.craftLead)},`,
                  `  Cap_craft`,
                  `) )`,
                ]}
              />
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-prose">
                The blend weighs hygiene a little over craft, then the lowest of three caps binds. A page at {EX.hygiene}{' '}
                hygiene and {EX.craft} craft blends to {EX_BLEND} and is held to <strong>{fmt(EX_COMP)}</strong>, its craft
                score plus {fmt(COMPOSITE.craftLead)}: clean code cannot carry a crowded page to an A.
              </p>
            </div>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h3 className="wb-h3">Cap_craft</h3>
              <Table
                caption="The craft cap, by the craft score and its failing checks."
                head={['When', 'Cap']}
                num={[1]}
                rows={CRAFT_CAP_RULES.map((r) => [r.when, fmt(r.cap)])}
              />
            </div>
            <div className="wb-cell">
              <h3 className="wb-h3">Cap_hygiene</h3>
              <Table
                caption="The hygiene cap on the composite."
                head={['When', 'Cap']}
                num={[1]}
                rows={HYGIENE_CAP_RULES.map((r) => [r.when, fmt(r.cap)])}
              />
            </div>
          </div>
          <div className="wb-cell">
            <h3 className="wb-h3">The ship gate</h3>
            <p className="wb-prose">
              A page ships when its continuous S_craft is {fmt(SHIP_GATE.minCraft)} or more, with{' '}
              {SHIP_GATE.maxCraftFails === 0 ? 'no craft check failing' : `at most ${SHIP_GATE.maxCraftFails} craft FAILs`}, and
              every alignment gate holds.
            </p>
            <Table
              caption="The alignment, collision and hero-parity gates, each with its limit."
              head={['Alignment gate', 'Limit']}
              num={[1]}
              rows={ALIGNMENT_GATES.map((g) => [g.reads, g.limit])}
            />
          </div>
        </section>

        <section className="wb-section" id="category-weights" aria-labelledby="m-weights-h">
          <SecHead id="m-weights-h" title="Category weights">
            <p className="wb-note">
              The hygiene axis. Weights are relative and sum to {WEIGHT_TOTAL}; a category’s share is its weight over{' '}
              {WEIGHT_TOTAL}, counted only over the categories a site can be scored in. Performance and responsive have no
              scored checks in the static engine, so their weight is held in reserve.
            </p>
          </SecHead>
          <DataFigure
            id="m-weights"
            title="The weight each hygiene category carries"
            note={`Heaviest first, to scale, with each category’s share of the ${WEIGHT_TOTAL} total.`}
            source="Weights from lib/check-definitions, which mirrors the engine route."
            table={
              <Table
                caption={`Category weights, their share of ${WEIGHT_TOTAL}, and check counts.`}
                head={['Category', 'Weight', 'Share', 'Checks', 'Scored']}
                num={[1, 2, 3, 4]}
                rows={[
                  ...CATEGORY_ORDER.map((k) => [label(k), CATEGORY_WEIGHTS[k], share(CATEGORY_WEIGHTS[k]), checksIn(k).length, scoredIn(k)]),
                  ['Total', WEIGHT_TOTAL, '100%', ENGINE_CHECK_COUNT, ENGINE_SCORED_CHECK_COUNT],
                ]}
              />
            }
          >
            <RowBars
              max={Math.max(...Object.values(CATEGORY_WEIGHTS))}
              label={`Category weights, heaviest first: ${CATEGORY_ORDER.map((k) => `${label(k)} ${CATEGORY_WEIGHTS[k]}`).join(', ')}; ${WEIGHT_TOTAL} in all.`}
              rows={CATEGORY_ORDER.map((k) => ({
                key: k,
                label: label(k),
                meta: share(CATEGORY_WEIGHTS[k]),
                value: CATEGORY_WEIGHTS[k],
                display: String(CATEGORY_WEIGHTS[k]),
              }))}
            />
          </DataFigure>
        </section>

        <section className="wb-section" id="grade-bands" aria-labelledby="m-bands-h">
          <SecHead id="m-bands-h" title="Grade bands">
            <p className="wb-note">
              The letter is a threshold on the number, the same on either axis and on the composite: F under{' '}
              {BANDS[BANDS.length - 2].from}, then a grade every ten points. An A needs {BANDS[0].from} and no failing check.
            </p>
          </SecHead>
          <Table
            caption="The grade bands: each letter's range and what it says."
            head={['Grade', 'Range', 'What it says']}
            rows={BANDS.map((b) => [b.grade, b.range, BAND_NOTES[b.grade]])}
          />
        </section>

        <section className="wb-section" id="a11y-floor" aria-labelledby="m-floor-h">
          <SecHead id="m-floor-h" title="Accessibility floor" />
          <div className="wb-grid-2">
            <div className="wb-cell">
              <p className="wb-prose">
                <strong>
                  If the accessibility category scores under {A11Y_FLOOR.under}%, the hygiene score is capped at{' '}
                  {fmt(A11Y_FLOOR.cap)}, a {gradeAt(A11Y_FLOOR.cap)}, however high the weighted score.
                </strong>{' '}
                Perfect tokens and no accessibility cannot make an A, and the same floor holds the composite through
                Cap_hygiene.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-prose">
                The floor is a softer form of the DSAF enterprise-grade rule, which requires 75 in accessibility. Sixty is
                strict enough to stop the all-tokens, no-access failure and lenient enough that a site passing three of six
                accessibility checks keeps its score. The cap binds only above {fmt(A11Y_FLOOR.cap)}: a score already under it
                is left as it is.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" id="anti-slop" aria-labelledby="m-slop-h">
          <SecHead id="m-slop-h" title="Anti-slop deduction">
            <p className="wb-note">
              Per rule, at most 5 points; in all, at most 20. A rule deducts min(severity × min(instances, 3), 5): three
              sightings are enough to flag a pattern.
            </p>
          </SecHead>
          <p className="wb-prose">
            A site can meet every contract rule and still look generic. A second pass runs <strong>12 anti-slop rules</strong>{' '}
            (S1 to S12) against the most recognisable template patterns, and each one found takes points off the weighted score
            directly. The deduction is flat, so a sparser site cannot game it.
          </p>
          <Table
            caption="The twelve anti-slop rules: pattern, severity and trigger."
            head={['Rule', 'Pattern', 'Severity', 'Trigger']}
            num={[2]}
            rows={SLOP_RULES.map((r) => [
              <span key="r">
                <span className="mc-id">{r.id}</span>{` ${r.name}`}
              </span>,
              r.pattern,
              r.sev,
              r.trigger,
            ])}
          />
        </section>

        <section className="wb-section" id="originality-lift" aria-labelledby="m-orig-h">
          <SecHead id="m-orig-h" title="Originality, reported and unscored">
            <p className="wb-note">The lift is retired: it added up to 8 points through contract v0.4, and adds none now.</p>
          </SecHead>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <p className="wb-prose">
                Seven kinds of craft (O1 to O7), each detectable from CSS and HTML alone, are still detected and reported with
                every result. They used to lift the score by up to 8 points, which let a page with live warnings round up to
                100. Composition is now measured where it shows, on the craft axis, so the signals stay as diagnostics.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-prose">
                The build holds the page to this: it runs the engine with an 8-point lift passed in, and stops if the score
                moves.
              </p>
            </div>
          </div>
          <Table
            caption="The seven originality signals: what is detected and the points it once earned."
            head={['Signal', 'Detection', 'Points it earned']}
            rows={ORIGINALITY.map((o) => [
              <span key="o">
                <span className="mc-id">{o.id}</span>{` ${o.name}`}
              </span>,
              o.detection,
              o.points,
            ])}
          />
        </section>

        <section className="wb-section" id="hard-fail-ceilings" aria-labelledby="m-ceil-h">
          <SecHead id="m-ceil-h" title="Hard-fail ceilings">
            <p className="wb-note">
              A page with a failing check is never an A: any FAIL caps the hygiene score at {fmt(ANY_FAIL_CAP)}, a{' '}
              {gradeAt(ANY_FAIL_CAP)}. Some failures cap it lower, whatever else is strong. The caps apply last, after the
              slop deduction and the floor.
            </p>
          </SecHead>
          <DataFigure
            id="m-caps"
            title="How far a score can climb under each cap"
            note="The grade scale from 0 to 100, its band edges drawn through every row. Each bar runs to its cap, and the tick marks it."
            source="Read at build time by running the engine’s scoreArithmetic with each check failing alone."
            table={
              <Table
                caption="Each cap on the hygiene score, highest first, and what sets it."
                head={['Set by', 'Cap', 'Best grade']}
                num={[1]}
                rows={CAP_ROWS.map((r) => [r.label, fmt(r.cap), gradeAt(r.cap)])}
              />
            }
          >
            <CapScale
              rows={CAP_ROWS.map((r) => ({ key: `${r.cap}-${r.label}`, label: r.label, cap: r.cap }))}
              bands={GRADE_FLOORS.map((g) => ({ grade: g.grade, from: g.from }))}
              label={`Caps on the grade scale, highest first: ${CAP_ROWS.map((r) => `${r.label} ${fmt(r.cap)}, a ${gradeAt(r.cap)}`).join('; ')}. Grade edges at ${GRADE_FLOORS.filter((g) => g.from > 0).map((g) => g.from).reverse().join(', ')}.`}
            />
          </DataFigure>
          <Table
            caption="The hard-fail ceilings: the failing check, its cap, and the engine's reason."
            head={['Check', 'Cap', 'The engine’s reason']}
            num={[1]}
            rows={CEILINGS.map((c) => [
              <span key="c">
                <span className="mc-id">{c.id}</span>{` ${itemOf(c.id)}`}
              </span>,
              fmt(c.cap),
              c.reason,
            ])}
          />
        </section>

        <section className="wb-section" id="what-engine-measures" aria-labelledby="m-meas-h">
          <SecHead id="m-meas-h" title="What it measures" />
          <dl className="wb-grid-2 mc-defs">
            <div className="wb-cell">
              <dt>What a site ships</dt>
              <dd className="wb-prose">
                Inline style blocks and linked stylesheets, the :root custom properties, and the served HTML. A design system
                can document a rich token taxonomy in Storybook and still score low if its public surface exposes none of it
                at :root; that gap is what the score shows.
              </dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt>Deterministically</dt>
              <dd className="wb-prose">
                The same URL gives the same score within the 24-hour cache window. When a site changes its CSS, the score
                changes on the next run.
              </dd>
            </div>
            <div className="wb-cell">
              <dt>Conformance and composition</dt>
              <dd className="wb-prose">
                A high hygiene score means the site ships the primitives the engine can detect. The craft axis then asks
                whether the page is composed. Neither is taste: read the category profile before the letter, because it says
                where a score comes from.
              </dd>
            </div>
          </dl>
        </section>

        <section className="wb-section" id="what-engine-skips" aria-labelledby="m-skip-h">
          <SecHead id="m-skip-h" title="What it skips">
            <p className="wb-note">
              {MANUAL_CHECKS + SKIP_CHECKS} hygiene checks sit outside the score. {MANUAL_CHECKS} need a capability the static
              engine lacks (a rendered browser, a performance trace, live interaction) and are resolved by the full audit;{' '}
              {SKIP_CHECKS === 1 ? 'one applies' : `${SKIP_CHECKS} apply`} only when a site serves what it reads.
            </p>
          </SecHead>
          <ul className="dx-checks">
            {CHECKS.filter((c) => c.manualReason || c.skipReason).map((c) => (
              <li key={c.id}>
                <span className="mc-check-head">
                  <span className="mc-id">{c.id}</span>
                  <span className="mc-kind">{c.manualReason ? 'manual' : 'conditional'}</span>
                  <span className="dx-check-item">{unbroken(itemOf(c.id))}</span>
                </span>
                <span className="dx-check-how">{unbroken(display(c.manualReason ?? c.skipReason ?? ''))}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="wb-section" id="validation" aria-labelledby="m-val-h">
          <SecHead id="m-val-h" title="How the method is tested">
            <p className="wb-note">
              Three studies test the method against itself and against an outside instrument. Each figure is read from the
              study’s own report file, with the date it was generated.
            </p>
          </SecHead>
          <div>
            <details className="wb-details" id="sensitivity">
              <summary className="wb-summary">
                <span>
                  {'Sensitivity '}
                  <span className="mc-group-meta">
                    · {KNOBS.length} perturbations; {TOP_CALL?.name} moves the most grades ({`${TOP_CALL?.flips} of ${SENSITIVITY.sites}`})
                  </span>
                </span>
              </summary>
              <div className="wb-details-body">
                <p className="wb-prose">
                  The real check statuses of the {SENSITIVITY.sites} sites in the study are recomputed under {KNOBS.length}{' '}
                  changes to the method: weight scaling, the WARN credit, the slop and originality layers, the bands, the floor
                  and ceilings, and each category favoured one at a time. The study predates the dual-axis engine: it was
                  generated for contract {SENSITIVITY.contractVersion}, while the originality lift was still scored.
                </p>
                <p className="wb-prose">
                  <strong>Uniform weight changes do nothing.</strong> Scaling every weight by 10 or 20 per cent in either
                  direction moves no score by more than {fmt(Math.max(...UNIFORM.map((k) => k.maxScoreDelta)))} points: the
                  ratio cancels uniform scaling. <strong>The judgment calls carry the sensitivity:</strong> {TOP_CALL?.name} (
                  {TOP_CALL?.flips} grades), then {NEXT_CALLS.slice(0, 2).map((c) => `${c.name} (${c.flips})`).join(' and ')}.
                  Favouring any single category by half again moves at most {OAT_MAX_FLIPS} grades and {fmt(OAT_MAX_DELTA)}{' '}
                  points.
                </p>
                <DataFigure
                  id="m-sens"
                  title="Grades that change under each perturbation"
                  note={`The ${MOVING.length} perturbations that change any grade, most first; the other ${STILL} change none.`}
                  source={`sensitivity-report.json, generated ${day(SENSITIVITY.generatedAt)} for contract ${SENSITIVITY.contractVersion}.${unread(SENSITIVITY.excluded)}`}
                  table={
                    <Table
                      caption={`All ${KNOBS.length} perturbations: grades changed and largest score change.`}
                      head={['Perturbation', 'Grades changed', 'Largest change']}
                      num={[1, 2]}
                      rows={KNOBS.map((k) => [k.label, k.gradeChanges, fmt(k.maxScoreDelta)])}
                    />
                  }
                >
                  <RowBars
                    max={SENSITIVITY.sites}
                    label={`Grades changed per perturbation, of ${SENSITIVITY.sites} sites: ${MOVING.map((k) => `${k.label} ${k.gradeChanges}`).join(', ')}.`}
                    rows={MOVING.map((k) => ({
                      key: k.key,
                      label: k.label,
                      value: k.gradeChanges,
                      display: `${k.gradeChanges} of ${SENSITIVITY.sites}`,
                    }))}
                  />
                </DataFigure>
              </div>
            </details>

            <details className="wb-details" id="score-diff">
              <summary className="wb-summary">
                <span>
                  {'Version diff '}
                  <span className="mc-group-meta">
                    · v0.3.0 to v0.4.0: {SCORE_DIFF.summary.gradeFlips} of {SCORE_DIFF.summary.sites} grades moved, mean
                    change {fmt(SCORE_DIFF.summary.meanDelta)}
                  </span>
                </span>
              </summary>
              <div className="wb-details-body">
                <p className="wb-prose">
                  A method release should never be a silent regression. Each contract version is diffed: the same check
                  statuses scored under the previous version’s profile, rebuilt from the changelog. From v0.3.0 to v0.4.0,
                  across {DIFF_ROWS.length} sites, {SCORE_DIFF.summary.gradeFlips} grades moved ({DIFF_UP} up, {DIFF_DOWN}{' '}
                  down). The largest rise was +{fmt(DIFF_MAX_UP)} points, the largest fall {fmt(DIFF_MAX_DOWN)}.
                </p>
                <p className="wb-prose">
                  Every score response pins its contractVersion. Before adopting a new version in CI, run the diff: if a grade
                  moves, it says why.
                </p>
                <p className="dx-src">
                  score-diff-report.json, generated {day(SCORE_DIFF.generatedAt)}.{unread(DIFF_UNREAD)}
                </p>
              </div>
            </details>

            <details className="wb-details" id="blind-comparison">
              <summary className="wb-summary">
                <span>
                  {'Blind comparison '}
                  <span className="mc-group-meta">
                    · against {AXE}: κ = {K.kappa.toFixed(3)}, {K.label}
                  </span>
                </span>
              </summary>
              <div className="wb-details-body">
                <p className="wb-prose">
                  Each site is rated by two instruments that never see each other’s results: the engine (accessibility
                  category at {BLIND.a11yPassThreshold} or more passes) and {AXE}, the WCAG engine, run in a real browser (no
                  serious or critical violation passes). Across {K.n} sites, κ = {K.kappa.toFixed(3)} (95% interval{' '}
                  {K.kappaCI95[0].toFixed(2)} to {K.kappaCI95[1].toFixed(2)}): {K.label}.
                </p>
                <p className="wb-prose">
                  The two measure different layers. The engine reads what shipped CSS declares (tokens, focus-visible, reduced
                  motion); axe reads what renders (computed contrast, ARIA, button names, alt text). Neither contains the
                  other, which is why the full audit at /api/score/audit runs a real browser.
                </p>
                <Table
                  caption={`Engine verdict against ${AXE} verdict, ${K.n} sites.`}
                  head={[<span key="h" className="sr-only">Engine verdict</span>, `${AXE} passes`, `${AXE} fails`]}
                  num={[1, 2]}
                  rows={[
                    ['Engine passes', K.bothPass, K.aPassBFail],
                    ['Engine fails', K.aFailBPass, K.bothFail],
                  ]}
                />
                <p className="dx-src">
                  blind-comparison-report.json, generated {day(BLIND.generatedAt)}.{unread(BLIND.excluded)}
                </p>
              </div>
            </details>
          </div>
        </section>

        <section className="wb-section" id="checks" aria-labelledby="m-checks-h">
          <SecHead id="m-checks-h" title="Every check">
            <p className="wb-note">
              All {ENGINE_CHECK_COUNT} hygiene checks, by category, heaviest first. Open a category to read how each of its
              checks is decided.
            </p>
          </SecHead>
          <div>
            {CATEGORY_ORDER.map((k) => (
              <details className="wb-details" id={k} key={k}>
                <summary className="wb-summary">
                  <span>
                    {`${label(k)} `}
                    <span className="mc-group-meta">
                      · weight {CATEGORY_WEIGHTS[k]} · {checksIn(k).length}
                      {checksIn(k).length === 1 ? ' check' : ' checks'} · {scoredIn(k)} scored
                    </span>
                  </span>
                </summary>
                <div className="wb-details-body">
                  <p className="wb-prose">{CATEGORY_NOTES[k]}</p>
                  {checksIn(k).length === 0 ? (
                    <p className="wb-prose">No checks in this category in the current engine.</p>
                  ) : (
                    <ul className="dx-checks">
                      {checksIn(k).map((c) => (
                        <li key={c.id}>
                          <span className="mc-check-head">
                            <span className="mc-id">{c.id}</span>
                            {c.manualReason && <span className="mc-kind">manual</span>}
                            {c.skipReason && <span className="mc-kind">conditional</span>}
                            <span className="dx-check-item">{unbroken(itemOf(c.id))}</span>
                          </span>{' '}
                          <span className="dx-check-how">{unbroken(display(c.how))}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </details>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-label="About this method">
          <div className="wb-closing">
            <p className="wb-note">
              Contract {CONTRACT_VERSION} · engine {ENGINE_VERSION} · {ENGINE_CHECK_COUNT} hygiene checks in {CATEGORY_COUNT}{' '}
              categories · {CRAFT_COUNT} craft checks in {CRAFT_CATEGORIES.length} · 12 slop rules, up to −20 · originality
              reported, unscored · {CEILINGS.length} hard-fail ceilings · engine at{' '}
              <a className="wb-link" href="/api/score">
                /api/score
              </a>{' '}
              · contract at{' '}
              <a className="wb-link" href="/contracts/design-system.json">
                /contracts/design-system.json
              </a>
            </p>
            <AgentActions mdPath="/methodology.md" label="the methodology page" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
