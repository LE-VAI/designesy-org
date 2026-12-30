'use client';

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { checkUrl } from '../lib/engine/command-bar';
import { TARGET_EVENT } from '../lib/engine/engine-next';
import { normalizeUrl, stamp, useAutoRun, useEngineRun } from '../lib/engine/use-engine-run';
import { display, hostOf, toOutcomes, type Outcomes, type Phase, type RegistryView, type VerdictData } from '../lib/engine/types';
import { STATUS_LABEL, fmtScore, isNoContract, statusCountWords } from '../score/verdict';
import { ContractAttach, EMPTY_CONTRACT_DRAFT, attachedOf, contractPayload, type ContractDraft } from '../score/contract-attach';
import { readinessNoContractAnnouncement } from '../lib/readiness-copy';
import { ReadinessNoContractSide } from './readiness-no-contract';

type ReadinessResponse = {
  ok: boolean;
  mode?: 'no-contract';
  url?: string;
  scope?: 'contract' | 'no-contract';
  score?: number | null;
  grade?: string | null;
  nullReason?: { code: string; detail: string };
  designMd?: { url: string; found: boolean; usable: boolean; bytes: number | null; detail?: string } | null;
  pass?: number;
  warn?: number;
  fail?: number;
  total?: number;
  checks?: { id: string; item: string; status: string; detail: string }[];
  contract?: { name?: string | null; format?: string; source?: string; url?: string; digest?: string };
  unreachable?: boolean;
  unreachableDetail?: string;
  error?: string;
};

type Filter = 'all' | 'work' | 'passed';

function ReadinessShare({ path, text }: { path: string; text: string }) {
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
        <span className="sr-only">Copy link to this readiness result</span>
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

function ReadinessReadout({
  name,
  registry,
  origin,
  phase,
  target,
  outcomes,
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
  origin: string;
  phase: Phase;
  target: string;
  outcomes: Outcomes;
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

  const groupLabelOf = new Map(registry.groups.map((g) => [g.id, g.label]));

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
    <div className="rdn-bench">
      <div className="rdn-readout wb-grid-2">
        <div className="wb-cell">
          {phase === 'running' ? (
            <>
              <p className="wb-label">Checking</p>
              <h3 className="wb-h3">{`Probing ${registry.checks.length} checks on ${origin || target}`}</h3>
              <p className="wb-prose">
                Sending GET and HEAD requests to the site origin and inspecting the page head for share metadata.
              </p>
            </>
          ) : phase === 'error' ? (
            <>
              <p className="wb-label">No result</p>
              <h3 className="wb-h3">Probe stopped</h3>
              <div className="wb-prose rdn-error-text">{error}</div>
            </>
          ) : phase === 'done' && verdictNode ? (
            verdictNode
          ) : phase === 'done' && verdict ? (
            <>
              <p className="wb-label">Verdict</p>
              <div className="rdn-grade-row">
                <span
                  className="rdn-grade-letter"
                  style={{ color: `var(--grade-${verdict.grade.toLowerCase()}-ink)` }}
                >
                  {verdict.grade}
                </span>
                <p className="wb-figure">{`${fmtScore(verdict.score)} /100`}</p>
              </div>
              <ul className="rdn-tally">
                <li>
                  <span className="rdn-dot" data-outcome="PASS" aria-hidden="true" />
                  <span>
                    <strong>{verdict.pass}</strong>
                    {` ${statusCountWords('PASS', verdict.pass)}`}
                  </span>
                </li>
                <li>
                  <span className="rdn-dot" data-outcome="WARN" aria-hidden="true" />
                  <span>
                    <strong>{verdict.warn}</strong>
                    {` ${statusCountWords('WARN', verdict.warn)}`}
                  </span>
                </li>
                <li>
                  <span className="rdn-dot" data-outcome="FAIL" aria-hidden="true" />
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
                Probe a URL against its contract and the grade lands here on the A to F scale. Without a contract each location reports as found, partial or missing, and the checks come back as findings.
              </p>
              <p className="wb-note">found 1 · partial 0.5 · missing 0 · over 10 checks</p>
            </>
          )}
        </div>

        <div className="wb-cell wb-wall">
          {phase === 'done' && target ? (
            <>
              <p className="wb-label">Probe record</p>
              <h3 className="wb-h3">{origin || target}</h3>
              <p className="wb-note">{metaLine}</p>
              {contractName && (
                <p className="wb-note">{`Contract: ${contractName}`}</p>
              )}
              {sharePath && <ReadinessShare path={sharePath} text={shareText} />}
            </>
          ) : (
            <>
              <p className="wb-label">How a probe reads</p>
              <dl className="rdn-ref-list">
                <div className="rdn-ref-item">
                  <dt>Found (pass)</dt>
                  <dd className="wb-note">The file answers at a known path, in a format an agent parses.</dd>
                </div>
                <div className="rdn-ref-item">
                  <dt>Partial (warn)</dt>
                  <dd className="wb-note">It answers, though in a shape an agent reads poorly, or it exceeds the 4 MiB read limit and is left unread.</dd>
                </div>
                <div className="rdn-ref-item">
                  <dt>Missing (fail)</dt>
                  <dd className="wb-note">Nothing at any of the paths tried.</dd>
                </div>
              </dl>
              <p className="wb-note">
                GET and HEAD requests from our server; nothing is rendered in a browser. Readiness is the sixth axis in zeroheight&apos;s 2026 maturity model.
              </p>
            </>
          )}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {phase === 'done' && (
        <div className="wb-toolbar">
          <div className="wb-filter-group" role="group" aria-label="Filter readiness checks">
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
            {`Showing ${visibleChecks.length} of ${registry.checks.length} checks.`}
          </p>
        </div>
      )}

      <div className="wb-table-wrap" data-scroll-region="AI readiness checks">
        <table className="wb-table">
          <caption className="sr-only">
            Ten AI readiness checks probed at the site origin.
          </caption>
          <thead>
            <tr>
              <th scope="col">Check</th>
              <th scope="col">Origin path</th>
              <th scope="col">Criterion and finding</th>
              <th scope="col">Outcome</th>
            </tr>
          </thead>
          <tbody>
            {visibleChecks.length === 0 ? (
              <tr>
                <td colSpan={4}>
                  {filter === 'work' ? 'Nothing here needs work.' : 'No checks in this view.'}
                </td>
              </tr>
            ) : (
              visibleChecks.map((c) => {
                const outcome = phase === 'done' ? outcomes[c.id] : undefined;
                const state = phase === 'done' && outcome ? outcome.status : undefined;
                return (
                  <tr key={c.id}>
                    <th scope="row">
                      <div className="rdn-check-cell">
                        <span className="wb-mono">{c.id}</span>
                        <span>{c.label}</span>
                      </div>
                    </th>
                    <td>
                      <div className="rdn-check-cell">
                        <span className="wb-mono rdn-path">{c.path ?? c.id}</span>
                        <span className="wb-note">{groupLabelOf.get(c.group) ?? c.group}</span>
                      </div>
                    </td>
                    <td>
                      <div className="rdn-detail-stack">
                        <span>{outcome?.detail ? display(outcome.detail) : c.item}</span>
                        <span className="wb-note">{`Passes when: ${c.pass}`}</span>
                        {outcome && (
                          <span className="wb-mono">{`${registry.machine} · ${c.id}`}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="rdn-outcome" data-outcome={state}>
                        <span className="rdn-dot" data-outcome={state} aria-hidden="true" />
                        <span>{outcomeLabel(c.id)}</span>
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="wb-grid-4">
        {registry.groups.map((g, idx) => {
          const groupCount = registry.checks.filter((c) => c.group === g.id).length;
          return (
            <div key={g.id} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
              <p className="wb-label">{`${g.label} (${groupCount})`}</p>
              <p className="wb-note">{g.hint}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ReadinessForm({ initialUrl, registry }: { initialUrl: string; registry: RegistryView }) {
  const inputId = useId();
  const helperId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [url, setUrl] = useState(initialUrl);
  const [draft, setDraft] = useState<ContractDraft>(EMPTY_CONTRACT_DRAFT);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const { phase, result, scanned, error, when, run } = useEngineRun<ReadinessResponse>('/api/readiness', 'readiness engine');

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
    const checked = checkUrl(url, 'origin');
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
  const origin = scanned ? (() => { try { return new URL(scanned).origin.replace(/^https?:\/\//, ''); } catch { return host; } })() : '';
  const noContract = !!result && phase === 'done' && isNoContract(result);
  const modeLabel = noContract ? 'No grade' : 'Strict rules';
  const live = !refused ? checkUrl(url, 'origin') : null;
  const busy = phase === 'running';

  return (
    <div className="rdn-bench">
      <form className="rdn-form" onSubmit={onSubmit} noValidate aria-busy={busy}>
        <div className="rdn-field">
          <label htmlFor={inputId} className="wb-label">
            URL to probe for AI readiness
          </label>
          <div className="rdn-input-row">
            <input
              ref={inputRef}
              id={inputId}
              className="wb-input rdn-input"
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
              placeholder="Any public URL, like vercel.com"
              readOnly={busy}
              aria-invalid={refused ? true : undefined}
              aria-describedby={helperId}
            />
            <button type="submit" className="wb-btn wb-btn--primary" aria-busy={busy} data-cuelume-press="sparkle">
              {busy ? 'Probing' : 'Probe readiness'}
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
          className={`wb-note${refused ? ' rdn-error-text' : ''}`}
          role={refused ? 'alert' : undefined}
        >
          {refused
            ? refused
            : live
              ? live.plain
              : "Probes the site's origin, so a deep link checks the same files as its homepage. Contract mode runs the checks with a score and a grade; with no contract the checks come back as findings."}
        </p>
      </form>

      <ReadinessReadout
        name="AI readiness"
        registry={registry}
        origin={origin}
        phase={phase}
        target={host}
        outcomes={outcomes}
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
        verdictNode={
          noContract && result
            ? <ReadinessNoContractSide url={scanned} result={result} />
            : undefined
        }
        doneAnnouncement={noContract && result ? readinessNoContractAnnouncement(result) : undefined}
        error={
          <>
            <p>
              <strong>{host || 'This URL'}</strong> could not be probed.
            </p>
            <p>{error}</p>
          </>
        }
        errorText={error}
        metaLine={[
          `${result?.total ?? registry.checks.length} checks on ${origin || host}`,
          modeLabel,
          stamp(when),
        ].filter(Boolean).join(' · ')}
        sharePath={scanned ? `/readiness?url=${encodeURIComponent(scanned)}` : ''}
        shareText={`Designesy AI readiness: ${host}`}
        contractName={result?.contract?.name ?? null}
      />
    </div>
  );
}

export function ReadinessNextSteps({
  engineCheckCount,
  contractVersion,
  contractStatus,
}: {
  engineCheckCount: number;
  contractVersion: string;
  contractStatus: string;
}) {
  const [target, setTarget] = useState('');

  useEffect(() => {
    const on = (e: Event) => setTarget(String((e as CustomEvent).detail || ''));
    window.addEventListener(TARGET_EVENT, on);
    return () => window.removeEventListener(TARGET_EVENT, on);
  }, []);

  const withUrl = (route: string) => (target ? `${route}?url=${encodeURIComponent(target)}` : route);

  const items = [
    {
      href: withUrl('/guardrails'),
      route: '/guardrails',
      title: 'Generate what is missing',
      desc: "Guardrails writes a DESIGN.md and DTCG tokens from the site's own CSS.",
    },
    {
      href: '/open',
      route: '/open',
      title: 'See a complete set',
      desc: 'The machine files this site publishes about itself, each one linked.',
    },
    {
      href: withUrl('/score'),
      route: '/score',
      title: 'Run the full audit',
      desc: `The ${engineCheckCount}-check contract score, drift and AI readiness on one URL, with one combined score.`,
    },
    {
      href: '/contracts/readiness',
      route: '/contracts/readiness',
      title: 'Read the readiness contract',
      desc: `Contract ${contractVersion} (${contractStatus}): the six maturity axes and probe thresholds behind this tool.`,
    },
  ];

  return (
    <div className="wb-grid-4">
      {items.map((item, idx) => (
        <div key={item.route} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
          <p className="wb-mono rdn-path">{item.route}</p>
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
