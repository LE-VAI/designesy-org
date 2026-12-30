/* /methodology's drawings. Each is one SVG with role="img" and a full
   accessible name, holding marks only: no text inside it, so it can scale to
   any width without its labels shrinking, and no HTML text inside an image
   role (hard ban 9). The labels and values sit beside the drawing as HTML on
   the same 32px rows, hidden from the accessibility tree because the name and
   the figure's table already say them. The figure's table (DataFigure) holds
   every value the drawing encodes. */
import type { CSSProperties } from 'react';

const ROW = 32;
const BAR = 8;

export type PlotRow = { key: string; label: string; meta?: string; value: number; display: string };

/** Horizontal bars to scale against `max`, one per row. */
export function RowBars({ rows, max, label }: { rows: PlotRow[]; max: number; label: string }) {
  const h = rows.length * ROW;
  return (
    <div className="mc-plot" style={{ '--mc-rows': rows.length } as CSSProperties}>
      <ol className="mc-labels" aria-hidden="true">
        {rows.map((r) => (
          <li key={r.key}>
            <span className="mc-label">{r.label}</span>
            {r.meta && <span className="mc-meta">{r.meta}</span>}
          </li>
        ))}
      </ol>
      <svg className="mc-svg" role="img" aria-label={label} viewBox={`0 0 1000 ${h}`} preserveAspectRatio="none" height={h}>
        {rows.map((r, i) => {
          const y = i * ROW + (ROW - BAR) / 2;
          return (
            <g key={r.key}>
              <rect className="mc-track" x="0" y={y} width="1000" height={BAR} />
              <rect className="mc-fill" x="0" y={y} width={(Math.max(0, Math.min(1, r.value / max)) * 1000).toFixed(1)} height={BAR} />
            </g>
          );
        })}
      </svg>
      <ol className="mc-values" aria-hidden="true">
        {rows.map((r) => (
          <li key={r.key}>{r.display}</li>
        ))}
      </ol>
    </div>
  );
}

export type CapRow = { key: string; label: string; cap: number };
export type Band = { grade: string; from: number };

/**
 * The grade scale, 0 to 100, with every cap drawn as how far a score can
 * still climb: a filled run from 0 to the cap and a tick at the cap, under
 * the five grade bands. The band edges run the full height, so each cap reads
 * against the letter it allows.
 */
export function CapScale({ rows, bands, label }: { rows: CapRow[]; bands: Band[]; label: string }) {
  const h = rows.length * ROW;
  const edges = bands.map((b) => b.from).filter((f) => f > 0);
  // Bands in ascending order, each with its width, for the letter strip.
  const asc = [...bands].sort((a, b) => a.from - b.from);
  const spans = asc.map((b, i) => ({ grade: b.grade, from: b.from, to: asc[i + 1]?.from ?? 100 }));
  return (
    <div className="mc-plot mc-caps" style={{ '--mc-rows': rows.length } as CSSProperties}>
      <ol className="mc-labels" aria-hidden="true">
        {rows.map((r) => (
          <li key={r.key}>
            <span className="mc-label">{r.label}</span>
          </li>
        ))}
      </ol>
      <div className="mc-scale">
        <svg className="mc-svg" role="img" aria-label={label} viewBox={`0 0 1000 ${h}`} preserveAspectRatio="none" height={h}>
          {edges.map((e) => (
            <line key={e} className="mc-edge" x1={e * 10} x2={e * 10} y1="0" y2={h} />
          ))}
          {rows.map((r, i) => {
            const y = i * ROW + (ROW - BAR) / 2;
            const x = r.cap * 10;
            return (
              <g key={r.key}>
                <rect className="mc-track" x="0" y={y} width="1000" height={BAR} />
                <rect className="mc-fill" x="0" y={y} width={x.toFixed(1)} height={BAR} />
                <rect className="mc-tick" x={(x - 2).toFixed(1)} y={i * ROW + 4} width="4" height={ROW - 8} />
              </g>
            );
          })}
        </svg>
        <div className="mc-axis" aria-hidden="true">
          {spans.map((s) => (
            <span key={s.grade} className="mc-band" style={{ left: `${s.from}%`, width: `${s.to - s.from}%` }}>
              {s.grade}
            </span>
          ))}
        </div>
        <div className="mc-axis" aria-hidden="true">
          {[0, ...edges, 100].map((v) => (
            <span key={v} className="mc-tick-label" data-edge={v === 0 ? 'start' : v === 100 ? 'end' : undefined} style={{ left: `${v}%` }}>
              {v}
            </span>
          ))}
        </div>
      </div>
      <ol className="mc-values" aria-hidden="true">
        {rows.map((r) => (
          <li key={r.key}>{r.cap}</li>
        ))}
      </ol>
    </div>
  );
}
