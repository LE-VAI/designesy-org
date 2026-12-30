// The Orb's dials, in the order the lab shows them. A plain module, so the
// lab and the pages that describe it read one list and the count in the copy
// is the count on the page.

export const ORB_PRESET_COLORS = ['#0A94FF', '#36A7FF', '#7CC4FF', '#f5f5f7'] as const;

export const ORB_PARAMS = [
  {
    key: 'colorShift',
    label: 'Color shift',
    uniform: 'uShift',
    preset: 0.18,
    hint: 'Palette position: shifts where the four colors sit along the OkLab ramp',
  },
  {
    key: 'flow',
    label: 'Flow',
    uniform: 'uFlow',
    preset: 0.55,
    hint: 'Domain-warp magnitude: how far the noise field carries each pixel',
  },
  {
    key: 'turbulence',
    label: 'Turbulence',
    uniform: 'uTurb',
    preset: 0.35,
    hint: 'Nested warp: marbled ink-in-water versus a smooth sphere',
  },
  {
    key: 'light',
    label: 'Light',
    uniform: 'uLight',
    preset: 0.18,
    hint: 'Rim highlight direction: slides the light source from upper-left toward upper-right',
  },
  {
    key: 'grain',
    label: 'Grain',
    uniform: 'uGrain',
    preset: 0.45,
    hint: 'Display-space dither noise that breaks 8-bit banding',
  },
] as const;

export type OrbParamKey = (typeof ORB_PARAMS)[number]['key'];

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
/** The count as the copy writes it: "five". */
export const ORB_PARAM_COUNT = WORDS[ORB_PARAMS.length] ?? String(ORB_PARAMS.length);
/** The same, to open a sentence: "Five". */
export const ORB_PARAM_COUNT_CAP = ORB_PARAM_COUNT.charAt(0).toUpperCase() + ORB_PARAM_COUNT.slice(1);
