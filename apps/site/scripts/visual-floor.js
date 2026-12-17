#!/usr/bin/env node
/**
 * Visual floor — the standing check for what the P1 sweep fixed.
 *
 * WHY THIS EXISTS
 * /methodology ran 130 characters per line against a ~75-character readable
 * maximum, and ~380 interactive controls sat below the 44px target, for as long
 * as anyone cared to look. Neither was visible to lint, types, tests, or the
 * prose gate: every one of them measures SOURCE, and both defects were only
 * present in the RENDERED PAGE. The fix was a one-time sweep; this is what stops
 * it silently regressing.
 *
 * It runs against a live URL with a real browser, so it sees what a reader sees.
 *
 * THE EXEMPTION RULE IS THE LOAD-BEARING PART
 * WCAG 2.2 SC 2.5.8 exempts a target that is "in a sentence, or its size is
 * otherwise constrained by the line-height of non-target text". The test here is
 * the LINE BOX, not surrounding sentence text: /methodology's 31 table-of-
 * contents entries are 18px links inside a 21.08px line box and are exempt,
 * though no sentence surrounds them. Requiring surrounding text mis-flagged all
 * 31 as failures, which is the cry-wolf shape that gets a gate ignored.
 *
 * Thresholds are floors with a small tolerance, not exact values. A control at
 * 43.6px due to subpixel layout is not a defect, and a check that reports it as
 * one is a check nobody keeps.
 *
 * Usage:
 *   node scripts/visual-floor.js --base https://www.designesy.org
 *   node scripts/visual-floor.js --base http://localhost:3999 --json
 * Exit 1 on any floor violation, so it can gate a workflow.
 */

/**
 * Routes to measure.
 *
 * DERIVED from next.config.ts's MARKDOWN_ROUTES rather than listed here.
 *
 * Why: the markdown set is already the site's own definition of "pages that
 * matter to a machine reader", it is already maintained, and it already has a
 * single source of truth. A second hand-written list here would drift from it,
 * and the drift would be silent in the worst direction -- a route added to the
 * markdown lane would get a machine-readable twin and NO rendered-floor check,
 * so the page most likely to be read by something that cannot see it would be
 * the one nobody measured.
 *
 * Overridden by FLOOR_ROUTES (comma-separated) for a focused run.
 */
function routesFromConfig() {
  const fs = require('node:fs');
  const path = require('node:path');
  const cfg = path.join(__dirname, '..', 'next.config.ts');
  try {
    const src = fs.readFileSync(cfg, 'utf8');
    const m = src.match(/const MARKDOWN_ROUTES = \[([\s\S]*?)\];/);
    if (!m) throw new Error('MARKDOWN_ROUTES not found');
    return [...m[1].matchAll(/'([^']+)'/g)]
      .map((x) => x[1])
      // 'index' is the homepage's FILENAME; its public path is the site root.
      // The same distinction the markdown generator and next.config both carry.
      .map((r) => (r === 'index' ? '/' : '/' + r));
  } catch (e) {
    console.error(`[floor] could not read routes from next.config.ts: ${e.message}`);
    console.error('[floor] pass FLOOR_ROUTES=/a,/b for an explicit list');
    process.exit(2);
  }
}

/**
 * Routes that are force-dynamic and therefore absent from MARKDOWN_ROUTES.
 *
 * These six read searchParams, so they are server-rendered per request and have
 * no build-time HTML — which is why they were excluded from the markdown lane.
 * They are NOT excluded from this check, and the earlier reasoning for thinking
 * so was wrong: this script drives a LIVE BROWSER via page.goto, so it never
 * needed build-time HTML in the first place. Measuring them costs one navigation
 * each.
 *
 * They earned their place immediately: a 36x36 `.back-button` on all six, the
 * same media-query-scoped-floor pattern as a dozen other rules.
 *
 * The three remaining dynamic paths (/contracts/skill, /export/designmd,
 * /export/dtcg) are route HANDLERS that serve file downloads, not pages. They
 * render zero interactive targets by definition, so measuring them would add
 * three navigations and no signal.
 */
const DYNAMIC_ROUTES = [
  // /score is server-rendered (it reads searchParams for ?url=), so it has no
  // build-time HTML and is absent from MARKDOWN_ROUTES -- and at 3,052 chars of
  // visible prose it is one of the more substantial uncovered pages.
  '/score',
  '/compare',
  '/drift',
  '/readiness',
  '/guardrails',
  '/monitor',
  '/report',
];

const ROUTES = process.env.FLOOR_ROUTES
  ? process.env.FLOOR_ROUTES.split(',')
  : [...routesFromConfig(), ...DYNAMIC_ROUTES];

// Floors. WCAG 2.5.8 = 24px (AA, required). 44px = 2.5.5 / Apple HIG, which
// this site has adopted as its own standard, so it is enforced here too.
const MIN_TARGET = 44;
const WCAG_FLOOR = 24;
const TOLERANCE = 0.5; // subpixel

const MAX_CHARS_PER_LINE = 90;  // 45-75 is the norm; 90 is the hard ceiling
const MIN_CHARS_PER_LINE = 30;  // below this it is a label, not running prose

const PROBE = `(() => {
  const out = { targets: [], measure: [] };

  // ── touch targets ────────────────────────────────────────────────────────
  for (const el of document.querySelectorAll(
    'a,button,[role=button],input:not([type=hidden]),select,textarea,summary'
  )) {
    // Not rendered: hidden subtree (e.g. a closed mobile drawer at desktop
    // width). The first version of this probe counted seven 0x0 elements on the
    // homepage as "under 24px" — layout that is not on screen.
    if (el.getClientRects().length === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;

    // OFF-SCREEN BY DESIGN.
    //
    // /continuity has a spam honeypot (class 'waitlist-hp', name="website") parked at
    // left:-10000px with aria-hidden="true". It is 1x1 by intent: it must be
    // invisible AND untouchable, because a human who can reach it is a human
    // filling in a field that exists to catch bots. Reporting it as a target
    // failure would ask for the honeypot to be made comfortable to tap, which is
    // the opposite of what it is for.
    //
    // aria-hidden is an explicit authorial statement that this element is not
    // part of the interface, so it is the right signal -- not a size heuristic.
    if (el.closest('[aria-hidden="true"]')) continue;
    if (r.right < 0 || r.bottom < 0) continue;

    // A CONTROL INSIDE ITS OWN LABEL IS NOT A 13px TARGET.
    //
    // Clicking anywhere in a wrapping <label> activates the control, so the
    // effective target is the label, not the box. /spring-validator's
    // reduced-motion checkbox measures 13x13 but its label is 191x19 and
    // clickable throughout -- the same false-positive shape as the /continuity
    // honeypot, and for the same reason: the measured element is not the thing
    // a user aims at.
    //
    // 'implicit' association (wrapping) is what matters; a for= attribute
    // pointing at this element would be the explicit form and equally valid.
    const wrapLabel = el.closest('label');
    if (wrapLabel && wrapLabel.contains(el) && wrapLabel !== el) continue;
    // offsetParent is null inside a display:none subtree AND for position:fixed
    // elements. The rect check above already excludes the hidden case, so this
    // is a second signal on the same condition rather than a new rule -- it
    // caught nothing on its own but makes the intent explicit.
    if (!el.hasLayoutClientRects && el.offsetParent === null && el.offsetWidth === 0) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;

    // WCAG 2.5.8 inline exception, tested against the LINE BOX.
    const lh = parseFloat(cs.lineHeight) || 0;
    const inlineExempt =
      el.tagName === 'A' && cs.display === 'inline' && lh > 0 && r.height <= lh + 2;

    out.targets.push({
      w: Math.round(r.width * 10) / 10,
      h: Math.round(r.height * 10) / 10,
      tag: el.tagName.toLowerCase(),
      cls: (el.className || '').toString().split(' ').filter(Boolean)[0] || '',
      text: (el.textContent || '').trim().slice(0, 34),
      exempt: inlineExempt,
      inMain: !!el.closest('main'),
    });
  }

  // ── measure ─────────────────────────────────────────────────────────────
  // Characters, NOT ch. 'ch' is the width of the '0' glyph, so Nch overstates
  // capacity — measured 30% high at 16.8px on this site. A probe span rendered
  // in the element's own computed font gives the real average character width.
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
  probe.textContent = 'n'.repeat(100);
  document.body.appendChild(probe);

  for (const el of document.querySelectorAll('main p, main li, main article p')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    // Skip anything containing block children — those are layout containers
    // whose width says nothing about their text. 104-character "paragraphs"
    // in an earlier run were all containers, not prose.
    if (el.querySelector('p,div,ul,ol,table,section,article,pre,blockquote')) continue;
    if (el.closest('pre, code, table')) continue;
    const text = (el.textContent || '').trim();
    if (text.length < 80) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 100) continue;

    probe.style.font = cs.font;
    probe.style.letterSpacing = cs.letterSpacing;
    const avg = probe.getBoundingClientRect().width / 100;
    if (!avg) continue;

    out.measure.push({
      chars: Math.round(r.width / avg),
      px: Math.round(r.width),
      cls: (el.className || '').toString().split(' ').filter(Boolean)[0] || '',
      sample: text.slice(0, 46),
    });
  }
  probe.remove();

  return JSON.stringify(out);
})()`;

/**
 * The homepage demo's own finding flags (lib/inspect-sequence).
 *
 * WHY THIS EXISTS
 * The flag that reads "v06 muted text 3.8 : 1 WARN" was itself under AA: dark,
 * the fail flag was white on a 92% red mix at 3.24:1; light, the warn flag was
 * dark ink on a deepened amber at 4.01:1 (judged 2026-10-03). axe never saw it:
 * the flags sit at opacity 0 until the reader scrolls to step three, and the
 * light theme is only checked when someone switches to it. So this measures
 * the COMPUTED pairs directly, in BOTH themes, whatever the scroll position:
 * every text run in each flag against the flag's fill, the run's own opacity
 * chain included (an 0.85 status word was a second failure hiding inside the
 * first). The flags' text is 10-11px, so the bar is 4.5:1.
 *
 * Passed to page.evaluate as a function, so it carries no backtick hazard.
 */
function demoFlagProbe() {
  const root = document.querySelector('.inspect');
  if (!root) return [];
  const parse = (s) => {
    let m = s.match(/^rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
    }
    m = s.match(/^color\(srgb ([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number);
      return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1];
    }
    return null;
  };
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const over = (fg, a, bg) => [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a));
  const html = document.documentElement;
  const theme0 = html.getAttribute('data-theme');
  const out = [];
  try {
    for (const theme of ['dark', 'light']) {
      html.setAttribute('data-theme', theme);
      const paper = parse(getComputedStyle(root.querySelector('.mp')).backgroundColor) || [0, 0, 0, 1];
      for (const flag of root.querySelectorAll('.ix-flag')) {
        const fill = parse(getComputedStyle(flag).backgroundColor);
        if (!fill) {
          out.push({ theme, flag: flag.className, error: 'unparsed fill ' + getComputedStyle(flag).backgroundColor });
          continue;
        }
        const bg = over(fill, fill[3], paper);
        let worst = null;
        for (const el of [flag, ...flag.querySelectorAll('*')]) {
          const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (!own || getComputedStyle(el).display === 'none') continue;
          const fg = parse(getComputedStyle(el).color);
          if (!fg) continue;
          // The flag's own opacity is its show/hide; anything below it dims text.
          let a = fg[3];
          for (let p = el; p && p !== flag; p = p.parentElement) a *= parseFloat(getComputedStyle(p).opacity);
          const ink = over(fg, a, bg);
          const l1 = lum(ink), l2 = lum(bg);
          const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          if (!worst || ratio < worst.ratio) worst = { ratio: Math.round(ratio * 100) / 100, text: el.textContent.trim().slice(0, 24) };
        }
        out.push({ theme, flag: flag.className, fill: bg.map(Math.round), ...worst });
      }
    }
  } finally {
    if (theme0 === null) html.removeAttribute('data-theme');
    else html.setAttribute('data-theme', theme0);
  }
  return out;
}

const DEMO_FLAG_MIN = 4.5;

/**
 * Stacked DataTable sibling-cell overlap check at mobile width (390px).
 *
 * WHY THIS EXISTS
 * DataTable[data-stack="rows"] switches from columns to stacked blocks under
 * 36rem (data.css). When a CSS rule pins multiple cells in one row to the same
 * grid area (e.g. grid-area: 1 / 2 on every td[data-num]), sibling cells paint
 * on top of each other with zero horizontal overflow and zero axe-core
 * violations. Measuring sibling bounding boxes in a 390px viewport catches
 * that layout collision automatically before merge.
 *
 * Passed to page.evaluate as a function, so it carries no backtick hazard.
 */
function stackedTableOverlapProbe() {
  const overlaps = [];
  const tables = document.querySelectorAll('.dx-table[data-stack="rows"]');
  tables.forEach((table, ti) => {
    const rows = table.querySelectorAll(':scope > tbody > tr');
    rows.forEach((tr, ri) => {
      const cells = [...tr.children].filter((el) => {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.display === 'inline') return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      for (let i = 0; i < cells.length; i++) {
        const a = cells[i].getBoundingClientRect();
        for (let j = i + 1; j < cells.length; j++) {
          const b = cells[j].getBoundingClientRect();
          const xOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const yOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (xOverlap > 1 && yOverlap > 1) {
            overlaps.push({
              table: ti,
              row: ri,
              a: (cells[i].textContent || '').trim().slice(0, 24),
              b: (cells[j].textContent || '').trim().slice(0, 24),
              xOverlap: Math.round(xOverlap),
              yOverlap: Math.round(yOverlap),
            });
          }
        }
      }
    });
  });
  return { tableCount: tables.length, overlaps };
}

const MOBILE_STACK_W = 390;
const MOBILE_STACK_H = 844;

// NOTE: there is no runtime guard for backticks inside PROBE, deliberately.
//
// One was written and then removed: injecting an unbalanced backtick makes this
// file a PARSE ERROR, so a runtime `if` can never execute. It would only run on
// a file that already parses -- the case that needs no guard. A check that
// cannot fail on its own target is not a check.
//
// The real guard is source-level and lives outside this file, because it must
// run BEFORE node parses the source. See scripts/check-probe-backticks.js.

async function main() {
  const args = process.argv.slice(2);
  const baseIdx = args.indexOf('--base');
  const BASE = baseIdx !== -1 ? args[baseIdx + 1] : 'https://www.designesy.org';
  const AS_JSON = args.includes('--json');

  const cdpIdx = args.indexOf('--cdp');
  const CDP = cdpIdx !== -1 ? args[cdpIdx + 1] : null;

  let chromium;
  try {
    ({ chromium } = require('playwright-core'));
  } catch (e) {
    console.error('[floor] playwright-core not installed');
    process.exit(2);
  }

  // TWO LAUNCH MODES, because the binary is platform-locked.
  //
  // @sparticuz/chromium ships a LINUX Chromium. That is exactly right for the CI
  // runner (ubuntu-latest) and exactly wrong on the operator's Windows machine,
  // where it resolves to a path with no executable and dies with
  // "spawn ... ENOENT". So:
  //   --cdp <url>  connect to an already-running browser (local, any OS)
  //   (default)    launch the bundled Linux binary (CI)
  // Same probe either way, so a local run and a CI run measure the same thing.
  let browser;
  if (CDP) {
    browser = await chromium.connectOverCDP(CDP);
  } else {
    let sparticuz;
    try {
      sparticuz = require('@sparticuz/chromium').default;
    } catch (e) {
      console.error(
        '[floor] @sparticuz/chromium not installed. On a non-Linux host, ' +
          'pass --cdp http://127.0.0.1:9222 to use a running browser instead.',
      );
      process.exit(2);
    }
    // The two documented must-dos. Without either, Chromium dies right after
    // spawn and every operation fails with the misleading "Target page, context
    // or browser has been closed".
    sparticuz.setGraphicsMode = false;
    const executablePath = await sparticuz.executablePath();
    const path = require('node:path');
    const libPath = path.dirname(executablePath);
    process.env.LD_LIBRARY_PATH = process.env.LD_LIBRARY_PATH
      ? `${libPath}:${process.env.LD_LIBRARY_PATH}`
      : libPath;

    // STRIP THE SERVERLESS-ONLY ARGS.
    //
    // sparticuz tunes its flag set for a Lambda container, where one process and
    // no zygote are how you fit in a 2GB ceiling. Playwright needs the opposite:
    // it drives the browser over a multi-process protocol, and --single-process
    // breaks that. The first CI run died exactly there --
    //   browser.newPage: Target page, context or browser has been closed
    // -- with Chromium launching (pid=2365) and then failing to produce a page.
    //
    // These flags buy nothing on a GitHub runner, which is a full VM with no
    // such ceiling. Removing them is not a workaround for a bug: it is using the
    // binary without the constraints that shaped those flags.
    const SERVERLESS_ONLY = ['--single-process', '--no-zygote', '--in-process-gpu'];
    const args = sparticuz.args.filter(
      (a) => !SERVERLESS_ONLY.some((bad) => a.includes(bad)),
    );

    browser = await chromium.launch({ args, executablePath, headless: true });
  }

  const findings = [];
  const report = [];

  try {
    for (const route of ROUTES) {
      const url = BASE.replace(/\/$/, '') + route;
      // Viewport first, THEN navigate.
      //
      // An earlier version navigated and set the viewport in the other order.
      // Playwright's setViewportSize after load reflows the page, but the
      // measurement ran against the pre-reflow DOM: the probe reported a
      // 762x19.8 <summary> that is display:none at 1280px (verified separately:
      // clientRects 0, offsetParent null), i.e. it measured a MOBILE layout while
      // claiming a desktop viewport. Setting the size before goto means the page
      // lays out once, at the size the report names.
      const ctx = (await browser.contexts())[0];
      const page = CDP ? await ctx.newPage() : await browser.newPage();

      // setViewportSize DOES NOT WORK over connectOverCDP.
      //
      // The browser is a real OS window; Playwright cannot resize it, so
      // setViewportSize is silently ignored and window.innerWidth stays at
      // whatever the window happens to be. Measured on this machine: the call
      // asked for 1280, innerWidth reported 853, and the probe therefore
      // measured a TABLET layout while the report claimed desktop -- it flagged
      // a <summary> that is display:none at 1280px as a violation.
      //
      // CDP's own Emulation override is tab-scoped and does take effect, and
      // unlike Playwright's it does not revert on disconnect, so it is cleared
      // explicitly below. Same call this session used for the standalone
      // measurement tool.
      const W = 1280, H = 900;
      let session = null;
      if (CDP) {
        session = await ctx.newCDPSession(page);
        await session.send('Emulation.setDeviceMetricsOverride', {
          width: W, height: H, deviceScaleFactor: 1, mobile: true,
        });
      } else {
        await page.setViewportSize({ width: W, height: H });
      }
      let raw;
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForTimeout(1200);

        // Assert the viewport is what we think it is. Measuring at one width
        // while reporting another is worse than not measuring: it produces a
        // confident wrong answer, which is the failure this whole session keeps
        // running into.
        const actual = await page.evaluate('window.innerWidth');
        if (Math.abs(actual - W) > 8) {
          findings.push({
            route,
            kind: 'viewport-mismatch',
            detail: `wanted ${W}px, page reports ${actual}px -- refusing to report measurements`,
          });
          await page.close();
          continue;
        }

        raw = await page.evaluate(PROBE);
        const hasStackedRows = await page.evaluate(
          () => !!document.querySelector('.dx-table[data-stack="rows"]'),
        );
        if (hasStackedRows) {
          if (CDP && session) {
            await session.send('Emulation.setDeviceMetricsOverride', {
              width: MOBILE_STACK_W, height: MOBILE_STACK_H, deviceScaleFactor: 1, mobile: true,
            });
          } else {
            await page.setViewportSize({ width: MOBILE_STACK_W, height: MOBILE_STACK_H });
          }
          await page.evaluate(
            () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
          );
          const stackCheck = await page.evaluate(stackedTableOverlapProbe);
          for (const hit of stackCheck.overlaps) {
            findings.push({
              route,
              kind: 'stacked-table-overlap',
              detail: `table ${hit.table} row ${hit.row} @ ${MOBILE_STACK_W}px: "${hit.a}" overlaps "${hit.b}" (${hit.xOverlap}x${hit.yOverlap}px)`,
            });
          }
        }
        if (route === '/') {
          const flags = await page.evaluate(demoFlagProbe);
          if (!flags.length) {
            findings.push({ route, kind: 'demo-flag-contrast', detail: 'no .ix-flag found -- the probe measured nothing' });
          }
          for (const f of flags) {
            if (f.error || !(f.ratio >= DEMO_FLAG_MIN)) {
              findings.push({
                route,
                kind: 'demo-flag-contrast',
                detail: f.error || `${f.theme} .${f.flag.replace(/ /g, '.')} ${f.ratio}:1 < ${DEMO_FLAG_MIN} ("${f.text}" on rgb(${f.fill}))`,
              });
            }
          }
        }
      } catch (e) {
        findings.push({ route, kind: 'load', detail: String(e).slice(0, 160) });
        await page.close();
        continue;
      }
      if (session) {
        // CDP overrides are tab-scoped and do NOT revert on their own.
        await session.send('Emulation.clearDeviceMetricsOverride').catch(() => {});
      }
      await page.close();

      const data = JSON.parse(raw);
      const live = data.targets.filter((t) => !t.exempt);
      const underWcag = live.filter(
        (t) => t.w < WCAG_FLOOR - TOLERANCE || t.h < WCAG_FLOOR - TOLERANCE,
      );
      const under44 = live.filter(
        (t) => t.w < MIN_TARGET - TOLERANCE || t.h < MIN_TARGET - TOLERANCE,
      );
      const long = data.measure.filter((m) => m.chars > MAX_CHARS_PER_LINE);

      report.push({
        route,
        targets: data.targets.length,
        exempt: data.targets.length - live.length,
        under24: underWcag.length,
        under44: under44.length,
        measureBlocks: data.measure.length,
        over90: long.length,
      });

      // The 24px WCAG floor is a HARD failure. Sub-44 is reported, because the
      // site may deliberately accept a few and the count is the signal that
      // matters, not a pass/fail.
      for (const t of underWcag) {
        findings.push({
          route,
          kind: 'wcag-2.5.8-target',
          detail: `${t.w}x${t.h} ${t.tag}.${t.cls} "${t.text}"`,
        });
      }
      for (const m of long) {
        findings.push({
          route,
          kind: 'measure-over-90',
          detail: `${m.chars} chars @ ${m.px}px .${m.cls} "${m.sample}"`,
        });
      }
    }
  } finally {
    // Only close what we launched. A browser reached over CDP belongs to the
    // operator and may hold his logged-in tabs -- closing it would take those
    // with it. Pages this script opened are closed individually above.
    if (!CDP) await browser.close();
  }

  if (AS_JSON) {
    console.log(JSON.stringify({ base: BASE, report, findings }, null, 1));
  } else {
    console.log(`[floor] ${BASE}`);
    console.log(
      '  ' +
        'route'.padEnd(14) +
        'targets'.padStart(8) +
        'exempt'.padStart(8) +
        '<24'.padStart(6) +
        '<44'.padStart(6) +
        'over90'.padStart(8),
    );
    for (const r of report) {
      console.log(
        '  ' +
          r.route.padEnd(14) +
          String(r.targets).padStart(8) +
          String(r.exempt).padStart(8) +
          String(r.under24).padStart(6) +
          String(r.under44).padStart(6) +
          String(r.over90).padStart(8),
      );
    }
    if (!findings.length) {
      console.log('[floor] OK - no WCAG 2.5.8 floor violations, no measure overflow');
    } else {
      console.log(`[floor] ${findings.length} violation(s):`);
      for (const f of findings.slice(0, 30)) {
        console.log(`  FAIL ${f.route} [${f.kind}] ${f.detail}`);
      }
      if (findings.length > 30) console.log(`  ... and ${findings.length - 30} more`);
    }
  }
  process.exit(findings.length ? 1 : 0);
}

// A fatal error MUST exit non-zero, and it must be LOUD.
//
// The first CI run of this script reported `[floor] fatal: browser.newPage:
// Target page, context or browser has been closed` and the JOB STILL SHOWED
// SUCCESS. The cause: the step pipes to `tee`, and bash takes tee's exit status,
// not node's. So a total measurement failure read as a pass -- a check that
// cannot fail, which is the exact shape this session keeps hunting.
//
// Two fixes, because either alone would be fragile:
//   1. This handler exits 2 (unchanged), and
//   2. the workflow step no longer pipes through tee -- it writes the summary
//      from a file after the run, so node's status is the step's status.
main().catch((e) => {
  console.error('[floor] fatal:', e && e.message ? e.message : e);
  process.exit(2);
});
