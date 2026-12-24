#!/usr/bin/env node
/**
 * Compare no-grade-without-a-contract gate (C1 stage 2).
 *
 * WHY THIS EXISTS
 * Compare always returned a completeness score and a letter grade for every
 * pair of URLs. C1 stage 1 (engine 2.0.0) made /api/score answer an outside
 * host without a contract with baseline findings and no score or grade. Stage 2
 * applies the same rule to Compare, the fourth instrument: a pair with at least
 * one outside host and no contract gets the 8 compare checks as findings on the
 * diff, score and grade null, mode "no-contract"; designesy.org on both sides
 * stays Strict and graded; a supplied contract runs contract mode; scope
 * "universal" is retired. The /compare page must never show a grade or scale
 * marker for an outside site without a contract.
 *
 * WHAT IT ASSERTS (offline; route harness, no network)
 *   1. Outside pair, no contract: 200, no-store, mode/scope no-contract, score
 *      and grade null, nullReason no_contract, 8 checks, counts (c08 SKIP),
 *      scoreDelta null, /DESIGN.md discovery on both sides, never through the
 *      cached scoreCompare wrapper and never calling /api/score.
 *   2. designesy.org on both sides stays Strict and graded, through the cached
 *      wrapper, response shape unchanged, score delta computed.
 *   3. A mixed pair (self + outside) without a contract gets no grade.
 *   4. A contract (content or linked url) runs contract mode: scope contract,
 *      graded, fresh, contract validated by the same intake as /api/score,
 *      contract metadata reported, score delta scored against the contract.
 *   5. Request errors match /api/score: contract_shape 400, scope_conflict 400,
 *      contract_not_scoreable 422, body/contract too large 413.
 *   6. scope "universal" is retired: no-contract answer with Deprecation,
 *      Sunset and Link headers during the window, 400 scope_retired from the
 *      sunset; scope "contract" for an outside pair without a contract gets
 *      the no-contract answer with the hint, never Strict.
 *   7. Unreachable side keeps 502; invalid and identical URLs still 400.
 *   8. The no-contract side renders the reason, counts and action, and never a
 *      grade or /100; the form draws the no-contract side instead of a grade;
 *      copy, spec, CHANGELOG and OpenAPI state the rule.
 *
 * Usage:  node scripts/check-compare-no-contract.mjs
 * Exits 1 on any failure. Needs Node 22.18+ and installed site dependencies.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.join(HERE, '..');
const FIX = path.join(HERE, 'fixtures', 'own-contract');
const require = createRequire(import.meta.url);
const { createHarness } = require('./lib/route-harness.js');

const { lint } = await import('@google/design.md/linter');
const copy = await import(pathToFileURL(path.join(APP, 'app', 'lib', 'compare-copy.ts')).href);
const verdict = await import(pathToFileURL(path.join(APP, 'app', 'score', 'verdict.ts')).href);
const nc = createHarness({ app: APP }).load('app/lib/own-contract/no-contract.ts');

const lf = (t) => t.replace(/\r\n?/g, '\n');
const fixture = (name) => lf(fs.readFileSync(path.join(FIX, name), 'utf8'));

const PAGE_A = '<!doctype html><html lang="en"><head><title>A</title><style>:root{--paper:#ffffff;--ink:#111111;--signal:#0066cc;--space-1:4px}</style></head><body><main><h1>A</h1></main></body></html>';
const PAGE_B = '<!doctype html><html lang="en"><head><title>B</title><style>:root{--paper:#ffffff;--ink:#222222;--signal:#0066cc;--space-1:8px}</style></head><body><main><h1>B</h1></main></body></html>';

const pages = {
  'https://outside-a.example.com/': PAGE_A,
  'https://outside-b.example.com/': PAGE_B,
  'https://outside-md.example.com/': PAGE_A,
  'https://outside-md.example.com/DESIGN.md': fixture('DM-1.md'),
  'https://www.designesy.org/': PAGE_A,
  'https://designesy.org/': PAGE_B,
  'https://contracts.example.com/DESIGN.md': fixture('DM-1.md'),
};

const scoreCalls = [];
function api(url, init) {
  let host = '';
  try { host = new URL(url).hostname; } catch { }
  if (host === 'down.example.com') throw new Error('network down');
  if (url === 'https://www.designesy.org/api/score' && init && init.body) {
    const body = JSON.parse(init.body);
    scoreCalls.push(body);
    return { ok: true, score: 80, grade: 'B' };
  }
  return undefined;
}

let cacheCalls = 0;
const h = createHarness({
  app: APP,
  pages,
  api,
  lookup: async () => [{ address: '93.184.215.14', family: 4 }],
  stubs: {
    '@google/design.md/linter': { lint },
    'next/cache': { unstable_cache: (fn) => (...a) => { cacheCalls++; return fn(...a); } },
  },
});
const route = h.load('app/api/compare/route.ts');

// The route's c08 score delta calls the global fetch; answer it from the same
// fixture table and api stub the harness uses for safeFetch.
const realFetch = globalThis.fetch;
async function fixtureFetch(input, init) {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (Object.prototype.hasOwnProperty.call(pages, url)) return new Response(pages[url], { status: 200, statusText: 'OK' });
  const answer = await api(url, init);
  if (answer instanceof Response) return answer;
  if (answer !== undefined) return new Response(typeof answer === 'string' ? answer : JSON.stringify(answer), { status: 200, statusText: 'OK' });
  return new Response('not found', { status: 404, statusText: 'Not Found' });
}

let ip = 0;
async function post(body) {
  globalThis.fetch = fixtureFetch;
  try {
    const res = await route.POST(new Request('https://harness.test/api/compare', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': `10.12.${Math.floor(ip / 250)}.${(ip++ % 250) + 1}`,
      },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }));
    const text = await res.text();
    let parsed;
    try { parsed = JSON.parse(text); } catch { parsed = text; }
    return { status: res.status, headers: res.headers, body: parsed };
  } finally {
    globalThis.fetch = realFetch;
  }
}

async function postAt(body, iso) {
  const RealDate = globalThis.Date;
  const fixed = new RealDate(iso).getTime();
  class FixedDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(fixed);
      else super(...args);
    }
    static now() { return fixed; }
  }
  globalThis.Date = FixedDate;
  try {
    return await post(body);
  } finally {
    globalThis.Date = RealDate;
  }
}

const failures = [];
let passed = 0;
async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ok    ${name}`);
  } catch (err) {
    failures.push(name);
    console.log(`  FAIL  ${name}\n        ${String(err && err.stack ? err.stack : err).split('\n').join('\n        ')}`);
  }
}

console.log('compare no-contract (C1 stage 2)');

await check('outside pair without a contract: 8 findings, score and grade null, reason no contract', async () => {
  const before = cacheCalls;
  const scores = scoreCalls.length;
  const r = await post({ urlA: 'https://outside-a.example.com/', urlB: 'https://outside-b.example.com/' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(r.headers.get('deprecation'), null);
  const b = r.body;
  assert.equal(b.ok, true);
  assert.equal(b.mode, 'no-contract');
  assert.equal(b.scope, 'no-contract');
  assert.equal(b.urlA, 'https://outside-a.example.com/');
  assert.equal(b.urlB, 'https://outside-b.example.com/');
  assert.equal(b.score, null);
  assert.equal(b.grade, null);
  assert.deepEqual(b.nullReason, { code: 'no_contract', detail: copy.COMPARE_NO_CONTRACT_DETAIL });
  assert.match(b.nullReason.detail, /no score and no grade/i);
  assert.deepEqual(b.checks.map((c) => c.id), ['c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08']);
  assert.equal(b.total, 8);
  assert.equal(b.pass + b.warn + b.fail + b.skip, 8);
  assert.equal(b.skip, 1);
  assert.equal(b.checks.find((c) => c.id === 'c08').status, 'SKIP');
  assert.match(b.checks.find((c) => c.id === 'c08').detail, /skipped: no contract/);
  assert.equal(b.scoreDelta, null);
  assert.equal(b.contract, undefined);
  assert.equal(b.hint, undefined);
  assert.equal(b.deprecation, undefined);
  assert.equal(typeof b.tokensA, 'number');
  assert.equal(typeof b.tokensB, 'number');
  assert.ok(Array.isArray(b.valueChanged) && b.valueChanged.length > 0);
  assert.ok(b.designMd && typeof b.designMd.url === 'string');
  assert.equal(b.designMd.found, false);
  assert.equal(b.designMd.usable, false);
  assert.ok(b.designMdB && typeof b.designMdB.url === 'string');
  assert.equal(b.designMdB.found, false);
  assert.equal(cacheCalls, before, 'a no-contract run must not use the cached scoreCompare wrapper');
  assert.equal(scoreCalls.length, scores, 'a no-contract run must not call /api/score');
});

await check('/DESIGN.md discovery reports the site own contract on a no-contract answer', async () => {
  const r = await post({ urlA: 'https://outside-md.example.com/', urlB: 'https://outside-b.example.com/' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  const b = r.body;
  assert.equal(b.mode, 'no-contract');
  assert.equal(b.score, null);
  assert.equal(b.grade, null);
  assert.equal(b.designMd.url, 'https://outside-md.example.com/DESIGN.md');
  assert.equal(b.designMd.found, true);
  assert.equal(b.designMd.usable, true);
  assert.equal(b.designMd.detail, nc.NO_CONTRACT_COPY.found('https://outside-md.example.com/DESIGN.md'));
  assert.equal(b.designMdB.found, false);
});

await check('designesy.org on both sides stays Strict and graded, through the cached wrapper, response shape unchanged', async () => {
  const before = cacheCalls;
  const scores = scoreCalls.length;
  const r = await post({ urlA: 'https://www.designesy.org/', urlB: 'https://designesy.org/' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const b = r.body;
  assert.equal(b.ok, true);
  assert.equal(b.urlA, 'https://www.designesy.org/');
  assert.equal(b.urlB, 'https://designesy.org/');
  assert.equal(typeof b.score, 'number');
  assert.ok(['A', 'B', 'C', 'D', 'F'].includes(b.grade));
  assert.equal(b.checks.length, 8);
  assert.equal(typeof b.pass, 'number');
  assert.equal(typeof b.warn, 'number');
  assert.equal(typeof b.fail, 'number');
  assert.equal(b.total, 8);
  assert.equal(b.skip, undefined);
  assert.equal(b.mode, undefined);
  assert.equal(b.scope, undefined);
  assert.equal(b.nullReason, undefined);
  assert.equal(b.contract, undefined);
  assert.ok(b.scoreDelta && b.scoreDelta.delta === 0);
  assert.equal(cacheCalls, before + 1, 'designesy.org on both sides without a contract keeps using scoreCompare');
  assert.equal(scoreCalls.length, scores + 2);
  assert.deepEqual(Object.keys(scoreCalls[scoreCalls.length - 1]), ['url']);
});

await check('scope contract on designesy.org on both sides without a contract stays Strict and unchanged', async () => {
  const r = await post({ urlA: 'https://www.designesy.org/', urlB: 'https://designesy.org/', scope: 'contract' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.body.ok, true);
  assert.equal(r.body.mode, undefined);
  assert.equal(r.body.scope, undefined);
  assert.equal(r.body.nullReason, undefined);
  assert.equal(typeof r.body.score, 'number');
  assert.ok(['A', 'B', 'C', 'D', 'F'].includes(r.body.grade));
  assert.equal(r.body.checks.length, 8);
});

await check('a mixed pair (self + outside) without a contract gets no grade', async () => {
  const before = cacheCalls;
  const r = await post({ urlA: 'https://www.designesy.org/', urlB: 'https://outside-b.example.com/' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.body.mode, 'no-contract');
  assert.equal(r.body.scope, 'no-contract');
  assert.equal(r.body.score, null);
  assert.equal(r.body.grade, null);
  assert.equal(r.body.scoreDelta, null);
  assert.equal(cacheCalls, before, 'a mixed pair without a contract must not use the cached wrapper');
});

await check('a supplied contract runs contract mode: graded, fresh, contract metadata reported, score delta scored against the contract', async () => {
  const before = cacheCalls;
  const scores = scoreCalls.length;
  const content = fixture('DM-1.md');
  const inline = await post({ urlA: 'https://outside-a.example.com/', urlB: 'https://outside-b.example.com/', contract: { content } });
  assert.equal(inline.status, 200, JSON.stringify(inline.body).slice(0, 300));
  assert.equal(inline.headers.get('cache-control'), 'no-store');
  const b = inline.body;
  assert.equal(b.ok, true);
  assert.equal(b.scope, 'contract');
  assert.equal(b.mode, undefined);
  assert.equal(b.nullReason, undefined);
  assert.equal(typeof b.score, 'number');
  assert.ok(['A', 'B', 'C', 'D', 'F'].includes(b.grade));
  assert.equal(b.total, 8);
  assert.equal(b.pass + b.warn + b.fail + b.skip, 8);
  assert.deepEqual(b.checks.map((c) => c.id), ['c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08']);
  assert.equal(b.contract.name, 'Fixture Full');
  assert.equal(b.contract.format, 'design.md');
  assert.equal(b.contract.source, 'inline');
  assert.match(b.contract.digest, /^[0-9a-f]{64}$/);
  assert.ok(b.scoreDelta && b.scoreDelta.delta === 0);
  assert.equal(cacheCalls, before, 'a contract run must not use the cached scoreCompare wrapper');
  assert.equal(scoreCalls.length, scores + 2, 'contract mode calls /api/score once per URL');
  for (const sent of scoreCalls.slice(-2)) {
    assert.ok(sent.contract && sent.contract.content === content, 'the supplied contract is forwarded to /api/score');
  }

  const linked = await post({ urlA: 'https://outside-a.example.com/', urlB: 'https://outside-b.example.com/', contract: { url: 'https://contracts.example.com/DESIGN.md' } });
  assert.equal(linked.status, 200, JSON.stringify(linked.body).slice(0, 300));
  assert.equal(linked.body.contract.source, 'url');
  assert.equal(linked.body.contract.url, 'https://contracts.example.com/DESIGN.md');
  assert.equal(linked.body.contract.digest, b.contract.digest);
  assert.equal(cacheCalls, before);

  const self = await post({ urlA: 'https://www.designesy.org/', urlB: 'https://designesy.org/', contract: { content } });
  assert.equal(self.status, 200, JSON.stringify(self.body).slice(0, 300));
  assert.equal(self.body.scope, 'contract');
  assert.equal(self.body.contract.name, 'Fixture Full');
  assert.equal(cacheCalls, before);
});

await check('contract request errors match /api/score: shape 400, conflict 400, unscoreable 422, too large 413', async () => {
  for (const bad of [{}, { content: 'a', url: 'https://x.example.com' }, { content: 5 }, { content: 'a', format: 'yaml' }, { content: 'a', tokenMap: [] }, 'text']) {
    const r = await post({ urlA: 'https://outside-a.example.com/', urlB: 'https://outside-b.example.com/', contract: bad });
    assert.deepEqual([r.status, r.body.code], [400, 'contract_shape'], JSON.stringify(bad));
  }
  const conflict = await post({ urlA: 'https://outside-a.example.com/', urlB: 'https://outside-b.example.com/', scope: 'contract', contract: { content: fixture('DM-1.md') } });
  assert.deepEqual([conflict.status, conflict.body.code], [400, 'scope_conflict']);
  assert.equal(conflict.body.error, 'Send either `scope: "contract"` or a contract in the request, not both.');
  const unscoreable = await post({ urlA: 'https://outside-a.example.com/', urlB: 'https://outside-b.example.com/', contract: { content: 'Just some notes about colors.' } });
  assert.deepEqual([unscoreable.status, unscoreable.body.code], [422, 'contract_not_scoreable']);
  assert.equal(unscoreable.body.error, 'Your contract cannot be scored yet.');
  assert.ok(Array.isArray(unscoreable.body.problems) && unscoreable.body.problems.length > 0);
  const bigBody = await post({ urlA: 'https://outside-a.example.com/', urlB: 'https://outside-b.example.com/', contract: { content: `${fixture('DM-1.md')}\n${'x'.repeat(301 * 1024)}` } });
  assert.deepEqual([bigBody.status, bigBody.body.code], [413, 'body_too_large']);
  const bigContract = await post({ urlA: 'https://outside-a.example.com/', urlB: 'https://outside-b.example.com/', contract: { content: `${fixture('DM-1.md')}\n${'x'.repeat(260 * 1024)}` } });
  assert.deepEqual([bigContract.status, bigContract.body.code], [413, 'contract_too_large']);
});

await check('scope contract for an outside pair without a contract gets no-contract findings with the hint', async () => {
  const r = await post({ urlA: 'https://outside-a.example.com/', urlB: 'https://outside-b.example.com/', scope: 'contract' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.body.mode, 'no-contract');
  assert.equal(r.body.scope, 'no-contract');
  assert.equal(r.body.score, null);
  assert.equal(r.body.grade, null);
  assert.equal(r.body.hint, copy.COMPARE_NO_CONTRACT_STRICT);
  assert.equal(r.body.deprecation, undefined);
  assert.match(r.body.hint, /designesy\.org\/DESIGN\.md/);
});

await check('scope universal answers no grade with Deprecation, Sunset and Link headers during the window', async () => {
  const w = await postAt({ urlA: 'https://outside-a.example.com/', urlB: 'https://outside-b.example.com/', scope: 'universal' }, '2026-12-23T12:00:00Z');
  assert.equal(w.status, 200);
  assert.equal(w.headers.get('deprecation'), '@1797984000');
  assert.equal(w.headers.get('sunset'), 'Fri, 22 Jan 2027 00:00:00 GMT');
  assert.equal(w.headers.get('link'), nc.universalDeprecationHeaders().Link);
  assert.equal(w.body.mode, 'no-contract');
  assert.equal(w.body.score, null);
  assert.equal(w.body.grade, null);
  assert.deepEqual(w.body.deprecation, { field: 'scope', value: 'universal', since: '2026-12-23', sunset: '2027-01-22', detail: nc.NO_CONTRACT_COPY.universal });
  assert.equal(w.body.checks.length, 8);
  const self = await postAt({ urlA: 'https://www.designesy.org/', urlB: 'https://designesy.org/', scope: 'universal' }, '2026-12-23T12:00:00Z');
  assert.equal(self.status, 200);
  assert.equal(self.body.mode, 'no-contract');
  assert.equal(self.body.score, null);
  assert.equal(self.body.grade, null);
  assert.equal(self.headers.get('deprecation'), '@1797984000');
});

await check('scope universal is refused with 400 scope_retired from the sunset on', async () => {
  const s = await postAt({ urlA: 'https://outside-a.example.com/', urlB: 'https://outside-b.example.com/', scope: 'universal' }, '2027-01-22T00:00:00Z');
  assert.equal(s.status, 400);
  assert.equal(s.body.ok, false);
  assert.equal(s.body.code, 'scope_retired');
  assert.equal(s.body.error, nc.NO_CONTRACT_COPY.retired);
});

await check('an unreachable side keeps 502; invalid and identical URLs still 400', async () => {
  const down = await post({ urlA: 'https://outside-a.example.com/', urlB: 'https://down.example.com/' });
  assert.equal(down.status, 502, JSON.stringify(down.body).slice(0, 300));
  assert.equal(down.body.ok, false);
  assert.match(String(down.body.error), /Could not fetch URL B/);
  const bad = await post({ urlA: '0x08080808', urlB: 'https://outside-b.example.com/' });
  assert.equal(bad.status, 400);
  assert.match(String(bad.body.error), /^Invalid URL/);
  const same = await post({ urlA: 'https://outside-a.example.com/', urlB: 'https://outside-a.example.com/' });
  assert.equal(same.status, 400);
  assert.match(String(same.body.error), /identical/);
});

await check('no-contract side renders the reason, counts and action, and never a grade or /100', async () => {
  const ts = require('typescript');
  const src = fs.readFileSync(path.join(APP, 'app', 'compare', 'compare-no-contract.tsx'), 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const mod = { exports: {} };
  const req = (id) => (id === '../score/verdict' ? verdict : id === '../lib/compare-copy' ? copy : require(id));
  new Function('require', 'module', 'exports', outputText)(req, mod, mod.exports);
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const html = renderToStaticMarkup(React.createElement(mod.exports.CompareNoContractSide, {
    url: 'https://outside-md.example.com/',
    result: { total: 8, fail: 2, warn: 1, skip: 1, designMd: { url: 'https://outside-md.example.com/DESIGN.md', found: true, usable: true } },
  }));
  assert.match(html, />No grade</);
  assert.match(html, />No contract, so no grade</);
  assert.equal(copy.COMPARE_NO_CONTRACT_TITLE, verdict.NO_CONTRACT_TITLE);
  assert.match(html, /8 compare checks below are findings on the diff, with no score and no grade/);
  assert.match(html, /8 compare findings/);
  assert.match(html, /This site publishes a DESIGN\.md at https:\/\/outside-md\.example\.com\/DESIGN\.md\./);
  assert.match(html, /href="\/score\/contract\?url=https%3A%2F%2Foutside-md\.example\.com%2F&amp;contract=https%3A%2F%2Foutside-md\.example\.com%2FDESIGN\.md"/);
  assert.doesNotMatch(html, /eg-grade|eg-verdict-row|\/100|\b[ABCDF]\b<\/span>/);
});

await check('compare form draws the no-contract side instead of a grade; copy, spec and OpenAPI state the rule', async () => {
  const form = fs.readFileSync(path.join(APP, 'app', 'compare', 'compare-form.tsx'), 'utf8');
  assert.match(form, /const noContract = !!r && phase === 'done' && isNoContract\(r\)/);
  assert.match(form, /noContract \? \(\s*<CompareNoContractSide/);
  assert.match(form, /doneAnnouncement=\{noContract && r \? compareNoContractAnnouncement\(r\)/);
  assert.match(form, /<ContractAttach/);
  assert.match(form, /No grade/);
  const page = fs.readFileSync(path.join(APP, 'app', 'compare', 'page.tsx'), 'utf8');
  assert.match(page, /Without a contract the checks come back as findings/);
  assert.match(page, /Without one the checks are findings/);

  const ann = copy.compareNoContractAnnouncement({ total: 8, fail: 2, warn: 1, skip: 1 });
  assert.equal(ann, 'No contract, so no grade. 8 compare findings: 2 failed, 1 needs work, 1 does not apply.');

  const routeSrc = fs.readFileSync(path.join(APP, 'app', 'api', 'compare', 'route.ts'), 'utf8');
  assert.match(routeSrc, /mode: 'no-contract'/);
  assert.match(routeSrc, /score: null/);
  assert.match(routeSrc, /grade: null/);
  assert.match(routeSrc, /discoverDesignMd\(urlA, safeFetch\)/);
  assert.doesNotMatch(routeSrc, /skipped: scope=universal/);

  const spec = fs.readFileSync(path.join(APP, '..', '..', 'docs', 'contract-mode-spec.md'), 'utf8');
  assert.match(spec, /## 20\. Stage 2: Compare/);
  assert.match(spec, /No grade|no grade/);
  const plugin = fs.readFileSync(path.join(APP, 'app', 'lib', 'agent-plugin.ts'), 'utf8');
  assert.match(plugin, /'\/api\/compare': \{/);
  assert.match(plugin, /operationId: 'compareDesignSystems'/);
  assert.match(plugin, /mode: \{ type: 'string', enum: \['no-contract'\] \}/);
  const changelog = fs.readFileSync(path.join(APP, '..', '..', 'CHANGELOG.md'), 'utf8');
  assert.match(changelog, /\*\*Compare \(C1 stage 2\)\*\*/);
});

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log(`Compare no-contract: ${failures.length} failing check(s).`);
  process.exit(1);
}
