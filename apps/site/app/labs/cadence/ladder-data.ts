/* Rows for the Cadence interactive type ladder and measure rig.
   Built on the server from designSystemContract and passed to the client
   as plain values so type-ladder.tsx never bundles the full contract. */

export type LadderRow = {
  id: string;
  token: string;
  role: string;
  face: 'Fraunces' | 'Schibsted Grotesk' | 'Atkinson Hyperlegible Mono';
  faceVar: '--display' | '--sans' | '--mono';
  weight: number;
  leading: string;
  leadingValue: number;
  tracking: string;
  /** Fixed rem size, or null if fluid. */
  rem: number | null;
  /** Ratio to the previous fixed step on the Major Third scale. */
  ratio: string | null;
  /** Fluid clamp() expression from the contract, or null if fixed. */
  clampValue: string | null;
  /** Parsed clamp() terms in rem/vw when fluid. */
  min: number;
  remTerm: number;
  vwTerm: number;
  max: number;
};

const CLAMP = /^clamp\(([\d.]+)rem, ([\d.]+)rem \+ ([\d.]+)vw, ([\d.]+)rem\)$/;

export function parseClamp(value: string) {
  const m = value.match(CLAMP);
  return m
    ? { min: Number(m[1]), remTerm: Number(m[2]), vwTerm: Number(m[3]), max: Number(m[4]) }
    : null;
}

/** Computed px size of a ladder row at viewport width `w` (px) and root font size `root` (px). */
export function sizeAt(row: LadderRow, w: number, root = 16) {
  if (row.rem !== null) {
    return { px: row.rem * root, state: 'fixed' as const };
  }
  const preferred = row.remTerm * root + (row.vwTerm * w) / 100;
  const floor = row.min * root;
  const ceiling = row.max * root;
  const state =
    preferred <= floor ? ('floor' as const) : preferred >= ceiling ? ('ceiling' as const) : ('fluid' as const);
  return { px: Math.min(ceiling, Math.max(floor, preferred)), state };
}

/** Fluid clamp() with its vw term resolved to px at viewport `w`, so the browser clamps it natively. */
export function clampAt(row: LadderRow, w: number) {
  if (!row.clampValue) return `var(${row.token})`;
  return row.clampValue.replace(
    /([\d.]+)vw/,
    (_, n: string) => `${Number(((Number(n) * w) / 100).toFixed(2))}px`,
  );
}
