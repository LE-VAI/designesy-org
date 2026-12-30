'use client';

import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export type Theme = 'light' | 'dark';

function readTheme(): Theme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
  }
  return 'dark';
}

function persistTheme(theme: Theme) {
  const root = document.documentElement;
  root.setAttribute('data-theme-switching', '');
  root.setAttribute('data-theme', theme);
  document.cookie = `theme=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
  try {
    localStorage.setItem('theme', theme);
  } catch {
    /* storage blocked: the attribute and cookie still carry it */
  }
  void root.offsetHeight;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      root.removeAttribute('data-theme-switching');
    });
  });
}

/**
 * The site theme as state, shared by every control that switches it.
 *
 * toggle(origin) flips light and dark. Where the browser has view transitions,
 * and motion is neither reduced nor paused, the new theme is revealed as a
 * circle growing from `origin`, the pointer position of the click. A press
 * from the keyboard gives no origin, so that swap is instant, as it is under
 * reduced motion and Pause. Each instance observes html[data-theme], so two
 * controls on one page never disagree.
 */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>('dark');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setTheme(readTheme());
    setMounted(true);
    const mo = new MutationObserver(() => setTheme(readTheme()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);

  const toggle = useCallback(async (origin?: { x: number; y: number }) => {
    const next: Theme = readTheme() === 'dark' ? 'light' : 'dark';
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const calm =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.motion === 'paused';
    if (!doc.startViewTransition || calm || !origin) {
      flushSync(() => {
        persistTheme(next);
        setTheme(next);
      });
      return;
    }
    const { x, y } = origin;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    // The wipe runs on the contract's own tokens, read from the root.
    const root = getComputedStyle(document.documentElement);
    const duration = tokenMs(root.getPropertyValue('--duration-medium'), 350);
    const easing = root.getPropertyValue('--ease-out').trim() || 'ease-out';
    await doc.startViewTransition(() => {
      flushSync(() => {
        persistTheme(next);
        setTheme(next);
      });
    }).ready;
    try {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration, easing, pseudoElement: '::view-transition-new(root)' }
      );
    } catch {
      /* an easing the browser cannot parse: the swap has already happened */
    }
  }, []);

  return { theme, mounted, toggle };
}

/** A CSS time token in milliseconds: "350ms" or "0.35s". */
function tokenMs(value: string, fallback: number): number {
  const v = value.trim();
  const n = parseFloat(v);
  if (!Number.isFinite(n)) return fallback;
  return /ms$/i.test(v) ? n : n * 1000;
}

/** The pointer position of a click. A press from the keyboard (detail 0) has
    none, so the swap it starts is instant: keyboard actions stay still. */
export function originOf(e: { clientX: number; clientY: number; detail: number; currentTarget: Element }) {
  if (e.detail === 0) return undefined;
  if (e.clientX || e.clientY) return { x: e.clientX, y: e.clientY };
  const r = e.currentTarget.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
