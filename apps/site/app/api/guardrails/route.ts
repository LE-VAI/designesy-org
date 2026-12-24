// /api/guardrails — Designesy Guardrails Emitter
//
// Ingests a design system (by URL), extracts its :root tokens, and emits a
// frozen build-contract bundle for AI coding agents:
//   1. tokens       — DTCG-format token file
//   2. lintConfig   — Stylelint config generated from token values
//   3. agentRules   — AGENTS.md-format rules with token allowlist
//   4. componentContract — allowed prop patterns derived from tokens
//   5. antiPatterns — what NOT to do (inline values, fabricated tokens)
//   6. designMd     — DESIGN.md-format file (Google's open spec,
//                     google-labs-code/design.md, Apache-2.0). YAML front matter
//                     (colors, typography, rounded, spacing, components) +
//                     markdown body in canonical section order. The de-facto
//                     AI-readable design-context standard — gives AI agents
//                     persistent understanding of a design system.
//
// The 6 checks (g01–g06) verify emission completeness, not design quality.
// This is an output generator, not a scoring engine.
//
// Contract: /contracts/guardrails.json (designesy.guardrails; the version is lib/guardrails-contract's)
//
// No grade without a contract (engine 2.0.0 rule, C1 stage 2):
//   designesy.org or www.designesy.org  → Strict rules, graded (unchanged, cached)
//   any other host, no contract         → the six files are still written and the
//                                         six emission checks (g01 to g06) come
//                                         back as findings, score and grade null,
//                                         mode "no-contract" (fresh, Cache-Control:
//                                         no-store)
//   any host with a `contract` field    → contract mode: the same six checks and
//                                         bundle, graded, contract validated as
//                                         /api/score
// `scope: "universal"` is retired: until UNIVERSAL_RETIREMENT.sunset it gets the
// no-contract answer with Deprecation, Sunset and Link headers; from then on it
// is refused with 400 scope_retired (contract-mode spec sections 16 and 22).
// Guardrails grades emission completeness (files written of six), not contract
// conformance: a supplied contract is validated and reported and switches the
// grade on; the six checks themselves are unchanged.

import { NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { normalizeInputUrl, isValidUrl, safeFetch } from '../../lib/url-guard';
import { fetchPageResilient } from '../../lib/page-fetch';
import { cssTokensToDtcg } from '../../lib/dtcg';
import { pageFabricatedTokens } from '../../lib/drift-checks';
import { guardrailsContract } from '../../lib/guardrails-contract';
import { clientKey } from '../../lib/rate-limit';
import {
  NO_CONTRACT_COPY,
  UNIVERSAL_RETIREMENT,
  discoverDesignMd,
  isSelfHost,
  universalDeprecationHeaders,
  universalRetired,
} from '../../lib/own-contract/no-contract';
import {
  GUARDRAILS_NO_CONTRACT_DETAIL,
  GUARDRAILS_NO_CONTRACT_STRICT,
  guardrailsNoContractUnreachable,
} from '../../lib/guardrails-copy';
import { resolveGuardrailsContract, type GuardrailsContractInfo } from '../../lib/guardrails-mode';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// ── URL utilities (shared hardened guard — see app/lib/url-guard.ts) ──────────
// Imported above. Closes IPv6 loopback/link-local/ULA, cloud metadata
// (169.254.169.254), full 172.16.0.0/12, and encoded-IP bypass paths.

// ── Rate limiting ─────────────────────────────────────────────────────────────

const RATE_LIMIT = 50;
const RATE_WINDOW = 60 * 60 * 1000;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const arr = hits.get(ip) || [];
  const recent = arr.filter((t) => now - t < RATE_WINDOW);
  if (recent.length >= RATE_LIMIT) return true;
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

// ── Fetching: app/lib/page-fetch.ts, shared by drift, guardrails, monitor and compare ──

// ── Token extraction ─────────────────────────────────────────────────────────

function extractRootTokens(css: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  const rootRe = /:root\s*\{([^}]*)\}/g;
  let m;
  while ((m = rootRe.exec(css)) !== null) {
    const block = m[1];
    const propRe = /(--[\w-]+)\s*:\s*([^;]+?)(?:;|$)/g;
    let p;
    while ((p = propRe.exec(block)) !== null) {
      tokens[p[1]] = p[2].trim();
    }
  }
  return tokens;
}

function extractValuesByProperty(css: string, props: string[]): string[] {
  const values: string[] = [];
  for (const prop of props) {
    // Terminate at ;, }, or end-of-string — the `}` is load-bearing.
    // Minifiers strip the trailing semicolon from the last declaration in a
    // block, so `font-family:var(--sans)}.next-rule{…}` is ordinary minified
    // CSS. Without the brace bound the capture runs past the closing `}` and the
    // swallowed text becomes the value, contributing first-tokens that are not
    // the property's value at all. Measured on the site's own stylesheet
    // 2026-09-25: three declarations leaked, making the monitor engine read 5
    // font stacks where the drift engine read 3 for the same site. drift's
    // extractor has always carried this bound and documents the reason.
    const re = new RegExp(`${prop}\\s*:\\s*([^;{}]+?)(?:[;{}]|$)`, 'gi');
    let m;
    while ((m = re.exec(css)) !== null) {
      values.push(m[1].trim());
    }
  }
  return values;
}

// ── CheckResult type ─────────────────────────────────────────────────────────

type CheckResult = {
  id: string;
  item: string;
  category: string;
  status: 'PASS' | 'FAIL' | 'WARN';
  detail: string;
};

// ── DTCG token file ──────────────────────────────────────────────────────────
//
// app/lib/dtcg.ts converts the :root properties with the conventions of the
// site's own /export/dtcg (its $schema, structured colors, {group.token}
// aliases, $root for a property that is also a group), and keeps what DTCG
// cannot type in $extensions.designesy.css. The emitted file used to carry a
// $schema the export does not use, {--css-var} aliases, bare hex colors and the
// non-DTCG types 'spacing' and 'string', and it dropped a property whenever
// another one needed its name as a group.

const GENERATOR = `Designesy Guardrails v${guardrailsContract.version}`;

function generateDTCG(tokens: Record<string, string>, origin: string): object {
  return cssTokensToDtcg(tokens, { source: origin, generator: GENERATOR, extracted: new Date().toISOString() });
}

// ── Stylelint config generation ──────────────────────────────────────────────

function generateStylelintConfig(tokens: Record<string, string>): object {
  const colorValues: string[] = [];
  const spacingValues: string[] = [];
  const radiusValues: string[] = [];
  const durationValues: string[] = [];
  const fontFamilyValues: string[] = [];

  for (const [name, value] of Object.entries(tokens)) {
    const lower = name.toLowerCase();
    if (lower.includes('color') || lower.includes('bg') || lower.includes('ink') || lower.includes('line') || lower.includes('surface') || lower.includes('muted') || lower.includes('signal') || /#[0-9a-fA-F]|rgba?|hsla?|oklch/i.test(value)) {
      colorValues.push(value);
    }
    if (lower.includes('space') || lower.includes('gap') || lower.includes('pad')) {
      spacingValues.push(value);
    }
    if (lower.includes('radius')) {
      radiusValues.push(value);
    }
    if (lower.includes('duration')) {
      durationValues.push(value);
    }
    if (lower.includes('font-family') || lower.includes('family')) {
      fontFamilyValues.push(value);
    }
  }

  const tokenNames = Object.keys(tokens);

  return {
    extends: ['stylelint-config-standard'],
    rules: {
      'color-no-hex': [true, { severity: 'warning' }],
      'declaration-property-value-allowed-list': {
        color: [...colorValues, 'inherit', 'transparent', 'currentColor'],
        '/^padding/': [...spacingValues, '0', 'inherit'],
        '/^margin/': [...spacingValues, '0', 'inherit', 'auto'],
        'border-radius': [...radiusValues, '0', '50%'],
        '/^transition/': durationValues.length > 0 ? [...durationValues] : undefined,
        'font-family': fontFamilyValues.length > 0 ? [...fontFamilyValues, 'inherit'] : undefined,
      },
      'scale-unlimited-implicit': true,
      'custom-property-empty-line-before': 'never',
      'no-duplicate-selectors': true,
      'no-invalid-position-at-import-rule': true,
      'named-grid-areas-no-invalid': true,
      'no-irregular-whitespace': true,
      'function-calc-no-unspaced-operator': true,
      'comment-no-empty': true,
      'declaration-block-no-redundant-longhand-properties': true,
      'no-descending-specificity': true,
      'unit-no-unknown': true,
    },
    overrides: [
      {
        files: ['*.css'],
        customSyntax: 'postcss-css',
      },
    ],
    tokenNames,
  };
}

// ── AGENTS.md rules generation ───────────────────────────────────────────────

function generateAgentRules(tokens: Record<string, string>, origin: string): string {
  const tokenNames = Object.keys(tokens);
  const colorTokens = tokenNames.filter((n) => /color|bg|ink|line|surface|muted|signal/i.test(n));
  const spacingTokens = tokenNames.filter((n) => /space|gap|pad/i.test(n));
  const radiusTokens = tokenNames.filter((n) => /radius/i.test(n));
  const durationTokens = tokenNames.filter((n) => /duration|delay/i.test(n));
  const fontTokens = tokenNames.filter((n) => /font/i.test(n));

  return `# AGENTS.md: Design System Guardrails

> Auto-generated by ${GENERATOR}
> Source: ${origin}
> Extracted: ${new Date().toISOString()}

## Token allowlist

This project uses a design token system. **Never use raw values** (hex colors,
magic numbers, inline spacing). Always reference tokens via \`var(--token-name)\`.

### Color tokens (${colorTokens.length})
${colorTokens.map((t) => `- \`${t}\` → ${tokens[t]}`).join('\n')}

### Spacing tokens (${spacingTokens.length})
${spacingTokens.length > 0 ? spacingTokens.map((t) => `- \`${t}\` → ${tokens[t]}`).join('\n') : '- (none detected)'}

### Border-radius tokens (${radiusTokens.length})
${radiusTokens.length > 0 ? radiusTokens.map((t) => `- \`${t}\` → ${tokens[t]}`).join('\n') : '- (none detected)'}

### Duration tokens (${durationTokens.length})
${durationTokens.length > 0 ? durationTokens.map((t) => `- \`${t}\` → ${tokens[t]}`).join('\n') : '- (none detected)'}

### Font tokens (${fontTokens.length})
${fontTokens.length > 0 ? fontTokens.map((t) => `- \`${t}\` → ${tokens[t]}`).join('\n') : '- (none detected)'}

## Rules

1. **No raw colors.** Use \`var(--<color-token>)\`. Never \`#ffffff\` or \`rgb()\` in declarations.
2. **No magic numbers.** Spacing, radius, and duration must reference tokens.
3. **No fabricated tokens.** Every \`var()\` must name a declared custom property or carry a fallback.
4. **No off-system fonts.** Use \`var(--<font-token>)\` for font-family.
5. **Composition over value.** When adding a new value, add a token instead of inlining it.

## Anti-patterns

\`\`\`css
/* ❌ WRONG: raw value */
color: #ff0000;
padding: 16px;

/* ✅ RIGHT: token reference */
color: var(--signal);
padding: var(--space-md);
\`\`\`

## Lint enforcement

This project uses Stylelint with rules generated from the token system.
Run \`npx stylelint "**/*.css"\` to enforce. CI fails on violations.
`;
}

// ── Component contract derivation ─────────────────────────────────────────────

function generateComponentContract(tokens: Record<string, string>): object {
  const tokenNames = Object.keys(tokens);
  const patterns: { token: string; props: string[]; description: string }[] = [];

  for (const name of tokenNames) {
    const lower = name.toLowerCase();
    if (lower.includes('color') || lower.includes('bg') || lower.includes('ink') || lower.includes('signal') || lower.includes('muted')) {
      patterns.push({
        token: name,
        props: ['color', 'backgroundColor', 'borderColor', 'outlineColor'],
        description: `Use ${name} for color properties (color, background, border, outline).`,
      });
    }
    if (lower.includes('space') || lower.includes('gap') || lower.includes('pad')) {
      patterns.push({
        token: name,
        props: ['padding', 'margin', 'gap', 'inset'],
        description: `Use ${name} for spacing: padding, margin, gap, inset.`,
      });
    }
    if (lower.includes('radius')) {
      patterns.push({
        token: name,
        props: ['borderRadius', 'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'],
        description: `Use ${name} for corner radii.`,
      });
    }
    if (lower.includes('duration')) {
      patterns.push({
        token: name,
        props: ['transitionDuration', 'animationDuration', 'transitionDelay', 'animationDelay'],
        description: `Use ${name} for motion timing.`,
      });
    }
    if (lower.includes('font-size') || (lower.includes('size') && lower.includes('font'))) {
      patterns.push({
        token: name,
        props: ['fontSize'],
        description: `Use ${name} for font-size.`,
      });
    }
  }

  return {
    version: guardrailsContract.version,
    generator: GENERATOR,
    patternCount: patterns.length,
    patterns,
    // Each guard emits a token name ONLY if the scanned site actually declares
    // it. The previous version hardcoded designesy.org's own names — and two of
    // them were wrong even for designesy.org: `--space-md` and `--font-family`
    // do not exist here (the scale is --space-0…--space-144 and the stacks are
    // --sans/--serif/--display/--mono). So the bundle shipped a frozen
    // build-contract telling every scanned site to use custom properties that
    // resolve to nothing — the precise failure this product exists to catch,
    // emitted by the emitter.
    //
    // Picking by prefix from the site's OWN table keeps the promise in the
    // bundle's own name: "frozen build-contract ... so the score is
    // reproducible". A site with --space-16 gets --space-16 back.
    ...(() => {
      const pick = (...prefixes: string[]) =>
        tokenNames.find((n) => prefixes.some((p) => n === p || n.startsWith(p + '-') || n.startsWith(p)));
      const radius = pick('--radius');
      const space = pick('--space');
      const font = pick('--font', '--sans', '--serif', '--display');
      return {
        ...(radius ? { borderRadius: `var(${radius})` } : {}),
        ...(space ? { padding: `var(${space})` } : {}),
        ...(font ? { fontFamily: `var(${font})` } : {}),
      };
    })(),
  };
}

// ── Anti-pattern detection ──────────────────────────────────────────────────

type AntiPatternCategory = {
  count: number;
  examples: string[];
  rule: string;
};

type AntiPatterns = {
  inlineColors: AntiPatternCategory;
  magicNumbers: AntiPatternCategory;
  fabricatedTokens: AntiPatternCategory;
};

// fabricatedTokens is the drift radar's d02 definition (pageFabricatedTokens in
// app/lib/drift-checks.ts): a custom property referenced with no fallback and
// declared nowhere, not in any stylesheet rule and not in a style attribute.
// It used to count every var() name missing from a :root block, so on
// www.designesy.org this list documented 158 fabricated tokens while d02 found
// none: fallbacks, component-scoped declarations and style-attribute
// declarations were all counted as fabrications.
function detectAntiPatterns(css: string, html: string, tokens: Record<string, string>): AntiPatterns {
  const tokenValues = new Set(Object.values(tokens).map((v) => v.trim().toLowerCase()));

  // Inline colors
  const colorRe = /(?:#[0-9a-fA-F]{3,8}\b|rgba?\([^)]+\)|hsla?\([^)]+\)|oklch\([^)]+\))/g;
  const colorMatches = (css.match(colorRe) || []).filter((m) => !tokenValues.has(m.toLowerCase()));

  // Magic numbers in spacing
  const spacingRe = /(?:padding|margin|gap)\s*:\s*([^;]+?)(?:;|$)/gi;
  const spacingMatches: string[] = [];
  let sm;
  while ((sm = spacingRe.exec(css)) !== null) {
    const val = sm[1].trim();
    if (/^\d/.test(val) && !val.includes('var(')) {
      spacingMatches.push(val);
    }
  }

  // Fabricated tokens: the d02 definition.
  const fabricated = pageFabricatedTokens(css, html).names;

  return {
    inlineColors: {
      count: colorMatches.length,
      examples: [...new Set(colorMatches)].slice(0, 10),
      rule: 'Replace inline color values with var(--<color-token>) references.',
    },
    magicNumbers: {
      count: spacingMatches.length,
      examples: [...new Set(spacingMatches)].slice(0, 10),
      rule: 'Replace raw spacing values with var(--<spacing-token>) references.',
    },
    fabricatedTokens: {
      count: fabricated.length,
      examples: fabricated.slice(0, 10),
      rule: 'Every var() with no fallback must name a custom property declared on the page: in a stylesheet, a <style> block or a style attribute (the definition drift check d02 uses). Declare each listed property, or give its references a fallback.',
    },
  };
}

// ── DESIGN.md generation (the open DESIGN.md format — google-labs-code/design.md) ──
// Spec: YAML front matter (machine-readable tokens) + markdown body (human-
// readable rationale) in canonical section order: Overview, Colors, Typography,
// Layout, Elevation & Depth, Shapes, Components, Do's and Don'ts.
// Front matter keys: version, name, description, omitted, colors, typography,
// rounded, spacing, components. Token references use {path.to.token} syntax.
// https://github.com/google-labs-code/design.md (Apache-2.0, open-sourced Apr 21 2026)

function generateDesignMd(tokens: Record<string, string>, origin: string): string {
  const tokenNames = Object.keys(tokens);

  // ── Classify tokens by inferred type ──
  const colorTokens: Record<string, string> = {};
  const fontTokens: Record<string, string> = {};
  const fontSizeTokens: Record<string, string> = {};
  const fontWeightTokens: Record<string, string> = {};
  const lineHeightTokens: Record<string, string> = {};
  const letterSpacingTokens: Record<string, string> = {};
  const roundedTokens: Record<string, string> = {};
  const spacingTokens: Record<string, string> = {};

  for (const [name, value] of Object.entries(tokens)) {
    const lower = name.toLowerCase();
    const cleanName = name.replace(/^--/, '');

    if (lower.includes('color') || lower.includes('bg') || lower.includes('ink') || lower.includes('line') || lower.includes('surface') || lower.includes('muted') || lower.includes('signal') || lower.includes('activation') || /#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\(/i.test(value)) {
      colorTokens[cleanName] = value;
    }
    if (lower.includes('font-family') || lower.includes('family') || (lower === '--font' || lower === '--typeface')) {
      fontTokens[cleanName] = value;
    }
    if (lower.includes('font-size') || (lower.includes('size') && lower.includes('font'))) {
      fontSizeTokens[cleanName] = value;
    }
    if (lower.includes('font-weight') || lower.includes('weight')) {
      fontWeightTokens[cleanName] = value;
    }
    if (lower.includes('line-height')) {
      lineHeightTokens[cleanName] = value;
    }
    if (lower.includes('letter-spacing')) {
      letterSpacingTokens[cleanName] = value;
    }
    if (lower.includes('radius') || lower.includes('rounded')) {
      const scaleKey = cleanName.replace(/.*radius[-_]?/i, '').replace(/[-_]/g, '-') || 'md';
      roundedTokens[scaleKey] = value;
    }
    if (lower.includes('space') || lower.includes('gap') || lower.includes('pad') || lower.includes('margin')) {
      const scaleKey = cleanName.replace(/.*(space|gap|pad|margin)[-_]?/i, '').replace(/[-_]/g, '-') || 'md';
      spacingTokens[scaleKey] = value;
    }
  }

  // ── Build YAML front matter ──
  const yamlLines: string[] = ['---'];
  yamlLines.push('version: "alpha"');
  yamlLines.push(`name: Design System from ${origin}`);
  yamlLines.push(`description: Auto-generated by Designesy Guardrails from extracted :root tokens. ${tokenNames.length} tokens detected.`);

  // Colors
  if (Object.keys(colorTokens).length > 0) {
    yamlLines.push('colors:');
    for (const [k, v] of Object.entries(colorTokens)) {
      yamlLines.push(`  ${k}: "${v}"`);
    }
  }

  // Typography — group font properties into named typography objects
  const fontKeys = Object.keys(fontTokens);
  const sizeKeys = Object.keys(fontSizeTokens);
  if (fontKeys.length > 0 || sizeKeys.length > 0) {
    yamlLines.push('typography:');
    // Build named entries from font-size tokens (h1, h2, body, etc.)
    const sizeEntries = sizeKeys.length > 0 ? sizeKeys : ['default'];
    for (const sizeKey of sizeEntries) {
      const famKey = fontKeys[0] || 'font-family';
      yamlLines.push(`  ${sizeKey}:`);
      if (fontTokens[famKey]) {
        yamlLines.push(`    fontFamily: ${fontTokens[famKey].replace(/['"]/g, '')}`);
      }
      if (fontSizeTokens[sizeKey]) {
        yamlLines.push(`    fontSize: ${fontSizeTokens[sizeKey]}`);
      }
      if (fontWeightTokens[sizeKey] || Object.keys(fontWeightTokens).length > 0) {
        const wKey = Object.keys(fontWeightTokens).find((k) => k.includes(sizeKey)) || Object.keys(fontWeightTokens)[0];
        if (wKey) yamlLines.push(`    fontWeight: ${fontWeightTokens[wKey]}`);
      }
      if (lineHeightTokens[sizeKey] || Object.keys(lineHeightTokens).length > 0) {
        const lhKey = Object.keys(lineHeightTokens).find((k) => k.includes(sizeKey)) || Object.keys(lineHeightTokens)[0];
        if (lhKey) yamlLines.push(`    lineHeight: ${lineHeightTokens[lhKey]}`);
      }
    }
    // If we have fonts but no named sizes, emit a single body entry
    if (sizeKeys.length === 0 && fontKeys.length > 0) {
      yamlLines.push('  body:');
      yamlLines.push(`    fontFamily: ${fontTokens[fontKeys[0]].replace(/['"]/g, '')}`);
    }
  }

  // Rounded
  if (Object.keys(roundedTokens).length > 0) {
    yamlLines.push('rounded:');
    for (const [k, v] of Object.entries(roundedTokens)) {
      yamlLines.push(`  ${k}: ${v}`);
    }
  }

  // Spacing
  if (Object.keys(spacingTokens).length > 0) {
    yamlLines.push('spacing:');
    for (const [k, v] of Object.entries(spacingTokens)) {
      yamlLines.push(`  ${k}: ${v}`);
    }
  }

  // Components — derive basic button component from tokens
  const hasColors = Object.keys(colorTokens).length > 0;
  const hasRadius = Object.keys(roundedTokens).length > 0;
  const hasSpacing = Object.keys(spacingTokens).length > 0;
  if (hasColors || hasRadius || hasSpacing) {
    yamlLines.push('components:');
    yamlLines.push('  button:');
    if (hasColors) {
      const bgKey = Object.keys(colorTokens).find((k) => k.includes('signal') || k.includes('activation') || k.includes('primary') || k.includes('accent')) || Object.keys(colorTokens)[0];
      const textKey = Object.keys(colorTokens).find((k) => k.includes('ink') || k.includes('on') || k.includes('text')) || Object.keys(colorTokens)[1] || Object.keys(colorTokens)[0];
      yamlLines.push(`    backgroundColor: "{colors.${bgKey}}"`);
      yamlLines.push(`    textColor: "{colors.${textKey}}"`);
    }
    if (hasRadius) {
      const rKey = Object.keys(roundedTokens).find((k) => k.includes('md')) || Object.keys(roundedTokens)[0];
      yamlLines.push(`    rounded: "{rounded.${rKey}}"`);
    }
    if (hasSpacing) {
      const sKey = Object.keys(spacingTokens).find((k) => k.includes('md')) || Object.keys(spacingTokens)[0];
      yamlLines.push(`    padding: "{spacing.${sKey}}"`);
    }
  }

  yamlLines.push('---');

  // ── Build markdown body (canonical section order) ──
  const bodyLines: string[] = [];
  const host = (() => { try { return new URL(origin).hostname; } catch { return origin; } })();

  // Overview
  bodyLines.push('## Overview');
  bodyLines.push('');
  bodyLines.push(`Design system extracted from ${origin} by Designesy Guardrails.`);
  bodyLines.push(`${tokenNames.length} design tokens detected in :root custom properties. This file gives AI agents a persistent understanding of the system (colors, typography, spacing, shapes, and component patterns) so generated UI stays on-brand.`);
  bodyLines.push('');

  // Colors
  if (Object.keys(colorTokens).length > 0) {
    bodyLines.push('## Colors');
    bodyLines.push('');
    bodyLines.push(`The palette has ${Object.keys(colorTokens).length} color tokens. Use these via \`var(--<name>)\` instead of raw hex values.`);
    bodyLines.push('');
    for (const [k, v] of Object.entries(colorTokens)) {
      bodyLines.push(`- **${k}** (\`${v}\`): design token for ${k.replace(/[-_]/g, ' ')}.`);
    }
    bodyLines.push('');
  }

  // Typography
  if (Object.keys(fontTokens).length > 0 || Object.keys(fontSizeTokens).length > 0) {
    bodyLines.push('## Typography');
    bodyLines.push('');
    const famCount = Object.keys(fontTokens).length;
    const sizeCount = Object.keys(fontSizeTokens).length;
    bodyLines.push(`${famCount} font famil${famCount === 1 ? 'y' : 'ies'} and ${sizeCount} size token${sizeCount === 1 ? '' : 's'} detected. Reference fonts via \`var(--<font-token>)\` and sizes via \`var(--<size-token>)\`.`);
    bodyLines.push('');
    for (const [k, v] of Object.entries(fontTokens)) {
      bodyLines.push(`- **${k}**: \`${v}\``);
    }
    for (const [k, v] of Object.entries(fontSizeTokens)) {
      bodyLines.push(`- **${k}**: \`${v}\``);
    }
    bodyLines.push('');
  }

  // Layout (spacing)
  if (Object.keys(spacingTokens).length > 0) {
    bodyLines.push('## Layout');
    bodyLines.push('');
    bodyLines.push(`${Object.keys(spacingTokens).length} spacing tokens detected. Use \`var(--<spacing-token>)\` for padding, margin, and gap instead of raw pixel values.`);
    bodyLines.push('');
    for (const [k, v] of Object.entries(spacingTokens)) {
      bodyLines.push(`- **${k}**: \`${v}\``);
    }
    bodyLines.push('');
  }

  // Elevation & Depth
  const shadowTokens = tokenNames.filter((n) => n.toLowerCase().includes('shadow'));
  if (shadowTokens.length > 0) {
    bodyLines.push('## Elevation & Depth');
    bodyLines.push('');
    bodyLines.push(`${shadowTokens.length} shadow tokens detected. Reference elevation via \`var(--<shadow-token>)\`.`);
    bodyLines.push('');
    for (const t of shadowTokens) {
      bodyLines.push(`- **${t}**: \`${tokens[t]}\``);
    }
    bodyLines.push('');
  }

  // Shapes
  if (Object.keys(roundedTokens).length > 0) {
    bodyLines.push('## Shapes');
    bodyLines.push('');
    bodyLines.push(`${Object.keys(roundedTokens).length} border-radius tokens detected. Use \`var(--<radius-token>)\` for corners instead of raw pixel values.`);
    bodyLines.push('');
    for (const [k, v] of Object.entries(roundedTokens)) {
      bodyLines.push(`- **${k}**: \`${v}\``);
    }
    bodyLines.push('');
  }

  // Components
  if (hasColors || hasRadius || hasSpacing) {
    bodyLines.push('## Components');
    bodyLines.push('');
    bodyLines.push('Component tokens derived from the design system. These give AI agents the allowed property bindings: which tokens apply to which component props.');
    bodyLines.push('');
    bodyLines.push('- **button**: primary action component. Uses the signal/activation color for background, ink color for text, medium radius, and medium spacing for padding.');
    bodyLines.push('');
  }

  // Do's and Don'ts
  bodyLines.push("## Do's and Don'ts");
  bodyLines.push('');
  bodyLines.push('### Do');
  bodyLines.push('');
  bodyLines.push('- Reference tokens via `var(--<name>)` in all CSS declarations.');
  bodyLines.push('- Add a new token when a new value is needed instead of inlining it.');
  bodyLines.push('- Use the lint config (Stylelint) to enforce token usage in CI.');
  bodyLines.push('- Keep this DESIGN.md alongside the codebase so AI agents read it.');
  bodyLines.push('');
  bodyLines.push("### Don't");
  bodyLines.push('');
  bodyLines.push("- Don't use raw hex colors, magic numbers, or inline values.");
  bodyLines.push("- Don't reference a custom property that is declared nowhere without giving `var()` a fallback.");
  bodyLines.push("- Don't mix off-system fonts: use the declared font tokens.");
  bodyLines.push("- Don't scatter spacing values: use the spacing scale.");
  bodyLines.push('');

  return [...yamlLines, '', ...bodyLines].join('\n');
}

// ── The 6 emission checks ────────────────────────────────────────────────────

function checkG01TokenExtraction(tokens: Record<string, string>): CheckResult {
  const count = Object.keys(tokens).length;
  if (count >= 5) {
    return {
      id: 'g01',
      item: 'Token extraction: :root custom properties captured',
      category: 'tokens',
      status: 'PASS',
      detail: `${count} tokens extracted and converted to DTCG format`,
    };
  }
  return {
    id: 'g01',
    item: 'Token extraction: :root custom properties captured',
    category: 'tokens',
    status: 'FAIL',
    detail: `Only ${count} :root custom properties found: nothing to guardrail`,
  };
}

function checkG02LintConfig(tokens: Record<string, string>): CheckResult {
  const count = Object.keys(tokens).length;
  if (count >= 5) {
    return {
      id: 'g02',
      item: 'Lint config generated: Stylelint rules from token values',
      category: 'lint',
      status: 'PASS',
      detail: `Stylelint config with ${count} token references generated`,
    };
  }
  return {
    id: 'g02',
    item: 'Lint config generated: Stylelint rules from token values',
    category: 'lint',
    status: 'FAIL',
    detail: 'Insufficient token data to generate lint rules',
  };
}

function checkG03AgentRules(tokens: Record<string, string>): CheckResult {
  const count = Object.keys(tokens).length;
  if (count >= 5) {
    return {
      id: 'g03',
      item: 'Agent rules emitted: AGENTS.md format with token allowlist',
      category: 'rules',
      status: 'PASS',
      detail: `AGENTS.md rules file generated with ${count} token references`,
    };
  }
  return {
    id: 'g03',
    item: 'Agent rules emitted: AGENTS.md format with token allowlist',
    category: 'rules',
    status: 'FAIL',
    detail: 'Could not generate agent rules: no tokens to document',
  };
}

function checkG04ComponentContract(tokens: Record<string, string>): CheckResult {
  const count = Object.keys(tokens).length;
  if (count >= 5) {
    return {
      id: 'g04',
      item: 'Component contract derived: allowed prop patterns',
      category: 'contract',
      status: 'PASS',
      detail: `Component contract with patterns derived from ${count} tokens`,
    };
  }
  return {
    id: 'g04',
    item: 'Component contract derived: allowed prop patterns',
    category: 'contract',
    status: 'FAIL',
    detail: 'No tokens to derive component patterns from',
  };
}

function checkG05AntiPatterns(anti: AntiPatterns): CheckResult {
  const totalIssues = anti.inlineColors.count + anti.magicNumbers.count + anti.fabricatedTokens.count;
  if (totalIssues === 0) {
    return {
      id: 'g05',
      item: 'Anti-patterns documented: what NOT to do',
      category: 'anti',
      status: 'PASS',
      detail: 'No inline values detected: clean token system',
    };
  }
  // Even if we found anti-patterns, that's still a PASS — we documented them
  return {
    id: 'g05',
    item: 'Anti-patterns documented: what NOT to do',
    category: 'anti',
    status: 'PASS',
    detail: `${totalIssues} anti-patterns detected and documented (${anti.inlineColors.count} inline colors, ${anti.magicNumbers.count} magic numbers, ${anti.fabricatedTokens.count} fabricated tokens)`,
  };
}

function checkG06DesignMd(tokens: Record<string, string>): CheckResult {
  const count = Object.keys(tokens).length;
  if (count >= 5) {
    return {
      id: 'g06',
      item: 'DESIGN.md emitted: the open DESIGN.md format (google-labs-code/design.md)',
      category: 'designmd',
      status: 'PASS',
      detail: `DESIGN.md generated with YAML front matter + markdown body from ${count} tokens`,
    };
  }
  return {
    id: 'g06',
    item: 'DESIGN.md emitted: the open DESIGN.md format (google-labs-code/design.md)',
    category: 'designmd',
    status: 'FAIL',
    detail: 'Insufficient tokens to generate a DESIGN.md: need ≥5 :root custom properties',
  };
}

// ── Score computation ────────────────────────────────────────────────────────

function computeGrade(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

// The emission core: fetch the page, extract the :root tokens, write the six
// files and run the six emission checks. Graded (score and grade) at this layer;
// the POST handler decides whether this run is Strict (designesy.org, cached),
// contract mode (a supplied contract, fresh) or no-contract (findings only).
async function computeGuardrails(targetUrl: string): Promise<GradedGuardrails | { ok: false; error: string }> {
  const { html, css } = await fetchPageResilient(targetUrl);

  if (!html && !css) {
    return {
      ok: false as const,
      error: 'Could not fetch the target URL. Check that the URL is correct and the site is publicly accessible.',
    };
  }

  const allCss = css + (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi)?.join('\n') || '');
  const tokens = extractRootTokens(allCss);

  // Generate the bundle
  const dtcg = generateDTCG(tokens, targetUrl);
  const lintConfig = generateStylelintConfig(tokens);
  const agentRules = generateAgentRules(tokens, targetUrl);
  const componentContract = generateComponentContract(tokens);
  const antiPatterns = detectAntiPatterns(allCss, html, tokens);
  const designMd = generateDesignMd(tokens, targetUrl);

  // Run the 6 emission checks
  const checks: CheckResult[] = [
    checkG01TokenExtraction(tokens),
    checkG02LintConfig(tokens),
    checkG03AgentRules(tokens),
    checkG04ComponentContract(tokens),
    checkG05AntiPatterns(antiPatterns),
    checkG06DesignMd(tokens),
  ];

  const pass = checks.filter((c) => c.status === 'PASS').length;
  const warn = checks.filter((c) => c.status === 'WARN').length;
  const fail = checks.filter((c) => c.status === 'FAIL').length;
  const points = pass + warn * 0.5;
  const score = Math.round((points / checks.length) * 100);
  const grade = computeGrade(score);

  return {
    ok: true as const,
    url: targetUrl,
    score,
    grade,
    pass,
    warn,
    fail,
    total: checks.length,
    tokensExtracted: Object.keys(tokens).length,
    bundle: {
      tokens: dtcg,
      lintConfig,
      agentRules,
      componentContract,
      antiPatterns,
      designMd,
    },
    checks,
  };
}

type Bundle = {
  tokens: object;
  lintConfig: object;
  agentRules: string;
  componentContract: object;
  antiPatterns: AntiPatterns;
  designMd: string;
};

type GradedGuardrails = {
  ok: true;
  url: string;
  score: number;
  grade: string;
  pass: number;
  warn: number;
  fail: number;
  total: number;
  tokensExtracted: number;
  bundle: Bundle;
  checks: CheckResult[];
};

type GuardrailsResponse = GradedGuardrails & {
  scope?: 'contract';
  contract?: GuardrailsContractInfo;
};

// ── Cached wrapper ───────────────────────────────────────────────────────────

const GUARDRAILS_TTL = 60 * 60 * 24; // 24h

// The second key part names the shape of the cached result. unstable_cache
// keys an entry by the function's source text, these parts and the URL. A
// change to what the function returns can leave its text as it was, so a
// result cached before a deploy would be served in its old shape for up to a
// day, and past that until a background refresh lands. Changing this part
// starts every URL from an empty entry. 'dtcg-objects-1': the token file
// writes dimensions and shadow lengths as { value, unit } (see CHANGELOG).
const GUARDRAILS_RESULT_FORMAT = 'dtcg-objects-1';

// designesy.org without a contract: Strict rules, graded, response shape
// unchanged, cached. This is the only path through the cached wrapper; an
// outside host without a contract and a contract-mode run are fetched fresh.
async function emitGuardrailsUncached(targetUrl: string): Promise<GuardrailsResponse | { ok: false; error: string }> {
  return computeGuardrails(targetUrl);
}

// The key part request-body-deadline keeps out every result cached before
// the URL guard stopped ending a read given a deadline early and page-fetch
// bounded a page's stylesheets to 20 s in all. Before, a page or stylesheet
// whose server was quiet for between Node's idle timeout (5 s, or as little
// as 1 s on a kept-alive connection) and its 8 s deadline was not read, and
// a page's stylesheets were read however long they took. The cached
// function is unchanged by that work, so its source, which Next.js 16.4.2
// puts in the key, does not keep such a result out.
const emitGuardrails = unstable_cache(emitGuardrailsUncached, ['designesy-guardrails', GUARDRAILS_RESULT_FORMAT, 'request-body-deadline'], {
  revalidate: GUARDRAILS_TTL,
  tags: ['guardrails'],
});

// Contract mode: the same six emission checks and bundle for a request that
// supplied a contract, graded, fresh on every run and never through the cached
// path. Guardrails grades emission completeness (files written of six); the
// supplied contract is validated by resolveGuardrailsContract and reported, and
// its presence is what turns the grade on.
async function contractGuardrailsRun(targetUrl: string, contract: GuardrailsContractInfo): Promise<GuardrailsResponse | { ok: false; error: string }> {
  const core = await computeGuardrails(targetUrl);
  if (!core.ok) return core;
  return { ...core, scope: 'contract', contract };
}

// No-contract answer (engine 2.0.0 rule): the six files are still written and
// the six emission checks come back as findings, with score and grade null, the
// reason stated, and the site's own /DESIGN.md when it publishes one. Fetched
// fresh, never cached.
export type GuardrailsNoContractBody = {
  ok: true;
  mode: 'no-contract';
  scope: 'no-contract';
  url: string;
  score: null;
  grade: null;
  nullReason: { code: 'no_contract'; detail: string };
  hint?: string;
  deprecation?: { field: 'scope'; value: 'universal'; since: string; sunset: string; detail: string };
  designMd: Awaited<ReturnType<typeof discoverDesignMd>> | null;
  unreachable?: true;
  unreachableDetail?: string;
  pass: number;
  warn: number;
  fail: number;
  total: number;
  tokensExtracted: number;
  bundle: Bundle | null;
  checks: CheckResult[];
};

async function noContractGuardrailsRun(targetUrl: string, scopeNamed: string): Promise<GuardrailsNoContractBody> {
  const [core, designMd] = await Promise.all([
    computeGuardrails(targetUrl),
    discoverDesignMd(targetUrl, safeFetch),
  ]);
  const extras: Pick<GuardrailsNoContractBody, 'hint' | 'deprecation'> = {
    ...(scopeNamed === 'contract' ? { hint: GUARDRAILS_NO_CONTRACT_STRICT } : {}),
    ...(scopeNamed === 'universal'
      ? {
          deprecation: {
            field: 'scope' as const,
            value: 'universal' as const,
            since: UNIVERSAL_RETIREMENT.since,
            sunset: UNIVERSAL_RETIREMENT.sunset,
            detail: NO_CONTRACT_COPY.universal,
          },
        }
      : {}),
  };
  const head = {
    ok: true as const,
    mode: 'no-contract' as const,
    scope: 'no-contract' as const,
    url: targetUrl,
    score: null,
    grade: null,
    nullReason: { code: 'no_contract' as const, detail: GUARDRAILS_NO_CONTRACT_DETAIL },
  };
  if (!core.ok) {
    return {
      ...head,
      ...extras,
      designMd: null,
      unreachable: true as const,
      unreachableDetail: guardrailsNoContractUnreachable(targetUrl),
      pass: 0,
      warn: 0,
      fail: 0,
      total: 0,
      tokensExtracted: 0,
      bundle: null,
      checks: [],
    };
  }
  return {
    ...head,
    ...extras,
    designMd,
    pass: core.pass,
    warn: core.warn,
    fail: core.fail,
    total: core.total,
    tokensExtracted: core.tokensExtracted,
    bundle: core.bundle,
    checks: core.checks,
  };
}

// ── Request body ─────────────────────────────────────────────────────────────

// Guardrails no longer carries the largest body (a contract may travel with the
// URL), but the same cap keeps a contract request bounded before it is parsed:
// the contract body cap (300 KB) is checked against these bytes in
// resolveGuardrailsContract as /api/score does.
const GUARDRAILS_BODY_MAX_BYTES = 512 * 1024;

// The body as text, as Request.text() decodes it, or null when it is larger
// than maxBytes. A Content-Length over the limit is refused before a byte is
// read, and a body without one stops being read at the first chunk past the
// limit, so an oversized body is never held whole.
async function readBodyCapped(request: Request, maxBytes: number): Promise<string | null> {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) return null;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  const parts: string[] = [];
  let read = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    read += value.byteLength;
    if (read > maxBytes) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    parts.push(decoder.decode(value, { stream: true }));
  }
  parts.push(decoder.decode());
  return parts.join('');
}

// ── POST handler ─────────────────────────────────────────────────────────────

export async function POST(request: Request) {
  const caller = await clientKey(request.headers);
  if (rateLimited(caller)) {
    return NextResponse.json(
      { ok: false, error: 'Rate limit exceeded. Maximum 50 guardrail generations per hour.' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const noStore = { 'Cache-Control': 'no-store' };
  let raw: string | null;
  try {
    raw = await readBodyCapped(request, GUARDRAILS_BODY_MAX_BYTES);
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400, headers: noStore });
  }
  if (raw === null) {
    return NextResponse.json(
      { ok: false, error: 'Request body is larger than 512 KB.' },
      { status: 413, headers: noStore },
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400, headers: noStore });
  }
  const record = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  // A request that names the retired universal scope carries the deprecation
  // headers on every answer it gets, including a refused body (spec 16.2).
  const scopeRaw = record && typeof record.scope === 'string' ? record.scope.toLowerCase() : '';
  const namesUniversal = scopeRaw === 'universal';
  const deprecation: Record<string, string> = namesUniversal ? universalDeprecationHeaders() : {};
  const urlRaw = record && typeof record.url === 'string' ? record.url : '';

  const targetUrl = normalizeInputUrl(urlRaw || '');
  if (!isValidUrl(targetUrl)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid URL. Provide a public http(s) URL.' },
      { status: 400, headers: { ...noStore, ...deprecation } },
    );
  }

  if (namesUniversal && universalRetired(new Date())) {
    return NextResponse.json(
      { ok: false, error: NO_CONTRACT_COPY.retired, code: 'scope_retired' },
      { status: 400, headers: { ...noStore, ...deprecation } },
    );
  }

  // A contract supplied runs contract mode: validated as /api/score validates
  // one, then the six emission checks with a score and a grade, fetched fresh
  // on every request.
  if (record && record.contract !== undefined) {
    const resolved = await resolveGuardrailsContract(record.contract, {
      bodyBytes: Buffer.byteLength(raw, 'utf8'),
      scopeRaw,
      safeFetch,
    });
    if (!resolved.ok) {
      return NextResponse.json(resolved.body, {
        status: resolved.status,
        headers: { ...noStore, ...deprecation },
      });
    }
    const result = await contractGuardrailsRun(targetUrl, resolved.contract);
    return NextResponse.json(result, {
      status: result.ok ? 200 : 502,
      headers: { ...noStore, ...deprecation },
    });
  }

  // No contract, no grade: any outside host without a contract, and any request
  // that names the retired universal scope (even designesy.org), gets the six
  // emission checks and the bundle as findings with score and grade null.
  // designesy.org without one of those stays Strict and graded, cached as before.
  if (!isSelfHost(targetUrl) || namesUniversal) {
    const result = await noContractGuardrailsRun(targetUrl, scopeRaw);
    return NextResponse.json(result, {
      status: 200,
      headers: { ...noStore, ...deprecation },
    });
  }

  const result = await emitGuardrails(targetUrl);

  return NextResponse.json(result, {
    status: result.ok ? 200 : 502,
    headers: noStore,
  });
}