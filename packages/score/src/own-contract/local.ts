// Local contract mode for the npm package (engine 2.0.0, C1 stage 1).
//
// The contract-mode code (readContract, scoreOwnContract, the baseline layer)
// has no Next.js imports and is vendored from apps/site/app/lib/own-contract/
// so the CLI and library can run one page against a team's own DESIGN.md or
// DTCG file without a server. test/contract-source.test.mjs compares the two
// copies, so the package cannot drift from the site engine.

import { CONTRACT_VERSION, ENGINE_VERSION } from './meta.js';
import { buildReceipt, type Receipt } from './receipt.js';
import { readContract, type ContractInput } from './index.js';
import { scoreOwnContract, type OwnContractRun } from './run.js';
import { baselineChecks, type BaselineInput } from './baseline.js';
import { NO_CONTRACT_COPY, UNIVERSAL_RETIREMENT, type NoContractBody, type DesignMdDiscovery } from './no-contract.js';
import type { OwnContract } from './types.js';

export interface LocalProblem {
  code: string;
  severity: 'error' | 'warning';
  message: string;
  [k: string]: unknown;
}

/** The intake was rejected (413 too large or 422 not scoreable), with its problems. */
export class ContractIntakeError extends Error {
  status: 413 | 422;
  problems: LocalProblem[];
  warnings: LocalProblem[];
  linter: unknown;
  constructor(status: 413 | 422, problems: LocalProblem[], warnings: LocalProblem[], linter?: unknown) {
    super(problems[0]?.message ?? 'Your contract cannot be scored yet.');
    this.name = 'ContractIntakeError';
    this.status = status;
    this.problems = problems;
    this.warnings = warnings;
    this.linter = linter ?? null;
  }
}

type OwnContractReceipt = Receipt & {
  own_contract: { digest: string; format: OwnContract['format']; source: 'inline' | 'url'; url?: string; linter?: string };
};

export function localOwnContractReceipt(
  url: string,
  contract: OwnContract,
  checks: Array<{ id: string; status: string }>,
  at: Date,
): OwnContractReceipt {
  const base = buildReceipt({ requestedUrl: url, contractVersion: CONTRACT_VERSION, scope: 'own-contract', checks }, at);
  return {
    ...base,
    own_contract: {
      digest: contract.digest,
      format: contract.format,
      source: contract.source.kind,
      ...(contract.source.url ? { url: contract.source.url } : {}),
      ...(contract.linter ? { linter: `${contract.linter.package}@${contract.linter.version}` } : {}),
    },
    verify: {
      method: 're-run',
      endpoint: '/api/score',
      instructions: base.digest === null
        ? base.verify.instructions
        : 'POST the same URL with the same contract to /api/score. Compare own_contract.digest first: if it differs, the contract changed. Then compare digest: if it differs while engine_version matches, the page changed.',
    },
  };
}

export interface LocalOwnContractBody {
  ok: true;
  mode: 'own-contract';
  scope: 'own-contract';
  contractVersion: string;
  engineVersion: string;
  score: number | null;
  grade: string | null;
  fidelity: OwnContractRun['fidelity'] & { a11yFloorApplied?: boolean };
  baseline: OwnContractRun['baseline'] & { a11yFloorApplied: boolean };
  coverage: OwnContractRun['coverage'] | null;
  ownContract: Record<string, unknown>;
  site: { requestedUrl: string; htmlBytes: number; cssBytes: number; stylesheetsFetched: number; stylesheetsTotal: number; stylesheetsTruncated: boolean };
  unreachable?: true;
  unreachableReason?: string;
  unreachableDetail?: string;
  checks: OwnContractRun['checks'];
  pass: number;
  warn: number;
  fail: number;
  skip: number;
  manual: number;
  total: number;
  scored: number;
  tokensExtracted: number;
  receipt: OwnContractReceipt;
}

/** The 200 body, format=designesy (contract-mode spec 10.3), as the local engine returns it. */
export function localOwnContractBody(
  url: string,
  contract: OwnContract,
  run: OwnContractRun | null,
  page: { htmlBytes: number; cssBytes: number },
  at: Date,
  unreachable?: { reason: string; detail: string },
): LocalOwnContractBody {
  const checks = run ? run.checks : [];
  const tokens = {
    colors: contract.stats.byGroup.colors, typography: contract.stats.byGroup.typography, radii: contract.stats.byGroup.radii,
    spacing: contract.stats.byGroup.spacing, sizes: contract.stats.byGroup.sizes, durations: contract.stats.byGroup.durations,
    easings: contract.stats.byGroup.easings, pairs: contract.pairs.length, aliases: contract.aliases.length,
  };
  const emptyLayer = (detail: string) => ({
    score: null, grade: null, scored: 0, total: 0, pass: 0, warn: 0, fail: 0, skip: 0, manual: 0, categoryScores: {},
    ceilingApplied: false, ceilingReason: null, uncappedScore: null, nullReason: { code: 'site_unreachable' as const, detail },
  });
  const fidelity = run ? run.fidelity : emptyLayer(unreachable!.detail);
  const baseline = run ? run.baseline : { ...emptyLayer(unreachable!.detail), a11yFloorApplied: false };
  return {
    ok: true as const,
    mode: 'own-contract' as const,
    scope: 'own-contract' as const,
    contractVersion: CONTRACT_VERSION,
    engineVersion: ENGINE_VERSION,
    score: fidelity.score,
    grade: fidelity.grade,
    fidelity,
    baseline,
    coverage: run ? run.coverage : null,
    ownContract: {
      name: contract.name,
      format: contract.format,
      formatVersion: contract.formatVersion,
      source: contract.source.kind,
      ...(contract.source.url ? { url: contract.source.url } : {}),
      bytes: contract.source.bytes,
      digest: contract.digest,
      tokens,
      omitted: contract.omitted.map((o) => o.group),
      linter: contract.linter,
      problems: contract.problems,
    },
    site: {
      requestedUrl: url,
      htmlBytes: page.htmlBytes,
      cssBytes: page.cssBytes,
      stylesheetsFetched: run ? run.site.stylesheetsFetched : 0,
      stylesheetsTotal: run ? run.site.stylesheetsTotal : 0,
      stylesheetsTruncated: run ? run.site.stylesheetsTruncated : false,
    },
    ...(unreachable ? { unreachable: true as const, unreachableReason: unreachable.reason, unreachableDetail: unreachable.detail } : {}),
    checks,
    pass: run ? run.pass : 0, warn: run ? run.warn : 0, fail: run ? run.fail : 0, skip: run ? run.skip : 0, manual: run ? run.manual : 0,
    total: run ? run.total : 0, scored: run ? run.scored : 0,
    tokensExtracted: run ? run.tokensExtracted : 0,
    receipt: localOwnContractReceipt(url, contract, checks, at),
  };
}

const utf8Bytes = (s: string) => new TextEncoder().encode(s).length;

/** Read a contract input and throw ContractIntakeError when it is rejected. */
export async function readLocalContract(input: ContractInput): Promise<OwnContract> {
  let intake;
  try {
    intake = await readContract(input);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new ContractIntakeError(422, [{ code: 'READER_UNAVAILABLE', severity: 'error', message: `The DESIGN.md reader is unavailable: ${msg}. Install the optional @google/design.md dependency.` }], []);
  }
  if (!intake.ok) throw new ContractIntakeError(intake.status, intake.problems as unknown as LocalProblem[], intake.warnings as unknown as LocalProblem[], intake.linter);
  return intake.contract;
}

/** Run one contract against already-fetched page parts. */
export async function localScoreContract(input: {
  url: string;
  html: string;
  css: string;
  contract: ContractInput | OwnContract;
  legacyChecks: BaselineInput[];
  at?: Date;
}): Promise<LocalOwnContractBody> {
  const at = input.at ?? new Date();
  const contract = isOwnContract(input.contract) ? input.contract : await readLocalContract(input.contract);
  const run = scoreOwnContract({
    contract,
    page: { html: input.html, css: input.css },
    baselineChecks: input.legacyChecks,
  });
  return localOwnContractBody(input.url, contract, run, { htmlBytes: utf8Bytes(input.html), cssBytes: utf8Bytes(input.css) }, at);
}

export function localOwnContractUnreachable(
  url: string,
  contract: OwnContract,
  reason: string,
  detail: string,
  at = new Date(),
): LocalOwnContractBody {
  return localOwnContractBody(url, contract, null, { htmlBytes: 0, cssBytes: 0 }, at, { reason, detail });
}

function isOwnContract(value: ContractInput | OwnContract): value is OwnContract {
  return typeof (value as OwnContract).digest === 'string' && (value as OwnContract).stats !== undefined;
}

/** The no-contract answer, format=designesy (contract-mode spec 16.3). */
export function localNoContractBody(input: {
  url: string;
  html?: string;
  css?: string;
  scopeNamed?: string;
  legacyChecks?: BaselineInput[];
  unreachable?: { reason: string; detail: string };
  designMd?: DesignMdDiscovery | null;
  at?: Date;
}): NoContractBody {
  const at = input.at ?? new Date();
  const url = input.url;
  const scopeNamed = (input.scopeNamed ?? '').toLowerCase();
  const extras: Pick<NoContractBody, 'hint' | 'deprecation'> = {
    ...(scopeNamed === 'contract' ? { hint: NO_CONTRACT_COPY.strict } : {}),
    ...(scopeNamed === 'universal'
      ? { deprecation: { field: 'scope', value: 'universal', since: UNIVERSAL_RETIREMENT.since, sunset: UNIVERSAL_RETIREMENT.sunset, detail: NO_CONTRACT_COPY.universal } }
      : {}),
  };
  const head = {
    ok: true as const,
    mode: 'no-contract' as const,
    scope: 'no-contract' as const,
    contractVersion: CONTRACT_VERSION,
    engineVersion: ENGINE_VERSION,
    score: null,
    grade: null,
    nullReason: { code: 'no_contract' as const, detail: NO_CONTRACT_COPY.detail },
  };
  if (input.unreachable) {
    return {
      ...head,
      ...extras,
      pageNote: null,
      designMd: null,
      site: { requestedUrl: url, htmlBytes: 0, cssBytes: 0, stylesheetsFetched: 0, stylesheetsTotal: 0, stylesheetsTruncated: false },
      unreachable: true as const,
      unreachableReason: input.unreachable.reason as NoContractBody['unreachableReason'],
      unreachableDetail: input.unreachable.detail,
      checks: [],
      pass: 0, warn: 0, fail: 0, skip: 0, manual: 0, total: 0, scored: 0,
      receipt: buildReceipt({ requestedUrl: url, contractVersion: CONTRACT_VERSION, scope: 'no-contract', checks: [] }, at),
    };
  }
  const html = input.html ?? '';
  const css = input.css ?? '';
  const checks = baselineChecks(input.legacyChecks ?? []) as NoContractBody['checks'];
  const count = (s: string) => checks.filter((c) => c.status === s).length;
  const [pass, warn, fail, skip, manual] = ['PASS', 'WARN', 'FAIL', 'SKIP', 'MANUAL'].map(count);
  return {
    ...head,
    ...extras,
    pageNote: null,
    designMd: input.designMd ?? null,
    site: { requestedUrl: url, htmlBytes: utf8Bytes(html), cssBytes: utf8Bytes(css), stylesheetsFetched: 0, stylesheetsTotal: 0, stylesheetsTruncated: false },
    checks,
    pass, warn, fail, skip, manual,
    total: checks.length,
    scored: pass + warn + fail,
    receipt: buildReceipt({ requestedUrl: url, contractVersion: CONTRACT_VERSION, scope: 'no-contract', checks }, at),
  };
}
