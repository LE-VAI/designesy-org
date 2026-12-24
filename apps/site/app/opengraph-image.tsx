import { BASELINE_IDS } from './lib/own-contract/baseline';
import { FIDELITY_IDS } from './lib/own-contract/formula';
import { renderOgCard } from './lib/og-card';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Designesy: AI makes execution free. We make execution provable.';

// Same claim as the homepage hero (app/page.tsx HERO_HEADLINE) so a shared link
// and the page it opens say the same thing.
export default function OpenGraphImage() {
  return renderOgCard({
    eyebrow: 'The design standard, verified live',
    title: 'AI makes execution free. We make execution provable.',
    lede: `Check a live page against its own design contract. ${FIDELITY_IDS.length} fidelity checks, ${BASELINE_IDS.length} baseline checks, a receipt you can re-run.`,
    path: 'designesy.org',
    kind: 'default',
  });
}
