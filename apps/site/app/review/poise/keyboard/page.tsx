import type { Metadata } from 'next';
import Link from 'next/link';
import { Topbar } from '../../../lib/topbar';
import { Footer } from '../../../lib/footer';
import { CheckGrid } from '../../../lib/check-grid';
import { ToggleRow } from '../../../lib/toggle-row';
import { pageMeta } from '../../../lib/site-meta';
import { CONTRACT_VERSION } from '../../../lib/design-system-contract';
import { AgentActions } from '../../../lib/agent-actions';
import { FIELD_CHECKS, sinceReview } from '../../../lib/field-checks';
import '../../../waveb.css';
import '../../packet.css';
import { withUrl } from '../../url-break';

export const metadata: Metadata = pageMeta({
  title: 'Poise keyboard path',
  description:
    'Public keyboard-path verification for Lab One · Poise: tab order, focus-visible, activation, and reduced-motion notes.',
  path: '/review/poise/keyboard',
  ogTitle: 'Poise · keyboard path',
  ogDescription:
    'Verification artifact for Lab One controls: tab order, focus rings, Enter/Space, reduced motion.',
  twitterDescription:
    'Keyboard verification for Lab One · designesy.org/review/poise/keyboard',
});

const SCOPE = [
  {
    title: 'Press bench specimen',
    meta: 'button.button.primary · holds still on a key press',
  },
  {
    title: 'Press bench controls',
    meta: 'Play press button and two range inputs · arrow keys step each slider',
  },
  {
    title: 'Sound preference',
    meta: 'button.pref-switch[data-sound-toggle] · aria-pressed · named by its visible label',
  },
  {
    title: 'Lab crumb · Labs',
    meta: 'Link to /labs in surface eyebrow',
  },
  {
    title: 'Field check card',
    meta: 'Link to /review/poise from the lab page',
  },
  {
    title: 'Contract links on lab',
    meta: 'Links into design system contract surfaces',
  },
  {
    title: 'Chrome (shared)',
    meta: 'Topbar wordmark, primary nav, Find, Tune senses menu, Score a site CTA, footer links',
  },
];

const TAB_ORDER = [
  {
    step: '01',
    title: 'Skip to content and topbar wordmark',
    meta: 'Skip link → wordmark link · home · focus-visible ring',
  },
  {
    step: '02',
    title: 'Primary nav · each link focusable',
    meta: 'Score → Contract → Kits → Docs',
  },
  {
    step: '03',
    title: 'Topbar utilities and CTA',
    meta: 'Find → Tune senses (contains Sound toggle, aria-pressed) → Score a site',
  },
  {
    step: '04',
    title: 'Lab crumb · Labs',
    meta: 'In-page link before main claim',
  },
  {
    step: '05',
    title: 'In-demo sound toggle',
    meta: 'Same control family as topbar · preference is site-owned',
  },
  {
    step: '06',
    title: 'Press bench specimen',
    meta: 'Enter/Space press it · the colour changes and the button holds still',
  },
  {
    step: '07',
    title: 'Play press, then depth, then settle time',
    meta: 'Play press shows the press on request · arrow keys step each slider',
  },
  {
    step: '08',
    title: 'Body links and field check card',
    meta: 'Contract links, field check card, footer wayfinding',
  },
];

const FOCUS_RULES = [
  {
    title: 'focus-visible ring',
    meta: '2px solid --signal-light · outline-offset 2px · radius-sm',
  },
  {
    title: 'No mouse-only traps',
    meta: 'All primary actions are native button or link elements',
  },
  {
    title: 'Sound toggle labels',
    meta: 'aria-label and aria-pressed update with preference state',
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
    title: 'Buttons (press bench)',
    meta: 'Space or Enter presses the specimen with no movement · Play press shows the press on request',
  },
  {
    title: 'Sound toggle',
    meta: 'Space or Enter flips preference · no unsolicited audio on focus alone',
  },
  {
    title: 'Hover lift',
    meta: 'Only under (hover: hover) and (pointer: fine) · not required for keyboard use',
  },
];

const REDUCED_MOTION = [
  {
    title: 'Wordmark breath',
    meta: 'Collapses under prefers-reduced-motion · interface remains complete',
  },
  {
    title: 'Entrance choreography',
    meta: 'Fade-up durations collapse · content still readable in order',
  },
  {
    title: 'Press bench',
    meta: 'A pointer press holds still under reduced motion and Pause · Play press still runs on request',
  },
  {
    title: 'Sound default',
    meta: 'Preference defaults off under reduced motion · still keyboard-toggleable',
  },
];

const RESULTS = [
  {
    title: 'Tab order is linear and complete',
    meta: 'Chrome → lab crumb → demo controls → body links → footer',
    status: 'Hold',
  },
  {
    title: 'focus-visible is system-wide',
    meta: 'Contract token path: outline 2px --signal-light',
    status: 'Hold',
  },
  {
    title: 'Demo controls are keyboard-operable',
    meta: 'Native button and range elements · Play press gives the keyboard the press demo',
    status: 'Hold',
  },
  {
    title: 'Sound toggle announces state',
    meta: 'aria-pressed + aria-label · no sound on focus alone',
    status: 'Hold',
  },
  {
    title: 'Reduced motion does not remove controls',
    meta: 'Preference and press remain available without breath animation',
    status: 'Hold',
  },
  {
    title: 'Site-wide keyboard packet for every route',
    meta: 'Published at /review/keyboard · skip link + main landmark + shared chrome',
    status: 'Hold',
  },
];

// Each re-run step and what it is done with: the key, setting or record the
// step needs. The side pane of the method list reads as that second column.
const METHOD = [
  { step: 'Open https://www.designesy.org/labs/poise in a desktop browser', uses: 'Desktop browser' },
  { step: 'Use keyboard only: Tab / Shift+Tab through the page', uses: 'Tab · Shift+Tab' },
  { step: 'Confirm each stop matches the tab order table', uses: `${TAB_ORDER.length} stops` },
  { step: 'On buttons: Space and Enter activate without pointer', uses: 'Space · Enter' },
  { step: 'On sound toggle: confirm aria-pressed flips and no audio on focus alone', uses: 'Space · Enter' },
  { step: 'Enable prefers-reduced-motion and re-check that controls remain usable', uses: 'OS setting' },
  { step: 'Record any trap, missing ring, or unlabeled control as a tension', uses: 'Tensions' },
];

const REVIEWED = FIELD_CHECKS.poiseKeyboard.reviewed;

const VERDICT =
  'Poise demo controls and shared chrome are reachable and operable by keyboard. Focus rings follow contract tokens. Sound does not fire on focus alone. Reduced motion removes non-essential motion without removing controls. Site-wide chrome is covered by /review/keyboard; this packet remains Lab One specific.';

const HOLDING = RESULTS.filter((r) => r.status === 'Hold').length;

const RELATED = [
  {
    href: '/labs/poise',
    title: 'Lab One · Poise',
    meta: 'Artifact under verification',
  },
  {
    href: '/review/poise',
    title: 'Field check · Poise',
    meta: 'Kit One review packet this proof supports',
  },
  {
    href: '/review/keyboard',
    title: 'Keyboard path · site-wide',
    meta: 'Skip link, main landmark, shared chrome packet',
  },
  {
    href: '/contracts/design-system',
    title: 'Design system contract ' + CONTRACT_VERSION,
    meta: 'focus-visible, reduced-motion, and adopted Poise interaction rules',
  },
  {
    href: '/kits/design-review',
    title: 'Use Kit One · Design Review',
    meta: 'Verification checklist language',
  },
];

export default function PoiseKeyboardVerificationPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page rv-packet">
        <section className="surface-header fade-up">
          <p className="surface-eyebrow">
            <Link href="/review" className="lab-crumb">
              Review
            </Link>
            <span aria-hidden="true"> · </span>
            <Link href="/review/poise" className="lab-crumb">
              Poise
            </Link>
            <span aria-hidden="true"> · </span>
            Verification
          </p>
          <h1 className="surface-title">Keyboard path</h1>
          <p className="surface-lede">
            Public proof that Lab One controls are operable without a pointer.
          </p>
          <p className="surface-note">
            {'This is a verification artifact. It records tab order, focus-visible criteria, activation rules, reduced-motion notes, and re-run method for /labs/poise. The site header has changed since '}
            {REVIEWED}
            {'; current shared-header stops live on the '}
            <Link href="/review/keyboard#header-today" className="wb-link">
              site-wide keyboard path
            </Link>
            .
          </p>
          <div className="lab-meta fade-up fade-up-delay-1">
            <span className="status-badge">Published</span>
            <span className="lab-meta-item">Scope · Lab One · Poise</span>
            <span className="lab-meta-item">Reviewed · {REVIEWED}</span>
            <span className="lab-meta-item">Result · holds</span>
          </div>
        </section>

        <section className="doctrine-section fade-up" id="verdict">
          <h2 className="doctrine-heading">Verdict</h2>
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
                  <dd>Lab One · Poise</dd>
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
            Poise controls. Check each stop off as you verify it; checks stay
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
          Keyboard-path verification for Lab One · Poise. Published so inclusion
          claims cite proof. Site-wide route packets remain an open system
          state; this artifact covers Lab One only.
        </div>
        <AgentActions mdPath="/review/poise/keyboard.md" label="the poise keyboard review" />
      </main>

      <Footer />
    </>
  );
}
