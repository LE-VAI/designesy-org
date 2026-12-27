'use client'; // build-cache-bust:1784949264

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionToggle } from './motion-toggle';
import { CommandPalette } from './command-palette';
import { SensesMenu } from './senses-menu';
import { useTheme, originOf } from './use-theme';
import { StudioGlyph, STUDIO_HREF, STUDIO_LABEL } from './director-dock';
import { lockScroll, scrollLocked } from './scroll-lock';
import { pushLayer } from './overlay-stack';
import { Lockup } from './brand-logotype';

// Primary nav — 6 items on the solid 64px topbar (D204: MCP reveals quiet 2-row hover/focus menu).
const MCP_SUBMENU = [
  { href: '/docs/mcp', label: 'MCP server' },
  { href: '/guardrails', label: 'CLI and GitHub Action' },
] as const;

const NAV_ROUTES = [
  { href: '/score', label: 'Score' },
  { href: '/contracts', label: 'Contract' },
  { href: '/docs/mcp', label: 'MCP', hasDropdown: true },
  { href: '/benchmarks/slop-off', label: 'Benchmarks' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/docs', label: 'Docs' },
];

// The phone menu's second tier. On a phone these pages were reachable only
// through the footer's moving rails. Three groups of at most six, each under a
// short label, below the primary rows and styled as the lower tier: the
// shape NN/g's menu research and Baymard's (~10 options at one level) point to.
// Labels are the pages' own titles.
const MORE_GROUPS = [
  {
    id: 'tools',
    label: 'Tools',
    links: [
      { href: '/drift', label: 'Drift radar' },
      { href: '/readiness', label: 'AI readiness' },
      { href: '/compare', label: 'Compare' },
      { href: '/monitor', label: 'Drift monitor' },
      { href: '/guardrails', label: 'Guardrails' },
      { href: '/badge', label: 'Badge' },
    ],
  },
  {
    id: 'scoring',
    label: 'How scoring works',
    links: [
      { href: '/methodology', label: 'Methodology' },
      { href: '/benchmarks', label: 'Benchmarks' },
      { href: '/specs', label: 'Specs' },
      { href: '/changelog', label: 'Changelog' },
    ],
  },
  {
    id: 'explore',
    label: 'Explore',
    links: [
      { href: '/work', label: 'Work' },
      { href: '/review', label: 'Review' },
      { href: '/labs', label: 'Labs' },
      { href: '/open', label: 'Open' },
      { href: '/continuity', label: 'Continuity' },
      { href: '/pricing', label: 'Pricing' },
    ],
  },
];

function isActiveRoute(pathname: string, href: string) {
  if (pathname === href) return true;
  if (href === '/docs/mcp' && (pathname === '/guardrails' || pathname.startsWith('/guardrails/'))) return true;
  if (href === '/docs' && pathname.startsWith('/docs/mcp')) return false;
  return pathname.startsWith(`${href}/`);
}

function ThemeToggleButton() {
  const { theme, toggle } = useTheme();
  const isLight = theme === 'light';
  return (
    <button
      type="button"
      className="topbar-theme-btn"
      aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
      onClick={(e) => toggle(originOf(e))}
      data-cuelume-press="tick"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M19.5 14.2A8 8 0 1 1 9.8 4.5A6.2 6.2 0 0 0 19.5 14.2Z"
        />
        <circle className="topbar-theme-sig" cx="18.2" cy="5.6" r="2.4" />
      </svg>
    </button>
  );
}

function normalizePathname(raw: string | null): string {
  if (!raw || raw === '/index') return '/';
  return raw;
}

/**
 * Shared topbar — wordmark, primary routes, sense toggles, scroll progress.
 * Scrolled state uses restrained frost for chrome.
 */
export function Topbar({ scrolled = false }: { scrolled?: boolean }) {
  // ISR revalidation of the root route can hand usePathname() '/index' on the
  // server while the browser reads '/', which mismatches the homepage CTA and
  // wordmark aria-current during hydration. Normalize both to '/'.
  const pathname = normalizePathname(usePathname());
  const [isScrolled, setIsScrolled] = useState(scrolled);
  const [deepScrolled, setDeepScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const scrolledRef = useRef(scrolled);
  const deepRef = useRef(false);
  const progressRef = useRef<HTMLSpanElement | null>(null);
  const activeRef = useRef<HTMLAnchorElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const barRef = useRef<HTMLElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  // Closing by Escape, Close or the scrim hands focus back to the trigger;
  // closing because a link was followed does not (the next page takes it).
  const returnFocus = useRef(true);
  const closeDrawer = useCallback((restoreFocus = true) => {
    returnFocus.current = restoreFocus;
    setDrawerOpen(false);
  }, []);

  useEffect(() => {
    // Compositor-driven progress bar via CSS scroll() timeline when supported;
    // JS fallback updates the element's transform directly via ref (zero React
    // re-renders on scroll). React state only fires when crossing the 40px /
    // 320px chrome thresholds (at most 2–3 renders across a full page scroll).
    const hasScrollTimeline =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline: scroll()');
    let rafId = 0;

    const flush = () => {
      rafId = 0;
      // Skip state updates while a modal layer (the palette, the phone menu)
      // holds the scroll lock, so the bar does not re-render under it.
      if (scrollLocked()) return;

      const y = window.scrollY;
      const nextScrolled = y > 40 || scrolled;
      const nextDeep = y > 320;
      if (nextScrolled !== scrolledRef.current) {
        scrolledRef.current = nextScrolled;
        setIsScrolled(nextScrolled);
      }
      if (nextDeep !== deepRef.current) {
        deepRef.current = nextDeep;
        setDeepScrolled(nextDeep);
      }
      // (The search trigger no longer grows on scroll: it animated width and
      // padding, a layout animation that said nothing about search. It is
      // icon-only below 1024px and labelled from 1024px, always.)

      if (!hasScrollTimeline && progressRef.current) {
        const doc = document.documentElement;
        const max = Math.max(doc.scrollHeight - window.innerHeight, 1);
        const ratio = Math.min(Math.max(y / max, 0), 1);
        progressRef.current.style.transform = `scaleX(${ratio})`;
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(flush);
    };

    flush();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [scrolled]);

  // Publish the bar's live height as --topbar-h, which html's scroll-padding-top
  // derives from (globals.css). The clearance for a focused element must match
  // the bar it is clearing: a fixed token (the old --space-72) went NEGATIVE at
  // <=720px once the glass capsule made the phone bar 74.4px tall, so a focused
  // element could settle under the bar. Measured rather than assumed, and on a
  // ResizeObserver so the drawer, the expanded search and orientation changes
  // all keep it true.
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const publish = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) document.documentElement.style.setProperty('--topbar-h', `${h.toFixed(1)}px`);
    };
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    window.addEventListener('orientationchange', publish);
    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', publish);
    };
  }, []);

  // Close drawer on route change
  useEffect(() => {
    closeDrawer(false);
  }, [pathname, closeDrawer]);

  // Following a drawer link closes the menu on the click itself. Waiting for
  // the pathname missed every link that does not change it: the page already
  // open (Next navigates to the same URL) and the Studio, which opens in a new
  // tab. Focus goes back to the trigger when this page stays; otherwise the
  // next page takes it.
  const onDrawerLink = useCallback(
    (e: { currentTarget: HTMLAnchorElement; altKey: boolean; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }) => {
      const a = e.currentTarget;
      const stays =
        a.target === '_blank' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || a.pathname === pathname;
      closeDrawer(stays);
    },
    [closeDrawer, pathname]
  );

  // The open menu is modal. The page behind holds still (lib/scroll-lock:
  // the lock sits on html, since a lock on body let a phone scroll the page
  // behind) and goes inert, so Tab and a screen reader stay inside the menu.
  // Focus starts on Close; closing hands it back to the trigger.
  //
  // The menu is one layer on the shared overlay stack (lib/overlay-stack),
  // which owns its Escape, its inert and its focus return: Escape reaches it
  // only while it is the top layer, and Ctrl+K or "/" closes it (onYield)
  // before the palette opens, so the palette never paints under it.
  //
  // The menu exists only at phone widths: above 720px globals.css hides the
  // trigger, the scrim and the drawer. A menu left open across that line (a
  // phone rotated to landscape, a window widened) kept the page locked and
  // inert behind a control nobody could see. So the lock and inert hold only
  // while the query matches, and leaving it closes the menu.
  useEffect(() => {
    if (!drawerOpen || !drawerRef.current) return;
    const phone = window.matchMedia('(max-width: 720px)'); // the drawer's own breakpoint
    if (!phone.matches) {
      closeDrawer(false);
      return;
    }
    const unlock = lockScroll();
    const layer = pushLayer({
      modal: true,
      element: () => drawerRef.current,
      spare: () => [scrimRef.current],
      onEscape: () => closeDrawer(),
      onYield: () => closeDrawer(false),
      // Above 720px the trigger is not drawn and cannot take focus; this
      // page's primary link, the menu's desktop counterpart, takes it.
      returnFocus: () => [triggerRef.current, activeRef.current],
    });
    closeRef.current?.focus({ preventScroll: true });
    const onWidth = (e: MediaQueryListEvent) => {
      if (!e.matches) closeDrawer();
    };
    phone.addEventListener('change', onWidth);
    return () => {
      phone.removeEventListener('change', onWidth);
      unlock();
      layer.release({ restoreFocus: returnFocus.current });
      returnFocus.current = true;
    };
  }, [drawerOpen, closeDrawer]);

  // Scroll the active nav link into view — only needed when the nav-links
  // container actually overflows (narrow desktop windows between 720px and
  // ~1100px). Below 720px the nav is hidden (hamburger drawer takes over);
  // above ~1100px the nav fits without overflow. We use behavior:'instant'
  // (not 'smooth') because a smooth scroll on route change animates the
  // entire nav-links row, which looks like the nav bar is sliding sideways.
  // The active-link underline provides enough visual feedback.
  useEffect(() => {
    if (!activeRef.current) return;
    const nav = activeRef.current.parentElement;
    if (nav && nav.scrollWidth > nav.clientWidth) {
      activeRef.current.scrollIntoView({
        behavior: 'instant',
        block: 'nearest',
        inline: 'center',
      } as ScrollIntoViewOptions);
    }
  }, [pathname]);

  return (
    <>
      <header ref={barRef} className={`topbar${isScrolled ? ' scrolled' : ''}${deepScrolled ? ' deep-scrolled' : ''}`} id="topbar" data-pagefind-ignore>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <div className="topbar-inner">
          <Link
            className="wordmark"
            href="/"
            data-cuelume-press="tick"
            aria-current={pathname === '/' ? 'page' : undefined}
          >
            {/* The logotype (identity v1): the mark and the word as one
                outlined lockup, the small master at the header's 24px.
                The artwork is decorative; the hidden text names the
                link. */}
            <Lockup className="wordmark-lockup" small />
            <span className="sr-only">designesy</span>
          </Link>
          <div className="topbar-right">
            <nav className="nav-links" aria-label="Primary">
              {NAV_ROUTES.map((route) => {
                const active = isActiveRoute(pathname, route.href);
                if (route.hasDropdown) {
                  return (
                    <div
                      className="topbar-dropdown"
                      key={route.href}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          (document.activeElement as HTMLElement | null)?.blur();
                        }
                      }}
                    >
                      <Link
                        href={route.href}
                        ref={active ? activeRef : undefined}
                        data-cuelume-press="tick"
                        className={active ? 'is-active' : undefined}
                        aria-current={active ? 'page' : undefined}
                        aria-haspopup="menu"
                      >
                        {route.label}
                      </Link>
                      <div className="topbar-dropdown-menu" role="menu" aria-label="MCP and CLI">
                        {MCP_SUBMENU.map((sub) => (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            role="menuitem"
                            className="topbar-dropdown-item"
                            data-cuelume-press="tick"
                          >
                            {sub.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  );
                }
                return (
                  <Link
                    href={route.href}
                    key={route.href}
                    ref={active ? activeRef : undefined}
                    data-cuelume-press="tick"
                    className={active ? 'is-active' : undefined}
                    aria-current={active ? 'page' : undefined}
                  >
                    {route.label}
                  </Link>
                );
              })}
            </nav>
            <CommandPalette />
            <ThemeToggleButton />
            <SensesMenu />
            <Link
              href="/pricing/review"
              className="topbar-cta"
              data-cuelume-press="tick"
            >
              Book a Review
            </Link>
            <button
              ref={triggerRef}
              type="button"
              className="nav-trigger"
              // A verb phrase (the contract's own v38); while the menu is open the
              // trigger sits behind it, inert, so "open" is always what it does.
              aria-label="Open menu"
              aria-expanded={drawerOpen}
              aria-controls="site-menu"
              onClick={() => (drawerOpen ? closeDrawer() : setDrawerOpen(true))}
            >
              <span className="nav-trigger-bar" />
              <span className="nav-trigger-bar" />
              <span className="nav-trigger-bar" />
            </button>
          </div>
          {/* Progress runs along the capsule's own lower edge. */}
          <div className="scroll-progress" aria-hidden="true">
            <span
              ref={progressRef}
              className="scroll-progress-fill"
            />
          </div>
        </div>
      </header>
      {/* Always mounted, so it fades with the slide (it used to mount and
          unmount at once: the page flashed bright before the panel had
          left). Closed, CSS hides it and it takes no pointer. */}
      <div
        ref={scrimRef}
        className={`nav-scrim${drawerOpen ? ' open' : ''}`}
        onClick={() => closeDrawer()}
        aria-hidden="true"
      />
      {/* The phone menu: a modal dialog. Closed, it is inert and hidden, so a
          keyboard cannot tab into links parked off-screen. */}
      <div
        ref={drawerRef}
        id="site-menu"
        className={`nav-drawer${drawerOpen ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!drawerOpen}
      >
        {/* Explicit close control — always visible inside the drawer. The
            hamburger→X CSS rotation is subtle and easy to miss on a real
            device; an obvious "Close" labelled button means users don't
            feel forced to select a route to escape. */}
        <button
          ref={closeRef}
          type="button"
          className="nav-drawer-close"
          aria-label="Close menu"
          onClick={() => closeDrawer()}
        >
          <span className="nav-drawer-close-icon" aria-hidden="true">✕</span>
          <span className="nav-drawer-close-label">Close</span>
        </button>
        <nav className="nav-drawer-links" aria-label="Pages">
          {NAV_ROUTES.map((route) => {
            const active = isActiveRoute(pathname, route.href);
            return (
              <Link
                href={route.href}
                key={route.href}
                className={active ? 'is-active' : undefined}
                aria-current={active ? 'page' : undefined}
                onClick={onDrawerLink}
              >
                {route.label}
              </Link>
            );
          })}
        </nav>
        <nav className="nav-drawer-more" aria-label="More pages">
          {MORE_GROUPS.map((group) => (
            <div className="nav-drawer-group" key={group.id}>
              <p className="nav-drawer-group-label" id={`nav-more-${group.id}`}>
                {group.label}
              </p>
              {/* role="list": Safari drops list semantics once list-style is none. */}
              <ul className="nav-drawer-group-list" role="list" aria-labelledby={`nav-more-${group.id}`}>
                {group.links.map((route) => {
                  const active = isActiveRoute(pathname, route.href);
                  return (
                    <li key={route.href}>
                      <Link
                        href={route.href}
                        className={active ? 'is-active' : undefined}
                        aria-current={active ? 'page' : undefined}
                        onClick={onDrawerLink}
                      >
                        {route.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        {/* On phones the Studio pill tucks away while reading, so the menu
            carries the Studio as well. */}
        <a
          className="nav-drawer-studio"
          href={STUDIO_HREF}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={STUDIO_LABEL}
          onClick={onDrawerLink}
        >
          <StudioGlyph />
          <span>Ask the Studio</span>
          <span className="nav-drawer-studio-out" aria-hidden="true">↗</span>
        </a>
        <MotionToggle variant="row" />
      </div>
    </>
  );
}
