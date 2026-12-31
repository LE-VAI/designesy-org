import type { Metadata } from 'next';
import Link from 'next/link';
import '../../waveb.css';
import './review.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { RouteLink } from '../../lib/route-link';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { ENGINE_CHECK_COUNT } from '../../lib/check-definitions';
import {
  REVIEW_CHECKOUT_URL,
  REVIEW_CONTACT_EMAIL,
  REVIEW_CTA_LABEL,
  REVIEW_DISCLOSURE,
  REVIEW_PRICE,
  REVIEW_QUESTION_URL,
  REVIEW_REFUND_POLICY,
  REVIEW_SAMPLE_URL,
} from '../../lib/review-offer';

// ISR: static content that revalidates hourly, as /pricing does.
export const revalidate = 3600;

// WHY /pricing/review. /review is the review method (the eight dimensions)
// and the page says "Published reviews live under /review": its children are
// field checks. A paid offer there would read as one more published review.
// The offer is a priced product listed on /pricing, so it sits under the page
// that lists it, with a real parent one level up.
export const metadata: Metadata = pageMeta({
  title: 'Full Review',
  description:
    'Designesy Review: a one-time, human-led review of your online store or app flow. The automated contract score, eight design dimensions, a manual WCAG 2.2 AA spot-check, and a prioritized fix list, in 5 business days for $899.',
  path: '/pricing/review',
  ogTitle: 'Designesy Review · $899 one-time',
  ogDescription:
    'A person reviews your store or app flow and hands you a prioritized fix list for the barriers your shoppers hit. Delivered in 5 business days.',
});

const AUDIENCE = [
  {
    scope: 'Website',
    title: 'Online stores',
    body: 'Your home page and up to 4 key pages, such as product, collection, cart, and the start of checkout: the path a shopper takes to buy.',
  },
  {
    scope: 'App flow',
    title: 'Product teams',
    body: 'One flow of up to 5 screens, such as sign-up, onboarding, or a purchase, reviewed screen by screen.',
  },
];

export default function ReviewOfferPage() {
  return (
    <>
      <Topbar />
      <main id="main-content" data-pagefind-body className="wb-page review-page">
        <section className="wb-hero">
          <span className="wb-label">Designesy Review</span>
          <h1 className="wb-h1">Find the barriers your shoppers hit.</h1>
          <p className="wb-lede">
            A person reviews your store or app flow: the automated contract
            score, the eight review dimensions, and a manual accessibility
            spot-check, written up as a prioritized fix list.
          </p>
          <p className="wb-note">
            {`${REVIEW_PRICE} one-time for one website or one app flow. Delivered in 5 business days, with one re-score within 30 days after you ship fixes.`}
          </p>
          <div className="wb-actions">
            <a href={REVIEW_CHECKOUT_URL} className="wb-btn wb-btn--primary">
              {REVIEW_CTA_LABEL}
            </a>
            <a href={REVIEW_QUESTION_URL} className="wb-btn wb-btn--secondary">
              Ask a question first
            </a>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="review-who-h">
          <h2 className="wb-h2" id="review-who-h">
            Who it is for
          </h2>
          <div className="wb-grid-2">
            {AUDIENCE.map((a, idx) => (
              <div
                className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}
                key={a.title}
              >
                <p className="wb-label">{a.scope}</p>
                <h3 className="wb-h3">{a.title}</h3>
                <p className="wb-prose">{a.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-labelledby="review-receive-h">
          <h2 className="wb-h2" id="review-receive-h">
            What you receive
          </h2>
          <div className="wb-table-wrap" data-scroll-region="Review deliverables">
            <table className="wb-table review-table">
              <caption className="sr-only">
                Deliverables included in a Designesy Review.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="review-num-col">No.</th>
                  <th scope="col" className="review-term-col">Deliverable</th>
                  <th scope="col">What it covers</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="review-num-col">01</td>
                  <th scope="row">Contract score</th>
                  <td>
                    {`The automated Designesy score: ${ENGINE_CHECK_COUNT} checks across typography, accessibility, color, motion, tokens and copy, with every failing check named.`}
                  </td>
                </tr>
                <tr>
                  <td className="review-num-col">02</td>
                  <th scope="row">Human design review</th>
                  <td>
                    {'The eight dimensions of the Designesy '}
                    <Link href="/review" className="wb-link">review method</Link>
                    {', from purpose to responsibility, each with a verdict and the evidence behind it.'}
                  </td>
                </tr>
                <tr>
                  <td className="review-num-col">03</td>
                  <th scope="row">Manual WCAG 2.2 AA spot-check</th>
                  <td>
                    On your stated page sample: keyboard-only navigation,
                    visible focus, color contrast, form labels and error
                    messages, headings and landmarks, image alternatives,
                    reflow at 320 px, and motion with reduced motion.
                  </td>
                </tr>
                <tr>
                  <td className="review-num-col">04</td>
                  <th scope="row">Written verdict</th>
                  <td>
                    A prioritized fix list in three tiers, P0, P1 and P2. Each
                    item names the element, the criterion it fails, why it
                    matters to a shopper, and the fix.
                  </td>
                </tr>
                <tr>
                  <td className="review-num-col">05</td>
                  <th scope="row">Re-score</th>
                  <td>
                    One re-score within 30 days, after you ship fixes, so you
                    can see what moved.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          {REVIEW_SAMPLE_URL && (
            <p className="wb-note">
              <RouteLink href={REVIEW_SAMPLE_URL} className="wb-link">
                See a sample Review
              </RouteLink>
            </p>
          )}
        </section>

        <section className="wb-section" aria-labelledby="review-terms-h">
          <h2 className="wb-h2" id="review-terms-h">
            Terms
          </h2>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h3 className="wb-h3">How a Review runs</h3>
              <ol className="review-steps" role="list">
                <li>
                  <span>
                    <strong>You order.</strong>{` One payment of ${REVIEW_PRICE}.`}
                  </span>
                </li>
                <li>
                  <span>
                    <strong>You confirm the sample.</strong> Reply with the
                    URLs of the pages or screens to review.
                  </span>
                </li>
                <li>
                  <span>
                    <strong>We review.</strong> The Review arrives within 5
                    business days of payment and confirmed URLs.
                  </span>
                </li>
                <li>
                  <span>
                    <strong>You ship fixes.</strong> One re-score within 30
                    days shows what moved.
                  </span>
                </li>
              </ol>
            </div>
            <div className="wb-cell wb-wall">
              <div className="wb-table-wrap" data-scroll-region="Review terms">
                <table className="wb-table review-kv-table">
                  <caption className="sr-only">
                    Designesy Review scope, turnaround, refund policy, and seller terms.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Term</th>
                      <th scope="col">Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Price</th>
                      <td>{`${REVIEW_PRICE} one-time, USD`}</td>
                    </tr>
                    <tr>
                      <th scope="row">Scope</th>
                      <td>
                        Home page and up to 4 key pages, or 1 app flow of up to
                        5 screens
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Turnaround</th>
                      <td>5 business days</td>
                    </tr>
                    <tr>
                      <th scope="row">Re-score</th>
                      <td>1, within 30 days</td>
                    </tr>
                    <tr>
                      <th scope="row">Refunds</th>
                      <td>{REVIEW_REFUND_POLICY}</td>
                    </tr>
                    <tr>
                      <th scope="row">Contact</th>
                      <td>
                        <a
                          href={`mailto:${REVIEW_CONTACT_EMAIL}`}
                          className="wb-link"
                        >
                          {REVIEW_CONTACT_EMAIL}
                        </a>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Seller</th>
                      <td>Designesy LLC, Florida</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="review-disclosure-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="review-disclosure-h">
              What a Review is
            </h2>
            <p className="wb-note">Findings, as of the review date.</p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <p className="wb-prose">{REVIEW_DISCLOSURE}</p>
              <p className="wb-note">
                {'The contract score in a Review comes from the engine and published contract that score every site for free. Designesy does not accept payment for scores; the '}
                <Link href="/pricing#independence-firewall" className="wb-link">independence firewall</Link>
                {' covers the Review too.'}
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <div className="wb-table-wrap" data-scroll-region="Review standing">
                <table className="wb-table review-kv-table">
                  <caption className="sr-only">
                    Review method and score independence summary.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Standard</th>
                      <th scope="col">Standing</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Method</th>
                      <td>Automated and manual checks</td>
                    </tr>
                    <tr>
                      <th scope="row">Score engine</th>
                      <td>The same as every free score</td>
                    </tr>
                    <tr>
                      <th scope="row">Public score</th>
                      <td>Not for sale</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="review-start-h">
          <div className="wb-closing">
            <div className="wb-cell">
              <h2 className="wb-h2" id="review-start-h">
                Start a Review
              </h2>
              <p className="wb-note">
                {'Order below, then confirm your URLs by email. Questions first? Write to '}
                <a href={REVIEW_QUESTION_URL} className="wb-link">{REVIEW_CONTACT_EMAIL}</a>
                {'.'}
              </p>
              <div className="wb-actions">
                <a href={REVIEW_CHECKOUT_URL} className="wb-btn wb-btn--primary">
                  {REVIEW_CTA_LABEL}
                </a>
              </div>
            </div>
            <div className="wb-cell wb-wall">
              <AgentActions
                mdPath="/pricing/review.md"
                label="the Designesy Review offer"
              />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
