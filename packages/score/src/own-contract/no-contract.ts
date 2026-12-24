// POST /api/score without a contract (engine 2.0.0).
//
// Designesy grades a site against a design contract only: the team's own,
// sent as `contract` (own-contract mode, api.ts), or Designesy's, which
// designesy.org itself is held to (Strict rules). Any other site that sends
// no contract gets the baseline layer's 18 checks (baseline.ts) as findings,
// with no score and no grade, and the site's own /DESIGN.md when it
// publishes one, so a client can offer to score the page against it.
//
// The route hands over what only it holds (its page fetch, the legacy check
// functions, the URL guard), as it does for handleOwnContract, so route.ts
// gains no top-level unit (packages/score/scripts/source-drift.mjs compares
// the two engine copies). Nothing here is cached, stored or logged: every
// answer fetches the page fresh, as a contract run does.
//
// `scope: "universal"` is retired. From UNIVERSAL_RETIREMENT.since a request
// that names it gets this answer with Deprecation, Sunset and Link headers
// (RFC 9745, RFC 8594); from UNIVERSAL_RETIREMENT.sunset it is refused with
// 400 scope_retired. contract-mode spec §16 states the rules.

import { CONTRACT_VERSION } from './meta.js';
import { ENGINE_VERSION } from './meta.js';
import { buildReceipt, type Receipt } from './receipt.js';
import { BASELINE_IDS, baselineChecks, type BaselineInput } from './baseline.js';
import { detectFormat } from './detect.js';
import { fetchContract, type Fetcher } from './fetch-contract.js';
import { MAX_CONTRACT_BYTES } from './limits.js';
import { NULL_DETAIL, hasNoCss, isEmptyShell } from './nulls.js';

/** The hosts held to Designesy's own contract (Strict rules) without sending one. */
export const SELF_HOSTS: ReadonlySet<string> = new Set(['designesy.org', 'www.designesy.org']);

export function isSelfHost(url: string): boolean {
  try {
    return SELF_HOSTS.has(new URL(url).hostname.toLowerCase());
  } catch {
    return false;
  }
}

/** `scope: "universal"`: deprecated from `since`, refused from `sunset`, 30 days later. */
export const UNIVERSAL_RETIREMENT = {
  since: '2026-12-23',
  sunset: '2027-01-22',
  /** The rules, for the Link header (rel="deprecation"): contract-mode spec §16. */
  docs: 'https://github.com/LE-VAI/designesy-org/blob/main/docs/contract-mode-spec.md#16-requests-without-a-contract',
} as const;

const dayStart = (day: string) => Date.parse(`${day}T00:00:00Z`);

/** Past the sunset: a request that names `scope: "universal"` is refused. */
export function universalRetired(now: Date): boolean {
  return now.getTime() >= dayStart(UNIVERSAL_RETIREMENT.sunset);
}

/** The headers for a request that names the retired scope: RFC 9745 Deprecation and its link, RFC 8594 Sunset. */
export function universalDeprecationHeaders(): Record<string, string> {
  return {
    Deprecation: `@${Math.floor(dayStart(UNIVERSAL_RETIREMENT.since) / 1000)}`,
    Sunset: new Date(dayStart(UNIVERSAL_RETIREMENT.sunset)).toUTCString(),
    Link: `<${UNIVERSAL_RETIREMENT.docs}>; rel="deprecation"; type="text/html"`,
  };
}

/** Every sentence this answer can carry, in one place for the tests and the spec. */
export const NO_CONTRACT_COPY = {
  detail: `Designesy grades a site against a design contract, and this request sent none, so the ${BASELINE_IDS.length} baseline checks come back as findings, with no score and no grade. Send the site's DESIGN.md or DTCG tokens as \`contract\` to score the page against them.`,
  unreachable: (url: string, why: string) =>
    `Could not read ${url}: ${why}. No findings are reported, because a page the engine cannot fetch cannot be checked.`,
  found: (url: string) => `This site publishes a DESIGN.md at ${url}: send that address as \`contract.url\` to score the page against it.`,
  tooLarge: (url: string) => `This site publishes a DESIGN.md at ${url}, larger than the ${MAX_CONTRACT_BYTES / 1024} KB a contract may be, so it cannot be sent as the contract yet.`,
  notDesignMd: (url: string) => `${url} answers, but not with a DESIGN.md.`,
  notServed: (url: string) => `No DESIGN.md is served at ${url}.`,
  unread: (url: string) => `${url} could not be read.`,
  strict:
    'Strict rules (`scope: "contract"`) hold designesy.org to Designesy\'s own contract and apply to designesy.org only. To measure this site against Designesy\'s contract, send https://www.designesy.org/DESIGN.md as `contract.url`.',
  universal: `\`scope: "universal"\` is retired: it is ignored until ${UNIVERSAL_RETIREMENT.sunset} and refused from then on. Send the site's own contract as \`contract\` to score it.`,
  retired: `\`scope: "universal"\` was retired on ${UNIVERSAL_RETIREMENT.sunset}. Send the site's own contract as \`contract\` to score it, or leave \`scope\` out to get its baseline findings.`,
  outdatedClient:
    'Designesy now grades a site other than designesy.org against its own design contract, and this client version reads every answer as a grade, so it cannot show the findings it would get. Score the site against its contract at https://www.designesy.org/score/contract, or update the client once its next release is out.',
} as const;

// ── /DESIGN.md discovery ────────────────────────────────────────────────────

export interface DesignMdDiscovery {
  /** Where the engine looked: the page's origin, then /DESIGN.md. */
  url: string;
  /** A DESIGN.md is served there. */
  found: boolean;
  /** It can be sent as `contract.url`: found, and within the contract size limit. */
  usable: boolean;
  /** Its size in bytes, when it was read. */
  bytes: number | null;
  /** One sentence on what the engine found. */
  detail: string;
}

/** The discovery read's deadline: v37 reads /DESIGN.md with the same 5 s. */
export const DISCOVERY_TIMEOUT_MS = 5_000;

/**
 * Looks for the site's own contract at /DESIGN.md, through the same fetch a
 * linked contract takes (url-guard's safeFetch, the 256 KB cap). A page an
 * app serves for every path (an HTML shell) or a file that does not read as a
 * DESIGN.md is not one. Nothing is parsed or linted here: a run against the
 * file reports its problems.
 */
export async function discoverDesignMd(pageUrl: string, fetcher: Fetcher): Promise<DesignMdDiscovery> {
  const page = new URL(pageUrl);
  const url = `${page.protocol}//${page.host}/DESIGN.md`;
  const read = await fetchContract(url, fetcher, DISCOVERY_TIMEOUT_MS);
  if (read.ok) {
    const isDesignMd = !read.content.trimStart().startsWith('<') && detectFormat(read.content).format === 'design.md';
    return isDesignMd
      ? { url, found: true, usable: true, bytes: read.bytes, detail: NO_CONTRACT_COPY.found(url) }
      : { url, found: false, usable: false, bytes: read.bytes, detail: NO_CONTRACT_COPY.notDesignMd(url) };
  }
  if (read.status === 413) return { url, found: true, usable: false, bytes: null, detail: NO_CONTRACT_COPY.tooLarge(url) };
  const notServed = read.problem.why === 'http_error';
  return { url, found: false, usable: false, bytes: null, detail: notServed ? NO_CONTRACT_COPY.notServed(url) : NO_CONTRACT_COPY.unread(url) };
}

// ── The answer ──────────────────────────────────────────────────────────────

export interface NoContractRequest {
  /** The normalized, validated page URL. */
  url: string;
  /** The `scope` the request named, lower-cased; '' when it named none. */
  scopeNamed: string;
}

export interface NoContractDeps {
  fetchPage: (url: string) => Promise<
    | { ok: true; html: string; css: string; stylesheetsFetched: number; stylesheetsTotal: number; stylesheetsTruncated: boolean; htmlTruncated?: boolean; stylesheetBytesTruncated?: boolean }
    | { ok: false; reason: 'http_error' | 'timeout' | 'network' | 'empty_body'; status?: number; attempted: string[] }
  >;
  legacyChecks: (page: { html: string; css: string }) => BaselineInput[];
  safeFetch: Fetcher;
}
type Deps = NoContractDeps;

/** A baseline check as this answer lists it: the registry check, titled by its contractTitle. */
export type BaselineFinding = BaselineInput & { layer: 'baseline' };

/** The 200 body, format=designesy (contract-mode spec §16.3). */
export interface NoContractBody {
  ok: true;
  mode: 'no-contract';
  scope: 'no-contract';
  contractVersion: string;
  engineVersion: string;
  score: null;
  grade: null;
  nullReason: { code: 'no_contract'; detail: string };
  /** The request named `scope: "contract"` for a site other than designesy.org. */
  hint?: string;
  /** The request named the retired `scope: "universal"`. */
  deprecation?: { field: 'scope'; value: 'universal'; since: string; sunset: string; detail: string };
  /** The page builds itself in the browser, or has no CSS the engine could read: the findings say little. */
  pageNote: { code: 'empty_shell' | 'no_css'; detail: string } | null;
  /** null when the page could not be read. */
  designMd: DesignMdDiscovery | null;
  site: { requestedUrl: string; htmlBytes: number; cssBytes: number; stylesheetsFetched: number; stylesheetsTotal: number; stylesheetsTruncated: boolean };
  unreachable?: true;
  unreachableReason?: string;
  unreachableDetail?: string;
  checks: BaselineFinding[];
  pass: number;
  warn: number;
  fail: number;
  skip: number;
  manual: number;
  total: number;
  scored: number;
  receipt: Receipt;
}

const unreachableWhy = (reason: string, status?: number) =>
  reason === 'http_error' ? `the server returned HTTP ${status ?? 'error'} for every candidate URL`
    : reason === 'timeout' ? 'the request timed out'
      : reason === 'empty_body' ? 'the response body was empty or too small to be a page'
        : 'the request failed at the network level';

const utf8Bytes = (s: string) => new TextEncoder().encode(s).length;

/** One answer without a contract: the page and its /DESIGN.md read at once, then the 18 baseline checks. */
export async function noContractRun(req: NoContractRequest, deps: Deps, now: () => Date = () => new Date()): Promise<NoContractBody> {
  const [page, designMd] = await Promise.all([deps.fetchPage(req.url), discoverDesignMd(req.url, deps.safeFetch)]);
  const at = now();
  const extras: Pick<NoContractBody, 'hint' | 'deprecation'> = {
    ...(req.scopeNamed === 'contract' ? { hint: NO_CONTRACT_COPY.strict } : {}),
    ...(req.scopeNamed === 'universal'
      ? { deprecation: { field: 'scope', value: 'universal', since: UNIVERSAL_RETIREMENT.since, sunset: UNIVERSAL_RETIREMENT.sunset, detail: NO_CONTRACT_COPY.universal } }
      : {}),
  };
  const head = {
    ok: true as const,
    mode: 'no-contract' as const,
    scope: 'no-contract' as const,
    contractVersion: CONTRACT_VERSION,
    engineVersion: ENGINE_VERSION,
    score: null,
    grade: null,
    nullReason: { code: 'no_contract' as const, detail: NO_CONTRACT_COPY.detail },
  };
  if (!page.ok) {
    return {
      ...head,
      ...extras,
      pageNote: null,
      designMd: null,
      site: { requestedUrl: req.url, htmlBytes: 0, cssBytes: 0, stylesheetsFetched: 0, stylesheetsTotal: 0, stylesheetsTruncated: false },
      unreachable: true as const,
      unreachableReason: page.reason,
      unreachableDetail: NO_CONTRACT_COPY.unreachable(req.url, unreachableWhy(page.reason, page.status)),
      checks: [],
      pass: 0, warn: 0, fail: 0, skip: 0, manual: 0, total: 0, scored: 0,
      receipt: buildReceipt({ requestedUrl: req.url, contractVersion: CONTRACT_VERSION, scope: 'no-contract', checks: [] }, at),
    };
  }
  const checks: BaselineFinding[] = baselineChecks(deps.legacyChecks({ html: page.html, css: page.css }));
  const count = (s: string) => checks.filter((c) => c.status === s).length;
  const [pass, warn, fail, skip, manual] = ['PASS', 'WARN', 'FAIL', 'SKIP', 'MANUAL'].map(count);
  const cssBytes = utf8Bytes(page.css);
  // The page conditions contract mode turns into no score (contract-mode spec §9):
  // here there is no score to withhold, so they ride along as a note, empty shell first.
  const pageNote: NoContractBody['pageNote'] = isEmptyShell(page.html)
    ? { code: 'empty_shell', detail: NULL_DETAIL.empty_shell }
    : hasNoCss(page.css)
      ? { code: 'no_css', detail: NULL_DETAIL.no_css(cssBytes) }
      : null;
  return {
    ...head,
    ...extras,
    pageNote,
    designMd,
    site: {
      requestedUrl: req.url,
      htmlBytes: utf8Bytes(page.html),
      cssBytes,
      stylesheetsFetched: page.stylesheetsFetched,
      stylesheetsTotal: page.stylesheetsTotal,
      stylesheetsTruncated: page.stylesheetsTruncated,
    },
    checks,
    pass, warn, fail, skip, manual,
    total: checks.length,
    scored: pass + warn + fail,
    receipt: buildReceipt({ requestedUrl: req.url, contractVersion: CONTRACT_VERSION, scope: 'no-contract', checks }, at),
  };
}

// ── The other formats ───────────────────────────────────────────────────────
// The same answer as the route's format projections give a graded run, with
// the score and the grade null and the verdict "not-scored".

const severity = (status: string) =>
  status === 'PASS' ? 'pass' : status === 'FAIL' ? 'error' : status === 'WARN' ? 'warning' : status === 'SKIP' ? 'skip' : status === 'MANUAL' ? 'manual' : status.toLowerCase();

/** format=canonical: the review-findings.json schema. */
export function noContractCanonical(b: NoContractBody) {
  return {
    schemaVersion: '1.0',
    generatedAt: b.receipt.retrieved_at,
    tool: { name: 'designesy', version: CONTRACT_VERSION },
    subject: { type: 'url' as const, requested: b.site.requestedUrl, scope: b.scope },
    categories: [],
    findings: b.checks.map((c) => ({
      id: c.id,
      item: c.item,
      category: c.category,
      status: c.status,
      severity: severity(c.status),
      severityRaw: c.status,
      message: c.detail,
      detail: c.detail,
      remediation: typeof c.remediation === 'string' ? c.remediation : undefined,
    })),
    summary: {
      score: null,
      grade: null,
      nullReason: b.nullReason,
      countsByStatus: { pass: b.pass, fail: b.fail, warn: b.warn, skip: b.skip, manual: b.manual },
      countsBySeverity: { error: b.fail, warning: b.warn, pass: b.pass, skip: b.skip, manual: b.manual, info: 0 },
      scored: b.scored,
      total: b.total,
      a11yFloorApplied: false,
      categoryScores: {},
    },
    verdict: 'not-scored',
    receipt: b.receipt,
  };
}

/** format=google: the @google/design.md-compatible shape. */
export function noContractGoogle(b: NoContractBody) {
  return {
    findings: b.checks.map((c) => ({
      severity: c.status === 'FAIL' ? 'error' : c.status === 'WARN' ? 'warning' : 'info',
      path: c.category,
      message: c.detail,
    })),
    summary: { errors: b.fail, warnings: b.warn, infos: b.pass, score: null, grade: null },
    designSystem: null,
  };
}

const cell = (s: string) => s.replace(/\\/g, '\\\\').replace(/\|/g, '\\|');

/** format=review: the markdown report, with the findings and no score line. */
export function noContractReview(b: NoContractBody): string {
  const lines: string[] = ['## Scope and Coverage\n', '| Domain | Evidence inspected | Result |', '|---|---|---|'];
  const domains = new Map<string, { fail: number; warn: number }>();
  for (const c of b.checks) {
    const d = domains.get(c.category) || { fail: 0, warn: 0 };
    if (c.status === 'FAIL') d.fail++;
    else if (c.status === 'WARN') d.warn++;
    domains.set(c.category, d);
  }
  for (const [domain, d] of domains) {
    const n = d.fail + d.warn;
    lines.push(`| ${domain} | CSS, HTML | ${n === 0 ? 'Clear' : `${n} finding(s): ${d.fail} FAIL, ${d.warn} WARN`} |`);
  }
  lines.push('', '## Findings\n', '| # | Severity | Domain | Location | Before | After | Why |', '|---|---|---|---|---|---|---|');
  let num = 0;
  for (const c of b.checks) {
    if (c.status !== 'FAIL' && c.status !== 'WARN') continue;
    num++;
    const fix = typeof c.remediation === 'string' ? c.remediation : '';
    lines.push(`| ${num} | ${c.status === 'FAIL' ? 'HIGH' : 'MEDIUM'} | ${c.category} | ${b.site.requestedUrl} | ${cell(c.detail).substring(0, 80)} | ${cell(fix).substring(0, 80)} | ${cell(`${c.item} (${c.category})`)} |`);
  }
  if (num === 0) lines.push(b.unreachable ? '| | | | | The page could not be read | | |' : '| | | | | No actionable findings | | |');
  lines.push('', '## Verdict\n', `**Not scored**: ${b.unreachable ? b.unreachableDetail : b.nullReason.detail}`, '');
  if (b.designMd) lines.push(b.designMd.detail, '');
  lines.push(`**No grade** (${b.pass} PASS / ${b.fail} FAIL / ${b.warn} WARN / ${b.manual} MANUAL / ${b.skip} N/A / ${b.total} total)`);
  return lines.join('\n');
}

// ── Clients that read every answer as a grade ───────────────────────────────

/**
 * Clients released before engine 2.0.0 that cannot read this answer: the v1
 * GitHub Action (User-Agent designesy-contract-check/1) fails a step whose
 * designesy or canonical answer has no score, and designesy-mcp 1.13.11 and
 * older divide the designesy score by 100, which raises on null. They get a
 * 400 contract_required they show as it is. Every other format reaches them
 * as text, so it is answered as usual. The hosted MCP tool's User-Agent
 * names the site after its version, and it passes the answer through.
 */
export function outdatedClient(userAgent: string | null, format: string): boolean {
  const ua = (userAgent ?? '').trim();
  if (ua === 'designesy-contract-check/1') return format === 'designesy' || format === 'canonical';
  const m = /^designesy-mcp\/(\d+)\.(\d+)\.(\d+)$/.exec(ua);
  if (!m || format !== 'designesy') return false;
  const [major, minor, patch] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return major < 1 || (major === 1 && (minor < 13 || (minor === 13 && patch <= 11)));
}
