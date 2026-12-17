// W3C DTCG 2025.10 output: the conventions /export/dtcg and /api/guardrails
// share, and the converter guardrails uses to turn a site's :root custom
// properties into a token file.
//
// WHY THIS MODULE EXISTS
// designesy_guardrails emitted its token file with conventions of its own, and
// three of them were not DTCG 2025.10 (measured on www.designesy.org,
// 2026-10-10): a $schema of https://designtokens.org/schema where the site's
// own export uses the 2025.10 format.json; 26 aliases written as CSS variables,
// "{--muted-dim}", where DTCG aliases are {group.token} paths; and 27 colors as
// bare hex strings, which the server's own tokens validator FAILs (t05). It
// also typed values 'spacing' and 'string', which the format does not define,
// carried a $meta root property the format does not allow, and dropped 24 of
// 216 declarations, because a property such as --surface was overwritten by
// the group --surface-raised needs (or the reverse).
//
// The converter below emits the export's conventions: its $schema, colors as
// { colorSpace, components, alpha }, durations as { value, unit }, easings as
// four-number arrays, dimensions (shadow lengths included) as { value, unit }
// in px or rem, and vendor data in $extensions.designesy. A property that is
// also a group (--surface beside --surface-raised) becomes the group's $root
// token, the 2025.10 mechanism for it, and an alias to it is {surface.$root}.
// A value the format cannot type (calc(), clamp(), gradients, color-mix(), a
// var() with a fallback, ...) is kept verbatim in $extensions.designesy.css
// under its property name, so no declaration is lost.
//
// Dimensions and a shadow's four lengths used to be strings ("4px", "0px").
// A 2025.10 dimension is an object whose unit is px or rem (Format Module
// 8.2, 8.2.1), so the format's JSON Schema rejected both. The tokens
// validator WARNed on the dimension tokens in t08 and t10; it does not read a
// shadow's lengths, so strings there did not lower its score.
//
// A length in any other unit (em, %, vw, ch, pt, ...) is not converted. A
// relative unit's size depends on an element, a font or a viewport the token
// file does not describe, so any number would be invented. Absolute units
// have fixed ratios to px: in (96px) and pc (16px) convert exactly, but pt,
// cm, mm and Q mostly do not (1pt is 1.333...px, 1cm 37.795...px). All of
// them are kept as written, so one rule holds: px and rem are typed, and
// every other unit stays as the author wrote it. Such a value, or a shadow
// holding one, stays in $extensions.designesy.css.
//
// PURE AND IMPORT-FREE: scripts/check-mcp-accuracy.js runs the guardrails
// route that calls this, and the module stays loadable on its own.

export const DTCG_SCHEMA_URL = 'https://www.designtokens.org/schemas/2025.10/format.json';

export type DtcgColor = { colorSpace: 'srgb'; components: number[]; alpha: number };

/** A DTCG 2025.10 dimension: a number and a unit, px or rem. */
export type DtcgDimension = { value: number; unit: 'px' | 'rem' };

/** A DTCG 2025.10 shadow layer: a color and four dimensions. */
export type DtcgShadow = { color: DtcgColor; offsetX: DtcgDimension; offsetY: DtcgDimension; blur: DtcgDimension; spread: DtcgDimension };

const NUM = String.raw`(-?(?:\d+\.?\d*|\.\d+))`;
const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const CHANNEL = /^(\d+\.?\d*|\.\d+)(%?)$/;

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

/**
 * A CSS color as a DTCG 2025.10 sRGB color, or null when the value is not one
 * that maps to sRGB without converting color spaces: hex (#rgb, #rgba,
 * #rrggbb, #rrggbbaa), rgb()/rgba() in comma or space syntax with an optional
 * alpha, and `transparent`.
 */
export function parseCssColor(raw: string): DtcgColor | null {
  const value = raw.trim();
  const hex = value.match(HEX);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    const byte = (i: number) => parseInt(h.slice(i, i + 2), 16) / 255;
    return { colorSpace: 'srgb', components: [byte(0), byte(2), byte(4)], alpha: h.length === 8 ? byte(6) : 1 };
  }
  const fn = value.match(/^rgba?\(\s*([^()]*?)\s*\)$/i);
  if (fn) {
    const parts = fn[1].split(/\s*[,/]\s*|\s+/).filter(Boolean);
    if (parts.length !== 3 && parts.length !== 4) return null;
    const read = parts.map((p) => p.match(CHANNEL));
    if (read.some((m) => m === null)) return null;
    const channel = (m: RegExpMatchArray) => clamp01(m[2] ? parseFloat(m[1]) / 100 : parseFloat(m[1]) / 255);
    const alphaOf = (m: RegExpMatchArray) => clamp01(m[2] ? parseFloat(m[1]) / 100 : parseFloat(m[1]));
    const [r, g, b, a] = read as RegExpMatchArray[];
    return { colorSpace: 'srgb', components: [channel(r), channel(g), channel(b)], alpha: a ? alphaOf(a) : 1 };
  }
  if (/^transparent$/i.test(value)) return { colorSpace: 'srgb', components: [0, 0, 0], alpha: 0 };
  return null;
}

/**
 * /export/dtcg's color parser. A contract value may carry its light-theme
 * variant after a middle dot ("#0A94FF · light: #016ABB"); the export
 * publishes the default-theme part, the text before the dot. That part is
 * read with parseCssColor, then the export's older unanchored rgba() match.
 * A value with neither form throws, so the build fails instead of publishing
 * black: color.signal.access went out as black while the whole string,
 * light variant included, was parsed.
 */
export function parseColorValue(value: string): DtcgColor {
  const part = value.split('·')[0].trim();
  const parsed = parseCssColor(part);
  if (parsed) return parsed;
  const m = part.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)/);
  if (m) {
    return {
      colorSpace: 'srgb',
      components: [parseFloat(m[1]) / 255, parseFloat(m[2]) / 255, parseFloat(m[3]) / 255],
      alpha: m[4] !== undefined ? parseFloat(m[4]) : 1,
    };
  }
  throw new Error(`/export/dtcg: contract value "${value}" has no color form`);
}

// ── CSS custom properties to DTCG ─────────────────────────────────────────────

type Converted = { $type: string; $value: unknown };

// CSS's named timing functions, as the cubic-bezier() each one is defined as.
const NAMED_EASINGS: Readonly<Record<string, number[]>> = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};

const DIMENSION = new RegExp(`^${NUM}(px|rem)$`);
const DURATION = /^(\d+\.?\d*|\.\d+)(ms|s)$/i;
const NUMBER = new RegExp(`^${NUM}$`);
const BEZIER = new RegExp(`^cubic-bezier\\(\\s*${NUM}\\s*,\\s*${NUM}\\s*,\\s*${NUM}\\s*,\\s*${NUM}\\s*\\)$`, 'i');
const LENGTH = new RegExp(`^${NUM}(px|rem)?$`);

const LENGTH_NAME = /space|gap|pad|margin|radius|size|width|height|inset|offset|gutter/i;
const EASING_NAME = /ease|easing|timing|bezier|curve/i;
const WEIGHT_NAME = /weight/i;
const FONT_NAME = /font|family|sans|serif|mono|display|typeface/i;
const SHADOW_NAME = /shadow|elev|glow/i;

/** Split on commas that are not inside parentheses or quotes. */
export function splitTopLevel(value: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ',' && depth === 0) {
      out.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(value.slice(start).trim());
  return out;
}

// Lengths are matched as lengths, so the optional spread cannot swallow the
// first word of the color ("rgba(0,").
const SHADOW = new RegExp(`^(${NUM.slice(1, -1)}(?:px|rem)?)\\s+(${NUM.slice(1, -1)}(?:px|rem)?)\\s+(${NUM.slice(1, -1)}(?:px|rem)?)(?:\\s+(${NUM.slice(1, -1)}(?:px|rem)?))?\\s+(.+)$`);

/**
 * A CSS length as a DTCG 2025.10 dimension object ("6px" -> { value: 6, unit:
 * 'px' }), or null. A unitless 0 is { value: 0, unit: 'px' }; any other
 * unitless number, and any unit but px or rem, is null: 2025.10 defines those
 * two units only.
 */
export function parseDimension(raw: string): DtcgDimension | null {
  const m = raw.trim().match(LENGTH);
  if (!m) return null;
  const value = parseFloat(m[1]);
  if (m[2]) return { value, unit: m[2] as 'px' | 'rem' };
  return value === 0 ? { value: 0, unit: 'px' } : null;
}

/**
 * One shadow ("0 1px 3px rgba(0,0,0,.4)") as a DTCG shadow object, or null.
 * Its four lengths are dimension objects (a unitless 0 is { value: 0, unit:
 * 'px' }); a missing spread is 0, the CSS default. A length in another unit,
 * or a color parseCssColor does not read, makes it null.
 */
export function parseShadow(s: string): DtcgShadow | null {
  const m = s.trim().match(SHADOW);
  if (!m) return null;
  const [offsetX, offsetY, blur] = [m[1], m[2], m[3]].map(parseDimension);
  const spread = m[4] === undefined ? { value: 0, unit: 'px' as const } : parseDimension(m[4]);
  const color = parseCssColor(m[5]);
  if (!offsetX || !offsetY || !blur || !spread || !color) return null;
  return { color, offsetX, offsetY, blur, spread };
}

/** A font stack as the family names DTCG's fontFamily holds, or null. */
function parseFontStack(value: string): string[] | null {
  const names = splitTopLevel(value).map((n) => n.replace(/^(['"])(.*)\1$/, '$2').trim());
  return names.length > 0 && names.every((n) => /^-?\w[\w -]*$/.test(n)) ? names : null;
}

/** What DTCG type and value a literal CSS value converts to, or null. */
function convertLiteral(name: string, raw: string): Converted | null {
  const value = raw.trim();
  const color = parseCssColor(value);
  if (color) return { $type: 'color', $value: color };
  const duration = value.match(DURATION);
  if (duration) return { $type: 'duration', $value: { value: parseFloat(duration[1]), unit: duration[2].toLowerCase() } };
  const bezier = value.match(BEZIER);
  if (bezier) {
    const n = bezier.slice(1, 5).map(Number);
    if (n[0] >= 0 && n[0] <= 1 && n[2] >= 0 && n[2] <= 1) return { $type: 'cubicBezier', $value: n };
    return null;
  }
  if (EASING_NAME.test(name) && NAMED_EASINGS[value.toLowerCase()]) {
    return { $type: 'cubicBezier', $value: [...NAMED_EASINGS[value.toLowerCase()]] };
  }
  if (DIMENSION.test(value)) return { $type: 'dimension', $value: parseDimension(value) };
  if (NUMBER.test(value)) {
    const n = Number(value);
    if (n === 0 && LENGTH_NAME.test(name)) return { $type: 'dimension', $value: { value: 0, unit: 'px' } };
    if (WEIGHT_NAME.test(name) && Number.isInteger(n) && n >= 1 && n <= 1000) return { $type: 'fontWeight', $value: n };
    return { $type: 'number', $value: n };
  }
  if (SHADOW_NAME.test(name)) {
    const layers = splitTopLevel(value).map(parseShadow);
    if (layers.length > 0 && layers.every((l) => l !== null)) {
      return { $type: 'shadow', $value: layers.length === 1 ? layers[0] : layers };
    }
    return null;
  }
  if (FONT_NAME.test(name) && !/[()]/.test(value)) {
    const stack = parseFontStack(value);
    if (stack) return { $type: 'fontFamily', $value: stack.length === 1 ? stack[0] : stack };
  }
  return null;
}

type Token = { $type: string; $value: unknown; alias?: string };
type Node = { token?: Token; children: Map<string, Node> };

/**
 * Convert a site's custom properties (name -> CSS value, in declaration order)
 * to a DTCG 2025.10 document.
 */
export function cssTokensToDtcg(
  tokens: Record<string, string>,
  meta: { source: string; generator: string; extracted: string },
): Record<string, unknown> {
  const names = Object.keys(tokens);
  const css: Record<string, string> = {};
  const pathOf = new Map<string, string[]>();
  const root: Node = { children: new Map() };

  // The tree is laid out in declaration order first, so groups keep the order
  // the stylesheet gives them whichever pass fills them.
  const nodeOf = (name: string): Node => {
    let node = root;
    for (const part of pathOf.get(name)!) {
      if (!node.children.has(part)) node.children.set(part, { children: new Map() });
      node = node.children.get(part)!;
    }
    return node;
  };
  for (const name of names) {
    const path = name.replace(/^--/, '').split('-').filter(Boolean);
    if (path.length === 0) css[name] = tokens[name];
    else {
      pathOf.set(name, path);
      nodeOf(name);
    }
  }

  // Pass 1: values the format can type. Two names on one path (--a--b and
  // --a-b) keep the first; the second is kept as CSS.
  const placed = new Map<string, string>(); // name -> $type
  const pending: Array<[string, string]> = []; // [alias name, target name]
  for (const name of names) {
    if (!pathOf.has(name)) continue;
    const alias = tokens[name].trim().match(/^var\(\s*(--[\w-]+)\s*\)$/);
    if (alias) {
      pending.push([name, alias[1]]);
      continue;
    }
    const converted = convertLiteral(name, tokens[name]);
    const node = nodeOf(name);
    if (converted && !node.token) {
      node.token = { $type: converted.$type, $value: converted.$value };
      placed.set(name, converted.$type);
    } else css[name] = tokens[name];
  }

  // Pass 2: aliases, each once its target is a token, taking the target's
  // type. One that never resolves (an undeclared or unconverted target, or a
  // cycle) is kept as CSS.
  for (let progress = true; progress; ) {
    progress = false;
    for (let i = 0; i < pending.length; i++) {
      const [name, target] = pending[i];
      if (!placed.has(target)) continue;
      const node = nodeOf(name);
      if (node.token) css[name] = tokens[name];
      else {
        node.token = { $type: placed.get(target)!, $value: null, alias: target };
        placed.set(name, placed.get(target)!);
      }
      pending.splice(i--, 1);
      progress = true;
    }
  }
  for (const [name] of pending) css[name] = tokens[name];

  // A node that holds a token beside child tokens is a group with a $root token.
  const holdsTokens = (node: Node): boolean => !!node.token || [...node.children.values()].some(holdsTokens);
  const isGroup = (node: Node) => [...node.children.values()].some(holdsTokens);
  const refOf = (name: string): string => `{${pathOf.get(name)!.join('.')}${isGroup(nodeOf(name)) ? '.$root' : ''}}`;
  const leaf = (t: Token) => ({ $type: t.$type, $value: t.alias ? refOf(t.alias) : t.$value });
  const emit = (node: Node): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    if (node.token) out.$root = leaf(node.token);
    for (const [key, child] of node.children) {
      if (!holdsTokens(child)) continue;
      out[key] = child.token && !isGroup(child) ? leaf(child.token) : emit(child);
    }
    return out;
  };

  return {
    $schema: DTCG_SCHEMA_URL,
    $description: `Design tokens extracted from ${meta.source} by ${meta.generator}: W3C DTCG 2025.10 format. Values the format cannot type are kept verbatim in $extensions.designesy.css.`,
    ...emit(root),
    $extensions: {
      designesy: {
        source: meta.source,
        extracted: meta.extracted,
        generator: meta.generator,
        css,
      },
    },
  };
}
