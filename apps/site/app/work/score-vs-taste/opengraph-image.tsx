import { renderOgCard } from '../../lib/og-card';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Designesy Work: 100% Score vs. 22% Taste case study';

export default function OpenGraphImage() {
  return renderOgCard({
    eyebrow: 'Work',
    title: '100% Score vs. 22% Taste',
    lede: 'F 20.8 to A 91.9. Twelve computed-DOM craft checks and rebuilding designesy.org on four rails.',
    path: 'designesy.org/work/score-vs-taste',
    kind: 'review',
    badge: 'F to A',
  });
}
