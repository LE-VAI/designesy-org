import type { Metadata } from 'next';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { motionContract } from '../../lib/motion-contract';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import type { Criteria } from '../contract-parts';
import '../../waveb.css';
import './motion-bench.css';
import { MotionBench } from './motion-bench';
import { BENCH_PAIRS } from './bench-values';

export const metadata: Metadata = pageMeta({
  title: 'Motion contract',
  description:
    `Designesy motion contract v${motionContract.version}: Lottie spec v1.0.1 JSON Schema + Designesy §16 Ten Non-Negotiable Motion Standards. Reduced-motion, format conformance, 10 verification checks.`,
  path: '/contracts/motion',
  ogTitle: `Motion contract · v${motionContract.version}`,
  ogDescription:
    'Lottie v1.0.1 JSON Schema validation + Designesy §16 block-on-sight list. Reduced-motion via markers/slots. Machine export available.',
  twitterDescription: 'Designesy motion contract · designesy.org/contracts/motion',
});

// The scoring note leads with the live count, so the contract's own leading
// "10 checks." is dropped (every sibling page drops it the same way).
const scoringRest = (s: string) => s.replace(/^\d+ (?:synthesis )?checks[^.]*\.\s*/, '');

/** "Source: "the words"", the form the contracts cite a quotation in. */
const QUOTED = /^(.+?):\s*"(.+)"$/;

function SourceValue({ text }: { text: string }) {
  const quoted = QUOTED.exec(text);
  if (quoted) {
    return (
      <>
        <q>{quoted[2]}</q> ({quoted[1]})
      </>
    );
  }
  if (/^https?:\/\//.test(text)) {
    return (
      <a className="wb-link" href={text}>
        {text}
      </a>
    );
  }
  return <>{text}</>;
}

export default function MotionContractPage() {
  const c = motionContract;
  const sources: Array<[string, string]> = [
    ['Primary standard', c.source_authority.primary],
    ['JSON Schema', c.source_authority.json_schema],
    ['Reference validator', c.source_authority.reference_validator],
  ];
  return (
    <>
      <Topbar scrolled />
      <main id="main-content" data-pagefind-body className="wb-page mb-page">
        <section className="wb-hero">
          <h1 className="wb-h1">Motion contract</h1>
          <p className="wb-lede">{c.purpose}</p>
          <p className="wb-note">
            Version {c.version} · {c.status} ·{' '}
            <a className="wb-link" href={c.machine_url}>
              machine export
            </a>
          </p>
        </section>

        <section className="wb-section" aria-labelledby="motion-bench-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="motion-bench-h">
              Three standards, drawn
            </h2>
            <p className="wb-note">
              Standards 03, 07 and 10 as pairs: the value the contract asks for beside the value it rules out. Each
              pair is drawn still first, so the difference reads before anything moves.
            </p>
          </div>
          <MotionBench pairs={BENCH_PAIRS} />
        </section>

        <section className="wb-section" aria-labelledby="motion-standards-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="motion-standards-h">
              Ten non-negotiable motion standards
            </h2>
            <p className="wb-note">Each one blocks on sight: a motion file that breaks one does not pass the contract.</p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Ten motion standards">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col" className="mb-num">
                    No.
                  </th>
                  <th scope="col">Standard</th>
                  <th scope="col">What it requires</th>
                </tr>
              </thead>
              <tbody>
                {c.conformance.ten_non_negotiable.map((std) => (
                  <tr key={std.num}>
                    <td className="mb-num">{String(std.num).padStart(2, '0')}</td>
                    <td>{std.rule}</td>
                    <td>{std.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="motion-verify-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="motion-verify-h">
              Verification
            </h2>
            <p className="wb-note">
              {c.verification.checks.length} checks. {scoringRest(c.verification.scoring)}
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Verification checks">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col" className="mb-num">
                    Check
                  </th>
                  <th scope="col">What it reads</th>
                  <th scope="col">Pass</th>
                  <th scope="col">Fail or warn</th>
                </tr>
              </thead>
              <tbody>
                {c.verification.checks.map((check) => {
                  const cr: Criteria = check;
                  return (
                    <tr key={check.id}>
                      <td className="mb-num">{check.id}</td>
                      <td>{check.item}</td>
                      <td>{cr.pass}</td>
                      <td>{[cr.fail, cr.warn && `Warn: ${cr.warn}`].filter(Boolean).join(' · ')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="motion-sources-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="motion-sources-h">
                Source authority
              </h2>
              <p className="wb-note">Where the contract takes its format rules and its validator from.</p>
            </div>
            <dl className="wb-cell wb-wall">
              {sources.map(([term, text]) => (
                <div key={term} className="wb-cell">
                  <dt className="mb-term">{term}</dt>
                  <dd className="wb-prose">
                    <SourceValue text={text} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="motion-open-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="motion-open-h">
                Open questions
              </h2>
            </div>
            <ul className="wb-cell wb-wall wb-prose mb-open-list">
              {c.open_questions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="wb-section" aria-label="Machine export">
          <div className="wb-closing">
            <p className="wb-note">
              Sibling contract to the design system {CONTRACT_VERSION}. Machine export at{' '}
              <a className="wb-link" href="/contracts/motion.json">
                /contracts/motion.json
              </a>
              .
            </p>
            <AgentActions mdPath="/contracts/motion.md" label="the motion contract" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
