import type { Metadata } from 'next';
import Link from 'next/link';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { CASE_STUDIES, type CaseStudy } from '../lib/case-studies';
import { AgentActions } from '../lib/agent-actions';
import '../instrument.css';
import './work.css';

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

/* The side pane of each index row (work.css, "Work index"): a lamp for the
   study's state, its status, a grade chip and a mono readout. Everything is
   read from the case-study record; nothing here is a new number. */

/** The lamp states the status beside it: verified by the engine, live, or
    built and not yet hosted. The review verdict is the chip's to state. */
// A confirmed fact takes the check: a shipped site, or a verified score
// whose page links the public re-run that proves it (no "verified"
// without proof; the verified study links /score?url=<site>). Anything
// else is plain words, with no glyph and no dot.
function lampFor(cs: CaseStudy): 'done' | 'none' {
  if (cs.status === 'Verified · public' || cs.status === 'Shipped · live') return 'done';
  return 'none';
}

/** The chip's tone for a review verdict: a clean pass reads pass; a pass
 *  with notes or a revision, warn (as on /labs). A graded study's chip takes
 *  its grade instead (gradeFor), so it reads in the grade's own colour. */
function toneFor(cs: CaseStudy): 'pass' | 'warn' | 'neutral' | undefined {
  if (gradeFor(cs)) return undefined;
  if (cs.badge === 'Needs revision' || /^pass with notes/i.test(cs.badge)) return 'warn';
  if (/^pass/i.test(cs.badge)) return 'pass';
  return 'neutral';
}

/** A scored study's grade letter, lower case, for the chip's grade rule. */
function gradeFor(cs: CaseStudy): string | undefined {
  return cs.gradeAfter ? cs.gradeAfter.charAt(0).toLowerCase() : undefined;
}

/** The readout: the score move where one was measured, else the study's
    metric. The chip above it states the grade, so a metric that opens with
    the same grade and score drops that segment (a chip reading "A · 93.2"
    once sat over "A 93.2 · 19 pass / ..."). */
function readoutFor(cs: CaseStudy): string {
  if (cs.beforeScore != null && cs.afterScore != null) {
    const delta = (cs.afterScore - cs.beforeScore).toFixed(1);
    return `${cs.gradeBefore} ${cs.beforeScore} → ${cs.gradeAfter} ${cs.afterScore} · +${delta}`;
  }
  const chip = cs.badge.replace(' · ', ' ');
  return cs.metrics
    .split(' · ')
    .filter((seg) => seg !== chip)
    .join(' · ');
}

const NBSP = ' ';

/** The readout breaks only between its segments: inside a figure-bearing
    segment every space is a no-break space ("617 views" never splits, nor
    "7 design domains"), a tally breaks only after its slashes, and each
    separator binds to the segment before it, so no line starts on a dot or
    holds one lone word. A segment of plain words wraps as prose with its
    first and last pairs bound ("Underperformed relative / to Tile" on a
    320px phone, not "Underperformed / relative to Tile"). Text, not nested
    spans: the markdown twin reads the readout span up to its first closing
    tag. */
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
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="surface-page">
        <section className="surface-header fade-up">
          <p className="surface-eyebrow" data-scramble>Work</p>
          <h1 className="surface-title" data-scramble>Case studies</h1>
          <p className="surface-lede">
            Shipped artifacts and before/after scores reviewed against the
            contract.
          </p>
          <p className="surface-note">
            The pipeline promises to turn tools into better designed work. These
            are the artifacts: real tools, real publication, real engagement,
            reviewed with Use Kit One. The review format is the same
            eight-dimension method used on Labs and the public surface itself.
            Before/after scores are real values from the live /api/score
            endpoint, captured on the date each case study lists.
          </p>
          <AgentActions mdPath="/work.md" label="the work index" />
        </section>

        <section className="doctrine-section fade-up">
          <p className="surface-note" style={{ marginBottom: '1.5rem' }}>
            Each case study follows the field-check anatomy: summary, inputs,
            eight dimension findings (observation, judgment, action),
            verification, corrections, and sources. Before/after case
            studies add a score-delta table showing which checks moved and
            why. Outcomes include what did not work.
          </p>
          {/* The side pane's text spans carry "work-row-meta" in their class:
              the markdown twin (scripts/generate-markdown.js) reads each
              row's row-title and row-meta spans, so the status, grade and
              readout stay in /work.md now that they left the meta line. */}
          <div className="row-stack work-index" role="list">
            {CASE_STUDIES.map((cs, i) => (
              <div role="listitem" key={cs.slug}>
                <Link
                  href={`/work/${cs.slug}`}
                  className="row work-row"
                  data-cuelume-hover="bloom"
                  data-cuelume-press
                >
                  <span className="row-index">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="row-body">
                    <span className="row-title">{cs.title}</span>
                    <span className="row-meta">{cs.lede}</span>
                  </span>
                  <span className="work-row-side">
                    <span className="cs-led" data-lamp={lampFor(cs)} aria-hidden="true" />
                    <span className="work-row-meta work-row-status">{cs.status}</span>
                    <span className="work-row-meta work-row-grade" data-tone={toneFor(cs)} data-grade={gradeFor(cs)}>
                      {cs.badge}
                    </span>
                    <span className="work-row-meta work-row-readout">
                      {readoutText(readoutFor(cs))}
                    </span>
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="doctrine-section fade-up" id="what-this-is">
          <h2 className="doctrine-heading">What this is</h2>
          <div className="definition">
            <p className="definition-label">Outcome evidence</p>
            <p>
              Sources become principles. Principles become contracts. Contracts
              become tools. Tools become better designed work. These case
              studies are the evidence for that last step: shipped artifacts,
              reviewed against the contract, with engagement metrics and
              documented outcomes. The before/after pattern is newer: it
              scores a real URL, fixes the gaps, and scores again on the same
              engine, with the same thresholds, as every other site.
            </p>
          </div>
        </section>

        <div className="status-note">
          Case studies publish when an artifact is shipped and reviewed, or
          when a real URL has a real score. Empty slots are not advertised as
          upcoming work.
        </div>
      </main>

      <Footer />
    </>
  );
}