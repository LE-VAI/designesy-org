// /api/drift — Designesy Drift Radar
//
// Detects AI-generated UI drift by fetching a URL, extracting CSS + :root
// tokens, and running 12 drift-specific checks against the four documented
// 2026 drift failure modes: token fabrication, within-session drift,
// between-session amnesia, silent breaking changes.
//
// All 12 checks are static CSS/HTML analysis — no browser needed.
//
// Contract: /contracts/drift.json (designesy.drift; the version is lib/drift-contract's)
//
// No grade without a contract (engine 2.0.0 rule, C1 stage 2):
//   designesy.org or www.designesy.org  → Strict rules, graded (unchanged, cached)
//   any other host, no contract         → the 12 checks as findings, score and
//                                         grade null, mode "no-contract"
//                                         (fresh, Cache-Control: no-store)
//   any host with a `contract` field    → contract mode: the same strict checks,
//                                         graded, contract validated as /api/score
// `scope: "universal"` is retired: until UNIVERSAL_RETIREMENT.sunset it gets the
// no-contract answer with Deprecation, Sunset and Link headers; from then on it
// is refused with 400 scope_retired (contract-mode spec sections 16 and 17).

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
  DRIFT_NO_CONTRACT_DETAIL,
  DRIFT_NO_CONTRACT_STRICT,
  driftNoContractUnreachable,
} from '../../lib/drift-copy';
import { resolveDriftContract, type DriftContractInfo } from '../../lib/drift-mode';

// ── URL utilities (shared hardened guard — see app/lib/url-guard.ts) ──────────
// Imported above. Closes IPv6 loopback/link-local/ULA, cloud metadata
// (169.254.169.254), full 172.16.0.0/12, and encoded-IP bypass paths.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// ── Scope system (mirrors score engine) ──────────────────────────────────────
//
// The drift engine has the same fairness gap as the score engine: some checks
// penalize ABSENCE of a feature (no CSS custom properties → "no token system")
// rather than DRIFT (variance within a system that exists). A site that uses
// Tailwind, Sass variables, or well-organized static CSS has zero :root custom
// properties but isn't "drifting" — it just doesn't use that particular
// token mechanism.
//
// Modes:
//   contract    — Strict rules: all 12 checks penalize absence. Used for
//                 designesy.org self-scan and for a request that sends a contract.
//   no-contract — the 12 checks as findings with no score or grade; absence-only
//                 checks SKIP on pure absence, as Standard rules did before
//                 scope universal was retired.
//
// Only d01 is a pure-absence check in the drift engine. d03 has a mild absence
// component (no color tokens → WARN on inline colors) but its WARN threshold
// is informative rather than punitive, so it stays in tier 1. All other checks
// measure genuine variance/consistency, which IS drift by definition.

export type DriftScope = 'contract' | 'universal';

// d01: "Token registry declared" — fails if <5 :root custom properties.
// Without a contract, a site with no custom properties SKIPs rather than FAILs,
// because absence of a CSS-custom-property system is an architectural choice,
// not drift. The check still fires (FAIL) if the site HAS a token system but
// it's tiny (1-4 tokens) — that's a weak system, not absence.
const TIER2_ABSENCE_PATTERNS: Array<{ id: string; absenceMatch: RegExp }> = [
  // Only match the 0-tokens case (pure absence). 1-4 tokens = weak system = real FAIL.
  { id: 'd01', absenceMatch: /^Only 0 :root custom properties/ },
];

function applyDriftScopeFilter(checks: CheckResult[], strict: boolean): CheckResult[] {
  if (strict) return checks;
  return checks.map((c) => {
    const tier2 = TIER2_ABSENCE_PATTERNS.find((t) => t.id === c.id);
    if (tier2 && (c.status === 'WARN' || c.status === 'FAIL')) {
      if (tier2.absenceMatch.test(c.detail)) {
        return {
          ...c,
          status: 'SKIP' as CheckResult['status'],
          detail: `${c.detail} (skipped: no contract; absence of CSS custom properties is an architectural choice, not drift)`,
        };
      }
    }
    return c;
  });
}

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
//
// Tokens declared in CSS custom properties can live in three scopes:
//   1. :root { ... }                    — global theme tokens
//   2. [data-theme="light"] :root { }   — theme override (still global)
//   3. .component { --x: ...; }         — component-scoped (CSS spec valid)
//   4. JS: el.style.setProperty('--x')  — runtime-injected state
//
// The original d02 check only scanned :root, which produced a high false-
// positive count on real CSS that legitimately uses local-scope custom
// properties (Krehel /better-ui pattern, magnetic-cursor effect, filter
// segmented controls, grade badges). This now scans ALL custom property
// declarations in the stylesheet so component-scoped state tokens are
// recognized as declared, not fabricated.

import {
  runDriftChecks,
  extractRootTokens,
  extractVarRefs,
  extractVarChains,
  extractStyleAttributeCss,
  extractValuesByProperty,
  uniqueValues,
  cleanCssForValueCounting,
  extractHardcodedColors,
  extractHardcodedSpacing,
  type CheckResult,
} from '../../lib/drift-checks';

// ── The twelve drift checks are IMPORTED, not defined here ───────────────────
//
// They live in app/lib/drift-checks.ts so /api/drift and /api/monitor share ONE
// implementation of d01-d12. Both routes published those same IDs, and
// hand-maintained copies had silently diverged: monitor held this file's
// PRE-FIX versions of nine checks, so the two engines disagreed about 9 of 12
// checks on the same page and monitor reported fabricated drift about real
// sites (radix-ui.com: d08 drift 7 PASS vs monitor 149 FAIL).
//
// Porting the fixes across would have recreated the same failure later. One
// implementation makes agreement structural.
//
// Everything below is transport — fetching, caching, rate limiting, scope
// filtering, response shaping. The MEASUREMENT is imported.
// ── Score computation ────────────────────────────────────────────────────────

function computeGrade(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

type DriftRun = {
  checks: CheckResult[];
  pass: number;
  warn: number;
  fail: number;
  skip: number;
  scored: number;
  total: number;
  tokensExtracted: number;
};

function runDriftOnPage(html: string, css: string, strict: boolean): DriftRun {
  const allCss = css + (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi)?.join('\n') || '');
  const tokens = extractRootTokens(allCss);

  // var() references come from TWO surfaces, and only one was being scanned.
  //
  // extractVarRefs(allCss) sees stylesheets and <style> blocks. It does NOT
  // see `style="..."` attributes — which is exactly what React's `style={{}}`
  // prop renders to. So any token referenced from a component style object was
  // invisible to d02 and d11.
  //
  // That is how `--surface-1` survived: guardrails-form.tsx set a code block's
  // background to var(--surface-1) in a style object, the token was never
  // declared anywhere, the declaration was therefore invalid, and the panel
  // rendered transparent. d02 — the check whose entire job is catching
  // fabricated tokens — reported PASS the whole time, because the reference
  // lived in an attribute rather than a rule.
  //
  // Proven before fixing: injecting two fabricated tokens
  // (--totally-fabricated-token-xyz, --another-fake-token) into a style
  // attribute left d02 at PASS with an unchanged 2,593 reference count.
  //
  // The 8 tokens a rendered guardrails panel actually writes to attributes
  // (--ease, --ink, --line, --muted, --muted-dim, --ok, --radius-md, --surface)
  // are all declared today, so this changes no current verdict — it closes the
  // door rather than reporting an existing breach.
  //
  // The same attributes also DECLARE custom properties: a React style object
  // such as { '--ds-seg': 7 } renders as style="--ds-seg:7", and the CSS reads it
  // with var(--ds-seg). attrCss is therefore passed to runDriftChecks too, so
  // d02, d11 and d12 count those properties as declared. They did not, and
  // designesy.org failed d02 and d12 on five properties set exactly this way.
  const attrCss = extractStyleAttributeCss(html);
  const varRefs = [...extractVarRefs(allCss), ...extractVarRefs(attrCss)];

  // varRefs is passed explicitly so the attribute coverage above is preserved.
  // The shared module derives it from css by default, but this route legitimately
  // sees more than css — and after the --surface-1 defect, scanning style
  // attributes is a fix that must not be quietly dropped by the extraction.
  let checks: CheckResult[] = runDriftChecks(allCss, tokens, varRefs, attrCss);

  // Apply scope filter AFTER checks run but BEFORE scoring math.
  // Converts absence-only results to SKIP when no contract is supplied; strict
  // contract mode (designesy.org self-scan, or a supplied contract) keeps all 12.
  checks = applyDriftScopeFilter(checks, strict);

  // SKIP checks are excluded from scoring (not counted in denominator).
  const scoredChecks = checks.filter((c) => c.status !== 'SKIP');
  const pass = scoredChecks.filter((c) => c.status === 'PASS').length;
  const warn = scoredChecks.filter((c) => c.status === 'WARN').length;
  const fail = scoredChecks.filter((c) => c.status === 'FAIL').length;
  const skip = checks.length - scoredChecks.length;

  return {
    checks,
    pass,
    warn,
    fail,
    skip,
    scored: scoredChecks.length,
    total: checks.length,
    tokensExtracted: Object.keys(tokens).length,
  };
}

function gradedDriftBody(url: string, run: DriftRun, contract?: DriftContractInfo) {
  const score = run.scored > 0
    ? Math.round(((run.pass + run.warn * 0.5) / run.scored) * 100)
    : 0;
  const grade = computeGrade(score);
  return {
    ok: true,
    url,
    scope: 'contract' as const,
    score,
    grade,
    pass: run.pass,
    warn: run.warn,
    fail: run.fail,
    skip: run.skip,
    total: run.total,
    tokensExtracted: run.tokensExtracted,
    checks: run.checks,
    ...(contract ? { contract } : {}),
  };
}

async function scoreDriftUncached(targetUrl: string) {
  const { html, css } = await fetchPageResilient(targetUrl);
  if (!html && !css) {
    return {
      ok: false,
      error: 'Could not fetch the target URL. Check that the URL is correct and the site is publicly accessible.',
    };
  }
  return gradedDriftBody(targetUrl, runDriftOnPage(html, css, true));
}

// Contract mode: the same strict drift checks for a request that supplied a
// contract, graded, fresh on every run and never through the cached path.
async function contractDriftRun(targetUrl: string, contract: DriftContractInfo) {
  const { html, css } = await fetchPageResilient(targetUrl);
  if (!html && !css) {
    return {
      ok: false,
      error: 'Could not fetch the target URL. Check that the URL is correct and the site is publicly accessible.',
    };
  }
  return gradedDriftBody(targetUrl, runDriftOnPage(html, css, true), contract);
}

// No-contract answer (engine 2.0.0 rule): the drift checks as findings, with
// score and grade null, the reason stated, and the site's own /DESIGN.md when
// it publishes one. Fetched fresh, never cached.
export type DriftNoContractBody = {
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
  skip: number;
  total: number;
  tokensExtracted: number;
  checks: CheckResult[];
};

async function noContractDriftRun(targetUrl: string, scopeNamed: string): Promise<DriftNoContractBody> {
  const [page, designMd] = await Promise.all([
    fetchPageResilient(targetUrl),
    discoverDesignMd(targetUrl, safeFetch),
  ]);
  const extras: Pick<DriftNoContractBody, 'hint' | 'deprecation'> = {
    ...(scopeNamed === 'contract' ? { hint: DRIFT_NO_CONTRACT_STRICT } : {}),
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
    nullReason: { code: 'no_contract' as const, detail: DRIFT_NO_CONTRACT_DETAIL },
  };
  if (!page.html && !page.css) {
    return {
      ...head,
      ...extras,
      designMd: null,
      unreachable: true as const,
      unreachableDetail: driftNoContractUnreachable(targetUrl),
      pass: 0,
      warn: 0,
      fail: 0,
      skip: 0,
      total: 0,
      tokensExtracted: 0,
      checks: [],
    };
  }
  const run = runDriftOnPage(page.html, page.css, false);
  return {
    ...head,
    ...extras,
    designMd,
    pass: run.pass,
    warn: run.warn,
    fail: run.fail,
    skip: run.skip,
    total: run.total,
    tokensExtracted: run.tokensExtracted,
    checks: run.checks,
  };
}

// ── Cached wrapper ───────────────────────────────────────────────────────────

const DRIFT_TTL = 60 * 60 * 24; // 24h

// The key part request-body-deadline keeps out every result cached before
// the URL guard stopped ending a read given a deadline early and page-fetch
// bounded a page's stylesheets to 20 s in all. Before, a page or stylesheet
// whose server was quiet for between Node's idle timeout (5 s, or as little
// as 1 s on a kept-alive connection) and its 8 s deadline was not read, and
// a page's stylesheets were read however long they took. The cached
// function is unchanged by that work, so its source, which Next.js 16.4.2
// puts in the key, does not keep such a result out.
const scoreDrift = unstable_cache(scoreDriftUncached, ['designesy-drift', 'request-body-deadline'], {
  revalidate: DRIFT_TTL,
  tags: ['drift'],
});

// ── POST handler ─────────────────────────────────────────────────────────────

export async function POST(request: Request) {
  const caller = await clientKey(request.headers);
  if (rateLimited(caller)) {
    return NextResponse.json(
      { ok: false, error: 'Rate limit exceeded. Maximum 50 drift scans per hour.' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  let body: { url?: unknown; scope?: unknown; contract?: unknown };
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

  const targetUrl = normalizeInputUrl(typeof body.url === 'string' ? body.url : '');
  if (!isValidUrl(targetUrl)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid URL. Provide a public http(s) URL.' },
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
  // one, then the strict drift checks with a score and a grade, fetched fresh.
  if (body.contract !== undefined) {
    const resolved = await resolveDriftContract(body.contract, { bodyBytes, scopeRaw, safeFetch });
    if (!resolved.ok) {
      return NextResponse.json(resolved.body, {
        status: resolved.status,
        headers: { 'Cache-Control': 'no-store', ...deprecation },
      });
    }
    const result = await contractDriftRun(targetUrl, resolved.contract);
    return NextResponse.json(result, {
      status: result.ok ? 200 : 502,
      headers: { 'Cache-Control': 'no-store', ...deprecation },
    });
  }

  // No contract, no grade: any outside host without a contract, and any request
  // that names the retired universal scope (even designesy.org), gets the drift
  // checks as findings with score and grade null. designesy.org without one of
  // those stays Strict and graded, cached as before.
  if (!isSelfHost(targetUrl) || namesUniversal) {
    const result = await noContractDriftRun(targetUrl, scopeRaw);
    return NextResponse.json(result, {
      status: 200,
      headers: { 'Cache-Control': 'no-store', ...deprecation },
    });
  }

  const result = await scoreDrift(targetUrl);

  return NextResponse.json(result, {
    status: result.ok ? 200 : 502,
    headers: { 'Cache-Control': 'no-store' },
  });
}
