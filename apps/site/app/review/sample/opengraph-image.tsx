import { renderOgCard } from '../../lib/og-card';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Designesy Sample Review';

export default function OpenGraphImage() {
  return renderOgCard({
    eyebrow: 'Review · Sample deliverable',
    title: 'Sample Review',
    lede: `Contract ${CONTRACT_VERSION} plus live-DOM checks, eight review dimensions, and patch diffs measured on December 20, 2026.`,
    path: 'designesy.org/review/sample',
    kind: 'review',
    badge: 'Sample',
  });
}
