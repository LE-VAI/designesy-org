// /specs: the Design Review Findings schema, documented from the schema itself
// (lib/review-findings-schema, the object /specs/review-findings.json serves),
// so the field tables here cannot drift from what the route publishes.

import type { Metadata } from 'next';
import Link from 'next/link';
import '../waveb.css';
import './specs.css';
import { Topbar } from '../lib/topbar';
import { Footer } from '../lib/footer';
import { pageMeta } from '../lib/site-meta';
import { AgentActions } from '../lib/agent-actions';
import { display } from '../lib/engine/types';
import { REVIEW_FINDINGS_SCHEMA as SCHEMA } from '../lib/review-findings-schema';

export const metadata: Metadata = pageMeta({
  title: 'Specs',
  description:
    'Designesy Specs: the canonical format for design verification findings. One JSON schema that any verification tool can populate. Agents consuming findings from multiple verifiers need a common schema.',
  path: '/specs',
  ogDescription:
    'The canonical review-findings schema. Designesy, Google design.md, Lighthouse, and jakubkrehel/skills all map into it.',
  twitterDescription:
    'Design verification findings schema · designesy.org/specs',
});

type Prop = { type?: string | string[]; description?: string; enum?: readonly string[]; const?: string };

const typeOf = (p: Prop) => (p.const ? `"${p.const}"` : Array.isArray(p.type) ? p.type.join(' | ') : p.type ?? 'any');
const descOf = (p: Prop) =>
  `${display(p.description ?? '')}${p.enum ? `${p.description ? ' ' : ''}One of: ${p.enum.join(', ')}.` : ''}`.trim() || 'No description';

const TOP = Object.entries(SCHEMA.properties as Record<string, Prop>);
const REQUIRED = new Set<string>(SCHEMA.required as string[]);
const FINDING = Object.entries((SCHEMA.$defs.finding as { properties: Record<string, Prop> }).properties);
const FINDING_REQUIRED = new Set<string>(((SCHEMA.$defs.finding as { required?: string[] }).required ?? []) as string[]);
const SCHEMA_VERSION = String((SCHEMA.properties as Record<string, Prop>).schemaVersion.const);

const FORMATS = [
  { format: 'designesy', type: 'application/json', desc: 'The native shape: score, grade, checks and categoryScores. The default.' },
  { format: 'canonical', type: 'application/json', desc: 'This schema in full, every field. The source of truth the others project from.' },
  { format: 'review', type: 'text/markdown', desc: 'A report in the better-interface style: scope, a findings table, the verdict.' },
  { format: 'google', type: 'application/json', desc: "The DESIGN.md format's lint shape: findings, summary and designSystem." },
];

const SEVERITY = [
  ['Designesy', 'PASS', 'pass'],
  ['Designesy', 'FAIL', 'error'],
  ['Designesy', 'WARN', 'warning'],
  ['Designesy', 'SKIP', 'skip'],
  ['Google design.md', 'error', 'error'],
  ['Google design.md', 'warning', 'warning'],
  ['Google design.md', 'info', 'info'],
  ['jakubkrehel', 'HIGH', 'high'],
  ['jakubkrehel', 'MEDIUM', 'medium'],
  ['jakubkrehel', 'LOW', 'low'],
  ['Lighthouse', 'score = 0, binary', 'fail'],
  ['Lighthouse', 'score = 1, binary', 'pass'],
  ['Lighthouse', 'informative', 'informative'],
  ['Lighthouse', 'notApplicable', 'notApplicable'],
];

const WHY = [
  { t: 'One shape to aggregate', d: 'Agents reading findings from several verifiers need one schema to combine, compare and act on them.' },
  { t: 'The union of the tools', d: 'Lighthouse, axe, Google design.md and Designesy each emit their own JSON; this schema holds all of it.' },
  { t: 'Nothing lost', d: 'The raw field keeps each tool’s native output, for a lossless round trip where the canonical shape drops detail.' },
  { t: 'Routed by source', d: 'The tool field lets a consumer route: Designesy for contract conformance, Lighthouse for performance, axe for accessibility.' },
  { t: 'One verdict for CI', d: 'The verdict field gives a gate one answer: pass, fail, block or needs-changes.' },
  { t: 'One severity vocabulary', d: 'Severity is normalised across tools, so an agent can triage everything with one scale.' },
];

const CURL = `curl -X POST https://www.designesy.org/api/score \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://www.designesy.org/","format":"canonical"}'`;

export default function SpecsPage() {
  return (
    <>
      <Topbar />
      <main id="main-content" data-pagefind-body className="wb-page sp-page">
        <section className="wb-hero">
          <div className="wb-label">{`designesy.org/specs · schema v${SCHEMA_VERSION} · ${TOP.length} top-level fields · ${FINDING.length} finding fields`}</div>
          <h1 className="wb-h1">Specs</h1>
          <p className="wb-lede">
            One JSON format for design-verification findings, which any tool can fill in. Designesy, Google design.md,
            Lighthouse and jakubkrehel/skills all map into it.
          </p>
          <div className="wb-actions">
            <a className="wb-btn wb-btn--primary" href="/specs/review-findings.json" data-cuelume-press>
              Download JSON Schema
            </a>
            <Link className="wb-btn wb-btn--secondary" href="/methodology" data-cuelume-press>
              Read the methodology
            </Link>
          </div>
        </section>

        <section className="wb-section" aria-label="Schema summary">
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-label">Schema version</p>
              <p className="wb-figure">{`v${SCHEMA_VERSION}`}</p>
              <p className="wb-note">Published at <a href="/specs/review-findings.json" className="wb-link">/specs/review-findings.json</a>.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Top-level fields</p>
              <p className="wb-figure">{TOP.length}</p>
              <p className="wb-note">{`${REQUIRED.size} required on every report envelope.`}</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Finding fields</p>
              <p className="wb-figure">{FINDING.length}</p>
              <p className="wb-note">{`${FINDING_REQUIRED.size} required per finding entry.`}</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Emission formats</p>
              <p className="wb-figure">{FORMATS.length}</p>
              <p className="wb-note">Served by POST /api/score via the format field.</p>
            </div>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="sp-why-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="sp-why-h">
              Why one format
            </h2>
            <p className="wb-note">Six requirements for multi-verifier aggregation.</p>
          </div>
          <dl className="wb-grid-2">
            {WHY.map((w, idx) => (
              <div key={w.t} className={`wb-cell${idx % 2 === 1 ? ' wb-wall' : ''}`}>
                <dt className="wb-h3">{w.t}</dt>
                <dd className="wb-prose">{w.d}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="wb-section" aria-labelledby="sp-formats-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="sp-formats-h">
              Emission formats
            </h2>
            <p className="wb-note">POST /api/score with a format field.</p>
          </div>
          <p className="wb-prose">
            The canonical JSON is the source of truth; the other formats are projections of it that drop some detail.
          </p>
          <div className="wb-table-wrap" data-scroll-region="Emission formats">
            <table className="wb-table">
              <caption className="sr-only">The four emission formats of /api/score.</caption>
              <thead>
                <tr>
                  <th scope="col">Format</th>
                  <th scope="col">Content type</th>
                  <th scope="col">What it is</th>
                </tr>
              </thead>
              <tbody>
                {FORMATS.map((f) => (
                  <tr key={f.format}>
                    <th scope="row" className="sp-nowrap"><code>{f.format}</code></th>
                    <td className="sp-token">{f.type}</td>
                    <td>{f.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="sp-top-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="sp-top-h">
              Top-level fields
            </h2>
            <p className="wb-note">{`${TOP.length} fields · ${REQUIRED.size} required · read from the schema itself.`}</p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Top-level fields">
            <table className="wb-table">
              <caption className="sr-only">Top-level fields of the Design Review Findings schema.</caption>
              <thead>
                <tr>
                  <th scope="col">Field</th>
                  <th scope="col">Type</th>
                  <th scope="col">Required</th>
                  <th scope="col">What it holds</th>
                </tr>
              </thead>
              <tbody>
                {TOP.map(([k, p]) => (
                  <tr key={k}>
                    <th scope="row" className="sp-nowrap"><code>{k}</code></th>
                    <td className="sp-token">{typeOf(p)}</td>
                    <td className="sp-req">{REQUIRED.has(k) ? 'Required' : ''}</td>
                    <td>{descOf(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="sp-finding-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="sp-finding-h">
              The finding object
            </h2>
            <p className="wb-note">
              {`${FINDING.length} fields${FINDING_REQUIRED.size ? ` · ${FINDING_REQUIRED.size} required` : ''} · each tool fills the ones it has.`}
            </p>
          </div>
          <p className="wb-prose">Each entry in <code>findings</code> is one of these. A field a tool does not produce is left out, never set to null.</p>
          <div className="wb-table-wrap" data-scroll-region="Finding object fields">
            <table className="wb-table">
              <caption className="sr-only">Fields of a finding object.</caption>
              <thead>
                <tr>
                  <th scope="col">Field</th>
                  <th scope="col">Type</th>
                  <th scope="col">Required</th>
                  <th scope="col">What it holds</th>
                </tr>
              </thead>
              <tbody>
                {FINDING.map(([k, p]) => (
                  <tr key={k}>
                    <th scope="row" className="sp-nowrap"><code>{k}</code></th>
                    <td className="sp-token">{typeOf(p)}</td>
                    <td className="sp-req">{FINDING_REQUIRED.has(k) ? 'Required' : ''}</td>
                    <td>{descOf(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="sp-sev-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="sp-sev-h">
              Severity, normalised
            </h2>
            <p className="wb-note">The native token is kept in <code>severityRaw</code>.</p>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Normalised severity">
            <table className="wb-table">
              <caption className="sr-only">Each tool&apos;s native severity and its canonical form.</caption>
              <thead>
                <tr>
                  <th scope="col">Tool</th>
                  <th scope="col">Native</th>
                  <th scope="col">Canonical</th>
                </tr>
              </thead>
              <tbody>
                {SEVERITY.map(([t, n, c]) => (
                  <tr key={`${t}-${n}`}>
                    <th scope="row" className="sp-nowrap">{t}</th>
                    <td className="sp-token">{n}</td>
                    <td className="sp-token">{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="wb-section" aria-labelledby="sp-use-h">
          <div className="wb-sec-head">
            <h2 className="wb-h2" id="sp-use-h">
              Usage
            </h2>
            <p className="wb-note">POST /api/score · url and optional format.</p>
          </div>
          <p className="wb-prose">Send <code>url</code> and, optionally, <code>format</code>. The default is <code>designesy</code>; use <code>canonical</code> for the full schema, <code>review</code> for markdown, <code>google</code> for the design.md shape.</p>
          <pre className="wb-pre">
            <code data-scroll-region="Canonical score curl request">{CURL}</code>
          </pre>
        </section>

        <section className="wb-section" aria-labelledby="sp-next-h">
          <h2 className="wb-h2" id="sp-next-h">
            Next steps
          </h2>
          <div className="wb-grid-4">
            <div className="wb-cell">
              <p className="wb-mono">/score</p>
              <h3 className="wb-h3">
                <Link href="/score" className="wb-link">
                  Check a site
                </Link>
              </h3>
              <p className="wb-note">
                Run the engine on a URL against your own contract and read its findings in any of the four formats.
              </p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-mono">/methodology</p>
              <h3 className="wb-h3">
                <Link href="/methodology" className="wb-link">
                  The methodology
                </Link>
              </h3>
              <p className="wb-note">How each finding is decided, and how the score is made from them.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-mono">/benchmarks</p>
              <h3 className="wb-h3">
                <Link href="/benchmarks" className="wb-link">
                  Benchmarks
                </Link>
              </h3>
              <p className="wb-note">Designesy beside hallmark and slop-eval, and the wider field.</p>
            </div>
            <div className="wb-cell wb-wall">
              <p className="wb-label">Export this page</p>
              <AgentActions mdPath="/specs.md" label="the specs page" />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
