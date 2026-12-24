# @designesy/score

Design quality gate for AI-generated UI: check a live URL against its own design contract, or read the 18 baseline checks. This is the standalone engine: it fetches a URL, extracts CSS + `:root` tokens, and runs every check that needs no browser locally, with **no Designesy server required**; the browser checks return MANUAL. With a contract (DESIGN.md or DTCG) it runs 14 fidelity checks against your contract and 18 baseline checks that read no contract. Without one, any site other than designesy.org gets the 18 baseline findings and no grade. One required dependency (`yaml`, the DESIGN.md parser); `@google/design.md` is optional and lints DESIGN.md contracts.

## Install

```bash
npm install --save-dev @designesy/score
# or
npx @designesy/score <url> --contract DESIGN.md
```

## CLI

```bash
# Check a site against your own contract (DESIGN.md or DTCG token file)
npx @designesy/score your-site.com --contract DESIGN.md

# CI gate: fail if the contract score or grade is below threshold
npx @designesy/score your-site.com --contract DESIGN.md --min-score 70 --min-grade B

# Baseline findings, no grade (18 checks)
npx @designesy/score your-site.com

# JSON output for pipelines
npx @designesy/score your-site.com --contract tokens.json --json

# Markdown review format (baseline findings when no contract is given)
npx @designesy/score stripe.com --format review

# designesy.org is held to its own contract automatically (Strict rules)
npx @designesy/score designesy.org --min-grade B
```

### Options

| Flag | Description |
|---|---|
| `--contract <p>` | Path to a DESIGN.md or DTCG token file: 14 fidelity checks against it plus 18 baseline checks |
| `--format <f>` | Emission format: `designesy` (default), `canonical`, `review`, `google`. A contract run answers `designesy` only |
| `--scope <s>` | Deprecated. `contract` applies to designesy.org; `universal` is retired and returns the baseline findings with no grade |
| `--min-score <n>` | Exit 1 if score < n. Needs a contract outside designesy.org |
| `--min-grade <g>` | Exit 1 if grade worse than g (A/B/C/D/F). Needs a contract outside designesy.org |
| `--json` | Output raw JSON (no formatted report) |
| `--quiet` | Only output on failure (CI noise reduction) |
| `--help, -h` | Show help |

## Library

```typescript
import { readFileSync } from 'node:fs';
import { scoreUrl } from '@designesy/score';

// Contract mode: 14 fidelity checks against your contract + 18 baseline checks.
const run = await scoreUrl('https://your-site.com', {
  contract: { content: readFileSync('DESIGN.md', 'utf8'), format: 'auto' },
});
console.log(run.fidelity.score, run.fidelity.grade);   // e.g. 76.6 'C'
console.log(run.baseline.score, run.baseline.grade);   // baseline layer (findings)
console.log(run.receipt.digest);                       // re-runnable receipt digest

// Without a contract: 18 baseline findings, score and grade null (designesy.org is Strict).
const findings = await scoreUrl('https://your-site.com');
console.log(findings.mode);        // 'no-contract'
console.log(findings.score);       // null
console.log(findings.grade);       // null
console.log(findings.checks);      // 18 baseline findings
```

`scoreUrl(url)` returns a `no-contract` result for any host other than designesy.org:
18 baseline checks as findings, `score` and `grade` null, `nullReason.code: 'no_contract'`.
`scoreUrl('https://designesy.org')` keeps Strict rules (the 45-check score).
`scope: 'universal'` is retired: it returns the same no-contract answer with a deprecation
notice. `scoreFromParts({ html, css, contract })` runs the same modes offline over
already-fetched parts. `scoreRawFromParts` and `scoreRawUrl` are the raw 45-check
evaluators behind the Strict path and the calibration corpus.

## The 45 checks

| Category | Checks | Weight |
|---|---|---|
| cadence | v14, v15, v16, v17, v18, v19, v20, v26, v28, v46, x01, x02, x03 | 18 |
| accessibility | v06, v22, v24, v25, v27, v35, v44 | 15 |
| semantic | v42, v43 | 12 |
| motion | v05, v11, v12, v23, v45 | 10 |
| tokens | v01, v29 | 9 |
| takt | v10, v13 | 8 |
| copywriting | v38, v39, v40, v41 | 8 |
| poise | v04, v08, v09 | 7 |
| identity | v07, v34 | 6 |
| interaction | v03 | 6 |
| performance | v21 | 6 |
| security | v36 | 5 |
| spec | v37 | 4 |
| responsive | v02 | 3 |

Plus 12 anti-slop deductions (S1 to S12) and 7 originality lifts (O1 to O7) on the Strict path.

## Scoring

- Weighted per-category scoring (PASS = 1.0, WARN = 0.5, FAIL = 0, SKIP/MANUAL excluded)
- Anti-slop deductions (up to -20pts for generic AI patterns)
- Originality lifts (up to +8pts for bespoke craft signals)
- Accessibility floor (score capped at C / 70 when the accessibility category score is under 60%)
- No A with any FAIL (any failed check caps the final score at 89.9, Grade B; critical hard-fail ceilings cap further)

## Contract and baseline

- **Contract mode:** check a live page against your own system. Pass a DESIGN.md or DTCG file with `--contract <path>` (CLI) or `{ contract: { content } }` (library): 14 fidelity checks against your contract and 18 baseline checks that read no contract, with a re-runnable receipt. It also runs at [designesy.org/score/contract](https://www.designesy.org/score/contract) or `/api/score`.
- **Baseline only:** without a contract, the engine returns the 18 baseline checks as findings with no score and no grade.
- **designesy.org:** held to its own contract automatically, in contract mode (Strict rules).
- `scope: "universal"` is deprecated until 2027-01-22, then rejected. The CLI `--scope` flag follows the same rule.

The registry holds the full 45 checks across 14 weighted categories; contract mode runs the 32 that read the contract or the page (14 fidelity and 18 baseline).


## Dependencies

The page fetch and the 45 checks use only Node.js built-ins:
- `node:https` for URL fetching (avoids the Windows libuv/undici crash)
- `node:dns` for SSRF guard (DNS resolution validation)
- `node:crypto` for the contract and receipt digests
- No `ipaddr.js`, no `undici`, no `fetch()`

Required dependency: `yaml` (2.9.1), the DESIGN.md front-matter parser the format's linter also uses.

One optional dependency: Google's [`@google/design.md`](https://github.com/google-labs-code/design.md) linter (Apache-2.0), the version the hosted engine runs. v37 uses it to lint a site's `/DESIGN.md`, and contract mode (DESIGN.md) uses it as the format linter. npm installs it by default, `npx` included. Installed without it (`npm install --omit=optional`), v37 reports MANUAL (not run, weight 0) for a site that serves a DESIGN.md, every other check is unchanged, and a DESIGN.md contract run reports that the reader is unavailable; DTCG contracts still run.

## SSRF guard

Built-in SSRF protection rejects:
- An address in a range that is not public, as a URL's IPv4 host and as any address, IPv4 or IPv6, that the engine's own lookup gets for a host name: every range ipaddr.js 2.5.0 names (private, loopback, link-local, carrier-grade NAT, the reserved and documentation ranges, multicast, unique local and the rest), and ::/96. The engine holds its own copy of the ranges and does not load ipaddr.js.
- An IPv4-mapped IPv6 address that the engine's own lookup gets, whatever IPv4 address it holds
- All IPv6 addresses as a URL host
- Encoded IP bypasses (decimal, octal, hex)
- Redirect chains to internal addresses

The engine connects directly to each site and ignores proxy settings in the environment (`HTTPS_PROXY`, `HTTP_PROXY`, `ALL_PROXY`, `NO_PROXY`, `NODE_USE_ENV_PROXY=1`, `--use-env-proxy`) and a proxy set on `https.globalAgent`, so the check applies to every request: the page and its other candidate URLs, each redirect, each stylesheet and `/DESIGN.md`. On a network that allows traffic out only through a proxy, the engine cannot reach sites, and each page is reported unreachable (`unreachableReason: 'network'`), so the engine cannot score pages on such a network. Other settings given to `https.globalAgent`, such as a CA, do not apply to the engine's requests; `NODE_EXTRA_CA_CERTS` does. The engine makes its agent when it loads, so an `Agent` class put in place of `node:https`'s after that is not used. Code in the same process that replaces `node:https`'s request functions, or its `Agent` class before the engine loads, is outside this.

## License

MIT © [Designesy](https://www.designesy.org)
