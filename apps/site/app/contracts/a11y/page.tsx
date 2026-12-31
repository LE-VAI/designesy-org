import type { Metadata } from 'next';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { a11yContract } from '../../lib/a11y-contract';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { pageMeta } from '../../lib/site-meta';
import {
  ChecksSection,
  ContractClosing,
  ContractHero,
  FactsSection,
  Ident,
  OpenQuestions,
  SourceValue,
} from '../wb-contract-parts';
import '../../waveb.css';
import '../wb-contracts.css';
import './a11y-contract.css';

export const metadata: Metadata = pageMeta({
  title: 'Accessibility contract',
  description:
    `Designesy accessibility contract v${a11yContract.version}: axe-core 4.13.0 + WCAG 2.2 AA + ACT Rules. Machine-checkable accessibility verification with provenance chain.`,
  path: '/contracts/a11y',
  ogTitle: `Accessibility contract · v${a11yContract.version}`,
  ogDescription:
    'WCAG 2.2 AA via axe-core 4.13.0. Brand customization, provenance chain, 11 verification checks. Machine export available.',
  twitterDescription: 'Designesy accessibility contract · designesy.org/contracts/a11y',
});

export default function A11yContractPage() {
  const c = a11yContract;
  return (
    <>
      <Topbar scrolled />
      <main id="main-content" data-pagefind-body className="wb-page a11y-contract-page" data-pagefind-meta="priority:high">
        <ContractHero
          title="Accessibility contract"
          purpose={c.purpose}
          kind="Sibling contract"
          version={c.version}
          status={c.status}
          machineHref={c.machine_url}
        />

        <FactsSection
          id="a11y-sources-h"
          title="Source authority"
          note="The engine, the standard and the provenance layer the contract checks against."
          facts={[
            { term: 'Primary engine', value: <SourceValue text={c.source_authority.primary} mono /> },
            { term: 'Conformance standard', value: <SourceValue text={c.source_authority.wcag} /> },
            { term: 'Provenance layer', value: <SourceValue text={c.source_authority.act_rules} /> },
          ]}
        />

        <FactsSection
          id="a11y-conformance-h"
          title="Conformance"
          facts={[
            { term: 'Conformance level', value: <SourceValue text={c.conformance.level} /> },
            { term: 'Ruleset export', value: <Ident>{c.conformance.ruleset_export_command}</Ident> },
            { term: 'Provenance chain', value: <SourceValue text={c.conformance.provenance_chain} /> },
          ]}
        />

        <ChecksSection id="a11y-verify-h" checks={c.verification.checks} scoring={c.verification.scoring} />

        <OpenQuestions id="a11y-open-h" questions={c.open_questions} />

        <ContractClosing mdPath="/contracts/a11y.md" label="the accessibility contract">
          Sibling contract to the design system {CONTRACT_VERSION}. Machine export at{' '}
          <a className="wb-link" href="/contracts/a11y.json">
            /contracts/a11y.json
          </a>
          .
        </ContractClosing>
      </main>
      <Footer />
    </>
  );
}
