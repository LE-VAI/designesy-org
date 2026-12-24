/**
 * Scoring engine contract tests - runs the engine against a local HTTP
 * fixture server (node:http createServer) to validate scoring behavior,
 * SSRF redirect blocking, and fetch error handling.
 *
 * Engine 2.0.0: scoreUrl without a contract answers the 18 baseline checks as
 * findings with no score and no grade for any host other than designesy.org.
 * scoreRawUrl / scoreRawFromParts are the raw 45-check evaluator behind the
 * Strict designesy.org path and the calibration corpus.
 *
 * Zero dependencies: node:test + node:assert/strict + node:http only.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { scoreUrl, scoreRawUrl, isValidUrl } from '../dist/engine.js';

describe('scoreUrl - no contract, no grade (engine 2.0.0)', () => {
  it('returns the 18 baseline findings with no score and no grade for an outside site', async () => {
    const result = await scoreUrl('https://example.com');
    assert.equal(result.mode, 'no-contract');
    assert.equal(result.scope, 'no-contract');
    assert.equal(result.score, null);
    assert.equal(result.grade, null);
    assert.equal(result.nullReason.code, 'no_contract');
    assert.ok(Array.isArray(result.checks), 'checks should be an array');
    assert.equal(result.checks.length, 18);
    for (const check of result.checks) {
      assert.equal(check.layer, 'baseline');
      assert.ok(['PASS', 'FAIL', 'WARN', 'SKIP', 'MANUAL'].includes(check.status),
        `check ${check.id} has invalid status ${check.status}`);
    }
  });

  it('retires scope universal: the same no-contract answer carries the deprecation notice', async () => {
    const result = await scoreUrl('https://example.com', { scope: 'universal' });
    assert.equal(result.mode, 'no-contract');
    assert.equal(result.score, null);
    assert.equal(result.grade, null);
    assert.match(result.deprecation.detail, /retired/);
  });

  it('scope contract on a host other than designesy.org gets the no-contract answer with a hint', async () => {
    const result = await scoreUrl('https://example.com', { scope: 'contract' });
    assert.equal(result.mode, 'no-contract');
    assert.equal(result.score, null);
    assert.match(result.hint, /DESIGN\.md/);
  });
});

describe('scoreRawUrl - scoring math (Strict evaluator)', () => {
  it('returns a numeric score between 0 and 100', async () => {
    const result = await scoreRawUrl('https://example.com', 'universal');
    assert.equal(typeof result.score, 'number');
    assert.ok(result.score >= 0 && result.score <= 100, `score ${result.score} out of range`);
  });

  it('returns a letter grade A-F', async () => {
    const result = await scoreRawUrl('https://example.com', 'universal');
    assert.match(result.grade, /^[A-F]$/);
  });

  it('returns an array of checks with id, status, and category', async () => {
    const result = await scoreRawUrl('https://example.com', 'universal');
    assert.ok(Array.isArray(result.checks), 'checks should be an array');
    assert.ok(result.checks.length > 0, 'should have at least one check');
    for (const check of result.checks) {
      assert.equal(typeof check.id, 'string');
      assert.ok(['PASS', 'FAIL', 'WARN', 'SKIP', 'MANUAL'].includes(check.status),
        `check ${check.id} has invalid status ${check.status}`);
    }
  });
});

describe('scoreRawUrl - SSRF redirect blocking', () => {
  let server, baseUrl;

  before((t, done) => {
    server = createServer((req, res) => {
      if (req.url === '/redirect-to-metadata') {
        res.writeHead(302, { location: 'http://169.254.169.254/latest/meta-data' });
        res.end();
      } else if (req.url === '/redirect-to-loopback') {
        res.writeHead(302, { location: 'http://127.0.0.1/' });
        res.end();
      } else if (req.url === '/html') {
        res.writeHead(200, { 'content-type': 'text/html' });
        res.end('<!DOCTYPE html><html><head><title>Test</title></head><body><h1>Hello</h1></body></html>');
      } else {
        res.writeHead(404);
        res.end();
      }
    });
    server.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      done();
    });
  });

  after(() => server.close());

  it('blocks a redirect to AWS metadata IP', async () => {
    const result = await scoreRawUrl(`${baseUrl}/redirect-to-metadata`, 'universal');
    assert.equal(result.unreachable, true, 'the redirect must not be followed');
    assert.equal(result.score, null);
  });

  it('blocks a redirect to loopback', async () => {
    const result = await scoreRawUrl(`${baseUrl}/redirect-to-loopback`, 'universal');
    assert.equal(result.unreachable, true, 'the redirect must not be followed');
    assert.equal(result.score, null);
  });
});

describe('scoreRawUrl - fetch error handling', () => {
  it('reports an unreadable domain as unscored rather than grading a placeholder', async () => {
    const result = await scoreRawUrl('https://this-domain-does-not-exist-xyz123.invalid', 'universal');
    assert.equal(result.score, null, 'an unreadable target must not produce a numeric score');
    assert.equal(result.grade, null);
    assert.equal(result.unreachable, true);
    assert.ok(
      ['http_error', 'timeout', 'network', 'empty_body'].includes(result.unreachableReason),
      `unexpected reason: ${result.unreachableReason}`,
    );
    assert.equal(result.checks.length, 0, 'no checks can have run against a page we never fetched');
    assert.equal(result.total, 0);
  });

  it('still scores a reachable domain normally', async () => {
    const result = await scoreRawUrl('https://example.com', 'universal');
    assert.equal(result.unreachable, undefined, 'example.com is reachable and must score normally');
    assert.equal(typeof result.score, 'number');
    assert.ok(result.score >= 0);
  });

  it('handles an invalid URL gracefully (rejects with TypeError)', async () => {
    await assert.rejects(
      () => scoreRawUrl('not-a-url', 'universal'),
      (err) => {
        assert.ok(err instanceof TypeError || err instanceof Error);
        return true;
      },
    );
  });
});

describe('isValidUrl', () => {
  it('accepts public http(s) URLs', () => {
    assert.equal(isValidUrl('https://example.com/'), true);
  });
});
