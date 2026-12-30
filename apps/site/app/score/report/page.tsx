import type { Metadata } from 'next';
import '../../instrument.css';
import '../../engine.css';
import './score-report.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { RouteLink } from '../../lib/route-link';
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

/** The host a report is for, as the page's title. Parsed, so the title is
    never the raw query value; a value that does not parse leaves the page
    its own name. */
function reportHost(raw: string): string | null {
  const clean = raw.trim();
  if (!clean) return null;
  try {
    return new URL(/^https?:\/\//i.test(clean) ? clean : `https://${clean}`).hostname || null;
  } catch {
    return null;
  }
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
      <Topbar />
      <main id="main-content" data-pagefind-body className="eg score-report">
        <header className="eg-head">
          <div className="eg-path">
            <span>
              designesy.org<b>/score/report</b>
            </span>
            <span>{`${FIDELITY_DEFS.length} fidelity checks`}</span>
            <span>{`${BASELINE_IDS.length} baseline checks`}</span>
            <span>no login</span>
            <span>
              <RouteLink href="/contracts/design-system">{`contract ${CONTRACT_VERSION}`}</RouteLink>
            </span>
          </div>
          <h1 className="eg-title">{reportHost(initialUrl) ?? 'Score report'}</h1>
          <p className="eg-thesis">
            {`${FIDELITY_DEFS.length} fidelity checks against your own DESIGN.md or DTCG tokens, and ${BASELINE_IDS.length} baseline checks every page is held to under the ${CONTRACT_VERSION} design system contract. A site with no contract gets its baseline findings and no grade.`}
          </p>
        </header>
        <section className="report-body" aria-label="Score report">
          <ScoreReport initialUrl={initialUrl} />
        </section>
      </main>
      <Footer />
    </>
  );
}
