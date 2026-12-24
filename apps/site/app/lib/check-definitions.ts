/**
 * Single source of truth for the verification engine's check registry.
 *
 * Extracted from app/api/score/checks/route.ts (the read-only metadata
 * endpoint) via lib/check-definitions.ts — both import from here, so the
 * hero "checks" stat, the /api/score/checks endpoint, and any copy that
 * says "N checks" can never drift from the engine again.
 *
 * Reordering rule: checksWithWeight derives per-category weights from the
 * auto/manual split, and the engine's t-checks (api/mcp route tokens tool)
 * index the tokens-contract checks positionally — keep IDs as the contract.
 */

export interface CheckDefinition {
  id: string;
  item: string;
  category: string;
  type: 'auto' | 'manual';
  threshold: string;
  pass: string;
  fail: string;
  warn: string;
  ceiling: number | null;
  weight: number;
  /**
   * The title this check shows in own-contract mode: the
   * baseline layer that reads no contract. Only the baseline checks carry one;
   * legacy surfaces keep `item`, so their output does not change. No title
   * names Designesy's own work (Poise, Takt, the wordmark) or Designesy.
   */
  contractTitle?: string;
}

// ── Category weights (mirrors api/score route.ts CATEGORY_WEIGHTS) ───────────
// Relative weights — they sum to 117, not 100. The scoring loop normalizes:
// weightedScore = Σ(weightedPoints) / Σ(weightedTotal) × 100.
export const CATEGORY_WEIGHTS: Record<string, number> = {
  cadence: 18, accessibility: 15, semantic: 12, motion: 10, tokens: 9,
  takt: 8, poise: 7, identity: 6, interaction: 6, performance: 6, responsive: 3,
  security: 5, spec: 4, copywriting: 8,
};

const CHECK_DEFINITIONS: Omit<CheckDefinition, 'weight'>[] = [
  // ── Tokens (weight 9) ──
  { id: 'v01', item: 'Token values match live site :root foundation', category: 'tokens', type: 'auto', threshold: '--paper token declared in :root', pass: '--paper resolves to a value', fail: '--paper not declared in :root', warn: 'n/a', ceiling: null },
  { id: 'v29', item: 'Token architecture: primitive → semantic → component layers', category: 'tokens', type: 'auto', threshold: '3-layer token stack (primitive → semantic → component)', pass: 'token values reference var(--...) in a layered architecture', fail: 'flat token set (no primitive→semantic layering)', warn: 'partial layering detected', ceiling: null },

  // ── Semantic (weight 12) ──
  // Wired 2026-08-30 (v42/v43) — the category was previously reserved weight
  // with zero checks. Both checks classify the site's own :root color tokens
  // against universal role-vs-hue naming principles (not Designesy's token
  // names), so they are site-agnostic and need no scope-tier registration.
  { id: 'v42', item: 'Semantic color vocabulary: tokens named by role rather than hue', category: 'semantic', type: 'auto', threshold: '≥60% role-named color tokens with ≥3 distinct roles; var() aliases followed, and hue-named primitives that role tokens alias are the palette layer, not counted', pass: 'color tokens named by role (ink/paper/surface/danger/success…)', fail: 'n/a (WARN only)', warn: 'color vocabulary leans on hue names (blue-500, slate-900…)', ceiling: null },
  { id: 'v43', item: 'Semantic status colors: ok/warn/error/info state roles present', category: 'semantic', type: 'auto', threshold: '3+ of 4 status color families (ok, warn, error, info); var() aliases followed', pass: 'status states expressed as semantic color roles', fail: 'n/a (WARN only)', warn: 'missing status color families', ceiling: null },

  // ── Responsive (weight 3) ──
  { id: 'v02', item: 'Routes render without horizontal overflow at 375px, 720px, 860px, 1080px+', category: 'responsive', type: 'manual', threshold: 'no overflow-x at 375px, 720px, 860px, 1080px+', pass: 'no horizontal overflow at any breakpoint', fail: 'content overflows horizontally', warn: 'n/a', ceiling: 70, contractTitle: 'Pages render without horizontal overflow' },

  // ── Interaction (weight 6) ──
  { id: 'v03', item: 'Primary interactive elements show focus-visible rings', category: 'interaction', type: 'auto', threshold: ':focus-visible declared in CSS', pass: ':focus-visible rules present', fail: 'no :focus-visible rules', warn: 'n/a', ceiling: null, contractTitle: 'Interactive elements show focus-visible rings' },

  // ── Poise (weight 7) ──
  { id: 'v04', item: 'Sound toggle flips aria-pressed and applies the audio preference', category: 'poise', type: 'manual', threshold: 'aria-pressed toggles + data-audio attribute applied', pass: 'toggle flips aria-pressed and applies audio state', fail: 'no sound toggle or toggle not wired', warn: 'n/a', ceiling: null },
  { id: 'v08', item: 'Poise interaction rules match live /labs/poise and contract.interaction', category: 'poise', type: 'auto', threshold: 'poise interaction CSS rules present (no hover-only reveals, no disabled nav buttons)', pass: 'static poise rules verified (interaction-feel half requires browser)', fail: 'n/a (WARN only)', warn: 'missing poise interaction rules', ceiling: null },
  { id: 'v09', item: 'Poise keyboard-path verification remains published and current', category: 'poise', type: 'auto', threshold: ':focus-visible with visible style, focus ring, tabindex, aria attributes', pass: 'keyboard affordances present in CSS+HTML', fail: 'focus stripped without replacement', warn: 'partial keyboard affordances', ceiling: null, contractTitle: 'Keyboard affordances are present' },
  { id: 'v10', item: 'Takt interface-feel rules match live CSS and contract.takt', category: 'takt', type: 'auto', threshold: 'takt feel rules present in CSS', pass: 'takt rules verified in CSS', fail: 'n/a (WARN only)', warn: 'missing takt feel rules', ceiling: null },

  // ── Motion (weight 10) ──
  { id: 'v05', item: 'prefers-reduced-motion disables entrance and wordmark breath', category: 'motion', type: 'auto', threshold: '@media (prefers-reduced-motion) declared', pass: 'prefers-reduced-motion media query present', fail: 'n/a (WARN only)', warn: 'missing prefers-reduced-motion media query', ceiling: null, contractTitle: 'Reduced motion is honored' },
  { id: 'v11', item: 'No transition:all in the live stylesheet', category: 'motion', type: 'auto', threshold: 'no transition:all in CSS', pass: 'no transition:all found', fail: 'transition:all found', warn: 'n/a', ceiling: null, contractTitle: 'No transition: all in the stylesheet' },
  { id: 'v12', item: 'will-change restricted to transform and opacity only', category: 'motion', type: 'auto', threshold: 'will-change only on transform/opacity', pass: 'will-change restricted cleanly', fail: 'n/a (WARN only)', warn: 'will-change on non-transform/opacity property', ceiling: null, contractTitle: 'will-change stays on transform and opacity' },
  { id: 'v23', item: 'Duration tokens --duration-quick through --duration-slow present in :root', category: 'motion', type: 'auto', threshold: '5 duration tokens (--duration-quick through --duration-slow)', pass: 'all 5 duration tokens present', fail: 'fewer than 3/5 duration tokens', warn: '3-4/5 present', ceiling: null },
  // v45 (engine 1.2.0): found on this site, where a site-wide pause
  // held the .fade-up entrance on its opacity-0 first frame. SKIPs when no rule
  // pauses every element.
  { id: 'v45', item: 'Pausing motion keeps content visible', category: 'motion', type: 'auto', threshold: 'under a pause that holds every element (animation-play-state: paused on *), each one-shot entrance whose first keyframe is opacity 0 ends or is removed', pass: 'every entrance that starts invisible ends or is removed under the pause', fail: 'an entrance that starts at opacity 0 is held invisible under the pause', warn: 'an override exists, but its selector or scope does not clearly match the entrance', ceiling: null, contractTitle: 'Pausing motion keeps content visible' },

  // ── Takt (weight 8) ──
  { id: 'v13', item: 'Press scale 0.96 on cells, 0.985 on cards/rows (both above the 0.95 floor)', category: 'takt', type: 'auto', threshold: 'scale() < 1 in :active context, value ≥ 0.95', pass: 'press-scale(s) found at 0.95+', fail: 'scale below 0.95 in :active context', warn: 'no press-scale found or only scale(0) initial states', ceiling: null },

  // ── Cadence (weight 18) ──
  { id: 'v14', item: 'Cadence typography rules match live CSS and contract.cadence', category: 'cadence', type: 'auto', threshold: 'contract cadence rules present in CSS', pass: 'all Cadence rules present', fail: 'n/a (WARN only)', warn: 'missing cadence rules', ceiling: null },
  { id: 'v15', item: 'Font smoothing: antialiased + grayscale on :root confirmed', category: 'cadence', type: 'auto', threshold: '-webkit-font-smoothing: antialiased + -moz-osx-font-smoothing: grayscale', pass: 'both smoothing properties present on :root', fail: 'n/a (WARN only)', warn: 'missing one or both smoothing properties', ceiling: null },
  { id: 'v16', item: 'Rem-based scale: all text sizes in rem, root at 16px confirmed', category: 'cadence', type: 'auto', threshold: 'root font-size ≥ 16px, text in rem', pass: 'root ≥ 16px and rem-based sizing', fail: 'root < 16px', warn: 'root ≥ 16px but some px sizing', ceiling: 70 },
  { id: 'v17', item: 'Line-height by role: headings 1.08, body 1.55 confirmed', category: 'cadence', type: 'auto', threshold: 'headings ~1.08, body ~1.55', pass: 'both heading and body line-heights match', fail: 'n/a (WARN only)', warn: 'missing or mismatched line-heights', ceiling: null },
  { id: 'v18', item: 'text-wrap: balance + pretty both present in live CSS', category: 'cadence', type: 'auto', threshold: 'text-wrap: balance AND text-wrap: pretty', pass: 'both text-wrap values present', fail: 'n/a (WARN only)', warn: 'missing one text-wrap value', ceiling: null },
  { id: 'v19', item: 'tabular-nums: 8 instances across the live CSS', category: 'cadence', type: 'auto', threshold: '8+ font-variant-numeric: tabular-nums instances', pass: '8+ instances found', fail: 'n/a (WARN only)', warn: 'fewer than 8 instances', ceiling: null },
  { id: 'v20', item: '::selection styled with var(--signal) instead of the browser default', category: 'cadence', type: 'auto', threshold: '::selection with custom color or var(--signal)', pass: '::selection uses --signal or custom color', fail: 'n/a (WARN only)', warn: 'no ::selection or no color set', ceiling: null },
  { id: 'v26', item: 'Font family count ≤3 (body + heading + mono)', category: 'cadence', type: 'auto', threshold: '≤3 unique non-generic font families', pass: '≤3 font families', fail: '>3 font families', warn: 'n/a', ceiling: null },
  { id: 'v46', item: 'Type sizes come from the scale', category: 'cadence', type: 'auto', threshold: 'every static rem/px font-size within 2.5% of a step of the scale read from the :root type tokens (token values plus their median ratio), and no size, including a fluid clamp() lower bound, under the smallest type token; fluid clamp()/min()/max() with a viewport or container unit accepted as written', pass: 'static sizes sit on the scale and nothing falls under its floor', fail: 'n/a (WARN only)', warn: 'a static size between steps, or a size under the smallest type token', ceiling: null },
  { id: 'v28', item: 'Reading width 45-75ch on prose containers', category: 'cadence', type: 'auto', threshold: 'max-width 45-75ch on prose elements', pass: 'reading width within 45-75ch', fail: 'n/a (WARN only)', warn: 'reading width outside 45-75ch', ceiling: null },
  { id: 'x01', item: 'font-synthesis: none set (Cadence resolved tension)', category: 'cadence', type: 'auto', threshold: 'font-synthesis: none', pass: 'font-synthesis: none declared', fail: 'n/a (WARN only)', warn: 'font-synthesis missing or not none', ceiling: null },
  { id: 'x02', item: 'text-underline-position: from-font set (Cadence resolved tension)', category: 'cadence', type: 'auto', threshold: 'text-underline-position: from-font', pass: 'from-font set', fail: 'n/a (WARN only)', warn: 'not set', ceiling: null },
  { id: 'x03', item: 'text-decoration-skip-ink: auto set', category: 'cadence', type: 'auto', threshold: 'text-decoration-skip-ink: auto', pass: 'auto set', fail: 'n/a (WARN only)', warn: 'not set', ceiling: null },

  // ── Performance (weight 6) ──
  { id: 'v21', item: 'Core Web Vitals plausible: LCP < 2.5s, INP < 200ms, CLS < 0.1', category: 'performance', type: 'manual', threshold: 'LCP < 2.5s, INP < 200ms, CLS < 0.1', pass: 'all three Core Web Vitals in range', fail: 'any CWV outside threshold', warn: 'n/a', ceiling: null, contractTitle: 'Core Web Vitals are in range' },

  // ── Accessibility (weight 15) ──
  { id: 'v06', item: 'Contrast remains readable for ink, muted, and accent on paper (WCAG 2.1 + APCA)', category: 'accessibility', type: 'auto', threshold: 'WCAG AA 4.5:1 (body), 3:1 (large text); APCA Lc 75 body min, Lc 90 body preferred, Lc 60 non-body content', pass: 'all tokens ≥ 4.5:1 against --paper', fail: 'any token below 3:1', warn: 'token below 4.5:1 but above 3:1', ceiling: 65 },
  { id: 'v22', item: 'Primary button text passes WCAG AA contrast against --signal fill', category: 'accessibility', type: 'auto', threshold: 'WCAG AA 4.5:1 for button text on --signal', pass: '≥ 4.5:1 against --signal', fail: 'below 3:1', warn: '3:1-4.5:1 (large-text pass, body fail)', ceiling: 70 },
  { id: 'v24', item: 'Touch targets ≥44px on interactive elements (WCAG 2.5.5 Enhanced)', category: 'accessibility', type: 'auto', threshold: '44px minimum on interactive elements (SC 2.5.5 Target Size Enhanced, AAA; 2.5.8 Minimum AA is 24px, and the engine enforces the stricter 44px bar)', pass: 'touch targets ≥ 44px', fail: 'touch targets below 44px', warn: 'n/a', ceiling: 75 },
  { id: 'v25', item: 'Heading hierarchy: single h1, no skipped levels', category: 'accessibility', type: 'auto', threshold: '1 h1, no skipped heading levels', pass: 'single h1, no gaps', fail: 'multiple h1s or skipped levels', warn: 'n/a', ceiling: 75, contractTitle: 'One h1 and no skipped heading levels' },
  { id: 'v27', item: 'Input font-size ≥16px (prevents iOS Safari auto-zoom)', category: 'accessibility', type: 'auto', threshold: 'input font-size ≥ 16px', pass: 'inputs ≥ 16px', fail: 'inputs < 16px', warn: 'n/a', ceiling: null, contractTitle: 'Form fields are at least 16px' },
  { id: 'v35', item: 'Forced-colors readiness: @media (forced-colors: active) block present', category: 'accessibility', type: 'auto', threshold: '@media (forced-colors: active) + forced-color-adjust', pass: 'forced-colors media query present', fail: 'n/a (WARN only)', warn: 'no forced-colors media query', ceiling: null, contractTitle: 'Forced-colors mode is handled' },
  // v44 (engine 1.2.0): found on this site, where light --warn as text
  // measured 3.51:1. SKIPs when no status color is used as text. Only a color
  // named as a status can FAIL; a hue that counts because the sheet also paints
  // it as a mark WARNs at most, and so do neutral text under a status name and
  // a pairing whose surface the sheet cannot attest (an ancestor in a hover or
  // open state with no declared fill).
  // Engine 1.3.0: a v44 FAIL caps the score at 65, as a v06 FAIL does;
  // before 1.3.0 v44 had no ceiling.
  { id: 'v44', item: 'Status colors used as text meet contrast in every declared theme', category: 'accessibility', type: 'auto', threshold: 'WCAG AA 4.5:1 (3:1 at 24px, or 18.66px bold) for every status color used as text, and 3:1 for a graphic (an svg, icon or glyph, a progress bar, a color named for an icon, a currentColor fill; WCAG 1.4.11), in every declared theme, on the surface the sheet attests; disabled states exempt (WCAG 1.4.3)', pass: 'every status-color text use clears its threshold in every theme', fail: 'a color named as a status (ok, warn, error, info, grade) that has a hue (Oklch chroma 0.06 or more) is under its threshold in a theme, on an attested surface', warn: 'a hue counted only because the sheet also paints it as a mark is under its threshold; neutral text (white or grey) under a status name is under its threshold; a surface the sheet cannot attest (an ancestor in a hover, active, focus, expanded or open state that paints no declared fill); a background that cannot be resolved; or alpha-reduced status text that clears only at full alpha', ceiling: 65, contractTitle: 'Status colors used as text meet contrast' },

  // ── Identity (weight 6) ──
  { id: 'v07', item: 'Semantic HTML foundation: single h1, title, meta description, landmark', category: 'identity', type: 'auto', threshold: 'h1, title, meta description, landmark element', pass: 'all semantic signals present', fail: '3+ missing signals', warn: '1-2 missing', ceiling: null, contractTitle: 'Semantic HTML: h1, title, description, landmark' },
  { id: 'v34', item: 'AI-Disclosure Readiness (EU AI Act Art 50, effective 2026-08-02)', category: 'identity', type: 'auto', threshold: 'disclosure at first AI interaction where an AI chat surface is present (EU AI Act Art. 50(1) is a duty on the provider of the AI system)', pass: 'no AI surface, or a disclosure present', fail: 'a positively identified AI chat surface (a chatbot container, an AI input, a chatbot, AI-widget or Dialogflow script) with no disclosure', warn: 'a possible AI surface to review (a live-chat vendor, a generic chat container or assistant script, page text about AI) with no disclosure', ceiling: null, contractTitle: 'AI surfaces carry a disclosure' },

  // ── Security (weight 5) ──
  { id: 'v36', item: 'Unicode Security: no UTS #39 confusable characters in token names or CSS identifiers', category: 'security', type: 'auto', threshold: 'no confusable Unicode in CSS identifiers', pass: 'no confusables detected', fail: 'confusable characters found', warn: 'n/a', ceiling: null, contractTitle: 'No confusable Unicode in CSS identifiers' },

  // ── Copywriting (weight 8) ──
  { id: 'v38', item: 'Button text is a verb phrase or recognized command (not a bare noun)', category: 'copywriting', type: 'auto', threshold: 'buttons start with a verb or recognized command', pass: 'all buttons start with verb/command', fail: 'n/a (WARN only)', warn: 'bare noun button text', ceiling: null, contractTitle: 'Button text is a verb phrase' },
  { id: 'v39', item: 'No trailing period on button text, labels, or tab text', category: 'copywriting', type: 'auto', threshold: 'no trailing "." on buttons, labels, tabs', pass: 'no trailing periods', fail: 'n/a (WARN only)', warn: 'trailing period found', ceiling: null, contractTitle: 'No trailing period on buttons and labels' },
  { id: 'v40', item: 'Link text is descriptive (not bare "click here", "learn more", "here")', category: 'copywriting', type: 'auto', threshold: 'descriptive link text', pass: 'all links descriptive', fail: 'n/a (WARN only)', warn: 'generic link text found', ceiling: null, contractTitle: 'Link text says where it goes' },
  { id: 'v41', item: 'No ALL CAPS UI text except eyebrow labels', category: 'copywriting', type: 'auto', threshold: 'no ALL CAPS outside eyebrow labels', pass: 'no ALL CAPS outside eyebrows', fail: 'n/a (WARN only)', warn: 'ALL CAPS in UI text', ceiling: null },

  // ── Spec (weight 4) ──
  { id: 'v37', item: 'DESIGN.md spec-layer validation (DESIGN.md format lint)', category: 'spec', type: 'auto', threshold: 'DESIGN.md present and valid per @google/design.md linter', pass: 'DESIGN.md present and valid', fail: 'DESIGN.md missing or invalid', warn: 'DESIGN.md present but lint warnings', ceiling: null },
];

// ── Compute per-check weights ───────────────────────────────────────────────
// Weight = CATEGORY_WEIGHTS[category] / (scored checks in that category).
// Manual checks have weight 0.
const categoryCounts: Record<string, number> = {};
for (const c of CHECK_DEFINITIONS) {
  if (c.type === 'auto') {
    categoryCounts[c.category] = (categoryCounts[c.category] || 0) + 1;
  }
}

export const CHECKS: CheckDefinition[] = CHECK_DEFINITIONS.map((c) => {
  const catWeight = CATEGORY_WEIGHTS[c.category] || 5;
  const weight = c.type === 'auto' ? catWeight / (categoryCounts[c.category] || 1) : 0;
  return { ...c, weight: Math.round(weight * 1000) / 1000 };
});

export const ENGINE_CHECK_COUNT = CHECKS.length;

/**
 * Checks the engine actually scores — the `auto` ones, excluding `manual`.
 *
 * The distinction matters in copy. "45 checks" describes the registry; a score
 * of 93/A is computed from fewer, because MANUAL checks are excluded from both
 * numerator and denominator (Lighthouse precedent: manual/N/A audits are not
 * counted against a site). Copy that quotes the total while describing the
 * score overstates what was measured.
 *
 * This number existed as a hardcoded "40" on the /score/report surface and had
 * drifted — the engine reports 39. Derived from the registry rather than
 * written as a literal so it cannot drift again.
 */
export const ENGINE_SCORED_CHECK_COUNT = CHECKS.filter((c) => c.type === 'auto').length;

/** Checks that need a live browser and return MANUAL in the static engine. */
export const ENGINE_MANUAL_CHECK_COUNT = CHECKS.filter((c) => c.type === 'manual').length;

/**
 * Engine version — the version of the MEASUREMENT, not of the contract.
 *
 * `contractVersion` (v0.4.0) answers "which rules were applied". This answers
 * "which build of the thing that applies them produced this number". They move
 * independently: a contract release adds checks, but so does a check-fix that
 * changes no rule — and a fix that changes a verdict MUST be visible, or two
 * scores that disagree look like a broken site instead of a changed instrument.
 *
 * Both belong in any result a third party might re-run or cite, because a
 * score without them is not reproducible. Bump on any change that can move a
 * verdict for the same input:
 *   - a check's logic, threshold, selector, or weight
 *   - the fetch surface (what is fetched and what is excluded)
 *   - scoring math (category normalization, anti-slop, lift, ceilings)
 * Cosmetic or copy-only changes do not need a bump.
 *
 * History:
 *   1.0.0  2026-09-17  first explicit engine version. Precedes this constant;
 *                      earlier results carry no engine version and cannot be
 *                      attributed to a build.
 *   1.1.0  2026-10-08  baseline fixes. v05 passes motion gated behind
 *                      prefers-reduced-motion: no-preference; v27 reads SKIP on
 *                      a page with no field to zoom into; v14 and v18 move to
 *                      Tier 2, so scope=universal skips their absence. The
 *                      CHANGELOG entry lists the leaderboard verdicts that move.
 *   1.2.0  2026-10-09  two checks found on this site: v44 (status colors used
 *                      as text meet contrast in every declared theme) and v45
 *                      (pausing motion keeps content visible); legacy scores
 *                      gain both. The S2 and S8 anti-slop
 *                      rules stop firing on components and prose, and the npm
 *                      engine's accessibility floor matches this one. The
 *                      CHANGELOG entry lists the leaderboard score movement.
 *   1.3.0  2026-10-11  no A while any check FAILs: any FAIL
 *                      caps the score at 89.9, after the originality lift,
 *                      and v44 caps at 65 as v06 does. v34 FAILs only a
 *                      positively identified AI chat surface and cites SB
 *                      1001 and Colorado SB 26-189; v06 and v22 read CSS
 *                      Color 4 and :root, :host tokens; v42 and v43 follow
 *                      var() aliases, and a palette that role tokens alias
 *                      is not counted as hue names. The CHANGELOG entry
 *                      lists the leaderboard score movement.
 *   1.3.1  2026-10-12  accuracy fixes, no new check. v26 skips any face named
 *                      with the word "fallback" (a metric-matched stand-in);
 *                      v27 reads font-size: var() in field rules through the
 *                      :root tokens; v38 strips lower-case keycap hints and
 *                      accepts get, set, try and a short list of CTA verbs;
 *                      v43 counts --destructive as the error role. The npm
 *                      engine stops after 3 redirects. The CHANGELOG entry
 *                      lists what moves.
 *   1.4.0  2026-10-13  v46, type sizes come from the scale (WARN only).
 *   1.4.1  2026-10-13  v27 counts a font size only in a rule whose own
 *                      selector styles a field ("select" in user-select no
 *                      longer carries into the next rule); v37 is named
 *                      "DESIGN.md format lint". No check added, no weight or
 *                      ceiling moved. The CHANGELOG entry lists what moves.
 *   1.5.0  2026-10-14  own-contract mode: POST /api/score with a `contract`
 *                      field scores a page against the caller's own
 *                      DESIGN.md or DTCG file, as two numbers never blended
 *                      (fidelity f01 to f14, and an 18-check baseline that
 *                      reads no contract). Published formula at
 *                      /api/score/checks/own-contract. Requests without
 *                      `contract` are unchanged: no legacy verdict, detail
 *                      or score moves.
 *   1.5.1  2026-10-15  linear-time matching: the patterns that read page
 *                      CSS and HTML read each run once and return the same
 *                      matches, so no verdict, detail or score moves on a
 *                      well-formed page. The CSS rule parser stops at 16
 *                      levels of nesting and closes at most 4 blocks left
 *                      open at the end of a sheet. The hosted route caps
 *                      the bytes it reads from a page and its stylesheets.
 *                      No check added, no weight or ceiling moved.
 *   1.5.3  2026-10-17  f14 (own contract) counts a var() by the value it resolves
 *                      to, through var chains, and counts a unitless line-height
 *                      that equals a contract ratio (formula 1.0.2). A measurement
 *                      fix: no check added, no weight or ceiling moved.
 *   1.5.2  2026-10-15  v46 also reads the size inside the font shorthand
 *                      (font: 500 0.66rem/1 var(--mono)), and finds each
 *                      finding's rule from one index of the sheet. No check
 *                      added, no weight or ceiling moved.
 *   1.5.4  2026-10-24  fetch layer only. A stylesheet href resolves against
 *                      the URL that answered (after redirects, or the www./
 *                      http:// candidate); a 2xx body sent with
 *                      Content-Encoding gzip, deflate or br is decoded
 *                      within the read's byte cap and the byte budget a
 *                      page's stylesheets share, and one that does not
 *                      decode is not read; a <link> with href before
 *                      rel=stylesheet is read. No check added, no weight or
 *                      ceiling moved.
 *   1.5.5  2026-12-19  remediation copy and reported DESIGN.md linter version
 *                      only. REMEDIATION v36 drops an unbacked superlative,
 *                      v37 names linter v0.5.0 (matching @google/design.md
 *                      0.5.0), v40 replaces the withdrawn leaderboard example
 *                      with "Read the methodology", and own-contract reports
 *                      LINTER_VERSION 0.5.0. No check, rule, weight, ceiling
 *                      or verdict moved.
 *   2.0.0  2026-12-23  a site is graded against a contract only.
 *                      POST /api/score without a
 *                      `contract`, for any site but designesy.org, answers
 *                      the 18 baseline checks as findings with score and
 *                      grade null (nullReason no_contract) and names the
 *                      site's own /DESIGN.md when it publishes one
 *                      (lib/own-contract/no-contract.ts). `scope: "universal"`
 *                      is retired: ignored with Deprecation and Sunset headers
 *                      until 2027-01-22, refused with 400 scope_retired from
 *                      then on. designesy.org keeps Strict rules. The same
 *                      request for another site now gets a different answer,
 *                      so the major moves (contract-mode spec §10.5). No
 *                      check, threshold, weight or ceiling moved; contract
 *                      mode answers as before.
 */
export const ENGINE_VERSION = '2.0.0';