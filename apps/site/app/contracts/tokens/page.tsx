import type { Metadata } from 'next';
import Link from 'next/link';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { tokensContract } from '../../lib/tokens-contract';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { pageMeta } from '../../lib/site-meta';
import {
  ChecksSection,
  ContractClosing,
  ContractHero,
  FactsSection,
  OpenQuestions,
  SourceValue,
} from '../wb-contract-parts';
import '../../waveb.css';
import '../wb-contracts.css';
import './tokens-contract.css';

export const metadata: Metadata = pageMeta({
  title: 'Tokens contract',
  description:
    `Designesy tokens contract v${tokensContract.version}: W3C DTCG 2025.10 token-format conformance. Color-space rules, custom types, validation criteria. Live export scores 100.`,
  path: '/contracts/tokens',
  ogTitle: `Tokens contract · v${tokensContract.version}`,
  ogDescription:
    'Token-format conformance for W3C DTCG 2025.10. OKLCH mandatory, custom types via $extensions. Machine export available.',
  twitterDescription: 'Designesy tokens contract · designesy.org/contracts/tokens',
});

export default function TokensContractPage() {
  const c = tokensContract;
  return (
    <>
      <Topbar scrolled />
      <main id="main-content" data-pagefind-body className="wb-page tokens-contract-page">
        <ContractHero
          title="Tokens contract"
          purpose={c.purpose}
          kind="Sibling contract"
          version={c.version}
          status={c.status}
          machineHref={c.machine_url}
        />

        <FactsSection
          id="tokens-sources-h"
          title="Source authority"
          note="The standard, its JSON Schema and the reference validator the contract follows."
          facts={[
            { term: 'Primary standard', value: <SourceValue text={c.source_authority.primary} /> },
            { term: 'JSON Schema', value: <SourceValue text={c.source_authority.json_schema} /> },
            { term: 'Reference validator', value: <SourceValue text={c.source_authority.reference_validator} mono /> },
          ]}
        />

        <FactsSection
          id="tokens-conformance-h"
          title="Conformance"
          note="What a conforming token file carries."
          facts={[
            {
              term: 'Required token properties',
              value: (
                // One line: the spaces between the parts live in the text.
                // prettier-ignore
                <><strong>$value</strong> (required) · <strong>$type</strong> (required, direct or inherited) · <strong>$description</strong> (recommended on semantic) · <strong>$extensions</strong> (optional, namespaced)</>
              ),
            },
            { term: 'Standard DTCG types', value: c.conformance.standard_dtcg_types.join(', ') },
            {
              term: 'Custom Designesy types',
              value: (
                <>
                  <strong>spring</strong> (via $extensions.designesy.spring) · <strong>sound</strong> (via
                  $extensions.designesy.sound)
                </>
              ),
            },
            {
              term: 'Color spaces',
              value: 'OKLCH mandatory for new tokens · Display-P3 permitted · sRGB bare hex legacy (SHOULD migrate)',
            },
          ]}
        />

        <ChecksSection id="tokens-verify-h" checks={c.verification.checks} scoring={c.verification.scoring} />

        <OpenQuestions id="tokens-open-h" questions={c.open_questions} />

        <ContractClosing mdPath="/contracts/tokens.md" label="the tokens contract">
          Sibling contract to the design system {CONTRACT_VERSION}. Machine export at{' '}
          <a className="wb-link" href="/contracts/tokens.json">
            /contracts/tokens.json
          </a>
          . The live DTCG export (
          <Link className="wb-link" href="/export/dtcg">
            /export/dtcg
          </Link>
          ) scores 100, grade A, on the 10 conformance checks: 9 pass, and t07 does not apply because the export
          declares no custom types (designesy_tokens_score, 2026-10-11).
        </ContractClosing>
      </main>
      <Footer />
    </>
  );
}
