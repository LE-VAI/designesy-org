import type { Metadata } from 'next';
import '../instrument.css';
import '../engine.css';
import './score.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta, SITE_BASE } from '../lib/site-meta';
import { ScoreForm } from './score-form';
import { CONTRACT_VERSION } from '../lib/design-system-contract';
import { BASELINE_IDS, BASELINE_STATIC_MAX } from '../lib/own-contract/baseline';
import { FIDELITY_DEFS, FIDELITY_WEIGHTS, FIDELITY_CEILINGS } from '../lib/own-contract/formula';
import { EngineHead, EngineMethod, EngineNext, GradeLine } from '../lib/engine/engine-page';

// Static /score route — the page body is static and prerendered at build
// time. C1 (plan 3.2): /score moves to the contract-first flow. The score bar
// (ScoreForm) is the same component the home hero renders: the URL plus "Add
// your contract" (paste, upload or link a DESIGN.md or DTCG file), the two
// readouts, and the no-contract findings when no contract was sent. Drift,
// readiness and guardrails keep their own pages (/drift, /readiness,
// /guardrails); verify-form.tsx is left in place, unused, for a later sweep.
//
// Only generateMetadata is dynamic (it reads searchParams to set the OG image
// for ?url= deep links); the page body stays static. When ?url= is present the
// explicit og:image points at /score/og?url= (app/score/og/route.ts), which
// draws the contract result for designesy.org and the no-contract card for
// every other host, never a letter for a site with no contract.
export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ url?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const rawUrl = typeof params?.url === 'string' ? params.url : '';
  const scoredUrl = rawUrl.trim();

  const base = pageMeta({
    title: 'Score',
    description:
      `Score a live page against your own DESIGN.md or DTCG design tokens: ${FIDELITY_DEFS.length} fidelity checks against your contract and ${BASELINE_IDS.length} baseline checks every page is held to. No login.`,
    path: '/score',
    ogTitle: 'Score against a contract · Designesy',
    ogDescription: `${FIDELITY_DEFS.length} fidelity checks against your contract plus ${BASELINE_IDS.length} baseline checks every page is held to. A site with no contract gets its baseline findings and no grade.`,
  });

  // When a URL is being scored, point social images at the dynamic OG route
  // (v=2: the C1 card, never a cached pre-C1 grade for an outside site).
  if (scoredUrl) {
    const ogImageUrl = `${SITE_BASE}/score/og?url=${encodeURIComponent(scoredUrl)}&v=2`;
    const twImageUrl = ogImageUrl;
    return {
      ...base,
      openGraph: {
        ...base.openGraph,
        images: [{ url: ogImageUrl, width: 1200, height: 630, alt: 'Designesy contract score' }],
      },
      twitter: {
        ...base.twitter,
        images: [{ url: twImageUrl, width: 1200, height: 630, alt: 'Designesy contract score' }],
      },
    };
  }

  return base;
}

export default function ScorePage() {
  const weights = Object.entries(FIDELITY_WEIGHTS).sort((a, b) => b[1] - a[1]);
  const cap = (id: string) => FIDELITY_CEILINGS.find((c) => c.check === id)?.cap;

  return (
    <>
      <Topbar scrolled />
      <main id="main-content" data-pagefind-body className="eg eg--score" data-pagefind-meta="priority:high">
        <EngineHead
          route="/score"
          name="Score against a contract"
          thesis={`Check a live page against your own DESIGN.md or DTCG design tokens. Fidelity reads your contract, baseline reads none, and the two numbers are never blended. A site that sends no contract gets its ${BASELINE_IDS.length} baseline findings and no grade.`}
          facts={[`${FIDELITY_DEFS.length} fidelity checks`, `${BASELINE_IDS.length} baseline checks`, 'DESIGN.md or DTCG', 'no login']}
          contract={{ href: '/contracts/design-system', label: `contract ${CONTRACT_VERSION}` }}
        />

        {/* The score bar keeps the contract-first landing layout (/score/lovable,
            /score/bolt, /score/v0): inside a doctrine section the 680px column
            cap is lifted and, from 64rem, the bar, the notices and Recent
            scores end on the 7-line, with a graded result taking the full
            section as list plus inspector. Plain inside main.eg the form was
            held to 680px (edge contract E6/E2). */}
        <section className="doctrine-section">
          <ScoreForm />
        </section>

        <EngineMethod
          steps={[
            { title: 'Add your contract', text: 'Paste, upload or link a DESIGN.md or a DTCG tokens file. A site that publishes its own DESIGN.md has it filled in.' },
            { title: 'Find your tokens', text: "Each declared value is looked for in the page's HTML and CSS, by value and by CSS variable name. A token map joins names that differ." },
            { title: 'Score two numbers', text: `Fidelity from the ${FIDELITY_DEFS.length} checks that read your contract. Baseline from the ${BASELINE_IDS.length} checks that read no contract. Each stands on its own and they are never blended.` },
            { title: 'Keep nothing', text: 'Your contract is discarded after the run; only anonymous usage counts remain. A site that sends no contract gets the baseline findings and no grade.' },
          ]}
          formula={
            <>
              <span>
                <b>fidelity</b> = {weights.map(([k, w]) => `${k} ${w}`).join(' · ')}
              </span>
              <GradeLine />
              <span>
                Fidelity caps at {cap('f09')} on a failing contrast pair and at {cap('f10')} on a failing primary action pair. Baseline scores its web checks out of {BASELINE_STATIC_MAX}; checks that need a browser run are left out.
              </span>
            </>
          }
        />

        <EngineNext
          items={[
            { title: 'Read the contract behind the checks', desc: `The ${CONTRACT_VERSION} design system contract, with every rule the ${BASELINE_IDS.length} baseline checks enforce.`, route: '/contracts/design-system' },
            { title: 'Read how a score is made', desc: 'Every check, its weight and the math behind the grade.', route: '/methodology' },
            { title: 'Open the contract bench', desc: 'The full contract run: both check lists, the coverage meter and a re-runnable receipt.', route: '/score/contract' },
          ]}
        />
      </main>
      <Footer />
    </>
  );
}
