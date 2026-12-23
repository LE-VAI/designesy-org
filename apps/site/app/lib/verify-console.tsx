import type { CSSProperties } from 'react';
import { CHECKS, CATEGORY_WEIGHTS } from './check-definitions';
import { logLabel } from './check-labels';
import { VerifyConsoleReplay } from './verify-console-replay';

/**
 * VerifyConsole — the homepage's one instrument: the engine verifying this
 * site, drawn natively from the check registry.
 *
 * WHAT IT SHOWS, AND WHY IT IS TRUE
 * Every cell is one check from CHECKS, grouped into one row per category, so
 * the rows are the contract's real anatomy (cadence's twelve checks make the
 * longest row). The statuses are the self-score's: the seed's self row records
 * pass/warn/fail counts for designesy.org, and when those counts reconcile with
 * the registry each automated cell resolves to its real status and each manual
 * one to "by a person". If they ever stop reconciling, the cells resolve to a
 * neutral "ran" state instead of inventing which check did what, and the
 * verdict still quotes the seed.
 *
 * HOW IT MOVES: ONE CRISP 3.6 S RUN, THEN LOCKED ON THE VERDICT
 * A single schedule places all 45 checks across a 3.6 s one-shot run (~54 ms
 * per check, inside the contract's 30 to 80 ms stagger budget). Each cell
 * enters from scale(0.94) on --ease-out with zero overshoot; the verdict and
 * the headline proof underline land together on one beat and stay permanently
 * lit (zero dissolve, zero withdrawal). Only transform and opacity animate, so
 * the browser runs all of it on the compositor. Pressing "Play the run again"
 * in the caption restarts the console and the headline underline on one frame.
 *
 * AT REST (REDUCED MOTION AND PAUSE)
 * Every element's static style is its landed state: cells lit, verdict shown,
 * the log at its last lines, the counters at their totals, underline filled.
 * Reduced motion and Pause jump immediately to the final frame (negative delay
 * past the 3.6 s duration) so nothing is hidden and no glow persists.
 */

type Status = 'pass' | 'warn' | 'fail' | 'manual' | 'ran';

const LOOP_S = 3.6; // one-shot cascade duration: 45 checks (~54 ms each) + verdict settle
const PH = {
  runStart: 0.04,
  runEnd: 0.72,
  verdictIn: 0.78,
};
const RESOLVE_AT = 0.45; // each cell finishes its scale(0.94) -> none settle inside its step
const GLOW_IN_S = 0.15; // brief landing pulse on the verdict beat
const GLOW_HOLD_S = 0.25;
const GLOW_OUT_S = 0.35; // settles permanently to opacity 0 before 3.6 s ends
const LOG_ROWS = 5;
const LOG_LH = 1.45; // rem, one log line
const DIGIT_LH = 1.25; // em, one counter digit line

const EASE_OUT = 'cubic-bezier(.23,1,.32,1)';
const EASE_IN_OUT = 'cubic-bezier(.77,0,.175,1)';

/** Run timing, shared with the headline proof underline so both land on one beat. */
export const VC_TIMING = {
  '--vc-loop': `${LOOP_S}s`,
  '--vc-delay': '0s',
} as CSSProperties;

const pc = (x: number) => `${(Math.min(1, Math.max(0, x)) * 100).toFixed(3)}%`;

type Cell = { id: string; item: string; category: string; status: Status; k: number };
type Row = { category: string; cells: Cell[]; kLast: number };

type CategoryCounts = { pass: number; warn: number; fail: number; score?: number | null };

function layout(
  pass: number,
  warn: number,
  fail: number,
  categoryScores?: Record<string, CategoryCounts>
) {
  const auto = CHECKS.filter((c) => c.type === 'auto').length;
  const countsMatch =
    pass >= 0 && warn >= 0 && fail >= 0 && pass + warn + fail === auto;

  const cats: string[] = [];
  for (const c of CHECKS) if (!cats.includes(c.category)) cats.push(c.category);
  const grouped = cats
    .map((category) => ({ category, checks: CHECKS.filter((c) => c.category === category) }))
    .sort(
      (a, b) =>
        b.checks.length - a.checks.length ||
        (CATEGORY_WEIGHTS[b.category] ?? 0) - (CATEGORY_WEIGHTS[a.category] ?? 0)
    );

  // Reconcile per-category when warnings or failures exist, without inventing
  // which category warned. A category present in categoryScores must match its
  // automated check count; categories omitted from the batch ring only resolve
  // when all remaining warnings and failures are already accounted for.
  let reconciled = countsMatch && warn === 0 && fail === 0;
  const categoryBudgets = new Map<string, { pass: number; warn: number; fail: number }>();

  if (countsMatch && !reconciled && categoryScores) {
    let coveredAuto = 0;
    let coveredPass = 0;
    let coveredWarn = 0;
    let coveredFail = 0;
    let valid = true;

    for (const { category, checks } of grouped) {
      const catAuto = checks.filter((c) => c.type === 'auto').length;
      if (catAuto === 0) continue;
      const rec = categoryScores[category];
      if (!rec) continue;
      if (
        rec.pass < 0 ||
        rec.warn < 0 ||
        rec.fail < 0 ||
        rec.pass + rec.warn + rec.fail !== catAuto
      ) {
        valid = false;
        break;
      }
      categoryBudgets.set(category, { pass: rec.pass, warn: rec.warn, fail: rec.fail });
      coveredAuto += catAuto;
      coveredPass += rec.pass;
      coveredWarn += rec.warn;
      coveredFail += rec.fail;
    }

    const remAuto = auto - coveredAuto;
    const remPass = pass - coveredPass;
    const remWarn = warn - coveredWarn;
    const remFail = fail - coveredFail;
    if (
      valid &&
      remPass >= 0 &&
      remWarn === 0 &&
      remFail === 0 &&
      remPass === remAuto
    ) {
      reconciled = true;
    }
  }

  let k = 0;
  const rows: Row[] = grouped.map(({ category, checks }) => {
    const budget = categoryBudgets.get(category);
    let autoIdx = 0;
    const cells = checks.map((c) => {
      let status: Status;
      if (c.type === 'manual') {
        status = 'manual';
      } else if (!reconciled) {
        status = 'ran';
      } else if (budget) {
        if (autoIdx < budget.pass) status = 'pass';
        else if (autoIdx < budget.pass + budget.warn) status = 'warn';
        else status = 'fail';
        autoIdx++;
      } else {
        status = 'pass';
      }
      return {
        id: c.id,
        item: c.item,
        category,
        status,
        k: k++,
      };
    });
    return { category, cells, kLast: cells[cells.length - 1].k };
  });
  return { rows, cells: rows.flatMap((r) => r.cells), reconciled };
}

type Tally = Record<'np' | 'nw' | 'nf' | 'nm' | 'nr', number>;
const TALLY_KEY: Record<Status, keyof Tally> = { pass: 'np', warn: 'nw', fail: 'nf', manual: 'nm', ran: 'nr' };

/** Everything that moves, as generated CSS. */
function choreography(rows: Row[], cells: Cell[]) {
  const n = cells.length;
  const step = (PH.runEnd - PH.runStart) / n; // one check, as a fraction of the loop
  const at = (x: number) => PH.runStart + x * step;
  const css: string[] = [];

  // Cells: each snaps in cleanly from scale(0.94) on --ease-out with zero
  // overshoot, then locks permanently lit (zero dissolve or fade-out).
  for (const c of cells) {
    const a = at(c.k);
    const b = at(c.k + RESOLVE_AT + 0.9);
    css.push(
      `@keyframes vcf${c.k}{0%,${pc(a)}{opacity:0;transform:scale(.94);animation-timing-function:${EASE_OUT}}` +
        `${pc(b)},100%{opacity:1;transform:none}}`
    );
  }

  // The log: one list, one animation. It starts with LOG_ROWS blank lines in
  // the window and moves up one line per resolved check, locking on the
  // verdict line at 100%.
  const logY = (lines: number) => `translateY(-${(lines * LOG_LH).toFixed(3)}rem)`;
  const scroll: string[] = [`0%{transform:${logY(0)}}`];
  for (const c of cells) {
    const b = at(c.k + RESOLVE_AT);
    scroll.push(`${pc(b)}{transform:${logY(c.k)};animation-timing-function:${EASE_OUT}}`);
    scroll.push(`${pc(b + step * 0.6)}{transform:${logY(c.k + 1)}}`);
  }
  scroll.push(`${pc(PH.runEnd)}{transform:${logY(n)};animation-timing-function:${EASE_OUT}}`);
  scroll.push(`${pc(PH.verdictIn)},100%{transform:${logY(n + 1)}}`);
  css.push(`@keyframes vc-log{${scroll.join('')}}`);

  // Counters: digit strips moved in steps. Values change on the frame their
  // cell starts (check n of N) or resolves (the tally), locking at totals.
  const strip = (name: string, events: [number, number][]) => {
    const y = (v: number) => `translateY(-${(v * DIGIT_LH).toFixed(3)}em)`;
    const stops = [`0%{transform:${y(0)}}`, ...events.map(([x, v]) => `${pc(x)}{transform:${y(v)}}`)];
    stops.push(`100%{transform:${y(events.length ? events[events.length - 1][1] : 0)}}`);
    css.push(`@keyframes ${name}{${stops.join('')}}`);
  };
  strip('vcn-c', cells.map((c) => [at(c.k), c.k + 1]));
  const tally: Tally = { np: 0, nw: 0, nf: 0, nm: 0, nr: 0 };
  const tallyEvents: Record<keyof Tally, [number, number][]> = { np: [], nw: [], nf: [], nm: [], nr: [] };
  for (const c of cells) {
    const key = TALLY_KEY[c.status];
    tally[key] += 1;
    tallyEvents[key].push([at(c.k + RESOLVE_AT), tally[key]]);
  }
  (Object.keys(tallyEvents) as (keyof Tally)[]).forEach((key) => strip(`vcn-${key}`, tallyEvents[key]));

  // Rows: each count rolls up to a check mark when its row finishes and locks.
  rows.forEach((r, i) => {
    const done = at(r.kLast + RESOLVE_AT) + step * 0.3;
    css.push(
      `@keyframes vcr${i}{0%,${pc(done)}{transform:none;animation-timing-function:${EASE_OUT}}` +
        `${pc(done + step * 1.5)},100%{transform:translateY(-${DIGIT_LH}em)}}`
    );
  });

  // Panels: running while checks sweep, verdict locks permanently at verdictIn.
  css.push(
    `@keyframes vc-run{0%,${pc(PH.runEnd)}{opacity:1}${pc(PH.verdictIn)},100%{opacity:0}}`,
    `@keyframes vc-verdict{0%,${pc(PH.runEnd)}{opacity:0;transform:translateY(.4rem);animation-timing-function:${EASE_OUT}}` +
      `${pc(PH.verdictIn)},100%{opacity:1;transform:none}}`,
    `@keyframes vc-meter{0%,${pc(PH.runStart)}{transform:scaleX(0)}${pc(PH.runEnd)},100%{transform:scaleX(1)}}`
  );

  // The hero's "provable" underline: draws in on the verdict beat and locks.
  css.push(
    `@keyframes vc-underline{0%,${pc(PH.runEnd)}{transform:translateX(-101%);animation-timing-function:${EASE_OUT}}` +
      `${pc(PH.verdictIn + 0.03)},100%{transform:none}}`
  );

  // The verdict light under the window (.vc-glow): brief arrival pulse on the
  // verdict beat, decaying permanently to opacity 0 so the locked state holds
  // zero ambient glow.
  const glowStart = Math.max(0, PH.verdictIn - GLOW_IN_S / LOOP_S);
  const glowHold = Math.min(0.95, PH.verdictIn + GLOW_HOLD_S / LOOP_S);
  const glowEnd = Math.min(1, glowHold + GLOW_OUT_S / LOOP_S);
  css.push(
    `@keyframes vc-glow{0%,${pc(glowStart)}{opacity:0;animation-timing-function:${EASE_OUT}}` +
      `${pc(PH.verdictIn)},${pc(glowHold)}{opacity:1;animation-timing-function:${EASE_IN_OUT}}` +
      `${pc(glowEnd)},100%{opacity:0}}`
  );

  return { css: css.join('\n'), tally, logEnd: logY(n + 1) };
}

/** How each tally reads aloud: the visible word, with what its number counts.
 *  Each phrase ends with the visible label, so the two read as one fact
 *  (scripts/check-console-tally-name.js holds them together). */
const TALLY_SPOKEN: Record<keyof Tally, string> = {
  np: 'automated checks pass',
  nm: 'checks are run by a person',
  nw: 'warn',
  nf: 'fail',
  nr: 'automated checks ran',
};

const listOf = (items: string[]) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

const STATUS_LABEL: Record<Status, string> = {
  pass: 'Pass',
  warn: 'Warn',
  fail: 'Fail',
  manual: 'Person',
  ran: 'Ran',
};

/** A number that rolls: a strip of every value it takes, one line showing. */
function Digits({ name, max, value }: { name: string; max: number; value: number }) {
  return (
    <span className="vc-num" data-value={value}>
      <span
        className="vc-num-strip"
        style={{ '--vc-na': `vcn-${name}`, transform: `translateY(-${(value * DIGIT_LH).toFixed(3)}em)` } as CSSProperties}
      >
        {Array.from({ length: max + 1 }, (_, i) => (
          <span key={i}>{i}</span>
        ))}
      </span>
    </span>
  );
}

export function VerifyConsole({
  host,
  score,
  grade,
  measured,
  contract,
  pass,
  warn,
  fail,
  categoryScores,
}: {
  host: string;
  score: number;
  grade: string;
  measured: string;
  contract: string;
  pass: number;
  warn: number;
  fail: number;
  categoryScores?: Record<string, CategoryCounts>;
}) {
  const { rows, cells, reconciled } = layout(pass, warn, fail, categoryScores);
  const n = cells.length;
  const { css, tally, logEnd } = choreography(rows, cells);
  const scoreText = Number.isInteger(score) ? String(score) : score.toFixed(1);
  const cols = Math.max(...rows.map((r) => r.cells.length));
  const windowVars = {
    ...VC_TIMING,
    '--vc-cols': cols,
    '--vc-log-rows': LOG_ROWS,
    '--vc-lh': `${LOG_LH}rem`,
    '--vc-dlh': `${DIGIT_LH}em`,
  } as CSSProperties;

  const tallies: { key: keyof Tally; label: string; cls: string }[] = reconciled
    ? [
        { key: 'np', label: 'pass', cls: 'is-pass' },
        { key: 'nm', label: 'by a person', cls: 'is-manual' },
        { key: 'nw', label: 'warn', cls: 'is-warn' },
        { key: 'nf', label: 'fail', cls: 'is-fail' },
      ]
    : [{ key: 'nr', label: 'ran', cls: 'is-ran' }];

  // The accessible name is read from the tally the window shows, never from
  // the seed counts beside it. When the counts do not reconcile the window
  // says "41 ran" (it will not invent which check warned), and the name used
  // to say "40 pass, 1 warn, 0 fail": two numbers for one fact, depending on
  // whether you could see the screen. The visible tally is the canonical one.
  const spokenTally = listOf(tallies.map((t) => `${tally[t.key]} ${TALLY_SPOKEN[t.key]}`));
  const summary = `${host} verified against contract ${contract}: ${spokenTally}. Score ${scoreText}%, grade ${grade}, measured ${measured}.`;

  return (
    <figure className="vc" data-reconciled={reconciled ? 'yes' : 'no'}>
      <style>{css}</style>
      <div className="vc-window" style={windowVars} role="img" aria-label={summary}>
        <span className="vc-glow" aria-hidden="true" />
        <div className="vc-bar" aria-hidden="true">
          <span className="vc-bar-app">
            <span className="vc-bar-mark">
              <i />
            </span>
            Verify
          </span>
          <span className="vc-bar-url">
            <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.6">
              <rect x="3.5" y="7" width="9" height="6.5" rx="1.6" />
              <path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" />
            </svg>
            {host}
          </span>
          <span className="vc-bar-contract">Measured {contract}</span>
        </div>

        <div className="vc-body" aria-hidden="true">
          <div className="vc-grid">
            <div className="vc-grid-head">
              <span>Category</span>
              <span>{n} checks</span>
            </div>
            <ol className="vc-rows">
              {rows.map((row, i) => (
                <li className="vc-row" key={row.category}>
                  <span className="vc-row-label">{row.category}</span>
                  <span className="vc-row-cells">
                    {row.cells.map((c) => (
                      <span
                        key={c.id}
                        className={`vc-cell is-${c.status}`}
                        style={{ '--vc-fa': `vcf${c.k}` } as CSSProperties}
                      />
                    ))}
                  </span>
                  <span className="vc-row-count">
                    <span className="vc-row-strip" style={{ '--vc-ra': `vcr${i}` } as CSSProperties}>
                      <span className="vc-row-n">{row.cells.length}</span>
                      <svg
                        className="vc-row-done"
                        viewBox="0 0 12 12"
                        width="10"
                        height="10"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M2.5 6.3l2.3 2.3 4.7-5" />
                      </svg>
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="vc-side">
            <div className="vc-state">
              <div className="vc-running">
                <span className="vc-label">Running</span>
                <span className="vc-progress">
                  Check <Digits name="c" max={n} value={n} /> of {n}
                </span>
                <span className="vc-meter">
                  <i />
                </span>
              </div>
              <div className="vc-verdict">
                <span className="vc-label">Verdict</span>
                <span className="vc-verdict-row">
                  <span className="vc-grade">{grade}</span>
                  <span className="vc-score">
                    {scoreText}
                    <small>%</small>
                  </span>
                </span>
              </div>
            </div>

            <ul className="vc-tally">
              {tallies.map((t) => (
                <li key={t.key} data-tally={t.label}>
                  <i className={t.cls} />
                  <Digits name={t.key} max={Math.max(1, tally[t.key])} value={tally[t.key]} /> {t.label}
                </li>
              ))}
            </ul>

            <div className="vc-log">
              <ol className="vc-log-list" style={{ transform: logEnd }}>
                {Array.from({ length: LOG_ROWS }, (_, i) => (
                  <li className="vc-log-line is-blank" key={`blank-${i}`} />
                ))}
                {cells.map((c) => (
                  <li className={`vc-log-line is-${c.status}`} key={c.id}>
                    <span className="vc-log-id">{c.id}</span>
                    <span className="vc-log-item">{logLabel(c)}</span>
                    <span className="vc-log-status">{STATUS_LABEL[c.status]}</span>
                  </li>
                ))}
                <li className="vc-log-line is-verdict">
                  <span className="vc-log-id">end</span>
                  <span className="vc-log-item">
                    Grade {grade}, {scoreText}%
                  </span>
                  <span className="vc-log-status">Done</span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="vc-caption">
        <span>
          This site, scored by its own engine against contract {contract}: {scoreText}%, grade {grade}
          {reconciled && warn > 0 && fail === 0
            ? ` (${pass} pass, ${warn} warn; craft lift caps the total at 100%)`
            : ''}
          .
        </span>
        <span className="vc-caption-actions">
          <span className="vc-caption-meta">Measured {measured}</span>
          <VerifyConsoleReplay />
        </span>
      </figcaption>
    </figure>
  );
}
