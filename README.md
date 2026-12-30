# Designesy

[![PyPI](https://img.shields.io/pypi/v/designesy-mcp?label=pypi&color=blue)](https://pypi.org/project/designesy-mcp/)
[![npm](https://img.shields.io/npm/v/@designesy/score?label=npm&color=blue)](https://www.npmjs.com/package/@designesy/score)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.LE--VAI%2Fdesignesy--org-purple)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.LE-VAI%2Fdesignesy-org/versions/latest)
[![Glama](https://glama.ai/mcp/servers/LE-VAI/designesy-org/badges/card.svg)](https://glama.ai/mcp/servers/LE-VAI/designesy-org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/verify-loop-poster.png">
  <img src="docs/media/verify-loop.webp" width="800" alt="The verify console scoring designesy.org against its own design contract. It opens on the verdict, grade A at 100% with 42 checks run, then runs again: one cell per check, in one row per category, lights as each of the 45 checks runs while a log names it, and the verdict lands again. Recorded from the homepage on 2026-10-13.">
</picture>
<p><sub>Recorded from the homepage verification console. Plays once, rests on the verdict, and shows a still frame under reduced motion. <a href="https://www.designesy.org/">Watch it run on designesy.org</a>.</sub></p>

Design quality gate for AI-generated UI: check a live URL against its own design contract, or read the 18 baseline checks. Live at [designesy.org](https://www.designesy.org).

## Quick Start

**Check any URL against the 18 baseline checks in 5 seconds, with no install:**

```bash
npx @designesy/score@latest https://your-site.com
# or score it against your own contract:
npx @designesy/score@latest https://your-site.com --contract DESIGN.md
```

To check a live page against your own system, paste or link your DESIGN.md or DTCG file at [designesy.org/score/contract](https://www.designesy.org/score/contract): 14 fidelity checks against your contract and 18 baseline checks, with a re-runnable receipt.

**Add to Claude Desktop, Cursor, or any MCP client:**

```bash
# Claude Code, remote (zero install, no auth):
claude mcp add --transport http designesy https://www.designesy.org/api/mcp

# Or local stdio via PyPI:
pip install designesy-mcp && designesy-mcp
```

**Clone this repo?** The `.mcp.json` at root adds the local server (`uvx designesy-mcp`) to Claude Code as a project server. Claude Code asks you to approve it the first time you open the project. It needs [uv](https://docs.astral.sh/uv/).

**Gate your CI on design-contract compliance (Action v2):**

```yaml
- uses: actions/checkout@v7
- uses: LE-VAI/designesy-org@v2
  with:
    url: https://your-app.vercel.app
    contract: DESIGN.md   # your DESIGN.md or DTCG token file in the repo
    min-score: 70
    min-grade: C
    post-comment: true    # posts a summary comment on PRs (default)
```

The same 45-check engine powers an MCP server (17 tools for AI agents), a CLI (`npx @designesy/score`), and a GitHub Action. The registry holds 45 checks; contract mode runs the 32 that read the contract or the page (14 fidelity and 18 baseline), and designesy.org's Strict score runs all 45.

**Designesy Contract Check** is a GitHub Action that checks a URL against your design contract (14 fidelity checks) and the 18 baseline checks, and fails your CI workflow when contract conformance drops below your threshold. Pass your DESIGN.md or DTCG contract with the contract input; without one it reports baseline findings and no grade. No LLM in the loop: every check is a published, deterministic rule, so the same page gives the same verdicts.

## Tools

- `designesy_score`: Check a live URL against its own design contract (14 fidelity checks) and the 18 baseline checks. Returns the 18 baseline findings without a contract; with one it returns both layers and a receipt.
- `designesy_tokens_score`: Validate a DTCG design-token file. 10 conformance checks against W3C DTCG 2025.10.
- `designesy_a11y_score`: Get the WCAG 2.2 AA accessibility framework and Playwright/axe-core script template.
- `designesy_motion_score`: Validate a Lottie animation file. 10 checks against Lottie spec v1.0.1 and §16 motion standards.
- `designesy_contract`: Get the design-system contract (tokens, motion, takt, cadence, typography, verification), whole or only the top-level `sections` you name.
- `designesy_catalog`: List the published Designesy packages with versions and URLs (the count comes back in `package_count`).
- `designesy_design_review`: Get the 8-dimension qualitative design review rubric.
- `designesy_skill_md`: Get the contract as an agent-skill-format SKILL.md for Cursor, Claude Code, or Replit.
- `designesy_agent_json`: Get the /.well-known/agent.json discovery document.
- `designesy_llms_txt`: Get the short /llms.txt agent brief.
- `designesy_llms_full_txt`: Get the full /llms-full.txt brief as reference data (its ingest steps and paste-ready agent prompt stay in the published file).
- `designesy_drift_score`: Check a live URL for UI drift: 12 checks on its custom properties and var() references. No grade without a contract: designesy.org is graded under Strict rules, any other host gets findings only unless it sends its own `contract`.
- `designesy_readiness_score`: Check a URL for AI readiness: 10 probes for machine-readable design artifacts (DTCG tokens, llms.txt, agent.json, an MCP endpoint, DESIGN.md and more). No grade without a contract; pass `contract` for contract mode.
- `designesy_guardrails`: Generate a build-contract bundle for coding agents from a site's tokens: DTCG tokens, Stylelint config, AGENTS.md rules, component contract, anti-patterns and DESIGN.md. The bundle is written for every host; a grade needs a contract (designesy.org or a supplied `contract`).
- `designesy_monitor_score`: Re-run the drift checks against earlier snapshots and compute 10 monitor checks; alerts come back in the result. No grade without a contract; pass `contract` for contract mode.
- `designesy_compare`: Diff the tokens of two live URLs: added, removed, renamed, changed values, scale and contrast drift, and the score delta. No grade without a contract; pass `contract` for contract mode.
- `designesy_report`: One report for a URL (score × 0.5 + drift × 0.3 + readiness × 0.2), with a combined grade only when a contract is present, and an interactive dashboard in hosts that support MCP Apps. It takes no contract field.

### Tool reference table

| Tool | Description |
|---|---|
| `designesy_score` | Check a live URL against its own design contract (14 fidelity checks) and the 18 baseline checks; returns the 18 baseline findings without a contract, and both layers plus a receipt with one |
| `designesy_tokens_score` | Validate a DTCG design-token file (10 conformance checks, W3C DTCG 2025.10) |
| `designesy_a11y_score` | Get the WCAG 2.2 AA accessibility framework + Playwright/axe-core script template |
| `designesy_motion_score` | Validate a Lottie animation file (10 checks, Lottie spec v1.0.1 + §16 motion standards) |
| `designesy_contract` | Get the design-system contract (tokens, motion, takt, cadence, typography, verification), whole or only the top-level `sections` you name |
| `designesy_catalog` | List the published Designesy packages with versions and URLs |
| `designesy_design_review` | Get the 8-dimension qualitative design review rubric |
| `designesy_skill_md` | Get the contract as an agent-skill-format SKILL.md (for Cursor/Claude Code/Replit) |
| `designesy_agent_json` | Get the /.well-known/agent.json discovery document |
| `designesy_llms_txt` | Get the short /llms.txt agent brief |
| `designesy_llms_full_txt` | Get the full /llms-full.txt brief as reference data (its ingest steps and paste-ready agent prompt stay in the published file) |
| `designesy_drift_score` | Check a live URL for UI drift (12 checks on custom properties and var() references); findings only without a contract, graded with `contract` or on designesy.org |
| `designesy_readiness_score` | Check a URL for AI readiness (10 probes for machine-readable design artifacts); findings only without a contract, graded with `contract` or on designesy.org |
| `designesy_guardrails` | Generate a build-contract bundle for coding agents from a site's tokens (6 files); findings only without a contract, graded with `contract` or on designesy.org |
| `designesy_monitor_score` | Re-run drift checks against earlier snapshots; 10 monitor checks; alerts in the result; findings only without a contract, graded with `contract` or on designesy.org |
| `designesy_compare` | Diff the tokens of two live URLs, with the score delta; findings only without a contract, graded with `contract` or on designesy.org |
| `designesy_report` | Report for one URL (score, drift, readiness); combined grade only when a contract is present, findings only otherwise; MCP App dashboard |

## Live

- **Site:** [designesy.org](https://www.designesy.org)
- **MCP endpoint:** [designesy.org/api/mcp](https://www.designesy.org/api/mcp) (Streamable HTTP, no auth)
- **Score a site:** [designesy.org/score](https://www.designesy.org/score)
- **Methodology:** [designesy.org/methodology](https://www.designesy.org/methodology): full 45-check scoring methodology
- **Contract:** [designesy.org/contracts/design-system](https://www.designesy.org/contracts/design-system)
- **Machine export:** [designesy.org/contracts/design-system.json](https://www.designesy.org/contracts/design-system.json)

## Contract verification

[![Designesy contract score](https://img.shields.io/endpoint?url=https%3A%2F%2Fwww.designesy.org%2Fapi%2Fbadge%3Fsite%3Ddesignesy.org)](https://www.designesy.org/score/report?url=designesy.org) [![Last scored](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fwww.designesy.org%2Fapi%2Fbadge%3Fsite%3Ddesignesy.org&query=%24.lastScored&label=last%20scored&color=blue)](https://www.designesy.org/score/report?url=designesy.org)

The live site is verified against the design system contract: 45 deterministic checks with provenance back to tokens. Both badges read the site's own recorded score from `/api/badge?site=designesy.org`, which carries the date it was measured; for a fresh reading with every check, [score designesy.org now](https://www.designesy.org/score/report?url=designesy.org). See the [methodology page](https://www.designesy.org/methodology) for how the score is computed.

## The contract

- **45 verification checks** across 14 weighted categories: tokens, motion, accessibility, cadence, takt, poise, identity, interaction, performance, responsive, semantic, security, spec, copywriting
- **Copywriting principles** (added in v0.4.0): 16 UX copy principles + 4 verification checks (button verb phrases, no trailing periods, descriptive link text, no ALL CAPS)
- **10 Non-Negotiable Motion Standards**: deliberate easing, explicit properties, opacity entrances, keyboard stillness, no layout animation, touch gating, bounded duration, reduced-motion paths, asymmetric press, no ease-in
- **10 acoustic cue tokens**: custom `$type: sound` (net-new vs W3C DTCG 2025.10), Cuelume 0.2 engine (MIT), interaction-only. The [acoustic token document](https://www.designesy.org/acoustic-tokens) adds 9 extended feedback cues, 19 in all
- **10 open tensions**: documented in the open
- **Spring physics**: default + momentum tokens via custom `$type: spring`
- **Machine-readable**: W3C DTCG 2025.10 format + custom extensions

See the [contract page](https://www.designesy.org/contracts/design-system) for the full adoption history.

## GitHub Action

Gate your CI on design-contract compliance:

```yaml
- uses: actions/checkout@v7
- uses: LE-VAI/designesy-org@v2
  with:
    url: https://your-app.vercel.app
    contract: DESIGN.md   # your DESIGN.md or DTCG token file in the repo
    min-score: 70
    min-grade: C
    post-comment: true    # posts a summary comment on PRs (default)
```

Checks a URL against your design contract via the live `/api/score` engine and fails the workflow if the contract score or grade drops below your threshold. Without `contract`, v2 reports the 18 baseline findings with no grade and fails on any baseline FAIL. v2 is a new major, so pipelines pinned to `@v1` do not change under them. Runs on `node24`, posts PR comments via bare GitHub REST API (zero dependencies). See [`action/README.md`](action/README.md) for full usage.

## CLI

Score a URL from the command line for local development, pre-commit hooks, or CI scripts:

```bash
# No install needed: baseline findings for any site (18 checks, no grade)
npx @designesy/score vercel.com

# Contract mode against your own DESIGN.md or DTCG file, with gating (exit 1 on failure)
npx @designesy/score your-site.com --contract DESIGN.md --min-score 70 --min-grade B

# designesy.org is held to its own contract automatically (Strict rules)
npx @designesy/score designesy.org --min-grade B

# JSON output for piping:
npx @designesy/score vercel.com --format canonical --json
```

The engine runs locally, with no Designesy server; the checks that need a browser return MANUAL. `yaml` is the one required dependency (DESIGN.md contracts); `@google/design.md` is optional. See `--help` for all options and [`packages/score/README.md`](packages/score/README.md) for the full reference.

**From a clone of this repo:** the engine's `dist/` folder is not committed, so build it first.

```bash
npm --prefix packages/score ci
npm run build:score
node packages/score/dist/cli.js designesy.org
```

The older `cli/designesy-score.mjs` (`npm run score`) reads the same build. It is superseded by `@designesy/score`. Its `--api` flag (or the `SCORE_API` env var) is an opt-in remote fallback that sends the URL to a scoring server instead of scoring locally; it is off by default.

## Repository

The site is a Next.js 16 App Router app (React 19, webpack build), deployed on Vercel. The npm packages and the MCP server live beside it.

```
apps/site                              the site, its API routes (/api/score, /api/mcp) and its build checks (scripts/)
packages/score                         @designesy/score: the scoring engine and CLI (npm)
packages/cli                           @designesy/cli: one CLI for tokens and score (npm)
packages/tokens                        @designesy/tokens: DTCG token validator (npm)
packages/stylelint-plugin-dtcg-tokens  @designesy/stylelint-plugin-dtcg-tokens (npm)
packages/lab-builder                   @designesy/lab-builder (npm)
packages/designesy-mcp                 designesy-mcp: the local stdio MCP server (PyPI)
packages/vai-icons, vai-motion         @vai/icons and @vai/motion (not yet published)
action.yml, action/dist                the Designesy Contract Check GitHub Action
cli/                                   designesy-score, the older CLI (superseded by @designesy/score)
scripts/                               repo-level scripts
docs/designesy                         founding notes from May 2026: mission, architecture, contracts, labs
DESIGN.md                              operating principles and agent rules (v0.1)
AGENTS.md                              agent operating rules
```

Contract mode, which scores a page against your own DESIGN.md or DTCG token file, is specified in [docs/contract-mode-spec.md](docs/contract-mode-spec.md).

The design contract in DESIGN.md format is generated from the contract source and served at [designesy.org/DESIGN.md](https://www.designesy.org/DESIGN.md). The root `DESIGN.md` file is the older v0.1 charter.

## Scope

Designesy is deterministic design-intelligence infrastructure: versioned contracts, live URL verification engines, portable agent kits, and controlled experiments. It leaves template galleries, moodboards, and generative UI canvases to tools built for generation.

## Related tools

- **[Lyse](https://github.com/lyse-labs/lyse)**: 258-check design system health scoring from your codebase (6 axes). Designesy checks any public URL against its own contract (or reports the 18 baseline checks); Lyse scores your repo. Complementary.
- **[axe-core](https://github.com/dequelabs/axe-core)**: WCAG accessibility testing in a live DOM. Designesy checks design-contract compliance (tokens, motion, typography, copy, drift) across shipped HTML and CSS. Complementary.
- **[Lighthouse](https://github.com/GoogleChrome/lighthouse)**: Performance, accessibility, and SEO auditing. Designesy verifies token architecture, motion discipline, typography cadence, and contract conformance alongside runtime vitals.

## FAQ

**Does it need an API key?**
No. The MCP endpoint is stateless Streamable HTTP with no authentication. All 17 tools are read-only.

**Is it deterministic?**
Yes. There is no LLM in the scoring loop: every check is deterministic and reproducible. The same page, engine and contract always produce the same verdicts, and the receipt's digest lets anyone check that. A live URL can change between runs, and results are cached for 24 hours.

**What does it score against?**
The current Designesy design-system contract: 45 checks across 14 weighted categories (tokens, motion, accessibility, cadence, takt, poise, identity, interaction, performance, responsive, semantic, security, spec, copywriting).

**Can I use it in CI?**
Yes. The [GitHub Action](#github-action) gates your workflow on contract compliance and fails the build if the score drops below your threshold.

**Where is the contract published?**
At [designesy.org/contracts/design-system](https://www.designesy.org/contracts/design-system) (human-readable) and [designesy.org/contracts/design-system.json](https://www.designesy.org/contracts/design-system.json) (machine-readable, W3C DTCG 2025.10).

## License

MIT: see [LICENSE](LICENSE). The contract is public; the code is open-source under MIT.