import { designSystemContract } from '../../lib/design-system-contract';
import { componentsContract } from '../../lib/components-contract';

/**
 * The numbers the press bench judges against, read from the contract at build
 * time. The contract states the settle and the ceiling as sentences, so each
 * is matched out of its rule. A rule that stops matching fails the build here
 * and names itself, so the bench can never judge against a number the contract
 * no longer states.
 */
function read(rules: readonly string[], find: RegExp, what: string): RegExpMatchArray {
  for (const rule of rules) {
    const m = rule.match(find);
    if (m) return m;
  }
  throw new Error(`press bench: the contract no longer states ${what}`);
}

const settle = read(
  designSystemContract.motion.rules,
  /settle: scale\((0\.\d+)\) at ~(\d+)ms/,
  'the interactive settle (motion.rules)'
);
const ceiling = read(
  designSystemContract.motion.ten_standards,
  /at or below (\d+)ms/,
  'the duration ceiling (motion.ten_standards)'
);

export const BENCH = {
  /** "Interactive settle: scale(0.97) at ~160ms --ease-out" */
  settleScale: Number(settle[1]),
  settleMs: Number(settle[2]),
  /** press_scale.floor: the one press number the contract publishes as a value. */
  floor: componentsContract.press_scale.floor,
  /** "Duration is bounded: UI animation stays at or below 300ms unless justified" */
  ceilingMs: Number(ceiling[1]),
};
