import { NO_CONTRACT_EYEBROW, NO_CONTRACT_TITLE, noContractAction, noContractFound } from '../score/verdict';
import { compareNoContractReason } from '../lib/compare-copy';

/**
 * The readout column for a Compare run with no contract: no grade, no score,
 * no scale marker. It states the reason and the counts, names the site's own
 * DESIGN.md on side A when the engine found one, and offers the contract run.
 * The 8 compare findings themselves are listed in the checks table below.
 * Kept free of hooks and client-only imports so the gates can render it on
 * the server and assert on the markup.
 */

export type CompareNoContractResult = {
  mode?: string;
  total?: number;
  fail?: number;
  warn?: number;
  skip?: number;
  designMd?: { url: string; found: boolean; usable: boolean; bytes?: number | null; detail?: string } | null;
};

export function CompareNoContractSide({ url, result }: { url: string; result: CompareNoContractResult }) {
  const action = noContractAction(result, url);
  const found = noContractFound(result);
  const counts = [
    `${result.total ?? 0} compare ${result.total === 1 ? 'finding' : 'findings'}`,
    result.fail ? `${result.fail} failed` : '',
    result.warn ? `${result.warn} ${result.warn === 1 ? 'needs' : 'need'} work` : '',
    result.skip ? `${result.skip} ${result.skip === 1 ? 'does' : 'do'} not apply` : '',
  ].filter(Boolean).join(' · ');

  return (
    <>
      <p className="wb-label">{NO_CONTRACT_EYEBROW}</p>
      <h3 className="wb-h3">{NO_CONTRACT_TITLE}</h3>
      <p className="wb-prose">{compareNoContractReason(result.total ?? 0)}</p>
      {found && (
        <p className="wb-prose">{`${found} Add it above and compare again to run contract mode.`}</p>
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
