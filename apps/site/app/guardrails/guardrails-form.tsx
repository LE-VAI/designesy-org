'use client';

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { isCalm } from '../lib/engine/ignition';
import { checkUrl } from '../lib/engine/command-bar';
import { TARGET_EVENT } from '../lib/engine/engine-next';
import { normalizeUrl, stamp, useAutoRun, useEngineRun } from '../lib/engine/use-engine-run';
import { display, hostOf, toOutcomes, type Outcomes, type Phase, type RegistryView, type VerdictData } from '../lib/engine/types';
import { STATUS_LABEL, fmtScore, isNoContract, statusCountWords } from '../score/verdict';
import { ContractAttach, EMPTY_CONTRACT_DRAFT, attachedOf, contractPayload, type ContractDraft } from '../score/contract-attach';
import { guardrailsNoContractAnnouncement } from '../lib/guardrails-copy';
import { GuardrailsNoContractSide } from './guardrails-no-contract';

type Bundle = {
  tokens: object;
  lintConfig: object;
  agentRules: string;
  componentContract: object;
  antiPatterns: {
    inlineColors: { count: number; examples: string[]; rule: string };
    magicNumbers: { count: number; examples: string[]; rule: string };
    fabricatedTokens: { count: number; examples: string[]; rule: string };
  };
  designMd: string;
};

type GuardrailsResponse = {
  ok: boolean;
  url?: string;
  mode?: 'no-contract';
  scope?: 'contract' | 'no-contract';
  score?: number | null;
  grade?: string | null;
  nullReason?: { code: string; detail: string };
  designMd?: { url: string; found: boolean; usable: boolean; bytes?: number | null; detail?: string } | null;
  contract?: { name?: string | null; format?: string; source?: string; url?: string; digest?: string };
  unreachable?: boolean;
  unreachableDetail?: string;
  pass?: number;
  warn?: number;
  fail?: number;
  total?: number;
  tokensExtracted?: number;
  bundle?: Bundle | null;
  checks?: { id: string; item: string; status: string; detail: string }[];
  error?: string;
};

type Filter = 'all' | 'work' | 'passed';

const FILE_WHERE: Record<string, string> = {
  g01: 'Your design repo, as the one source of values.',
  g02: 'CI, so an off-token value fails the build.',
  g03: 'The repo root, where coding agents look first.',
  g04: 'Beside AGENTS.md: the tokens each prop may take.',
  g05: 'Beside AGENTS.md: the inline values and invented tokens to remove.',
  g06: 'The repo root, as the design brief any agent can read.',
};

/** Each check emits one file; this is the file's text as the viewer shows it. */
function fileText(bundle: Bundle | null | undefined, id: string): string {
  if (!bundle) return '';
  switch (id) {
    case 'g01': return JSON.stringify(bundle.tokens, null, 2);
    case 'g02': return JSON.stringify(bundle.lintConfig, null, 2);
    case 'g03': return bundle.agentRules || '';
    case 'g04': return JSON.stringify(bundle.componentContract, null, 2);
    case 'g05': return JSON.stringify(bundle.antiPatterns, null, 2);
    case 'g06': return bundle.designMd || '';
    default: return '';
  }
}

const bytesOf = (text: string) => new TextEncoder().encode(text).length;
const kb = (bytes: number) => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`);

function size(text: string): string {
  const lines = text ? text.split('\n').length : 0;
  return `${kb(bytesOf(text))} · ${lines} lines`;
}

function GuardrailsShare({ path, text }: { path: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const shareUrl = `${origin}${path}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard refused: external share links below remain usable */
    }
  };

  return (
    <div className="wb-actions">
      <button
        type="button"
        className="wb-btn wb-btn--secondary"
        onClick={copy}
        data-cuelume-press="tick"
      >
        <span aria-hidden="true">{copied ? 'Link copied' : 'Copy link'}</span>
        <span className="sr-only">Copy link to this guardrails result</span>
      </button>
      <a
        className="wb-btn wb-btn--ghost"
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        data-cuelume-press="tick"
      >
        Share on X
      </a>
      <a
        className="wb-btn wb-btn--ghost"
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        data-cuelume-press="tick"
      >
        Share on LinkedIn
      </a>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? 'Result link copied to clipboard.' : ''}
      </span>
    </div>
  );
}

function GuardrailsReadout({
  name,
  registry,
  phase,
  target,
  outcomes,
  fileMeta,
  hasBundle,
  selectedFile,
  onPick,
  written,
  totalBytes,
  verdict,
  verdictNode,
  doneAnnouncement,
  error,
  errorText,
  metaLine,
  sharePath,
  shareText,
  contractName,
}: {
  name: string;
  registry: RegistryView;
  phase: Phase;
  target: string;
  outcomes: Outcomes;
  fileMeta: Record<string, string>;
  hasBundle: boolean;
  selectedFile: string;
  onPick: (id: string, still: boolean) => void;
  written: number;
  totalBytes: number;
  verdict: VerdictData | null;
  verdictNode?: ReactNode;
  doneAnnouncement?: string;
  error: ReactNode;
  errorText: string;
  metaLine: string;
  sharePath: string;
  shareText: string;
  contractName?: string | null;
}) {
  const [filter, setFilter] = useState<Filter>('all');

  const counts = registry.checks.reduce(
    (acc, c) => {
      const outcome = outcomes[c.id];
      if (!outcome) return acc;
      acc.all += 1;
      if (outcome.status === 'FAIL' || outcome.status === 'WARN') acc.work += 1;
      else if (outcome.status === 'PASS') acc.passed += 1;
      return acc;
    },
    { all: 0, work: 0, passed: 0 },
  );

  const visibleChecks = registry.checks.filter((c) => {
    if (phase !== 'done' || filter === 'all') return true;
    const outcome = outcomes[c.id]?.status;
    if (filter === 'work') return outcome === 'FAIL' || outcome === 'WARN';
    return outcome === 'PASS';
  });

  const firstIssue =
    phase === 'done'
      ? registry.checks.find((c) => outcomes[c.id]?.status === 'FAIL') ??
        registry.checks.find((c) => outcomes[c.id]?.status === 'WARN')
      : undefined;

  const announce =
    phase === 'done' && verdict
      ? `${name}: grade ${verdict.grade}, ${fmtScore(verdict.score)} out of 100. ${verdict.pass} ${statusCountWords('PASS', verdict.pass)}, ${verdict.warn} ${statusCountWords('WARN', verdict.warn)}, ${verdict.fail} ${statusCountWords('FAIL', verdict.fail)}.`
      : phase === 'done' && doneAnnouncement
        ? `${name}: ${doneAnnouncement}`
        : phase === 'error'
          ? `${name} stopped without a result.${errorText ? ` ${errorText}` : ''}`
          : '';

  const outcomeLabel = (checkId: string) => {
    if (phase === 'running') return 'Checking';
    if (phase === 'done' && outcomes[checkId]) return STATUS_LABEL[outcomes[checkId].status] ?? outcomes[checkId].status;
    return 'Ready';
  };

  return (
    <div className="grd-bench">
      <div className="grd-readout wb-grid-2">
        <div className="wb-cell">
          {phase === 'running' ? (
            <>
              <p className="wb-label">Emitting</p>
              <h3 className="wb-h3">{`Generating ${registry.checks.length} files from ${target}`}</h3>
              <p className="wb-prose">
                Extracting custom properties from the page HTML and linked stylesheets, then building the contract bundle.
              </p>
            </>
          ) : phase === 'error' ? (
            <>
              <p className="wb-label">No result</p>
              <h3 className="wb-h3">Emission stopped</h3>
              <div className="wb-prose grd-error-text">{error}</div>
            </>
          ) : phase === 'done' && verdictNode ? (
            verdictNode
          ) : phase === 'done' && verdict ? (
            <>
              <p className="wb-label">Verdict</p>
              <div className="grd-grade-row">
                <span
                  className="grd-grade-letter"
                  style={{ color: `var(--grade-${verdict.grade.toLowerCase()}-ink)` }}
                >
                  {verdict.grade}
                </span>
                <p className="wb-figure">{`${fmtScore(verdict.score)} /100`}</p>
              </div>
              <ul className="grd-tally">
                <li>
                  <span className="grd-dot" data-outcome="PASS" aria-hidden="true" />
                  <span>
                    <strong>{verdict.pass}</strong>
                    {` ${statusCountWords('PASS', verdict.pass)}`}
                  </span>
                </li>
                <li>
                  <span className="grd-dot" data-outcome="WARN" aria-hidden="true" />
                  <span>
                    <strong>{verdict.warn}</strong>
                    {` ${statusCountWords('WARN', verdict.warn)}`}
                  </span>
                </li>
                <li>
                  <span className="grd-dot" data-outcome="FAIL" aria-hidden="true" />
                  <span>
                    <strong>{verdict.fail}</strong>
                    {` ${statusCountWords('FAIL', verdict.fail)}`}
                  </span>
                </li>
              </ul>
              {firstIssue ? (
                <p className="wb-prose">
                  <strong>{`Start here: ${firstIssue.id} ${firstIssue.label}.`}</strong>
                  {outcomes[firstIssue.id]?.detail ? ` ${display(outcomes[firstIssue.id].detail)}` : ''}
                </p>
              ) : (
                <p className="wb-prose">Every check passed.</p>
              )}
            </>
          ) : (
            <>
              <p className="wb-label">Verdict</p>
              <h3 className="wb-h3">Waiting for a URL</h3>
              <p className="wb-prose">
                Emit from a URL and each file fills in with its size. With a contract the six files earn a grade; without one the checks come back as findings.
              </p>
              <p className="wb-note">written 1 · not written 0 · over 6 files, in contract mode</p>
            </>
          )}
        </div>

        <div className="wb-cell wb-wall">
          <p className="wb-label">{phase === 'done' && target ? 'Bundle record' : 'Bundle summary'}</p>
          {phase === 'done' && target && <h3 className="wb-h3">{target}</h3>}
          <dl className="grd-figs">
            <div className="grd-fig">
              <dt className="wb-label">Files written</dt>
              <dd className="wb-figure">{`${written} of ${registry.checks.length}`}</dd>
            </div>
            <div className="grd-fig">
              <dt className="wb-label">Bundle size</dt>
              <dd className="wb-figure">{totalBytes ? kb(totalBytes) : '0 KB'}</dd>
            </div>
          </dl>
          {phase === 'done' && target ? (
            <>
              <p className="wb-note">{metaLine}</p>
              {contractName && <p className="wb-note">{`Contract: ${contractName}`}</p>}
              {sharePath && <GuardrailsShare path={sharePath} text={shareText} />}
            </>
          ) : (
            <p className="wb-note">
              In contract mode the grade counts files written over six. It says nothing about the design itself; the contract score does.
            </p>
          )}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {phase === 'done' && counts.all > 0 && (
        <div className="wb-toolbar">
          <div className="wb-filter-group" role="group" aria-label="Filter guardrails checks">
            <button
              type="button"
              className="wb-tab"
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
            >
              {`All (${counts.all})`}
            </button>
            <button
              type="button"
              className="wb-tab"
              aria-pressed={filter === 'work'}
              onClick={() => setFilter('work')}
            >
              {`Needs work (${counts.work})`}
            </button>
            <button
              type="button"
              className="wb-tab"
              aria-pressed={filter === 'passed'}
              onClick={() => setFilter('passed')}
            >
              {`Passed (${counts.passed})`}
            </button>
          </div>
          <p className="wb-label" role="status" aria-live="polite">
            {`Showing ${visibleChecks.length} of ${registry.checks.length} files.`}
          </p>
        </div>
      )}

      <div className="wb-table-wrap" data-scroll-region="Guardrails build contract files">
        <table className="wb-table">
          <caption className="sr-only">
            Six build-contract files emitted from compiled CSS.
          </caption>
          <thead>
            <tr>
              <th scope="col">File and check</th>
              <th scope="col">Where it goes</th>
              <th scope="col">Criterion and finding</th>
              <th scope="col">Outcome</th>
            </tr>
          </thead>
          <tbody>
            {visibleChecks.length === 0 ? (
              <tr>
                <td colSpan={4}>
                  {filter === 'work' ? 'Nothing here needs work.' : 'No files in this view.'}
                </td>
              </tr>
            ) : (
              visibleChecks.map((c) => {
                const outcome = phase === 'done' ? outcomes[c.id] : undefined;
                const state = phase === 'done' && outcome ? outcome.status : undefined;
                const meta = phase === 'done' && fileMeta[c.id] ? fileMeta[c.id] : c.label;
                return (
                  <tr key={c.id}>
                    <th scope="row">
                      <div className="grd-check-cell">
                        <span className="wb-mono">{c.id}</span>
                        <span>{c.file ?? c.label}</span>
                        <span className="wb-note">{meta}</span>
                      </div>
                    </th>
                    <td>{FILE_WHERE[c.id] ?? ''}</td>
                    <td>
                      <div className="grd-detail-stack">
                        <span>{outcome?.detail ? display(outcome.detail) : c.item}</span>
                        <span className="wb-note">{`Passes when: ${c.pass}`}</span>
                        {outcome && (
                          <span className="wb-mono">{`${registry.machine} · ${c.id}`}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="grd-outcome-stack">
                        <span className="grd-outcome" data-outcome={state}>
                          <span className="grd-dot" data-outcome={state} aria-hidden="true" />
                          <span>{outcomeLabel(c.id)}</span>
                        </span>
                        {phase === 'done' && hasBundle && (
                          <button
                            type="button"
                            className="wb-tab"
                            aria-pressed={selectedFile === c.id}
                            aria-controls="grd-viewer"
                            onClick={(ev) => onPick(c.id, ev.detail === 0)}
                          >
                            {selectedFile === c.id ? 'Selected' : 'Inspect'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function GuardrailsForm({ initialUrl, registry }: { initialUrl: string; registry: RegistryView }) {
  const inputId = useId();
  const helperId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const viewer = useRef<HTMLDivElement>(null);

  const [url, setUrl] = useState(initialUrl);
  const [draft, setDraft] = useState<ContractDraft>(EMPTY_CONTRACT_DRAFT);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const { phase, result, scanned, error, when, run } = useEngineRun<GuardrailsResponse>('/api/guardrails', 'guardrails emitter');
  const [file, setFile] = useState('g01');
  const [copied, setCopied] = useState(false);

  const start = (target: string) => {
    const u = normalizeUrl(target);
    if (!u) return;
    let body: Record<string, unknown> = { url: u };
    if (attachedOf(draft).kind !== 'none') {
      const payload = contractPayload(draft);
      if (!payload.ok) {
        setAttachError(payload.error);
        setAttachOpen(true);
        return;
      }
      body = { url: u, contract: payload.contract };
    }
    setAttachError(null);
    void run(u, body).then((data) => {
      // No contract, no grade: when the site publishes a usable /DESIGN.md,
      // fill it in as a linked contract so one click runs contract mode.
      if (data && isNoContract(data) && data.designMd?.usable) {
        setDraft((d) => (attachedOf(d).kind === 'none' ? { ...d, source: 'link', link: data.designMd!.url } : d));
      }
    });
  };
  useAutoRun(initialUrl, start);

  const onSubmit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (phase === 'running') return;
    if (!url.trim()) {
      setRefused('Add a URL first, like example.com.');
      inputRef.current?.focus();
      return;
    }
    const checked = checkUrl(url, 'page');
    if (checked && !checked.ok) {
      setRefused(checked.plain);
      inputRef.current?.focus();
      return;
    }
    setRefused(null);
    start(url);
  };

  const outcomes = toOutcomes(result?.checks);
  const host = scanned ? hostOf(scanned) : '';
  const byId = new Map(registry.checks.map((c) => [c.id, c]));
  const text = fileText(result?.bundle, file);
  const fileMeta: Record<string, string> = {};
  if (result?.bundle) for (const c of registry.checks) fileMeta[c.id] = size(fileText(result.bundle, c.id));

  const noContract = !!result && phase === 'done' && isNoContract(result);
  const modeLabel = noContract ? 'No grade' : 'Strict rules';
  const live = !refused ? checkUrl(url, 'page') : null;
  const busy = phase === 'running';

  const done = phase === 'done' && !!result;
  const written = done ? registry.checks.filter((c) => outcomes[c.id]?.status === 'PASS').length : 0;
  const bytes = done && result?.bundle ? registry.checks.reduce((n, c) => n + bytesOf(fileText(result.bundle, c.id)), 0) : 0;

  const pick = (id: string, still: boolean) => {
    setFile(id);
    setCopied(false);
    if (phase === 'done') {
      viewer.current?.scrollIntoView({ block: 'start', behavior: still || isCalm() ? 'auto' : 'smooth' });
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard refused */
    }
  };

  const download = () => {
    if (!result?.bundle) return;
    const blob = new Blob([JSON.stringify(result.bundle, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'designesy-guardrails-bundle.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="grd-bench">
      <form className="grd-form" onSubmit={onSubmit} noValidate aria-busy={busy}>
        <div className="grd-field">
          <label htmlFor={inputId} className="wb-label">
            URL to emit guardrails from
          </label>
          <div className="grd-input-row">
            <input
              ref={inputRef}
              id={inputId}
              className="wb-input grd-input"
              type="text"
              inputMode="url"
              enterKeyHint="go"
              autoComplete="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={url}
              onChange={(ev) => {
                if (refused) setRefused(null);
                setUrl(ev.target.value);
              }}
              placeholder="A public URL, like linear.app"
              readOnly={busy}
              aria-invalid={refused ? true : undefined}
              aria-describedby={helperId}
            />
            <button type="submit" className="wb-btn wb-btn--primary" aria-busy={busy} data-cuelume-press="sparkle">
              {busy ? 'Emitting' : 'Emit the contract'}
            </button>
          </div>
        </div>

        <ContractAttach
          draft={draft}
          onChange={(next) => {
            setAttachError(null);
            setDraft(next);
          }}
          open={attachOpen}
          onToggle={setAttachOpen}
          disabled={busy}
          error={attachError}
        />

        <p
          id={helperId}
          className={`wb-note${refused ? ' grd-error-text' : ''}`}
          role={refused ? 'alert' : undefined}
        >
          {refused
            ? refused
            : live
              ? live.plain
              : "Reads the site's CSS once and writes six files an AI coding agent can follow. Contract mode grades the run; without a contract the six checks come back as findings."}
        </p>
      </form>

      <GuardrailsReadout
        name="Guardrails"
        registry={registry}
        phase={phase}
        target={host}
        outcomes={outcomes}
        fileMeta={fileMeta}
        hasBundle={!!result?.bundle}
        selectedFile={file}
        onPick={pick}
        written={written}
        totalBytes={bytes}
        verdict={
          result && phase === 'done' && !noContract
            ? {
                score: result.score ?? 0,
                grade: result.grade ?? 'F',
                pass: result.pass ?? 0,
                warn: result.warn ?? 0,
                fail: result.fail ?? 0,
                total: result.total ?? registry.checks.length,
              }
            : null
        }
        verdictNode={noContract && result ? <GuardrailsNoContractSide url={scanned} result={result} /> : undefined}
        doneAnnouncement={noContract && result ? guardrailsNoContractAnnouncement(result) : undefined}
        error={
          <>
            <p>
              <strong>{host || 'This URL'}</strong> could not be read.
            </p>
            <p>{error}</p>
          </>
        }
        errorText={error}
        metaLine={[
          `${result?.total ?? registry.checks.length} files from ${host}`,
          modeLabel,
          typeof result?.tokensExtracted === 'number' ? `${result.tokensExtracted} tokens` : '',
          stamp(when),
        ].filter(Boolean).join(' · ')}
        sharePath={scanned ? `/guardrails?url=${encodeURIComponent(scanned)}` : ''}
        shareText={`Designesy guardrails: ${host}`}
        contractName={result?.contract?.name ?? null}
      />

      {phase === 'done' && result?.bundle && (
        <div
          id="grd-viewer"
          ref={viewer}
          className="grd-viewer"
          role="region"
          aria-label={`${byId.get(file)?.file ?? 'File'} contents`}
        >
          <div className="grd-viewer-head">
            <div>
              <h3 className="wb-h3">The bundle</h3>
              <p className="wb-note">
                {`Six files from ${host}${typeof result.tokensExtracted === 'number' ? ` · ${result.tokensExtracted} tokens` : ''}${when ? ` · ${stamp(when)}` : ''}`}
              </p>
            </div>
            <div className="wb-actions">
              <button type="button" className="wb-btn wb-btn--secondary" onClick={copy}>
                <span aria-hidden="true">{copied ? 'Copied' : 'Copy file'}</span>
                <span className="sr-only">{`Copy ${byId.get(file)?.file ?? 'file'} contents`}</span>
              </button>
              <button type="button" className="wb-btn wb-btn--secondary" onClick={download}>
                Download bundle
              </button>
              <span className="sr-only" role="status" aria-live="polite">
                {copied ? `${byId.get(file)?.file ?? 'File'} copied to clipboard.` : ''}
              </span>
            </div>
          </div>

          <div className="wb-toolbar">
            <div className="wb-filter-group" role="group" aria-label="Select emitted file">
              {registry.checks.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="wb-tab"
                  aria-pressed={file === c.id}
                  onClick={() => pick(c.id, false)}
                >
                  {c.file ?? c.id}
                </button>
              ))}
            </div>
            <p className="wb-mono" style={{ margin: 0 }}>
              {`${byId.get(file)?.file ?? file} · ${file} · ${fileMeta[file] ?? ''}`}
            </p>
          </div>

          <pre className="wb-pre">
            <code tabIndex={0} data-scroll-region="Emitted guardrail file">
              {text}
            </code>
          </pre>
        </div>
      )}
    </div>
  );
}

export function GuardrailsNextSteps({
  contractVersion,
  contractStatus,
}: {
  contractVersion: string;
  contractStatus: string;
}) {
  const [target, setTarget] = useState('');

  useEffect(() => {
    const on = (e: Event) => setTarget(String((e as CustomEvent).detail || ''));
    window.addEventListener(TARGET_EVENT, on);
    return () => window.removeEventListener(TARGET_EVENT, on);
  }, []);

  const withUrl = (route: string, param = 'url') => (target ? `${route}?${param}=${encodeURIComponent(target)}` : route);

  const items = [
    {
      href: withUrl('/drift'),
      route: '/drift',
      title: 'See what the contract guards against',
      desc: 'The drift radar scores the same tokens for invented names and loose scales.',
    },
    {
      href: withUrl('/monitor'),
      route: '/monitor',
      title: 'Watch it after you ship',
      desc: 'Monitor re-runs the drift checks and flags tokens added, removed or renamed since your first run.',
    },
    {
      href: withUrl('/compare', 'a'),
      route: '/compare',
      title: 'Diff it against another system',
      desc: 'Compare lines two live token sets up: added, removed, renamed and changed.',
    },
    {
      href: '/contracts/guardrails',
      route: '/contracts/guardrails',
      title: 'Read the guardrails contract',
      desc: `Contract ${contractVersion} (${contractStatus}): the six emitted outputs and verification rules behind this tool.`,
    },
  ];

  return (
    <div className="wb-grid-4">
      {items.map((item, idx) => (
        <div key={item.route} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
          <p className="wb-mono grd-path">{item.route}</p>
          <h3 className="wb-h3">
            <Link href={item.href} className="wb-link">
              {item.title}
            </Link>
          </h3>
          <p className="wb-note">{item.desc}</p>
        </div>
      ))}
    </div>
  );
}
