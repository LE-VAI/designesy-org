'use client';

import { useEffect, useRef } from 'react';

const REPLAY_MS = 3800;

/**
 * VerifyConsoleReplay — a keyboard-accessible 44px trigger placed in the
 * VerifyConsole caption (outside role="img"). Restarts only the console
 * cells/panels and the headline proof underline together on one frame, never
 * calling document.getAnimations() across the rest of the hero.
 *
 * Exception to the keyboard-still rule: this is a motion specimen played on
 * explicit user request, following the same demo-on-request pattern as the
 * inspection play button and the contract easing demo.
 */
export function VerifyConsoleReplay() {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  function handleReplay() {
    const hero = btnRef.current?.closest('.home-hero') as HTMLElement | null;
    if (!hero) return;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    hero.dataset.vcReplay = 'on';
    hero.classList.add('is-vc-restarting');
    // Force a single synchronous reflow so every console animation and
    // .hero-proof-line i restart on the same paint frame.
    void hero.offsetWidth;
    hero.classList.remove('is-vc-restarting');

    timerRef.current = window.setTimeout(() => {
      delete hero.dataset.vcReplay;
      timerRef.current = null;
    }, REPLAY_MS);
  }

  return (
    <button
      ref={btnRef}
      type="button"
      className="vc-replay"
      onClick={handleReplay}
    >
      <span className="vc-replay-ico" aria-hidden="true" />
      Play the run again
    </button>
  );
}
