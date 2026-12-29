/* Values for the two benches on /contracts/design-system (timing-ladder.tsx,
   colour-roles.tsx). Every number is read from the contract modules at build
   time and the build stops on a value it cannot read, so the benches can
   never draw a figure the contract does not hold. The client components get
   plain props and import no contract. */
import { designSystemContract } from '../../lib/design-system-contract';
import {
  apcaLc,
  contrastRatio,
  parseColor,
  parseDurationMs,
  parseEasing,
} from '../../lib/own-contract/normalize';

function must<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`/contracts/design-system: cannot read ${what}`);
  return value;
}

export type Rung = { token: string; ms: number; role: string };
export type Ease = { token: string; bezier: readonly [number, number, number, number]; role: string };
export type Cell = { plane: string; hex: string; ratio: number; lc: number };
export type ColourRow = { token: string; hex: string; cells: Cell[] };
export type ActionPair = { text: string; plane: string; textHex: string; planeHex: string; ratio: number; lc: number };

const M = designSystemContract.motion;

export const RUNGS: Rung[] = [M.duration_quick, M.duration_fast, M.duration_medium, M.duration_slow, M.duration].map(
  (d) => ({ token: d.token, ms: must(parseDurationMs(d.value), d.token), role: d.role }),
);

export const EASES: Ease[] = [M.ease, M.ease_out, M.ease_in_out, M.ease_drawer].map((e) => ({
  token: e.token,
  bezier: must(parseEasing(e.value), e.token),
  role: e.role,
}));

/** The interface-motion bound, read from the contract's own rule text. */
const boundRule = must(
  M.ten_standards.find((r) => /^Duration is bounded/.test(r)),
  'the "Duration is bounded" motion rule',
);
export const MOTION_BOUND_MS = must(parseDurationMs(must(/(\d+ms)/.exec(boundRule)?.[1], 'the bound')), 'the bound');

if (RUNGS.some((r, i) => i > 0 && r.ms <= RUNGS[i - 1].ms)) {
  throw new Error('/contracts/design-system: duration rungs must rise');
}

const K = designSystemContract.colors;
const COLOUR_LIST = [
  K.ink,
  K.muted,
  K.muted_dim,
  K.paper,
  K.well,
  K.surface,
  K.surface_raised,
  K.surface_lifted,
  K.activation,
  K.activation_ink,
  K.signal_access,
  K.signal_text,
  K.cta_bg,
  K.cta_ink,
  K.action,
  K.on_action,
];

/** A role's dark value: the hex before any " · light:" part, or the role a var() names. */
function darkHex(value: string, depth = 0): string {
  if (depth > 4) throw new Error(`/contracts/design-system: var() loop at ${value}`);
  const darkPart = value.split('·')[0];
  const ref = /var\((--[\w-]+)\)/.exec(darkPart)?.[1];
  if (ref) {
    const target = COLOUR_LIST.find((r) => r.token === ref);
    return darkHex(must(target?.value, `${ref} (named by ${value})`), depth + 1);
  }
  const hex = /#[0-9a-f]{6}/i.exec(darkPart)?.[0] ?? /#[0-9a-f]{6}/i.exec(value)?.[0];
  return must(hex, value).toUpperCase();
}

function measure(textValue: string, planeValue: string) {
  const textHex = darkHex(textValue);
  const planeHex = darkHex(planeValue);
  const t = must(parseColor(textHex), textHex);
  const p = must(parseColor(planeHex), planeHex);
  return {
    textHex,
    planeHex,
    ratio: Math.round(contrastRatio(t, p) * 100) / 100,
    lc: Math.abs(Math.round(apcaLc(t, p))),
  };
}

/** WCAG 2.2 AA floor for body text. */
export const CONTRAST_FLOOR = 4.5;

const TEXT_ROLES = [K.ink, K.muted, K.muted_dim, K.signal_text, K.activation_ink];
// The D195 Obsidian planes, deepest first: well, canvas, then the tonal ladder.
const PLANES = [K.well, K.paper, K.surface, K.surface_raised, K.surface_lifted];

export const MATRIX: ColourRow[] = TEXT_ROLES.map((r) => ({
  token: r.token,
  hex: darkHex(r.value),
  cells: PLANES.map((p) => {
    const m = measure(r.value, p.value);
    return { plane: p.token, hex: m.planeHex, ratio: m.ratio, lc: m.lc };
  }),
}));

const action = measure(K.on_action.value, K.action.value);
export const ACTION_PAIR: ActionPair = { text: K.on_action.token, plane: K.action.token, ...action };

// The D195 canvas the page is drawn on. A drift in the contract stops the build
// here rather than shipping a matrix for planes the site no longer paints.
const D195 = { '--well': '#010102', '--paper': '#050608', '--surface': '#0B0D11', '--surface-lifted': '#191D25' };
for (const [token, hex] of Object.entries(D195)) {
  const cell = MATRIX[0].cells.find((c) => c.plane === token);
  if (must(cell, token).hex !== hex) throw new Error(`/contracts/design-system: ${token} is ${cell?.hex}, not D195 ${hex}`);
}
