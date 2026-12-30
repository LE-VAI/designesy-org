// /api/mcp — native TypeScript MCP server on Vercel Node.js runtime.
//
// Uses mcp-handler (Vercel's official MCP adapter) to expose designesy.org's
// 17 design-intelligence tools + 1 MCP App UI resource. No Python, no child
// processes, no mcp-proxy bridge — runs natively on the same Vercel project.
//
// MCP spec 2026-07-28 — stateless protocol core. No initialize/initialized
// handshake, no Mcp-Session-Id header, no sessions. Every request is self-
// contained (protocol version + client info in _meta). Any Vercel instance
// can handle any request — perfect for serverless. mcp-handler 2.x serves
// the 2026-07-28 spec natively and transparently falls back to stateless
// Streamable HTTP for 2025-era clients (one handler, both protocols).
//
// MCP Apps (SEP-1865, ext io.modelcontextprotocol/ui) — the designesy_report
// tool declares _meta.ui.resourceUri so Apps-capable hosts (Claude Desktop,
// Cursor v2.6+, VS Code, Goose) render an interactive dashboard inline. The
// ui://designesy/report-app resource serves the HTML5 dashboard.
//
// 7 read-only tools fetch public machine exports from designesy.org.
// 10 executable tools call internal API engines (score, drift, readiness,
//   guardrails, monitor, compare, report, tokens, a11y, motion).
// 1 UI resource (ui://designesy/report-app) renders the report dashboard.
//
// MCP Registry: io.github.LE-VAI/designesy-org (version: lib/mcp-version.ts; auto-republished on tag via OIDC)
// Endpoint:     https://www.designesy.org/api/mcp

import { CONTRACT_VERSION, designSystemContract } from '../../lib/design-system-contract';
import { MCP_SERVER_VERSION } from '../../lib/mcp-version';
import { designReviewRubric, publishedJson, publishedText } from '../../lib/mcp-reference';
// Every error a tool returns passes through sanitizeErrorText, so no result
// carries a path on the machine that ran it (check-mcp-tool-parity.js).
import { sanitizeErrorText } from '../../lib/error-text';
import { openIndex } from '../../lib/open-index';
import { createMcpHandler } from 'mcp-handler';
import { after } from 'next/server';
import { recordUsage, toolCallNames } from '../../lib/usage';
import { z } from 'zod';
import { buildReportAppHtml } from '../../lib/report-app-html';
import { safeFetch, textWithin } from '../../lib/url-guard';
import { monitorHistorySchema } from '../../lib/monitor-history';
import { ENGINE_CHECK_COUNT, ENGINE_SCORED_CHECK_COUNT, ENGINE_MANUAL_CHECK_COUNT } from '../../lib/check-definitions';
import { BASELINE_IDS } from '../../lib/own-contract/baseline';
import { FIDELITY_IDS } from '../../lib/own-contract/formula';
import { mcpToolDisplay } from '../../lib/mcp-tool-registry';
import { motionContract } from '../../lib/motion-contract';
import { scoreLottie } from '../../lib/motion-score';
import { a11yContract } from '../../lib/a11y-contract';
import { tokensContract } from '../../lib/tokens-contract';
import { scoreTokens } from '../../lib/tokens-score';
import { GUARDRAILS_PARTS, REPORT_DETAILS, guardrailsPartNames, guardrailsParts, reportSummary } from '../../lib/mcp-trim';
import { answerInvalidParams } from '../../lib/mcp-invalid-params';

// ── Configuration ─────────────────────────────────────────────────────────────

const BASE_URL = 'https://www.designesy.org';

// 5-minute in-memory cache (per instance; Vercel Fluid Compute reuses instances)
const CACHE_TTL = 300_000; // 5 minutes in ms
const cache = new Map<string, { ts: number; data: unknown }>();

// Every URL this server reads for itself (cachedFetch below, and the url of
// designesy_tokens_score and designesy_motion_score) ends within this long,
// redirect hops and DNS checks included. url-guard's own 15 s timeout, on a
// read given no signal, ends it only when its socket goes quiet, so a server
// sending one byte a second held a call open with nothing in this process to
// end it short of the function's maxDuration (300 s, vercel.json). For a
// read given a signal, url-guard turns off the idle timeout Node's agent
// gives its socket (5 s on Node 24.15.0), on which url-guard itself would
// end the read, so a server that pauses, or stops answering, is waited for
// until this deadline, and given up on with this route's timeout error.
const READ_DEADLINE_MS = 15_000;

const MiB = 1024 * 1024;

// Each of those reads also holds at most its own number of body bytes, given
// to url-guard as maxBodyBytes and counted after decoding when url-guard
// decodes the body (a compressed 2xx body). An ok response whose body is
// longer than its limit fails the read with an error that names the limit,
// and a response that is not ok reports its status, so no body is read in
// part as if it were whole.
//
// 16 MiB for the url of designesy_motion_score. Two public Lottie files
// measured 8,873,709 bytes (lottie-ios Tests/Samples/Issues/issue_1403.json,
// which embeds images) and 4,713,147 bytes (lottie-web
// test/animations/monster.json, vector only), each on its repository's
// master branch. Each size was measured with no content coding on
// 2026-10-25.
const LOTTIE_READ_LIMIT = 16 * 1024 * 1024;
// 4 MiB for the url of designesy_tokens_score and for every cachedFetch
// read. The largest token files measured are 1,674,878 bytes
// (@primer/primitives 11.10.0, dist/styleLint/functional/themes/light.json)
// and 1,039,520 bytes (@adobe/spectrum-tokens 15.6.0,
// dist/json/variables.json). The largest of the seven documents cachedFetch
// reads from this site measured 100,907 bytes (/contracts/design-system.json,
// as its route wrote it). Each size was measured with no content coding on
// 2026-10-25.
const READ_LIMIT = 4 * 1024 * 1024;

/** What readUrl returns: an ok response's body as text, or the status of a response that is not ok. */
type UrlRead = { ok: true; text: string } | { ok: false; status: number; statusText: string };

/**
 * url-guard's safeFetch (connection-level IP-pinned + URL/DNS guarded), ended
 * at READ_DEADLINE_MS and held to `limit` body bytes. A read past the
 * deadline fails as a timeout, not as "aborted". An ok response whose body
 * is longer than `limit` fails as over the limit. A response that is not ok
 * returns its status and no body, so a large error page still reports its
 * status.
 */
async function readUrl(url: string, limit: number, headers: Record<string, string>): Promise<UrlRead> {
  const signal = AbortSignal.timeout(READ_DEADLINE_MS);
  let res: Response;
  try {
    res = await safeFetch(url, { headers, signal, maxBodyBytes: limit });
  } catch (e) {
    // A timeout is this read's own deadline firing, never a word in a
    // message: a rejection can carry text the server chose.
    if (signal.aborted || (e instanceof Error && e.name === 'AbortError')) {
      throw new Error(`Fetch timed out after ${READ_DEADLINE_MS / 1000} s`);
    }
    throw e;
  }
  if (!res.ok) return { ok: false, status: res.status, statusText: res.statusText };
  // safeFetch holds at most limit + 1 bytes, so a body that holds more than
  // the limit went past it (textWithin, url-guard). A body within it is the
  // text res.text() gave, so JSON.parse of it gives what res.json() gave,
  // its error message included.
  const text = await textWithin(res, limit);
  if (text === null) {
    throw new Error(`Fetch failed: the response is over the ${limit / MiB} MiB read limit`);
  }
  return { ok: true, text };
}

async function cachedFetch(url: string, asJson: boolean = true): Promise<unknown> {
  const now = Date.now();
  const cached = cache.get(url);
  if (cached && now - cached.ts < CACHE_TTL) {
    return cached.data;
  }

  const read = await readUrl(url, READ_LIMIT, {
    'Accept': asJson ? 'application/json' : 'text/plain, */*',
    'User-Agent': `designesy-mcp/${MCP_SERVER_VERSION} (https://www.designesy.org)`,
  });

  if (!read.ok) {
    throw new Error(`Fetch failed: ${read.status} ${read.statusText} for ${url}`);
  }

  const data = asJson ? JSON.parse(read.text) : read.text;
  cache.set(url, { ts: now, data });
  return data;
}

// The full contract's size and top-level keys, DERIVED from the contract this
// deployment serves at /contracts/design-system.json, so designesy_contract's
// description cannot drift from what the tool returns. The tool returns
// JSON.stringify(contract, null, 2); tokens are estimated at 4 characters each.
const CONTRACT_KEYS = Object.keys(designSystemContract);
const CONTRACT_JSON_CHARS = JSON.stringify(designSystemContract, null, 2).length;
const CONTRACT_SIZE = `about ${Math.round(CONTRACT_JSON_CHARS / 1000)} KB (roughly ${Math.round(CONTRACT_JSON_CHARS / 4000)}k tokens)`;

/** One JSON text content block, the shape every tool here returns. */
function jsonContent(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] };
}

/** A tool error: isError set, with what went wrong and the values that would work. */
function contractError(message: string, unknown: string[], valid: string[]) {
  return {
    ...jsonContent({
      success: false,
      error: sanitizeErrorText(`${message} Valid sections: ${valid.join(', ')}.`),
      unknown_sections: unknown,
      valid_sections: valid,
    }),
    isError: true,
  };
}

/** A designesy_guardrails parts error: isError set, with the names that would work. */
function partsError(message: string, unknown: string[]) {
  return {
    ...jsonContent({
      success: false,
      error: sanitizeErrorText(`${message} Valid parts: ${GUARDRAILS_PARTS.join(', ')}.`),
      unknown_parts: unknown,
      valid_parts: [...GUARDRAILS_PARTS],
    }),
    isError: true,
  };
}

/** The `contract` field the engine routes accept (contract-mode spec 10.1). */
const MCP_CONTRACT_INPUT = z.object({
  content: z.string().optional().describe('The DESIGN.md or DTCG contract text (send this or url).'),
  url: z.string().optional().describe('An https address serving the contract (send this or content).'),
  format: z.enum(['auto', 'design.md', 'dtcg']).optional().describe('Contract format; auto (default) detects it.'),
  tokenMap: z.record(z.string(), z.string()).optional().describe('Contract paths to CSS custom property names.'),
});

// ── MCP Handler ────────────────────────────────────────────────────────────────

const handler = createMcpHandler(
  (server) => {
    // ── Tool 1: designesy_catalog ────────────────────────────────────────────
    server.registerTool(
      'designesy_catalog',
      {
        ...mcpToolDisplay('designesy_catalog'),
        // The count is DERIVED from the catalog this tool serves, never restated.
        // It read a hardcoded "23 published packages" and went stale when the
        // catalog reached 24, so the description and the payload disagreed about
        // the same fact. Same class as the catalog's version fields: a number
        // written twice, with nothing comparing the two.
        description: `List the ${openIndex.packages.length} published Designesy packages with versions, URLs, and statuses. Use this to discover what Designesy publishes before fetching a specific contract. When NOT to use: if you already know which package you need, skip this and call designesy_contract directly. Read-only: no side effects. Returns JSON: { package_count, packages[{id, kind, title, version, status, human_url, machine_url}], standing_rules[], machine_exports[] }. No parameters: accepts empty input.`,
      },
      async () => {
        const data = await cachedFetch(`${BASE_URL}/open.json`, true) as Record<string, unknown>;
        const packages = (data.packages as Array<Record<string, unknown>>) || [];
        const machineExports = (data.machine_exports as Array<Record<string, unknown>>) || [];
        const result = {
          catalog_version: data.version,
          updated: data.updated,
          identity: data.identity,
          thesis: data.thesis,
          public_url: data.public_url,
          package_count: packages.length,
          packages: packages.map((p) => ({
            id: p.id,
            kind: p.kind,
            number: p.number,
            title: p.title,
            version: p.version,
            status: p.status,
            lede: p.lede,
            human_url: p.human_url,
            machine_url: p.machine_url,
          })),
          machine_exports: machineExports,
          standing_rules: data.standing_rules || [],
        };
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
        };
      },
    );

    // ── Tool 2: designesy_contract ───────────────────────────────────────────
    server.registerTool(
      'designesy_contract',
      {
        ...mcpToolDisplay('designesy_contract'),
        // The size and the key list are derived (CONTRACT_SIZE, CONTRACT_KEYS
        // above). This read "cached ~24h server-side" while the server cached
        // for 5 minutes, and offered no way to return less than ~25k tokens
        // beyond a single named section.
        description: `Get the Designesy design-system contract: the canonical tokens, motion, acoustic, takt, cadence, typography, components, and verification rules that define what the Designesy org considers legitimate design. Use this when you need the actual contract values (token names and values, motion timings, accessibility rules) to author, check, or bind a design. When NOT to use: for a pass/fail score of a live site, use designesy_score; for an agent-skill-format export, use designesy_skill_md. Read-only; this server caches the fetched contract for 5 minutes. With no arguments it returns the full contract JSON, ${CONTRACT_SIZE}. To return less, pass sections, a list of top-level keys such as ["motion", "colors"]: the result holds id, version, and only those keys. section (one name) is the older form and returns { section, data }. An unknown name returns an error that lists every valid key.`,
        inputSchema: z.object({
          sections: z.array(z.string()).optional().describe(`Optional: top-level contract keys to return. The result holds id, version, and only these keys. Omit for the full contract. Valid keys: ${CONTRACT_KEYS.join(', ')}.`),
          section: z.string().optional().describe('Optional, older form: one top-level key; returns { section, data }. Prefer sections.'),
        }),
      },
      async ({ sections, section }) => {
        const data = await cachedFetch(`${BASE_URL}/contracts/design-system.json`, true) as Record<string, unknown>;
        const valid = Object.keys(data);
        // Own keys only: `in` would also accept inherited names such as "constructor".
        const has = (k: string) => Object.prototype.hasOwnProperty.call(data, k);
        if (sections !== undefined) {
          // section, when also given, joins the list; duplicates are dropped.
          const names = [...new Set([...(section ? [section] : []), ...sections])];
          if (names.length === 0) {
            return contractError('sections is empty; name at least one section, or omit it for the full contract.', [], valid);
          }
          const unknown = names.filter((n) => !has(n));
          if (unknown.length > 0) {
            return contractError(`Unknown contract section(s): ${unknown.join(', ')}.`, unknown, valid);
          }
          const slice: Record<string, unknown> = { id: data.id, version: data.version };
          for (const n of names) slice[n] = data[n];
          return jsonContent(slice);
        }
        if (section) {
          if (has(section)) return jsonContent({ section, data: data[section] });
          return contractError(`Unknown contract section: ${section}.`, [section], valid);
        }
        return jsonContent(data);
      },
    );

    // ── Tool 3: designesy_design_review ──────────────────────────────────────
    server.registerTool(
      'designesy_design_review',
      {
        ...mcpToolDisplay('designesy_design_review'),
        // Returns the kit's rubric without its agent_prompt (see
        // designReviewRubric in lib/mcp-reference.ts for why). The Returns
        // shape below is the object designReviewRubric builds.
        description: 'Get the Designesy Design Review rubric for a qualitative design critique: eight dimensions (Purpose, Clarity, Context, Inclusion, System coherence, Durability, Delight, Responsibility), the output format, and the verification checklist, from the published Design Review kit. Use this when you want a structured rubric to critique a design across qualitative dimensions alongside a numeric compliance score. When NOT to use: for a deterministic numeric score, use designesy_score; this tool returns a qualitative rubric. Read-only: it returns reference data and does not evaluate the design. Returns JSON: { kind: "review_rubric", source_url, note, inputs (only when passed), kit { id, title, version, status, purpose, quality_bar, permission }, when_to_use[], required_inputs[], dimensions[8] { num, title, desc }, output_format[], verification_checklist[], anti_patterns[], rationalizations[], kit_prompt_url, kit_prompt_note, omitted_fields[] }. The kit\'s copy-ready agent prompt is omitted from tool output; kit_prompt_url points to the page where a person can read it. Pass artifact, purpose, context, or rules to have them recorded in inputs (rules defaults to the current contract version).',
        inputSchema: z.object({
          artifact: z.string().optional().describe('URL or description of the artifact to review.'),
          purpose: z.string().optional().describe('What the design is trying to make possible.'),
          context: z.string().optional().describe('Audience, device, environment, and constraints.'),
          rules: z.string().optional().describe('Governing rules or contract version (default: designesy design system ' + CONTRACT_VERSION + ').'),
        }),
      },
      async ({ artifact, purpose, context, rules }) => {
        const source = `${BASE_URL}/kits/design-review.json`;
        const kit = await cachedFetch(source, true) as Record<string, unknown>;
        return jsonContent(designReviewRubric(kit, source, { artifact, purpose, context, rules }, 'designesy design system ' + CONTRACT_VERSION));
      },
    );

    // ── Tool 4: designesy_skill_md ───────────────────────────────────────────
    server.registerTool(
      'designesy_skill_md',
      {
        ...mcpToolDisplay('designesy_skill_md'),
        description: 'Get the Designesy SKILL.md: the agent-skill-format export of the design-system contract, for a user to save into .agents/skills/ or an agent instructions file so a coding agent builds UI to the contract (tokens, anti-patterns, rules, verification). Use this when the user wants the contract in that form. When NOT to use: for the raw contract JSON, use designesy_contract; for scoring, use designesy_score. Read-only: no side effects. Returns JSON: { kind: "published_document", source_url, media_type: "text/markdown", note, omitted_sections[], content }, where content is the SKILL.md markdown (tens of thousands of characters) with any section written as steps or a prompt for an AI agent replaced by a one-line marker and named in omitted_sections. No parameters.',
      },
      async () => {
        const source = `${BASE_URL}/contracts/skill`;
        const text = await cachedFetch(source, false) as string;
        return jsonContent(publishedText(source, 'text/markdown', text));
      },
    );

    // ── Tool 5: designesy_agent_json ──────────────────────────────────────────
    server.registerTool(
      'designesy_agent_json',
      {
        ...mcpToolDisplay('designesy_agent_json'),
        // The Returns shape named ingest_protocol, package_index,
        // permission_policy and citation_templates; the published document's
        // keys are ingest, packages, permission and cite.
        description: 'Get the Designesy agent discovery document (/.well-known/agent.json) as reference data: the org identity, authority, discovery endpoints, package index, machine exports, permission policy, contact, and citation templates. Use this when integrating with or enumerating Designesy and need the canonical discovery manifest rather than one specific contract. When NOT to use: for the package list, use designesy_catalog (lighter); for the contract, use designesy_contract. Read-only: no side effects. Returns JSON: { kind: "published_document", source_url, media_type: "application/json", note, omitted_fields[], document }, where document is the published object (schema, name, identity, authority, topics, discovery, ingest, packages, machine_exports, contact, permission, cite, and the rest) with any field written as steps for an AI agent (such as ingest.steps) removed and its path listed in omitted_fields. No parameters.',
      },
      async () => {
        const source = `${BASE_URL}/.well-known/agent.json`;
        const doc = await cachedFetch(source, true);
        return jsonContent(publishedJson(source, doc));
      },
    );

    // ── Tool 6: designesy_llms_txt ────────────────────────────────────────────
    server.registerTool(
      'designesy_llms_txt',
      {
        ...mcpToolDisplay('designesy_llms_txt'),
        // The size is stated as a range that holds while the brief stays a
        // short brief. It read "~500 tokens" while the file was ~6,900
        // characters (~1,700 tokens).
        description: 'Get the Designesy /llms.txt brief as reference data: what Designesy is, canonical links, topics, the published package list, machine exports, standing rules, and contact. Use this first when you don\'t know what Designesy is; at a few thousand characters it is the shortest orientation path before pulling heavier artifacts. When NOT to use: for the longer brief, use designesy_llms_full_txt; for the contract itself, use designesy_contract. Read-only: no side effects. Returns JSON: { kind: "published_document", source_url, media_type: "text/plain", note, omitted_sections[], content }, where content is the published text with any section written as steps for an AI agent (such as the ingest steps) replaced by a one-line marker and named in omitted_sections. No parameters.',
      },
      async () => {
        const source = `${BASE_URL}/llms.txt`;
        const text = await cachedFetch(source, false) as string;
        return jsonContent(publishedText(source, 'text/plain', text));
      },
    );

    // ── Tool 7: designesy_llms_full_txt ───────────────────────────────────────
    server.registerTool(
      'designesy_llms_full_txt',
      {
        ...mcpToolDisplay('designesy_llms_full_txt'),
        // It read "~3000 tokens" while the file was ~16,000 characters
        // (~4,000 tokens), and it promised the paste-ready agent prompt, which
        // is now left out of tool output.
        description: 'Get the Designesy /llms-full.txt brief as reference data: authority, discovery endpoints, topics, every published package with its links, standing rules, and anti-patterns. Use this for a fuller picture of the Designesy ecosystem when the short brief from designesy_llms_txt is not enough. When NOT to use: for a quick orientation, use designesy_llms_txt (a few thousand characters; this one runs over ten thousand); for the contract itself, use designesy_contract. Read-only: no side effects. Returns JSON: { kind: "published_document", source_url, media_type: "text/plain", note, omitted_sections[], content }, where content is the published text with any section written as steps or a prompt for an AI agent (such as the ingest protocol and the paste-ready agent prompt) replaced by a one-line marker and named in omitted_sections. No parameters.',
      },
      async () => {
        const source = `${BASE_URL}/llms-full.txt`;
        const text = await cachedFetch(source, false) as string;
        return jsonContent(publishedText(source, 'text/plain', text));
      },
    );

    // ── Tool 8: designesy_score ───────────────────────────────────────────────
    // Calls the internal /api/score endpoint — the contract verification engine
    // that already runs natively on this same Vercel project. No Python needed.
    server.registerTool(
      'designesy_score',
      {
        ...mcpToolDisplay('designesy_score'),
        description: `Check a live URL against its own design contract. With a contract (a DESIGN.md or DTCG file) the engine runs ${FIDELITY_IDS.length} fidelity checks against the contract you supply and ${BASELINE_IDS.length} baseline checks that read no contract, returning contract fidelity, baseline, a re-runnable receipt, and a grade only when a contract is present. Without a contract it returns the ${BASELINE_IDS.length} baseline checks as findings, with score and grade null and reason no_contract. designesy.org is held to its own contract automatically and returns the full Strict score from the ${ENGINE_CHECK_COUNT}-check registry. Use this to check whether a website or AI-generated UI conforms to a real design contract (tokens, motion, accessibility, cadence, takt, typography, copywriting). When NOT to use: for token-file validation only, use designesy_tokens_score; for a Lottie file, use designesy_motion_score; for a qualitative critique, use designesy_design_review. Executable: fetches the URL server-side, extracts CSS, and runs the checks. Results cached ~24h per URL. Checks needing a live browser (Core Web Vitals, sound toggle, overflow) return MANUAL (not FAIL); run the full audit (/api/score/audit) to resolve them. Checks that are not applicable to the site (no tokens, no buttons, no DESIGN.md) return SKIP (does not apply). The default format returns the engine's JSON: { score (0-100 or null), grade (A-F or null), mode, nullReason, pass, warn, fail, skip, manual, total, checks[{id, item, category, status, detail, remediation, weight}], categoryScores, contractVersion, receipt, designMd }. Pass format="canonical" for review-findings.json schema, "review" for markdown, or "google" for design.md-compatible output. scope "contract" applies to designesy.org; scope "universal" is deprecated, accepted with a Deprecation header until 2027-01-22 and then rejected with 400 scope_retired. Omit scope for contract on designesy.org and the baseline-only no-grade answer for every other site. Check counts: the full registry holds ${ENGINE_CHECK_COUNT} checks (${ENGINE_SCORED_CHECK_COUNT} scored and ${ENGINE_MANUAL_CHECK_COUNT} that need a browser). Contract mode runs ${FIDELITY_IDS.length} fidelity checks plus ${BASELINE_IDS.length} baseline checks (${FIDELITY_IDS.length + BASELINE_IDS.length} checks); a request with no contract returns the ${BASELINE_IDS.length} baseline checks only; designesy.org's Strict score runs all ${ENGINE_CHECK_COUNT}.`,
        // format and scope are the /api/score body fields of the same names.
        // The description offered format while this schema held only url, so a
        // client had no way to send it.
        inputSchema: z.object({
          url: z.string().optional().describe('URL to check. Defaults to https://www.designesy.org/ if not provided.'),
          format: z.enum(['designesy', 'canonical', 'review', 'google']).optional().describe('Output format. designesy (default): the native JSON. canonical: the review-findings.json schema. review: a markdown report. google: the @google/design.md-compatible JSON.'),
          scope: z.enum(['contract', 'universal']).optional().describe('Scoring scope. contract: the Designesy contract, for designesy.org. universal: deprecated; accepted with a Deprecation header until 2027-01-22, then rejected with 400 scope_retired. Omit for contract on designesy.org and the baseline-only answer (no score, no grade) for every other site.'),
          contract: z.object({
            content: z.string().optional().describe('The DESIGN.md or DTCG contract text (send this or url).'),
            url: z.string().optional().describe('An https address serving the contract (send this or content).'),
            format: z.enum(['auto', 'design.md', 'dtcg']).optional().describe('Contract format; auto (default) detects it.'),
            tokenMap: z.record(z.string(), z.string()).optional().describe('Contract paths to CSS custom property names.'),
          }).optional().describe('Your own design contract (a DESIGN.md or DTCG file): 14 fidelity checks against it and 18 baseline checks. Send exactly one of content or url.'),
        }),
      },
      async ({ url, format, scope, contract }) => {
        const targetUrl = url || `${BASE_URL}/`;
        const outputFormat = format ?? 'designesy';
        // Call the internal /api/score endpoint (same Vercel project, same runtime)
        const scoreUrl = `${BASE_URL}/api/score`;
        const res = await fetch(scoreUrl, {
          method: 'POST',
          // The user agent names this surface for the usage counters (lib/usage.ts).
          headers: { 'Content-Type': 'application/json', 'User-Agent': `designesy-mcp/${MCP_SERVER_VERSION} (https://www.designesy.org)` },
          // scope and contract are sent only when given, so the engine's auto-detection still applies.
          body: JSON.stringify({ url: targetUrl, format: outputFormat, ...(scope ? { scope } : {}), ...(contract ? { contract } : {}) }),
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => res.statusText);
          return {
            content: [{ type: 'text' as const, text: JSON.stringify({ success: false, error: sanitizeErrorText(`Score API returned ${res.status}: ${errText}`), url: targetUrl }, null, 2) }],
            isError: true,
          };
        }

        // The review format is markdown (text/markdown), so it is returned as
        // the engine wrote it; res.json() would throw on it.
        if (outputFormat === 'review') {
          return {
            content: [{ type: 'text' as const, text: await res.text() }],
          };
        }

        const scoreData = await res.json();
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(scoreData, null, 2) }],
        };
      },
    );

    // ── Tool 9: designesy_tokens_score ─────────────────────────────────────────
    // Validates a design token file against the W3C DTCG 2025.10 format: the
    // tokens contract's ten checks (t01-t10), run by app/lib/tokens-score.ts.
    // The checks used to be computed here; the PyPI server ports the module,
    // and scripts/check-mcp-tool-parity.js holds the two to one golden. The
    // contract is the one this deployment serves at /contracts/tokens.json.
    // A SKIP is not scored: a clean file whose t07 has no custom types to
    // check used to score 90, not 100. A WARN counts half (it counted zero
    // until 1.13.8), as in designesy_motion_score and the score engine.
    server.registerTool(
      'designesy_tokens_score',
      {
        ...mcpToolDisplay('designesy_tokens_score'),
        description: 'Validate a design token file against the W3C Design Tokens Community Group (DTCG) 2025.10 Final Community Group Report (the spec\'s first stable version, published Oct 28 2025). Returns 10 conformance checks (t01-t10) with PASS, FAIL, WARN or SKIP. Use this to verify a tokens.json (or any DTCG token export) is structurally correct: $type (direct or inherited) present, one $value or $ref per token (a JSON Pointer $ref must resolve), structured colors (colorSpace + components; bare hex warns on primitives and fails on semantic tokens), dimensions in the 2025.10 { value, unit } form, and a $schema pointer to designtokens.org (a Designesy policy: DTCG does not require $schema). Token adoption reached 86% of teams in the zeroheight Design Systems Report 2026 (up from 84% in 2025). When NOT to use: to score a whole live site beyond its token file, use designesy_score. Executable: fetches the URL or parses the raw JSON you provide, runs 10 checks server-side. No browser needed. Score: PASS=1, WARN=0.5, FAIL=0, SKIP is not scored; points / scored checks x 100. Returns JSON: { contract_id, contract_version, contract_status, url, total_tokens, score (0-100), grade (A-F), pass_count, fail_count, warn_count, skip_count, scoring, checks[{id (t01-t10), name, status (PASS, FAIL, WARN or SKIP), detail}], provenance, validator_note }. Pass url to fetch a remote token file, or dtcg_file to validate an inline JSON string. Provide exactly one.',
        inputSchema: z.object({
          url: z.string().optional().describe('URL to a DTCG token file (JSON) of up to 4 MiB. The tool fetches and validates it; a longer file fails with an error that names the limit.'),
          dtcg_file: z.string().optional().describe('Raw DTCG token JSON string to validate (alternative to url).'),
        }),
      },
      async ({ url, dtcg_file }) => {
        const failure = (message: string, extra: Record<string, unknown> = {}) => ({
          ...jsonContent({ success: false, error: sanitizeErrorText(message), ...extra }),
          isError: true,
        });

        let tokenData: unknown = null;
        if (dtcg_file) {
          try {
            tokenData = JSON.parse(dtcg_file);
          } catch {
            return failure('Invalid JSON in dtcg_file parameter');
          }
        } else if (url) {
          try {
            // SSRF-safe fetch with the read deadline and the 4 MiB read limit (readUrl above).
            const read = await readUrl(url, READ_LIMIT, { 'Accept': 'application/json', 'User-Agent': `designesy-mcp/${MCP_SERVER_VERSION}` });
            if (!read.ok) return failure(`Fetch failed: ${read.status} ${read.statusText}`);
            tokenData = JSON.parse(read.text);
          } catch (e) {
            return failure(e instanceof Error ? e.message : String(e));
          }
        } else {
          return failure('Either url or dtcg_file is required', { contract_id: tokensContract.id, contract_version: tokensContract.version });
        }

        if (tokenData === null || typeof tokenData !== 'object' || Array.isArray(tokenData)) {
          return failure('Token file is not a JSON object');
        }
        return jsonContent(scoreTokens(tokenData as Record<string, unknown>, tokensContract, url || '(inline dtcg_file)'));
      },
    );

    // ── Tool 10: designesy_a11y_score ──────────────────────────────────────────
    // Returns the accessibility contract + verification framework.
    // axe-core requires a real DOM (browser), so this tool returns the
    // contract checks + a Playwright script template the calling agent runs
    // locally. The agent executes axe-core 4.13.0 via @axe-core/playwright.
    //
    // Each check is { id, name, status }, the name being the contract's own
    // (its `item`). The route used to fetch the contract untyped and read
    // c.name, which the contract rows do not have, so every check came back
    // as { id, status }. It now reads the contract this deployment serves at
    // /contracts/a11y.json, typed, so a field the rows lack does not compile.
    server.registerTool(
      'designesy_a11y_score',
      {
        ...mcpToolDisplay('designesy_a11y_score'),
        description: 'Get the Designesy WCAG 2.2 AA accessibility verification framework from the published contract at https://www.designesy.org/contracts/a11y.json: 11 conformance checks (a01-a11) plus a ready-to-run Playwright + axe-core 4.13.0 script template targeting your URL. Use this to audit a site for accessibility violations. When NOT to use: for a full design-contract score (not just a11y), use designesy_score. Does NOT run the scan: axe-core needs a real browser DOM. Returns the 11 checks + a Playwright script you execute locally (npm i -D @axe-core/playwright). The score comes from your local run, not from this tool. Returns JSON: { checks[{id (a01-a11), name, status: "PENDING_EXECUTION"}], playwright_script, install_command, run_command }. Pass config (JSON string) to customize axe.configure(), for example with branding overrides or rule disables. Omit for standard WCAG 2.2 AA.',
        inputSchema: z.object({
          url: z.string().describe('URL to scan for accessibility. The returned script template will target this URL.'),
          ruleset: z.string().optional().describe('Ruleset tag (default: wcag22aa). Options: wcag2a, wcag2aa, wcag21aa, wcag22aa, best-practice.'),
          config: z.string().optional().describe('Brand customization JSON for axe.configure(): branding, checks, rules, disableOtherRules.'),
        }),
      },
      async ({ url, ruleset, config }) => {
        const contract = a11yContract;
        const tag = ruleset || 'wcag22aa';
        // axe-core tags are not cumulative: wcag22aa marks only what WCAG 2.2
        // added at AA (in axe-core 4.13.0 one rule, target-size), so a scan
        // tagged wcag22aa alone ran one rule. A WCAG level expands to every tag
        // it includes, as axe-core's API documentation asks ("To run both WCAG
        // 2.0 Level A and Level AA rules, you must specify both"). Anything else
        // runs as given. The Python server's _a11y_score_impl does the same.
        const AXE_LEVEL_TAGS: Record<string, string[]> = {
          wcag2a: ['wcag2a'],
          wcag2aa: ['wcag2a', 'wcag2aa'],
          wcag21a: ['wcag2a', 'wcag21a'],
          wcag21aa: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
          wcag22aa: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
        };
        const tags = Object.prototype.hasOwnProperty.call(AXE_LEVEL_TAGS, tag) ? AXE_LEVEL_TAGS[tag] : [tag];

        // Parse config if provided
        let brandConfig: Record<string, unknown> | null = null;
        if (config) {
          try {
            brandConfig = JSON.parse(config);
          } catch {
            return {
              content: [{ type: 'text' as const, text: JSON.stringify({ success: false, error: sanitizeErrorText('Invalid JSON in config parameter') }, null, 2) }],
              isError: true,
            };
          }
        }

        // Generate the Playwright script template for the calling agent.
        //
        // With a config, the script used to call axe.configure() in the test
        // body, where nothing defines axe, so it threw a ReferenceError on
        // every run. axe.configure() has to run inside the page, after axe-core
        // loads, and @axe-core/playwright 4.13.0 has no configure(); it injects
        // the string it is given as axeSource. So the script imports axe-core
        // and hands AxeBuilder its source with the configure() call appended.
        const configImport = brandConfig ? `\nimport axe from 'axe-core';` : '';
        // The url argument is written into the script as a JavaScript string
        // literal (JSON.stringify), never spliced between quotes: a quote, a
        // backtick or ${ in it used to break out of the literal, and the
        // calling agent runs this script.
        const urlJs = JSON.stringify(url);
        const titleJs = JSON.stringify(`${url}: WCAG 2.2 AA scan`);
        const configLine = brandConfig
          ? `// axe.configure() runs in the page, so it travels with the axe-core source.\n  const brandConfig = ${JSON.stringify(brandConfig, null, 2)};\n  const axeSource = axe.source + ';axe.configure(' + JSON.stringify(brandConfig) + ');';`
          : '';

        const playwrightScript = `// axe-core 4.13.0 + Playwright: generated by designesy_a11y_score
// Install: npm i -D @axe-core/playwright
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';${configImport}

test(${titleJs}, async ({ page }) => {
  await page.goto(${urlJs});
  ${configLine}
  const results = await new AxeBuilder({ page${brandConfig ? ', axeSource' : ''} })
    .withTags(${JSON.stringify(tags)})
    .analyze();

  const violations = results.violations;
  const passCount = results.passes.length;
  const failCount = violations.length;
  const incompleteCount = results.incomplete.length;
  // passes + violations counts the rules that applied to the page. With none,
  // nothing was measured: no score and no grade, never an F.
  const applicable = passCount + failCount;
  const score = applicable === 0 ? null : Math.round((passCount / applicable) * 100);
  const grade = score === null ? null : score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';

  console.log(JSON.stringify({
    url: ${urlJs},
    ruleset: ${JSON.stringify(tag)},
    tags: ${JSON.stringify(tags)},
    score, grade,
    scored: score !== null,
    note: score === null ? 'not scored: no axe rule in these tags applied to this page' : null,
    pass_count: passCount,
    fail_count: failCount,
    incomplete_count: incompleteCount,
    violations: violations.map(v => ({
      id: v.id,
      description: v.description,
      help: v.help,
      impact: v.impact,
      nodes: v.nodes.length,
      tags: v.tags,
    })),
  }, null, 2));
  
  expect(violations.filter(v => v.impact === 'critical').length).toBe(0);
});`;

        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify({
              contract_id: contract.id,
              contract_version: contract.version,
              contract_status: contract.status,
              url,
              ruleset: tag,
              tags,
              brand_config: brandConfig,
              summary: 'axe-core requires a real DOM. This tool returns the contract checks + a Playwright script. Execute the script locally with @axe-core/playwright 4.13.0 to get the actual score.',
              checks: contract.verification.checks.map((c) => ({
                id: c.id,
                name: c.item,
                status: 'PENDING_EXECUTION',
              })),
              playwright_script: playwrightScript,
              install_command: brandConfig ? 'npm i -D @axe-core/playwright@4.13.0 axe-core@4.13.0' : 'npm i -D @axe-core/playwright@4.13.0',
              run_command: 'npx playwright test a11y-scan.spec.ts --reporter=line',
              provenance: 'axe-core 4.13.0 + W3C WCAG 2.2 + ACT Rules + designesy-core.v0.4.0 §6',
              priority: 'HIGH',
            }, null, 2),
          }],
        };
      },
    );

    // ── Tool 11: designesy_motion_score ───────────────────────────────────────
    // Runs the motion contract's ten checks (m01-m10) on one Lottie file. The
    // checks live in app/lib/motion-score.ts: each computes its own verdict under
    // its own id and the contract's name for that id. They used to be computed
    // here as a different list of ten and labelled with the contract's names by
    // array position, so every verdict sat under another check's name. The
    // contract is the one this deployment serves at /contracts/motion.json.
    server.registerTool(
      'designesy_motion_score',
      {
        ...mcpToolDisplay('designesy_motion_score'),
        description: 'Validate one Lottie animation file against the Designesy motion contract at https://www.designesy.org/contracts/motion.json: its ten checks (m01-m10), drawn from the Lottie spec v1.0.1 and the Designesy §16 Ten Non-Negotiable Motion Standards. Each check returns PASS, FAIL, WARN or SKIP under the contract\'s own name for its id: m01 the schema\'s top-level animation object (layer contents are not validated, so a clean file returns SKIP, not PASS), m02 the required fields (v, fr, ip, op, w, h, layers), m03 no deprecated 4.x Bodymovin version, m04 a markers array, m05 a meta object, m06 a reduced-motion path (a marker or slot named for it, or a meta note of an external prefers-reduced-motion wrapper), m07 keyframe easing (linear, ease and ease-in curves fail), m08 duration within 300 ms (longer returns WARN, since a justification cannot be read from a file), m09 layout-property animation and m10 keyboard-initiated motion (both SKIP: they concern the page that embeds the file). Use this to check that a motion asset is well formed and carries reduced-motion support. When NOT to use: for the motion CSS of a whole site, use designesy_score. Executable: fetches the URL or parses the inline JSON; no browser needed. Score: PASS=1, WARN=0.5, FAIL=0, SKIP is not scored; points / scored checks x 100. Returns JSON: { contract_id, contract_version, contract_status, url, lottie_version, layer_count, score (0-100), grade (A-F), pass_count, fail_count, warn_count, skip_count, scoring, checks[{id (m01-m10), name, status (PASS, FAIL, WARN or SKIP), detail}], ten_non_negotiable, provenance, validator_note }. Pass url to fetch a remote Lottie file, or lottie_file to validate an inline JSON string. Provide exactly one.',
        inputSchema: z.object({
          url: z.string().optional().describe('URL to a Lottie JSON file of up to 16 MiB. The tool fetches and validates it; a longer file fails with an error that names the limit.'),
          lottie_file: z.string().optional().describe('Raw Lottie JSON string to validate (alternative to url).'),
        }),
      },
      async ({ url, lottie_file }) => {
        const failure = (message: string, extra: Record<string, unknown> = {}) => ({
          ...jsonContent({ success: false, error: sanitizeErrorText(message), ...extra }),
          isError: true,
        });

        let lottieData: unknown = null;
        if (lottie_file) {
          try {
            lottieData = JSON.parse(lottie_file);
          } catch {
            return failure('Invalid JSON in lottie_file parameter');
          }
        } else if (url) {
          try {
            // SSRF-safe fetch with the read deadline and the 16 MiB read limit (readUrl above).
            const read = await readUrl(url, LOTTIE_READ_LIMIT, { 'Accept': 'application/json', 'User-Agent': `designesy-mcp/${MCP_SERVER_VERSION}` });
            if (!read.ok) return failure(`Fetch failed: ${read.status} ${read.statusText}`);
            lottieData = JSON.parse(read.text);
          } catch (e) {
            return failure(e instanceof Error ? e.message : String(e));
          }
        } else {
          return failure('Either url or lottie_file is required', { contract_id: motionContract.id, contract_version: motionContract.version });
        }

        if (lottieData === null || typeof lottieData !== 'object' || Array.isArray(lottieData)) {
          return failure('Lottie file is not a JSON object');
        }
        return jsonContent(scoreLottie(lottieData as Record<string, unknown>, motionContract, url || '(inline lottie_file)'));
      },
    );

    // ── Tool 12: designesy_drift_score ──────────────────────────────────────────
    // Scores a live URL for AI-generated UI drift — 12 checks against compiled
    // CSS detecting the four documented 2026 drift failure modes. No grade
    // without a contract (engine 2.0.0): designesy.org is graded under Strict
    // rules, any other host without a contract gets the 12 checks as findings
    // with score and grade null, and a supplied contract runs contract mode.
    server.registerTool(
      'designesy_drift_score',
      {
        ...mcpToolDisplay('designesy_drift_score'),
        description: `Score a live URL for AI-generated UI drift. Its 12 checks detect the four documented 2026 drift failure modes: token fabrication (var() references with no fallback to custom properties declared nowhere: not in a stylesheet, a <style> block or a style attribute), within-session drift (spacing/color/radius value variance), between-session amnesia (inconsistent font stacks, shadows, transitions), and silent breaking changes (z-index chaos, alias chains that end in an undeclared property). Use this when you need to verify whether a site (especially an AI-generated one) is drifting off its own declared token system. When NOT to use: for a full design-contract score, use designesy_score; for token-file format validation, use designesy_tokens_score. Executable: fetches the URL server-side, extracts all CSS (inline + linked stylesheets), parses custom property declarations (stylesheets, <style> blocks and style attributes) and var() references, runs 12 drift checks. No browser needed. No grade without a contract: designesy.org is graded under Strict rules without one; any other host without a contract returns the 12 drift checks as findings with score and grade null, mode "no-contract", scope "no-contract" and nullReason code "no_contract", plus designMd when the site publishes /DESIGN.md. Send a DESIGN.md or DTCG file as contract (content or url) to run contract mode and get a score and grade. scope "universal" is retired. Returns JSON: { ok, url, mode, scope, score (0-100 or null), grade (A-F or null), nullReason, designMd, contract, pass, warn, fail, skip, total, tokensExtracted, checks[{id, item, category, status, detail}] }. Results cached ~24h per URL in contract mode.`,
        inputSchema: z.object({
          url: z.string().optional().describe('URL to scan for drift. Defaults to https://www.designesy.org/ if not provided.'),
          contract: MCP_CONTRACT_INPUT.optional().describe('Your own design contract (a DESIGN.md or DTCG file): send exactly one of content or url to run contract mode and get a score and grade. Omit for Strict rules on designesy.org and findings only (no grade) on any other host.'),
        }),
      },
      async ({ url, contract }) => {
        const targetUrl = url || `${BASE_URL}/`;
        const res = await fetch(`${BASE_URL}/api/drift`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: targetUrl, ...(contract ? { contract } : {}) }),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => res.statusText);
          return {
            content: [{ type: 'text' as const, text: JSON.stringify({ success: false, error: sanitizeErrorText(`Drift API returned ${res.status}: ${errText}`), url: targetUrl }, null, 2) }],
            isError: true,
          };
        }
        const data = await res.json();
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
        };
      },
    );

    // ── Tool 13: designesy_readiness_score ───────────────────────────────────────
    // Scores a URL for design-system AI readiness — probes for machine-readable
    // artifacts (tokens, llms.txt, agent.json, MCP, DESIGN.md, sitemap, robots).
    // No grade without a contract (engine 2.0.0): designesy.org is graded under
    // Strict rules, any other host without a contract gets the 10 checks as
    // findings with score and grade null, and a supplied contract runs contract mode.
    server.registerTool(
      'designesy_readiness_score',
      {
        ...mcpToolDisplay('designesy_readiness_score'),
        description: 'Score a URL for design-system AI readiness, the 6th maturity axis (zeroheight 2026). 10 checks probe the target origin for machine-readable artifacts: DTCG token files, llms.txt, agent.json, MCP endpoint (tools/list), DESIGN.md, token $description, component schemas, sitemap.xml, robots.txt, and Open Graph/Twitter meta. Use this to verify whether a design system is the default context AI tools build from, or whether AI is silently working around it. When NOT to use: for full design-contract scoring, use designesy_score; for AI-drift detection, use designesy_drift_score. Executable: fetches the URL and probes the origin via HEAD/GET for each artifact. No browser needed. No grade without a contract: designesy.org is graded under Strict rules without one; any other host without a contract returns the 10 readiness checks as findings with score and grade null, mode "no-contract", scope "no-contract" and nullReason code "no_contract", plus designMd when the site publishes /DESIGN.md. Send a DESIGN.md or DTCG file as contract (content or url) to run contract mode and get a score and grade. scope "universal" is retired. Returns JSON: { ok, url, mode, scope, score (0-100 or null), grade (A-F or null), nullReason, designMd, contract, pass, warn, fail, total, checks[{id, item, category, status, detail}] }. Results cached ~24h per URL in contract mode.',
        inputSchema: z.object({
          url: z.string().optional().describe('URL to score for AI readiness. Defaults to https://www.designesy.org/ if not provided.'),
          contract: MCP_CONTRACT_INPUT.optional().describe('Your own design contract (a DESIGN.md or DTCG file): send exactly one of content or url to run contract mode and get a score and grade. Omit for Strict rules on designesy.org and findings only (no grade) on any other host.'),
        }),
      },
      async ({ url, contract }) => {
        const targetUrl = url || `${BASE_URL}/`;
        const res = await fetch(`${BASE_URL}/api/readiness`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: targetUrl, ...(contract ? { contract } : {}) }),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => res.statusText);
          return {
            content: [{ type: 'text' as const, text: JSON.stringify({ success: false, error: sanitizeErrorText(`Readiness API returned ${res.status}: ${errText}`), url: targetUrl }, null, 2) }],
            isError: true,
          };
        }
        const data = await res.json();
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
        };
      },
    );

    // ── Tool 14: designesy_guardrails ───────────────────────────────────────────
    // Emits a frozen build-contract bundle (DTCG tokens, Stylelint config,
    // AGENTS.md rules, component contract, anti-patterns, DESIGN.md) from a live URL.
    // `parts` returns only the named bundle files (app/lib/mcp-trim.ts): the full
    // bundle measured about 10 KB to about 500 KB across ten sites, and a client
    // that caps tool output cut designesy.org's 90 KB off.
    // No grade without a contract (engine 2.0.0): the bundle is still emitted
    // for every host; only the grade is withheld for an outside host without one.
    server.registerTool(
      'designesy_guardrails',
      {
        ...mcpToolDisplay('designesy_guardrails'),
        description: `Generate a frozen build-contract bundle for AI coding agents from any design system URL (the product layer). Ingests a site, extracts its :root tokens, and emits 6 outputs: (1) DTCG-format token file, (2) Stylelint config generated from token values, (3) AGENTS.md-format rules with token allowlist, (4) component contract with allowed prop patterns, (5) anti-pattern documentation, (6) DESIGN.md file (Google open spec, google-labs-code/design.md), the de-facto AI-readable design-context standard: YAML front matter plus a markdown body. Use this when you need to turn a design system into the file AI agents read and the lint that enforces it. When NOT to use: for design-contract scoring, use designesy_score; for token-file validation, use designesy_tokens_score; for drift detection, use designesy_drift_score. Executable: fetches the URL, extracts CSS + :root custom properties, generates the bundle. No browser needed. The bundle is still written for every host. No grade without a contract: designesy.org is graded under Strict rules without one; any other host without a contract returns the 6 emission checks as findings with score and grade null, mode "no-contract", scope "no-contract" and nullReason code "no_contract", plus designMd when the site publishes /DESIGN.md. Send a DESIGN.md or DTCG file as contract (content or url) to run contract mode and get a score and grade. scope "universal" is retired. The full bundle grows with the number of tokens a site declares: about 7 KB to about 530 KB of JSON on the 26 sites measured (about 110 KB for designesy.org). To trim it, pass parts, a list of bundle file names such as ["designMd"] or ["tokens", "lintConfig"]: the result keeps score, grade, counts and checks, and its bundle holds only those files, in the order asked. Valid parts: ${GUARDRAILS_PARTS.join(', ')}. A single part can still be large on a site with many tokens. An unknown name returns an error that lists the valid parts. Returns JSON: { ok, url, mode, scope, score (0-100, emission completeness, or null), grade (A-F or null), nullReason, designMd, contract, pass, warn, fail, total, tokensExtracted, bundle: { tokens, lintConfig, agentRules, componentContract, antiPatterns, designMd }, checks[{id, item, category, status, detail}] }; with parts it adds parts, and bundle holds only the named files. Results cached ~24h per URL in contract mode.`,
        inputSchema: z.object({
          url: z.string().optional().describe('URL to generate guardrails for. Defaults to https://www.designesy.org/ if not provided.'),
          parts: z.array(z.string()).optional().describe(`Optional: the bundle files to return, by name. Omit for the whole bundle. Valid parts: ${GUARDRAILS_PARTS.join(', ')}.`),
          contract: MCP_CONTRACT_INPUT.optional().describe('Your own design contract (a DESIGN.md or DTCG file): send exactly one of content or url to run contract mode and get a score and grade. Omit for Strict rules on designesy.org and findings only (no grade) on any other host.'),
        }),
      },
      async ({ url, parts, contract }) => {
        // Bad names are refused before the engine runs.
        let names: string[] | null = null;
        if (parts !== undefined) {
          const picked = guardrailsPartNames(parts);
          if ('error' in picked) return partsError(picked.error, picked.unknown);
          names = picked.names;
        }
        const targetUrl = url || `${BASE_URL}/`;
        const res = await fetch(`${BASE_URL}/api/guardrails`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: targetUrl, ...(contract ? { contract } : {}) }),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => res.statusText);
          return {
            content: [{ type: 'text' as const, text: JSON.stringify({ success: false, error: sanitizeErrorText(`Guardrails API returned ${res.status}: ${errText}`), url: targetUrl }, null, 2) }],
            isError: true,
          };
        }
        const data = await res.json();
        return jsonContent(names ? guardrailsParts(data, names) : data);
      },
    );

    // ── Tool 15: designesy_monitor_score ───────────────────────────────────────
    // Continuous design-drift monitor: re-runs the drift checks on a URL and
    // computes 10 governance checks (m01-m10) comparing the current run against
    // snapshot history supplied by the caller. Alerts come back in the result;
    // /api/monitor sends no email (retired in monitor contract 0.1.5) and this
    // handler forwards no `email`, so the tool is read-only (MCP_TOOL_ANNOTATIONS).
    // No grade without a contract (engine 2.0.0): designesy.org is graded under
    // Strict rules, any other host without a contract gets findings with score
    // and grade null, and a supplied contract runs contract mode.
    server.registerTool(
      'designesy_monitor_score',
      {
        ...mcpToolDisplay('designesy_monitor_score'),
        description: 'Score a URL for continuous design-drift governance, the temporal layer over the drift radar. Re-runs the 12 drift checks (d01-d12) on the URL and computes 10 monitor checks (m01-m10): history supplied, last run fresh, drift delta vs baseline, trend slope (3-run trajectory), new violations since last run, resolved since last run (the healing signal), score degradation threshold, token-set mutation, contract version drift, and alert delivered. Alerts come back in the result as alerts[]. No email is sent: email delivery was retired, so m10 is SKIP on every run and is not scored, and the email argument is deprecated and ignored. Pass a history array of prior snapshots (each call\'s currentSnapshot) to compute deltas; omit it for a first-run baseline. History is checked for shape and bounds (at most 1000 runs, a request of at most 512 KB). Use this to watch a design system over time: "weekly audits at cents per report" (Into Design Systems 2026). When NOT to use: for a single point-in-time drift check, use designesy_drift_score; for design-contract scoring, use designesy_score. Executable: fetches the URL, extracts CSS + :root tokens, runs checks, computes deltas. No browser needed. No grade without a contract: designesy.org is graded under Strict rules without one; any other host without a contract returns the monitor and drift checks as findings with score and grade null, mode "no-contract", scope "no-contract" and nullReason code "no_contract", no currentSnapshot, and the three score-based checks (m03, m04, m07) skipped. Send a DESIGN.md or DTCG file as contract (content or url) to run contract mode and get a score, grade and currentSnapshot. scope "universal" is retired. Returns JSON: { ok, url, mode, scope, score (0-100, governance health; SKIP is not scored; or null), grade (A-F or null), nullReason, designMd, contract, pass, warn, fail, total, currentSnapshot, baseline, previous, driftChecks, monitorChecks, alerts }. Results are cached ~24h per URL and history in contract mode: a repeat call with the same URL and history returns the cached run, with m02 measured again.',
        inputSchema: z.object({
          url: z.string().optional().describe('URL to monitor for drift. Defaults to https://www.designesy.org/ if not provided.'),
          email: z.string().optional().describe('Deprecated and ignored: email delivery was retired, so no email is sent and the address is not forwarded. Alerts come back in the result as alerts[].'),
          history: monitorHistorySchema.optional().describe('Prior snapshots for delta computation (currentSnapshot from earlier calls). Omit for a first-run baseline.'),
          contract: MCP_CONTRACT_INPUT.optional().describe('Your own design contract (a DESIGN.md or DTCG file): send exactly one of content or url to run contract mode and get a score and grade. Omit for Strict rules on designesy.org and findings only (no grade) on any other host.'),
        }),
      },
      async ({ url, history, contract }) => {
        const targetUrl = url || `${BASE_URL}/`;
        const res = await fetch(`${BASE_URL}/api/monitor`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: targetUrl, history: history || [], ...(contract ? { contract } : {}) }),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => res.statusText);
          return {
            content: [{ type: 'text' as const, text: JSON.stringify({ success: false, error: sanitizeErrorText(`Monitor API returned ${res.status}: ${errText}`), url: targetUrl }, null, 2) }],
            isError: true,
          };
        }
        const data = await res.json();
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
        };
      },
    );

    // ── Tool 16: designesy_compare ──────────────────────────────────────────────
    // The diff engine — fetches two URLs, extracts their :root token systems,
    // and produces a structured diff (added, removed, renamed, value-changed,
    // scale drift, contrast drift, structure delta, score delta).
    // No grade without a contract (engine 2.0.0): designesy.org on both sides is
    // graded under Strict rules, any pair with an outside host gets findings
    // with score and grade null, and a supplied contract runs contract mode.
    server.registerTool(
      'designesy_compare',
      {
        ...mcpToolDisplay('designesy_compare'),
        description: 'Diff two design systems from live URLs, token by token. Fetches both URLs in parallel, extracts their :root custom properties, and produces a structured diff across 8 dimensions: tokens added (in A not B), removed (in B not A), renamed (heuristic Levenshtein ≤ 2), value-changed (same name, different value), scale-stop-changed (spacing/radius/color scale steps), contrast-drift-per-pair (WCAG contrast ratio change for shared color tokens), structure-delta (token count + category distribution), and score-delta (runs /score on both URLs and diffs). Use this to answer "what changed between two design systems" or "how does our design system differ from a reference". When NOT to use: for single-site drift detection, use designesy_drift_score; for continuous monitoring, use designesy_monitor_score. Executable: fetches both URLs, extracts CSS + tokens, computes diff. No browser needed. No grade without a contract: designesy.org on both sides is graded under Strict rules without one; any pair with an outside host without a contract returns the 8 compare checks as findings with score and grade null, mode "no-contract", scope "no-contract" and nullReason code "no_contract", scoreDelta null, and designMd plus designMdB when each side publishes /DESIGN.md. Send a DESIGN.md or DTCG file as contract (content or url) to run contract mode and get a completeness grade, score and score delta. scope "universal" is retired. Returns JSON: { ok, urlA, urlB, mode, scope, score (0-100 or null), grade (A-F or null), nullReason, designMd, designMdB, contract, pass, warn, fail, total, tokensA, tokensB, added[], removed[], renamed[], valueChanged[], scaleDiff, structureDelta, contrastDrift[], scoreDelta, checks[] }. Results cached ~24h per URL pair in contract mode.',
        inputSchema: z.object({
          urlA: z.string().describe('First URL to compare (e.g. your design system).'),
          urlB: z.string().describe('Second URL to compare (e.g. a reference or competitor).'),
          contract: MCP_CONTRACT_INPUT.optional().describe('Your own design contract (a DESIGN.md or DTCG file): send exactly one of content or url to run contract mode and get a grade and score delta. Omit for Strict rules when both hosts are designesy.org and findings only (no grade) otherwise.'),
        }),
      },
      async ({ urlA, urlB, contract }) => {
        const res = await fetch(`${BASE_URL}/api/compare`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ urlA, urlB, ...(contract ? { contract } : {}) }),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => res.statusText);
          return {
            content: [{ type: 'text' as const, text: JSON.stringify({ success: false, error: sanitizeErrorText(`Compare API returned ${res.status}: ${errText}`), urlA, urlB }, null, 2) }],
            isError: true,
          };
        }
        const data = await res.json();
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
        };
      },
    );

    // ── Tool 17: designesy_report ───────────────────────────────────────────────
    // The synthesis capstone — fetch one URL, fire score + drift + readiness
    // in parallel, and produce a unified report. No contract field: /api/report
    // accepts only a URL, and no grade without a contract applies across the
    // synthesis (designesy.org is graded; any other host gets baseline findings,
    // noContract true and no composite grade).
    //
    // MCP Apps (SEP-1865, ext io.modelcontextprotocol/ui): declares a UI
    // resource at ui://designesy/report-app so Apps-capable hosts (Claude
    // Desktop, Cursor v2.6+, VS Code, Goose) render an interactive dashboard
    // inline instead of dumping JSON. The dashboard HTML is served by
    // /api/report/app?url=... — a self-contained HTML5 document that bundles
    // its own JS, calls back via postMessage for re-runs, and works as a
    // standalone browser URL for hosts that don't support Apps yet.
    //
    // The tool still returns the full JSON payload as text content so legacy
    // clients (no Apps support) get the same data they always did. Apps-aware
    // clients ignore the text and render the UI resource instead.
    server.registerTool(
      'designesy_report',
      {
        ...mcpToolDisplay('designesy_report'),
        description: `Generate a unified design-intelligence report for a single URL, the synthesis capstone. Fires /score (the full ${ENGINE_CHECK_COUNT}-check Strict score on designesy.org, the ${BASELINE_IDS.length} baseline checks when no contract is sent), /drift (12-check drift radar), and /readiness (10-check AI readiness) in parallel, then computes a weighted composite: score × 0.5 + drift × 0.3 + readiness × 0.2. One input, one output. No grade without a contract: designesy.org is held to its own contract and gets the composite score and grade; any other host sends no contract, so the report returns the baseline findings with noContract true, no compositeScore or compositeGrade, and drift and readiness sub-results in mode "no-contract" with nullReason code "no_contract" and score and grade null. This tool takes no contract field (the report route accepts only a URL); use designesy_score with a contract to grade a site against its own DESIGN.md or DTCG file. Use this when you need a single holistic assessment instead of three separate scans, or when sharing a design-intelligence verdict (the report is the most shareable surface). When NOT to use: for just the audit score, use designesy_score; for just drift, use designesy_drift_score; for just AI readiness, use designesy_readiness_score. Executable: fires 3 internal APIs in parallel, each fetches the target URL. No browser needed. The full result is large: about 75 to 100 KB of JSON on the ten sites measured, on the order of 20,000 tokens or more, because it carries each engine's whole result beside the merged check list. To trim it, pass detail "summary": the same keys with fewer rows, about 4 to 31 KB on the same sites. It keeps the composite, the totals, each engine's score, grade and counts, and only the checks and synthesis entries that did not PASS; omitted counts what was left out. detail "full" (the default) returns everything. Returns JSON: { ok, url, noContract (true when no contract was sent), compositeScore (0-100, contract mode only), compositeGrade (A-F, contract mode only), score { sub-result }, drift { sub-result }, readiness { sub-result }, totalChecks, totalPass, totalWarn, totalFail, totalSkip, totalManual, checks[] (all checks across all engines, tagged with engine), synthesis[] (8 synthesis checks verifying the report ran correctly), appUrl (standalone interactive dashboard URL) }; with detail "summary" it adds detail and omitted. Results cached ~24h per URL. MCP Apps: hosts that support io.modelcontextprotocol/ui render an interactive dashboard inline; others get the JSON plus an appUrl link.`,
        inputSchema: z.object({
          url: z.string().describe('Public URL to generate a design-intelligence report for.'),
          detail: z.enum(REPORT_DETAILS).optional().describe('Optional: "full" (the default) returns everything; "summary" returns the composite, the totals, each engine\'s score, grade and counts, and only the checks that did not PASS.'),
        }),
        // MCP Apps (SEP-1865) — declare the UI resource. Apps-capable hosts
        // fetch ui://designesy/report-app (served by /api/report/app) and
        // render it inline. visibility:["model"] keeps the tool callable by
        // the agent; the app can also call it via postMessage.
        _meta: {
          ui: {
            resourceUri: 'ui://designesy/report-app',
            visibility: ['model', 'app'],
          },
        },
      },
      async ({ url, detail }) => {
        const res = await fetch(`${BASE_URL}/api/report`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url }),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => res.statusText);
          return {
            content: [{ type: 'text' as const, text: JSON.stringify({ success: false, error: sanitizeErrorText(`Report API returned ${res.status}: ${errText}`), url }, null, 2) }],
            isError: true,
          };
        }
        const data = await res.json();
        // Attach the standalone app URL so non-Apps clients can still open
        // the interactive dashboard in a browser. Apps-aware hosts ignore
        // this — they render the ui:// resource inline.
        const payload = { ...data, appUrl: `${BASE_URL}/api/report/app?url=${encodeURIComponent(url)}` };
        // detail "summary" (app/lib/mcp-trim.ts): the full report measured about
        // 75 to 100 KB across ten sites, and a client that caps tool output cut
        // designesy.org's 100 KB off.
        return jsonContent(detail === 'summary' ? reportSummary(payload) : payload);
      },
    );

    // ── UI Resource: ui://designesy/report-app (MCP Apps, SEP-1865) ────────────
    // Apps-capable hosts fetch this resource via resources/read when they
    // render the designesy_report tool's UI. The resource returns the same
    // self-contained HTML5 dashboard served by /api/report/app — we fetch
    // it internally so the host gets it over the MCP channel (no cross-
    // origin fetch from the host). The iframe then calls back via
    // postMessage to re-run reports on new URLs.
    server.registerResource(
      'report-app',
      'ui://designesy/report-app',
      {
        title: 'Designesy Report Dashboard',
        description: 'Interactive design-intelligence report dashboard: composite grade where a contract is present, or baseline findings with no grade, sub-engine scores, and check-by-check breakdown with tabbed navigation. The synthesis capstone rendered inline.',
        mimeType: 'text/html;profile=mcp-app',
        // CSP for the sandboxed iframe. The dashboard bundles its own JS
        // inline (script-src 'self' 'unsafe-inline') and fetches only the
        // designesy.org /api/report endpoint (connect-src 'self'). No
        // external resources, no frames, no plugins.
        _meta: {
          ui: {
            csp: {
              connectDomains: ['https://www.designesy.org'],
              resourceDomains: ['https://www.designesy.org'],
              frameDomains: [],
              baseUriDomains: ['https://www.designesy.org'],
            },
          },
        },
      },
      async () => {
        // Build the dashboard HTML directly via the shared lib — no self-
        // fetch round-trip. The HTML is identical to what /api/report/app
        // serves. No url param here: the dashboard reads its initial URL
        // from the tool call result pushed by the host via postMessage.
        const html = buildReportAppHtml('', BASE_URL);
        return {
          contents: [
            {
              uri: 'ui://designesy/report-app',
              text: html,
              mimeType: 'text/html;profile=mcp-app',
            },
          ],
        };
      },
    );
  },
  {
    // Stateless 2026-07-28: server identity reported via server/discover.
    serverInfo: {
      name: 'designesy',
      version: MCP_SERVER_VERSION,
    },
    // Returned as the server's instructions in the initialize and discover
    // responses: where to start, so an assistant can choose between the
    // scoring tools. Directory readiness scores this (ConnectorCrew, 2026-12-29).
    instructions: `Start with designesy_score to check a URL against its design contract. Use designesy_report for the full picture: score, drift, and AI readiness in one result. Call designesy_contract when you need the canonical design-system rules or tokens.`,
    verboseLogs: true,
  },
);

// ── Protocol compatibility shim ───────────────────────────────────────────────
//
// The SDK's modern path (2026-07-28) strictly requires:
//   1. MCP-Protocol-Version header naming a modern revision (2026-07-28)
//   2. A _meta envelope with keys io.modelcontextprotocol/protocolVersion and
//      io.modelcontextprotocol/clientCapabilities
//
// io.modelcontextprotocol/clientInfo is optional. The 2026-07-28 schema
// declares it `"io.modelcontextprotocol/clientInfo"?: Implementation;` with
// "Clients SHOULD include this field on every request unless specifically
// configured not to do so", and the SDK accepts a request without it. This shim
// used to require it as well, so a request that left it out had its header
// stripped while its body still named 2026-07-28, and the SDK answered 400
// -32020 "the required MCP-Protocol-Version header is absent" to a client that
// had sent the header.
//
// Clients that send the modern header but don't form the envelope correctly
// (missing _meta, using bare key names like "protocolVersion" instead of the
// io.modelcontextprotocol/ prefixed names, or omitting clientCapabilities)
// get a hard 400 rejection from the modern path.
//
// This shim intercepts those requests BEFORE they reach the SDK handler and
// downgrades them to the legacy stateless path by stripping the modern header.
// The legacy path supports all protocol versions (2025-06-18 through
// 2026-07-28) and doesn't require the envelope — it uses the 2025-era
// initialize handshake instead.
//
// Stripping the header rescues a body whose _meta does not name
// io.modelcontextprotocol/protocolVersion. A body whose _meta names it but
// leaves out clientCapabilities is still answered 400 by the SDK, -32602
// "Invalid _meta envelope for protocol revision 2026-07-28:
// io.modelcontextprotocol/clientCapabilities: missing": the body itself
// still claims 2026-07-28, with the header or without it.
//
// Requests with a properly-formed envelope pass through untouched.
// Requests with no MCP-Protocol-Version header pass through untouched
// (the SDK classifies them as legacy automatically).

const MODERN_PROTOCOL_VERSION = '2026-07-28';
const META_PROTOCOL_VERSION_KEY = 'io.modelcontextprotocol/protocolVersion';
const META_CLIENT_CAPABILITIES_KEY = 'io.modelcontextprotocol/clientCapabilities';

/**
 * Checks whether a JSON-RPC request body carries a valid modern-era _meta envelope.
 * Returns true only if _meta exists and contains both required keys.
 */
function hasValidModernEnvelope(body: unknown): boolean {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return false;
  const params = (body as { params?: unknown }).params;
  if (typeof params !== 'object' || params === null || Array.isArray(params)) return false;
  const meta = (params as Record<string, unknown>)._meta;
  if (typeof meta !== 'object' || meta === null || Array.isArray(meta)) return false;
  const m = meta as Record<string, unknown>;
  return META_PROTOCOL_VERSION_KEY in m && META_CLIENT_CAPABILITIES_KEY in m;
}

/**
 * Pre-processes a POST request to downgrade modern-header-without-envelope
 * requests to the legacy path. Strips the MCP-Protocol-Version header so
 * the SDK classifies the request as legacy (no-claim) and routes it to the
 * stateless fallback, which supports all protocol versions.
 */
async function compatibilityShim(request: Request): Promise<Response> {
  const protocolVersionHeader = request.headers.get('mcp-protocol-version');

  // Only intercept POSTs with the modern protocol version header.
  // All other requests (GET, no header, old header) pass through untouched.
  if (
    request.method !== 'POST' ||
    !protocolVersionHeader ||
    protocolVersionHeader !== MODERN_PROTOCOL_VERSION
  ) {
    return handler(request);
  }

  // Read the body once. We must reconstruct a fresh Request afterward because
  // consuming the body via .text() disturbs the original Request — the SDK
  // can't read it again. We always build from request.url (not from `request`)
  // to avoid the "disturbed body" TypeError on Vercel's Node.js runtime.
  const bodyText = await request.text();
  const headers = new Headers(request.headers);

  let body: unknown;
  let parseFailed = false;
  try {
    body = bodyText.length > 0 ? JSON.parse(bodyText) : undefined;
  } catch {
    parseFailed = true;
    body = undefined;
  }

  // If the body has a valid modern envelope, pass through untouched.
  // Build a fresh Request with the original headers (including the modern
  // protocol version header) so the SDK's modern path handles it correctly.
  if (!parseFailed && hasValidModernEnvelope(body)) {
    const response = await handler(new Request(request.url, {
      method: 'POST',
      headers,
      body: bodyText,
    }));
    response.headers.set('X-MCP-Shim', 'passthrough-modern');
    return response;
  }

  // The request has the modern header but lacks a valid envelope (or JSON
  // was unparseable). Strip the MCP-Protocol-Version header so the SDK
  // classifies this as a legacy request (no-claim) and routes it to the
  // stateless fallback. The legacy path accepts all protocol versions and
  // doesn't require the envelope — it uses the 2025-era initialize handshake.
  headers.delete('mcp-protocol-version');

  const response = await handler(new Request(request.url, {
    method: 'POST',
    headers,
    body: bodyText,
  }));
  response.headers.set('X-MCP-Shim', 'downgraded-to-legacy');
  return response;
}

// Stateless protocol: GET (discover/stream) and POST (requests).
// No DELETE — there are no sessions to close.
// F7 usage counters (lib/usage.ts): count each tools/call by tool name. The body
// is read once here and handed on in a fresh Request, as the shim above does,
// because a consumed body cannot be read again on Vercel's Node.js runtime.
// A request whose params fail the protocol schema is answered -32602 naming the
// field, where the SDK answers -32603 with its raw issue list
// (lib/mcp-invalid-params.ts); every other answer passes through unchanged.
async function countedPost(request: Request): Promise<Response> {
  if (request.method !== 'POST') return compatibilityShim(request);
  const bodyText = await request.text();
  for (const name of toolCallNames(bodyText)) {
    after(() => recordUsage(`mcp:${name}`, request));
  }
  const response = await compatibilityShim(new Request(request.url, {
    method: 'POST',
    headers: new Headers(request.headers),
    body: bodyText,
  }));
  return answerInvalidParams(response, bodyText);
}

export { handler as GET, countedPost as POST };