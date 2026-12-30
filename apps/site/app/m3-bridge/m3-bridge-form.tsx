'use client';

// M3 -> DTCG converter — client-side token format bridge.
//
// Parses M3 token CSS (--md-sys-color-primary, --md-ref-palette-primary40, etc.)
// or M3 JSON token files, converts to W3C DTCG 2025.10 format with
// $type/$value/$description, validates the output, and provides download.
//
// All conversion is client-side — no data sent to any server.

import { useState, useMemo, useCallback } from 'react';
import { display, type Outcomes, type Phase, type RegistryCheck } from '../lib/engine/types';
import { STATUS_LABEL } from '../score/verdict';

// ── Types ───────────────────────────────────────────────────────────────────

interface DTCGToken {
  $type: 'color' | 'dimension' | 'duration' | 'cubicBezier' | 'fontFamily' | 'number' | 'string';
  $value: unknown;
  $description?: string;
}

interface DTCGFile {
  $schema: string;
  [key: string]: DTCGToken | DTCGFile | string;
}

interface ConversionResult {
  tokens: DTCGFile;
  count: number;
  errors: string[];
  warnings: string[];
}

// ── M3 token patterns ───────────────────────────────────────────────────────

// M3 CSS custom properties follow the pattern: --md-{tier}-{category}-{role}
// Tiers: ref (reference), sys (system), comp (component)
// Examples: --md-sys-color-primary, --md-ref-palette-primary40,
//           --md-sys-shape-corner-small, --md-sys-motion-duration-short-1

const M3_CSS_PATTERN = /--(md-[\w-]+)\s*:\s*([^;]+);/g;
const M3_JSON_KEY_PATTERN = /^(md\.[\w.]+)$/;

// M3 token name -> DTCG path mapping
function m3TokenToDtcgPath(tokenName: string): string[] {
  const clean = tokenName.replace(/^md-/, '');
  if (clean.startsWith('ref-palette-')) {
    const rest = clean.replace('ref-palette-', '');
    const m = rest.match(/^([\w-]+?)(\d+)$/);
    if (m) {
      return ['palette', m[1], m[2]];
    }
    return ['palette', rest];
  }
  if (clean.startsWith('sys-color-')) {
    return ['color', clean.replace('sys-color-', '')];
  }
  if (clean.startsWith('sys-shape-')) {
    return ['shape', ...clean.replace('sys-shape-', '').split('-')];
  }
  if (clean.startsWith('sys-motion-duration-')) {
    return ['motion', 'duration', clean.replace('sys-motion-duration-', '')];
  }
  if (clean.startsWith('sys-motion-easing-')) {
    return ['motion', 'easing', clean.replace('sys-motion-easing-', '')];
  }
  if (clean.startsWith('sys-typescale-')) {
    return ['typescale', clean.replace('sys-typescale-', '')];
  }
  if (clean.startsWith('sys-state-')) {
    return ['state', ...clean.replace('sys-state-', '').split('-')];
  }
  if (clean.startsWith('sys-elevation-')) {
    return ['elevation', clean.replace('sys-elevation-', '')];
  }
  if (clean.startsWith('comp-')) {
    return ['component', ...clean.replace('comp-', '').split('-')];
  }
  return clean.split('-');
}

// ── Value type detection ────────────────────────────────────────────────────

function detectType(value: string): DTCGToken['$type'] {
  const v = value.trim();
  if (/^(#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\(|color\()/.test(v)) {
    return 'color';
  }
  if (/^\d*\.?\d+(ms|s)$/.test(v)) {
    return 'duration';
  }
  if (/^[\d.]+(px|rem|em|%|vw|vh|ch|ex|pt|pc)$/.test(v)) {
    return 'dimension';
  }
  if (/^cubic-bezier\(/.test(v)) {
    return 'cubicBezier';
  }
  if (/^["']|^([A-Z][a-z]+\s)?[a-z]+(,\s|$)/.test(v) && !/^\d/.test(v)) {
    return 'fontFamily';
  }
  if (/^-?\d*\.?\d+$/.test(v)) {
    return 'number';
  }
  return 'string';
}

// ── Value conversion ────────────────────────────────────────────────────────

function convertValue(value: string, type: DTCGToken['$type']): unknown {
  const v = value.trim();
  switch (type) {
    case 'color': {
      const hexMatch = v.match(/^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})?$/);
      if (hexMatch) {
        return {
          colorSpace: 'srgb',
          components: {
            red: parseInt(hexMatch[1], 16) / 255,
            green: parseInt(hexMatch[2], 16) / 255,
            blue: parseInt(hexMatch[3], 16) / 255,
            alpha: hexMatch[4] ? parseInt(hexMatch[4], 16) / 255 : 1,
          },
        };
      }
      return v;
    }
    case 'cubicBezier': {
      const m = v.match(/cubic-bezier\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)/);
      if (m) {
        return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]), parseFloat(m[4])];
      }
      return v;
    }
    case 'duration': {
      if (v.endsWith('ms')) return parseFloat(v);
      if (v.endsWith('s')) return parseFloat(v) * 1000;
      return v;
    }
    case 'number':
      return parseFloat(v);
    default:
      return v;
  }
}

// ── Description generation ──────────────────────────────────────────────────

function describeToken(tokenName: string, type: DTCGToken['$type']): string {
  if (tokenName.includes('ref-palette')) return 'M3 reference palette token: raw color value';
  if (tokenName.includes('sys-color')) return 'M3 system color token: semantic color role';
  if (tokenName.includes('sys-shape')) return 'M3 system shape token: corner radius';
  if (tokenName.includes('sys-motion-duration')) return 'M3 motion duration token';
  if (tokenName.includes('sys-motion-easing')) return 'M3 motion easing token';
  if (tokenName.includes('sys-typescale')) return 'M3 typography token';
  if (tokenName.includes('sys-elevation')) return 'M3 elevation token';
  if (tokenName.includes('sys-state')) return 'M3 state layer token';
  if (tokenName.includes('comp-')) return 'M3 component token: component-specific override';
  return `Material 3 ${type} token`;
}

// ── CSS parser ──────────────────────────────────────────────────────────────

function parseM3Css(css: string): ConversionResult {
  const tokens: DTCGFile = {
    $schema: 'https://designtokens.org/schema.json',
  };
  const errors: string[] = [];
  const warnings: string[] = [];
  let count = 0;

  let match: RegExpExecArray | null;
  M3_CSS_PATTERN.lastIndex = 0;
  while ((match = M3_CSS_PATTERN.exec(css)) !== null) {
    const tokenName = match[1];
    const rawValue = match[2].trim();

    if (!tokenName.startsWith('md-')) {
      warnings.push(`Skipped non-M3 token: --${tokenName}`);
      continue;
    }

    const type = detectType(rawValue);
    const value = convertValue(rawValue, type);
    const path = m3TokenToDtcgPath(tokenName);
    const description = describeToken(tokenName, type);

    let current: Record<string, unknown> = tokens;
    for (let i = 0; i < path.length - 1; i++) {
      const key = path[i];
      if (!current[key] || typeof current[key] !== 'object') {
        current[key] = {};
      }
      current = current[key] as Record<string, unknown>;
    }

    const finalKey = path[path.length - 1];
    current[finalKey] = {
      $type: type,
      $value: value,
      $description: description,
    } as DTCGToken;
    count++;
  }

  if (count === 0) {
    errors.push('No M3 tokens found. Expected CSS custom properties starting with --md- (e.g., --md-sys-color-primary: #6750A4;)');
  }

  return { tokens, count, errors, warnings };
}

// ── JSON parser (M3 JSON token format) ──────────────────────────────────────

function parseM3Json(jsonStr: string): ConversionResult {
  const tokens: DTCGFile = {
    $schema: 'https://designtokens.org/schema.json',
  };
  const errors: string[] = [];
  const warnings: string[] = [];
  let count = 0;

  try {
    const data = JSON.parse(jsonStr);

    function walk(obj: Record<string, unknown>, prefix: string) {
      for (const [key, value] of Object.entries(obj)) {
        const fullKey = prefix ? `${prefix}.${key}` : key;
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          walk(value as Record<string, unknown>, fullKey);
        } else if (typeof value === 'string' || typeof value === 'number') {
          const strValue = String(value);
          if (M3_JSON_KEY_PATTERN.test(fullKey) || fullKey.startsWith('md.')) {
            const type = detectType(strValue);
            const val = convertValue(strValue, type);
            const path = fullKey.replace(/^md\./, '').split('.');
            const description = describeToken(fullKey.replace(/\./g, '-'), type);

            let current: Record<string, unknown> = tokens;
            for (let i = 0; i < path.length - 1; i++) {
              const k = path[i];
              if (!current[k] || typeof current[k] !== 'object') {
                current[k] = {};
              }
              current = current[k] as Record<string, unknown>;
            }
            current[path[path.length - 1]] = {
              $type: type,
              $value: val,
              $description: description,
            };
            count++;
          } else {
            warnings.push(`Skipped non-M3 key: ${fullKey}`);
          }
        }
      }
    }

    walk(data, '');
  } catch (e) {
    errors.push(`Invalid JSON: ${(e as Error).message}`);
  }

  if (count === 0 && errors.length === 0) {
    errors.push('No M3 tokens found. Expected keys starting with "md." (e.g., "md.sys.color.primary": "#6750A4")');
  }

  return { tokens, count, errors, warnings };
}

// ── Validation ──────────────────────────────────────────────────────────────

function validateDtcg(tokens: DTCGFile): { valid: boolean; checks: { name: string; pass: boolean; detail: string }[] } {
  const checks: { name: string; pass: boolean; detail: string }[] = [];

  checks.push({
    name: '$schema present',
    pass: !!tokens.$schema,
    detail: tokens.$schema ? `Points to ${tokens.$schema}` : 'Missing $schema pointer',
  });

  const tokenCount = countTokens(tokens);
  checks.push({
    name: 'Tokens present',
    pass: tokenCount > 0,
    detail: `${tokenCount} tokens found`,
  });

  let allTyped = true;
  let allValued = true;
  traverseTokens(tokens, (_key, token) => {
    if (!token.$type) allTyped = false;
    if (token.$value === undefined) allValued = false;
  });
  checks.push({
    name: 'All tokens have $type',
    pass: allTyped,
    detail: allTyped ? 'Every token declares a $type' : 'Some tokens missing $type',
  });
  checks.push({
    name: 'All tokens have $value',
    pass: allValued,
    detail: allValued ? 'Every token has a $value' : 'Some tokens missing $value',
  });

  let structuredColors = true;
  let colorCount = 0;
  traverseTokens(tokens, (_key, token) => {
    if (token.$type === 'color') {
      colorCount++;
      const v = token.$value;
      if (typeof v === 'string') structuredColors = false;
    }
  });
  checks.push({
    name: 'Colors structured (not bare hex)',
    pass: colorCount === 0 || structuredColors,
    detail: colorCount > 0
      ? structuredColors
        ? `${colorCount} colors use colorSpace + components format`
        : `${colorCount} colors are bare strings; they should use { colorSpace, components }`
      : 'No color tokens to check',
  });

  return { valid: checks.every((c) => c.pass), checks };
}

function countTokens(obj: Record<string, unknown>): number {
  let count = 0;
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('$')) continue;
    if (value && typeof value === 'object') {
      if (value && '$type' in (value as Record<string, unknown>)) {
        count++;
      } else {
        count += countTokens(value as Record<string, unknown>);
      }
    }
  }
  return count;
}

function traverseTokens(obj: Record<string, unknown>, fn: (key: string, token: DTCGToken) => void) {
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('$')) continue;
    if (value && typeof value === 'object') {
      if (value && '$type' in (value as Record<string, unknown>)) {
        fn(key, value as DTCGToken);
      } else {
        traverseTokens(value as Record<string, unknown>, fn);
      }
    }
  }
}

// ── Sample M3 CSS ───────────────────────────────────────────────────────────

const SAMPLE_M3_CSS = `:root {
  /* Reference palette */
  --md-ref-palette-primary40: #6750A4;
  --md-ref-palette-primary80: #D0BCFF;
  --md-ref-palette-secondary40: #625B71;
  --md-ref-palette-tertiary40: #7D5260;
  --md-ref-palette-neutral99: #FEF7FF;
  --md-ref-palette-neutral10: #1D1B20;
  --md-ref-palette-neutral-variant90: #E7E0EC;

  /* System colors */
  --md-sys-color-primary: #6750A4;
  --md-sys-color-on-primary: #FFFFFF;
  --md-sys-color-primary-container: #EADDFF;
  --md-sys-color-on-primary-container: #21005D;
  --md-sys-color-surface: #FEF7FF;
  --md-sys-color-on-surface: #1D1B20;
  --md-sys-color-surface-variant: #E7E0EC;
  --md-sys-color-error: #B3261E;
  --md-sys-color-outline: #79747E;

  /* Shape */
  --md-sys-shape-corner-extra-small: 4px;
  --md-sys-shape-corner-small: 8px;
  --md-sys-shape-corner-medium: 12px;
  --md-sys-shape-corner-large: 16px;
  --md-sys-shape-corner-extra-large: 28px;

  /* Motion duration */
  --md-sys-motion-duration-short-1: 50ms;
  --md-sys-motion-duration-short-2: 100ms;
  --md-sys-motion-duration-short-3: 150ms;
  --md-sys-motion-duration-short-4: 200ms;
  --md-sys-motion-duration-medium-1: 250ms;
  --md-sys-motion-duration-medium-2: 300ms;
  --md-sys-motion-duration-medium-3: 350ms;
  --md-sys-motion-duration-medium-4: 400ms;
  --md-sys-motion-duration-long-1: 450ms;
  --md-sys-motion-duration-long-2: 500ms;

  /* Motion easing */
  --md-sys-motion-easing-standard: cubic-bezier(0.2, 0, 0, 1);
  --md-sys-motion-easing-emphasized: cubic-bezier(0.2, 0, 0, 1);
  --md-sys-motion-easing-emphasized-decelerate: cubic-bezier(0.05, 0.7, 0.1, 1);
  --md-sys-motion-easing-emphasized-accelerate: cubic-bezier(0.3, 0, 0.8, 0.15);

  /* Elevation */
  --md-sys-elevation-1: 0px 1px 2px rgba(0,0,0,0.3), 0px 1px 3px 1px rgba(0,0,0,0.15);
  --md-sys-elevation-2: 0px 1px 2px rgba(0,0,0,0.3), 0px 2px 6px 2px rgba(0,0,0,0.15);
  --md-sys-elevation-3: 0px 4px 8px 3px rgba(0,0,0,0.15), 0px 1px 3px 1px rgba(0,0,0,0.15);
}`;

// ── Main component ──────────────────────────────────────────────────────────

// The five checks validateDtcg() runs, in its order. Outcomes are matched by
// position and the names asserted below, so a check added to validateDtcg
// without a row here shows up as a mismatch.
const VALIDATION: RegistryCheck[] = [
  { id: 'b01', label: '$schema declared', item: 'The file points at the DTCG schema', pass: 'A $schema pointer is present', group: 'dtcg' },
  { id: 'b02', label: 'Tokens present', item: 'At least one token converted', pass: 'One or more tokens in the file', group: 'dtcg' },
  { id: 'b03', label: 'Every token typed', item: 'Each token declares a $type', pass: 'No token is missing $type', group: 'dtcg' },
  { id: 'b04', label: 'Every token valued', item: 'Each token has a $value', pass: 'No token is missing $value', group: 'dtcg' },
  { id: 'b05', label: 'Colors structured', item: 'Colors are written as colorSpace and components', pass: 'No color is a bare string', group: 'dtcg' },
];
const VALIDATION_NAMES = ['$schema present', 'Tokens present', 'All tokens have $type', 'All tokens have $value', 'Colors structured (not bare hex)'];

export function M3BridgeTool() {
  const [input, setInput] = useState('');
  const [inputFormat, setInputFormat] = useState<'css' | 'json'>('css');
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [validation, setValidation] = useState<{ valid: boolean; checks: { name: string; pass: boolean; detail: string }[] } | null>(null);
  const [copied, setCopied] = useState(false);

  const convert = useCallback((text: string, format: 'css' | 'json') => {
    if (!text.trim()) return;
    const res = format === 'css' ? parseM3Css(text) : parseM3Json(text);
    setResult(res);
    setValidation(res.count > 0 ? validateDtcg(res.tokens) : null);
    setCopied(false);
  }, []);

  const handleConvert = useCallback(() => convert(input, inputFormat), [convert, input, inputFormat]);

  // The sample is converted from the constant, never from state: the input
  // state has not updated yet when this runs, and converting immediately
  // clears any stale result, validation, or copied state from a prior run.
  const handleLoadSample = useCallback(() => {
    setInput(SAMPLE_M3_CSS);
    setInputFormat('css');
    convert(SAMPLE_M3_CSS, 'css');
  }, [convert]);

  const handleDownload = useCallback(() => {
    if (!result || result.count === 0) return;
    const blob = new Blob([JSON.stringify(result.tokens, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'm3-tokens-dtcg.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [result]);

  const outputJson = useMemo(() => (result && result.count > 0 ? JSON.stringify(result.tokens, null, 2) : ''), [result]);

  const types = useMemo(() => {
    const t: Record<string, number> = {};
    if (result && result.count > 0) {
      traverseTokens(result.tokens as unknown as Record<string, unknown>, (_k, tok) => {
        t[tok.$type] = (t[tok.$type] || 0) + 1;
      });
    }
    return Object.entries(t).sort((a, b) => b[1] - a[1]);
  }, [result]);

  const outcomes: Outcomes = {};
  if (validation) {
    validation.checks.forEach((c, i) => {
      const row = VALIDATION[i];
      if (row && c.name === VALIDATION_NAMES[i]) {
        outcomes[row.id] = { status: c.pass ? 'PASS' : 'FAIL', detail: c.detail };
      }
    });
  }

  const phase: Phase = !result ? 'idle' : result.count > 0 ? 'done' : 'error';
  const passed = validation ? validation.checks.filter((c) => c.pass).length : 0;
  const lines = input ? input.split('\n').length : 0;
  const errorText = (result?.errors ?? []).slice(0, 3).join(' ');

  const announce =
    phase === 'done' && result && validation
      ? `M3 to DTCG: ${result.count} tokens converted. ${passed} of ${validation.checks.length} DTCG validation checks passed.`
      : phase === 'error'
        ? `M3 to DTCG stopped without a result.${errorText ? ` ${errorText}` : ''}`
        : '';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(outputJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard refused */
    }
  };

  return (
    <div className="m3b-tool">
      <div className="m3b-form">
        <div className="wb-toolbar">
          <div className="wb-filter-group" role="group" aria-label="Input format">
            <button
              type="button"
              className="wb-tab"
              aria-pressed={inputFormat === 'css'}
              onClick={() => setInputFormat('css')}
              data-cuelume-press="tick"
            >
              CSS (--md-*)
            </button>
            <button
              type="button"
              className="wb-tab"
              aria-pressed={inputFormat === 'json'}
              onClick={() => setInputFormat('json')}
              data-cuelume-press="tick"
            >
              JSON (md.*)
            </button>
          </div>
          <button
            type="button"
            className="wb-btn wb-btn--secondary"
            onClick={handleLoadSample}
            data-cuelume-press="tick"
          >
            Load the M3 baseline sample
          </button>
        </div>

        <div className="m3b-field">
          <label htmlFor="m3-input" className="wb-label">
            Material 3 tokens to convert
          </label>
          <p id="m3-format-hint" className="wb-note">
            {inputFormat === 'css'
              ? 'A :root block of --md-sys-* or --md-ref-* custom properties.'
              : 'A flat or nested JSON map of md.sys.* or md.ref.* names to values.'}
          </p>
          <textarea
            id="m3-input"
            className="wb-input m3b-textarea"
            rows={10}
            wrap="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            aria-describedby="m3-format-hint"
            placeholder={
              inputFormat === 'css'
                ? ':root {\n  --md-sys-color-primary: #6750A4;\n  --md-sys-color-on-primary: #FFFFFF;\n  --md-sys-shape-corner-medium: 12px;\n  --md-sys-motion-duration-short-2: 100ms;\n}'
                : '{\n  "md.sys.color.primary": "#6750A4",\n  "md.sys.color.onPrimary": "#FFFFFF"\n}'
            }
          />
        </div>

        <div className="wb-toolbar">
          <p className="wb-note">Converted in your browser. Nothing is sent anywhere.</p>
          <button
            type="button"
            className="wb-btn wb-btn--primary"
            onClick={() => (input.trim() ? handleConvert() : document.getElementById('m3-input')?.focus())}
            data-cuelume-press="sparkle"
          >
            Convert to DTCG
          </button>
        </div>
      </div>

      <div className="m3b-bench eg-inst">
        <p className="sr-only" aria-live="polite">
          {announce}
        </p>

        <div className="wb-grid-4 m3b-stats" aria-label="Conversion pipeline">
          <div className="wb-cell">
            <p className="wb-label">Lines read</p>
            <p className="wb-figure">{lines}</p>
            <p className="wb-note">Updates as you paste or edit input.</p>
          </div>
          <div className="wb-cell wb-wall">
            <p className="wb-label">Tokens parsed</p>
            <p className="wb-figure">{result ? result.count : 0}</p>
            <p className="wb-note">Tokens matching the Material 3 prefix.</p>
          </div>
          <div className="wb-cell wb-wall">
            <p className="wb-label">Types found</p>
            <p className="wb-figure">{result ? types.length : 0}</p>
            <p className="wb-note">
              {types.length
                ? types.map(([k, n]) => `${n} ${k}`).join(' · ')
                : 'Color, dimension, duration, cubicBezier, number, fontFamily.'}
            </p>
          </div>
          <div className="wb-cell wb-wall">
            <p className="wb-label">Checks passing</p>
            <p className="wb-figure">{validation ? `${passed}/${validation.checks.length}` : `0/${VALIDATION.length}`}</p>
            <p className="wb-note">Valid when all five DTCG checks pass.</p>
          </div>
        </div>

        <div className="wb-grid-2 m3b-readout">
          <div className="wb-cell">
            {phase === 'error' ? (
              <>
                <p className="wb-label">No result</p>
                <h3 className="wb-h3">No Material 3 tokens found</h3>
                <div className="wb-prose m3b-error-text eg-error">
                  {(result?.errors ?? []).slice(0, 3).map((e, i) => (
                    <p key={i}>{e}</p>
                  ))}
                  <p>Tokens need the --md- prefix in CSS, or md. keys in JSON.</p>
                </div>
              </>
            ) : phase === 'done' && validation && result ? (
              <>
                <p className="wb-label">Output</p>
                <h3 className="wb-h3">
                  {validation.valid ? 'Valid W3C DTCG 2025.10' : 'Converted with checks to fix'}
                </h3>
                <p className="wb-prose">
                  {validation.valid
                    ? 'Ready to commit as tokens.json.'
                    : 'Converted, with checks to fix before the file is valid DTCG.'}
                </p>
                <div className="wb-actions">
                  <button type="button" className="wb-btn wb-btn--secondary" onClick={handleDownload}>
                    Download tokens.json
                  </button>
                  <button type="button" className="wb-btn wb-btn--secondary" onClick={copy}>
                    <span aria-hidden="true">{copied ? 'Copied' : 'Copy JSON'}</span>
                    <span className="sr-only">Copy converted tokens.json to clipboard</span>
                  </button>
                  <span className="sr-only" role="status" aria-live="polite">
                    {copied ? 'tokens.json copied to clipboard.' : ''}
                  </span>
                </div>
              </>
            ) : (
              <>
                <p className="wb-label">Output</p>
                <h3 className="wb-h3">Waiting for tokens</h3>
                <p className="wb-prose">
                  Paste Material 3 tokens and convert, or load the sample. Each stage counts what it found and prints the converted tokens.json below.
                </p>
              </>
            )}
          </div>

          <div className="wb-cell wb-wall">
            {result && result.warnings.length > 0 ? (
              <>
                <p className="wb-label">{result.warnings.length === 1 ? '1 warning' : `${result.warnings.length} warnings`}</p>
                <ul className="m3b-warning-list">
                  {result.warnings.slice(0, 5).map((w, i) => (
                    <li key={i} className="wb-prose">{display(w)}</li>
                  ))}
                </ul>
                {result.warnings.length > 5 && (
                  <p className="wb-note">{`${result.warnings.length - 5} more skipped entries.`}</p>
                )}
              </>
            ) : (
              <>
                <p className="wb-label">Path convention</p>
                <p className="wb-prose">
                  Token names map to nested DTCG groups: <code>--md-sys-color-primary</code> becomes <code>color.primary</code>, and hex colors convert to structured sRGB <code>colorSpace</code> and <code>components</code>.
                </p>
                <p className="wb-note">
                  Reference palette tokens split tone stops into nested keys such as <code>palette.primary.40</code>.
                </p>
              </>
            )}
          </div>
        </div>

        <div className="wb-table-wrap" data-scroll-region="DTCG validation checks">
          <table className="wb-table">
            <caption className="sr-only">
              Five W3C DTCG 2025.10 validation checks run on the converted token file.
            </caption>
            <thead>
              <tr>
                <th scope="col">Check</th>
                <th scope="col">Criterion and finding</th>
                <th scope="col">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {VALIDATION.map((c) => {
                const outcome = phase === 'done' ? outcomes[c.id] : undefined;
                const state = phase === 'done' && outcome ? outcome.status : undefined;
                return (
                  <tr key={c.id}>
                    <th scope="row">
                      <div className="m3b-check-cell">
                        <span className="wb-mono">{c.id}</span>
                        <span>{c.label}</span>
                      </div>
                    </th>
                    <td>
                      <div className="m3b-detail-stack">
                        <span>{outcome?.detail ? display(outcome.detail) : c.item}</span>
                        <span className="wb-note">{`Passes when: ${c.pass}`}</span>
                      </div>
                    </td>
                    <td>
                      <span className="m3b-outcome" data-outcome={state}>
                        <span className="m3b-dot" data-outcome={state} aria-hidden="true" />
                        <span>{state ? STATUS_LABEL[state] ?? state : 'Ready'}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {result && result.count > 0 && (
          <div className="m3b-output">
            <div className="wb-toolbar">
              <div>
                <h3 className="wb-h3" id="m3-out-h">tokens.json</h3>
                <p className="wb-note">{`${result.count} tokens in W3C DTCG 2025.10 format`}</p>
              </div>
              <button type="button" className="wb-btn wb-btn--secondary" onClick={handleDownload}>
                Download tokens.json
              </button>
            </div>
            <pre className="wb-pre">
              <code
                tabIndex={0}
                role="region"
                aria-labelledby="m3-out-h"
                data-scroll-region="Converted tokens.json"
              >
                {outputJson}
              </code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
