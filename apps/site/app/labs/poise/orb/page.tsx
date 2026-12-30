import type { Metadata } from 'next';
import Link from 'next/link';
import '../../../waveb.css';
import './orb.css';
import { Topbar } from '../../../lib/topbar';
import { Footer } from '../../../lib/footer';
import { OrbLab } from './orb-lab';
import { ORB_PARAMS, ORB_PARAM_COUNT, ORB_PARAM_COUNT_CAP } from './orb-params';
import { CONTRACT_VERSION } from '../../../lib/design-system-contract';
import { pageMeta } from '../../../lib/site-meta';

export const metadata: Metadata = pageMeta({
  title: 'Orb',
  description: `A WebGL2 orb in Designesy blue, a third-party experiment by Martin Štrba. Tweak the ${ORB_PARAM_COUNT} parameters that matter and copy an embed for your own page. No build, no dependency, no account.`,
  path: '/labs/poise/orb',
  ogTitle: 'Orb · a third-party experiment',
  ogDescription:
    'A WebGL2 orb by Martin Štrba, painted in Designesy blue: colors, flow, light. Edit any parameter and copy the embed.',
  twitterDescription:
    'Orb: a third-party WebGL2 shader experiment at designesy.org/labs/poise/orb',
});

const EMBED_STRUCTURE = `<div class="orb" style="width:480px; max-width:80vmin; aspect-ratio:1;"></div>
<script>
  // Standalone createOrb() factory + orbConfig JSON
  // Zero external imports; respects reduced motion
</script>`;

export default function OrbLabPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page orb-page">
        <section className="wb-hero">
          <h1 className="wb-h1">Orb</h1>
          <p className="wb-lede">
            A quiet surface that knows how to look alive. A third-party WebGL2
            shader experiment by Martin Štrba, painted in Designesy blue.
          </p>
          <p className="wb-note">{`Hosted alongside Poise as a guest experiment, so the portable rules and the field check of Lab One do not cover it. Drag across the orb or edit any of the ${ORB_PARAM_COUNT} parameters and copy a self-contained embed for your own page. No build, no dependency, no account.`}</p>
          <p className="wb-note">{`Third-party experiment · WebGL2 shader · ${ORB_PARAM_COUNT} parameters · contract ${CONTRACT_VERSION} palette`}</p>
        </section>

        <section className="wb-section" aria-labelledby="orb-live-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="orb-live-h">
              Live shader
            </h2>
            <p className="wb-note">
              OkLab palette ramp, two-pass domain-warp noise, and premultiplied
              alpha rendered in WebGL2 with outer glow pinned at zero.
            </p>
          </div>
          <OrbLab />
        </section>

        <section className="wb-section" aria-labelledby="orb-profile-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="orb-profile-h">
              Experiment profile
            </h2>
            <p className="wb-note">
              Provenance, token mapping, motion behavior, and boundary with Lab
              One.
            </p>
          </div>
          <div className="wb-grid-4">
            <div className="wb-cell">
              <h3 className="wb-h3">Origin</h3>
              <p className="wb-note">
                Adapted from Martin Štrba&rsquo;s Orb Editor (postgeneric.com)
                with the original WebGL2 fragment math, Murmur-style integer
                hash grain, and 8-second loop intact.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <h3 className="wb-h3">Palette</h3>
              <p className="wb-note">
                Four contract tokens feed the OkLab ramp: Azure signal
                (#0A94FF), signal hover (#36A7FF), light field step (#7CC4FF),
                and primary ink (#f5f5f7).
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <h3 className="wb-h3">Motion respect</h3>
              <p className="wb-note">
                Halts on a static frame under prefers-reduced-motion, when
                scrolled off-screen, or under the site Pause control, and
                redraws on demand when adjusted.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <h3 className="wb-h3">Poise boundary</h3>
              <p className="wb-note">
                Published here as an attributed third-party experiment. It sits
                outside the portable interaction contract and field check of Lab
                One.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="orb-params-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="orb-params-h">
              Surfaced parameters
            </h2>
            <p className="wb-note">{`${ORB_PARAM_COUNT_CAP} shader uniforms are open to adjustment; secondary uniforms such as glow, wobble, and iridescence stay fixed at calm values.`}</p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Orb shader parameters">
            <table className="wb-table orb-table">
              <thead>
                <tr>
                  <th scope="col">Parameter</th>
                  <th scope="col">Uniform</th>
                  <th scope="col" className="is-num">
                    Preset
                  </th>
                  <th scope="col">Effect</th>
                </tr>
              </thead>
              <tbody>
                {ORB_PARAMS.map((p) => (
                  <tr key={p.key}>
                    <th scope="row">{p.label}</th>
                    <td className="wb-mono">{p.uniform}</td>
                    <td className="is-num">{p.preset.toFixed(2)}</td>
                    <td>{p.hint}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="orb-credit-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="orb-credit-h">
              Embed and attribution
            </h2>
            <p className="wb-note">
              The Copy embed action exports one standalone HTML snippet
              containing the WebGL2 factory, attribution comment, and your
              current parameter values.
            </p>
          </div>
          <div className="wb-grid-2">
            <div className="wb-cell">
              <p className="wb-prose">
                Orb Editor by{' '}
                <a
                  href="https://x.com/m_strba"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wb-link orb-attr-link"
                >
                  Martin Štrba
                </a>
                {' · '}
                <a
                  href="https://postgeneric.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wb-link orb-attr-link"
                >
                  postgeneric
                </a>
                {' · '}
                <a
                  href="https://orb-pg.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wb-link orb-attr-link"
                >
                  original editor
                </a>
                . Painted in Designesy blue for the Poise lab.
              </p>
              <p className="wb-note">
                Explore{' '}
                <Link href="/labs/poise" className="wb-link">
                  Lab One · Poise
                </Link>
                {' or return to '}
                <Link href="/labs" className="wb-link">
                  Designesy Labs
                </Link>
                .
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <pre className="wb-pre">
                <code data-scroll-region="Orb embed markup">{EMBED_STRUCTURE}</code>
              </pre>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
