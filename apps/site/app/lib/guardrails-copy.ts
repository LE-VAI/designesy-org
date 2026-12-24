// Words for Guardrails without a contract (C1 stage 2).
//
// Designesy grades a guardrails run against a design contract only: an outside
// host that sends no contract gets the six emission checks (g01 to g06) and the
// six-file bundle as findings, with score and grade null (mode "no-contract").
// designesy.org stays Strict, and a supplied contract runs contract mode. Pure
// constants and builders with no imports, so Node's type stripping loads this
// file directly in the gates (the same title as NO_CONTRACT_TITLE in
// app/score/verdict.ts, pinned by the guardrails gate).

export const GUARDRAILS_NO_CONTRACT_TITLE = 'No contract, so no grade';

/** The API's one sentence for a no-contract guardrails answer (nullReason.detail). */
export const GUARDRAILS_NO_CONTRACT_DETAIL =
  "Designesy grades guardrails only against a design contract, and this request sent none, so the six emission checks come back as findings, with no score and no grade. Send the site's DESIGN.md or DTCG tokens as `contract` to run the checks in contract mode.";

/** The hint when a caller names scope contract for an outside host without a contract. */
export const GUARDRAILS_NO_CONTRACT_STRICT =
  'Strict rules (`scope: "contract"`) hold designesy.org to Designesy\'s own contract and apply to designesy.org only. To run this site in contract mode, send its DESIGN.md or DTCG tokens as `contract`, or https://www.designesy.org/DESIGN.md as `contract.url`.';

/** The reason line for a page the engine could not read. */
export function guardrailsNoContractUnreachable(url: string): string {
  return `Could not read ${url}. No findings are reported, because a page the engine cannot fetch cannot be checked.`;
}

/** The sentence under "No contract, so no grade" on the guardrails result. */
export function guardrailsNoContractReason(total: number): string {
  return `Designesy grades guardrails only against a design contract, and none was sent, so the ${total} emission checks below are findings, with no score and no grade. The six files are still written.`;
}

/** What the guardrails result's live region reads for this answer. */
export function guardrailsNoContractAnnouncement(r: { total?: number; fail?: number; warn?: number }): string {
  const failed = r.fail ? `${r.fail} failed` : '';
  const warn = r.warn ? `${r.warn} ${r.warn === 1 ? 'needs' : 'need'} work` : '';
  const parts = [failed, warn].filter(Boolean);
  return `${GUARDRAILS_NO_CONTRACT_TITLE}. ${r.total ?? 0} emission findings${parts.length ? `: ${parts.join(', ')}` : ', none failed'}.`;
}
