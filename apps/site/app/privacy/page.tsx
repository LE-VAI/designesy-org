import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './privacy.css';
import { RouteLink } from '../lib/route-link';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { AgentActions } from '../lib/agent-actions';

export const metadata: Metadata = pageMeta({
  title: 'Privacy',
  description:
    'Designesy privacy: what this public surface collects, what it does not, and how machine exports stay open without turning visitors into product.',
  path: '/privacy',
  ogDescription:
    'Plain-language trust surface for designesy.org: logs, contact, open exports, and what we do not track.',
  twitterDescription: 'Trust language for designesy.org · designesy.org/privacy',
});

const UPDATED = '2026-07-19';

const PRINCIPLES = [
  {
    num: '01',
    title: 'Public by design, minimal by default',
    desc: 'designesy.org is an institutional surface for design intelligence. Its purpose is clarity, review, and portable rules. It does not harvest personal data for ads or resale.',
  },
  {
    num: '02',
    title: 'Empty is better than filler',
    desc: 'We do not invent tracking claims, cookie walls, or consent theater for features this site does not run. What is stated here is what is operated.',
  },
  {
    num: '03',
    title: 'Open packages are intentional',
    desc: 'Machine exports such as open.json and kit JSON are public so people and agents can fetch design rules. That openness is a product choice. The exports carry design rules and no data about you.',
  },
  {
    num: '04',
    title: 'Contact stays voluntary',
    desc: 'Email is the contact path. Writing to us is optional. Messages are used to respond and operate the organization. They are never used to build marketing profiles.',
  },
];

// Each item states who holds it and the line it never crosses, both taken
// from its own description (and principle 04 for mail).
const COLLECT = [
  {
    title: 'What you send us',
    meta: 'Email you choose to write to hello@designesy.org, and any files or context you attach. Used to reply and run Designesy LLC work.',
    held: 'Held by Designesy LLC',
    limit: 'No marketing profiles',
  },
  {
    title: 'Continuity waitlist',
    meta: 'If you join /continuity, we collect the work email and optional role, interest, site URL, and note you submit. Used only to operate the Continuity early-access list and related product access. It is not sold and not used for ad profiles.',
    held: 'Held by Designesy LLC',
    limit: 'Not sold · no ad profiles',
  },
  {
    title: 'What the host may log',
    meta: 'Standard web-host logs for reliability and abuse defense: request path, approximate time, user-agent, and network address as retained by the hosting provider. Not used for advertising profiles on this surface.',
    held: 'Kept by the hosting provider',
    limit: 'No ad profiles',
  },
  {
    title: 'Usage counts for the score API and MCP tools',
    meta: 'For each day: how many calls each MCP tool and the score API received, which kind of client made them (browser, MCP, GitHub Action, CLI, or script), and an approximate number of distinct callers. Callers are counted through a one-way hash of the network address, salted per day, inside a counting sketch that cannot list them. The URL scored, any contract, and the address itself are not stored. Counts expire after 400 days.',
    held: 'Held by Designesy LLC',
    limit: 'No URLs or addresses · 400 days',
  },
  {
    title: 'What the browser keeps locally',
    meta: 'Interface preferences that stay on your device when present (for example sound or motion preference used by live labs). These are not sold and are not required for reading docs.',
    held: 'Stays on your device',
    limit: 'Not sold · not required',
  },
];

const DO_NOT = [
  'Sell personal data',
  'Run third-party advertising trackers on this surface',
  'Require an account to read public docs, contracts, kits, labs, or Open',
  'Turn open machine feeds into a dossier about individual visitors',
  'Ask for more personal detail than the work requires',
];

// Each export's row shows its route, as the link goes, and its format.
const OPEN_SCOPE = [
  {
    href: '/open',
    title: 'Open index',
    meta: 'Human catalog of portable packages',
    format: 'Page',
  },
  {
    href: '/open.json',
    title: 'open.json',
    meta: 'Machine feed of contracts, kits, labs, and reviews',
    format: 'JSON',
  },
  {
    href: '/kits/design-review.json',
    title: 'Design Review kit JSON',
    meta: 'Portable agent prompt and verification shape',
    format: 'JSON',
  },
  {
    href: '/contracts/design-system.json',
    title: 'Design system contract JSON',
    meta: 'Portable design judgment export',
    format: 'JSON',
  },
];

const pad = (n: number) => String(n).padStart(2, '0');

export default function PrivacyPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page privacy-page">
        <section className="wb-hero">
          <h1 className="wb-h1">Privacy</h1>
          <p className="wb-lede">Designesy treats privacy as infrastructure.</p>
          <p className="wb-note">
            This page states how the public designesy.org surface handles
            information: what is collected, what is not, and how open design
            intelligence stays fetchable without turning visitors into product.
            Operator: Designesy LLC. Contact:{' '}
            <a href="mailto:hello@designesy.org" className="wb-link" data-cuelume-hover="droplet">
              hello@designesy.org
            </a>
            .
          </p>
          <div className="wb-actions">
            <a href="mailto:hello@designesy.org" className="wb-btn wb-btn--primary">
              Write to hello@designesy.org
            </a>
            <a href="#collect" className="wb-btn wb-btn--secondary">
              What may be collected
            </a>
          </div>
        </section>

        <section className="wb-section" aria-label="About this page">
          <dl className="wb-grid-4 privacy-facts">
            <div className="wb-cell">
              <dt className="wb-label">Surface</dt>
              <dd className="wb-note">Public trust surface</dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt className="wb-label">Language</dt>
              <dd className="wb-note">Plain language · not a cookie wall</dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt className="wb-label">Operator</dt>
              <dd className="wb-note">Designesy LLC</dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt className="wb-label">Updated</dt>
              <dd className="wb-note">
                <time dateTime={UPDATED}>{UPDATED}</time>
              </dd>
            </div>
          </dl>
        </section>

        <section className="wb-section" aria-labelledby="privacy-stance-h">
          <div className="wb-sec-head privacy-stance">
            <h2 className="wb-h2" id="privacy-stance-h">
              Stance
            </h2>
            <div className="wb-cell">
              <p className="wb-label">Working sentence</p>
              <p className="wb-prose">
                The public site exists so people and agents can inspect design
                rules, review practice, and portable packages. Trust is part of
                that product: fewer hidden systems, clearer defaults, and no
                invented surveillance language.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="privacy-principles-h">
          <h2 className="wb-h2" id="privacy-principles-h">
            Principles
          </h2>
          <ol className="wb-grid-4 privacy-principles">
            {PRINCIPLES.map((item, i) => (
              <li key={item.num} className={`wb-cell${i > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-mono">{item.num}</p>
                <h3 className="wb-h3">{item.title}</h3>
                <p className="wb-note">{item.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Both lists are statements of fact, so their rows are static: no
            toggle, no check well. A pressable row with an empty box beside
            each disclosure read as a consent toggle, the theatre principle
            02 says this page does not run. */}
        <section className="wb-section" id="collect" aria-labelledby="privacy-collect-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="privacy-collect-h">
              What may be collected
            </h2>
            <p className="wb-note">
              Each item names who holds it and the line it never crosses.
            </p>
          </div>
          <ol className="privacy-rows">
            {COLLECT.map((item, i) => (
              <li className="privacy-row" key={item.title}>
                <div className="privacy-row-head">
                  <p className="wb-mono">{pad(i + 1)}</p>
                  <h3 className="wb-h3">{item.title}</h3>
                </div>
                <p className="wb-prose privacy-row-body">{item.meta}</p>
                <dl className="privacy-row-facts">
                  <div>
                    <dt className="wb-label">Who holds it</dt>
                    <dd className="wb-note">{item.held}</dd>
                  </div>
                  <div>
                    <dt className="wb-label">Limit</dt>
                    <dd className="wb-note">{item.limit}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ol>
        </section>

        <section className="wb-section" aria-labelledby="privacy-donot-h">
          <div className="wb-sec-head privacy-donot">
            <h2 className="wb-h2" id="privacy-donot-h">
              What we do not do here
            </h2>
            <ol className="privacy-donot-list">
              {DO_NOT.map((item, i) => (
                <li key={item}>
                  <span className="wb-mono" aria-hidden="true">
                    {pad(i + 1)}
                  </span>
                  <span className="wb-note">{item}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="privacy-open-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="privacy-open-h">
              Open exports
            </h2>
            <p className="wb-note">
              These routes publish design packages on purpose. They describe
              Designesy systems and review cargo. They are not personal profiles
              of site visitors.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Open exports table">
            <table className="wb-table">
              <caption className="sr-only">
                Open exports: each route, what it publishes, and its format.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Export</th>
                  <th scope="col">What it publishes</th>
                  <th scope="col">Route</th>
                  <th scope="col">Format</th>
                </tr>
              </thead>
              <tbody>
                {OPEN_SCOPE.map((item) => (
                  <tr key={item.href}>
                    <th scope="row">{item.title}</th>
                    <td>{item.meta}</td>
                    <td>
                      <RouteLink href={item.href} className="wb-link privacy-route" data-cuelume-press>
                        {item.href}
                      </RouteLink>
                    </td>
                    <td>{item.format}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="privacy-third-h">
          <h2 className="wb-h2" id="privacy-third-h">
            Third parties
          </h2>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h3 className="wb-h3">Hosting and mail</h3>
              <p className="wb-prose">
                The site is served through a web host and content delivery
                network. Those providers process the technical request data needed
                to deliver pages. Email is handled through ordinary mail
                infrastructure when you write to us. We do not add separate
                advertising SDKs to this public surface.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <h3 className="wb-h3">If this changes</h3>
              <p className="wb-prose">
                If Designesy adds accounts, analytics products, payment flows, or
                other personal-data systems, this page will be updated before
                those systems become the default public path. Silence is not
                adoption of hidden tracking.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="privacy-requests-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="privacy-requests-h">
              Requests
            </h2>
            <p className="wb-note">
              For privacy questions, correction requests about correspondence you
              sent, or operational concerns, write to{' '}
              <a href="mailto:hello@designesy.org" className="wb-link" data-cuelume-hover="droplet">
                hello@designesy.org
              </a>
              . Include enough context to locate the request. We respond as an organization.
            </p>
          </div>
          <div className="wb-actions">
            <Link href="/docs" className="wb-btn wb-btn--secondary" data-cuelume-press="tick">
              Docs
            </Link>
            <Link href="/open" className="wb-btn wb-btn--secondary" data-cuelume-press="tick">
              Open
            </Link>
            <Link href="/contracts/design-system" className="wb-btn wb-btn--secondary" data-cuelume-press="tick">
              Design system
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="Markdown export">
          <div className="wb-closing">
            <p className="wb-note">
              Plain language, updated {UPDATED}. Agents can read this page as
              Markdown.
            </p>
            <AgentActions mdPath="/privacy.md" label="the privacy page" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
