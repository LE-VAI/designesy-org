'use client';


import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { EngineBar } from '../../lib/engine/command-bar';
import { ShareButton } from '../../lib/share-button';
import { ReviewPrompt } from '../../lib/review-prompt';
import { CONTRACT_VERSION } from '../../lib/design-system-contract';
import {
  isEmptyRun,
  emptyRunReason,
  resultAnnouncement,
  categoryLabel,
  fmtScore,
  fmtCategory,
  scopeLabel,
  statusCount,
  verdictLine,
  STATUS_LABEL,
  RUN_UNREACHABLE,
  runStopped,
  isNoContract,
  noContractAnnouncement,
} from '../verdict';
import { ResultReadout, ResultScale, CategoryList } from '../result-parts';
import { ScoreEmptyRun } from '../score-empty-run';
import { NoContractResult } from '../no-contract-result';
type CheckResult = {
  id: string;
  item: string;
  category: string;
  status: 'PASS' | 'FAIL' | 'WARN' | 'SKIP' | 'MANUAL';
  detail: string;
  remediation?: string;
};

type CategoryScore = {
  score: number | null;
  weight: number;
  pass: number;
  fail: number;
  warn: number;
  skip: number;
  manual?: number;
};

type SlopFinding = {
  id: string;
  label: string;
  severity: number;
  instances: number;
  evidence: string[];
  deduction: number;
};

type SlopResult = {
  total: number;
  findings: SlopFinding[];
  convergences: string | null;
};

type ScoreResponse = {
  ok: boolean;
  /** Engine 2.0.0: 'no-contract' carries the baseline findings and no grade. */
  mode?: string;
  pageNote?: { code: string; detail: string } | null;
  designMd?: { url: string; found: boolean; usable: boolean; bytes: number | null; detail: string } | null;
  /** null when the target could not be read: there is no score to report. */
  score?: number | null;
  grade?: string | null;
  unreachable?: boolean;
  unreachableDetail?: string;
  pass?: number;
  fail?: number;
  warn?: number;
  skip?: number;
  manual?: number;
  total?: number;
  scope?: 'contract' | 'universal';
  a11yFloorApplied?: boolean;
  hardFailCeilingApplied?: boolean;
  hardFailCeilingReason?: string | null;
  categoryScores?: Record<string, CategoryScore>;
  checks?: CheckResult[];
  tokensExtracted?: number;
  slop?: SlopResult;
  error?: string;
};

// idle: no address in the link, so nothing has run and nothing has failed.
type Status = 'idle' | 'loading' | 'ok' | 'error';

const STATUS_ORDER: Record<string, number> = { FAIL: 0, WARN: 1, MANUAL: 2, SKIP: 3, PASS: 4 };

function normalizeInput(input: string): string {
  let clean = input.trim();
  if (!clean) return '';
  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean}`;
  }
  return clean;
}

export function ScoreReport({ initialUrl = '' }: { initialUrl?: string } = {}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>(initialUrl ? 'loading' : 'idle');
  // The address typed into the empty page's URL bar.
  const [draft, setDraft] = useState('');
  const [result, setResult] = useState<ScoreResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scoredUrl, setScoredUrl] = useState('');
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  // Bumped by "Try again" on the failure and empty-run states, to run again.
  const [attempt, setAttempt] = useState(0);
  // What the polite region says. It starts empty and is written after the
  // page has painted (below), so the loading line arrives as a change.
  const [liveText, setLiveText] = useState('');
  const retry = () => setAttempt((a) => a + 1);

  useEffect(() => {
    // No address: the empty state asks for one (nothing ran, so nothing failed;
    // it used to read "Score failed" with a "Try again" that had nothing to
    // retry, live audit 2026-10-11, V09).
    if (!initialUrl) {
      setStatus('idle');
      return;
    }

    const normalized = normalizeInput(initialUrl);

    // Each way a run can end without a result says what happened in plain
    // words (verdict.ts). The browser's own text ("Failed to fetch", a JSON
    // parse error) is never shown (V10); the engine's reason, when it gives
    // one, is.
    const fail = (message: string) => {
      setError(message);
      setStatus('error');
    };

    async function runScore() {
      setStatus('loading');
      setError(null);
      let res: Response;
      try {
        res = await fetch('/api/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: normalized, format: 'designesy' }),
        });
      } catch {
        fail(RUN_UNREACHABLE);
        return;
      }

      let data: ScoreResponse;
      try {
        data = (await res.json()) as ScoreResponse;
      } catch {
        fail(runStopped(res.status));
        return;
      }

      if (!res.ok || !data?.ok) {
        fail(data?.error || runStopped(res.ok ? undefined : res.status));
        return;
      }

      setResult(data);
      setScoredUrl(normalized);
      setStatus('ok');
    }

    runScore();
  }, [initialUrl, attempt]);

  // Group checks by category
  const checksByCategory = useMemo(() => {
    if (!result?.checks) return [];
    const map = new Map<string, CheckResult[]>();
    for (const check of result.checks) {
      const cat = check.category;
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(check);
    }
    // Sort categories by weight (heaviest first)
    return Array.from(map.entries())
      .map(([key, checks]) => {
        const catScore = result.categoryScores?.[key];
        const sortedChecks = [...checks].sort(
          (a, b) => (STATUS_ORDER[a.status] ?? 4) - (STATUS_ORDER[b.status] ?? 4)
        );
        return {
          key,
          label: categoryLabel(key),
          score: catScore?.score ?? null,
          weight: catScore?.weight ?? 0,
          pass: catScore?.pass ?? 0,
          fail: catScore?.fail ?? 0,
          warn: catScore?.warn ?? 0,
          skip: catScore?.skip ?? 0,
          manual: catScore?.manual ?? 0,
          checks: sortedChecks,
        };
      })
      .sort((a, b) => b.weight - a.weight);
  }, [result?.checks, result?.categoryScores]);

  // One polite region carries the run from first paint to its end: the
  // loading line, then the failure. The loading region used to unmount with
  // the run, and a region mounted with its text already in it is not reliably
  // read, so the failure was never announced (WCAG 4.1.3). The run starts on
  // page load, not on a press, so it waits its turn rather than cutting into
  // the page being read. Its key keeps the one node across the two branches
  // below; the visible error block stays out of it, so the failure is read
  // once and without the block's link.
  // A run that read nothing is not a score: the same empty-run card the score
  // form shows, never a grade. The report used to default a missing score to 0
  // and a missing grade to F, so a site that refused the fetch read "F 0.0%".
  // Engine 2.0.0: an answered run with no contract has total 18 and no grade,
  // so it is its own outcome, checked before the empty-run card and the graded card.
  const noContract = status === 'ok' && !!result && isNoContract(result) && !isEmptyRun(result);
  const emptyRun = status === 'ok' && !!result && !noContract && (isEmptyRun(result) || result.score == null || !result.grade);
  // A screen reader announces a change to a live region, never the text it
  // was mounted with: the page starts loading, so the loading line was in the
  // region from the server render and was never read, and on success the
  // region unmounted, so a finished report was silent while focus stayed on
  // the page body. The region now renders empty, every message is written
  // into it once the page has painted, and it stays mounted on success too,
  // where it reads the result (focus is left alone, so nothing is said twice).
  const message =
    status === 'idle'
      ? ''
      : status === 'loading'
        ? `Checking ${initialUrl}…`
        : status === 'error'
          ? `Score failed. ${error ?? ''}`
          : noContract && result
            ? noContractAnnouncement(result)
            : emptyRun && result
              ? `Could not read this site. ${emptyRunReason(result, scoredUrl)}`
              : result
                ? resultAnnouncement(result)
                : '';
  useEffect(() => {
    const id = window.setTimeout(() => setLiveText(message), 150);
    return () => window.clearTimeout(id);
  }, [message]);
  const live = (
    <p key="live" className="sr-only" role="status" aria-live="polite">
      {liveText}
    </p>
  );

  // No address in the link: nothing ran, so the page asks for one in the
  // site's URL bar, and the report runs once the address is in its link.
  if (status === 'idle') {
    return (
      <>
      {live}
      <div key="idle" className="report-start">
        <h2>Name a site to report on</h2>
        <p>
          The report runs on the address in its link. Enter one and the run starts here.
        </p>
        <EngineBar
          fields={[{ value: draft, onChange: setDraft, label: 'Site URL to report on', placeholder: 'Any public URL, like example.com' }]}
          onSubmit={() => router.push(`/score/report?url=${encodeURIComponent(draft.trim())}`)}
          busy={false}
          go="Open the report"
          goBusy="Opening"
          note="No login. The engine fetches the page itself."
        />
      </div>
      </>
    );
  }

  if (status === 'loading') {
    return (
      <>
      {live}
      <div key="loading" className="report-loading">
        {/* Hero skeleton: grade circle + score number + meta lines */}
        <div className="report-skel-hero">
          <div className="report-skel-circle" aria-hidden="true" />
          <div className="report-skel-hero-meta">
            <div className="report-skel-line report-skel-line--lg" aria-hidden="true" />
            <div className="report-skel-line report-skel-line--md" aria-hidden="true" />
            <div className="report-skel-line report-skel-line--sm" aria-hidden="true" />
          </div>
        </div>
        {/* Category nav skeleton: row of chips */}
        <div className="report-skel-nav" aria-hidden="true">
          <div className="report-skel-chip" />
          <div className="report-skel-chip" />
          <div className="report-skel-chip" />
          <div className="report-skel-chip" />
          <div className="report-skel-chip" />
        </div>
        {/* Section skeleton: header bar + check rows */}
        <div className="report-skel-section" aria-hidden="true">
          <div className="report-skel-section-header" />
          <div className="report-skel-row" />
          <div className="report-skel-row" />
          <div className="report-skel-row" />
          <div className="report-skel-row" />
        </div>
        <div className="report-skel-section" aria-hidden="true">
          <div className="report-skel-section-header" />
          <div className="report-skel-row" />
          <div className="report-skel-row" />
          <div className="report-skel-row" />
        </div>
      </div>
      </>
    );
  }

  if (status === 'error') {
    return (
      <>
      {live}
      <div key="error" className="report-error">
        <h2>Score failed</h2>
        <p>{error}</p>
        <div className="report-error-actions">
          <button type="button" className="score-action-btn" onClick={retry} data-cuelume-press="tick">
            Try again
          </button>
          <Link href="/score" className="score-action-btn">
            Score a site →
          </Link>
        </div>
      </div>
      </>
    );
  }

  if (!result) return null;

  // No contract, no grade: the baseline findings and the contract run action.
  if (noContract) {
    return (
      <>
      {live}
      <div key="no-contract" className="report-no-contract">
        <NoContractResult url={scoredUrl} result={result} />
      </div>
      </>
    );
  }

  if (emptyRun || result.score == null || !result.grade) {
    return (
      <>
      {live}
      <div key="empty" className="report-empty">
        <ScoreEmptyRun url={scoredUrl} reason={emptyRunReason(result, scoredUrl)} onRetry={retry} />
      </div>
      </>
    );
  }

  const score = result.score;
  const grade = result.grade;
  const total = result.total ?? 0;
  const scored = (result.pass ?? 0) + (result.warn ?? 0) + (result.fail ?? 0);

  return (
    <>
    {live}
    <div key="report" className="report">
      {/* ── RESULT: the readout and grade
          scale, the verdict, the meta line, and one category list. A row opens
          that category's checks below; selected again, every section shows. ── */}
      <section className="report-result rs" aria-label="Result">
        <div className="rs-layout">
          <div className="rs-side">
            <div className="rs-head">
              <ResultReadout grade={grade} score={score} />
              <ResultScale score={score} />
            </div>
            <p className="score-verdict-line">{verdictLine(result)}</p>
            <div className="score-site-url">
              <span className="score-url-dot" />
              <span className="score-url-text">{scoredUrl}</span>
              <span className="score-scope-badge">{scopeLabel(result.scope)}</span>
            </div>
            <p className="score-scored-line">
              {scored} of {total} checks scored · design system contract {CONTRACT_VERSION}
            </p>
            {result.a11yFloorApplied && (
              <p className="report-hero-floor">Accessibility floor applied: the score is capped at 70.0 /100.</p>
            )}
          </div>
          {result.categoryScores && (
            <CategoryList
              scores={result.categoryScores}
              selected={expandedCategory}
              onSelect={(k) => setExpandedCategory(expandedCategory === k ? null : k)}
            />
          )}
        </div>
      </section>

      {/* ── HARD-FAIL CEILING ── */}
      {result.hardFailCeilingApplied && (
        <div className="report-hard-fail">
          <p>
            <strong>Hard-fail ceiling applied:</strong> {result.hardFailCeilingReason || 'A critical check failed, capping the overall score.'}
          </p>
        </div>
      )}

      {/* ── SLOP FINDINGS ── */}
      {result.slop && result.slop.total > 0 && (
        <div className="report-slop">
          <h2 className="report-slop-title">
            Anti-slop deduction: −{result.slop.total} point{result.slop.total !== 1 ? 's' : ''}
          </h2>
          {result.slop.convergences && (
            <p className="report-slop-convergence">{result.slop.convergences}</p>
          )}
          <div className="report-slop-findings">
            {result.slop.findings.map((finding) => (
              <div key={finding.id} className="report-slop-finding">
                <div className="report-slop-finding-header">
                  <span className="report-slop-finding-id">{finding.id}</span>
                  <span className="report-slop-finding-label">{finding.label}</span>
                  <span className="report-slop-finding-deduction">
                    −{finding.deduction} pt{finding.deduction !== 1 ? 's' : ''}
                  </span>
                </div>
                {finding.evidence.length > 0 && (
                  <p className="report-slop-finding-evidence">
                    {finding.evidence.join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── PER-CATEGORY SECTIONS ── */}
      {checksByCategory.map((cat) => {
        const isExpanded = expandedCategory === cat.key || expandedCategory === null;
        return (
          <section
            key={cat.key}
            id={`report-${cat.key}`}
            className={`report-section${isExpanded ? ' expanded' : ''}`}
          >
            <div className="report-section-header">
              <h2 className="report-section-title">
                {cat.label}
                {cat.score !== null && (
                  <span className="report-section-score">{fmtCategory(cat.score)}</span>
                )}
              </h2>
              <div className="report-section-meta">
                <span className="report-section-weight">
                  Weight {cat.weight}
                </span>
                <span className="report-section-counts">
                  {[
                    statusCount('PASS', cat.pass),
                    cat.warn ? statusCount('WARN', cat.warn) : '',
                    cat.fail ? statusCount('FAIL', cat.fail) : '',
                    cat.manual ? statusCount('MANUAL', cat.manual) : '',
                    cat.skip ? statusCount('SKIP', cat.skip) : '',
                  ].filter(Boolean).join(' · ')}
                </span>
              </div>
            </div>

            <div className="report-check-list">
              {cat.checks
                .filter((c) => c.status !== 'SKIP' && c.status !== 'MANUAL')
                .map((check) => (
                  <details
                    key={check.id}
                    className={`report-check report-check--${check.status.toLowerCase()}`}
                  >
                    <summary className="report-check-summary">
                      <span
                        className={`report-check-status report-check-status--${check.status.toLowerCase()}`}
                      >
                        {STATUS_LABEL[check.status] || check.status}
                      </span>
                      <span className="report-check-id">{check.id}</span>
                      <span className="report-check-item">{check.item}</span>
                      <span className="report-check-detail">{check.detail}</span>
                    </summary>
                    {check.remediation && (
                      <div className="report-check-remediation">
                        <strong>Fix:</strong> {check.remediation}
                      </div>
                    )}
                  </details>
                ))}
            </div>

            {cat.checks.some((c) => c.status === 'MANUAL') && (
              <details className="report-skipped">
                <summary>
                  {statusCount('MANUAL', cat.checks.filter((c) => c.status === 'MANUAL').length)}
                </summary>
                <div className="report-check-list">
                  {cat.checks
                    .filter((c) => c.status === 'MANUAL')
                    .map((check) => (
                      <div
                        key={check.id}
                        className="report-check report-check--manual"
                      >
                        <span className="report-check-status report-check-status--manual">
                          {STATUS_LABEL.MANUAL}
                        </span>
                        <span className="report-check-id">{check.id}</span>
                        <span className="report-check-item">{check.item}</span>
                        <span className="report-check-detail">
                          {check.detail}
                        </span>
                      </div>
                    ))}
                </div>
              </details>
            )}
            {cat.checks.some((c) => c.status === 'SKIP') && (
              <details className="report-skipped">
                <summary>
                  {statusCount('SKIP', cat.checks.filter((c) => c.status === 'SKIP').length)}
                </summary>
                <div className="report-check-list">
                  {cat.checks
                    .filter((c) => c.status === 'SKIP')
                    .map((check) => (
                      <div
                        key={check.id}
                        className="report-check report-check--skip"
                      >
                        <span className="report-check-status report-check-status--skip">
                          {STATUS_LABEL.SKIP}
                        </span>
                        <span className="report-check-id">{check.id}</span>
                        <span className="report-check-item">{check.item}</span>
                        <span className="report-check-detail">
                          {check.detail}
                        </span>
                      </div>
                    ))}
                </div>
              </details>
            )}
          </section>
        );
      })}

      {/* ── FOOTER ACTIONS ── */}
      <div className="report-footer">
        <div className="report-actions">
          <Link
            href={`/score?url=${encodeURIComponent(scoredUrl)}`}
            className="score-action-btn"
          >
            Re-score ↻
          </Link>
          <Link
            href="/score"
            className="score-action-btn"
          >
            Score another site →
          </Link>
          <ShareButton
            url={`/score/report?url=${encodeURIComponent(scoredUrl)}`}
            text={result?.grade
              ? `Designesy contract score: Grade ${grade}, ${fmtScore(score)} /100 for ${scoredUrl}`
              : `Designesy design verification report for ${scoredUrl}`}
            label="Share this report"
            compact
          />
          <Link
            href="/methodology"
            className="score-action-btn"
            style={{ fontSize: '0.82rem', color: 'var(--muted-dim)' }}
          >
            How we score ↗
          </Link>
        </div>
        <p className="report-version">
          Report generated against design system contract {CONTRACT_VERSION} · {scored} of {total} checks scored
        </p>
        <p className="report-caveat" style={{ fontSize: 'var(--text-label)', color: 'var(--muted-dim)', lineHeight: 1.5, marginTop: '0.5rem', maxWidth: '64ch' }}>
          A high score means the site ships the contract primitives the engine
          can detect: token architecture, motion hygiene, accessibility,
          typography discipline. It does{' '}
          <strong style={{ color: 'var(--muted)' }}>not</strong> mean the
          design is good. Conformance &ne; quality. A site can pass every check and
          still be mediocre, or fail many and still be excellent. The score is a{' '}
          <em>calibration point</em> for your own judgment. See the{' '}
          <a href="/methodology#what-engine-measures" style={{ color: 'var(--signal-text)', textDecoration: 'underline', textDecorationThickness: '1px', textUnderlineOffset: '0.15em' }}>methodology</a>{' '}
          for what the engine can and cannot measure.
        </p>
        {/* After the caveat that the score calibrates judgment: a person can
            supply the judgment. One quiet line. */}
        <ReviewPrompt />
      </div>
    </div>
    </>
  );
}
