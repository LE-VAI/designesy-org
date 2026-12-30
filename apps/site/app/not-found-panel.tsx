'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { INDEX } from './lib/command-palette';
import { nearestPages, type NearPage } from './lib/nearest-page';

/* The three rows the page is served with, and what a visitor without
   JavaScript keeps. One prerendered page answers every bad address, so the
   address is known only in the browser. Once it is read, the closest pages
   take these rows from the top and the ones they do not fill stay. Three rows
   before and after, so nothing under them moves. */
const START: NearPage[] = [
  { title: 'Docs', href: '/docs', near: false },
  { title: 'Design Review kit', href: '/kits/design-review', near: false },
  { title: 'Design system contract', href: '/contracts/design-system', near: false },
];

/* The address as the browser has it: never decoded, so an encoded one cannot
   be made to read as a sentence here. Long ones are cut. */
const SHOWN_MAX = 64;

export function NotFoundPanel() {
  const [address, setAddress] = useState<string | null>(null);
  const [rows, setRows] = useState<NearPage[]>(START);

  useEffect(() => {
    const path = window.location.pathname;
    const found = nearestPages(path, INDEX, START.length);
    const rest = START.filter((s) => !found.some((f) => f.href === s.href));
    setAddress(path.length > SHOWN_MAX ? `${path.slice(0, SHOWN_MAX - 1)}…` : path);
    setRows([...found, ...rest].slice(0, START.length));
  }, []);

  return (
    <section className="wb-hero rec-hero">
      <p className="rec-kicker">
        <span className="wb-mono">404</span>
        {address ? <code className="wb-mono rec-address">{address}</code> : null}
      </p>
      <h1 className="wb-h1">Page not found</h1>
      <p className="wb-lede">That path is not part of the public surface.</p>
      <p className="wb-note">Try one of these, or return home.</p>
      <ul className="rec-list" role="list">
        {rows.map((row, i) => (
          <li className="rec-item" key={row.href}>
            <Link className="rec-row" href={row.href} data-cuelume-press="tick">
              <span className="wb-mono rec-index">{String(i + 1).padStart(2, '0')}</span>
              <span className="rec-body">
                <span className="rec-title">{row.title}</span>
                <span className="wb-mono rec-meta">
                  {row.near ? `Closest match · ${row.href}` : row.href}
                </span>
              </span>
              <span className="wb-mono rec-arrow" aria-hidden="true">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="wb-actions rec-actions">
        <Link className="wb-btn wb-btn--primary" href="/open" data-cuelume-press="tick">
          Open design intelligence
        </Link>
        <Link className="wb-btn wb-btn--secondary" href="/" data-cuelume-press="tick">
          Home
        </Link>
      </div>
    </section>
  );
}
