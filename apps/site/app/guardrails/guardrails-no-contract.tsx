import { NO_CONTRACT_EYEBROW, NO_CONTRACT_TITLE, noContractAction, noContractFound } from '../score/verdict';
import { guardrailsNoContractReason } from '../lib/guardrails-copy';

/**
 * The side column for a Guardrails run with no contract: no grade, no score,
 * no scale marker. It states the reason and the counts, names the site's own
 * DESIGN.md when the engine found one, and offers the contract run. The six
 * files and the six emission findings are listed below the instrument. Kept
 * free of hooks and client-only imports so the gates can render it on the
 * server and assert on the markup.
 */

export type GuardrailsNoContractResult = {
  mode?: string;
  total?: number;
  fail?: number;
  warn?: number;
  designMd?: { url: string; found: boolean; usable: boolean; bytes?: number | null; detail?: string } | null;
  unreachable?: boolean;
  unreachableDetail?: string;
};

export function GuardrailsNoContractSide({ url, result }: { url: string; result: GuardrailsNoContractResult }) {
  const action = noContractAction(result, url);
  const found = noContractFound(result);
  const counts = [
    `${result.total ?? 0} emission ${result.total === 1 ? 'finding' : 'findings'}`,
    result.fail ? `${result.fail} failed` : '',
    result.warn ? `${result.warn} ${result.warn === 1 ? 'needs' : 'need'} work` : '',
  ].filter(Boolean).join(' · ');

  return (
    <>
      <span className="eg-label">{NO_CONTRACT_EYEBROW}</span>
      <p className="eg-side-note"><b>{NO_CONTRACT_TITLE}</b></p>
      <p className="eg-side-note">
        {result.unreachable
          ? result.unreachableDetail || guardrailsNoContractReason(result.total ?? 0)
          : guardrailsNoContractReason(result.total ?? 0)}
      </p>
      {found && (
        <p className="eg-side-note">{`${found} Add it above and emit again to run contract mode.`}</p>
      )}
      <p className="eg-side-note">{counts}</p>
      <a className="score-action-btn" href={action.href} data-cuelume-press="tick">{action.label}</a>
    </>
  );
}
