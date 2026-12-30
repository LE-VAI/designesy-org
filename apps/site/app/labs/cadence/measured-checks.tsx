'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Measured checks: the Cadence and Lookdev contract rows, read from this page
 * in the reader's browser.
 *
 * Every row runs a real reading: a computed style, a walk of the drawn
 * elements, or a walk of the site's own loaded stylesheets. Nothing is
 * hardcoded green. The server HTML (and a browser without scripts) shows each
 * row as "Not measured yet"; once the page is idle and the full stylesheet
 * has loaded, each probe runs and reports pass, warn or fail with the value it
 * read. "Measure again" re-reads every row and announces the tally.
 *
 * The probes read computed values, not selector text, so a refactor that
 * moves a rule (body to html, a token rename) is judged by what the browser
 * actually renders.
 */

type Verdict = 'pass' | 'warn' | 'fail';
type Reading = { measured: string; verdict: Verdict };
type Row = { id: string; check: string; expected: string; run: (ctx: Ctx) => Reading };

/** One style rule of the site's own CSS, flattened out of @media blocks. */
type SheetRule = { selectors: string[]; style: CSSStyleDeclaration; reduced: boolean };

type Ctx = {
  /** Every drawn element on the page (laid out, not visibility: hidden). */
  els: Element[];
  /** The site's own stylesheet rules; empty when no sheet could be read. */
  rules: SheetRule[];
  rootPx: number;
};

const VERDICT_WORD: Record<Verdict, string> = { pass: 'Pass', warn: 'Warn', fail: 'Fail' };
const VERDICT_GLYPH: Record<Verdict, string> = { pass: '✓', warn: '!', fail: '✕' };

const r2 = (n: number) => Number(n.toFixed(2));
const r1 = (n: number) => Number(n.toFixed(1));
const px = (v: string) => parseFloat(v) || 0;

function isDrawn(el: Element): boolean {
  if (el.getClientRects().length === 0) return false;
  return getComputedStyle(el).visibility !== 'hidden';
}

/** The visually hidden pattern (1px clipped boxes) is read by AT, not seen. */
function isSrOnly(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return r.width <= 1 && r.height <= 1;
}

/** A token, resolved to the colour string the browser computes for it. */
function resolveColor(expr: string): string {
  const probe = document.createElement('span');
  probe.style.cssText = `position:fixed;visibility:hidden;pointer-events:none;color:${expr}`;
  document.body.appendChild(probe);
  const out = getComputedStyle(probe).color;
  probe.remove();
  return out;
}

function alphaOf(color: string): number {
  const m = color.match(/rgba?\(([^)]+)\)/);
  if (!m) return 1;
  const parts = m[1].split(/[\s,/]+/).filter(Boolean);
  return parts.length > 3 ? parseFloat(parts[3]) : 1;
}

function firstDrawn(selector: string): HTMLElement | null {
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
    if (isDrawn(el) && !isSrOnly(el)) return el;
  }
  return null;
}

/** A computed property, trying each spelling until one is non-empty. */
function prop(el: Element, ...names: string[]): string {
  const cs = getComputedStyle(el);
  for (const n of names) {
    const v = cs.getPropertyValue(n).trim();
    if (v) return v;
  }
  return '';
}

/** A short, human name for an element: its region and first class. */
function describe(el: Element): string {
  const region = el.closest('header, footer, nav') ? `${el.closest('header, footer, nav')!.tagName.toLowerCase()} ` : '';
  const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : '';
  return `${region}${cls ? `.${cls}` : el.tagName.toLowerCase()}`;
}

const missing = (what: string): Reading => ({ measured: `${what} is not drawn on this page`, verdict: 'fail' });

/* ---------------------------------------------------------------- sheets */

function splitSelectors(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === ',' && depth === 0) {
      out.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(text.slice(start).trim());
  return out;
}

function flatten(rule: CSSRule, reduced: boolean, out: SheetRule[]) {
  if (rule instanceof CSSStyleRule) {
    out.push({ selectors: splitSelectors(rule.selectorText), style: rule.style, reduced });
    const nested = (rule as unknown as { cssRules?: CSSRuleList }).cssRules;
    if (nested) for (const child of Array.from(nested)) flatten(child, reduced, out);
    return;
  }
  if (rule instanceof CSSKeyframesRule || rule instanceof CSSFontFaceRule) return;
  const inner = (rule as CSSGroupingRule).cssRules;
  if (!inner) return;
  const r =
    reduced || (rule instanceof CSSMediaRule && /prefers-reduced-motion\s*:\s*reduce/.test(rule.media.mediaText));
  for (const child of Array.from(inner)) flatten(child, r, out);
}

/** The site's own sheets: same-origin <link> sheets. Inline <style> blocks
    (the first-paint subset, which the full sheet repeats, and anything an
    extension injects) are left out. */
function ownRules(): SheetRule[] {
  const out: SheetRule[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    const node = sheet.ownerNode;
    if (!(node instanceof HTMLLinkElement)) continue;
    try {
      if (new URL(node.href, location.href).origin !== location.origin) continue;
      for (const rule of Array.from(sheet.cssRules)) flatten(rule, false, out);
    } catch {
      /* unreadable sheet: skipped */
    }
  }
  return out;
}

/** The full global sheet arrives as a print sheet that flips to "all" once it
    has loaded (app/layout.tsx). Resolve when it is live, or when it fails. */
function globalsReady(): Promise<void> {
  return new Promise((resolve) => {
    const link = document.querySelector<HTMLLinkElement>('link[data-globals-css]');
    if (!link || (link.sheet && link.media !== 'print')) {
      resolve();
      return;
    }
    const done = () => resolve();
    link.addEventListener('load', done, { once: true });
    link.addEventListener('error', done, { once: true });
    window.setTimeout(done, 4000);
  });
}

function idle(): Promise<void> {
  return new Promise((resolve) => {
    const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(() => resolve(), { timeout: 1200 });
    else requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

/* ---------------------------------------------------------------- probes */

const ROWS: Row[] = [
  {
    id: 'smoothing',
    check: 'Font smoothing on the root text',
    expected: 'antialiased, set on :root',
    run() {
      const html = prop(document.documentElement, '-webkit-font-smoothing');
      const body = prop(document.body, '-webkit-font-smoothing');
      if (!html && !body) {
        return { measured: 'this browser does not expose font smoothing (macOS WebKit and Blink only)', verdict: 'warn' };
      }
      if (html === 'antialiased') return { measured: 'antialiased on :root', verdict: 'pass' };
      if (body === 'antialiased') {
        return { measured: `:root ${html || 'auto'}, body antialiased (one level down)`, verdict: 'warn' };
      }
      return { measured: `:root ${html || 'auto'}, body ${body || 'auto'}`, verdict: 'fail' };
    },
  },
  {
    id: 'synthesis',
    check: 'No synthesized bold or italic',
    expected: 'font-synthesis: none on body',
    run() {
      const weight = prop(document.body, 'font-synthesis-weight');
      const style = prop(document.body, 'font-synthesis-style');
      const short = prop(document.body, 'font-synthesis');
      const ok = weight ? weight === 'none' && style === 'none' : short === 'none';
      const measured = weight ? `weight ${weight}, style ${style}` : short || 'not exposed';
      return { measured, verdict: ok ? 'pass' : 'fail' };
    },
  },
  {
    id: 'underline',
    check: 'Underlines follow the font',
    expected: 'from-font position, skip-ink auto',
    run() {
      const pos = prop(document.body, 'text-underline-position');
      const ink = prop(document.body, 'text-decoration-skip-ink');
      return { measured: `${pos || 'not exposed'}, skip-ink ${ink || 'not exposed'}`, verdict: pos === 'from-font' && ink === 'auto' ? 'pass' : 'fail' };
    },
  },
  {
    id: 'selection',
    check: 'Selection uses the signal token',
    expected: '::selection background = --signal',
    run(ctx) {
      const signal = resolveColor('var(--signal)');
      const el = firstDrawn('main p') ?? document.body;
      const sel = getComputedStyle(el, '::selection').backgroundColor;
      if (sel && sel !== 'rgba(0, 0, 0, 0)' && sel !== getComputedStyle(el).backgroundColor) {
        return { measured: sel === signal ? `${sel}, the --signal value` : `${sel}; --signal is ${signal}`, verdict: sel === signal ? 'pass' : 'fail' };
      }
      // Browsers that do not compute highlight pseudos: read the declared rule.
      const rule = ctx.rules.find((r) => r.selectors.includes('::selection'));
      if (!rule) return { measured: ctx.rules.length ? 'no ::selection rule in the site CSS' : 'stylesheet not readable here', verdict: ctx.rules.length ? 'fail' : 'warn' };
      const decl = (rule.style.getPropertyValue('background-color') || rule.style.getPropertyValue('background')).trim();
      return { measured: `declared ${decl}`, verdict: /var\(--signal\)/.test(decl) ? 'pass' : 'fail' };
    },
  },
  {
    id: 'root',
    check: 'Rem scale on a 16px root',
    expected: 'root 16px; 0 font sizes in px; none on the root',
    run(ctx) {
      if (!ctx.rules.length) return { measured: `root ${r1(ctx.rootPx)}px; stylesheet not readable here`, verdict: 'warn' };
      let sized = 0;
      let inPx = 0;
      let onRoot = 0;
      for (const rule of ctx.rules) {
        const v = rule.style.getPropertyValue('font-size') || '';
        if (!v) continue;
        sized++;
        if (/\d(\.\d+)?px/.test(v)) inPx++;
        if (rule.selectors.some((s) => s === 'html' || s === ':root')) onRoot++;
      }
      const measured = `root ${r1(ctx.rootPx)}px; ${inPx} of ${sized} sizes in px; ${onRoot} on the root`;
      if (inPx > 0 || onRoot > 0) return { measured, verdict: 'fail' };
      // A non-16 root is the reader's own browser setting, which rem honours.
      return { measured, verdict: Math.abs(ctx.rootPx - 16) < 0.01 ? 'pass' : 'warn' };
    },
  },
  {
    id: 'floor',
    check: 'Text never under the 12.8px floor',
    expected: '0 drawn text runs under 0.8rem',
    run(ctx) {
      const floor = ctx.rootPx * 0.8 - 0.01;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const seen = new Set<Element>();
      let min = Infinity;
      let under = 0;
      let sample = '';
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const parent = n.parentElement;
        if (!parent || seen.has(parent) || !n.textContent?.trim()) continue;
        if (parent.closest('script, style, noscript, template')) continue;
        seen.add(parent);
        if (!isDrawn(parent) || isSrOnly(parent)) continue;
        const size = px(getComputedStyle(parent).fontSize);
        if (size < min) min = size;
        if (size < floor) {
          under++;
          if (!sample) sample = parent.className ? `.${String(parent.className).split(' ')[0]}` : parent.tagName.toLowerCase();
        }
      }
      const measured = `smallest ${r2(min)}px across ${seen.size} runs; ${under} under${under ? `, first ${sample}` : ''}`;
      return { measured, verdict: under === 0 ? 'pass' : 'fail' };
    },
  },
  {
    id: 'leading',
    check: 'Line-height by role',
    expected: 'headings 1.05 to 1.1, body 1.5 to 1.6',
    run() {
      const h = firstDrawn('main h2');
      const p = firstDrawn('main p.surface-note');
      if (!h) return missing('A section heading');
      if (!p) return missing('A body note');
      const ratio = (el: Element) => {
        const cs = getComputedStyle(el);
        return cs.lineHeight === 'normal' ? NaN : px(cs.lineHeight) / px(cs.fontSize);
      };
      const hr = ratio(h);
      const pr = ratio(p);
      const ok = hr >= 1.05 && hr <= 1.1 && pr >= 1.5 && pr <= 1.6;
      return { measured: `heading ${r2(hr)}, body ${r2(pr)}`, verdict: ok ? 'pass' : 'fail' };
    },
  },
  {
    id: 'tracking',
    check: 'Tracking tightens with size',
    expected: 'headings -0.02 to -0.04em, body 0',
    run() {
      const h = firstDrawn('main h2');
      const p = firstDrawn('main p.surface-note');
      if (!h || !p) return missing('A heading or body note');
      const em = (el: Element) => {
        const cs = getComputedStyle(el);
        return cs.letterSpacing === 'normal' ? 0 : px(cs.letterSpacing) / px(cs.fontSize);
      };
      const he = em(h);
      const pe = em(p);
      const ok = he <= -0.0199 && he >= -0.0401 && Math.abs(pe) < 0.001;
      return { measured: `heading ${r2(he)}em, body ${r2(pe)}em`, verdict: ok ? 'pass' : 'fail' };
    },
  },
  {
    id: 'labels',
    check: 'Label tracking',
    expected: 'rule: +0.03 to +0.18em; Lookdev ban 7 allows 0',
    run() {
      const el = firstDrawn('main .surface-eyebrow') ?? firstDrawn('main .definition-label');
      if (!el) return missing('A label');
      const cs = getComputedStyle(el);
      const e = cs.letterSpacing === 'normal' ? 0 : px(cs.letterSpacing) / px(cs.fontSize);
      if (e >= 0.0299 && e <= 0.1801) return { measured: `${r2(e)}em`, verdict: 'pass' };
      if (Math.abs(e) < 0.001) {
        return { measured: '0em: labels sit untracked, so the lab rule is not met', verdict: 'warn' };
      }
      return { measured: `${r2(e)}em`, verdict: 'fail' };
    },
  },
  {
    id: 'wrap',
    check: 'Deliberate wrapping',
    expected: 'balance on headings, pretty on body',
    run() {
      const h = firstDrawn('main h2');
      const p = firstDrawn('main p.surface-note');
      if (!h || !p) return missing('A heading or body note');
      const hw = prop(h, 'text-wrap-style', 'text-wrap');
      const pw = prop(p, 'text-wrap-style', 'text-wrap');
      if (!hw && !pw) return { measured: 'this browser does not expose text-wrap', verdict: 'warn' };
      const ok = hw.includes('balance') && pw.includes('pretty');
      return { measured: `heading ${hw || 'wrap'}, body ${pw || 'wrap'}`, verdict: ok ? 'pass' : 'fail' };
    },
  },
  {
    id: 'tabular',
    check: 'Tabular numbers on data',
    expected: 'tabular-nums on indexes, ladder sizes and the meta strip',
    run() {
      const targets = [
        ['principle numbers', '.principle-num'],
        ['ladder sizes', '.cad-num-cell'],
        ['meta strip', '.lab-meta-item'],
      ] as const;
      const off: string[] = [];
      let found = 0;
      for (const [name, sel] of targets) {
        const el = firstDrawn(sel);
        if (!el) continue;
        found++;
        if (!prop(el, 'font-variant-numeric').includes('tabular-nums')) off.push(name);
      }
      if (!found) return missing('A numeric column');
      return {
        measured: off.length ? `proportional on ${off.join(', ')}` : `tabular-nums on all ${found}`,
        verdict: off.length ? 'fail' : 'pass',
      };
    },
  },
  {
    id: 'measure',
    check: 'Capped reading measure',
    expected: 'body lines at most 75ch and 580px',
    run() {
      let worstCh = 0;
      let worstPx = 0;
      for (const el of Array.from(document.querySelectorAll('main p.surface-note, main .definition p, main .principle-body p'))) {
        if (!isDrawn(el)) continue;
        const cs = getComputedStyle(el);
        const width = el.getBoundingClientRect().width - px(cs.paddingLeft) - px(cs.paddingRight);
        const zero = document.createElement('span');
        zero.textContent = '0';
        // Inherit the paragraph's own font: the page's span rule would otherwise
        // shrink this probe to the label size and inflate the count.
        zero.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:inherit;letter-spacing:inherit';
        el.appendChild(zero);
        const ch = zero.getBoundingClientRect().width || 8;
        zero.remove();
        if (width / ch > worstCh) {
          worstCh = width / ch;
          worstPx = width;
        }
      }
      if (!worstPx) return missing('A body paragraph');
      const measured = `widest ${Math.round(worstCh)}ch, ${Math.round(worstPx)}px`;
      if (worstCh > 75.5) return { measured, verdict: 'fail' };
      return { measured, verdict: worstPx > 580.5 ? 'warn' : 'pass' };
    },
  },
  {
    id: 'radii',
    check: 'Corner radii on the 0, 8 and 16px scale',
    expected: 'only 0, 8 and 16px',
    run(ctx) {
      const seen = new Set<string>();
      const off = new Map<string, string>();
      for (const el of ctx.els) {
        if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
        const cs = getComputedStyle(el);
        for (const c of [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius]) {
          const v = c.includes('%') ? c.split(' ')[0] : `${r1(px(c))}px`;
          seen.add(v);
          if (!['0px', '8px', '16px'].includes(v) && !off.has(v)) off.set(v, describe(el));
        }
      }
      const all = [...seen].sort((a, b) => px(a) - px(b)).join(', ');
      const list = [...off].map(([v, where]) => `${v} on ${where}`).join('; ');
      return { measured: off.size ? `${all}; off scale: ${list}` : all, verdict: off.size ? 'fail' : 'pass' };
    },
  },
  {
    id: 'pills',
    check: 'No pill shapes',
    expected: '0 fully rounded wide boxes',
    run(ctx) {
      let count = 0;
      for (const el of ctx.els) {
        const r = el.getBoundingClientRect();
        if (r.height < 12 || r.width <= r.height * 1.5) continue;
        const cs = getComputedStyle(el);
        const rad = px(cs.borderTopLeftRadius);
        const painted = alphaOf(cs.backgroundColor) > 0 || px(cs.borderTopWidth) > 0;
        if (painted && rad >= r.height / 2 - 0.5) count++;
      }
      return { measured: `${count} found`, verdict: count === 0 ? 'pass' : 'fail' };
    },
  },
  {
    id: 'gradients',
    check: 'No gradients',
    expected: '0 painted gradient fills, borders or masks at rest',
    run(ctx) {
      let count = 0;
      let first = '';
      for (const el of ctx.els) {
        for (const pseudo of [null, '::before', '::after']) {
          const cs = getComputedStyle(el, pseudo);
          if (pseudo && (cs.content === 'none' || cs.content === 'normal' || cs.display === 'none')) continue;
          if (px(cs.opacity) === 0 && cs.opacity.trim() !== '') continue;
          const paint = `${cs.backgroundImage} ${cs.borderImageSource} ${cs.getPropertyValue('mask-image') || cs.getPropertyValue('-webkit-mask-image')}`;
          if (paint.includes('gradient(')) {
            count++;
            if (!first) first = describe(el) + (pseudo ?? '');
          }
        }
      }
      return { measured: count ? `${count} found, first ${first}` : '0 found', verdict: count === 0 ? 'pass' : 'fail' };
    },
  },
  {
    id: 'blur',
    check: 'No backdrop blur',
    expected: '0 backdrop filters at rest',
    run(ctx) {
      let count = 0;
      for (const el of ctx.els) {
        const v = prop(el, 'backdrop-filter', '-webkit-backdrop-filter');
        if (v && v !== 'none') count++;
      }
      return { measured: `${count} found`, verdict: count === 0 ? 'pass' : 'fail' };
    },
  },
  {
    id: 'borders',
    check: 'One border colour',
    expected: 'every drawn border is the --line hairline',
    run(ctx) {
      const line = resolveColor('var(--line)');
      const colors = new Map<string, number>();
      for (const el of ctx.els) {
        const cs = getComputedStyle(el);
        for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
          const w = px(cs.getPropertyValue(`border-${side.toLowerCase()}-width`));
          const s = cs.getPropertyValue(`border-${side.toLowerCase()}-style`);
          const c = cs.getPropertyValue(`border-${side.toLowerCase()}-color`);
          if (w <= 0 || s === 'none' || s === 'hidden' || alphaOf(c) === 0) continue;
          colors.set(c, (colors.get(c) ?? 0) + 1);
        }
      }
      const list = [...colors.keys()];
      if (!list.length) return { measured: 'no drawn borders', verdict: 'pass' };
      const ok = list.length === 1 && list[0] === line;
      return {
        measured: ok ? `1 colour, ${line}` : `${list.length} colours: ${list.join('; ')}`,
        verdict: ok ? 'pass' : 'fail',
      };
    },
  },
  {
    id: 'rails',
    check: 'Layout rails',
    expected: '2 to 4 left edges on wide screens, 1 to 4 on phones',
    run() {
      const lefts: number[] = [];
      for (const el of Array.from(document.querySelectorAll('main h1, main h2, main h3, main p, main table, main pre, main dl'))) {
        if (!isDrawn(el) || isSrOnly(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 120) continue;
        lefts.push(r.left + window.scrollX);
      }
      lefts.sort((a, b) => a - b);
      const rails: { x: number; n: number }[] = [];
      for (const x of lefts) {
        const last = rails[rails.length - 1];
        if (last && x - last.x <= 8) last.n++;
        else rails.push({ x, n: 1 });
      }
      const real = rails.filter((r) => r.n >= 2);
      const wide = window.innerWidth >= 1024;
      const n = real.length;
      const measured = `${n} at ${real.map((r) => Math.round(r.x)).join(', ')}px (${window.innerWidth}px window)`;
      if ((wide ? n >= 2 : n >= 1) && n <= 4) return { measured, verdict: 'pass' };
      return { measured, verdict: n <= 7 && n >= 1 ? 'warn' : 'fail' };
    },
  },
  {
    id: 'motion',
    check: 'Reduced motion is honoured',
    expected: 'reduce rules present; no transition over 120ms when on',
    run(ctx) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const count = ctx.rules.filter((r) => r.reduced).length;
      if (!ctx.rules.length) return { measured: 'stylesheet not readable here', verdict: 'warn' };
      if (!reduce) {
        return { measured: `${count} reduce rules; your setting is no preference`, verdict: count > 0 ? 'pass' : 'fail' };
      }
      let slow = 0;
      for (const el of Array.from(document.querySelectorAll('main button'))) {
        const durs = getComputedStyle(el).transitionDuration.split(',').map((d) => px(d) * (d.includes('ms') ? 1 : 1000));
        if (durs.some((d) => d > 120)) slow++;
      }
      return { measured: `${count} reduce rules; ${slow} buttons over 120ms with reduce on`, verdict: count > 0 && slow === 0 ? 'pass' : 'fail' };
    },
  },
];

function runAll(): { rows: Reading[]; width: number } {
  const els = Array.from(document.body.querySelectorAll('*')).filter(
    (el) => !el.closest('script, style, noscript, template') && isDrawn(el),
  );
  const ctx: Ctx = { els, rules: ownRules(), rootPx: px(getComputedStyle(document.documentElement).fontSize) };
  const rows = ROWS.map((row) => {
    try {
      return row.run(ctx);
    } catch {
      return { measured: 'the probe could not run in this browser', verdict: 'warn' as const };
    }
  });
  return { rows, width: window.innerWidth };
}

function tally(rows: Reading[]): string {
  const n = (v: Verdict) => rows.filter((r) => r.verdict === v).length;
  return `${n('pass')} pass, ${n('warn')} warn, ${n('fail')} fail`;
}

export function MeasuredChecks() {
  const [result, setResult] = useState<{ rows: Reading[]; width: number } | null>(null);
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);

  const busyRef = useRef(false);

  const measure = useCallback(async (announce: boolean) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    await globalsReady();
    if (document.fonts?.ready) await document.fonts.ready;
    await idle();
    busyRef.current = false;
    if (!alive.current) return;
    const next = runAll();
    setResult(next);
    setBusy(false);
    const text = `Measured ${ROWS.length} checks in this browser at ${next.width}px: ${tally(next.rows)}.`;
    if (announce) setSaid((prev) => (prev === text ? `${text} ` : text));
  }, []);

  useEffect(() => {
    alive.current = true;
    void measure(false);
    return () => {
      alive.current = false;
    };
  }, [measure]);

  return (
    <div className="cad-mc">
      <div className="cad-mc-head">
        <p className="cad-mc-summary">
          {result
            ? `Measured in this browser at ${result.width}px: ${tally(result.rows)}.`
            : 'Waiting for your browser to measure this page.'}
        </p>
        <button
          type="button"
          className="cad-btn"
          data-cuelume-press="tick"
          aria-busy={busy}
          onClick={() => void measure(true)}
        >
          Measure again
        </button>
      </div>
      <table className="cad-mc-table">
        <caption className="sr-only">
          Contract checks measured on this page in your browser, with the expected value, the measured value and a
          verdict for each.
        </caption>
        <thead>
          <tr>
            <th scope="col">Check and expected value</th>
            <th scope="col">Measured here</th>
            <th scope="col">Verdict</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row, i) => {
            const r = result?.rows[i];
            return (
              <tr key={row.id} data-verdict={r?.verdict ?? 'pending'}>
                <th scope="row">
                  <span className="cad-mc-check">{row.check}</span>
                  <span className="cad-mc-expected">Expected {row.expected}</span>
                </th>
                <td className="cad-mc-measured">{r ? r.measured : 'Not measured yet'}</td>
                <td>
                  <span className="cad-mc-verdict" data-verdict={r?.verdict ?? 'pending'}>
                    <span aria-hidden="true">{r ? VERDICT_GLYPH[r.verdict] : '·'}</span>
                    {r ? ` ${VERDICT_WORD[r.verdict]}` : ' Pending'}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="sr-only" role="status">
        {said}
      </div>
    </div>
  );
}
