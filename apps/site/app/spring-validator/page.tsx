// /spring-validator: spring-physics accessibility validation. The tool reads
// a spring's response from stiffness, damping and mass, and says whether its
// overshoot needs a reduced-motion rule under the contract.

import type { Metadata } from 'next';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { SpringValidator } from './spring-validator-form';
import { designSystemContract } from '../lib/design-system-contract';
import { AgentActions } from '../lib/agent-actions';

// ISR — static content that revalidates hourly
export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: 'Spring Physics Validator',
  description:
    'Validate spring-based motion against an accessibility contract. Input stiffness, damping, and mass to get the damping ratio, overshoot percentage, settle time, and a reduced-motion recommendation, checked against the reduced-motion rules of the contract.',
  path: '/spring-validator',
  ogTitle: 'Spring Physics Validator · Designesy',
  ogDescription:
    'Simulate spring motion, compute overshoot, and get a reduced-motion accessibility recommendation from the contract\'s rules.',
  twitterDescription: 'Spring physics validator · designesy.org/spring-validator',
});

// The contract's two springs, passed to the client form so the form never
// imports the contract.
const springs = designSystemContract.motion.springs;
const contractSprings = {
  default: { damping: springs.default.damping, response: springs.default.response },
  momentum: { damping: springs.momentum.damping, response: springs.momentum.response },
};

export default function SpringValidatorPage() {
  return (
    <>
      <Topbar />
      <main id="main-content" data-pagefind-body className="surface-page sv-page" data-pagefind-meta="priority:high">
        <section className="surface-header">
          <div className="surface-eyebrow">Motion frontier</div>
          <h1 className="surface-title">Spring Physics Validator</h1>
          <p className="surface-lede">
            Spring-based motion ships in M3 Expressive, iOS, Motion and React
            Spring. This tool computes a spring&apos;s overshoot and
            compares it with the contract&apos;s reduced-motion thresholds.
          </p>
        </section>

        <section className="doctrine-section">
          <SpringValidator contractSprings={contractSprings} />
        </section>

        <section className="doctrine-section sv-why">
          <h2 className="doctrine-heading">Why this exists</h2>
          <p className="surface-note sv-prose">
            Input stiffness, damping, and mass. Get the damping ratio,
            overshoot percentage, settle time, and an accessibility verdict:
            does this spring require explicit reduced-motion suppression?
          </p>
          <p className="surface-note sv-prose">
            Material Design 3 Expressive introduced spring-based motion backed
            by 46 research studies. But M3 has <em>no published reduced-motion
            token</em> for springs. The spec describes spring physics (damping,
            response) but does not address what happens when a user has{' '}
            <code className="sv-inline-code">prefers-reduced-motion: reduce</code>{' '}
            set and a spring with a low damping ratio produces visible overshoot.
          </p>
          <p className="surface-note sv-prose">
            The Designesy contract ships spring tokens (<code className="sv-inline-code">damping: 1.0,
            response: 0.4</code> for default, <code className="sv-inline-code">damping: 0.8,
            response: 0.3</code> for momentum). This tool checks whether a
            spring&apos;s overshoot crosses the contract&apos;s 2% or 10% threshold,
            and so whether it needs an explicit reduced-motion fallback.
          </p>
          <p className="surface-note sv-prose">
            The physics: a spring&apos;s damping ratio (ζ) determines its
            behavior. ζ &gt; 1 is overdamped (no overshoot, slow). ζ = 1 is
            critically damped (the fastest settle without overshoot). 0 &lt; ζ &lt; 1 is
            underdamped (overshoots, oscillates). The lower the damping ratio,
            the larger the overshoot. A small overshoot can settle sooner: at a
            stiffness of 200 and a mass of 1, ζ = 0.795 settles to 2% in 263ms,
            and ζ = 1 in 413ms.
          </p>
          <div className="sv-agent-actions">
            <AgentActions mdPath="/spring-validator.md" label="the spring validator" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
