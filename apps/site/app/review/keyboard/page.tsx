import type { Metadata } from 'next';
import Link from 'next/link';
import { Topbar } from '../../lib/topbar';
import { Footer } from '../../lib/footer';
import { CheckGrid } from '../../lib/check-grid';
import { ToggleRow } from '../../lib/toggle-row';
import { pageMeta } from '../../lib/site-meta';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import { AgentActions } from '../../lib/agent-actions';
import { FIELD_CHECKS, sinceReview } from '../../lib/field-checks';
import '../../waveb.css';
import '../packet.css';
import './keyboard.css';
import { withUrl } from '../url-break';
import { FOCUS_RING, HEADER_STOPS, TOPBAR_CTA } from '../../lib/site-chrome';

export const metadata: Metadata = pageMeta({
  title: 'Keyboard path',
  description:
    'Site-wide keyboard path for designesy.org: skip link, shared chrome tab order, focus-visible criteria, activation, and reduced-motion notes.',
  path: '/review/keyboard',
  ogDescription:
    'Public verification packet for shared chrome and default surface routes: skip to content, tab order, focus rings, activation.',
  twitterDescription:
    'Site-wide keyboard verification · designesy.org/review/keyboard',
});

const SCOPE = [
  {
    title: 'Skip to content',
    meta: 'a.skip-link in shared topbar · first focusable control',
  },
  {
    title: 'Shared chrome',
    meta: 'Wordmark, primary nav, Find palette, Tune senses menu, Score a site CTA, footer wayfinding',
  },
  {
    title: 'Surface routes',
    meta: 'Score, Contract, Kits, Docs, home',
  },
  {
    title: 'In-page row links',
    meta: 'Native Link / button rows with focus-visible rings',
  },
  {
    title: 'Machine exports',
    meta: 'JSON routes remain ordinary navigable URLs',
  },
  {
    title: 'Lab-specific controls',
    meta: 'Covered in detail by /review/poise/keyboard',
  },
];

const TAB_ORDER = [
  {
    step: '01',
    title: 'Skip to content',
    meta: 'Appears on focus · jumps to #main-content',
  },
  {
    step: '02',
    title: 'Topbar wordmark',
    meta: 'Link · home · focus-visible ring',
  },
  {
    step: '03',
    title: 'Primary nav',
    meta: 'Score → Contract → Kits → Docs',
  },
  {
    step: '04',
    title: 'Topbar utilities and CTA',
    meta: 'Find (Ctrl+K) → Tune senses (motion, sound aria-pressed, haptics, dark mode) → Score a site',
  },
  {
    step: '05',
    title: 'Main content',
    meta: '#main-content · first in-page control in document order',
  },
  {
    step: '06',
    title: 'Body rows, cards, and CTAs',
    meta: 'Links and buttons only · no positive tabindex',
  },
  {
    step: '07',
    title: 'Footer wayfinding',
    meta: 'Flame-flip keys, Scored by Designesy badge, Surfaces and Machine docks, mail',
  },
];

const FOCUS_RULES = [
  {
    title: 'focus-visible ring',
    meta: '2px solid --signal-light · outline-offset 2px · radius-sm',
  },
  {
    title: 'Skip link visibility',
    meta: 'Off-screen until focus · no permanent chrome clutter',
  },
  {
    title: 'Native interactive elements',
    meta: 'Primary actions are link or button · no mouse-only traps',
  },
  {
    title: 'Sound toggle state',
    meta: 'aria-label and aria-pressed update with preference',
  },
  {
    title: 'Decorative marks',
    meta: 'Wordmark period and mark glyphs are not extra tab stops',
  },
];

const ACTIVATION = [
  {
    title: 'Links',
    meta: 'Enter activates · standard browser behavior',
  },
  {
    title: 'Buttons',
    meta: 'Space or Enter · no pointer required',
  },
  {
    title: 'Sound toggle',
    meta: 'Space or Enter flips preference · no unsolicited audio on focus',
  },
  {
    title: 'Skip link',
    meta: 'Enter moves focus target to main content landmark',
  },
];

const REDUCED_MOTION = [
  {
    title: 'Entrance choreography',
    meta: 'Fade-up durations collapse under prefers-reduced-motion',
  },
  {
    title: 'Wordmark breath',
    meta: 'Non-essential motion collapses · chrome remains complete',
  },
  {
    title: 'Scroll behavior',
    meta: 'Smooth scroll disabled when reduced motion is preferred',
  },
  {
    title: 'Controls remain',
    meta: 'Skip link, nav, sound toggle, and CTAs stay operable',
  },
];

const RESULTS = [
  {
    title: 'Skip link is site-wide',
    meta: 'Shared topbar · first Tab stop on every route using Topbar',
    status: 'Hold',
  },
  {
    title: 'Main landmark is addressable',
    meta: 'id=main-content on public page mains',
    status: 'Hold',
  },
  {
    title: 'focus-visible is system-wide',
    meta: 'Contract token path on interactive controls',
    status: 'Hold',
  },
  {
    title: 'Shared chrome is keyboard operable',
    meta: 'Wordmark, nav, sound, footer links',
    status: 'Hold',
  },
  {
    title: 'Lab One still has a dedicated packet',
    meta: '/review/poise/keyboard remains the Poise control proof',
    status: 'Hold',
  },
  {
    title: 'Route-by-route operator re-runs',
    meta: 'This packet defines method; field evidence stays re-runnable',
    status: 'Open practice',
  },
];

// Each re-run step and what it is done with: the key, setting or packet the
// step needs. The side pane of the method list reads as that second column.
const METHOD = [
  { step: 'Open any public route on https://www.designesy.org', uses: 'Any route' },
  { step: 'Press Tab once, then confirm Skip to content appears and is first', uses: 'Tab' },
  { step: 'Activate the skip link; focus should land at main content', uses: 'Enter' },
  { step: 'Tab through wordmark, primary nav, Find, Tune senses, then body controls', uses: 'Tab' },
  { step: 'Confirm focus-visible rings on each interactive control', uses: 'Every stop' },
  { step: 'Open Tune senses: Space/Enter on Sound flips aria-pressed; no audio on focus alone', uses: 'Space · Enter' },
  { step: 'Enable prefers-reduced-motion and re-check that controls remain usable', uses: 'OS setting' },
  { step: 'For Lab One demo buttons, also run /review/poise/keyboard', uses: 'Lab One packet' },
];

const REVIEWED = FIELD_CHECKS.keyboard.reviewed;

const VERDICT =
  'Shared topbar now exposes a skip link as the first focusable control. Public mains expose a main-content landmark. Primary navigation, sound preference, body rows, and footer links remain native interactive elements with contract focus rings. Lab One keeps its dedicated packet for demo controls.';

const HOLDING = RESULTS.filter((r) => r.status === 'Hold').length;

const RELATED = [
  {
    href: '/review/poise/keyboard',
    title: 'Poise keyboard path',
    meta: 'Lab-specific control proof',
  },
  {
    href: '/contracts/design-system',
    title: 'Design system contract ' + CONTRACT_VERSION,
    meta: 'focus-visible, reduced-motion, interaction rules',
  },
  {
    href: '/review/designesy-org',
    title: 'Field check · designesy.org',
    meta: 'Public surface review packet',
  },
  {
    href: '/kits/design-review',
    title: 'Use Kit One · Design Review',
    meta: 'Verification checklist language',
  },
];

export default function SiteKeyboardPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page rv-packet rv-keyboard">
        <section className="surface-header fade-up">
          <p className="surface-eyebrow">
            <Link href="/review" className="lab-crumb">
              Review
            </Link>
            <span aria-hidden="true"> · </span>
            Verification
          </p>
          <h1 className="surface-title" data-scramble>Keyboard path</h1>
          <p className="surface-lede">
            Public proof that shared chrome and default surface routes stay
            operable without a pointer.
          </p>
          <p className="surface-note">
            This packet closes the site-wide open from Lab One. It records skip
            link, main landmark, tab order, focus-visible criteria, activation,
            reduced-motion notes, and a re-run method for the whole public
            surface.
          </p>
          <div className="lab-meta fade-up fade-up-delay-1">
            <span className="status-badge">Published</span>
            <span className="lab-meta-item">Scope · site-wide chrome + surfaces</span>
            <span className="lab-meta-item">Reviewed · {REVIEWED}</span>
            <span className="lab-meta-item">Result · holds</span>
          </div>
        </section>

        <section className="doctrine-section fade-up" id="verdict">
          <h2 className="doctrine-heading">Verdict</h2>
          {/* The instrument material for this card comes from the shared rule
              in globals.css: sections id="verdict"/"summary" holding the split
              card get the standing-object treatment. */}
          <div className="definition definition-split" data-copy={VERDICT} data-copy-label="verdict">
            <div className="definition-face">
              <p className="definition-label">Keyboard path · holds</p>
              <p>{VERDICT}</p>
            </div>
            <div className="definition-side">
              <span className="row-side-chip" data-state="pass">
                Holds
              </span>
              <dl>
                <div>
                  <dt>Scope</dt>
                  <dd>Site-wide chrome</dd>
                </div>
                <div>
                  <dt>Results</dt>
                  <dd>
                    {HOLDING} of {RESULTS.length} hold
                  </dd>
                </div>
                <div>
                  <dt>Reviewed</dt>
                  <dd>{REVIEWED}</dd>
                </div>
                <div>
                  <dt>Since review</dt>
                  <dd>{sinceReview(REVIEWED)}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="doctrine-section fade-up" id="scope">
          <h2 className="doctrine-heading">Scope</h2>
          <CheckGrid items={SCOPE} readonly />
        </section>

        <section className="doctrine-section fade-up" id="tab-order">
          <h2 className="doctrine-heading">Expected tab order</h2>
          <p className="surface-note">
            Order is document order. No positive tabindex values are used on
            shared chrome. Check each stop off as you verify it; checks stay
            on this device only.
          </p>
          <div className="row-stack" role="list">
            {TAB_ORDER.map((item) => (
              <ToggleRow key={item.step} index={item.step}>
                <span className="row-body">
                  <span className="row-title">{item.title}</span>
                </span>
                <span className="row-side">
                  <span className="row-side-line">{item.meta}</span>
                </span>
              </ToggleRow>
            ))}
          </div>
        </section>

        <section className="doctrine-section fade-up" id="header-today">
          <h2 className="doctrine-heading">Header today</h2>
          <p className="surface-note">
            The header has changed since {REVIEWED}. This table is generated from
            the shared header route module for viewports above 920px. At 920px
            and narrower, {TOPBAR_CTA.label} hides from the bar and remains inside
            the phone menu. At 1024px and narrower, Find collapses to an icon
            button with the same accessible name. At 760px and narrower, the
            primary links give way to Open menu, leaving Skip to content,
            Logotype, Find, Switch theme, Tune senses, and Open menu.
          </p>
          <div className="wb-table-wrap" data-scroll-region="Header today tab stops">
            <table className="wb-table">
              <caption className="sr-only">
                Current desktop header tab stops in document order, generated from
                shared header route data.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="rv-stop-num">
                    Stop
                  </th>
                  <th scope="col">Control</th>
                  <th scope="col">Role and target</th>
                </tr>
              </thead>
              <tbody>
                {HEADER_STOPS.map((stop, idx) => (
                  <tr key={`${stop.title}-${idx}`}>
                    <td className="rv-stop-num">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <th scope="row">{stop.title}</th>
                    <td>{stop.meta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="surface-note">
            After the header stops, Tab enters #main-content in document order
            and then the static four-column footer (16 route links,
            hello@designesy.org, and the Ctrl+I flame-flip control).{' '}
            {`${FOCUS_RING.title}: ${FOCUS_RING.meta}.`}
          </p>
        </section>

        <section className="doctrine-section fade-up" id="focus">
          <h2 className="doctrine-heading">Focus-visible criteria</h2>
          <CheckGrid items={FOCUS_RULES} />
        </section>

        <section className="doctrine-section fade-up" id="activation">
          <h2 className="doctrine-heading">Activation</h2>
          <CheckGrid items={ACTIVATION} />
        </section>

        <section className="doctrine-section fade-up" id="reduced-motion">
          <h2 className="doctrine-heading">Reduced motion</h2>
          <CheckGrid items={REDUCED_MOTION} />
        </section>

        <section className="doctrine-section fade-up" id="results">
          <h2 className="doctrine-heading">Results</h2>
          <CheckGrid items={RESULTS} readonly />
        </section>

        <section className="doctrine-section fade-up" id="method">
          <h2 className="doctrine-heading">Re-run method</h2>
          <p className="surface-note">
            Check each stop off as you verify it; checks stay on this device
            only.
          </p>
          <div className="row-stack" role="list">
            {METHOD.map((item, i) => (
              <ToggleRow key={item.step} index={String(i + 1).padStart(2, '0')}>
                <span className="row-body">
                  <span className="row-title">{withUrl(item.step)}</span>
                </span>
                <span className="row-side">
                  <span className="row-side-line">{item.uses}</span>
                </span>
              </ToggleRow>
            ))}
          </div>
        </section>

        <section className="doctrine-section fade-up" id="related">
          <h2 className="doctrine-heading">Related</h2>
          <div className="row-stack" role="list">
            {RELATED.map((item, i) => (
              <div role="listitem" key={item.href}>
                <Link
                  href={item.href}
                  className="row"
                  data-cuelume-hover="bloom"
                  data-cuelume-press
                >
                  <span className="row-index">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="row-body">
                    <span className="row-title">{item.title}</span>
                    <span className="row-meta">{item.meta}</span>
                  </span>
                  <span className="row-side">
                    <span className="row-side-line">{item.href}</span>
                    <span className="row-side-arrow" aria-hidden="true" />
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </section>

        <div className="status-note">
          Keyboard path is part of public legitimacy. If a new interactive
          pattern ships without native focus and activation, treat that as an
          open tension; silence is not accessibility adoption.
        </div>
        <AgentActions mdPath="/review/keyboard.md" label="the keyboard review" />
      </main>

      <Footer />
    </>
  );
}
