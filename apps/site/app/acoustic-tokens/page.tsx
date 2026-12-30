import type { Metadata } from 'next';
import { RouteLink } from '../lib/route-link';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { acousticTokens } from '../lib/acoustic-tokens';
import { CONTRACT_VERSION } from '../lib/design-system-contract';
import { AgentActions } from '../lib/agent-actions';
import { TokenFormatCard } from './token-format';
import '../waveb.css';
import './acoustic-tokens.css';

/* Provenance. Each row's licence and version (or count) and its route stand
   in the side pane behind the 7-line, in mono; the face keeps the title and
   one line. They sat in the face as grey meta beside an empty pane. */
const PROVENANCE: {
  href: string;
  title: string;
  meta: string;
  datum: string;
  route: string;
  external?: boolean;
}[] = [
  {
    href: acousticTokens.provenance.npm,
    title: 'Cuelume',
    meta: 'Interaction audio engine by Daniel Belyi, on npm',
    datum: 'MIT · v0.2.2',
    route: 'npmjs.com/package/cuelume',
    external: true,
  },
  {
    href: acousticTokens.provenance.repo,
    title: 'GitHub repository',
    meta: 'Cuelume source',
    datum: 'MIT · Daniel Belyi',
    route: acousticTokens.provenance.repo.replace(/^https:\/\//, ''),
    external: true,
  },
  {
    href: '/contracts/design-system',
    title: 'Design system contract',
    meta: 'Visual token system',
    datum: CONTRACT_VERSION,
    route: '/contracts/design-system',
  },
  {
    href: '/acoustic-tokens.json',
    title: 'Machine export',
    meta: 'This token set as JSON',
    datum: `v${acousticTokens.version} · ${acousticTokens.tokens.length} tokens`,
    route: '/acoustic-tokens.json',
  },
];

export const metadata: Metadata = pageMeta({
  title: 'Acoustic tokens',
  description:
    'Designesy acoustic token system: the sound parallel to the visual token system. Net-new relative to the W3C Design Tokens Format Module. Engine: Cuelume v0.2.2.',
  path: '/acoustic-tokens',
  ogTitle: 'Acoustic tokens · Designesy',
  ogDescription:
    'Nineteen acoustic cues, nineteen interaction roles, one documented system. No sound without a token name and rationale.',
  twitterDescription: 'Acoustic token system · designesy.org/acoustic-tokens',
});

// The five accessibility requirements, each stated by the token document.
const A11Y = [
  { title: 'Reduced motion → sound off', body: acousticTokens.accessibility.reduced_motion_sound_off },
  { title: 'No focus sounds', body: acousticTokens.accessibility.no_focus_sounds },
  { title: 'Toggle is keyboard-accessible', body: acousticTokens.accessibility.toggle_keyboard_accessible },
  { title: 'Silent fallback', body: acousticTokens.accessibility.silent_fallback },
  { title: 'Volume is not adjustable', body: acousticTokens.accessibility.volume_not_adjustable },
];

const pad = (n: number) => String(n).padStart(2, '0');

export default function AcousticTokensPage() {
  return (
    <>
      <Topbar scrolled />

      <main id="main-content" data-pagefind-body className="wb-page at-page">
        <section className="wb-hero">
          <h1 className="wb-h1">Acoustic tokens</h1>
          <p className="wb-lede">
            The sound parallel to the visual token system.
          </p>
          <p className="wb-note">
            No sound appears on a Designesy surface without a token name and a
            rationale here. The W3C Design Tokens Format Module 2025.10 does not
            define acoustic token types; this system is net-new relative
            to the canonical standard.
          </p>
          <dl className="wb-grid-4 at-facts">
            <div className="wb-cell">
              <dt className="wb-label">Kind</dt>
              <dd className="wb-note">Standards contribution</dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt className="wb-label">Version</dt>
              <dd className="wb-note">{acousticTokens.version}</dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt className="wb-label">Engine</dt>
              <dd className="wb-note">{acousticTokens.engine}</dd>
            </div>
            <div className="wb-cell wb-wall">
              <dt className="wb-label">Machine export</dt>
              <dd className="wb-note">/acoustic-tokens.json</dd>
            </div>
          </dl>
        </section>

        <section className="wb-section" id="standards-context" aria-labelledby="at-standards-h">
          <h2 className="wb-h2" id="at-standards-h">Standards context</h2>
          <TokenFormatCard />
        </section>

        <section className="wb-section" id="token-reference" aria-labelledby="at-reference-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="at-reference-h">Token reference</h2>
            <p className="wb-note">
              Nineteen cues, nineteen interaction roles. Every sound on a Designesy surface
              traces to a token here.
            </p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Acoustic token reference table">
            <table className="wb-table at-table at-table--wide">
              <caption className="sr-only">
                {`The ${acousticTokens.tokens.length} acoustic tokens: cue, character, role and where each is used`}
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="at-num">No.</th>
                  <th scope="col">Token</th>
                  <th scope="col">Cue</th>
                  <th scope="col">Character</th>
                  <th scope="col">Role</th>
                  <th scope="col">Where</th>
                </tr>
              </thead>
              <tbody>
                {acousticTokens.tokens.map((token, i) => (
                  <tr key={token.token}>
                    <td className="at-num" data-tabular>{pad(i + 1)}</td>
                    <th scope="row"><code className="at-code">{token.token}</code></th>
                    <td>{token.cuelume_cue}</td>
                    <td>{token.character}</td>
                    <td>{token.interaction_role}</td>
                    <td>{token.where_used}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="mapping-rules" aria-labelledby="at-mapping-h">
          <h2 className="wb-h2" id="at-mapping-h">Mapping rules</h2>
          <div className="wb-table-wrap" data-scroll-region="Acoustic mapping rules table">
            <table className="wb-table at-table">
              <caption className="sr-only">
                {`The ${acousticTokens.mapping_rules.length} acoustic mapping rules`}
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="at-num">Rule</th>
                  <th scope="col">What it maps</th>
                </tr>
              </thead>
              <tbody>
                {acousticTokens.mapping_rules.map((rule, i) => (
                  <tr key={i}>
                    <td className="at-num" data-tabular>{pad(i + 1)}</td>
                    <td>{rule}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="accessibility" aria-labelledby="at-a11y-h">
          <h2 className="wb-h2" id="at-a11y-h">Accessibility</h2>
          <div className="wb-table-wrap" data-scroll-region="Acoustic accessibility table">
            <table className="wb-table at-table">
              <caption className="sr-only">The five acoustic accessibility requirements</caption>
              <thead>
                <tr>
                  <th scope="col">Requirement</th>
                  <th scope="col">What it means</th>
                </tr>
              </thead>
              <tbody>
                {A11Y.map((r) => (
                  <tr key={r.title}>
                    <th scope="row">{r.title}</th>
                    <td>{r.body}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" id="provenance" aria-labelledby="at-provenance-h">
          <h2 className="wb-h2" id="at-provenance-h">Provenance</h2>
          <div className="wb-table-wrap" data-scroll-region="Provenance table">
            <table className="wb-table at-table at-table--wide">
              <caption className="sr-only">Where the acoustic tokens come from: engine, source, contract and machine export</caption>
              <thead>
                <tr>
                  <th scope="col" className="at-num">No.</th>
                  <th scope="col">Source</th>
                  <th scope="col">What it is</th>
                  <th scope="col">Licence or version</th>
                  <th scope="col">Route</th>
                </tr>
              </thead>
              <tbody>
                {PROVENANCE.map((row, i) => (
                  <tr key={row.href}>
                    <td className="at-num" data-tabular>{pad(i + 1)}</td>
                    <th scope="row">
                      {row.external ? (
                        <a
                          href={row.href}
                          className="wb-link"
                          data-cuelume-hover="tick"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {row.title}
                        </a>
                      ) : (
                        <RouteLink href={row.href} className="wb-link" data-cuelume-hover="tick">
                          {row.title}
                        </RouteLink>
                      )}
                    </th>
                    <td>{row.meta}</td>
                    <td>{row.datum}</td>
                    <td><code className="at-code">{row.route}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-label="Token system status and markdown export">
          <div className="wb-closing">
            <p className="wb-note">
              Acoustic token system v{acousticTokens.version}. Engine: {acousticTokens.engine}.
              Net-new relative to W3C DTCG 2025.10; proposed as a future token type
              contribution via $type: sound with $extensions.designesy namespacing.
            </p>
            <AgentActions mdPath="/acoustic-tokens.md" label="the acoustic tokens page" />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
