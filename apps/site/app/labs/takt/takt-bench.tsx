'use client';

import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';
import { useMotionPreference } from '../../lib/use-motion-pref';
import type { TaktBench } from './bench-values';

const SQRT2 = Math.SQRT2;
const r1 = (n: number) => Math.round(n * 10) / 10;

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
  return { calm: paused || reduce, paused };
}

/**
 * Gap between the two corner arcs along the diagonal, for an outer radius R,
 * an inner radius r and padding p. Concentric pairs (r = R - p) give exactly
 * p, the same gap as the sides; any other pair gives a corner that is wider
 * or tighter than its sides, which is the "feels off" the rule names.
 */
function cornerGap(R: number, r: number, p: number): number {
  return (p + r) * SQRT2 - r - R * (SQRT2 - 1);
}

function Choice<T extends number>({
  legend,
  options,
  value,
  label,
  onPick,
}: {
  legend: string;
  options: readonly T[];
  value: T;
  label: (v: T) => string;
  onPick: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className="tk-choice">
      <p className="tk-legend" id={id}>
        {legend}
      </p>
      <div className="wb-filter-group" role="group" aria-labelledby={id}>
        {options.map((o) => (
          <button key={o} type="button" className="wb-tab" aria-pressed={o === value} onClick={() => onPick(o)}>
            {label(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Concentric radii on the locked three-step scale. Pick the outer surface and
 * the padding; the bench computes the inner radius the rule asks for, says
 * whether the scale has that step, and measures the corner gap against the
 * side gap. Off-scale results are named, never painted: the drawing shows a
 * square dashed region where the scale has no step.
 */
export function RadiusBench({ radius }: { radius: TaktBench['radius'] }) {
  const { steps, paddings } = radius;
  const top = steps[steps.length - 1].px;
  const [outer, setOuter] = useState(top);
  const [pad, setPad] = useState(steps[1].px);
  const [mistake, setMistake] = useState(false);

  const rule = Math.max(0, outer - pad);
  const inner = mistake ? outer : rule;
  const step = steps.find((s) => s.px === inner);
  const outerStep = steps.find((s) => s.px === outer)!;
  const side = pad;
  const corner = r1(cornerGap(outer, inner, pad));
  const even = Math.abs(corner - side) < 0.05;

  let verdict: string;
  if (mistake) {
    verdict = `The mistake: the child copies the parent's ${outer}px. Sides keep ${side}px; the corner gap opens to ${corner}px, so the two curves do not share a centre.`;
  } else if (outer === 0) {
    verdict = `A shared wall is square, so whatever sits in it is square too: 0 - ${pad} clamps to 0.`;
  } else if (!step) {
    const fixes = paddings
      .filter((p) => outer - p >= 0 && steps.some((s) => s.px === outer - p))
      .map((p) => (outer - p === 0 ? `${p}px for a square child` : `${p}px for a child of ${outer - p}px`));
    verdict = `${outer} - ${pad} = ${rule}px, and the scale has no ${rule}px step, so this pair cannot ship. Pad by ${fixes.join(', or ')}.`;
  } else if (outer - pad < 0) {
    verdict = `${outer} - ${pad} is below zero, so the child goes square. The corner gap is ${corner}px against ${side}px at the sides: the padding outruns the curve.`;
  } else {
    verdict = `${outer} = ${inner} + ${pad}: the inner radius is the outer one less the padding, and the scale has the step. Corner gap ${corner}px, the same as the sides.`;
  }

  const specimen = {
    '--tk-outer': `${outer}px`,
    '--tk-pad': `${pad}px`,
    '--tk-inner': `${step ? inner : 0}px`,
  } as CSSProperties;

  return (
    <div className="wb-grid-2 tk-bench">
      <div className="wb-cell">
        <div className="tk-outer" style={specimen} data-radius={outer}>
          <div className="tk-inner" data-off={step ? undefined : ''}>
            <p className="tk-inner-label">
              {step ? `Inner ${inner}px` : `${inner}px: no step`}
            </p>
          </div>
        </div>
        <p className="wb-note">
          Outer {outerStep.name.toLowerCase()} {outer}px, padding {pad}px. Sides {side}px, corner {corner}px
          {even ? ', even all round.' : '.'}
        </p>
      </div>
      <div className="wb-cell wb-wall tk-controls">
        <Choice
          legend="Outer surface"
          options={steps.map((s) => s.px)}
          value={outer}
          label={(v) => `${steps.find((s) => s.px === v)!.name} ${v}px`}
          onPick={setOuter}
        />
        <Choice legend="Padding" options={paddings} value={pad} label={(v) => `${v}px`} onPick={setPad} />
        <div className="wb-actions">
          <button
            type="button"
            className="wb-btn wb-btn--secondary"
            aria-pressed={mistake}
            onClick={() => setMistake((m) => !m)}
          >
            Match child to parent
          </button>
        </div>
        <p className="wb-note tk-verdict" aria-live="polite">
          {verdict}
        </p>
      </div>
    </div>
  );
}

const HEIGHTS = [56, 80, 64, 96, 72, 88];

/**
 * Stagger rhythm. Set the step between chunks and how many chunks there are,
 * then play the enter (each chunk rises the contract's entrance distance, one
 * step after the last) or the exit (all chunks sink a small fixed distance
 * together, quicker than they came). The readout times the run and places the
 * step against the contract's two ranges.
 *
 * The chunks rest in place, so nothing moves until a button is pressed (Takt
 * also says to skip animation on page load). Runs are Web Animations on
 * transform and opacity that return every chunk to its resting state. Under
 * prefers-reduced-motion or the site's Pause a run is opacity only and still
 * plays only when asked; turning Pause on mid-run finishes it at once.
 */
export function StaggerBench({ stagger }: { stagger: TaktBench['stagger'] }) {
  const { takt, motion, enter, exit, ease, rise, sink, max } = stagger;
  const [stepMs, setStepMs] = useState(takt.from);
  const [count, setCount] = useState(4);
  const chunks = useRef<Array<HTMLSpanElement | null>>([]);
  const runs = useRef<Animation[]>([]);
  const runId = useRef(0);
  const stepId = useId();
  const { calm, paused } = useCalmMotion();
  const easing = `cubic-bezier(${ease.bezier.join(', ')})`;

  useEffect(() => {
    if (paused) for (const a of runs.current) a.finish();
  }, [paused]);
  useEffect(() => () => runs.current.forEach((a) => a.cancel()), []);

  const play = (kind: 'enter' | 'exit') => {
    runId.current += 1;
    const token = runId.current;
    for (const a of runs.current) a.cancel();
    const anims: Animation[] = [];
    for (let i = 0; i < count; i += 1) {
      const el = chunks.current[i];
      if (!el || typeof el.animate !== 'function') continue;
      const frames =
        kind === 'enter'
          ? [
              { opacity: 0, transform: calm ? 'none' : `translateY(${rise}px)` },
              { opacity: 1, transform: 'none' },
            ]
          : [
              { opacity: 1, transform: 'none' },
              { opacity: 0, transform: calm ? 'none' : `translateY(${sink}px)` },
            ];
      anims.push(
        el.animate(frames, {
          duration: kind === 'enter' ? enter.ms : exit.ms,
          delay: kind === 'enter' ? i * stepMs : 0,
          easing,
          fill: kind === 'enter' ? 'backwards' : 'none',
        }),
      );
    }
    runs.current = anims;
    Promise.all(anims.map((a) => a.finished)).then(
      () => {
        if (runId.current === token) runs.current = [];
      },
      () => undefined,
    );
  };

  const lastStart = (count - 1) * stepMs;
  const settle = lastStart + enter.ms;
  let verdict: string;
  if (stepMs < motion.from) verdict = `Under ${motion.from}ms the chunks arrive as one block.`;
  else if (stepMs <= motion.to && stepMs >= takt.from) verdict = `${stepMs}ms is where the two ranges meet: Takt's ${takt.from} to ${takt.to}ms and the motion contract's ${motion.from} to ${motion.to}ms.`;
  else if (stepMs <= motion.to) verdict = `Inside the motion contract's ${motion.from} to ${motion.to}ms, under Takt's ${takt.from} to ${takt.to}ms: quick, for small lists.`;
  else if (stepMs <= takt.to) verdict = `Inside Takt's ${takt.from} to ${takt.to}ms per semantic chunk, past the motion contract's ${motion.to}ms: for a few large chunks.`;
  else verdict = `Past ${takt.to}ms each chunk waits on the last, and the run reads as a queue.`;

  return (
    <div className="wb-grid-2 tk-bench">
      <div className="wb-cell">
        <div className="tk-stage" aria-hidden="true">
          {HEIGHTS.slice(0, count).map((h, i) => (
            <span
              key={i}
              className="tk-chunk"
              style={{ height: `${h}px` }}
              ref={(el) => {
                chunks.current[i] = el;
              }}
            />
          ))}
        </div>
        <p className="wb-note">
          {count} chunks, {stepMs}ms apart. The last starts at {lastStart}ms and settles at {settle}ms ({lastStart} +{' '}
          {enter.ms}ms {enter.token}). The exit takes {exit.ms}ms ({exit.token}), all together.
        </p>
      </div>
      <div className="wb-cell wb-wall tk-controls">
        <div className="tk-choice">
          <label className="tk-legend" htmlFor={stepId}>
            Step between chunks
          </label>
          <div className="tk-range-row">
            <input
              id={stepId}
              type="range"
              className="tk-range"
              min={0}
              max={max}
              step={10}
              value={stepMs}
              aria-valuetext={`${stepMs} milliseconds`}
              onChange={(e) => setStepMs(Number(e.target.value))}
            />
            <output className="tk-out" htmlFor={stepId}>
              {stepMs}ms
            </output>
          </div>
        </div>
        <Choice legend="Chunks" options={[3, 4, 5, 6] as const} value={count as 3 | 4 | 5 | 6} label={(v) => String(v)} onPick={setCount} />
        <div className="wb-actions">
          <button type="button" className="wb-btn wb-btn--secondary tk-play" onClick={() => play('enter')}>
            Play enter
          </button>
          <button type="button" className="wb-btn wb-btn--secondary tk-play" onClick={() => play('exit')}>
            Play exit
          </button>
        </div>
        <p className="wb-note tk-verdict" aria-live="polite">
          {verdict}
          {calm ? ' Motion is reduced or paused here, so a run fades in place without travel.' : ''}
        </p>
      </div>
    </div>
  );
}

/** One button that copies a block of text, with a spoken confirmation. */
export function CopyText({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(t);
  }, [copied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      /* clipboard blocked: the text stays selectable on the page */
    }
  };
  return (
    <div className="wb-actions">
      <button type="button" className="wb-btn wb-btn--secondary" onClick={copy}>
        Copy {label}
      </button>
      <span className="wb-note" role="status">
        {copied ? 'Copied.' : ''}
      </span>
    </div>
  );
}
