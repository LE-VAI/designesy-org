// Lazy-loaded WAAPI choreography for the /brand motion specimen.
// Fetched via import() only when the visitor presses Play or Replay.
// Mirrors the 3.60 s brand sting timing:
//   0.00-0.17 s  iris-cut from white end card into Obsidian
//   0.17-0.57 s  four mark modules snap from scale(0.94) (67 ms stagger) + Azure dot drop
//   0.73-1.10 s  ctrl + i keycaps wipe in and depress asymmetrically (67 ms down, 100 ms up)
//   1.00-1.37 s  razor circular polarity inversion from dot center (Azure -> Flame on white, zero halo)
//   1.47-2.00 s  mark FLIPs to horizontal lockup, wordmark rises from mask, designesy.org wipes in
//   2.00-2.40 s  settle and release back to server-rendered white end card
//
// Calm path (prefers-reduced-motion: reduce or html[data-motion="paused"]):
//   mark fades in (<= 200 ms), polarity swaps instantly (no grey crossfade), wordmark fades in (<= 200 ms).
// Pressing Pause mid-run finishes immediately onto the white end card.

const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';
const EASE_PRESS = 'cubic-bezier(0.2, 0.9, 0.3, 1)';
const SVGNS = 'http://www.w3.org/2000/svg';

export type StingController = {
  cancel: () => void;
};

function isCalm(): boolean {
  if (typeof window === 'undefined') return true;
  if (document.documentElement.getAttribute('data-motion') === 'paused') return true;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function ensureWordClip(layer: Element, idx: number) {
  const svg = layer.querySelector<SVGSVGElement>('.brand-sting-svg');
  const clip = layer.querySelector<SVGGElement>('.brand-sting-wordclip');
  const move = layer.querySelector<SVGGElement>('.brand-sting-wordmove');
  if (!svg || !clip || !move) return;
  const id = `brand-sting-wclip-${idx}`;
  if (svg.querySelector(`#${id}`)) return;
  const bb = move.getBBox();
  const padX = bb.width * 0.02;
  const padY = bb.height * 0.08;
  const cp = document.createElementNS(SVGNS, 'clipPath');
  cp.id = id;
  cp.setAttribute('clipPathUnits', 'userSpaceOnUse');
  const r = document.createElementNS(SVGNS, 'rect');
  r.setAttribute('x', String(bb.x - padX));
  r.setAttribute('y', String(bb.y - padY));
  r.setAttribute('width', String(bb.width + 2 * padX));
  r.setAttribute('height', String(bb.height + 2 * padY));
  cp.appendChild(r);
  svg.prepend(cp);
  clip.setAttribute('clip-path', `url(#${id})`);
}

function measureHeroFlip(stage: HTMLElement, dark: HTMLElement) {
  const wrap = dark.querySelector<SVGGElement>('.brand-sting-markwrap');
  const dot = dark.querySelector<SVGCircleElement>('.brand-sting-dot');
  if (!wrap || !dot) return { heroTransform: 'none', ox: '50', oy: '50' };

  wrap.style.transform = 'none';
  const sr = stage.getBoundingClientRect();
  const mr = wrap.getBoundingClientRect();
  const ctm = (wrap.parentNode as SVGGraphicsElement | null)?.getScreenCTM();
  if (!ctm || !mr.height || !sr.width || !sr.height) {
    wrap.style.transform = '';
    return { heroTransform: 'none', ox: '50', oy: '50' };
  }

  const k = (sr.height * 0.44) / mr.height;
  const dx = (sr.left + sr.width / 2 - (mr.left + mr.width / 2)) / ctm.a;
  const dy = (sr.top + sr.height / 2 - (mr.top + mr.height / 2)) / ctm.d;
  const heroTransform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${k.toFixed(5)})`;

  wrap.style.transform = heroTransform;
  const dr = dot.getBoundingClientRect();
  wrap.style.transform = '';

  const ox = (((dr.left + dr.width / 2 - sr.left) / sr.width) * 100).toFixed(2);
  const oy = (((dr.top + dr.height / 2 - sr.top) / sr.height) * 100).toFixed(2);
  return { heroTransform, ox, oy };
}

export function playBrandSting(stage: HTMLElement, onDone: () => void): StingController {
  const dark = stage.querySelector<HTMLElement>('.brand-sting-layer--dark');
  const light = stage.querySelector<HTMLElement>('.brand-sting-layer--light');
  const keys = stage.querySelector<HTMLElement>('.brand-sting-keys');
  const slug = stage.querySelector<HTMLElement>('.brand-sting-slug');
  if (!dark || !light) {
    onDone();
    return { cancel: () => {} };
  }

  const layers = [dark, light];
  layers.forEach((l, i) => ensureWordClip(l, i));
  const { heroTransform, ox, oy } = measureHeroFlip(stage, dark);

  const anims: Animation[] = [];
  let finished = false;
  let timer: number | null = null;
  let observer: MutationObserver | null = null;

  const cleanup = () => {
    if (finished) return;
    finished = true;
    if (timer !== null) window.clearTimeout(timer);
    observer?.disconnect();
    anims.forEach((a) => {
      try {
        a.cancel();
      } catch {
        // Ignore already-cancelled animations
      }
    });
    stage.removeAttribute('data-playing');
    onDone();
  };

  const add = (el: Element | null, kf: Keyframe[], opts: KeyframeAnimationOptions) => {
    if (!el || typeof el.animate !== 'function') return;
    anims.push(el.animate(kf, { fill: 'both', ...opts }));
  };

  stage.setAttribute('data-playing', 'true');

  // Watch html[data-motion] so pressing Pause mid-run jumps straight to the end card.
  observer = new MutationObserver(() => {
    if (document.documentElement.getAttribute('data-motion') === 'paused') {
      cleanup();
    }
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });

  if (isCalm()) {
    // Reduced-motion / Pause play-on-request path:
    // mark fades in (<= 200 ms), instant polarity swap (zero grey crossfade), wordmark fades in (<= 200 ms).
    add(
      light,
      [
        { clipPath: 'circle(0% at 50% 50%)', offset: 0 },
        { clipPath: 'circle(0% at 50% 50%)', offset: 0.48 },
        { clipPath: 'circle(150% at 50% 50%)', offset: 0.481 },
        { clipPath: 'circle(150% at 50% 50%)', offset: 1 },
      ],
      { duration: 960, easing: 'linear' }
    );
    layers.forEach((l) => {
      add(
        l.querySelector('.brand-sting-markwrap'),
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 180, easing: EASE_OUT }
      );
      add(
        l.querySelector('.brand-sting-wordmove'),
        [{ opacity: 0 }, { opacity: 0 }],
        { duration: 540 }
      );
      add(
        l.querySelector('.brand-sting-wordmove'),
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 180, delay: 540, easing: EASE_OUT }
      );
    });
    add(slug, [{ opacity: 0 }, { opacity: 0 }], { duration: 600 });
    add(slug, [{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: 600, easing: EASE_OUT });
    timer = window.setTimeout(cleanup, 1050);
    return { cancel: cleanup };
  }

  // Full 3.60 s sting choreography (starts immediately on iris-cut from white end card)
  const T_MOD = 170;
  const T_DOT = 370;
  const T_KEYS_IN = 730;
  const T_PRESS = 930;
  const T_INVERT = 1000;
  const T_KEYS_OUT = 1370;
  const T_FLIP = 1470;
  const T_WORD = 1670;
  const T_SLUG = 1800;
  const TOTAL = 2500;

  // 1. Iris-cut reset: white contracts to 0% into Obsidian, holds dark, then razor-inverts back to white
  add(
    light,
    [
      { clipPath: `circle(150% at ${ox}% ${oy}%)`, offset: 0, easing: EASE_IN_OUT },
      { clipPath: `circle(0% at ${ox}% ${oy}%)`, offset: T_MOD / TOTAL },
      { clipPath: `circle(0% at ${ox}% ${oy}%)`, offset: T_INVERT / TOTAL, easing: EASE_IN_OUT },
      { clipPath: `circle(150% at ${ox}% ${oy}%)`, offset: (T_INVERT + 370) / TOTAL },
      { clipPath: `circle(150% at ${ox}% ${oy}%)`, offset: 1 },
    ],
    { duration: TOTAL }
  );

  layers.forEach((l) => {
    const wrap = l.querySelector('.brand-sting-markwrap');
    add(
      wrap,
      [
        { transform: 'none', offset: 0 },
        { transform: 'none', offset: (T_MOD - 10) / TOTAL },
        { transform: heroTransform, offset: T_MOD / TOTAL },
        { transform: heroTransform, offset: T_FLIP / TOTAL, easing: EASE_IN_OUT },
        { transform: 'none', offset: (T_FLIP + 300) / TOTAL },
        { transform: 'none', offset: 1 },
      ],
      { duration: TOTAL }
    );

    // 4 modules snap sequentially from scale(0.94) (67 ms stagger, 167 ms each)
    l.querySelectorAll('.brand-sting-mod').forEach((m, i) => {
      const start = T_MOD + i * 67;
      add(
        m,
        [
          { opacity: 1, transform: 'none', offset: 0 },
          { opacity: 1, transform: 'none', offset: (T_MOD - 10) / TOTAL },
          { opacity: 0, transform: 'scale(0.94)', offset: T_MOD / TOTAL },
          { opacity: 0, transform: 'scale(0.94)', offset: start / TOTAL, easing: EASE_OUT },
          { opacity: 1, transform: 'none', offset: (start + 167) / TOTAL },
          { opacity: 1, transform: 'none', offset: 1 },
        ],
        { duration: TOTAL }
      );
    });

    // Dot drops cleanly and compresses in lockstep with ctrl+i press
    const dot = l.querySelector('.brand-sting-dot');
    add(
      dot,
      [
        { opacity: 1, transform: 'none', offset: 0 },
        { opacity: 1, transform: 'none', offset: (T_MOD - 10) / TOTAL },
        { opacity: 0, transform: 'translateY(-42%)', offset: T_MOD / TOTAL },
        { opacity: 0, transform: 'translateY(-42%)', offset: T_DOT / TOTAL, easing: EASE_OUT },
        { opacity: 1, transform: 'none', offset: (T_DOT + 200) / TOTAL },
        { opacity: 1, transform: 'none', offset: T_PRESS / TOTAL, easing: EASE_PRESS },
        { opacity: 1, transform: 'scale(0.92)', offset: (T_PRESS + 67) / TOTAL, easing: EASE_OUT },
        { opacity: 1, transform: 'none', offset: (T_PRESS + 167) / TOTAL },
        { opacity: 1, transform: 'none', offset: 1 },
      ],
      { duration: TOTAL }
    );

    // Wordmark hides while centered, then rises cleanly from clip mask
    const wm = l.querySelector('.brand-sting-wordmove');
    add(
      wm,
      [
        { transform: 'none', offset: 0 },
        { transform: 'none', offset: (T_MOD - 10) / TOTAL },
        { transform: 'translateY(-115%)', offset: T_MOD / TOTAL },
        { transform: 'translateY(-115%)', offset: T_WORD / TOTAL, easing: EASE_OUT },
        { transform: 'none', offset: (T_WORD + 267) / TOTAL },
        { transform: 'none', offset: 1 },
      ],
      { duration: TOTAL }
    );
  });

  // ctrl + i keycaps wipe in, depress asymmetrically (67 ms down, 100 ms up), then wipe out
  if (keys) {
    add(
      keys,
      [
        { clipPath: 'inset(0% 100% 0% 0%)', offset: 0 },
        { clipPath: 'inset(0% 100% 0% 0%)', offset: T_KEYS_IN / TOTAL, easing: EASE_OUT },
        { clipPath: 'inset(0% 0% 0% 0%)', offset: (T_KEYS_IN + 133) / TOTAL },
        { clipPath: 'inset(0% 0% 0% 0%)', offset: T_KEYS_OUT / TOTAL, easing: EASE_OUT },
        { clipPath: 'inset(0% 0% 0% 100%)', offset: (T_KEYS_OUT + 100) / TOTAL },
        { clipPath: 'inset(0% 0% 0% 100%)', offset: 1 },
      ],
      { duration: TOTAL }
    );
    keys.querySelectorAll('kbd').forEach((k) => {
      add(
        k,
        [
          { transform: 'none', offset: 0 },
          { transform: 'none', offset: T_PRESS / TOTAL, easing: EASE_PRESS },
          { transform: 'scale(0.94)', offset: (T_PRESS + 67) / TOTAL, easing: EASE_OUT },
          { transform: 'none', offset: (T_PRESS + 167) / TOTAL },
          { transform: 'none', offset: 1 },
        ],
        { duration: TOTAL }
      );
    });
  }

  // Slug wipes out on reset, then wipes back in as lockup settles
  if (slug) {
    add(
      slug,
      [
        { clipPath: 'inset(0% 0% 0% 0%)', offset: 0, easing: EASE_OUT },
        { clipPath: 'inset(0% 0% 0% 100%)', offset: 133 / TOTAL },
        { clipPath: 'inset(0% 100% 0% 0%)', offset: T_MOD / TOTAL },
        { clipPath: 'inset(0% 100% 0% 0%)', offset: T_SLUG / TOTAL, easing: EASE_OUT },
        { clipPath: 'inset(0% 0% 0% 0%)', offset: (T_SLUG + 200) / TOTAL },
        { clipPath: 'inset(0% 0% 0% 0%)', offset: 1 },
      ],
      { duration: TOTAL }
    );
  }

  timer = window.setTimeout(cleanup, TOTAL + 40);
  return { cancel: cleanup };
}
