'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { BrandIcon } from './brand-icons';
import { usePathname } from 'next/navigation';
import { useDockPacing } from './director-dock';

/**
 * Floating back button, paired with the Studio pill at the bottom-right
 * (director-dock.tsx), and shaped by the same room beside the shell: a
 * labelled glass pill where the gutter holds one, an icon-only 44px circle
 * that names itself on hover or focus where it holds only that, tucked away
 * until the end of the page where it holds neither (globals.css, "Gutter
 * parking"; useDockPacing). Phones drop it: their browsers already have one.
 * Appears when there is navigation history; uses history.back() to return the
 * visitor exactly where they were. Not on the homepage, where "back" leads
 * off the site.
 *
 * (2026-09-27: it was an unlabelled circle at mid-height on the left edge,
 * opposite another on the right; the pair read as carousel arrows.)
 */
const BACK_HIDDEN_ROUTES = new Set(['/', '/index', '/docs/mcp', '/pricing', '/benchmarks/slop-off', '/brand', '/score', '/contracts', '/labs', '/spring-validator', '/labs/cadence', '/contracts/motion', '/labs/poise', '/contracts/design-system', '/learn', '/learn/what-is-design-verification', '/learn/design-verification-vs-linting-vs-visual-regression', '/labs/takt', '/score/report', '/labs/acoustics', '/contracts/components', '/methodology', '/review', '/review/poise', '/review/poise/keyboard', '/review/takt', '/review/cadence', '/review/acoustics', '/review/designesy-org', '/review/keyboard', '/benchmarks', '/changelog', '/learn/the-pause-button-that-emptied-our-pages', '/docs', '/open', '/specs', '/graph', '/kits', '/privacy', '/maturity', '/contracts/a11y', '/contracts/tokens', '/contracts/compare', '/contracts/drift', '/contracts/guardrails', '/contracts/monitor', '/contracts/readiness', '/contracts/report', '/review/sample', '/pricing/review', '/kits/design-review', '/open/handoff', '/learn/why-we-built-a-public-design-score', '/acoustic-tokens', '/continuity', '/badge', '/drift', '/readiness', '/guardrails', '/report', '/monitor', '/m3-bridge', '/score/bolt', '/score/lovable', '/score/v0', '/work', '/work/designesy-org', '/work/compile', '/work/continuity', '/work/tile', '/work/score-vs-taste', '/score/contract', '/compare', '/labs/poise/orb']);

export function BackButton() {
  const rawPathname = usePathname();
  const pathname = !rawPathname || rawPathname === '/index' ? '/' : rawPathname;
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const ref = useRef<HTMLButtonElement | null>(null);
  const shown = visible && !BACK_HIDDEN_ROUTES.has(pathname);
  useDockPacing(ref, shown);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.history.length > 1) {
      const t = setTimeout(() => setVisible(true), 400);
      return () => clearTimeout(t);
    }
  }, []);

  const goBack = useCallback(() => {
    setLeaving(true);
    setTimeout(() => window.history.back(), 120);
  }, []);

  if (!shown) return null;

  // No title attribute: the visible label or the hover tag already names it,
  // and a native tooltip on top of the tag said "Back" twice.
  return (
    <button
      ref={ref}
      className={`back-button${leaving ? ' is-leaving' : ''}`}
      type="button"
      onClick={goBack}
      data-cuelume-press="tick"
      aria-label="Go back"
    >
      {/* v2.1 chevron, drawn pointing right, turned to point back. */}
      <BrandIcon name="chevron" size={15} style={{ transform: 'rotate(180deg)' }} />
      <span className="back-button-label">Back</span>
    </button>
  );
}
