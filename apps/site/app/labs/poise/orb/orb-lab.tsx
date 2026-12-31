'use client';

/**
 * OrbLab — a third-party experiment (Martin Štrba's orb editor, credited on
 * the page), painted in Designesy blue. Shows a few parameters and an embed
 * to copy; the loop stops for reduced motion and for the site's Pause.
 */

import { useEffect, useRef, useState, useCallback, type PointerEvent as ReactPointerEvent } from 'react';
import { ORB_PARAMS, ORB_PARAM_COUNT, ORB_PRESET_COLORS, type OrbParamKey } from './orb-params';

// ── Orb factory (Martin Štrba's exact shader + JS, ported to Designesy blue) ──
//
// The math is identical to orb-pg.vercel.app — OkLab palette ramp, two-pass
// domain-warp fBm noise, integer-hash grain, premultiplied-alpha composite.
// Only the default state is changed: colors come from the Designesy v0.4.0
// contract (--signal, --signal-light, --signal-access), motion values are
// calmer (no iridescence, no glow, balanced for a brand surface), and the
// light direction points up-and-left so the rim catches the page corner.

declare global {
  interface Window { __designesyOrb?: ReturnType<typeof createOrb> | null }
}

// ── Designesy-blue preset (tokens → orb state) ───────────────────────────
//
// Tokens mapped from design-system-contract.ts (identity v1, dark theme):
//   --signal         #0A94FF  (Azure, brand action)
//   --signal-light   #36A7FF  (hover)
//   --field-dot-3    #7CC4FF  (the lightest step of the Azure field)
//   --ink            #f5f5f7  (primary foreground)
//
// Five parameters surfaced, mapped to orb shader uniforms:
//   colorShift  → uShift (palette position)
//   flow        → uFlow  (domain warp magnitude)
//   turbulence  → uTurb  (nested warp)
//   light       → uLight.x / uLight.y (rim catch direction)
//   grain       → uGrain (display-space noise)
// All other parameters (iridescence, chroma, aberration, etc) are held at
// calm defaults — the lab is "dial the orb", not "ship a DAW".

type OrbState = {
  colors: string[];
  colorShift: number;
  flow: number;
  turbulence: number;
  light: number; // 0..1, mapped to lightX [-1..1]
  grain: number;
};

function presetValue(key: OrbParamKey): number {
  const entry = ORB_PARAMS.find((p) => p.key === key);
  return entry ? entry.preset : 0;
}

const DESIGNESY_PRESET: OrbState = {
  colors: [...ORB_PRESET_COLORS],
  colorShift: presetValue('colorShift'),
  flow: presetValue('flow'),
  turbulence: presetValue('turbulence'),
  light: presetValue('light'), // lightX = -0.73 (upper-left)
  grain: presetValue('grain'),
};

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

type OrbInstance = {
  update: (state: OrbState) => void;
  destroy: () => void;
  supported: boolean;
};

function createOrb(container: HTMLDivElement, state: OrbState): OrbInstance {
const TAU = Math.PI * 2;

function hexToRGB(hex: string): [number, number, number] {
  const h = String(hex || '').replace('#', '');
  const v = parseInt(h.length === 3 ? h[0] + h[0] + h[1] + h[1] + h[2] + h[2] : h, 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

function srgbToOklab(hex: string): [number, number, number] {
  const c = hexToRGB(hex).map((u) =>
    u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4),
  );
  const l = 0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2];
  const m = 0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2];
  const s = 0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2];
  const l_ = Math.cbrt(l), m_ = Math.cbrt(m), s_ = Math.cbrt(s);
  return [
    0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
    1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
    0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
  ];
}

const VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform vec2  uRes;
uniform float uPhase;
uniform vec3  uLab[4];
uniform float uCount;
uniform float uScaleN;
uniform float uFlow;
uniform float uTurb;
uniform float uWobble;
uniform float uIrid;
uniform float uShift;
uniform float uBalance;
uniform float uChroma;
uniform float uContrast;
uniform float uSoft;
uniform float uGlow;
uniform float uShading;
uniform float uSpec;
uniform float uRim;
uniform float uRefract;
uniform float uInner;
uniform float uAberr;
uniform float uGrain;
uniform vec3  uLight;
out vec4 fragColor;
const float TAU = 6.28318530718;
const float RAD = 0.86;
const float RMAX = 1.0 / RAD;
uint hashU(uint x) {
  x ^= x >> 16; x *= 0x85EBCA6Bu;
  x ^= x >> 13; x *= 0xC2B2AE35u;
  x ^= x >> 16;
  return x;
}
uint hashU2(uvec2 p) { return hashU(p.x * 0x9E3779B9u ^ hashU(p.y)); }
uint hashU3(uvec3 p) { return hashU(p.x * 0x9E3779B9u ^ hashU(p.y) ^ hashU(p.z) * 0x27D4EB2Fu); }
float rand2(ivec2 p) { return float(hashU2(uvec2(p + 4096)) >> 8) / 16777216.0; }
float rand3(ivec3 p) { return float(hashU3(uvec3(p + 4096)) >> 8) / 16777216.0; }
float vnoise(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(rand2(i), rand2(i + ivec2(1, 0)), u.x),
             mix(rand2(i + ivec2(0, 1)), rand2(i + ivec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int k = 0; k < 3; k++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; }
  return s / 0.875;
}
vec2 flowField(vec2 p) {
  float ang = TAU * vnoise(p + 11.3) + uPhase;
  float mag = 0.35 + 0.65 * vnoise(p + 27.9);
  return vec2(cos(ang), sin(ang)) * mag;
}
vec3 iridesce(vec3 lab, float f) {
  float a = uIrid * f * -2.2;
  float c = cos(a), s = sin(a);
  return vec3(lab.x, c * lab.y - s * lab.z, s * lab.y + c * lab.z);
}
vec3 labRamp(float x) {
  float xx = clamp(x, 0.0, 1.0) * (uCount - 1.0);
  vec3 c = mix(uLab[0], uLab[1], clamp(xx, 0.0, 1.0));
  c = mix(c, uLab[2], clamp(xx - 1.0, 0.0, 1.0));
  c = mix(c, uLab[3], clamp(xx - 2.0, 0.0, 1.0));
  return c;
}
vec3 paletteLab(float t) {
  float x = pow(clamp(0.5 + 0.5 * cos(TAU * t), 0.0, 1.0), uBalance);
  vec3 lab = labRamp(x);
  float ang = TAU * (t * 2.0 + 0.123);
  float amp = 0.17 * uChroma * length(lab.yz);
  lab.yz += amp * vec2(sin(ang), cos(ang * 1.37 + 1.1));
  float ch = length(lab.yz);
  if (ch > 0.33) lab.yz *= 0.33 / ch;
  lab.x = clamp(0.5 + (lab.x - 0.5) * uContrast, 0.0, 1.0);
  return lab;
}
vec3 oklabToLinear(vec3 c) {
  float l_ = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m_ = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s_ = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  vec3 lms = vec3(l_ * l_ * l_, m_ * m_ * m_, s_ * s_ * s_);
  return mat3( 4.0767416621, -1.2684380046, -0.0041960863,
              -3.3077115913,  2.6097574011, -0.7034186147,
               0.2309699292, -0.3413193965,  1.7076147010) * lms;
}
vec3 linearToSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(0.0031308, c));
}
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  uv /= RAD;
  if (uWobble > 0.0) {
    float r0 = length(uv);
    float th = atan(uv.y, uv.x + 1e-6);
    float wob = 0.60 * sin(3.0 * th + uPhase)
              + 0.40 * sin(5.0 * th - 2.0 * uPhase)
              + 0.25 * sin(7.0 * th + 3.0 * uPhase);
    uv *= 1.0 - uWobble * 0.055 * wob * smoothstep(0.0, 0.5, r0);
  }
  float r = length(uv);
  vec2 pd = uv / max(r, 1.0);
  float z = sqrt(max(1.0 - dot(pd, pd), 0.0));
  vec3 n = vec3(pd, z);
  vec2 p0 = (pd - n.xy * uRefract) * uScaleN;
  vec2 p1 = p0 + uFlow * flowField(p0);
  vec2 p2 = p1 + uTurb * flowField(p1 * 1.7 + 5.2);
  float noise = mix(0.5, fbm(p2 + 3.7), 1.35);
  float t = noise + uShift;
  float fres3 = pow(1.0 - n.z, 3.0);
  vec3 lab = iridesce(paletteLab(t), fres3);
  vec3 base;
  if (uAberr > 0.001) {
    float d = uAberr * 0.05 * r * r;
    base = vec3(oklabToLinear(iridesce(paletteLab(t - d), fres3)).r,
                oklabToLinear(lab).g,
                oklabToLinear(iridesce(paletteLab(t + d), fres3)).b);
  } else {
    base = oklabToLinear(lab);
  }
  base = max(base, 0.0);
  vec3 L = normalize(uLight);
  float diffD = clamp(dot(n, L), 0.0, 1.0);
  vec3 col = mix(base, vec3(diffD), uShading);
  vec2 op = pd + L.xy * 0.45;
  col += uInner * exp(-dot(op, op) * 2.2) * base;
  float fres = pow(1.0 - n.z, 8.0) * uRim;
  vec3 half_ = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, half_), 0.0), 24.3) * uSpec;
  col += fres + spec;
  vec3 lit = linearToSrgb(col);
  vec3 flat_ = linearToSrgb(base);
  float w = max(uSoft, 1.5 * fwidth(r));
  float body = 1.0 - smoothstep(1.0 - w, 1.0, r);
  float glowF = uGlow * exp(-max(r - 1.0, 0.0) * 20.0);
  glowF *= 1.0 - smoothstep(0.45, 1.0, (r - 1.0) / (RMAX - 1.0));
  float a = clamp(body + glowF * (1.0 - body), 0.0, 1.0);
  vec3 outCol = mix(flat_, lit, body);
  int frame = int(uPhase / TAU * 24.0);
  float gn = rand3(ivec3(ivec2(gl_FragCoord.xy), frame)) - 0.5;
  outCol += gn * (uGrain * 0.1 + 1.0 / 255.0);
  outCol = clamp(outCol, 0.0, 1.0);
  fragColor = vec4(outCol * a, a);
}`;

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;height:100%;display:block;';
  container.appendChild(canvas);

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  }) as WebGL2RenderingContext | null;

  if (!gl) {
    canvas.remove();
    return {
      update() {},
      destroy() {},
      supported: false,
    };
  }

  const vals: Record<string, number | number[] | Float32Array> = {};
  let prog: WebGLProgram | null = null;
  let loc: Record<string, WebGLUniformLocation | null> = {};

  function compile(type: number, src: string): WebGLShader {
    const sh = gl!.createShader(type)!;
    gl!.shaderSource(sh, src);
    gl!.compileShader(sh);
    if (!gl!.getShaderParameter(sh, gl!.COMPILE_STATUS)) {
      const log = gl!.getShaderInfoLog(sh);
      gl!.deleteShader(sh);
      throw new Error('Orb shader compile failed: ' + log);
    }
    return sh;
  }

  function buildProgram() {
    const vs = compile(gl!.VERTEX_SHADER, VERT);
    const fs = compile(gl!.FRAGMENT_SHADER, FRAG);
    const p = gl!.createProgram()!;
    gl!.attachShader(p, vs);
    gl!.attachShader(p, fs);
    gl!.linkProgram(p);
    gl!.deleteShader(vs);
    gl!.deleteShader(fs);
    if (!gl!.getProgramParameter(p, gl!.LINK_STATUS)) {
      throw new Error('Orb program link failed: ' + gl!.getProgramInfoLog(p));
    }
    prog = p;
    loc = {};
    const n = gl!.getProgramParameter(p, gl!.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl!.getActiveUniform(p, i)!.name.replace(/\[0\]$/, '');
      loc[name] = gl!.getUniformLocation(p, name);
    }
    gl!.useProgram(p);
    gl!.disable(gl!.DEPTH_TEST);
    gl!.disable(gl!.BLEND);
    pushUniforms();
  }

  function pushUniforms() {
    if (!prog) return;
    gl!.useProgram(prog);
    for (const k in vals) {
      const l = loc[k];
      if (!l) continue;
      const v = vals[k];
      if (typeof v === 'number') gl!.uniform1f(l, v);
      else if ((v as number[]).length === 2) gl!.uniform2f(l, (v as number[])[0], (v as number[])[1]);
      else if ((v as number[]).length === 3) gl!.uniform3f(l, (v as number[])[0], (v as number[])[1], (v as number[])[2]);
      else gl!.uniform3fv(l, v as Float32Array);
    }
  }

  function update(next: OrbState) {
    const cols = next.colors.slice(0, 4);
    while (cols.length < 4) cols.push(cols[cols.length - 1]);
    const lab = new Float32Array(12);
    for (let i = 0; i < 4; i++) {
      const v = srgbToOklab(cols[i]);
      lab[i * 3] = v[0];
      lab[i * 3 + 1] = v[1];
      lab[i * 3 + 2] = v[2];
    }
    vals.uLab = lab;
    vals.uCount = Math.max(2, Math.min(next.colors.length, 4));
    vals.uScaleN = 1.45 / 3; // fixed blob scale for the lab
    vals.uFlow = next.flow;
    vals.uTurb = next.turbulence;
    vals.uWobble = 0; // calm by default
    vals.uIrid = 0; // brand-clean, no shimmer
    vals.uShift = next.colorShift;
    vals.uBalance = Math.pow(5, (0.5 - 0.5) * 2); // fixed balance 0.5
    vals.uChroma = 0.7; // restrained
    vals.uContrast = 1.0;
    vals.uSoft = 0.005;
    vals.uGlow = 0; // held at zero: no halo outside the body
    vals.uShading = 0.05;
    vals.uSpec = 0.2;
    vals.uRim = 1.3;
    vals.uRefract = 0.25;
    vals.uInner = 0.38;
    vals.uAberr = 0.8;
    vals.uGrain = next.grain;
    // lightX maps from 0..1 → -1..0.5 (always upper-left direction)
    vals.uLight = [next.light * 1.5 - 1, -0.6, 0.65];
    pushUniforms();
    if (!running) render();
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round((container.clientWidth || 1) * dpr));
    const h = Math.max(1, Math.round((container.clientHeight || 1) * dpr));
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    gl!.viewport(0, 0, w, h);
    vals.uRes = [w, h];
    pushUniforms();
  }

  function render() {
    if (!prog) return;
    gl!.useProgram(prog);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  let phase = 0;
  let last = 0;
  let pending = 0;
  let raf = 0;
  let running = false;
  let onScreen = true;
  let reduced = false;
  let paused = false;

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(now - last, 100) : 16.7;
    last = now;
    pending += dt;
    if (pending < 1000 / 60 - dt * 0.5) return;
    phase = (phase + pending / 1000 / 8) % 1; // 8s loop for the lab (calmer than Strba's 7)
    pending = 0;
    vals.uPhase = phase * TAU;
    gl!.useProgram(prog);
    gl!.uniform1f(loc.uPhase!, vals.uPhase as number);
    render();
  }

  function start() {
    if (running || reduced || paused || !onScreen || !prog) return;
    running = true;
    last = 0;
    pending = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  vals.uPhase = 0;
  buildProgram();
  resize();
  update(state);

  const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function applyMotionPref() {
    reduced = !!(mq && mq.matches);
    if (reduced) {
      stop();
      phase = 0;
      vals.uPhase = 0;
      pushUniforms();
      render();
    } else {
      start();
    }
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', applyMotionPref);

  const ro = new ResizeObserver(() => {
    resize();
    if (!running) render();
  });
  ro.observe(container);

  const io = new IntersectionObserver(
    (entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      if (onScreen) start();
      else stop();
    },
    { rootMargin: '120px' },
  );
  io.observe(container);

  // The site's Pause (html[data-motion="paused"]): the loop stops on the frame
  // it has drawn and resumes from the same phase. Browser globals only,
  // because the embed snippet is this function's own text.
  const root = document.documentElement;
  function applyPause() {
    paused = root.getAttribute('data-motion') === 'paused';
    if (paused) stop();
    else start();
  }
  const mo = new MutationObserver(applyPause);
  mo.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  paused = root.getAttribute('data-motion') === 'paused';

  applyMotionPref();

  return {
    update,
    destroy() {
      stop();
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      if (mq && mq.removeEventListener) mq.removeEventListener('change', applyMotionPref);
      if (prog) gl!.deleteProgram(prog);
      const ext = gl!.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
      canvas.remove();
    },
    supported: true,
  };
}

// ── Public embed snippet generator ────────────────────────────────────────
//
// Re-stringifies createOrb into a self-contained <script> tag: the snippet is
// the factory's own text and needs nothing else.
// Comment header includes attribution to Martin Štrba + Designesy.

function buildEmbed(state: OrbState): string {
  const conf = JSON.stringify(state)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  const src = 'var createOrb = ' + createOrb.toString() + ';';
  return (
    '<!-- Orb Editor by Martin Štrba (postgeneric.com) · painted in Designesy blue -->' +
    '\n<div class="orb" style="width:480px; max-width:80vmin; aspect-ratio:1;"></div>' +
    '\n<script>\n(function () {\n' +
    src +
    '\nvar orbConfig = ' +
    conf +
    ';\ndocument.querySelectorAll(".orb").forEach(function (el) { createOrb(el, orbConfig); });\n})();\n<\/script>'
  );
}

// ── React wrapper ────────────────────────────────────────────────────────

export function OrbLab() {
  const containerRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<OrbInstance | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startLight: number;
    startShift: number;
  } | null>(null);
  const [state, setState] = useState<OrbState>(DESIGNESY_PRESET);
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (!containerRef.current) return;
    const orb = createOrb(containerRef.current, state);
    orbRef.current = orb;
    setSupported(orb.supported);
    window.__designesyOrb = orb;
    return () => {
      orb.destroy();
      orbRef.current = null;
      window.__designesyOrb = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push uniform updates on state change without remounting the orb
  useEffect(() => {
    orbRef.current?.update(state);
  }, [state]);

  const updateParam = useCallback(<K extends OrbParamKey>(key: K, value: OrbState[K]) => {
    setState((s) => ({ ...s, [key]: value }));
  }, []);

  const reset = useCallback(() => {
    setState(DESIGNESY_PRESET);
  }, []);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startLight: state.light,
        startShift: state.colorShift,
      };
      setDragging(true);
    },
    [state.colorShift, state.light],
  );

  const onPointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - drag.startX) / Math.max(1, rect.width);
    const dy = (e.clientY - drag.startY) / Math.max(1, rect.height);
    const nextLight = clampUnit(drag.startLight + dx);
    const nextShift = clampUnit(drag.startShift - dy);
    setState((s) =>
      s.light === nextLight && s.colorShift === nextShift
        ? s
        : { ...s, light: nextLight, colorShift: nextShift },
    );
  }, []);

  const endDrag = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setDragging(false);
  }, []);

  const copy = useCallback(async () => {
    const text = buildEmbed(state);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback: select a hidden textarea
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }, [state]);

  return (
    <div className="wb-grid-2 orb-stage">
      <div className="wb-cell">
        <div
          className="orb-canvas-wrap"
          data-dragging={dragging ? 'true' : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
        >
          <div ref={containerRef} className="orb-canvas" />
          {!supported && (
            <p className="wb-note orb-fallback">
              WebGL2 is unavailable in this browser. Adjust the parameters and
              copy the embed snippet for browsers with WebGL2 support.
            </p>
          )}
        </div>
      </div>

      <div className="wb-cell wb-wall orb-panel">
        <p className="wb-prose">
          Drag across the orb to steer light horizontally and color shift
          vertically, or open the parameter controls below. The loop stops
          automatically under reduced motion and the site Pause toggle.
        </p>

        <div className="wb-actions">
          <button
            type="button"
            className="wb-btn wb-btn--primary orb-button-primary"
            onClick={copy}
            aria-live="polite"
          >
            {copied ? 'Copied embed' : 'Copy embed'}
          </button>
          <button
            type="button"
            className="wb-btn wb-btn--secondary orb-button-ghost"
            onClick={reset}
          >
            Reset to Designesy preset
          </button>
        </div>

        <p className="wb-note orb-readout">{`Active state: color shift ${state.colorShift.toFixed(2)} · flow ${state.flow.toFixed(2)} · turbulence ${state.turbulence.toFixed(2)} · light ${state.light.toFixed(2)} · grain ${state.grain.toFixed(2)}`}</p>

        <details className="wb-details orb-details">
          <summary className="wb-summary">{`Adjust the ${ORB_PARAM_COUNT} parameters`}</summary>
          <div className="wb-details-body orb-controls">
            {ORB_PARAMS.map((p) => (
              <div key={p.key} className="orb-param">
                <div className="orb-param-head">
                  <label htmlFor={`orb-param-${p.key}`} className="orb-param-name">
                    {p.label}
                  </label>
                  <output
                    htmlFor={`orb-param-${p.key}`}
                    className="wb-mono orb-param-value"
                  >
                    {state[p.key].toFixed(2)}
                  </output>
                </div>
                <input
                  id={`orb-param-${p.key}`}
                  className="orb-range"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={state[p.key]}
                  onChange={(e) => updateParam(p.key, parseFloat(e.target.value))}
                  aria-valuetext={`${state[p.key].toFixed(2)}, ${p.hint}`}
                />
                <p className="wb-note orb-param-hint">{p.hint}</p>
              </div>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}