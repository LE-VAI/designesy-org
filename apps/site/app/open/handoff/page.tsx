import type { Metadata } from 'next';
import Link from 'next/link';
import '../../waveb.css';
import './handoff.css';
import { RouteLink } from '../../lib/route-link';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { openIndex } from '../../lib/open-index';
import { pageMeta } from '../../lib/site-meta';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { AgentActions } from '../../lib/agent-actions';
import { HandoffCopyButton } from './handoff-copy';

export const metadata: Metadata = pageMeta({
  title: 'Open handoff',
  description:
    'First public handoff pack for Designesy Open: short share copy, agent prompt, package links, and verification paths pointing at /open.',
  path: '/open/handoff',
  ogDescription:
    'Portable share packet for open design intelligence: human path, machine feed, and first post copy.',
  twitterDescription: 'Share open design intelligence · designesy.org/open/handoff',
});

const KIND_LABEL: Record<string, string> = {
  contract: 'Contract',
  kit: 'Kit',
  lab: 'Lab',
  review: 'Review',
  tool: 'Tool',
};

const SHARE_POSTS = [
  {
    role: 'Root',
    text: 'Open design intelligence is live.\n\nContracts, kits, labs, and field checks people and agents can fetch, run, and remix.\n\nStart at designesy.org/open\nMachine feed: designesy.org/open.json',
  },
  {
    role: 'Reply 1',
    text:
      'What ships in the catalog:\n\n• Design system contract ' +
      CONTRACT_VERSION +
      '\n• Use Kit One · Design Review\n• Lab One · Poise, Lab Two · Takt, Lab Three · Cadence, and Lab Four · Acoustics\n• Field checks, site review, and keyboard path\n\nHuman page and machine export stay synchronized.',
  },
  {
    role: 'Reply 2',
    text: 'How to use it:\n\nPeople open /open and apply a package.\nAgents fetch open.json, then the package machine URL, then run the kit.\nBuilders cite a contract token or name an open tension before shipping UI.',
  },
  {
    role: 'Reply 3',
    text: 'Open is portable design judgment with verification paths.\n\nContracts, kits, labs, and field checks people and agents can fetch and run.\n\ndesignesy.org/open',
  },
];

// Each primary path and what it serves.
const PRIMARY_PATHS = [
  {
    href: '/open',
    title: 'Human index',
    meta: 'designesy.org/open',
    format: 'HTML',
  },
  {
    href: '/open.json',
    title: 'Machine feed',
    meta: 'designesy.org/open.json',
    format: 'JSON · CORS-open',
  },
  {
    href: '/kits/design-review',
    title: 'Use Kit One · Design Review',
    meta: 'First agent-ready package',
    format: 'HTML + JSON',
  },
  {
    href: '/contracts/design-system',
    title: 'Design system contract ' + CONTRACT_VERSION,
    meta: 'Portable judgment',
    format: 'HTML + JSON',
  },
];

const VERIFY = [
  {
    title: 'Human index resolves',
    meta: 'GET /open returns the catalog people can read',
  },
  {
    title: 'Machine feed resolves',
    meta: 'GET /open.json returns package list + machine_exports',
  },
  {
    title: 'Kit export resolves',
    meta: 'GET /kits/design-review.json returns the prompt package',
  },
  {
    title: 'Contract export resolves',
    meta: 'GET /contracts/design-system.json returns ' + CONTRACT_VERSION + ' rules',
  },
  {
    title: 'Handoff stays short',
    meta: 'Share copy points at /open, with public package URLs only',
  },
];

const RELATED = [
  {
    href: '/open',
    title: 'Open index',
    meta: 'Human catalog and machine exports',
  },
  {
    href: '/privacy',
    title: 'Privacy',
    meta: 'Plain-language collection and open export scope',
  },
  {
    href: '/review/keyboard',
    title: 'Keyboard path',
    meta: 'Site-wide skip link, tab order, and focus proof',
  },
  {
    href: '/docs',
    title: 'Docs',
    meta: 'Mission, principles, and system architecture',
  },
];

export default function OpenHandoffPage() {
  const o = openIndex;

  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page ho-page">
        <section className="wb-hero">
          <div className="wb-label">{`Open · Handoff · catalog v${o.version} · updated ${o.updated}`}</div>
          <h1 className="wb-h1">Open handoff</h1>
          <p className="wb-lede">
            First public share pack for open design intelligence.
          </p>
          <p className="wb-note">
            Use this when posting, briefing an agent, or pointing a collaborator
            at portable Designesy packages. The destination is always /open and
            /open.json. Public and read-only by default.
          </p>
          <div className="wb-actions">
            <Link
              href="/open"
              className="wb-btn wb-btn--primary"
              data-cuelume-hover="tick"
              data-cuelume-press
            >
              Open human index
            </Link>
            <a
              href="/open.json"
              className="wb-btn wb-btn--secondary"
              data-cuelume-hover="tick"
              data-cuelume-press
            >
              Open machine feed
            </a>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ho-line-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ho-line-h">
              One-line handoff
            </h2>
            <p className="wb-note">
              Shows a short human line. Copy grabs the full agent brief: paste
              it into your AI tool so it can fetch open.json and apply packages.
            </p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <div className="wb-label">Share this</div>
              <p className="wb-lede">{o.handoff_line}</p>
              <div className="wb-actions">
                <HandoffCopyButton
                  text={o.agent_prompt}
                  label="Copy agent brief"
                  copiedLabel="Copied agent brief"
                />
              </div>
            </div>
            <div className="wb-cell wb-wall">
              <div className="wb-label">Packet scope</div>
              <p className="wb-prose">
                <strong>Human and machine parity.</strong>
                {` Points collaborators to /open across ${o.packages.length} published packages and agents to /open.json across ${o.machine_exports.length} CORS-open exports.`}
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ho-paths-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ho-paths-h">
              Primary paths
            </h2>
            <p className="wb-note">
              Canonical entry points for human readers, agents, and builders.
            </p>
          </div>
          <div className="wb-grid-4">
            {PRIMARY_PATHS.map((item, i) => (
              <div
                key={item.href}
                className={`wb-cell${i > 0 ? ' wb-wall' : ''}`}
              >
                <div className="wb-label">
                  {`${String(i + 1).padStart(2, '0')} · ${item.format}`}
                </div>
                <h3 className="wb-h3">
                  <RouteLink
                    href={item.href}
                    className="wb-link"
                    data-cuelume-hover="bloom"
                    data-cuelume-press
                  >
                    {item.title}
                  </RouteLink>
                </h3>
                <p className="wb-note">{item.meta}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ho-thread-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ho-thread-h">
              Suggested public thread
            </h2>
            <p className="wb-note">
              Draft copy for sharing @designesy updates. Use any post copy
              button before publishing.
            </p>
          </div>
          <div className="wb-grid-2">
            {SHARE_POSTS.map((post, i) => (
              <div
                key={post.role}
                className={`wb-cell${i % 2 === 1 ? ' wb-wall' : ''}`}
              >
                <div className="wb-label">
                  {`${String(i + 1).padStart(2, '0')} · ${Array.from(post.text).length} characters`}
                </div>
                <h3 className="wb-h3">{post.role}</h3>
                <p className="wb-prose ho-post-text">{post.text}</p>
                <div className="wb-actions ho-post-actions">
                  <HandoffCopyButton
                    text={post.text}
                    label={`Copy ${post.role}`}
                    copiedLabel={`Copied ${post.role}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ho-prompt-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ho-prompt-h">
              Agent prompt
            </h2>
            <p className="wb-note">
              Copy the block. Paste into an AI tool that can fetch URLs. The
              agent will fetch the open index, choose the right package, and
              apply the rules. Read-only by default.
            </p>
          </div>
          <div className="ho-prompt-head">
            <div className="wb-label">Paste-ready agent brief</div>
            <HandoffCopyButton
              text={o.agent_prompt}
              label="Copy agent prompt"
              copiedLabel="Copied agent prompt"
            />
          </div>
          <pre className="wb-pre ho-prompt">
            <code>{o.agent_prompt}</code>
          </pre>
        </section>

        <section className="wb-section" aria-labelledby="ho-catalog-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ho-catalog-h">
              Catalog snapshot
            </h2>
            <p className="wb-note">
              {`${o.packages.length} portable packages currently indexed in open.json, with human routes and machine exports.`}
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Catalog snapshot table">
            <table className="wb-table">
              <caption className="sr-only">
                Portable packages in the Designesy open catalog.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="ho-num">No.</th>
                  <th scope="col">Package</th>
                  <th scope="col">Kind</th>
                  <th scope="col">Version</th>
                  <th scope="col">Machine export</th>
                </tr>
              </thead>
              <tbody>
                {o.packages.map((pkg, i) => (
                  <tr key={pkg.id}>
                    <td className="ho-num">{String(i + 1).padStart(2, '0')}</td>
                    <th scope="row">
                      <RouteLink
                        href={pkg.path}
                        className="wb-link"
                        data-cuelume-hover="tick"
                      >
                        {pkg.title}
                      </RouteLink>
                    </th>
                    <td className="ho-nowrap">
                      {pkg.number
                        ? `${KIND_LABEL[pkg.kind]} ${pkg.number}`
                        : KIND_LABEL[pkg.kind]}
                    </td>
                    <td className="ho-nowrap">
                      {pkg.version ? `v${pkg.version}` : '–'}
                    </td>
                    <td>
                      {pkg.machine_path ? (
                        <RouteLink
                          href={pkg.machine_path}
                          className="wb-link wb-mono"
                          data-cuelume-hover="chime"
                        >
                          {pkg.machine_path}
                        </RouteLink>
                      ) : (
                        'Human surface'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ho-verify-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ho-verify-h">
              Verification
            </h2>
            <p className="wb-note">
              Checks confirming the handoff surface and its machine exports
              resolve.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Verification checks">
            <table className="wb-table">
              <caption className="sr-only">
                Verification checks for the open handoff pack.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="ho-num">No.</th>
                  <th scope="col">Check</th>
                  <th scope="col">Expected behavior</th>
                </tr>
              </thead>
              <tbody>
                {VERIFY.map((item, i) => (
                  <tr key={item.title}>
                    <td className="ho-num">{String(i + 1).padStart(2, '0')}</td>
                    <th scope="row">{item.title}</th>
                    <td>{item.meta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ho-related-h">
          <h2 className="wb-h2" id="ho-related-h">
            Related
          </h2>
          <div className="wb-grid-4">
            {RELATED.map((item, i) => (
              <div
                key={item.href}
                className={`wb-cell${i > 0 ? ' wb-wall' : ''}`}
              >
                <div className="wb-mono">{item.href}</div>
                <h3 className="wb-h3">
                  <Link
                    href={item.href}
                    className="wb-link"
                    data-cuelume-hover="tick"
                  >
                    {item.title}
                  </Link>
                </h3>
                <p className="wb-note">{item.meta}</p>
              </div>
            ))}
          </div>
        </section>

        <section
          className="wb-section"
          aria-label="Handoff summary and markdown exports"
        >
          <div className="wb-closing">
            <p className="wb-note">
              {`${o.handoff_line} All links resolve to public, read-only package surfaces.`}
            </p>
            <AgentActions mdPath="/open/handoff.md" label="the open handoff" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
