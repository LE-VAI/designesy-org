#!/usr/bin/env node
/**
 * methodology-engine gate: what /methodology states about the Contract v0.5
 * dual-axis engine is what the engine does.
 *
 * WHAT IT READS
 *   app/methodology/engine-v05.ts         the page's statement (imports nothing)
 *   packages/score/src/craft/evaluator.ts the engine (its only import is
 *                                         `import type`, so Node's own type
 *                                         stripping loads both as they are)
 *
 * CLAUSES
 *   1. categories  The four craft categories, their checks and their weights
 *                  equal CRAFT_CATEGORY_WEIGHTS, in the same order; every
 *                  check t01 to t12 has a stated name and description.
 *   2. bands       The PASS / WARN / FAIL bands equal CRAFT_BAND_RANGES, and
 *                  the stated verdict points equal the evaluator's ptsMap.
 *   3. craft cap   statedCraftCap equals computeCraftCap on every craft score
 *                  0 to 100 (step 0.5) and every fail count 0 to 12.
 *   4. composite   statedComposite equals computeDualAxisComposite().S_comp
 *                  on a grid of hygiene, craft, hygiene cap and fail counts,
 *                  and the stated grade floors equal gradeForCraftScore.
 *   5. source      The hygiene cap, the ship gate and the alignment limits,
 *                  which the evaluator keeps inline, match the stated rules,
 *                  read from the evaluator's own source. A rewording of those
 *                  lines fails here and names the line to re-read, so this
 *                  clause cannot pass by no longer finding them.
 *
 * `--self-test` feeds clauses 3 and 4 a stated rule off by one step and exits
 * non-zero if either lets it through.
 *
 * Usage:  node scripts/check-methodology-engine.mjs [--self-test]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '..');
const EVALUATOR = path.resolve(SITE, '..', '..', 'packages', 'score', 'src', 'craft', 'evaluator.ts');
const STATED = path.join(SITE, 'app', 'methodology', 'engine-v05.ts');

const engine = await import(pathToFileURL(EVALUATOR).href);
const stated = await import(pathToFileURL(STATED).href);
const source = fs.readFileSync(EVALUATOR, 'utf8');

const problems = [];
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function checkCategories() {
  const want = Object.entries(engine.CRAFT_CATEGORY_WEIGHTS).map(([id, c]) => ({ id, weight: c.weight, checks: c.checks }));
  const have = stated.CRAFT_CATEGORIES.map((c) => ({ id: c.id, weight: c.weight, checks: c.checks }));
  if (!eq(want, have)) problems.push(`categories: the page states ${JSON.stringify(have)}, the engine has ${JSON.stringify(want)}`);
  for (const id of want.flatMap((c) => c.checks)) {
    const c = stated.CRAFT_CHECKS[id];
    if (!c || !c.name || !c.reads) problems.push(`categories: ${id} has no stated name and description`);
  }
  const extra = Object.keys(stated.CRAFT_CHECKS).filter((id) => !want.some((c) => c.checks.includes(id)));
  if (extra.length) problems.push(`categories: the page describes ${extra.join(', ')}, which the engine does not run`);
}

function checkBands() {
  for (const [v, [lo, hi]] of Object.entries(engine.CRAFT_BAND_RANGES)) {
    const s = stated.CRAFT_BANDS[v];
    if (!s || s.from !== lo || s.to !== hi) problems.push(`bands: ${v} is ${lo} to ${hi} in the engine, ${s?.from} to ${s?.to} on the page`);
  }
  const pts = /const ptsMap[^=]*=\s*\{\s*PASS:\s*([\d.]+),\s*WARN:\s*([\d.]+),\s*FAIL:\s*([\d.]+)\s*\}/.exec(source);
  if (!pts) problems.push('bands: the verdict points (ptsMap) are no longer stated as one line in evaluator.ts; re-read them');
  else {
    const [, p, w, f] = pts.map(Number);
    const s = stated.CRAFT_BANDS;
    if (s.PASS.points !== p || s.WARN.points !== w || s.FAIL.points !== f) problems.push(`bands: verdict points are ${p}/${w}/${f} in the engine, ${s.PASS.points}/${s.WARN.points}/${s.FAIL.points} on the page`);
  }
}

function checkCraftCap(statedCap) {
  for (let s = 0; s <= 100; s += 0.5) {
    for (let f = 0; f <= 12; f += 1) {
      const a = engine.computeCraftCap(s, f);
      const b = statedCap(s, f);
      if (a !== b) return `craft cap: at S_craft ${s} with ${f} FAILs the engine caps at ${a}, the page at ${b}`;
    }
  }
  return null;
}

function checkComposite(statedComp) {
  const caps = [65, 70, 89.9, 100];
  for (let h = 0; h <= 100; h += 5) {
    for (let c = 0; c <= 100; c += 2.5) {
      for (const cap of caps) {
        for (const f of [0, 1, 2, 4]) {
          const a = engine.computeDualAxisComposite(h, c, cap, f).S_comp;
          const b = statedComp(h, c, cap, f);
          if (a !== b) return `composite: at S_hygiene ${h}, S_craft ${c}, Cap_hygiene ${cap}, ${f} FAILs the engine gives ${a}, the page ${b}`;
        }
      }
    }
  }
  return null;
}

function checkGrades() {
  for (let s = 0; s <= 100; s += 0.1) {
    const v = Math.round(s * 10) / 10;
    const want = engine.gradeForCraftScore(v);
    const have = stated.GRADE_FLOORS.find((g) => v >= g.from)?.grade;
    if (want !== have) return problems.push(`grades: ${v} is ${want} in the engine, ${have} on the page`);
  }
}

function checkSource() {
  const hyg = /const capHygiene = contrastFail \? ([\d.]+) : a11yPct < ([\d.]+) \? ([\d.]+) : hygieneFails > 0 \? ([\d.]+) : ([\d.]+);/.exec(source);
  if (!hyg) problems.push('source: the capHygiene line in evaluator.ts has changed shape; re-read it and update HYGIENE_CAP_RULES');
  else {
    const [, contrast, a11yPct, a11yCap, anyFail, none] = hyg.map(Number);
    const caps = stated.HYGIENE_CAP_RULES.map((r) => r.cap);
    if (!eq(caps, [contrast, a11yCap, anyFail, none])) problems.push(`source: Cap_hygiene is ${[contrast, a11yCap, anyFail, none].join('/')} in the engine, ${caps.join('/')} on the page`);
    if (!/under 60%/.test(stated.HYGIENE_CAP_RULES[1].when) || a11yPct !== 60) problems.push(`source: the accessibility threshold is ${a11yPct}% in the engine; the page says "${stated.HYGIENE_CAP_RULES[1].when}"`);
  }
  const ship = /shipGatePass: Boolean\(sCraftContinuous >= ([\d.]+) && nFail === (\d+) && alignmentGates\.pass\)/.exec(source);
  if (!ship) problems.push('source: the shipGatePass line in evaluator.ts has changed shape; re-read it and update SHIP_GATE');
  else if (Number(ship[1]) !== stated.SHIP_GATE.minCraft || Number(ship[2]) !== stated.SHIP_GATE.maxCraftFails) {
    problems.push(`source: the ship gate is S_craft >= ${ship[1]} with ${ship[2]} FAILs in the engine, >= ${stated.SHIP_GATE.minCraft} with ${stated.SHIP_GATE.maxCraftFails} on the page`);
  }
  const al = /textOverlapCount === (\d+)\s*&& topbarSpread <= ([\d.]+)\s*&& vcSkew <= ([\d.]+)\s*&& vcRatio <= ([\d.]+)\s*&& railDrift <= ([\d.]+)\s*&& \(!heroChecked \|\| heroDelta <= ([\d.]+)\)/.exec(source);
  if (!al) problems.push('source: the alignment gate test in evaluateAlignmentGates has changed shape; re-read it and update ALIGNMENT_LIMITS');
  else {
    const want = al.slice(1).map(Number);
    const L = stated.ALIGNMENT_LIMITS;
    const have = [L.textOverlapCount, L.topbarSpreadPx, L.subgridSkewPx, L.colWidthRatio, L.railDriftPx, L.heroDeltaPx];
    if (!eq(want, have)) problems.push(`source: alignment limits are ${want.join('/')} in the engine, ${have.join('/')} on the page`);
  }
}

if (process.argv.includes('--self-test')) {
  const offCap = (s, f) => (f === 1 ? 89.8 : stated.statedCraftCap(s, f));
  const offComp = (h, c, cap, f) => Math.round(Math.min(0.5 * h + 0.5 * c, cap, c + 15, stated.statedCraftCap(c, f)) * 10) / 10;
  const caught = [checkCraftCap(offCap), checkComposite(offComp)];
  if (caught.some((p) => p === null)) {
    console.error('methodology-engine self-test FAILED: a clause let a wrong rule through');
    process.exit(1);
  }
  console.log('methodology-engine self-test: OK (a craft cap off by one step and a 50/50 blend are both caught)');
  process.exit(0);
}

checkCategories();
checkBands();
for (const p of [checkCraftCap(stated.statedCraftCap), checkComposite(stated.statedComposite)]) if (p) problems.push(p);
checkGrades();
checkSource();

if (problems.length) {
  console.error(`methodology-engine: FAIL - /methodology states the v0.5 engine wrongly:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
const cats = stated.CRAFT_CATEGORIES.map((c) => `${c.name.toLowerCase()} ${c.weight}`).join(', ');
console.log(`methodology-engine: OK - ${cats}; bands, points, Cap_craft, S_comp (${stated.COMPOSITE.hygieneWeight}/${stated.COMPOSITE.craftWeight}, +${stated.COMPOSITE.craftLead}), Cap_hygiene, ship gate and alignment limits match packages/score/src/craft/evaluator.ts`);
