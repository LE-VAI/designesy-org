import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './pricing.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { AgentActions } from '../lib/agent-actions';
import { ENGINE_CHECK_COUNT, ENGINE_SCORED_CHECK_COUNT } from '../lib/check-definitions';
import { BASELINE_IDS } from '../lib/own-contract/baseline';
import { FIDELITY_IDS } from '../lib/own-contract/formula';
import {
  REVIEW_CHECKOUT_URL,
  REVIEW_CTA_LABEL,
  REVIEW_DISCLOSURE,
  REVIEW_OFFER_PATH,
  REVIEW_PRICE,
} from '../lib/review-offer';
import { TIERS } from './tiers';

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: 'Pricing',
  description:
    'Designesy pricing: open core stays free, CI gate and score API included. Continuity, on a waitlist today, will add scheduled scans, drift alerts, and score history at $29 a month for 5 sites. Enterprise runs private scoring on your own infrastructure.',
  path: '/pricing',
  ogTitle: 'Pricing · Designesy',
  ogDescription:
    'Open core free forever, CI gate included. Continuity, on a waitlist today: $29 a month for 5 sites, with scheduled scans and drift alerts. Enterprise for private, on-prem scoring.',
});

function Included() {
  return (
    <>
      <span className="pricing-compare-check" aria-hidden="true">✓</span>
      <span className="sr-only">Included</span>
    </>
  );
}

function NotIncluded() {
  return (
    <>
      <span className="pricing-compare-dash" aria-hidden="true">–</span>
      <span className="sr-only">Not included</span>
    </>
  );
}

export default function PricingPage() {
  return (
    <>
      <Topbar />
      <main id="main-content" data-pagefind-body className="wb-page pricing-page">
        <section className="wb-hero">
          <h1 className="wb-h1">Open core stays free.</h1>
          <p className="wb-lede">
            Score your site against your own contract, free, forever, and gate
            your CI on it. Continuity adds scheduled scans, drift alerts, and
            score history at $29 a month for 5 sites. Enterprise runs the engine
            on your own infrastructure, and a Designesy Review puts a person on
            your store or app flow for {REVIEW_PRICE}.
          </p>
          <p className="wb-note">
            No credit card to start. The free tier is the whole score engine.
          </p>
        </section>

        <section className="wb-section" aria-label="Pricing tiers">
          <div className="wb-grid-4 pricing-tiers-4">
            {TIERS.map((tier, idx) => (
              <div
                key={tier.name}
                className={`wb-cell pricing-tier-col${idx > 0 ? ' wb-wall' : ''}`}
              >
                <div className="pricing-tier-head">
                  <h2 className="wb-h3">{tier.name}</h2>
                  <div className="pricing-tier-price">
                    <span className="wb-figure" data-tabular>
                      {tier.price}
                    </span>
                    {tier.suffix && (
                      <span className="wb-label">{tier.suffix}</span>
                    )}
                  </div>
                  <p className="wb-note">{tier.sub}</p>
                </div>
                <ul className="pricing-tier-list">
                  {tier.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
                <div className="pricing-tier-action">
                  {tier.cta.href.startsWith('mailto:') ? (
                    <a
                      href={tier.cta.href}
                      className="wb-btn wb-btn--ghost pricing-cta-link"
                    >
                      {tier.cta.label} →
                    </a>
                  ) : (
                    <Link
                      href={tier.cta.href}
                      className={`wb-btn ${tier.primary ? 'wb-btn--primary' : 'wb-btn--secondary'} pricing-cta-link`}
                    >
                      {tier.cta.label}
                    </Link>
                  )}
                </div>
              </div>
            ))}

            <div className="wb-cell wb-wall pricing-tier-col">
              <div className="pricing-tier-head">
                <h2 className="wb-h3">Designesy Review</h2>
                <div className="pricing-tier-price">
                  <span className="wb-figure" data-tabular>
                    {REVIEW_PRICE}
                  </span>
                  <span className="wb-label">one-time</span>
                </div>
                <p className="wb-note">
                  A person reviews your store or app flow and hands you a
                  prioritized fix list for the barriers your shoppers hit.
                </p>
              </div>
              <ul className="pricing-tier-list">
                <li>{ENGINE_CHECK_COUNT} automated checks, each failure named</li>
                <li>8 review dimensions with verdict and evidence</li>
                <li>Manual WCAG 2.2 AA accessibility spot-check</li>
                <li>Prioritized P0 to P2 fix list</li>
                <li>1 re-score within 30 days after fixes</li>
                <li>Delivered in 5 business days</li>
              </ul>
              <div className="pricing-tier-action">
                <a
                  href={REVIEW_CHECKOUT_URL}
                  className="wb-btn wb-btn--secondary pricing-cta-link"
                >
                  {REVIEW_CTA_LABEL}
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="pricing-review-name">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="pricing-review-name">
                Designesy Review
              </h2>
              <p className="wb-note">
                One-time human review of one online store (up to 5 pages) or one
                app flow (up to 5 screens), for {REVIEW_PRICE}. Delivered in 5
                business days with one re-score within 30 days.
              </p>
              <p className="wb-note">{REVIEW_DISCLOSURE}</p>
              <div className="wb-actions">
                <Link href={REVIEW_OFFER_PATH} className="wb-link">
                  See what a Review covers →
                </Link>
              </div>
            </div>
            <dl className="wb-cell wb-wall pricing-dl">
              <div>
                <dt>Score</dt>
                <dd>{ENGINE_CHECK_COUNT} checks ({ENGINE_SCORED_CHECK_COUNT} automated), each failure named</dd>
              </div>
              <div>
                <dt>Review</dt>
                <dd>8 dimensions, a verdict and its evidence</dd>
              </div>
              <div>
                <dt>Spot-check</dt>
                <dd>Manual, WCAG 2.2 AA</dd>
              </div>
              <div>
                <dt>Verdict</dt>
                <dd>Fix list, P0 to P2</dd>
              </div>
              <div>
                <dt>Re-score</dt>
                <dd>1, within 30 days</dd>
              </div>
              <div>
                <dt>Delivery</dt>
                <dd>5 business days</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="wb-section" id="independence-firewall" aria-labelledby="pricing-firewall-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="pricing-firewall-h">
                Independence firewall
              </h2>
              <p className="wb-prose">
                <strong>
                  Designesy does not accept payment for scores or methodology
                  changes.
                </strong>{' '}
                Every score is computed by the same deterministic{' '}
                {ENGINE_CHECK_COUNT}-check engine against the same published
                contract. Enterprise customers pay for private scoring on their
                own infrastructure, never for a public score. If a scored site
                is also an enterprise customer, their public score is computed
                identically to any non-customer&rsquo;s score.
              </p>
            </div>
            <dl className="wb-cell wb-wall pricing-dl">
              <div>
                <dt>Scores</dt>
                <dd>Not for sale</dd>
              </div>
              <div>
                <dt>Methodology</dt>
                <dd>Not for sale</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="pricing-compare-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="pricing-compare-h">
              Feature comparison
            </h2>
            <p className="wb-note">
              All tiers use the same {ENGINE_CHECK_COUNT}-check engine and the
              same contract. The difference is monitoring, history, and
              infrastructure.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Feature comparison">
            <table className="wb-table pricing-compare">
              <caption className="sr-only">
                Feature comparison across Open, Continuity, and Enterprise tiers.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  <th scope="col" className="is-center">Open</th>
                  <th scope="col" className="is-center">Continuity</th>
                  <th scope="col" className="is-center">Enterprise</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{ENGINE_CHECK_COUNT}-check verification engine</td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                </tr>
                <tr>
                  <td>12-check drift radar</td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                </tr>
                <tr>
                  <td>10-check AI readiness</td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                </tr>
                <tr>
                  <td>DTCG token validation</td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                </tr>
                <tr>
                  <td>Embeddable SVG badge + receipt export</td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                </tr>
                <tr>
                  <td>Score history</td>
                  <td className="is-center">5 local</td>
                  <td className="is-center">30-day server</td>
                  <td className="is-center">1-year server</td>
                </tr>
                <tr>
                  <td>Scheduled scans</td>
                  <td className="is-center"><NotIncluded /></td>
                  <td className="is-center">Daily or weekly</td>
                  <td className="is-center">Custom schedule</td>
                </tr>
                <tr>
                  <td>Email drift alerts</td>
                  <td className="is-center"><NotIncluded /></td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                </tr>
                <tr>
                  <td>Baseline snapshots</td>
                  <td className="is-center"><NotIncluded /></td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                </tr>
                <tr>
                  <td>Multi-site dashboard</td>
                  <td className="is-center"><NotIncluded /></td>
                  <td className="is-center">5 sites</td>
                  <td className="is-center">Unlimited</td>
                </tr>
                <tr>
                  <td>Monitor your own contract (coming)</td>
                  <td className="is-center"><NotIncluded /></td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                </tr>
                <tr>
                  <td>CI gate (GitHub Action or CLI) + score API</td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                </tr>
                <tr>
                  <td>Score against your own contract</td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                  <td className="is-center"><Included /></td>
                </tr>
                <tr>
                  <td>Audit trail</td>
                  <td className="is-center"><NotIncluded /></td>
                  <td className="is-center"><NotIncluded /></td>
                  <td className="is-center"><Included /></td>
                </tr>
                <tr>
                  <td>On-prem scoring engine</td>
                  <td className="is-center"><NotIncluded /></td>
                  <td className="is-center"><NotIncluded /></td>
                  <td className="is-center"><Included /></td>
                </tr>
                <tr>
                  <td>SLA + dedicated CSM</td>
                  <td className="is-center"><NotIncluded /></td>
                  <td className="is-center"><NotIncluded /></td>
                  <td className="is-center"><Included /></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="wb-note">
            Open features are live today, except the row marked coming.
            Continuity features are in early access. Enterprise features are
            available by conversation:{' '}
            <a href="mailto:hello@designesy.org" className="wb-link">
              contact us
            </a>
            .
          </p>
        </section>

        <section className="wb-section" aria-labelledby="pricing-faq-h">
          <h2 className="wb-h2" id="pricing-faq-h">
            Questions
          </h2>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <details className="wb-details pricing-faq-item">
                <summary className="wb-summary pricing-faq-q">
                  What does &ldquo;early access&rdquo; mean?
                </summary>
                <div className="wb-details-body">
                  <p className="wb-prose">
                    Continuity is not yet live. We are talking to builders who
                    score work with agents to shape the monitoring features
                    before billing starts. Join the{' '}
                    <Link href="/continuity" className="wb-link">
                      waitlist
                    </Link>{' '}
                    if you want in early.
                  </p>
                </div>
              </details>
              <details className="wb-details pricing-faq-item">
                <summary className="wb-summary pricing-faq-q">
                  How many scores can I run on the free tier?
                </summary>
                <div className="wb-details-body">
                  <p className="wb-prose">
                    No hard cap. The free tier checks any URL against your own
                    contract ({FIDELITY_IDS.length} fidelity checks) and runs
                    the {BASELINE_IDS.length} baseline checks, keeping your last
                    5 runs in your browser. Continuity adds scheduled scans,
                    server-side history, and email drift alerts.
                  </p>
                </div>
              </details>
              <details className="wb-details pricing-faq-item">
                <summary className="wb-summary pricing-faq-q">
                  Can I score against my own design system?
                </summary>
                <div className="wb-details-body">
                  <p className="wb-prose">
                    Free on every tier: point the engine at your DESIGN.md or
                    DTCG tokens and check your live page against your own
                    system. Continuity watches your contract over time with
                    scheduled scans and alerts. Enterprise runs a private
                    instance on your own infrastructure with an audit trail.
                  </p>
                </div>
              </details>
            </div>
            <div className="wb-cell wb-wall">
              <details className="wb-details pricing-faq-item">
                <summary className="wb-summary pricing-faq-q">
                  How many sites are included in Continuity?
                </summary>
                <div className="wb-details-body">
                  <p className="wb-prose">
                    Continuity is $29 a month for 5 sites. Each site gets
                    scheduled scans, drift alerts, and its own score history.
                    Need more? Enterprise covers unlimited sites.
                  </p>
                </div>
              </details>
              <details className="wb-details pricing-faq-item">
                <summary className="wb-summary pricing-faq-q">
                  Can I use the free tier commercially?
                </summary>
                <div className="wb-details-body">
                  <p className="wb-prose">
                    Yes. Check any site against your own contract, embed the
                    badge, and export the receipt, commercially or otherwise.
                    The open contract and machine feed are published for any
                    agent or tool to consume.
                  </p>
                </div>
              </details>
              <details className="wb-details pricing-faq-item">
                <summary className="wb-summary pricing-faq-q">
                  What happens to my score history if I upgrade?
                </summary>
                <div className="wb-details-body">
                  <p className="wb-prose">
                    Your 5 local scores stay in your browser. Continuity picks
                    up server-side history from the moment it activates. Local
                    and server-side history are separate stores; neither
                    overwrites the other.
                  </p>
                </div>
              </details>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-label="Continuity waitlist and markdown export">
          <div className="wb-closing">
            <p className="wb-note">
              Continuity is in early access at $29 a month for 5 sites. Join the{' '}
              <Link href="/continuity" className="wb-link">
                Continuity waitlist
              </Link>{' '}
              to shape the monitoring features before billing starts.
            </p>
            <AgentActions mdPath="/pricing.md" label="the pricing page" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
