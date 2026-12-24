import { NO_CONTRACT_EYEBROW, NO_CONTRACT_TITLE, noContractAction, noContractFound } from '../score/verdict';
import { compareNoContractReason } from '../lib/compare-copy';

/**
 * The side column for a Compare run with no contract: no grade, no score, no
 * scale marker. It states the reason and the counts, names the site's own
 * DESIGN.md on side A when the engine found one, and offers the contract run.
 * The 8 compare findings themselves are listed by the Findings section below
 * the instrument. Kept free of hooks and client-only imports so the gates can
 * render it on the server and assert on the markup.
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
      <span className="eg-label">{NO_CONTRACT_EYEBROW}</span>
      <p className="eg-side-note"><b>{NO_CONTRACT_TITLE}</b></p>
      <p className="eg-side-note">{compareNoContractReason(result.total ?? 0)}</p>
      {found && (
        <p className="eg-side-note">{`${found} Add it above and compare again to run contract mode.`}</p>
      )}
      <p className="eg-side-note">{counts}</p>
      <a className="score-action-btn" href={action.href} data-cuelume-press="tick">{action.label}</a>
    </>
  );
}
