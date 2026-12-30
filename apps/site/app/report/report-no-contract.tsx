import {
  NO_CONTRACT_EYEBROW,
  NO_CONTRACT_TITLE,
  noContractAction,
  noContractFound,
  statusCount,
} from '../score/verdict';

/**
 * The readout column for a Report run with no contract: no grade, no score, no
 * scale marker. A site other than designesy.org that sends no contract gets
 * the baseline, drift and readiness checks as findings from all three engines
 * (engine 2.0.0 rule, C1 stage 1 and stage 2), and the synthesis has no
 * combined grade to compute. It states the reason and the counts, names the
 * site's own DESIGN.md when an engine found one, and offers the contract run.
 * Kept free of hooks and client-only imports so scripts/check-c1-cleanup.mjs
 * can render it on the server and assert on the markup.
 */

export type ReportNoContractEngine = {
  ok?: boolean;
  mode?: string;
  total?: number;
  pass?: number;
  warn?: number;
  fail?: number;
  skip?: number;
  manual?: number;
  designMd?: { url: string; found: boolean; usable: boolean; bytes?: number | null; detail?: string } | null;
};

export type ReportNoContractResult = {
  ok?: boolean;
  noContract?: boolean;
  url?: string;
  score?: ReportNoContractEngine | null;
  drift?: ReportNoContractEngine | null;
  readiness?: ReportNoContractEngine | null;
  totalChecks?: number;
  totalPass?: number;
  totalWarn?: number;
  totalFail?: number;
  totalSkip?: number;
  totalManual?: number;
};

/** The DESIGN.md any engine found for the site. */
function designMdOf(r: ReportNoContractResult) {
  for (const sub of [r.score, r.drift, r.readiness]) {
    if (sub?.designMd?.found) return sub.designMd;
  }
  return null;
}

/** The sentence under "No contract, so no grade" on the report readout column. */
export function reportNoContractReason(r: ReportNoContractResult): string {
  return `Designesy grades a site against its design contract, and none was sent, so the ${r.totalChecks ?? 0} baseline, drift and readiness checks below are findings, with no score and no grade.`;
}

/** What the report's live region reads for this answer. */
export function reportNoContractAnnouncement(r: ReportNoContractResult): string {
  const parts = [
    r.totalFail ? statusCount('FAIL', r.totalFail) : '',
    r.totalWarn ? statusCount('WARN', r.totalWarn) : '',
  ].filter(Boolean);
  return `${NO_CONTRACT_TITLE}. ${r.totalChecks ?? 0} findings${parts.length ? `: ${parts.join(', ')}` : ', none failed'}.`;
}

export function ReportNoContractSide({ url, result }: { url: string; result: ReportNoContractResult }) {
  const designMd = designMdOf(result);
  const action = noContractAction({ designMd }, url);
  const found = noContractFound({ designMd });
  const counts = [
    statusCount('PASS', result.totalPass ?? 0),
    statusCount('FAIL', result.totalFail ?? 0),
    statusCount('WARN', result.totalWarn ?? 0),
    statusCount('MANUAL', result.totalManual ?? 0),
    statusCount('SKIP', result.totalSkip ?? 0),
  ].join(' · ');

  return (
    <>
      <p className="wb-label">{NO_CONTRACT_EYEBROW}</p>
      <h3 className="wb-h3">{NO_CONTRACT_TITLE}</h3>
      <p className="wb-prose">{reportNoContractReason(result)}</p>
      {found && (
        <p className="wb-prose">{`${found} Score the page against it to get a grade.`}</p>
      )}
      <p className="wb-note">{counts}</p>
      <div className="wb-actions">
        <a className="wb-btn wb-btn--secondary" href={action.href} data-cuelume-press="tick">
          {action.label}
        </a>
      </div>
    </>
  );
}
