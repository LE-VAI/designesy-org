/* /methodology: the hygiene axis's caps, read from the engine itself.

   The hard-fail ceilings, the any-FAIL cap and the accessibility floor live
   inline in scoreArithmetic (app/api/score/route.ts, held to
   packages/score/src/engine.ts by source-drift). Rather than restate them,
   the page runs that function at build time on synthetic check lists and
   reads back what it does:

     - every check id in the registry, failing alone among 99 passes, tells
       the page its ceiling: 89.9 for the any-FAIL cap, lower where a
       specific ceiling binds, with the engine's own reason;
     - an accessibility category at 59% and at 60% gives the floor's cap and
       shows the floor binds under 60 only;
     - an 8-point originality lift passed in must leave the score unchanged:
       the lift is retired, and the page says so only while that holds.

   A probe that disagrees with what the page prints stops the build. */
import { scoreArithmetic, type CheckResult } from '../api/score/route';
import { CHECKS as REGISTRY } from '../lib/check-definitions';

const pass = (i: number, category = 'cadence'): CheckResult => ({
  id: `probe-${i}`,
  item: 'probe',
  category,
  status: 'PASS',
  detail: '',
});

/** 99 passing checks in one category, plus the extras. */
const run = (extra: CheckResult[], originality = 0) =>
  scoreArithmetic([...Array.from({ length: 99 }, (_, i) => pass(i)), ...extra], 0, originality);

const failing = (id: string): CheckResult => ({ id, item: id, category: 'cadence', status: 'FAIL', detail: '' });

const generic = run([failing('probe-generic')]);
if (!generic.hardFailCeilingApplied) throw new Error('/methodology: a FAIL among 99 passes applied no ceiling; re-read scoreArithmetic');

/** The cap one FAIL sets, with nothing else wrong. */
export const ANY_FAIL_CAP = generic.score;

export type Ceiling = { id: string; cap: number; reason: string };

/** Every check whose FAIL caps lower than the any-FAIL cap, lowest first. */
export const CEILINGS: Ceiling[] = REGISTRY.map((c) => ({ id: c.id, r: run([failing(c.id)]) }))
  .filter(({ r }) => r.score < ANY_FAIL_CAP)
  .map(({ id, r }) => ({ id, cap: r.score, reason: r.hardFailCeilingReason ?? '' }))
  .sort((a, b) => a.cap - b.cap || a.id.localeCompare(b.id));

if (CEILINGS.length === 0) throw new Error('/methodology: no check sets a ceiling under the any-FAIL cap; re-read scoreArithmetic');
for (const c of CEILINGS) {
  if (!c.reason) throw new Error(`/methodology: ${c.id} caps at ${c.cap} with no stated reason`);
}

// The accessibility floor: n PASS and m WARN in accessibility (no FAIL, so
// the any-FAIL cap stays out of it) beside the 99 passes.
const a11y = (p: number, w: number) =>
  run([
    ...Array.from({ length: p }, (_, i): CheckResult => ({ ...pass(1000 + i, 'accessibility') })),
    ...Array.from({ length: w }, (_, i): CheckResult => ({ ...pass(2000 + i, 'accessibility'), status: 'WARN' })),
  ]);
const under = a11y(9, 41); // (9 + 20.5) / 50 = 59%
const at = a11y(1, 4); // (1 + 2) / 5 = 60%
if (!under.a11yFloorApplied || at.a11yFloorApplied) {
  throw new Error(`/methodology: the accessibility floor no longer binds under 60% only (59%: ${under.a11yFloorApplied}, 60%: ${at.a11yFloorApplied})`);
}

/** The accessibility floor: under this share of accessibility, the score is capped here. */
export const A11Y_FLOOR = { under: 60, cap: under.score };

// The originality lift: retired in Contract v0.5. Passing 8 points must
// change nothing; one WARN keeps the score under 100 so a lift would show.
const warnOne: CheckResult = { ...pass(3000), status: 'WARN' };
const withLift = run([warnOne], 8).score;
const withoutLift = run([warnOne], 0).score;
if (withLift !== withoutLift) {
  throw new Error(`/methodology: the originality lift adds points again (${withoutLift} -> ${withLift}); the page says it is retired`);
}
export const ORIGINALITY_SCORED = false;

/** The caps on the grade scale, one row per value, highest first: what the figure draws. */
export const CAP_ROWS: { cap: number; label: string; ids: string[] }[] = (() => {
  const byCap = new Map<number, string[]>();
  for (const c of CEILINGS) byCap.set(c.cap, [...(byCap.get(c.cap) ?? []), c.id]);
  const rows = [
    { cap: ANY_FAIL_CAP, label: 'Any failing check', ids: [] as string[] },
    ...[...byCap.entries()].map(([cap, ids]) => ({ cap, label: ids.join(', '), ids })),
    { cap: A11Y_FLOOR.cap, label: `Accessibility under ${A11Y_FLOOR.under}%`, ids: [] as string[] },
  ];
  return rows.sort((a, b) => b.cap - a.cap || (a.ids.length ? -1 : 1));
})();
