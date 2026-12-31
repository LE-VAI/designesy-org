import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './compare.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { ENGINE_CHECK_COUNT } from '../lib/check-definitions';
import { registry } from '../lib/engine/registry';
import { CompareForm, CompareNextSteps } from './compare-form';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = pageMeta({
  // Was 'Token diff'. Every route that reaches this page calls it Compare —
  // the URL is /compare, the command palette entry is "Compare design systems",
  // /contracts/compare labels its CTA "Compare two URLs →", and this page's own
  // lede opens "Compare two design systems". The <h1> was the only surface in
  // the chain using a different name, so following any of those links landed on
  // a heading that did not match the link you clicked.
  //
  // "Diff" is still accurate vocabulary — it names the operation, and the
  // description below keeps it. What changes is the page's NAME, which is now
  // the one every caller already uses.
  title: 'Compare',
  description:
    'Compare two design systems from live URLs: diff tokens added, removed, renamed, value-changed, scale drift, contrast drift, and structure delta, token by token. 8 compare checks; with a contract, a completeness grade and a score delta on both sites.',
  path: '/compare',

  machineSibling: '/contracts/compare.json',
  ogTitle: 'Compare design systems · Designesy',
  ogDescription:
    'Diff two design systems from live URLs: tokens added, removed, renamed, value-changed, scale drift.',
  twitterDescription: 'Designesy compare · designesy.org/compare',
});

export default async function ComparePage({ searchParams }: { searchParams?: Promise<{ a?: string; b?: string }> }) {
  const params = await searchParams;
  const initialA = typeof params?.a === 'string' ? params.a : '';
  const initialB = typeof params?.b === 'string' ? params.b : '';
  const reg = registry('compare');
  const readCount = reg.checks.filter((c) => c.group === 'read').length;
  const diffCount = reg.checks.filter((c) => c.group === 'diff').length;

  const steps = [
    {
      title: 'Fetch both',
      text: 'Each URL is fetched fresh, with every stylesheet it links.',
    },
    {
      title: 'Extract two token sets',
      text: 'Every custom property each site declares, by name and value.',
    },
    {
      title: `Diff ${reg.count} dimensions`,
      text: 'Names on one side only, likely renames, changed values, scale stops, structure, contrast and, in contract mode, both contract scores.',
    },
    {
      title: 'Grade in contract mode',
      text: 'With a contract each dimension computed counts, and the grade reports how complete the diff is. Without a contract the checks come back as findings, with no grade.',
    },
  ];

  return (
    <>
      <Topbar />
      <main
        id="main-content"
        data-pagefind-body
        data-pagefind-meta="priority:high"
        className="wb-page cmp-page"
      >
        <section className="wb-hero">
          <div className="wb-label">
            {`/compare · two URLs · ${reg.count} dimensions · compiled CSS`}
          </div>
          <h1 className="wb-h1">Compare</h1>
          <p className="wb-lede">
            Diff two live design systems token by token: what one has and the other lacks, what was renamed or changed, how far each scale moved, and which colors lost contrast.
          </p>
          <div className="wb-actions">
            <a href="#compare-tool" className="wb-btn wb-btn--primary">
              Compare two URLs
            </a>
            <Link href="/contracts/compare" className="wb-btn wb-btn--secondary">
              {`Contract ${reg.version} ${reg.status}`}
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="Compare overview">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Dimensions</p>
              <p className="wb-figure">{reg.count}</p>
              <p className="wb-note">
                {`${readCount} read both URLs; ${diffCount} diff tokens, scales, structure, contrast, and scores.`}
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Input</p>
              <p className="wb-figure">Two URLs</p>
              <p className="wb-note">
                Fetched fresh in parallel with every linked stylesheet. Static CSS analysis with no browser or login.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Grading</p>
              <p className="wb-figure">Contract-bound</p>
              <p className="wb-note">
                Without a contract the checks come back as findings, with no grade.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Contract</p>
              <p className="wb-figure">{reg.version}</p>
              <p className="wb-note">{`Status: ${reg.status}. Machine schema published at ${reg.machine}.`}</p>
            </div>
          </div>
        </section>

        <section id="compare-tool" className="wb-section cmp-anchor" aria-labelledby="compare-tool-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="compare-tool-h">
              Compare two design systems
            </h2>
            <p className="wb-note">
              {`Enter two public URLs to diff their compiled CSS across all ${reg.count} dimensions. Attach a DESIGN.md or DTCG token file to grade the diff and compute a score delta.`}
            </p>
          </div>
          <CompareForm
            initialA={initialA}
            initialB={initialB}
            registry={{ checks: reg.checks, groups: reg.groups, machine: reg.machine }}
          />
        </section>

        <section className="wb-section" aria-labelledby="compare-method-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="compare-method-h">
              Method
            </h2>
            <p className="wb-note">
              Deterministic fetching, extraction, and set diffing across two live design systems.
            </p>
          </div>
          <ol className="wb-grid-4">
            {steps.map((step, idx) => (
              <li key={step.title} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-label cmp-step-num">{String(idx + 1).padStart(2, '0')}</p>
                <h3 className="wb-h3">{step.title}</h3>
                <p className="wb-note">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="wb-grid-2 cmp-subband">
            <div className="wb-cell">
              <p className="wb-label">Completeness formula</p>
              <ul className="cmp-formula-list">
                <li className="wb-prose">
                  <strong>completeness</strong> = (pass + warn × 0.5) ÷ {reg.count} × 100
                </li>
                <li className="wb-prose">
                  <strong>renamed</strong> = names within 2 edits, with different values
                </li>
                <li className="wb-note">
                  A ≥ 90 · B ≥ 80 · C ≥ 70 · D ≥ 60 · F below
                </li>
              </ul>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Scope and limits</p>
              <p className="wb-prose">
                Score and grade apply in contract mode: designesy.org on both sides, or any comparison that sends a contract. Without one the checks are findings.
              </p>
              <p className="wb-note">Static analysis of both sites: no browser, no login.</p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="compare-next-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="compare-next-h">
              Next steps
            </h2>
            <p className="wb-note">
              After comparing two URLs, links to sibling engines carry the first address forward.
            </p>
          </div>
          <CompareNextSteps
            engineCheckCount={ENGINE_CHECK_COUNT}
            contractVersion={reg.version}
            contractStatus={reg.status}
          />
        </section>

        <section className="wb-section" aria-label="Contract reference">
          <div className="wb-closing">
            <p className="wb-prose">
              Compare implements the published{' '}
              <Link href="/contracts/compare" className="wb-link">
                {`compare contract ${reg.version}`}
              </Link>
              . Agents and scripts can read the exact check definitions directly from the machine export.
            </p>
            <div className="wb-actions">
              <a href={reg.machine} className="wb-btn wb-btn--secondary">
                {`Open ${reg.machine}`}
              </a>
              <Link href="/contracts/compare" className="wb-btn wb-btn--ghost">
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
