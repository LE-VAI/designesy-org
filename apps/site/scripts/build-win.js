#!/usr/bin/env node
// Windows-only build runner.
//
// Node 24 on Windows regressed fs.readlink: for non-symlink targets it now
// raises EISDIR instead of EINVAL, and Webpack lets EISDIR escape, crashing
// `next build` on rotating metadata files (manifest.ts, robots.ts, sitemap.ts).
// The committed shim (node24-win-readlink-shim.cjs) translates EISDIR -> EINVAL
// for genuine non-symlinks. Preloading it here keeps the shared `build` script
// untouched for Vercel/CI (Linux, where readlink behaves correctly) while running
// the identical post-build gate stack locally on Windows.
'use strict';
const { spawnSync } = require('child_process');
const path = require('path');

const siteRoot = path.resolve(__dirname, '..');
const shim = path.join(siteRoot, 'node24-win-readlink-shim.cjs');
const nextBin = path.join(siteRoot, 'node_modules', 'next', 'dist', 'bin', 'next');
const s = (name, ...extra) => [name, [path.join(siteRoot, 'scripts', name), ...extra]];

const steps = [
  s('build-critical-css.mjs'),
  ['next build', [nextBin, 'build', '--webpack']],
  s('stage-prerender-output.js'),
  s('check-contract-drift.js'),
  s('check-catalog-version-binding.js'),
  s('check-contract-lock.js'),
  s('check-sibling-contract-locks.js'),
  s('postbuild-pagefind.js'),
  s('check-search-coverage.js'),
  s('check-score-verdict.mjs'),
  s('check-own-contract.mjs'),
  s('check-design-md.mjs'),
  s('check-score-read-bounds.mjs'),
  s('check-fetch-layer.mjs'),
  s('check-fetch-bounds.mjs'),
  s('check-contract-copy.mjs'),
  s('check-audit-rescore.mjs'),
  s('check-audit-ssrf.js'),
  s('check-v04-sound-toggle.mjs'),
  s('check-url-guard-hosts.js'),
  s('check-results-language.mjs'),
  s('check-sound-mute.mjs'),
  s('check-audio-unlock.mjs'),
  s('check-sound-switch.mjs'),
  s('generate-markdown.js'),
  s('prose-lint.js'),
  s('check-contract-version.js'),
  s('check-probe-backticks.js'),
  s('check-count-up-seed.js'),
  s('check-d02-coverage.js'),
  s('check-mcp-tool-parity.js'),
  s('check-mcp-accuracy.js'),
  s('check-mcp-protocol-errors.js'),
  s('check-report-app-html.js'),
  s('check-count-literal.js'),
  s('check-use-client-first.js'),
  s('check-hero-a11y-name.js'),
  s('check-console-tally-name.js'),
  s('check-extractor-brace-bound.js'),
  s('check-cross-engine-agreement.js'),
  s('check-engine-registry.js'),
  s('check-data-surfaces.js'),
  s('check-methodology-engine.mjs'),
  s('check-voice.js'),
  s('check-jsx-glue.js'),
  s('check-link-targets.js'),
  s('check-palette-excerpts.js'),
  s('check-warn-ink.js'),
  s('check-focus-rings.js'),
  s('check-paused-entrances.js'),
  s('check-retired-literals.js'),
  s('check-badge-grade-tokens.js'),
  s('check-analytics-redaction.js'),
  s('badge-renders.mjs', '--check'),
  s('check-badge-miss-limit.js'),
  s('check-type-scale.js'),
  s('check-critical-css.mjs'),
];

for (const [label, args] of steps) {
  const r = spawnSync(process.execPath, ['--require', shim, ...args], {
    cwd: siteRoot,
    stdio: 'inherit',
    env: process.env,
  });
  if (r.error) { console.error(`${label} failed:`, r.error.message); process.exit(1); }
  if (r.status !== 0) { console.error(`${label} exited ${r.status}`); process.exit(r.status ?? 1); }
}
