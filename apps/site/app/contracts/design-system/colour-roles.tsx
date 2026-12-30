'use client';

import { type CSSProperties, useEffect, useRef, useState } from 'react';
import type { ActionPair, ColourRow } from './bench-values';

function parseRgb(raw: string): [number, number, number] | null {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(raw);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG 2.x contrast from two computed rgb() strings, to two places. */
function measured(textRaw: string, bgRaw: string): number | null {
  const fg = parseRgb(textRaw);
  const bg = parseRgb(bgRaw);
  if (!fg || !bg) return null;
  const a = luminance(fg);
  const b = luminance(bg);
  return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100;
}

/** The WCAG 2.2 level a ratio reaches for body text, in words (never colour alone). */
export function grade(ratio: number, floor: number): string {
  if (ratio >= 7) return 'AAA';
  if (ratio >= floor) return 'AA';
  if (ratio >= 3) return 'Large text only';
  return 'Fails';
}

const ratioText = (r: number) => `${r.toFixed(2)}:1`;

/**
 * Every text role on every D195 plane as a WCAG matrix, with the selected
 * pair drawn and measured live.
 *
 * The matrix holds the contract's dark values, computed at build time, so it
 * reads with JavaScript off. Each cell is a button: pressing it paints that
 * text role on that plane in the sample, which takes both from the page's own
 * custom properties, and the readout measures the pair as this browser draws
 * it, so a light theme or an OS contrast setting shows its own figure beside
 * the contract's.
 */
export function ColourRoles({ matrix, action, floor }: { matrix: ColourRow[]; action: ActionPair; floor: number }) {
  const [sel, setSel] = useState<[number, number]>([1, 2]);
  const sample = useRef<HTMLDivElement | null>(null);
  const [live, setLive] = useState<{ ratio: number; theme: string } | null>(null);

  const row = matrix[sel[0]];
  const cell = row.cells[sel[1]];
  const planes = matrix[0].cells;

  useEffect(() => {
    const read = () => {
      const el = sample.current;
      if (!el) return;
      const cs = getComputedStyle(el);
      const ratio = measured(cs.color, cs.backgroundColor);
      if (ratio === null) return;
      setLive({ ratio, theme: document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark' });
    };
    read();
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    const queries = ['(prefers-contrast: more)', '(forced-colors: active)', '(prefers-color-scheme: light)'].map((q) =>
      window.matchMedia(q),
    );
    queries.forEach((q) => q.addEventListener('change', read));
    return () => {
      obs.disconnect();
      queries.forEach((q) => q.removeEventListener('change', read));
    };
  }, [sel]);

  const drift = live !== null && Math.abs(live.ratio - cell.ratio) >= 0.05;

  return (
    <div className="ds-bench">
      <div className="wb-grid-2 ds-inspect">
        <div className="wb-cell">
          <div
            ref={sample}
            className="ds-sample"
            style={{ '--ds-fg': `var(${row.token})`, '--ds-bg': `var(${cell.plane})` } as CSSProperties}
          >
            <p className="ds-sample-line">
              {row.token} on {cell.plane}
            </p>
            <p className="ds-sample-copy">A contract is checked on the surfaces it is drawn on.</p>
          </div>
        </div>
        <dl className="wb-cell wb-wall ds-read" aria-live="polite">
          <div className="ds-read-row">
            <dt>Pair</dt>
            <dd>
              <span className="ds-num">{row.hex}</span> on <span className="ds-num">{cell.hex}</span>
            </dd>
          </div>
          <div className="ds-read-row">
            <dt>Contract, dark</dt>
            <dd>
              <span className="ds-num">{ratioText(cell.ratio)}</span> · {grade(cell.ratio, floor)} · APCA Lc{' '}
              <span className="ds-num">{cell.lc}</span>
            </dd>
          </div>
          <div className="ds-read-row">
            <dt>Measured here</dt>
            <dd>
              {live === null ? (
                'Reads once the page has loaded.'
              ) : (
                <>
                  <span className="ds-num">{ratioText(live.ratio)}</span> · {grade(live.ratio, floor)} in your{' '}
                  {live.theme} theme
                  {drift ? ', which repaints this pair' : ''}
                </>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="wb-table-wrap" data-scroll-region="Contrast matrix">
        <table className="wb-table ds-matrix">
          <caption className="sr-only">
            WCAG 2.2 contrast of each text role on each surface plane, from the contract&apos;s dark values. Each cell is a
            button that draws its pair above.
          </caption>
          <thead>
            <tr>
              <th scope="col">Text on</th>
              {planes.map((p) => (
                <th scope="col" key={p.plane}>
                  {p.plane}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((r, ri) => (
              <tr key={r.token}>
                <th scope="row">{r.token}</th>
                {r.cells.map((c, ci) => {
                  const on = sel[0] === ri && sel[1] === ci;
                  const g = grade(c.ratio, floor);
                  return (
                    <td key={c.plane} className="ds-matrix-cell">
                      <button
                        type="button"
                        className="ds-cell"
                        aria-pressed={on}
                        data-under={c.ratio < floor ? '' : undefined}
                        onClick={() => setSel([ri, ci])}
                      >
                        <span className="sr-only">{`${r.token} on ${c.plane}: `}</span>
                        <span className="ds-num">{ratioText(c.ratio)}</span>
                        <span className="ds-grade">{g}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="wb-note">
        Action label: {action.text} on {action.plane} is <span className="ds-num">{ratioText(action.ratio)}</span> (
        {grade(action.ratio, floor)}, APCA Lc <span className="ds-num">{action.lc}</span>) in both themes. A cell under{' '}
        {floor}:1 is a pairing the contract rules out for body text.
      </p>
    </div>
  );
}
