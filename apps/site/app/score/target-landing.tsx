import Link from 'next/link';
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
      <Topbar scrolled />
      <main id="main-content" data-pagefind-body className="surface-page">
        <section className="surface-header fade-up">
          <p className="surface-eyebrow" data-scramble>{eyebrow}</p>
          <h1 className="surface-title" data-scramble>{headline}</h1>
          <p className="surface-lede">{lede}</p>
          <p className="surface-note">{body}</p>
          {/* One insertion here covers every platform landing that uses
              TargetLanding (currently /score/bolt, /score/lovable, /score/v0).
              The AgentActions migration script could not place these itself --
              it looks for a surface-header section in each PAGE file, and these
              pages are thin wrappers around this shared component. */}
          <AgentActions mdPath={`/score/${slug}.md`} label={`the ${platform} score page`} />
        </section>

        <section className="doctrine-section fade-up fade-up-delay-1">
          <p className="surface-note" style={{ marginBottom: '1rem' }}>
            Check your <strong>{platform}</strong> site below against your own contract: the
            engine runs {FIDELITY_DEFS.length} fidelity checks against the DESIGN.md or DTCG
            tokens you add, and {BASELINE_IDS.length} baseline checks that read no contract.
            A site without a contract gets the baseline findings and no grade.
          </p>
          <ScoreForm />
        </section>

        <section className="doctrine-section fade-up fade-up-delay-2">
          <h2 className="doctrine-heading">What you get</h2>
          {/* Face and side pane (globals.css .score-output): the paragraph in
              the 7-column face, under the result column above, and its key in
              the side pane. data-copy keeps the copy payload to the sentence. */}
          <div className="definition score-output" data-copy={OUTPUT_TEXT} data-copy-label="output summary">
            <div className="score-output-face">
              <p className="definition-label">The output</p>
              <p>
                Two numbers from one run: contract fidelity, from the checks that read your own
                DESIGN.md or DTCG tokens, and baseline, from the web checks that read no contract.
                Each check is pass, fail, needs work or does not apply, and a copyable receipt
                cites the contract digest. A site with no contract gets the baseline findings and
                no grade. No login. Contract runs are not cached and the contract is discarded
                after the run; the server counts calls per day, with no URL or address, keeping
                those counts for 400 days. The score is the artifact.
              </p>
            </div>
            <dl className="score-output-side">
              <div>
                <dt>Grade</dt>
                <dd>Contract fidelity and baseline, each A to F out of 100</dd>
              </div>
              <div>
                <dt>Checks</dt>
                <dd>
                  {FIDELITY_DEFS.length} fidelity against your contract, {BASELINE_IDS.length} baseline on the web
                </dd>
              </div>
              <div>
                <dt>Receipt</dt>
                <dd>Cites the contract digest</dd>
              </div>
              <div>
                <dt>Kept</dt>
                <dd>
                  The contract is discarded after the run · daily call counts, 400 days ·{' '}
                  <Link href="/privacy" className="text-link">
                    Privacy
                  </Link>
                </dd>
              </div>
            </dl>
          </div>
          <p className="surface-note">
            The baseline runs the {CONTRACT_VERSION} design system contract, public at{' '}
            <Link href="/contracts/design-system" className="text-link">
              /contracts/design-system
            </Link>
            . The full contract bench is at{' '}
            <Link href="/score/contract" className="text-link">
              /score/contract
            </Link>
            . The category it defines is explained at{' '}
            <Link href="/learn/what-is-design-verification" className="text-link">
              /learn/what-is-design-verification
            </Link>
            .
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
