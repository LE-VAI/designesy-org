import type { Metadata } from 'next';
import Link from 'next/link';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { designReviewKit as k } from '../../lib/kits/design-review';
import { CheckGrid } from '../../lib/check-grid';
import { checkItemsFromStrings } from '../../lib/check-items';
import { CopyPrompt } from '../../lib/copy-prompt';
import { pageMeta } from '../../lib/site-meta';
import { JsonLd, creativeWorkJsonLd } from '../../lib/json-ld';
import { AgentActions } from '../../lib/agent-actions';
import { openIndex } from '../../lib/open-index';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import '../../waveb.css';
import './design-review.css';

const ANATOMY_HREFS: Record<string, string> = {
  Purpose: '#purpose',
  'When to use': '#when',
  'Required inputs': '#inputs',
  'Permission level': '#permission',
  'Eight review dimensions': '#dimensions',
  'Agent prompt': '#prompt',
  'Output format': '#output',
  'Verification checklist': '#verification',
  'Anti-rationalizations': '#anti-rationalizations',
  'Anti-patterns': '#anti-patterns',
  'Related contracts and surfaces': '#related',
};

// Each related surface's row: what it is and the version or outcome it
// carries. A field check's outcome is a state (kept here), and the table
// prints it as words in the Standing column, so no colour carries it. The
// face keeps the line the kit record carries, less the part the side says.
const RELATED_SIDE: Record<
  string,
  { meta: string; datum: string; state?: 'pass' | 'warn' | 'fail' }
> = {
  '/open': {
    meta: 'Catalog of portable packages · human + machine',
    datum: `Catalog v${openIndex.version}`,
  },
  '/review': { meta: 'Eight dimensions and field checks', datum: 'Doctrine' },
  '/contracts/design-system': {
    meta: 'Human home and machine export · Poise + Takt + Cadence + Acoustics adopted',
    datum: `Contract ${CONTRACT_VERSION}`,
  },
  '/review/poise': { meta: 'Kit One applied to Lab One', datum: 'Pass with notes', state: 'warn' },
  '/review/takt': { meta: 'Kit One applied to Lab Two', datum: 'Pass with notes', state: 'warn' },
  '/review/designesy-org': {
    meta: `Public surface review against contract ${CONTRACT_VERSION}`,
    datum: 'Surface review',
  },
  '/labs/poise': { meta: 'Source lab · interaction rules', datum: 'adopted v0.1.1' },
  '/labs/takt': { meta: 'Source lab · interface-feel rules', datum: 'adopted v0.1.2' },
  '/labs/cadence': { meta: 'Source lab · typography rules', datum: 'adopted v0.1.3' },
  '/labs/acoustics': { meta: 'Source lab · acoustic mapping rules', datum: 'adopted v0.3.0' },
  '/review/cadence': { meta: 'Kit One applied to Lab Three', datum: 'Pass with notes', state: 'warn' },
  '/review/acoustics': { meta: 'Kit One applied to Lab Four', datum: 'Pass with notes', state: 'warn' },
};

export const metadata: Metadata = pageMeta({
  title: 'Design Review',
  description:
    'Use Kit One · Design Review: portable design judgment for people and agents. Eight dimensions, agent prompt, output format, verification.',
  path: '/kits/design-review',
  ogTitle: 'Design Review · Kit One',
  ogDescription:
    'Turn taste into inspection. Portable review package for interfaces, systems, and agent output.',
  twitterDescription:
    'Eight dimensions and a portable agent prompt · designesy.org/kits/design-review',
});

// The permission line in full: what an agent may do with this kit until an
// operator widens it (the status note at the foot says the same).
const PERMISSION =
  'Agents report and recommend. The kit grants no edit rights, no deployment rights, and no secret access. Edit scope exists only when an operator grants it explicitly.';

// The permission line's facts beside it: what the default grants, as
// key/value rows (the same four the split card's side pane carried).
const PERMISSION_FACTS: [string, string][] = [
  ['Default', 'Read-only'],
  ['Edits', 'Operator grant only'],
  ['Deploys', 'Not granted'],
  ['Secrets', 'Not granted'],
];

export default function DesignReviewKitPage() {
  return (
    <>
      <JsonLd
        data={creativeWorkJsonLd({
          name: `Use Kit One · ${k.title}`,
          description: k.lede,
          url: k.public_url,
          version: k.version,
          related: [k.machine_url, 'https://www.designesy.org/open'],
        })}
      />
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page kr-page">
        <section className="wb-hero">
          <h1 className="wb-h1">{k.title}</h1>
          <p className="wb-lede">{k.lede}</p>
          <p className="wb-note">
            This kit packages the live Review surface into a runnable handoff:
            purpose, inputs, eight dimensions, agent prompt, output format,
            verification, and anti-patterns. Share the path. Agents and people
            open the same rules.
          </p>
          <dl className="wb-grid-4 kr-facts">
            <div className="wb-cell">
              <dt className="wb-label">Kit</dt>
              <dd className="wb-note">
                <Link href="/kits" className="wb-link" data-cuelume-hover="tick">
                  {`Kit ${k.number}`}
                </Link>
              </dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt className="wb-label">Status</dt>
              <dd className="wb-note">{k.status}</dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt className="wb-label">Version</dt>
              <dd className="wb-note">{k.version}</dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt className="wb-label">Permission</dt>
              <dd className="wb-note">{k.permission}</dd>
            </div>
          </dl>
        </section>

        <section className="wb-section" id="handoff" aria-labelledby="kr-handoff-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="kr-handoff-h">Handoff</h2>
              <div
                className="definition kr-copy"
                data-copy={k.agent_prompt}
                data-copy-label="agent prompt"
              >
                <p className="definition-label">Share line</p>
                <p>{k.handoff_line}</p>
              </div>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-note">
                Shows a human share line. Click copies the full agent prompt:
                paste it into your AI tool, replace the placeholders, run the review.
                Human face: this page. Machine face:{' '}
                <a href="/kits/design-review.json" className="wb-link" data-cuelume-hover="tick">
                  /kits/design-review.json
                </a>
                . Catalog:{' '}
                <Link href="/open" className="wb-link" data-cuelume-hover="tick">
                  /open
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" id="purpose" aria-labelledby="kr-purpose-h">
          <h2 className="wb-h2" id="kr-purpose-h">Purpose</h2>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <p className="wb-label">Job of this kit</p>
              <p className="wb-note kr-ink">{k.purpose}</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Quality bar</p>
              <p className="wb-note kr-ink">{k.quality_bar}</p>
            </div>
          </div>
        </section>

        <section className="wb-section" id="anatomy" aria-labelledby="kr-anatomy-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="kr-anatomy-h">Kit anatomy</h2>
            <p className="wb-note">
              Package map first: jump cells land on sections, so the rest of the
              kit reads in any order.
            </p>
          </div>
          <CheckGrid
            dense
            labelledBy="kr-anatomy-h"
            items={checkItemsFromStrings(k.anatomy, { hrefs: ANATOMY_HREFS })}
          />
        </section>

        <section className="wb-section" id="when" aria-labelledby="kr-when-h">
          <h2 className="wb-h2" id="kr-when-h">When to use</h2>
          <CheckGrid labelledBy="kr-when-h" items={checkItemsFromStrings(k.when_to_use)} />
        </section>

        <section className="wb-section" id="inputs" aria-labelledby="kr-inputs-h">
          <h2 className="wb-h2" id="kr-inputs-h">Required inputs</h2>
          <CheckGrid
            labelledBy="kr-inputs-h"
            items={k.required_inputs.map((item) => ({
              title: item.title,
              meta: item.meta,
            }))}
          />
        </section>

        <section className="wb-section" id="permission" aria-labelledby="kr-permission-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="kr-permission-h">Permission level</h2>
              <div className="definition kr-copy" data-copy={PERMISSION} data-copy-label="permission level">
                <p className="definition-label">Read-only by default</p>
                <p>{PERMISSION}</p>
              </div>
            </div>
            <dl className="wb-cell wb-wall kr-dl">
              {PERMISSION_FACTS.map(([term, value]) => (
                <div key={term}>
                  <dt className="wb-label">{term}</dt>
                  <dd className="wb-note">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="wb-section" id="dimensions" aria-labelledby="kr-dimensions-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="kr-dimensions-h">Eight review dimensions</h2>
            <p className="wb-note">
              For each dimension: observation, judgment, action. Lead with
              consequence to the user or system.
            </p>
          </div>
          <div className="wb-grid-4 kr-dims">
            {k.dimensions.map((d, idx) => (
              <div className={`wb-cell${idx % 4 === 0 ? '' : ' wb-wall'}`} key={d.num}>
                <p className="wb-label">{d.num}</p>
                <h3 className="wb-h3">{d.title}</h3>
                <p className="wb-note">{d.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" id="prompt" aria-labelledby="kr-prompt-h">
          <div className="wb-grid-2">
            <div className="wb-cell kr-sticky">
              <h2 className="wb-h2" id="kr-prompt-h">Agent prompt</h2>
              <p className="wb-note">
                Copy the block. Paste into your AI tool. Replace the placeholders
                with your artifact, purpose, audience, and governing rules.
                The agent returns a structured review across all eight dimensions.
                Permission stays read-only unless the operator grants edit scope.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <CopyPrompt label="agent prompt">
                {k.agent_prompt}
              </CopyPrompt>
            </div>
          </div>
        </section>

        <section className="wb-section" id="output" aria-labelledby="kr-output-h">
          <h2 className="wb-h2" id="kr-output-h">Output format</h2>
          <div className="wb-table-wrap" data-scroll-region="Output format table">
            <table className="wb-table kr-table">
              <caption className="sr-only">The parts of a Design Review report, in order</caption>
              <thead>
                <tr>
                  <th scope="col">Part</th>
                  <th scope="col">What it holds</th>
                </tr>
              </thead>
              <tbody>
                {k.output_format.map((item) => (
                  <tr key={item.title}>
                    <th scope="row">{item.title}</th>
                    <td>{item.meta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="verification" aria-labelledby="kr-verification-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="kr-verification-h">Verification checklist</h2>
            <p className="wb-note">
              Work the grid; leave no cell unexamined when the artifact is
              UI-bearing.
            </p>
          </div>
          <CheckGrid labelledBy="kr-verification-h" items={checkItemsFromStrings(k.verification)} />
        </section>

        <section className="wb-section" id="anti-rationalizations" aria-labelledby="kr-rationalizations-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="kr-rationalizations-h">Anti-rationalizations</h2>
            <p className="wb-note">
              The reasons a review gets skipped, and what each one misses.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Anti-rationalizations table">
            <table className="wb-table kr-table">
              <caption className="sr-only">Reasons a review gets skipped, and what each one misses</caption>
              <thead>
                <tr>
                  <th scope="col">Excuse</th>
                  <th scope="col">What it misses</th>
                </tr>
              </thead>
              <tbody>
                {k.rationalizations.map((item) => (
                  <tr key={item.excuse}>
                    <th scope="row">{`\u201c${item.excuse}\u201d`}</th>
                    <td>{item.reality}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="anti-patterns" aria-labelledby="kr-anti-patterns-h">
          <h2 className="wb-h2" id="kr-anti-patterns-h">Anti-patterns</h2>
          <CheckGrid
            labelledBy="kr-anti-patterns-h"
            items={checkItemsFromStrings(k.anti_patterns, { avoid: true })}
          />
        </section>

        <section className="wb-section" id="related" aria-labelledby="kr-related-h">
          <h2 className="wb-h2" id="kr-related-h">Related surfaces</h2>
          <div className="wb-table-wrap" data-scroll-region="Related surfaces table">
            <table className="wb-table kr-table">
              <caption className="sr-only">Related surfaces for Kit One, with what each holds, its standing, and its path</caption>
              <thead>
                <tr>
                  <th scope="col" className="kr-num">No.</th>
                  <th scope="col">Surface</th>
                  <th scope="col">What it holds</th>
                  <th scope="col">Standing</th>
                  <th scope="col">Path</th>
                </tr>
              </thead>
              <tbody>
                {k.related.map((item, i) => {
                  const side = RELATED_SIDE[item.href];
                  return (
                    <tr key={item.href}>
                      <td className="kr-num" data-tabular>{String(i + 1).padStart(2, '0')}</td>
                      <th scope="row">
                        <Link href={item.href} className="wb-link" data-cuelume-hover="tick">
                          {item.title}
                        </Link>
                      </th>
                      <td>{side?.meta ?? item.meta}</td>
                      <td>{side?.datum ?? item.href}</td>
                      <td><code className="kr-code">{item.href}</code></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-label="Kit status and markdown export">
          <div className="wb-closing">
            <p className="wb-note">
              Use Kit One · Design Review is a public package with a machine export
              at /kits/design-review.json. It does not grant edit rights, deployment
              rights, or secret access. Agents report and recommend unless an
              operator expands scope. Catalog entry: /open.
            </p>
            <AgentActions mdPath="/kits/design-review.md" label="the design review kit" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
