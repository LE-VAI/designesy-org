# @designesy/cli

Unified CLI for the Designesy design-verification toolkit. Single entry point that dispatches to `tokens` (DTCG 2025.10 token validation) and `score` (contract conformance: 14 fidelity checks and 18 baseline checks) subcommands.

## Install

```bash
npm install --save-dev @designesy/cli @designesy/tokens @designesy/score
# or
npx @designesy/cli <command>
```

## Usage

```bash
# Validate a DTCG token file (20 conformance checks)
designesy tokens https://www.designesy.org/export/dtcg
designesy tokens ./tokens.json --json

# Check a URL against your own contract, or read the 18 baseline checks
designesy score designesy.org
designesy score linear.app --min-score 70 --min-grade B
designesy score stripe.com --format review

# Help
designesy help
designesy tokens --help
designesy score --help
```

## Commands

### `designesy tokens <url|file>`

Validates a DTCG 2025.10 design token file against the W3C Design Tokens Format Module spec. 20 conformance checks. Zero dependencies. Works offline with local files.

See [@designesy/tokens](https://www.npmjs.com/package/@designesy/tokens) for full documentation.

### `designesy score <url>`

Checks a URL against its own design contract (14 fidelity checks and 18 baseline checks); without a contract it returns the 18 baseline findings and no grade. Fetches the page, extracts CSS + `:root` tokens, and runs every check that needs no browser locally, with no Designesy server; the browser checks return MANUAL.

See [@designesy/score](https://www.npmjs.com/package/@designesy/score) for full documentation.

## GitHub Actions

Both subcommands can run in CI. The score gate is the Designesy Contract Check action, and token validation has a composite action in the same repo:

```yaml
# Score gate
- uses: LE-VAI/designesy-org@v1
  with:
    url: https://your-app.vercel.app
    min-grade: B

# Token validation
- uses: LE-VAI/designesy-org/.github/actions/tokens-validate@v1
  with:
    url: https://example.com/export/dtcg
    min-score: 80
```

See the [action README](https://github.com/LE-VAI/designesy-org/tree/main/action) for every input.

## Architecture

The CLI is a thin dispatcher: it spawns the `tokens` and `score` subpackage CLIs as child processes and forwards `argv`. This means:

- Each subpackage can be used on its own (`npx @designesy/tokens`, `npx @designesy/score`)
- The unified CLI depends on both subpackages, and npm installs them with it
- No engine code is duplicated: the CLI carries zero scoring logic

## License

MIT © [Designesy](https://www.designesy.org)