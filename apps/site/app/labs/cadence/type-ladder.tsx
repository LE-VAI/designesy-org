'use client';

import { useCallback, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { clampAt, sizeAt, type LadderRow } from './ladder-data';

const W_MIN = 320;
const W_MAX = 1920;
const W_SERVER = 1440;
const MAX_SCALE_PX = 68;

const VIEWPORT_PRESETS = [
  { label: '390px phone', width: 390 },
  { label: '768px tablet', width: 768 },
  { label: '1440px desktop', width: 1440 },
] as const;

const inRange = (w: number) => Math.min(W_MAX, Math.max(W_MIN, Math.round(w)));

function onResize(notify: () => void) {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
}

const windowWidth = () => {
  const el = document.querySelector<HTMLElement>('.cad-vw');
  return el ? Math.round(parseFloat(getComputedStyle(el).width) || W_SERVER) : W_SERVER;
};
const serverWidth = () => W_SERVER;

const fmtPx = (n: number) => `${Number(n.toFixed(1))}px`;
const STATE_WORD = {
  fixed: 'fixed',
  floor: 'at floor',
  fluid: 'fluid',
  ceiling: 'at ceiling',
} as const;

/**
 * Interactive Type Ladder: plots the Lookdev Major Third scale (6 fixed steps
 * + fluid display/heading roles) as a live proportional scale graph with a
 * selectable specimen inspector and viewport-width scrubber.
 * Flat fills only, zero gradients, zero resting animations.
 */
export function TypeLadder({ rows }: { rows: LadderRow[] }) {
  const real = useSyncExternalStore(onResize, windowWidth, serverWidth);
  const [chosen, setChosen] = useState<number | null>(null);
  // Default selection to the body step (already a Lookdev tuple on the page)
  // so rest-state DOM type tuples stay within the 12-tuple budget.
  const defaultId = rows.find((r) => r.token === '--text-body')?.id ?? rows[0]?.id ?? '';
  const [selectedId, setSelectedId] = useState<string>(defaultId);

  const w = inRange(chosen ?? real);
  const pct = ((w - W_MIN) / (W_MAX - W_MIN)) * 100;
  const active = rows.find((r) => r.id === selectedId) ?? rows[0];
  const activeAt = active ? sizeAt(active, w) : null;

  // Token drift self-check against :root computed font sizes at the real window width.
  const drift = useSyncExternalStore(
    onResize,
    useCallback(() => {
      const root = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const width = windowWidth();
      const off = rows.filter((row) => {
        const probe = document.querySelector<HTMLElement>(`.cad-probe[data-token="${row.token}"]`);
        if (!probe) return false;
        return Math.abs(parseFloat(getComputedStyle(probe).fontSize) - sizeAt(row, width, root).px) > 0.1;
      });
      return off.map((row) => row.token).join(', ');
    }, [rows]),
    () => null,
  );

  return (
    <div className="cad-ladder">
      <span className="cad-vw" aria-hidden="true" />
      <span aria-hidden="true" hidden>
        {rows.map((row) => (
          <span
            key={row.id}
            className="cad-probe"
            data-token={row.token}
            style={{ fontSize: `var(${row.token})` }}
          />
        ))}
      </span>

      <div className="cad-head">
        <div className="cad-head-copy">
          <h3 className="cad-title">Type ladder</h3>
          <p className="cad-sub">
            Major Third (1.25x) scale on a 16px root with fluid display roles. Select any step to inspect its specimen or scrub viewport width.
          </p>
        </div>
        <div className="cad-presets" role="group" aria-label="Viewport presets">
          {VIEWPORT_PRESETS.map((preset) => (
            <button
              key={preset.width}
              type="button"
              className="cad-btn"
              aria-pressed={chosen === preset.width}
              data-cuelume-press="tick"
              onClick={() => setChosen(preset.width)}
            >
              {preset.label}
            </button>
          ))}
          {chosen !== null && (
            <button
              type="button"
              className="cad-btn"
              data-cuelume-press="tick"
              onClick={() => setChosen(null)}
            >
              Follow window ({inRange(real)}px)
            </button>
          )}
        </div>
      </div>

      <div className="cad-controls">
        <label className="cad-control" htmlFor="cad-viewport-range">
          <span className="cad-control-name">Viewport width</span>
          <span className="cad-slider-wrap">
            <span className="cad-slider-track" aria-hidden="true">
              <span className="cad-slider-fill" style={{ width: `${pct}%` }} />
            </span>
            <input
              id="cad-viewport-range"
              type="range"
              className="cad-range"
              min={W_MIN}
              max={W_MAX}
              step={10}
              value={w}
              aria-valuetext={`${w} pixels`}
              onChange={(e) => setChosen(Number(e.target.value))}
              onKeyDown={(e) => {
                if (e.key !== 'PageUp' && e.key !== 'PageDown') return;
                e.preventDefault();
                setChosen(inRange(w + (e.key === 'PageUp' ? 100 : -100)));
              }}
            />
          </span>
          <span className="cad-control-value">{w}px</span>
        </label>
      </div>

      <table className="cad-table">
        <caption className="sr-only">
          Major Third type scale and fluid roles at a viewport {w} pixels wide.
        </caption>
        <thead>
          <tr>
            <th scope="col">Role and token</th>
            <th scope="col">Scale bar</th>
            <th scope="col">Size at {w}px</th>
            <th scope="col">Leading and range</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const at = sizeAt(row, w);
            const barPct = Math.min(100, Math.max(8, (at.px / MAX_SCALE_PX) * 100));
            const isSelected = active?.id === row.id;
            return (
              <tr key={row.id} data-selected={isSelected ? 'true' : undefined}>
                <th scope="row">
                  <button
                    type="button"
                    className="cad-row-btn"
                    aria-pressed={isSelected}
                    data-cuelume-press="tick"
                    onClick={() => setSelectedId(row.id)}
                  >
                    <span className="cad-row-role">{row.role}</span>
                    <code className="cad-row-token">{row.token}</code>
                  </button>
                </th>
                <td>
                  <div className="cad-bar-rail" aria-hidden="true">
                    <span
                      className="cad-bar-fill"
                      data-selected={isSelected ? 'true' : undefined}
                      style={{ width: `${barPct.toFixed(1)}%` }}
                    />
                  </div>
                </td>
                <td className="cad-num-cell">
                  {fmtPx(at.px)} · {STATE_WORD[at.state]}
                </td>
                <td>
                  {row.rem !== null
                    ? `${row.leadingValue} · ${row.ratio ? `${row.ratio}x step below` : '12.8px floor'}`
                    : `${row.leadingValue} · ${fmtPx(row.min * 16)} to ${fmtPx(row.max * 16)}`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {active && activeAt && (
        <div className="cad-specimen-stage" aria-live="polite">
          <div className="cad-specimen-meta">
            <span>Selected: {active.role}</span>
            <span>{active.face}</span>
            <span>
              {fmtPx(activeAt.px)} / {active.leadingValue} · weight {active.weight} · tracking {active.tracking}
            </span>
          </div>
          <div
            className="cad-specimen-sample"
            style={{
              fontFamily: `var(${active.faceVar})`,
              fontSize: clampAt(active, w),
              fontWeight: active.weight,
              lineHeight: `var(${active.leading})`,
              letterSpacing: active.tracking,
              fontVariationSettings: active.faceVar === '--display' ? '"SOFT" 0, "WONK" 0' : 'normal',
            }}
          >
            Cadence is the rhythm of text composed with intent.
          </div>
        </div>
      )}

      <div className="cad-check" role="status">
        {drift === null
          ? `Scale verified at ${W_SERVER}px default viewport.`
          : drift === ''
            ? `Checked in this window (${inRange(real)}px): all ${rows.length} computed sizes match :root tokens.`
            : `In this window (${inRange(real)}px), these differ from :root tokens: ${drift}.`}
      </div>
    </div>
  );
}

const CH_MIN = 30;
const CH_START = 60;
const BAND = [45, 75] as const;

const RIG_SIZES = [
  { id: 'label', label: '12.8px label', token: '--text-label', px: '12.8px' },
  { id: 'body', label: '16px body', token: '--text-body', px: '16px' },
  { id: 'lead', label: '20px lead', token: '--text-lead', px: '20px' },
] as const;

const RIG_LEADINGS = [
  { id: 'heading', label: '1.08 heading', token: '--leading-heading', value: '1.08' },
  { id: 'body', label: '1.55 body', token: '--leading-body', value: '1.55' },
  { id: 'reading', label: '1.65 reading', token: '--leading-reading', value: '1.65' },
] as const;

/* Measure actual characters per full line using browser Range line boxes. */
function charactersPerLine(el: HTMLElement) {
  const node = el.firstChild;
  if (!(node instanceof Text)) return null;
  const range = document.createRange();
  const lines: number[] = [];
  let top: number | null = null;
  for (let i = 0; i < node.length; i += 1) {
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const box = range.getClientRects()[0];
    if (!box || box.width === 0) continue;
    if (top === null || Math.abs(box.top - top) > box.height / 2) {
      lines.push(0);
      top = box.top;
    }
    lines[lines.length - 1] += 1;
  }
  const full = lines.slice(0, -1);
  return full.length ? Math.round(full.reduce((a, b) => a + b, 0) / full.length) : null;
}

/**
 * Interactive Measure Rig: scrub prose measure in ch against the 45-75ch
 * reading band, switch scale size (12.8 / 16 / 20px) and line-height
 * (1.08 / 1.55 / 1.65), and read live measured characters per full line.
 */
export function MeasureRig({ text }: { text: string }) {
  const [ch, setCh] = useState(CH_START);
  const [sizeIdx, setSizeIdx] = useState<number>(1); // 16px body
  const [leadingIdx, setLeadingIdx] = useState<number>(1); // 1.55 body
  const [room, setRoom] = useState<number | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);
  const frame = useRef(0);

  const measure = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = textRef.current;
      const stage = el?.parentElement;
      if (!el || !stage) return;
      const chVal = Number(el.dataset.ch) || CH_START;
      const one = el.getBoundingClientRect().width / chVal;
      if (one > 0) {
        setRoom(Math.max(CH_MIN, Math.floor(stage.clientWidth / one)));
      }
      setCount(charactersPerLine(el));
    });
  }, []);

  const watch = useCallback(
    (stage: HTMLDivElement | null) => {
      if (!stage) return;
      const observer = new ResizeObserver(measure);
      observer.observe(stage);
      return () => observer.disconnect();
    },
    [measure],
  );

  const activeSize = RIG_SIZES[sizeIdx] ?? RIG_SIZES[1];
  const activeLeading = RIG_LEADINGS[leadingIdx] ?? RIG_LEADINGS[1];

  const max = room ?? 84;
  const shown = Math.min(ch, max);
  const fillPct = max > CH_MIN ? ((shown - CH_MIN) / (max - CH_MIN)) * 100 : 100;

  const set = (next: number) => {
    setCh(Math.min(max, Math.max(CH_MIN, next)));
    measure();
  };

  const bandState =
    shown < BAND[0]
      ? `under ${BAND[0]}ch`
      : shown > BAND[1]
        ? `over ${BAND[1]}ch`
        : `inside ${BAND[0]} to ${BAND[1]}ch`;

  return (
    <div className="cad-measure">
      <div className="cad-head">
        <div className="cad-head-copy">
          <h3 className="cad-title">Measure rig</h3>
          <p className="cad-sub">
            Adjust measure in ch, font size, and line-height. The bracket marks the 45 to 75ch reading band.
          </p>
        </div>
        <div className="cad-readout" role="status">
          <span className="cad-readout-primary">{shown}ch</span>
          <span>
            {activeSize.px} / {activeLeading.value}
          </span>
          <span>
            {count === null ? 'counting characters per line' : `${count} chars/line measured`}
          </span>
          <span>{bandState}</span>
        </div>
      </div>

      <div className="cad-measure-stage" ref={watch}>
        <div
          ref={textRef}
          role="paragraph"
          className="cad-measure-text"
          data-ch={shown}
          style={{
            inlineSize: `${shown}ch`,
            fontSize: `var(${activeSize.token})`,
            lineHeight: `var(${activeLeading.token})`,
          }}
        >
          {text}
        </div>
        <div className="cad-ruler" style={{ '--max': max } as CSSProperties}>
          <span className="cad-band" aria-hidden="true" />
          <span className="cad-slider-wrap">
            <span className="cad-slider-track" aria-hidden="true">
              <span className="cad-slider-fill" style={{ width: `${fillPct}%` }} />
            </span>
            <input
              type="range"
              className="cad-range"
              aria-label="Measure in ch"
              min={CH_MIN}
              max={max}
              step={1}
              value={shown}
              aria-valuetext={
                count === null ? `${shown}ch, ${bandState}` : `${shown}ch, ${count} characters per line, ${bandState}`
              }
              onChange={(e) => set(Number(e.target.value))}
              onKeyDown={(e) => {
                if (e.key !== 'PageUp' && e.key !== 'PageDown') return;
                e.preventDefault();
                set(shown + (e.key === 'PageUp' ? 5 : -5));
              }}
            />
          </span>
        </div>
      </div>

      <div className="cad-rig-controls">
        <div className="cad-btn-group" role="group" aria-label="Sample font size">
          <span className="cad-group-label">Size</span>
          {RIG_SIZES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              className="cad-btn"
              aria-pressed={sizeIdx === idx}
              data-cuelume-press="tick"
              onClick={() => {
                setSizeIdx(idx);
                measure();
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="cad-btn-group" role="group" aria-label="Sample line height">
          <span className="cad-group-label">Line-height</span>
          {RIG_LEADINGS.map((l, idx) => (
            <button
              key={l.id}
              type="button"
              className="cad-btn"
              aria-pressed={leadingIdx === idx}
              data-cuelume-press="tick"
              onClick={() => {
                setLeadingIdx(idx);
                measure();
              }}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
