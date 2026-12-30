import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './badge.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { AgentActions } from '../lib/agent-actions';
import { GRADE_BANDS } from '../score/verdict';
import { SnippetCopy } from './snippet-copy';
import { LiveBadgeBuilder } from './live-badge-builder';

// The embed is the live per-site badge, worded "Scored by Designesy", with a
// one-line disclaimer. The static images it replaced as the lead read
// "Verified by Designesy" whatever the site's score, and the page claimed the
// badge "stays honest", which a static file cannot.

export const metadata: Metadata = pageMeta({
  title: 'Badge',
  description:
    'Embed the live Designesy badge: a contract score for designesy.org, and "No contract" for any other site. An automated score; it does not certify, attest compliance or endorse.',
  path: '/badge',
  ogTitle: 'Scored by Designesy',
  ogDescription:
    'Embed the live badge: a contract score for designesy.org, no contract for sites without one.',
});

// Specimen papers: light-site badges sit on soft light grey rather than pure
// white so they do not outrank the code they illustrate.
const VARIANTS = [
  {
    id: 'dark',
    label: 'Dark',
    desc: 'For light-background sites (most common).',
    bg: '#f3f4f6',
    file: 'badge.svg',
    w: 156,
    h: 32,
  },
  {
    id: 'light',
    label: 'Light',
    desc: 'For dark-background sites.',
    bg: '#0a0a0a',
    file: 'badge-light.svg',
    w: 156,
    h: 32,
  },
  {
    id: 'compact',
    label: 'Compact',
    desc: 'Mark only, for footers, sidebars, and tight spaces.',
    bg: '#f3f4f6',
    file: 'badge-compact.svg',
    w: 28,
    h: 28,
  },
];

// The engine's bands (verdict.ts), highest first, each letter in its grade's
// text token: a grade takes only its grade tokens.
const GRADES = [...GRADE_BANDS].reverse().map((b) => ({
  grade: b.grade,
  range:
    b.grade === 'F'
      ? `Under ${b.to}`
      : b.grade === 'A'
        ? `${b.from} to ${b.to}`
        : `${b.from} to ${(b.to - 0.1).toFixed(1)}`,
  color: `var(--grade-${b.grade.toLowerCase()}-ink)`,
}));

const RELATED = [
  {
    href: '/score',
    title: 'Check a site',
    meta: 'Run the verification engine on designesy.org or inspect baseline findings on any public URL.',
  },
  {
    href: '/score/contract',
    title: 'Score against a contract',
    meta: 'Grade your own site against a DESIGN.md or W3C DTCG token file.',
  },
  {
    href: '/contracts/design-system',
    title: 'Design system contract',
    meta: 'The published contract and check thresholds behind designesy.org’s score.',
  },
  {
    href: '/methodology',
    title: 'Scoring methodology',
    meta: 'Weighted check arithmetic, anti-slop deductions, originality lift, and grade caps.',
  },
];

export default function BadgePage() {
  return (
    <>
      <Topbar />
      <main id="main-content" data-pagefind-body className="wb-page bdg-page">
        <section className="wb-hero">
          <div className="wb-label">Badge · live score embed</div>
          <h1 className="wb-h1">Scored by Designesy</h1>
          <p className="wb-lede">
            Embed the live badge: a contract score for designesy.org (the grade,
            the score and the date it was measured), and &ldquo;No
            contract&rdquo; for sites without one, linked to the report.
          </p>
          <p className="wb-note">
            For designesy.org, an automated score from the checks against the{' '}
            <Link href="/contracts/design-system" className="wb-link">
              published contract
            </Link>
            , on the date shown. It does not certify the site, attest to legal
            or accessibility compliance, or endorse the site or its products.
          </p>
          <div className="wb-actions">
            <a href="#badge-live" className="wb-btn wb-btn--primary">
              Build live embed
            </a>
            <Link href="/score/contract" className="wb-btn wb-btn--secondary">
              Score against a contract
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="Badge overview">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Live endpoint</p>
              <p className="wb-h3">/api/badge?url=</p>
              <p className="wb-note">
                One SVG per site, linked to that site&rsquo;s report.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">designesy.org</p>
              <p className="wb-h3">Grade, score, date</p>
              <p className="wb-note">
                Reads the score cache from the same run /score shows.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Other sites</p>
              <p className="wb-h3">No contract</p>
              <p className="wb-note">
                Cached for a day with no fetch and no rate limiter.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Static fallback</p>
              <p className="wb-h3">{VARIANTS.length} fixed SVGs</p>
              <p className="wb-note">
                Carry no grade, for places that cannot load a per-site URL.
              </p>
            </div>
          </div>
        </section>

        <section
          id="badge-live"
          className="wb-section bdg-anchor"
          aria-labelledby="badge-live-h"
        >
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="badge-live-h">
              Live badge
            </h2>
            <p className="wb-note">
              One image per site, at{' '}
              <code className="bdg-code">/api/badge?url=</code>. For
              designesy.org it shows the grade, the score and the date of the
              run. For any other site it reads &ldquo;No contract&rdquo;: an
              embed cannot carry a contract, and a site is graded only against
              its own contract. A site that cannot be read shows &ldquo;Not
              scored&rdquo;.
            </p>
          </div>
          <LiveBadgeBuilder initial="designesy.org" />
        </section>

        <section className="wb-section" aria-labelledby="badge-how-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="badge-how-h">
                How it works
              </h2>
              <p className="wb-note">
                How the badge endpoint resolves a host, caches its reading, and
                links to the verification report.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <ol className="bdg-steps">
                <li>
                  <span>
                    <strong>designesy.org reads its score cache.</strong> The
                    badge shows the score the cache holds for designesy.org and
                    the date that score was measured: the same run its{' '}
                    <Link href="/score" className="wb-link">
                      /score
                    </Link>{' '}
                    report shows.
                  </span>
                </li>
                <li>
                  <span>
                    <strong>Any other site is not scored by the badge.</strong>{' '}
                    An <code className="bdg-code">img</code> embed cannot send a
                    contract, so the badge reads &ldquo;No contract&rdquo;,
                    cached for a day, with no fetch and no limiter. Score your
                    site against your own contract at{' '}
                    <Link href="/score/contract" className="wb-link">
                      /score/contract
                    </Link>
                    .
                  </span>
                </li>
                <li>
                  <span>
                    <strong>The badge names the site it is for</strong>, and its
                    link opens that site&apos;s report.
                  </span>
                </li>
                <li>
                  <span>
                    <strong>
                      A designesy.org badge that cannot be read
                    </strong>{' '}
                    (blocked, unreachable, or over the badge miss limit), reads
                    &ldquo;Not scored&rdquo; for a minute, then tries again.
                  </span>
                </li>
              </ol>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="badge-grades-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="badge-grades-h">
                Grade scale
              </h2>
              <p className="wb-prose">
                A site without a contract has no grade: its badge says
                &ldquo;No contract&rdquo;. For designesy.org the score is out of
                100: a weighted average of the checks, adjusted by an anti-slop
                deduction, an originality lift and two caps. The{' '}
                <Link href="/methodology" className="wb-link">
                  methodology
                </Link>{' '}
                shows the arithmetic, and the{' '}
                <Link href="/contracts/design-system" className="wb-link">
                  contract
                </Link>{' '}
                lists every check.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <div
                className="wb-table-wrap"
                data-scroll-region="Grades on the badge"
              >
                <table className="wb-table">
                  <caption className="sr-only">
                    Grades on the badge and their score thresholds out of 100.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Grade</th>
                      <th scope="col">Score range</th>
                    </tr>
                  </thead>
                  <tbody>
                    {GRADES.map((g) => (
                      <tr key={g.grade}>
                        <th scope="row">
                          <span
                            className="bdg-grade-letter"
                            style={{ color: g.color }}
                          >
                            {g.grade}
                          </span>
                        </th>
                        <td className="bdg-tabular">{g.range}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="badge-static-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="badge-static-h">
              Static images
            </h2>
            <p className="wb-note">
              Three fixed images read &ldquo;Scored by Designesy&rdquo; and
              carry no grade, for places that cannot load a per-site image. Use
              one only on a site Designesy has scored, linked to that
              site&rsquo;s score: replace{' '}
              <code className="bdg-code">YOURSITE.com</code> with your domain.
            </p>
          </div>
          <div className="bdg-list">
            {VARIANTS.map((v) => {
              const snippet = `<a href="https://www.designesy.org/score?url=YOURSITE.com"
   target="_blank" rel="noopener">
  <img src="https://www.designesy.org/${v.file}"
       alt="Scored by Designesy"
       width="${v.w}" height="${v.h}" />
</a>`;
              return (
                <div key={v.id} className="wb-grid-2 bdg-snippet-row">
                  <div className="wb-cell">
                    <div className="bdg-head">
                      <div className="bdg-title-stack">
                        <h3 className="wb-h3">{v.label}</h3>
                        <p className="wb-note">{v.desc}</p>
                      </div>
                      <SnippetCopy
                        text={snippet}
                        label={`${v.label} static image snippet`}
                      />
                    </div>
                    <details className="wb-details bdg-details">
                      <summary className="wb-summary">Show HTML snippet</summary>
                      <pre className="wb-pre">
                        <code data-scroll-region={`${v.label} static image snippet`}>
                          {snippet}
                        </code>
                      </pre>
                    </details>
                  </div>
                  <figure className="wb-cell wb-wall bdg-figure">
                    <figcaption className="bdg-head">
                      <span className="wb-label">Renders as</span>
                      <span className="wb-label bdg-tabular">
                        /{v.file} · {v.w} × {v.h}px
                      </span>
                    </figcaption>
                    <div
                      className="bdg-specimen"
                      style={{ background: v.bg }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/${v.file}`}
                        alt={`Scored by Designesy (${v.label} variant)`}
                        width={v.w}
                        height={v.h}
                      />
                    </div>
                  </figure>
                </div>
              );
            })}
          </div>
        </section>

        <section className="wb-section" aria-labelledby="badge-related-h">
          <h2 className="wb-h2" id="badge-related-h">
            Related surfaces
          </h2>
          <div className="wb-grid-4">
            {RELATED.map((item, idx) => (
              <div
                key={item.href}
                className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}
              >
                <h3 className="wb-h3">
                  <Link href={item.href} className="wb-link">
                    {item.title}
                  </Link>
                </h3>
                <p className="wb-note">{item.meta}</p>
                <p className="bdg-path">{item.href}</p>
              </div>
            ))}
          </div>
        </section>

        <section
          className="wb-section"
          aria-label="Page summary and markdown export"
        >
          <div className="wb-closing">
            <p className="wb-note">
              Live badges read designesy.org&rsquo;s cached contract score and
              show &ldquo;No contract&rdquo; for any other host. Static images
              carry no grade and link to that site&rsquo;s report.
            </p>
            <AgentActions mdPath="/badge.md" label="the badge page" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
