#!/usr/bin/env node
/**
 * @designesy/score CLI - Check a URL against its own design contract, or read the 18 baseline checks.
 *
 * Runs locally - no server required. Fetches the target URL, extracts CSS + :root tokens,
 * runs the checks and prints a formatted report. With --contract <path> the engine runs
 * contract mode: 14 fidelity checks against your DESIGN.md or DTCG file and 18 baseline
 * checks that read no contract. Without a contract an outside site gets the 18 baseline
 * findings and no grade (designesy.org is held to Designesy's own contract automatically).
 *
 * Usage:
 *   designesy-score <url> [options]
 *   npx @designesy/score your-site.com --contract DESIGN.md
 *   npx @designesy/score designesy.org --format canonical --json
 *
 * Options:
 *   --contract <p>    Path to a DESIGN.md or DTCG token file to score against
 *   --format <f>      Emission format: designesy (default), canonical, review, google
 *   --scope <s>       Deprecated. universal is retired; contract applies to designesy.org
 *   --min-score <n>   Fail (exit 1) if score < n (default: 0 = disabled; needs --contract outside designesy.org)
 *   --min-grade <g>   Fail (exit 1) if grade is worse than g (default: "" = disabled; needs --contract outside designesy.org)
 *   --json            Output raw JSON (no formatted report)
 *   --quiet           Only output on failure (for CI noise reduction)
 *   --help, -h        Show this help
 */

import { readFileSync } from 'node:fs';
import { scoreUrl, normalizeInputUrl, isValidUrl, emitDesignesy, emitCanonical, emitGoogle, emitReview, type ScoreScope, type ScoreResultBody } from './engine.js';

const GRADE_RANK: Record<string, number> = { A: 5, B: 4, C: 3, D: 2, F: 1 };
const RESET = '\x1b[0m';
const DIM = '\x1b[2m';
const BOLD = '\x1b[1m';

function gradeColor(grade: string): string {
  const colors: Record<string, string> = { A: '\x1b[32m', B: '\x1b[36m', C: '\x1b[33m', D: '\x1b[35m', F: '\x1b[31m' };
  return colors[grade] || '\x1b[0m';
}

function statusIcon(status: string): string {
  switch (status) {
    case 'PASS': return '\x1b[32m✓\x1b[0m';
    case 'FAIL': return '\x1b[31m✗\x1b[0m';
    case 'WARN': return '\x1b[33m⚠\x1b[0m';
    case 'SKIP': return '\x1b[2m○\x1b[0m';
    case 'MANUAL': return '\x1b[2m?\x1b[0m';
    default: return '?';
  }
}

type AnyCheck = { id: string; item: string; category?: string; status: string; detail?: string; remediation?: string };

function printFindings(lines: string[], checks: AnyCheck[]): void {
  const issues = checks.filter((c) => c.status === 'FAIL' || c.status === 'WARN');
  if (issues.length === 0) return;
  lines.push('');
  lines.push(`${BOLD}Findings${RESET}`);
  for (const c of issues) {
    lines.push(`  ${statusIcon(c.status)} ${c.id} ${BOLD}${c.item}${RESET} ${DIM}[${c.category ?? ''}]${RESET}`);
    if (c.detail) lines.push(`     ${DIM}${c.detail}${RESET}`);
    if (c.remediation) lines.push(`     ${DIM}→ ${c.remediation}${RESET}`);
  }
}

function formatReport(result: ScoreResultBody, url: string): string {
  const lines: string[] = [];
  if ('mode' in result && result.mode === 'own-contract') {
    lines.push(`${BOLD}Designesy Contract Check${RESET}`);
    lines.push(`${DIM}URL:${RESET}      ${url}`);
    lines.push(`${DIM}Mode:${RESET}     contract (${String(result.ownContract.format)}${result.ownContract.name ? `: ${String(result.ownContract.name)}` : ''})`);
    const fScore = result.fidelity.score;
    const fGrade = result.fidelity.grade;
    if (fScore === null || fGrade === null) {
      lines.push(`${DIM}Fidelity:${RESET} not scored ${DIM}(${result.fidelity.nullReason?.detail ?? 'no scoreable checks'})${RESET}`);
    } else {
      lines.push(`${DIM}Fidelity:${RESET} ${gradeColor(fGrade)}${BOLD}${fScore}${RESET} ${gradeColor(fGrade)}${BOLD}${fGrade}${RESET}`);
    }
    const bScore = result.baseline.score;
    lines.push(`${DIM}Baseline:${RESET} ${bScore === null ? 'not scored' : `${BOLD}${bScore}${RESET} ${BOLD}${result.baseline.grade}${RESET}`} ${DIM}(findings only; weight ${result.baseline.total} checks)${RESET}`);
    lines.push(`${DIM}Checks:${RESET}   ${result.pass} pass · ${result.warn} warn · ${result.fail} fail · ${result.skip} skip · ${result.manual} manual ${DIM}(of ${result.total})${RESET}`);
    if (result.unreachableDetail) lines.push(`${DIM}${result.unreachableDetail}${RESET}`);
    printFindings(lines, result.checks as unknown as AnyCheck[]);
    return lines.join('\n');
  }
  if ('mode' in result && result.mode === 'no-contract') {
    lines.push(`${BOLD}Designesy Contract Check${RESET}`);
    lines.push(`${DIM}URL:${RESET}    ${url}`);
    lines.push(`${DIM}Mode:${RESET}   no contract: 18 baseline findings, no score and no grade`);
    if (result.unreachableDetail) {
      lines.push(`${DIM}${result.unreachableDetail}${RESET}`);
    } else if (result.unreachableDetail === undefined && result.score === null) {
      lines.push(`${DIM}Score:${RESET}  not scored ${DIM}(no contract)${RESET}`);
    }
    lines.push(`${DIM}Checks:${RESET} ${result.pass} pass · ${result.warn} warn · ${result.fail} fail · ${result.skip} skip · ${result.manual} manual ${DIM}(of ${result.total})${RESET}`);
    if (result.hint) lines.push(`${DIM}Hint:${RESET} ${result.hint}`);
    if (result.deprecation) lines.push(`${DIM}Deprecated:${RESET} ${result.deprecation.detail}`);
    if (result.designMd?.detail) lines.push(`${DIM}${result.designMd.detail}${RESET}`);
    printFindings(lines, result.checks as unknown as AnyCheck[]);
    return lines.join('\n');
  }
  // Strict rules (designesy.org) or a legacy raw result.
  const strict = result as import('./engine.js').ScoreResult;
  lines.push(`${BOLD}Designesy Contract Check${RESET}`);
  lines.push(`${DIM}URL:${RESET}    ${url}`);
  if (strict.score === null || strict.grade === null) {
    lines.push(`${DIM}Score:${RESET}  ${BOLD}not scored${RESET} ${DIM}(${strict.unreachableReason ?? 'unreadable'})${RESET}`);
    if (strict.unreachableDetail) lines.push(`${DIM}${strict.unreachableDetail}${RESET}`);
  } else {
    lines.push(`${DIM}Score:${RESET}  ${gradeColor(strict.grade)}${BOLD}${strict.score}${RESET} ${gradeColor(strict.grade)}${BOLD}${strict.grade}${RESET}`);
  }
  lines.push(`${DIM}Checks:${RESET} ${strict.pass} pass · ${strict.warn} warn · ${strict.fail} fail · ${strict.skip} skip ${DIM}(of ${strict.total})${RESET}`);
  if (strict.a11yFloorApplied) lines.push(`${DIM}a11y floor applied (score capped at C)${RESET}`);
  if (strict.hardFailCeilingApplied && strict.hardFailCeilingReason) lines.push(`${DIM}hard-fail ceiling: ${strict.hardFailCeilingReason}${RESET}`);

  // Slop + originality
  if (strict.slop.total > 0) {
    lines.push(`${DIM}Anti-slop:${RESET} -${strict.slop.total}pts (${strict.slop.convergences || 'none'})`);
  }
  if (strict.originality.points > 0) {
    lines.push(`${DIM}Originality:${RESET} +${strict.originality.points}pts (${strict.originality.summary})`);
  }

  // Category breakdown
  if (strict.categoryScores) {
    lines.push('');
    lines.push(`${BOLD}Categories${RESET}`);
    const catEntries = Object.entries(strict.categoryScores).sort((a, b) => (b[1]?.weight ?? 0) - (a[1]?.weight ?? 0));
    for (const [cat, info] of catEntries) {
      if (!info || info.score === null) continue;
      const catScore = info.score;
      const catGrade = catScore >= 90 ? 'A' : catScore >= 80 ? 'B' : catScore >= 70 ? 'C' : catScore >= 60 ? 'D' : 'F';
      const w = info.weight ?? 0;
      const p = info.pass ?? 0, f = info.fail ?? 0, wn = info.warn ?? 0, s = info.skip ?? 0;
      lines.push(`  ${gradeColor(catGrade)}${String(catScore).padStart(5)}${RESET} ${DIM}w${w}${RESET}  ${cat.padEnd(16)} ${p}p/${wn}w/${f}f/${s}s`);
    }
  }

  printFindings(lines, strict.checks as unknown as AnyCheck[]);
  return lines.join('\n');
}

function printUsage(): void {
  console.log(`
designesy-score: Check a URL against its own design contract, or read the 18 baseline checks.

Runs locally: no server required. Fetches the URL, extracts CSS + tokens,
and runs the checks in one process.

Usage:
  designesy-score <url> [options]

Options:
  --contract <p>    Path to a DESIGN.md or DTCG token file (14 fidelity + 18 baseline checks)
  --format <f>      Emission format: designesy (default), canonical, review, google
  --scope <s>       Deprecated: contract applies to designesy.org; universal is retired
  --min-score <n>   Exit 1 if score < n (default: 0 = disabled)
  --min-grade <g>   Exit 1 if grade worse than g (A/B/C/D/F, default: disabled)
  --json            Output raw JSON (no formatted report)
  --quiet           Only output on failure
  --help, -h        Show this help

Examples:
  designesy-score your-site.com --contract DESIGN.md --min-score 70 --min-grade B
  designesy-score your-site.com --contract tokens.json --format canonical --json
  designesy-score your-site.com --json
  designesy-score designesy.org --min-grade B
`);
}

interface ParsedArgs {
  url: string;
  format: string;
  scope: string;
  contract: string;
  minScore: number;
  minGrade: string;
  json: boolean;
  quiet: boolean;
}

function parseArgs(argv: string[]): ParsedArgs {
  const args: ParsedArgs = { url: '', format: 'designesy', scope: '', contract: '', minScore: 0, minGrade: '', json: false, quiet: false };
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--format') { args.format = argv[++i] || ''; continue; }
    if (a === '--scope') { args.scope = argv[++i] || ''; continue; }
    if (a === '--contract') { args.contract = argv[++i] || ''; continue; }
    if (a === '--min-score') { args.minScore = parseFloat(argv[++i] || '0') || 0; continue; }
    if (a === '--min-grade') { args.minGrade = (argv[++i] || '').toUpperCase().charAt(0); continue; }
    if (a === '--json') { args.json = true; continue; }
    if (a === '--quiet') { args.quiet = true; continue; }
    if (a === '--help' || a === '-h') { printUsage(); process.exit(0); }
    if (a.startsWith('--')) { console.error(`Unknown option: ${a}`); process.exit(2); }
    rest.push(a);
  }
  if (rest.length > 0) args.url = rest[0];
  return args;
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const args = parseArgs(argv);

  if (!args.url) {
    console.error('Error: URL is required. Use --help for usage.');
    process.exit(2);
  }

  const VALID_FORMATS = ['designesy', 'canonical', 'review', 'google'];
  if (!VALID_FORMATS.includes(args.format)) {
    console.error(`Error: --format must be one of ${VALID_FORMATS.join(', ')} (got "${args.format}").`);
    process.exit(2);
  }

  if (args.minGrade && !(args.minGrade in GRADE_RANK)) {
    console.error(`Error: --min-grade must be one of A, B, C, D, F (got "${args.minGrade}").`);
    process.exit(2);
  }

  const url = normalizeInputUrl(args.url);
  if (!url || !isValidUrl(url)) {
    console.error(`Error: Invalid URL "${args.url}". Enter a valid domain like designesy.org or nike.com.`);
    process.exit(2);
  }

  let scope: ScoreScope | undefined;
  if (args.scope === 'contract' || args.scope === 'universal') scope = args.scope;
  if (args.scope && !scope) {
    console.error(`Error: --scope must be "contract" or "universal" (got "${args.scope}").`);
    process.exit(2);
  }

  let contractContent: string | undefined;
  if (args.contract) {
    try {
      contractContent = readFileSync(args.contract, 'utf8');
    } catch (e) {
      console.error(`Error: could not read contract file "${args.contract}": ${e instanceof Error ? e.message : String(e)}`);
      process.exit(2);
    }
    if (args.format !== 'designesy') {
      console.error('Error: contract mode answers in --format designesy only (canonical, review and google do not apply to a contract run).');
      process.exit(2);
    }
    if (scope === 'universal') {
      console.error('Error: --scope universal cannot be combined with --contract: scope universal is retired.');
      process.exit(2);
    }
  }

  // Outside designesy.org, a score or grade gate needs a contract: there is no grade without one.
  let selfHost = false;
  try { const h = new URL(url).hostname.toLowerCase(); selfHost = h === 'designesy.org' || h === 'www.designesy.org'; } catch { /* validated above */ }
  if (!contractContent && !selfHost && (args.minScore > 0 || args.minGrade)) {
    console.error('Error: --min-score and --min-grade need a contract outside designesy.org: there is no score or grade without one. Pass --contract <path>.');
    process.exit(2);
  }

  // Progress and the gate verdict go to stderr: stdout carries only the
  // result, so --json and the JSON formats pipe straight into a parser.
  if (!args.quiet) {
    const mode = contractContent ? `contract ${args.contract}` : scope ? `scope=${scope}` : 'auto';
    console.error(`${DIM}Scoring ${url} locally (engine, ${mode})…${RESET}`);
  }

  let result: ScoreResultBody;
  try {
    result = await scoreUrl(url, contractContent !== undefined ? { contract: { content: contractContent, format: 'auto' }, ...(scope ? { scope } : {}) } : scope);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    console.error(`Error: Could not score ${url}: ${msg}`);
    process.exit(1);
  }

  if (args.format === 'review') {
    let markdown: string;
    try { markdown = emitReview(url, result); } catch (e) { console.error(`Error: ${e instanceof Error ? e.message : String(e)}`); process.exit(2); }
    if (args.json) {
      console.log(JSON.stringify({ ok: true, markdown }));
    } else {
      console.log(markdown);
    }
  } else if (args.format === 'google') {
    const out = emitGoogle(result);
    if (args.json || !args.quiet) console.log(JSON.stringify(out, null, 2));
  } else if (args.format === 'canonical') {
    const out = emitCanonical(url, result);
    if (args.json || !args.quiet) console.log(JSON.stringify(out, null, 2));
  } else {
    // designesy (default)
    const out = emitDesignesy(result);
    if (args.json) {
      console.log(JSON.stringify(out, null, 2));
    } else if (!args.quiet) {
      console.log(formatReport(result, url));
    }
  }

  // Gate check (exit code)
  const isOwnContract = 'mode' in result && result.mode === 'own-contract';
  const isNoContract = 'mode' in result && result.mode === 'no-contract';

  if (isNoContract) {
    const nc = result as import('./own-contract/no-contract.js').NoContractBody;
    if (nc.unreachable) {
      console.error(`\n${BOLD}Quality gate failed${RESET}: ${nc.unreachableDetail ?? 'the target could not be read'}`);
      process.exit(1);
    }
    if (!args.quiet) console.error(`\n${BOLD}No grade${RESET}: baseline findings only. Pass --contract <path> to score against a contract.`);
    return;
  }

  const score = isOwnContract
    ? (result as import('./own-contract/local.js').LocalOwnContractBody).fidelity.score
    : (result as import('./engine.js').ScoreResult).score;
  const grade = isOwnContract
    ? (result as import('./own-contract/local.js').LocalOwnContractBody).fidelity.grade
    : (result as import('./engine.js').ScoreResult).grade;

  // An unreadable target fails the gate outright. It must NOT pass by default:
  // a CI gate that goes green because the site was unreachable is worse than no
  // gate, and it must not be compared against a floor — there is no measurement
  // to compare. This is the exit-code consequence of the unreachable state.
  if (score === null || grade === null) {
    const detail = isOwnContract
      ? ((result as import('./own-contract/local.js').LocalOwnContractBody).unreachableDetail
        ?? (result as import('./own-contract/local.js').LocalOwnContractBody).fidelity.nullReason?.detail
        ?? 'the target could not be read')
      : ((result as import('./engine.js').ScoreResult).unreachableDetail ?? 'the target could not be read');
    console.error(`\n${BOLD}Quality gate failed${RESET}: ${detail}`);
    process.exit(1);
  }

  if (args.minScore > 0 && score < args.minScore) {
    console.error(`\n${BOLD}Quality gate failed${RESET}: score ${score} is below the ${args.minScore} floor.`);
    process.exit(1);
  }
  if (args.minGrade && GRADE_RANK[grade] < GRADE_RANK[args.minGrade]) {
    console.error(`\n${BOLD}Quality gate failed${RESET}: grade ${grade} is worse than the ${args.minGrade} minimum.`);
    process.exit(1);
  }

  if (!args.quiet) {
    console.error(`\n${BOLD}Quality gate passed${RESET}`);
  }
}

main().catch((e) => {
  console.error(`Unhandled error: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
