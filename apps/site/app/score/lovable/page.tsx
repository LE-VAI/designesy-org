import type { Metadata } from 'next';
import { pageMeta } from '../../lib/site-meta';
import { TargetLanding } from '../target-landing';
import { BASELINE_IDS } from '../../lib/own-contract/baseline';
import { FIDELITY_DEFS } from '../../lib/own-contract/formula';

// ISR - static content that revalidates hourly
export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: 'Score your Lovable site',
  description:
    `Score a Lovable-built site against your own DESIGN.md or DTCG design tokens: ${FIDELITY_DEFS.length} fidelity checks and ${BASELINE_IDS.length} baseline checks, no login.`,
  path: '/score/lovable',
  ogTitle: 'Score your Lovable site · Designesy',
  ogDescription:
    `Check a Lovable-built site against your own contract: ${FIDELITY_DEFS.length} fidelity checks and ${BASELINE_IDS.length} web baseline checks, each scored on its own.`,
  twitterDescription: 'Score your Lovable site · designesy.org/score/lovable',
});

export default function ScoreLovablePage() {
  const total = FIDELITY_DEFS.length + BASELINE_IDS.length;
  return (
    <TargetLanding
      platform="Lovable"
      slug="lovable"
      eyebrow="Score · Lovable"
      headline="Score your Lovable site"
      lede={`Add your contract. Check your Lovable site against it: ${FIDELITY_DEFS.length} fidelity checks, ${BASELINE_IDS.length} baseline checks.`}
      body={`Lovable ships quick prototypes. Paste your Lovable-built URL and add your own DESIGN.md or DTCG tokens: the engine runs ${FIDELITY_DEFS.length} fidelity checks against your contract and ${BASELINE_IDS.length} baseline checks that read no contract, ${total} checks in all. A site without a contract gets the baseline findings and no grade.`}
    />
  );
}
