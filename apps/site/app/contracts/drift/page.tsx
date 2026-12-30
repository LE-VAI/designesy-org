import type { Metadata } from 'next';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { driftContract } from '../../lib/drift-contract';
import { pageMeta } from '../../lib/site-meta';
import {
  ChecksSection,
  ContractClosing,
  ContractHero,
  FactsSection,
  Figures,
  Ident,
  OpenQuestions,
  RunIt,
  SourceValue,
  WbSection,
  WbTable,
} from '../wb-contract-parts';
import '../../waveb.css';
import '../wb-contracts.css';
import './drift-contract.css';

export const metadata: Metadata = pageMeta({
  title: 'Drift contract',
  description:
    `Designesy Drift Contract v${driftContract.version} names four AI-generated UI drift modes (token fabrication, within-session drift, between-session amnesia, silent breaking changes) and detects the first two with 12 verification checks; the other two need history and version tracking.`,
  path: '/contracts/drift',
  ogTitle: 'Drift contract · Designesy',
  ogDescription:
    'Detect AI-generated UI drift: 12 checks for token fabrication, value variance, and off-contract patterns.',
  twitterDescription: 'Designesy drift detection · designesy.org/contracts/drift',
});

const c = driftContract;

// The statistic, read out of the contract's own sentence so the figure cannot
// drift from its source. If the sentence is reworded and no longer matches,
// the cell prints the sentence instead.
//   "OverlayQA: ~160 visual issues per AI-generated app (Jason Arbon, 1000+ checks)"
// The taxonomy attribution and the drift-rate statistic were removed:
// no source for either could be found.
const SCALE = /^(.+?):\s*(~?\d[\d,]*)\s+(.+?)\s*\((.+)\)$/.exec(c.source_authority.scale_signal);

// The checks that detect each mode, and the limit the contract's own open
// questions name for it. Ids are the verification list's own.
const MODE_SIDE: Record<string, { checks?: string; gap?: string }> = {
  token_fabrication: { checks: 'd02 · d11 · d12' },
  within_session_drift: { checks: 'd04 · d05 · d06 · d07 · d08 · d09', gap: 'on the fetched URL only' },
  between_session_amnesia: { gap: 'needs historical snapshots' },
  silent_breaking_changes: { gap: 'needs version tracking' },
};

export default function DriftContractPage() {
  const checks = c.verification.checks.length;
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page drift-contract-page" data-pagefind-meta="priority:high">
        <ContractHero
          title="Drift contract"
          purpose={c.purpose}
          kind="Sibling contract"
          version={c.version}
          status={c.status}
          machineHref={c.machine_url}
        />

        <FactsSection
          id="drift-sources-h"
          title="Source authority"
          note={c.source_authority.primary}
          facts={[
            {
              term: 'Scale of the problem',
              value: SCALE ? (
                <Figures figures={[{ value: SCALE[2], caption: SCALE[3] }]} source={`${SCALE[1]} · ${SCALE[4]}`} />
              ) : (
                <SourceValue text={c.source_authority.scale_signal} />
              ),
            },
          ]}
        />

        <WbSection
          id="drift-modes-h"
          title="The four drift modes"
          note="Which checks detect each mode, and the limit the contract names where none can yet."
        >
          <WbTable
            label="Drift modes"
            caption="The four drift modes: what each is, the checks that detect it, and its limit."
            columns={['Mode', 'What it is', 'Detected by', 'Limit']}
            rows={c.conformance.four_drift_modes.map((mode) => {
              const side = MODE_SIDE[mode.mode] ?? {};
              return {
                key: mode.mode,
                cells: [
                  mode.mode.replace(/_/g, ' '),
                  mode.description,
                  side.checks ? <Ident key="d">{side.checks}</Ident> : 'No check',
                  side.gap ?? '',
                ],
              };
            })}
          />
        </WbSection>

        <FactsSection
          id="drift-conformance-h"
          title="Conformance"
          facts={[{ term: 'Detection method', value: c.conformance.detection_method }]}
        />

        <ChecksSection
          id="drift-verify-h"
          checks={c.verification.checks}
          scoring={c.verification.scoring}
          validation={c.verification.validation_tools}
        />

        <OpenQuestions id="drift-open-h" questions={c.open_questions} />

        <RunIt id="drift-run-h" note="Scan a URL for drift." href="/drift" label="Drift radar" api="/api/drift" />

        <ContractClosing mdPath="/contracts/drift.md" label="the drift contract">
          {`The drift contract scores AI-generated UI drift deterministically: ${checks} checks against compiled CSS. `}
          <a className="wb-link" href={c.machine_url}>
            Machine export
          </a>
          .
        </ContractClosing>
      </main>

      <Footer />
    </>
  );
}
