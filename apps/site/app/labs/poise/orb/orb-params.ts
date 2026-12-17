// The Orb's dials, in the order the lab shows them. A plain module, so the
// lab and the pages that describe it read one list and the count in the copy
// is the count on the page.

export const ORB_PARAMS = [
  { key: 'colorShift', label: 'Color shift', hint: 'Palette position: animates where the colors sit on the ramp' },
  { key: 'flow', label: 'Flow', hint: 'Domain-warp magnitude: how far the noise field carries each pixel' },
  { key: 'turbulence', label: 'Turbulence', hint: 'Nested warp: marbled ink-in-water vs a smooth blob' },
  { key: 'light', label: 'Light', hint: 'Light direction: slides the highlight from the left toward the right' },
  { key: 'grain', label: 'Grain', hint: 'Display-space noise, like film grain' },
] as const;

export type OrbParamKey = (typeof ORB_PARAMS)[number]['key'];

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
/** The count as the copy writes it: "five". */
export const ORB_PARAM_COUNT = WORDS[ORB_PARAMS.length] ?? String(ORB_PARAMS.length);
/** The same, to open a sentence: "Five". */
export const ORB_PARAM_COUNT_CAP = ORB_PARAM_COUNT.charAt(0).toUpperCase() + ORB_PARAM_COUNT.slice(1);
