# designesy-mcp

<!-- mcp-name: io.github.LE-VAI/designesy-org -->

[![PyPI version](https://img.shields.io/pypi/v/designesy-mcp.svg)](https://pypi.org/project/designesy-mcp/)
[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![MCP](https://img.shields.io/badge/MCP-stdio_server-purple.svg)](https://modelcontextprotocol.io)

**One-click install:**

[![Install in VS Code](https://img.shields.io/badge/VS_Code-Install-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](https://vscode.dev/redirect/mcp/install?name=designesy&config=%7B%22designesy%22%3A%7B%22command%22%3A%22uvx%22%2C%22args%22%3A%5B%22designesy-mcp%22%5D%7D%7D)
[![Install in VS Code Insiders](https://img.shields.io/badge/VS_Code_Insiders-Install-24bfa5?style=flat-square&logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=designesy&config=%7B%22designesy%22%3A%7B%22command%22%3A%22uvx%22%2C%22args%22%3A%5B%22designesy-mcp%22%5D%7D%7D&quality=insiders)
[![Install in Cursor](https://img.shields.io/badge/Cursor-Install-000000?style=flat-square&logo=cursor&logoColor=white)](cursor://anysphere.cursor-deeplink/mcp/install?name=designesy&config=%7B%22designesy%22%3A%7B%22command%22%3A%22uvx%22%2C%22args%22%3A%5B%22designesy-mcp%22%5D%7D%7D)
[![Install Remote (HTTP)](https://img.shields.io/badge/Remote-Streamable_HTTP-FF6B35?style=flat-square&logo=vercel&logoColor=white)](https://vscode.dev/redirect/mcp/install?name=designesy&config=%7B%22designesy%22%3A%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fwww.designesy.org%2Fapi%2Fmcp%22%7D%7D)

Design quality gate for AI-generated UI: check a live URL against its own design contract, or read the 18 baseline checks. This package is the **stdio MCP server** that exposes [designesy.org](https://www.designesy.org)'s tools to agents. Every tool is read-only (see [Safety](#safety)).

Zero external dependencies. Pure Python stdlib. Implements the [Model Context Protocol](https://modelcontextprotocol.io) JSON-RPC 2.0 over stdio.

---

## Quick start (one command)

```bash
uvx designesy-mcp
```

That's it. [`uvx`](https://docs.astral.sh/uv/) fetches the package from PyPI, creates an ephemeral environment, and launches the stdio MCP server. No virtualenv, no `pip install`, no git clone. The server is ready to speak JSON-RPC 2.0 on stdin/stdout immediately.

> Don't have `uv`? Install it once: `curl -LsSf https://astral.sh/uv/install.sh | sh` (macOS/Linux) or `powershell -c "irm https://astral.sh/uv/install.ps1 | iex"` (Windows). Or use `pipx run designesy-mcp` as an equivalent one-liner.

## MCP client config

### uvx (recommended, no install step)

```json
{
  "mcpServers": {
    "designesy": {
      "command": "uvx",
      "args": ["designesy-mcp"]
    }
  }
}
```

### pip install (traditional)

```bash
pip install designesy-mcp
```

```json
{
  "mcpServers": {
    "designesy": {
      "command": "designesy-mcp"
    }
  }
}
```

### python -m (module form)

```json
{
  "mcpServers": {
    "designesy": {
      "command": "python",
      "args": ["-m", "designesy_mcp_server"]
    }
  }
}
```

No arguments needed. The server speaks JSON-RPC 2.0 over stdin/stdout.

## Tools (17)

The server exposes 17 tools, all fetched live from `https://www.designesy.org/`:

### Read-only discovery
| Tool | What it does |
|---|---|
| `designesy_catalog` | Get the package catalog (versions, URLs, statuses) from `/open.json` |
| `designesy_contract` | Get the full design-system contract (tokens, motion, acoustic, takt, cadence, typography, components, verification, open tensions), or pass `sections` (a list of top-level keys) to get only those parts plus `id` and `version`. The full contract is on the order of 100 KB. An unknown key returns the list of valid keys. The version travels in the response, so none is pinned here |
| `designesy_design_review` | Get the Design Review rubric (8 dimensions, output format, verification checklist) as reference data. The kit's copy-ready prompt stays on the kit page, linked from the result |
| `designesy_skill_md` | Get the agent-skill-format export (SKILL.md) with behavioral rules, tokens, anti-patterns, as reference data with the markdown in `content` |
| `designesy_agent_json` | Get the agent discovery document (`.well-known/agent.json`) as reference data: identity, authority, discovery endpoints, packages. Its ingest steps stay in the published file |
| `designesy_llms_txt` | Get the short brief (`/llms.txt`) as reference data. Its ingest steps stay in the published file |
| `designesy_llms_full_txt` | Get the full brief (`/llms-full.txt`) as reference data: authority, all packages, standing rules. Its ingest protocol and paste-ready agent prompt stay in the published file |

### Executable verification
| Tool | What it does |
|---|---|
| `designesy_score` | Check a live URL through the engine at `https://www.designesy.org/api/score`. With a contract (a DESIGN.md or DTCG file) it runs 14 fidelity checks against the contract you supply and 18 baseline checks that read no contract, returning contract fidelity, baseline, a re-runnable receipt, and a grade only when a contract is present. Without a contract it returns the 18 baseline checks as findings, with score and grade null. `format` selects the output: `designesy` (default) returns this tool's JSON (`url`, `contract_version`, `summary`, `tokens_extracted`, `checks`, `note`); `canonical` (review-findings.json schema) and `google` (@google/design.md JSON) return the engine's JSON unchanged; `review` returns the engine's markdown report unchanged (coverage by category, a findings table of the FAIL and WARN checks, and a verdict). `contract` supplies your own contract object (`content` or `url`, optional `format` and `tokenMap`): 14 fidelity checks against it and 18 baseline checks. `scope` (`contract` or `universal`) sets the scoring scope; `universal` is deprecated until 2027-01-22 (accepted with a Deprecation header, then rejected with 400 `scope_retired`), `contract` applies to designesy.org, and omitting it gives contract for designesy.org and the baseline-only no-grade answer for every other site. If the network fails before the request reaches the engine (no DNS, no route, a refused connection), `designesy` falls back to the offline engine: 27 of the 45 checks run locally, each mirroring the live engine's verdict on the same page and scope, and the result adds `engine` (kind `offline`, the engine version it mirrors, the checks it did not run) and `scope`. The offline engine never grades without a contract: without one it returns the 9 baseline checks it runs as findings, with score and grade null (the live engine returns all 18 baseline checks); contract mode needs the live engine and returns an error from the offline fallback. Any other failure is the result, and nothing is scored offline: an engine that answers with an error (a refused URL, a rate limit, a page it could not reach), a call that fails after the request was sent (a reset, a timeout), or a designesy.org certificate that fails verification. The other three formats return an error. |
| `designesy_tokens_score` | Validate a design token file against the W3C Design Tokens Community Group (DTCG) 2025.10 format. 10 checks (t01–t10). |
| `designesy_a11y_score` | Get the WCAG 2.2 AA accessibility verification framework (11 checks, a01–a11) + a Playwright/axe-core script template for local execution. |
| `designesy_motion_score` | Validate a Lottie animation file against the motion contract's 10 checks (m01–m10), drawn from Lottie spec v1.0.1 and the Designesy 10 Non-Negotiable Motion Standards, each verdict under its own check's name. Checks a file cannot settle (full schema validation, layout-property and keyboard-initiated motion) return SKIP with the reason. |

### Executable engines (added in v1.10.0)
| Tool | What it does |
|---|---|
| `designesy_drift_score` | 12-check AI-drift radar: detects token fabrication, within-session drift, between-session amnesia, and silent breaking changes. No grade without a contract: designesy.org is graded under Strict rules, any other host gets findings only unless it sends its own `contract`. |
| `designesy_readiness_score` | 10-check AI readiness probe: tests for DTCG tokens, llms.txt, agent.json, MCP endpoint, DESIGN.md, sitemap, robots, and social meta. No grade without a contract; pass `contract` for contract mode. |
| `designesy_guardrails` | Generate a frozen build-contract bundle: DTCG tokens, Stylelint config, AGENTS.md rules, component contract, anti-patterns, DESIGN.md. The bundle is written for every host; a grade needs a contract (designesy.org or a supplied `contract`). The full bundle runs from about 7 KB to about 530 KB of JSON; `parts` (for example `["designMd"]`) returns only the files named. |
| `designesy_monitor_score` | Continuous drift governance: 10 monitor checks with history deltas and trend slope; alerts come back in the result. No grade without a contract; pass `contract` for contract mode. |
| `designesy_compare` | Diff two design systems from live URLs: 8-dimension structured diff (added, removed, renamed, value-changed, scale, contrast, structure, score). No grade without a contract; pass `contract` for contract mode. |
| `designesy_report` | Synthesis: fires score + drift + readiness in parallel and computes a weighted combined score and grade only when a contract is present (designesy.org); any other host gets findings only with no grade. It takes no contract field. The full result runs to about 75 to 100 KB of JSON; `detail: "summary"` keeps the composite, each engine's score and grade, the totals and only the checks that did not PASS. |

## Resources (7)

The server also exposes 7 MCP resources (read-only URIs):

| URI | Content |
|---|---|
| `designesy://open` | Package catalog (JSON) |
| `designesy://contract` | Full design-system contract (JSON) |
| `designesy://kit/design-review` | Design Review kit (JSON) |
| `designesy://skill` | SKILL.md agent-skill export (Markdown) |
| `designesy://agent` | Agent discovery document (JSON) |
| `designesy://llms` | Short agent brief (text) |
| `designesy://llms-full` | Full agent brief (text) |

## The verification engine

`designesy_score` checks a live URL against its own design contract. With a contract (a DESIGN.md or DTCG file) it runs 14 fidelity checks against the contract you supply and 18 baseline checks that read no contract, returning contract fidelity, baseline and a re-runnable receipt, with a grade only when a contract is present. Without a contract it returns the 18 baseline checks as findings, with score and grade null. designesy.org is held to its own design contract automatically, under Strict rules.

The registry holds 45 checks across 14 weighted categories (42 automated and 3 browser-manual on the Strict path):

| Category | Weight | What it measures |
|---|---|---|
| cadence | 18 | Typography rhythm (13 checks): font smoothing, rem scale, role line-heights, `text-wrap`, `tabular-nums`, `::selection`, font count ≤3, type-scale adherence, 45 to 75ch measure, `font-synthesis`, `text-underline-position`, `text-decoration-skip-ink` |
| accessibility | 15 | WCAG AA + APCA primitives (7 checks): text contrast on `--paper`, button contrast on `--signal`, ≥44px touch targets, single `h1` with ordered headings, ≥16px form inputs, `forced-colors`, status-text contrast across themes |
| semantic | 12 | Semantic color architecture (2 checks): role-named color tokens over raw hue names, `ok`/`warn`/`error`/`info` status roles |
| motion | 10 | Motion hygiene (5 checks): `prefers-reduced-motion`, no `transition: all`, `will-change` restricted to `transform`/`opacity`, five duration tokens, paused motion keeps content visible |
| tokens | 9 | Live CSS token foundation (2 checks): `:root --paper` surface token and primitive → semantic → component `var()` layering |
| takt | 8 | Interface feel (2 checks): stagger/exit/concentric-radius rules and `:active` press scales (0.96 cells, 0.985 cards, ≥0.95 floor) |
| copywriting | 8 | UX copy (4 checks): verb-phrase button labels, no trailing periods on controls, descriptive link text, no ALL CAPS outside eyebrows |
| poise | 7 | Restrained interaction (3 checks): sound toggle `aria-pressed` (browser-manual), fine-pointer hover and mark breath rules, keyboard affordances |
| identity | 6 | Document and AI identity (2 checks): single `h1`/title/meta description/landmark and EU AI Act Art. 50 AI-surface disclosure |
| interaction | 6 | Focus affordance (1 check): `:focus-visible` outlines declared on interactive elements |
| performance | 6 | Runtime vitals (1 browser-manual check): Core Web Vitals within LCP < 2.5s, INP < 200ms, CLS < 0.1 |
| security | 5 | Identifier hygiene (1 check): Unicode UTS #39 confusable screening across CSS custom properties, classes, IDs, and `url()` paths |
| spec | 4 | Spec layer (1 check): public `/DESIGN.md` format validation via `@google/design.md` |
| responsive | 3 | Layout containment (1 browser-manual check): zero horizontal overflow at 375px, 720px, 860px, and 1080px+ |

No LLM in the scoring loop. The same engine scores [designesy.org](https://www.designesy.org) itself, in public: anyone can [score designesy.org now](https://www.designesy.org/score/report?url=designesy.org).

## Standards positioning

### DTCG 2025.10: the spec went stable

The W3C Design Tokens Community Group published the spec's **first stable version** on Oct 28, 2025: the [Final Community Group Report](https://www.w3.org/community/reports/design-tokens/CG-FINAL-format-20251028/). Over 24 organizations back it (Adobe, Google, Meta, Figma, Amazon, Microsoft, Shopify, Sketch, Framer). Token adoption reached 86% of teams in the zeroheight Design Systems Report 2026 (up from 84% in 2025).

`designesy_tokens_score` validates token files against W3C DTCG 2025.10 with 10 deterministic conformance checks.

### Motion tokens: the spec's blind spot

The DTCG 2025.10 spec leaves motion tokens underspecified: it defines no standard for Lottie motion structure, reduced-motion markers, or animation accessibility. The [2026 State of Design Systems field report](https://web.archive.org/web/20261031104328/https://www.thestackstories.com/blog/state-of-design-systems-2026-field-report) (archived copy of 2026-10-31) names motion tokens among the remaining friction points, noting that the spec "still treats [them] as a second-class citizen".

`designesy_motion_score` closes this gap. It validates Lottie files against the Lottie spec v1.0.1 and the Designesy §16 Ten Non-Negotiable Motion Standards, checking both structural well-formedness and accessibility (reduced-motion markers, bounded durations, deliberate easing, no deprecated versions) in one call.

### Contract vs. opinion

Lighthouse weights audits into category scores. axe-core reports rule violations. securityheaders.com grades one dimension. Designesy checks a page against its own design contract: 14 fidelity checks against the contract you supply and 18 baseline checks that read no contract, with the registry's 45 checks across 14 weighted categories, each rule and weight public. Without a contract it returns the 18 baseline findings and no score.

## Caching

All responses are cached with a 5-minute TTL. The server only fetches public, machine-readable exports from `designesy.org` via HTTPS. It does not read local files, credentials, or source roots.

## Safety

**Read-only.** Every tool only reads: the document tools fetch designesy.org exports, and the scoring tools fetch the URLs you pass, directly or through designesy.org's engines. `designesy_monitor_score` sends no email: its `email` argument is deprecated and ignored, and the server does not forward it. The server writes no local files and reads no credentials.

**Certificates are verified.** A site whose TLS certificate fails verification, designesy.org included, returns a tool error that names the reason. To read such a site anyway, set `DESIGNESY_INSECURE_TLS=1` in the server's environment: a URL you pass (never one on designesy.org) whose certificate fails verification is then read without it, and the result carries `tls_verified: false`.

**No browser unless you name one.** `designesy_score`'s offline engine measures overflow (v02) and Core Web Vitals (v21) by opening the page in a new tab of a Chrome DevTools endpoint, and closing it after; it never uses a tab it did not open. It does so only when `DESIGNESY_CDP_URL` names that endpoint (for example `http://127.0.0.1:9222`); otherwise both checks read MANUAL.

**Reads stop at 16 MiB.** The server stops reading each body it fetches for itself once the body passes 16 MiB: the page and stylesheets the offline engine scores, a token or Lottie file you pass by URL, a designesy.org document, and the DevTools endpoint's answer. A larger page, file or document fails the tool, or the resource read, with an error that names the limit. `designesy_design_review` reads the contract only for its version number, so a larger contract leaves the review naming the latest published contract. A larger stylesheet is left out, and a larger DevTools answer leaves v02 and v21 MANUAL. A gzip or deflate body is held to 16 MiB both as sent and decoded. A page's stylesheets share one 16 MiB budget, and a compressed sheet counts what it decodes to, not its bytes as sent. On these reads a redirect's body is not read. When designesy.org's score engine answers `designesy_score` with an error, its error body is held to 16 MiB too, and past that the error names the limit. Other replies from designesy.org's engines are not held to this limit.

**A page or stylesheet read ends at 8 seconds.** When the offline engine scores a page, it waits at most 8 seconds for the page, from the request to the end of the body, redirects included, and at most 8 seconds for each stylesheet. A page not read by then fails the tool with an error that names the deadline, and a stylesheet not read by then is left out. A token or Lottie file you pass by URL, a designesy.org document and the DevTools endpoint's answer have no such deadline: each wait in their reads has a timeout of its own (15 seconds, and 2 for the DevTools endpoint). A read of a page, a stylesheet, a token or Lottie file or a designesy.org document follows up to 5 redirects of status 301, 302, 303, 307 or 308, on every Python the package supports: on Python 3.10, whose urllib follows no 308, the server has a 308 followed as a 307 is.

Every tool declares a `title` and the MCP annotation hints (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`), matching the hosted endpoint at `https://www.designesy.org/api/mcp`. Every tool is marked `readOnlyHint: true`.

## Provenance

All data is fetched live from:
- `https://www.designesy.org/open.json`
- `https://www.designesy.org/contracts/design-system.json`
- `https://www.designesy.org/kits/design-review.json`
- `https://www.designesy.org/contracts/skill`
- `https://www.designesy.org/.well-known/agent.json`
- `https://www.designesy.org/llms.txt`
- `https://www.designesy.org/llms-full.txt`

## License

MIT

## Links

- [Homepage](https://www.designesy.org)
- [Agent Install](https://pypi.org/project/designesy-mcp/#quick-start-one-command): one-command `uvx designesy-mcp`
- [Repository](https://github.com/LE-VAI/designesy-org)
- [MCP Registry entry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.LE-VAI%2Fdesignesy-org/versions/latest)
- [Changelog](https://github.com/LE-VAI/designesy-org/releases)
- [Design-system contract](https://www.designesy.org/contracts/design-system.json)
- [Score badge](https://www.designesy.org/badge): live SVG badge with a site's cached grade, score and scoring date
- [Score API](https://www.designesy.org/specs): `POST /api/score` with a JSON body, no key, no login (request example on the specs page)
- [Methodology](https://www.designesy.org/methodology)