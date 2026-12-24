import type { Metadata } from 'next';
import { pageMeta } from '../../lib/site-meta';
import { TargetLanding } from '../target-landing';
import { BASELINE_IDS } from '../../lib/own-contract/baseline';
import { FIDELITY_DEFS } from '../../lib/own-contract/formula';

// ISR - static content that revalidates hourly
export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: 'Score your v0 site',
  description:
    `Score a v0-built site against your own DESIGN.md or DTCG design tokens: ${FIDELITY_DEFS.length} fidelity checks and ${BASELINE_IDS.length} baseline checks, no login.`,
  path: '/score/v0',
  ogTitle: 'Score your v0 site · Designesy',
  ogDescription:
    `Check a v0-built site against your own contract: ${FIDELITY_DEFS.length} fidelity checks and ${BASELINE_IDS.length} web baseline checks, each scored on its own.`,
  twitterDescription: 'Score your v0 site · designesy.org/score/v0',
});

export default function ScoreV0Page() {
  const total = FIDELITY_DEFS.length + BASELINE_IDS.length;
  return (
    <TargetLanding
      platform="v0"
      slug="v0"
      eyebrow="Score · v0"
      headline="Score your v0 site"
      lede={`Add your contract. Check your v0 site against it: ${FIDELITY_DEFS.length} fidelity checks, ${BASELINE_IDS.length} baseline checks.`}
      body={`v0 generates production React. Paste your v0-built URL and add your own DESIGN.md or DTCG tokens: the engine runs ${FIDELITY_DEFS.length} fidelity checks against your contract and ${BASELINE_IDS.length} baseline checks that read no contract, ${total} checks in all. A site without a contract gets the baseline findings and no grade.`}
    />
  );
}
