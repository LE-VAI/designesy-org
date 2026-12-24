// /api/compare — Designesy Token Diff Engine
//
// Fetches two URLs, extracts their :root token systems, and produces
// a structured diff: tokens added, removed, renamed (heuristic),
// value-changed, scale-stop-changed, contrast-drift, structure-delta,
// and score-delta (runs /score on both).
//
// Contract: /contracts/compare.json (designesy.compare; the version is lib/compare-contract's)
//
// No grade without a contract (engine 2.0.0 rule, C1 stage 2):
//   designesy.org on both sides, no contract → Strict rules, graded (unchanged, cached)
//   any other pair, no contract               → the 8 compare checks as findings on
//                                               the diff, score and grade null,
//                                               mode "no-contract" (fresh, no-store)
//   any pair with a `contract` field          → contract mode: graded, fresh, contract
//                                               validated as /api/score, score delta on
//                                               both URLs against the same contract
// `scope: "universal"` is retired: until UNIVERSAL_RETIREMENT.sunset it gets the
// no-contract answer with Deprecation, Sunset and Link headers; from then on it
// is refused with 400 scope_retired (contract-mode spec sections 16 and 20).

import { NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { normalizeInputUrl, isValidUrl, safeFetch } from '../../lib/url-guard';
import { fetchPageResilient } from '../../lib/page-fetch';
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
  COMPARE_NO_CONTRACT_DETAIL,
  COMPARE_NO_CONTRACT_STRICT,
} from '../../lib/compare-copy';
import { resolveCompareContract, type CompareContractInfo } from '../../lib/compare-mode';

// ── URL utilities (inlined — do not import from a route file) ─────────────────

// ── URL utilities (shared hardened guard — see app/lib/url-guard.ts) ──────────
// Imported above. Closes IPv6 loopback/link-local/ULA, cloud metadata
// (169.254.169.254), full 172.16.0.0/12, and encoded-IP bypass paths.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// ── Rate limiting ─────────────────────────────────────────────────────────────

const RATE_LIMIT = 30;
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
    // extractor has always carried this bound and documents the reason. A diff
    // engine that misreads one side's values reports a difference that is not
    // there, which is the worst failure available to a comparison tool.
    const re = new RegExp(`${prop}\\s*:\\s*([^;{}]+?)(?:[;{}]|$)`, 'gi');
    let m;
    while ((m = re.exec(css)) !== null) {
      values.push(m[1].trim());
    }
  }
  return values;
}

function uniqueValues(values: string[]): string[] {
  return [...new Set(values.map((v) => v.toLowerCase().replace(/\s+/g, ' ').trim()))];
}

// ── Color parsing for contrast drift ─────────────────────────────────────────

function parseColorToRgb(value: string): [number, number, number] | null {
  const hexMatch = value.match(/^#([0-9a-fA-F]{3,8})$/);
  if (hexMatch) {
    let hex = hexMatch[1];
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return [r, g, b];
    }
  }
  const rgbMatch = value.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgbMatch) {
    return [parseInt(rgbMatch[1]), parseInt(rgbMatch[2]), parseInt(rgbMatch[3])];
  }
  return null;
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(rgb1: [number, number, number], rgb2: [number, number, number]): number {
  const l1 = relativeLuminance(...rgb1);
  const l2 = relativeLuminance(...rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// ── Levenshtein distance for rename detection ────────────────────────────────

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1,
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

// ── Types ─────────────────────────────────────────────────────────────────────

type CheckResult = {
  id: string;
  item: string;
  status: 'PASS' | 'FAIL' | 'WARN' | 'SKIP';
  detail: string;
};

type TokenDiffEntry = {
  token: string;
  valueA?: string;
  valueB?: string;
};

type RenameCandidate = {
  from: string;
  to: string;
  distance: number;
  valueA: string;
  valueB: string;
};

type ContrastDriftEntry = {
  token: string;
  valueA: string;
  valueB: string;
  contrastA: number;
  contrastB: number;
  drift: number;
};

type CompareResponse = {
  ok: boolean;
  urlA?: string;
  urlB?: string;
  mode?: 'no-contract';
  scope?: 'contract' | 'no-contract';
  score?: number | null;
  grade?: string | null;
  nullReason?: { code: 'no_contract'; detail: string };
  hint?: string;
  deprecation?: { field: 'scope'; value: 'universal'; since: string; sunset: string; detail: string };
  designMd?: Awaited<ReturnType<typeof discoverDesignMd>> | null;
  designMdB?: Awaited<ReturnType<typeof discoverDesignMd>> | null;
  contract?: CompareContractInfo;
  pass?: number;
  warn?: number;
  fail?: number;
  skip?: number;
  total?: number;
  tokensA?: number;
  tokensB?: number;
  added?: TokenDiffEntry[];
  removed?: TokenDiffEntry[];
  renamed?: RenameCandidate[];
  valueChanged?: TokenDiffEntry[];
  scaleDiff?: {
    spacing: { a: number; b: number; delta: number };
    radius: { a: number; b: number; delta: number };
    colors: { a: number; b: number; delta: number };
  };
  structureDelta?: {
    countA: number;
    countB: number;
    countDelta: number;
    categoriesA: Record<string, number>;
    categoriesB: Record<string, number>;
  };
  contrastDrift?: ContrastDriftEntry[];
  scoreDelta?: {
    scoreA: number;
    scoreB: number;
    delta: number;
    gradeA: string;
    gradeB: string;
  } | null;
  checks?: CheckResult[];
  error?: string;
};

// ── Diff computation ─────────────────────────────────────────────────────────

/** Two decimal places: how this engine reports every number it computes. */
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function computeGrade(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function categorizeToken(name: string): string {
  if (/color|ink|muted|paper|surface|signal|line|shadow|bg|fg|border/i.test(name)) return 'color';
  if (/space|padding|margin|gap|grid/i.test(name)) return 'spacing';
  if (/radius|corner|round/i.test(name)) return 'radius';
  if (/font|type|text|size|weight|line/i.test(name)) return 'typography';
  if (/duration|transition|ease|motion|anim/i.test(name)) return 'motion';
  if (/z-index|zindex|stack/i.test(name)) return 'stacking';
  if (/shadow|elevation/i.test(name)) return 'elevation';
  return 'other';
}

function isColorValue(value: string): boolean {
  return /#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\(/i.test(value);
}

type CompareKind = 'strict' | 'no-contract' | 'contract';

async function runCompare(
  urlA: string,
  urlB: string,
  opts: { kind: CompareKind; contract?: CompareContractInfo; rawContract?: unknown },
): Promise<CompareResponse> {
  // Fetch both URLs in parallel
  const [resultA, resultB] = await Promise.all([
    fetchPageResilient(urlA),
    fetchPageResilient(urlB),
  ]);

  // Check c01: both URLs fetched
  if (!resultA.html && !resultA.css && !resultB.html && !resultB.css) {
    return { ok: false, error: 'Could not fetch either URL. Check that both URLs are correct and publicly accessible.' };
  }
  if (!resultA.html && !resultA.css) {
    return { ok: false, urlA, urlB, error: `Could not fetch URL A (${urlA}). Check that the URL is correct and publicly accessible.` };
  }
  if (!resultB.html && !resultB.css) {
    return { ok: false, urlA, urlB, error: `Could not fetch URL B (${urlB}). Check that the URL is correct and publicly accessible.` };
  }

  // Extract CSS + tokens from both
  const cssA = resultA.css + (resultA.html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi)?.join('\n') || '');
  const cssB = resultB.css + (resultB.html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi)?.join('\n') || '');
  const tokensA = extractRootTokens(cssA);
  const tokensB = extractRootTokens(cssB);

  const countA = Object.keys(tokensA).length;
  const countB = Object.keys(tokensB).length;

  const checks: CheckResult[] = [];

  // c01: Both URLs fetched
  checks.push({
    id: 'c01',
    item: 'Both URLs fetched',
    status: 'PASS',
    detail: `Both URLs fetched successfully with CSS content (A: ${cssA.length} chars, B: ${cssB.length} chars)`,
  });

  // c02: Token extraction
  if (countA === 0 && countB === 0) {
    checks.push({ id: 'c02', item: 'Token extraction', status: 'FAIL', detail: 'No :root custom properties found in either URL: nothing to compare' });
  } else if (countA === 0 || countB === 0) {
    checks.push({ id: 'c02', item: 'Token extraction', status: 'FAIL', detail: `No :root tokens in ${countA === 0 ? 'A' : 'B'} (A: ${countA}, B: ${countB}): one site has no token system` });
  } else if (Math.abs(countA - countB) > Math.max(countA, countB) * 0.5) {
    checks.push({ id: 'c02', item: 'Token extraction', status: 'WARN', detail: `Significant token count disparity (A: ${countA}, B: ${countB}): may indicate an incomplete token system` });
  } else {
    checks.push({ id: 'c02', item: 'Token extraction', status: 'PASS', detail: `Tokens extracted from both URLs (A: ${countA}, B: ${countB})` });
  }

  // Compute set diff
  const keysA = new Set(Object.keys(tokensA));
  const keysB = new Set(Object.keys(tokensB));

  // c03: Token-set diff
  const added: TokenDiffEntry[] = []; // In A but not B
  const removed: TokenDiffEntry[] = []; // In B but not A
  const valueChanged: TokenDiffEntry[] = []; // Same name, different value

  for (const key of keysA) {
    if (!keysB.has(key)) {
      added.push({ token: key, valueA: tokensA[key] });
    } else if (tokensA[key] !== tokensB[key]) {
      valueChanged.push({ token: key, valueA: tokensA[key], valueB: tokensB[key] });
    }
  }
  for (const key of keysB) {
    if (!keysA.has(key)) {
      removed.push({ token: key, valueB: tokensB[key] });
    }
  }

  if (countA === 0 && countB === 0) {
    checks.push({ id: 'c03', item: 'Token-set diff computed', status: 'FAIL', detail: 'Cannot compute diff: token maps are empty' });
  } else {
    checks.push({
      id: 'c03',
      item: 'Token-set diff computed',
      status: 'PASS',
      detail: `Diff computed: ${added.length} added, ${removed.length} removed, ${valueChanged.length} value-changed`,
    });
  }

  // c04: Rename detection (heuristic)
  const renamed: RenameCandidate[] = [];
  if (countA > 0 && countB > 0) {
    const addedNames = added.map((a) => a.token);
    const removedNames = removed.map((r) => r.token);
    const usedAdded = new Set<string>();
    const usedRemoved = new Set<string>();
    for (const addName of addedNames) {
      if (usedAdded.has(addName)) continue;
      for (const remName of removedNames) {
        if (usedRemoved.has(remName)) continue;
        const dist = levenshtein(addName.replace(/^--/, ''), remName.replace(/^--/, ''));
        if (dist > 0 && dist <= 2) {
          renamed.push({
            from: remName,
            to: addName,
            distance: dist,
            valueA: tokensA[addName] || '',
            valueB: tokensB[remName] || '',
          });
          usedAdded.add(addName);
          usedRemoved.add(remName);
          break;
        }
      }
    }
    checks.push({
      id: 'c04',
      item: 'Rename detection',
      status: 'PASS',
      detail: renamed.length > 0
        ? `${renamed.length} rename candidate${renamed.length === 1 ? '' : 's'} detected (Levenshtein ≤ 2)`
        : 'No rename candidates detected (no similar names with different values)',
    });
  } else {
    checks.push({ id: 'c04', item: 'Rename detection', status: 'FAIL', detail: 'Cannot detect renames: token parsing incomplete' });
  }

  // c05: Scale diff
  const spacingA = uniqueValues(extractValuesByProperty(cssA, ['padding', 'margin']));
  const spacingB = uniqueValues(extractValuesByProperty(cssB, ['padding', 'margin']));
  const radiusA = uniqueValues(extractValuesByProperty(cssA, ['border-radius']));
  const radiusB = uniqueValues(extractValuesByProperty(cssB, ['border-radius']));
  const colorTokensA = Object.values(tokensA).filter(isColorValue);
  const colorTokensB = Object.values(tokensB).filter(isColorValue);

  const scaleDiff = {
    spacing: { a: spacingA.length, b: spacingB.length, delta: spacingA.length - spacingB.length },
    radius: { a: radiusA.length, b: radiusB.length, delta: radiusA.length - radiusB.length },
    colors: { a: colorTokensA.length, b: colorTokensB.length, delta: colorTokensA.length - colorTokensB.length },
  };

  if (countA === 0 && countB === 0) {
    checks.push({ id: 'c05', item: 'Scale diff', status: 'FAIL', detail: 'Insufficient value data for scale diff' });
  } else {
    checks.push({
      id: 'c05',
      item: 'Scale diff',
      status: 'PASS',
      detail: `Scale diff: spacing ${scaleDiff.spacing.a}→${scaleDiff.spacing.b} (${scaleDiff.spacing.delta > 0 ? '+' : ''}${scaleDiff.spacing.delta}), radius ${scaleDiff.radius.a}→${scaleDiff.radius.b}, colors ${scaleDiff.colors.a}→${scaleDiff.colors.b}`,
    });
  }

  // c06: Structure delta
  const categoriesA: Record<string, number> = {};
  const categoriesB: Record<string, number> = {};
  for (const key of Object.keys(tokensA)) {
    const cat = categorizeToken(key);
    categoriesA[cat] = (categoriesA[cat] || 0) + 1;
  }
  for (const key of Object.keys(tokensB)) {
    const cat = categorizeToken(key);
    categoriesB[cat] = (categoriesB[cat] || 0) + 1;
  }

  const structureDelta = {
    countA,
    countB,
    countDelta: countA - countB,
    categoriesA,
    categoriesB,
  };

  if (countA === 0 && countB === 0) {
    checks.push({ id: 'c06', item: 'Structure delta', status: 'FAIL', detail: 'Token parsing incomplete' });
  } else {
    checks.push({
      id: 'c06',
      item: 'Structure delta',
      status: 'PASS',
      detail: `Structure: ${countA}→${countB} tokens (${countA - countB > 0 ? '+' : ''}${countA - countB} delta), categories: ${Object.keys(categoriesA).length}→${Object.keys(categoriesB).length}`,
    });
  }

  // c07: Contrast drift
  const contrastDrift: ContrastDriftEntry[] = [];
  const sharedColorTokens = valueChanged.filter((v) => isColorValue(v.valueA || '') && isColorValue(v.valueB || ''));
  // Reference background: white (#ffffff) for light-mode sites, #010102 for dark
  const refBg: [number, number, number] = [1, 1, 2]; // designesy dark paper

  for (const entry of sharedColorTokens) {
    const rgbA = parseColorToRgb(entry.valueA || '');
    const rgbB = parseColorToRgb(entry.valueB || '');
    if (rgbA && rgbB) {
      const cA = contrastRatio(rgbA, refBg);
      const cB = contrastRatio(rgbB, refBg);
      contrastDrift.push({
        token: entry.token,
        valueA: entry.valueA || '',
        valueB: entry.valueB || '',
        contrastA: round2(cA),
        contrastB: round2(cB),
        drift: round2(cB - cA),
      });
    }
  }

  if (sharedColorTokens.length === 0) {
    checks.push({ id: 'c07', item: 'Contrast drift', status: 'WARN', detail: 'No shared color tokens with different values: contrast drift not computable' });
  } else {
    checks.push({
      id: 'c07',
      item: 'Contrast drift',
      status: 'PASS',
      detail: `Contrast drift computed for ${contrastDrift.length} shared color token${contrastDrift.length === 1 ? '' : 's'}`,
    });
  }

  // c08: Score delta — run /score on both URLs. Without a contract the score
  // delta is not run (a no-contract /api/score has no number to diff), so the
  // check SKIPs as a finding. In contract mode both URLs are scored against
  // the same supplied contract.
  let scoreDelta: CompareResponse['scoreDelta'] = null;
  if (opts.kind === 'no-contract') {
    checks.push({ id: 'c08', item: 'Score delta', status: 'SKIP', detail: 'skipped: no contract: score delta runs in contract mode' });
  } else {
    try {
      const scoreBody = (url: string) =>
        opts.kind === 'contract' && opts.rawContract !== undefined
          ? JSON.stringify({ url, contract: opts.rawContract })
          : JSON.stringify({ url });
      const [scoreAResp, scoreBResp] = await Promise.all([
        fetch(new URL('/api/score', 'https://www.designesy.org'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: scoreBody(urlA),
        }),
        fetch(new URL('/api/score', 'https://www.designesy.org'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: scoreBody(urlB),
        }),
      ]);
      const scoreA = await scoreAResp.json();
      const scoreB = await scoreBResp.json();
      if (scoreA.ok && scoreB.ok && typeof scoreA.score === 'number' && typeof scoreB.score === 'number') {
        // Rounded like every other computed number here (round2): a raw float
        // difference printed as 15.400000000000006 for scores of 100 and 84.6.
        const a = round2(scoreA.score);
        const b = round2(scoreB.score);
        const delta = round2(a - b);
        scoreDelta = {
          scoreA: a,
          scoreB: b,
          delta,
          gradeA: scoreA.grade,
          gradeB: scoreB.grade,
        };
        const summary = `A: ${scoreA.grade}/${a}, B: ${scoreB.grade}/${b}, Δ${delta > 0 ? '+' : ''}${delta}`;
        if (a < 50 || b < 50) {
          checks.push({ id: 'c08', item: 'Score delta', status: 'WARN', detail: `Score delta computed (${summary}): one or both scores are low` });
        } else {
          checks.push({ id: 'c08', item: 'Score delta', status: 'PASS', detail: `Score delta computed (${summary})` });
        }
      } else {
        checks.push({ id: 'c08', item: 'Score delta', status: 'FAIL', detail: 'Could not run /score on one or both URLs' });
      }
    } catch {
      checks.push({ id: 'c08', item: 'Score delta', status: 'FAIL', detail: 'Score API error: could not compute score delta' });
    }
  }

  // Compute compare score (diff completeness, not design quality)
  const pass = checks.filter((c) => c.status === 'PASS').length;
  const warn = checks.filter((c) => c.status === 'WARN').length;
  const fail = checks.filter((c) => c.status === 'FAIL').length;
  const skip = checks.filter((c) => c.status === 'SKIP').length;
  const points = pass + warn * 0.5;
  const score = Math.round((points / checks.length) * 100);

  const diff = {
    ok: true,
    urlA,
    urlB,
    tokensA: countA,
    tokensB: countB,
    added,
    removed,
    renamed,
    valueChanged,
    scaleDiff,
    structureDelta,
    contrastDrift,
    scoreDelta,
    checks,
  };

  // designesy.org on both sides without a contract: Strict rules, graded,
  // response shape unchanged.
  if (opts.kind === 'strict') {
    return {
      ...diff,
      score,
      grade: computeGrade(score),
      pass,
      warn,
      fail,
      total: checks.length,
    };
  }

  if (opts.kind === 'contract') {
    return {
      ...diff,
      scope: 'contract',
      score,
      grade: computeGrade(score),
      pass,
      warn,
      fail,
      skip,
      total: checks.length,
      contract: opts.contract,
    };
  }

  // No contract, no grade: the 8 checks as findings on the diff, no score, no
  // letter, no score delta.
  return {
    ...diff,
    mode: 'no-contract',
    scope: 'no-contract',
    score: null,
    grade: null,
    pass,
    warn,
    fail,
    skip,
    total: checks.length,
  };
}

/** designesy.org on both sides without a contract: Strict rules, graded, cached as before. */
async function scoreCompareUncached(urlA: string, urlB: string): Promise<CompareResponse> {
  return runCompare(urlA, urlB, { kind: 'strict' });
}

/** Contract mode: graded, fresh, contract metadata reported, score delta scored against the contract. */
async function contractCompareRun(
  urlA: string,
  urlB: string,
  contract: CompareContractInfo,
  rawContract: unknown,
): Promise<CompareResponse> {
  return runCompare(urlA, urlB, { kind: 'contract', contract, rawContract });
}

export type CompareNoContractBody = CompareResponse & {
  ok: true;
  mode: 'no-contract';
  scope: 'no-contract';
  urlA: string;
  urlB: string;
  score: null;
  grade: null;
  nullReason: { code: 'no_contract'; detail: string };
  designMd: Awaited<ReturnType<typeof discoverDesignMd>> | null;
  designMdB: Awaited<ReturnType<typeof discoverDesignMd>> | null;
};

/** No-contract answer: the diff findings with score and grade null, fresh, never cached. */
async function noContractCompareRun(urlA: string, urlB: string, scopeNamed: string): Promise<CompareResponse> {
  const [result, designMd, designMdB] = await Promise.all([
    runCompare(urlA, urlB, { kind: 'no-contract' }),
    discoverDesignMd(urlA, safeFetch),
    discoverDesignMd(urlB, safeFetch),
  ]);
  if (!result.ok) return result;
  const extras: Pick<CompareNoContractBody, 'hint' | 'deprecation'> = {
    ...(scopeNamed === 'contract' ? { hint: COMPARE_NO_CONTRACT_STRICT } : {}),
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
  return {
    ...result,
    ok: true,
    mode: 'no-contract',
    scope: 'no-contract',
    urlA,
    urlB,
    score: null,
    grade: null,
    nullReason: { code: 'no_contract', detail: COMPARE_NO_CONTRACT_DETAIL },
    ...extras,
    designMd,
    designMdB,
  } as CompareNoContractBody;
}

// ── Cached wrapper ───────────────────────────────────────────────────────────

const COMPARE_TTL = 60 * 60 * 24; // 24h

// The key part request-body-deadline keeps out every result cached before
// the URL guard stopped ending a read given a deadline early and page-fetch
// bounded a page's stylesheets to 20 s in all. Before, a page or stylesheet
// whose server was quiet for between Node's idle timeout (5 s, or as little
// as 1 s on a kept-alive connection) and its 8 s deadline was not read, and
// a page's stylesheets were read however long they took. The cached
// function is unchanged by that work, so its source, which Next.js 16.4.2
// puts in the key, does not keep such a result out.
const scoreCompare = unstable_cache(scoreCompareUncached, ['designesy-compare', 'request-body-deadline'], {
  revalidate: COMPARE_TTL,
  tags: ['compare'],
});

// ── POST handler ─────────────────────────────────────────────────────────────

export async function POST(request: Request) {
  const caller = await clientKey(request.headers);
  if (rateLimited(caller)) {
    return NextResponse.json(
      { ok: false, error: 'Rate limit exceeded. Maximum 30 compare scans per hour.' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  let body: { urlA?: unknown; urlB?: unknown; scope?: unknown; contract?: unknown };
  let bodyBytes = 0;
  try {
    const text = await request.text();
    bodyBytes = Buffer.byteLength(text, 'utf8');
    body = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON body.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const targetA = normalizeInputUrl(typeof body.urlA === 'string' ? body.urlA : '');
  const targetB = normalizeInputUrl(typeof body.urlB === 'string' ? body.urlB : '');

  if (!isValidUrl(targetA) || !isValidUrl(targetB)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid URL. Provide two public http(s) URLs.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  if (targetA === targetB) {
    return NextResponse.json(
      { ok: false, error: 'Both URLs are identical: comparison requires two different URLs.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const scopeRaw = typeof body.scope === 'string' ? body.scope.toLowerCase() : '';
  const namesUniversal = scopeRaw === 'universal';
  const deprecation: Record<string, string> = namesUniversal ? universalDeprecationHeaders() : {};

  if (namesUniversal && universalRetired(new Date())) {
    return NextResponse.json(
      { ok: false, error: NO_CONTRACT_COPY.retired, code: 'scope_retired' },
      { status: 400, headers: { 'Cache-Control': 'no-store', ...deprecation } },
    );
  }

  // A contract supplied runs contract mode: validated as /api/score validates
  // one, then the diff graded, with the score delta on both URLs scored
  // against the same contract, fetched fresh.
  if (body.contract !== undefined) {
    const resolved = await resolveCompareContract(body.contract, { bodyBytes, scopeRaw, safeFetch });
    if (!resolved.ok) {
      return NextResponse.json(resolved.body, {
        status: resolved.status,
        headers: { 'Cache-Control': 'no-store', ...deprecation },
      });
    }
    const result = await contractCompareRun(targetA, targetB, resolved.contract, resolved.raw);
    return NextResponse.json(result, {
      status: result.ok ? 200 : 502,
      headers: { 'Cache-Control': 'no-store', ...deprecation },
    });
  }

  // No contract, no grade: any pair with an outside host without a contract,
  // and any request that names the retired universal scope (even designesy.org
  // on both sides), gets the diff findings with score and grade null.
  // designesy.org on both sides without one stays Strict and graded, cached.
  if (!isSelfHost(targetA) || !isSelfHost(targetB) || namesUniversal) {
    const result = await noContractCompareRun(targetA, targetB, scopeRaw);
    return NextResponse.json(result, {
      status: result.ok ? 200 : 502,
      headers: { 'Cache-Control': 'no-store', ...deprecation },
    });
  }

  const result = await scoreCompare(targetA, targetB);

  return NextResponse.json(result, {
    status: result.ok ? 200 : 502,
    headers: { 'Cache-Control': 'no-store' },
  });
}