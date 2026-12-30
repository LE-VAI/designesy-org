/**
 * Engine 2.0.1, pinned rule by rule.
 *
 *   - v38 reads "switch" as a verb when it leads a phrase ("Switch to light
 *     theme"), while the bare word "Switch" stays a toggle's name (WARN).
 *     Found on the facelift preview: the topbar theme icon button's aria-label
 *     "Switch to light theme" was the only v38 warning on a 100/A page.
 *
 * Zero dependencies: node:test + node:assert/strict.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { scoreRawFromParts } from '../dist/engine.js';

const page = (body) =>
  `<!doctype html><html lang="en"><head><title>Fixture</title></head><body><main>${body}</main></body></html>`;
const btn = (inner, attrs = '') => page(`<button type="button"${attrs}>${inner}</button>`);

async function check(id, html) {
  const r = await scoreRawFromParts({ html, css: '', offline: true, scope: 'universal' });
  const c = r.checks.find((x) => x.id === id);
  assert.ok(c, `${id} missing from the result`);
  return c;
}

describe('v38: "switch" leads a verb phrase, and a bare "Switch" stays a noun', () => {
  it('accepts the facelift theme button aria-label "Switch to light theme" (PASS)', async () => {
    const html = btn('<svg viewBox="0 0 1 1"></svg>', ' aria-label="Switch to light theme"');
    const c = await check('v38', html);
    assert.equal(c.status, 'PASS', c.detail);
  });

  it('accepts "Switch to dark theme" as visible text (PASS)', async () => {
    const c = await check('v38', btn('Switch to dark theme'));
    assert.equal(c.status, 'PASS', c.detail);
  });

  it('accepts "Switch between light and dark" (PASS)', async () => {
    const c = await check('v38', btn('Switch between light and dark'));
    assert.equal(c.status, 'PASS', c.detail);
  });

  it('control: the bare word "Switch" still reads as a toggle name (WARN)', async () => {
    const c = await check('v38', btn('Switch'));
    assert.equal(c.status, 'WARN', c.detail);
    assert.match(c.detail, /"Switch"/);
  });

  it('control: ordinary noun labels stay flagged (WARN)', async () => {
    const c = await check('v38', btn('Settings'));
    assert.equal(c.status, 'WARN', c.detail);
    assert.match(c.detail, /"Settings"/);
  });
});
