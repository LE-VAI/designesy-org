import type { Metadata } from 'next';
import Link from 'next/link';
import '../../pricing/pricing.css';
import './sample.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { ENGINE_CHECK_COUNT, ENGINE_SCORED_CHECK_COUNT } from '../../lib/check-definitions';
import {
  REVIEW_CHECKOUT_URL,
  REVIEW_CONTACT_EMAIL,
  REVIEW_CTA_LABEL,
  REVIEW_DISCLOSURE,
  REVIEW_OFFER_PATH,
  REVIEW_PRICE,
  REVIEW_QUESTION_URL,
} from '../../lib/review-offer';

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: 'Sample Review',
  description:
    'A public sample Designesy Review combining automated contract scoring, live-DOM axe-core checks, eight human review dimensions, and developer-ready patch diffs.',
  path: '/review/sample',
  ogTitle: 'Sample Review · Designesy',
  ogDescription:
    'Static scores miss what real browsers catch. Four public homepages measured live on December 20, 2026 with patch diffs.',
});

const SNAPSHOT_ROWS = [
  {
    site: 'marionschools.net',
    role: 'Specimen A · Public entity',
    staticScore: '58.4 F (4 fail, 8 warn)',
    axeSummary: '2 rules, 2 nodes (1 critical, 1 moderate)',
    reflow: '0 px',
    humanCatch: 'Modal Minimize control lacks explicit close label; 2 animations run under reduced motion; 5 of 7 inputs unlabeled',
  },
  {
    site: 'cf.edu',
    role: 'Calibration · Higher ed',
    staticScore: '83.6 B (3 fail, 5 warn)',
    axeSummary: '2 rules, 6 nodes (1 critical, 1 serious)',
    reflow: '0 px',
    humanCatch: 'Unlabeled search submit button (#searchsubmit) and 5 empty icon links; 10 targets below 24 px',
  },
  {
    site: 'ocalafl.gov/Home',
    role: 'Calibration · Municipal',
    staticScore: 'HTTP 403 static (browser 200)',
    axeSummary: '0 violations (34 passed)',
    reflow: '0 px',
    humanCatch: '7 h1 tags on one page; 28 targets below 44 px; event headline baked into a raster image',
  },
  {
    site: 'allbirds.com',
    role: 'Specimen B · E-commerce',
    staticScore: '87.4 B (1 fail, 10 warn)',
    axeSummary: '1 rule, 2 nodes (critical)',
    reflow: '6 px',
    humanCatch: 'White hero copy over a pale sneaker photograph; unlabeled email input; 30 targets below 24 px',
  },
];

const DIMENSIONS_A = [
  { num: '01', name: 'Purpose', verdict: 'Needs work', body: 'Holiday closure Alerts modal covers the header and brand mark on arrival before visitors reach schedules or contacts.' },
  { num: '02', name: 'Clarity', verdict: 'Needs work', body: 'Dismiss control renders as a small blue dash ("Minimize") with no visible close text or standard close glyph.' },
  { num: '03', name: 'Context', verdict: 'Mixed', body: '320 px reflow has 0 px overflow, while maximum-scale=1 restricts pinch-zoom on mobile devices.' },
  { num: '04', name: 'Inclusion', verdict: 'Priority risk', body: 'aria-hidden="true" sits directly on body while the modal opens; 5 of 7 inputs lack labels; 7 image/icon links lack accessible names.' },
  { num: '05', name: 'System coherence', verdict: 'Needs work', body: '10 distinct font families, 20 cross-origin stylesheets, and 217 px versus 0 rem font declarations.' },
  { num: '06', name: 'Durability', verdict: 'Needs work', body: 'Legacy -ms-high-contrast remains without forced-colors: active; 17 form inputs sit under 16 px.' },
  { num: '07', name: 'Delight', verdict: 'Neutral', body: 'Warm seasonal hero artwork, dimmed behind the startup overlay.' },
  { num: '08', name: 'Responsibility', verdict: 'Priority risk', body: 'Safety and crisis links (FortifyFL, 988, Text-a-Tip) appear in the empty-text link sample and need explicit labels.' },
];

const FIXES_A = [
  { priority: 'P0', target: 'body#ctl00_PageBody[aria-hidden="true"]', criterion: 'WCAG 1.3.1, 4.1.2 (A)', fix: 'Move the modal portal to a sibling of #page-root, mark #page-root inert, and add role="dialog" with an aria-label="Close alerts" button.' },
  { priority: 'P0', target: '7 empty links (incl. FortifyFL, 988, Text-a-Tip)', criterion: 'WCAG 2.4.4, 4.1.2 (A)', fix: 'Add descriptive alt text on linked images or aria-label on each enclosing anchor.' },
  { priority: 'P0', target: '5 unlabeled inputs (sl, tl, query, gtrans, vote)', criterion: 'WCAG 1.3.1, 3.3.2 (A)', fix: 'Pair every text input with a matching label element or aria-label.' },
  { priority: 'P1', target: 'meta#viewport (maximum-scale=1)', criterion: 'WCAG 1.4.4 (AA)', fix: 'Replace with content="width=device-width, initial-scale=1" to permit pinch-zoom.' },
  { priority: 'P1', target: 'No main landmark, no h1, 3 targets < 24 px, 2 active animations', criterion: 'WCAG 1.3.1, 2.5.8, 2.2.2', fix: 'Add main landmark and single h1, raise link height to at least 24 px, and stop animations under prefers-reduced-motion: reduce.' },
  { priority: 'P2', target: 'Missing :focus-visible, transition: all, 17 inputs < 16 px', criterion: 'Designesy v03, v11, v27, v35', fix: 'Add a global :focus-visible ring, set inputs to 1rem, replace -ms-high-contrast with forced-colors: active.' },
];

const FIXES_B = [
  { priority: 'P0', target: '.swiper-prev-button, .swiper-next-button', criterion: 'WCAG 4.1.2 (A)', fix: 'Add type="button" and aria-label="Previous slide" or "Next slide".' },
  { priority: 'P0', target: 'input[name="contact[email]"]', criterion: 'WCAG 1.3.1, 3.3.2 (A)', fix: 'Attach a matching label element because placeholder text disappears on typing.' },
  { priority: 'P1', target: 'White hero copy over pale sneaker photo', criterion: 'WCAG 1.4.3 (AA)', fix: 'Place a bottom-right linear gradient scrim behind the text block to preserve at least 4.5:1 contrast.' },
  { priority: 'P1', target: '30 controls < 24 px tall; 6 px overflow at 320 px', criterion: 'WCAG 2.5.8, 1.4.10 (AA)', fix: 'Add vertical hit-area padding (at least 24 px height) and fix the overflowing narrow-viewport child.' },
  { priority: 'P2', target: '--color-blue-500 (3.76:1), --color-red-500 (3.81:1), transition: all', criterion: 'Designesy v44, v11', fix: 'Darken text-role shades to meet 4.5:1 on white and list explicit transition properties.' },
];

const PATCH_A = `<!-- P0: keep aria-hidden off <body>; label the close control -->
<body id="ctl00_PageBody" class="notLoginPage">
  <div id="page-root" inert>
    <main id="main-content">
      <h1 class="sr-only">Marion County Public Schools</h1>
      ...
    </main>
  </div>
  <div class="ReactModalPortal">
    <div role="dialog" aria-modal="true" aria-labelledby="alerts-heading">
      <h2 id="alerts-heading">Alerts</h2>
      <button type="button" aria-label="Close alerts">&times;</button>
    </div>
  </div>
</body>

<!-- P1: permit mobile pinch-zoom -->
<meta id="viewport" name="viewport" content="width=device-width, initial-scale=1">`;

const PATCH_B = `<button type="button" aria-label="Previous slide" class="swiper-prev-button"></button>
<button type="button" aria-label="Next slide" class="swiper-next-button"></button>

<label for="footer-newsletter-email" class="sr-only">Email address</label>
<input id="footer-newsletter-email" type="email" name="contact[email]" autocomplete="email" placeholder="Email Address">

.hero-copy-scrim {
  background: linear-gradient(to top left, rgba(0, 0, 0, 0.52), rgba(0, 0, 0, 0) 65%);
}`;

const LADDER = [
  { offer: 'Designesy Review', price: `${REVIEW_PRICE} one-time`, scope: '1 surface (home and up to 4 pages, or 1 flow up to 5 screens). Automated + live-DOM + 8-dimension review, P0 to P2 list, 1 re-score within 30 days. 5 business days.' },
  { offer: 'ADA Title II Readiness Audit', price: '$2,500 / $4,500', scope: '5 to 8 key pages and up to 2 document templates. Automated + live-DOM + manual WCAG 2.1 AA checks, April 2027/2028 deadline brief, 1 re-score within 30 days. 2 weeks.' },
  { offer: 'AI-UI / Storefront Hardening Sprint', price: '$1,800 to $3,500', scope: 'Audit and merge-ready patch PR covering contrast, labels, focus rings, mobile reflow, and token hygiene.' },
  { offer: 'Remediation Sprint', price: '$2,500 to $7,500', scope: 'Hands-on P0/P1 fixes or developer-ready patches with before/after re-verification.' },
  { offer: 'Care Retainer', price: '$300 to $750 / month', scope: 'Monthly re-scan, short human note, and drift alert across 1 to 5 sites.' },
];

export default function SampleReviewPage() {
  return (
    <>
      <Topbar scrolled />
      <main id="main-content" data-pagefind-body className="surface-page">
        <section className="surface-header fade-up">
          <p className="surface-eyebrow">
            <Link href="/review" className="lab-crumb">Review</Link>
            <span aria-hidden="true"> · </span>
            Sample deliverable
          </p>
          <h1 className="surface-title" data-scramble>
            Static scores miss what real browsers catch.
          </h1>
          <p className="surface-lede">
            An independent public-interest sample measured live on December 20, 2026
            across four public homepages using contract {CONTRACT_VERSION} ({ENGINE_CHECK_COUNT} checks,{' '}
            {ENGINE_SCORED_CHECK_COUNT} automated), live rendered-DOM checks via axe-core 4.14.1,
            the eight Review dimensions, and developer-ready patch diffs.
          </p>
          <p className="surface-note">
            Designesy is not affiliated with, endorsed by, or commissioned by Marion County
            Public Schools, College of Central Florida, City of Ocala, or Allbirds.
          </p>
          <div className="hero-actions sample-actions">
            <a href={REVIEW_CHECKOUT_URL} className="button primary" data-cuelume-press="tick">
              {REVIEW_CTA_LABEL}
            </a>
            <Link href={REVIEW_OFFER_PATH} className="button ghost" data-cuelume-hover="tick">
              See Review terms
            </Link>
          </div>
          <AgentActions mdPath="/review/sample.md" label="the sample Designesy Review" />
        </section>

        <section className="doctrine-section fade-up">
          <p className="surface-note sample-disclosure">{REVIEW_DISCLOSURE}</p>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Cross-specimen snapshot</h2>
          <p className="sample-note-block">
            Running static contract scoring, live rendered-DOM rules, and human visual inspection
            together exposes failures that any single layer misses alone. Even sites scoring B
            statically (83.6 and 87.4) shipped critical unlabeled controls and visual contrast barriers.
          </p>
          <div className="pricing-compare-wrap sample-table-wrap" data-scroll-region="Cross-specimen snapshot">
            <table className="pricing-compare">
              <thead>
                <tr>
                  <th>Public homepage</th>
                  <th>Role</th>
                  <th>Designesy static</th>
                  <th>axe-core 4.14.1</th>
                  <th>320 px overflow</th>
                  <th>Additional live / human findings</th>
                </tr>
              </thead>
              <tbody>
                {SNAPSHOT_ROWS.map((row) => (
                  <tr key={row.site}>
                    <td className="sample-table-cell-code"><code>{row.site}</code></td>
                    <td>{row.role}</td>
                    <td>{row.staticScore}</td>
                    <td>{row.axeSummary}</td>
                    <td data-tabular>{row.reflow}</td>
                    <td>{row.humanCatch}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Specimen A · Public-entity readiness (marionschools.net)</h2>
          <p className="sample-note-block">
            Homepage captured December 20, 2026 at 18:10 UTC (1440x900 and 320x568). Receipt digest:{' '}
            <code>178e70927175b817cf7a5706b2f308373b4af2b9ae3393f8922c86bda9e1d331</code>.
            Public entities serving 50,000 or more residents face the DOJ ADA Title II WCAG 2.1 AA
            date of April 26, 2027 (smaller entities and special districts: April 26, 2028).
          </p>

          <div className="sample-shot-grid">
            <figure className="sample-shot">
              <img
                src="/review/sample/marionschools-desktop-1440.webp"
                alt="Marion County Public Schools homepage showing the holiday closure Alerts modal obscuring the header"
                width={1200}
                height={750}
                loading="lazy"
              />
              <figcaption>
                marionschools.net · 1440x900 capture. On-load Alerts modal opens with ReactModal__Body--open and <code>{'aria-hidden="true"'}</code> on body.
              </figcaption>
            </figure>
          </div>

          <h3 className="sample-note-block">Eight-dimension human review</h3>
          <div className="sample-dim-grid">
            {DIMENSIONS_A.map((dim) => (
              <div className="sample-dim-card" key={dim.num}>
                <div className="sample-dim-head">
                  <span className="sample-dim-num">{dim.num} {dim.name}</span>
                  <span className="sample-dim-verdict">{dim.verdict}</span>
                </div>
                <p>{dim.body}</p>
              </div>
            ))}
          </div>

          <h3 className="sample-note-block">Prioritized fix list</h3>
          <div className="pricing-compare-wrap sample-table-wrap" data-scroll-region="Specimen A fix list">
            <table className="pricing-compare">
              <thead>
                <tr>
                  <th>Priority</th>
                  <th>Element</th>
                  <th>Criterion</th>
                  <th>Remediation</th>
                </tr>
              </thead>
              <tbody>
                {FIXES_A.map((f) => (
                  <tr key={f.target}>
                    <td><strong>{f.priority}</strong></td>
                    <td className="sample-table-cell-code"><code>{f.target}</code></td>
                    <td>{f.criterion}</td>
                    <td>{f.fix}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="sample-code">
            <div className="sample-code-label">Specimen A · Developer-ready patch diff</div>
            <pre><code>{PATCH_A}</code></pre>
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Specimen B · Consumer storefront hardening (allbirds.com)</h2>
          <p className="sample-note-block">
            Homepage captured December 20, 2026 at 18:11 UTC. Receipt digest:{' '}
            <code>686dc395aebd7aad4fb87f70141db35befd9b6dff7d96ff67591aea6c6043ee2</code>.
            A modern storefront scoring 87.4 B statically still shipped critical unlabeled controls,
            30 undersized targets, 6 px horizontal overflow at 320 px, and white hero copy over a pale shoe.
          </p>

          <div className="sample-shot-grid">
            <figure className="sample-shot">
              <img
                src="/review/sample/allbirds-desktop-1440.webp"
                alt="Allbirds homepage showing white hero copy over a pale sneaker and a cookie banner centered over the bottom band"
                width={1200}
                height={750}
                loading="lazy"
              />
              <figcaption>
                allbirds.com · 1440x900 capture. Human visual review caught low-contrast white hero copy over bright product imagery.
              </figcaption>
            </figure>
          </div>

          <div className="pricing-compare-wrap sample-table-wrap" data-scroll-region="Specimen B fix list">
            <table className="pricing-compare">
              <thead>
                <tr>
                  <th>Priority</th>
                  <th>Element</th>
                  <th>Criterion</th>
                  <th>Remediation</th>
                </tr>
              </thead>
              <tbody>
                {FIXES_B.map((f) => (
                  <tr key={f.target}>
                    <td><strong>{f.priority}</strong></td>
                    <td className="sample-table-cell-code"><code>{f.target}</code></td>
                    <td>{f.criterion}</td>
                    <td>{f.fix}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="sample-code">
            <div className="sample-code-label">Specimen B · Developer-ready patch diff</div>
            <pre><code>{PATCH_B}</code></pre>
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Calibration homepages (cf.edu and ocalafl.gov/Home)</h2>
          <p className="sample-note-block">
            Two additional public Florida homepages show both sides of live-browser auditing:
            catching hidden failures behind a B score, and clearing an HTTP 403 block that stops
            plain static fetchers.
          </p>
          <div className="sample-shot-grid">
            <figure className="sample-shot">
              <img
                src="/review/sample/cf-edu-desktop-1440.webp"
                alt="College of Central Florida homepage"
                width={1200}
                height={750}
                loading="lazy"
              />
              <figcaption>
                cf.edu · Designesy 83.6 B. axe-core caught #searchsubmit (input-button-name) and 5 empty icon links; DOM check found 10 targets under 24 px.
              </figcaption>
            </figure>
            <figure className="sample-shot">
              <img
                src="/review/sample/ocalafl-gov-desktop-1440.webp"
                alt="City of Ocala official homepage"
                width={1200}
                height={750}
                loading="lazy"
              />
              <figcaption>
                ocalafl.gov/Home · static HTTP 403, Playwright 200 OK. Zero axe-core violations (34 passed), 7 h1 elements, 28 targets under 44 px, rasterized event banner text.
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="doctrine-section fade-up">
          <h2 className="doctrine-heading">Engagement options</h2>
          <div className="pricing-compare-wrap sample-table-wrap" data-scroll-region="Engagement options">
            <table className="pricing-compare">
              <thead>
                <tr>
                  <th>Offer</th>
                  <th>Price</th>
                  <th>Scope and delivery</th>
                </tr>
              </thead>
              <tbody>
                {LADDER.map((item) => (
                  <tr key={item.offer}>
                    <td><strong>{item.offer}</strong></td>
                    <td data-tabular>{item.price}</td>
                    <td>{item.scope}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="hero-actions sample-actions">
            <a href={REVIEW_CHECKOUT_URL} className="button primary" data-cuelume-press="tick">
              {REVIEW_CTA_LABEL}
            </a>
            <a href={REVIEW_QUESTION_URL} className="button ghost" data-cuelume-press="tick">
              Ask about {REVIEW_CONTACT_EMAIL}
            </a>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
