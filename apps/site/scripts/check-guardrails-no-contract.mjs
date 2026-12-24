#!/usr/bin/env node
/**
 * Guardrails no-grade-without-a-contract gate (C1 stage 2).
 *
 * WHY THIS EXISTS
 * Guardrails is the emitter: POST /api/guardrails fetches a page's :root
 * tokens, writes six files and runs six emission checks (g01 to g06), and
 * before this change returned a score and a letter grade for every URL, the
 * "universal" behaviour C1 stage 1 (engine 2.0.0) retired on /api/score.
 * Stage 2 applies the same rule to the last instrument: an outside host
 * without a contract still gets the six files and the six emission checks as
 * findings, with score and grade null, mode "no-contract"; designesy.org
 * stays Strict, graded and cached; a supplied contract runs contract mode,
 * graded, validated as /api/score validates one; scope "universal" is
 * retired. The /guardrails page must never show a grade or scale marker for
 * an outside site without a contract.
 *
 * WHAT IT ASSERTS (offline; route harness, no network)
 *   1. Outside host, no contract: 200, no-store, mode/scope no-contract, score
 *      and grade null, nullReason no_contract, six checks g01 to g06, the bundle
 *      still written, tokensExtracted, /DESIGN.md discovery, never through the
 *      cached emitGuardrails wrapper.
 *   2. /DESIGN.md discovery reports the site's own contract.
 *   3. designesy.org self stays Strict and graded, through the cached wrapper,
 *      response shape unchanged.
 *   4. A contract (content or linked url) runs contract mode: graded, fresh,
 *      contract validated by the same intake as /api/score, contract metadata
 *      reported, bundle and checks present.
 *   5. Contract request errors match /api/score: contract_shape 400,
 *      scope_conflict 400, contract_not_scoreable 422, body/contract too large
 *      413.
 *   6. scope "universal" is retired: no-contract answer with Deprecation,
 *      Sunset and Link headers during the window, 400 scope_retired from the
 *      sunset; scope "contract" for an outside host without a contract gets
 *      the no-contract answer with the hint, never Strict.
 *   7. An unreachable page answers no findings and says why; invalid URL still
 *      400.
 *   8. The no-contract side component renders the reason and counts, never a
 *      grade, /100 or empty verdict row; the form has no grade path for a
 *      no-contract result and sends a contract when attached.
 *
 * Usage:  node scripts/check-guardrails-no-contract.mjs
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
const copy = await import(pathToFileURL(path.join(APP, 'app', 'lib', 'guardrails-copy.ts')).href);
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
  // A page with no custom properties: the emission checks fail, the bundle is still written.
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
const route = h.load('app/api/guardrails/route.ts');

async function post(body, extraHeaders = {}) {
  callerSeq++;
  const res = await route.POST(new Request('https://harness.test/api/guardrails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': `203.0.113.${(callerSeq % 200) + 20}`,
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

console.log('guardrails no-contract (C1 stage 2)');

const GUARDRAILS_IDS = ['g01', 'g02', 'g03', 'g04', 'g05', 'g06'];
const BUNDLE_KEYS = ['tokens', 'lintConfig', 'agentRules', 'componentContract', 'antiPatterns', 'designMd'];

await check('outside host without a contract: six files and six findings, score and grade null, reason no contract', async () => {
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
  assert.deepEqual(b.nullReason, { code: 'no_contract', detail: copy.GUARDRAILS_NO_CONTRACT_DETAIL });
  assert.match(b.nullReason.detail, /no score and no grade/i);
  assert.equal(b.checks.length, 6);
  assert.deepEqual(b.checks.map((c) => c.id), GUARDRAILS_IDS);
  assert.equal(b.total, 6);
  assert.equal(b.pass + b.warn + b.fail, 6);
  assert.ok(b.tokensExtracted > 0);
  assert.ok(b.bundle && typeof b.bundle === 'object');
  assert.deepEqual(Object.keys(b.bundle).sort(), [...BUNDLE_KEYS].sort());
  assert.ok(b.bundle.tokens && b.bundle.lintConfig && typeof b.bundle.agentRules === 'string');
  assert.ok(typeof b.bundle.designMd === 'string' && b.bundle.designMd.length > 0);
  assert.equal(b.hint, undefined);
  assert.equal(b.deprecation, undefined);
  assert.ok(b.designMd && typeof b.designMd.url === 'string');
  assert.equal(b.designMd.url, 'https://outside.example.com/DESIGN.md');
  assert.equal(b.designMd.found, false);
  assert.equal(b.designMd.usable, false);
  assert.equal(cacheCalls, before, 'a no-contract run must not use the cached emitGuardrails wrapper');
});

await check('a page with no custom properties still answers findings and a bundle, with no grade', async () => {
  const r = await post({ url: 'https://plain.example.com/' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.body.mode, 'no-contract');
  assert.equal(r.body.score, null);
  assert.equal(r.body.grade, null);
  assert.equal(r.body.total, 6);
  assert.equal(r.body.fail, 5, 'g01 to g04 and g06 fail with no tokens; g05 documents anti-patterns and PASSes');
  assert.equal(r.body.pass, 1);
  assert.ok(r.body.bundle && Object.keys(r.body.bundle).length === 6);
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

await check('designesy.org self stays Strict and graded, through the cached wrapper, response shape unchanged', async () => {
  const before = cacheCalls;
  const r = await post({ url: 'https://www.designesy.org/' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const b = r.body;
  assert.equal(b.ok, true);
  assert.equal(b.scope, undefined);
  assert.equal(b.mode, undefined);
  assert.equal(b.nullReason, undefined);
  assert.equal(typeof b.score, 'number');
  assert.ok(['A', 'B', 'C', 'D', 'F'].includes(b.grade));
  assert.equal(b.checks.length, 6);
  assert.deepEqual(b.checks.map((c) => c.id), GUARDRAILS_IDS);
  assert.equal(b.total, 6);
  assert.ok(b.bundle && Object.keys(b.bundle).length === 6);
  assert.ok(b.tokensExtracted > 0);
  assert.equal(cacheCalls, before + 1, 'designesy.org without a contract keeps using emitGuardrails');
});

await check('a supplied contract runs contract mode: graded, fresh, contract metadata reported, bundle and checks present', async () => {
  const before = cacheCalls;
  const inline = await post({ url: 'https://outside.example.com/', contract: { content: fixture('DM-1.md') } });
  assert.equal(inline.status, 200, JSON.stringify(inline.body).slice(0, 300));
  assert.equal(inline.headers.get('cache-control'), 'no-store');
  const b = inline.body;
  assert.equal(b.ok, true);
  assert.equal(b.scope, 'contract');
  assert.equal(typeof b.score, 'number');
  assert.ok(['A', 'B', 'C', 'D', 'F'].includes(b.grade));
  assert.equal(b.mode, undefined);
  assert.equal(b.nullReason, undefined);
  assert.equal(b.checks.length, 6);
  assert.equal(b.total, 6);
  assert.ok(b.bundle && Object.keys(b.bundle).length === 6);
  assert.ok(b.tokensExtracted > 0);
  assert.equal(b.contract.name, 'Fixture Full');
  assert.equal(b.contract.format, 'design.md');
  assert.equal(b.contract.source, 'inline');
  assert.match(b.contract.digest, /^[0-9a-f]{64}$/);
  assert.equal(cacheCalls, before, 'a contract run must not use the cached emitGuardrails wrapper');

  const linked = await post({ url: 'https://outside.example.com/', contract: { url: 'https://contracts.example.com/DESIGN.md' } });
  assert.equal(linked.status, 200, JSON.stringify(linked.body).slice(0, 300));
  assert.equal(linked.body.scope, 'contract');
  assert.equal(typeof linked.body.score, 'number');
  assert.equal(linked.body.contract.source, 'url');
  assert.equal(linked.body.contract.url, 'https://contracts.example.com/DESIGN.md');
  assert.equal(linked.body.contract.digest, b.contract.digest);
  assert.equal(cacheCalls, before);

  // A self-host request with a contract also runs contract mode, fresh.
  const self = await post({ url: 'https://www.designesy.org/', contract: { content: fixture('DM-1.md') } });
  assert.equal(self.status, 200, JSON.stringify(self.body).slice(0, 300));
  assert.equal(self.body.scope, 'contract');
  assert.equal(typeof self.body.score, 'number');
  assert.equal(self.body.contract.source, 'inline');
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
  const huge = await post({ url: 'https://outside.example.com/', contract: { content: `${fixture('DM-1.md')}\n${'x'.repeat(520 * 1024)}` } });
  assert.deepEqual([huge.status, huge.body.error], [413, 'Request body is larger than 512 KB.']);
  const bigContract = await post({ url: 'https://outside.example.com/', contract: { content: `${fixture('DM-1.md')}\n${'x'.repeat(260 * 1024)}` } });
  assert.deepEqual([bigContract.status, bigContract.body.code], [413, 'contract_too_large']);
  const badJson = await post('{not json');
  assert.equal(badJson.status, 400);
});

await check('scope contract for an outside host without a contract gets no-contract findings with the hint', async () => {
  const r = await post({ url: 'https://outside.example.com/', scope: 'contract' });
  assert.equal(r.status, 200);
  assert.equal(r.body.mode, 'no-contract');
  assert.equal(r.body.scope, 'no-contract');
  assert.equal(r.body.score, null);
  assert.equal(r.body.grade, null);
  assert.equal(r.body.hint, copy.GUARDRAILS_NO_CONTRACT_STRICT);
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
  assert.equal(s.headers.get('deprecation'), '@1797984000');
});

await check('an unreachable page answers no findings and says why; invalid URL still 400', async () => {
  const down = await post({ url: 'https://down.example.com/' });
  assert.equal(down.status, 200, JSON.stringify(down.body).slice(0, 300));
  assert.equal(down.body.mode, 'no-contract');
  assert.equal(down.body.unreachable, true);
  assert.equal(down.body.checks.length, 0);
  assert.equal(down.body.bundle, null);
  assert.equal(down.body.total, 0);
  assert.equal(down.body.tokensExtracted, 0);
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
  const src = fs.readFileSync(path.join(APP, 'app', 'guardrails', 'guardrails-no-contract.tsx'), 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const mod = { exports: {} };
  const req = (id) => (id === '../score/verdict' ? verdict : id === '../lib/guardrails-copy' ? copy : require(id));
  new Function('require', 'module', 'exports', outputText)(req, mod, mod.exports);
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const html = renderToStaticMarkup(React.createElement(mod.exports.GuardrailsNoContractSide, {
    url: 'https://outside-md.example.com/',
    result: {
      total: 6, fail: 2, warn: 1,
      designMd: { url: 'https://outside-md.example.com/DESIGN.md', found: true, usable: true },
    },
  }));
  assert.match(html, />No grade</);
  assert.match(html, />No contract, so no grade</);
  assert.equal(copy.GUARDRAILS_NO_CONTRACT_TITLE, verdict.NO_CONTRACT_TITLE);
  assert.match(html, /6 emission checks below are findings, with no score and no grade\. The six files are still written\./);
  assert.match(html, /6 emission findings/);
  assert.match(html, /2 failed/);
  assert.match(html, /1 needs work/);
  assert.match(html, /This site publishes a DESIGN\.md at https:\/\/outside-md\.example\.com\/DESIGN\.md\./);
  assert.match(html, /href="\/score\/contract\?url=https%3A%2F%2Foutside-md\.example\.com%2F&amp;contract=https%3A%2F%2Foutside-md\.example\.com%2FDESIGN\.md"/);
  assert.doesNotMatch(html, /eg-grade|eg-verdict-row|\/100|\b[ABCDF]\b<\/span>/);
});

await check('guardrails form has no grade path for a no-contract result and draws the no-contract side', async () => {
  const form = fs.readFileSync(path.join(APP, 'app', 'guardrails', 'guardrails-form.tsx'), 'utf8');
  assert.match(form, /const noContract = !!result && phase === 'done' && isNoContract\(result\)/);
  assert.match(form, /result && phase === 'done' && !noContract/);
  assert.match(form, /verdictNode=\{\s*noContract && result\s*\?\s*<GuardrailsNoContractSide/);
  assert.match(form, /doneAnnouncement=\{noContract && result \? guardrailsNoContractAnnouncement\(result\)/);
  assert.match(form, /<ContractAttach/);
  assert.match(form, /data\.designMd\?\.usable/);
  assert.match(form, /noContract \? 'No grade' : 'Strict rules'/);
  assert.doesNotMatch(form, /Segmented|SCOPES/);
  const page = fs.readFileSync(path.join(APP, 'app', 'guardrails', 'page.tsx'), 'utf8');
  assert.doesNotMatch(page, /Emit guardrails from any|any design system/i);
  assert.match(page, /Without one the checks are findings\./);
  assert.match(page, /Without a contract the six checks come back as findings, with no score and no grade\./);
  const ann = copy.guardrailsNoContractAnnouncement({ total: 6, fail: 2, warn: 1 });
  assert.equal(ann, 'No contract, so no grade. 6 emission findings: 2 failed, 1 needs work.');
});

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log(`Guardrails no-contract: ${failures.length} failing check(s).`);
  process.exit(1);
}
