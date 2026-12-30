/* The numbers the Takt bench (takt-bench.tsx) draws, read from the contract
   modules at build time. Where the contract states a value as a sentence, the
   value is matched out of its rule; a rule that stops matching stops the build
   and names itself, so the bench never prints a number the contract no longer
   states. The client file gets plain props and imports no contract. */
import { designSystemContract } from '../../lib/design-system-contract';
import { parseDurationMs, parseEasing } from '../../lib/own-contract/normalize';

function fail(what: string): never {
  throw new Error(`/labs/takt bench: cannot read ${what}`);
}

function px(value: string, what: string): number {
  const m = /^(\d+)px$/.exec(value);
  return m ? Number(m[1]) : fail(`${what} from "${value}"`);
}

function ms(value: string, what: string): number {
  return parseDurationMs(value) ?? fail(`${what} from "${value}"`);
}

function read(rules: readonly string[], find: RegExp, what: string): RegExpMatchArray {
  for (const rule of rules) {
    const m = rule.match(find);
    if (m) return m;
  }
  return fail(`${what}: no rule matches ${find}`);
}

const R = designSystemContract.rounded;
const M = designSystemContract.motion;
const T = designSystemContract.takt.rules;

/* The Lookdev locked radius law: three steps, 0 (a shared-wall cell), 8px
   (a control) and 16px (an instrument), with the instrument one control
   radius plus one control-radius of padding: 16 = 8 + 8. */
const control = px(R.md.value, R.md.token);
const instrument = px(R.xl.value, R.xl.token);
if (instrument !== control * 2) {
  fail(`the radius law: ${R.xl.token} ${instrument}px is not ${R.md.token} ${control}px + ${control}px`);
}

// "Concentric border radius: outerRadius = innerRadius + padding on every nested pair"
read(T, /outerRadius = innerRadius \+ padding/, 'the concentric radius rule (takt.rules)');
// "Stagger enter animations: ~80 to 100ms per semantic chunk; skip animation on page load"
const chunk = read(T, /~(\d+) to (\d+)ms per semantic chunk/, 'the stagger chunk (takt.rules)');
// "30-80ms"
const interval = read([M.stagger.interval.value], /^(\d+)-(\d+)ms$/, 'the stagger interval (motion.stagger)');
if (interval[2] !== chunk[1]) {
  fail('the stagger ranges: motion.stagger and takt.rules no longer meet at one value; reword the stagger note');
}

const ease = parseEasing(M.ease_out.value) ?? fail(M.ease_out.token);
// "Entrance: fadeUp 0.6s --ease-out, rising 12px from scale(0.98), ..."
const rise = Number(read(M.rules, /rising (\d+)px/, 'the entrance rise (motion.rules)')[1]);

export type Step = { px: number; token: string; name: string };

export const TAKT_BENCH = {
  radius: {
    steps: [
      { px: 0, token: '0', name: 'Shared wall' },
      { px: control, token: R.md.token, name: 'Control' },
      { px: instrument, token: R.xl.token, name: 'Instrument' },
    ] as Step[],
    /** The 4px spacing ramp up to one instrument radius. */
    paddings: [4, 8, 12, 16].filter((p) => p <= instrument),
  },
  stagger: {
    takt: { from: Number(chunk[1]), to: Number(chunk[2]) },
    motion: { from: Number(interval[1]), to: Number(interval[2]) },
    enter: { ms: ms(M.duration_fast.value, M.duration_fast.token), token: M.duration_fast.token },
    exit: { ms: ms(M.duration_quick.value, M.duration_quick.token), token: M.duration_quick.token },
    ease: { token: M.ease_out.token, bezier: ease },
    /** Enter: the contract's entrance rise. */
    rise,
    /** Exit: a small fixed sink, one ramp step (the rule names no number). */
    sink: 4,
    max: 200,
  },
};

export type TaktBench = typeof TAKT_BENCH;
