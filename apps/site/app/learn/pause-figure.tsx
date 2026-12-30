'use client';

// The pause case study's figure: one page header, loaded three ways (motion
// on, paused before the fix, paused after it), on the Wave B four-rail grid.
// The fourth cell holds the key and the Play control.
//
// The drawings are inline SVG with no text in them (aria-hidden), so nothing
// a reader needs is drawn, and every word is HTML beside its drawing. Every
// state is on the page before Play is pressed, so the figure reads in full
// with JavaScript off. Play runs the entrance once in the first pane; the
// other two hold still, which is what they show. The check's id and its pass
// and fail lines arrive as props from the server page, which reads them from
// the check registry.

import { useEffect, useRef, useState } from 'react';
import './pause-figure.css';

/* rest: every pane at its value. armed: the first pane's header on the
   entrance's first frame with no transition, for the two frames a browser
   needs to commit it. running: the transition back to rest plays. */
type Phase = 'rest' | 'armed' | 'running';

/* Longer than the entrance (--duration, 0.6s), so the figure returns to rest
   even when no transition runs (motion paused after the press). */
const RETURN_MS = 1000;

type Pane = 'motion' | 'held' | 'ended';

/* One mini page: the top bar, which never moves, and the header the entrance
   brings in (a title, three lines and a card), over the entrance's clock.
   Every header shape is a stroke, so the held pane can draw the same shapes
   dashed. */
function Stage({ pane }: { pane: Pane }) {
  return (
    <svg className="pf-stage" data-pane={pane} viewBox="0 0 240 176" aria-hidden="true" focusable="false">
      <rect className="pf-ground" x="0.5" y="0.5" width="239" height="175" rx="16" />
      <rect className="pf-ink" x="16" y="14" width="8" height="8" />
      <line className="pf-ink" x1="16" y1="30" x2="224" y2="30" />
      <g className="pf-header">
        <line className="pf-shape pf-title" x1="16" y1="48" x2="136" y2="48" />
        <line className="pf-shape" x1="16" y1="64" x2="216" y2="64" />
        <line className="pf-shape" x1="16" y1="74" x2="216" y2="74" />
        <line className="pf-shape" x1="16" y1="84" x2="120" y2="84" />
        <rect className="pf-shape" x="17" y="96" width="206" height="36" rx="8" />
      </g>
      <line className="pf-clock" x1="16" y1="160" x2="224" y2="160" />
      <rect className="pf-playhead" x="222" y="154" width="2" height="12" />
    </svg>
  );
}

export function PauseFigure({ checkId, pass, fail }: { checkId: string; pass: string; fail: string }) {
  const [phase, setPhase] = useState<Phase>('rest');
  const [ready, setReady] = useState(false);
  const frames = useRef<number[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setReady(true);
    return () => {
      frames.current.forEach(cancelAnimationFrame);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const play = () => {
    if (phase !== 'rest') return;
    if (document.documentElement.dataset.motion === 'paused') return;
    setPhase('armed');
    frames.current = [
      requestAnimationFrame(() => {
        frames.current.push(requestAnimationFrame(() => setPhase('running')));
      }),
    ];
    timer.current = setTimeout(() => setPhase('rest'), RETURN_MS);
  };

  return (
    <figure
      className="pf"
      data-phase={phase}
      aria-labelledby="pf-key"
      onTransitionEnd={(e) => {
        if (phase !== 'running' || e.propertyName !== 'opacity') return;
        if (timer.current) clearTimeout(timer.current);
        setPhase('rest');
      }}
    >
      <div className="wb-grid-4 pf-panes">
        <div className="wb-cell pf-pane" data-pane="motion">
          <Stage pane="motion" />
          <h3 className="wb-h3">Motion on</h3>
          <p className="wb-prose">
            The header fades in from transparent while it rises 12px, over 600 ms. This is the view every test
            and every reviewer saw.
          </p>
        </div>
        <div className="wb-cell wb-wall pf-pane" data-pane="held">
          <Stage pane="held" />
          <h3 className="wb-h3">Paused, before the fix</h3>
          <p className="wb-prose">
            The pause held every animation on its current frame, and it applies before the first paint, so that
            frame is the first one: the header stays transparent. It is drawn dashed here to show where it waits.
          </p>
          <p className="pf-verdict" data-tone="fail">
            <span className="pf-tag">Fail</span>
            {` ${checkId}: ${fail}`}
          </p>
        </div>
        <div className="wb-cell wb-wall pf-pane" data-pane="ended">
          <Stage pane="ended" />
          <h3 className="wb-h3">Paused, after the fix</h3>
          <p className="wb-prose">
            An entrance is now run past its end before it is held, so the header shows its last frame, the one
            a visitor with motion sees once it finishes.
          </p>
          <p className="pf-verdict" data-tone="pass">
            <span className="pf-tag">Pass</span>
            {` ${checkId}: ${pass}`}
          </p>
        </div>
        <div className="wb-cell wb-wall pf-key">
          <p className="wb-note" id="pf-key">
            One page header, loaded three ways. The rule under each drawing is the entrance&apos;s 600 ms clock,
            and its mark is the frame on screen.
          </p>
          <p className="wb-note">
            Play runs the entrance once in the first pane. With motion paused the figure holds still, and with
            reduced motion it plays as a short fade in place.
          </p>
          {ready && (
            <div className="wb-actions">
              <button
                type="button"
                className="wb-btn wb-btn--secondary pf-play"
                onClick={play}
                // aria-disabled, not disabled: disabling the focused button
                // would drop keyboard focus to <body> while the entrance plays.
                aria-disabled={phase !== 'rest'}
              >
                {phase === 'rest' ? 'Play the entrance' : 'Playing'}
              </button>
            </div>
          )}
        </div>
      </div>
    </figure>
  );
}
