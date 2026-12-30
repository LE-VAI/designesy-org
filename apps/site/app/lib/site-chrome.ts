/**
 * Shared topbar routes, primary CTA, scroll-spy geometry, and live keyboard
 * tab stops. Kept free of a client directive so both client chrome
 * (lib/topbar.tsx, lib/docs-toc.tsx) and server review packets
 * (review/keyboard/page.tsx) read one source of truth.
 */

export type SubmenuRoute = {
  readonly href: string;
  readonly label: string;
};

export type NavRoute = {
  readonly href: string;
  readonly label: string;
  readonly hasDropdown?: boolean;
  readonly submenuLabel?: string;
  readonly submenu?: readonly SubmenuRoute[];
};

/** Solid sticky topbar height (4rem = 64px in globals.css) and scroll-spy clearance. */
export const TOPBAR_HEIGHT_PX = 64;
export const TOPBAR_SCROLL_SPY_OFFSET_PX = TOPBAR_HEIGHT_PX + 32;

export const MCP_SUBMENU: readonly SubmenuRoute[] = [
  { href: '/docs/mcp', label: 'MCP server' },
  { href: '/guardrails', label: 'CLI and GitHub Action' },
];

export const NAV_ROUTES: readonly NavRoute[] = [
  { href: '/score', label: 'Score' },
  { href: '/contracts', label: 'Contract' },
  {
    href: '/docs/mcp',
    label: 'MCP',
    hasDropdown: true,
    submenuLabel: 'MCP and CLI',
    submenu: MCP_SUBMENU,
  },
  { href: '/benchmarks/slop-off', label: 'Benchmarks' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/docs', label: 'Docs' },
];

export const TOPBAR_CTA = {
  href: '/pricing/review',
  label: 'Book a Review',
} as const;

export type ChromeStop = {
  readonly title: string;
  readonly meta: string;
};

/**
 * Live desktop header Tab stops (> 920px) in exact document order.
 * Focusing MCP triggers :focus-within on .topbar-dropdown, revealing its
 * two menu items synchronously in the Tab sequence; Escape blurs to close.
 */
export const HEADER_STOPS: readonly ChromeStop[] = [
  { title: 'Skip to content', meta: 'Link · #main-content · appears on focus' },
  { title: 'Logotype', meta: 'Link · / · home (accessible name designesy)' },
  ...NAV_ROUTES.flatMap((route): ChromeStop[] => {
    if (route.hasDropdown && route.submenu) {
      const label = route.submenuLabel ?? route.label;
      return [
        {
          title: route.label,
          meta: `Link · ${route.href} · reveals ${label} menu on focus`,
        },
        ...route.submenu.map((sub) => ({
          title: sub.label,
          meta: `Menu link · ${sub.href} · inside ${label} menu`,
        })),
      ];
    }
    return [{ title: route.label, meta: `Link · ${route.href}` }];
  }),
  { title: 'Find', meta: 'Button · opens command palette (Ctrl+K)' },
  { title: 'Switch theme', meta: 'Button · toggles dark and light theme' },
  { title: 'Tune senses', meta: 'Button · opens motion, sound, haptics, and theme panel' },
  {
    title: TOPBAR_CTA.label,
    meta: `Link · ${TOPBAR_CTA.href} · hidden in bar at 920px and narrower`,
  },
];

export const FOCUS_RING: ChromeStop = {
  title: 'Focus ring',
  meta: '2px solid --signal-access · 2px offset in topbar (-2px inset in dropdown menu, 3px global) · inline prose links fill with --signal-access',
};
