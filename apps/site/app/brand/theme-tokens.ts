import fs from 'node:fs';
import path from 'node:path';

/*
  The site's colour tokens as the themes paint them, read from globals.css at
  build, so /brand shows the values the site ships and holds no copy of them.

  Two top-level blocks define the themes: `:root {` (dark, the default) and
  `[data-theme="light"] {`, which overrides it. Only those two are read; rules
  nested in @media blocks (forced colours, increase contrast) are indented and
  skipped. A value that is a var() is followed through the same theme. Any
  token that does not end in a six-digit hex stops the build: a color-mix()
  cannot be shown or measured here, so the page must not guess at it.
*/

export type Theme = 'dark' | 'light';

const CSS = fs.readFileSync(path.join(process.cwd(), 'app', 'globals.css'), 'utf8').replace(/\r\n/g, '\n');

function block(selector: string): Map<string, string> {
  const open = `\n${selector} {\n`;
  const start = CSS.indexOf(open);
  if (start < 0) throw new Error(`/brand: globals.css has no top-level ${selector} block`);
  const end = CSS.indexOf('\n}', start + open.length);
  const body = CSS.slice(start + open.length, end).replace(/\/\*[\s\S]*?\*\//g, '');
  const out = new Map<string, string>();
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out.set(m[1], m[2].trim());
  return out;
}

const ROOT = block(':root');
const LIGHT = new Map([...ROOT, ...block('[data-theme="light"]')]);

/** A colour token's hex in a theme, upper case, following var() references. */
export function themeHex(token: string, theme: Theme): string {
  const map = theme === 'light' ? LIGHT : ROOT;
  let value = map.get(token);
  for (let hops = 0; value && hops < 8; hops++) {
    const ref = /^var\((--[\w-]+)\)$/.exec(value);
    if (!ref) break;
    value = map.get(ref[1]);
  }
  if (!value || !/^#[0-9a-fA-F]{6}$/.test(value)) {
    throw new Error(`/brand: ${token} in the ${theme} theme is ${value ?? 'missing'}, not a hex colour`);
  }
  return value.toUpperCase();
}
