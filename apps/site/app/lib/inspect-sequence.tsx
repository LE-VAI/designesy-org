'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ENGINE_CHECK_COUNT } from './check-definitions';

/**
 * InspectSequence — "Every check, run against the page", told by scroll.
 *
 * Replaces the MP4 score loop. The video was a dark rectangle in light mode,
 * could not follow the theme, and played on a timer no reader controlled. This
 * is native markup: a generic page drawn in HTML and CSS, and four inspection
 * layers over it, one per step of the text beside it. The reader's scroll
 * position chooses the step; nothing advances on its own.
 *
 * STATE
 * The section carries data-step (1..4). An IntersectionObserver watches the
 * four step blocks and sets the step whose block crosses the middle of the
 * viewport. It is the single source of truth for which step is on stage, in
 * every browser. CSS does the rest (home-inspect.css).
 *
 * ONE GEOMETRY, TWO CLOCKS
 * Reading and measuring are continuous, so they follow the reader's finger:
 * where the browser has scroll-driven animations, each step's block declares a
 * view timeline (--s1..--s4) inset to the SAME band the observer watches, so
 * cover 0% of --sN is the exact instant step N lights, in either direction.
 * Verdicts are discrete, so they land as transitions on data-step. The two
 * clocks share one geometry and cannot disagree.
 *
 * DEPTH CARRIES THE VERDICT
 * Reading lifts the page's layers off the paper; everything that passes sinks
 * back; the two findings stay standing until graded; the graded page slams
 * flat and holds still. Motion means unresolved, stillness means resolved.
 * Real Z is legal here because grouping properties flatten only the element
 * they sit on (CSS Transforms 2): the window keeps overflow and isolation, and
 * a NEW 3D context rooted in .ix-scene composites into it as a flat image. The
 * verdict HUD and the log are glass, so they stay OUTSIDE that context
 * (Chromium mis-renders backdrop-filter inside preserve-3d).
 *
 * WHO OWNS WHAT
 * A running fill-both scroll animation beats any data-step declaration on the
 * same property, so every property on every element has one owner: the scene
 * leans on `transform` (scrub), the page flattens on `translate` + `rotate`
 * (event), a plane lifts on `translate` (scrub) and sinks on `transform`
 * (event). The table is in home-inspect.css.
 *
 * WHEN THE 3D EXISTS
 * Only after this component arms the section (data-ix-armed), only with
 * scroll-driven animation support or the play-on-request loop, and only with
 * motion allowed. Server markup, no-JS and the moment before hydration are the
 * flat page, identical to before, never a half-exploded state.
 *
 * REDUCED MOTION (prefers-reduced-motion, or the site's motion toggle)
 * Tiered: everything that moves stops, step changes become 150ms crossfades,
 * colours and step lighting stay. The demo's content IS the motion, so a
 * "Play the inspection" button runs it on request: a 12s loop (steps at 0, 3,
 * 6 and 9s, a crossfade reset from 11.4s) for this section only, stopped by a
 * second press, by leaving the section, or after two loops.
 *
 * WHAT IS TRUE HERE
 * The page is a demo, and the section says so. The findings are the engine's
 * real checks with their real thresholds: v03 (a :focus-visible rule must
 * exist) and v06 (body text at least 4.5 to 1). Neither carries a ceiling
 * of its own, but v03 FAILs, and from engine 1.3.0 any FAIL caps the score
 * at 89.9, so the page grades B (it graded A until then). The counts are
 * derived from the registry
 * (lib/check-definitions): pass is the engine's total less the two findings,
 * so the tally, the counter and the accessible name can never disagree with
 * the engine.
 */

const STEPS = [
  {
    title: 'It reads the page you ship',
    text: 'The engine fetches the HTML your server sends and the stylesheets it links, and reads markup, tokens, type, spacing and motion from them. It runs no JavaScript, so it grades what arrives over the wire.',
  },
  {
    title: 'It measures instead of guessing',
    text: 'Contrast is computed, never eyeballed. Line length, type scale, and target size are read from the CSS the page ships, each against a threshold the contract publishes.',
  },
  {
    title: 'Each finding pins to its element',
    text: 'A check that fails names itself and marks what it caught. Here v03 finds no focus-visible ring on the button, and v06 measures the muted text at 3.8 to 1.',
  },
  {
    title: 'One grade, with the evidence attached',
    text: 'Findings roll up into one score. A failing check caps it at 89.9, so with v03 failing the page grades B, and every result links back to the rule that produced it.',
  },
] as const;

// The demo's tally, derived: the engine's own total, less the two findings.
const WARN = 1;
const FAIL = 1;
const PASS = ENGINE_CHECK_COUNT - WARN - FAIL;
const TALLY = `${PASS} pass · ${WARN} warn · ${FAIL} fail`;

// Static check count & measurement literals (avoids 45 hidden DigitStrip spans inflating DOM telemetry).

// The play-on-request loop, in ms. Every boundary divides the site's 12s
// master period (lib/verify-console).
// The reset fades the canvas out from 11.4s, cuts at 11.7s and fades it back
// in by 12s: 300ms each way, the duration home-inspect.css gives the canvas
// while the loop runs.
const LOOP = { step: 3000, fadeOut: 11400, reset: 11700, period: 12000, loops: 2 };
const FADE_QUICK = 150; // starting or stopping: within the 200ms reduced-motion allowance

// The least the narrow stage may scale its specimen's type to keep pinning.
// Below it the type is too small to read, and the stage rests resolved.
const FIT_MIN = 0.68;

// Clearance below the pinned narrow stage (12px crisp fade + 8px open air)
// so active numerals 01-04 and headings never collide with the stage edge.
const CLEAR_GAP = 20;

const LABEL = `Demo on a generic page, inspected in four steps. v03 fails because no focus-visible ring is declared. v06 warns because muted text measures 3.8 to 1, under the 4.5 to 1 body minimum. The v03 failure caps the grade at B: ${PASS} pass, ${WARN} warn, ${FAIL} fail, grade B.`;

/** A numbered pin, as drawn on the page and repeated in the log. */
function Pin({ n, tone, inLog }: { n: number; tone: 'warn' | 'fail'; inLog?: boolean }) {
  return <span className={`${inLog ? 'ix-log-pin' : 'ix-pin'} is-${tone}`}>{n}</span>;
}

/** A phrase kept on one line where a phone's log wraps a value. */
function G({ children }: { children: ReactNode }) {
  return <span className="ix-log-g">{children}</span>;
}

/** A log row not yet reached: its step, queued. */
function Queued({ k }: { k: string }) {
  return (
    <span className="ix-log-wait">
      <span>{k}</span>
      {/* The queued dash is drawn by home-inspect.css (.ix-log-dash): it is a
          status glyph, and check-voice holds copy em dashes on / at zero. */}
      <span className="ix-log-dash" aria-hidden="true" />
    </span>
  );
}

/** The verdict's segmented tally: pass, warn, fail at 40:1:1, 4px minimum. */
function TallyBar({ className }: { className: string }) {
  return (
    <span className={className}>
      <i className="is-pass" style={{ '--n': PASS, '--k': 0 } as CSSProperties} />
      <i className="is-warn" style={{ '--n': WARN, '--k': 1 } as CSSProperties} />
      <i className="is-fail" style={{ '--n': FAIL, '--k': 2 } as CSSProperties} />
    </span>
  );
}

export function InspectSequence() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  // The play button's handle on the controller that lives inside the effect.
  const ctlRef = useRef<{ toggle: () => void } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [mobileStep, setMobileStep] = useState(1);

  const selectMobileStep = (n: number) => {
    setMobileStep(n);
    const root = rootRef.current;
    if (!root) return;
    root.dataset.step = String(n);
    root.removeAttribute('data-ix-done');
    const stepEls = root.querySelectorAll<HTMLElement>('[data-inspect-step]');
    stepEls.forEach((li) => {
      if (li.dataset.inspectStep === String(n)) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    });
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const steps = Array.from(root.querySelectorAll<HTMLElement>('[data-inspect-step]'));
    const exitEl = root.querySelector<HTMLElement>('[data-inspect-exit]');
    const stage = root.querySelector<HTMLElement>('.inspect-stage');
    let io: IntersectionObserver | null = null;
    // While the play-on-request loop runs it owns data-step; the scroll
    // observer stands down until it stops.
    let auto = false;

    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sda =
      typeof CSS !== 'undefined' &&
      CSS.supports('animation-timeline: view()') &&
      CSS.supports('timeline-scope: --a');

    const canExit = () =>
      !auto &&
      root.dataset.pin !== 'off' &&
      !rm.matches &&
      document.documentElement.dataset.motion !== 'paused';

    /** Light step n: the section state, exit-beat flag, and aria-current. */
    const show = (n: string, done = false) => {
      const isDone = done && canExit();
      if (root.dataset.step !== n) root.dataset.step = n;
      root.toggleAttribute('data-ix-done', isDone);
      for (const li of steps) {
        if (!isDone && li.dataset.inspectStep === n) li.setAttribute('aria-current', 'step');
        else li.removeAttribute('aria-current');
      }
    };

    const setStep = (el: Element) => {
      if (auto) return;
      if (exitEl && (el === exitEl || el.closest('[data-inspect-exit]'))) {
        show(String(steps.length), true);
        return;
      }
      const step = el.closest('[data-inspect-step]');
      show(step?.getAttribute('data-inspect-step') ?? '1', false);
    };

    /**
     * Motion gates, written as attributes so the CSS reads one source:
     *   data-ix-calm   reduced motion, or the site's motion toggle (Tier 1/2)
     *   data-ix-scrub  the scroll-driven layer: supported, motion allowed, and
     *                  not overridden by the play loop
     *   data-ix-3d     the exploded scene: the scrub layer, or the play loop
     *                  (except during its one-frame reset snap)
     * The feature test is the same condition the CSS @supports block uses.
     */
    const sync = () => {
      const calm = rm.matches || document.documentElement.dataset.motion === 'paused';
      const looping = root.hasAttribute('data-ix-auto');
      // Unpinned, the stage rests resolved; nothing on it follows the scroll.
      const scrub = sda && !calm && !looping && root.dataset.pin !== 'off';
      root.toggleAttribute('data-ix-calm', calm);
      root.toggleAttribute('data-ix-scrub', scrub);
      root.toggleAttribute('data-ix-3d', scrub || (looping && !root.hasAttribute('data-ix-snap')));
      if (calm || looping || root.dataset.pin === 'off') {
        if (root.hasAttribute('data-ix-done')) {
          root.removeAttribute('data-ix-done');
          if (root.dataset.pin !== 'off' && root.dataset.step === String(steps.length)) {
            steps[steps.length - 1]?.setAttribute('aria-current', 'step');
          }
        }
      }
    };

    /**
     * Wide: a one-pixel band across the middle of the viewport; the step whose
     * block crosses it is on stage.
     *
     * Narrow: the stage is pinned over the top of the screen, and a step's
     * heading must stay readable for as long as that step is on stage. Before,
     * a step lit at a fixed line (68% down) with its text centred in a 46vh
     * block, so for the last third of each step its own heading sat under the
     * pinned stage (measured at 390x844, 2026-10-03). Now, from the stage's
     * real bottom edge S and the readable region R below it:
     *   - the trigger is the step HEADING crossing L = S + 0.6R, and
     *   - steps are spaced 0.6R apart,
     * so the active heading travels from L up to exactly S before the next
     * heading reaches L and takes over. Works scrolling either way: the last
     * heading to touch the band wins.
     * The last heading has no successor, so the pin ends when it reaches S:
     * the section's content box stops --ix-pin-end short of the list's end
     * (the list runs on into the padding; home-inspect.css), and at release
     * the step-four heading sits on S under the graded stage.
     *
     * Where R cannot hold a step's text plus that travel (a short tablet
     * window), the specimen is first fitted: --ix-fit scales its type until
     * the stage is short enough, down to FIT_MIN. Below that (a short phone,
     * a 959x700 window) the stage stops pinning (data-pin="off"), and since
     * the reader then meets it before the steps rather than beside them, it
     * rests in its resolved state: step four, flat, the observers off. A
     * scroll that drove it would grade a stage nobody could see.
     *
     * Which of the two is read from --ix-mode, which the CSS sets in the same
     * container query that switches the layout, so CSS and JS cannot disagree.
     *
     * The view timelines take the same band. Narrow, the observer watches the
     * heading but the timeline's subject is the whole step, which starts o
     * pixels above it, so the timeline's line sits o pixels higher. These are
     * static writes, on setup and resize only, never per frame.
     */
    const canvas = root.querySelector<HTMLElement>('.inspect-canvas');
    const list = root.querySelector<HTMLElement>('.inspect-steps');
    let ends: IntersectionObserver | null = null;
    let line = 0; // the band, in viewport px
    let watched: Element[] = steps;
    // The narrow stage is pinned over the list (setup decides).
    let pinned = false;

    /**
     * The observer can only report a crossing it sees, and a jump (Home, an
     * anchor, find-in-page) or a fast phone flick can carry a 60px heading
     * clean over a one-pixel band. The step would then go stale against the
     * scroll timelines, and a stale step four (sink, flatten) on a page that
     * has not leaned yet would sink its layers behind the paper. Two guards,
     * neither of which changes what the observer decides:
     *   - the list itself is watched on the same band; it is too tall to jump
     *     over, so leaving it above or below always resets to the first or
     *     last step (exactly what crossing every heading would have done);
     *   - when a scroll settles, the step is corrected to the headings around
     *     the band if it is two or more off, if the band says the LAST step
     *     (the terminal state is always honoured: a jump that stopped on step
     *     four's copy left step three's flags on stage, judged at 1440,
     *     2026-10-03), or if the lit step's block is off screen. One off with
     *     the lit block still in view is the observer's own scroll-up
     *     hysteresis, and is left alone.
     *   - narrow and pinned, the step is always the geometry's. There the
     *     stage covers the top of the screen, so a lit step can be "in view"
     *     and still unreadable under it: after a jump at 768 (1700 to 1950)
     *     step two stayed lit while only step three's copy could be read
     *     (judged 2026-10-03). The band there is exact, the active heading
     *     travels from L up to the stage's edge, so the last heading at or
     *     above L is the step a reader can see, in either direction.
     */
    const fromGeometry = (): { step: number; done: boolean } => {
      if (exitEl && canExit() && exitEl.getBoundingClientRect().top <= line) {
        return { step: steps.length, done: true };
      }
      let n = 1;
      steps.forEach((t, i) => {
        if (t.getBoundingClientRect().top <= line) n = i + 1;
      });
      return { step: n, done: false };
    };
    const resync = () => {
      if (auto || root.dataset.pin === 'off') return;
      const g = fromGeometry();
      const cur = Number(root.dataset.step ?? 1);
      const curDone = root.hasAttribute('data-ix-done');
      if (g.step === cur && g.done === curDone) return;
      if (pinned) {
        show(String(g.step), g.done);
        return;
      }
      const lit = steps[cur - 1]?.getBoundingClientRect();
      const gone = !lit || lit.bottom <= 0 || lit.top >= window.innerHeight;
      if (Math.abs(g.step - cur) >= 2 || g.step === steps.length || g.done !== curDone || gone) {
        show(String(g.step), g.done);
      }
    };

    /** Unpinned: step four, no step current, and a cut, not a replay. */
    const rest = () => {
      root.toggleAttribute('data-ix-snap', true);
      root.removeAttribute('data-ix-done');
      if (root.dataset.step !== String(steps.length)) root.dataset.step = String(steps.length);
      for (const li of steps) li.removeAttribute('aria-current');
      requestAnimationFrame(() => requestAnimationFrame(() => root.removeAttribute('data-ix-snap')));
    };

    let lastMeasuredStageH = -1;
    let lastMeasuredListW = -1;
    let settingUp = false;

    const setup = () => {
      settingUp = true;
      io?.disconnect();
      ends?.disconnect();
      const narrow = !!stage && getComputedStyle(stage).getPropertyValue('--ix-mode').trim() === 'narrow';
      const isStaticStage = !!stage && getComputedStyle(stage).position === 'static';
      const vh = window.innerHeight;
      let band = '-50% 0px -50% 0px';
      let targets: Element[] = steps;
      line = vh / 2;
      for (const p of [
        '--ix-lead-in',
        '--ix-step-h',
        '--ix-exit-h',
        '--ix-band-start',
        '--ix-band-end',
        '--ix-pin-end',
        '--ix-rail-end',
        '--ix-fit',
      ]) {
        root.style.removeProperty(p);
      }
      root.removeAttribute('data-ix-fit');
      const wasOff = root.dataset.pin === 'off';
      delete root.dataset.pin;
      pinned = false;
      // When CSS lays the stage out statically (<= 900px mobile/tablet), do not
      // run the sticky narrow fitTo() layout loop or scroll observers — users
      // switch steps via the mobile segmented control with 0 scroll jitter.
      if (isStaticStage) {
        root.dataset.pin = 'off';
        watched = [];
        sync();
        lastMeasuredStageH = stage ? stage.getBoundingClientRect().height : -1;
        lastMeasuredListW = list ? list.getBoundingClientRect().width : -1;
        settingUp = false;
        return;
      }
      if (narrow && stage) {
        const top = parseFloat(getComputedStyle(stage).top) || 0;
        const bottom = () => top + stage.getBoundingClientRect().height;
        // The text's own height (numeral to paragraph), not the block's: the
        // block carries the min-height this computes.
        const textH = (s: HTMLElement) => {
          const a = s.firstElementChild?.getBoundingClientRect();
          const z = s.lastElementChild?.getBoundingClientRect();
          return a && z ? z.bottom - a.top : s.scrollHeight;
        };
        const tallest = Math.max(...steps.map(textH));
        // Hard floor: readable region below S + CLEAR_GAP must hold the tallest
        // step plus a bottom margin (keeps 375x667 pinned without overlapping).
        // Ideal ceiling: leave at least 128px of Step 01 pinned runway and cap
        // the pinned stage at 62% of viewport height so 620x900 and 768x1024
        // scale smoothly instead of eating two-thirds of the screen.
        const hardMaxS = vh - CLEAR_GAP - tallest - 20;
        const idealMaxS = Math.min(vh - CLEAR_GAP - tallest - 128, Math.round(vh * 0.62));
        let S = bottom();
        // Converge --ix-fit toward a target ceiling. Because chrome + log rows
        // are fixed height, boost the proportional ratio by 1.35x and try
        // FIT_MIN directly if the loop has not yet reached it.
        const fitTo = (targetS: number) => {
          let fit = 1;
          for (let k = 0; k < 6 && S > targetS && canvas; k++) {
            const h = canvas.getBoundingClientRect().height;
            if (h <= 0) break;
            const ratio = Math.max(0, h - (S - targetS) * 1.35 - 2) / h;
            fit = Math.max(FIT_MIN, fit * Math.min(0.96, ratio));
            root.style.setProperty('--ix-fit', fit.toFixed(3));
            S = bottom();
            if (fit <= FIT_MIN) break;
          }
          if (S > targetS && fit > FIT_MIN) {
            root.style.setProperty('--ix-fit', FIT_MIN.toFixed(3));
            S = bottom();
          }
        };
        // Pass 1: gently scale specimen type first (preserves full tablet HUD
        // on 620x900 / 768x1024 when scaling alone clears idealMaxS).
        if (S > idealMaxS) fitTo(idealMaxS);
        // Pass 2: if still above hardMaxS (e.g. 375x667), engage compact
        // narrow-fit mode (2-row log + tighter hero padding) and re-converge
        // from fit=1 so we scale only as much as actually required.
        if (S > hardMaxS) {
          root.style.removeProperty('--ix-fit');
          root.toggleAttribute('data-ix-fit', true);
          S = bottom();
          if (S > hardMaxS) fitTo(hardMaxS);
        }
        if (S > hardMaxS) {
          root.style.removeProperty('--ix-fit');
          root.removeAttribute('data-ix-fit');
          root.dataset.pin = 'off';
          watched = [];
          if (!auto) rest();
          sync();
          lastMeasuredStageH = stage.getBoundingClientRect().height;
          lastMeasuredListW = list ? list.getBoundingClientRect().width : -1;
          settingUp = false;
          return;
        }
        pinned = true;
        const sSafe = S + CLEAR_GAP;
        const R = vh - sSafe;
        // Keep stepH <= R - 16 so L = sSafe + stepH stays cleanly inside the
        // viewport while L - stepH === sSafe guarantees zero overlap for every
        // step numeral (01-04) and heading against the pinned stage.
        const stepH = Math.max(tallest + 4, Math.min(R - 16, Math.max(tallest + 16, Math.round(0.72 * R))));
        // Step 01 pinned travel equals (leadIn - CLEAR_GAP). Since leadIn is
        // top padding on .inspect-steps starting at S (not sSafe), measure
        // available height from S (vh - S - step0H - 8) so Step 01 stays
        // 100% inside the viewport on entry while getting full runway.
        const step0H = steps[0] ? textH(steps[0]) : tallest;
        const leadIn = Math.max(
          CLEAR_GAP,
          Math.min(CLEAR_GAP + 160, Math.max(CLEAR_GAP, Math.round(vh - S - step0H - 8)))
        );
        const L = Math.round(sSafe + stepH);
        root.style.setProperty('--ix-lead-in', `${leadIn}px`);
        root.style.setProperty('--ix-step-h', `${Math.round(stepH)}px`);
        band = `-${L}px 0px -${Math.max(0, vh - L - 1)}px 0px`;
        line = L;
        // Watch full step <li> elements (not just h3) so numerals 01-04,
        // headings, and body copy move as one indivisible unit.
        targets = steps;
        root.style.setProperty('--ix-band-start', `${L}px`);
        root.style.setProperty('--ix-band-end', `${Math.max(0, vh - L - 1)}px`);
        // With motion active, Step 04 travels a full stepH before the short
        // exit sentinel triggers data-ix-done (fading Step 04 out cleanly >=20px
        // clear of the stage) and holds a snappy solo beat (~50% of stepH) for
        // the resolved Verified 45/45 specimen before unsticking into Section 3.
        const lastStep = steps[steps.length - 1];
        const exitActive = canExit();
        if (list && lastStep) {
          if (exitActive && exitEl) {
            const exitH = Math.max(72, Math.round(stepH * 0.5));
            root.style.setProperty('--ix-exit-h', `${exitH}px`);
            const fromExitTopToListEnd = list.getBoundingClientRect().bottom - exitEl.getBoundingClientRect().top;
            const pinEnd = Math.max(0, Math.round(CLEAR_GAP + stepH + fromExitTopToListEnd - exitH));
            root.style.setProperty('--ix-pin-end', `${pinEnd}px`);
            const fromLastTopToListEnd = list.getBoundingClientRect().bottom - lastStep.getBoundingClientRect().top;
            const railEnd = Math.max(0, Math.round(fromLastTopToListEnd - stepH * 0.4));
            root.style.setProperty('--ix-rail-end', `${railEnd}px`);
          } else {
            const fromLastTopToListEnd = list.getBoundingClientRect().bottom - lastStep.getBoundingClientRect().top;
            const pinEnd = Math.max(0, Math.round(fromLastTopToListEnd + CLEAR_GAP));
            root.style.setProperty('--ix-pin-end', `${pinEnd}px`);
            const railEnd = Math.max(0, Math.round(fromLastTopToListEnd - stepH * 0.25));
            root.style.setProperty('--ix-rail-end', `${railEnd}px`);
          }
        }
      }
      if (exitEl && canExit()) {
        targets = [...targets, exitEl];
      }
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) if (e.isIntersecting) setStep(e.target);
        },
        { rootMargin: band, threshold: 0 }
      );
      targets.forEach((t) => io!.observe(t));
      watched = targets;
      if (list) {
        ends = new IntersectionObserver(
          ([e]) => {
            if (e.isIntersecting || auto) return;
            const pastBottom = e.boundingClientRect.top <= line;
            show(pastBottom ? String(steps.length) : '1', pastBottom);
          },
          { rootMargin: band, threshold: 0 }
        );
        ends.observe(list);
      }
      // Back from resting resolved: the observer reports only crossings, so
      // take the step from the geometry once.
      if (wasOff && !auto) {
        const g = fromGeometry();
        show(String(g.step), g.done);
      }
      sync();
      lastMeasuredStageH = stage ? stage.getBoundingClientRect().height : -1;
      lastMeasuredListW = list ? list.getBoundingClientRect().width : -1;
      settingUp = false;
    };

    let alive = true;
    let raf = 0;
    const schedule = () => {
      if (!alive) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(setup);
    };
    // Arm BEFORE setup() so --ix-log-h is included in the very first measurement.
    root.toggleAttribute('data-ix-armed', true);
    setup();
    sync();

    // Mobile address-bar hysteresis: ignore height-only resizes < 120px when
    // viewport width is unchanged so mid-scroll URL bar collapse never flips
    // data-pin or jumps scrollY.
    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === lastW && Math.abs(h - lastH) < 120) return;
      lastW = w;
      lastH = h;
      schedule();
    };
    window.addEventListener('resize', onResize, { passive: true });

    // Resync after scroll settles; provide a debounced scroll fallback where
    // scrollend is unsupported (older Safari / iOS WebViews).
    const hasScrollEnd = 'onscrollend' in window;
    let scrollTimer = 0;
    const onScrollFallback = () => {
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(resync, 120);
    };
    if (hasScrollEnd) {
      window.addEventListener('scrollend', resync, { passive: true });
    } else {
      window.addEventListener('scroll', onScrollFallback, { passive: true });
    }

    const ro =
      typeof ResizeObserver !== 'undefined' && (stage || list)
        ? new ResizeObserver(() => {
            if (settingUp) return;
            const sh = stage ? stage.getBoundingClientRect().height : -1;
            const lw = list ? list.getBoundingClientRect().width : -1;
            if (Math.abs(sh - lastMeasuredStageH) > 1 || Math.abs(lw - lastMeasuredListW) > 1) {
              schedule();
            }
          })
        : null;
    if (ro && stage) ro.observe(stage);
    if (ro && list) ro.observe(list);

    // Re-measure once webfonts resolve so step text heights and --ix-pin-end stay exact.
    document.fonts?.ready.then(() => {
      if (alive) schedule();
    });

    // The time loops (scan, LED) and will-change run only while the section
    // is within a viewport of the screen. Not PlayWhenVisible: its blanket
    // pause would also freeze the scroll-driven animations.
    const near = new IntersectionObserver(
      ([e]) => root.toggleAttribute('data-ix-active', e.isIntersecting),
      { rootMargin: '100% 0px' }
    );
    near.observe(root);

    let prevCalm = rm.matches || document.documentElement.dataset.motion === 'paused';
    const onMotionPrefChange = () => {
      const nextCalm = rm.matches || document.documentElement.dataset.motion === 'paused';
      sync();
      if (nextCalm !== prevCalm) {
        prevCalm = nextCalm;
        schedule();
      }
    };
    rm.addEventListener('change', onMotionPrefChange);
    const mo = new MutationObserver(onMotionPrefChange);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });

    // --- Play on request ---------------------------------------------------
    let timers: number[] = [];
    let leave: IntersectionObserver | null = null;
    const at = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };
    const clearTimers = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    /** Two frames with every transition off, so a state change is a cut. */
    const cut = (change: () => void, after?: () => void) => {
      root.toggleAttribute('data-ix-snap', true);
      change();
      sync();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          root.removeAttribute('data-ix-snap');
          after?.();
          sync();
        })
      );
    };

    const stop = (fade: boolean) => {
      if (!auto) return;
      clearTimers();
      leave?.disconnect();
      leave = null;
      const finish = () =>
        cut(
          () => {
            auto = false;
            root.removeAttribute('data-ix-auto');
            setup(); // the observer re-reports the step under the band
          },
          () => root.removeAttribute('data-ix-fade')
        );
      setPlaying(false);
      if (fade) {
        root.dataset.ixFade = '';
        at(FADE_QUICK, finish);
      } else {
        finish();
      }
    };

    const start = () => {
      if (auto) return;
      auto = true;
      setPlaying(true);
      leave = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) stop(false);
      });
      leave.observe(root);
      root.dataset.ixFade = '';
      // t0: the canvas is out; cut to step 1 with the loop's motion on.
      at(FADE_QUICK, () =>
        cut(
          () => {
            root.toggleAttribute('data-ix-auto', true);
            show('1');
          },
          () => root.removeAttribute('data-ix-fade')
        )
      );
      for (let k = 0; k < LOOP.loops; k++) {
        const t = FADE_QUICK + k * LOOP.period;
        at(t + LOOP.step, () => show('2'));
        at(t + 2 * LOOP.step, () => show('3'));
        at(t + 3 * LOOP.step, () => show('4'));
        if (k < LOOP.loops - 1) {
          at(t + LOOP.fadeOut, () => {
            root.dataset.ixFade = '';
          });
          at(t + LOOP.reset, () =>
            cut(
              () => show('1'),
              () => root.removeAttribute('data-ix-fade')
            )
          );
        } else {
          at(t + LOOP.fadeOut, () => stop(true));
        }
      }
    };

    ctlRef.current = { toggle: () => (auto ? stop(true) : start()) };

    return () => {
      alive = false;
      ctlRef.current = null;
      clearTimers();
      leave?.disconnect();
      io?.disconnect();
      ends?.disconnect();
      ro?.disconnect();
      near.disconnect();
      mo.disconnect();
      rm.removeEventListener('change', onMotionPrefChange);
      cancelAnimationFrame(raf);
      window.clearTimeout(scrollTimer);
      window.removeEventListener('resize', onResize);
      if (hasScrollEnd) {
        window.removeEventListener('scrollend', resync);
      } else {
        window.removeEventListener('scroll', onScrollFallback);
      }
    };
  }, []);

  return (
    <div className="inspect" ref={rootRef} data-step="1">
      <ol className="inspect-steps">
        {STEPS.map((s, i) => (
          <li
            className="inspect-step"
            key={s.title}
            data-inspect-step={i + 1}
            aria-current={i === 0 ? 'step' : undefined}
          >
            <span className="inspect-step-n" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <h3 className="inspect-step-title">{s.title}</h3>
            <p className="inspect-step-text">{s.text}</p>
          </li>
        ))}
        {/* Invisible exit sentinel: gives Step 04 the same clean completion
            rhythm as Steps 01-03 before the resolved stage unsticks into
            Section 3. Hidden from AT and collapsed to 0 height under calm /
            paused / reduced / unpinned states. */}
        <li className="inspect-step-exit" data-inspect-exit="" aria-hidden="true" />
      </ol>

      <div className="inspect-stage">
        <div className="inspect-mobile-tabs" role="group" aria-label="Inspection steps">
          {(['Read', 'Measure', 'Pin', 'Grade'] as const).map((label, idx) => {
            const n = idx + 1;
            const active = mobileStep === n;
            return (
              <button
                key={label}
                type="button"
                className={`inspect-mobile-tab${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => selectMobileStep(n)}
              >
                <span className="home-code">{String(n).padStart(2, '0')}</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
        <figure className="inspect-window" aria-label={LABEL}>
          <div className="inspect-chrome" aria-hidden="true">
            <span className="inspect-dots">
              <i />
              <i />
              <i />
            </span>
            <span className="inspect-url">yoursite.com</span>
            <span className="inspect-state">
              <i className="ix-led" />
              <span className="inspect-state-word">
                <span className="inspect-state-run">Verifying</span>
                <span className="inspect-state-done">Verified</span>
              </span>
              <span className="ix-count">
                <span>{ENGINE_CHECK_COUNT}</span>
                <span className="ix-count-of">/{ENGINE_CHECK_COUNT}</span>
              </span>
            </span>
            <span className="inspect-rail">
              <i />
            </span>
          </div>

          <div className="inspect-canvas" aria-hidden="true">
            <div className="ix-clip">
              <div className="ix-scene">
                <div className="mp">
                  <div className="mp-nav ix" data-z="1" data-verdict="pass" style={{ '--i': 0 } as CSSProperties}>
                    <span className="ix-foot" />
                    <span className="ix-sheet" />
                    <span className="mp-logo">
                      <i />
                      yoursite
                    </span>
                    <span className="mp-links">
                      <span>Product</span>
                      <span>Pricing</span>
                      <span>Docs</span>
                    </span>
                    <span className="mp-signin">Sign in</span>
                    <span className="ix-box" />
                    <span className="ix-note ix-read">nav · 4 links</span>
                  </div>

                  <div className="mp-hero">
                    <span className="mp-eyebrow">Release 4.2</span>

                    <div className="mp-h1 ix" data-z="2" data-verdict="pass" style={{ '--i': 1 } as CSSProperties}>
                      <span className="ix-foot" />
                      <span className="ix-sheet" />
                      Ship interfaces people trust.
                      <span className="ix-box" />
                      <span className="ix-reticle">
                        <i />
                      </span>
                      <span className="ix-note ix-read">h1 · 32 / 36</span>
                      <span className="ix-ratio ix-measure">
                        <b>15.8 : 1</b> contrast
                      </span>
                    </div>

                    <p className="mp-p ix" data-z="2" data-verdict="warn" style={{ '--i': 2 } as CSSProperties}>
                      <span className="ix-foot" />
                      <span className="ix-sheet" />
                      Tokens, components, and checks in one place, so the page you ship is the page you
                      designed.
                      <span className="ix-box" />
                      <span className="ix-note ix-read">p · 16 / 25</span>
                      <span className="ix-ruler ix-measure">
                        <i className="ix-ruler-line" />
                        <span className="ix-ruler-label">
                          62{' '}ch
                        </span>
                      </span>
                      <span className="ix-find is-warn">
                        <Pin n={1} tone="warn" />
                      </span>
                      <span className="ix-flag is-warn">
                        <b>v06</b> <span className="ix-flag-what">muted text</span> 3.8 : 1 <em>warn</em>
                      </span>
                    </p>

                    <div className="mp-actions">
                      <span className="mp-btn ix" data-z="3" data-verdict="fail" style={{ '--i': 3 } as CSSProperties}>
                        <span className="ix-foot" />
                        <span className="ix-sheet" />
                        Start free
                        <span className="ix-box" />
                        <span className="ix-note ix-read">button · 128 × 44</span>
                        <span className="ix-target ix-measure">
                          <i className="ix-target-line" />
                          <span className="ix-target-label">
                            44{' '}px
                          </span>
                        </span>
                        <span className="ix-find is-fail">
                          <Pin n={2} tone="fail" />
                        </span>
                        <span className="ix-flag is-fail">
                          <b>v03</b> no :focus-visible ring <em>fail</em>
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="mp-cards ix" data-z="1" data-verdict="pass" style={{ '--i': 4 } as CSSProperties}>
                    <span className="ix-foot" />
                    <span className="ix-sheet" />
                    {[
                      ['Tokens', 'One source for color, type, and space'],
                      ['Checks', 'Every pull request verified in CI'],
                    ].map(([t, d]) => (
                      <span className="mp-card" key={t}>
                        <b>{t}</b>
                        <span>{d}</span>
                      </span>
                    ))}
                    <span className="ix-box" />
                    <span className="ix-note ix-read">2 × row</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="ix-foot-slot">
              <div className="ix-verdict">
                <span className="ix-verdict-grade">B</span>
                <span className="ix-verdict-body">
                  <span className="ix-verdict-tally">
                    <b>{PASS}</b> pass · <b>{WARN}</b> warn · <b>{FAIL}</b> fail
                  </span>
                  <TallyBar className="ix-verdict-bar" />
                  <span className="ix-verdict-note">A failing check caps the grade at B.</span>
                </span>
              </div>

              {/* The inspector's log: one line per step, docked over the page's
                  foot on the outlines' edges. Fixed-height slot shared with
                  .ix-verdict so step 4 never changes card height or shifts scroll. */}
              <div className="ix-log">
                <span className="ix-log-line" data-n="1">
                  <b className="ix-log-k">read</b>
                  <span className="ix-log-v">
                    <G>nav ·</G> <G>h1 ·</G> <G>p ·</G> <G>button ·</G> <G>3 × article</G>
                  </span>
                </span>
                <span className="ix-log-line" data-n="2">
                  <Queued k="measure" />
                  <b className="ix-log-k">measured</b>
                  <span className="ix-log-v">
                    <G>62 ch ·</G> <G>44 px ·</G> <G>15.8 : 1</G>
                  </span>
                </span>
                <span className="ix-log-line" data-n="3">
                  <Queued k="find" />
                  <b className="ix-log-k">found</b>
                  <span className="ix-log-v ix-log-wide">
                    <Pin n={1} tone="warn" inLog /> v06 warn · <Pin n={2} tone="fail" inLog /> v03 fail
                  </span>
                  <span className="ix-log-v ix-log-rows">
                    <span>
                      <G>
                        <Pin n={1} tone="warn" inLog /> v06
                      </G>{' '}
                      <G>muted text</G>{' '}
                      <G>
                        3.8 : 1 <em>warn</em>
                      </G>
                    </span>
                    <span>
                      <G>
                        <Pin n={2} tone="fail" inLog /> v03
                      </G>{' '}
                      no <G>:focus-visible</G> <em>fail</em>
                    </span>
                  </span>
                </span>
                <span className="ix-log-line" data-n="4">
                  <Queued k="grade" />
                  <b className="ix-log-k">graded</b>
                  <b className="ix-log-grade">B</b>
                  <span className="ix-log-v ix-log-wide">B · {TALLY}</span>
                  <span className="ix-log-v ix-log-rows">
                    <span>
                      <G>{PASS} pass ·</G> <G>{WARN} warn ·</G> <G>{FAIL} fail</G>
                    </span>
                    <TallyBar className="ix-log-bar" />
                  </span>
                </span>
              </div>
            </div>
          </div>
        </figure>
        <p className="inspect-caption">
          Demo on a generic page. The checks and their thresholds are the engine&rsquo;s own.
        </p>
      </div>

      {/* Play on request, shown only when motion is reduced. A real button
          outside the role="img" figure, at the start of the narrative: above
          the steps when wide, under the pinned stage when narrow. Never inside
          the stage: its height would push the phone stage past the pinning
          threshold and unpin it for exactly the readers who need it held. */}
      <button
        type="button"
        className="ix-play"
        aria-pressed={playing}
        onClick={() => ctlRef.current?.toggle()}
      >
        <i className="ix-play-ico" aria-hidden="true" />
        Play the inspection
      </button>
    </div>
  );
}
