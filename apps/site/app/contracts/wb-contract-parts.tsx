import Link from 'next/link';
import type { ReactNode } from 'react';
import { AgentActions } from '../lib/agent-actions';
import type { Criteria } from './contract-parts';

/**
 * Wave B parts for the sibling contract pages (/contracts/a11y, compare,
 * drift, guardrails, monitor, readiness, report, tokens), on waveb.css and
 * ./wb-contracts.css, the same system as /contracts/motion. Server
 * components only. Like ./contract-parts.tsx, every string they print comes
 * from the page's contract module (lib/*-contract.ts, served as
 * /contracts/*.json): these parts lay a value out, they never restate it.
 */

/** The scoring note leads with the live count, so the contract's own leading
    "10 checks." is dropped (every sibling page drops it the same way). */
export const scoringRest = (s: string) => s.replace(/^\d+ (?:synthesis )?checks[^.]*\.\s*/, '');

export const pad = (n: number) => String(n).padStart(2, '0');

export function ContractHero({
  title,
  purpose,
  kind,
  version,
  status,
  machineHref,
}: {
  title: string;
  purpose: string;
  kind: string;
  version: string;
  status: string;
  machineHref: string;
}) {
  return (
    <section className="wb-hero">
      <h1 className="wb-h1">{title}</h1>
      <p className="wb-lede">{purpose}</p>
      <p className="wb-note">
        {`${kind} · version ${version} · ${status} · `}
        <a className="wb-link" href={machineHref}>
          machine export
        </a>
      </p>
    </section>
  );
}

/** "Source: "the words"", the form the contracts cite a quotation in. */
const QUOTED = /^(.+?):\s*"(.+)"$/;

/**
 * A source-authority value: a quotation is set as the words with the source
 * that said them after it, a URL is a link, a command or package is code,
 * anything else is the contract's text as is.
 */
export function SourceValue({ text, mono = false }: { text: string; mono?: boolean }) {
  const quoted = QUOTED.exec(text);
  if (quoted) {
    return (
      <>
        <q>{quoted[2]}</q>
        {` (${quoted[1]})`}
      </>
    );
  }
  if (/^https?:\/\//.test(text)) {
    return (
      <a className="wb-link wbc-url" href={text}>
        {text}
      </a>
    );
  }
  return mono ? <code className="wbc-code">{text}</code> : <>{text}</>;
}

export type Fact = { term: string; value: ReactNode };

/** A titled list of facts: heading and note on rails 1-2, the terms and their
    values behind the shared wall on rails 3-4. */
export function FactsSection({ id, title, note, facts }: { id: string; title: string; note?: ReactNode; facts: Fact[] }) {
  return (
    <section className="wb-section" aria-labelledby={id}>
      <div className="wb-grid-2">
        <div className="wb-cell">
          <h2 className="wb-h2" id={id}>
            {title}
          </h2>
          {note ? <p className="wb-note">{note}</p> : null}
        </div>
        <dl className="wb-cell wb-wall wbc-facts">
          {facts.map((f) => (
            <div key={f.term} className="wbc-fact">
              <dt className="wb-label">{f.term}</dt>
              <dd className="wb-prose">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** A statistic read out of the contract's own sentence: the numeral over its
    caption, then the source. */
export function Figures({ figures, source }: { figures: { value: string; caption: string }[]; source?: string }) {
  return (
    <>
      <span className="wbc-figures">
        {figures.map((f) => (
          <span key={f.value + f.caption} className="wbc-figure">
            <span className="wb-figure">{f.value}</span>
            {' '}
            <span className="wb-note">{f.caption}</span>
          </span>
        ))}
      </span>
      {source ? <span className="wb-note wbc-source">{` Source: ${source}`}</span> : null}
    </>
  );
}

/** A section with a heading, an optional note, and the body below. */
export function WbSection({
  id,
  title,
  note,
  children,
  sectionId,
}: {
  id: string;
  title: string;
  note?: ReactNode;
  children: ReactNode;
  sectionId?: string;
}) {
  return (
    <section className="wb-section" id={sectionId} aria-labelledby={id}>
      <div className="wb-sec-head wbc-sec-head">
        <h2 className="wb-h2" id={id}>
          {title}
        </h2>
        {note ? <p className="wb-note">{note}</p> : <span aria-hidden="true" />}
      </div>
      {children}
    </section>
  );
}

/** An unboxed data table: the first column is the row's header. */
export function WbTable({
  label,
  caption,
  columns,
  rows,
}: {
  label: string;
  caption: string;
  columns: string[];
  rows: { key: string; cells: ReactNode[] }[];
}) {
  return (
    <div className="wb-table-wrap" data-scroll-region={`${label} table`}>
      <table className="wb-table wbc-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              {r.cells.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={i}>{cell}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** An identifier or file name, set in the data face. */
export const Ident = ({ children }: { children: ReactNode }) => <code className="wbc-code">{children}</code>;

/** Every outcome but PASS, each named, in the contract's order. An outcome
    the check cannot reach is written "n/a" in the contract and stays so. */
function otherOutcomes(c: Criteria): string {
  return [c.warn && `Warn: ${c.warn}`, c.fail && `Fail: ${c.fail}`, c.na && `N/A: ${c.na}`].filter(Boolean).join(' · ');
}

type Check = Criteria & { readonly id: string; readonly item: string };

/** The verification section: the live count and the scoring rule, one table
    row per check, and the validation tools when the contract names them. */
export function ChecksSection({
  id,
  checks,
  scoring,
  noun = 'checks',
  validation,
}: {
  id: string;
  checks: readonly Check[];
  scoring: string;
  noun?: string;
  validation?: { primary: string; method: string; browser_only: string };
}) {
  return (
    <WbSection id={id} title="Verification" note={`${checks.length} ${noun}. ${scoringRest(scoring)}`}>
      <WbTable
        label="Verification checks"
        caption={`The ${checks.length} verification ${noun}: what each reads, when it passes, and its other outcomes.`}
        columns={['Check', 'What it reads', 'Pass', 'Other outcomes']}
        rows={checks.map((c) => ({
          key: c.id,
          cells: [<Ident key="id">{c.id}</Ident>, c.item, c.pass, otherOutcomes(c)],
        }))}
      />
      {validation ? (
        <p className="wb-note">
          <strong>Validation.</strong>
          {` ${validation.primary}. Method: ${validation.method}. Browser-only checks: ${validation.browser_only}.`}
        </p>
      ) : null}
    </WbSection>
  );
}

export function OpenQuestions({ id, questions }: { id: string; questions: readonly string[] }) {
  return (
    <section className="wb-section" aria-labelledby={id}>
      <div className="wb-grid-2">
        <div className="wb-cell">
          <h2 className="wb-h2" id={id}>
            Open questions
          </h2>
        </div>
        <ul className="wb-cell wb-wall wb-prose wbc-list">
          {questions.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** "Run it": the instrument page and its API endpoint. */
export function RunIt({
  id,
  note,
  href,
  label,
  api,
}: {
  id: string;
  note: string;
  href: string;
  label: string;
  api: string;
}) {
  return (
    <WbSection id={id} title="Run it" note={note}>
      <div className="wb-actions">
        <Link href={href} className="wb-btn wb-btn--primary wbc-btn" data-cuelume-press="tick">
          {label}
        </Link>
        <a href={api} className="wb-btn wb-btn--secondary wbc-btn" data-cuelume-press="tick">
          API endpoint
        </a>
      </div>
    </WbSection>
  );
}

export function ContractClosing({ children, mdPath, label }: { children: ReactNode; mdPath: string; label: string }) {
  return (
    <section className="wb-section" aria-label="Machine export">
      <div className="wb-closing wbc-closing">
        <p className="wb-note">{children}</p>
        <AgentActions mdPath={mdPath} label={label} />
      </div>
    </section>
  );
}
