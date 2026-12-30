'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import './waveb.css';
import './recovery.css';
import { Topbar } from './lib/topbar';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep console for operator debugging; no PII.
    console.error(error);
  }, [error]);

  return (
    <>
      {/* A client file cannot export metadata; React lifts this into the head. */}
      <title>This page did not render · Designesy</title>
      {/* Keep the header so visitors retain navigation and theme, sound, and
          motion controls. If the header itself failed, this throws again and
          the global error boundary answers. */}
      <Topbar />
      <main id="main-content" className="wb-page rec-page">
        <section className="wb-hero rec-hero">
          <p className="rec-kicker">
            <span className="wb-mono">Error</span>
          </p>
          <h1 className="wb-h1">This page did not render</h1>
          <p className="wb-lede">
            A fault stopped it part of the way. The address is unchanged, and your theme, sound and
            motion settings are as you left them.
          </p>
          <p className="wb-note">Try again to load it once more, or return home.</p>
          {error.digest ? (
            <p className="wb-note rec-digest">
              <span>Reference</span>
              <code className="wb-mono">{error.digest}</code>
            </p>
          ) : null}
          <div className="wb-actions rec-actions">
            <button
              type="button"
              className="wb-btn wb-btn--primary"
              onClick={() => reset()}
              data-cuelume-press="press"
            >
              Try again
            </button>
            <Link className="wb-btn wb-btn--secondary" href="/" data-cuelume-press="tick">
              Home
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
