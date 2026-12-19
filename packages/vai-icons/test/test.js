import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  manifest,
  iconContract,
  resolveTier,
  prefersReducedMotion,
  iconsByPrinciple,
  iconsByTier,
  counts,
} from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ICONS_DIR = path.join(ROOT, 'icons');
const CSS_PATH = path.join(ROOT, 'styles', 'vai-icons.css');

const PRINCIPLES = ['waveform-trace', 'field-breath', 'mark-settle', 'block-settle', 'grain-shift'];
const TIERS = ['tier1', 'tier2', 'tier3'];

describe('@vai/icons manifest and sidecar contracts', () => {
  it('declares 8 icons across 5 principles and 3 reduce tiers', () => {
    assert.equal(manifest.name, '@vai/icons');
    assert.equal(manifest.icons.length, 8);
    assert.deepEqual(Object.keys(manifest.principles).sort(), [...PRINCIPLES].sort());
    assert.deepEqual(Object.keys(manifest.tiers), TIERS);
  });

  it('pairs every manifest entry with a valid SVG and an agreeing .motion.json sidecar', () => {
    const names = new Set();
    for (const entry of manifest.icons) {
      assert.ok(!names.has(entry.name), `duplicate icon ${entry.name}`);
      names.add(entry.name);
      assert.ok(PRINCIPLES.includes(entry.principle), `${entry.name}: unknown principle ${entry.principle}`);
      assert.ok(TIERS.includes(entry.tier), `${entry.name}: unknown tier ${entry.tier}`);
      assert.equal(entry.file, `${entry.name}.svg`);

      const svgPath = path.join(ICONS_DIR, entry.file);
      assert.ok(fs.existsSync(svgPath), `missing SVG ${entry.file}`);
      const svg = fs.readFileSync(svgPath, 'utf8');
      assert.match(svg, /<svg\b[^>]*viewBox="0 0 24 24"/);

      const sidecarPath = path.join(ICONS_DIR, `${entry.name}.motion.json`);
      assert.ok(fs.existsSync(sidecarPath), `missing sidecar ${entry.name}.motion.json`);
      const sidecar = JSON.parse(fs.readFileSync(sidecarPath, 'utf8'));
      assert.equal(sidecar.name, entry.name);
      assert.equal(sidecar.principle, entry.principle);
      assert.equal(sidecar.tier, entry.tier);
      assert.equal(sidecar.reduce, entry.reduce);
      assert.equal(typeof sidecar.rationale, 'string');
      assert.ok(sidecar.rationale.trim().length > 0, `${entry.name}: empty rationale`);
      assert.ok(Array.isArray(sidecar.antiPatterns) && sidecar.antiPatterns.length > 0, `${entry.name}: missing antiPatterns`);
    }

    const onDiskSidecars = fs
      .readdirSync(ICONS_DIR)
      .filter((f) => f.endsWith('.motion.json'))
      .map((f) => f.replace(/\.motion\.json$/, ''))
      .sort();
    assert.deepEqual(onDiskSidecars, [...names].sort());
  });

  it('holds the keystone test: pulse-presence is tier3/keep and never cancelled in CSS', () => {
    const keystone = iconContract('pulse-presence');
    assert.equal(keystone.keystone, true);
    assert.equal(keystone.tier, 'tier3');
    assert.equal(keystone.reduce, 'keep');

    const sidecar = JSON.parse(fs.readFileSync(path.join(ICONS_DIR, 'pulse-presence.motion.json'), 'utf8'));
    assert.equal(sidecar.keystone, true);
    assert.equal(sidecar.tier, 'tier3');
    assert.equal(sidecar.reduce, 'keep');

    const css = fs.readFileSync(CSS_PATH, 'utf8');
    const reduceBlock = css.match(/@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)\s*\{([\s\S]*?)\n\}/);
    assert.ok(reduceBlock, 'missing @media (prefers-reduced-motion: reduce) block');
    assert.match(
      reduceBlock[1],
      /\.vai-icon\[data-vai-icon="pulse-presence"\]\s+\.vai-pulse\s*\{\s*animation:\s*vai-pulse-op-only\s+4000ms[^;]*\binfinite\b/,
    );
    assert.doesNotMatch(
      reduceBlock[1],
      /\.vai-icon\[data-vai-icon="pulse-presence"\][^{]*\{[^}]*animation:\s*none/,
    );
    assert.match(
      css,
      /html\[data-vai-reduce="reduce"\]\s+\.vai-icon\[data-vai-icon="pulse-presence"\]\s+\.vai-pulse\s*\{\s*animation:\s*vai-pulse-op-only\s+4000ms[^;]*\binfinite\b/,
    );
  });
});

describe('@vai/icons runtime helpers', () => {
  it('iconContract returns known entries and throws on unknown names', () => {
    assert.equal(iconContract('cursor-trace').principle, 'waveform-trace');
    assert.throws(() => iconContract('not-an-icon'), /@vai\/icons: no icon named "not-an-icon"/);
  });

  it('resolveTier derives tier CSS classes and honors full/reduced overrides', () => {
    assert.equal(prefersReducedMotion(), false);
    const t1 = resolveTier('cursor-trace', 'reduced');
    assert.equal(t1.class, 'vai-icon-tier1-remove');
    assert.equal(t1.reducedMotion, true);

    const t2 = resolveTier('signal-bell', 'full');
    assert.equal(t2.class, 'vai-icon-tier2-soften');
    assert.equal(t2.reducedMotion, false);

    const t3 = resolveTier('pulse-presence', 'reduced');
    assert.equal(t3.class, 'vai-icon-tier3-keep');
    assert.equal(t3.reducedMotion, true);
  });

  it('iconsByPrinciple, iconsByTier, and counts partition all 8 icons cleanly', () => {
    const c = counts();
    assert.equal(c.total, 8);
    assert.equal(Object.values(c.byTier).reduce((a, b) => a + b, 0), 8);
    assert.equal(Object.values(c.byPrinciple).reduce((a, b) => a + b, 0), 8);
    assert.equal(iconsByTier('tier1').length, 3);
    assert.equal(iconsByTier('tier2').length, 4);
    assert.equal(iconsByTier('tier3').length, 1);
    assert.equal(iconsByPrinciple('field-breath').length, 2);
  });
});
