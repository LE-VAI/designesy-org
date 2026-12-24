#!/usr/bin/env node
/**
 * Drift monitor no-grade-without-a-contract gate (C1 stage 2).
 *
 * WHY THIS EXISTS
 * The drift monitor re-runs the 12 drift checks and always returned a
 * governance score and grade, including for outside hosts with no contract.
 * C1 stage 1 (engine 2.0.0) made /api/score answer an outside host without a
 * contract with baseline findings and no score or grade. Stage 2 applies the
 * same rule to the monitor: an outside host without a contract gets the 10
 * monitor checks and the 12 drift checks as findings, score and grade null,
 * mode "no-contract"; designesy.org stays Strict; a supplied contract runs
 * contract mode, graded; scope "universal" is retired. The /monitor page must
 * never show a grade or scale marker for an outside site without a contract.
 *
 * WHAT IT ASSERTS (offline; route harness, no network)
 *   1. Outside host, no contract: 200, no-store, mode/scope no-contract, score
 *      and grade null, nullReason no_contract, 10 monitor checks and 12 drift
 *      checks, m03/m04/m07 SKIP with the no-contract reason, no currentSnapshot,
 *      /DESIGN.md discovery, never through the cached scoreMonitor wrapper.
 *   2. A page with no custom properties SKIPs d01 without a contract, with the
 *      no-contract detail.
 *   3. designesy.org self stays Strict and graded, through the cached wrapper.
 *   4. A contract (content or linked url) runs contract mode: graded, fresh,
 *      contract validated by the same intake as /api/score, contract metadata
 *      reported, history-based checks and cadence still computed.
 *   5. Request errors match /api/score: contract_shape 400, scope_conflict 400,
 *      contract_not_scoreable 422, body/contract too large 413.
 *   6. scope "universal" is retired: no-contract answer with Deprecation,
 *      Sunset and Link headers during the window, 400 scope_retired from the
 *      sunset; scope "contract" for an outside host without a contract gets
 *      the no-contract answer with the hint, never Strict.
 *   7. No-contract with history: m01 PASSes, m03/m04/m07 still SKIP, no score
 *      or grade and no currentSnapshot is returned.
 *   8. An unreachable page answers no findings and says why.
 *   9. The no-contract side component renders the reason and findings counts,
 *      never a grade, /100 or empty verdict row; the form has no grade path
 *      for a no-contract result and sends a contract when attached.
 *
 * Usage:  node scripts/check-monitor-no-contract.mjs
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
const copy = await import(pathToFileURL(path.join(APP, 'app', 'lib', 'monitor-copy.ts')).href);
const verdict = await import(pathToFileURL(path.join(APP, 'app', 'score', 'verdict.ts')).href);
const nc = createHarness({ app: APP }).load('app/lib/own-contract/no-contract.ts');

const lf = (t) => t.replace(/\r\n?/g, '\n');
const fixture = (name) => lf(fs.readFileSync(path.join(FIX, name), 'utf8'));
const site = (name, ext) => lf(fs.readFileSync(path.join(FIX, 'sites', `${name}.${ext}`), 'utf8'));

const pages = {
  'https://outside.example.com/': site('S-1', 'html'),
  'https://outside.example.com/site.css': site('S-1', 'css'),
  'https://outside-md.example.com/': site('S-1', 'html'),
  'https://outside-md.example.com/site.css': site('S-1', 'css'),
  'https://outside-md.example.com/DESIGN.md': fixture('DM-1.md'),
  'https://www.designesy.org/': site('S-1', 'html'),
  'https://www.designesy.org/site.css': site('S-1', 'css'),
  'https://contracts.example.com/DESIGN.md': fixture('DM-1.md'),
  // A page with no custom properties: d01 is pure absence and must SKIP when no contract is sent.
  'https://plain.example.com/': '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Plain</title><style>body{color:#111;background:#fff;padding:16px}.x{margin:16px}</style></head><body><main><h1>Plain</h1><p>No custom properties here.</p></main></body></html>',
};

let cacheCalls = 0;
let callerSeq = 0;
const h = createHarness({
  app: APP,
  pages,
  stubs: {
    '@google/design.md/linter': { lint },
    'next/cache': { unstable_cache: (fn) => (...a) => { cacheCalls++; return fn(...a); } },
  },
});
const route = h.load('app/api/monitor/route.ts');

async function post(body, extraHeaders = {}) {
  callerSeq++;
  const res = await route.POST(new Request('https://harness.test/api/monitor', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': `203.0.113.${callerSeq % 250}`,
      ...extraHeaders,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }));
  const text = await res.text();
  let parsed;
  try { parsed = JSON.parse(text); } catch { parsed = text; }
  return { status: res.status, headers: res.headers, body: parsed };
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

console.log('monitor no-contract (C1 stage 2)');

const DRIFT_IDS = ['d01', 'd02', 'd03', 'd04', 'd05', 'd06', 'd07', 'd08', 'd09', 'd10', 'd11', 'd12'];
const MONITOR_IDS = ['m01', 'm02', 'm03', 'm04', 'm05', 'm06', 'm07', 'm08', 'm09', 'm10'];

await check('outside host without a contract: monitor and drift findings, score and grade null, reason no contract', async () => {
  const before = cacheCalls;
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
  assert.deepEqual(b.nullReason, { code: 'no_contract', detail: copy.MONITOR_NO_CONTRACT_DETAIL });
  assert.match(b.nullReason.detail, /no score and no grade/i);
  assert.equal(b.currentSnapshot, undefined, 'a no-contract run has no scored snapshot');
  assert.equal(b.driftChecks.length, 12);
  assert.deepEqual(b.driftChecks.map((c) => c.id), DRIFT_IDS);
  assert.equal(b.monitorChecks.length, 10);
  assert.deepEqual(b.monitorChecks.map((c) => c.id), MONITOR_IDS);
  assert.equal(b.total, 10);
  assert.equal(b.pass + b.warn + b.fail + b.skip, 10);
  const byId = Object.fromEntries(b.monitorChecks.map((c) => [c.id, c]));
  assert.equal(byId.m03.status, 'SKIP');
  assert.equal(byId.m03.detail, 'skipped: no contract: score delta runs in contract mode');
  assert.equal(byId.m04.status, 'SKIP');
  assert.equal(byId.m04.detail, 'skipped: no contract: score trend runs in contract mode');
  assert.equal(byId.m07.status, 'SKIP');
  assert.equal(byId.m07.detail, 'skipped: no contract: score degradation runs in contract mode');
  assert.equal(byId.m10.status, 'SKIP');
  assert.ok(b.tokensExtracted > 0);
  assert.equal(b.hint, undefined);
  assert.equal(b.deprecation, undefined);
  assert.ok(Array.isArray(b.alerts));
  assert.ok(b.designMd && typeof b.designMd.url === 'string');
  assert.equal(b.designMd.found, false);
  assert.equal(b.designMd.usable, false);
  assert.equal(cacheCalls, before, 'a no-contract run must not use the cached scoreMonitor wrapper');
});

await check('a page with no custom properties SKIPs d01 without a contract, with the no-contract detail', async () => {
  const r = await post({ url: 'https://plain.example.com/' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.body.mode, 'no-contract');
  assert.equal(r.body.score, null);
  const d01 = r.body.driftChecks.find((c) => c.id === 'd01');
  assert.equal(d01.status, 'SKIP');
  assert.match(d01.detail, /skipped: no contract/);
  assert.doesNotMatch(d01.detail, /scope=universal/);
});

await check('/DESIGN.md discovery reports the site own contract on a no-contract answer', async () => {
  const r = await post({ url: 'https://outside-md.example.com/' });
  assert.equal(r.status, 200);
  const b = r.body;
  assert.equal(b.mode, 'no-contract');
  assert.equal(b.score, null);
  assert.equal(b.grade, null);
  assert.equal(b.designMd.url, 'https://outside-md.example.com/DESIGN.md');
  assert.equal(b.designMd.found, true);
  assert.equal(b.designMd.usable, true);
  assert.equal(b.designMd.detail, nc.NO_CONTRACT_COPY.found('https://outside-md.example.com/DESIGN.md'));
});

await check('designesy.org self stays Strict and graded, through the cached wrapper', async () => {
  const before = cacheCalls;
  const r = await post({ url: 'https://www.designesy.org/' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const b = r.body;
  assert.equal(b.ok, true);
  assert.equal(b.scope, undefined);
  assert.equal(typeof b.score, 'number');
  assert.ok(['A', 'B', 'C', 'D', 'F'].includes(b.grade));
  assert.equal(b.driftChecks.length, 12);
  assert.equal(b.monitorChecks.length, 10);
  assert.equal(b.currentSnapshot.score, b.score);
  assert.equal(b.mode, undefined);
  assert.equal(b.nullReason, undefined);
  assert.equal(cacheCalls, before + 1, 'designesy.org without a contract keeps using scoreMonitor');
});

await check('a supplied contract runs contract mode: graded, fresh, contract metadata reported, history computed', async () => {
  const before = cacheCalls;
  const inline = await post({ url: 'https://outside.example.com/', contract: { content: fixture('DM-1.md') } });
  assert.equal(inline.status, 200, JSON.stringify(inline.body).slice(0, 300));
  assert.equal(inline.headers.get('cache-control'), 'no-store');
  const b = inline.body;
  assert.equal(b.ok, true);
  assert.equal(b.scope, 'contract');
  assert.equal(typeof b.score, 'number');
  assert.ok(['A', 'B', 'C', 'D', 'F'].includes(b.grade));
  assert.equal(b.driftChecks.length, 12);
  assert.equal(b.monitorChecks.length, 10);
  assert.equal(b.mode, undefined);
  assert.equal(b.contract.name, 'Fixture Full');
  assert.equal(b.contract.format, 'design.md');
  assert.equal(b.contract.source, 'inline');
  assert.match(b.contract.digest, /^[0-9a-f]{64}$/);
  assert.equal(cacheCalls, before, 'a contract run must not use the cached scoreMonitor wrapper');
  assert.ok(b.currentSnapshot && typeof b.currentSnapshot.tokensExtracted === 'number');

  // The score-based checks run in contract mode when history is supplied.
  const snap = b.currentSnapshot;
  const second = await post({ url: 'https://outside.example.com/', history: [snap], contract: { content: fixture('DM-1.md') } });
  assert.equal(second.status, 200, JSON.stringify(second.body).slice(0, 300));
  const m = Object.fromEntries(second.body.monitorChecks.map((c) => [c.id, c]));
  assert.equal(m.m01.status, 'PASS');
  assert.equal(m.m03.status, 'PASS');
  assert.equal(m.m07.status, 'PASS');
  assert.equal(typeof second.body.score, 'number');

  // m02 is still measured per request in contract mode: a 3-day-old run fails a daily cadence.
  const old = { ...snap, timestamp: new Date(Date.now() - 3 * 86400000).toISOString() };
  const daily = await post({ url: 'https://outside.example.com/', history: [old], cadence: 'daily', contract: { content: fixture('DM-1.md') } });
  assert.equal(daily.status, 200);
  assert.equal(daily.body.monitorChecks.find((c) => c.id === 'm02').status, 'FAIL');
  assert.equal(cacheCalls, before);

  const linked = await post({ url: 'https://outside.example.com/', contract: { url: 'https://contracts.example.com/DESIGN.md' } });
  assert.equal(linked.status, 200, JSON.stringify(linked.body).slice(0, 300));
  assert.equal(linked.body.contract.source, 'url');
  assert.equal(linked.body.contract.url, 'https://contracts.example.com/DESIGN.md');
  assert.equal(linked.body.contract.digest, b.contract.digest);
  assert.equal(cacheCalls, before);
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
  assert.equal(r.status, 200);
  assert.equal(r.body.mode, 'no-contract');
  assert.equal(r.body.scope, 'no-contract');
  assert.equal(r.body.score, null);
  assert.equal(r.body.grade, null);
  assert.equal(r.body.hint, copy.MONITOR_NO_CONTRACT_STRICT);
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

await check('no-contract with history: m01 PASSes, score checks still SKIP, no snapshot returned', async () => {
  const first = await post({ url: 'https://outside.example.com/', contract: { content: fixture('DM-1.md') } });
  assert.equal(first.status, 200);
  const snap = first.body.currentSnapshot;
  assert.ok(snap);
  const r = await post({ url: 'https://outside.example.com/', history: [snap] });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  const b = r.body;
  assert.equal(b.mode, 'no-contract');
  assert.equal(b.score, null);
  assert.equal(b.grade, null);
  assert.equal(b.currentSnapshot, undefined);
  const m = Object.fromEntries(b.monitorChecks.map((c) => [c.id, c]));
  assert.equal(m.m01.status, 'PASS');
  assert.equal(m.m02.status, 'PASS');
  assert.equal(m.m03.status, 'SKIP');
  assert.equal(m.m04.status, 'SKIP');
  assert.equal(m.m07.status, 'SKIP');
  assert.equal(m.m05.status, 'PASS');
  assert.equal(m.m08.status, 'PASS');
  assert.equal(b.baseline && b.baseline.tokensExtracted, snap.tokensExtracted);
  assert.equal(b.previous && b.previous.tokensExtracted, snap.tokensExtracted);
});

await check('an unreachable page answers no findings and says why; invalid URL still 400', async () => {
  const down = await post({ url: 'https://down.example.com/' });
  assert.equal(down.status, 200, JSON.stringify(down.body).slice(0, 300));
  assert.equal(down.body.mode, 'no-contract');
  assert.equal(down.body.unreachable, true);
  assert.equal(down.body.driftChecks.length, 0);
  assert.equal(down.body.monitorChecks.length, 0);
  assert.equal(down.body.total, 0);
  assert.equal(down.body.designMd, null);
  assert.equal(down.body.score, null);
  assert.equal(down.body.grade, null);
  assert.match(down.body.unreachableDetail, /No findings are reported/);
  const bad = await post({ url: '0x08080808' });
  assert.equal(bad.status, 400);
  assert.match(String(bad.body.error), /^Invalid URL/);
});

await check('no-contract side renders the reason, counts and action, and never a grade or /100', async () => {
  const ts = require('typescript');
  const src = fs.readFileSync(path.join(APP, 'app', 'monitor', 'monitor-no-contract.tsx'), 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const mod = { exports: {} };
  const req = (id) => (id === '../score/verdict' ? verdict : id === '../lib/monitor-copy' ? copy : require(id));
  new Function('require', 'module', 'exports', outputText)(req, mod, mod.exports);
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const html = renderToStaticMarkup(React.createElement(mod.exports.MonitorNoContractSide, {
    url: 'https://outside-md.example.com/',
    result: {
      total: 10, fail: 2, warn: 1, skip: 6,
      driftChecks: Array.from({ length: 12 }, () => ({ status: 'PASS' })),
      designMd: { url: 'https://outside-md.example.com/DESIGN.md', found: true, usable: true },
    },
  }));
  assert.match(html, />No grade</);
  assert.match(html, />No contract, so no grade</);
  assert.equal(copy.MONITOR_NO_CONTRACT_TITLE, verdict.NO_CONTRACT_TITLE);
  assert.match(html, /10 monitor checks and the 12 drift checks below are findings, with no score and no grade/);
  assert.match(html, /10 monitor findings/);
  assert.match(html, /12 drift findings/);
  assert.match(html, /This site publishes a DESIGN\.md at https:\/\/outside-md\.example\.com\/DESIGN\.md\./);
  assert.match(html, /href="\/score\/contract\?url=https%3A%2F%2Foutside-md\.example\.com%2F&amp;contract=https%3A%2F%2Foutside-md\.example\.com%2FDESIGN\.md"/);
  assert.doesNotMatch(html, /eg-grade|eg-verdict-row|\/100|\b[ABCDF]\b<\/span>/);
});

await check('monitor form has no grade path for a no-contract result and draws the no-contract side', async () => {
  const form = fs.readFileSync(path.join(APP, 'app', 'monitor', 'monitor-form.tsx'), 'utf8');
  assert.match(form, /const noContract = !!result && phase === 'done' && isNoContract\(result\)/);
  assert.match(form, /result && phase === 'done' && !noContract/);
  assert.match(form, /verdictNode=\{\s*noContract && result\s*\?\s*<MonitorNoContractSide/);
  assert.match(form, /doneAnnouncement=\{noContract && result \? monitorNoContractAnnouncement\(result\)/);
  assert.match(form, /<ContractAttach/);
  assert.match(form, /!noContract && scores\.length > 1/);
  assert.match(form, /phase === 'done' && !noContract && history\.length > 0/);
  assert.match(form, /data\.designMd\?\.usable/);
  assert.doesNotMatch(form, /Segmented|SCOPES/);
  const page = fs.readFileSync(path.join(APP, 'app', 'monitor', 'page.tsx'), 'utf8');
  assert.doesNotMatch(page, /Monitor any URL/);
  assert.match(page, /Without one the score checks do not apply and the rest come back as findings/);
  assert.match(page, /Score and grade apply in contract mode: designesy\.org always, or any site that sends a contract\. Without one the checks are findings\./);
  const ann = copy.monitorNoContractAnnouncement({ total: 10, fail: 2, warn: 1 });
  assert.equal(ann, 'No contract, so no grade. 10 monitor findings: 2 failed, 1 needs work.');
});

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log(`Drift monitor no-contract: ${failures.length} failing check(s).`);
  process.exit(1);
}
