/**
 * Guardrails drift — the deployed /api/guardrails bundle and /DESIGN.md route
 * must match the snapshot committed at apps/site/scripts/fixtures/guardrails-drift.json.
 *
 * The Guardrails emitter and DESIGN.md route are generated at runtime from the
 * live site's :root tokens. Nothing else checks that the deployed output still
 * equals the bundle we archived; a token change on the site, or a change to the
 * emitter, shows up here as a diff.
 *
 * LIVE DEPLOY CHECK — honours SKIP_LIVE_TESTS=1 like the other live-deploy
 * checks: CI must not depend on designesy.org being up (test-score-engine sets
 * it). Run locally or after a deploy via `node apps/site/scripts/check-guardrails-drift.mjs`.
 * Refresh the snapshot after an intended change with `--update`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  canonical,
  diffSnapshot,
  fetchLive,
  loadFixture,
  normalizeGuardrailsPayload,
} from '../../../apps/site/scripts/check-guardrails-drift.mjs';

const skipLive =
  process.env.SKIP_LIVE_TESTS === '1'
    ? 'SKIP_LIVE_TESTS=1 — live deploy check; CI has no network dependency on designesy.org'
    : false;

describe('guardrails drift', { skip: skipLive }, () => {
  it('normalization ignores only the extraction timestamp', () => {
    const a = normalizeGuardrailsPayload({
      bundle: { agentRules: 'x\n> Extracted: 2026-12-16T00:00:00Z\nrules' },
    });
    const b = normalizeGuardrailsPayload({
      bundle: { agentRules: 'x\n> Extracted: 2027-01-01T00:00:00Z\nrules' },
    });
    assert.equal(canonical(a), canonical(b));
    const c = normalizeGuardrailsPayload({
      bundle: { agentRules: 'x\n> Extracted: 2026-12-16T00:00:00Z\nchanged' },
    });
    assert.notEqual(canonical(a), canonical(c));
  });

  it('live /api/guardrails + /DESIGN.md match the committed snapshot', async () => {
    const fixture = loadFixture();
    const live = await fetchLive();
    const diffs = diffSnapshot(fixture, live);
    assert.deepEqual(
      diffs,
      [],
      `Drift from snapshot (${fixture.capturedAt}):\n${diffs.join('\n')}\n\n` +
        'If intended: node apps/site/scripts/check-guardrails-drift.mjs --update',
    );
  });
});
