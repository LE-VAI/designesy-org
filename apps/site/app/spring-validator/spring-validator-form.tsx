'use client';

// Spring physics validator: reads a spring from its closed-form response and
// checks it against the contract's reduced-motion thresholds. The physics
// lives in lib/spring-sampler.ts, so the readouts, the chart, the budget row
// and the exported CSS all read one sampled response.
//
// All computation is client-side.

import {
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
  useId,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import Link from 'next/link';
import './spring-validator.css';
import {
  readSpring,
  chartDomainMs,
  sampleResponse,
  linearEasing,
  cubicBezierProgress,
  progressAt,
  formatMs,
  springFromResponse,
  dampingForRatio,
  type Spring,
  type SpringReading,
  type LinearResult,
} from '../lib/spring-sampler';
import { useMotionPreference } from '../lib/use-motion-pref';

// ── Types ───────────────────────────────────────────────────────────────────

type SpringParams = Spring;

interface SpringResult {
  dampingRatio: number;    // ζ = c / (2√(km))
  naturalFreq: number;      // ω₀ = √(k/m), rad/s
  dampedFreq: number;       // ωd = ω₀√(1-ζ²), rad/s (underdamped only)
  overshoot: number;        // %: peak overshoot past equilibrium
  settleTime: number;       // ms: last exit from the 2% band
  riseTime: number;         // ms: 10 to 90% of the way
  restTime: number;         // ms: last exit from the 0.1% band
  classification: 'overdamped' | 'critically-damped' | 'underdamped';
  verdict: 'safe' | 'caution' | 'violation';
  reducedMotionRequired: boolean;
  peakAmplitude: number;    // max displacement from equilibrium
  peakTime: number;         // ms: when the peak occurs
}

// ── Verdict ─────────────────────────────────────────────────────────────────

function resultOf(r: SpringReading): SpringResult {
  const overshoot = r.overshootPct;

  let verdict: SpringResult['verdict'];
  let reducedMotionRequired: boolean;

  if (!r.valid) {
    verdict = 'violation';
    reducedMotionRequired = false;
  } else if (overshoot > 10) {
    verdict = 'violation';
    reducedMotionRequired = true;
  } else if (overshoot > 2) {
    verdict = 'caution';
    reducedMotionRequired = true;
  } else {
    verdict = 'safe';
    reducedMotionRequired = false;
  }

  return {
    dampingRatio: r.zeta,
    naturalFreq: r.omega0,
    dampedFreq: r.omegaD,
    overshoot,
    settleTime: r.settleMs,
    riseTime: r.riseMs,
    restTime: r.restMs,
    classification: r.classification,
    verdict,
    reducedMotionRequired,
    peakAmplitude: 1 + overshoot / 100,
    peakTime: r.peakMs,
  };
}

// ── Preset springs ──────────────────────────────────────────────────────────

interface Preset {
  name: string;
  params: SpringParams;
  source: string;
}

interface ContractSpring {
  damping: number;
  response: number;
}

export interface ContractSprings {
  default: ContractSpring;
  momentum: ContractSpring;
}

function presetsFor(c: ContractSprings): Preset[] {
  return [
    {
      name: 'M3 Expressive',
      params: { stiffness: 380, damping: dampingForRatio(380, 0.8), mass: 1 },
      source: 'Material 3 Expressive default spatial spring: stiffness 380, damping ratio 0.8',
    },
    {
      name: 'M3 Standard',
      params: { stiffness: 700, damping: dampingForRatio(700, 0.9), mass: 1 },
      source: 'Material 3 Standard default spatial spring: stiffness 700, damping ratio 0.9',
    },
    {
      name: 'Designesy default',
      params: springFromResponse(c.default.damping, c.default.response),
      source: `Designesy contract default spring: damping ratio ${c.default.damping.toFixed(1)}, response ${c.default.response}s`,
    },
    {
      name: 'Designesy momentum',
      params: springFromResponse(c.momentum.damping, c.momentum.response),
      source: `Designesy contract momentum spring: damping ratio ${c.momentum.damping.toFixed(1)}, response ${c.momentum.response}s`,
    },
    {
      name: 'React Spring',
      params: { stiffness: 170, damping: 26, mass: 1 },
      source: 'react-spring config.default: tension 170, friction 26',
    },
    {
      name: 'iOS Bouncy',
      params: springFromResponse(0.7, 0.5),
      source: 'SwiftUI Spring.bouncy: duration 0.5s, bounce 0.3',
    },
    {
      name: 'Motion',
      params: { stiffness: 100, damping: 10, mass: 1 },
      source: 'Motion spring defaults: stiffness 100, damping 10, mass 1',
    },
    {
      name: 'Critically damped',
      params: { stiffness: 200, damping: 2 * Math.sqrt(200), mass: 1 },
      source: 'ζ = 1.0: the fastest settle without overshoot',
    },
  ];
}

// The reduced-motion model: a 150ms transform (the contract's
// --duration-quick) on the contract's ease-out, with no overshoot.
const REDUCED_MS = 150;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_OUT_CSS = `cubic-bezier(${EASE_OUT.join(', ')})`;

// The chart's plot insets, shared with the time scrub under it so the scrub's
// thumb sits under the cursor it moves. The right inset holds the "eq" label
// and the two puck lanes.
const PLOT = { top: 16, right: 68, bottom: 28, left: 36 } as const;
// Lane centres, in px from the chart's right edge.
const LANE_A = 30;
const LANE_B = 10;

const NO_PLAY: Record<'never' | 'too-long' | 'too-many-stops', string> = {
  never: 'This spring never comes to rest, so there is no run to play. The time scrub still reads it.',
  'too-long': 'This spring takes longer than 3 seconds to come to rest, so there is no run to play. The time scrub still reads it.',
  'too-many-stops': 'This curve is too fine to export, so there is no run to play. The time scrub still reads it.',
};

/** Reduced motion, or the site's Pause, read at the moment motion would start. */
function isCalm(): boolean {
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.motion === 'paused'
  );
}

// ── Component ───────────────────────────────────────────────────────────────

const VERDICT: Record<SpringResult['verdict'], { word: string; detail: string; reason: string }> = {
  safe: {
    word: 'Pass',
    detail: 'no reduced-motion rule required',
    reason: 'Overshoot of 2% or less is under the contract\'s threshold. The contract requires no reduced-motion rule.',
  },
  caution: {
    word: 'Caution',
    detail: 'overshoot over 2%',
    reason: 'Overshoot over 2% crosses the contract\'s threshold. Add a reduced-motion rule.',
  },
  violation: {
    word: 'Violation',
    detail: 'overshoot requires suppression',
    reason: 'Overshoot over 10% crosses the contract\'s suppression threshold. Suppress it under reduced motion.',
  },
};

function overshootBand(pct: number): { label: string; tone: 'pass' | 'warn' | 'fail' } {
  if (pct < 0.5) return { label: 'none', tone: 'pass' };
  if (pct <= 2) return { label: 'subtle', tone: 'pass' };
  if (pct <= 10) return { label: 'visible', tone: 'warn' };
  return { label: 'large', tone: 'fail' };
}

export function SpringValidator({ contractSprings }: { contractSprings: ContractSprings }) {
  const presets = useMemo(() => presetsFor(contractSprings), [contractSprings]);
  const [params, setParams] = useState<SpringParams>(() => presets[0].params);
  const [selectedPreset, setSelectedPreset] = useState<string>(() => presets[0].name);
  const [showReducedMotion, setShowReducedMotion] = useState(true);
  const uid = useId();

  const reading = useMemo(() => readSpring(params), [params]);
  const result = useMemo(() => resultOf(reading), [reading]);

  const simDuration = useMemo(() => chartDomainMs(reading), [reading]);
  const simData = useMemo(() => sampleResponse(params, simDuration, 200), [params, simDuration]);
  const curve = useMemo(() => linearEasing(params, reading), [params, reading]);

  // Bumped when a pointer picks a preset or releases a slider: the player
  // replays once. A keyboard change never bumps it.
  const [replayToken, setReplayToken] = useState(0);
  const requestReplay = useCallback(() => setReplayToken((n) => n + 1), []);

  const handlePreset = useCallback((preset: Preset, byPointer: boolean) => {
    setParams(preset.params);
    setSelectedPreset(preset.name);
    if (byPointer) setReplayToken((n) => n + 1);
  }, []);

  const handleParamChange = useCallback((key: keyof SpringParams, value: number) => {
    setParams((prev) => ({ ...prev, [key]: value }));
    setSelectedPreset('Custom');
  }, []);

  const verdict = VERDICT[result.verdict];
  const reducedMs = REDUCED_MS;
  const band = overshootBand(result.overshoot);
  const checks = checklistOf(result);

  return (
    <div className="spring-validator sv">
      <section className="sv-inst" aria-labelledby={`${uid}-title`} data-verdict={result.verdict}>
        <div className="sv-bar">
          <div className="sv-bar-face">
            <h2 className="sv-title" id={`${uid}-title`}>
              Spring response
            </h2>
            <label className="sv-preset-field" htmlFor={`${uid}-preset`}>
              <span className="sr-only">Preset spring</span>
              <select
                id={`${uid}-preset`}
                className="sv-select"
                value={selectedPreset}
                onChange={(e) => {
                  const found = presets.find((p) => p.name === e.target.value);
                  if (found) handlePreset(found, true);
                }}
              >
                {presets.map((preset) => (
                  <option key={preset.name} value={preset.name}>
                    {preset.name}
                  </option>
                ))}
                {selectedPreset === 'Custom' && <option value="Custom">Custom</option>}
              </select>
            </label>
          </div>
          <p className="sv-bar-state">
            <span className="sv-verdict">{verdict.word}</span>
            <span className="sv-verdict-detail"> · {verdict.detail}</span>
          </p>
        </div>

        <div className="sv-body">
          <div className="sv-face">
            <SpringPlayer
              spring={params}
              curve={curve}
              data={simData}
              durationMs={simDuration}
              overshoot={result.overshoot}
              settleMs={result.settleTime}
              verdict={result.verdict}
              showReducedMotion={showReducedMotion}
              onShowReducedMotion={setShowReducedMotion}
              replayToken={replayToken}
            />
            <p className="sv-note">
              {result.reducedMotionRequired ? (
                <>
                  This spring produces {result.overshoot.toFixed(1)}% overshoot. An
                  explicit <code>@media (prefers-reduced-motion: reduce)</code> rule
                  must suppress or replace this animation. Recommendation: replace
                  it with a {reducedMs}ms transition on the contract&apos;s ease-out
                  curve, as the snippet below does.
                </>
              ) : (
                <>
                  Damping ratio ζ = {result.dampingRatio.toFixed(3)} keeps overshoot
                  at 2% or less, under the contract&apos;s threshold, so the contract
                  requires no reduced-motion rule for this spring.
                </>
              )}
            </p>
          </div>

          <div className="sv-side">
            <div className="sv-answer">
              <div className="sv-answer-copy" aria-live="polite" aria-atomic="true">
                <p className="sv-answer-head">
                  <span className="sr-only">Accessibility verdict: </span>
                  <span className="sv-answer-word">{verdict.word}</span>
                </p>
                <p className="sv-answer-reason">{verdict.reason}</p>
              </div>
            </div>

            <p className="sv-eyebrow">Readouts</p>
            <dl className="sv-metrics">
              <Metric
                label="Damping ratio (ζ)"
                value={result.dampingRatio.toFixed(3)}
                hint={result.classification}
              />
              <Metric
                label="Overshoot"
                value={`${result.overshoot.toFixed(1)}%`}
                hint={band.label}
                tone={band.tone}
              />
              <Metric label="Settle time (2%)" value={formatMs(result.settleTime)} hint="to equilibrium" />
              <Metric label="Rise time" value={formatMs(result.riseTime)} hint="10 to 90%" />
              <Metric label="Natural freq" value={`${(result.naturalFreq / (2 * Math.PI)).toFixed(2)} Hz`} hint={`${result.naturalFreq.toFixed(1)} rad/s`} />
              {result.dampedFreq > 0 ? (
                <Metric label="Damped freq" value={`${(result.dampedFreq / (2 * Math.PI)).toFixed(2)} Hz`} hint={`${result.dampedFreq.toFixed(1)} rad/s`} />
              ) : (
                <Metric label="Damped freq" value="none" hint="no oscillation" />
              )}
            </dl>

            <p className="sv-eyebrow">Parameters</p>
            <div className="sv-params">
              <ParamSlider
                label="Stiffness (k)"
                unit="N/m"
                value={params.stiffness}
                min={10}
                max={1000}
                step={10}
                onChange={(v) => handleParamChange('stiffness', v)}
                onCommit={requestReplay}
              />
              <ParamSlider
                label="Damping (c)"
                unit="N·s/m"
                value={params.damping}
                min={0}
                max={100}
                step={0.5}
                onChange={(v) => handleParamChange('damping', v)}
                onCommit={requestReplay}
              />
              <ParamSlider
                label="Mass (m)"
                unit="kg"
                value={params.mass}
                min={0.1}
                max={10}
                step={0.1}
                onChange={(v) => handleParamChange('mass', v)}
                onCommit={requestReplay}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="sv-checklist" aria-labelledby={`${uid}-checks`} data-verdict={result.verdict}>
        <h2 className="sv-checklist-title" id={`${uid}-checks`}>
          Compliance checklist
        </h2>
        <h3 className="sv-checks-head" id={`${uid}-checks-rm`}>
          Reduced motion <span className="sv-checks-scope">· follows the verdict</span>
        </h3>
        <ul className="sv-checks" aria-labelledby={`${uid}-checks-rm`}>
          {checks.reducedMotion.map((row) => (
            <ChecklistItem key={row.label} {...row} />
          ))}
        </ul>
        <h3 className="sv-checks-head" id={`${uid}-checks-budget`}>
          Motion budget <span className="sv-checks-scope">· outside the verdict</span>
        </h3>
        <ul className="sv-checks" aria-labelledby={`${uid}-checks-budget`}>
          {checks.budget.map((row) => (
            <ChecklistItem key={row.label} {...row} />
          ))}
        </ul>
      </section>

      <figure className="sv-snippet">
        <figcaption className="sv-snippet-bar">
          CSS snippet with reduced-motion fallback
        </figcaption>
        <pre className="sv-snippet-code">
{snippetOf(result, curve)}
        </pre>
      </figure>

      <div className="sv-cta">
        <Link href="/contracts/motion" className="button primary">
          View Designesy motion contract →
        </Link>
        <Link href="/score" className="button ghost">
          Score your site →
        </Link>
        <span className="sv-cta-note">
          All computation is client-side; no data is sent to any server.
        </span>
      </div>
    </div>
  );
}

// ── CSS snippet ─────────────────────────────────────────────────────────────

const NO_CURVE: Record<'never' | 'too-long' | 'too-many-stops', string> = {
  never: 'This spring never comes to rest, so there is no curve to export',
  'too-long': 'This spring takes longer than 3 seconds to come to rest, so there is no curve to export',
  'too-many-stops': 'This curve needs more than 120 linear() stops to stay accurate, so there is no curve to export',
};

function snippetOf(r: SpringResult, curve: LinearResult): string {
  const cls = `.spring-${r.classification}`;
  const ease = `cubic-bezier(${EASE_OUT.join(', ')})`;
  const body = curve.ok
    ? [
        `  transition: transform ${curve.durationMs}ms var(--ease-out, ${ease});`,
        `  transition: transform ${curve.durationMs}ms ${curve.easing};`,
      ]
    : [`  /* ${NO_CURVE[curve.reason]} */`];
  return [
    `${cls} {`,
    ...body,
    '}',
    '',
    '@media (prefers-reduced-motion: reduce) {',
    `  ${cls} {`,
    `    transition: transform var(--duration-quick, ${REDUCED_MS}ms) var(--ease-out, ${ease});`,
    '  }',
    '}',
  ].join('\n');
}

// ── ParamSlider subcomponent ────────────────────────────────────────────────

function ParamSlider({
  label,
  unit,
  value,
  min,
  max,
  step,
  onChange,
  onCommit,
}: {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  onCommit?: () => void;
}) {
  const id = useId();
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className="sv-param">
      <label className="sv-param-head" htmlFor={id}>
        <span className="sv-param-label">{label}</span>
        <span className="sv-param-value">
          {`${value.toFixed(1)} `}<span className="sv-param-unit">{unit}</span>
        </span>
      </label>
      <div className="sv-range-wrap">
        <span className="sv-range-track" aria-hidden="true">
          <span className="sv-range-fill" style={{ width: `${pct}%` }} />
        </span>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          onPointerUp={onCommit}
          aria-label={label}
          aria-valuetext={`${value.toFixed(1)} ${unit}`}
          className="sv-range"
        />
      </div>
    </div>
  );
}

// ── Metric subcomponent ─────────────────────────────────────────────────────

function Metric({
  label,
  value,
  hint,
  tone,
}: {
  label: ReactNode;
  value: string;
  hint?: string;
  tone?: 'pass' | 'warn' | 'fail';
}) {
  return (
    <div className="sv-metric">
      <dt className="sv-metric-label">{label}</dt>
      <dd className="sv-metric-value">{value}</dd>
      {hint && (
        <dd className="sv-metric-hint" data-tone={tone}>
          {hint}
        </dd>
      )}
    </div>
  );
}

// ── Checklist ───────────────────────────────────────────────────────────────

type CheckState = 'pass' | 'fail' | 'na';
interface CheckRow {
  state: CheckState;
  label: string;
  detail: string;
}

function checklistOf(r: SpringResult): { reducedMotion: CheckRow[]; budget: CheckRow[] } {
  const required = r.reducedMotionRequired;
  return {
    reducedMotion: [
      {
        state: r.verdict === 'safe' ? 'pass' : 'fail',
        label: 'Overshoot is 2% or less (the contract\'s threshold)',
        detail: 'Above 2% overshoot, the contract requires a reduced-motion rule',
      },
      {
        state: required ? 'pass' : 'na',
        label: 'Visible overshoot has an explicit @media (prefers-reduced-motion: reduce) rule',
        detail: required
          ? 'Required above 2% overshoot: the CSS snippet carries the rule, so ship it with the spring'
          : r.classification === 'underdamped'
            ? 'Not required: overshoot is 2% or less, under the contract\'s threshold'
            : 'Not required: the spring does not oscillate',
      },
      {
        state: r.verdict === 'violation' ? 'fail' : 'pass',
        label: 'Overshoot ≤ 10% (the contract\'s suppression threshold)',
        detail: 'Above 10%, the contract requires suppressing the spring under reduced motion',
      },
    ],
    budget: [
      {
        state: Math.round(r.settleTime) <= 300 ? 'pass' : 'fail',
        label: 'Settle time ≤ 300ms (UI animation bound)',
        detail: 'UI animation should stay at or below 300ms unless justified',
      },
      {
        state: 'pass',
        label: 'Spring uses transform/opacity only (no layout animation)',
        detail: 'Never animate width, height, margin, or padding; use transform and opacity',
      },
    ],
  };
}

const CHECK_MARK: Record<CheckState, { glyph: string; sr: string }> = {
  pass: { glyph: '✓', sr: 'Met: ' },
  fail: { glyph: '!', sr: 'Not met: ' },
  na: { glyph: '–', sr: 'Not applicable: ' },
};

function ChecklistItem({ state, label, detail }: CheckRow) {
  const mark = CHECK_MARK[state];
  return (
    <li className="sv-check-item" data-state={state}>
      <span className="sv-check-mark" aria-hidden="true">
        {mark.glyph}
      </span>
      <div>
        <p className="sv-check-label">
          <span className="sr-only">{mark.sr}</span>
          {label}
        </p>
        <p className="sv-check-detail">{detail}</p>
      </div>
    </li>
  );
}

// ── The spring you can play ─────────────────────────────────────────────────

/**
 * The face's transport: Play/Pause, quarter speed, the chart with its two pucks,
 * and a time scrub on the chart's own time axis.
 *
 * Puck A plays the exported linear() curve with the Web Animations API, at
 * the exported duration, so what moves is the CSS the snippet prints. Puck B
 * plays the reduced-motion form beside it. Both ride the chart's displacement
 * axis: at the cursor's time, puck A is level with the drawn curve.
 *
 * Nothing plays on mount. A run starts from the Play button (by pointer or
 * keyboard: it is a request for motion), or by itself after a pointer picks a
 * preset or releases a slider, and then only when motion is neither reduced
 * nor paused. A keyboard change to a preset or a slider never starts one.
 * Pause or reduced motion switched on during a run ends it with the pucks at
 * rest. Scrubbing sets the pucks from the closed form; it is direct
 * manipulation and works in every mode.
 */
function SpringPlayer({
  spring,
  curve,
  data,
  durationMs,
  overshoot,
  settleMs,
  verdict,
  showReducedMotion,
  onShowReducedMotion,
  replayToken,
}: {
  spring: Spring;
  curve: LinearResult;
  data: { t: number; x: number }[];
  durationMs: number;
  overshoot: number;
  settleMs: number;
  verdict: 'safe' | 'caution' | 'violation';
  showReducedMotion: boolean;
  onShowReducedMotion: (on: boolean) => void;
  replayToken: number;
}) {
  const uid = useId();
  const { paused } = useMotionPreference();
  const puckA = useRef<SVGCircleElement>(null);
  const puckB = useRef<SVGCircleElement>(null);
  const run = useRef<(() => void) | null>(null);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  // Where the cursor sits, in ms; null is at rest (no cursor, pucks home).
  const [scrub, setScrub] = useState<{ spring: Spring; ms: number | null }>({ spring, ms: null });
  if (scrub.spring !== spring) setScrub({ spring, ms: null });
  const at = scrub.spring === spring ? scrub.ms : null;

  const stopRun = useCallback(() => {
    run.current?.();
  }, []);

  const play = useCallback(() => {
    run.current?.();
    const a = puckA.current;
    if (!a || !curve.ok || typeof a.animate !== 'function') return;
    const frames = [{ transform: 'translateY(var(--sv-travel))' }, { transform: 'translateY(0px)' }];
    const total = curve.durationMs;
    let main: Animation;
    try {
      main = a.animate(frames, { duration: total, easing: curve.easing, fill: 'both' });
    } catch {
      main = a.animate(frames, { duration: total, easing: EASE_OUT_CSS, fill: 'both' });
    }
    const anims = [main];
    const b = puckB.current;
    if (b) anims.push(b.animate(frames, { duration: REDUCED_MS, easing: EASE_OUT_CSS, fill: 'both' }));
    for (const x of anims) x.playbackRate = rate;
    let raf = 0;
    const end = () => {
      cancelAnimationFrame(raf);
      for (const x of anims) x.cancel();
      run.current = null;
      setPlaying(false);
      setScrub({ spring, ms: null });
    };
    const tick = () => {
      if (main.playState === 'finished') {
        end();
        return;
      }
      setScrub({ spring, ms: Math.min(total, Number(main.currentTime) || 0) });
      raf = requestAnimationFrame(tick);
    };
    run.current = end;
    setPlaying(true);
    raf = requestAnimationFrame(tick);
  }, [curve, rate, spring]);

  // A new spring or a new rate ends a run in flight; so does leaving the page.
  useEffect(() => stopRun, [spring, curve, rate, stopRun]);

  // Pause pressed, or reduced motion switched on, during a run: end it at rest.
  useEffect(() => {
    if (paused) stopRun();
  }, [paused, stopRun]);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      if (mq.matches) stopRun();
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [stopRun]);

  // A pointer picked a preset or released a slider: play the new spring once,
  // unless motion is reduced or paused.
  const seen = useRef(replayToken);
  useEffect(() => {
    if (seen.current === replayToken) return;
    seen.current = replayToken;
    if (!isCalm()) play();
  }, [replayToken, play]);

  const domain = Math.round(durationMs);
  const shown = Math.round(at ?? domain);
  const progress = progressAt(spring, shown);
  const pct = domain > 0 ? (shown / domain) * 100 : 0;

  const onScrub = useCallback(
    (ms: number) => {
      stopRun();
      setScrub({ spring, ms: Math.max(0, Math.min(domain, ms)) });
    },
    [stopRun, spring, domain],
  );

  return (
    <>
      <div className="sv-face-head">
        <p className="sv-eyebrow">Displacement over time</p>
        <div className="sv-transport">
          <button
            type="button"
            className="sv-btn"
            onClick={() => {
              if (playing) {
                stopRun();
              } else if (curve.ok) {
                play();
              }
            }}
            aria-disabled={!playing && !curve.ok}
            aria-pressed={playing}
          >
            {playing ? 'Pause' : 'Play the spring'}
          </button>
          <button
            type="button"
            className="sv-btn"
            aria-pressed={rate !== 1}
            onClick={() => setRate((r) => (r === 1 ? 0.25 : 1))}
          >
            Quarter speed
          </button>
        </div>
        <label className="sv-check">
          <input
            type="checkbox"
            checked={showReducedMotion}
            onChange={(e) => onShowReducedMotion(e.target.checked)}
          />
          Show reduced-motion fallback
        </label>
      </div>
      {!curve.ok && <p className="sv-transport-note">{NO_PLAY[curve.reason]}</p>}
      <SpringChart
        data={data}
        durationMs={durationMs}
        overshoot={overshoot}
        settleMs={settleMs}
        showReducedMotion={showReducedMotion}
        reducedDuration={REDUCED_MS}
        verdict={verdict}
        spring={spring}
        scrubMs={at}
        onScrub={onScrub}
        puckARef={puckA}
        puckBRef={puckB}
      />
      <div
        className="sv-scrub"
        style={{ '--sv-plot-l': `${PLOT.left}px`, '--sv-plot-r': `${PLOT.right}px` } as CSSProperties}
      >
        <div className="sv-range-wrap sv-scrub-wrap">
          <span className="sv-range-track" aria-hidden="true">
            <span className="sv-range-fill" style={{ width: `${pct}%` }} />
          </span>
          <input
            id={`${uid}-time`}
            type="range"
            className="sv-range"
            min={0}
            max={domain}
            step={1}
            value={shown}
            onChange={(e) => onScrub(parseFloat(e.target.value))}
            onKeyDown={(e) => {
              const step =
                e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 10 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -10 : 0;
              if (!step) return;
              e.preventDefault();
              onScrub(shown + step);
            }}
            aria-valuetext={
              Number.isFinite(progress)
                ? `${shown} milliseconds, ${Math.round(progress * 100)}% of the way`
                : `${shown} milliseconds`
            }
          />
        </div>
        <label className="sv-scrub-label" htmlFor={`${uid}-time`}>
          Time
        </label>
        <span className="sv-scrub-value">{formatMs(shown)}</span>
      </div>
    </>
  );
}

// ── SpringChart subcomponent ────────────────────────────────────────────────

// Chart type is set at the 12.8px mono floor (--text-label): the viewBox is
// the measured width of the chart's box, so one user unit is one CSS pixel at
// every width.
const CHART_FONT = 12.8;
const CHAR_W = CHART_FONT * 0.65;

type Pt = [number, number];
type Box = { x0: number; y0: number; x1: number; y1: number };

function placeLabel(
  candidates: { x: number; y: number; anchor: 'start' | 'end' }[],
  text: string,
  obstacles: Pt[],
  taken: Box[],
  frame: Box,
  clearance: number,
): { x: number; y: number; anchor: 'start' | 'end'; box: Box } {
  const w = text.length * CHAR_W;
  const boxOf = (c: { x: number; y: number; anchor: 'start' | 'end' }): Box => {
    const x0 = c.anchor === 'start' ? c.x : c.x - w;
    return { x0, y0: c.y - CHART_FONT * 0.8, x1: x0 + w, y1: c.y + CHART_FONT * 0.25 };
  };
  const clear = (b: Box) =>
    b.x0 >= frame.x0 && b.x1 <= frame.x1 && b.y0 >= frame.y0 && b.y1 <= frame.y1 &&
    obstacles.every(([px, py]) =>
      px < b.x0 - clearance || px > b.x1 + clearance || py < b.y0 - clearance || py > b.y1 + clearance) &&
    taken.every((t) => b.x1 < t.x0 || b.x0 > t.x1 || b.y1 < t.y0 || b.y0 > t.y1);
  for (const c of candidates) {
    const box = boxOf(c);
    if (clear(box)) return { ...c, box };
  }
  const last = candidates[candidates.length - 1];
  return { ...last, box: boxOf(last) };
}

function densify(pts: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    out.push(pts[i]);
    if (i + 1 < pts.length) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 2));
      for (let s = 1; s < steps; s++) out.push([ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps]);
    }
  }
  return out;
}

function SpringChart({
  data,
  durationMs,
  overshoot,
  settleMs,
  showReducedMotion,
  reducedDuration,
  verdict,
  spring,
  scrubMs,
  onScrub,
  puckARef,
  puckBRef,
}: {
  data: { t: number; x: number }[];
  durationMs: number;
  overshoot: number;
  settleMs: number;
  showReducedMotion: boolean;
  reducedDuration: number;
  verdict: 'safe' | 'caution' | 'violation';
  spring: Spring;
  scrubMs: number | null;
  onScrub: (ms: number) => void;
  puckARef: RefObject<SVGCircleElement | null>;
  puckBRef: RefObject<SVGCircleElement | null>;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const [size, setSize] = useState({ w: 640, h: 244 });
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      const w = Math.round(r.width);
      const h = Math.round(r.height);
      if (w > 0 && h > 0) setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const width = size.w;
  const height = size.h;
  const padding = PLOT;
  const chartW = Math.max(1, width - padding.left - padding.right);
  const chartH = Math.max(1, height - padding.top - padding.bottom);

  const scrubFromPointer = useCallback(
    (e: PointerEvent<SVGSVGElement>) => {
      const box = boxRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const ratio = (localX - padding.left) / chartW;
      const clamped = Math.max(0, Math.min(1, ratio));
      onScrub(Math.round(clamped * durationMs));
    },
    [chartW, durationMs, onScrub, padding.left],
  );

  const drawn = data.map((d) => ({ t: d.t, x: Math.max(-0.5, Math.min(2, d.x)) }));
  const yMax = Math.max(1.5, Math.max(...drawn.map((d) => d.x)) + 0.1);
  const yMin = -0.1;

  const xScale = (t: number) => padding.left + (t / durationMs) * chartW;
  const yScale = (x: number) => padding.top + chartH - ((x - yMin) / (yMax - yMin)) * chartH;

  const travel = yScale(0) - yScale(1);
  const laneA = width - LANE_A;
  const laneB = width - LANE_B;
  const clampP = (p: number) => (Number.isFinite(p) ? Math.max(-0.5, Math.min(2, p)) : 1);
  const pA = scrubMs === null ? 1 : clampP(progressAt(spring, scrubMs));
  const pB =
    scrubMs === null
      ? 1
      : cubicBezierProgress(Math.min(1, scrubMs / reducedDuration), EASE_OUT[0], EASE_OUT[1], EASE_OUT[2], EASE_OUT[3]);
  const puckAt = (p: number): CSSProperties => ({
    transform: `translateY(calc(var(--sv-travel) * ${(1 - p).toFixed(5)}))`,
  });
  const cursorX = scrubMs === null ? null : xScale(Math.min(scrubMs, durationMs));

  const linePts: Pt[] = drawn.map((d) => [xScale(d.t), yScale(d.x)]);
  const linePath = linePts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');

  const eqY = yScale(1);

  const reducedPts: Pt[] = [];
  if (showReducedMotion && reducedDuration < durationMs) {
    const reducedSamples = 50;
    for (let i = 0; i <= reducedSamples; i++) {
      const t = (i / reducedSamples) * reducedDuration;
      const progress = t / reducedDuration;
      const x = cubicBezierProgress(progress, EASE_OUT[0], EASE_OUT[1], EASE_OUT[2], EASE_OUT[3]);
      reducedPts.push([xScale(t), yScale(x)]);
    }
  }
  const reducedPath = reducedPts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');

  const frame: Box = { x0: padding.left + 2, y0: 2, x1: width - padding.right - 2, y1: height - padding.bottom - 2 };
  const responseObstacles = densify(linePts);
  const taken: Box[] = [];

  const peak = drawn.reduce((max, d) => (d.x > max.x ? d : max), drawn[0]);
  let overshootLabel: { x: number; y: number; anchor: 'start' | 'end'; text: string } | null = null;
  if (overshoot > 2) {
    const text = `${overshoot.toFixed(1)}% overshoot`;
    const px = xScale(peak.t);
    const py = yScale(peak.x);
    const placed = placeLabel(
      [
        { x: px + 8, y: py - 8, anchor: 'start' },
        { x: px - 8, y: py - 8, anchor: 'end' },
        { x: px + 8, y: py + 18, anchor: 'start' },
        { x: width - padding.right - 4, y: yScale(yMax) + 12, anchor: 'end' },
        { x: width - padding.right - 4, y: yScale(0.6), anchor: 'end' },
      ],
      text,
      responseObstacles,
      taken,
      frame,
      3,
    );
    taken.push(placed.box);
    overshootLabel = { x: placed.x, y: placed.y, anchor: placed.anchor, text };
  }

  let reducedLabel: { x: number; y: number; anchor: 'start' | 'end' } | null = null;
  let settlePoint: Pt | null = null;
  if (reducedPts.length) {
    const [ex, ey] = reducedPts[reducedPts.length - 1];
    settlePoint = [ex, ey];
    const near: { x: number; y: number; anchor: 'start' | 'end' }[] = [
      { x: ex + 6, y: ey - 6, anchor: 'start' },
      { x: ex - 6, y: ey - 6, anchor: 'end' },
      { x: ex + 6, y: ey + 16, anchor: 'start' },
      { x: ex - 6, y: ey + 16, anchor: 'end' },
      { x: ex + 6, y: ey - 20, anchor: 'start' },
      { x: ex - 6, y: ey - 20, anchor: 'end' },
      { x: ex + 6, y: ey + 30, anchor: 'start' },
      { x: ex - 6, y: ey + 30, anchor: 'end' },
    ];
    const placed = placeLabel(
      [...near, near[0]],
      'reduced-motion',
      [...responseObstacles, ...densify(reducedPts)],
      taken,
      frame,
      3,
    );
    taken.push(placed.box);
    reducedLabel = { x: placed.x, y: placed.y, anchor: placed.anchor };
  }

  return (
    <div className="sv-chart" ref={boxRef}>
      <svg
        className="sv-chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        style={{ '--sv-travel': `${travel.toFixed(2)}px` } as CSSProperties}
        role="img"
        aria-label={`Spring response chart showing ${overshoot.toFixed(1)}% overshoot, ${Number.isFinite(settleMs) ? `within 2% at ${formatMs(settleMs)}` : 'never settling within 2%'}, over ${durationMs.toFixed(0)}ms`}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          scrubFromPointer(e);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) scrubFromPointer(e);
        }}
        onPointerUp={(e) => {
          draggingRef.current = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      >
        {[0, 0.5, 1, 1.5].map((y) => (
          <line
            key={y}
            className={y === 1 ? 'sv-chart-eq' : 'sv-chart-grid'}
            x1={padding.left}
            x2={width - padding.right}
            y1={yScale(y)}
            y2={yScale(y)}
          />
        ))}

        {reducedPath && <path className="sv-chart-reduced" d={reducedPath} />}
        <path className="sv-chart-response" d={linePath} data-verdict={verdict} />

        {/* The puck lanes: a rail each, and the equilibrium line carried across them. */}
        <line className="sv-chart-rail" x1={laneA} x2={laneA} y1={padding.top} y2={yScale(0)} />
        {showReducedMotion && <line className="sv-chart-rail" x1={laneB} x2={laneB} y1={padding.top} y2={yScale(0)} />}
        <line className="sv-chart-eq" x1={laneA - 8} x2={width - 2} y1={eqY} y2={eqY} />

        {/* The cursor: the scrubbed or playing time, and the response there. */}
        {cursorX !== null && (
          <g className="sv-chart-cursor">
            <line x1={cursorX} x2={cursorX} y1={padding.top} y2={height - padding.bottom} />
            <circle cx={cursorX} cy={yScale(pA)} r={3.5} />
          </g>
        )}

        <circle ref={puckARef} className="sv-chart-puck" cx={laneA} cy={eqY} r={5} style={puckAt(pA)} />
        {showReducedMotion && (
          <circle ref={puckBRef} className="sv-chart-puck sv-chart-puck--reduced" cx={laneB} cy={eqY} r={5} style={puckAt(pB)} />
        )}

        {settlePoint && (
          <circle className="sv-chart-settle" cx={settlePoint[0]} cy={settlePoint[1]} r={2.5} />
        )}

        {[0, 0.5, 1, 1.5].map((y) => (
          <text key={y} className="sv-chart-label" x={padding.left - 8} y={yScale(y) + 4} textAnchor="end">
            {y.toFixed(1)}
          </text>
        ))}

        <text className="sv-chart-label" x={width - padding.right + 6} y={eqY + 4}>
          eq
        </text>

        {[0, durationMs / 2, durationMs].map((t, i) => (
          <text
            key={t}
            className="sv-chart-label"
            x={xScale(t)}
            y={height - padding.bottom + 18}
            textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}
          >
            {t.toFixed(0)}ms
          </text>
        ))}

        {reducedLabel && (
          <text className="sv-chart-label sv-chart-label--reduced" x={reducedLabel.x} y={reducedLabel.y} textAnchor={reducedLabel.anchor}>
            reduced-motion
          </text>
        )}

        {overshootLabel && (
          <text
            className="sv-chart-label sv-chart-label--overshoot"
            x={overshootLabel.x}
            y={overshootLabel.y}
            textAnchor={overshootLabel.anchor}
            data-verdict={verdict}
          >
            {overshootLabel.text}
          </text>
        )}
      </svg>
    </div>
  );
}
