'use client';

import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';
import { useMotionPreference } from '../../lib/use-motion-pref';
import type { Ease, Rung } from './bench-values';

type Bezier = Ease['bezier'];

/** Progress (0 to 1) of a cubic-bezier at time fraction x: bisect x(t), then read y(t). */
function progress([x1, y1, x2, y2]: Bezier, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const sample = (a: number, b: number, t: number) => ((3 * a - 3 * b + 1) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  let lo = 0;
  let hi = 1;
  let t = x;
  for (let i = 0; i < 20; i += 1) {
    t = (lo + hi) / 2;
    if (sample(x1, x2, t) < x) lo = t;
    else hi = t;
  }
  return sample(y1, y2, t);
}

/** The curve in a 24-unit plot: time runs right, progress runs up. */
function curvePath([x1, y1, x2, y2]: Bezier): string {
  const px = (v: number) => (2 + 20 * v).toFixed(2);
  const py = (v: number) => (22 - 20 * v).toFixed(2);
  return `M2 22C${px(x1)} ${py(y1)} ${px(x2)} ${py(y2)} 22 2`;
}

const css = (s: string) => s.replace(/\s+/g, ' ');

/** How far a mark travels: its bar's width less its own. */
function travelPx(mark: HTMLElement | null): number {
  const bar = mark?.parentElement;
  if (!mark || !bar) return 0;
  return Math.max(0, bar.getBoundingClientRect().width - mark.getBoundingClientRect().width);
}

/**
 * The contract's five durations on one true-time axis, with the interface
 * bound drawn across every bar.
 *
 * At rest every mark sits at the end of its bar, so the ladder reads with
 * JavaScript off and nothing moves unasked. Play runs the five marks once, at
 * true speed, along the chosen curve (Web Animations on translate, no fill, so
 * each mark returns to the state the page already shows). The time range
 * scrubs the same curve by hand with no animation at all. Turning on the
 * site's Pause mid-run finishes the run at once; under prefers-reduced-motion
 * the run still plays only on request ("motion demos play on request").
 */
export function TimingLadder({ rungs, eases, bound }: { rungs: Rung[]; eases: Ease[]; bound: number }) {
  const max = Math.max(...rungs.map((r) => r.ms));
  const [easeIdx, setEaseIdx] = useState(0);
  const [at, setAt] = useState(max);
  const [playing, setPlaying] = useState(false);
  const marks = useRef<Array<HTMLSpanElement | null>>([]);
  const runs = useRef<Animation[]>([]);
  const runId = useRef(0);
  const groupId = useId();
  const timeId = useId();
  const { paused } = useMotionPreference();
  const ease = eases[easeIdx];

  useEffect(() => {
    if (paused) for (const a of runs.current) a.finish();
  }, [paused]);

  useEffect(() => () => runs.current.forEach((a) => a.cancel()), []);

  const place = (time: number, curve: Bezier) => {
    rungs.forEach((r, i) => {
      const el = marks.current[i];
      if (!el) return;
      if (time >= r.ms) {
        el.style.translate = '';
        return;
      }
      const offset = (progress(curve, time / r.ms) - 1) * travelPx(el);
      el.style.translate = `${offset.toFixed(2)}px 0`;
    });
  };

  const cancelRuns = () => {
    runId.current += 1;
    for (const a of runs.current) a.cancel();
    runs.current = [];
    setPlaying(false);
  };

  const play = () => {
    cancelRuns();
    const token = runId.current;
    setAt(max);
    const [x1, y1, x2, y2] = ease.bezier;
    const easing = `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`;
    const anims: Animation[] = [];
    rungs.forEach((r, i) => {
      const el = marks.current[i];
      if (!el || typeof el.animate !== 'function') return;
      el.style.translate = '';
      anims.push(el.animate([{ translate: `${-travelPx(el)}px 0` }, { translate: '0 0' }], { duration: r.ms, easing, fill: 'none' }));
    });
    if (anims.length === 0) return;
    runs.current = anims;
    setPlaying(true);
    Promise.all(anims.map((a) => a.finished)).then(
      () => {
        if (runId.current !== token) return;
        runs.current = [];
        setPlaying(false);
      },
      () => undefined,
    );
  };

  const scrub = (next: number) => {
    cancelRuns();
    setAt(next);
    place(next, ease.bezier);
  };

  const pick = (i: number) => {
    setEaseIdx(i);
    if (at < max) place(at, eases[i].bezier);
  };

  const pct = (ms: number) => `${((ms / max) * 100).toFixed(3)}%`;

  return (
    <div className="ds-bench" style={{ '--ds-bound': pct(bound) } as CSSProperties}>
      <div className="wb-grid-2 ds-controls">
        <fieldset className="wb-cell ds-fieldset">
          <legend className="ds-legend" id={groupId}>
            Curve
          </legend>
          <div className="ds-curve-row">
            <div className="wb-filter-group" role="group" aria-labelledby={groupId}>
              {eases.map((e, i) => (
                <button
                  key={e.token}
                  type="button"
                  className="wb-tab ds-tab"
                  aria-pressed={i === easeIdx}
                  onClick={() => pick(i)}
                >
                  {e.token}
                </button>
              ))}
            </div>
            <svg className="ds-plot" viewBox="0 0 24 24" width="48" height="48" aria-hidden="true" focusable="false">
              <path className="ds-axis" d="M2 2V22H22" />
              <path className="ds-curve" d={curvePath(ease.bezier)} />
            </svg>
          </div>
          <p className="wb-note">
            {ease.role}: <span className="ds-num">{css(`cubic-bezier(${ease.bezier.join(', ')})`)}</span>
          </p>
        </fieldset>
        <div className="wb-cell ds-fieldset">
          <label className="ds-legend" htmlFor={timeId}>
            Time
          </label>
          <div className="ds-time-row">
            <button type="button" className="wb-btn wb-btn--secondary ds-play" onClick={play}>
              {playing ? 'Replay' : 'Play'}
            </button>
            <input
              id={timeId}
              type="range"
              className="ds-range"
              min={0}
              max={max}
              step={10}
              value={at}
              aria-valuetext={`${at} milliseconds`}
              onChange={(e) => scrub(Number(e.target.value))}
            />
            <output className="ds-num ds-out" htmlFor={timeId}>
              {at}ms
            </output>
          </div>
          <p className="wb-note">
            Play runs all five at true speed. Drag the time, or use the arrow keys, to step through the same curve by hand.
          </p>
        </div>
      </div>

      <div className="wb-table-wrap" data-scroll-region="Duration ladder">
        <table className="wb-table ds-ladder">
          <caption className="sr-only">
            The contract&apos;s five duration tokens on one time axis, against the {bound}ms bound for interface motion.
          </caption>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col" className="is-num">
                Duration
              </th>
              <th scope="col">Role</th>
              <th scope="col" className="ds-track-head">
                <span className="ds-bound-tag">{bound}ms bound</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rungs.map((r, i) => (
              <tr key={r.token} data-over={r.ms > bound ? '' : undefined}>
                <th scope="row">{r.token}</th>
                <td className="is-num">{r.ms}ms</td>
                <td>{r.role}</td>
                <td className="ds-track-cell">
                  <div className="ds-stage" aria-hidden="true">
                    <span className="ds-bar" style={{ width: pct(r.ms) }}>
                      <span
                        className="ds-mark"
                        ref={(el) => {
                          marks.current[i] = el;
                        }}
                      />
                    </span>
                    <span className="ds-bound" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
