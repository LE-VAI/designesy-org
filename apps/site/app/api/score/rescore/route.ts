import { NextResponse } from 'next/server';
import {
  scoreUrl,
  scoreArithmetic,
  computeGrade,
  autoDetectScope,
  normalizeInputUrl,
  isValidUrl,
  fetchPageResilient,
  findConfusables,
  extractRootTokens,
  inferTokensFromCss,
  sanitizeCheckDetails,
  checkFocusVisible,
  checkReducedMotion,
  checkSemanticHtmlFoundation,
  checkPoiseKeyboardPath,
  checkTransitionAll,
  checkWillChange,
  checkHeadingHierarchy,
  checkInputFontFloor,
  checkAiDisclosure,
  checkForcedColors,
  checkSecurityConfusables,
  checkButtonTextVerb,
  checkNoTrailingPeriod,
  checkLinkTextDescriptive,
  checkStatusTextContrast,
  checkPausedEntrances,
  REMEDIATION,
  type CheckResult,
  type ScoreScope,
} from '../route';
import { auditVerdicts, mergeVerdicts, tally } from './merge';
import { safeFetch } from '../../../lib/url-guard';
import { clientKey } from '../../../lib/rate-limit';
import { handleOwnContract } from '../../../lib/own-contract/api';
import {
  NO_CONTRACT_COPY,
  UNIVERSAL_RETIREMENT,
  isSelfHost,
  noContractRun,
  universalDeprecationHeaders,
  universalRetired,
} from '../../../lib/own-contract/no-contract';

// POST /api/score/rescore: a run scored again with the browser audit's
// verdicts. The score form used to do this in the browser with its own copy of
// the arithmetic, which left out the anti-slop deduction and the originality
// lift and weighted three categories wrong: an audit that changed nothing moved
// stripe.com from D 67.9 to C 70 and pentagram.com from F 56.6 to C 72.1. Here
// the run is the engine's own (the cached /api/score result for the same URL
// and scope), only the audit's three checks can change, and the score comes
// from scoreArithmetic, the function both engine copies share.
//
// Engine 2.0.0 rule (C1 follow-up cleanups): the endpoint follows the same
// no-grade-without-a-contract rule as /api/score.
//   designesy.org or www.designesy.org, no contract  -> Strict rules, graded (unchanged)
//   a `contract` field                               -> contract mode: the own-contract
//                                                       engine with the audit's verdicts
//                                                       merged into its baseline layer
//   any other host without a contract, or a request  -> the no-contract shape: the 18
//   that names the retired universal scope             baseline checks as findings, score
//                                                       and grade null, mode/scope
//                                                       "no-contract", nullReason no_contract
// The score form never calls this endpoint on the no-contract path (it merges
// the audit's findings in place); a direct caller cannot get a grade for an
// outside host without a contract.
//
// Rate limited with /api/score by the edge middleware (the /api/score prefix).
// scripts/check-audit-rescore.mjs and scripts/check-c1-cleanup.mjs hold the line.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** The baseline layer's 18 checks on one page, as /api/score's POST runs them. */
function baselineLegacyChecks({ html, css }: { html: string; css: string }): CheckResult[] {
  const rawTokens = extractRootTokens(css);
  const tokens = inferTokensFromCss(css, rawTokens);
  return sanitizeCheckDetails([
    { id: 'v02', item: 'Routes render without horizontal overflow at 375px, 720px, 860px, 1080px+', category: 'responsive', status: 'MANUAL', detail: 'requires browser viewport trace: run the full audit to resolve' },
    checkFocusVisible(css),
    checkReducedMotion(css),
    checkSemanticHtmlFoundation(html),
    checkPoiseKeyboardPath(css, html),
    checkTransitionAll(css),
    checkWillChange(css),
    { id: 'v21', item: 'Core Web Vitals plausible: LCP < 2.5s, INP < 200ms, CLS < 0.1', category: 'performance', status: 'MANUAL', detail: 'requires CDP trace: run the full audit to resolve' },
    checkHeadingHierarchy(html),
    checkInputFontFloor(css, html, rawTokens),
    checkAiDisclosure(html),
    checkForcedColors(css),
    checkSecurityConfusables(css, tokens),
    checkButtonTextVerb(html),
    checkNoTrailingPeriod(html),
    checkLinkTextDescriptive(html),
    checkStatusTextContrast(css),
    checkPausedEntrances(css),
  ]);
}

export async function POST(request: Request) {
  let body: { url?: unknown; scope?: unknown; checks?: unknown; contract?: unknown };
  let bodyBytes = 0;
  let parsedBody: unknown;
  try {
    const text = await request.text();
    bodyBytes = Buffer.byteLength(text, 'utf8');
    parsedBody = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }
  body = (parsedBody && typeof parsedBody === 'object' ? parsedBody : {}) as typeof body;

  const url = normalizeInputUrl(typeof body.url === 'string' ? body.url : '');
  if (!url || !isValidUrl(url)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid URL. Enter a valid domain like designesy.org or nike.com.' },
      { status: 400 },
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

  const verdicts = auditVerdicts(body.checks);
  if (verdicts.length === 0) {
    return NextResponse.json({ ok: false, error: 'The request carried no browser-audit results to score.' }, { status: 400 });
  }

  // ── Contract mode: the own-contract engine, with the audit's verdicts ─────────
  // merged into its baseline layer (v02 and v21 are baseline checks; v04 is
  // not part of the baseline layer). handleOwnContract validates the contract
  // as /api/score does and builds the own-contract body and receipt.
  if (body.contract !== undefined) {
    const caller = await clientKey(request.headers);
    try {
      const r = await handleOwnContract(
        { body: body as Record<string, unknown>, bodyBytes, url, caller },
        {
          fetchPage: fetchPageResilient,
          legacyChecks: (page) => mergeVerdicts(baselineLegacyChecks(page), verdicts),
          safeFetch,
          findConfusables,
        },
      );
      return NextResponse.json(r.body, { status: r.status, headers: { ...r.headers, ...deprecation } });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      return NextResponse.json(
        { ok: false, error: `Could not reach ${url}: ${msg}` },
        { status: 502, headers: { 'Cache-Control': 'no-store' } },
      );
    }
  }

  // ── No contract, no grade: an outside host without a contract, or a request ──
  // that named the retired universal scope (even designesy.org), gets the 18
  // baseline checks as findings, with score and grade null and reason
  // no_contract. The audit's verdicts are merged into the findings before the
  // counts and receipt are built.
  if (!isSelfHost(url) || namesUniversal) {
    const headers = { 'Cache-Control': 'no-store', ...deprecation };
    try {
      const answer = await noContractRun(
        { url, scopeNamed: scopeRaw },
        {
          fetchPage: fetchPageResilient,
          legacyChecks: (page) =>
            mergeVerdicts(baselineLegacyChecks(page), verdicts).map((c) => ({ ...c, remediation: REMEDIATION[c.id] })),
          safeFetch,
        },
      );
      return NextResponse.json(answer, { status: 200, headers });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      return NextResponse.json(
        { ok: false, error: `Could not reach ${url}: ${msg}` },
        { status: 502, headers },
      );
    }
  }

  // ── designesy.org, held to Designesy's own contract (Strict rules) ────────────
  const scope: ScoreScope = scopeRaw === 'contract' || scopeRaw === 'universal' ? (scopeRaw as ScoreScope) : autoDetectScope(url);

  try {
    const run = await scoreUrl(url, scope);
    if (run.score === null || run.total === 0) {
      return NextResponse.json(
        { ok: false, error: 'This site could not be read, so there is no score to update.' },
        { status: 409 },
      );
    }

    const merged = mergeVerdicts(run.checks, verdicts);
    const { score, categoryWeights, categoryCounts, categoryScores, a11yFloorApplied, hardFailCeilingApplied, hardFailCeilingReason } =
      scoreArithmetic(merged, run.slop.total, run.originality.points);
    // Per-check weight as the engine attaches it: the category's weight split
    // across its scored checks, 0 for a check that is not scored.
    const checks = merged.map((c) => {
      const scored = c.status !== 'SKIP' && c.status !== 'MANUAL';
      const weight = scored ? (categoryWeights[c.category] || 5) / (categoryCounts[c.category] || 1) : 0;
      return { ...c, weight: Math.round(weight * 1000) / 1000 };
    });

    return NextResponse.json(
      {
        ok: true,
        url,
        scope: run.scope,
        score,
        grade: computeGrade(score),
        ...tally(checks),
        a11yFloorApplied,
        hardFailCeilingApplied,
        hardFailCeilingReason,
        categoryScores,
        checks,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: `The score for ${url} could not be updated with the browser audit. Try again.` },
      { status: 502 },
    );
  }
}
