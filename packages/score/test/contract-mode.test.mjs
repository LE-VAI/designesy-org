/**
 * Engine 2.0.0 — contract-only rule and local contract mode (C1 stage 1, PR 4).
 *
 * - scoreFromParts / scoreUrl without a contract return the 18 baseline checks
 *   as findings with score and grade null for any host other than designesy.org.
 * - designesy.org without a contract keeps the Strict 45-check score.
 * - scope universal is retired: the no-contract answer carries the deprecation.
 * - with a contract (DESIGN.md or DTCG) the vendored own-contract engine runs
 *   14 fidelity checks + 18 baseline checks, matching the site's golden models.
 * - the CLI --contract option reads a contract file and the help documents it.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  scoreFromParts, scoreUrl, emitDesignesy, emitCanonical, emitGoogle, emitReview,
  CONTRACT_VERSION,
} from '../dist/engine.js';
import { readContract } from '../dist/own-contract/index.js';
import { BASELINE_DEFS, ENGINE_VERSION } from '../dist/own-contract/meta.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..', '..');
const FIX = join(REPO, 'apps', 'site', 'scripts', 'fixtures', 'own-contract');
const BIN = join(HERE, '..', 'dist', 'cli.js');
const read = (p) => readFileSync(p, 'utf8');

const S1_HTML = read(join(FIX, 'sites', 'S-1.html'));
const S1_CSS = read(join(FIX, 'sites', 'S-1.css'));

describe('engine 2.0.0 — no contract, no grade', () => {
  it('scoreFromParts without a contract returns 18 baseline findings and null score/grade', async () => {
    const r = await scoreFromParts({ html: S1_HTML, css: S1_CSS, subject: 'https://outside.example/', offline: true });
    assert.equal(r.mode, 'no-contract');
    assert.equal(r.scope, 'no-contract');
    assert.equal(r.score, null);
    assert.equal(r.grade, null);
    assert.equal(r.nullReason.code, 'no_contract');
    assert.equal(r.checks.length, 18);
    assert.equal(r.total, 18);
    assert.ok(r.checks.every((c) => c.layer === 'baseline'));
    assert.equal(r.engineVersion, ENGINE_VERSION);
    assert.equal(r.contractVersion, CONTRACT_VERSION);
    assert.equal(r.receipt.scope, 'no-contract');
  });

  it('scope universal is retired: no-contract answer plus deprecation notice', async () => {
    const r = await scoreFromParts({ html: S1_HTML, css: S1_CSS, subject: 'https://outside.example/', scope: 'universal', offline: true });
    assert.equal(r.mode, 'no-contract');
    assert.equal(r.score, null);
    assert.equal(r.deprecation.field, 'scope');
    assert.equal(r.deprecation.value, 'universal');
    assert.equal(r.deprecation.sunset, '2027-01-22');
  });

  it('scope contract on another host gets the no-contract answer with the hint', async () => {
    const r = await scoreFromParts({ html: S1_HTML, css: S1_CSS, subject: 'https://outside.example/', scope: 'contract', offline: true });
    assert.equal(r.mode, 'no-contract');
    assert.equal(r.score, null);
    assert.match(r.hint, /https:\/\/www\.designesy\.org\/DESIGN\.md/);
  });

  it('designesy.org without a contract keeps Strict rules (45 checks, scored)', async () => {
    const r = await scoreFromParts({ html: S1_HTML, css: S1_CSS, subject: 'https://www.designesy.org/', scope: 'contract', offline: true });
    assert.equal(r.mode, undefined);
    assert.equal(typeof r.score, 'number');
    assert.match(r.grade, /^[A-F]$/);
    assert.equal(r.total, 45);
    assert.equal(r.scope, 'contract');
  });

  it('an unreachable outside site is the no-contract unreachable shape, never a grade', async () => {
    const r = await scoreUrl('https://this-domain-does-not-exist-xyz123.invalid');
    assert.equal(r.mode, 'no-contract');
    assert.equal(r.unreachable, true);
    assert.equal(r.score, null);
    assert.equal(r.checks.length, 0);
    assert.ok(typeof r.unreachableDetail === 'string' && r.unreachableDetail.length > 20);
  });

  it('emits canonical, google and review without a grade', async () => {
    const r = await scoreFromParts({ html: S1_HTML, css: S1_CSS, subject: 'https://outside.example/', offline: true });
    const canonical = emitCanonical('https://outside.example/', r);
    assert.equal(canonical.summary.score, null);
    assert.equal(canonical.summary.grade, null);
    assert.equal(canonical.verdict, 'not-scored');
    assert.equal(canonical.findings.length, 18);
    const google = emitGoogle(r);
    assert.equal(google.summary.score, null);
    assert.equal(google.summary.grade, null);
    const review = emitReview('https://outside.example/', r);
    assert.match(review, /\*\*Not scored\*\*/);
    assert.match(review, /\*\*No grade\*\*/);
    assert.doesNotMatch(review, /^\|.*\| \d+\.\d+ [A-F] \|/m);
    const designesy = emitDesignesy(r);
    assert.equal(designesy.mode, 'no-contract');
    assert.equal(designesy.score, null);
  });
});

describe('contract mode — local engine (vendored own-contract)', () => {
  it('reads DM-1 to the site golden model digest and stats', async () => {
    const golden = JSON.parse(read(join(FIX, 'DM-1.golden.json')));
    const r = await readContract({ content: read(join(FIX, 'DM-1.md')), format: 'auto' });
    assert.equal(r.ok, true);
    assert.equal(r.contract.digest, golden.digest);
    assert.deepEqual(r.contract.stats, golden.stats);
    assert.equal(r.contract.colors.length, golden.colors.length);
    assert.equal(r.contract.typography.length, golden.typography.length);
  });

  it('reads DT-1 to the site golden model digest and stats', async () => {
    const golden = JSON.parse(read(join(FIX, 'DT-1.golden.json')));
    const r = await readContract({ content: read(join(FIX, 'DT-1.json')), format: 'auto' });
    assert.equal(r.ok, true);
    assert.equal(r.contract.digest, golden.digest);
    assert.deepEqual(r.contract.stats, golden.stats);
  });

  it('rejects a contract below the minimum with its problems', async () => {
    const r = await readContract({ content: read(join(FIX, 'DM-3a.md')), format: 'auto' });
    assert.equal(r.ok, false);
    assert.equal(r.status, 422);
    assert.ok(r.problems.some((p) => p.code === 'TOO_FEW_COLORS'));
  });

  it('scores DM-1 against S-1: 14 fidelity + 18 baseline checks, two layers, a receipt', async () => {
    const r = await scoreFromParts({
      html: S1_HTML, css: S1_CSS, subject: 'https://outside.example/', offline: true,
      contract: { content: read(join(FIX, 'DM-1.md')), format: 'auto' },
    });
    assert.equal(r.mode, 'own-contract');
    assert.equal(r.scope, 'own-contract');
    assert.equal(r.contractVersion, CONTRACT_VERSION);
    assert.equal(r.engineVersion, ENGINE_VERSION);
    assert.equal(r.fidelity.total, 14);
    assert.equal(r.baseline.total, 18);
    assert.equal(r.total, 32);
    assert.equal(r.fidelity.score, r.score);
    assert.equal(r.fidelity.grade, r.grade);
    assert.ok(r.fidelity.grade === 'A' || r.fidelity.grade === 'B');
    assert.ok(r.checks.filter((c) => c.layer === 'baseline').length === 18);
    assert.ok(r.checks.filter((c) => c.id.startsWith('f')).length === 14);
    assert.equal(r.receipt.scope, 'own-contract');
    assert.ok(typeof r.receipt.digest === 'string' && r.receipt.digest.length === 64);
    assert.ok(typeof r.receipt.own_contract.digest === 'string' && r.receipt.own_contract.digest.length === 64);
    assert.equal(r.ownContract.format, 'design.md');
    assert.equal(r.ownContract.tokens.colors, 18);
  });

  it('is deterministic: the same input gives the same digests', async () => {
    const input = {
      html: S1_HTML, css: S1_CSS, subject: 'https://outside.example/', offline: true,
      contract: { content: read(join(FIX, 'DM-1.md')), format: 'auto' },
    };
    const a = await scoreFromParts(input);
    const b = await scoreFromParts(input);
    assert.equal(a.receipt.digest, b.receipt.digest);
    assert.equal(a.receipt.own_contract.digest, b.receipt.own_contract.digest);
    assert.deepEqual(a.fidelity, b.fidelity);
    assert.deepEqual(a.baseline, b.baseline);
  });

  it('a DTCG contract runs the same mode', async () => {
    const r = await scoreFromParts({
      html: S1_HTML, css: S1_CSS, subject: 'https://outside.example/', offline: true,
      contract: { content: read(join(FIX, 'DT-1.json')), format: 'auto' },
    });
    assert.equal(r.mode, 'own-contract');
    assert.equal(r.ownContract.format, 'dtcg');
    assert.equal(r.fidelity.total, 14);
    assert.equal(r.baseline.total, 18);
  });

  it('rejects a bad contract in scoreFromParts with a clear error', async () => {
    await assert.rejects(
      () => scoreFromParts({ html: S1_HTML, css: S1_CSS, offline: true, contract: { content: read(join(FIX, 'DM-3a.md')) } }),
      /TOO_FEW_COLORS|colour|color/i,
    );
  });

  it('the vendored baseline titles match the site check registry', () => {
    const src = read(join(REPO, 'apps', 'site', 'app', 'lib', 'check-definitions.ts'));
    const site = new Map();
    for (const line of src.split('\n')) {
      if (line.includes('contractTitle:') && line.trim().startsWith('{ id:')) {
        const id = /id: '([^']+)'/.exec(line)[1];
        const title = /contractTitle: '((?:[^'\\]|\\.)*)'/.exec(line)[1].replace(/\\'/g, "'");
        site.set(id, title);
      }
    }
    assert.equal(BASELINE_DEFS.length, 18);
    assert.deepEqual(BASELINE_DEFS.map((c) => c.id).sort(), [...site.keys()].sort());
    for (const def of BASELINE_DEFS) assert.equal(def.contractTitle, site.get(def.id), def.id);
  });

  it('the vendored versions match the site source and the engine export', () => {
    const checks = read(join(REPO, 'apps', 'site', 'app', 'lib', 'check-definitions.ts'));
    const live = /export const ENGINE_VERSION = '([^']+)';/.exec(checks)[1];
    assert.equal(ENGINE_VERSION, live);
    const dsc = read(join(REPO, 'apps', 'site', 'app', 'lib', 'design-system-contract.ts'));
    const version = /\n\s*version:\s*'([^']+)'/.exec(dsc)[1];
    assert.equal(CONTRACT_VERSION, `v${version}`);
  });
});

describe('CLI — --contract', () => {
  const run = (...args) => spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8', timeout: 30000 });

  it('help documents --contract', () => {
    const r = run('--help');
    assert.equal(r.status, 0);
    assert.match(r.stdout, /--contract <p>/);
    assert.match(r.stdout, /DESIGN\.md or DTCG/);
  });

  it('exits 2 when the contract file cannot be read', () => {
    const r = run('example.com', '--contract', 'does-not-exist-DESIGN.md');
    assert.equal(r.status, 2);
    assert.match(r.stderr, /could not read contract file/i);
  });

  it('exits 2 when --min-score is asked without a contract outside designesy.org', () => {
    const r = run('example.com', '--min-score', '70');
    assert.equal(r.status, 2);
    assert.match(r.stderr, /need a contract|--contract/i);
  });

  it('exits 2 when a contract is combined with a non-designesy format', () => {
    const r = run('example.com', '--contract', join(FIX, 'DM-1.md'), '--format', 'canonical');
    assert.equal(r.status, 2);
    assert.match(r.stderr, /format designesy only/i);
  });
});
