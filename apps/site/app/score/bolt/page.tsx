import type { Metadata } from 'next';
import { pageMeta } from '../../lib/site-meta';
import { TargetLanding } from '../target-landing';
import { BASELINE_IDS } from '../../lib/own-contract/baseline';
import { FIDELITY_DEFS } from '../../lib/own-contract/formula';

// ISR - static content that revalidates hourly
export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: 'Score your Bolt site',
  description:
    `Score a Bolt-built site against your own DESIGN.md or DTCG design tokens: ${FIDELITY_DEFS.length} fidelity checks and ${BASELINE_IDS.length} baseline checks, no login.`,
  path: '/score/bolt',
  ogTitle: 'Score your Bolt site · Designesy',
  ogDescription:
    `Check a Bolt-built site against your own contract: ${FIDELITY_DEFS.length} fidelity checks and ${BASELINE_IDS.length} web baseline checks, each scored on its own.`,
  twitterDescription: 'Score your Bolt site · designesy.org/score/bolt',
});

export default function ScoreBoltPage() {
  const total = FIDELITY_DEFS.length + BASELINE_IDS.length;
  return (
    <TargetLanding
      platform="Bolt"
      slug="bolt"
      eyebrow="Score · Bolt"
      headline="Score your Bolt site"
      lede={`Add your contract. Check your Bolt site against it: ${FIDELITY_DEFS.length} fidelity checks, ${BASELINE_IDS.length} baseline checks.`}
      body={`Bolt ships full-stack apps from prompts. Paste your Bolt-built URL and add your own DESIGN.md or DTCG tokens: the engine runs ${FIDELITY_DEFS.length} fidelity checks against your contract and ${BASELINE_IDS.length} baseline checks that read no contract, ${total} checks in all. A site without a contract gets the baseline findings and no grade.`}
    />
  );
}
