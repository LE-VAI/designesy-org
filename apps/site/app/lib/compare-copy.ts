// Words for Compare without a contract (C1 stage 2).
//
// Designesy grades a comparison against a design contract only: when at least
// one URL is an outside host and the request sends no contract, Compare returns
// the 8 diff checks as findings with score and grade null (mode "no-contract").
// designesy.org on both sides stays Strict, and a supplied contract runs
// contract mode. Pure constants and builders with no imports, so Node's type
// stripping loads this file directly in the gates (the same title as
// NO_CONTRACT_TITLE in app/score/verdict.ts, pinned by the compare gate).

export const COMPARE_NO_CONTRACT_TITLE = 'No contract, so no grade';

/** The API's one sentence for a no-contract compare answer (nullReason.detail). */
export const COMPARE_NO_CONTRACT_DETAIL =
  'Designesy grades a comparison against a design contract only: this request sent none and at least one URL is not designesy.org, so the 8 compare checks come back as findings on the diff, with no score and no grade. Send the site\'s DESIGN.md or DTCG tokens as `contract` to run the comparison in contract mode.';

/** The hint when a caller names scope contract for an outside host without a contract. */
export const COMPARE_NO_CONTRACT_STRICT =
  'Strict rules (`scope: "contract"`) hold designesy.org to Designesy\'s own contract and apply to designesy.org only. To run this comparison in contract mode, send the site\'s DESIGN.md or DTCG tokens as `contract`, or https://www.designesy.org/DESIGN.md as `contract.url`.';

/** The sentence under "No contract, so no grade" on the compare result. */
export function compareNoContractReason(total: number): string {
  return `Designesy grades a comparison against a design contract only, and none was sent, so the ${total} compare checks below are findings on the diff, with no score and no grade.`;
}

/** What the compare result's live region reads for this answer. */
export function compareNoContractAnnouncement(r: { total?: number; fail?: number; warn?: number; skip?: number }): string {
  const failed = r.fail ? `${r.fail} failed` : '';
  const warn = r.warn ? `${r.warn} ${r.warn === 1 ? 'needs' : 'need'} work` : '';
  const skip = r.skip ? `${r.skip} ${r.skip === 1 ? 'does' : 'do'} not apply` : '';
  const parts = [failed, warn, skip].filter(Boolean);
  return `${COMPARE_NO_CONTRACT_TITLE}. ${r.total ?? 0} compare findings${parts.length ? `: ${parts.join(', ')}` : ', none failed'}.`;
}
