import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './guardrails.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { registry } from '../lib/engine/registry';
import { GuardrailsForm, GuardrailsNextSteps } from './guardrails-form';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = pageMeta({
  title: 'Guardrails',
  description:
    'Generate a frozen build contract for AI coding agents from a design system: DTCG tokens, Stylelint config, AGENTS.md rules, component contract, anti-patterns, and a file in the open DESIGN.md format. A contract runs the six checks with a score and a grade; without one they come back as findings. The product layer.',
  path: '/guardrails',

  machineSibling: '/contracts/guardrails.json',
  ogTitle: 'Guardrails · Designesy',
  ogDescription:
    'Turn your design system into the file AI agents read and the lint that enforces it, with DESIGN.md emission. Contract mode grades the bundle; without a contract the six checks come back as findings.',
  twitterDescription: 'Designesy guardrails · designesy.org/guardrails',
});

const STEPS = [
  {
    title: 'Fetch the page',
    text: 'The HTML at the URL and every stylesheet it links.',
  },
  {
    title: 'Extract the tokens',
    text: 'Every custom property the site declares, converted to the W3C DTCG format.',
  },
  {
    title: 'Write six files',
    text: 'Tokens, lint rules, agent rules, a component contract, anti-patterns and a DESIGN.md.',
  },
  {
    title: 'Grade the bundle',
    text: 'With a contract attached, or on designesy.org, each file written counts 1, over six. Without a contract the six checks come back as findings, with no score and no grade.',
  },
];

export default async function GuardrailsPage({ searchParams }: { searchParams?: Promise<{ url?: string }> }) {
  const params = await searchParams;
  const initialUrl = typeof params?.url === 'string' ? params.url : '';
  const reg = registry('guardrails');

  return (
    <>
      <Topbar />
      <main
        id="main-content"
        data-pagefind-body
        data-pagefind-meta="priority:high"
        className="wb-page grd-page"
      >
        <section className="wb-hero">
          <div className="wb-label">
            {`/guardrails · ${reg.count} files · compiled CSS · DTCG and DESIGN.md`}
          </div>
          <h1 className="wb-h1">Guardrails</h1>
          <p className="wb-lede">
            Turn a live site&apos;s tokens into a build contract an AI coding agent reads before it writes UI: the tokens, the lint rules that hold them, and the rules for using them.
          </p>
          <div className="wb-actions">
            <a href="#guardrails-emitter" className="wb-btn wb-btn--primary">
              Emit a bundle
            </a>
            <Link href="/contracts/guardrails" className="wb-btn wb-btn--secondary">
              {`Contract ${reg.version} ${reg.status}`}
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="Guardrails overview">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Files emitted</p>
              <p className="wb-figure">{reg.count}</p>
              <p className="wb-note">DTCG tokens, Stylelint config, AGENTS.md, component contract, anti-patterns, and DESIGN.md.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Input</p>
              <p className="wb-figure">Compiled CSS</p>
              <p className="wb-note">HTML and linked stylesheets read once. Static analysis with no browser or login.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Grading</p>
              <p className="wb-figure">Contract-bound</p>
              <p className="wb-note">Without a contract the six checks come back as findings.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Contract</p>
              <p className="wb-figure">{reg.version}</p>
              <p className="wb-note">{`Status: ${reg.status}. Machine schema published at ${reg.machine}.`}</p>
            </div>
          </div>
        </section>

        <section id="guardrails-emitter" className="wb-section grd-anchor" aria-labelledby="guardrails-emitter-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="guardrails-emitter-h">
              Emit a build contract
            </h2>
            <p className="wb-note">
              Enter a public URL to generate all six files from its compiled CSS. Attach a DESIGN.md or DTCG token file to grade the emission run in contract mode.
            </p>
          </div>
          <GuardrailsForm
            initialUrl={initialUrl}
            registry={{ checks: reg.checks, groups: reg.groups, machine: reg.machine }}
          />
        </section>

        <section className="wb-section" aria-labelledby="guardrails-method-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="guardrails-method-h">
              Method
            </h2>
            <p className="wb-note">
              Deterministic extraction of custom properties into six portable contract files.
            </p>
          </div>
          <ol className="wb-grid-4">
            {STEPS.map((step, idx) => (
              <li key={step.title} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-label grd-step-num">{String(idx + 1).padStart(2, '0')}</p>
                <h3 className="wb-h3">{step.title}</h3>
                <p className="wb-note">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="wb-grid-2 grd-readout">
            <div className="wb-cell">
              <p className="wb-label">Scoring formula</p>
              <ul className="grd-formula-list">
                <li className="wb-prose">
                  <strong>score</strong> = files written ÷ 6 × 100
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
              <p className="wb-note">Static analysis and generation: no browser, no login.</p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="guardrails-next-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="guardrails-next-h">
              Next steps
            </h2>
            <p className="wb-note">
              After emitting a bundle, links to sibling engines carry that address forward.
            </p>
          </div>
          <GuardrailsNextSteps
            contractVersion={reg.version}
            contractStatus={reg.status}
          />
        </section>

        <section className="wb-section" aria-label="Contract reference">
          <div className="wb-closing">
            <p className="wb-prose">
              Guardrails implements the published{' '}
              <Link href="/contracts/guardrails" className="wb-link">
                {`guardrails contract ${reg.version}`}
              </Link>
              . Agents and scripts can read the exact check definitions directly from the machine export.
            </p>
            <div className="wb-actions">
              <a href={reg.machine} className="wb-btn wb-btn--secondary">
                {`Open ${reg.machine}`}
              </a>
              <Link href="/contracts/guardrails" className="wb-btn wb-btn--ghost">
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
