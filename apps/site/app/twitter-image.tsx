import { BASELINE_IDS } from './lib/own-contract/baseline';
import { FIDELITY_IDS } from './lib/own-contract/formula';
import { renderOgCard } from './lib/og-card';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Designesy: AI makes execution free. We make execution provable.';

// Mirrors the root share card (opengraph-image.tsx) so a link previews the same
// claim on every network. It previously carried the retired tagline "Design
// intelligence infrastructure".
export default function TwitterImage() {
  return renderOgCard({
    eyebrow: 'The design standard, verified live',
    title: 'AI makes execution free. We make execution provable.',
    lede: `Check a live page against its own design contract. ${FIDELITY_IDS.length} fidelity checks, ${BASELINE_IDS.length} baseline checks, a receipt you can re-run.`,
    path: 'designesy.org',
    kind: 'default',
  });
}
