#!/usr/bin/env node
/**
 * Browser audit no-grade-without-a-contract gate (C1 stage 2).
 *
 * WHY THIS EXISTS
 * The browser audit auto-detected the retired universal scope for every
 * outside host and returned the three live-page checks (v02, v04, v21) with
 * no grade of its own, while its rescore path still graded outside hosts under
 * universal rules. C1 stage 1 (engine 2.0.0) made /api/score answer an outside
 * host without a contract with baseline findings and no score or grade. Stage 2
 * applies the same rule to the browser audit: an outside host without a
 * contract gets the three checks as findings, score and grade null, mode
 * "no-contract"; designesy.org stays Strict; a supplied contract runs contract
 * mode; scope "universal" is retired. The score form's no-contract card must
 * never show a grade or scale marker, and its audit control must not rescore.
 *
 * WHAT IT ASSERTS (offline; route harness, no network, no browser)
 *   1. Outside host, no contract: 200, no-store, mode/scope no-contract, score
 *      and grade null, nullReason no_contract, checks v02 v04 v21, counts,
 *      /DESIGN.md discovery.
 *   2. designesy.org self stays Strict, response shape unchanged, no-store.
 *   3. A contract (content or linked url) runs contract mode: scope contract,
 *      contract validated by the same intake as /api/score, metadata reported,
 *      Strict checks.
 *   4. Request errors match /api/score: contract_shape 400, scope_conflict 400,
 *      contract_not_scoreable 422, body/contract too large 413.
 *   5. scope "universal" is retired: no-contract answer with Deprecation,
 *      Sunset and Link headers during the window, 400 scope_retired from the
 *      sunset; scope "contract" for an outside host without a contract gets
 *      the no-contract answer with the hint, never Strict.
 *   6. Invalid URLs still 400.
 *   7. The no-contract card renders the findings, the audit control and no
 *      grade, /100 or scale marker; the form merges audit checks without a
 *      rescore; copy, spec and OpenAPI state the rule.
 *
 * Usage:  node scripts/check-audit-no-contract.mjs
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
const copy = await import(pathToFileURL(path.join(APP, 'app', 'lib', 'audit-copy.ts')).href);
const verdict = await import(pathToFileURL(path.join(APP, 'app', 'score', 'verdict.ts')).href);
const nc = createHarness({ app: APP }).load('app/lib/own-contract/no-contract.ts');

const lf = (t) => t.replace(/\r\n?/g, '\n');
const fixture = (name) => lf(fs.readFileSync(path.join(FIX, name), 'utf8'));

const pages = {
  'https://outside.example.com/': '<!doctype html><html lang="en"><head><title>Outside</title></head><body><main><h1>Outside</h1></main></body></html>',
  'https://outside-md.example.com/': '<!doctype html><html lang="en"><head><title>Outside MD</title></head><body><main><h1>Outside MD</h1></main></body></html>',
  'https://outside-md.example.com/DESIGN.md': fixture('DM-1.md'),
  'https://www.designesy.org/': '<!doctype html><html lang="en"><head><title>Designesy</title></head><body><main><h1>Designesy</h1></main></body></html>',
  'https://contracts.example.com/DESIGN.md': fixture('DM-1.md'),
};

const h = createHarness({
  app: APP,
  pages,
  lookup: async () => [{ address: '93.184.215.14', family: 4 }],
  stubs: {
    '@google/design.md/linter': { lint },
  },
});

// The browser is off in this gate, so v02 and v04 answer MANUAL at once; PSI
// is stubbed to 404 so v21 answers MANUAL without a network call.
delete process.env.ENABLE_BROWSER_AUDIT;
delete process.env.CDP_ENDPOINT;
delete process.env.PSI_API_KEY;
const route = h.load('app/api/score/audit/route.ts');

let ip = 0;
const realFetch = globalThis.fetch;
async function post(body, extraHeaders = {}) {
  globalThis.fetch = async () => new Response('not found', { status: 404, statusText: 'Not Found' });
  try {
    const res = await route.POST(new Request('https://harness.test/api/score/audit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': `10.9.${Math.floor(ip / 250)}.${(ip++ % 250) + 1}`,
        ...extraHeaders,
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

console.log('browser audit no-contract (C1 stage 2)');

await check('outside host without a contract: 3 findings, score and grade null, reason no contract', async () => {
  const r = await post({ url: 'https://outside.example.com/' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(r.headers.get('deprecation'), null);
  const b = r.body;
  assert.equal(b.ok, true);
  assert.equal(b.mode, 'no-contract');
  assert.equal(b.scope, 'no-contract');
  assert.equal(b.url, 'https://outside.example.com/');
  assert.equal(b.score, null);
  assert.equal(b.grade, null);
  assert.deepEqual(b.nullReason, { code: 'no_contract', detail: copy.AUDIT_NO_CONTRACT_DETAIL });
  assert.match(b.nullReason.detail, /no score and no grade/i);
  assert.deepEqual(b.checks.map((c) => c.id), ['v02', 'v04', 'v21']);
  assert.equal(b.total, 3);
  assert.equal(b.pass + b.warn + b.fail + b.skip + b.manual, 3);
  assert.equal(b.manual, 3);
  assert.equal(b.contract, undefined);
  assert.equal(b.hint, undefined);
  assert.equal(b.deprecation, undefined);
  assert.ok(b.designMd && typeof b.designMd.url === 'string');
  assert.equal(b.designMd.found, false);
  assert.equal(b.designMd.usable, false);
});

await check('/DESIGN.md discovery reports the site own contract on a no-contract answer', async () => {
  const r = await post({ url: 'https://outside-md.example.com/' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  const b = r.body;
  assert.equal(b.mode, 'no-contract');
  assert.equal(b.score, null);
  assert.equal(b.grade, null);
  assert.equal(b.designMd.url, 'https://outside-md.example.com/DESIGN.md');
  assert.equal(b.designMd.found, true);
  assert.equal(b.designMd.usable, true);
  assert.equal(b.designMd.detail, nc.NO_CONTRACT_COPY.found('https://outside-md.example.com/DESIGN.md'));
});

await check('designesy.org self stays Strict, response shape unchanged, fresh', async () => {
  const r = await post({ url: 'https://www.designesy.org/' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const b = r.body;
  assert.equal(b.ok, true);
  assert.equal(b.url, 'https://www.designesy.org/');
  assert.deepEqual(b.checks.map((c) => c.id), ['v02', 'v04', 'v21']);
  assert.equal(b.mode, undefined);
  assert.equal(b.scope, undefined);
  assert.equal(b.score, undefined);
  assert.equal(b.grade, undefined);
  assert.equal(b.nullReason, undefined);
  assert.equal(r.headers.get('deprecation'), null);
});

await check('scope contract on designesy.org without a contract stays Strict and unchanged', async () => {
  const r = await post({ url: 'https://www.designesy.org/', scope: 'contract' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.body.ok, true);
  assert.equal(r.body.mode, undefined);
  assert.equal(r.body.scope, undefined);
  assert.equal(r.body.score, undefined);
  assert.equal(r.body.grade, undefined);
  assert.deepEqual(r.body.checks.map((c) => c.id), ['v02', 'v04', 'v21']);
});

await check('a supplied contract runs contract mode: Strict checks, contract metadata reported, fresh', async () => {
  const inline = await post({ url: 'https://outside.example.com/', contract: { content: fixture('DM-1.md') } });
  assert.equal(inline.status, 200, JSON.stringify(inline.body).slice(0, 300));
  assert.equal(inline.headers.get('cache-control'), 'no-store');
  const b = inline.body;
  assert.equal(b.ok, true);
  assert.equal(b.scope, 'contract');
  assert.equal(b.mode, undefined);
  assert.equal(b.score, undefined);
  assert.equal(b.grade, undefined);
  assert.equal(b.contract.name, 'Fixture Full');
  assert.equal(b.contract.format, 'design.md');
  assert.equal(b.contract.source, 'inline');
  assert.match(b.contract.digest, /^[0-9a-f]{64}$/);
  assert.deepEqual(b.checks.map((c) => c.id), ['v02', 'v04', 'v21']);
  assert.equal(b.total, 3);
  assert.equal(b.pass + b.warn + b.fail + b.skip + b.manual, 3);

  const linked = await post({ url: 'https://outside.example.com/', contract: { url: 'https://contracts.example.com/DESIGN.md' } });
  assert.equal(linked.status, 200, JSON.stringify(linked.body).slice(0, 300));
  assert.equal(linked.body.contract.source, 'url');
  assert.equal(linked.body.contract.url, 'https://contracts.example.com/DESIGN.md');
  assert.equal(linked.body.contract.digest, b.contract.digest);

  const self = await post({ url: 'https://www.designesy.org/', contract: { content: fixture('DM-1.md') } });
  assert.equal(self.status, 200, JSON.stringify(self.body).slice(0, 300));
  assert.equal(self.body.scope, 'contract');
  assert.equal(self.body.contract.name, 'Fixture Full');
});

await check('contract request errors match /api/score: shape 400, conflict 400, unscoreable 422, too large 413', async () => {
  for (const bad of [{}, { content: 'a', url: 'https://x.example.com' }, { content: 5 }, { content: 'a', format: 'yaml' }, { content: 'a', tokenMap: [] }, 'text']) {
    const r = await post({ url: 'https://outside.example.com/', contract: bad });
    assert.deepEqual([r.status, r.body.code], [400, 'contract_shape'], JSON.stringify(bad));
  }
  const conflict = await post({ url: 'https://outside.example.com/', scope: 'contract', contract: { content: fixture('DM-1.md') } });
  assert.deepEqual([conflict.status, conflict.body.code], [400, 'scope_conflict']);
  assert.equal(conflict.body.error, 'Send either `scope: "contract"` or a contract in the request, not both.');
  const unscoreable = await post({ url: 'https://outside.example.com/', contract: { content: 'Just some notes about colors.' } });
  assert.deepEqual([unscoreable.status, unscoreable.body.code], [422, 'contract_not_scoreable']);
  assert.equal(unscoreable.body.error, 'Your contract cannot be scored yet.');
  assert.ok(Array.isArray(unscoreable.body.problems) && unscoreable.body.problems.length > 0);
  const bigBody = await post({ url: 'https://outside.example.com/', contract: { content: `${fixture('DM-1.md')}\n${'x'.repeat(301 * 1024)}` } });
  assert.deepEqual([bigBody.status, bigBody.body.code], [413, 'body_too_large']);
  const bigContract = await post({ url: 'https://outside.example.com/', contract: { content: `${fixture('DM-1.md')}\n${'x'.repeat(260 * 1024)}` } });
  assert.deepEqual([bigContract.status, bigContract.body.code], [413, 'contract_too_large']);
});

await check('scope contract for an outside host without a contract gets no-contract findings with the hint', async () => {
  const r = await post({ url: 'https://outside.example.com/', scope: 'contract' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.body.mode, 'no-contract');
  assert.equal(r.body.scope, 'no-contract');
  assert.equal(r.body.score, null);
  assert.equal(r.body.grade, null);
  assert.equal(r.body.hint, copy.AUDIT_NO_CONTRACT_STRICT);
  assert.equal(r.body.deprecation, undefined);
  assert.match(r.body.hint, /designesy\.org\/DESIGN\.md/);
});

await check('scope universal answers no grade with Deprecation, Sunset and Link headers during the window', async () => {
  const w = await postAt({ url: 'https://outside.example.com/', scope: 'universal' }, '2026-12-23T12:00:00Z');
  assert.equal(w.status, 200);
  assert.equal(w.headers.get('deprecation'), '@1797984000');
  assert.equal(w.headers.get('sunset'), 'Fri, 22 Jan 2027 00:00:00 GMT');
  assert.equal(w.headers.get('link'), nc.universalDeprecationHeaders().Link);
  assert.equal(w.body.mode, 'no-contract');
  assert.equal(w.body.score, null);
  assert.equal(w.body.grade, null);
  assert.deepEqual(w.body.deprecation, { field: 'scope', value: 'universal', since: '2026-12-23', sunset: '2027-01-22', detail: nc.NO_CONTRACT_COPY.universal });
  assert.deepEqual(w.body.checks.map((c) => c.id), ['v02', 'v04', 'v21']);
  const self = await postAt({ url: 'https://www.designesy.org/', scope: 'universal' }, '2026-12-23T12:00:00Z');
  assert.equal(self.status, 200);
  assert.equal(self.body.mode, 'no-contract');
  assert.equal(self.body.score, null);
  assert.equal(self.body.grade, null);
  assert.equal(self.headers.get('deprecation'), '@1797984000');
});

await check('scope universal is refused with 400 scope_retired from the sunset on', async () => {
  const s = await postAt({ url: 'https://outside.example.com/', scope: 'universal' }, '2027-01-22T00:00:00Z');
  assert.equal(s.status, 400);
  assert.equal(s.body.ok, false);
  assert.equal(s.body.code, 'scope_retired');
  assert.equal(s.body.error, nc.NO_CONTRACT_COPY.retired);
});

await check('invalid URL still 400', async () => {
  const bad = await post({ url: '0x08080808' });
  assert.equal(bad.status, 400);
  assert.match(String(bad.body.error), /^Invalid URL/);
});

await check('no-contract card renders the findings and audit control, never a grade, /100 or scale marker', async () => {
  const ts = require('typescript');
  const src = fs.readFileSync(path.join(APP, 'app', 'score', 'no-contract-result.tsx'), 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const mod = { exports: {} };
  const req = (id) => (id === './verdict' ? verdict : require(id));
  new Function('require', 'module', 'exports', outputText)(req, mod, mod.exports);
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const html = renderToStaticMarkup(React.createElement(mod.exports.NoContractResult, {
    url: 'https://outside-md.example.com/',
    result: {
      mode: 'no-contract', total: 18, pass: 12, fail: 1, warn: 1, manual: 2, skip: 2,
      designMd: { url: 'https://outside-md.example.com/DESIGN.md', found: true, usable: true },
      checks: [{ id: 'v02', item: 'Routes render without horizontal overflow', category: 'responsive', status: 'MANUAL', detail: 'needs a browser' }],
    },
    onAudit: () => {},
    auditStatus: 'idle',
    auditError: null,
  }));
  assert.match(html, />No grade</);
  assert.match(html, />No contract, so no grade</);
  assert.equal(copy.AUDIT_NO_CONTRACT_TITLE, verdict.NO_CONTRACT_TITLE);
  assert.match(html, /Run full browser audit/);
  assert.match(html, /The browser audit resolves the browser checks on this page as findings\. With no contract there is no score and no grade\./);
  assert.doesNotMatch(html, /\/100|rs-layout|rs-grade|eg-grade|score-hero-card is-[abcdf]|ResultScale/);
  const err = renderToStaticMarkup(React.createElement(mod.exports.NoContractResult, {
    url: 'https://outside.example.com/',
    result: { mode: 'no-contract', total: 18, pass: 12, fail: 1, warn: 1, manual: 2, skip: 2, checks: [] },
    onAudit: () => {},
    auditStatus: 'error',
    auditError: 'Audit failed.',
  }));
  assert.match(err, /role="alert">Audit failed\./);
});

await check('score form merges no-contract audit checks without a rescore; copy, spec and OpenAPI state the rule', async () => {
  const form = fs.readFileSync(path.join(APP, 'app', 'score', 'score-form.tsx'), 'utf8');
  assert.match(form, /const noContractRun = isNoContract\(result\);/);
  assert.match(form, /noContractRun \? \{ url: scoredUrl \} : \{ url: scoredUrl, scope \}/);
  assert.match(form, /if \(noContractRun \|\| data\.mode === 'no-contract'\)/);
  assert.match(form, /checks: merged,/);
  const branch = form.slice(
    form.indexOf("if (noContractRun || data.mode === 'no-contract')"),
    form.indexOf("const rescoreResp = await fetch('/api/score/rescore'"),
  );
  assert.ok(branch.length > 0, 'the no-contract audit branch is missing');
  assert.doesNotMatch(branch, /rescore/, 'the no-contract audit branch must not rescore');
  assert.match(form, /<NoContractResult[\s\S]{0,220}onAudit=\{\(\) => void handleRunAudit\(\)\}/);

  const routeSrc = fs.readFileSync(path.join(APP, 'app', 'api', 'score', 'audit', 'route.ts'), 'utf8');
  assert.match(routeSrc, /mode: 'no-contract'/);
  assert.match(routeSrc, /score: null/);
  assert.match(routeSrc, /grade: null/);
  assert.match(routeSrc, /skipped: no contract, sound is optional/);
  assert.doesNotMatch(routeSrc, /skipped: scope=universal/);
  assert.match(routeSrc, /discoverDesignMd\(url, safeFetch\)/);

  const ann = copy.auditNoContractAnnouncement({ total: 3, fail: 1, warn: 1 });
  assert.equal(ann, 'No contract, so no grade. 3 browser findings: 1 failed, 1 needs work.');

  const spec = fs.readFileSync(path.join(APP, '..', '..', 'docs', 'contract-mode-spec.md'), 'utf8');
  assert.match(spec, /## 18\. Stage 2: Browser audit/);
  assert.match(spec, /No grade|no grade/);
  const plugin = fs.readFileSync(path.join(APP, 'app', 'lib', 'agent-plugin.ts'), 'utf8');
  assert.match(plugin, /'\/api\/score\/audit': \{/);
  assert.match(plugin, /operationId: 'runBrowserAudit'/);
  const changelog = fs.readFileSync(path.join(APP, '..', '..', 'CHANGELOG.md'), 'utf8');
  assert.match(changelog, /\*\*Browser audit \(C1 stage 2\)\*\*/);
});

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log(`Browser audit no-contract: ${failures.length} failing check(s).`);
  process.exit(1);
}
