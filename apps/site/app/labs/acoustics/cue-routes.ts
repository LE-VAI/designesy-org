/* How each documented cue name (lib/acoustic-tokens.ts, cuelume_cue) is
   played by the acoustics rack. One plain module, read by the page at build
   time (every token must have a route, and every cuelume route must name a
   recipe cuelume ships) and by the rack in the browser, so the check and the
   player cannot disagree.

   cuelume 0.2.8 keeps eight of the documented v0.2 names only as deprecated
   aliases, removed in 1.0 (dist/sounds/recipes.js ALIASES), so the rack asks
   for the recipe each one resolves to. The extended cues are synthesised in
   lib/cuelume-extend and never sent to cuelume: its own "error" and "warning"
   recipes are different sounds from the ones these tokens document. */

export type CueRoute =
  | { kind: 'cuelume'; sound: string; legacy?: string }
  | { kind: 'extended'; sound: string }
  | { kind: 'grade'; grade: string }
  | { kind: 'processing'; pulseMs: number };

/** Documented v0.2 name to the cuelume recipe that now does its job. */
const LEGACY: Record<string, string> = {
  sparkle: 'success',
  chime: 'success',
  tick: 'select',
  whisper: 'select',
  press: 'tap',
  release: 'tap',
  bloom: 'open',
  droplet: 'close',
};

/** Documented names cuelume ships under the same name. */
const NATIVE = ['success', 'toggle'];

/** Synthesised in lib/cuelume-extend (playExtended). */
const EXTENDED = ['error', 'warning', 'info', 'blocked', 'retry', 'check-pass', 'check-fail'];

/** The grade reveal has six forms, one per grade; the rack plays the fullest. */
export const DEMO_GRADE = 'A+';

/** The processing cue loops with no end of its own; the rack plays two pulses
    (at 0 and 500ms) and stops it. */
const PROCESSING_DEMO_MS = 900;

export function routeFor(cue: string): CueRoute | null {
  if (cue in LEGACY) return { kind: 'cuelume', sound: LEGACY[cue], legacy: cue };
  if (NATIVE.includes(cue)) return { kind: 'cuelume', sound: cue };
  if (EXTENDED.includes(cue)) return { kind: 'extended', sound: cue };
  if (cue === 'grade-reveal') return { kind: 'grade', grade: DEMO_GRADE };
  if (cue === 'processing-start / processing-stop') return { kind: 'processing', pulseMs: PROCESSING_DEMO_MS };
  return null;
}

/** The route in words, for the readout. */
export function describeRoute(route: CueRoute): string {
  switch (route.kind) {
    case 'cuelume':
      return route.legacy ? `cuelume "${route.sound}" (the 1.0 name for ${route.legacy})` : `cuelume "${route.sound}"`;
    case 'extended':
      return `cuelume-extend "${route.sound}"`;
    case 'grade':
      return `cuelume-extend grade reveal, played for ${route.grade}`;
    case 'processing':
      return `cuelume-extend processing loop, two pulses then stop (${route.pulseMs}ms)`;
  }
}
