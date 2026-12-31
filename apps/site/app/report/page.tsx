import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './report.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta, SITE_BASE } from '../lib/site-meta';
import { ReportForm, ReportNextSteps } from './report-form';
import { ENGINE_CHECK_COUNT } from '../lib/check-definitions';
import { registry } from '../lib/engine/registry';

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

const STEPS = [
  {
    title: 'Fire three engines',
    text: 'The contract score, the drift radar and AI readiness, in parallel, each fetching the page itself.',
  },
  {
    title: 'Weigh them',
    text: 'Contract score counts 50%, drift 30%, readiness 20%. All three carry a score only when a contract is present (designesy.org is held to its own); otherwise the checks come back as findings. If one engine returns nothing, the others are re-weighted.',
  },
  {
    title: 'Check the report',
    text: 'Eight synthesis checks confirm every engine ran and, when a contract is present, that no engine sits more than 30 points from the combined score.',
  },
  {
    title: 'Grade',
    text: 'With a contract, the weighted sum, rounded, takes the same letter scale as every engine. A is 90 and up. Without a contract there is no combined score and no grade.',
  },
];

export default async function ReportPage({ searchParams }: { searchParams?: Promise<{ url?: string }> }) {
  const params = await searchParams;
  const initialUrl = typeof params?.url === 'string' ? params.url : '';
  const reg = registry('report');
  const view = (k: 'score' | 'drift' | 'readiness') => {
    const r = registry(k);
    return { checks: r.checks, groups: r.groups, machine: r.machine };
  };
  const scoreView = view('score');
  const driftView = view('drift');
  const readinessView = view('readiness');
  const totalEngineChecks = ENGINE_CHECK_COUNT + driftView.checks.length + readinessView.checks.length;

  return (
    <>
      <Topbar />
      <main
        id="main-content"
        data-pagefind-body
        data-pagefind-meta="priority:high"
        className="wb-page rpt-page"
      >
        <section className="wb-hero">
          <div className="wb-label">
            {`/report · 3 engines · ${totalEngineChecks} checks · ${reg.count} synthesis checks`}
          </div>
          <h1 className="wb-h1">Report</h1>
          <p className="wb-lede">
            One URL through three engines: contract conformance, drift, and AI readiness, with a combined grade only when a contract is present.
          </p>
          <div className="wb-actions">
            <a href="#report-builder" className="wb-btn wb-btn--primary">
              Build a report
            </a>
            <Link href="/contracts/report" className="wb-btn wb-btn--secondary">
              {`Contract ${reg.version} ${reg.status}`}
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="Report overview">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Engines combined</p>
              <p className="wb-figure">3</p>
              <p className="wb-note">Contract score (50%), drift radar (30%), and AI readiness (20%) run in parallel.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Checks aggregated</p>
              <p className="wb-figure">{totalEngineChecks}</p>
              <p className="wb-note">{`${ENGINE_CHECK_COUNT} score, ${driftView.checks.length} drift, and ${readinessView.checks.length} readiness checks collected into one report.`}</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Synthesis checks</p>
              <p className="wb-figure">{reg.count}</p>
              <p className="wb-note">Verify every engine ran and stayed coherent with the combined score.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Contract</p>
              <p className="wb-figure">{reg.version}</p>
              <p className="wb-note">{`Status: ${reg.status}. Machine schema published at ${reg.machine}.`}</p>
            </div>
          </div>
        </section>

        <section id="report-builder" className="wb-section rpt-anchor" aria-labelledby="report-builder-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="report-builder-h">
              Build a report
            </h2>
            <p className="wb-note">
              Enter any public URL to run all three engines in parallel. designesy.org is held to its own contract; other hosts return findings with no grade.
            </p>
          </div>
          <ReportForm
            initialUrl={initialUrl}
            registry={{ checks: reg.checks, groups: reg.groups, machine: reg.machine }}
            engines={{ score: scoreView, drift: driftView, readiness: readinessView }}
          />
        </section>

        <section className="wb-section" aria-labelledby="report-method-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="report-method-h">
              Method
            </h2>
            <p className="wb-note">
              Parallel execution and weighted synthesis across three independent engines.
            </p>
          </div>
          <ol className="wb-grid-4">
            {STEPS.map((step, idx) => (
              <li key={step.title} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-label rpt-step-num">{String(idx + 1).padStart(2, '0')}</p>
                <h3 className="wb-h3">{step.title}</h3>
                <p className="wb-note">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="wb-grid-2 rpt-readout">
            <div className="wb-cell">
              <p className="wb-label">Scoring formula</p>
              <ul className="rpt-formula-list">
                <li className="wb-prose">
                  <strong>combined score</strong> = round(contract score × 0.5 + drift × 0.3 + readiness × 0.2)
                </li>
                <li className="wb-note">
                  A ≥ 90 · B ≥ 80 · C ≥ 70 · D ≥ 60 · F below
                </li>
              </ul>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Scope and limits</p>
              <p className="wb-prose">
                The combined score and grade appear only when a contract is present. Without one, the three engines return findings and no grade.
              </p>
              <p className="wb-note">The synthesis checks grade the report itself, apart from the combined score.</p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="report-next-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="report-next-h">
              Next steps
            </h2>
            <p className="wb-note">
              After building a report, links to sibling engines carry that address forward.
            </p>
          </div>
          <ReportNextSteps
            contractVersion={reg.version}
            contractStatus={reg.status}
          />
        </section>

        <section className="wb-section" aria-label="Contract reference">
          <div className="wb-closing">
            <p className="wb-prose">
              Report implements the published{' '}
              <Link href="/contracts/report" className="wb-link">
                {`report contract ${reg.version}`}
              </Link>
              . Agents and scripts can read the exact check definitions directly from the machine export.
            </p>
            <div className="wb-actions">
              <a href={reg.machine} className="wb-btn wb-btn--secondary">
                {`Open ${reg.machine}`}
              </a>
              <Link href="/contracts/report" className="wb-btn wb-btn--ghost">
                Read the contract
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
