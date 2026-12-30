'use client';

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { isCalm } from '../lib/engine/ignition';
import { checkUrl } from '../lib/engine/command-bar';
import { TARGET_EVENT } from '../lib/engine/engine-next';
import { normalizeUrl, stamp, useAutoRun, useEngineRun } from '../lib/engine/use-engine-run';
import { bandOf, display, hostOf, toOutcomes, type Outcomes, type Phase, type RegistryView, type VerdictData } from '../lib/engine/types';
import { STATUS_LABEL, fmtScore, isNoContract, statusCountWords } from '../score/verdict';
import { ReportNoContractSide, reportNoContractAnnouncement } from './report-no-contract';

type Check = { id: string; item: string; status: string; detail: string };

type SubEngineResult = {
  ok: boolean;
  /** Engine 2.0.0: 'no-contract' carries findings with score and grade null. */
  mode?: string;
  score?: number | null;
  grade?: string | null;
  pass?: number;
  warn?: number;
  fail?: number;
  total?: number;
  checks?: Check[];
  designMd?: { url: string; found: boolean; usable: boolean; bytes?: number | null; detail?: string } | null;
  error?: string;
};

type ReportResponse = {
  ok: boolean;
  url?: string;
  /** Engine 2.0.0: no contract sent, so the engines answered with findings and no grade. */
  noContract?: boolean;
  compositeScore?: number;
  compositeGrade?: string;
  score?: SubEngineResult;
  drift?: SubEngineResult;
  readiness?: SubEngineResult;
  totalChecks?: number;
  totalPass?: number;
  totalWarn?: number;
  totalFail?: number;
  totalSkip?: number;
  totalManual?: number;
  checks?: Array<Check & { engine: string }>;
  synthesis?: Check[];
  error?: string;
};

type Tab = 'score' | 'drift' | 'readiness' | 'synthesis';
type Filter = 'all' | 'work' | 'passed';

const ENGINES: { key: 'score' | 'drift' | 'readiness'; name: string; weight: number }[] = [
  { key: 'score', name: 'Contract score', weight: 50 },
  { key: 'drift', name: 'Drift radar', weight: 30 },
  { key: 'readiness', name: 'AI readiness', weight: 20 },
];

function ReportShare({ path, text }: { path: string; text: string }) {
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
        <span className="sr-only">Copy link to this report</span>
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
        {copied ? 'Report link copied to clipboard.' : ''}
      </span>
    </div>
  );
}

function ReportReadout({
  name,
  registry,
  engines,
  result,
  phase,
  target,
  tab,
  onTab,
  noContractReport,
  verdict,
  verdictNode,
  doneAnnouncement,
  startNode,
  error,
  errorText,
  metaLine,
  when,
  sharePath,
  shareText,
}: {
  name: string;
  registry: RegistryView;
  engines: Record<'score' | 'drift' | 'readiness', RegistryView>;
  result: ReportResponse | null;
  phase: Phase;
  target: string;
  tab: Tab;
  onTab: (next: Tab) => void;
  noContractReport: boolean;
  verdict: VerdictData | null;
  verdictNode?: ReactNode;
  doneAnnouncement?: string;
  startNode?: ReactNode;
  error: ReactNode;
  errorText: string;
  metaLine: string;
  when: Date | null;
  sharePath: string;
  shareText: string;
}) {
  const [filter, setFilter] = useState<Filter>('all');

  const r = result;
  const synthesis = toOutcomes(r?.synthesis);

  const tabs: { value: Tab; label: string; registry: RegistryView; checks?: Check[] }[] = [
    {
      value: 'synthesis',
      label: phase === 'done' ? `Synthesis (${r?.synthesis?.length ?? 0})` : `Synthesis (${registry.checks.length})`,
      registry,
      checks: r?.synthesis,
    },
    {
      value: 'score',
      label: phase === 'done' ? `Contract score (${r?.score?.checks?.length ?? 0})` : `Contract score (${engines.score.checks.length})`,
      registry: engines.score,
      checks: r?.score?.checks,
    },
    {
      value: 'drift',
      label: phase === 'done' ? `Drift (${r?.drift?.checks?.length ?? 0})` : `Drift (${engines.drift.checks.length})`,
      registry: engines.drift,
      checks: r?.drift?.checks,
    },
    {
      value: 'readiness',
      label: phase === 'done' ? `Readiness (${r?.readiness?.checks?.length ?? 0})` : `Readiness (${engines.readiness.checks.length})`,
      registry: engines.readiness,
      checks: r?.readiness?.checks,
    },
  ];

  const current = tabs.find((t) => t.value === tab) ?? tabs[0];
  const currentSub = tab === 'synthesis' ? undefined : r?.[tab];
  const currentFindingsOnly = !!currentSub?.ok && isNoContract(currentSub);
  const currentOutcomes: Outcomes = phase === 'done' ? toOutcomes(current.checks) : {};
  const groupLabelOf = new Map(current.registry.groups.map((g) => [g.id, g.label]));

  const activeList = phase === 'done'
    ? current.registry.checks.filter((c) => !!currentOutcomes[c.id])
    : current.registry.checks;

  const counts = phase === 'done'
    ? current.registry.checks.reduce(
        (acc, c) => {
          const outcome = currentOutcomes[c.id];
          if (!outcome) return acc;
          acc.all += 1;
          if (outcome.status === 'FAIL' || outcome.status === 'WARN') acc.work += 1;
          else if (outcome.status === 'PASS') acc.passed += 1;
          return acc;
        },
        { all: 0, work: 0, passed: 0 },
      )
    : { all: activeList.length, work: 0, passed: 0 };

  const visibleChecks = activeList.filter((c) => {
    if (phase !== 'done' || filter === 'all') return true;
    const status = currentOutcomes[c.id]?.status;
    if (filter === 'work') return status === 'FAIL' || status === 'WARN';
    return status === 'PASS';
  });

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
    if (phase === 'done' && currentOutcomes[checkId]) {
      return STATUS_LABEL[currentOutcomes[checkId].status] ?? currentOutcomes[checkId].status;
    }
    return 'Ready';
  };

  const tabHeading =
    tab === 'synthesis' ? 'Synthesis' : ENGINES.find((e) => e.key === tab)?.name ?? 'Checks';

  const tabSub = phase === 'done'
    ? [
        `${current.checks?.length ?? 0} checks on ${target}`,
        tab === 'synthesis' ? 'did the report itself run correctly' : currentFindingsOnly ? 'findings only, no grade' : '',
        stamp(when),
      ].filter(Boolean).join(' · ')
    : `${current.registry.checks.length} checks defined in ${current.registry.machine}`;

  const synthesisPass = registry.checks.filter((c) => synthesis[c.id]?.status === 'PASS').length;
  const synthesisSkip = registry.checks.filter((c) => synthesis[c.id]?.status === 'SKIP').length;

  return (
    <div className="rpt-bench">
      <div className="rpt-readout wb-grid-2">
        <div className="wb-cell">
          {phase === 'running' ? (
            <>
              <p className="wb-label">Building</p>
              <h3 className="wb-h3">{`Running 3 engines on ${target}`}</h3>
              <p className="wb-prose">
                Contract score, drift radar, and AI readiness run in parallel against the target URL.
              </p>
            </>
          ) : phase === 'error' ? (
            <>
              <p className="wb-label">No result</p>
              <h3 className="wb-h3">Report stopped</h3>
              <div className="wb-prose rpt-error-text">{error}</div>
            </>
          ) : phase === 'done' && verdictNode ? (
            verdictNode
          ) : phase === 'done' && verdict ? (
            <>
              <p className="wb-label">Combined score</p>
              <div className="rpt-grade-row">
                <span
                  className="rpt-grade-letter"
                  style={{ color: `var(--grade-${verdict.grade.toLowerCase()}-ink)` }}
                >
                  {verdict.grade}
                </span>
                <p className="wb-figure">{`${fmtScore(verdict.score)} /100`}</p>
              </div>
              <ul className="rpt-tally">
                <li>
                  <span className="rpt-dot" data-outcome="PASS" aria-hidden="true" />
                  <span>
                    <strong>{verdict.pass}</strong>
                    {` ${statusCountWords('PASS', verdict.pass)}`}
                  </span>
                </li>
                <li>
                  <span className="rpt-dot" data-outcome="WARN" aria-hidden="true" />
                  <span>
                    <strong>{verdict.warn}</strong>
                    {` ${statusCountWords('WARN', verdict.warn)}`}
                  </span>
                </li>
                <li>
                  <span className="rpt-dot" data-outcome="FAIL" aria-hidden="true" />
                  <span>
                    <strong>{verdict.fail}</strong>
                    {` ${statusCountWords('FAIL', verdict.fail)}`}
                  </span>
                </li>
                {!!verdict.skip && (
                  <li>
                    <span className="rpt-dot" data-outcome="SKIP" aria-hidden="true" />
                    <span>
                      <strong>{verdict.skip}</strong>
                      {` ${statusCountWords('SKIP', verdict.skip)}`}
                    </span>
                  </li>
                )}
                {!!verdict.manual && (
                  <li>
                    <span className="rpt-dot" data-outcome="MANUAL" aria-hidden="true" />
                    <span>
                      <strong>{verdict.manual}</strong>
                      {` ${statusCountWords('MANUAL', verdict.manual)}`}
                    </span>
                  </li>
                )}
              </ul>
              {startNode}
            </>
          ) : (
            <>
              <p className="wb-label">Verdict</p>
              <h3 className="wb-h3">Waiting for a URL</h3>
              <p className="wb-prose">
                Build a report and each share fills to its engine&apos;s score. The combined score is their weighted sum when a contract is present.
              </p>
              <p className="wb-note">re-weighted when an engine returns nothing</p>
            </>
          )}
        </div>

        <div className="wb-cell wb-wall">
          {phase === 'done' && target ? (
            <>
              <p className="wb-label">Report record</p>
              <h3 className="wb-h3">{target}</h3>
              <p className="wb-note">{metaLine}</p>
              {sharePath && <ReportShare path={sharePath} text={shareText} />}
            </>
          ) : (
            <>
              <p className="wb-label">Why these weights</p>
              <dl className="rpt-ref-list">
                <div className="rpt-ref-item">
                  <dt>Contract score (50%)</dt>
                  <dd className="wb-note">The broadest measure: tokens, type, motion, accessibility, identity, runtime.</dd>
                </div>
                <div className="rpt-ref-item">
                  <dt>Drift radar (30%)</dt>
                  <dd className="wb-note">Whether the system holds together as AI-written code piles up.</dd>
                </div>
                <div className="rpt-ref-item">
                  <dt>AI readiness (20%)</dt>
                  <dd className="wb-note">What an agent can read about the system before it builds.</dd>
                </div>
              </dl>
              <p className="wb-note">
                If an engine returns nothing, the others are re-weighted and the synthesis checks say so.
              </p>
            </>
          )}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      <div
        className="rpt-weights"
        aria-label={noContractReport ? 'Engine weighting, findings only' : 'Combined score weighting'}
      >
        <p className="wb-label">
          {noContractReport ? 'The three engines, drawn to their weights' : 'The combined score, drawn to its weights'}
        </p>
        <div className="wb-grid-4">
          {ENGINES.map((e, idx) => {
            const sub = phase === 'done' ? r?.[e.key] : undefined;
            const ran = !!sub?.ok && typeof sub.score === 'number';
            const findingsOnly = !!sub?.ok && isNoContract(sub);
            const score = ran ? (sub!.score as number) : 0;
            const widthPct = ran ? Math.max(0, Math.min(100, score)) : 0;
            return (
              <div key={e.key} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
                <p className="wb-label">{`${e.name} (${e.weight}%)`}</p>
                <p className="wb-figure">
                  {phase === 'done'
                    ? ran
                      ? `${sub!.grade} ${fmtScore(score)}`
                      : findingsOnly
                        ? 'No grade'
                        : 'No result'
                    : `${e.weight}%`}
                </p>
                <div className="rpt-meter" aria-hidden="true">
                  <span
                    className="rpt-meter-fill"
                    data-band={ran ? bandOf(sub!.grade || 'F') : undefined}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <p className="wb-note">
                  {phase === 'done'
                    ? ran
                      ? `${engines[e.key].checks.length} checks · gives ${(score * e.weight / 100).toFixed(1)}`
                      : findingsOnly
                        ? `${engines[e.key].checks.length} checks · findings only, no grade`
                        : `${engines[e.key].checks.length} checks · no result`
                    : `${engines[e.key].checks.length} checks`}
                </p>
              </div>
            );
          })}
          <div className="wb-cell wb-wall">
            <p className="wb-label">Synthesis</p>
            <p className="wb-figure">{`${registry.checks.length} checks`}</p>
            <p className="wb-note">
              {phase === 'done'
                ? `${synthesisPass} passed${synthesisSkip ? ` · ${synthesisSkip} skipped` : ''}`
                : 'Checks that the report itself ran and stayed coherent.'}
            </p>
          </div>
        </div>
      </div>

      <div className="rpt-checks">
        <div className="rpt-checks-head">
          <h3 className="wb-h3" id="eg-findings-h">
            {tabHeading}
          </h3>
          <p className="wb-note">{tabSub}</p>
        </div>

        <div className="wb-toolbar">
          <div className="wb-filter-group" role="group" aria-label="Select report check set">
            {tabs.map((t) => (
              <button
                key={t.value}
                type="button"
                className="wb-tab"
                aria-pressed={tab === t.value}
                onClick={() => {
                  onTab(t.value);
                  setFilter('all');
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {phase === 'done' && (
            <div className="wb-filter-group" role="group" aria-label="Filter visible checks">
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
          )}
        </div>

        <p className="wb-label" role="status" aria-live="polite">
          {`Showing ${visibleChecks.length} of ${activeList.length} ${tab === 'synthesis' ? 'synthesis' : tabHeading.toLowerCase()} checks.`}
        </p>

        <div className="wb-table-wrap" data-scroll-region={`${tabHeading} checks`}>
          <table className="wb-table">
            <caption className="sr-only">
              {`${tabHeading} checks in the design-intelligence report.`}
            </caption>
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
                    {filter === 'work' ? 'Nothing here needs work.' : 'No checks in this view.'}
                  </td>
                </tr>
              ) : (
                visibleChecks.map((c) => {
                  const outcome = phase === 'done' ? currentOutcomes[c.id] : undefined;
                  const state = phase === 'done' && outcome ? outcome.status : undefined;
                  return (
                    <tr key={c.id}>
                      <th scope="row">
                        <div className="rpt-check-cell">
                          <span className="wb-mono">{c.id}</span>
                          <span>{c.label}</span>
                        </div>
                      </th>
                      <td>{groupLabelOf.get(c.group) ?? c.group}</td>
                      <td>
                        <div className="rpt-detail-stack">
                          <span>{outcome?.detail ? display(outcome.detail) : c.item}</span>
                          <span className="wb-note">{`Passes when: ${c.pass}`}</span>
                          {outcome && (
                            <span className="wb-mono">{`${current.registry.machine} · ${c.id}`}</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="rpt-outcome" data-outcome={state}>
                          <span className="rpt-dot" data-outcome={state} aria-hidden="true" />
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
      </div>
    </div>
  );
}

export function ReportForm({
  initialUrl,
  registry,
  engines,
}: {
  initialUrl: string;
  registry: RegistryView;
  engines: Record<'score' | 'drift' | 'readiness', RegistryView>;
}) {
  const inputId = useId();
  const helperId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [url, setUrl] = useState(initialUrl);
  const [tab, setTab] = useState<Tab>('synthesis');
  const [refused, setRefused] = useState<string | null>(null);
  const { phase, result, scanned, error, when, run } = useEngineRun<ReportResponse>('/api/report', 'report engine');

  const start = (target: string) => {
    const u = normalizeUrl(target);
    if (!u) return;
    void run(u, { url: u }).then((data) => {
      if (data) setTab('score');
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

  const r = result;
  const host = scanned ? hostOf(scanned) : '';
  const live = !refused ? checkUrl(url, 'page') : null;
  const busy = phase === 'running';

  const noContractReport =
    phase === 'done' && !!r && (
      r.noContract === true ||
      [r.score, r.drift, r.readiness].some((s) => s?.ok && isNoContract(s))
    );

  // Where to begin: the engine with the lowest score, since its share of the
  // combined score has the most room to move.
  const weakest =
    phase === 'done' && r
      ? ENGINES.filter((e) => r[e.key]?.ok && typeof r[e.key]?.score === 'number').sort(
          (a, b) => (r[a.key]!.score as number) - (r[b.key]!.score as number),
        )[0]
      : undefined;
  const weakSub = weakest ? r?.[weakest.key] : undefined;
  const startNode =
    weakest && weakSub ? (
      <div className="rpt-start">
        <p className="wb-label">Start here</p>
        <p className="wb-prose">
          <strong>{`${weakest.name} · ${weakSub.grade} ${fmtScore(weakSub.score as number)}`}</strong>
          {`. The lowest of the three: ${weakSub.fail ?? 0} of ${weakSub.total ?? 0} checks fail.`}
        </p>
        <button
          type="button"
          className="wb-btn wb-btn--secondary"
          onClick={(e) => {
            // A press from the keyboard, reduced motion or Pause: jump, no glide.
            const still = e.detail === 0;
            setTab(weakest.key);
            window.setTimeout(
              () =>
                document
                  .getElementById('eg-findings-h')
                  ?.scrollIntoView({ block: 'start', behavior: still || isCalm() ? 'auto' : 'smooth' }),
              60,
            );
          }}
        >
          {`Open ${weakest.name.toLowerCase()} findings`}
        </button>
      </div>
    ) : undefined;

  return (
    <div className="rpt-bench">
      <form className="rpt-form" onSubmit={onSubmit} noValidate aria-busy={busy}>
        <div className="rpt-field">
          <label htmlFor={inputId} className="wb-label">
            URL to report on
          </label>
          <div className="rpt-input-row">
            <input
              ref={inputRef}
              id={inputId}
              className="wb-input rpt-input"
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
              placeholder="Any public URL, like example.com"
              readOnly={busy}
              aria-invalid={refused ? true : undefined}
              aria-describedby={helperId}
            />
            <button type="submit" className="wb-btn wb-btn--primary" aria-busy={busy} data-cuelume-press="sparkle">
              {busy ? 'Building' : 'Build the report'}
            </button>
          </div>
        </div>

        <p
          id={helperId}
          className={`wb-note${refused ? ' rpt-error-text' : ''}`}
          role={refused ? 'alert' : undefined}
        >
          {refused
            ? refused
            : live
              ? live.plain
              : 'Three engines run in parallel, a few seconds longer than one.'}
        </p>
      </form>

      <ReportReadout
        name="Report"
        registry={registry}
        engines={engines}
        result={r}
        phase={phase}
        target={host}
        tab={tab}
        onTab={setTab}
        noContractReport={noContractReport}
        verdict={
          r && phase === 'done' && !noContractReport && typeof r.compositeGrade === 'string' && typeof r.compositeScore === 'number'
            ? {
                score: r.compositeScore ?? 0,
                grade: r.compositeGrade ?? 'F',
                pass: r.totalPass ?? 0,
                warn: r.totalWarn ?? 0,
                fail: r.totalFail ?? 0,
                skip: r.totalSkip ?? 0,
                manual: r.totalManual ?? 0,
                total: r.totalChecks ?? 0,
              }
            : null
        }
        verdictNode={noContractReport && r ? <ReportNoContractSide url={scanned} result={r} /> : undefined}
        doneAnnouncement={noContractReport && r ? reportNoContractAnnouncement(r) : undefined}
        startNode={startNode}
        error={
          <>
            <p>
              <strong>{host || 'This URL'}</strong> could not be reported on.
            </p>
            <p>{error}</p>
          </>
        }
        errorText={error}
        metaLine={[
          `${r?.totalChecks ?? 0} checks across 3 engines on ${host}`,
          noContractReport ? 'No grade' : 'Contract present',
          stamp(when),
        ].filter(Boolean).join(' · ')}
        when={when}
        sharePath={scanned ? `/report?url=${encodeURIComponent(scanned)}` : ''}
        shareText={`Designesy report: ${host}`}
      />
    </div>
  );
}

export function ReportNextSteps({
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

  const withUrl = (route: string) => (target ? `${route}?url=${encodeURIComponent(target)}` : route);

  const items = [
    {
      href: withUrl('/score'),
      route: '/score',
      title: 'Open the full audit',
      desc: 'The score page puts all four engines on one dashboard, with every finding filterable.',
    },
    {
      href: withUrl('/monitor'),
      route: '/monitor',
      title: 'Watch the drift share',
      desc: 'Monitor re-runs the drift radar and compares each run with your first.',
    },
    {
      href: withUrl('/guardrails'),
      route: '/guardrails',
      title: 'Fix the readiness share',
      desc: 'Guardrails writes the DESIGN.md and DTCG tokens an agent looks for.',
    },
    {
      href: '/contracts/report',
      route: '/contracts/report',
      title: 'Read the report contract',
      desc: `Contract ${contractVersion} (${contractStatus}): the weighting formula and synthesis checks behind this tool.`,
    },
  ];

  return (
    <div className="wb-grid-4">
      {items.map((item, idx) => (
        <div key={item.route} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
          <p className="wb-mono rpt-path">{item.route}</p>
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
