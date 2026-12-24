import type { Metadata } from 'next';
import '../instrument.css';
import '../engine.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta, SITE_BASE } from '../lib/site-meta';
import { ReportForm } from './report-form';
import { ENGINE_CHECK_COUNT } from '../lib/check-definitions';
import { registry } from '../lib/engine/registry';
import { EngineHead, EngineMethod, EngineNext, GradeLine } from '../lib/engine/engine-page';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// When ?url= is present, explicitly point social images to the dynamic OG route
// with the url param so the grade card renders in link previews.
export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ url?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const rawUrl = typeof params?.url === 'string' ? params.url : '';
  const scoredUrl = rawUrl.trim();

  const base = pageMeta({
    title: 'Design-intelligence report',
    description:
      'Generate a unified design-intelligence report for a URL: contract conformance (14 fidelity and 18 baseline checks), drift, and readiness, with a grade only where a contract is present. No grade without a contract.',
    path: '/report',

    machineSibling: '/contracts/report.json',
    ogTitle: 'Design-intelligence report · Designesy',
    ogDescription:
      'One URL, three engines, one combined score when a contract is present. Contract score, drift and readiness in a single report.',
    twitterDescription: 'Designesy report · designesy.org/report',
  });

  if (scoredUrl) {
    const ogImageUrl = `${SITE_BASE}/report/opengraph-image?url=${encodeURIComponent(scoredUrl)}`;
    const twImageUrl = `${SITE_BASE}/report/twitter-image?url=${encodeURIComponent(scoredUrl)}`;
    return {
      ...base,
      openGraph: {
        ...base.openGraph,
        images: [{ url: ogImageUrl, width: 1200, height: 630, alt: 'Designesy Report: One URL, three engines' }],
      },
      twitter: {
        ...base.twitter,
        images: [{ url: twImageUrl, width: 1200, height: 630, alt: 'Designesy Report: One URL, three engines' }],
      },
    };
  }

  return base;
}

export default async function ReportPage({ searchParams }: { searchParams?: Promise<{ url?: string }> }) {
  const params = await searchParams;
  const initialUrl = typeof params?.url === 'string' ? params.url : '';
  const reg = registry('report');
  const view = (k: 'score' | 'drift' | 'readiness') => {
    const r = registry(k);
    return { checks: r.checks, groups: r.groups, machine: r.machine };
  };

  return (
    <>
      <Topbar scrolled />
      <main id="main-content" data-pagefind-body className="eg" data-pagefind-meta="priority:high">
        <EngineHead
          route="/report"
          name="Report"
          thesis="One URL through three engines: contract conformance, drift, and AI readiness, with a combined grade only when a contract is present."
          facts={['3 engines', `${ENGINE_CHECK_COUNT + 12 + 10} checks`, `${reg.count} synthesis checks`]}
          contract={{ href: '/contracts/report', label: `contract ${reg.version} ${reg.status}` }}
        />

        <ReportForm
          initialUrl={initialUrl}
          registry={{ checks: reg.checks, groups: reg.groups, machine: reg.machine }}
          engines={{ score: view('score'), drift: view('drift'), readiness: view('readiness') }}
        />

        <EngineMethod
          steps={[
            { title: 'Fire three engines', text: 'The contract score, the drift radar and AI readiness, in parallel, each fetching the page itself.' },
            { title: 'Weigh them', text: 'Contract score counts 50%, drift 30%, readiness 20%. All three carry a score only when a contract is present (designesy.org is held to its own); otherwise the checks come back as findings. If one engine returns nothing, the others are re-weighted.' },
            { title: 'Check the report', text: 'Eight synthesis checks confirm every engine ran and, when a contract is present, that no engine sits more than 30 points from the combined score.' },
            { title: 'Grade', text: 'With a contract, the weighted sum, rounded, takes the same letter scale as every engine. A is 90 and up. Without a contract there is no combined score and no grade.' },
          ]}
          formula={
            <>
              <span><b>combined score</b> = round(contract score × 0.5 + drift × 0.3 + readiness × 0.2)</span>
              <GradeLine />
              <span>The combined score and grade appear only when a contract is present. Without one, the three engines return findings and no grade.</span>
              <span>The synthesis checks grade the report itself, apart from the combined score.</span>
            </>
          }
        />

        <EngineNext
          items={[
            { title: 'Open the full audit', desc: 'The score page puts all four engines on one dashboard, with every finding filterable.', route: '/score', carry: true },
            { title: 'Watch the drift share', desc: 'Monitor re-runs the drift radar and compares each run with your first.', route: '/monitor', carry: true },
            { title: 'Fix the readiness share', desc: 'Guardrails writes the DESIGN.md and DTCG tokens an agent looks for.', route: '/guardrails', carry: true },
          ]}
        />
      </main>
      <Footer />
    </>
  );
}
