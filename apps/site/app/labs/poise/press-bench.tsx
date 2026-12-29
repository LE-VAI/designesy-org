'use client';

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react';

/** The contract's numbers, read on the server (bench-values.ts) and passed
    in, so this client file does not import the contract. */
export type BenchValues = {
  settleScale: number;
  settleMs: number;
  floor: number;
  ceilingMs: number;
};

const DEPTH = { min: 0.9, max: 1, step: 0.01 };
const TIME = { min: 80, max: 600, step: 10 };
/** How long Play holds the press before letting go. */
const HOLD_MS = 140;

type Verdict = { word: string; why: string };
type PressState = 'rest' | 'pointer' | 'play';

/** Two bounds, both the contract's: the press floor and the duration
    ceiling. At exactly 1.00 nothing moves, so nothing confirms the press. */
function judge(depth: number, ms: number, v: BenchValues): Verdict {
  const d = depth.toFixed(2);
  if (depth >= 1) return { word: 'Silent', why: 'at 1.00 nothing confirms the press' };
  const over: string[] = [];
  if (depth < v.floor) over.push(`${d} is under the ${v.floor.toFixed(2)} floor`);
  if (ms > v.ceilingMs) over.push(`${ms} ms is over the ${v.ceilingMs} ms ceiling`);
  if (over.length) return { word: 'Louder than the action', why: over.join(', and ') };
  return { word: 'Within the contract', why: `${d} at ${ms} ms` };
}

const share = (value: number, min: number, max: number) =>
  Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

function readComputedScale(el: HTMLElement): number {
  const t = window.getComputedStyle(el).transform;
  if (!t || t === 'none') return 1;
  const m = t.match(/^matrix\(([^)]+)\)$/);
  if (!m) return 1;
  const parts = m[1].split(',').map((n) => parseFloat(n.trim()));
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return 1;
  return Math.hypot(parts[0], parts[1]);
}

function readComputedOpacity(el: HTMLElement): number {
  const op = parseFloat(window.getComputedStyle(el).opacity);
  return Number.isNaN(op) ? 1 : op;
}

/**
 * One shipped primary button whose press depth and settle time are set by two
 * sliders, with a live readout of computed scale and opacity and a verdict
 * against the contract.
 *
 * The press is driven from here, not by :active. A held Space or Enter sets
 * :active in the browser, and a press started from the keyboard has to hold
 * still, so only a pointer sets data-pressed="pointer". Play sets
 * data-pressed="play" directly and sends no pointer event, so it plays no cue
 * and no haptic: it is the press on request, for a keyboard and for a visitor
 * whose motion is reduced or paused.
 */
export function PressBench({ values }: { values: BenchValues }) {
  const [depth, setDepth] = useState(values.settleScale);
  const [ms, setMs] = useState(values.settleMs);
  const [pressed, setPressed] = useState<PressState>('rest');
  const [measured, setMeasured] = useState<{ scale: number; opacity: number }>({
    scale: 1,
    opacity: 1,
  });

  const specimenRef = useRef<HTMLButtonElement | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const rafRef = useRef<number | undefined>(undefined);
  const id = useId();
  const verdict = judge(depth, ms, values);

  const sampleComputed = useCallback((durationMs: number) => {
    if (rafRef.current !== undefined) {
      window.cancelAnimationFrame(rafRef.current);
    }
    const start = performance.now();
    const total = Math.max(durationMs + 60, 120);

    const tick = (now: number) => {
      const el = specimenRef.current;
      if (el) {
        const scale = readComputedScale(el);
        const opacity = readComputedOpacity(el);
        setMeasured((prev) =>
          Math.abs(prev.scale - scale) > 0.001 || Math.abs(prev.opacity - opacity) > 0.001
            ? { scale, opacity }
            : prev
        );
      }
      if (now - start < total) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = undefined;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(timerRef.current);
      if (rafRef.current !== undefined) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const release = useCallback(() => {
    setPressed((prev) => {
      if (prev !== 'pointer') return prev;
      sampleComputed(ms);
      return 'rest';
    });
  }, [ms, sampleComputed]);

  const play = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setPressed('play');
    sampleComputed(ms + HOLD_MS + ms);
    timerRef.current = window.setTimeout(() => {
      setPressed('rest');
      sampleComputed(ms);
    }, ms + HOLD_MS);
  }, [ms, sampleComputed]);

  const reset = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setDepth(values.settleScale);
    setMs(values.settleMs);
    setPressed('rest');
    sampleComputed(values.settleMs);
  }, [values.settleScale, values.settleMs, sampleComputed]);

  const depthPct = share(depth, DEPTH.min, DEPTH.max);
  const timePct = share(ms, TIME.min, TIME.max);
  const isDefault = depth === values.settleScale && ms === values.settleMs;
  const phaseLabel = pressed === 'rest' ? 'Rest' : pressed === 'pointer' ? 'Held' : 'Playing';

  return (
    <div
      className="press-bench"
      data-pressed={pressed === 'rest' ? undefined : pressed}
      style={{ '--bench-depth': depth, '--bench-ms': `${ms}ms` } as CSSProperties}
    >
      <div className="press-bench-stage">
        <button
          ref={specimenRef}
          type="button"
          className="button primary press-bench-specimen"
          aria-describedby={`${id}-how`}
          data-cuelume-press
          onPointerDown={(e) => {
            if (e.button === 0) {
              window.clearTimeout(timerRef.current);
              setPressed('pointer');
              sampleComputed(ms);
            }
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onPointerLeave={release}
        >
          Primary
        </button>
        <button type="button" className="press-bench-play" onClick={play}>
          Play press
        </button>
        {!isDefault && (
          <button type="button" className="press-bench-play" onClick={reset}>
            Reset
          </button>
        )}
      </div>

      <dl className="press-bench-readout" aria-label="Measured button state">
        <div className="press-bench-metric">
          <dt>State</dt>
          <dd>{phaseLabel}</dd>
        </div>
        <div className="press-bench-metric">
          <dt>Scale</dt>
          <dd className="press-bench-mono">{measured.scale.toFixed(2)}</dd>
        </div>
        <div className="press-bench-metric">
          <dt>Opacity</dt>
          <dd className="press-bench-mono">{measured.opacity.toFixed(2)}</dd>
        </div>
        <div className="press-bench-metric">
          <dt>Target</dt>
          <dd className="press-bench-mono">{`${depth.toFixed(2)} / ${ms} ms`}</dd>
        </div>
      </dl>

      <div className="press-bench-controls">
        <label className="press-bench-param">
          <span className="press-bench-param-label">
            <span>Depth</span>
            <span className="press-bench-param-value">{depth.toFixed(2)}</span>
          </span>
          <span className="press-bench-range-wrap">
            <span className="press-bench-range-track" aria-hidden="true">
              <span className="press-bench-range-fill" style={{ width: `${depthPct}%` }} />
            </span>
            <input
              type="range"
              className="press-bench-range"
              min={DEPTH.min}
              max={DEPTH.max}
              step={DEPTH.step}
              value={depth}
              onChange={(e) => setDepth(Number(e.target.value))}
              aria-valuetext={`scale ${depth.toFixed(2)}`}
            />
          </span>
        </label>
        <label className="press-bench-param">
          <span className="press-bench-param-label">
            <span>Settle time</span>
            <span className="press-bench-param-value">{`${ms} ms`}</span>
          </span>
          <span className="press-bench-range-wrap">
            <span className="press-bench-range-track" aria-hidden="true">
              <span className="press-bench-range-fill" style={{ width: `${timePct}%` }} />
            </span>
            <input
              type="range"
              className="press-bench-range"
              min={TIME.min}
              max={TIME.max}
              step={TIME.step}
              value={ms}
              onChange={(e) => setMs(Number(e.target.value))}
              aria-valuetext={`${ms} milliseconds`}
            />
          </span>
        </label>
      </div>

      <div className="press-bench-verdict">
        {/* Only the word is a status: it is announced when it changes, and a
            slider step that keeps the verdict says nothing. */}
        <strong className="press-bench-verdict-word" role="status">
          {verdict.word}
        </strong>
        <span className="press-bench-verdict-why">{verdict.why}</span>
      </div>
      <span className="sr-only" id={`${id}-how`}>
        A specimen. A pointer press shows the press at the chosen depth and time. A key press holds
        still. Play press shows the press on request.
      </span>
    </div>
  );
}
