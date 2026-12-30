import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './continuity.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { ContinuityWaitlistForm } from './waitlist-form';
import { AgentActions } from '../lib/agent-actions';
import { ENGINE_CHECK_COUNT } from '../lib/check-definitions';

export const metadata: Metadata = pageMeta({
  title: 'Continuity',
  description:
    'Designesy Continuity: design judgment that stays current. Score, contract, verify, and keep the receipt. Early access waitlist. Open core stays free.',
  path: '/continuity',
  ogTitle: 'Continuity · Designesy',
  ogDescription:
    'Design judgment that stays current. Early access for Continuity: scheduled scans, drift alerts, and score history on work you ship with agents.',
  twitterDescription:
    'Design judgment that stays current: early access waitlist. designesy.org/continuity',
});

const CARDS = [
  {
    tag: 'Problem',
    title: 'Reviews that do not travel',
    body: '“Looks fine” dies in the handoff. Agents invent taste. Tokens stay in sync while judgment drifts.',
  },
  {
    tag: 'Promise',
    title: 'Judgment with a receipt',
    body: 'Score surfaces against a citable contract. Export the artifact. Re-score later and see what moved.',
  },
  {
    tag: 'For',
    title: 'Builders who ship with agents',
    body: 'Solo operators, product designers, and small studios who need a portable standard instead of another token GUI.',
  },
  {
    tag: 'Scope',
    title: 'Verification infrastructure',
    body: 'Built for repeatable scoring and contract enforcement that compounds across releases.',
  },
];

// Each tier's availability matches /pricing ("Open features are live today.
// Continuity features are in early access. Enterprise features are available
// by conversation"), paired with the one action that state allows.
const LADDER = [
  {
    name: 'Open',
    price: 'Free forever',
    body: `${ENGINE_CHECK_COUNT}-check score, drift radar, AI readiness, DTCG validation, CI gate. No credit card. 5 local score history.`,
    availability: 'Live today',
    action: { label: 'Start scoring', href: '/score' },
  },
  {
    name: 'Continuity',
    price: '$29 / month',
    body: 'Scheduled scans (daily/weekly), email drift alerts, 30-day score history + trend charts, baseline snapshots, multi-site dashboard (5 sites).',
    availability: 'Early access, waitlist',
    action: { label: 'Join the waitlist', href: '#waitlist-title' },
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    body: 'Private contract instance, private and staging URLs scored on your infrastructure, unlimited sites, on-prem scoring, dedicated CSM + SLA.',
    availability: 'By conversation',
    action: { label: 'Contact us', href: 'mailto:hello@designesy.org' },
  },
];

const LIVE_FREE = [
  {
    title: 'Open index',
    summary: 'Portable design intelligence catalog',
    path: '/open',
    href: '/open',
    external: false,
  },
  {
    title: 'Kit One · Design Review',
    summary: 'Eight-dimension inspection method',
    path: '/kits/design-review',
    href: '/kits/design-review',
    external: false,
  },
  {
    title: 'Score a site',
    summary: 'Director + portable score export on designesy.ai.studio',
    path: 'designesy.ai.studio',
    href: 'https://designesy.ai.studio/',
    external: true,
  },
];

export default function ContinuityPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page ct-page">
        <section className="wb-hero">
          <span className="wb-label">Early access · on a waitlist today · no charge to join · Designesy LLC</span>
          <h1 className="wb-h1">Design judgment that stays current.</h1>
          <p className="wb-lede">
            Continuity keeps score, contract, and verification on the work you
            ship, so taste does not reset every sprint or every agent run.
          </p>
          <p className="wb-note">
            {`Open core stays free: ${ENGINE_CHECK_COUNT}-check scoring, drift radar, AI readiness, DTCG validation. Continuity is the layer that remembers: scheduled scans, drift alerts, and score history at $29 a month for 5 sites.`}
          </p>
          <div className="wb-actions">
            <a href="#waitlist-title" className="wb-btn wb-btn--primary">
              Join the waitlist
            </a>
            <Link href="/pricing" className="wb-btn wb-btn--secondary">
              Compare plans
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ct-why-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ct-why-h">What Continuity is for</h2>
            <p className="wb-note">
              Portable verification that holds design judgment across sprints,
              handoffs, and agent runs.
            </p>
          </div>
          <div className="wb-grid-4">
            {CARDS.map((card, idx) => (
              <div key={card.tag} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-label">{card.tag}</p>
                <h3 className="wb-h3">{card.title}</h3>
                <p className="wb-note">{card.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ct-ladder-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ct-ladder-h">Offer ladder</h2>
            <p className="wb-note">
              Nothing on this page charges you yet: the prices below apply when
              founding access opens, after early conversations. Open tools stay
              free either way.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Continuity offer tiers">
            <table className="wb-table ct-table ct-ladder-table">
              <caption className="sr-only">
                Offer ladder across Open, Continuity, and Enterprise tiers.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Tier</th>
                  <th scope="col">Price</th>
                  <th scope="col">Included</th>
                  <th scope="col">Availability</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {LADDER.map((row) => (
                  <tr key={row.name}>
                    <th scope="row" className="ct-nowrap">{row.name}</th>
                    <td className="ct-nowrap">{row.price}</td>
                    <td className="ct-included">{row.body}</td>
                    <td className="ct-nowrap">{row.availability}</td>
                    <td className="ct-nowrap">
                      {row.action.href.startsWith('/') ? (
                        <Link href={row.action.href} className="wb-link">
                          {row.action.label}
                        </Link>
                      ) : (
                        <a href={row.action.href} className="wb-link">
                          {row.action.label}
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="waitlist-title">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2 ct-anchor" id="waitlist-title">
                Join the Continuity waitlist
              </h2>
              <p className="wb-note">
                Continuity is on a waitlist today. Leave your work email and we
                will reach out when founding access opens.
              </p>
              <ContinuityWaitlistForm />
            </div>
            <aside className="wb-cell wb-wall" aria-labelledby="waitlist-next">
              <h3 className="wb-h3" id="waitlist-next">
                What happens next
              </h3>
              <ol className="ct-steps">
                <li>
                  <span>
                    <strong>You join.</strong> No charge and no spam.
                  </span>
                </li>
                <li>
                  <span>
                    <strong>Early conversations.</strong> We talk with builders
                    to shape the monitoring features before billing starts.
                  </span>
                </li>
                <li>
                  <span>
                    <strong>Founding access.</strong> We write when it opens,
                    and only about Continuity.
                  </span>
                </li>
              </ol>
              <p className="wb-note">Open tools stay free either way.</p>
            </aside>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="ct-live-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="ct-live-h">Already live free</h2>
            <p className="wb-note">
              Open tools and portable packages you can use today without an
              account.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Free live surfaces">
            <table className="wb-table ct-table ct-live-table">
              <caption className="sr-only">
                Designesy surfaces already live and free today.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Surface</th>
                  <th scope="col">What it covers</th>
                  <th scope="col">Path</th>
                </tr>
              </thead>
              <tbody>
                {LIVE_FREE.map((item) => (
                  <tr key={item.href}>
                    <th scope="row" className="ct-nowrap">
                      {item.external ? (
                        <a
                          href={item.href}
                          className="wb-link"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {item.title}
                        </a>
                      ) : (
                        <Link href={item.href} className="wb-link">
                          {item.title}
                        </Link>
                      )}
                    </th>
                    <td>{item.summary}</td>
                    <td className="ct-nowrap">
                      <span className="wb-mono">{item.path}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-label="Page summary and markdown export">
          <div className="wb-closing">
            <p className="wb-note">
              Open core stays free forever. Continuity is on a waitlist today at
              $29 a month for 5 sites; see <Link href="/pricing" className="wb-link">Pricing</Link> for the full tier comparison.
            </p>
            <AgentActions mdPath="/continuity.md" label="the continuity page" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
