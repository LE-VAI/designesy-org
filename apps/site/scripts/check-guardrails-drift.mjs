#!/usr/bin/env node
/**
 * check-guardrails-drift — keep the live guardrails bundle and DESIGN.md in step
 * with the committed snapshot.
 *
 * The Guardrails emitter (apps/site/app/api/guardrails/route.ts) and the
 * DESIGN.md route (apps/site/app/export/designmd/route.ts) are generated at
 * runtime from the live site's tokens. This check fetches both from the deployed
 * site and compares them with the snapshot in ./fixtures/guardrails-drift.json.
 *
 * Run the check:
 *   node apps/site/scripts/check-guardrails-drift.mjs
 * Refresh the snapshot after a deliberate design/token change:
 *   node apps/site/scripts/check-guardrails-drift.mjs --update
 *
 * The emitter writes its extraction time in two places, and both are
 * normalised out so the snapshot records content, not the second it was
 * taken: the "Extracted: ..." line in bundle.agentRules, and
 * bundle.tokens.$extensions.designesy.extracted. The live extraction is
 * cached, so that time moves whenever the cache refreshes, with no token
 * change. Both sides of a comparison are normalised, because a snapshot
 * saved before a field was known to be volatile still holds its raw value.
 *
 * The live test in packages/score/test/guardrails-drift.test.mjs calls these
 * functions. SKIP_LIVE_TESTS=1 skips it in CI (CI must not depend on
 * designesy.org being up); run it locally or after a deploy.
 *
 * .github/workflows/guardrails-drift.yml runs this script against production
 * once a day (and on demand from the Actions tab). Exit codes: 0 match,
 * 1 drift, 2 the live fetch failed.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const SITE = process.env.GUARDRAILS_DRIFT_SITE || 'https://www.designesy.org';
export const FIXTURE_PATH = fileURLToPath(new URL('./fixtures/guardrails-drift.json', import.meta.url));

const EXTRACTED_LINE = /^>\s*Extracted:.*$/m;

/** Strip the only volatile field: the agentRules extraction timestamp line. */
export function stripVolatileAgentRules(text) {
  return String(text).replace(EXTRACTED_LINE, '> Extracted: <ignored>');
}

export function normalizeGuardrailsPayload(payload) {
  const clone = JSON.parse(JSON.stringify(payload));
  const rules = clone && clone.bundle && clone.bundle.agentRules;
  if (typeof rules === 'string') clone.bundle.agentRules = stripVolatileAgentRules(rules);
  const meta = clone && clone.bundle && clone.bundle.tokens && clone.bundle.tokens.$extensions;
  const own = meta && meta.designesy;
  if (own && typeof own === 'object' && 'extracted' in own) own.extracted = '<ignored>';
  return clone;
}

/** Deterministic JSON: object keys sorted recursively. */
function sortDeep(value) {
  if (Array.isArray(value)) return value.map(sortDeep);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = sortDeep(value[key]);
    return out;
  }
  return value;
}

export function canonical(value) {
  return JSON.stringify(sortDeep(value));
}

export async function fetchLive(site = SITE) {
  const res = await fetch(`${site}/api/guardrails`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url: `${site}/` }),
  });
  if (!res.ok) throw new Error(`/api/guardrails returned HTTP ${res.status}`);
  const guardrails = normalizeGuardrailsPayload(await res.json());
  const mdRes = await fetch(`${site}/DESIGN.md`);
  if (!mdRes.ok) throw new Error(`/DESIGN.md returned HTTP ${mdRes.status}`);
  const designMd = await mdRes.text();
  return { guardrails, designMd };
}

export function loadFixture(path = FIXTURE_PATH) {
  return JSON.parse(readFileSync(path, 'utf-8'));
}

export function saveFixture(snapshot, path = FIXTURE_PATH) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(snapshot, null, 2) + '\n', 'utf-8');
}

function firstDiffLine(a, b) {
  const al = String(a).split('\n');
  const bl = String(b).split('\n');
  const n = Math.max(al.length, bl.length);
  for (let i = 0; i < n; i++) {
    if (al[i] !== bl[i]) return i + 1;
  }
  return -1;
}

/** Compare an expected (fixture) and actual (live) snapshot. Returns a list of difference strings. */
export function diffSnapshot(expected, actual) {
  const diffs = [];
  const eg = normalizeGuardrailsPayload(expected.guardrails || {});
  const ag = normalizeGuardrailsPayload(actual.guardrails || {});
  for (const key of ['ok', 'url', 'score', 'grade', 'pass', 'warn', 'fail', 'total', 'tokensExtracted']) {
    if (canonical(eg[key]) !== canonical(ag[key])) {
      diffs.push(
        `guardrails.${key}: expected ${JSON.stringify(eg[key])} got ${JSON.stringify(ag[key])}`,
      );
    }
  }
  const eb = eg.bundle || {};
  const ab = ag.bundle || {};
  const partKeys = [...new Set([...Object.keys(eb), ...Object.keys(ab)])].sort();
  for (const key of partKeys) {
    if (canonical(eb[key]) === canonical(ab[key])) continue;
    const sameType = typeof eb[key] === typeof ab[key];
    if (sameType && typeof eb[key] === 'string') {
      diffs.push(
        `guardrails.bundle.${key} differs (expected ${eb[key].length} chars, got ${ab[key].length}; first differing line ${firstDiffLine(eb[key], ab[key])})`,
      );
    } else {
      diffs.push(`guardrails.bundle.${key} differs`);
    }
  }
  if (canonical(eg.checks) !== canonical(ag.checks)) diffs.push('guardrails.checks differs');
  if (canonical(expected.designMd) !== canonical(actual.designMd)) {
    diffs.push(
      `DESIGN.md differs (expected ${String(expected.designMd).length} chars, got ${String(actual.designMd).length}; first differing line ${firstDiffLine(expected.designMd, actual.designMd)})`,
    );
  }
  return diffs;
}

async function main(argv) {
  const update = argv.includes('--update');
  console.log(`[guardrails-drift] fetching ${SITE} ...`);
  const live = await fetchLive(SITE);
  if (update) {
    const snapshot = {
      capturedAt: new Intl.DateTimeFormat('en-CA').format(new Date()),
      source: SITE,
      guardrails: live.guardrails,
      designMd: live.designMd,
    };
    saveFixture(snapshot);
    console.log(`[guardrails-drift] snapshot updated -> ${FIXTURE_PATH}`);
    return 0;
  }
  const fixture = loadFixture();
  const diffs = diffSnapshot(fixture, live);
  if (diffs.length === 0) {
    console.log(
      `[guardrails-drift] OK — live /api/guardrails and /DESIGN.md match the ${fixture.capturedAt} snapshot`,
    );
    return 0;
  }
  console.error(`[guardrails-drift] DRIFT detected (${diffs.length}):`);
  for (const d of diffs) console.error('  - ' + d);
  console.error(
    '\nIf the change is intended, refresh the snapshot: node apps/site/scripts/check-guardrails-drift.mjs --update',
  );
  return 1;
}

const invokedDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  main(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error(err.stack || String(err));
      process.exit(2);
    });
}
