import Link from 'next/link';
import '../waveb.css';
import './target-landing.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { ScoreForm } from './score-form';
import { AgentActions } from '../lib/agent-actions';
import { BASELINE_IDS } from '../lib/own-contract/baseline';
import { FIDELITY_DEFS } from '../lib/own-contract/formula';
import { CONTRACT_VERSION } from '../lib/design-system-contract';

// The landings show no other site's grade: the Proof pane that carried a
// third-party case study's snapshot is removed with the public leaderboard
// (decided 2026-10-23). The form checks whatever URL the visitor enters
// against the visitor's own contract (C1 plan 3.2).

// The copy payload of THE OUTPUT card: its sentence, without the side key.
// It must match the visible paragraph word for word (check-results-language
// and the data-copy gate read it back).
//
// What is kept, from the code: own-contract runs are never cached (api.ts) and
// the contract is discarded after the run; the engine counts calls per day and
// per client with no URL or address, and those counts expire after 400 days
// (lib/usage.ts, USAGE_TTL_DAYS); the form keeps the visitor's last five graded
// scores in their own browser (lib/score-history.ts).
const OUTPUT_TEXT =
  "Two numbers from one run: contract fidelity, from the checks that read your own DESIGN.md or DTCG tokens, and baseline, from the web checks that read no contract. Each check is pass, fail, needs work or does not apply, and a copyable receipt cites the contract digest. A site with no contract gets the baseline findings and no grade. No login. Contract runs are not cached and the contract is discarded after the run; the server counts calls per day, with no URL or address, keeping those counts for 400 days. The score is the artifact.";

/**
 * Shared shell for target-specific score landing pages
 * (/score/lovable, /score/v0, /score/bolt). Each landing page supplies its
 * own copy; this component keeps the layout consistent. The score bar is the
 * same contract-first form as the home hero: URL, "Add your contract", the
 * two readouts, and the no-contract findings when no contract was sent.
 */
export type TargetLandingProps = {
  /** Platform name, e.g. 'Lovable' */
  platform: string;
  /** URL slug under /score/, e.g. 'lovable' */
  slug: string;
  /** Eyebrow label */
  eyebrow: string;
  /** H1 headline */
  headline: string;
  /** Lede paragraph */
  lede: string;
  /** Body paragraph expanding the value prop */
  body: string;
};

export function TargetLanding({
  slug,
  platform,
  eyebrow,
  headline,
  lede,
  body,
}: TargetLandingProps) {
  return (
    <>
      <Topbar />
      <main id="main-content" data-pagefind-body className="wb-page wb-target">
        <section className="wb-hero">
          <span className="wb-label">{eyebrow}</span>
          <h1 className="wb-h1">{headline}</h1>
          <p className="wb-lede">{lede}</p>
          <p className="wb-note">{body}</p>
          <div className="wb-actions">
            <a href="#score-bench" className="wb-btn wb-btn--primary">
              {`Check your ${platform} site`}
            </a>
            <Link href="/score/contract" className="wb-btn wb-btn--secondary">
              Open contract bench
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="Contract verification summary">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Contract fidelity</p>
              <p className="wb-figure">{`${FIDELITY_DEFS.length}`}</p>
              <p className="wb-note">Checks that read your own DESIGN.md or DTCG design tokens.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Web baseline</p>
              <p className="wb-figure">{`${BASELINE_IDS.length}`}</p>
              <p className="wb-note">Checks on the live page that read no contract.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Grading</p>
              <p className="wb-figure">A to F</p>
              <p className="wb-note">Two unblended scores out of 100; findings only with no contract.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Baseline contract</p>
              <p className="wb-figure">{CONTRACT_VERSION}</p>
              <p className="wb-note">Contract discarded after the run; no login required.</p>
            </div>
          </div>
        </section>

        <section className="wb-section" id="score-bench" aria-labelledby="score-bench-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="score-bench-h">{`Check your ${platform} site`}</h2>
            <div className="wb-cell">
              <p className="wb-note">
                Check your <strong>{platform}</strong> site below against your own contract: the engine runs {FIDELITY_DEFS.length} fidelity checks against the DESIGN.md or DTCG tokens you add, and {BASELINE_IDS.length} baseline checks that read no contract. A site without a contract gets the baseline findings and no grade.
              </p>
            </div>
          </div>
          <ScoreForm />
        </section>

        <section className="wb-section" aria-labelledby="score-output-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="score-output-h">What you get</h2>
            <div className="wb-cell">
              <p className="wb-note">
                The baseline runs the {CONTRACT_VERSION} design system contract, public at <Link href="/contracts/design-system" className="wb-link">/contracts/design-system</Link>. The full contract bench is at <Link href="/score/contract" className="wb-link">/score/contract</Link>. The category it defines is explained at <Link href="/learn/what-is-design-verification" className="wb-link">/learn/what-is-design-verification</Link>.
              </p>
            </div>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <div className="definition wb-target-output" data-copy={OUTPUT_TEXT} data-copy-label="output summary">
                <p className="definition-label">The output</p>
                <p className="wb-prose">{OUTPUT_TEXT}</p>
              </div>
            </div>
            <div className="wb-cell wb-wall">
              <div className="wb-table-wrap" data-scroll-region="Output summary specifications">
                <table className="wb-table">
                  <caption className="sr-only">Output summary specifications</caption>
                  <thead>
                    <tr>
                      <th scope="col">Field</th>
                      <th scope="col">Specification</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Grade</th>
                      <td>Contract fidelity and baseline, each A to F out of 100</td>
                    </tr>
                    <tr>
                      <th scope="row">Checks</th>
                      <td>{`${FIDELITY_DEFS.length} fidelity against your contract, ${BASELINE_IDS.length} baseline on the web`}</td>
                    </tr>
                    <tr>
                      <th scope="row">Receipt</th>
                      <td>Cites the contract digest</td>
                    </tr>
                    <tr>
                      <th scope="row">Kept</th>
                      <td>The contract is discarded after the run · daily call counts, 400 days · <Link href="/privacy" className="wb-link">Privacy</Link></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-label="Page summary and markdown exports">
          <div className="wb-closing">
            <p className="wb-note">
              {`Every ${platform} verification run checks your live URL against your supplied DESIGN.md or DTCG tokens and discards the contract after the run.`}
            </p>
            <AgentActions mdPath={`/score/${slug}.md`} label={`the ${platform} score page`} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
