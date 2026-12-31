import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './readiness.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { ENGINE_CHECK_COUNT } from '../lib/check-definitions';
import { registry } from '../lib/engine/registry';
import { ReadinessForm, ReadinessNextSteps } from './readiness-form';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = pageMeta({
  title: 'AI Readiness check',
  description:
    'Check a URL for design-system AI readiness: 10 checks probe for machine-readable tokens, llms.txt, agent.json, MCP endpoint, DESIGN.md, sitemap, robots.txt, and social meta. A contract runs the checks with a score and a grade. The 6th maturity axis, automated.',
  path: '/readiness',

  machineSibling: '/contracts/readiness.json',
  ogTitle: 'AI Readiness check · Designesy',
  ogDescription:
    'Is your design system the default context AI tools build from? 10 automated checks. A contract runs them with a grade.',
  twitterDescription: 'Designesy AI readiness · designesy.org/readiness',
});

const STEPS = [
  {
    title: 'Find the origin',
    text: 'Every probe runs against the site root, whatever page the URL names.',
  },
  {
    title: 'Probe 9 locations',
    text: 'Common paths for each file, a tools/list call to the MCP endpoint, and the page head for share tags.',
  },
  {
    title: 'Run 10 checks',
    text: 'Found passes. Found in a shape agents read poorly, or larger than the 4 MiB read limit, warns. Missing fails.',
  },
  {
    title: 'Run contract mode',
    text: 'With a contract, pass counts 1, warn 0.5, fail 0, over all 10 checks, and A is 90 and up. Without a contract the checks come back as findings.',
  },
];

export default async function ReadinessPage({ searchParams }: { searchParams?: Promise<{ url?: string }> }) {
  const params = await searchParams;
  const initialUrl = typeof params?.url === 'string' ? params.url : '';
  const reg = registry('readiness');
  const locationCount = new Set(reg.checks.map((c) => c.path ?? c.id)).size;

  return (
    <>
      <Topbar />
      <main
        id="main-content"
        data-pagefind-body
        data-pagefind-meta="priority:high"
        className="wb-page rdn-page"
      >
        <section className="wb-hero">
          <div className="wb-label">
            {`/readiness · ${reg.count} checks · ${locationCount} locations · HTTP probes`}
          </div>
          <h1 className="wb-h1">AI readiness</h1>
          <p className="wb-lede">
            What an AI agent can read about your design system before it builds anything: token files, plain-text briefs, discovery documents and a tool endpoint, probed at the site&apos;s origin.
          </p>
          <div className="wb-actions">
            <a href="#readiness-prober" className="wb-btn wb-btn--primary">
              Probe a URL
            </a>
            <Link href="/contracts/readiness" className="wb-btn wb-btn--secondary">
              {`Contract ${reg.version} ${reg.status}`}
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="AI readiness overview">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Checks</p>
              <p className="wb-figure">{reg.count}</p>
              <p className="wb-note">Machine files, briefs, discovery documents, and tool endpoints.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Locations probed</p>
              <p className="wb-figure">{locationCount}</p>
              <p className="wb-note">HTTP GET and HEAD probes from our server with no browser or login.</p>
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

        <section id="readiness-prober" className="wb-section rdn-anchor" aria-labelledby="readiness-prober-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="readiness-prober-h">
              Run a readiness probe
            </h2>
            <p className="wb-note">
              Enter any public URL to probe its origin across all 10 checks. Attach a DESIGN.md or DTCG token file to grade it in contract mode.
            </p>
          </div>
          <ReadinessForm
            initialUrl={initialUrl}
            registry={{ checks: reg.checks, groups: reg.groups, machine: reg.machine }}
          />
        </section>

        <section className="wb-section" aria-labelledby="readiness-method-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="readiness-method-h">
              Method
            </h2>
            <p className="wb-note">
              Direct HTTP probes for the machine-readable artifacts AI tools look for first.
            </p>
          </div>
          <ol className="wb-grid-4 rdn-steps">
            {STEPS.map((step, idx) => (
              <li key={step.title} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-label rdn-step-num">{String(idx + 1).padStart(2, '0')}</p>
                <h3 className="wb-h3">{step.title}</h3>
                <p className="wb-note">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="wb-grid-2 rdn-readout">
            <div className="wb-cell">
              <p className="wb-label">Scoring formula</p>
              <ul className="rdn-formula-list">
                <li className="wb-prose">
                  <strong>score</strong> = (pass + warn × 0.5) ÷ 10 × 100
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
              <p className="wb-note">HTTP probes from our server: no browser, no login.</p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="readiness-next-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="readiness-next-h">
              Next steps
            </h2>
            <p className="wb-note">
              After probing a URL, links to sibling engines carry that address forward.
            </p>
          </div>
          <ReadinessNextSteps
            engineCheckCount={ENGINE_CHECK_COUNT}
            contractVersion={reg.version}
            contractStatus={reg.status}
          />
        </section>

        <section className="wb-section" aria-label="Contract reference">
          <div className="wb-closing">
            <p className="wb-prose">
              AI readiness implements the published{' '}
              <Link href="/contracts/readiness" className="wb-link">
                {`readiness contract ${reg.version}`}
              </Link>
              . Agents and scripts can read the exact check definitions directly from the machine export.
            </p>
            <div className="wb-actions">
              <a href={reg.machine} className="wb-btn wb-btn--secondary">
                {`Open ${reg.machine}`}
              </a>
              <Link href="/contracts/readiness" className="wb-btn wb-btn--ghost">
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
