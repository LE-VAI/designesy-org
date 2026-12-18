/**
 * Guardrails drift — the deployed /api/guardrails bundle and /DESIGN.md route
 * must match the snapshot committed at apps/site/scripts/fixtures/guardrails-drift.json.
 *
 * The Guardrails emitter and DESIGN.md route are generated at runtime from the
 * live site's :root tokens. Nothing else checks that the deployed output still
 * equals the bundle we archived; a token change on the site, or a change to the
 * emitter, shows up here as a diff.
 *
 * The normalisation tests run everywhere, CI included: they keep the check
 * from failing on the emitter's extraction timestamps, which move with no
 * content change.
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

describe('guardrails drift normalisation', () => {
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

  it('normalization ignores the tokens extraction time and nothing else', () => {
    const tokens = (extracted, value) => ({
      bundle: {
        tokens: {
          $extensions: { designesy: { source: 'https://example.test/', extracted } },
          color: { signal: { $type: 'color', $value: value } },
        },
      },
    });
    const a = normalizeGuardrailsPayload(tokens('2026-12-17T01:42:57.118Z', '#0a94ff'));
    const b = normalizeGuardrailsPayload(tokens('2026-12-18T15:05:20.219Z', '#0a94ff'));
    assert.equal(canonical(a), canonical(b));
    const c = normalizeGuardrailsPayload(tokens('2026-12-17T01:42:57.118Z', '#0b95ff'));
    assert.notEqual(canonical(a), canonical(c));
  });

  it('the committed snapshot matches itself after a cache refresh and still catches a token change', () => {
    const fixture = loadFixture();
    const refreshed = JSON.parse(JSON.stringify(fixture));
    refreshed.guardrails.bundle.tokens.$extensions.designesy.extracted = '2099-01-01T00:00:00.000Z';
    assert.deepEqual(diffSnapshot(fixture, refreshed), []);

    const changed = JSON.parse(JSON.stringify(refreshed));
    changed.guardrails.bundle.tokens.$extensions.designesy.source = 'https://changed.test/';
    assert.ok(diffSnapshot(fixture, changed).some((d) => d.includes('bundle.tokens')));
  });
});

describe('guardrails drift', { skip: skipLive }, () => {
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
