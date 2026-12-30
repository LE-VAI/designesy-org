'use client';

import { useEffect, useRef, useState } from 'react';
import { play, type SoundName } from 'cuelume';
import { playExtended, playGradeReveal, soundSwitchOn } from '../../lib/cuelume-extend';
import { type CueRoute, describeRoute, routeFor } from './cue-routes';

/** One cue as the token document states it. The page reads the document and
    passes these in, so this client file does not import it. */
export type RackCue = {
  token: string;
  cue: string;
  role: string;
  character: string;
  where: string;
};

/* How long a pressed cell stays lit: the visible sign a cue played, and the
   only one when sound is off or cannot be heard. A colour change, so it shows
   with motion reduced or paused. */
const LIT_MS = 600;

let processingStop: ReturnType<typeof setTimeout> | null = null;

function endProcessing() {
  if (processingStop === null) return;
  clearTimeout(processingStop);
  processingStop = null;
  playExtended('processing-stop');
}

/** Plays a route. Every engine below checks the site's sound switch itself
    (cuelume through setEnabled in the binder, cuelume-extend through
    soundSwitchOn), so a press with sound off plays nothing. */
function playRoute(route: CueRoute) {
  endProcessing();
  switch (route.kind) {
    case 'cuelume':
      play(route.sound as SoundName);
      break;
    case 'extended':
      playExtended(route.sound);
      break;
    case 'grade':
      playGradeReveal(route.grade);
      break;
    case 'processing':
      playExtended('processing-start');
      processingStop = setTimeout(endProcessing, route.pulseMs);
      break;
  }
}

/**
 * The cue rack: nineteen buttons and one readout.
 *
 * A press, Enter or Space plays that cell's own documented cue when sound is
 * on, and always lights the cell and writes the cue to the readout, so the
 * rack reads with sound off. The pressed cell keeps aria-pressed until
 * another is pressed, or it is pressed again. Nothing sounds on hover or
 * focus: an instrument answers when it is asked. The readout is one polite
 * live region, on the page from the first paint.
 */
export function CueRack({ cues }: { cues: readonly RackCue[] }) {
  const [active, setActive] = useState<{ index: number; heard: boolean } | null>(null);
  const [lit, setLit] = useState<number | null>(null);
  const litTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The processing loop's timer lives outside React; leaving the page
  // mid-demo would otherwise leave it pulsing on the next one.
  useEffect(
    () => () => {
      endProcessing();
      if (litTimer.current) clearTimeout(litTimer.current);
    },
    [],
  );

  const press = (index: number) => {
    if (active?.index === index) {
      setActive(null);
      setLit(null);
      return;
    }
    const route = routeFor(cues[index].cue);
    if (route) playRoute(route);
    setActive({ index, heard: soundSwitchOn() });
    setLit(index);
    if (litTimer.current) clearTimeout(litTimer.current);
    litTimer.current = setTimeout(() => setLit(null), LIT_MS);
  };

  const shown = active ? cues[active.index] : null;
  const route = shown ? routeFor(shown.cue) : null;

  return (
    <div className="cue-rack">
      <div className="cue-grid">
        {cues.map((c, i) => (
          <button
            key={c.token}
            type="button"
            className="cue-cell"
            aria-pressed={active?.index === i}
            data-playing={lit === i ? '' : undefined}
            onClick={() => press(i)}
            // Named by what it shows (WCAG 2.5.3, Label in Name). The {' '}
            // keep the words apart in the name; the flex column draws none.
          >
            <span className="cue-cell-token">{c.token}</span> <span className="cue-cell-cue">{c.cue}</span>{' '}
            <span className="cue-cell-role">{c.role}</span>
          </button>
        ))}
        <div className="cue-key" aria-hidden="true">
          <span className="cue-cell-token">--cue:token</span>
          <span className="cue-cell-cue">Cuelume cue</span>
          <span className="cue-cell-role">Interaction role</span>
        </div>
      </div>
      <div className="cue-readout" role="status" aria-live="polite">
        {shown && active && route ? (
          <>
            <p className="cue-readout-head">
              <span className="cue-readout-token">{shown.token}</span> <span className="cue-readout-cue">{shown.cue}</span>
            </p>
            <dl className="cue-readout-list">
              <div>
                <dt>Character</dt>
                <dd>{shown.character}</dd>
              </div>
              <div>
                <dt>Role</dt>
                <dd>{shown.role}</dd>
              </div>
              <div>
                <dt>Used on</dt>
                <dd>{shown.where}</dd>
              </div>
              <div>
                <dt>Plays as</dt>
                <dd>{describeRoute(route)}</dd>
              </div>
              <div>
                <dt>Heard</dt>
                <dd>{active.heard ? 'Played with sound on.' : 'Sound is off: turn it on above to hear it.'}</dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="cue-readout-idle">Press a cue. It plays when sound is on, and shows here either way.</p>
        )}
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
