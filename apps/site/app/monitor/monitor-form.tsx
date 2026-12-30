'use client';

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { checkUrl } from '../lib/engine/command-bar';
import { TARGET_EVENT } from '../lib/engine/engine-next';
import { normalizeUrl, stamp, useEngineRun } from '../lib/engine/use-engine-run';
import { display, hostOf, toOutcomes, type Outcomes, type Phase, type RegistryView, type VerdictData } from '../lib/engine/types';
import { STATUS_LABEL, fmtScore, isNoContract, statusCountWords } from '../score/verdict';
import { ContractAttach, EMPTY_CONTRACT_DRAFT, attachedOf, contractPayload, type ContractDraft } from '../score/contract-attach';
import { monitorNoContractAnnouncement } from '../lib/monitor-copy';
import { MonitorNoContractSide } from './monitor-no-contract';

type Check = { id: string; item: string; category?: string; status: string; detail: string };

type Snapshot = {
  timestamp: string;
  score: number;
  grade: string;
  tokensExtracted: number;
  checks: Check[];
};

type MonitorResponse = {
  ok: boolean;
  url?: string;
  mode?: 'no-contract';
  scope?: 'contract' | 'no-contract';
  score?: number | null;
  grade?: string | null;
  nullReason?: { code: string; detail: string };
  designMd?: { url: string; found: boolean; usable: boolean; bytes: number | null; detail?: string } | null;
  contract?: { name?: string | null; format?: string; source?: string; url?: string; digest?: string };
  unreachable?: boolean;
  unreachableDetail?: string;
  pass?: number;
  warn?: number;
  fail?: number;
  skip?: number;
  total?: number;
  tokensExtracted?: number;
  currentSnapshot?: Snapshot;
  baseline?: Snapshot | null;
  previous?: Snapshot | null;
  driftChecks?: Check[];
  monitorChecks?: Check[];
  alerts?: string[];
  error?: string;
};

type Filter = 'all' | 'work' | 'passed';

const STORAGE_KEY = 'designesy:monitor-history';
// Until monitor contract 0.1.5 this page kept the alert address here. Email
// delivery was retired, so the page removes it.
const RETIRED_EMAIL_KEY = 'designesy:monitor-email';
const MAX_HISTORY = 50;

function loadHistory(url: string): Snapshot[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(`${STORAGE_KEY}:${url}`) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(url: string, snapshots: Snapshot[]) {
  try {
    localStorage.setItem(`${STORAGE_KEY}:${url}`, JSON.stringify(snapshots.slice(-MAX_HISTORY)));
  } catch {
    /* storage full or refused: the run still shows */
  }
}

/** Every URL this browser already watches, newest run first. */
function loadWatches(): { url: string; runs: number; last: Snapshot }[] {
  const out: { url: string; runs: number; last: Snapshot }[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(`${STORAGE_KEY}:`)) continue;
      const url = key.slice(STORAGE_KEY.length + 1);
      const snaps = loadHistory(url);
      if (snaps.length) out.push({ url, runs: snaps.length, last: snaps[snaps.length - 1] });
    }
  } catch {
    /* storage refused */
  }
  return out.sort((a, b) => b.last.timestamp.localeCompare(a.last.timestamp)).slice(0, 4);
}

function when(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}

/** A sparkline: no axes, no labels. The first and last scores are named in
    its accessible name, and the table under the findings holds every run. */
function Sparkline({ scores }: { scores: number[] }) {
  const w = 240;
  const h = 44;
  const pad = 4;
  const x = (i: number) => pad + (i / Math.max(scores.length - 1, 1)) * (w - 2 * pad);
  const y = (s: number) => h - pad - (Math.max(0, Math.min(100, s)) / 100) * (h - 2 * pad);
  const d = scores.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(s).toFixed(1)}`).join(' ');
  const last = scores.length - 1;
  return (
    <svg
      className="mon-spark"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={`Score over ${scores.length} runs, from ${scores[0]} to ${scores[last]}`}
    >
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={x(last)} cy={y(scores[last])} r="2.5" fill="currentColor" />
    </svg>
  );
}

function MonitorShare({ path, text }: { path: string; text: string }) {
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
        <span aria-hidden="true">{copied ? 'Link copied' : 'Share this watch'}</span>
        <span className="sr-only">Copy link to this monitor watch</span>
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
        {copied ? 'Watch link copied to clipboard.' : ''}
      </span>
    </div>
  );
}

function CheckTable({
  registry,
  outcomes,
  phase,
  caption,
  scrollLabel,
  filterLabel,
  defaultFilter = 'all',
  emptyWorkMessage = 'Nothing here needs work.',
}: {
  registry: RegistryView;
  outcomes: Outcomes;
  phase: Phase;
  caption: string;
  scrollLabel: string;
  filterLabel: string;
  defaultFilter?: Filter;
  emptyWorkMessage?: string;
}) {
  const [filter, setFilter] = useState<Filter>(defaultFilter);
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

  const outcomeLabel = (checkId: string) => {
    if (phase === 'running') return 'Checking';
    if (phase === 'done' && outcomes[checkId]) return STATUS_LABEL[outcomes[checkId].status] ?? outcomes[checkId].status;
    return 'Ready';
  };

  return (
    <>
      {phase === 'done' && counts.all > 0 && (
        <div className="wb-toolbar">
          <div className="wb-filter-group" role="group" aria-label={filterLabel}>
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

      <div className="wb-table-wrap" data-scroll-region={scrollLabel}>
        <table className="wb-table">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Check</th>
              <th scope="col">Group</th>
              <th scope="col">Criterion and finding</th>
              <th scope="col">Outcome</th>
            </tr>
          </thead>
          <tbody>
            {visibleChecks.length === 0 ? (
              <tr>
                <td colSpan={4}>
                  {filter === 'work' ? emptyWorkMessage : 'No checks in this view.'}
                </td>
              </tr>
            ) : (
              visibleChecks.map((c) => {
                const outcome = phase === 'done' ? outcomes[c.id] : undefined;
                const state = phase === 'done' && outcome ? outcome.status : undefined;
                return (
                  <tr key={c.id}>
                    <th scope="row">
                      <div className="mon-check-cell">
                        <span className="wb-mono">{c.id}</span>
                        <span>{c.label}</span>
                      </div>
                    </th>
                    <td>{groupLabelOf.get(c.group) ?? c.group}</td>
                    <td>
                      <div className="mon-detail-stack">
                        <span>{outcome?.detail ? display(outcome.detail) : c.item}</span>
                        <span className="wb-note">{`Passes when: ${c.pass}`}</span>
                        {outcome && (
                          <span className="wb-mono">{`${registry.machine} · ${c.id}`}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="mon-outcome" data-outcome={state}>
                        <span className="mon-dot" data-outcome={state} aria-hidden="true" />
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
    </>
  );
}

function MonitorReadout({
  name,
  registry,
  phase,
  target,
  outcomes,
  verdict,
  verdictNode,
  doneAnnouncement,
  error,
  errorText,
  metaLine,
  sideExtra,
  watches,
  onPickWatch,
  contractName,
}: {
  name: string;
  registry: RegistryView;
  phase: Phase;
  target: string;
  outcomes: Outcomes;
  verdict: VerdictData | null;
  verdictNode?: ReactNode;
  doneAnnouncement?: string;
  error: ReactNode;
  errorText: string;
  metaLine: string;
  sideExtra?: ReactNode;
  watches: { url: string; runs: number; last: Snapshot }[];
  onPickWatch: (url: string) => void;
  contractName?: string | null;
}) {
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

  return (
    <div className="mon-bench eg-inst">
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      <div className="mon-readout wb-grid-2">
        <div className="wb-cell">
          {phase === 'running' ? (
            <>
              <p className="wb-label">Checking</p>
              <h3 className="wb-h3">{`Running ${registry.checks.length} governance checks on ${target}`}</h3>
              <p className="wb-prose">
                Re-running the 12 drift radar checks and comparing against prior snapshots stored in this browser.
              </p>
            </>
          ) : phase === 'error' ? (
            <>
              <p className="wb-label">No result</p>
              <h3 className="wb-h3">Check stopped</h3>
              <div className="wb-prose mon-error-text eg-error">{error}</div>
            </>
          ) : phase === 'done' && verdictNode ? (
            verdictNode
          ) : phase === 'done' && verdict ? (
            <>
              <p className="wb-label">Verdict</p>
              <div className="mon-grade-row">
                <span
                  className="mon-grade-letter"
                  style={{ color: `var(--grade-${verdict.grade.toLowerCase()}-ink)` }}
                >
                  {verdict.grade}
                </span>
                <p className="wb-figure">{`${fmtScore(verdict.score)} /100`}</p>
              </div>
              <ul className="mon-tally">
                <li>
                  <span className="mon-dot" data-outcome="PASS" aria-hidden="true" />
                  <span>
                    <strong>{verdict.pass}</strong>
                    {` ${statusCountWords('PASS', verdict.pass)}`}
                  </span>
                </li>
                <li>
                  <span className="mon-dot" data-outcome="WARN" aria-hidden="true" />
                  <span>
                    <strong>{verdict.warn}</strong>
                    {` ${statusCountWords('WARN', verdict.warn)}`}
                  </span>
                </li>
                <li>
                  <span className="mon-dot" data-outcome="FAIL" aria-hidden="true" />
                  <span>
                    <strong>{verdict.fail}</strong>
                    {` ${statusCountWords('FAIL', verdict.fail)}`}
                  </span>
                </li>
                {!!verdict.skip && (
                  <li>
                    <span className="mon-dot" data-outcome="SKIP" aria-hidden="true" />
                    <span>
                      <strong>{verdict.skip}</strong>
                      {` ${statusCountWords('SKIP', verdict.skip)}`}
                    </span>
                  </li>
                )}
              </ul>
              {firstIssue ? (
                <p className="wb-prose">
                  <strong>{`Start here: ${firstIssue.id} ${firstIssue.label}.`}</strong>
                  {outcomes[firstIssue.id]?.detail ? ` ${display(outcomes[firstIssue.id].detail)}` : ''}
                </p>
              ) : (
                <p className="wb-prose">Every scored governance check passed.</p>
              )}
            </>
          ) : (
            <>
              <p className="wb-label">Verdict</p>
              <h3 className="wb-h3">Waiting for a URL</h3>
              <p className="wb-prose">
                Run a URL against its contract and each governance check updates below. The first run sets the baseline; later runs compare against it. Without a contract the checks come back as findings.
              </p>
              <p className="wb-note">pass 1 · warn 0.5 · fail 0 · the grade measures the watch in contract mode</p>
            </>
          )}
        </div>

        <div className="wb-cell wb-wall">
          {phase === 'done' && target ? (
            <>
              <p className="wb-label">Watch record</p>
              <h3 className="wb-h3">{target}</h3>
              <p className="wb-note">{metaLine}</p>
              {contractName && (
                <p className="wb-note">{`Contract: ${contractName}`}</p>
              )}
              {sideExtra}
            </>
          ) : (
            <>
              <p className="wb-label">{watches.length ? 'Run from this browser' : 'How a run works'}</p>
              {watches.length ? (
                <ul className="mon-watch-list">
                  {watches.map((w) => (
                    <li key={w.url}>
                      <button type="button" className="mon-watch-btn" onClick={() => onPickWatch(w.url)}>
                        <span className="mon-watch-host">{hostOf(w.url)}</span>
                        <span className="wb-note">
                          {`${w.runs} ${w.runs === 1 ? 'run' : 'runs'} · last ${w.last.grade} ${w.last.score} · ${when(w.last.timestamp)}`}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <dl className="mon-ref-list">
                  <div className="mon-ref-item">
                    <dt>{`First run (m01, m03)`}</dt>
                    <dd className="wb-note">Scores the page in contract mode and stores the snapshot as the baseline.</dd>
                  </div>
                  <div className="mon-ref-item">
                    <dt>{`Every run after (m03 to m09)`}</dt>
                    <dd className="wb-note">Compared with the baseline and the run before: score, trend, failures, tokens.</dd>
                  </div>
                  <div className="mon-ref-item">
                    <dt>{`A drop past the threshold (m07)`}</dt>
                    <dd className="wb-note">Raises an alert, shown with the run.</dd>
                  </div>
                </dl>
              )}
              <p className="wb-note">Snapshots are stored in this browser only, 50 runs per URL.</p>
            </>
          )}
        </div>
      </div>

      <CheckTable
        registry={registry}
        outcomes={outcomes}
        phase={phase}
        caption="Ten governance checks evaluated on the drift monitor watch."
        scrollLabel="Governance checks"
        filterLabel="Filter governance checks"
      />
    </div>
  );
}

export function MonitorForm({
  initialUrl,
  registry,
  drift,
}: {
  initialUrl: string;
  registry: RegistryView;
  drift: RegistryView;
}) {
  const inputId = useId();
  const helperId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [url, setUrl] = useState(initialUrl);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [watches, setWatches] = useState<ReturnType<typeof loadWatches>>([]);
  const [draft, setDraft] = useState<ContractDraft>(EMPTY_CONTRACT_DRAFT);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const { phase, result, scanned, error, failure, when: at, run } = useEngineRun<MonitorResponse>('/api/monitor', 'monitor engine');

  useEffect(() => {
    try {
      localStorage.removeItem(RETIRED_EMAIL_KEY);
    } catch {
      /* storage refused */
    }
    setWatches(loadWatches());
  }, []);

  const start = async (target: string) => {
    const u = normalizeUrl(target);
    if (!u) return;
    const prior = loadHistory(u);
    setHistory(prior);
    let body: Record<string, unknown> = { url: u, history: prior };
    if (attachedOf(draft).kind !== 'none') {
      const payload = contractPayload(draft);
      if (!payload.ok) {
        setAttachError(payload.error);
        setAttachOpen(true);
        return;
      }
      body = { url: u, history: prior, contract: payload.contract };
    }
    setAttachError(null);
    const data = await run(u, body);
    // No contract, no grade: when the site publishes a usable /DESIGN.md,
    // fill it in as a linked contract so one click runs contract mode.
    if (data && isNoContract(data) && data.designMd?.usable) {
      setDraft((d) => (attachedOf(d).kind === 'none' ? { ...d, source: 'link', link: data.designMd!.url } : d));
    }
    // Only a graded run (designesy.org or contract mode) returns a snapshot;
    // a no-contract run is findings only and is never stored as history.
    if (data?.currentSnapshot) {
      const next = [...prior, data.currentSnapshot];
      saveHistory(u, next);
      setHistory(next);
      setWatches(loadWatches());
    }
  };
  // A shared monitor link only fills the field: a run stores history in this
  // browser, so it waits for the visitor to press run.

  const onSubmit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (phase === 'running') return;
    if (!url.trim()) {
      setRefused('Add a URL first, like stripe.com.');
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
    void start(url);
  };

  const clear = () => {
    try {
      localStorage.removeItem(`${STORAGE_KEY}:${scanned}`);
    } catch {
      /* storage refused */
    }
    setHistory([]);
    setWatches(loadWatches());
  };

  // The engine refuses a stored run outside its bounds (a 400 naming history,
  // or a 413 for a body over 512 KB), and every later run of the URL sends the
  // same runs, so the error offers to clear them.
  const failedPath = typeof failure?.body?.path === 'string' ? failure.body.path : '';
  const historyRefused =
    phase === 'error' && history.length > 0 && (failure?.status === 413 || (failure?.status === 400 && failedPath.startsWith('history')));

  const outcomes = toOutcomes(result?.monitorChecks);
  const driftOutcomes = toOutcomes(result?.driftChecks);
  const host = scanned ? hostOf(scanned) : '';
  const scores = history.map((s) => s.score);
  const alerts = result?.alerts ?? [];
  const noContract = !!result && phase === 'done' && isNoContract(result);
  const modeLabel = noContract ? 'No grade' : 'Strict rules';
  const live = !refused ? checkUrl(url, 'page') : null;
  const busy = phase === 'running';

  const sideExtra =
    phase === 'done' && result ? (
      <>
        {alerts.length > 0 && (
          <div className="mon-alerts" role="status">
            <p className="wb-label">{alerts.length === 1 ? '1 alert' : `${alerts.length} alerts`}</p>
            <ul className="mon-alert-list">
              {alerts.map((a, i) => (
                <li key={i} className="wb-prose">{display(a)}</li>
              ))}
            </ul>
          </div>
        )}
        {!noContract && scores.length > 1 && (
          <div className="mon-trend">
            <p className="wb-label">{`This URL, ${scores.length} runs`}</p>
            <Sparkline scores={scores} />
            <p className="wb-note">{`${scores[0]} first · ${scores[scores.length - 1]} now`}</p>
          </div>
        )}
        <MonitorShare path={`/monitor?url=${encodeURIComponent(scanned)}`} text={`Designesy monitor: ${host}`} />
      </>
    ) : null;

  return (
    <div className="mon-bench">
      <form className="mon-form eg-bar" onSubmit={onSubmit} noValidate aria-busy={busy}>
        <div className="mon-field">
          <label htmlFor={inputId} className="wb-label">
            URL to watch for drift
          </label>
          <div className="mon-input-row">
            <input
              ref={inputRef}
              id={inputId}
              className="wb-input mon-input"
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
              placeholder="A public URL, like stripe.com"
              readOnly={busy}
              aria-invalid={refused ? true : undefined}
              aria-describedby={helperId}
            />
            <button type="submit" className="wb-btn wb-btn--primary" aria-busy={busy} data-cuelume-press="sparkle">
              {busy ? 'Checking' : 'Run a check'}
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
          className={`wb-note${refused ? ' mon-error-text' : ''}`}
          role={refused ? 'alert' : undefined}
        >
          {refused
            ? refused
            : live
              ? live.plain
              : 'History stays in this browser. Contract mode grades the watch; with no contract the checks come back as findings.'}
        </p>
      </form>

      <MonitorReadout
        name="Drift monitor"
        registry={registry}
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
        verdictNode={noContract && result ? <MonitorNoContractSide url={scanned} result={result} /> : undefined}
        doneAnnouncement={noContract && result ? monitorNoContractAnnouncement(result) : undefined}
        error={
          <>
            <p>
              <strong>{host || 'This URL'}</strong> could not be checked.
            </p>
            <p>{error}</p>
            {historyRefused && (
              <p>
                {`The engine refused the ${history.length === 1 ? 'run' : `${history.length} runs`} this browser stored for this URL.`}{' '}
                <button type="button" className="wb-btn wb-btn--secondary" onClick={clear}>
                  Clear this history
                </button>
              </p>
            )}
          </>
        }
        errorText={error}
        metaLine={[
          `${result?.total ?? registry.checks.length} checks on the watch of ${host}`,
          modeLabel,
          stamp(at),
        ].filter(Boolean).join(' · ')}
        sideExtra={sideExtra}
        watches={watches}
        onPickWatch={setUrl}
        contractName={result?.contract?.name ?? null}
      />

      {phase === 'done' && result?.driftChecks && (
        <div className="mon-subband" aria-labelledby="mon-drift-h">
          <div>
            <h3 className="wb-h3" id="mon-drift-h">Drift this run</h3>
            <p className="wb-note">{`The ${drift.checks.length} drift radar checks on ${host}, the input to every comparison above.`}</p>
          </div>
          <CheckTable
            registry={drift}
            outcomes={driftOutcomes}
            phase={phase}
            caption="Twelve drift radar checks run for this monitor snapshot."
            scrollLabel="Drift checks this run"
            filterLabel="Filter drift checks from this run"
            defaultFilter="work"
          />
        </div>
      )}

      {phase === 'done' && !noContract && history.length > 0 && (
        <div className="mon-subband" aria-labelledby="mon-runs-h">
          <div className="wb-toolbar">
            <div>
              <h3 className="wb-h3" id="mon-runs-h">Runs</h3>
              <p className="wb-note">{`${history.length} stored in this browser for ${host}`}</p>
            </div>
            <button type="button" className="wb-btn wb-btn--secondary" onClick={clear}>
              Clear this history
            </button>
          </div>
          <div className="wb-table-wrap" data-scroll-region="Stored monitor runs">
            <table className="wb-table">
              <caption className="sr-only">
                Snapshots stored in this browser for the watched URL, newest first.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Run</th>
                  <th scope="col">When</th>
                  <th scope="col" className="is-num">Score</th>
                  <th scope="col">Grade</th>
                  <th scope="col" className="is-num">Tokens</th>
                  <th scope="col" className="is-num">Change</th>
                </tr>
              </thead>
              <tbody>
                {history
                  .map((s, i) => ({ s, i, d: i > 0 ? s.score - history[i - 1].score : null }))
                  .reverse()
                  .map(({ s, i, d }) => (
                    <tr key={`${s.timestamp}-${i}`}>
                      <td>{String(i + 1).padStart(2, '0')}</td>
                      <td>{when(s.timestamp)}</td>
                      <td className="is-num">{s.score}</td>
                      <td>{s.grade}</td>
                      <td className="is-num">{s.tokensExtracted}</td>
                      <td className={`is-num${d && d > 0 ? ' mon-delta-up' : d && d < 0 ? ' mon-delta-down' : ''}`}>
                        {d === null ? 'baseline' : d > 0 ? `+${d}` : `${d}`}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function MonitorNextSteps({
  monitorCount,
  driftCount,
  contractVersion,
  contractStatus,
}: {
  monitorCount: number;
  driftCount: number;
  contractVersion: string;
  contractStatus: string;
}) {
  const [target, setTarget] = useState('');

  useEffect(() => {
    const on = (e: Event) => setTarget(String((e as CustomEvent).detail || ''));
    window.addEventListener(TARGET_EVENT, on);
    return () => window.removeEventListener(TARGET_EVENT, on);
  }, []);

  const withUrl = (route: string, param = 'url') =>
    target ? `${route}?${param}=${encodeURIComponent(target)}` : route;

  const items = [
    {
      href: withUrl('/drift'),
      route: '/drift',
      title: 'Read one run in full',
      desc: `The drift radar shows the same ${driftCount} checks with every finding, for a single scan.`,
    },
    {
      href: withUrl('/compare', 'a'),
      route: '/compare',
      title: 'Diff two moments or two sites',
      desc: 'Compare lines two live token sets up: added, removed, renamed and changed.',
    },
    {
      href: withUrl('/guardrails'),
      route: '/guardrails',
      title: 'Hold the line with a build contract',
      desc: 'Guardrails writes the tokens and the lint rules that keep new code on them.',
    },
    {
      href: '/contracts/monitor',
      route: '/contracts/monitor',
      title: 'Read the monitor contract',
      desc: `Contract ${contractVersion} (${contractStatus}): the ${monitorCount} governance checks and thresholds behind this tool.`,
    },
  ];

  return (
    <div className="wb-grid-4">
      {items.map((item, idx) => (
        <div key={item.route} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
          <p className="wb-mono mon-path">{item.route}</p>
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
