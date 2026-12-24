# Designesy Contract Check (GitHub Action)

Check a URL against your own **design contract** (14 fidelity checks covering tokens, motion, accessibility, cadence, takt, typography, and copywriting) and the **18 baseline checks**, and fail your workflow when contract conformance drops below your threshold. A design-contract quality gate for CI, enforcing design compliance alongside your test thresholds. Contract mode against your own DESIGN.md or DTCG file ships as the contract input in Action v2; without a contract the Action reports the 18 baseline findings and no grade.

Supports **4 emission formats** so the result integrates with any downstream tool: `designesy` (default native shape), `canonical` (the [review-findings.json schema](https://www.designesy.org/specs/review-findings.json) for design verification findings), `review` (jakubkrehel better-interface markdown), and `google` (`@google/design.md`-compatible `{findings, summary, designSystem}`).

Includes **SARIF v2.1.0 output** for GitHub code-scanning integration and a **baseline ratchet** to prevent design regressions.

## Usage

### Basic: score gate

```yaml
- uses: LE-VAI/designesy-org@v1
  with:
    url: https://your-app.vercel.app
    min-score: 70      # fail if score < 70
    min-grade: C       # fail if grade is worse than C (D or F)
```

### SARIF: code-scanning integration

Emit a SARIF file so design-contract findings appear in GitHub's native **Code scanning** dashboard alongside CodeQL and Dependabot alerts. Each FAIL/WARN check becomes a SARIF result; the scored URL is the alert location.

```yaml
name: design-contract
on: [pull_request]
permissions:
  contents: read
  pull-requests: write
  security-events: write   # required for SARIF upload
jobs:
  score:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: LE-VAI/designesy-org@v1
        with:
          url: https://preview-${{ github.event.number }}.your-app.vercel.app
          sarif-output: designesy-results.sarif
          post-comment: true
      - uses: github/codeql-action/upload-sarif@v4
        with:
          sarif-file: designesy-results.sarif
          category: designesy
```

### Baseline ratchet: prevent regressions

Commit a `.designesy-baseline.json` file to track your design score floor. The action fails when the score regresses below the baseline and writes an updated baseline on improvement, so the floor only ratchets up.

```yaml
- uses: LE-VAI/designesy-org@v1
  with:
    url: https://your-app.vercel.app
    baseline: .designesy-baseline.json
```

The baseline file format:

```json
{
  "score": 72.5,
  "grade": "C",
  "date": "2026-08-04"
}
```

When the score improves (e.g. 72.5 → 78.0), the action overwrites the file with the new floor. On the first run it creates the file. Commit the file when it changed to lock in the improvement. The action has no output for this, so the step asks git. Run it on pushes to your default branch, because a `pull_request` checkout is a detached merge commit that cannot be pushed:

```yaml
on:
  push:
    branches: [main]
permissions:
  contents: write   # push the updated baseline
jobs:
  ratchet:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: LE-VAI/designesy-org@v1
        id: designesy
        with:
          url: https://your-app.vercel.app
          baseline: .designesy-baseline.json
      - name: Commit improved baseline
        if: success()
        env:
          SCORE: ${{ steps.designesy.outputs.score }}
        run: |
          if [ -n "$(git status --porcelain -- .designesy-baseline.json)" ]; then
            git config user.name "github-actions[bot]"
            git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
            git add .designesy-baseline.json
            git commit -m "chore: ratchet design baseline to $SCORE"
            git push
          fi
```

### Full workflow: gate a deploy preview

```yaml
name: design-contract
on: [pull_request]
permissions:
  contents: read
  pull-requests: write
  security-events: write
jobs:
  score:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: LE-VAI/designesy-org@v1
        id: designesy
        with:
          url: https://preview-${{ github.event.number }}.your-app.vercel.app
          min-score: 60
          min-grade: D
          baseline: .designesy-baseline.json
          sarif-output: designesy-results.sarif
          post-comment: true
      - uses: github/codeql-action/upload-sarif@v4
        if: always()
        with:
          sarif-file: designesy-results.sarif
          category: designesy
```

## Inputs

| input | required | default | description |
|---|---|---|---|
| `url` | yes | none | URL to score against the design contract |
| `min-score` | no | `0` | Minimum acceptable score (0 to 100). `0` disables the score floor. |
| `min-grade` | no | `""` | Minimum letter grade: `A`, `B`, `C`, `D`, or `F`. Applies only when a contract grade exists. Empty disables the grade floor. |
| `format` | no | `designesy` | Emission format: `designesy` (native shape with score/grade/checks), `canonical` (review-findings.json schema), `review` (jakubkrehel markdown, no gating), `google` (design.md-compatible, no gating). |
| `scope` | no | `universal` | Deprecated. `universal` is accepted with a Deprecation header until 2027-01-22 and then rejected with 400 `scope_retired`; without a contract the engine returns the 18 baseline findings and no grade. `contract` applies to Designesy-owned sites. Contract mode against your own DESIGN.md or DTCG file is the contract input in Action v2. |
| `api` | no | `https://www.designesy.org` | Base URL of the scoring engine (`/api/score` is appended). |
| `fail-on-error` | no | `true` | Fail the step when the engine is unreachable. Set `false` to warn instead. |
| `post-comment` | no | `true` | Post a summary comment on the pull request with the score and gate verdict. Only acts on `pull_request` events. Requires `pull-requests: write` permission. |
| `github-token` | no | `${{ github.token }}` | GitHub token for posting PR comments. Defaults to the auto-provisioned workflow token. |
| `sarif-output` | no | `""` | Path to write a SARIF v2.1.0 file. When set, the action writes a SARIF file for GitHub code-scanning. Upload with `github/codeql-action/upload-sarif@v4`. Only emitted for `designesy` format (carries per-check data). Empty disables. |
| `baseline` | no | `""` | Path to a committed baseline JSON file (`{ score, grade, date }`). Fails on regression, writes updated baseline on improvement. Empty disables the ratchet. |

Leave both `min-score` at `0` and `min-grade` empty to report the score without gating.

> **Note:** `format: review` and `format: google` return shapes that do not carry a numeric score/grade. The quality gate (`min-score`/`min-grade`) is automatically skipped for these formats: the result is emitted as the `result` output and Job Summary without gating. SARIF output is only available with `format: designesy` (default).

## Outputs

| output | description |
|---|---|
| `score` | Numeric design-contract score (0 to 100). Available for `designesy` and `canonical` formats. |
| `grade` | Letter grade (`A` to `F`). Present only when a contract grade exists. Available for `designesy` and `canonical` formats. |
| `pass-count` | Checks that returned PASS (designesy/canonical formats). |
| `fail-count` | Checks that returned FAIL (designesy/canonical formats). |
| `result` | Full scoring result as a JSON string (or markdown text for `review` format). Format depends on the `format` input. |
| `sarif-file` | Absolute path to the written SARIF file (only set when `sarif-output` is provided). |

The step writes a markdown summary (score, grade, pass/warn/fail/skip, gate verdict, baseline status, SARIF status) to the workflow **Job Summary** on every run.

## How it works

The Action calls `/api/score`. With a contract it runs 14 fidelity checks and 18 baseline checks on the deterministic engine that powers [designesy.org](https://www.designesy.org) and applies the score gate; without one it reports the 18 baseline findings and the grade is empty. There is no LLM in the scoring loop: each check is grounded in the published design-system contract and returns PASS/FAIL/WARN/SKIP with remediation guidance. An accessibility floor applies: accessibility below 60% caps a contract grade at C.

When triggered on a `pull_request` event with `post-comment: true` (default), the action posts a summary comment on the PR with the score, grade, and gate verdict. This requires `pull-requests: write` permission in the workflow.

### SARIF integration

When `sarif-output` is set, the action converts the check results into a SARIF v2.1.0 file:

- Each check becomes a **rule** (with id, name, shortDescription, defaultConfiguration.level, tags, precision, help/remediation)
- Each FAIL check becomes an **error-level result**; each WARN becomes a **warning-level result**
- The scored URL is the **artifact location** (design checks inspect live pages rather than source files)
- Stable `partialFingerprints` prevent duplicate alerts across runs

Upload the SARIF file to GitHub code-scanning with `github/codeql-action/upload-sarif@v4`. Design-contract findings appear in the same **Security > Code scanning** dashboard as CodeQL and Dependabot alerts.

The canonical `review-findings.json` schema (at [/specs/review-findings.json](https://www.designesy.org/specs/review-findings.json)) provides a shared format for design verification findings: one JSON envelope that Designesy, Google `@google/design.md`, Lighthouse, and jakubkrehel/skills all map into. Use `format: canonical` when aggregating findings from multiple verifiers.

### Baseline ratchet

When `baseline` is set, the action reads a committed JSON file and compares the current score:

- **Score improved** → writes an updated baseline file (the floor ratchets up). Commit the file to lock in the improvement.
- **Score unchanged** → no write (the floor holds).
- **Score regressed** → the step fails (regression detected). The baseline file is NOT overwritten, so the floor stays.
- **Baseline file missing** → creates an initial baseline at the current score (first run).
- **Baseline file invalid** → warns and skips the ratchet (user-fixable).

> The score engine is shared infrastructure; results are cached ~24h per URL. Gate on PRs that change your UI rather than on every push.
