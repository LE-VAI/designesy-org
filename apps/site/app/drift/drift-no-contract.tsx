import { NO_CONTRACT_EYEBROW, NO_CONTRACT_TITLE, noContractAction, noContractFound } from '../score/verdict';
import { driftNoContractReason } from '../lib/drift-copy';

/**
 * The readout column for a Drift Radar run with no contract: no grade, no score,
 * no scale marker. It states the reason and the counts, names the site's own
 * DESIGN.md when the engine found one, and offers the contract run. The 12
 * drift findings themselves are listed in the check table below. Kept free of
 * hooks and client-only imports so the gates can render it on the server and
 * assert on the markup.
 */

export type DriftNoContractResult = {
  mode?: string;
  total?: number;
  fail?: number;
  warn?: number;
  skip?: number;
  designMd?: { url: string; found: boolean; usable: boolean; bytes?: number | null; detail?: string } | null;
  unreachable?: boolean;
  unreachableDetail?: string;
};

export function DriftNoContractSide({ url, result }: { url: string; result: DriftNoContractResult }) {
  const action = noContractAction(result, url);
  const found = noContractFound(result);
  const counts = [
    `${result.total ?? 0} drift ${result.total === 1 ? 'finding' : 'findings'}`,
    result.fail ? `${result.fail} failed` : '',
    result.warn ? `${result.warn} ${result.warn === 1 ? 'needs' : 'need'} work` : '',
    result.skip ? `${result.skip} ${result.skip === 1 ? 'does' : 'do'} not apply` : '',
  ].filter(Boolean).join(' · ');

  return (
    <>
      <p className="wb-label">{NO_CONTRACT_EYEBROW}</p>
      <h3 className="wb-h3">{NO_CONTRACT_TITLE}</h3>
      <p className="wb-prose">
        {result.unreachable
          ? result.unreachableDetail || driftNoContractReason(result.total ?? 0)
          : driftNoContractReason(result.total ?? 0)}
      </p>
      {found && (
        <p className="wb-prose">{`${found} Add it above and scan again to run contract mode.`}</p>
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
