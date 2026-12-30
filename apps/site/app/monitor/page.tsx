import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './monitor.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { registry } from '../lib/engine/registry';
import { MonitorForm, MonitorNextSteps } from './monitor-form';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = pageMeta({
  title: 'Drift monitor',
  description:
    'Monitor a URL for design drift over time: each run is kept as a snapshot in your browser and compared with your first run and your last. 10 governance checks plus the 12 drift checks on every run. A contract runs the checks with a score and a grade.',
  path: '/monitor',
  machineSibling: '/contracts/monitor.json',
  ogTitle: 'Drift monitor · Designesy',
  ogDescription:
    'Re-run a URL against its contract and compare each run with your first and your last: score deltas, trend slopes, new violations and token mutations. Without a contract the checks come back as findings.',
  twitterDescription: 'Designesy drift monitor · designesy.org/monitor',
});

const STEPS = [
  {
    title: 'Run the drift radar',
    text: 'The same 12 checks as the drift radar, on the live page.',
  },
  {
    title: 'Load your history',
    text: 'Earlier snapshots of this URL, read from this browser and sent with the run.',
  },
  {
    title: 'Run contract mode',
    text: 'With a contract, compare against the first run and the last: score, three-run trend, new failures, the token set and the contract version. Without one the score checks do not apply and the rest come back as findings.',
  },
  {
    title: 'Alert',
    text: 'A drop in score past the threshold raises an alert, shown with the run. Without a contract, new failures and large token changes raise alerts.',
  },
];

export default async function MonitorPage({ searchParams }: { searchParams?: Promise<{ url?: string }> }) {
  const params = await searchParams;
  const initialUrl = typeof params?.url === 'string' ? params.url : '';
  const reg = registry('monitor');
  const drift = registry('drift');

  return (
    <>
      <Topbar />
      <main
        id="main-content"
        data-pagefind-body
        data-pagefind-meta="priority:high"
        className="wb-page mon-page"
      >
        <section className="wb-hero">
          <div className="wb-label">
            {`/monitor · ${reg.count} governance checks · ${drift.count} drift checks a run · history in your browser`}
          </div>
          <h1 className="wb-h1">Drift monitor</h1>
          <p className="wb-lede">
            Track a URL for drift over time. Each run you start is kept as a snapshot in your browser and sent with the next run, which is compared with your first run and your last, so a regression shows up on the run it lands.
          </p>
          <p className="wb-note">
            Nothing is scheduled, and the server keeps no history of its own. Snapshots stay in this browser: up to 50 runs per URL.
          </p>
          <div className="wb-actions">
            <a href="#monitor-watch" className="wb-btn wb-btn--primary">
              Run a check
            </a>
            <Link href="/contracts/monitor" className="wb-btn wb-btn--secondary">
              {`Contract ${reg.version} ${reg.status}`}
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="Drift monitor overview">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Governance checks</p>
              <p className="wb-figure">{reg.count}</p>
              <p className="wb-note">Watch cadence, trend slope, regressions, and token mutations.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Drift checks per run</p>
              <p className="wb-figure">{drift.count}</p>
              <p className="wb-note">The same 12 drift radar checks executed on every snapshot.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Browser storage</p>
              <p className="wb-figure">50 runs</p>
              <p className="wb-note">Snapshots stay in this browser only. The server stores no history.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Contract</p>
              <p className="wb-figure">{reg.version}</p>
              <p className="wb-note">{`Status: ${reg.status}. Machine schema published at ${reg.machine}.`}</p>
            </div>
          </div>
        </section>

        <section id="monitor-watch" className="wb-section mon-anchor" aria-labelledby="monitor-watch-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="monitor-watch-h">
              Check a URL for drift over time
            </h2>
            <p className="wb-note">
              Enter any public URL to record a snapshot and inspect all 10 governance checks alongside the 12 drift checks. Attach a DESIGN.md or DTCG token file to grade it in contract mode.
            </p>
          </div>
          <MonitorForm
            initialUrl={initialUrl}
            registry={{ checks: reg.checks, groups: reg.groups, machine: reg.machine }}
            drift={{ checks: drift.checks, groups: drift.groups, machine: drift.machine }}
          />
        </section>

        <section className="wb-section" aria-labelledby="monitor-method-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="monitor-method-h">
              Method
            </h2>
            <p className="wb-note">
              Four stages run on each manual snapshot using history kept in this browser.
            </p>
          </div>
          <ol className="wb-grid-4 mon-steps">
            {STEPS.map((step, idx) => (
              <li key={step.title} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-label mon-step-num">{String(idx + 1).padStart(2, '0')}</p>
                <h3 className="wb-h3">{step.title}</h3>
                <p className="wb-note">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="wb-grid-2 mon-readout">
            <div className="wb-cell">
              <p className="wb-label">Scoring formula</p>
              <ul className="mon-formula-list">
                <li className="wb-prose">
                  <strong>governance</strong> = (pass + warn × 0.5) ÷ scored checks × 100
                </li>
                <li className="wb-note">
                  A ≥ 90 · B ≥ 80 · C ≥ 70 · D ≥ 60 · F below
                </li>
              </ul>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Scope and limits</p>
              <p className="wb-prose">
                Score and grade apply in contract mode: designesy.org always, or any site that sends a contract. Without one the checks are findings.
              </p>
              <p className="wb-note">Snapshots stay in this browser: 50 runs per URL.</p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="monitor-next-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="monitor-next-h">
              Next steps
            </h2>
            <p className="wb-note">
              After checking a URL, links to sibling tools carry that address forward.
            </p>
          </div>
          <MonitorNextSteps
            monitorCount={reg.count}
            driftCount={drift.count}
            contractVersion={reg.version}
            contractStatus={reg.status}
          />
        </section>

        <section className="wb-section" aria-label="Contract reference">
          <div className="wb-closing">
            <p className="wb-prose">
              Drift monitor implements the published{' '}
              <Link href="/contracts/monitor" className="wb-link">
                {`monitor contract ${reg.version}`}
              </Link>
              . Agents and scripts can read the exact check definitions directly from the machine export.
            </p>
            <div className="wb-actions">
              <a href={reg.machine} className="wb-btn wb-btn--secondary">
                {`Open ${reg.machine}`}
              </a>
              <Link href="/contracts/monitor" className="wb-btn wb-btn--ghost">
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
