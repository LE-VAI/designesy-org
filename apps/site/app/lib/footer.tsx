'use client';

import { RouteLink } from './route-link';
import { FlameFlipKeys } from './flame-flip';

const FOOTER_COLUMNS = [
  {
    heading: 'Product',
    links: [
      { href: '/score', label: 'Score a page' },
      { href: '/score/contract', label: 'Contract scorer' },
      { href: '/monitor', label: 'Drift monitor' },
      { href: '/pricing', label: 'Pricing' },
    ],
  },
  {
    heading: 'MCP and CLI',
    links: [
      { href: '/docs/mcp', label: 'MCP server' },
      { href: '/guardrails', label: 'Guardrails CLI' },
      { href: '/drift', label: 'Drift radar' },
      { href: '/readiness', label: 'AI readiness' },
    ],
  },
  {
    heading: 'Contracts and Research',
    links: [
      { href: '/contracts/design-system', label: 'Design system contract' },
      { href: '/methodology', label: 'Methodology' },
      { href: '/benchmarks/slop-off', label: 'Benchmarks' },
      { href: '/changelog', label: 'Changelog' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { href: '/work', label: 'Work' },
      { href: '/brand', label: 'Brand' },
      { href: '/open', label: 'Open catalog' },
      { href: '/privacy', label: 'Privacy' },
    ],
  },
] as const;

/**
 * D196: Crisp, shared-wall static 4-column SaaS footer superseding the
 * two 62-pill scrolling marquee docks. Links live existing routes only
 * (omitting /terms until legal drafts are approved per D166).
 */
export function Footer() {
  return (
    <footer className="footer" data-pagefind-ignore>
      <div className="site-shell footer-inner">
        <nav className="footer-grid" aria-label="Site map">
          {FOOTER_COLUMNS.map((col, idx) => (
            <div key={col.heading} className={`footer-col${idx > 0 ? ' footer-col--wall' : ''}`}>
              <h2 className="footer-col-title">{col.heading}</h2>
              <ul className="footer-col-list" role="list">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <RouteLink
                      href={link.href}
                      className="footer-col-link"
                      data-cuelume-press="tick"
                    >
                      {link.label}
                    </RouteLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="footer-base">
          <span>© 2026 Designesy LLC</span>
          <a
            className="footer-link"
            href="mailto:hello@designesy.org"
            data-cuelume-press="droplet"
          >
            hello@designesy.org
          </a>
          <FlameFlipKeys />
        </div>
      </div>
    </footer>
  );
}
