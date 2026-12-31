import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './drift.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { ENGINE_CHECK_COUNT } from '../lib/check-definitions';
import { registry } from '../lib/engine/registry';
import { DriftForm, DriftNextSteps } from './drift-form';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = pageMeta({
  title: 'Drift radar',
  description:
    'Check a URL for AI-generated UI drift: 12 checks detect token fabrication, value variance, and off-contract patterns, read deterministically from compiled CSS. A contract runs the Strict checks with a grade.',
  path: '/drift',

  machineSibling: '/contracts/drift.json',
  ogTitle: 'Drift radar · Designesy',
  ogDescription:
    'Detect AI-generated UI drift: 12 deterministic checks against compiled CSS.',
  twitterDescription: 'Designesy drift radar · designesy.org/drift',
});

const STEPS = [
  {
    title: 'Fetch the page',
    text: 'The HTML at the URL, then every stylesheet it links, plus inline style blocks.',
  },
  {
    title: 'Read the system',
    text: 'Every custom property declared, every var() reference, and each value set for color, spacing, radius, shadow and timing.',
  },
  {
    title: 'Run 12 checks',
    text: 'Four ask whether the tokens resolve. Eight ask whether the values cluster on a few steps.',
  },
  {
    title: 'Run contract mode',
    text: 'With a contract, pass counts 1, warn 0.5, fail 0, and skipped checks leave the count. A is 90 and up. Without a contract the checks come back as findings.',
  },
];

export default async function DriftPage({ searchParams }: { searchParams?: Promise<{ url?: string }> }) {
  const params = await searchParams;
  const initialUrl = typeof params?.url === 'string' ? params.url : '';
  const reg = registry('drift');

  return (
    <>
      <Topbar />
      <main
        id="main-content"
        data-pagefind-body
        data-pagefind-meta="priority:high"
        className="wb-page drf-page"
      >
        <section className="wb-hero">
          <div className="wb-label">
            {`/drift · ${reg.count} checks · compiled CSS · static analysis`}
          </div>
          <h1 className="wb-h1">Drift radar</h1>
          <p className="wb-lede">
            Catch a UI drifting off its own system: token names that resolve to nothing, and values that stop clustering on a scale. Built for interfaces an AI model wrote in one session and edited in the next.
          </p>
          <div className="wb-actions">
            <a href="#drift-scanner" className="wb-btn wb-btn--primary">
              Scan a URL
            </a>
            <Link href="/contracts/drift" className="wb-btn wb-btn--secondary">
              {`Contract ${reg.version} ${reg.status}`}
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="Drift radar overview">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Checks</p>
              <p className="wb-figure">{reg.count}</p>
              <p className="wb-note">Four check resolution; eight check value clustering.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Input</p>
              <p className="wb-figure">Compiled CSS</p>
              <p className="wb-note">Linked stylesheets plus inline style blocks. Static analysis with no browser or login.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Grading</p>
              <p className="wb-figure">Contract-bound</p>
              <p className="wb-note">Without a contract the checks come back as findings.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Contract</p>
              <p className="wb-figure">{reg.version}</p>
              <p className="wb-note">{`Status: ${reg.status}. Machine schema published at ${reg.machine}.`}</p>
            </div>
          </div>
        </section>

        <section id="drift-scanner" className="wb-section drf-anchor" aria-labelledby="drift-scanner-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="drift-scanner-h">
              Run a drift scan
            </h2>
            <p className="wb-note">
              Enter any public URL to inspect its compiled CSS across all 12 checks. Attach a DESIGN.md or DTCG token file to grade it in contract mode.
            </p>
          </div>
          <DriftForm
            initialUrl={initialUrl}
            registry={{ checks: reg.checks, groups: reg.groups, machine: reg.machine }}
          />
        </section>

        <section className="wb-section" aria-labelledby="drift-method-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="drift-method-h">
              Method
            </h2>
            <p className="wb-note">
              Deterministic extraction and evaluation of custom properties and raw CSS values.
            </p>
          </div>
          <ol className="wb-grid-4 drf-steps">
            {STEPS.map((step, idx) => (
              <li key={step.title} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-label drf-step-num">{String(idx + 1).padStart(2, '0')}</p>
                <h3 className="wb-h3">{step.title}</h3>
                <p className="wb-note">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="wb-grid-2 drf-readout">
            <div className="wb-cell">
              <p className="wb-label">Scoring formula</p>
              <ul className="drf-formula-list">
                <li className="wb-prose">
                  <strong>score</strong> = (pass + warn × 0.5) ÷ checks scored × 100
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
              <p className="wb-note">Static analysis of compiled CSS: no browser, no login.</p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="drift-next-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="drift-next-h">
              Next steps
            </h2>
            <p className="wb-note">
              After scanning a URL, links to sibling engines carry that address forward.
            </p>
          </div>
          <DriftNextSteps
            engineCheckCount={ENGINE_CHECK_COUNT}
            driftCount={reg.count}
            contractVersion={reg.version}
            contractStatus={reg.status}
          />
        </section>

        <section className="wb-section" aria-label="Contract reference">
          <div className="wb-closing">
            <p className="wb-prose">
              Drift radar implements the published{' '}
              <Link href="/contracts/drift" className="wb-link">
                {`drift contract ${reg.version}`}
              </Link>
              . Agents and scripts can read the exact check definitions directly from the machine export.
            </p>
            <div className="wb-actions">
              <a href={reg.machine} className="wb-btn wb-btn--secondary">
                {`Open ${reg.machine}`}
              </a>
              <Link href="/contracts/drift" className="wb-btn wb-btn--ghost">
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
