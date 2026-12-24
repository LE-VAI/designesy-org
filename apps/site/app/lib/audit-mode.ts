// Contract intake for the browser audit (C1 stage 2).
//
// A `contract` field on POST /api/score/audit takes the same shape and runs
// the same intake as /api/score (contract-mode spec sections 4, 10.1 and 16):
// a DESIGN.md or DTCG file pasted as `contract.content` or linked as
// `contract.url`, an optional format and token map, the 256 KB cap, the 300 KB
// body cap and the schema's own problem sentences. Valid means the browser
// audit runs contract mode: the three checks under Strict rules (v04 expects
// the sound control and reads designesy:sound), with the contract's metadata
// reported. Nothing here drives the browser or scores a page; the route owns
// that. No Next imports and no logging.

import { readContractField } from './own-contract/api';
import { readContract, type IntakeOptions } from './own-contract/index';
import { fetchContract, type Fetcher } from './own-contract/fetch-contract';
import { MAX_BODY_BYTES } from './own-contract/limits';
import { problem } from './own-contract/problems';
import type { OwnContract } from './own-contract/types';

export type AuditContractInfo = {
  name: string | null;
  format: OwnContract['format'];
  formatVersion: string | null;
  source: 'inline' | 'url';
  url?: string;
  digest: string;
};

export type AuditContractResolved =
  | { ok: true; contract: AuditContractInfo }
  | { ok: false; status: number; body: Record<string, unknown> };

export async function resolveAuditContract(
  raw: unknown,
  opts: {
    bodyBytes: number;
    scopeRaw: string;
    safeFetch: Fetcher;
    findConfusables?: IntakeOptions['findConfusables'];
    lint?: IntakeOptions['lint'];
  },
): Promise<AuditContractResolved> {
  if (opts.bodyBytes > MAX_BODY_BYTES) {
    return { ok: false, status: 413, body: { ok: false, error: problem('body_too_large').message, code: 'body_too_large' } };
  }
  if (opts.scopeRaw === 'contract') {
    return { ok: false, status: 400, body: { ok: false, error: problem('scope_conflict').message, code: 'scope_conflict' } };
  }
  const field = readContractField(raw);
  if (!field.ok) return { ok: false, status: 400, body: { ok: false, error: field.error, code: 'contract_shape' } };

  let content: string;
  let source: { kind: 'inline' | 'url'; url?: string };
  if (field.value.url !== undefined) {
    const fetched = await fetchContract(field.value.url, opts.safeFetch);
    if (!fetched.ok) {
      const p = fetched.problem;
      if (fetched.status === 413) {
        return { ok: false, status: 413, body: { ok: false, error: p.message, code: p.code } };
      }
      return {
        ok: false,
        status: 422,
        body: { ok: false, error: 'Your contract cannot be scored yet.', code: 'contract_not_scoreable', problems: [p], warnings: [] },
      };
    }
    content = fetched.content;
    source = { kind: 'url', url: field.value.url };
  } else {
    content = field.value.content!;
    source = { kind: 'inline' };
  }

  const intake = await readContract(
    { content, format: field.value.format, tokenMap: field.value.tokenMap, source },
    {
      ...(opts.findConfusables ? { findConfusables: opts.findConfusables } : {}),
      ...(opts.lint ? { lint: opts.lint } : {}),
    },
  );
  if (!intake.ok) {
    if (intake.status === 413) {
      const p = intake.problems[0];
      return { ok: false, status: 413, body: { ok: false, error: p?.message ?? 'Your contract is too large.', code: p?.code ?? 'contract_too_large' } };
    }
    return {
      ok: false,
      status: 422,
      body: {
        ok: false,
        error: 'Your contract cannot be scored yet.',
        code: 'contract_not_scoreable',
        problems: intake.problems,
        warnings: intake.warnings,
        linter: intake.linter ?? null,
      },
    };
  }

  const c = intake.contract;
  return {
    ok: true,
    contract: {
      name: c.name,
      format: c.format,
      formatVersion: c.formatVersion,
      source: source.kind,
      ...(source.url ? { url: source.url } : {}),
      digest: c.digest,
    },
  };
}
