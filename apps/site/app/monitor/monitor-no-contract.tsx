import { NO_CONTRACT_EYEBROW, NO_CONTRACT_TITLE, noContractAction, noContractFound } from '../score/verdict';
import { monitorNoContractReason } from '../lib/monitor-copy';

/**
 * The readout column for a drift monitor run with no contract: no grade, no
 * score, no scale marker. It states the reason and the counts, names the
 * site's own DESIGN.md when the engine found one, and offers the contract run.
 * The monitor and drift findings themselves are listed in the check tables
 * below. Kept free of hooks and client-only imports so the gates can render
 * it on the server and assert on the markup.
 */

export type MonitorNoContractResult = {
  mode?: string;
  total?: number;
  fail?: number;
  warn?: number;
  skip?: number;
  driftChecks?: { status: string }[];
  designMd?: { url: string; found: boolean; usable: boolean; bytes?: number | null; detail?: string } | null;
  unreachable?: boolean;
  unreachableDetail?: string;
};

export function MonitorNoContractSide({ url, result }: { url: string; result: MonitorNoContractResult }) {
  const action = noContractAction(result, url);
  const found = noContractFound(result);
  const driftTotal = result.driftChecks?.length ?? 0;
  const counts = [
    `${result.total ?? 0} monitor ${result.total === 1 ? 'finding' : 'findings'}`,
    result.fail ? `${result.fail} failed` : '',
    result.warn ? `${result.warn} ${result.warn === 1 ? 'needs' : 'need'} work` : '',
    result.skip ? `${result.skip} ${result.skip === 1 ? 'does' : 'do'} not apply` : '',
    driftTotal ? `${driftTotal} drift ${driftTotal === 1 ? 'finding' : 'findings'}` : '',
  ].filter(Boolean).join(' · ');

  return (
    <>
      <p className="wb-label">{NO_CONTRACT_EYEBROW}</p>
      <h3 className="wb-h3">{NO_CONTRACT_TITLE}</h3>
      <p className="wb-prose">
        {result.unreachable
          ? result.unreachableDetail || monitorNoContractReason(result.total ?? 0, driftTotal)
          : monitorNoContractReason(result.total ?? 0, driftTotal)}
      </p>
      {found && (
        <p className="wb-prose">{`${found} Add it above and watch again to run contract mode.`}</p>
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
