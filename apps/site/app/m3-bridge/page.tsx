// /m3-bridge: Material 3 token to W3C DTCG format converter.
//
// M3's DSP (Design System Package) export was archived October 2024 and does
// not emit W3C DTCG format. This tool bridges the gap: paste M3 token CSS or
// JSON, get W3C DTCG 2025.10 format output.

import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './m3-bridge.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { M3BridgeTool } from './m3-bridge-form';
import { AgentActions } from '../lib/agent-actions';

// ISR — static content that revalidates hourly
export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: 'M3 → DTCG Bridge',
  description:
    'Convert Material 3 design tokens to W3C DTCG 2025.10 format. M3\'s DSP export was archived October 2024 and doesn\'t emit DTCG. This bridge converts M3 token CSS or JSON to the DTCG 2025.10 format, the first stable report of the W3C Design Tokens Community Group, then validates the output.',
  path: '/m3-bridge',
  ogTitle: 'M3 → DTCG Bridge · Designesy',
  ogDescription:
    'M3\'s DSP export is archived. Convert Material 3 tokens to W3C DTCG format: the neutral bridge between Google\'s non-interoperating design-data initiatives.',
  twitterDescription: 'M3 → DTCG bridge · designesy.org/m3-bridge',
});

const STEPS = [
  {
    title: 'Read the tokens',
    text: (
      <>
        <code>--md-*</code> custom properties from CSS, or <code>md.*</code> keys from a JSON file.
      </>
    ),
  },
  {
    title: 'Map the paths',
    text: (
      <>
        Each name becomes a DTCG path: <code>--md-sys-color-primary</code> becomes <code>color.primary</code>.
      </>
    ),
  },
  {
    title: 'Type the values',
    text: 'Colors, dimensions, durations, easing curves, numbers and font families, each with its $type.',
  },
  {
    title: 'Validate',
    text: 'Five checks against the DTCG format, before you download the file.',
  },
];

const MAPPINGS = [
  { token: '--md-sys-color-*', desc: 'Color tokens, written as colorSpace and components.' },
  { token: '--md-sys-shape-*', desc: 'Corner radii, as dimension tokens.' },
  { token: '--md-sys-motion-*', desc: 'Durations and easing curves.' },
  { token: '--md-sys-typescale-*', desc: 'Type sizes, weights and line heights, each typed from its own value.' },
];

const NEXT_ITEMS = [
  {
    route: '/contracts/tokens',
    title: 'Check the file against the token contract',
    desc: 'The rules a token file has to meet here, with the reasons behind each.',
  },
  {
    route: '/guardrails',
    title: 'Emit a full build contract from a live site',
    desc: 'Guardrails writes DTCG tokens, lint rules, AGENTS.md and a DESIGN.md from any URL.',
  },
  {
    route: '/score',
    title: 'Score the site that uses these tokens',
    desc: 'The contract score, drift and AI readiness on one URL, with one combined score.',
  },
  {
    route: '/docs/mcp',
    title: 'Validate tokens over MCP',
    desc: 'Call designesy_tokens_score from an agent to verify DTCG 2025.10 files directly.',
  },
];

export default function M3BridgePage() {
  return (
    <>
      <Topbar />
      <main
        id="main-content"
        data-pagefind-body
        data-pagefind-meta="priority:high"
        className="wb-page m3b-page"
      >
        <section className="wb-hero">
          <div className="wb-label">/m3-bridge · 5 checks · DTCG 2025.10 · converted in your browser</div>
          <h1 className="wb-h1">M3 to DTCG bridge</h1>
          <p className="wb-lede">
            Paste Material 3 tokens, as CSS or JSON, and get W3C DTCG 2025.10 back: typed, structured and checked.
          </p>
          <p className="wb-note">
            Material 3 archived its Design System Package export in October 2024 without W3C DTCG output. Conversion and validation run locally in your browser.
          </p>
          <div className="wb-actions">
            <a href="#m3-converter" className="wb-btn wb-btn--primary">
              Convert tokens
            </a>
            <Link href="/contracts/tokens" className="wb-btn wb-btn--secondary">
              Token contract
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="M3 bridge overview">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Validation checks</p>
              <p className="wb-figure">5</p>
              <p className="wb-note">Schema pointer, token presence, $type, $value, and structured colors.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Output format</p>
              <p className="wb-figure">DTCG 2025.10</p>
              <p className="wb-note">First stable report of the W3C Design Tokens Community Group.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Accepted inputs</p>
              <p className="wb-figure">CSS or JSON</p>
              <p className="wb-note">Reads --md-* custom properties or md.* JSON keys.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Runtime</p>
              <p className="wb-figure">In browser</p>
              <p className="wb-note">Zero network requests. Token files never leave your machine.</p>
            </div>
          </div>
        </section>

        <section id="m3-converter" className="wb-section m3b-anchor" aria-labelledby="m3-converter-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="m3-converter-h">
              Convert Material 3 tokens
            </h2>
            <p className="wb-note">
              Paste a CSS block or JSON file, or load the Material 3 baseline sample to inspect the structured output.
            </p>
          </div>
          <M3BridgeTool />
        </section>

        <section className="wb-section" aria-labelledby="m3-method-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="m3-method-h">
              Method
            </h2>
            <p className="wb-note">
              Four local conversion stages from Material 3 naming conventions to W3C DTCG 2025.10.
            </p>
          </div>
          <ol className="wb-grid-4 m3b-steps">
            {STEPS.map((step, idx) => (
              <li key={step.title} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-label m3b-step-num">{String(idx + 1).padStart(2, '0')}</p>
                <h3 className="wb-h3">{step.title}</h3>
                <p className="wb-note">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="wb-grid-2 m3b-readout">
            <div className="wb-cell">
              <p className="wb-label">Validation rule</p>
              <ul className="m3b-formula-list">
                <li className="wb-prose">
                  <strong>valid</strong> = all five checks pass
                </li>
                <li className="wb-note">
                  Colors are written as colorSpace and components, never as bare hex.
                </li>
              </ul>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">What it maps</p>
              <dl className="m3b-ref-list">
                {MAPPINGS.map((m) => (
                  <div key={m.token} className="m3b-ref-item">
                    <dt>
                      <code>{m.token}</code>
                    </dt>
                    <dd className="wb-note">{m.desc}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="m3-why-h">
          <div className="wb-grid-2">
            <div className="wb-cell">
              <h2 className="wb-h2" id="m3-why-h">
                Why it exists
              </h2>
              <p className="wb-prose">
                Material 3&apos;s own token export, the Design System Package, was{' '}
                <a
                  href="https://github.com/material-foundation/material-tokens"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wb-link"
                >
                  archived on 17&nbsp;October&nbsp;2024
                </a>
                , and it never wrote the W3C DTCG format. No replacement has been announced.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Bridging two Google projects</p>
              <p className="wb-prose">
                Google&apos;s DESIGN.md project does export DTCG, through{' '}
                <code className="m3b-cmd">npx @google/design.md export --format dtcg</code>, and the two projects do not share a token format. This bridge carries M3 tokens across, then checks the result against the standard.
              </p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="m3-next-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="m3-next-h">
              Next steps
            </h2>
            <p className="wb-note">
              Validate your converted tokens or generate a full contract bundle from a live URL.
            </p>
          </div>
          <div className="wb-grid-4">
            {NEXT_ITEMS.map((item, idx) => (
              <div key={item.route} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-mono m3b-path">{item.route}</p>
                <h3 className="wb-h3">
                  <Link href={item.route} className="wb-link">
                    {item.title}
                  </Link>
                </h3>
                <p className="wb-note">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-section" aria-label="Page summary and markdown exports">
          <div className="wb-closing">
            <p className="wb-note">
              Convert Material 3 tokens to W3C DTCG 2025.10 in the browser, validate every entry against five structural checks, and download tokens.json ready for version control.
            </p>
            <AgentActions mdPath="/m3-bridge.md" label="the M3 bridge page" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
