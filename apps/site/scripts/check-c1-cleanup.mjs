#!/usr/bin/env node
/**
 * C1 follow-up cleanups gate: rescore, MCP descriptors and the report.
 *
 * WHY THIS EXISTS
 * Stage 1 (engine 2.0.0) and stage 2 (six instruments) left three coherence
 * gaps: /api/score/rescore still auto-detected the retired universal scope and
 * graded an outside host with no contract; the MCP tool descriptions still
 * promised a grade from drift, readiness, guardrails, monitor, compare and
 * report; and /api/report treated a no-contract drift or readiness sub-result
 * as an engine failure (rp03/rp04 FAIL) while the report page expected a grade.
 *
 * WHAT IT ASSERTS (offline; route harness, no network)
 *   1. Rescore, outside host with no contract: 200, no-store, mode/scope
 *      no-contract, score and grade null, nullReason no_contract, the 18
 *      baseline checks as findings with the audit's verdict folded in
 *      (v21 PASS replaces the MANUAL finding), never a grade.
 *   2. Rescore, designesy.org self host: Strict graded path unchanged (a
 *      number score and a letter grade).
 *   3. Rescore, contract supplied: contract mode (own-contract) with the
 *      audit verdict merged into the baseline layer and a receipt.
 *   4. Rescore, scope universal: retired (deprecation headers/body during the
 *      window, 400 scope_retired from the sunset); scope contract on an
 *      outside host without a contract gets the no-contract answer with hint;
 *      invalid URL and empty verdicts still 400.
 *   5. MCP descriptors: hosted, PyPI and the /docs/mcp registry describe the
 *      no-grade rule for the six tools; the five whose routes accept a
 *      contract declare and forward it only when given; report takes no
 *      contract; OpenAPI report schema marks compositeScore/compositeGrade
 *      nullable and adds noContract.
 *   6. /api/report: no-contract score/drift/readiness answers give noContract
 *      true, no compositeScore/compositeGrade, rp03/rp04/rp05/rp06/rp08 SKIP,
 *      rp07 PASS, drift.score null; graded answers keep the composite and PASS
 *      synthesis. ReportNoContractSide renders no grade, no /100 and no scale
 *      marker; the report page states the rule; the report MCP App withholds
 *      the dial for a no-contract result.
 *   7. CHANGELOG and contract-mode spec section 23 record the cleanups.
 *
 * Usage:  node scripts/check-c1-cleanup.mjs
 * Exits 1 on any failure. Needs Node 22.18+ and installed site dependencies.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.join(HERE, '..');
const REPO = path.join(APP, '..', '..');
const FIX = path.join(HERE, 'fixtures', 'own-contract');
const require = createRequire(import.meta.url);
const { createHarness } = require('./lib/route-harness.js');

const { lint } = await import('@google/design.md/linter');
const verdict = await import(pathToFileURL(path.join(APP, 'app', 'score', 'verdict.ts')).href);
const lf = (t) => t.replace(/\r\n?/g, '\n');
const fixture = (name) => lf(fs.readFileSync(path.join(FIX, name), 'utf8'));
const CONTRACT_TEXT = fixture('DM-1.md');

const SITE_CSS = ':root{--ink:#111111;--paper:#ffffff;--accent:#0a5cff;--space:16px}body{color:var(--ink);background:var(--paper);font-family:Inter,sans-serif;font-size:16px;line-height:1.5}h1{font-size:32px;margin:0 0 16px}main{max-width:720px;padding:24px}';
const page = (title) => `<!doctype html><html lang="en"><head><title>${title}</title><style>${SITE_CSS}</style></head><body><main><h1>${title}</h1><p>Designesy checks this page.</p><a href="/about">About</a></main></body></html>`;
const pages = {
  'https://outside.example.com/': fixture(path.join('sites', 'S-1.html')),
  'https://outside.example.com/site.css': fixture(path.join('sites', 'S-1.css')),
  'https://outside-md.example.com/': page('Outside MD'),
  'https://outside-md.example.com/DESIGN.md': CONTRACT_TEXT,
  'https://www.designesy.org/': page('Designesy'),
  'https://contracts.example.com/DESIGN.md': CONTRACT_TEXT,
};

const h = createHarness({
  app: APP,
  pages,
  lookup: async () => [{ address: '93.184.215.14', family: 4 }],
  stubs: { '@google/design.md/linter': { lint } },
});

let ip = 0;
async function postAt(routeFile, body, iso) {
  const RealDate = globalThis.Date;
  const fixed = new RealDate(iso).getTime();
  class FixedDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(fixed);
      else super(...args);
    }
    static now() { return fixed; }
  }
  if (iso) globalThis.Date = FixedDate;
  const route = h.load(routeFile);
  try {
    const res = await route.POST(new Request('https://harness.test/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.8.${Math.floor(ip / 250)}.${(ip++ % 250) + 1}` },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }));
    const text = await res.text();
    let parsed;
    try { parsed = JSON.parse(text); } catch { parsed = text; }
    return { status: res.status, headers: res.headers, body: parsed };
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

console.log('c1 follow-up cleanups');

// ── 1. /api/score/rescore ───────────────────────────────────────────────────
const RESCORE = 'app/api/score/rescore/route.ts';
const verdicts = [
  { id: 'v21', status: 'PASS', detail: 'LCP 1.1 s, INP 90 ms, CLS 0.01' },
  { id: 'v06', status: 'FAIL', detail: 'not an audit check' },
];

await check('rescore: outside host without a contract gets findings, no score and no grade', async () => {
  const r = await postAt(RESCORE, { url: 'https://outside.example.com/', checks: verdicts });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const b = r.body;
  assert.equal(b.ok, true);
  assert.equal(b.mode, 'no-contract');
  assert.equal(b.scope, 'no-contract');
  assert.equal(b.score, null);
  assert.equal(b.grade, null);
  assert.deepEqual(b.nullReason, { code: 'no_contract', detail: b.nullReason.detail });
  assert.match(b.nullReason.detail, /no score and no grade/i);
  assert.equal(b.total, 18);
  assert.equal(b.checks.length, 18);
  const v21 = b.checks.find((c) => c.id === 'v21');
  assert.equal(v21.status, 'PASS', 'the audit verdict is merged into the findings');
  assert.match(v21.detail, /LCP 1\.1 s/);
  assert.equal(b.checks.find((c) => c.id === 'v06'), undefined, 'a non-audit verdict is dropped');
  assert.equal(b.pass + b.warn + b.fail + b.skip + b.manual, 18);
});

await check('rescore: designesy.org keeps its Strict graded path', async () => {
  const r = await postAt(RESCORE, { url: 'https://www.designesy.org/', scope: 'contract', checks: verdicts });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 400));
  assert.equal(typeof r.body.score, 'number');
  assert.match(r.body.grade, /^[ABCDF]$/);
  assert.equal(r.body.mode, undefined);
  assert.equal(typeof r.body.categoryScores, 'object');
});

await check('rescore: a supplied contract runs contract mode with the audit merged into the baseline layer', async () => {
  const r = await postAt(RESCORE, {
    url: 'https://outside.example.com/',
    contract: { content: CONTRACT_TEXT, format: 'auto' },
    checks: verdicts,
  });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 400));
  const b = r.body;
  assert.equal(b.ok, true);
  assert.equal(b.mode, 'own-contract');
  assert.equal(b.scope, 'own-contract');
  assert.equal(typeof b.fidelity.score, 'number');
  assert.equal(typeof b.baseline.score, 'number');
  assert.match(String(b.grade), /^[ABCDF]$/);
  assert.equal(b.ownContract.format, 'design.md');
  assert.ok(b.checks.some((c) => c.id === 'v21' && c.status === 'PASS'), 'v21 is PASS after the merge');
  assert.ok(b.checks.some((c) => c.id.startsWith('f')), 'fidelity checks are present');
  assert.ok(b.receipt && typeof b.receipt.digest === 'string');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const bad = await postAt(RESCORE, { url: 'https://outside.example.com/', contract: { content: 'x', url: 'https://a/' }, checks: verdicts });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.code, 'contract_shape');
});

await check('rescore: scope universal is retired; scope contract without a contract is findings only', async () => {
  const during = await postAt(RESCORE, { url: 'https://outside.example.com/', scope: 'universal', checks: verdicts });
  assert.equal(during.status, 200);
  assert.equal(during.body.mode, 'no-contract');
  assert.equal(during.body.score, null);
  assert.ok(during.headers.get('deprecation'));
  assert.ok(during.headers.get('sunset'));
  assert.ok(during.body.deprecation);
  const contractScope = await postAt(RESCORE, { url: 'https://outside.example.com/', scope: 'contract', checks: verdicts });
  assert.equal(contractScope.status, 200);
  assert.equal(contractScope.body.mode, 'no-contract');
  assert.match(contractScope.body.hint, /designesy\.org only/);
  const after = await postAt(RESCORE, { url: 'https://outside.example.com/', scope: 'universal', checks: verdicts }, '2027-02-01T00:00:00Z');
  assert.equal(after.status, 400);
  assert.equal(after.body.code, 'scope_retired');
  const invalid = await postAt(RESCORE, { url: 'not a url', checks: verdicts });
  assert.equal(invalid.status, 400);
  const noChecks = await postAt(RESCORE, { url: 'https://outside.example.com/', checks: [] });
  assert.equal(noChecks.status, 400);
});

// ── 2. MCP descriptors and contract forwarding ──────────────────────────────
const MCP_TOOLS = ['designesy_drift_score', 'designesy_readiness_score', 'designesy_guardrails', 'designesy_monitor_score', 'designesy_compare', 'designesy_report'];
const CONTRACT_TOOLS = MCP_TOOLS.filter((n) => n !== 'designesy_report');

await check('MCP hosted: descriptors state the no-grade rule; contract is declared and forwarded only where the route accepts it', async () => {
  const posted = [];
  const mh = createHarness({
    app: APP,
    pages,
    lookup: async () => [{ address: '93.184.215.14', family: 4 }],
    api: (url, init) => {
      if (url.startsWith('https://www.designesy.org/api/')) {
        const body = init && init.body ? JSON.parse(init.body) : {};
        posted.push({ url, body });
        if (url.endsWith('/api/report')) return { ok: true, url: body.url, noContract: true, score: { ok: true, mode: 'no-contract', score: null, checks: [] }, checks: [], synthesis: [] };
        return { ok: true, url: body.url, mode: 'no-contract', scope: 'no-contract', score: null, grade: null, nullReason: { code: 'no_contract', detail: 'No contract.' }, checks: [] };
      }
      return undefined;
    },
  });
  const contract = { content: CONTRACT_TEXT, format: 'auto' };
  for (const name of MCP_TOOLS) {
    const args = name === 'designesy_compare' ? { urlA: 'https://a.example/', urlB: 'https://b.example/' } : { url: 'https://outside.example.com/' };
    const first = await mh.callTool(name, args);
    const desc = first.config.description;
    assert.match(desc, /No grade without a contract/, `${name} description lacks the rule`);
    assert.match(desc, /no-contract/, `${name} description lacks the no-contract mode`);
    const props = Object.keys(first.config.inputSchema.shape || {});
    if (name === 'designesy_report') {
      assert.ok(!props.includes('contract'), 'designesy_report must not declare a contract argument');
      continue;
    }
    assert.ok(props.includes('contract'), `${name} lacks the contract input`);
    assert.ok(!('contract' in posted[posted.length - 1].body), `${name} forwarded contract when none was given`);
    const withContract = await mh.callTool(name, { ...args, contract });
    assert.deepEqual(posted[posted.length - 1].body.contract, contract, `${name} did not forward the supplied contract`);
    assert.ok(withContract.config);
  }
  const report = await mh.callTool('designesy_report', { url: 'https://outside.example.com/' });
  assert.equal(report.payload.noContract, true);
});

await check('MCP PyPI: descriptors, schemas, contract forwarding and shape validation match', async () => {
  const script = `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(REPO, 'packages', 'designesy-mcp'))})
import designesy_mcp_server as m
names = ${JSON.stringify(MCP_TOOLS)}
out = {}
for n in names:
    t = m.TOOL_MAP[n]
    out[n] = {'desc': t['description'], 'props': list(t['inputSchema']['properties'].keys())}
bodies = []
def fake_post(ep, body):
    bodies.append({'ep': ep, 'body': body})
    return {'ok': True}
m._post_api = fake_post
c = {'content': 'x', 'format': 'auto'}
m._drift_score_impl(url='https://x.example/', contract=c)
m._drift_score_impl(url='https://x.example/')
m._readiness_score_impl(url='https://x.example/', contract=c)
m._guardrails_impl(url='https://x.example/', contract=c)
m._guardrails_impl(url='https://x.example/', parts=['tokens'])
m._monitor_score_impl(url='https://x.example/', history=[], contract=c)
m._compare_impl('https://a.example/', 'https://b.example/', contract=c)
bad = m._drift_score_impl(url='https://x.example/', contract={'content': 'x', 'url': 'https://c/'})
print(json.dumps({'tools': out, 'bodies': bodies, 'bad': bad}))
`;
  const py = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const run = spawnSync(py, ['-c', script], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const { tools, bodies, bad } = JSON.parse(run.stdout.trim());
  for (const name of MCP_TOOLS) {
    assert.match(tools[name].desc, /No grade without a contract/, `${name} PyPI description lacks the rule`);
    assert.match(tools[name].desc, /no-contract/, `${name} PyPI description lacks the no-contract mode`);
    if (name === 'designesy_report') {
      assert.ok(!tools[name].props.includes('contract'), 'PyPI report must not declare contract');
    } else {
      assert.ok(tools[name].props.includes('contract'), `${name} PyPI lacks the contract input`);
    }
  }
  const driftWith = bodies.find((b) => b.ep === 'drift' && 'contract' in b.body);
  assert.deepEqual(driftWith.body.contract, { content: 'x', format: 'auto' });
  const driftWithout = bodies.find((b) => b.ep === 'drift' && !('contract' in b.body));
  assert.ok(driftWithout, 'drift without contract should omit contract');
  assert.ok(bodies.some((b) => b.ep === 'readiness' && 'contract' in b.body));
  assert.ok(bodies.some((b) => b.ep === 'guardrails' && 'contract' in b.body));
  assert.ok(bodies.some((b) => b.ep === 'monitor' && 'contract' in b.body));
  assert.ok(bodies.some((b) => b.ep === 'compare' && 'contract' in b.body));
  assert.ok(bodies.some((b) => b.ep === 'guardrails' && !('contract' in b.body) && b.body.parts === undefined));
  assert.equal(bad.success, false);
});

await check('docs/mcp registry and OpenAPI report schema state the rule', async () => {
  const docs = fs.readFileSync(path.join(APP, 'app', 'docs', 'mcp', 'page.tsx'), 'utf8');
  for (const name of MCP_TOOLS) {
    const at = docs.indexOf(`name: '${name}'`);
    assert.ok(at > 0, `${name} missing from /docs/mcp`);
    const block = docs.slice(at, docs.indexOf('\n  },', at));
    assert.match(block, /No grade without a contract/, `${name} /docs/mcp desc lacks the rule`);
    if (name === 'designesy_report') assert.doesNotMatch(block, /contract\?: DESIGN\.md/, 'report must not offer a contract arg');
    else assert.match(block, /contract\?: DESIGN\.md or DTCG file/);
  }
  const openapi = fs.readFileSync(path.join(APP, 'app', 'lib', 'agent-plugin.ts'), 'utf8');
  const at = openapi.indexOf("'/api/report': {");
  const block = openapi.slice(at, openapi.indexOf("'/api/compare': {", at));
  assert.match(block, /noContract: \{ type: 'boolean' \}/);
  assert.match(block, /compositeScore: \{ type: \['number', 'null'\] \}/);
  assert.match(block, /compositeGrade: \{ type: \['string', 'null'\] \}/);
  assert.match(block, /No grade without a contract/);
});

// ── 3. /api/report and its surfaces ─────────────────────────────────────────
const checkBody = (id, status = 'PASS') => ({ id, item: id, category: 'x', status, detail: 'd' });
const reportNoContractApi = (url, init) => {
  const body = init && init.body ? JSON.parse(init.body) : {};
  if (url === 'https://www.designesy.org/api/score') {
    return { ok: true, mode: 'no-contract', scope: 'no-contract', url: body.url, score: null, grade: null, nullReason: { code: 'no_contract', detail: 'No contract.' }, designMd: { url: 'https://outside-md.example.com/DESIGN.md', found: true, usable: true, bytes: 120, detail: 'found' }, pass: 10, warn: 4, fail: 2, skip: 1, manual: 1, total: 18, checks: Array.from({ length: 18 }, (_, i) => checkBody(`v${i + 1}`)) };
  }
  if (url === 'https://www.designesy.org/api/drift') {
    return { ok: true, mode: 'no-contract', scope: 'no-contract', url: body.url, score: null, grade: null, nullReason: { code: 'no_contract', detail: 'No contract.' }, designMd: { url: 'https://outside-md.example.com/DESIGN.md', found: true, usable: true }, pass: 8, warn: 2, fail: 1, skip: 1, total: 12, checks: Array.from({ length: 12 }, (_, i) => checkBody(`d${String(i + 1).padStart(2, '0')}`)) };
  }
  if (url === 'https://www.designesy.org/api/readiness') {
    return { ok: true, mode: 'no-contract', scope: 'no-contract', url: body.url, score: null, grade: null, nullReason: { code: 'no_contract', detail: 'No contract.' }, designMd: null, pass: 6, warn: 2, fail: 1, skip: 1, total: 10, checks: Array.from({ length: 10 }, (_, i) => checkBody(`r${String(i + 1).padStart(2, '0')}`)) };
  }
  return undefined;
};
const gradedApi = (url, init) => {
  const body = init && init.body ? JSON.parse(init.body) : {};
  if (url === 'https://www.designesy.org/api/score') return { ok: true, url: body.url, scope: 'contract', score: 90, grade: 'A', pass: 30, warn: 2, fail: 1, manual: 1, skip: 1, total: 35, checks: Array.from({ length: 35 }, (_, i) => checkBody(`v${i + 1}`)) };
  if (url === 'https://www.designesy.org/api/drift') return { ok: true, url: body.url, scope: 'contract', score: 84, grade: 'B', pass: 10, warn: 1, fail: 1, skip: 0, total: 12, checks: Array.from({ length: 12 }, (_, i) => checkBody(`d${String(i + 1).padStart(2, '0')}`)) };
  if (url === 'https://www.designesy.org/api/readiness') return { ok: true, url: body.url, scope: 'contract', score: 80, grade: 'B', pass: 8, warn: 1, fail: 1, skip: 0, total: 10, checks: Array.from({ length: 10 }, (_, i) => checkBody(`r${String(i + 1).padStart(2, '0')}`)) };
  return undefined;
};

await check('/api/report: no-contract sub-results are answered findings, no composite, synthesis re-derived', async () => {
  const rh = createHarness({ app: APP, api: reportNoContractApi });
  const r = await rh.post('app/api/report/route.ts', { url: 'https://outside-md.example.com/' });
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 300));
  const b = r.body;
  assert.equal(b.ok, true);
  assert.equal(b.noContract, true);
  assert.equal(b.compositeScore, undefined);
  assert.equal(b.compositeGrade, undefined);
  assert.equal(b.score.mode, 'no-contract');
  assert.equal(b.score.score, null);
  assert.equal(b.drift.mode, 'no-contract');
  assert.equal(b.drift.score, null);
  assert.equal(b.readiness.score, null);
  const syn = Object.fromEntries(b.synthesis.map((s) => [s.id, s]));
  assert.equal(syn.rp01.status, 'PASS');
  assert.equal(syn.rp02.status, 'SKIP');
  assert.equal(syn.rp03.status, 'SKIP', syn.rp03.detail);
  assert.match(syn.rp03.detail, /12 drift checks returned as findings, no score/);
  assert.equal(syn.rp04.status, 'SKIP');
  assert.match(syn.rp04.detail, /10 readiness checks returned as findings, no score/);
  assert.equal(syn.rp05.status, 'SKIP');
  assert.equal(syn.rp06.status, 'SKIP');
  assert.equal(syn.rp07.status, 'PASS');
  assert.equal(syn.rp08.status, 'SKIP');
  assert.equal(b.totalChecks, 40);
  assert.equal(b.checks.length, 40);
  assert.ok(!b.synthesis.some((s) => s.status === 'FAIL'), 'no synthesis check fails on a no-contract report');
});

await check('/api/report: graded engines keep the composite and synthesis PASS', async () => {
  const rh = createHarness({ app: APP, api: gradedApi });
  const r = await rh.post('app/api/report/route.ts', { url: 'https://www.designesy.org/' });
  assert.equal(r.status, 200);
  const b = r.body;
  assert.equal(b.noContract, undefined);
  assert.equal(b.compositeScore, Math.round(90 * 0.5 + 84 * 0.3 + 80 * 0.2));
  assert.equal(b.compositeGrade, 'B');
  const syn = Object.fromEntries(b.synthesis.map((s) => [s.id, s]));
  assert.equal(syn.rp03.status, 'PASS');
  assert.equal(syn.rp04.status, 'PASS');
  assert.equal(syn.rp05.status, 'PASS');
  assert.equal(syn.rp06.status, 'PASS');
});

await check('report page: no-contract side draws no grade, no /100 and no scale marker; copy and wiring state the rule', async () => {
  const mod = h.load('app/report/report-no-contract.tsx');
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const html = renderToStaticMarkup(React.createElement(mod.ReportNoContractSide, {
    url: 'https://outside-md.example.com/',
    result: {
      noContract: true,
      totalChecks: 40, totalPass: 24, totalWarn: 8, totalFail: 4, totalManual: 2, totalSkip: 2,
      score: { mode: 'no-contract', designMd: { url: 'https://outside-md.example.com/DESIGN.md', found: true, usable: true } },
      drift: { mode: 'no-contract', score: null, grade: null },
      readiness: { mode: 'no-contract', score: null, grade: null },
    },
  }));
  assert.match(html, />No grade</);
  assert.match(html, />No contract, so no grade</);
  assert.match(html, /40 baseline, drift and readiness checks below are findings, with no score and no grade/);
  assert.match(html, /This site publishes a DESIGN\.md at https:\/\/outside-md\.example\.com\/DESIGN\.md\./);
  assert.match(html, /href="\/score\/contract\?url=https%3A%2F%2Foutside-md\.example\.com%2F&amp;contract=https%3A%2F%2Foutside-md\.example\.com%2FDESIGN\.md"/);
  assert.doesNotMatch(html, /eg-grade|eg-verdict-row|\/100|\b[ABCDF]\b<\/span>|eg-scale/);
  const ann = mod.reportNoContractAnnouncement({ totalChecks: 40, totalFail: 4, totalWarn: 8 });
  assert.equal(ann, 'No contract, so no grade. 40 findings: 4 failed, 8 need work.');
  const form = fs.readFileSync(path.join(APP, 'app', 'report', 'report-form.tsx'), 'utf8');
  assert.match(form, /noContractReport/);
  assert.match(form, /verdictNode=\{\s*noContractReport && r/);
  assert.match(form, /findings only, no grade/);
  assert.match(form, /!noContractReport && typeof r\.compositeGrade === 'string'/);
  const p = fs.readFileSync(path.join(APP, 'app', 'report', 'page.tsx'), 'utf8');
  assert.match(p, /Without a contract there is no combined score and no grade\./);
  assert.match(p, /The combined score and grade appear only when a contract is present\./);
  assert.equal(mod.reportNoContractAnnouncement.length > 0, true);
});

await check('report MCP App: a no-contract report draws no dial, no grade and no /100', async () => {
  const src = fs.readFileSync(path.join(APP, 'app', 'lib', 'report-app-html.ts'), 'utf8');
  assert.match(src, /No contract, so no grade/);
  assert.match(src, /No combined score: the engines returned findings only/);
  assert.match(src, /function isNoContract\(r\)/);
  assert.match(src, /isNoContract\(result\.drift\)/);
  assert.match(src, /engine-grade" style="color:var\(--muted\)">No grade</);
  const { buildReportAppHtml } = h.load('app/lib/report-app-html.ts');
  const html = buildReportAppHtml('https://outside.example.com/', 'https://www.designesy.org');
  assert.match(html, /No contract, so no grade/);
  assert.ok(verdict.NO_CONTRACT_TITLE === 'No contract, so no grade');
});

await check('CHANGELOG and contract-mode spec record the cleanups', async () => {
  const cl = fs.readFileSync(path.join(REPO, 'CHANGELOG.md'), 'utf8');
  assert.match(cl, /\*\*C1 follow-up cleanups\*\*/);
  const spec = fs.readFileSync(path.join(REPO, 'docs', 'contract-mode-spec.md'), 'utf8');
  assert.match(spec, /## 23\. C1 follow-up cleanups: rescore, MCP descriptors and the report/);
  assert.match(spec, /### 23\.1 `\/api\/score\/rescore`/);
});

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log(`C1 follow-up cleanups: ${failures.length} failing check(s).`);
  process.exit(1);
}
