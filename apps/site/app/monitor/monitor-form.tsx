'use client';

import { useEffect, useRef, useState } from 'react';
import { EngineBar } from '../lib/engine/command-bar';
import { Instrument } from '../lib/engine/instrument';
import { Findings, type FindingsHandle } from '../lib/engine/findings';
import { EngineShare } from '../lib/engine/engine-share';
import { normalizeUrl, stamp, useEngineRun } from '../lib/engine/use-engine-run';
import { display, hostOf, toOutcomes, type RegistryView } from '../lib/engine/types';
import { isNoContract } from '../score/verdict';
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
      className="eg-spark"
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

export function MonitorForm({
  initialUrl,
  registry,
  drift,
}: {
  initialUrl: string;
  registry: RegistryView;
  drift: RegistryView;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [watches, setWatches] = useState<ReturnType<typeof loadWatches>>([]);
  const [draft, setDraft] = useState<ContractDraft>(EMPTY_CONTRACT_DRAFT);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const { phase, result, scanned, error, failure, when: at, run } = useEngineRun<MonitorResponse>('/api/monitor', 'monitor engine');
  const findings = useRef<FindingsHandle>(null);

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

  const sideExtra =
    phase === 'done' && result ? (
      <>
        {alerts.length > 0 && (
          <div className="eg-alerts" role="status">
            <span className="eg-label">{alerts.length === 1 ? '1 alert' : `${alerts.length} alerts`}</span>
            <ul>
              {alerts.map((a, i) => (
                <li key={i}>{display(a)}</li>
              ))}
            </ul>
          </div>
        )}
        {!noContract && scores.length > 1 && (
          <div className="eg-trend">
            <span className="eg-label">This URL, {scores.length} runs</span>
            <Sparkline scores={scores} />
            <span className="eg-quiet">
              {scores[0]} first · {scores[scores.length - 1]} now
            </span>
          </div>
        )}
        <EngineShare path={`/monitor?url=${encodeURIComponent(scanned)}`} text={`Designesy monitor: ${host}`} label="Share this watch" />
      </>
    ) : null;

  return (
    <div className="eg-bench">
      <EngineBar
        fields={[
          { value: url, onChange: setUrl, label: 'URL to watch for drift', placeholder: 'A public URL, like stripe.com' },
        ]}
        onSubmit={() => start(url)}
        busy={phase === 'running'}
        go="Run a check"
        goBusy="Checking"
        extra={
          <ContractAttach
            draft={draft}
            onChange={(next) => {
              setAttachError(null);
              setDraft(next);
            }}
            open={attachOpen}
            onToggle={setAttachOpen}
            disabled={phase === 'running'}
            error={attachError}
          />
        }
        note="History stays in this browser. Contract mode grades the watch; with no contract the checks come back as findings."
      />
      {/* One pattern for every instrument run: Azure while
          the watch runs, the flame (the loading ignition) when its result
          lands. */}
      <Instrument
        name="Drift monitor"
        ignite
        registry={registry}
        face="tiles"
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
            ? <MonitorNoContractSide url={scanned} result={result} />
            : undefined
        }
        doneAnnouncement={noContract && result ? monitorNoContractAnnouncement(result) : undefined}
        error={
          <>
            <p><b>{host || 'This URL'}</b> could not be checked.</p>
            <p>{error}</p>
            {historyRefused && (
              <p>
                The engine refused the {history.length === 1 ? 'run' : `${history.length} runs`} this browser stored for this URL.{' '}
                <button type="button" className="eg-share-btn" onClick={clear}>
                  Clear this history
                </button>
              </p>
            )}
          </>
        }
        errorText={error}
        scoring="pass 1 · warn 0.5 · fail 0 · the grade measures the watch in contract mode"
        restNote="Run a URL against its contract and each governance check lights. The first run sets the baseline; later runs compare against it. Without a contract the checks come back as findings."
        restCard={
          <div className="eg-ref">
            <span className="eg-label">{watches.length ? 'Run from this browser' : 'How a run works'}</span>
            {watches.length ? (
              <ul className="eg-watches">
                {watches.map((w) => (
                  <li key={w.url}>
                    <button type="button" className="eg-watch" onClick={() => setUrl(w.url)}>
                      <span className="eg-watch-host">{hostOf(w.url)}</span>
                      <span className="eg-quiet">
                        {w.runs}{w.runs === 1 ? ' run' : ' runs'} · last {w.last.grade}{` ${w.last.score}`} · {when(w.last.timestamp)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <dl>
                <div>
                  <dt>First run <span className="eg-ref-where">m01 m03</span></dt>
                  <dd>Scores the page in contract mode and stores the snapshot as the baseline.</dd>
                </div>
                <div>
                  <dt>Every run after <span className="eg-ref-where">m03 to m09</span></dt>
                  <dd>Compared with the baseline and the run before: score, trend, failures, tokens.</dd>
                </div>
                <div>
                  <dt>A drop past the threshold <span className="eg-ref-where">m07</span></dt>
                  <dd>Raises an alert, shown with the run.</dd>
                </div>
              </dl>
            )}
            <p className="eg-ref-note">Snapshots are stored in this browser only, 50 runs per URL.</p>
          </div>
        }
        onOpen={(id) => findings.current?.open(id)}
        sideExtra={sideExtra}
      />
      {phase === 'done' && result && (
        <Findings
          ref={findings}
          registry={registry}
          outcomes={outcomes}
          heading="Governance"
          sub={[`${result.total ?? registry.checks.length} checks on the watch of ${host}`, modeLabel, stamp(at)].filter(Boolean).join(' · ')}
        />
      )}
      {phase === 'done' && result?.driftChecks && (
        <Findings
          registry={drift}
          outcomes={driftOutcomes}
          heading="Drift this run"
          id="eg-drift-h"
          defaultFilter="work"
          sub={`The 12 drift radar checks on ${host}, the input to every comparison above`}
        />
      )}
      {phase === 'done' && !noContract && history.length > 0 && (
        <section className="eg-section" aria-labelledby="eg-runs-h">
          <div className="eg-section-head">
            <div>
              <h2 className="eg-h2" id="eg-runs-h">Runs</h2>
              <p className="eg-section-sub">{history.length} stored in this browser for {host}</p>
            </div>
            <button type="button" className="eg-share-btn" onClick={clear}>
              Clear this history
            </button>
          </div>
          <div className="eg-table-wrap">
            <table className="eg-table">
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
                      <td className={`is-num ${d && d > 0 ? 'eg-delta-up' : d && d < 0 ? 'eg-delta-down' : ''}`}>
                        {d === null ? 'baseline' : d > 0 ? `+${d}` : `${d}`}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
