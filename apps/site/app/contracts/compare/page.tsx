import type { Metadata } from 'next';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { compareContract } from '../../lib/compare-contract';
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
  title: 'Compare contract',
  description:
    `Designesy Compare Contract v${compareContract.version}: cross-site design-token diff engine. Fetches two URLs, extracts their :root token systems, and produces a structured diff: tokens added, removed, renamed, value-changed, scale-stop-changed, contrast drift, structure delta, and score delta. 8 verification checks.`,
  path: '/contracts/compare',
  ogTitle: 'Compare contract · Designesy',
  ogDescription:
    'Diff two design systems from live URLs: tokens added, removed, renamed, value-changed, scale drift, contrast drift.',
  twitterDescription: 'Designesy compare · designesy.org/contracts/compare',
});

const c = compareContract;

// Where each diff dimension lands in the /api/compare response (CompareResponse
// in app/api/compare/route.ts): the key a client reads it from.
const RESPONSE_KEY: Record<string, string> = {
  'token-added': 'added[]',
  'token-removed': 'removed[]',
  'token-renamed': 'renamed[]',
  'token-value-changed': 'valueChanged[]',
  'scale-stop-changed': 'scaleDiff',
  'contrast-drift-per-pair': 'contrastDrift[]',
  'structure-delta': 'structureDelta',
  'score-delta': 'scoreDelta',
};

export default function CompareContractPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page" data-pagefind-meta="priority:high">
        <ContractHero
          title="Compare contract"
          purpose={c.purpose}
          kind="Sibling contract"
          version={c.version}
          status={c.status}
          machineHref={c.machine_url.replace('https://www.designesy.org', '')}
        />

        <FactsSection
          id="compare-sources-h"
          title="Source authority"
          note={c.source_authority.primary}
          facts={[
            { term: 'File-level diff', value: <SourceValue text={c.source_authority.file_level} /> },
            { term: 'Hosted diff', value: <SourceValue text={c.source_authority.hosted} /> },
            { term: 'Slug-level diff', value: <SourceValue text={c.source_authority.slug_level} /> },
            { term: 'URL gap', value: <SourceValue text={c.source_authority.url_gap} /> },
          ]}
        />

        <WbSection id="compare-method-h" title="Diff method" note={c.conformance.diff_method}>
          <WbTable
            label="Diff dimensions"
            caption="The diff dimensions: what each measures and the response key a client reads it from."
            columns={['Dimension', 'What it measures', 'Response key']}
            rows={c.conformance.diff_dimensions.map((dim) => ({
              key: dim.dimension,
              cells: [
                dim.dimension.replace(/-/g, ' '),
                dim.description,
                <Ident key="k">{RESPONSE_KEY[dim.dimension] ?? dim.dimension}</Ident>,
              ],
            }))}
          />
        </WbSection>

        <ChecksSection
          id="compare-verify-h"
          checks={c.verification.checks}
          scoring={c.verification.scoring}
          validation={c.verification.validation_tools}
        />

        <OpenQuestions id="compare-open-h" questions={c.open_questions} />

        <RunIt
          id="compare-run-h"
          note="Compare two URLs to see how their design systems differ."
          href="/compare"
          label="Compare two URLs"
          api="/api/compare"
        />

        <ContractClosing mdPath="/contracts/compare.md" label="the compare contract">
          The compare contract is the diff engine: it answers &ldquo;what actually changed between two design
          systems&rdquo; deterministically from live production URLs.{' '}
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
