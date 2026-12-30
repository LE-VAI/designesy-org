// /maturity — Interactive Design Contract Compliance Maturity self-assessment.
//
// Adapts zeroheight's maturity model pattern (zeroheight.com/maturity):
// 6 independent axes, 4 stages each, interactive questionnaire, shareable
// visual result (a stage matrix). Completion produces a scored result, a
// result link to copy, and a link to /score.
//
// 4 stages per axis: 01 Ad-hoc → 02 Emerging → 03 Systematic → 04 Verified
//
// All client-side — no API call, no data storage. Results are computed in
// the browser and can be shared via URL hash (base64-encoded answers).

import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './maturity.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { MaturityAssessment } from './maturity-form';
import { AXES, STAGE_LABELS } from './axes';
import { AgentActions } from '../lib/agent-actions';
import { CONTRACT_VERSION } from '../lib/design-system-contract';
import { ENGINE_CHECK_COUNT } from '../lib/check-definitions';

// ISR — static content that revalidates hourly
export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: 'Design Compliance Maturity',
  description:
    'Chart your design system across six compliance axes. A 24-question self-assessment (~6 minutes) that fills a stage matrix and ends in a shareable result link. Adapted from the zeroheight maturity model pattern, tuned to design contract compliance.',
  path: '/maturity',
  ogTitle: 'Design Compliance Maturity · Designesy',
  ogDescription:
    'Where does your design system land across six compliance axes? 24 questions, 6 minutes, shareable result.',
  twitterDescription: 'Design Compliance Maturity · designesy.org/maturity',
});

const METHOD_STEPS = [
  {
    num: '01',
    title: 'Answer 24 questions',
    text: 'Four per axis, each answer a stage from 1, ad-hoc, to 4, verified.',
  },
  {
    num: '02',
    title: 'Score each axis',
    text: 'The average answer times 25, so a full row of fours reads 100.',
  },
  {
    num: '03',
    title: 'Read the matrix',
    text: 'Six axes side by side on one scale. The uneven rows are the finding.',
  },
  {
    num: '04',
    title: 'Check it for real',
    text: `The ${ENGINE_CHECK_COUNT}-check engine measures the live site against the same ${CONTRACT_VERSION} contract.`,
  },
];

const NEXT_STEPS = [
  {
    route: '/score',
    title: 'Score the live site',
    desc: `The ${ENGINE_CHECK_COUNT}-check engine turns self-perception into a measured grade.`,
  },
  {
    route: '/contracts/design-system',
    title: 'Read the contract the axes map to',
    desc: `The ${CONTRACT_VERSION} design system contract and its 14 weighted categories.`,
  },
  {
    route: '/methodology',
    title: 'Read how a score is made',
    desc: 'Every check, its weight and the math behind the grade.',
  },
];

export default function MaturityPage() {
  return (
    <>
      <Topbar />
      <main id="main-content" data-pagefind-body className="wb-page mt-page" data-pagefind-meta="priority:high">
        <section className="wb-hero">
          <h1 className="wb-h1">Design compliance maturity</h1>
          <p className="wb-lede">
            Place your design system on six axes, four stages each, in 24 questions. Most systems reach stage four on one axis and stay at stage one on another; the matrix shows which.
          </p>
          <p className="wb-note">
            24 questions · about 6 minutes · computed in your browser · mapped to <Link href="/contracts/design-system" className="wb-link">{CONTRACT_VERSION}</Link>.
          </p>
          <div className="wb-actions">
            <a href="#maturity-assessment" className="wb-btn wb-btn--primary">
              Start assessment
            </a>
            <Link href="/score" className="wb-btn wb-btn--secondary">
              Score the live site
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="mt-axes-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="mt-axes-h">Six compliance axes</h2>
            <p className="wb-note">
              {`Four stages per axis: 01 ${STAGE_LABELS[1]}, 02 ${STAGE_LABELS[2]}, 03 ${STAGE_LABELS[3]}, and 04 ${STAGE_LABELS[4]}.`}
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Six compliance axes">
            <table className="wb-table">
              <caption className="sr-only">
                Six design compliance maturity axes mapped to contract categories and weights.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Axis</th>
                  <th scope="col">Categories</th>
                  <th scope="col">Contract weight</th>
                  <th scope="col">What it asks</th>
                </tr>
              </thead>
              <tbody>
                {AXES.map((axis) => (
                  <tr key={axis.id}>
                    <th scope="row">{axis.label}</th>
                    <td>{axis.categories}</td>
                    <td className="mt-nowrap">{axis.contractWeight}</td>
                    <td>{axis.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="maturity-assessment" aria-labelledby="mt-bench-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="mt-bench-h">Self-assessment</h2>
            <p className="wb-note">
              Four questions per axis. Your answers stay in your browser and encode into a shareable URL hash when complete.
            </p>
          </div>
          <MaturityAssessment />
        </section>

        <section className="wb-section" aria-labelledby="mt-method-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="mt-method-h">How it scores</h2>
            <p className="wb-note">
              axis = average answer × 25 · overall = mean of the answered axes · stage = the average answer, rounded to the nearest whole stage.
            </p>
          </div>
          <ol className="wb-grid-4">
            {METHOD_STEPS.map((step, idx) => (
              <li key={step.num} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-label">{step.num}</p>
                <h3 className="wb-h3">{step.title}</h3>
                <p className="wb-note">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="wb-section" aria-labelledby="mt-next-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="mt-next-h">Where to go next</h2>
            <p className="wb-note">
              {`Move from self-reported maturity to deterministic measurement against ${CONTRACT_VERSION}.`}
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Next steps">
            <table className="wb-table">
              <caption className="sr-only">
                Next steps after completing the maturity self-assessment.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Next step</th>
                  <th scope="col">Route</th>
                  <th scope="col">What it covers</th>
                </tr>
              </thead>
              <tbody>
                {NEXT_STEPS.map((item) => (
                  <tr key={item.route}>
                    <th scope="row">
                      <Link href={item.route} className="wb-link">
                        {item.title}
                      </Link>
                    </th>
                    <td className="mt-nowrap">{item.route}</td>
                    <td>{item.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-label="Assessment notes and markdown export">
          <div className="wb-closing">
            <p className="wb-note">
              Adapted from the six-axis maturity model pattern and mapped to the Designesy design system contract. All computation runs locally in your browser.
            </p>
            <AgentActions mdPath="/maturity.md" label="the maturity assessment" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
