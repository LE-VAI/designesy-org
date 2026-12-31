import type { Metadata } from 'next';
import Link from 'next/link';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { componentsContract } from '../../lib/components-contract';
import '../../waveb.css';
import './components-specimens.css';

export const metadata: Metadata = pageMeta({
  title: 'Components contract',
  description:
    'Machine-readable component contract for the Designesy design system: every component with its allowed states, the tokens each state binds, and the accessibility obligations it carries. Derived from the design system contract, so the two cannot disagree.',
  path: '/contracts/components',

  machineSibling: '/contracts/components.json',
  ogTitle: 'Components contract · Designesy',
  ogDescription:
    'Machine-readable component contract: allowed states, token bindings, and accessibility obligations per component.',
  twitterDescription: 'Designesy components contract: machine-readable states and token bindings.',
});

// Build-time contract invariants: keep the press-depth prose and component
// table locked to componentsContract so typed numbers cannot drift from it.
const { components, press_scale: press } = componentsContract;

if (components.length === 0) {
  throw new Error('contracts/components: componentsContract.components is empty');
}
if (!(press.floor > 0 && press.floor < 1)) {
  throw new Error(`contracts/components: press_scale.floor ${press.floor} is out of range`);
}
if (press.cell !== null && !(press.cell >= press.floor && press.cell < 1)) {
  throw new Error(
    `contracts/components: press_scale.cell ${press.cell} is below floor ${press.floor}`,
  );
}
if (press.card !== null && !(press.card >= press.floor && press.card < 1)) {
  throw new Error(
    `contracts/components: press_scale.card ${press.card} is below floor ${press.floor}`,
  );
}

// The two press depths, only when the contract publishes both as numbers.
// Until it does the sentence names no number: a typed one is this page's
// own claim, and it disagreed with the rows under it.
const pressClause =
  press.cell !== null && press.card !== null
    ? `that a card presses at ${press.card} while a button presses at ${press.cell}`
    : 'that a card and a button press to different depths';

export default function ComponentsContractPage() {
  return (
    <>
      <Topbar />
      <main id="main-content" data-pagefind-body className="wb-page cs-page">
        <section className="wb-hero">
          <h1 className="wb-h1">Components contract</h1>
          <p className="wb-lede">
            Every component the design system defines, with the states it may enter and the token each state binds.
            Machine-readable, so an agent can check a component against the contract instead of guessing at it.
          </p>
          <p className="wb-note">
            Version {componentsContract.version} · derived from the design system contract{' '}
            {`v${CONTRACT_VERSION.replace(/^v/, '')}`} ·{' '}
            <a className="wb-link" href={componentsContract.machine_url}>
              machine export
            </a>
          </p>
        </section>

        <section className="wb-section" aria-labelledby="why-components-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="why-components-h">
                Why this file exists
              </h2>
              <p className="wb-note">
                Press-depth floor: <code className="cs-code">{press.floor}</code>, read directly from the contract.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-prose">
                A token file tells an agent which values are legal. It does not tell it which combinations are legal:{' '}
                {pressClause}, or that a sound toggle carries an <code className="cs-code">aria-pressed</code>{' '}
                obligation a nav link does not. Those rules lived in prose on the human contract page, where a machine
                could not use them. This export is the same rules in a shape a checker can read.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" id="specimens" aria-labelledby="specimens-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="specimens-h">
              Live specimens
            </h2>
            <p className="wb-note" id="specimen-note">
              Shipped classes from the current Lookdev token system: flat Obsidian and Mineral surfaces, one hairline
              border, 0 and 8px radii, and real focus-visible rings. Tab through or press each control to verify its
              shipped state.
            </p>
          </div>

          <div className="wb-grid-2 cs-rack">
            <div className="wb-cell cs-specimen">
              <h3 className="cs-specimen-title">Primary button</h3>
              <div className="cs-stage">
                <button
                  type="button"
                  className="wb-btn wb-btn--primary"
                  aria-describedby="specimen-note"
                  data-cuelume-press="tick"
                >
                  Run audit
                </button>
              </div>
              <p className="wb-note">
                Shipped <code className="cs-code">.wb-btn.wb-btn--primary</code>: flat Azure fill, zero rim or glow, 8px
                radius, 2px focus-visible outline.
              </p>
            </div>

            <div className="wb-cell wb-wall cs-specimen">
              <h3 className="cs-specimen-title">Secondary and ghost buttons</h3>
              <div className="cs-stage wb-actions">
                <button
                  type="button"
                  className="wb-btn wb-btn--secondary"
                  aria-describedby="specimen-note"
                  data-cuelume-press="tick"
                >
                  Inspect tokens
                </button>
                <button
                  type="button"
                  className="wb-btn wb-btn--ghost"
                  aria-describedby="specimen-note"
                  data-cuelume-press="tick"
                >
                  Reset view
                </button>
              </div>
              <p className="wb-note">
                Shipped <code className="cs-code">.wb-btn--secondary</code> (flat raised surface, 1px hairline) and{' '}
                <code className="cs-code">.wb-btn--ghost</code> (transparent, underline on hover).
              </p>
            </div>

            <div className="wb-cell cs-specimen">
              <h3 className="cs-specimen-title">Text link</h3>
              <div className="cs-stage">
                <p className="wb-prose">
                  Read the full{' '}
                  <Link className="wb-link" href="/contracts/design-system">
                    design system contract
                  </Link>{' '}
                  for the token ladder this page derives from.
                </p>
              </div>
              <p className="wb-note">
                Shipped <code className="cs-code">.wb-link</code>: 1px signal underline, house focus-fill on keyboard
                focus.
              </p>
            </div>

            <div className="wb-cell wb-wall cs-specimen">
              <h3 className="cs-specimen-title">Input field</h3>
              <div className="cs-stage">
                <div className="cs-field">
                  <label htmlFor="specimen-contract-url" className="wb-label">
                    Target URL
                  </label>
                  <input
                    id="specimen-contract-url"
                    type="url"
                    className="wb-input"
                    placeholder="https://example.org"
                    aria-describedby="specimen-note"
                  />
                </div>
              </div>
              <p className="wb-note">
                Shipped <code className="cs-code">.wb-input</code>: 44px minimum height, 1px hairline border, 8px
                radius, 2px focus-visible outline.
              </p>
            </div>

            <div className="wb-cell cs-specimen">
              <h3 className="cs-specimen-title">Surface row</h3>
              <div className="cs-stage">
                <details className="wb-details cs-surface-row">
                  <summary className="wb-summary" data-cuelume-press="tick">
                    Expand contract obligations
                  </summary>
                  <div className="wb-details-body">
                    <p className="wb-prose">
                      Shipped <code className="cs-code">.wb-details</code> and{' '}
                      <code className="cs-code">.wb-summary</code>: flat shared-wall row with a 1px hairline rule, zero
                      outer box, and a 44px focusable summary target.
                    </p>
                  </div>
                </details>
              </div>
              <p className="wb-note">
                Replaces the retired heated-rim card with a flat disclosure row on the shared-wall grid.
              </p>
            </div>

            <div className="wb-cell wb-wall cs-specimen">
              <h3 className="cs-specimen-title">Page chrome</h3>
              <p className="wb-prose">
                The remaining components in the contract are live on this page as themselves: the navigation links and
                the Senses sound toggle in the topbar, and the specification table below.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="components-table-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="components-table-h">
              Components
            </h2>
            <p className="wb-note">
              {components.length} canonical components derived from the design system contract.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Component contract">
            <table className="wb-table">
              <thead>
                <tr>
                  <th scope="col">Component</th>
                  <th scope="col">States</th>
                </tr>
              </thead>
              <tbody>
                {components.map((c) => (
                  <tr key={c.name}>
                    <td>{c.name}</td>
                    <td>{c.states}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-label="Machine export">
          <div className="wb-closing">
            <p className="wb-note">
              Sibling contract to the design system {CONTRACT_VERSION}. Machine export at{' '}
              <a className="wb-link" href="/contracts/components.json">
                /contracts/components.json
              </a>
              .
            </p>
            <AgentActions mdPath="/contracts/components.md" label="the components contract" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
