import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { reportContract } from '../../lib/report-contract';
import { pageMeta } from '../../lib/site-meta';
import {
  ChecksSection,
  ContractClosing,
  ContractHero,
  FactsSection,
  Ident,
  OpenQuestions,
  RunIt,
  SourceValue,
  WbSection,
  WbTable,
} from '../wb-contract-parts';
import '../../waveb.css';
import '../wb-contracts.css';

export const metadata: Metadata = pageMeta({
  title: 'Report contract',
  description:
    `Designesy Report Contract v${reportContract.version}: the synthesis capstone. Fetch one URL, fire score + drift + readiness in parallel, and produce a unified design-intelligence report with a single composite grade. One input, one output, one grade. 8 synthesis checks.`,
  path: '/contracts/report',
  ogTitle: 'Report contract · Designesy',
  ogDescription:
    'The synthesis capstone: one URL, three engines, one composite grade. Score + drift + readiness in a single report.',
  twitterDescription: 'Designesy report · designesy.org/contracts/report',
});

const c = reportContract;

// The weight each sub-engine carries in the composite, by route. A related
// surface the report does not run carries none.
const WEIGHT = new Map<string, number>(c.conformance.weighting.map((w) => [`/${w.dimension}`, w.weight]));

// The six surfaces "Relationship to core" names, in the contract's order.
const RELATED = Object.entries(c.relationship_to_core)
  .filter(([key]) => key.startsWith('designesy.org /'))
  .map(([key, text]) => ({ route: key.slice('designesy.org '.length), text }));

export default function ReportContractPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page" data-pagefind-meta="priority:high">
        <ContractHero
          title="Report contract"
          purpose={c.purpose}
          kind="Synthesis contract"
          version={c.version}
          status={c.status}
          machineHref={c.machine_url.replace('https://www.designesy.org', '')}
        />

        <FactsSection
          id="report-sources-h"
          title="Source authority"
          note={c.source_authority.primary}
          facts={[
            { term: 'Composition', value: <SourceValue text={c.source_authority.composition} /> },
            { term: 'Shareability', value: <SourceValue text={c.source_authority.shareability} /> },
            { term: 'URL gap', value: <SourceValue text={c.source_authority.url_gap} /> },
          ]}
        />

        <FactsSection
          id="report-method-h"
          title="Method"
          facts={[{ term: 'How it works', value: c.conformance.method }]}
        />

        <WbSection id="report-weighting-h" title="Weighting" note={c.conformance.composite_formula}>
          <WbTable
            label="Weighting"
            caption="The weight each engine carries in the composite score."
            columns={['Engine', 'What it measures', 'Weight']}
            rows={c.conformance.weighting.map((w) => ({
              key: w.dimension,
              cells: [
                w.dimension,
                w.description,
                <span key="w" className="wbc-weight">
                  <span
                    className="wbc-weight-bar"
                    aria-hidden="true"
                    style={{ '--weight': w.weight } as CSSProperties}
                  />
                  <span>{w.weight}</span>
                </span>,
              ],
            }))}
          />
        </WbSection>

        <ChecksSection
          id="report-verify-h"
          checks={c.verification.checks}
          scoring={c.verification.scoring}
          noun="synthesis checks"
          validation={c.verification.validation_tools}
        />

        <WbSection
          id="report-related-h"
          title="Relationship to core"
          note="The surfaces the report draws on, and the weight each carries in the composite."
        >
          <WbTable
            label="Relationship to core"
            caption="Each related surface, how the report relates to it, and its weight in the composite."
            columns={['Route', 'Relationship', 'Weight']}
            rows={RELATED.map(({ route, text }) => {
              const weight = WEIGHT.get(route);
              return {
                key: route,
                cells: [<Ident key="r">{route}</Ident>, text, weight === undefined ? 'Not run' : `weight ${weight}`],
              };
            })}
          />
        </WbSection>

        <OpenQuestions id="report-open-h" questions={c.open_questions} />

        <RunIt
          id="report-run-h"
          note="Generate a unified design-intelligence report for any URL."
          href="/report"
          label="Generate a report"
          api="/api/report"
        />

        <ContractClosing mdPath="/contracts/report.md" label="the report contract">
          The report contract is the synthesis capstone: it answers &ldquo;how good is this design, is AI breaking it,
          and can agents use it&rdquo; in one composite grade.{' '}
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
