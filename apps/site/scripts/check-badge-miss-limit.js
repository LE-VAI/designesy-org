#!/usr/bin/env node
/**
 * badge miss limit: the live badge starts a fresh score only behind its
 * limiter, and never limits a cached view. Engine 2.0.0: only designesy.org
 * (held to Designesy's contract) is scored; every other site's badge says
 * "No contract" with no fetch and no limiter.
 *
 * WHY THIS EXISTS
 * /api/badge?url= (and the older /score/badge?url=) runs a full score when the
 * score cache has no entry for designesy.org: it fetches the site and runs the
 * engine. Neither route is in middleware.ts's limiter table, by design (badge
 * views come through GitHub's image proxy from a shared pool of IPs, so a
 * per-view limit would refuse legitimate cached views). Without a limit on
 * the miss itself, anyone could loop /api/badge?url=designesy.org and make
 * the site fetch and score without end. An outside site is not scored at all:
 * an <img> embed cannot carry a contract, so the badge says "No contract",
 * cached a day, and nothing is fetched.
 *
 * WHAT IT ASSERTS (offline: the real badge routes and the real score engine,
 * loaded by scripts/lib/route-harness.js, with pages served from fixtures, a
 * caching stand-in for unstable_cache, and a scripted stand-in for the
 * Upstash limiters in app/lib/rate-limit.ts)
 *   1. Self host (designesy.org): a miss asks the per-IP limiter
 *      ('badge-miss', keyed by the caller's IP) and then the global one
 *      ('badge-miss-global'), once each, and only then fetches the site. The
 *      badge says RateLimit-Limiter: active.
 *   2. Self host: a hit asks no limiter and fetches nothing: the same site
 *      again, the same site with a path and a query, and the same site through
 *      /score/badge.
 *   3. Self host: a refused miss fetches nothing and draws "Not scored" with
 *      Cache-Control public, max-age=60, s-maxage=60 (status 200, an image,
 *      never a 429): per IP over its limit (the global limiter is not asked),
 *      global over its limit, Upstash throwing, Upstash answering after
 *      Ratelimit's timeout, and no limiter on Vercel. A refusal is not cached:
 *      the next allowed request for that site scores it.
 *   4. Self host: no limiter off Vercel (a local server, CI's served build) is
 *      allowed and says RateLimit-Limiter: inactive.
 *   5. A URL the SSRF guard refuses asks no limiter and fetches nothing.
 *   6. Outside host: the badge is 200 image/svg+xml, says "no contract", is
 *      cached a day, carries no RateLimit-Limiter header, asks no limiter and
 *      fetches nothing. One IP looping 25 outside domains fetches none.
 *   7. Wiring: live-badge-route.ts calls scoreUrl once, as the run of
 *      withScoreMissGate; the badge routes do not import scoreUrl; the cached
 *      function in api/score/route.ts awaits the gate before
 *      scoreUrlUncached.
 *
 * Usage:  node scripts/check-badge-miss-limit.js [--app <dir>]
 * Exits 1 on any failure.
 */

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHarness } = require('./lib/route-harness');

const argv = process.argv.slice(2);
const appArg = argv.indexOf('--app');
const APP = path.resolve(appArg >= 0 ? argv[appArg + 1] : path.join(__dirname, '..'));
const API_BADGE = 'app/api/badge/route.ts';
const SCORE_BADGE = 'app/score/badge/route.ts';
const IP = '203.0.113.7';
const SELF = 'designesy.org';
const SELF_CACHE = 'https://www.designesy.org/';

/**
 * The per-IP limiter's key for IP: clientKey() in app/lib/rate-limit.ts, a
 * Web Crypto HMAC-SHA256 of the address under the server secret, so no limiter
 * holds the address itself. Derived here independently to pin the scheme.
 */
async function expectedKey(ip) {
  const secret = process.env.USAGE_SALT || process.env.CRON_SECRET || 'local-development';
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(`rate-limit:v1:${ip}`));
  return Array.from(new Uint8Array(mac).slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}
const LIMITED = 'public, max-age=60, s-maxage=60';
const NO_CONTRACT_CACHE = 'public, max-age=86400, s-maxage=86400';

const failures = [];
async function check(name, fn) {
  try {
    await fn();
    console.log(`  ok    ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`  FAIL  ${name}\n        ${String(e && e.message ? e.message : e).split('\n').join('\n        ')}`);
  }
}

// ── 7. Wiring (static) ─────────────────────────────────────────────────────
function read(rel) {
  return fs.readFileSync(path.join(APP, rel), 'utf8');
}

// ── The offline stage ───────────────────────────────────────────────────────

// A small page the engine can read and grade.
const PAGE =
  '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1"><title>Fixture site</title>' +
  '<style>:root{--ink:#111111;--paper:#ffffff;--space-1:4px;--space-2:8px}' +
  'body{font-family:system-ui,sans-serif;color:var(--ink);background:var(--paper);margin:0}' +
  '@media (prefers-reduced-motion: reduce){*{animation:none}}</style></head>' +
  `<body><main><h1>Fixture site</h1><p>${'A sentence of body copy for the engine to read. '.repeat(40)}</p>` +
  '<a href="/about">About</a><button type="button">Go</button></main></body></html>';

const pages = { [SELF_CACHE]: PAGE };

// The scripted limiter. `mode` says what the next limit() answers; `asked`
// records every identifier each limiter was asked about.
const limiter = {
  mode: 'allow',
  asked: { perIp: [], global: [] },
  counts: new Map(),
  thresholds: { perIp: 20, global: 300 },
};
function fake(kind) {
  return {
    async limit(id) {
      limiter.asked[kind].push(id);
      const m = limiter.mode;
      const answer = (success) => ({ success, limit: 0, remaining: 0, reset: 0, pending: Promise.resolve() });
      if (m === 'throw') throw new Error('upstash unreachable (scripted)');
      if (m === 'timeout') return { ...answer(true), reason: 'timeout' };
      if (m === 'deny-ip') return answer(kind !== 'perIp');
      if (m === 'deny-global') return answer(kind !== 'global');
      if (m === 'count') {
        const n = (limiter.counts.get(`${kind}:${id}`) || 0) + 1;
        limiter.counts.set(`${kind}:${id}`, n);
        return answer(n <= limiter.thresholds[kind]);
      }
      return answer(true);
    },
  };
}
const fakes = { 'badge-miss': fake('perIp'), 'badge-miss-global': fake('global') };

// unstable_cache as a cache: the wrapped function runs on a miss only, and a
// throw is not cached (as Next.js does). `clearCache` empties it so a test can
// put designesy.org back on a miss.
const memo = new Map();
function clearCache() {
  memo.clear();
}
function cachingUnstableCache(fn) {
  return async (...args) => {
    const key = JSON.stringify(args);
    if (memo.has(key)) return memo.get(key);
    const value = await fn(...args);
    memo.set(key, value);
    return value;
  };
}

const harness = createHarness({
  app: APP,
  pages,
  stubs: {
    'next/cache': { unstable_cache: cachingUnstableCache },
  },
  overrides: {
    'app/lib/rate-limit.ts': (real) => ({
      ...real,
      fixedWindow: () => ({}),
      getLimiter: (prefix) => (limiter.mode === 'none' ? null : fakes[prefix] || null),
    }),
  },
});

const fetchedFor = (host) => harness.calls.filter((c) => new URL(c.url).hostname.replace(/^www\./, '') === host).length;
const said = (text) => (text.match(/aria-label="([^"]*)"/) || [])[1] || '';
const askedTotal = () => limiter.asked.perIp.length + limiter.asked.global.length;

async function badge(route, url, extra = '') {
  const r = await harness.get(route, `https://harness.test/x?url=${encodeURIComponent(url)}${extra}`, { 'x-forwarded-for': IP });
  return { ...r, said: said(r.text), cache: r.headers.get('cache-control'), limiter: r.headers.get('ratelimit-limiter'), type: r.headers.get('content-type') };
}

async function main() {
  delete process.env.VERCEL;
  console.log(`badge miss limit (${path.relative(process.cwd(), APP) || '.'})`);

  await check('1. designesy.org miss asks the per-IP then the global limiter, once each, before it fetches', async () => {
    clearCache();
    limiter.mode = 'allow';
    limiter.asked.perIp = [];
    limiter.asked.global = [];
    const r = await badge(API_BADGE, SELF);
    assert.equal(r.status, 200);
    assert.match(r.type, /^image\/svg\+xml/);
    assert.match(r.said, /^Scored by Designesy: [ABCDF], \d+\.\d, \d{4}-\d{2}-\d{2}, designesy\.org$/, r.said);
    assert.deepEqual(limiter.asked.perIp, [`badge-miss:${await expectedKey(IP)}`]);
    assert.ok(!limiter.asked.perIp[0].includes(IP), 'the per-IP limiter key holds no address');
    assert.deepEqual(limiter.asked.global, ['badge-miss:all']);
    assert.ok(fetchedFor(SELF) > 0, 'the miss fetched the site');
    assert.equal(r.limiter, 'active');
  });

  await check('2. designesy.org hit asks no limiter and fetches nothing (again, with a path and query, and via /score/badge)', async () => {
    const asked = askedTotal();
    const fetched = fetchedFor(SELF);
    const first = await badge(API_BADGE, SELF);
    const variant = await badge(API_BADGE, 'https://designesy.org/pricing?utm=1#top', '&theme=light');
    const old = await badge(SCORE_BADGE, SELF);
    assert.equal(askedTotal(), asked, 'a cached view asked a limiter');
    assert.equal(fetchedFor(SELF), fetched, 'a cached view fetched the site');
    for (const r of [first, variant, old]) {
      assert.match(r.said, /^Scored by Designesy: /);
      assert.equal(r.limiter, null, 'a hit carries no RateLimit-Limiter header');
    }
  });

  const refusals = [
    ['per IP over its limit (the global limiter is not asked)', 'deny-ip', { perIp: 1, global: 0 }, 'active'],
    ['global over its limit', 'deny-global', { perIp: 1, global: 1 }, 'active'],
    ['Upstash throws', 'throw', { perIp: 1, global: 0 }, 'degraded'],
    ["Upstash answers after Ratelimit's timeout", 'timeout', { perIp: 1, global: 0 }, 'degraded'],
  ];
  for (const [why, mode, asks, outcome] of refusals) {
    await check(`3. refused, no fetch, "Not scored" for 60 s: ${why}`, async () => {
      clearCache();
      limiter.mode = mode;
      const before = { perIp: limiter.asked.perIp.length, global: limiter.asked.global.length, fetched: fetchedFor(SELF) };
      const r = await badge(API_BADGE, SELF);
      assert.equal(r.status, 200);
      assert.match(r.type, /^image\/svg\+xml/);
      assert.equal(r.said, `Designesy score: not scored, ${SELF}`);
      assert.equal(r.cache, LIMITED);
      assert.equal(r.limiter, outcome);
      assert.equal(fetchedFor(SELF), before.fetched, 'a refused miss fetched the site');
      assert.equal(limiter.asked.perIp.length - before.perIp, asks.perIp);
      assert.equal(limiter.asked.global.length - before.global, asks.global);
    });
  }

  await check('3. no limiter on Vercel: refused, no fetch', async () => {
    clearCache();
    limiter.mode = 'none';
    process.env.VERCEL = '1';
    try {
      const before = fetchedFor(SELF);
      const r = await badge(API_BADGE, SELF);
      assert.equal(r.said, `Designesy score: not scored, ${SELF}`);
      assert.equal(r.cache, LIMITED);
      assert.equal(r.limiter, 'inactive');
      assert.equal(fetchedFor(SELF), before);
    } finally {
      delete process.env.VERCEL;
    }
  });

  await check('3. a refusal is not cached: the next allowed request scores designesy.org', async () => {
    limiter.mode = 'allow';
    const r = await badge(API_BADGE, SELF);
    assert.match(r.said, /^Scored by Designesy: .*, designesy\.org$/);
    assert.ok(fetchedFor(SELF) > 0);
  });

  await check('4. no limiter off Vercel (local, CI): allowed, RateLimit-Limiter: inactive', async () => {
    clearCache();
    limiter.mode = 'none';
    const r = await badge(API_BADGE, SELF);
    assert.match(r.said, /^Scored by Designesy: .*, designesy\.org$/);
    assert.equal(r.limiter, 'inactive');
    assert.ok(fetchedFor(SELF) > 0);
  });

  await check('5. a URL the SSRF guard refuses asks no limiter and fetches nothing', async () => {
    limiter.mode = 'allow';
    const asked = askedTotal();
    const calls = harness.calls.length;
    for (const url of ['http://127.0.0.1', 'http://169.254.169.254/latest/meta-data', 'localhost', '']) {
      const r = await badge(API_BADGE, url);
      assert.equal(r.said, 'Designesy score: not scored', url);
      assert.equal(r.cache, 'public, max-age=86400, s-maxage=86400');
    }
    assert.equal(askedTotal(), asked);
    assert.equal(harness.calls.length, calls);
  });

  await check('6. an outside site says "no contract", 200, cached a day, no limiter asked, zero fetches', async () => {
    for (const url of ['a.example', 'https://www.stripe.com/pricing']) {
      const host = new URL(url.includes('://') ? url : `https://${url}`).hostname;
      const r = await badge(API_BADGE, url);
      assert.equal(r.status, 200);
      assert.match(r.type, /^image\/svg\+xml/);
      assert.equal(r.said, `Designesy: no contract, ${host.replace(/^www\./, '')}`);
      assert.equal(r.cache, NO_CONTRACT_CACHE);
      assert.equal(r.limiter, null, 'no limiter ran for an outside site');
      assert.equal(fetchedFor(host), 0, 'an outside site was fetched');
      assert.doesNotMatch(r.text, /Scored by Designesy|grade|>\s*[ABCDF]\s*</, 'an outside badge drew a grade');
    }
    // The older embed path answers the same.
    const old = await badge(SCORE_BADGE, 'b.example');
    assert.equal(old.said, 'Designesy: no contract, b.example');
    assert.equal(old.cache, NO_CONTRACT_CACHE);
    // Even on Vercel, an outside site asks no limiter.
    process.env.VERCEL = '1';
    try {
      const asked = askedTotal();
      const r = await badge(API_BADGE, 'c.example');
      assert.equal(r.said, 'Designesy: no contract, c.example');
      assert.equal(askedTotal(), asked, 'an outside site asked a limiter');
      assert.equal(r.limiter, null);
    } finally {
      delete process.env.VERCEL;
    }
  });

  await check('6. one IP looping 25 outside domains: none is scored or fetched; the badge stays "no contract"', async () => {
    const asked = askedTotal();
    for (let i = 0; i < 25; i++) {
      const host = `loop-${i}-${Math.random().toString(36).slice(2, 8)}.example`;
      const r = await badge(API_BADGE, host);
      assert.equal(r.status, 200);
      assert.equal(r.said, `Designesy: no contract, ${host}`);
      assert.equal(fetchedFor(host), 0, 'an outside domain was fetched');
    }
    assert.equal(askedTotal(), asked, 'looping outside domains asked a limiter');
  });

  await check('7. wiring: one scoreUrl call, run by withScoreMissGate; the cached function awaits the gate', async () => {
    const route = read('app/lib/badge/live-badge-route.ts');
    const calls = route.match(/\bscoreUrl\(/g) || [];
    assert.equal(calls.length, 1, 'live-badge-route.ts calls scoreUrl exactly once');
    assert.match(route, /withScoreMissGate\(\s*async \(\) => \{[\s\S]*?decideBadgeMiss\([\s\S]*?\},\s*\(\) => scoreUrl\(/);
    assert.match(route, /isSelfHost\(site\)/, 'the route branches on the self host');
    for (const rel of [API_BADGE, SCORE_BADGE]) assert.doesNotMatch(read(rel), /\bscoreUrl\b/, `${rel} imports scoreUrl`);
    const score = read('app/api/score/route.ts');
    assert.match(
      score,
      /export const scoreUrl = unstable_cache\(\s*async \(targetUrl: string, scope\?: ScoreScope\) => \{\s*const gate = currentScoreMissGate\(\);\s*if \(gate\) await gate\(\);\s*return scoreUrlUncached\(targetUrl, scope\);/,
    );
  });

  if (failures.length) {
    console.log(`\nbadge-miss-limit: ${failures.length} failing: ${failures.join('; ')}`);
    process.exit(1);
  }
  console.log('\nbadge-miss-limit: OK - a fresh score starts only behind the limiter for designesy.org; outside sites say no contract');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
