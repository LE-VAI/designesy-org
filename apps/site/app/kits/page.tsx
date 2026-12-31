import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './kits.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { CheckGrid } from '../lib/check-grid';
import { checkItemsFromStrings } from '../lib/check-items';
import { pageMeta } from '../lib/site-meta';
import { AgentActions } from '../lib/agent-actions';
import { CONTRACT_VERSION } from '../lib/design-system-contract';
import { designReviewKit as kit } from '../lib/kits/design-review';
import { labs } from '../lib/labs';

export const metadata: Metadata = pageMeta({
  title: 'Kits',
  description:
    'Designesy Use Kits: portable instruction packages for people and agents. Kit One is Design Review.',
  path: '/kits',
  ogDescription:
    'Portable instruction packages agents and teams can run. Kit One · Design Review is live.',
  twitterDescription:
    'Portable instruction packages for people and agents · designesy.org/kits',
});

const KIT_ANATOMY = [
  'Purpose',
  'When to use',
  'Required inputs',
  'Permission level',
  'Core method or dimensions',
  'Agent prompt',
  'Output format',
  'Verification checklist',
  'Anti-patterns',
  'Related contracts and surfaces',
];

/* Kit One against the map: which map parts its package ships, and what it
   ships beyond them (lib/kits/design-review anatomy). Its core method is its
   eight review dimensions. The card states the count against the map, and
   the map's note names the extra part, instead of a bare "11 parts" beside a
   map of ten. */
const partIn = (part: string, entry: string) =>
  part === entry || (part === 'Core method or dimensions' && /dimensions/i.test(entry));
const KIT_PARTS_COVERED = KIT_ANATOMY.filter((part) =>
  kit.anatomy.some((entry) => partIn(part, entry)),
).length;
const KIT_EXTRAS = kit.anatomy.filter(
  (entry) => !KIT_ANATOMY.some((part) => partIn(part, entry)),
);

/* Related surfaces: catalog, quality gate, contract, and the four source
   labs whose rules compile into Use Kits. */
const RELATED: { href: string; title: string; meta: string; datum: string }[] = [
  {
    href: '/open',
    title: 'Open design intelligence',
    meta: 'Package catalog, human and machine',
    datum: 'catalog · /open.json feed',
  },
  {
    href: '/review',
    title: 'Review',
    meta: 'Quality gate and public field checks',
    datum: 'quality gate',
  },
  {
    href: '/contracts/design-system',
    title: 'Design system contract',
    meta: 'Portable values and verification',
    datum: CONTRACT_VERSION,
  },
  ...[labs.poise, labs.takt, labs.cadence, labs.acoustics].map((lab) => ({
    href: `/labs/${lab.id}`,
    title: `Lab ${lab.number} · ${lab.title}`,
    meta: 'Source lab · rules adopted into the contract',
    datum: `contract v${lab.adopted_in_contract}`,
  })),
];

const KIT_BOUNDARIES = [
  'Portable instruction packages',
  'Named methods with verification',
  'Contract-cited, working alongside the contract',
  'Permission-scoped agent authorizations',
  'Reusable methods',
  'Published, working kits',
];

export default function KitsPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page kits-page">
        <section className="wb-hero">
          <div className="wb-label">
            {`Use Kits · Kit ${kit.number} v${kit.version} live · contract ${CONTRACT_VERSION}`}
          </div>
          <h1 className="wb-h1">Kits</h1>
          <p className="wb-lede">
            Portable instruction packages for people and agents.
          </p>
          <p className="wb-note">
            A Use Kit bundles purpose, inputs, method, prompt, output shape,
            verification, and boundaries so design judgment can travel. Kits do
            not invent taste. They package living rules from contracts, labs,
            and review into something you can hand to an agent or a teammate.
          </p>
          <div className="wb-actions">
            <Link
              href={kit.path}
              className="wb-btn wb-btn--primary"
              data-cuelume-hover="tick"
              data-cuelume-press
            >
              {`Open Kit ${kit.number} · ${kit.title}`}
            </Link>
            <a
              href="/kits/design-review.json"
              className="wb-btn wb-btn--secondary"
              data-cuelume-hover="tick"
              data-cuelume-press
            >
              Open machine export
            </a>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="kits-live-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="kits-live-h">Live kits</h2>
            <p className="wb-note">
              One live kit is intentional. Machine export lives at{' '}
              <a
                href="/kits/design-review.json"
                className="wb-link"
                data-cuelume-hover="tick"
              >
                /kits/design-review.json
              </a>
              . The lane stays empty until the next package earns full anatomy.
            </p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <p className="wb-label">{`Kit ${kit.number}`}</p>
              <h3 className="wb-h3">
                <Link
                  href={kit.path}
                  className="wb-link"
                  data-cuelume-hover="tick"
                  data-cuelume-press
                >
                  {kit.title}
                </Link>
              </h3>
              <p className="wb-lede">Turn taste into inspection.</p>
              <p className="wb-note">
                Eight dimensions, a portable agent prompt, output format, and
                verification for interfaces, systems, and agent output.
              </p>
              <p className="wb-note">{kit.purpose}</p>
              <div className="wb-actions">
                <Link
                  href={kit.path}
                  className="wb-btn wb-btn--secondary"
                  data-cuelume-hover="tick"
                  data-cuelume-press
                >
                  Open kit →
                </Link>
              </div>
            </div>
            <dl className="wb-cell wb-wall kits-dl">
              <div>
                <dt>Status</dt>
                <dd>{kit.status === 'live' ? 'Live' : kit.status}</dd>
              </div>
              <div>
                <dt>Version</dt>
                <dd>
                  <span className="wb-mono">{`v${kit.version}`}</span>
                </dd>
              </div>
              <div>
                <dt>Dimensions</dt>
                <dd>
                  {`${kit.dimensions.length} (${kit.dimensions.map((d) => d.title).join(', ')})`}
                </dd>
              </div>
              <div>
                <dt>Anatomy</dt>
                <dd>
                  {`${KIT_PARTS_COVERED} of ${KIT_ANATOMY.length}${KIT_EXTRAS.length > 0 ? ` (+${KIT_EXTRAS.length})` : ''}`}
                </dd>
              </div>
              <div>
                <dt>Permission</dt>
                <dd>{kit.permission}</dd>
              </div>
              <div>
                <dt>Machine export</dt>
                <dd>
                  <a
                    href="/kits/design-review.json"
                    className="wb-link wb-mono"
                    data-cuelume-hover="tick"
                  >
                    design-review.json
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="kits-inputs-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="kits-inputs-h">Required inputs</h2>
            <p className="wb-note">
              {`Every run of Kit ${kit.number} (${kit.title}) declares four inputs up front so findings stay reproducible across people and agents.`}
            </p>
          </div>
          <div className="wb-grid-4">
            {kit.required_inputs.map((inp, idx) => (
              <div key={inp.title} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-label">{`Input ${String(idx + 1).padStart(2, '0')}`}</p>
                <h3 className="wb-h3">{inp.title}</h3>
                <p className="wb-note">{inp.meta}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-labelledby="kits-related-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="kits-related-h">Related surfaces</h2>
            <p className="wb-note">
              Package catalog, quality gate, design system contract, and the four
              source labs whose adopted rules compile into Use Kits.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Related surfaces">
            <table className="wb-table">
              <caption className="sr-only">
                Related Designesy surfaces for Use Kits, with roles, contract versions, and routes.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="kits-num">No.</th>
                  <th scope="col">Surface</th>
                  <th scope="col">What it holds</th>
                  <th scope="col">Standing</th>
                  <th scope="col">Path</th>
                </tr>
              </thead>
              <tbody>
                {RELATED.map((row, i) => (
                  <tr key={row.href}>
                    <td className="kits-num">{String(i + 1).padStart(2, '0')}</td>
                    <th scope="row">
                      <Link
                        href={row.href}
                        className="wb-link"
                        data-cuelume-hover="bloom"
                        data-cuelume-press
                      >
                        {row.title}
                      </Link>
                    </th>
                    <td>{row.meta}</td>
                    <td className="kits-datum">{row.datum}</td>
                    <td>
                      <span className="wb-mono">{row.href}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-label="Kit anatomy and boundaries">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="kits-anatomy-h">Kit anatomy</h2>
              <p className="wb-note">
                {`Package map for a mature Use Kit. Missing parts mean the package is not ready to publish. Kit One ships ${KIT_PARTS_COVERED} of ${KIT_ANATOMY.length}${KIT_EXTRAS.length > 0 ? `, plus ${KIT_EXTRAS.join(', ').toLowerCase()}` : ''}.`}
              </p>
              <CheckGrid
                dense
                items={checkItemsFromStrings(KIT_ANATOMY)}
                labelledBy="kits-anatomy-h"
              />
            </div>
            <div className="wb-cell wb-wall">
              <h2 className="wb-h2" id="kits-boundaries-h">Kit boundaries</h2>
              <p className="wb-note">
                Scope rules that hold Use Kits to portable, verifiable methods.
                Select any item to mark it checked during package review.
              </p>
              <CheckGrid
                items={checkItemsFromStrings(KIT_BOUNDARIES)}
                labelledBy="kits-boundaries-h"
              />
            </div>
          </div>
        </section>

        <section className="wb-section" aria-label="Package posture and markdown exports">
          <div className="wb-closing">
            <p className="wb-note">
              Kits ship as named packages with permission level, verification, and
              related contracts. Kit One is Design Review. Future kits follow the
              same anatomy and the site drift rule: every public UI change cites a
              contract token or an open tension.
            </p>
            <AgentActions mdPath="/kits.md" label="the kits index" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
