# @designesy/score

Design quality gate for AI-generated UI: check a live URL against its own design contract, or read the 18 baseline checks. This is the standalone engine: it fetches a URL, extracts CSS + `:root` tokens, and runs every check that needs no browser locally, with **no Designesy server required**; the browser checks return MANUAL. No required dependencies. With a contract (DESIGN.md or DTCG) it runs 14 fidelity checks against your contract and 18 baseline checks that read no contract; without one it returns the 18 baseline findings and no grade.

## Install

```bash
npm install --save-dev @designesy/score
# or
npx @designesy/score <url>
```

## CLI

```bash
# Score a site (prints formatted report)
npx @designesy/score designesy.org

# CI gate: fail if below threshold
npx @designesy/score linear.app --min-score 70 --min-grade B

# JSON output for pipelines
npx @designesy/score vercel.com --json

# Markdown review format (jakubkrehel-compatible)
npx @designesy/score stripe.com --format review

# Scoring scope: contract (Designesy contract, for designesy.org); universal is deprecated
npx @designesy/score designesy.org --scope contract
```

### Options

| Flag | Description |
|---|---|
| `--format <f>` | Emission format: `designesy` (default), `canonical`, `review`, `google` |
| `--scope <s>` | Deprecated. `contract` applies to designesy.org; `universal` is retired and returns the baseline findings with no grade. The contract input for your own DESIGN.md or DTCG file ships in the next release |
| `--min-score <n>` | Exit 1 if score < n |
| `--min-grade <g>` | Exit 1 if grade worse than g (A/B/C/D/F) |
| `--json` | Output raw JSON (no formatted report) |
| `--quiet` | Only output on failure (CI noise reduction) |
| `--help, -h` | Show help |

## Library

```typescript
import { scoreUrl } from '@designesy/score';

const result = await scoreUrl('https://linear.app');
console.log(result.score);  // 72.5
console.log(result.grade);   // 'C'
console.log(result.pass);    // 28
console.log(result.fail);    // 3
console.log(result.checks);  // [{ id: 'v01', status: 'PASS', detail: '...' }, ...]
```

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

Plus 12 anti-slop deductions (S1 to S12) and 7 originality lifts (O1 to O7).

## Scoring

- Weighted per-category scoring (PASS = 1.0, WARN = 0.5, FAIL = 0, SKIP/MANUAL excluded)
- Anti-slop deductions (up to -20pts for generic AI patterns)
- Originality lifts (up to +8pts for bespoke craft signals)
- Accessibility floor (score capped at C / 70 when the accessibility category score is under 60%)
- No A with any FAIL (any failed check caps the final score at 89.9, Grade B; critical hard-fail ceilings cap further)

## Contract and baseline

- **Contract mode:** check a live page against your own system. Pass a DESIGN.md or DTCG file at [designesy.org/score/contract](https://www.designesy.org/score/contract) or `/api/score`: 14 fidelity checks against your contract and 18 baseline checks that read no contract, with a re-runnable receipt.
- **Baseline only:** without a contract, the engine returns the 18 baseline checks as findings with no score and no grade.
- **designesy.org:** held to its own contract automatically, in contract mode.
- `scope: "universal"` is deprecated until 2027-01-22, then rejected. The npm CLI `--scope` flag follows the same rule; the `--contract` option ships in the next release.

The registry holds the full 45 checks across 14 weighted categories; contract mode runs the 32 that read the contract or the page (14 fidelity and 18 baseline).


## Dependencies

The engine uses only Node.js built-ins:
- `node:https` for URL fetching (avoids the Windows libuv/undici crash)
- `node:dns` for SSRF guard (DNS resolution validation)
- No `ipaddr.js`, no `undici`, no `fetch()`

One optional dependency: Google's [`@google/design.md`](https://github.com/google-labs-code/design.md) linter (Apache-2.0), the version the hosted engine runs. v37 uses it to lint a site's `/DESIGN.md`. npm installs it by default, `npx` included. Installed without it (`npm install --omit=optional`), v37 reports MANUAL (not run, weight 0) for a site that serves a DESIGN.md, and every other check is unchanged.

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