import { designSystemContract } from '../../lib/design-system-contract';
import { motionContract } from '../../lib/motion-contract';
import type { BenchPair } from './motion-bench';

// Every number the standards bench draws or plays. The "do" lanes read the
// design system contract and the bound reads the motion contract's own check,
// so a value that stops parsing fails the build here, where the page and the
// contracts would otherwise part ways unseen. The /contracts page parses its
// easing curves the same way.

type Bezier = readonly [number, number, number, number];

const motion = designSystemContract.motion;

const bezierOf = (value: string): Bezier => {
  const nums = /^cubic-bezier\(([^)]+)\)$/.exec(value)?.[1].split(',').map((n) => Number(n.trim()));
  if (!nums || nums.length !== 4 || nums.some((n) => Number.isNaN(n))) {
    throw new Error(`contracts/motion: not a cubic-bezier of four numbers: ${value}`);
  }
  return [nums[0], nums[1], nums[2], nums[3]];
};

/** A contract duration ("0.6s", "250ms") in milliseconds. */
const msOf = (value: string): number => {
  const m = /^(\d*\.?\d+)(ms|s)$/.exec(value);
  if (!m) throw new Error(`contracts/motion: not a duration: ${value}`);
  return Math.round(Number(m[1]) * (m[2] === 's' ? 1000 : 1));
};

const standard = (num: number) => {
  const found = motionContract.conformance.ten_non_negotiable.find((s) => s.num === num);
  if (!found) throw new Error(`contracts/motion: standard ${num} is not in the contract`);
  return found;
};

// The bound is published as text only: read check m08's pass criterion.
const m08 = motionContract.verification.checks.find((c) => c.id === 'm08');
const boundText = m08 ? /^<= (\d+)ms$/.exec(m08.pass) : null;
if (!boundText) throw new Error('contracts/motion: check m08 no longer reads "<= Nms"');
const BOUND_MS = Number(boundText[1]);
if (!standard(7).detail.includes(`${BOUND_MS}ms`)) {
  throw new Error(`contracts/motion: standard 07 does not name the ${BOUND_MS}ms bound`);
}

const EASE_OUT = bezierOf(motion.ease_out.value);
const ENTRANCE_MS = msOf(motion.duration.value);
const FAST_MS = msOf(motion.duration_fast.value);
const START_SCALE = motion.entrance.default_scale.value;
if (!(START_SCALE >= motion.entrance.min_scale.value && START_SCALE < 1)) {
  throw new Error(`contracts/motion: the default entrance scale ${START_SCALE} is outside its own floor`);
}
if (FAST_MS > BOUND_MS) {
  throw new Error(`contracts/motion: ${motion.duration_fast.token} is over the ${BOUND_MS}ms bound`);
}

// The "don't" lanes. No contract publishes a wrong value, so each is declared
// once here, beside the contract text it breaks.
/** The ease-in keyword as CSS defines it. Breaks standard 10, and standard 01
    as a bare keyword (check m07 fails on "ease/linear/ease-in"). */
const EASE_IN = { keyword: 'ease-in', bezier: [0.42, 0, 1, 1] as const };
/** Breaks standard 03 (the contract's block list: "Animating from scale(0)"). */
const ZERO_SCALE = 0;
/** Three times the bound. Breaks standard 07 (check m08 fails above the bound). */
const OVER_BOUND_MS = BOUND_MS * 3;

const curve = (b: Bezier) => `cubic-bezier(${b.join(', ')})`;
const sentence = (s: string) => (s.endsWith('.') ? s : `${s}.`);

/** A puck crossing its track. At rest it sits at the far end (motion-bench.css). */
const TRAVEL: Keyframe[] = [{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }];

export const BENCH_PAIRS: readonly BenchPair[] = [
  {
    num: '03',
    rule: standard(3).rule,
    note: `${sentence(standard(3).detail)} Both boxes enter over ${ENTRANCE_MS}ms (${motion.duration.token}).`,
    lanes: [
      {
        tag: 'Do',
        value: `scale(${START_SCALE}) + opacity`,
        kind: 'enter',
        keyframes: [{ opacity: 0, transform: `scale(${START_SCALE})` }, { opacity: 1, transform: 'scale(1)' }],
        duration: ENTRANCE_MS,
        easing: curve(EASE_OUT),
        still: { kind: 'curve', bezier: EASE_OUT, from: START_SCALE },
      },
      {
        tag: "Don't",
        value: `scale(${ZERO_SCALE})`,
        kind: 'enter',
        keyframes: [{ transform: `scale(${ZERO_SCALE})` }, { transform: 'scale(1)' }],
        duration: ENTRANCE_MS,
        easing: curve(EASE_OUT),
        still: { kind: 'curve', bezier: EASE_OUT, from: ZERO_SCALE },
      },
    ],
  },
  {
    num: '07',
    rule: standard(7).rule,
    note: `${sentence(standard(7).detail)} The tick on each bar marks ${BOUND_MS}ms.`,
    lanes: [
      {
        tag: 'Do',
        value: `${FAST_MS}ms (${motion.duration_fast.token})`,
        kind: 'travel',
        keyframes: TRAVEL,
        duration: FAST_MS,
        easing: curve(EASE_OUT),
        still: { kind: 'ruler', ms: FAST_MS, bound: BOUND_MS, max: OVER_BOUND_MS },
      },
      {
        tag: "Don't",
        value: `${OVER_BOUND_MS}ms`,
        kind: 'travel',
        keyframes: TRAVEL,
        duration: OVER_BOUND_MS,
        easing: curve(EASE_OUT),
        still: { kind: 'ruler', ms: OVER_BOUND_MS, bound: BOUND_MS, max: OVER_BOUND_MS },
      },
    ],
  },
  {
    num: '10',
    rule: standard(10).rule,
    note: `${sentence(standard(10).detail)} The keyword also breaks standard 01: ${sentence(standard(1).detail)} Both pucks cross in ${ENTRANCE_MS}ms, slowed so the two curves can be told apart.`,
    lanes: [
      {
        tag: 'Do',
        value: motion.ease_out.token,
        kind: 'travel',
        keyframes: TRAVEL,
        duration: ENTRANCE_MS,
        easing: curve(EASE_OUT),
        still: { kind: 'curve', bezier: EASE_OUT, from: 0 },
      },
      {
        tag: "Don't",
        value: EASE_IN.keyword,
        kind: 'travel',
        keyframes: TRAVEL,
        duration: ENTRANCE_MS,
        easing: EASE_IN.keyword,
        still: { kind: 'curve', bezier: EASE_IN.bezier, from: 0 },
      },
    ],
  },
];
