'use client';

// The instrument: an engine's registry drawn as cells, lit by a run.
//
// At rest it shows every check the engine holds (the page states what it does
// before anyone types). While a request is out, a cursor steps through the
// checks in registry order. When the answer lands, each check resolves in the
// same order, once, and the side column carries the verdict on the grade scale.
// Pointer or keyboard focus on a check shows that check's contract criterion
// and result in the side column; activating it opens the matching finding.

import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { bringIntoView, userJustActed } from './bring-into-view';
import type { Outcomes, Phase, RegistryCheck, RegistryView, Status, VerdictData } from './types';
import { display } from './types';
import { registerStyle } from './lattice';
import { fmtScore, statusCountWords } from '../../score/verdict';
import { useIgnition } from './ignition';

export type Face = 'tiles' | 'paths' | 'files' | 'engines' | 'diff';

export type EngineBlock = {
  key: string;
  name: string;
  count: number;
  ids: string[];
  score?: number | null;
  /** The question the engine asks, read under its register in the face. */
  asks?: ReactNode;
};

type Props = {
  name: string;
  registry: RegistryView;
  face: Face;
  phase: Phase;
  target?: string;
  outcomes?: Outcomes;
  verdict?: VerdictData | null;
  error?: ReactNode;
  /** Why the run stopped, in words. The live line reads it after "stopped
      without a result", so the reason is announced with the stop; the error
      slot above is drawn, not announced. */
  errorText?: string;
  /** One line under the legend: how a result is scored. */
  scoring: string;
  /** Side column copy before any run. */
  restNote: ReactNode;
  /** Side column reference before any run, drawn from the engine's contract. */
  restCard?: ReactNode;
  /** readiness: the origin shown at the root of the map. */
  origin?: string;
  /** guardrails: a size or line count per file, once emitted. */
  fileMeta?: Record<string, string>;
  /** guardrails: where each file goes, as the last line of its cell. */
  fileWhere?: Record<string, string>;
  /** tiles: what a group catches, under its cells (keyed by group id). */
  groupNotes?: Record<string, ReactNode>;
  /** score: the four engines as blocks of cells. */
  engines?: EngineBlock[];
  onOpen?: (id: string) => void;
  /** compare: the two sides' names and each dimension's value on each side. */
  sides?: { a: string; b: string };
  diffValues?: Record<string, { a?: ReactNode; b?: ReactNode }>;
  /** guardrails: the file shown in the viewer; its tile reads as pressed. */
  selected?: string;
  /** id of the element the cells control (the file viewer). */
  controls?: string;
  /** Replaces the default start-here line (report points at an engine). */
  startNode?: ReactNode;
  /** Drawn above the check groups (report's weighting bar). */
  faceTop?: ReactNode;
  /** Replaces the done-state side column (compare leads with the diff). */
  verdictNode?: ReactNode;
  /** Extra content under the verdict (monitor's history strip). */
  sideExtra?: ReactNode;
  /** The target pill before a run: what the engine is waiting for. */
  idleTarget?: string;
  /** The verdict's label, where the number has a name ("Combined score" on
      /score), and a line under it saying what it is made of. */
  verdictLabel?: string;
  verdictNote?: ReactNode;
  /** Draw the verdict row empty at rest, where the grade will land (default
      on). Off for an engine whose result replaces the verdict (compare). */
  restGrade?: boolean;
  /** Replaces the whole resting side (the converter's output frame). */
  restSide?: ReactNode;
  /** The loading ignition (lib/engine/ignition.ts): the mark's dot breathes
      while a run is out and lights when a verdict lands. The score only. */
  ignite?: boolean;
  /** Whether a result landed, for the ignition, where the page passes no
      single verdict (contract mode lands two numbers). Defaults to !!verdict. */
  landed?: boolean;
  /** Rows under the face, inside the checks group (contract mode's "What the
      run reads" and its step list). */
  faceBottom?: ReactNode;
  /** A full-width block after the face and the side (contract mode's first
      finding); the page's sheet places it. */
  wide?: ReactNode;
  /** The state text in the bar, per phase, in place of "{n} checks · ...".
      Running keeps its elapsed seconds after it. */
  stateText?: Partial<Record<Phase, string>>;
  /** The page carries the announcements in its own live region: the
      instrument draws none. */
  quiet?: boolean;
  /** The done-state live line where the engine answers without a graded
      verdict (Drift Radar's no-contract findings). Ignored when a verdict landed. */
  doneAnnouncement?: string;
  /** engines: each register is one Tab stop; the arrow keys move along it,
      Home and End jump to its ends. */
  roving?: boolean;
  /** engines: the face's label and the line under it ("Four engines" by default). */
  enginesLabel?: string;
  enginesHint?: ReactNode;
  /** The side column per phase, in place of the house side for that phase
      (contract mode draws two numbers where an engine draws one). */
  phaseSides?: Partial<Record<Phase, ReactNode>>;
  /** The side column (and the wide block) come before the face in the
      source, so a screen reader, the Tab key and a phone meet the result
      first (contract mode, WIREFRAMES 1.3); the page's sheet places them. */
  sideFirst?: boolean;
  /** The section's accessible name, in place of "{name}: {n} checks"
      (contract mode names a kept previous run). */
  ariaLabel?: string;
};

// The status words every result surface uses (score/verdict.ts STATUS_LABEL),
// lower-cased for the cells' names and the probe line.
export const STATUS_WORD: Record<Status, string> = {
  PASS: 'pass',
  WARN: 'needs work',
  FAIL: 'fail',
  SKIP: 'does not apply',
  MANUAL: 'needs a browser run',
};

const ZONES = [
  { grade: 'F', from: 0, w: 60 },
  { grade: 'D', from: 60, w: 10 },
  { grade: 'C', from: 70, w: 10 },
  { grade: 'B', from: 80, w: 10 },
  { grade: 'A', from: 90, w: 10 },
];

export function Lamp({ status }: { status?: Status }) {
  return <i className="eg-lamp" data-status={status} aria-hidden="true" />;
}

export function GradeScale({ score, grade }: { score?: number; grade?: string }) {
  const here = typeof score === 'number' && grade ? ZONES.find((z) => score >= z.from && score < z.from + z.w + (z.grade === 'A' ? 1 : 0)) : null;
  return (
    <div className="eg-scale">
      <div className="eg-scale-track" aria-hidden="true">
        {ZONES.map((z) => (
          <span
            key={z.grade}
            className={`eg-scale-zone${here === z ? ' is-here' : ''}`}
            data-grade={grade ? grade.toLowerCase() : undefined}
            style={{ '--w': z.w } as CSSProperties}
          />
        ))}
        {typeof score === 'number' && (
          <i className="eg-scale-marker" style={{ '--at': Math.max(0, Math.min(100, score)) } as CSSProperties} />
        )}
      </div>
      <div className="eg-scale-ticks" aria-hidden="true">
        {ZONES.map((z) => (
          <span key={z.grade} style={{ '--w': z.w } as CSSProperties}>
            {z.grade} {z.from > 0 ? z.from : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Live elapsed time while running (ticks every 100 ms) and the exact
    duration of the last run, measured from its start to the moment it ended. */
function useElapsed(phase: Phase): { live: number; took: number | null } {
  const [live, setLive] = useState(0);
  const [took, setTook] = useState<number | null>(null);
  const start = useRef(0);
  useEffect(() => {
    if (phase === 'running') {
      start.current = performance.now();
      setLive(0);
      setTook(null);
      const t = window.setInterval(() => setLive(performance.now() - start.current), 100);
      return () => window.clearInterval(t);
    }
    if ((phase === 'done' || phase === 'error') && start.current) setTook(performance.now() - start.current);
  }, [phase]);
  return { live, took };
}

export function Instrument(props: Props) {
  const { name, registry, face, phase, target, outcomes = {}, verdict, error, scoring, restNote, onOpen } = props;
  const [inspect, setInspect] = useState<string | null>(null);
  const leave = useRef<number | null>(null);
  const { live: elapsed, took } = useElapsed(phase);
  const lampDot = useRef<HTMLElement | null>(null);
  const lampHalo = useRef<HTMLElement | null>(null);
  useIgnition(lampDot, lampHalo, phase, props.landed ?? !!verdict, !!props.ignite);

  const index = useMemo(() => new Map(registry.checks.map((c, i) => [c.id, i])), [registry.checks]);
  const byId = useMemo(() => new Map(registry.checks.map((c) => [c.id, c])), [registry.checks]);

  const enter = (id: string) => {
    if (leave.current) window.clearTimeout(leave.current);
    setInspect(id);
  };
  const exit = () => {
    if (leave.current) window.clearTimeout(leave.current);
    leave.current = window.setTimeout(() => setInspect(null), 140);
  };
  useEffect(() => () => { if (leave.current) window.clearTimeout(leave.current); }, []);

  // Roving focus in a register (props.roving): the cell that holds the Tab
  // stop, per register, and the arrow keys that move it.
  const [rove, setRove] = useState<Record<string, number>>({});
  const roveKey = (ev: KeyboardEvent<HTMLUListElement>) => {
    const cells = [...ev.currentTarget.querySelectorAll<HTMLButtonElement>('.eg-minicell')];
    const at = cells.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    const last = cells.length - 1;
    const to =
      ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? Math.min(last, at + 1)
        : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? Math.max(0, at - 1)
          : ev.key === 'Home' ? 0
            : ev.key === 'End' ? last
              : null;
    if (to === null) return;
    ev.preventDefault();
    const key = ev.currentTarget.dataset.register ?? '';
    setRove((r) => ({ ...r, [key]: to }));
    cells[to].focus();
  };

  // A run the visitor just started plays out where they can see it: on a
  // phone the instrument sits under the bar, below the fold (bring-into-view).
  // An engine that answers at once (the M3 converter) goes idle to done.
  const root = useRef<HTMLElement | null>(null);
  const was = useRef(phase);
  useEffect(() => {
    const before = was.current;
    was.current = phase;
    const started = phase === 'running' || (phase === 'done' && before === 'idle');
    if (started && before !== 'running' && userJustActed()) bringIntoView(root.current);
  }, [phase]);

  // A cell, a diff row and a path row are named by what they show, plus the
  // verdict once the run is done, which the lamp shows only as a colour
  // (WCAG 2.5.3, Label in Name). An aria-label built beside the markup
  // drifted from it: axe-core 4.14 reads "d01" and "Token registry declared"
  // in two spans as "d01Token", the diff's values were never in the label,
  // and a file cell's meta changes once the run is done. The {' '} between
  // spans keep words apart in the name; a grid or flex row draws no
  // whitespace between its items. A {' '} goes only between two elements:
  // beside text, the server render puts it between comment markers and
  // Chrome leaves it out of the name, so text pairs are one string.
  const heard = (id: string) => {
    const o = outcomes[id];
    return phase === 'done' && o ? <span className="sr-only">{`, ${STATUS_WORD[o.status]}`}</span> : null;
  };

  const cellProps = (c: RegistryCheck) => {
    const o = outcomes[c.id];
    return {
      'data-status': phase === 'done' ? o?.status : undefined,
      'data-inspect': inspect === c.id ? 'true' : undefined,
      style: { '--i': index.get(c.id) ?? 0 } as CSSProperties,
      onMouseEnter: () => enter(c.id),
      onFocus: () => enter(c.id),
      onClick: () => onOpen?.(c.id),
      'aria-pressed': props.selected !== undefined && phase === 'done' ? props.selected === c.id : undefined,
      'aria-controls': props.controls,
      type: 'button' as const,
    };
  };

  const groupsWith = registry.groups
    .map((g) => ({ ...g, checks: registry.checks.filter((c) => c.group === g.id) }))
    .filter((g) => g.checks.length);

  let faceNode: ReactNode;
  if (face === 'paths') {
    // One row per location probed; checks that share a location share a row.
    const rows: { path: string; checks: RegistryCheck[] }[] = [];
    for (const c of registry.checks) {
      const p = c.path ?? c.id;
      const row = rows.find((r) => r.path === p);
      if (row) row.checks.push(c);
      else rows.push({ path: p, checks: [c] });
    }
    faceNode = (
      <div className="eg-group" style={{ '--n': 12 } as CSSProperties}>
        <div className="eg-group-head">
          <span className="eg-label">What an agent finds</span>
          <span className="eg-count">{rows.length} locations · {registry.checks.length} checks</span>
        </div>
        {/* The description line every sibling group carries in this slot; the
            tree's root no longer sits 4px under the label as if part of it. */}
        <p className="eg-group-hint">Probed at the site&apos;s origin, whatever page the URL names.</p>
        <ul className="eg-paths">
          <li className="eg-paths-origin" aria-hidden="true">
            <i className="eg-mark"><i /></i>
            <span>{props.origin || 'your origin'}</span>
          </li>
          {rows.map((r) => {
            const first = r.checks[0];
            const statuses = r.checks.map((c) => (phase === 'done' ? outcomes[c.id]?.status : undefined));
            const worst = statuses.includes('FAIL') ? 'FAIL' : statuses.includes('WARN') ? 'WARN' : statuses.every((s) => s === 'PASS') ? 'PASS' : statuses[0];
            return (
              <li key={r.path}>
                <button
                  {...cellProps(first)}
                  className="eg-path-row"
                  data-status={phase === 'done' ? worst : undefined}
                >
                  <span className="eg-path-branch" aria-hidden="true" />
                  <span className="eg-path-main">
                    <span className="eg-path-url">{r.path}</span>{' '}
                    <span className="eg-path-checks">
                      {r.checks.map((c, k) => (
                        <Fragment key={c.id}>
                          {/* One string: a space rendered as its own text
                              node sits between React's server-render markers,
                              and Chrome leaves it out of the name ("r01Token
                              file"). */}
                          {`${k > 0 ? ' · ' : ''}${c.id} ${c.label}`}
                          {heard(c.id)}
                        </Fragment>
                      ))}
                    </span>
                  </span>
                  <span className="eg-path-lamps" aria-hidden="true">
                    {r.checks.map((c, k) => (
                      <i
                        key={c.id}
                        className="eg-lamp"
                        data-status={statuses[k]}
                        style={{ '--i': index.get(c.id) ?? 0 } as CSSProperties}
                      />
                    ))}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  } else if (face === 'diff') {
    const sides = props.sides ?? { a: 'A', b: 'B' };
    faceNode = (
      <div className="eg-group" style={{ '--n': 12 } as CSSProperties}>
        <div className="eg-diff" role="presentation">
          <div className="eg-diff-head" aria-hidden="true">
            <span className="eg-diff-a"><b>A</b> {sides.a}</span>
            <span className="eg-diff-mid">
              <span className="eg-diff-count">{registry.checks.length} dimensions</span>
            </span>
            <span className="eg-diff-b"><b>B</b> {sides.b}</span>
          </div>
          <ul className="eg-diff-rows">
            {registry.checks.map((c) => {
              const v = phase === 'done' ? props.diffValues?.[c.id] : undefined;
              return (
                <li key={c.id}>
                  <button {...cellProps(c)} className="eg-diff-row">
                    <span className="eg-diff-a">{v?.a}</span>{' '}
                    <span className="eg-diff-mid">
                      <Lamp />
                      <span className="eg-cell-id">{c.id}</span>{' '}
                      <span className="eg-diff-label">{c.label}</span>
                    </span>{' '}
                    <span className="eg-diff-b">{v?.b}</span>
                    {heard(c.id)}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    );
  } else if (face === 'engines') {
    // The lattice follows the contract score's check count (the score
    // register is ENGINE_CHECK_COUNT cells), so its rows close at any count.
    const blocks = props.engines ?? [];
    const contractCount = blocks.find((e) => e.key === 'score')?.count ?? Math.max(1, ...blocks.map((e) => e.count));
    faceNode = (
      <div className="eg-group" style={{ '--n': 12 } as CSSProperties}>
        <div className="eg-group-head">
          <span className="eg-label">{props.enginesLabel ?? 'Four engines'}</span>
          <span className="eg-count">{registry.checks.length} checks</span>
        </div>
        {props.enginesHint && <p className="eg-group-hint">{props.enginesHint}</p>}
        <div className="eg-engines">
          {(props.engines ?? []).map((e) => (
            <div className="eg-engine" key={e.key}>
              <span className="eg-engine-name">
                {e.name}
                <small>{e.count} checks</small>
              </span>
              <ul
                className="eg-minicells"
                aria-label={`${e.name}, ${e.count} checks`}
                style={registerStyle(e.count, contractCount) as CSSProperties}
                onKeyDown={props.roving ? roveKey : undefined}
                data-register={props.roving ? e.key : undefined}
              >
                {e.ids.map((id, k) => {
                  const o = outcomes[id];
                  const c = byId.get(id);
                  return (
                    <li key={id}>
                      <button
                        className="eg-minicell"
                        type="button"
                        data-status={phase === 'done' ? o?.status : undefined}
                        style={{ '--i': index.get(id) ?? 0 } as CSSProperties}
                        onMouseEnter={() => enter(id)}
                        onFocus={() => enter(id)}
                        onClick={() => onOpen?.(id)}
                        tabIndex={props.roving ? ((rove[e.key] ?? 0) === k ? 0 : -1) : undefined}
                        data-k={props.roving ? k : undefined}
                        aria-label={`${id} ${c?.label ?? ''}${phase === 'done' && o ? `, ${STATUS_WORD[o.status]}` : ''}`}
                      />
                    </li>
                  );
                })}
              </ul>
              <span className="eg-engine-score">{phase === 'done' && typeof e.score === 'number' ? fmtScore(e.score) : ''}</span>
              {e.asks && <p className="eg-engine-ask">{e.asks}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  } else {
    faceNode = (
      <>
        {props.faceTop}
        {groupsWith.map((g) => (
      <div className="eg-group" key={g.id} style={{ '--n': g.checks.length } as CSSProperties}>
        <div className="eg-group-head">
          <span className="eg-label">{g.label}</span>
          <span className="eg-count">{g.checks.length}</span>
        </div>
        {g.hint && <p className="eg-group-hint">{g.hint}</p>}
        <ul className={face === 'files' ? 'eg-files' : 'eg-cells'}>
          {g.checks.map((c) => (
            <li key={c.id}>
              <button {...cellProps(c)} className={`eg-cell${face === 'files' ? ' eg-file' : ''}`}>
                <span className="eg-cell-top">
                  <span className="eg-cell-id">{c.id}</span>
                  <Lamp />
                </span>{' '}
                {face === 'files' ? (
                  <>
                    <span className="eg-cell-label">{c.file}</span>{' '}
                    <span className="eg-file-meta">
                      {phase === 'done' && props.fileMeta?.[c.id] ? props.fileMeta[c.id] : c.label}
                    </span>
                    {props.fileWhere?.[c.id] && (
                      <>
                        {' '}
                        <span className="eg-file-where">{props.fileWhere[c.id]}</span>
                      </>
                    )}
                  </>
                ) : (
                  <span className="eg-cell-label">{c.label}</span>
                )}
                {heard(c.id)}
              </button>
            </li>
          ))}
        </ul>
        {props.groupNotes?.[g.id] && <p className="eg-group-note">{props.groupNotes[g.id]}</p>}
      </div>
        ))}
      </>
    );
  }

  // Where to begin: the first failing check in registry order, else the first
  // warning. The engine's own detail says why.
  const start =
    phase === 'done'
      ? registry.checks.find((c) => outcomes[c.id]?.status === 'FAIL') ??
        registry.checks.find((c) => outcomes[c.id]?.status === 'WARN')
      : undefined;

  const probe = inspect ? byId.get(inspect) : null;
  const probeOutcome = probe && phase === 'done' ? outcomes[probe.id] : undefined;
  const seconds = (n: number) => (n < 100 ? 'under 0.1 s' : `${(n / 1000).toFixed(1)} s`);

  const stateLabel =
    phase === 'running' ? 'checking' : phase === 'done' ? (took === null ? 'done' : `done in ${seconds(took)}`) : phase === 'error' ? 'stopped' : 'ready';

  // The verdict light's hue: the verdict's grade once it lands, in the grade
  // palette; the fail hue when the run stops without one.
  // No verdict and no stop, no light.
  const lightGrade = phase === 'done' && verdict ? verdict.grade.toLowerCase() : undefined;
  const lightBand = phase === 'error' ? 'fail' : undefined;

  // The probe (a check under the pointer or keyboard focus) is drawn OVER the
  // resting side, not instead of it; see the eg-side render below.
  const probeNode: ReactNode = probe ? (
      <div className="eg-probe">
        <span className="eg-probe-id">
          <Lamp status={probeOutcome?.status} />
          {probe.id}
          {probeOutcome ? ` · ${STATUS_WORD[probeOutcome.status]}` : ''}
        </span>
        <p className="eg-probe-title">{probe.label}</p>
        <dl>
          <dt>Checks</dt>
          <dd>{probe.item}</dd>
          <dt>Passes when</dt>
          <dd>{probe.pass}</dd>
          {probeOutcome?.detail && (
            <>
              <dt>Result</dt>
              <dd>{display(probeOutcome.detail)}</dd>
            </>
          )}
        </dl>
      </div>
  ) : null;

  let side: ReactNode;
  if (props.phaseSides?.[phase] !== undefined) {
    side = props.phaseSides[phase];
  } else if (phase === 'running') {
    side = (
      <>
        <span className="eg-label">Checking</span>
        <div className="eg-running">
          <p className="eg-running-line">
            Running {registry.checks.length} checks on {target}
          </p>
          <span className="eg-elapsed">{seconds(elapsed)}</span>
        </div>
        <GradeScale />
      </>
    );
  } else if (phase === 'done' && props.verdictNode) {
    side = props.verdictNode;
  } else if (phase === 'done' && verdict) {
    side = (
      <>
        <span className="eg-label">{props.verdictLabel || 'Verdict'}</span>
        <div className="eg-verdict-row" data-grade={verdict.grade.toLowerCase()}>
          <span className="eg-grade">{verdict.grade}</span>
          <span className="eg-score">
            {fmtScore(verdict.score)}
            <small>/100</small>
          </span>
        </div>
        {props.verdictNote && <p className="eg-verdict-note">{props.verdictNote}</p>}
        <GradeScale score={verdict.score} grade={verdict.grade} />
        <ul className="eg-tally">
          <li><Lamp status="PASS" /><b>{verdict.pass}</b> {statusCountWords('PASS', verdict.pass)}</li>
          <li><Lamp status="WARN" /><b>{verdict.warn}</b> {statusCountWords('WARN', verdict.warn)}</li>
          <li><Lamp status="FAIL" /><b>{verdict.fail}</b> {statusCountWords('FAIL', verdict.fail)}</li>
          {!!verdict.skip && <li><Lamp status="SKIP" /><b>{verdict.skip}</b> {statusCountWords('SKIP', verdict.skip)}</li>}
          {!!verdict.manual && <li><Lamp status="MANUAL" /><b>{verdict.manual}</b> {statusCountWords('MANUAL', verdict.manual)}</li>}
        </ul>
        {props.startNode ? (
          props.startNode
        ) : start ? (
          <button type="button" className="eg-start" onClick={() => onOpen?.(start.id)}>
            <span className="eg-label">Start here</span>
            <span className="eg-start-title">
              <Lamp status={outcomes[start.id].status} />
              {start.id} · {start.label}
            </span>
            {outcomes[start.id].detail && <span className="eg-start-detail">{display(outcomes[start.id].detail)}</span>}
          </button>
        ) : (
          <p className="eg-side-note">Every check passed.</p>
        )}
        {props.sideExtra}
      </>
    );
  } else if (phase === 'error') {
    side = (
      <>
        <span className="eg-label">No result</span>
        <div className="eg-error">{error}</div>
      </>
    );
  } else if (props.restSide) {
    side = props.restSide;
  } else if (props.restGrade === false) {
    side = (
      <>
        <span className="eg-label">Verdict</span>
        <p className="eg-side-note">{restNote}</p>
        <GradeScale />
        {props.restCard}
        {props.sideExtra}
      </>
    );
  } else {
    // The verdict row waits, empty, where the grade will land, so the scale
    // under it holds its line through rest, running and done, and the slot
    // reads as a readout before it has a reading.
    side = (
      <>
        <span className="eg-label">Verdict</span>
        <div className="eg-verdict-row is-rest" aria-hidden="true">
          <span className="eg-grade" />
          <span className="eg-score">
            <small>/100</small>
          </span>
        </div>
        <GradeScale />
        <p className="eg-side-note">{restNote}</p>
        {props.restCard}
        {props.sideExtra}
      </>
    );
  }

  const announce =
    phase === 'done' && verdict
      ? `${name}: ${props.verdictLabel ? `${props.verdictLabel.toLowerCase()} ` : ''}grade ${verdict.grade}, ${fmtScore(verdict.score)} out of 100. ${verdict.pass} ${statusCountWords('PASS', verdict.pass)}, ${verdict.warn} ${statusCountWords('WARN', verdict.warn)}, ${verdict.fail} ${statusCountWords('FAIL', verdict.fail)}.`
      : phase === 'done' && props.doneAnnouncement
        ? `${name}: ${props.doneAnnouncement}`
      : phase === 'error'
        ? `${name} stopped without a result.${props.errorText ? ` ${props.errorText}` : ''}`
        : '';

  const facesNode = (
    <div
      className="eg-faces"
      role="group"
      aria-label={`${name} checks`}
      onMouseLeave={exit}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) exit();
      }}
    >
      {faceNode}
      {props.faceBottom}
    </div>
  );
  /* Both states share one grid cell, so the panel's height is the larger
     of the two and never jumps. Swapping one for the other resized it on
     every focus: stacked on a phone (/score at 390px) the resting side is
     531px and a probe ~200px, so tabbing into the cells pulled the page up
     ~300px and tabbing out pushed it back down 297px, carrying the focused
     history button off the bottom of the screen (CLS 0.193, WCAG 2.4.11;
     measured on production 2026-10-03). The resting side is hidden while a
     probe shows, as it was absent before. */
  const sideNode = (
    <div className="eg-side" data-probing={probeNode ? '' : undefined}>
      <div className="eg-side-rest">{side}</div>
      {probeNode}
    </div>
  );

  return (
    <section
      ref={root}
      className="eg-inst"
      data-phase={phase}
      aria-label={props.ariaLabel ?? `${name}: ${registry.checks.length} checks`}
      style={{ '--n-all': registry.checks.length } as CSSProperties}
    >
      {/* State light: pre-rendered layers under the panel whose opacity
          moves (engine.css). Signal while a run is out; the verdict's hue
          once, when the answer lands. */}
      <i className="eg-inst-glow" aria-hidden="true" />
      <i className="eg-inst-verdict" aria-hidden="true" data-grade={lightGrade} data-band={lightBand} />
      <div className="eg-inst-bar">
        <span className="eg-inst-app">
          {props.ignite ? (
            <i className="eg-mark" aria-hidden="true" data-ignite="" data-phase={phase}>
              <i className="ig-halo" ref={lampHalo} />
              <i className="ig-dot" ref={lampDot} />
            </i>
          ) : (
            <i className="eg-mark" aria-hidden="true"><i /></i>
          )}
          {name}
        </span>
        <span className="eg-inst-target">
          {/* Keyed by the host, so a new target remounts and rises into the
              pill (cause, the slab's submit; effect, the instrument). */}
          <span key={target || ''} data-host={target ? '' : undefined}>
            {target || props.idleTarget || 'waiting for a URL'}
          </span>
        </span>
        <span className="eg-inst-state">
          <i className="eg-dot" aria-hidden="true" />
          {/* While a run is out, the time it has taken, counted from its start:
              the engines answer once, at the end, so there is no per-check
              progress to show. The bar used to roll "reading 3/72" on a CSS
              loop that wrapped back to 1 with nothing received (live audit
              2026-10-11, V11). Keyed by the phase, so each swap fades in. */}
          <span key={phase}>
            {props.stateText?.[phase] ?? `${registry.checks.length} checks · ${stateLabel}`}
            {phase === 'running' ? ` · ${Math.floor(elapsed / 1000)} s` : ''}
          </span>
        </span>
      </div>
      <div className="eg-inst-body" data-side-first={props.sideFirst ? '' : undefined}>
        {props.sideFirst ? (
          <>
            {sideNode}
            {props.wide}
            {facesNode}
          </>
        ) : (
          <>
            {facesNode}
            {sideNode}
            {props.wide}
          </>
        )}
      </div>
      <div className="eg-legend">
        <ul aria-label="Legend">
          <li><Lamp status="PASS" />pass</li>
          <li><Lamp status="WARN" />needs work</li>
          <li><Lamp status="FAIL" />fail</li>
          <li><Lamp status="SKIP" />does not apply</li>
        </ul>
        {/* One item per clause, so the line wraps between clauses and the
            separators are drawn by the sheet (engine.css, eg-legend-meta). */}
        <span className="eg-legend-meta">
          {scoring.split(' · ').map((s, i) => (
            <span key={i}>{s}</span>
          ))}
        </span>
      </div>
      {!props.quiet && <p className="sr-only" aria-live="polite">{announce}</p>}
    </section>
  );
}
