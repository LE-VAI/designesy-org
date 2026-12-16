import type { Metadata } from 'next';
import Link from 'next/link';
import './orb.css';
import { Topbar } from '../../../lib/topbar';
import { Footer } from '../../../lib/footer';
import { OrbLab } from './orb-lab';
import { ORB_PARAM_COUNT } from './orb-params';
import { pageMeta } from '../../../lib/site-meta';

export const metadata: Metadata = pageMeta({
  title: 'Orb',
  description:
    `A WebGL2 orb in Designesy blue, a third-party experiment by Martin Štrba. Tweak the ${ORB_PARAM_COUNT} parameters that matter and copy an embed for your own page. No build, no dependency, no account.`,
  path: '/labs/poise/orb',
  ogTitle: 'Orb · a third-party experiment',
  ogDescription:
    'A WebGL2 orb by Martin Štrba, painted in Designesy blue: colors, flow, light. Edit any parameter and copy the embed.',
  twitterDescription:
    'Orb: a third-party WebGL2 shader experiment at designesy.org/labs/poise/orb',
});

export default function OrbLabPage() {
  return (
    <>
      <Topbar />
      <main id="main-content" data-pagefind-body className="surface-page orb-lab-page">
        <section className="orb-hero">
          <p className="surface-eyebrow">
            <Link href="/labs" className="lab-crumb">
              Labs
            </Link>
            <span aria-hidden="true"> · </span>
            <Link href="/labs/poise" className="lab-crumb">
              Poise
            </Link>
            <span aria-hidden="true"> · </span>
            Third-party experiment
          </p>
          <h1 className="orb-hero-title">A quiet surface that knows how to look alive.</h1>
          <p className="orb-hero-lede">
            Orb is a WebGL2 shader by Martin Štrba, painted in Designesy blue: colors, flow, light. It is a
            third-party experiment, so the rules and the field check of Poise do not cover it. Edit any of the{' '}
            {ORB_PARAM_COUNT} parameters and copy an embed for your own page. No build, no dependency, no account.
          </p>
        </section>

        <section className="orb-stage-wrap" aria-label="Live orb preview">
          <OrbLab />
        </section>

        <footer className="orb-attr" aria-label="Attribution">
          <p>
            Orb Editor by{' '}
            <a
              href="https://x.com/m_strba"
              target="_blank"
              rel="noopener noreferrer"
              className="orb-attr-link"
            >
              Martin Štrba
            </a>
            {' · '}
            <a
              href="https://postgeneric.com"
              target="_blank"
              rel="noopener noreferrer"
              className="orb-attr-link"
            >
              postgeneric
            </a>
            {' · '}
            <a
              href="https://orb-pg.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="orb-attr-link"
            >
              original editor
            </a>
            . Painted in Designesy blue for the Poise lab.
          </p>
        </footer>
      </main>
      <Footer />
    </>
  );
}