import { CONTRACT_VERSION, designSystemContract } from './design-system-contract';
import { labs } from './labs';

/**
 * The published field checks: where each one lives, what it looked at, and
 * the day it was reviewed. A field check is a dated record, and the contract
 * keeps moving after it, so every page that shows one prints its date beside
 * the number of contract versions adopted since (adoption_history in
 * lib/design-system-contract.ts). A packet never claims to have tested the
 * contract version that is current today.
 *
 * Each packet reads its own date from here, and /review lists the ledger from
 * here, so the index and the packets cannot disagree. A lab's outcome is read
 * from lib/labs.ts, the record /labs/<id>.json serves; the other outcomes are
 * the words on their own pages' verdict chips. No 'use client': server pages
 * read this.
 */
export type FieldCheck = {
  href: string;
  title: string;
  kind: string;
  reviewed: string;
  /** The day the artifact was checked again, when it was. The findings stay as reviewed. */
  checkedAgain?: string;
  outcome: string;
};

export const FIELD_CHECKS = {
  poise: { href: '/review/poise', title: 'Poise', kind: 'Lab One', reviewed: '2026-07-12', outcome: labs.poise.field_check.outcome },
  poiseKeyboard: { href: '/review/poise/keyboard', title: 'Poise keyboard path', kind: 'Lab One controls', reviewed: '2026-07-12', outcome: 'holds' },
  takt: { href: '/review/takt', title: 'Takt', kind: 'Lab Two', reviewed: '2026-07-13', checkedAgain: '2026-11-20', outcome: labs.takt.field_check.outcome },
  cadence: { href: '/review/cadence', title: 'Cadence', kind: 'Lab Three', reviewed: '2026-07-13', checkedAgain: '2026-11-20', outcome: labs.cadence.field_check.outcome },
  acoustics: { href: '/review/acoustics', title: 'Acoustics', kind: 'Lab Four', reviewed: '2026-08-01', outcome: labs.acoustics.field_check.outcome },
  site: { href: '/review/designesy-org', title: 'designesy.org', kind: 'Public surface', reviewed: '2026-07-13', outcome: 'considered' },
  keyboard: { href: '/review/keyboard', title: 'Keyboard path', kind: 'Shared chrome', reviewed: '2026-07-12', outcome: 'holds' },
} satisfies Record<string, FieldCheck>;

/** The ledger, in publication order. */
export const FIELD_CHECK_LIST: FieldCheck[] = Object.values(FIELD_CHECKS);

/** Contract versions adopted after a review date. ISO dates sort as text. */
export function versionsSince(reviewed: string): number {
  return designSystemContract.adoption_history.filter((entry) => entry.date > reviewed).length;
}

/** "<n> contract versions · now <CONTRACT_VERSION>": the count, then where the contract is today. */
export function sinceReview(reviewed: string): string {
  const n = versionsSince(reviewed);
  return `${n} contract ${n === 1 ? 'version' : 'versions'} · now ${CONTRACT_VERSION}`;
}

/** An outcome in sentence case: "pass with notes" reads "Pass with notes". */
export function outcomeLabel(outcome: string): string {
  return outcome.charAt(0).toUpperCase() + outcome.slice(1);
}

// Every date is a real ISO day, and a re-check is later than its review.
for (const [key, c] of Object.entries(FIELD_CHECKS) as [string, FieldCheck][]) {
  for (const d of [c.reviewed, c.checkedAgain].filter(Boolean) as string[]) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d))) throw new Error(`field-checks: ${key} has a bad date ${d}`);
  }
  if (c.checkedAgain && c.checkedAgain <= c.reviewed) throw new Error(`field-checks: ${key} was checked again before it was reviewed`);
}
