import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './work-hub.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { CASE_STUDIES, type CaseStudy } from '../lib/case-studies';
import { AgentActions } from '../lib/agent-actions';
import { CONTRACT_VERSION } from '../lib/design-system-contract';
import { designReviewKit } from '../lib/kits/design-review';

export const metadata: Metadata = pageMeta({
  title: 'Work: case studies',
  description:
    'Shipped artifacts and before/after scores reviewed against the design system contract. Outcome evidence: the Sources to Artifacts chain applied to real work, including the publisher scoring itself.',
  path: '/work',
  ogTitle: 'Work · Designesy',
  ogDescription:
    'Case studies: shipped artifacts and before/after scores reviewed against the design system contract. Sources into principles, principles into contracts, contracts into tools, tools into better designed work.',
  twitterDescription: 'Case studies · designesy.org/work',
});

type ScoredCaseStudy = CaseStudy & {
  beforeScore: number;
  afterScore: number;
  gradeBefore: string;
  gradeAfter: string;
};

function isScored(cs: CaseStudy): cs is ScoredCaseStudy {
  return (
    cs.beforeScore != null &&
    cs.afterScore != null &&
    cs.gradeBefore != null &&
    cs.gradeAfter != null
  );
}

const SCORED_STUDIES = CASE_STUDIES.filter(isScored);
const DATES = CASE_STUDIES.map((cs) => cs.date).sort();
const EARLIEST_DATE = DATES[0];
const LATEST_DATE = DATES[DATES.length - 1];

/* The side pane of each index row: a confirmed-fact mark for the study's
   state, its status, its unboxed verdict/grade label, and a mono readout.
   Everything is read from the case-study record; nothing here is a new number. */

/** A confirmed fact takes the check: a shipped site, or a verified score
 *  whose page links the public re-run that proves it. Anything else renders
 *  plain words with no glyph. */
function lampFor(cs: CaseStudy): 'done' | 'none' {
  if (cs.status === 'Verified · public' || cs.status === 'Shipped · live') return 'done';
  return 'none';
}

/** Tone for an ungraded review verdict: a clean pass reads pass; a pass
 *  with notes or a revision reads warn. A graded study takes its grade
 *  colour instead (gradeFor). */
function toneFor(cs: CaseStudy): 'pass' | 'warn' | 'neutral' | undefined {
  if (gradeFor(cs)) return undefined;
  if (cs.badge === 'Needs revision' || /^pass with notes/i.test(cs.badge)) return 'warn';
  if (/^pass/i.test(cs.badge)) return 'pass';
  return 'neutral';
}

/** A scored study's grade letter, lower case, for its grade ink token. */
function gradeFor(cs: CaseStudy): string | undefined {
  return cs.gradeAfter ? cs.gradeAfter.charAt(0).toLowerCase() : undefined;
}

/** The readout: the score move where one was measured, else the study's
 *  metric. The verdict label beside it states the grade, so a metric that
 *  opens with the same grade and score drops that segment. */
function readoutFor(cs: CaseStudy): string {
  if (cs.beforeScore != null && cs.afterScore != null) {
    const delta = (cs.afterScore - cs.beforeScore).toFixed(1);
    return `${cs.gradeBefore} ${cs.beforeScore} → ${cs.gradeAfter} ${cs.afterScore} · +${delta}`;
  }
  const label = cs.badge.replace(' · ', ' ');
  return cs.metrics
    .split(' · ')
    .filter((seg) => seg !== label)
    .join(' · ');
}

const NBSP = ' ';

/** The readout breaks only between its segments: inside a figure-bearing
 *  segment every space is a no-break space, a tally breaks only after its
 *  slashes, and each separator binds to the segment before it. Text, not
 *  nested spans: the markdown twin reads each work-row-meta span up to its
 *  first closing tag. */
function readoutText(s: string): string {
  return s
    .split(' · ')
    .map((seg) => {
      if (/\d/.test(seg)) {
        return seg
          .split(' / ')
          .map((part) => part.replace(/ /g, NBSP))
          .join(`${NBSP}/ `);
      }
      const words = seg.split(' ');
      if (words.length < 4) return seg;
      const last = words.length - 1;
      return words.reduce((out, w, i) => (i === 0 ? w : out + (i === 1 || i === last ? NBSP : ' ') + w), '');
    })
    .join(`${NBSP}· `);
}

export default function WorkPage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="wb-page work-hub-page">
        <section className="wb-hero">
          <div className="wb-label">
            {`${CASE_STUDIES.length} case studies · ${SCORED_STUDIES.length} before-and-after receipts · latest ${LATEST_DATE}`}
          </div>
          <h1 className="wb-h1">Case studies</h1>
          <p className="wb-lede">
            Shipped artifacts and before/after scores reviewed against the
            contract.
          </p>
          <p className="wb-note">
            The pipeline promises to turn tools into better designed work. These
            are the artifacts: real tools, real publication, real engagement,
            reviewed with Use Kit One. The review format is the same
            eight-dimension method used on Labs and the public surface itself.
            Before/after scores are real values from the live /api/score
            endpoint and Contract v0.5 craft telemetry, captured on the date
            each case study lists.
          </p>
          <div className="wb-actions">
            <Link href="/score" className="wb-btn wb-btn--primary" data-cuelume-press>
              Check a site
            </Link>
            <Link href="/kits/design-review" className="wb-btn wb-btn--secondary" data-cuelume-press>
              Open Use Kit One
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="Case study overview">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Published studies</p>
              <p className="wb-figure">{CASE_STUDIES.length}</p>
              <p className="wb-note">
                {`Dated from ${EARLIEST_DATE} to ${LATEST_DATE}, each linked to a full field check.`}
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Score receipts</p>
              <p className="wb-figure">{SCORED_STUDIES.length}</p>
              <p className="wb-note">
                {`${SCORED_STUDIES.map((cs) => `${cs.gradeBefore} ${cs.beforeScore} → ${cs.gradeAfter} ${cs.afterScore}`).join(' and ')}.`}
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Review dimensions</p>
              <p className="wb-figure">{designReviewKit.dimensions.length}</p>
              <p className="wb-note">
                {`Use Kit One v${designReviewKit.version}, separating observation, judgment, and action.`}
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Active contract</p>
              <p className="wb-figure">{CONTRACT_VERSION}</p>
              <p className="wb-note">
                Every published study and score delta cites the design system
                contract.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" id="studies" aria-labelledby="work-studies-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="work-studies-h">Published case studies</h2>
            <p className="wb-note">
              Each case study follows the field-check anatomy: summary, inputs,
              eight dimension findings (observation, judgment, action),
              verification, corrections, and sources. Before/after case
              studies add a score-delta table showing which checks moved and
              why. Outcomes include what did not work.
            </p>
          </div>
          {/* The side pane's text spans carry "work-row-meta" in their class:
              the markdown twin (scripts/generate-markdown.js) reads each
              row's row-title and row-meta spans, so the lede, artifact,
              status, verdict, readout and date stay in /work.md. */}
          <div className="work-hub-list" role="list">
            {CASE_STUDIES.map((cs, i) => (
              <div className="work-hub-item" role="listitem" key={cs.slug}>
                <Link
                  href={`/work/${cs.slug}`}
                  className="work-hub-row"
                  data-cuelume-hover="bloom"
                  data-cuelume-press
                >
                  <span className="work-row-face">
                    <span className="work-row-head">
                      <span className="work-row-num">{String(i + 1).padStart(2, '0')}</span>
                      <span className="work-row-title">{cs.title}</span>
                    </span>
                    <span className="work-row-meta work-row-lede">{cs.lede}</span>
                    <span className="work-row-meta work-row-provenance">{cs.artifact}</span>
                  </span>
                  <span className="work-row-side">
                    <span className="work-side-standing">
                      <span className="work-state-line">
                        <span className="work-lamp" data-lamp={lampFor(cs)} aria-hidden="true" />
                        <span className="work-row-meta work-row-state">{cs.status}</span>
                      </span>
                      <span
                        className="work-row-meta work-row-verdict"
                        data-tone={toneFor(cs)}
                        data-grade={gradeFor(cs)}
                      >
                        {cs.badge}
                      </span>
                    </span>
                    <span className="work-side-outcome">
                      <span className="work-row-meta work-row-readout">
                        {readoutText(readoutFor(cs))}
                      </span>
                      <span className="work-row-meta work-row-date">{`Reviewed ${cs.date}`}</span>
                    </span>
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" id="score-receipts" aria-labelledby="work-receipts-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="work-receipts-h">Before-and-after score receipts</h2>
            <p className="wb-note">
              Real URLs scored before and after remediation on the same engine
              and thresholds as every external site.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Before-and-after score receipts">
            <table className="wb-table work-receipts-table">
              <caption className="sr-only">
                Before-and-after score receipts from published case studies.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Study</th>
                  <th scope="col">Target</th>
                  <th scope="col">Before</th>
                  <th scope="col">After</th>
                  <th scope="col" className="is-num">Delta</th>
                  <th scope="col" className="is-num">Captured</th>
                </tr>
              </thead>
              <tbody>
                {SCORED_STUDIES.map((cs) => (
                  <tr key={cs.slug}>
                    <th scope="row">
                      <Link href={`/work/${cs.slug}`} className="wb-link">
                        {cs.title}
                      </Link>
                    </th>
                    <td>
                      <span className="wb-mono">{cs.artifact}</span>
                    </td>
                    <td>
                      {`${cs.gradeBefore} ${cs.beforeScore.toFixed(1)}`}
                      {cs.beforeCounts ? (
                        <span className="work-receipts-sub">
                          {`${cs.beforeCounts.pass} pass · ${cs.beforeCounts.warn} warn · ${cs.beforeCounts.fail} fail`}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      {`${cs.gradeAfter} ${cs.afterScore.toFixed(1)}`}
                      {cs.afterCounts ? (
                        <span className="work-receipts-sub">
                          {`${cs.afterCounts.pass} pass · ${cs.afterCounts.warn} warn · ${cs.afterCounts.fail} fail`}
                        </span>
                      ) : null}
                    </td>
                    <td className="is-num">{`+${(cs.afterScore - cs.beforeScore).toFixed(1)}`}</td>
                    <td className="is-num">{cs.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="what-this-is" aria-labelledby="work-what-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="work-what-h">What this is</h2>
            <p className="wb-note">
              Outcome evidence at the end of the Sources to Artifacts pipeline.
            </p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h3 className="wb-h3">Outcome evidence</h3>
              <p className="wb-prose">
                Sources become principles. Principles become contracts. Contracts
                become tools. Tools become better designed work. These case
                studies are the evidence for that last step: shipped artifacts,
                reviewed against the contract, with engagement metrics and
                documented outcomes. The before/after pattern is newer: it
                scores a real URL, fixes the gaps, and scores again on the same
                engine, with the same thresholds, as every other site.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <h3 className="wb-h3">Publication standard</h3>
              <p className="wb-prose">
                Case studies publish when an artifact is shipped and reviewed,
                or when a real URL has a real score. Empty slots are not
                advertised as upcoming work.
              </p>
              <p className="wb-note">
                Companion surfaces: <Link href="/review" className="wb-link">public field checks</Link>, <Link href="/contracts/design-system" className="wb-link">design system contract</Link>, and <Link href="/score" className="wb-link">live URL scorer</Link>.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-label="Work summary and markdown export">
          <div className="wb-closing">
            <p className="wb-note">
              {`All ${CASE_STUDIES.length} published case studies resolve to live routes and generated markdown twins.`}
            </p>
            <AgentActions mdPath="/work.md" label="the work index" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
