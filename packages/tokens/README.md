# @designesy/tokens

[![npm version](https://img.shields.io/npm/v/@designesy/tokens?color=blue&label=npm)](https://www.npmjs.com/package/@designesy/tokens)
[![npm downloads](https://img.shields.io/npm/dw/@designesy/tokens)](https://www.npmjs.com/package/@designesy/tokens)
[![license](https://img.shields.io/npm/l/@designesy/tokens?color=green)](./LICENSE)
[![CI](https://github.com/LE-VAI/designesy-org/actions/workflows/ci.yml/badge.svg)](https://github.com/LE-VAI/designesy-org/actions/workflows/ci.yml)
[![dependencies](https://img.shields.io/badge/dependencies-0-blue)](./package.json)
[![DTCG](https://img.shields.io/badge/DTCG-2025.10-blue)](https://www.designtokens.org/)
[![Node](https://img.shields.io/badge/node-%3E%3D18-green)](./package.json)

Standalone DTCG 2025.10 design token validator. 20 conformance checks. Zero dependencies. Works offline.

## Why

The W3C Design Tokens Format Module reached its first stable version (2025.10) on October 28, 2025, backed by over 24 organizations including Adobe, Google, Meta, and Figma. Token adoption reached 86% of teams in the zeroheight Design Systems Report 2026 (up from 84% in 2025).

Most token checkers ship bundled inside full compilers such as Terrazzo (`co check`). `@designesy/tokens` is a zero-dependency, standalone DTCG 2025.10 CLI and programmatic validator built for CI pipelines and local token checks.

## Install

```bash
# One-off (no install needed)
npx @designesy/tokens tokens.json

# Or install locally
npm install --save-dev @designesy/tokens
```

## Usage

### Validate a local file

```bash
npx @designesy/tokens tokens.json
```

Output:
```
Designesy Tokens Validator — DTCG 2025.10
Source: tokens.json
Tokens: 47

Score: 90/100  Grade: A  —  18 pass, 2 warn, 0 fail

  ✓ t01  PASS  Every token has $type (direct or inherited)
  ✓ t02  PASS  Every token has $value
  ✓ t03  PASS  Semantic tokens have $description
  ~ t04  WARN  Color tokens use OKLCH or Display-P3
         3 primitive color(s) using legacy hex (valid DTCG, should migrate to OKLCH)
  ✓ t05  PASS  Custom types namespaced under $extensions
  ✓ t06  PASS  Aliases resolve to valid typed tokens
  ~ t07  WARN  $schema property present
  ✓ t08  PASS  DTCG 2025.10 structural validation
  ✓ t09  PASS  No type drift between themes
  ✓ t10  PASS  Dimension units are px or rem only
  ✓ t11  PASS  $type is one of 13 DTCG types plus 2 extensions (string, boolean)
  ✓ t12  PASS  Token names don't start with $ (except $root)
  ✓ t13  PASS  Token names don't contain {, }, or .
  ✓ t14  PASS  $value matches $type structure (primitives)
  ✓ t15  PASS  Color value well-formedness
  ✓ t16  PASS  Composite type structure
  ✓ t17  PASS  Canonical $value:"{ref}" alias syntax
  ✓ t18  PASS  Alias type compatibility
  ✓ t19  PASS  Circular reference detection
  ✓ t20  PASS  $deprecated value valid

Result: PASS with 2 warning(s)
```

### Validate a remote URL

```bash
npx @designesy/tokens https://www.designesy.org/export/dtcg
```

### CI gate: fail if score falls below threshold

```bash
npx @designesy/tokens tokens.json --min-score 80
# Exit code 0 if score ≥ 80, exit code 1 if below
```

### JSON output for piping

```bash
npx @designesy/tokens tokens.json --json
```

### Quiet mode (only output on failure)

```bash
npx @designesy/tokens tokens.json --quiet
```

## The 20 Checks

| ID | Check | PASS | WARN | FAIL |
|----|-------|------|------|------|
| t01 | Every token has `$type` (direct or inherited) | All typed | none | Any missing |
| t02 | Every token has `$value` | All valued | none | Any missing |
| t03 | Semantic tokens have `$description` | All described | Primitive missing | Semantic missing |
| t04 | Color tokens use OKLCH or Display-P3 | All structured | Legacy hex primitives | Semantic uses bare hex |
| t05 | Custom types namespaced under `$extensions` | Namespaced | none | Bare custom type |
| t06 | Aliases resolve to valid typed tokens | All resolve | none | Dangling reference |
| t07 | `$schema` property present | Present | Missing (no editor validation) | none |
| t08 | DTCG 2025.10 structural validation | Passes | none | Schema violation |
| t09 | No type drift between themes | Consistent | none | Drift detected |
| t10 | Dimension units are px or rem only | Valid units | none | Invalid unit |
| t11 | `$type` is one of 13 DTCG types plus 2 extensions (`string`, `boolean`) | All DTCG types | Extension type used | Invalid type name |
| t12 | Token names don't start with `$` (except `$root`) | All valid | none | Name starts with `$` |
| t13 | Token names don't contain `{`, `}`, or `.` | All valid | none | Forbidden character |
| t14 | `$value` matches `$type` structure (primitives) | All conform | none | Value/type mismatch |
| t15 | Color value well-formedness | All well-formed | none | Malformed color |
| t16 | Composite type structure | All valid | none | Missing required child |
| t17 | Canonical `$value:"{ref}"` alias syntax | All valid | none | Invalid alias syntax |
| t18 | Alias type compatibility | All compatible | none | Type mismatch |
| t19 | Circular reference detection | No cycles | none | Circular chain detected |
| t20 | `$deprecated` value valid | All valid | none | Invalid value type |

## Token types

t11 checks each `$type` against 13 DTCG types plus 2 extensions (`string`, `boolean`).

| Group | Types | t11 result |
|-------|-------|------------|
| DTCG 2025.10 primitive (7) | `color`, `dimension`, `fontFamily`, `fontWeight`, `duration`, `cubicBezier`, `number` | PASS |
| DTCG 2025.10 composite (6) | `strokeStyle`, `border`, `transition`, `shadow`, `gradient`, `typography` | PASS |
| Extension (2) | `string`, `boolean` | WARN |
| Any other value, such as `colour` or `radius` | | FAIL |

DTCG 2025.10 defines 13 types. `string` and `boolean` are outside it, and some tools emit them, so the validator accepts both and reports each use. The t11 WARN detail gives the number of tokens that use an extension type and names up to 5 of their paths. t14 still checks their values: a `string` token needs a JSON string, and a `boolean` token needs `true` or `false`.

## Scoring

20 checks. PASS = 1 point, WARN = 0.5 points, FAIL = 0 points.

Score = (points / 20) × 100

| Grade | Score |
|-------|-------|
| A | ≥ 90 |
| B | ≥ 80 |
| C | ≥ 70 |
| D | ≥ 60 |
| F | < 60 |

## Programmatic API

```typescript
import { validateTokens, validateTokenString } from '@designesy/tokens';

// From a parsed object
const result = validateTokens(tokenJsonObject, 'tokens.json');
console.log(result.score);  // 90
console.log(result.grade);  // 'A'
console.log(result.valid);  // true (no FAILs)

// From a JSON string
const result2 = validateTokenString(jsonString, 'tokens.json');
if ('error' in result2) {
  console.error(result2.error);
}
```

## GitHub Actions

Use this package as a CI gate to validate your design tokens on every PR.
The example below uses SHA-pinned actions for supply-chain security;
Dependabot bumps the SHAs when new versions land.

```yaml
name: Validate design tokens
on: [pull_request]
permissions:
  contents: read
jobs:
  tokens:
    runs-on: ubuntu-latest
    steps:
      # SHA-pinned (replace with current SHAs from the action repos)
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
        with:
          node-version: '22'
      - run: npx @designesy/tokens@0.3.0 tokens.json --min-score 80
```

Or use the composite action (no Node setup needed):

```yaml
- uses: LE-VAI/designesy-org/.github/actions/tokens-validate@v1
  with:
    url: https://example.com/tokens.json
    min-score: 80
```

## Spec Reference

- [W3C Design Tokens Format Module 2025.10](https://www.designtokens.org/)
- [DTCG JSON Schema](https://www.designtokens.org/schemas/2025.10/format.json)
- [Designesy Tokens Contract](https://www.designesy.org/contracts/tokens)

## License

MIT © [Designesy](https://www.designesy.org)