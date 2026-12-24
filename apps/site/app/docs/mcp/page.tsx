import type { Metadata } from 'next';
import { RouteLink } from '../../lib/route-link';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { ENGINE_CHECK_COUNT, ENGINE_SCORED_CHECK_COUNT, ENGINE_MANUAL_CHECK_COUNT, ENGINE_VERSION } from '../../lib/check-definitions';
import { BASELINE_IDS } from '../../lib/own-contract/baseline';
import { FIDELITY_IDS } from '../../lib/own-contract/formula';
import { openIndex } from '../../lib/open-index';
import { LEADERBOARD_ENGINE_VERSION } from '../../leaderboard/seed';
import { CURSOR_MCP_DEEPLINK } from '../../lib/agent-plugin';
import selfReportRaw from '../self-report.json';
import '../docs.css';

export const metadata: Metadata = pageMeta({
  title: 'MCP server',
  description:
    'Designesy design intelligence over MCP: Streamable HTTP at https://www.designesy.org/api/mcp. Seventeen tools + one MCP App (interactive report dashboard), agent-plugins.org 1.0 bundle, universal verification SKILL.md, and OpenAPI 3.1 spec. Connect Claude, Cursor, Antigravity, Codex, ChatGPT, VS Code, or ZCode.',
  path: '/docs/mcp',
  ogTitle: 'MCP server · Designesy',
  ogDescription:
    'Streamable HTTP endpoint with 17 design-intelligence tools + an MCP App, portable agent plugin zip, universal verify SKILL.md, and one-click Cursor install.',
  twitterDescription: 'Designesy MCP server · designesy.org/docs/mcp',
});

const ENDPOINT = 'https://www.designesy.org/api/mcp';

// The contract-score card reads designesy.org's own reading from
// self-report.json, which a hand-run re-score writes from the live engine
// (scripts/rescore-leaderboard.mjs), in the same run that records the engine
// version in seed.ts. It used to print every scored check as PASS, derived
// from the registry, while the engine returned 40 PASS and 1 WARN.
type ScoreReading = { score: number; grade: string; pass: number; warn: number; fail: number; skip?: number; checks: number | null };
const SELF = (selfReportRaw as { generatedAt: string; engines: { score: ScoreReading } } | null) ?? null;
const SELF_SCORE = SELF?.engines.score ?? null;

const TOOLS = [
  {
    name: 'designesy_catalog',
    kind: 'Read-only',
    desc: `The full package catalog: ${openIndex.packages.length} published packages (contracts, kits, labs, reviews, tools) with versions, URLs, statuses, standing rules, and machine exports.`,
    args: 'none',
    source: '/open.json',
  },
  {
    name: 'designesy_contract',
    kind: 'Read-only',
    desc: 'The design-system contract ' + CONTRACT_VERSION + ': tokens, motion, acoustic, takt, cadence, typography, components, verification, open tensions. The full contract is the largest of the published documents the server returns; pass sections, a list of top-level keys, to get only those parts. An unknown key returns the list of valid keys.',
    args: 'sections?: string[], section?: string (older single-key form)',
    source: '/contracts/design-system.json',
  },
  {
    name: 'designesy_design_review',
    kind: 'Read-only',
    desc: 'The Design Review rubric as reference data: 8 dimensions, output format, verification checklist, anti-patterns. Pass artifact, purpose, context or rules to have them recorded beside the rubric. The copy-ready prompt from the kit stays on the kit page, and the result links to it.',
    args: 'artifact?, purpose?, context?, rules?',
    source: '/kits/design-review.json',
  },
  {
    name: 'designesy_skill_md',
    kind: 'Read-only',
    desc: 'The SKILL.md agent-skill export of the contract (behavioral rules, tokens, anti-patterns, verification) as reference data, with the markdown in content, ready to save into .agents/skills/.',
    args: 'none',
    source: '/contracts/skill',
  },
  {
    name: 'designesy_agent_json',
    kind: 'Read-only',
    desc: 'The /.well-known/agent.json discovery document as reference data: identity, authority, discovery endpoints, packages, machine exports, permission policy, cite templates. The ingest steps written for agents are left out and named; the published file keeps them.',
    args: 'none',
    source: '/.well-known/agent.json',
  },
  {
    name: 'designesy_llms_txt',
    kind: 'Read-only',
    desc: 'The short brief as reference data: canonical links, topics, package list, machine exports, standing rules, contact. The ingest steps written for agents are left out and named; the published file keeps them.',
    args: 'none',
    source: '/llms.txt',
  },
  {
    name: 'designesy_llms_full_txt',
    kind: 'Read-only',
    desc: 'The full brief as reference data: authority, discovery endpoints, all packages, standing rules, anti-patterns. The ingest protocol and the paste-ready agent prompt are left out and named; both stay in the published file.',
    args: 'none',
    source: '/llms-full.txt',
  },
  {
    name: 'designesy_score',
    kind: 'Executable',
    desc: `Check a live URL against its own design contract. With a contract (a DESIGN.md or DTCG file) it runs ${FIDELITY_IDS.length} fidelity checks against your contract and ${BASELINE_IDS.length} baseline checks that read no contract, returning contract fidelity, baseline, and a re-runnable receipt. Without a contract it returns the ${BASELINE_IDS.length} baseline checks as findings, with score and grade null; designesy.org is held to its own contract automatically. The registry holds ${ENGINE_CHECK_COUNT} checks (${ENGINE_SCORED_CHECK_COUNT} automated, ${ENGINE_MANUAL_CHECK_COUNT} browser-manual). Browser-only checks (Core Web Vitals, viewport overflow, sound toggle) return MANUAL; run the full audit (/api/score/audit) to resolve them. Checks that do not apply to the site (no tokens, no buttons, no DESIGN.md) return SKIP (does not apply).`,
    args: `url?: string (defaults to designesy.org), format?: designesy, canonical, review or google, contract?: DESIGN.md or DTCG file (${FIDELITY_IDS.length} fidelity checks); omit for the ${BASELINE_IDS.length} baseline checks (scope universal deprecated)`,
    source: '/api/score',
  },
  {
    name: 'designesy_tokens_score',
    kind: 'Executable',
    desc: 'Validate a design token file against W3C DTCG 2025.10 format. Fetches from a URL (a file of up to 4 MiB) or accepts raw JSON. Runs 10 conformance checks (t01-t10): $schema, token groups, $type, $value, structured color format, standard types, custom extensions, dimension units, naming hierarchy, deprecated patterns. Returns score, grade, and per-check breakdown. A check that cannot apply returns SKIP and is left out of the score.',
    args: 'url?: string, dtcg_file?: string',
    source: '/contracts/tokens.json',
  },
  {
    name: 'designesy_a11y_score',
    kind: 'Framework',
    desc: 'Accessibility verification framework for WCAG 2.2 AA via axe-core 4.13.0. Returns 11 conformance checks (a01-a11) + a Playwright script template (axe-core needs a real DOM, cannot run server-side). The agent runs the script locally with @axe-core/playwright. Optional config JSON enables brand customization via axe.configure().',
    args: 'url: string, ruleset?: string, config?: string',
    source: '/contracts/a11y.json',
  },
  {
    name: 'designesy_motion_score',
    kind: 'Executable',
    desc: 'Validate a Lottie animation file against the motion contract: its ten checks (m01-m10), drawn from Lottie spec v1.0.1 and Designesy section 16 Ten Non-Negotiable Motion Standards, each under its own name. Fetches from a URL (a file of up to 16 MiB) or accepts raw JSON. The checks: the schema\'s top-level animation object, required fields, no deprecated 4.x version, a markers array, a meta object, a reduced-motion path, keyframe easing, duration within 300 ms, and two that concern the embedding page (layout-property animation, keyboard-initiated motion), which return SKIP for a file.',
    args: 'url?: string, lottie_file?: string',
    source: '/contracts/motion.json',
  },
  {
    name: 'designesy_drift_score',
    kind: 'Executable',
    desc: 'Score a live URL for AI-generated UI drift. Its 12 checks look for four drift patterns the drift contract names: token fabrication (var() references with no fallback to custom properties declared nowhere: not in a stylesheet, a <style> block or a style attribute), within-session drift (spacing/color/radius value variance), between-session amnesia (inconsistent font stacks, shadows, transitions), and silent breaking changes (z-index chaos, alias chains that end in an undeclared property). Fetches the URL, extracts all CSS, parses custom property declarations and var() references. No grade without a contract: designesy.org is graded under Strict rules without one, and any other host without a contract returns the 12 checks as findings with score and grade null, mode "no-contract" and reason no_contract. Send a DESIGN.md or DTCG file as contract to run contract mode and get a score and grade.',
    args: 'url?: string (defaults to designesy.org), contract?: DESIGN.md or DTCG file (contract mode; omit for findings only on any host other than designesy.org)',
    source: '/api/drift',
  },
  {
    name: 'designesy_readiness_score',
    kind: 'Executable',
    desc: 'Score a URL for design-system AI readiness, the 6th maturity axis (zeroheight 2026). 10 checks probe the target origin for machine-readable artifacts: DTCG token files, llms.txt, agent.json, MCP endpoint (tools/list), DESIGN.md, token $description, component schemas, sitemap.xml, robots.txt, and Open Graph/Twitter meta. No grade without a contract: designesy.org is graded under Strict rules without one, and any other host without a contract returns the 10 checks as findings with score and grade null, mode "no-contract" and reason no_contract. Send a DESIGN.md or DTCG file as contract to run contract mode and get a score and grade.',
    args: 'url?: string (defaults to designesy.org), contract?: DESIGN.md or DTCG file (contract mode; omit for findings only on any host other than designesy.org)',
    source: '/api/readiness',
  },
  {
    name: 'designesy_guardrails',
    kind: 'Executable',
    desc: 'Generate a frozen build-contract bundle for AI coding agents from any design system URL (the product layer). Ingests a site, extracts its :root tokens, and emits 6 outputs: DTCG-format token file, Stylelint config, AGENTS.md rules, component contract, anti-pattern documentation, and DESIGN.md (Google open spec). 6 emission checks verify bundle completeness. The bundle is still written for every host. No grade without a contract: designesy.org is graded under Strict rules without one, and any other host without a contract returns the 6 checks as findings with score and grade null, mode "no-contract" and reason no_contract. Send a DESIGN.md or DTCG file as contract to run contract mode and get a score and grade. The full bundle grows with the site\'s token count, from about 7 KB to about 530 KB of JSON; pass parts to get only the files you need.',
    args: 'url?: string (defaults to designesy.org), parts?: string[] (tokens, lintConfig, agentRules, componentContract, antiPatterns, designMd), contract?: DESIGN.md or DTCG file (contract mode; omit for findings only on any host other than designesy.org)',
    source: '/api/guardrails',
  },
  {
    name: 'designesy_monitor_score',
    kind: 'Executable',
    desc: 'Score a URL for continuous design-drift governance, the temporal layer over the drift radar. Re-runs the 12 drift checks and computes 10 monitor checks: history supplied, last run fresh, drift delta vs baseline, trend slope, new violations, resolved since last run, score degradation threshold, token-set mutation, contract version drift, and alert delivered. Alerts come back in the result as alerts[]; email delivery was retired, so m10 is SKIP on every run and is not scored, and an email argument is ignored. Pass a history array of prior snapshots to compute deltas. For a notification, run it on your own schedule and pass alerts[] to your own channel. No grade without a contract: designesy.org is graded under Strict rules without one, and any other host without a contract returns the checks as findings with score and grade null, mode "no-contract", no currentSnapshot, and the three score-based checks skipped. Send a DESIGN.md or DTCG file as contract to run contract mode and get a score and grade.',
    args: 'url?: string, history?: Snapshot[] (omit for first-run baseline), email?: string (deprecated, ignored), contract?: DESIGN.md or DTCG file (contract mode; omit for findings only on any host other than designesy.org)',
    source: '/api/monitor',
  },
  {
    name: 'designesy_compare',
    kind: 'Executable',
    desc: 'Diff two design systems from live URLs, token by token. Fetches both URLs in parallel, extracts their :root custom properties, and produces a structured diff across 8 dimensions: tokens added, removed, renamed (Levenshtein ≤ 2), value-changed, scale-stop-changed, contrast-drift-per-pair (WCAG ratio), structure-delta (token count + category distribution), and score-delta (runs /score on both URLs). Use this to answer "what actually changed between two design systems" or "how does our design system differ from a reference". No grade without a contract: designesy.org on both sides is graded under Strict rules without one, and any pair with an outside host returns the 8 checks as findings with score and grade null, mode "no-contract" and scoreDelta null. Send a DESIGN.md or DTCG file as contract to run contract mode and get a grade and score delta.',
    args: 'urlA: string (first URL), urlB: string (second URL), contract?: DESIGN.md or DTCG file (contract mode; omit for findings only unless both hosts are designesy.org)',
    source: '/api/compare',
  },
  {
    name: 'designesy_report',
    kind: 'Executable · MCP App',
    desc: `Generate a unified design-intelligence report for a single URL, the synthesis capstone. Fires /score (${ENGINE_CHECK_COUNT}-check audit), /drift (12-check drift radar), and /readiness (10-check AI readiness) in parallel, then computes a weighted combined score: score × 0.5 + drift × 0.3 + readiness × 0.2. One input, one output. No grade without a contract: designesy.org is held to its own contract and gets the combined score and grade; any other host sends no contract, so the report returns the baseline findings with noContract true, no compositeScore or compositeGrade, and drift and readiness sub-results in mode "no-contract" with nullReason code "no_contract" and score and grade null. This tool takes no contract field; use designesy_score with a contract to grade a site against its own DESIGN.md or DTCG file. Use this when you need one combined assessment across all three engines, or when sharing a design-intelligence verdict. MCP App: hosts that support io.modelcontextprotocol/ui (Claude Desktop, Cursor v2.6+, VS Code, Goose) render an interactive dashboard inline: grade dial where a contract is present (or a findings-only notice), sub-engine cards, tabbed check breakdown. Legacy clients get the JSON payload plus an appUrl link to the standalone dashboard. The full payload runs to about 75 to 100 KB of JSON; detail "summary" keeps the combined score, each engine\'s score and grade, the totals and only the checks that did not PASS.`,
    args: 'url: string, detail?: "summary" | "full" (default "full")',
    source: '/api/report + /api/report/app',
  },
];

const CLIENT_CONFIGS = [
  {
    client: 'Claude Code (CLI)',
    file: '.mcp.json (project root, shared)\n~/.claude.json (your own; claude mcp add writes here for this project, add --scope user for every project)',
    config: `{
  "mcpServers": {
    "designesy": {
      "type": "http",
      "url": "${ENDPOINT}"
    }
  }
}`,
    note: 'Claude Code (the CLI agent) supports Streamable HTTP natively via type: "http". Or skip the JSON: claude mcp add --transport http designesy ' + ENDPOINT + '. This is separate from Claude Desktop (below).',
  },
  {
    client: 'Cursor',
    file: '.cursor/mcp.json (project) or ~/.cursor/mcp.json (global)',
    deeplink: CURSOR_MCP_DEEPLINK,
    deeplinkLabel: 'Add to Cursor',
    config: `{
  "mcpServers": {
    "designesy": {
      "url": "${ENDPOINT}"
    }
  }
}`,
    note: 'Cursor supports Streamable HTTP directly: click Add to Cursor for one-click install, or provide url in mcp.json. No type field needed.',
  },
  {
    client: 'Antigravity',
    file: '~/.gemini/antigravity/mcp_config.json',
    config: `{
  "mcpServers": {
    "designesy": {
      "serverUrl": "${ENDPOINT}"
    }
  }
}`,
    note: 'Antigravity connects directly to Streamable HTTP endpoints using serverUrl. Pair with /skills/verify/SKILL.md in your workspace skills folder.',
  },
  {
    client: 'OpenAI Codex',
    file: 'CLI command or ~/.codex/config.toml',
    config: `codex mcp add designesy --url ${ENDPOINT}`,
    note: 'Codex supports Streamable HTTP MCP servers directly via codex mcp add. You can also import the portable plugin bundle from /plugins/designesy/designesy-plugin.zip.',
  },
  {
    client: 'ChatGPT Apps and Connectors',
    file: 'Settings -> Apps and Connectors -> Create connector',
    config: `MCP Server URL: ${ENDPOINT}
Authentication: None (public read-only)`,
    note: 'Add the public Streamable HTTP endpoint directly with no OAuth handshake or API key. For Custom GPT Actions, point at https://www.designesy.org/openapi.json.',
  },
  {
    client: 'ZCode',
    file: '.zcode MCP config (User or Workspace scope)',
    config: `{
  "mcpServers": {
    "designesy": {
      "url": "${ENDPOINT}"
    }
  }
}`,
    note: 'ZCode supports HTTP, SSE, and stdio. Add via Settings → MCP Servers (type: HTTP), or paste this JSON in full config mode.',
  },
  {
    client: 'VS Code + Copilot',
    file: '.vscode/mcp.json',
    config: `{
  "servers": {
    "designesy": {
      "type": "http",
      "url": "${ENDPOINT}"
    }
  }
}`,
    note: 'VS Code with GitHub Copilot supports HTTP MCP servers. Use the top-level "servers" key. VS Code tries Streamable HTTP first and falls back to SSE.',
  },
  {
    client: 'Claude Desktop (stdio bridge or custom connector)',
    file: '~/Library/Application Support/Claude/claude_desktop_config.json (macOS)\n%APPDATA%\\Claude\\claude_desktop_config.json (Windows)',
    config: `{
  "mcpServers": {
    "designesy": {
      "command": "npx",
      "args": ["mcp-remote@latest", "${ENDPOINT}"]
    }
  }
}`,
    note: 'Claude Desktop\'s JSON config is stdio-only: a url field silently deletes the entire mcpServers block (bug #37286). Use the mcp-remote npm package as a stdio bridge. Alternatively, add the server via Settings → Connectors → Add custom connector (no JSON editing, supports public HTTPS directly).',
  },
];

const RELATED = [
  { href: '/docs', title: 'Docs · orientation', meta: 'Mission, principles, architecture, public voice' },
  { href: '/open', title: 'Open design intelligence', meta: 'Human index and machine feed of portable packages' },
  { href: '/open.json', title: 'open.json', meta: 'Machine catalog: the same data the MCP server serves' },
  {
    href: '/contracts/design-system',
    title: 'Design system contract',
    meta: CONTRACT_VERSION + ': the contract behind designesy_contract',
  },
];

export default function McpDocsPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="surface-page">
        <section className="surface-header fade-up">
          <p className="surface-eyebrow" data-scramble>Integration surface</p>
          <h1 className="surface-title" data-scramble>MCP server</h1>
          <p className="surface-lede">
            Designesy design intelligence over the Model Context Protocol:
            seventeen tools, one endpoint, one MCP App, no wrapper.
          </p>
          <p className="surface-note">
            The Designesy MCP server runs natively on the same Vercel project
            as this site. It speaks the 2026-07-28 Streamable HTTP spec:
            stateless, no sessions, no handshake. Any MCP-compatible client
            can connect.
          </p>
          <AgentActions mdPath="/docs/mcp.md" label="the MCP documentation" />
        </section>

        <section className="doctrine-section fade-up">
          <div className="definition">
            <p className="definition-label">Endpoint</p>
            <p>
              <code>{ENDPOINT}</code>
            </p>
          </div>
          <div className="definition">
            <p className="definition-label">Transport</p>
            <p>
              Streamable HTTP · POST · JSON or SSE response · stateless
            </p>
          </div>
          <div className="definition">
            <p className="definition-label">Registry</p>
            <p>
              <code>io.github.LE-VAI/designesy-org</code> on <code>registry.modelcontextprotocol.io</code>
            </p>
          </div>
        </section>

        <section className="doctrine-section fade-up">
          {/* Left-aligned like every other card: the copy starts 20px in, on
              the card's own edge, and the link sits under it at the same
              edge (centred, the copy started 274px further in than the
              definitions above it). */}
          <div
            className="surface-card mcp-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              justifyContent: 'flex-start',
              gap: 'var(--space-8)',
            }}
          >
            <div>
              <p className="definition-label" style={{ marginBottom: '0.25rem' }}>
                Published on the MCP Registry
              </p>
              <p className="surface-note" style={{ margin: 0 }}>
                Discoverable by any MCP-compatible client. Search{' '}
                <code>designesy</code> on the registry or connect directly.
              </p>
            </div>
            <a
              href="https://registry.modelcontextprotocol.io/v0.1/servers/io.github.LE-VAI%2Fdesignesy-org/versions/latest"
              rel="noopener noreferrer"
              className="mono-link"
              style={{
                whiteSpace: 'nowrap',
                fontSize: '0.8rem',
                // 44px target. This class carries no CSS rule of its own, so the
                // link defaulted to display:block and measured 144x22px -- a real
                // target with no vertical area.
                minHeight: '44px',
                display: 'inline-flex',
                alignItems: 'center',
              }}
            >
              View registry entry →
            </a>
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Quick install and agent packaging</h2>
          <p className="surface-note" style={{ marginBottom: '1.5rem' }}>
            Install Designesy in one click, import the portable{' '}
            <code>agent-plugins.org</code> 1.0 bundle, or load the universal
            verification skill alongside any UI generator.
          </p>
          <div className="g12 mcp-install-grid">
            <div className="surface-card mcp-install-card">
              <div>
                <p className="definition-label" style={{ marginBottom: '0.25rem' }}>
                  Portable plugin bundle (agent-plugins.org 1.0)
                </p>
                <p className="surface-note" style={{ margin: 0 }}>
                  Bundles <code>plugin.json</code>, <code>mcp.json</code>, the
                  universal <code>designesy-verify</code> skill, and icons into
                  one zero-auth archive for Codex, ChatGPT, and plugin-capable
                  clients.
                </p>
              </div>
              <div className="mcp-install-actions">
                <a
                  href={CURSOR_MCP_DEEPLINK}
                  className="mcp-action-primary"
                >
                  Add to Cursor
                </a>
                <a
                  href="/plugins/designesy/designesy-plugin.zip"
                  download="designesy-plugin.zip"
                  className="mcp-action-secondary"
                >
                  Download plugin zip
                </a>
              </div>
              <ul className="mcp-artifact-links" aria-label="Plugin manifest files">
                <li>
                  <a href="/plugins/designesy/plugin.json">/plugins/designesy/plugin.json</a>
                </li>
                <li>
                  <a href="/plugins/designesy/mcp.json">/plugins/designesy/mcp.json</a>
                </li>
              </ul>
            </div>

            <div className="surface-card mcp-install-card">
              <div>
                <p className="definition-label" style={{ marginBottom: '0.25rem' }}>
                  Universal verify skill and OpenAPI 3.1
                </p>
                <p className="surface-note" style={{ margin: 0 }}>
                  Drop <code>designesy-verify</code> into any workspace so coding
                  agents automatically run <code>designesy_report</code> and
                  WCAG 2.2 AA checks after generating UI. Use{' '}
                  <code>/openapi.json</code> for REST clients and Custom GPT
                  Actions.
                </p>
              </div>
              <ul className="mcp-artifact-links" aria-label="Skill and OpenAPI artifacts">
                <li>
                  <a href="/skills/verify/SKILL.md">/skills/verify/SKILL.md</a>
                </li>
                <li>
                  <a href="/contracts/skill">/contracts/skill (brand contract)</a>
                </li>
                <li>
                  <a href="/openapi.json">/openapi.json</a>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Conformance</h2>
          {/* A 12-column row (docs.css): three 4-column cards whose label,
              value and note share rows (the cards' subgrid), so the three
              values sit on one baseline. */}
          <div className="g12 mcp-conformance">
            <div className="surface-card mcp-card">
              <p className="definition-label" style={{ marginBottom: '0.5rem' }}>
                WCAG 2.2 AA
              </p>
              <p
                style={{
                  fontSize: '1.563rem',
                  fontWeight: 600,
                  margin: 0,
                  color: 'var(--ink)',
                }}
              >
                0 violations
              </p>
              {/* Re-measured 2026-10-11 on a production build: axe-core 4.12.1
                  (the site's pinned devDependency) with the wcag2a, wcag2aa,
                  wcag21a, wcag21aa and wcag22aa tags, on every sitemap page
                  that stays on designesy.org (70), in the light and dark
                  themes: 140 scans, 0 violations. The line used to name
                  axe-core 4.13.0 "pinned to current npm latest", verified
                  2026-08-30; the repo pins 4.12.1 and npm's latest is 4.14.0.
                  Automated rules cover part of WCAG, not all of it. axe has
                  no wcag22a tag (4.12.1 to 4.14.0): its only WCAG 2.2 rule,
                  target-size, is tagged wcag22aa, so the line names 2.2 at
                  AA only. */}
              <p className="surface-note" style={{ marginTop: '0.25rem', marginBottom: 0 }}>
                axe-core 4.12.1, automated rules for WCAG 2.0 and 2.1 at A and AA, and 2.2 at AA · 70 pages, light and dark · measured 2026-10-11
              </p>
            </div>
            <div className="surface-card mcp-card">
              <p className="definition-label" style={{ marginBottom: '0.5rem' }}>
                DTCG 2025.10
              </p>
              <p
                style={{
                  fontSize: '1.563rem',
                  fontWeight: 600,
                  margin: 0,
                  color: 'var(--ink)',
                }}
              >
                100 A
              </p>
              <p className="surface-note" style={{ marginTop: '0.25rem', marginBottom: 0 }}>
                /export/dtcg · 9 of 10 checks pass, 1 does not apply (t07: no custom types) · designesy_tokens_score, 2026-10-11
              </p>
            </div>
            <div className="surface-card mcp-card">
              <p className="definition-label" style={{ marginBottom: '0.5rem' }}>
                Contract score
              </p>
              {/* designesy.org as the engine last scored it: read from
                  self-report.json (see SELF above). The browser-only checks are
                  the engine's total less the checks it ran. */}
              <p
                style={{
                  fontSize: '1.563rem',
                  fontWeight: 600,
                  margin: 0,
                  color: 'var(--ink)',
                }}
              >
                {SELF_SCORE ? `${SELF_SCORE.score} ${SELF_SCORE.grade}` : 'See the live score'}
              </p>
              <p className="surface-note" style={{ marginTop: '0.25rem', marginBottom: 0 }}>
                {SELF && SELF_SCORE
                  ? `${ENGINE_CHECK_COUNT}-check engine ${LEADERBOARD_ENGINE_VERSION} · ${SELF_SCORE.pass} PASS / ${SELF_SCORE.fail} FAIL / ${SELF_SCORE.warn} WARN / ${SELF_SCORE.skip ?? 0} SKIP / ${ENGINE_CHECK_COUNT - (SELF_SCORE.checks ?? ENGINE_SCORED_CHECK_COUNT)} MANUAL · scored ${SELF.generatedAt}`
                  : `${ENGINE_CHECK_COUNT}-check engine ${ENGINE_VERSION} · ${ENGINE_SCORED_CHECK_COUNT} automated, ${ENGINE_MANUAL_CHECK_COUNT} manual`}
              </p>
            </div>
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Tools</h2>
          <p className="surface-note" style={{ marginBottom: '1.5rem' }}>
            Seven read-only tools fetch public machine exports from
            designesy.org. Nine executable tools run live verification: the{' '}
            {ENGINE_CHECK_COUNT}-check score engine, DTCG token validation, Lottie motion
            validation, drift scoring, AI-readiness scoring, guardrails
            generation, monitor scoring, design-system comparison, and the
            composite report. One accessibility framework provides the WCAG
            2.2 Playwright + axe-core script template. All tools return JSON.
          </p>
          {/* Each tool's args and source are data, so they sit in the row's
              side pane (globals, "THE ROW CONTRACT"): two mono lines on the
              7-line, never a wrapped pair in the face with a blank line
              between them. A source that names two endpoints links each. */}
          <div className="row-stack mcp-tools" role="list">
            {TOOLS.map((tool, i) => (
              <div key={tool.name} className="row" role="listitem">
                <span className="row-index">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="row-body">
                  <span className="row-title">
                    {tool.name}
                    <span className="mcp-kind">{tool.kind}</span>
                  </span>
                  <span className="row-meta row-meta--prose">{tool.desc}</span>
                </span>
                <span className="row-side">
                  <span className="row-side-line">
                    <span className="mcp-key">args</span>
                    <span>{tool.args}</span>
                  </span>
                  <span className="row-side-line">
                    <span className="mcp-key">source</span>
                    <span>
                      {tool.source.split(' + ').map((path, j) => (
                        <span key={path}>
                          {j > 0 && ' + '}
                          <a href={path}>{path}</a>
                        </span>
                      ))}
                    </span>
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Client configuration</h2>
          <p className="surface-note" style={{ marginBottom: '1.5rem' }}>
            Copy-paste the config for your client. Most modern clients support
            Streamable HTTP natively: just point them at the endpoint. For
            stdio-only clients, use the mcp-remote bridge.
          </p>
          <div className="g12 config-cols">
            {CLIENT_CONFIGS.map((cfg) => (
              <div key={cfg.client}>
                <div className="mcp-client-head">
                  <h3 className="mcp-client">{cfg.client}</h3>
                  {'deeplink' in cfg && cfg.deeplink && (
                    <a href={cfg.deeplink} className="mcp-action-secondary">
                      {cfg.deeplinkLabel}
                    </a>
                  )}
                </div>
                {/* One path per line (docs.css, .mcp-paths). */}
                <ul className="mcp-paths" aria-label={`${cfg.client} config file`}>
                  {cfg.file.split('\n').map((path) => (
                    <li key={path}>{path}</li>
                  ))}
                </ul>
                <pre className="mcp-pre">
                  <code data-scroll-region={`${cfg.client} config`}>{cfg.config}</code>
                </pre>
                <p className="mcp-client-note">
                  {cfg.note}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">How it works</h2>
          <div className="definition">
            <p className="definition-label">Runtime</p>
            <p>
              Vercel Node.js serverless · mcp-handler 2.x (Vercel&apos;s official
              MCP adapter) · @modelcontextprotocol/server (SDK v2) · Zod 4 ·
              stateless 2026-07-28 spec native · 300-second max duration (Pro Plan)
            </p>
          </div>
          <div className="definition">
            <p className="definition-label">Caching</p>
            <p>
              5-minute in-memory cache on read-only tools. Vercel Fluid
              Compute reuses warm instances, so cache hits are common. The
              tools that score a URL (designesy_score, drift, readiness,
              guardrails, monitor, compare and report) call the site&apos;s own
              engines, which cache each result for 24 hours per URL (monitor: per URL and history). A
              designesy_score receipt carries retrieved_at, the time the page
              was read.
            </p>
          </div>
          <div className="definition">
            <p className="definition-label">No Python</p>
            <p>
              The server is native TypeScript. It runs in the same Vercel
              runtime as this site, with no child processes, no mcp-proxy bridge,
              and no external dependencies beyond the MCP SDK.
            </p>
          </div>
          <p className="surface-note">
            The seven read-only tools fetch the same public machine exports
            that any HTTP client can fetch directly. The MCP server adds
            structured tool schemas, Zod validation, and a single public
            endpoint with no key or sign-in, useful for agents that prefer the
            MCP protocol over raw HTTP.
          </p>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Quick test</h2>
          <p className="surface-note" style={{ marginBottom: '1rem' }}>
            Verify the endpoint is live with a single curl:
          </p>
          <pre className="mcp-pre">
            <code data-scroll-region="curl test command">{`curl -X POST ${ENDPOINT} \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`}</code>
          </pre>
          <p className="surface-note" style={{ marginTop: '1rem' }}>
            The response is one server-sent event carrying a JSON-RPC 2.0
            result that lists all seventeen tools with their schemas. The
            Accept header must name both types; without it the endpoint answers
            HTTP 406.
          </p>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Related</h2>
          {/* Link rows show where they go: the route in the side pane, with
              the arrow at its end. */}
          <div className="row-stack" role="list">
            {RELATED.map((item, i) => (
              <div role="listitem" key={item.href}>
                <RouteLink
                  href={item.href}
                  className="row"
                  data-cuelume-hover="bloom"
                  data-cuelume-press
                >
                  <span className="row-index">{String(i + 1).padStart(2, '0')}</span>
                  <span className="row-body">
                    <span className="row-title">{item.title}</span>
                    <span className="row-meta">{item.meta}</span>
                  </span>
                  <span className="row-side">
                    <span className="row-side-line">{item.href}</span>
                    <span className="row-side-arrow" aria-hidden="true" />
                  </span>
                </RouteLink>
              </div>
            ))}
          </div>
        </section>

        <div className="status-note">
          The MCP server is a native integration surface: no wrapper, no
          proxy, no Python. It is the same design intelligence, available to
          any agent that speaks the protocol.
        </div>
      </main>

      <Footer />
    </>
  );
}