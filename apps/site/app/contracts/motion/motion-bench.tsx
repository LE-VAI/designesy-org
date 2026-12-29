'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { plotPath } from '../easing-demo';
import { useMotionPreference } from '../../lib/use-motion-pref';

type Bezier = readonly [number, number, number, number];

export type BenchLane = {
  tag: 'Do' | "Don't";
  /** The value the lane plays, as text. */
  value: string;
  /** What moves: a box entering in place, or a puck crossing its track. */
  kind: 'enter' | 'travel';
  keyframes: Keyframe[];
  duration: number;
  easing: string;
  /** The still drawing: progress from `from` to 1 in the easing demo's
      24-unit plot, or a bar on a time axis shared by the pair. */
  still:
    | { kind: 'curve'; bezier: Bezier; from: number }
    | { kind: 'ruler'; ms: number; bound: number; max: number };
};

export type BenchPair = {
  num: string;
  rule: string;
  note: string;
  lanes: readonly [BenchLane, BenchLane];
};

/** Rest between loop passes, so each pass reads as its own entrance. */
const LOOP_REST_MS = 900;

function useCalmMotion() {
  const { paused } = useMotionPreference();
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return paused || reduce;
}

/**
 * Standards drawn as pairs: what the contract asks for beside what it rules
 * out.
 *
 * At rest each lane is a still drawing beside its element in the end state,
 * so the difference is on the page before anything moves, with JavaScript
 * off, and under reduced motion or the site's Pause control.
 *
 * Play is a toggle. With motion on, a pair loops until it is pressed again.
 * Under prefers-reduced-motion or html[data-motion="paused"] the contract's
 * tier applies ("motion demos play on request"): a press plays the pair once
 * and it never loops, and a loop already running stops the moment either
 * setting turns on.
 *
 * The animations are Web Animations on transform and opacity with no fill,
 * so every element returns to the state the page already shows. Every value
 * arrives as a prop (bench-values.ts reads the contract modules), so this
 * client file imports no contract.
 */
export function MotionBench({ pairs }: { pairs: readonly BenchPair[] }) {
  const calm = useCalmMotion();
  return (
    <div className="mb-bench" data-pagefind-ignore="">
      <p className="wb-note mb-mode" aria-live="polite">
        {calm
          ? 'Motion is reduced or paused here, so Play runs a pair once.'
          : 'Play loops a pair until you press it again.'}
      </p>
      {pairs.map((pair) => (
        <BenchPairRow key={pair.num} pair={pair} calm={calm} />
      ))}
    </div>
  );
}

function BenchPairRow({ pair, calm }: { pair: BenchPair; calm: boolean }) {
  const headId = useId();
  const noteId = useId();
  const movers = useRef<Array<HTMLDivElement | null>>([]);
  const running = useRef<Animation[]>([]);
  const [playing, setPlaying] = useState(false);

  const stop = useCallback(() => {
    for (const a of running.current) a.cancel();
    running.current = [];
    setPlaying(false);
  }, []);

  // Turning on reduced motion or Pause mid-loop ends the loop at once.
  useEffect(() => {
    if (calm && running.current.some((a) => a.effect && a.effect.getTiming().iterations === Infinity)) stop();
  }, [calm, stop]);

  useEffect(() => stop, [stop]);

  const start = () => {
    stop();
    const longest = Math.max(...pair.lanes.map((l) => l.duration));
    pair.lanes.forEach((lane, i) => {
      const el = movers.current[i];
      if (!el || typeof el.animate !== 'function') return;
      try {
        // Both lanes share one cycle, so the pair stays in step pass after pass.
        const anim = el.animate(lane.keyframes, {
          duration: lane.duration,
          easing: lane.easing,
          fill: 'none',
          endDelay: longest - lane.duration + (calm ? 0 : LOOP_REST_MS),
          iterations: calm ? 1 : Infinity,
        });
        running.current.push(anim);
      } catch {
        /* an easing this browser cannot parse: the lane stays at rest */
      }
    });
    if (running.current.length === 0) return;
    setPlaying(true);
    if (calm) {
      Promise.all(running.current.map((a) => a.finished)).then(
        () => setPlaying(false),
        () => undefined,
      );
    }
  };

  return (
    <section className="mb-pair" aria-labelledby={headId}>
      <div className="wb-grid-2 mb-pair-head">
        <div className="wb-cell">
          <h3 className="wb-h3" id={headId}>
            Standard {pair.num}: {pair.rule}
          </h3>
          <p className="wb-note" id={noteId}>
            {pair.note}
          </p>
        </div>
        <div className="wb-cell wb-actions mb-pair-actions">
          <button
            type="button"
            className="wb-btn wb-btn--secondary mb-play"
            aria-pressed={playing}
            aria-describedby={noteId}
            onClick={() => (playing ? stop() : start())}
          >
            {playing ? 'Pause' : 'Play'}
            <span className="sr-only"> standard {pair.num}</span>
          </button>
        </div>
      </div>
      <div className="wb-grid-2 mb-lanes">
        {pair.lanes.map((lane, i) => (
          <div className={`wb-cell mb-lane${i > 0 ? ' wb-wall' : ''}`} data-lane={i === 0 ? 'do' : 'dont'} key={lane.tag}>
            <p className="mb-lane-head">
              <span className="mb-tag">{lane.tag}</span> <code className="wb-mono mb-value">{lane.value}</code>
            </p>
            <div className="mb-lane-body">
              {lane.still.kind === 'curve' && (
                <svg className="mb-plot" viewBox="0 0 24 24" width="48" height="48" aria-hidden="true" focusable="false">
                  <path className="mb-axis" d="M2 2V22H22" />
                  <path className="mb-curve" d={plotPath(lane.still.bezier, lane.still.from)} />
                </svg>
              )}
              <div className="mb-stack">
                <div className={`mb-track is-${lane.kind}`} aria-hidden="true">
                  <div
                    className="mb-mover"
                    ref={(el) => {
                      movers.current[i] = el;
                    }}
                  >
                    <span className="mb-puck" />
                  </div>
                </div>
                {lane.still.kind === 'ruler' && (
                  <svg
                    className="mb-ruler"
                    viewBox={`0 0 ${lane.still.max} 8`}
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <rect className="mb-ruler-axis" width={lane.still.max} height="8" />
                    <rect className="mb-ruler-bar" width={lane.still.ms} height="8" />
                    <path className="mb-ruler-bound" d={`M${lane.still.bound} -3V11`} />
                  </svg>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
