// Words for the browser audit without a contract (C1 stage 2).
//
// Designesy grades a site against a design contract only: an outside host that
// sends no contract gets the three browser checks as findings, with score and
// grade null (mode "no-contract"). designesy.org stays Strict, and a supplied
// contract runs contract mode. Pure constants and builders with no imports, so
// Node's type stripping loads this file directly in the gates (the same title
// as NO_CONTRACT_TITLE in app/score/verdict.ts, pinned by the audit gate).

export const AUDIT_NO_CONTRACT_TITLE = 'No contract, so no grade';

/** The API's one sentence for a no-contract browser-audit answer (nullReason.detail). */
export const AUDIT_NO_CONTRACT_DETAIL =
  'Designesy grades a browser audit against a design contract only, and this request sent none, so the 3 browser checks come back as findings, with no score and no grade. Send the site\'s DESIGN.md or DTCG tokens as `contract` to run the checks in contract mode.';

/** The hint when a caller names scope contract for an outside host without a contract. */
export const AUDIT_NO_CONTRACT_STRICT =
  'Strict rules (`scope: "contract"`) hold designesy.org to Designesy\'s own contract and apply to designesy.org only. To run this site in contract mode, send its DESIGN.md or DTCG tokens as `contract`, or https://www.designesy.org/DESIGN.md as `contract.url`.';

/** The sentence under "No contract, so no grade" on the no-contract findings card. */
export function auditNoContractReason(total: number): string {
  return `Designesy grades a browser audit against a design contract only, and none was sent, so the ${total} browser checks below are findings, with no score and no grade.`;
}

/** What the audit's live region reads for this answer. */
export function auditNoContractAnnouncement(r: { total?: number; fail?: number; warn?: number }): string {
  const failed = r.fail ? `${r.fail} failed` : '';
  const warn = r.warn ? `${r.warn} ${r.warn === 1 ? 'needs' : 'need'} work` : '';
  const parts = [failed, warn].filter(Boolean);
  return `${AUDIT_NO_CONTRACT_TITLE}. ${r.total ?? 0} browser findings${parts.length ? `: ${parts.join(', ')}` : ', none failed'}.`;
}
