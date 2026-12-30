'use client';

/**
 * Docs table of contents — Wave B unboxed on-page disclosure with scroll-spy.
 *
 * Uses IntersectionObserver to track the active section below the sticky
 * topbar (clearance from site-chrome) and degrades to a plain anchor list
 * before hydration or without JS. The page scrolls natively (globals.css sets
 * scroll-behavior: auto on html) and the links do not call scrollIntoView, so
 * reduced-motion and keyboard users get native anchor behavior and focus.
 */

import { useEffect, useRef, useState } from 'react';
import { TOPBAR_SCROLL_SPY_OFFSET_PX } from './site-chrome';

export interface TocItem {
  id: string;
  label: string;
}

export function DocsToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string | null>(items[0]?.id ?? null);
  const visible = useRef<Map<string, number>>(new Map());
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const nodes = items
      .map((i) => document.getElementById(i.id))
      .filter((n): n is HTMLElement => !!n);
    if (!nodes.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          visible.current.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
        }
        let best: string | null = null;
        let bestRatio = 0;
        for (const [id, ratio] of visible.current) {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            best = id;
          }
        }
        if (best) setActive(best);
      },
      { rootMargin: `-${TOPBAR_SCROLL_SPY_OFFSET_PX}px 0px -55% 0px`, threshold: [0, 0.1, 0.25, 0.5, 1] },
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [items]);

  const current = items.find((i) => i.id === active);

  return (
    <nav className="wb-docs-toc" aria-label="On this page">
      <details
        className="wb-details wb-docs-toc-disclosure"
        open={open}
        onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
      >
        <summary className="wb-summary">
          <span>
            On this page ({items.length} sections){current ? ` · ${current.label}` : ''}
          </span>
        </summary>
        {open ? (
          <div className="wb-details-body">
            <ol className="wb-grid-4 wb-docs-toc-grid">
              {items.map((i, idx) => (
                <li key={i.id}>
                  <a
                    href={`#${i.id}`}
                    className={`wb-docs-toc-link${i.id === active ? ' is-active' : ''}`}
                    aria-current={i.id === active ? 'true' : undefined}
                  >
                    <span className="wb-docs-toc-num" aria-hidden="true">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{i.label}</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </details>
    </nav>
  );
}
