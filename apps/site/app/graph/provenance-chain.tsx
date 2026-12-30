'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';

/** One stage of the chain as the page passes it: lib/graph.ts plus the
    routes where its public examples can be read (page.tsx STAGE_ROUTES). */
export type ChainStage = {
  stage: string;
  description: string;
  examples: readonly string[];
  routes: readonly string[];
};

const pad = (n: number) => String(n).padStart(2, '0');
const panelId = (i: number) => `graph-stage-${pad(i + 1)}`;
const tabId = (i: number) => `graph-stage-${pad(i + 1)}-tab`;

/**
 * The provenance chain as a stepper: ten stage nodes joined by edges on the
 * left, the selected stage's examples and routes in the side pane.
 *
 * Without scripts (and in the prerendered HTML the Markdown twin reads) the
 * nodes are anchor links and every stage's panel is in the page, one after
 * another. Once hydrated the nodes become a vertical tablist: arrow keys,
 * Home and End move the selection, and only the selected panel shows
 * (graph.css hides the rest under .js-ready, before first paint, so nothing
 * jumps). Selecting a stage draws the edges back to Source in the signal
 * colour; the pane says the same in words ("traces back through n stages"),
 * so the colour carries no meaning on its own.
 */
export function ProvenanceChain({ stages }: { stages: readonly ChainStage[] }) {
  const [enhanced, setEnhanced] = useState(false);
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const last = stages.length - 1;

  useEffect(() => {
    setEnhanced(true);
    // A deep link such as /graph#graph-stage-07 opens on that stage.
    const m = window.location.hash.match(/^#graph-stage-(\d{2})$/);
    if (m) {
      const i = Number(m[1]) - 1;
      if (i >= 0 && i <= last) setActive(i);
    }
  }, [last]);

  const select = useCallback((i: number, focus: boolean) => {
    setActive(i);
    if (focus) tabs.current[i]?.focus();
  }, []);

  const onKey = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
      let next: number | null = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = i === last ? 0 : i + 1;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = i === 0 ? last : i - 1;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = last;
      if (next === null) return;
      e.preventDefault();
      select(next, true);
    },
    [last, select],
  );

  const stateOf = (i: number) => (i === active ? 'selected' : i < active ? 'traced' : 'ahead');

  const nodeFace = (s: ChainStage, i: number) => (
    <>
      <span className="graph-marker" aria-hidden="true" />
      {/* The trailing space keeps the accessible name "01 Source", not "01Source";
          the flex gap does the visual spacing. */}
      <span className="graph-node-num">{`${pad(i + 1)} `}</span>
      <span className="graph-node-name">{s.stage}</span>
    </>
  );

  const edge = (i: number) =>
    i < last ? (
      <span className="graph-edge" aria-hidden="true" style={{ ['--i' as string]: i }}>
        <span className="graph-edge-fill" />
      </span>
    ) : null;

  return (
    <div className="graph-chain" data-enhanced={enhanced ? 'true' : undefined}>
      <div className="graph-steps">
        <p className="wb-label graph-steps-label" id="graph-steps-label">
          {enhanced ? 'Select a stage' : 'Stages'}
        </p>
        {enhanced ? (
          <div
            className="graph-step-list"
            role="tablist"
            aria-orientation="vertical"
            aria-labelledby="graph-steps-label"
          >
            {stages.map((s, i) => (
              <div className="graph-step" key={s.stage} data-state={stateOf(i)}>
                <button
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={tabId(i)}
                  className="graph-node"
                  aria-selected={i === active}
                  aria-controls={panelId(i)}
                  tabIndex={i === active ? 0 : -1}
                  data-cuelume-press="tick"
                  onClick={() => select(i, false)}
                  onKeyDown={(e) => onKey(e, i)}
                >
                  {nodeFace(s, i)}
                </button>
                {edge(i)}
              </div>
            ))}
          </div>
        ) : (
          <ol className="graph-step-list" aria-labelledby="graph-steps-label">
            {stages.map((s, i) => (
              <li className="graph-step" key={s.stage} data-state={stateOf(i)}>
                <a className="graph-node" href={`#${panelId(i)}`}>
                  {nodeFace(s, i)}
                </a>
                {edge(i)}
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="graph-pane wb-wall">
        {stages.map((s, i) => {
          const next = stages[i + 1];
          const panelProps = enhanced
            ? { role: 'tabpanel' as const, 'aria-labelledby': tabId(i), tabIndex: 0 }
            : {};
          return (
            <div
              key={s.stage}
              id={panelId(i)}
              className="graph-panel"
              data-active={i === active ? 'true' : undefined}
              {...panelProps}
            >
              <p className="wb-mono graph-panel-step">{`Stage ${pad(i + 1)} of ${pad(stages.length)}`}</p>
              <h3 className="wb-h3">{s.stage}</h3>
              <p className="wb-prose">{s.description}</p>
              <p className="wb-label">Public examples</p>
              <ul className="graph-examples">
                {s.examples.map((ex) => (
                  <li key={ex}>{ex}</li>
                ))}
              </ul>
              {/* Each fact's term and value sit in a <p> inside the <dt> and <dd>
                  (valid there): the Markdown twin reads paragraphs, not <dl>,
                  so the routes reach it. Routes are not a <ul>: a second bullet
                  list right after the examples would merge into them there. */}
              <dl className="graph-facts">
                <div className="graph-fact">
                  <dt>
                    <p className="wb-label">On the site</p>
                  </dt>
                  <dd>
                    <p className="graph-routes">
                      {s.routes.map((route, j) => (
                        <span key={route} className="graph-route-item">
                          {j > 0 ? (
                            <span className="graph-route-sep" aria-hidden="true">
                              ·
                            </span>
                          ) : null}
                          <Link href={route} className="wb-link graph-route">
                            {route}
                          </Link>
                        </span>
                      ))}
                    </p>
                  </dd>
                </div>
                <div className="graph-fact">
                  <dt>
                    <p className="wb-label">Traces back</p>
                  </dt>
                  <dd>
                    <p className="wb-note">
                      {i === 0
                        ? 'Start of the chain: a source comes before every other stage.'
                        : `Through ${i} ${i === 1 ? 'stage' : 'stages'} to Source.`}
                    </p>
                  </dd>
                </div>
                <div className="graph-fact">
                  <dt>
                    <p className="wb-label">{next ? 'Feeds' : 'Status'}</p>
                  </dt>
                  <dd className="graph-feeds">
                    {next ? (
                      enhanced ? (
                        <button
                          type="button"
                          className="wb-btn wb-btn--secondary"
                          data-cuelume-press="tick"
                          onClick={() => select(i + 1, true)}
                        >
                          {`${pad(i + 2)} ${next.stage}`}
                        </button>
                      ) : (
                        <p>
                          <a href={`#${panelId(i + 1)}`} className="wb-link">
                            {`${pad(i + 2)} ${next.stage}`}
                          </a>
                        </p>
                      )
                    ) : (
                      <p className="wb-note">Live: the end of the chain</p>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          );
        })}
      </div>
    </div>
  );
}
