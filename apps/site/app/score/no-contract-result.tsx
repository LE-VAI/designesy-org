import type { Ref } from 'react';
import {
  NO_CONTRACT_EYEBROW,
  NO_CONTRACT_TITLE,
  STATUS_LABEL,
  categoryLabel,
  noContractAction,
  noContractFound,
  noContractReason,
  statusCount,
  statusCountWords,
} from './verdict';

/**
 * The answer for a site other than designesy.org that sent no contract
 * (engine 2.0.0, lib/own-contract/no-contract.ts): the baseline checks as
 * findings, with no grade, no score, no ring, no /100 and no category scores.
 * It takes the result card's place and offers the next step, the contract run
 * at /score/contract (against the site's own DESIGN.md when it publishes one).
 *
 * Kept free of hooks and client-only imports so scripts/check-score-verdict.mjs
 * can render it on the server and assert on the markup.
 */

export type NoContractCheck = {
  id: string;
  item: string;
  category: string;
  status: 'PASS' | 'FAIL' | 'WARN' | 'SKIP' | 'MANUAL' | string;
  detail: string;
  remediation?: string;
};

export type NoContractBodyLike = {
  mode?: string;
  total?: number;
  pass?: number;
  warn?: number;
  fail?: number;
  skip?: number;
  manual?: number;
  pageNote?: { code: string; detail: string } | null;
  designMd?: { url: string; found: boolean; usable: boolean; bytes?: number | null; detail?: string } | null;
  checks?: NoContractCheck[];
};

const ORDER: Record<string, number> = { FAIL: 0, WARN: 1, MANUAL: 2, SKIP: 3, PASS: 4 };

export function NoContractResult({
  url,
  result,
  titleRef,
  variant = 'full',
  onAudit,
  auditStatus = 'idle',
  auditError = null,
}: {
  url: string;
  result: NoContractBodyLike;
  /** Focus lands here when the run ends, as it does on the graded verdict line. */
  titleRef?: Ref<HTMLParagraphElement>;
  variant?: 'full' | 'compact';
  /** Run the browser audit for this site: resolves the browser checks as findings only. */
  onAudit?: () => void;
  auditStatus?: 'idle' | 'loading' | 'ok' | 'error';
  auditError?: string | null;
}) {
  const action = noContractAction(result, url);
  const found = noContractFound(result);
  const checks = [...(result.checks ?? [])].sort(
    (a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9),
  );
  const counts = [
    statusCount('PASS', result.pass ?? 0),
    statusCount('FAIL', result.fail ?? 0),
    statusCount('WARN', result.warn ?? 0),
    statusCount('MANUAL', result.manual ?? 0),
    statusCount('SKIP', result.skip ?? 0),
  ];
  // statusCountWords stays referenced for tiles that set the number apart.
  void statusCountWords;

  return (
    <div className="score-hero-card nc-card" role="group" aria-labelledby="nc-title">
      <p className="score-empty-run-eyebrow">{NO_CONTRACT_EYEBROW}</p>
      <p id="nc-title" className="score-empty-run-title" tabIndex={-1} ref={titleRef}>
        {NO_CONTRACT_TITLE}
      </p>
      <p className="score-empty-run-reason">{noContractReason(result)}</p>
      {found && (
        <p className="nc-found">
          {found}
          {result.designMd?.usable
            ? ' Score the page against it below.'
            : ' Add your contract below to score the page.'}
        </p>
      )}
      <p className="nc-counts">
        <b>{result.total ?? 0}</b> baseline findings: {counts.join(' · ')}
      </p>
      <div className="nc-actions">
        <a className="score-action-btn" href={action.href} data-cuelume-press="tick">
          {action.label}
        </a>
        {onAudit && (
          <button
            type="button"
            className="score-action-btn score-audit-btn"
            onClick={onAudit}
            disabled={auditStatus === 'loading'}
            data-cuelume-press="tick"
            title="Run the browser audit: Core Web Vitals (LCP/INP/CLS) via PageSpeed Insights, plus responsive overflow and sound toggle when a browser is enabled. Findings only: no contract, so no grade."
          >
            {auditStatus === 'loading'
              ? 'Running browser audit…'
              : auditStatus === 'ok'
                ? 'Audit complete'
                : auditStatus === 'error'
                  ? 'Audit failed · retry'
                  : 'Run full browser audit'}
          </button>
        )}
      </div>
      {onAudit && (
        <p className="nc-audit-note">The browser audit resolves the browser checks on this page as findings. With no contract there is no score and no grade.</p>
      )}
      {auditStatus === 'error' && auditError && (
        <p className="score-audit-error" role="alert">{auditError}</p>
      )}
      {checks.length > 0 && (
        <ul className="nc-findings" aria-label="Baseline findings">
          {checks.map((c) => (
            <li key={c.id} className={`nc-finding is-${c.status.toLowerCase()}`}>
              <div className="nc-finding-head">
                <span className={`score-card-status-pill is-${c.status.toLowerCase()}`}>
                  {STATUS_LABEL[c.status] || c.status}
                </span>
                <span className="nc-finding-id">{c.id}</span>
                <span className="nc-finding-cat">{categoryLabel(c.category)}</span>
                <span className="nc-finding-item">{c.item}</span>
              </div>
              {variant === 'full' && <p className="nc-finding-detail">{c.detail}</p>}
              {variant === 'full' && c.remediation && (c.status === 'FAIL' || c.status === 'WARN') && (
                <p className="nc-finding-fix">
                  <b>How to fix this:</b> {c.remediation}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {url && (
        <p className="nc-url">
          <span className="score-url-dot is-off" aria-hidden="true" />
          {url}
        </p>
      )}
    </div>
  );
}
