import type { Metadata } from 'next';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta, SITE_BASE } from '../../lib/site-meta';
import { ScoreReport } from './score-report';
import { ENGINE_SCORED_CHECK_COUNT } from '../../lib/check-definitions';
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
      `Full verification report: ${ENGINE_SCORED_CHECK_COUNT} deterministic checks against the Designesy design system contract, ${CONTRACT_VERSION}.`,
    path: '/score/report',
  });

  if (scoredUrl) {
    // /score/report/og reads ?url= (a metadata image route cannot; app/score/report/og/route.ts).
    const ogImageUrl = `${SITE_BASE}/score/report/og?url=${encodeURIComponent(scoredUrl)}`;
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
            {ENGINE_SCORED_CHECK_COUNT} deterministic checks against the
            Designesy design system contract {CONTRACT_VERSION}. Each check cites the
            contract rule it verifies.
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
