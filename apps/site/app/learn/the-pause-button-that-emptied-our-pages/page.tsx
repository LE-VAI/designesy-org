import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import '../../waveb.css';
import '../learn.css';
import './pause-case.css';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { pageMeta } from '../../lib/site-meta';
import { AgentActions } from '../../lib/agent-actions';
import { CHECKS } from '../../lib/check-definitions';
import { BASELINE_IDS } from '../../lib/own-contract/baseline';
import { FIDELITY_IDS } from '../../lib/own-contract/formula';
import { PauseFigure } from '../pause-figure';

export const metadata: Metadata = pageMeta({
  title: 'The pause button that emptied our pages',
  description:
    'The WCAG 2.2.2 pause control on designesy.org held entrance animations on their first frame. For visitors who paused motion, 8 pages rendered empty. How we found it, fixed it, and gated it.',
  path: '/learn/the-pause-button-that-emptied-our-pages',
  type: 'article',
  ogTitle: 'The pause button that emptied our pages · Designesy',
  ogDescription:
    'Our WCAG 2.2.2 pause control left 8 pages blank for the visitors who used it. How we found it, fixed it, and gated it.',
  twitterDescription:
    'A pause control that hid the content from the people who used it · designesy.org/learn',
});

// The figure prints check v45's own pass and fail lines, read from the
// registry at build time, so the page cannot quote a wording the engine no
// longer uses. A registry without the check stops the build.
const PAUSE_CHECK = CHECKS.find((c) => c.id === 'v45');
if (!PAUSE_CHECK) {
  throw new Error('The pause case study prints check v45, and the check registry has no v45.');
}
const V45 = PAUSE_CHECK;

// The CI gate's route count, read from the gate itself
// (scripts/check-motion-pause.js, its ROUTES list), so the article cannot
// state a count the gate no longer runs. The 16 routes of the 2026-10-08
// measurement are a dated record and stay as written.
const GATE_ROUTES = (() => {
  const src = fs.readFileSync(path.join(process.cwd(), 'scripts', 'check-motion-pause.js'), 'utf8');
  const list = /const ROUTES = \[([\s\S]*?)\];/.exec(src)?.[1];
  const count = list ? (list.match(/'\/[^']*'/g) ?? []).length : 0;
  if (!count) {
    throw new Error('The pause case study states the motion pause gate route count, and scripts/check-motion-pause.js has no ROUTES list.');
  }
  return count;
})();

const WHY_MISSED = [
  {
    title: 'The CSS was valid',
    desc: 'Every rule did what it said. Nothing in the stylesheet was an error a linter could flag.',
  },
  {
    title: 'The default view was right',
    desc: 'With motion on, which is how every test and every reviewer saw the site, the pages rendered correctly.',
  },
  {
    title: 'The failure lived in a setting',
    desc: 'It appeared only after a visitor used the control, and only on pages that used the shared fade-in. Our own score engine reads the stylesheet as written, with motion on, so it passed too.',
  },
];

const GATES = [
  {
    title: 'Every entrance that starts invisible says how it pauses',
    desc: 'The build lists each animation whose first frame is transparent and fails if one is added without being classified as ending, removed, or decorative.',
  },
  {
    title: 'Pausing must not hide text',
    desc: `In CI, ${GATE_ROUTES} routes are loaded with motion on and paused, and any text visible in the first and invisible in the second fails the build. Run against the site as it was before the fix, it fails on the same 8 pages.`,
  },
];

const NEXT = [
  {
    href: '/score',
    title: 'Check a page against its contract',
    desc: `Run the ${FIDELITY_IDS.length} fidelity and ${BASELINE_IDS.length} baseline checks against your own site`,
  },
  {
    href: '/learn/why-we-built-a-public-design-score',
    title: 'Why we built a public design score',
    desc: 'The same check definitions run on our site and yours',
  },
];

export default function PauseCaseStudyPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page learn-pause">
        <section className="wb-hero">
          <h1 className="wb-h1">The pause button that emptied our pages</h1>
          <p className="wb-lede">Our accessibility control hid the content from the people who used it.</p>
          <p className="wb-note">
            On 8 October 2026 we found that the site&apos;s &ldquo;Pause animations&rdquo; switch, the control WCAG
            2.2.2 asks for, left eight of our pages showing nothing below the header. This is what happened, why
            every check passed, and the gate that now fails the build if it happens again.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="saw-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="saw-h">What a paused visitor saw</h2>
            <p className="wb-note">
              The switch sets one attribute on the page, and one rule then holds every animation on its current
              frame. The site restores the setting before the first paint, so a visitor who paused motion once gets
              it on every page after.
            </p>
          </div>
          <p className="wb-prose">
            Many of our page headers fade in from transparent. Held on their first frame, they stay transparent. On
            /pricing a paused visitor saw the top bar and an empty page. Across 16 routes we measured, 1,198 pieces of
            text were visible with motion on and invisible with motion paused, on 8 of them: /contracts, /changelog,
            /labs, /pricing, /spring-validator, /badge, /work and /learn.
          </p>
          <PauseFigure checkId={V45.id} pass={V45.pass} fail={V45.fail} />
        </section>

        <section className="wb-section" aria-labelledby="missed-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="missed-h">Why nothing caught it</h2>
            <p className="wb-note">Three reasons, each true on its own, and together enough to hide the defect.</p>
          </div>
          <div className="wb-grid-4 learn-pause-list" role="list">
            {WHY_MISSED.map((r, i) => (
              <div className={i ? 'wb-cell wb-wall' : 'wb-cell'} role="listitem" key={r.title}>
                <h3 className="wb-h3">{r.title}</h3>
                <p className="wb-prose">{r.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-labelledby="found-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="found-h">How we found it</h2>
            <div />
          </div>
          <p className="wb-prose">
            We were fixing a smaller defect: under the pause, two status labels on the scoring instrument stayed
            invisible. To check whether the cause was wider, we loaded each route twice, once with motion on and once
            with the pause stored the way the switch stores it, and compared which text could be seen. The difference
            was 1,198 elements.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="fix-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="fix-h">The fix</h2>
            <p className="wb-note">Paused means finished.</p>
          </div>
          <p className="wb-prose">
            A pause should stop motion and show the finished state. An entrance that starts invisible now jumps to its
            last frame when motion is paused, which is exactly what a visitor with motion sees once it finishes.
            Looping animations still hold still, as the switch promises.
          </p>
        </section>

        <section className="wb-section" aria-labelledby="gate-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="gate-h">The gate</h2>
            <p className="wb-note">Two build checks, so the defect cannot ship again unnoticed.</p>
          </div>
          <div className="wb-grid-2 learn-pause-list" role="list">
            {GATES.map((r, i) => (
              <div className={i ? 'wb-cell wb-wall' : 'wb-cell'} role="listitem" key={r.title}>
                <h3 className="wb-h3">{r.title}</h3>
                <p className="wb-prose">{r.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-labelledby="own-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="own-h">Check your own site</h2>
            <p className="wb-note">
              {`The score engine runs this check as ${V45.id} (engine 1.2.0) in the baseline layer, so it runs on every page, with or without a contract.`}
            </p>
          </div>
          <p className="wb-prose">
            If your site has a pause control or a reduced-motion rule that pauses animations, turn it on and reload a
            page that fades in. If the content does not appear, the same rule is holding it on its first frame.
          </p>
          <ul className="learn-index-list">
            {NEXT.map((item) => (
              <li className="learn-index-item" key={item.href}>
                <Link href={item.href} className="learn-index-row" data-cuelume-press>
                  <span className="learn-index-main">
                    <span className="learn-index-title">{item.title}</span>
                    <span className="learn-index-lede">{item.desc}</span>
                  </span>
                  <span className="learn-index-meta">
                    <span className="learn-index-detail">{item.href}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="wb-section" aria-label="Sources and machine actions">
          <div className="wb-closing">
            <p className="wb-note">
              The fix and both gates are public in the designesy-org repository. The numbers on this page come from
              loading each route with motion on and paused in Chrome at 1440 by 900.
            </p>
            <AgentActions mdPath="/learn/the-pause-button-that-emptied-our-pages.md" label="the pause case study" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
