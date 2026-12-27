import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import './instrument.css';
import './home.css';
import './home-lvl.css';
import './home-inspect.css';
import { Topbar } from './lib/topbar';
import { Footer } from './lib/footer';
import { pageMeta, LISTING_LINE } from './lib/site-meta';
import { ScoreForm } from './score/score-form';
import {
  ContractHealthRack,
  SELF_CATEGORY_DIMS,
  SELF_CATEGORY_DATE,
  SELF_CATEGORY_ENGINE,
  SELF_BROWSER_ONLY,
  SELF_NOT_RECORDED,
} from './contract-health-rack';
import {
  ENGINE_SCORED_CHECK_COUNT,
  ENGINE_MANUAL_CHECK_COUNT,
} from './lib/check-definitions';
import { VerifyConsole } from './lib/verify-console';
import { InspectSequence } from './lib/inspect-sequence';
import {
  ENGINE_CHECK_COUNT,
  CONTRACT_VERSION,
  SELF_GRADE,
} from './hero-stats';

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: 'Designesy: design judgment, verified live',
  description: LISTING_LINE,
  path: '/',
  ogTitle: 'Designesy: design judgment, verified live',
  ogDescription: LISTING_LINE,
  twitterDescription: LISTING_LINE,
});

const HERO_LINE_1 = 'AI makes execution free.';
const HERO_LINE_2_PREFIX = 'We make execution ';
const HERO_ACCENT = 'provable';

/**
 * Canonical accessible name for the hero <h1>, derived from the same parts
 * the markup renders (guarded by scripts/check-hero-a11y-name.js).
 */
const HERO_HEADLINE = `${HERO_LINE_1} ${HERO_LINE_2_PREFIX}${HERO_ACCENT}.`;

const HERO_SCOPE = [
  {
    title: 'Two independent axes',
    text: 'Contract tokens and WCAG 2.2 alongside rendered Chromium geometry.',
  },
  {
    title: 'Non-compensatory grade',
    text: 'Hygiene and Craft each clear their own gate before a page earns A.',
  },
  {
    title: 'Actionable PR receipt',
    text: 'Failing selectors, computed values, and an exit code for CI checks.',
  },
] as const;

const INTEGRATIONS = [
  { name: 'CLI', spec: 'npx @designesy/score <url>' },
  { name: 'MCP server', spec: 'designesy-mcp, 17 tools' },
  { name: 'GitHub Action', spec: 'designesy/score-action' },
  { name: 'Contract file', spec: 'DESIGN.md or DTCG tokens' },
] as const;

const PILLAR_SOURCE = {
  name: 'Sonar, State of Code Developer Survey, January 2026',
  href: 'https://www.sonarsource.com/blog/state-of-code-developer-survey-report-the-current-reality-of-ai-coding/',
};

const PILLARS: { title: string; text: string; note?: string }[] = [
  {
    title: 'Taste codified',
    text: 'The contract encodes design judgment as tokens, motion, sound, takt, and cadence, so taste survives any tool, any team, and any AI that generates your UI.',
  },
  {
    title: 'Verification as proof',
    text: `${ENGINE_SCORED_CHECK_COUNT} automated checks read what shipped: the page your server sends. Developers report that 42% of the code they commit is now AI-generated or assisted.`,
    note: '1',
  },
  {
    title: 'Anti-generic by design',
    text: 'Twelve anti-slop rules take up to 20 points off for recognisable template patterns, and rendered geometry checks measure border density, grid rails, and type cadence.',
  },
  {
    title: 'Versioned in the open',
    text: 'Every contract change is versioned and dated, with the checks it touched and the reason for it, in the public changelog.',
  },
];

const INDEX_ANCHORS = [
  {
    href: '/score',
    label: 'Score',
    desc: 'Check a live page against your contract.',
  },
  {
    href: '/contracts',
    label: 'Contracts',
    desc: `Portable design agreements and verification · ${CONTRACT_VERSION}`,
  },
];

const SURFACES = [
  {
    href: '/docs',
    label: 'Docs',
    desc: 'Mission, nine principles, architecture, public voice',
  },
  {
    href: '/methodology',
    label: 'Methodology',
    desc: `The full ${ENGINE_CHECK_COUNT}-check scoring methodology: weights, math, grade bands`,
  },
  {
    href: '/labs',
    label: 'Labs',
    desc: 'Experiments that compile into contracts',
  },
  {
    href: '/work',
    label: 'Work',
    desc: 'Case studies: shipped artifacts with before and after scores',
  },
  {
    href: '/kits',
    label: 'Kits',
    desc: 'Portable instruction packages for people and agents',
  },
  {
    href: '/benchmarks',
    label: 'Benchmarks',
    desc: 'Designesy, hallmark, and slop-eval side by side: three tools, three questions',
  },
  {
    href: '/review',
    label: 'Review',
    desc: 'Eight dimensions and field checks',
  },
  {
    href: '/badge',
    label: 'Badge',
    desc: 'Embed the live badge: a contract score for designesy.org, no contract for sites without one',
  },
  {
    href: '/open',
    label: 'Open',
    desc: 'Portable design intelligence: human index and machine feed',
  },
  {
    href: '/graph',
    label: 'Graph',
    desc: 'The provenance chain: how a source becomes a principle, a rule, a token, and a check',
  },
  {
    href: '/brand',
    label: 'Brand',
    desc: 'Logo, colours and kit',
  },
  {
    href: '/pricing',
    label: 'Pricing',
    desc: 'Open core free forever, Continuity monitoring, and Designesy Review',
  },
];

const FIELD = [
  {
    href: '/contracts/design-system',
    meta: 'Published contract',
    title: 'Design system contract',
    desc: `Tokens, motion, components, and the Poise, Takt, Cadence, and Acoustics rules (${CONTRACT_VERSION}, ${ENGINE_CHECK_COUNT} checks).`,
    arrow: 'Read the contract →',
  },
  {
    href: '/kits/design-review',
    meta: 'Use kit',
    title: 'Design Review',
    desc: 'Eight dimensions, a copyable agent prompt, output format, and verification checklist.',
    arrow: 'Open the kit →',
  },
  {
    href: 'https://designesy.ai.studio/',
    meta: 'Director chat',
    title: 'Try the Studio',
    desc: 'A conversational instance of the Designesy Director grounded in the live contract.',
    arrow: 'Open the chat →',
  },
  {
    href: '/continuity',
    meta: 'Early access',
    title: 'Continuity',
    desc: 'Score, contract, verify, and keep the receipt. Scheduled scans and drift history for live teams.',
    arrow: 'Join the waitlist →',
  },
];

type LedgerState = 'published' | 'available' | 'adopted' | 'verified' | 'active';

type LedgerRow = {
  fact: string;
  evidence: ReactNode;
  state: LedgerState;
  href?: string;
};

const LEDGER: LedgerRow[] = [
  {
    fact: 'Design system contract ' + CONTRACT_VERSION,
    evidence: 'Human home, full tables, machine export · Poise, Takt, Cadence, and Acoustics adopted',
    state: 'published',
    href: '/contracts/design-system',
  },
  {
    fact: 'SKILL.md',
    evidence: 'The portable export of the design system contract',
    state: 'published',
    href: '/contracts/skill',
  },
  {
    fact: `Verification engine ${SELF_CATEGORY_ENGINE} · ${ENGINE_CHECK_COUNT} checks`,
    evidence: 'Live on /score · checks a page against a contract, or reports baseline findings',
    state: 'available',
    href: '/score',
  },
  {
    fact: 'Poise · Takt · Cadence · Acoustics',
    evidence: 'Lab rules adopted into the contract',
    state: 'adopted',
    href: '/labs',
  },
  {
    fact: 'Cuelume',
    evidence: 'Sound off until you turn it on',
    state: 'available',
    href: '/labs/acoustics',
  },
  {
    fact: 'Use Kit One · Design Review',
    evidence: 'Portable review package · human and machine export',
    state: 'published',
    href: '/kits/design-review',
  },
  {
    fact: 'Keyboard path',
    evidence: 'Site-wide and Lab One tab order and focus-visible proof',
    state: 'verified',
    href: '/review/keyboard',
  },
  {
    fact: 'Public surface review',
    evidence: 'designesy.org checked against its own contract',
    state: 'verified',
    href: '/review/designesy-org',
  },
  {
    fact: 'Drift rule',
    evidence: 'Every new public UI cites a contract token or an open tension',
    state: 'active',
    href: '/drift',
  },
  {
    fact: 'Reduced motion',
    evidence: 'Disables non-essential animation and defaults sound off',
    state: 'active',
    href: '/contracts/motion',
  },
  {
    fact: 'Evidentiary surfaces',
    evidence: (
      <>
        <Link href="/methodology">Methodology</Link>, <Link href="/benchmarks">Benchmarks</Link>,{' '}
        <Link href="/badge">Badge</Link>, <Link href="/specs">Specs</Link>,{' '}
        <Link href="/acoustic-tokens">Acoustic tokens</Link>, and <Link href="/graph">Graph</Link>, all open
        and documented
      </>
    ),
    state: 'published',
  },
  {
    fact: 'Machine feeds',
    evidence: (
      <>
        <a href="/open.json" className="home-code">open.json</a> and{' '}
        <a href="/llms.txt" className="home-code">llms.txt</a>
      </>
    ),
    state: 'published',
  },
];

function LedgerCheck() {
  return (
    <svg className="home-ledger-check" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

const PRINCIPLES = [
  'Purpose earns form',
  'Economy is intelligence',
  'Context is part of the object',
  'Affordance should be felt',
  'Durability includes time and change',
  'Inclusion is structural',
  'Systems enable freedom',
  'Delight must be earned',
  'Responsibility is a design material',
];

const OMITTED = [
  SELF_BROWSER_ONLY.length ? 'Browser-only' : null,
  SELF_NOT_RECORDED.length ? 'ungrouped' : null,
].filter(Boolean);

const HEALTH_NOTE = `Contract ${CONTRACT_VERSION}, engine ${SELF_CATEGORY_ENGINE} (batch run ${SELF_CATEGORY_DATE}).${OMITTED.length ? ` ${OMITTED.join(' and ')} checks omitted.` : ''}`;

export default function HomePage() {
  return (
    <>
      <Topbar />

      <main id="main-content" data-pagefind-body className="site-shell home">
        {/* Vertical Slice 1: Fold 1 Hero (D206-D207) */}
        <section className="hero home-hero" aria-labelledby="hero-title">
          <div className="home-hero-grid">
            <div className="home-hero-copy hero-copy">
              <h1 className="hero-title hero-display" id="hero-title" aria-label={HERO_HEADLINE}>
                <span className="hero-display-line is-premise" aria-hidden="true">
                  {HERO_LINE_1}
                </span>
                <span className="hero-display-line is-accent" aria-hidden="true">
                  {HERO_LINE_2_PREFIX}
                  <span className="hero-accent">{HERO_ACCENT}</span>.
                </span>
              </h1>

              <p className="hero-sub">
                Designesy publishes design judgment as a versioned contract, then checks a live
                page against yours: what follows your system, and what every page owes the web.
              </p>

              <div id="score" className="score-hero-input">
                <ScoreForm
                  hero
                  noteAfter={
                    <>
                      No contract yet?{' '}
                      <Link className="home-hero-held" href="/score/contract">
                        Score with contract {CONTRACT_VERSION}
                      </Link>
                      .
                    </>
                  }
                />
              </div>
            </div>

            <VerifyConsole
              host="designesy.org"
              grade={SELF_GRADE}
              contract={CONTRACT_VERSION}
            />

            <ul className="home-hero-ledger" aria-label="What one verification run returns">
              {HERO_SCOPE.map((item) => (
                <li key={item.title}>
                  <b className="home-hero-ledger-title">{item.title}</b>
                  <p className="home-hero-ledger-desc">{item.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Fold-1 Developer Integration Strip */}
        <section className="home-integrate" aria-label="Where it runs">
          <ul className="home-integrate-list" role="list">
            {INTEGRATIONS.map((item, idx) => (
              <li key={item.name} className={idx > 0 ? 'home-wall' : undefined}>
                <b className="home-integrate-name">{item.name}</b>
                <span className="home-code" translate="no">{item.spec}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Section 2: Compact Token-Clean Inspection Stage */}
        <section className="section home-inspect" aria-labelledby="inspect-title">
          <div className="home-sec-head">
            <h2 className="section-title home-title home-title--section" id="inspect-title">
              Every check, run against the page.
            </h2>
            <p className="home-sec-lede">
              Each of the {ENGINE_CHECK_COUNT} checks reads one part of the page. A finding names the
              check that caught it and the rule it broke, and points to the element where the check
              can name one.
            </p>
          </div>
          <InspectSequence />
        </section>

        {/* Section 3: Statement / Four Shared-Wall Proofs */}
        <section className="section home-statement" aria-labelledby="pillars-title">
          <div className="home-sec-head">
            <h2 className="section-title home-title home-title--statement" id="pillars-title">
              Coherence is how a site earns trust now.
            </h2>
            <p className="home-sec-lede">
              When AI can generate any interface, trust goes to the sites that hold together:
              {' '}{ENGINE_SCORED_CHECK_COUNT} of {ENGINE_CHECK_COUNT} checks run on shipped HTML
              and CSS, {ENGINE_MANUAL_CHECK_COUNT} run in a browser, and every verdict cites its rule.
            </p>
          </div>
          <ul className="home-points" role="list">
            {PILLARS.map((pillar) => (
              <li className="home-point" key={pillar.title}>
                <strong className="home-point-lead">{pillar.title}.</strong> {pillar.text}
                {pillar.note && <sup>{pillar.note}</sup>}
              </li>
            ))}
          </ul>
          <p className="home-pillar-note">
            <sup>1</sup> The 42% figure:{' '}
            <a className="text-link" href={PILLAR_SOURCE.href} target="_blank" rel="noopener noreferrer">
              {PILLAR_SOURCE.name}
            </a>
            . It covers all code, as estimated by the developers surveyed.
          </p>
        </section>

        {/* Section 4: Nine Principles & Unboxed Category Ledger */}
        <section className="section home-principles" aria-labelledby="principles-title">
          <div className="home-two-col">
            <div className="home-principles-main">
              <h2 className="section-title home-title home-title--section" id="principles-title">
                Nine principles. One contract.
              </h2>
              <p className="home-sec-lede">
                Every check traces back to a principle. The full wording lives in the doctrine.
              </p>
              <ul className="home-principle-list" role="list">
                {PRINCIPLES.map((principle) => (
                  <li key={principle}>
                    {principle}
                  </li>
                ))}
              </ul>
              <div className="section-more">
                <Link
                  className="text-link"
                  href="/docs#operating-principles"
                  data-cuelume-press="tick"
                >
                  Read the nine principles in full
                  <span aria-hidden="true"> →</span>
                </Link>
              </div>
            </div>
            <aside
              className="home-health home-wall"
              aria-label={`designesy.org by category: ${SELF_CATEGORY_DIMS.length} category scores from its own engine, batch run of ${SELF_CATEGORY_DATE}`}
            >
              <div className="home-health-head">
                <span className="home-health-title">This site, by category</span>
                <span className="home-health-meta">
                  contract {CONTRACT_VERSION} · engine {SELF_CATEGORY_ENGINE}
                </span>
              </div>
              <ContractHealthRack />
              <p className="home-health-note">{HEALTH_NOTE}</p>
            </aside>
          </div>
        </section>

        {/* Section 5: Four Ways — Shared-Wall Architectural Ledger Band */}
        <section className="section home-field" aria-labelledby="field-title">
          <div className="home-sec-head">
            <h2 className="section-title home-title home-title--section" id="field-title">
              Four ways to put the contract to work.
            </h2>
            <p className="home-sec-lede">
              Read the published system, run a review kit in your agent, query the Director, or
              monitor live drift across deployments.
            </p>
          </div>
          <div className="home-ways-band">
            {FIELD.map((item, idx) => {
              const isExternal = item.href.startsWith('http');
              const CardTag = isExternal ? 'a' : Link;
              const externalProps = isExternal
                ? { target: '_blank' as const, rel: 'noopener noreferrer' }
                : {};
              return (
                <CardTag
                  className={`field-card${idx === 0 ? ' is-featured' : ''}${idx > 0 ? ' home-wall' : ''}`}
                  href={item.href}
                  key={item.href}
                  data-cuelume-press="tick"
                  {...externalProps}
                >
                  <span className="field-card-meta">{item.meta}</span>
                  <h3 className="field-card-title">{item.title}</h3>
                  <p className="field-card-desc">{item.desc}</p>
                  <span className="field-card-arrow">{item.arrow}</span>
                </CardTag>
              );
            })}
          </div>
        </section>

        {/* Section 6: Public Surfaces Directory — 4 Shared-Wall Rails */}
        <section className="section home-index" aria-labelledby="surfaces-title">
          <div className="home-sec-head">
            <h2 className="section-title home-title home-title--compact" id="surfaces-title">
              Every surface is public.
            </h2>
            <p className="home-sec-lede">
              Every route, methodology table, benchmark cohort, and machine feed is published in
              the open without a login wall.
            </p>
          </div>
          <ul className="home-index-anchors" role="list">
            {INDEX_ANCHORS.map((anchor) => (
              <li key={anchor.href}>
                <Link className="home-index-anchor" href={anchor.href} data-cuelume-press="tick">
                  <span className="home-index-name">{anchor.label}</span>
                  <span className="home-index-desc">{anchor.desc}</span>
                </Link>
              </li>
            ))}
          </ul>
          <ul className="home-index-list" role="list">
            {SURFACES.map((surface) => (
              <li key={surface.href}>
                <Link className="home-index-row" href={surface.href} data-cuelume-press="tick">
                  <span className="home-index-name">{surface.label}</span>
                  <span className="home-index-desc">{surface.desc}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Section 7: System State — Unboxed Shared-Wall Ledger */}
        <section className="section home-state" aria-labelledby="system-state-title">
          <div className="home-sec-head">
            <h2 className="section-title home-title home-title--section" id="system-state-title">
              What is real on this site.
            </h2>
            <p className="home-sec-lede">
              Each operational claim appears once alongside the public route or feed that proves it.
            </p>
          </div>
          <ul className="home-ledger" role="list">
            {LEDGER.map((row) => (
              <li className="home-ledger-row" key={row.fact}>
                <span className="home-ledger-fact">
                  {row.href ? (
                    <Link href={row.href}>
                      {row.fact}
                    </Link>
                  ) : (
                    row.fact
                  )}
                </span>
                <span className="home-ledger-evidence">{row.evidence}</span>
                <span className="home-ledger-state">
                  <LedgerCheck />
                  {row.state}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <Footer />
    </>
  );
}
