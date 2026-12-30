import type { Metadata } from 'next';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { readinessContract } from '../../lib/readiness-contract';
import { pageMeta } from '../../lib/site-meta';
import {
  ChecksSection,
  ContractClosing,
  ContractHero,
  FactsSection,
  OpenQuestions,
  RunIt,
  SourceValue,
  WbSection,
  WbTable,
} from '../wb-contract-parts';
import '../../waveb.css';
import '../wb-contracts.css';
import './readiness-contract.css';

export const metadata: Metadata = pageMeta({
  title: 'AI Readiness contract',
  description:
    `Designesy AI Readiness Contract v${readinessContract.version}: scores whether a design system is the default context AI tools build from. 10 checks probe for machine-readable tokens, llms.txt, agent.json, MCP, DESIGN.md, sitemap, robots.txt, and social meta.`,
  path: '/contracts/readiness',
  ogTitle: 'AI Readiness contract · Designesy',
  ogDescription:
    'Score design-system AI readiness: the 6th maturity axis. 10 checks for machine-readable context.',
  twitterDescription: 'Designesy AI readiness · designesy.org/contracts/readiness',
});

const c = readinessContract;

export default function ReadinessContractPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page readiness-contract-page" data-pagefind-meta="priority:high">
        <ContractHero
          title="AI Readiness contract"
          purpose={c.purpose}
          kind="Sibling contract"
          version={c.version}
          status={c.status}
          machineHref={c.machine_url}
        />

        <FactsSection
          id="readiness-sources-h"
          title="Source authority"
          facts={[
            { term: 'Primary', value: <SourceValue text={c.source_authority.primary} /> },
            { term: 'Definition', value: <SourceValue text={c.source_authority.ai_ready_definition} /> },
            { term: 'How-to', value: <SourceValue text={c.source_authority.how_to} /> },
          ]}
        />

        <WbSection id="readiness-axes-h" title="The six maturity axes">
          <WbTable
            label="Maturity axes"
            caption="The six maturity axes and what each measures."
            columns={['Axis', 'What it measures']}
            rows={c.conformance.six_maturity_axes.map((axis) => ({
              key: axis.axis,
              cells: [axis.axis === 'AI Readiness' ? `${axis.axis} (new)` : axis.axis, axis.description],
            }))}
          />
        </WbSection>

        <section className="wb-section" aria-labelledby="readiness-signals-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="readiness-signals-h">
                AI-readiness indicators
              </h2>
            </div>
            <ul className="wb-cell wb-wall wb-prose wbc-list">
              {c.conformance.ai_readiness_signals.map((signal) => (
                <li key={signal}>{signal}</li>
              ))}
            </ul>
          </div>
        </section>

        <ChecksSection
          id="readiness-verify-h"
          checks={c.verification.checks}
          scoring={c.verification.scoring}
          validation={c.verification.validation_tools}
        />

        <OpenQuestions id="readiness-open-h" questions={c.open_questions} />

        <RunIt
          id="readiness-run-h"
          note="Probe a URL for AI readiness."
          href="/readiness"
          label="AI Readiness score"
          api="/api/readiness"
        />

        <ContractClosing mdPath="/contracts/readiness.md" label="the readiness contract">
          The AI Readiness contract reads AI readiness, the sixth axis of zeroheight&apos;s maturity model, with an
          automated scan of the site in place of a questionnaire.{' '}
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
