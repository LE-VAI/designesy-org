import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './open.css';
import { RouteLink } from '../lib/route-link';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { openIndex } from '../lib/open-index';
import { ENGINE_CHECK_COUNT } from '../hero-stats';
import { CheckGrid } from '../lib/check-grid';
import { checkItemsFromStrings } from '../lib/check-items';
import { ToggleRow } from '../lib/toggle-row';
import { pageMeta } from '../lib/site-meta';
import { ListenButton } from '../lib/listen-button';
import { OPEN_AUDIO } from '../lib/open-audio';
import { AgentActions } from '../lib/agent-actions';
import {
  JsonLd,
  creativeWorkJsonLd,
  datasetJsonLd,
} from '../lib/json-ld';
import { CONTRACT_VERSION } from '../lib/design-system-contract';

// Where each kind of reader starts (the line beside it says what they do).
const START_AT: Record<string, string> = {
  People: '/open',
  Agents: '/open.json',
  Builders: '/contracts/design-system',
};

// The role column of "Related": what each surface is.
const RELATED = [
  {
    href: '/contracts/design-system',
    title: 'Design system contract',
    meta: `${CONTRACT_VERSION} · tokens, motion, components, adopted lab rules`,
    side: 'Contract · human + machine',
  },
  {
    href: '/kits/design-review',
    title: 'Use Kit One · Design Review',
    meta: 'Portable agent prompt',
    side: 'Kit · human + machine',
  },
  {
    href: '/open/handoff',
    title: 'Open handoff pack',
    meta: 'Share copy, agent prompt, verification paths',
    side: 'Share pack',
  },
  {
    href: '/review/keyboard',
    title: 'Keyboard path · site-wide',
    meta: 'Skip link, main landmark, shared chrome',
    side: 'Verification',
  },
  {
    href: '/docs',
    title: 'Docs',
    meta: 'Mission, principles, architecture',
    side: 'Doctrine',
  },
];

// "External references": each standard or library and who publishes it.
const EXTERNAL = [
  {
    href: 'https://www.designtokens.org/',
    title: 'W3C Design Tokens Format Module 2025.10',
    meta: 'Canonical token standard: color, dimension, motion (duration, cubicBezier, transition)',
    side: 'W3C Community Group',
  },
  {
    href: 'https://llmstxt.org',
    title: 'llms.txt',
    meta: 'Agent-facing website context standard',
    side: 'Jeremy Howard · 2024',
  },
  {
    href: 'https://agents.md',
    title: 'AGENTS.md',
    meta: 'Repo-level agent guidance format, used by 60k+ projects',
    side: 'Linux Foundation',
  },
  {
    href: 'https://github.com/Danilaa1/cuelume',
    title: 'Cuelume v0.2.2',
    meta: 'Interaction sound engine: powers acoustic tokens',
    side: 'MIT · Daniel Belyi',
  },
  {
    href: 'https://transitions.dev',
    title: 'transitions.dev',
    meta: 'Transition gallery: duration scale cross-referenced in contract',
    side: 'Matthew Antalik',
  },
  {
    href: 'https://github.com/google-labs-code/design.md',
    title: 'design.md',
    meta: `Input format for AI coding agents: YAML tokens + markdown prose. The brief layer this contract extends with ${ENGINE_CHECK_COUNT} verification checks.`,
    side: 'Google Labs',
  },
];

export const metadata: Metadata = pageMeta({
  title: 'Open design intelligence',
  description:
    'Canonical public source for Designesy open design intelligence: portable design judgment as contracts, kits, labs, and field checks for people and agents. Prefer open.json for machine ingest.',
  path: '/open',
  ogDescription:
    'Fetchable design rules, review kits, labs, and field checks. Human index and machine feed: the primary Designesy reference.',
  twitterDescription:
    'Portable design judgment · machine catalog open.json · designesy.org/open',
});

const KIND_LABEL: Record<string, string> = {
  contract: 'Contract',
  kit: 'Kit',
  lab: 'Lab',
  review: 'Review',
  tool: 'Tool',
};

export default function OpenPage() {
  const o = openIndex;

  return (
    <>
      <JsonLd
        data={[
          creativeWorkJsonLd({
            name: o.name,
            description: o.lede,
            url: o.public_url,
            version: o.version,
            related: [o.machine_url, o.discovery.llms_txt, o.discovery.agent_json],
          }),
          datasetJsonLd({
            name: o.name,
            description: o.identity,
            url: o.public_url,
            machineUrl: o.machine_url,
            version: o.version,
            keywords: [...o.topics],
            dateModified: o.updated,
          }),
        ]}
      />
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page open-page">
        <section className="wb-hero">
          <div className="wb-label">{`Open catalog · v${o.version} · updated ${o.updated}`}</div>
          <h1 className="wb-h1">{o.name}</h1>
          <p className="wb-lede">{o.lede}</p>
          <p className="wb-note">
            Portable design rules, prompts, and verification people and agents
            can fetch, run, and remix. This is the canonical Designesy
            reference: human index and machine feed stay synchronized.
          </p>
          <div className="wb-actions">
            <a
              href="/open.json"
              className="wb-btn wb-btn--primary"
              data-cuelume-hover="chime"
              data-cuelume-press
            >
              Open machine catalog
            </a>
            <a
              href="/llms.txt"
              className="wb-btn wb-btn--secondary"
              data-cuelume-hover="chime"
              data-cuelume-press
            >
              Read agent brief
            </a>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="open-thesis-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="open-thesis-h">Thesis</h2>
            <p className="wb-prose">
              <strong>What open means here.</strong>
              {` ${o.thesis}`}
            </p>
          </div>
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Machine root</p>
              <h3 className="wb-h3">/open.json</h3>
              <p className="wb-note">
                Public catalog root and agent brief at /llms.txt, synchronized
                with this index.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Published artifacts</p>
              <p className="wb-figure">{`${o.packages.length} packages`}</p>
              <p className="wb-note">
                {`Stack: contracts, kits, labs, reviews, and tools, plus ${o.machine_exports.length} machine exports.`}
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Access and CORS</p>
              <h3 className="wb-h3">Public, CORS-open</h3>
              <p className="wb-note">
                {`${o.ingest.cors}. Read-only handoffs by default.`}
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Licence</p>
              <h3 className="wb-h3">
                <a
                  href={o.authority.license}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wb-link"
                >
                  CC BY 4.0 ↗
                </a>
              </h3>
              <p className="wb-note">
                {`Published by ${o.authority.publisher}. Cite designesy.org when reusing package rules.`}
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="open-howto-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="open-howto-h">How to use</h2>
            <p className="wb-note">
              Entry path by reader role. Select a row to check off a step during
              handoff.
            </p>
          </div>
          <div className="open-toggle-list" role="list">
            {o.how_to_use.map((item, i) => (
              <ToggleRow key={item.title} index={String(i + 1).padStart(2, '0')}>
                <span className="row-body">
                  <span className="row-title">{item.title}</span>
                  <span className="row-meta">{item.meta}</span>
                </span>
                {START_AT[item.title] ? (
                  <span className="row-side">
                    <span className="row-side-line">{START_AT[item.title]}</span>
                  </span>
                ) : null}
              </ToggleRow>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-labelledby="open-packages-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="open-packages-h">Packages</h2>
            <p className="wb-note">
              Live portable packages. Machine URLs are CORS-open JSON for agents
              and tools. A row with a play button carries a spoken abstract:
              automated voice, synthesized ahead of time, served as static
              audio.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Open packages catalog">
            <table className="wb-table open-packages-table">
              <caption className="sr-only">
                Portable packages in the Designesy open catalog, with human routes, machine JSON paths, spoken abstracts, and versions.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="open-num">No.</th>
                  <th scope="col">Artifact</th>
                  <th scope="col">Paths</th>
                  <th scope="col">Audio</th>
                  <th scope="col">Version and surface</th>
                </tr>
              </thead>
              <tbody>
                {o.packages.map((pkg, i) => (
                  <tr
                    key={pkg.id}
                    className={`row--listen${OPEN_AUDIO[pkg.id] ? ' has-listen' : ''}`}
                  >
                    <td className="open-num">{String(i + 1).padStart(2, '0')}</td>
                    <th scope="row">
                      <span className="open-pkg-title">
                        {`${pkg.number ? `${KIND_LABEL[pkg.kind]} ${pkg.number}` : KIND_LABEL[pkg.kind]} · ${pkg.title}`}
                      </span>
                      <span className="open-pkg-lede">{pkg.lede}</span>
                    </th>
                    <td>
                      <div className="open-paths-col">
                        <div className="open-path-line">
                          <Link
                            href={pkg.path}
                            className="wb-link"
                            data-cuelume-hover="tick"
                          >
                            {pkg.path}
                          </Link>
                        </div>
                        {pkg.machine_path ? (
                          <div className="open-path-line">
                            <a
                              href={pkg.machine_path}
                              className="wb-link wb-mono"
                              data-cuelume-hover="chime"
                            >
                              {pkg.machine_path}
                            </a>
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td className="open-audio-cell">
                      {OPEN_AUDIO[pkg.id] ? (
                        <ListenButton pkgId={pkg.id} title={pkg.title} />
                      ) : (
                        <>
                          <span aria-hidden="true">–</span>
                          <span className="sr-only">No spoken summary</span>
                        </>
                      )}
                    </td>
                    <td className="open-meta-cell">
                      {`v${pkg.version} · ${pkg.machine_path ? 'JSON, CORS-open' : 'human surface'}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="open-exports-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="open-exports-h">Machine exports</h2>
            <p className="wb-note">
              Direct machine endpoints served with open CORS headers. Prefer
              structured JSON, SKILL.md, or OpenAPI exports over HTML scraping
              when both exist.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Machine exports">
            <table className="wb-table">
              <caption className="sr-only">
                Machine-readable exports published on designesy.org.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="open-num">No.</th>
                  <th scope="col">Export</th>
                  <th scope="col">What it serves</th>
                  <th scope="col">Path</th>
                </tr>
              </thead>
              <tbody>
                {o.machine_exports.map((item, i) => (
                  <tr key={item.path}>
                    <td className="open-num">{String(i + 1).padStart(2, '0')}</td>
                    <th scope="row">{item.title}</th>
                    <td>{item.meta}</td>
                    <td>
                      <RouteLink
                        href={item.path}
                        className="wb-link wb-mono"
                        data-cuelume-hover="bloom"
                        data-cuelume-press
                      >
                        {item.path}
                      </RouteLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-label="Standing rules and anti-patterns">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="open-rules-h">Standing rules</h2>
              <p className="wb-note">
                Invariants across every human surface and machine export. Select
                any item to mark it checked.
              </p>
              <CheckGrid
                stack
                items={checkItemsFromStrings(o.standing_rules)}
                labelledBy="open-rules-h"
              />
            </div>
            <div className="wb-cell wb-wall">
              <h2 className="wb-h2" id="open-anti-h">Anti-patterns</h2>
              <p className="wb-note">
                Failures of open design intelligence. Select any item to flag it
                during review.
              </p>
              <CheckGrid
                stack
                items={checkItemsFromStrings(o.anti_patterns, { avoid: true })}
                labelledBy="open-anti-h"
              />
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="open-related-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="open-related-h">Related</h2>
            <p className="wb-note">
              Companion contracts, review kits, share packs, and verification
              paths across designesy.org.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Related surfaces">
            <table className="wb-table">
              <caption className="sr-only">Related Designesy surfaces.</caption>
              <thead>
                <tr>
                  <th scope="col" className="open-num">No.</th>
                  <th scope="col">Surface</th>
                  <th scope="col">What it holds</th>
                  <th scope="col">Role</th>
                  <th scope="col">Path</th>
                </tr>
              </thead>
              <tbody>
                {RELATED.map((item, i) => (
                  <tr key={item.href}>
                    <td className="open-num">{String(i + 1).padStart(2, '0')}</td>
                    <th scope="row">
                      <Link
                        href={item.href}
                        className="wb-link"
                        data-cuelume-hover="bloom"
                        data-cuelume-press
                      >
                        {item.title}
                      </Link>
                    </th>
                    <td>{item.meta}</td>
                    <td>{item.side}</td>
                    <td>
                      <span className="wb-mono">{item.href}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="open-external-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="open-external-h">External references</h2>
            <p className="wb-note">
              Designesy builds on open standards, community proposals, and
              open-source libraries. These are the external surfaces cited in
              the contract and labs.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="External references">
            <table className="wb-table">
              <caption className="sr-only">
                External standards and open-source libraries cited by Designesy.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="open-num">No.</th>
                  <th scope="col">Reference</th>
                  <th scope="col">Scope</th>
                  <th scope="col">Publisher</th>
                </tr>
              </thead>
              <tbody>
                {EXTERNAL.map((item, i) => (
                  <tr key={item.href}>
                    <td className="open-num">{String(i + 1).padStart(2, '0')}</td>
                    <th scope="row">
                      <a
                        href={item.href}
                        className="wb-link"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-cuelume-hover="chime"
                        data-cuelume-press
                      >
                        {`${item.title} ↗`}
                      </a>
                    </th>
                    <td>{item.meta}</td>
                    <td>{item.side}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-label="Handoff summary and markdown exports">
          <div className="wb-closing">
            <p className="wb-note">
              {`${o.handoff_line} Machine feed is CORS-open JSON. Packages without a machine URL are human-first evidence surfaces until a schema is published.`}
            </p>
            <AgentActions mdPath="/open.md" label="the open index" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
