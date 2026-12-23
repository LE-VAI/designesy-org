import type { Metadata } from 'next';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta, SITE_BASE } from '../../lib/site-meta';
import { ScoreReport } from './score-report';
import { BASELINE_IDS } from '../../lib/own-contract/baseline';
import { FIDELITY_DEFS } from '../../lib/own-contract/formula';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// Same pattern as /score/page.tsx — when ?url= is present, explicitly point
// social images to the dynamic OG route with the url param so the grade card
// renders in link previews instead of the default static card.
export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ url?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const rawUrl = typeof params?.url === 'string' ? params.url : '';
  const scoredUrl = rawUrl.trim();

  const base = pageMeta({
    title: 'Score Report',
    description:
      `Page report: ${FIDELITY_DEFS.length} fidelity checks against your own DESIGN.md or DTCG tokens and ${BASELINE_IDS.length} baseline checks every page is held to. No grade without a contract.`,
    path: '/score/report',
  });

  if (scoredUrl) {
    // /score/report/og reads ?url= (a metadata image route cannot; app/score/report/og/route.ts).
    const ogImageUrl = `${SITE_BASE}/score/report/og?url=${encodeURIComponent(scoredUrl)}&v=2`;
    const twImageUrl = ogImageUrl;
    return {
      ...base,
      openGraph: {
        ...base.openGraph,
        images: [{ url: ogImageUrl, width: 1200, height: 630, alt: 'Designesy Score Report: Full verification report' }],
      },
      twitter: {
        ...base.twitter,
        images: [{ url: twImageUrl, width: 1200, height: 630, alt: 'Designesy Score Report: Full verification report' }],
      },
    };
  }

  return base;
}

export default async function ScoreReportPage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string }>;
}) {
  const params = await searchParams;
  const initialUrl = params?.url || '';

  return (
    <>
      <Topbar scrolled />
      <main id="main-content" data-pagefind-body className="site-shell">
        <section className="section report-page-hero">
          <p className="eyebrow">Verification Report</p>
          <h1
            className=" doctrine-heading"
            data-scramble
          >
            {initialUrl ? `Report: ${initialUrl}` : 'Score Report'}
          </h1>
          <p className="lede">
            {FIDELITY_DEFS.length} fidelity checks against your own DESIGN.md or DTCG tokens, and{' '}
            {BASELINE_IDS.length} baseline checks every page is held to under the {CONTRACT_VERSION}{' '}
            design system contract. A site with no contract gets its baseline findings and no grade.
          </p>
        </section>
        <section className="section report-page-body">
          <ScoreReport initialUrl={initialUrl} />
        </section>
      </main>
      <Footer />
    </>
  );
}
