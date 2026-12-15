'use client';

import { useEffect, useRef, useState } from 'react';
import {
  LOCKUP_MARK_TRANSFORM,
  LOCKUP_VIEWBOX,
  LOCKUP_WORD_TRANSFORM,
  MARK_BODY,
  MARK_DOT,
  WORD_GLYPHS,
  WORD_PERIOD,
  WORD_TITTLE,
} from '../lib/brand-logotype';
import type { StingController } from './brand-sting-run';

function StingLockup({ theme }: { theme: 'dark' | 'light' }) {
  const body = theme === 'dark' ? '#FFFFFF' : '#010102';
  const accent = theme === 'dark' ? '#0A94FF' : '#F56B00';

  return (
    <svg
      className="brand-sting-svg"
      viewBox={LOCKUP_VIEWBOX}
      aria-hidden="true"
      focusable="false"
      overflow="visible"
    >
      <g transform="scale(1,-1)">
        <g className="brand-sting-markwrap">
          <g transform={LOCKUP_MARK_TRANSFORM}>
            {MARK_BODY.map((d, i) => (
              <path key={`m${i}`} className="brand-sting-mod" d={d} fill={body} />
            ))}
            <circle
              className="brand-sting-dot"
              cx={MARK_DOT.cx}
              cy={MARK_DOT.cy}
              r={MARK_DOT.r}
              fill={accent}
            />
          </g>
        </g>
        <g className="brand-sting-wordclip">
          <g className="brand-sting-wordmove">
            <g transform={LOCKUP_WORD_TRANSFORM}>
              {WORD_GLYPHS.map((g) => (
                <path key={`g${g.x}`} transform={`translate(${g.x} 0)`} d={g.d} fill={body} />
              ))}
              <circle cx={WORD_TITTLE.cx} cy={WORD_TITTLE.cy} r={WORD_TITTLE.r} fill={body} />
              <circle cx={WORD_PERIOD.cx} cy={WORD_PERIOD.cy} r={WORD_PERIOD.r} fill={accent} />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

/**
 * BrandSting — server-rendered white end card at rest (zero autoplay,
 * preserving /brand stillness). Pressing Play lazy-loads brand-sting-run.ts
 * and plays the 255-minus polarity sting once, then returns cleanly to the
 * end card.
 */
export function BrandSting({ mp4Kb, pngKb }: { mp4Kb: number; pngKb: number }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<StingController | null>(null);
  const [playing, setPlaying] = useState(false);
  const [playedOnce, setPlayedOnce] = useState(false);

  useEffect(() => {
    return () => {
      ctrlRef.current?.cancel();
    };
  }, []);

  async function handlePlay() {
    const stage = stageRef.current;
    if (!stage) return;
    ctrlRef.current?.cancel();
    setPlaying(true);
    const { playBrandSting } = await import('./brand-sting-run');
    if (!stageRef.current) return;
    ctrlRef.current = playBrandSting(stageRef.current, () => {
      ctrlRef.current = null;
      setPlaying(false);
      setPlayedOnce(true);
    });
  }

  return (
    <div className="brand-sting-wrap">
      <div
        ref={stageRef}
        className="brand-sting-stage"
        role="img"
        aria-label="The Designesy mark builds from four modules and an Azure dot on ink, then inverts from the dot to white as the dot turns flame orange and the wordmark designesy. rises beside it."
      >
        <div className="brand-sting-layer brand-sting-layer--dark" aria-hidden="true">
          <StingLockup theme="dark" />
        </div>
        <div className="brand-sting-layer brand-sting-layer--light" aria-hidden="true">
          <StingLockup theme="light" />
          <span className="brand-sting-slug">designesy.org</span>
        </div>
        <div className="brand-sting-keys" aria-hidden="true">
          <kbd>ctrl</kbd>
          <span>+</span>
          <kbd>i</kbd>
        </div>
      </div>

      <div className="brand-sting-controls" data-pagefind-ignore>
        <button
          type="button"
          className="button primary brand-sting-play"
          onClick={() => void handlePlay()}
          disabled={playing}
        >
          {playing ? 'Playing sting' : playedOnce ? 'Replay sting' : 'Play sting'}
        </button>
        <a
          className="brand-sting-dl"
          href="/media/brand/designesy-sting-16x9.mp4"
          download
        >
          Download MP4 (1080p, {mp4Kb} KB)
        </a>
        <a
          className="brand-sting-dl"
          href="/media/brand/designesy-sting-16x9-endcard.png"
          download
        >
          End card PNG ({pngKb} KB)
        </a>
      </div>
    </div>
  );
}
