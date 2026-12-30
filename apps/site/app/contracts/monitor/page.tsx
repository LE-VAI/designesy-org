import type { Metadata } from 'next';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { monitorContract } from '../../lib/monitor-contract';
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
  title: 'Monitor contract',
  description:
    `Designesy Monitor Contract v${monitorContract.version}: design drift over time. Each call re-runs the drift checks on a URL and compares the result with the history you pass in, against the first snapshot and the last. Nothing is scheduled, and the server keeps no history of its own. 10 verification checks.`,
  path: '/contracts/monitor',
  ogTitle: 'Monitor contract · Designesy',
  ogDescription:
    'Design drift over time: each call compares a URL with the history you pass in. 10 checks for score delta, trend slope, new violations and token mutation; alerts come back with the result.',
  twitterDescription: 'Designesy monitor · designesy.org/contracts/monitor',
});

const c = monitorContract;

// Each snapshot field's JSON type, as the /api/monitor Snapshot carries it
// (app/api/monitor/route.ts) and as its description defines it.
const FIELD_TYPE: Record<string, string> = {
  url: 'string',
  timestamp: 'string',
  score: 'number',
  grade: 'string',
  checks: 'CheckResult[]',
  tokensExtracted: 'number',
};

// A cadence's interval, read from its own description ("every 24 hours").
function interval(description: string): string | null {
  const m = /every (\d+) (hour|day)s?/.exec(description);
  return m ? `${m[1]}${m[2] === 'hour' ? 'h' : 'd'}` : null;
}

// A trigger's condition and the run it compares against, both read from its
// own description: the default threshold where it states one, and baseline
// where it names the baseline (every other trigger names the previous run).
function triggerSide(description: string): { condition: string | null; against: string } {
  const threshold = /default threshold: (\d+)/.exec(description);
  const states = /(PASS\/WARN)\b.*\bnow (FAIL)/.exec(description);
  const example = /\(e\.g\. ([^)]+)\)/.exec(description);
  const changes = /^Tokens (added), (removed), or (renamed)\b/.exec(description);
  const condition = threshold
    ? `drop > ${threshold[1]} points`
    : states
      ? `${states[1]} → ${states[2]}`
      : example
        ? `e.g. ${example[1]}`
        : changes
          ? changes.slice(1).join(' · ')
          : null;
  return { condition, against: /baseline/.test(description) ? 'vs baseline' : 'vs previous run' };
}

export default function MonitorContractPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page" data-pagefind-meta="priority:high">
        <ContractHero
          title="Monitor contract"
          purpose={c.purpose}
          kind="Sibling contract"
          version={c.version}
          status={c.status}
          machineHref={c.machine_url.replace('https://www.designesy.org', '')}
        />

        <FactsSection
          id="monitor-sources-h"
          title="Source authority"
          note={c.source_authority.primary}
          facts={[
            { term: 'Temporal gap', value: <SourceValue text={c.source_authority.temporal_gap} /> },
            { term: 'Drift shape', value: <SourceValue text={c.source_authority.drift_shape} /> },
            { term: 'Competitor lane', value: <SourceValue text={c.source_authority.competitor_lane} /> },
          ]}
        />

        <WbSection id="monitor-model-h" title="Monitoring model" note={c.conformance.monitoring_model}>
          <h3 className="wb-h3 wbc-h3">Snapshot structure</h3>
          <WbTable
            label="Snapshot structure"
            caption="The snapshot fields: what each holds and its JSON type."
            columns={['Field', 'What it holds', 'Type']}
            rows={c.conformance.snapshot_structure.map((field) => ({
              key: field.field,
              cells: [
                <Ident key="f">{field.field}</Ident>,
                field.description,
                <Ident key="t">{FIELD_TYPE[field.field] ?? 'JSON'}</Ident>,
              ],
            }))}
          />
        </WbSection>

        <WbSection
          id="monitor-cadence-h"
          title="Cadence options (planned)"
          note={`Nothing runs on a schedule today: version ${c.version} runs when it is called, on the history the caller passes in. These are the cadences the contract defines for a scheduler.`}
        >
          <WbTable
            label="Cadence options"
            caption="The planned cadence options and the interval each names."
            columns={['Cadence', 'What it does', 'Interval']}
            rows={c.conformance.cadence_options.map((opt) => ({
              key: opt.cadence,
              cells: [opt.cadence, opt.description, interval(opt.description) ?? opt.cadence],
            }))}
          />
        </WbSection>

        <WbSection id="monitor-alerts-h" title="Alert triggers">
          <WbTable
            label="Alert triggers"
            caption="The alert triggers: what each watches, its condition, and the run it compares against."
            columns={['Trigger', 'What it watches', 'Condition', 'Compared with']}
            rows={c.conformance.alert_triggers.map((trigger) => {
              const side = triggerSide(trigger.description);
              return {
                key: trigger.trigger,
                cells: [trigger.trigger.replace(/-/g, ' '), trigger.description, side.condition ?? '', side.against],
              };
            })}
          />
        </WbSection>

        <ChecksSection
          id="monitor-verify-h"
          checks={c.verification.checks}
          scoring={c.verification.scoring}
          validation={c.verification.validation_tools}
        />

        <OpenQuestions id="monitor-open-h" questions={c.open_questions} />

        <RunIt
          id="monitor-run-h"
          note="Watch a URL for drift over time."
          href="/monitor"
          label="Drift monitor"
          api="/api/monitor"
        />

        <ContractClosing mdPath="/contracts/monitor.md" label="the monitor contract">
          The monitor contract is the governance layer over time: each call compares a URL with the history you pass
          in.{' '}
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
