#!/usr/bin/env node
/**
 * Results language gate: one value reads one way on every result surface.
 *
 * WHY THIS EXISTS
 * The results audit of 2026-10-10 found one concept rendered up to seven ways:
 * the score as "67.9%", "70%", "51/100", "D · 67.9" and "67.9 %"; a category
 * at 50 drawn blue, yellow and red under three colour rules; grade D orange,
 * red and yellow; pass green on the score form and blue in the instrument;
 * "N/A", "skipped" and "not applicable" for one status; "composite" naming two
 * different numbers. Each surface had its own copy of the words, the formats
 * and the colour thresholds, so they drifted apart one edit at a time.
 *
 * One language for results: score as "67.9 /100", one
 * decimal; the contract's grade tokens for grades; one three-step rule (80, 60)
 * for categories and checks, pass in the contract's green; the plain names
 * (Contract score, Combined score, Standard and Strict rules, failed check,
 * Needs work, Needs a browser run, Does not apply, Typography, Interface feel,
 * Control polish, Color roles, Page basics, DESIGN.md). They live in
 * app/score/verdict.ts; this gate holds every visitor surface to them.
 *
 * WHAT IT ASSERTS
 *   1. verdict.ts: the score format, the category tone (equal to the
 *      cohort module's scoreTone at every score), the grade bands (equal to the
 *      engine's computeGrade at every tenth), the scale position, the status
 *      words and counts, and the attention line.
 *   2. No visitor surface carries a retired term or format: "Legitimacy",
 *      "contract violation", "universal scope", "N/A", "Manual", "by a
 *      person", the old category names as labels, "composite" as a word, a
 *      score printed with "%", its own colour thresholds, or fmtPct.
 *   3. The share card and the badge draw each grade in its own grade token
 *      (a hex in globals.css, whatever its value), and the shared readout
 *      holds no colour literal.
 *
 * PROVING IT CAN FAIL
 * Each surface assertion is run once on a copy of score-form.tsx with one
 * retired form put back ("Legitimacy Score", "{x}%", "'N/A'"), and must fail.
 *
 * Usage:  node scripts/check-results-language.mjs
 * Exits 1 on any failure. Needs Node 22.18+ (type stripping for verdict.ts).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.join(HERE, '..');
const require = createRequire(path.join(APP, 'package.json'));
const ts = require('typescript');

const emitWarning = process.emitWarning;
process.emitWarning = (warning, ...rest) =>
  String(warning).includes('Module type of') ? undefined : emitWarning.call(process, warning, ...rest);

const V = await import(pathToFileURL(path.join(APP, 'app', 'score', 'verdict.ts')).href);

/** Named function declarations from a TypeScript file, as runnable JavaScript. */
function shipped(file, names) {
  const src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const parts = [];
  for (const st of sf.statements) {
    if (ts.isFunctionDeclaration(st) && st.name && names.includes(st.name.text)) {
      parts.push(src.slice(st.getStart(sf), st.end).replace(/^export\s+/, ''));
    }
  }
  assert.equal(parts.length, names.length, `expected ${names.join(', ')} in ${path.relative(APP, file)}`);
  const { outputText } = ts.transpileModule(parts.join('\n'), { compilerOptions: { module: ts.ModuleKind.None, target: ts.ScriptTarget.ES2020 } });
  return new Function(`${outputText}\nreturn { ${names.join(', ')} };`)();
}

const read = (rel) => fs.readFileSync(path.join(APP, rel), 'utf8');
/** Source without comments, so a retired term may be named in a comment explaining its retirement. */
function code(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'`\\])\/\/[^\n]*/g, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
}

const failures = [];
function check(name, fn) {
  try {
    fn();
    console.log(`  ok    ${name}`);
  } catch (err) {
    failures.push(name);
    console.log(`  FAIL  ${name}\n        ${String(err.message).split('\n').join('\n        ')}`);
  }
}

console.log('results language');

// ── 1. The words and formats ───────────────────────────────────────────────
check('score format: one decimal, "/100" beside it', () => {
  assert.equal(V.fmtScore(67.9), '67.9');
  assert.equal(V.fmtScore(70), '70.0');
  assert.equal(V.fmtScore(56.599999999999994), '56.6');
  assert.equal(V.fmtScore(100), '100.0');
  assert.equal(V.fmtCategory(87.5), '88');
});

check('category tone equals the cohort scoreTone at every score', () => {
  const { scoreTone } = shipped(path.join(APP, 'app', 'lib', 'data', 'cohort.ts'), ['scoreTone']);
  for (let s = 0; s <= 1000; s++) assert.equal(V.categoryTone(s / 10), scoreTone(s / 10), `at ${s / 10}`);
  assert.equal(V.categoryTone(null), 'none');
  assert.deepEqual(['PASS', 'WARN', 'FAIL', 'SKIP', 'MANUAL'].map(V.statusTone), ['pass', 'warn', 'fail', 'none', 'none']);
});

check("grade bands equal the engine's computeGrade at every tenth", () => {
  const { computeGrade } = shipped(path.join(APP, 'app', 'api', 'score', 'route.ts'), ['computeGrade']);
  for (let s = 0; s <= 1000; s++) {
    const score = s / 10;
    const band = V.GRADE_BANDS.find((b) => score >= b.from && (score < b.to || (b.to === 100 && score <= 100)));
    assert.equal(band?.grade, computeGrade(score), `at ${score}`);
  }
});

check('scale position: F takes a third, D to A a sixth each', () => {
  assert.equal(V.scalePosition(0), 0);
  assert.ok(Math.abs(V.scalePosition(60) - 1 / 3) < 1e-9);
  assert.ok(Math.abs(V.scalePosition(80) - 2 / 3) < 1e-9);
  assert.equal(V.scalePosition(100), 1);
  assert.ok(Math.abs(V.scalePosition(30) - 1 / 6) < 1e-9);
});

check('status words, counts and the attention line', () => {
  assert.deepEqual(V.STATUS_LABEL, { PASS: 'Pass', FAIL: 'Fail', WARN: 'Needs work', MANUAL: 'Needs a browser run', SKIP: 'Does not apply' });
  assert.equal(V.statusCount('WARN', 1), '1 needs work');
  assert.equal(V.statusCount('WARN', 12), '12 need work');
  assert.equal(V.statusCount('SKIP', 1), '1 does not apply');
  assert.equal(V.statusCount('MANUAL', 3), '3 need a browser run');
  assert.equal(V.statusCountWords('SKIP', 10), 'do not apply');
  assert.equal(V.attentionLine({ score: 50, fail: 1, warn: 3, manual: 0, skip: 2 }), '1 failed · 3 need work');
  assert.equal(V.attentionLine({ score: 100, fail: 0, warn: 0, manual: 1 }), '1 needs a browser run');
  assert.equal(V.attentionLine({ score: 100, fail: 0, warn: 0, manual: 0, skip: 1 }), 'All passed');
  assert.equal(V.attentionLine({ score: null, manual: 1, skip: 0 }), 'Not measured: needs a browser run');
  assert.equal(V.attentionLine({ score: null, manual: 0, skip: 1 }), 'Not measured: does not apply');
  assert.equal(V.scopeLabel('universal'), 'Standard rules');
  assert.equal(V.scopeLabel('contract'), 'Strict rules');
  assert.deepEqual(['cadence', 'takt', 'poise', 'semantic', 'identity', 'spec'].map(V.categoryLabel),
    ['Typography', 'Interface feel', 'Control polish', 'Color roles', 'Page basics', 'DESIGN.md']);
});

// ── 2. The visitor surfaces ────────────────────────────────────────────────
const SURFACES = [
  'app/score/score-form.tsx',
  'app/score/verify-form.tsx',
  'app/score/report/score-report.tsx',
  'app/score/result-parts.tsx',
  'app/score/score-empty-run.tsx',
  'app/score/no-contract-result.tsx',
  'app/score/contract-attach.tsx',
  'app/score/sample-contract.ts',
  'app/score/report/page.tsx',
  'app/score/report/opengraph-image.tsx',
  'app/score/target-landing.tsx',
  'app/score/page.tsx',
  'app/score/lovable/page.tsx',
  'app/score/v0/page.tsx',
  'app/score/bolt/page.tsx',
  'app/score/opengraph-image.tsx',
  'app/score/badge/route.ts',
  'app/lib/badge/live-badge.ts',
  'app/badge/page.tsx',
  'app/badge/live-badge-builder.tsx',
  'app/lib/engine/instrument.tsx',
  'app/lib/audit-copy.ts',
  'app/lib/compare-copy.ts',
  'app/lib/drift-copy.ts',
  'app/lib/readiness-copy.ts',
  'app/lib/monitor-copy.ts',
  'app/monitor/page.tsx',
  'app/monitor/monitor-form.tsx',
  'app/monitor/monitor-no-contract.tsx',
  'app/lib/guardrails-copy.ts',
  'app/guardrails/page.tsx',
  'app/guardrails/guardrails-form.tsx',
  'app/guardrails/guardrails-no-contract.tsx',
  'app/compare/page.tsx',
  'app/compare/compare-form.tsx',
  'app/compare/compare-no-contract.tsx',
  'app/drift/page.tsx',
  'app/drift/drift-form.tsx',
  'app/drift/drift-no-contract.tsx',
  'app/readiness/page.tsx',
  'app/readiness/readiness-form.tsx',
  'app/readiness/readiness-no-contract.tsx',
  'app/report/page.tsx',
  'app/report/report-form.tsx',
  // /score/contract: its builders and every result component.
  'app/score/contract/copy.ts',
  'app/score/contract/contract-form.tsx',
  'app/score/contract/contract-readout.tsx',
  'app/score/contract/contract-findings.tsx',
  'app/score/contract/contract-receipt.tsx',
  'app/score/contract/first-finding.tsx',
  'app/score/contract/contract-problems.tsx',
];
const RETIRED = [
  [/legitimacy/i, 'the old score name ("Contract score")'],
  [/contract violation/i, '"contract violation" ("failed check")'],
  [/\b(universal|contract) scope\b/i, 'a scope name ("Standard rules", "Strict rules")'],
  [/\bN\/A\b/, '"N/A" ("Does not apply")'],
  [/['"`>]\s*Manual( checks)?\s*[<'"`]/, '"Manual" ("Needs a browser run")'],
  [/by a person/i, '"by a person" ("needs a browser run")'],
  [/['"`>]\s*(Cadence|Takt|Poise|Semantic|Identity|Spec)\s*[<'"`]/, 'an old category name as a label'],
  [/\bcomposite\b/i, '"composite" ("Combined score" for the four-engine number, "contract score" for the one engine)'],
  [/\bfmtPct\b/, 'fmtPct (scores take fmtScore and "/100")'],
  [/\{[^{}]*\bscore\b[^{}]*\}%|\bscore\}%|score\.toFixed\(1\)\}%/i, 'a score printed with "%"'],
  [/score\s*>=\s*90\s*\?/, 'a colour threshold of its own (categoryTone, the grade tokens)'],
];
function retiredIn(src) {
  const c = code(src);
  return RETIRED.filter(([re]) => re.test(c)).map(([, why]) => why);
}

check(`no retired term or format on ${SURFACES.length} visitor surfaces`, () => {
  const bad = [];
  for (const rel of SURFACES) for (const why of retiredIn(read(rel))) bad.push(`${rel}: ${why}`);
  assert.deepEqual(bad, []);
});

check('the surface check fails on each retired form put back (the gate can fail)', () => {
  const form = read('app/score/score-form.tsx');
  for (const [inject, expect] of [
    ['<span className="x">Legitimacy Score</span>', /old score name/],
    ['<span>{result.score}%</span>', /printed with "%"/],
    ["const t = 'N/A';", /N\/A/],
    ['<b>Takt</b>', /old category name/],
  ]) {
    const hits = retiredIn(form + '\n' + inject + '\n');
    assert.ok(hits.some((h) => expect.test(h)), `putting back ${inject} was not caught`);
  }
});

// ── 3. Colours outside CSS ─────────────────────────────────────────────────
check("share card and badge draw each grade in its own grade token", () => {
  const css = read('app/globals.css');
  const darkBlock = css.slice(css.indexOf(':root {'), css.indexOf('[data-theme="light"] {'));
  const lightStart = css.indexOf('[data-theme="light"] {');
  const lightBlock = css.slice(lightStart, css.indexOf('\n}', lightStart));
  const token = (block, g) => (block.match(new RegExp(`--grade-${g}:\\s*(#[0-9a-fA-F]{6})`)) || [])[1]?.toLowerCase();
  const grades = ['a', 'b', 'c', 'd', 'f'];
  const dark = Object.fromEntries(grades.map((g) => [g.toUpperCase(), token(darkBlock, g)]));
  const light = Object.fromEntries(grades.map((g) => [g.toUpperCase(), token(lightBlock, g)]));
  // The share card is a dark image: its grade bands are the dark grade tokens.
  const og = read('app/score/opengraph-image.tsx');
  const bands = Object.fromEntries([...og.matchAll(/grade: '([A-F])', color: '(#[0-9a-fA-F]{6})'/g)].map((m) => [m[1], m[2].toLowerCase()]));
  assert.deepEqual(bands, dark, 'opengraph-image.tsx BANDS');
  // The live badge carries its own ground, dark and light, and its letter is
  // that ground's grade text token, --grade-<g>-ink.
  // A var() is followed inside the same block (dark C's letter is var(--ink)).
  const valueOf = (block, name, seen = new Set()) => {
    const v = (block.match(new RegExp(`(?:^|[\\s;{])${name}:\\s*([^;]+);`)) || [])[1]?.trim();
    const ref = v?.match(/^var\((--[\w-]+)\)$/);
    if (ref && !seen.has(ref[1])) return valueOf(block, ref[1], seen.add(ref[1]));
    return v?.toLowerCase();
  };
  const inkOf = (block, g) => valueOf(block, `--grade-${g}-ink`);
  const darkInk = Object.fromEntries(grades.map((g) => [g.toUpperCase(), inkOf(darkBlock, g)]));
  const lightInk = Object.fromEntries(grades.map((g) => [g.toUpperCase(), inkOf(lightBlock, g)]));
  const badge = read('app/lib/badge/live-badge.ts');
  const inkTable = badge.match(/export const GRADE_INK[^=]*=\s*\{([\s\S]*?)\n\};/)?.[1] ?? '';
  const letters = (ground) =>
    Object.fromEntries(
      [...(inkTable.match(new RegExp(`${ground}:\\s*\\{([\\s\\S]*?)\\}`))?.[1] ?? '').matchAll(/([A-F]): '(#[0-9a-fA-F]{6})'/g)].map((m) => [m[1], m[2].toLowerCase()]),
    );
  assert.deepEqual(letters('dark'), darkInk, 'live-badge.ts GRADE_INK.dark');
  assert.deepEqual(letters('light'), lightInk, 'live-badge.ts GRADE_INK.light');
  // The shared readout draws every grade through the CSS tokens, so it holds
  // no colour literal of its own. (Retired colours anywhere in app/ are
  // check-retired-literals' job.)
  assert.doesNotMatch(read('app/score/result-parts.tsx'), /#[0-9a-fA-F]{3,8}\b/, 'result-parts.tsx holds a hex literal');
});

if (failures.length) {
  console.log(`\n${failures.length} failing: ${failures.join('; ')}`);
  process.exit(1);
}
console.log('\nall results language checks pass');
