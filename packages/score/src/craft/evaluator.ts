import type {
  AlignmentGatesInput,
  AlignmentGatesResult,
  CraftCategoryId,
  CraftCategorySummary,
  CraftCheckId,
  CraftEvaluationResult,
  CraftVerdict,
  DomMetricsInput,
  DualAxisCompositeResult,
  EvaluateCraftOptions,
} from './types.js';

export const CRAFT_CATEGORY_WEIGHTS: Record<CraftCategoryId, { checks: CraftCheckId[]; weight: number }> = {
  box_entropy: { checks: ['t01', 't02', 't03'], weight: 25.0 },
  grid_rhythm: { checks: ['t04', 't05', 't06'], weight: 30.0 },
  color_purity: { checks: ['t07', 't08', 't09'], weight: 20.0 },
  type_cadence: { checks: ['t10', 't11', 't12'], weight: 25.0 },
};

export const CRAFT_BAND_RANGES: Record<CraftVerdict, [number, number]> = {
  PASS: [85.0, 100.0],
  WARN: [50.0, 84.9],
  FAIL: [0.0, 49.9],
};

function clamp(val: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, val));
}

function round1(val: number): number {
  return Math.floor(val * 10.0 + 0.5) / 10.0;
}

function round2(val: number): number {
  return Math.floor(val * 100.0 + 0.5) / 100.0;
}

function median(values: number[]): number {
  if (values.length === 0) return 0.0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2.0;
}

function srgbToLinear(c: number): number {
  const v = clamp(c / 255.0, 0.0, 1.0);
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function rgbToOklch(r: number, g: number, b: number): [number, number, number] {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
  const b2 = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;
  const C = Math.hypot(a, b2);
  const H = ((Math.atan2(b2, a) * 180.0) / Math.PI + 360.0) % 360.0;
  return [L, C, H];
}

function extractGradientStopsRgb(bgImage: string): Array<[number, number, number, number]> {
  const stops: Array<[number, number, number, number]> = [];
  const rgbRe = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)/gi;
  for (const m of bgImage.matchAll(rgbRe)) {
    const r = parseFloat(m[1]);
    const g = parseFloat(m[2]);
    const b = parseFloat(m[3]);
    const a = m[4] !== undefined ? parseFloat(m[4]) : 1.0;
    stops.push([r, g, b, a]);
  }
  const hexRe = /#([0-9a-fA-F]{6})\b/g;
  for (const m of bgImage.matchAll(hexRe)) {
    const hx = m[1];
    stops.push([
      parseInt(hx.slice(0, 2), 16),
      parseInt(hx.slice(2, 4), 16),
      parseInt(hx.slice(4, 6), 16),
      1.0,
    ]);
  }
  return stops;
}

function extractGradientLayers(bg: string): string[] {
  const layers: string[] = [];
  const lower = bg.toLowerCase();
  const prefixes = ['linear-gradient(', 'radial-gradient(', 'conic-gradient('];
  let idx = 0;
  while (idx < lower.length) {
    let nextPos = -1;
    let prefixLen = 0;
    for (const prefix of prefixes) {
      const pos = lower.indexOf(prefix, idx);
      if (pos !== -1 && (nextPos === -1 || pos < nextPos)) {
        nextPos = pos;
        prefixLen = prefix.length;
      }
    }
    if (nextPos === -1) break;
    let depth = 1;
    let cur = nextPos + prefixLen;
    while (cur < bg.length && depth > 0) {
      const ch = bg[cur];
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      cur++;
    }
    if (depth === 0) {
      layers.push(bg.slice(nextPos, cur));
      idx = cur;
    } else {
      break;
    }
  }
  return layers.length > 0 ? layers : [bg];
}

function analyzeGradientsT07(m: DomMetricsInput): {
  count: number;
  maxMud: number;
  maxChromaticStops: number;
  maxBandPx: number;
  indigoSlop: boolean;
} {
  const gradEntries = [
    ...(m.colorAndEffects.gradients ?? []),
    ...(m.pseudoElements.pseudoGradients ?? []),
  ];
  const maskCutoutRe = /^linear-gradient\(\s*rgb\(0,\s*0,\s*0\)\s*0(?:px|%)?\s*0(?:px|%)?\s*\)$/;
  const nonMask = gradEntries.filter((g) => {
    const bg = String(g.backgroundImage ?? '');
    if (!bg.toLowerCase().includes('gradient(')) return false;
    if (maskCutoutRe.test(bg.trim())) return false;
    return true;
  });

  if (nonMask.length === 0) {
    return { count: 0, maxMud: 0.0, maxChromaticStops: 0, maxBandPx: 0.0, indigoSlop: false };
  }

  let maxMud = 0.0;
  let maxChromaticStops = 0;
  let maxBandPx = 0.0;
  let indigoSlop = false;

  for (const g of nonMask) {
    const bg = String(g.backgroundImage ?? '');
    const layers = extractGradientLayers(bg);
    const rw = Number(g.rect?.w ?? 0);
    const rh = Number(g.rect?.h ?? 0);

    for (const layer of layers) {
      const lowLayer = layer.toLowerCase();
      const inOk = lowLayer.includes('in oklch') || lowLayer.includes('in oklab');
      let spanPx: number;
      if (/\b(?:90deg|270deg|to\s+right|to\s+left)\b/i.test(layer)) {
        spanPx = rw;
      } else if (/\b(?:180deg|0deg|to\s+bottom|to\s+top)\b/i.test(layer) || lowLayer.startsWith('linear-gradient(')) {
        spanPx = rh;
      } else {
        spanPx = Math.max(rw, rh);
      }

      const stops = extractGradientStopsRgb(layer);
      if (stops.length < 2) continue;

      let chromaticCount = 0;
      for (const [r, gg, b, a] of stops) {
        const [, C, H] = rgbToOklch(r, gg, b);
        if (C >= 0.02 && a >= 0.05) {
          chromaticCount++;
          if (H >= 275.0 && H <= 325.0 && C > 0.12) {
            indigoSlop = true;
          }
        }
      }
      maxChromaticStops = Math.max(maxChromaticStops, chromaticCount);

      if (!inOk) {
        for (let idx = 0; idx < stops.length - 1; idx++) {
          const [r1, g1, b1, a1] = stops[idx];
          const [r2, g2, b2, a2] = stops[idx + 1];
          const deltaRgb = Math.max(Math.abs(r1 - r2), Math.abs(g1 - g2), Math.abs(b1 - b2));
          if (deltaRgb < 1.0) continue;

          const [L1, C1] = rgbToOklch(r1, g1, b1);
          const [L2, C2] = rgbToOklch(r2, g2, b2);
          if (Math.min(C1, C2) >= 0.06 && Math.min(a1, a2) >= 0.1) {
            let minC = Math.min(C1, C2);
            for (let step = 1; step < 10; step++) {
              const t = step / 10.0;
              const [, ct] = rgbToOklch(
                r1 + (r2 - r1) * t,
                g1 + (g2 - g1) * t,
                b1 + (b2 - b1) * t,
              );
              minC = Math.min(minC, ct);
            }
            maxMud = Math.max(maxMud, Math.min(C1, C2) - minC);
          }

          if (
            spanPx >= 300.0
            && Math.max(L1, L2) < 0.25
            && Math.min(a1, a2) >= 0.85
            && (Math.max(C1, C2) >= 0.02 || deltaRgb >= 12.0)
          ) {
            maxBandPx = Math.max(maxBandPx, spanPx / deltaRgb);
          }
        }
      }
    }
  }

  return {
    count: nonMask.length,
    maxMud: Math.round(maxMud * 10000) / 10000,
    maxChromaticStops,
    maxBandPx: round2(maxBandPx),
    indigoSlop,
  };
}

function pwLow(val: number, ideal: number, passMax: number, warnMax: number, failZero: number): number {
  if (val <= ideal) return 100.0;
  if (val <= passMax) {
    const span = Math.max(1e-9, passMax - ideal);
    return clamp(100.0 - (15.0 * (val - ideal)) / span, 85.0, 100.0);
  }
  if (val <= warnMax) {
    const span = Math.max(1e-9, warnMax - passMax);
    return clamp(84.9 - (34.9 * (val - passMax)) / span, 50.0, 84.9);
  }
  const span = Math.max(1e-9, failZero - warnMax);
  return clamp(49.9 * (1.0 - (val - warnMax) / span), 0.0, 49.9);
}

function pwHigh(val: number, ideal: number, passMin: number, warnMin: number, failZero: number): number {
  if (val >= ideal) return 100.0;
  if (val >= passMin) {
    const span = Math.max(1e-9, ideal - passMin);
    return clamp(85.0 + (15.0 * (val - passMin)) / span, 85.0, 100.0);
  }
  if (val >= warnMin) {
    const span = Math.max(1e-9, passMin - warnMin);
    return clamp(50.0 + (34.9 * (val - warnMin)) / span, 50.0, 84.9);
  }
  const span = Math.max(1e-9, warnMin - failZero);
  return clamp((49.9 * (val - failZero)) / span, 0.0, 49.9);
}

function combineBandAligned(verdict: CraftVerdict, subs: number[]): number {
  const [lo, hi] = CRAFT_BAND_RANGES[verdict];
  if (subs.length === 0) return lo;
  const clamped = subs.map((x) => clamp(x, lo, hi));
  const minVal = Math.min(...clamped);
  const avgVal = clamped.reduce((a, b) => a + b, 0) / clamped.length;
  const weightMin = verdict === 'PASS' ? 0.65 : verdict === 'WARN' ? 0.75 : 0.90;
  const raw = weightMin * minVal + (1.0 - weightMin) * avgVal;
  return round1(clamp(raw, lo, hi));
}

function pickVerdict(passCond: boolean, warnCond: boolean): CraftVerdict {
  return passCond ? 'PASS' : warnCond ? 'WARN' : 'FAIL';
}

export function gradeForCraftScore(score: number): string {
  if (score >= 90.0) return 'A';
  if (score >= 80.0) return 'B';
  if (score >= 70.0) return 'C';
  if (score >= 60.0) return 'D';
  return 'F';
}

export function computeCraftCap(craftScore: number, craftFails: number): number {
  if (craftScore < 40.0 && craftFails >= 4) return 65.0;
  if (craftScore < 60.0 || craftFails >= 2) return 70.0;
  if (craftFails === 1) return 89.9;
  return 100.0;
}

/**
 * Contract v0.5 non-compensatory dual-axis composite gate:
 *   S_comp = round_0.1(min(0.55*S_hygiene + 0.45*S_craft, Cap_hygiene, S_craft + 15.0, Cap_craft))
 */
export function computeDualAxisComposite(
  hygiene: number,
  craft: number,
  hygieneCap = 100.0,
  craftFails = 0,
): DualAxisCompositeResult {
  const capCraft = computeCraftCap(craft, craftFails);
  const sComp = round1(
    Math.min(
      0.55 * hygiene + 0.45 * craft,
      hygieneCap,
      craft + 15.0,
      capCraft,
    ),
  );
  return {
    S_hygiene: round1(hygiene),
    S_craft: round1(craft),
    Cap_hygiene: round1(hygieneCap),
    Cap_craft: capCraft,
    S_comp: sComp,
    grade: gradeForCraftScore(sComp),
    craftFails,
  };
}

/**
 * Permanent D205-D207 alignment, collision, and hero baseline parity gates.
 */
export function evaluateAlignmentGates(ag?: AlignmentGatesInput | null): AlignmentGatesResult {
  if (!ag) {
    return {
      pass: true,
      evaluated: false,
      text_overlap_count: 0,
      topbar_center_y_spread_px: 0.0,
      verify_subgrid_row_skew_px: 0.0,
      verify_col_width_ratio: 1.0,
      card_edge_rail_drift_px: 0.0,
      hero_top_baseline_delta_px: 0.0,
      hero_top_delta_px: 0.0,
      hero_top_parity_checked: false,
    };
  }
  const textOverlapCount = Math.trunc(Number(ag.text_overlap_count ?? 0));
  const topbarSpread = Number(ag.topbar_center_y_spread_px ?? 0.0);
  const vcSkew = Number(ag.verify_subgrid_row_skew_px ?? 0.0);
  const vcRatio = Number(ag.verify_col_width_ratio ?? 1.0);
  const railDrift = Number(ag.card_edge_rail_drift_px ?? 0.0);
  const heroDelta = Number(ag.hero_top_baseline_delta_px ?? ag.hero_top_delta_px ?? 0.0);
  const heroChecked = ag.hero_top_parity_checked ?? (ag.hero_top_baseline_delta_px !== undefined || ag.hero_top_delta_px !== undefined);

  const pass =
    textOverlapCount === 0
    && topbarSpread <= 1.5
    && vcSkew <= 1.0
    && vcRatio <= 1.05
    && railDrift <= 1.0
    && (!heroChecked || heroDelta <= 4.0);

  return {
    pass,
    evaluated: true,
    text_overlap_count: textOverlapCount,
    topbar_center_y_spread_px: topbarSpread,
    verify_subgrid_row_skew_px: vcSkew,
    verify_col_width_ratio: vcRatio,
    card_edge_rail_drift_px: railDrift,
    hero_top_baseline_delta_px: heroDelta,
    hero_top_delta_px: heroDelta,
    hero_top_parity_checked: Boolean(heroChecked),
    details: ag,
  };
}

function countChromaticGlows(m: DomMetricsInput): number {
  let cnt = 0;
  const shadowRe = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px/g;
  for (const s of m.colorAndEffects.boxShadows ?? []) {
    const bsStr = String(s.boxShadow ?? '');
    const segments = bsStr.toLowerCase().includes('inset')
      ? bsStr.split(/,\s*(?=rgba?\(|#|-?\d)/).filter((seg) => !seg.toLowerCase().includes('inset'))
      : [bsStr];
    for (const seg of segments) {
      for (const mm of seg.matchAll(shadowRe)) {
        const rr = parseFloat(mm[1]);
        const gg = parseFloat(mm[2]);
        const bb = parseFloat(mm[3]);
        const blur = parseFloat(mm[7]);
        if (blur >= 12.0 && Math.max(rr, gg, bb) - Math.min(rr, gg, bb) > 40.0) {
          cnt++;
        }
      }
    }
  }
  return cnt;
}

/**
 * Evaluate Contract v0.5 compositional craft (t01-t12 continuous + discrete),
 * D205-D207 alignment gates, and non-compensatory dual-axis composite score.
 */
export function evaluateCraftV05(
  domMetrics: DomMetricsInput,
  options: EvaluateCraftOptions = {},
): CraftEvaluationResult {
  const {
    extraDark = null,
    lightMetrics = null,
    carriedOffline,
    hygieneScore = 98.1,
    hygieneFails = 0,
    a11yPct = 100.0,
    contrastFail = false,
    specimenSandboxAllowance = false,
  } = options;

  const bs = domMetrics.boxSoup;
  const ty = domMetrics.typography;
  const ce = domMetrics.colorAndEffects;
  const mo = domMetrics.motionAndOrientation;
  const pe = domMetrics.pseudoElements;
  const per1000 = Math.max(0.1, domMetrics.scrollHeight / 1000.0);
  const carried = {
    t05: carriedOffline?.t05 ?? 'WARN',
    t06: carriedOffline?.t06 ?? 'WARN',
    t07: carriedOffline?.t07 ?? 'PASS',
  } as Record<'t05' | 't06' | 't07', CraftVerdict>;

  const verdicts = {} as Record<CraftCheckId, CraftVerdict>;
  const subscores = {} as Record<CraftCheckId, number>;
  const discretePoints = {} as Record<CraftCheckId, number>;
  const evidence = {} as Record<CraftCheckId, string>;

  // t01: Bordered & Surface Container Density
  const dBox = bs.totalBoxedOrSurfaceContainers / per1000;
  const foldVals = Object.values(bs.foldBorderedHistogram).map((v) => Math.trunc(Number(v)));
  const foldMax = foldVals.length > 0 ? Math.max(...foldVals) : 0;
  const hair = (bs.dividerRulesCount + pe.pseudoBordersCount) / per1000;
  verdicts.t01 = pickVerdict(
    dBox <= 8.0 && foldMax <= 12 && hair <= 8.0,
    dBox <= 14.0 && foldMax <= 22 && hair <= 14.0,
  );
  subscores.t01 = combineBandAligned(verdicts.t01, [
    pwLow(dBox, 3.5, 8.0, 14.0, 20.0),
    pwLow(foldMax, 7.0, 12.0, 22.0, 40.0),
    pwLow(hair, 6.0, 8.0, 14.0, 22.0),
  ]);
  evidence.t01 = `D_box=${dBox.toFixed(2)}/1000px, bordered fold max=${foldMax}, hairlines incl. pseudo=${hair.toFixed(2)}/1000px`;

  // t02: Nested Card-in-Card Container Depth
  const depth = Math.trunc(bs.maxBoxNestingDepth);
  const d3Count = (bs.deeplyNestedBoxesDepth3Plus ?? []).length;
  const hasSpecimen = specimenSandboxAllowance || Boolean(extraDark && (extraDark.specimenContainersCount ?? 0) > 0);
  if (depth <= 2) {
    verdicts.t02 = 'PASS';
    subscores.t02 = depth <= 1 ? 100.0 : 95.0;
  } else if (depth === 3 && d3Count <= 3 && hasSpecimen) {
    verdicts.t02 = 'WARN';
    subscores.t02 = 68.0;
  } else {
    verdicts.t02 = 'FAIL';
    subscores.t02 = depth === 3 ? 12.0 : 0.0;
  }
  evidence.t02 = `max nesting depth=${depth} (depth>=3 nodes=${d3Count}, specimen_guard=${hasSpecimen})`;

  // t03: Pill / Badge Proliferation & Border-Radius Entropy
  const pills = bs.pillsAndBadgesCount / per1000;
  const kRadii = bs.borderRadiiDistribution
    .map((x) => x.radius)
    .filter((r) => r !== '0px' && r !== '50%' && !(r.endsWith('px') && parseFloat(r.slice(0, -2)) >= 999.0))
    .length;
  verdicts.t03 = pickVerdict(pills <= 3.0 && kRadii <= 4, pills <= 6.0 && kRadii <= 6);
  const sRadii = kRadii <= 3 ? 100.0 : pwLow(kRadii, 3.0, 4.0, 6.0, 10.0);
  subscores.t03 = combineBandAligned(verdicts.t03, [pwLow(pills, 0.5, 3.0, 6.0, 9.0), sRadii]);
  evidence.t03 = `pills=${pills.toFixed(2)}/1000px (${bs.pillsAndBadgesCount} total), non-pill radii=${kRadii}`;

  // t04: Structural X-Axis Rail Clustering
  const rails = Math.trunc(bs.clusteredStructuralXRailsCount);
  const sortedCounts = (bs.clusteredStructuralXRails ?? [])
    .map((r) => Math.trunc(Number(r.totalCount ?? 0)))
    .sort((a, b) => b - a);
  const totalRailEls = sortedCounts.reduce((a, b) => a + b, 0);
  const sRail4 = totalRailEls > 0 ? sortedCounts.slice(0, 4).reduce((a, b) => a + b, 0) / totalRailEls : 1.0;
  const vw = Math.trunc(Number(domMetrics.viewport?.width ?? 1440));
  const singleColFail = vw >= 1280 && rails <= 1;
  verdicts.t04 = pickVerdict(
    rails >= 2 && rails <= 4 && sRail4 >= 0.85 && !singleColFail,
    rails >= 5 && rails <= 7 && sRail4 >= 0.70 && !singleColFail,
  );
  let sRails: number;
  if (singleColFail) sRails = 25.0;
  else if (rails >= 3 && rails <= 4) sRails = 100.0;
  else if (rails === 2) sRails = 96.0;
  else sRails = pwLow(rails, 4.0, 4.0, 7.0, 11.0);
  subscores.t04 = combineBandAligned(verdicts.t04, [sRails, pwHigh(sRail4, 0.96, 0.85, 0.70, 0.45)]);
  evidence.t04 = `clustered X rails=${rails}, top-4 rail share=${sRail4.toFixed(2)}`;

  // t05: Vertical Spacing Cadence & Gestalt Proximity Ratio
  if (extraDark !== null) {
    const pads = (extraDark.sectionPaddingPx ?? []).map(Number).filter((p) => p > 0);
    const gaps = (extraDark.innerGapsPx ?? []).map(Number).filter((g) => g > 0);
    const medPad = median(pads);
    const medGap = median(gaps);
    const rho = pads.length > 0 && gaps.length > 0 ? medPad / Math.max(1.0, medGap) : pads.length > 0 ? 2.5 : 0.0;
    verdicts.t05 = pickVerdict(rho >= 2.2, rho >= 1.6);
    subscores.t05 = combineBandAligned(verdicts.t05, [pwHigh(rho, 3.2, 2.2, 1.6, 1.0)]);
    evidence.t05 = `rho_Gestalt=${rho.toFixed(2)} (median section pad ${medPad.toFixed(1)}px / median inner gap ${medGap.toFixed(1)}px)`;
  } else {
    verdicts.t05 = carried.t05;
    subscores.t05 = verdicts.t05 === 'PASS' ? 92.0 : verdicts.t05 === 'WARN' ? 58.0 : 20.0;
    evidence.t05 = `offline DOM fixture (${verdicts.t05} calibration)`;
  }

  // t06: Multi-Column Subgrid Alignment & Gutter Unison
  if (extraDark !== null) {
    const skews = (extraDark.ledgerRowBaselineSkewPx ?? []).map(Number);
    const gStds = (extraDark.gutterStdDevPx ?? []).map(Number);
    const skewMax = skews.length > 0 ? Math.max(...skews) : 0.0;
    const gStdMax = gStds.length > 0 ? Math.max(...gStds) : 0.0;
    verdicts.t06 = pickVerdict(skewMax <= 2.0 && gStdMax <= 1.0, skewMax <= 6.0 && gStdMax <= 3.0);
    subscores.t06 = combineBandAligned(verdicts.t06, [
      pwLow(skewMax, 0.5, 2.0, 6.0, 14.0),
      pwLow(gStdMax, 0.2, 1.0, 3.0, 8.0),
    ]);
    evidence.t06 = `row baseline skew max=${skewMax.toFixed(1)}px, gutter std max=${gStdMax.toFixed(2)}px`;
  } else {
    verdicts.t06 = carried.t06;
    subscores.t06 = verdicts.t06 === 'PASS' ? 92.0 : verdicts.t06 === 'WARN' ? 58.0 : 20.0;
    evidence.t06 = `offline DOM fixture (${verdicts.t06} calibration)`;
  }

  // t07: OKLCH Hue-Path Mud, Multi-Stop Overuse & 8-Bit Banding Math
  const gInfo = analyzeGradientsT07(domMetrics);
  if (gInfo.count === 0) {
    verdicts.t07 = 'PASS';
    subscores.t07 = 100.0;
    evidence.t07 = 'gradients rendered=0 (zero mud or banding risk)';
  } else {
    const { maxMud: mud, maxChromaticStops: cStops, maxBandPx: band, indigoSlop: indigo } = gInfo;
    verdicts.t07 = pickVerdict(
      !indigo && mud <= 0.025 && cStops <= 3 && band <= 24.0,
      !indigo && mud <= 0.055 && cStops <= 4 && band <= 40.0,
    );
    const sStops = cStops <= 2 ? 93.0 : cStops === 3 ? 88.0 : cStops === 4 ? 65.0 : 15.0;
    const subsT07 = [pwLow(mud, 0.0, 0.025, 0.055, 0.10), sStops, pwLow(band, 8.0, 24.0, 40.0, 72.0)];
    if (indigo) subsT07.push(10.0);
    subscores.t07 = combineBandAligned(verdicts.t07, subsT07);
    evidence.t07 = `gradients=${gInfo.count}, OKLCH mud=${mud.toFixed(4)}, max chromatic stops=${cStops}, max banding=${band.toFixed(1)}px/step, indigo_slop=${indigo}`;
  }

  // t08: Decorative Glow, Backdrop-Blur & Surface-Effect Budget
  const modalBlurs = extraDark ? Math.trunc(Number(extraDark.modalBlursCount ?? 0)) : 0;
  const blurs = Math.max(0, Math.trunc(ce.backdropFiltersCount) + Math.trunc(pe.pseudoBackdropFiltersCount) - modalBlurs);
  const vpTotal = Math.max(1.0, Number(domMetrics.viewportHeightsTotal));
  const gradPerVp = Number(ce.gradientsCount) / vpTotal;
  const glowsDark = countChromaticGlows(domMetrics);
  const glowsLight = lightMetrics ? countChromaticGlows(lightMetrics) : 0;
  const lightGlowFail = glowsLight > 0;
  verdicts.t08 = pickVerdict(
    blurs <= 1 && glowsDark <= 1 && gradPerVp <= 1.0 && !lightGlowFail,
    blurs <= 2 && glowsDark <= 2 && gradPerVp <= 1.35 && !lightGlowFail,
  );
  const subsT08 = [
    blurs === 0 ? 100.0 : pwLow(blurs, 0.0, 1.0, 2.0, 5.0),
    glowsDark === 0 ? 100.0 : pwLow(glowsDark, 0.0, 1.0, 2.0, 5.0),
    pwLow(gradPerVp, 0.0, 1.0, 1.35, 2.5),
  ];
  if (lightGlowFail) subsT08.push(15.0);
  subscores.t08 = combineBandAligned(verdicts.t08, subsT08);
  evidence.t08 = `blur surfaces=${blurs}, chromatic glows=${glowsDark} (light=${glowsLight}), gradient elements/viewport=${gradPerVp.toFixed(2)}`;

  // t09: Surface-to-Border Contrast Soup & Tonal Elevation Ladder
  const colors = bs.borderColorsDistribution;
  const kBorder = colors.length;
  const totalB = colors.reduce((acc, c) => acc + Math.trunc(Number(c.count)), 0) || 1;
  let loud = 0;
  const bodyBg = String(ce.bodyBackgroundColor ?? '');
  const rgbaRe = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/;
  for (const c of colors) {
    const mm = rgbaRe.exec(String(c.key));
    if (mm) {
      const a = mm[4] !== undefined ? parseFloat(mm[4]) : 1.0;
      const lum = (parseFloat(mm[1]) + parseFloat(mm[2]) + parseFloat(mm[3])) / 3.0;
      if (bodyBg.startsWith('rgb(') && lum > 200.0 && a > 0.18) {
        loud += Math.trunc(Number(c.count));
      }
    }
  }
  const sLoud = loud / totalB;
  const retiredDark = Math.trunc(ce.yellowAmberLimeComputedCount);
  const retiredLight = lightMetrics ? Math.trunc(lightMetrics.colorAndEffects.yellowAmberLimeComputedCount) : 0;
  const retiredTotal = retiredDark + retiredLight;
  verdicts.t09 = pickVerdict(
    kBorder <= 3 && sLoud <= 0.05 && retiredTotal === 0,
    kBorder <= 5 && sLoud <= 0.15 && retiredTotal === 0,
  );
  subscores.t09 = combineBandAligned(verdicts.t09, [
    pwLow(kBorder, 1.0, 3.0, 5.0, 8.0),
    pwLow(sLoud, 0.0, 0.05, 0.15, 0.25),
    retiredTotal === 0 ? 100.0 : 0.0,
  ]);
  evidence.t09 = `border colors=${kBorder}, loud-border share=${sLoud.toFixed(2)}, yellow/lime hits=${retiredTotal} (dark=${retiredDark}, light=${retiredLight})`;

  // t10: Monospace Label-to-Prose Ratio & Tracked ALL-CAPS Eyebrow Cap
  const fam = ty.fontFamilyElementCounts;
  const monoFamilyRe = /mono|code|consolas|menlo|courier/i;
  let mono = 0;
  let rest = 0;
  for (const [familyName, count] of Object.entries(fam)) {
    const n = Math.trunc(Number(count));
    if (monoFamilyRe.test(familyName)) mono += n;
    else rest += n;
  }
  const rMono = mono / Math.max(1, rest);
  const chars = ty.characterCountsByFamily;
  let monoChars = 0;
  let totalChars = 0;
  for (const [familyName, count] of Object.entries(chars)) {
    const n = Math.trunc(Number(count));
    totalChars += n;
    if (monoFamilyRe.test(familyName)) monoChars += n;
  }
  const chMono = monoChars / Math.max(1, totalChars);
  const nSections = Math.max(1, (domMetrics.sections ?? [1]).length);
  const caps = Math.trunc(ty.monoUppercaseLabelsCount) / nSections;
  verdicts.t10 = pickVerdict(
    rMono <= 0.35 && chMono <= 0.18 && caps <= 1.0,
    rMono <= 0.65 && chMono <= 0.28 && caps <= 2.0,
  );
  subscores.t10 = combineBandAligned(verdicts.t10, [
    pwLow(rMono, 0.20, 0.35, 0.65, 1.20),
    pwLow(chMono, 0.10, 0.18, 0.28, 0.45),
    pwLow(caps, 0.0, 1.0, 2.0, 4.0),
  ]);
  evidence.t10 = `R_mono_el=${rMono.toFixed(2)} (${ty.monoShareOfAllTextElementsPct}% of text elements), mono char share=${chMono.toFixed(3)}, mono caps/section=${caps.toFixed(2)}`;

  // t11: Display-to-Body Scale Separation, Type-Tuple Sprawl & Rendered Measure
  const rDisp = Number(ty.displayToBodyRatio ?? 0.0);
  const kType = Math.trunc(ty.distinctTypeCombosCount);
  const underOut = Math.trunc(ty.textUnder12_8pxOutsideSvgCount);
  const underAll = Math.trunc(ty.textUnder12_8pxCount);
  const meas = Math.trunc(ty.measureOver78chCount);
  verdicts.t11 = pickVerdict(
    rDisp >= 3.0 && rDisp <= 5.2 && kType <= 18 && meas === 0 && underAll === 0,
    rDisp >= 2.4 && kType <= 30 && meas <= 1 && underOut === 0,
  );
  let sDisp: number;
  if (rDisp >= 3.0 && rDisp <= 5.2) {
    sDisp = 100.0 - 10.0 * Math.min(1.0, Math.abs(rDisp - 4.1) / 1.1);
  } else if (rDisp >= 2.4 && rDisp < 3.0) {
    sDisp = 50.0 + (34.9 * (rDisp - 2.4)) / 0.6;
  } else if (rDisp > 5.2) {
    sDisp = clamp(84.9 - 15.0 * (rDisp - 5.2), 50.0, 84.9);
  } else {
    sDisp = clamp((49.9 * (rDisp - 1.4)) / 1.0, 0.0, 49.9);
  }
  const sMeas = meas === 0 ? 100.0 : meas === 1 ? 65.0 : Math.max(0.0, 35.0 - 15.0 * (meas - 2));
  const sUnder = underAll === 0
    ? 100.0
    : underOut === 0
      ? clamp(82.0 - 1.5 * underAll, 50.0, 84.9)
      : clamp(40.0 - 2.0 * (underOut * 2 + underAll), 0.0, 49.9);
  subscores.t11 = combineBandAligned(verdicts.t11, [
    sDisp,
    pwLow(kType, 12.0, 18.0, 30.0, 50.0),
    sMeas,
    sUnder,
  ]);
  evidence.t11 = `R_disp=${rDisp.toFixed(2)}, type tuples=${kType}, measure>78ch=${meas}, text<12.8px=${underAll} (${underOut} outside svg/img)`;

  // t12: Variable-Font Optical Sizing (opsz), Tracking Coupling & Fold-1 Focal Contention
  const h1 = ty.heroH1Computed ?? {};
  const fs = parseFloat(String(h1.fontSize ?? '0').replace('px', '')) || 0.0;
  const fvs = String(h1.fontVariationSettings ?? 'normal');
  const moOpsz = /["']opsz["']\s+([\d.]+)/.exec(fvs);
  const eOpsz = moOpsz && fs > 0 ? Math.abs(parseFloat(moOpsz[1]) - Math.min(144.0, fs)) / Math.min(144.0, fs) : 0.0;
  const moSoft = /["']SOFT["']\s+([\d.]+)/.exec(fvs);
  const softVal = moSoft ? parseFloat(moSoft[1]) : 0.0;
  const softWarn = fs >= 48.0 && softVal > 20.0;
  const lsRaw = String(h1.letterSpacing ?? '0').replace('px', '').replace('normal', '0');
  const ls = parseFloat(lsRaw) || 0.0;
  const tEm = fs > 0 ? ls / fs : 0.0;
  const okT = fs < 48.0 || (tEm >= -0.035 && tEm <= -0.012);
  const bodyControls = (mo.fold1InteractiveControls ?? []).filter((c) => Math.trunc(c.rect.top) >= 64);
  const nCtrl = bodyControls.length;
  let clip = true;
  if (extraDark !== null) {
    const vc = extraDark.rects?.verdictConsole;
    const vh = Math.trunc(Number(domMetrics.viewport?.height ?? 900));
    clip = Boolean(vc && Math.trunc(vc.bottom) > vh && Math.trunc(vc.y) < 680);
  }
  verdicts.t12 = pickVerdict(
    eOpsz <= 0.25 && !softWarn && okT && nCtrl <= 4 && !clip,
    eOpsz <= 0.45 && okT && nCtrl <= 6 && !clip,
  );
  let sOpsz = pwLow(eOpsz, 0.0, 0.25, 0.45, 0.65);
  if (softWarn && sOpsz >= 85.0) sOpsz = 75.0;
  const sTrack = fs < 48.0
    ? 100.0
    : okT
      ? 100.0 - 10.0 * Math.min(1.0, Math.abs(tEm - -0.0235) / 0.0115)
      : 20.0;
  subscores.t12 = combineBandAligned(verdicts.t12, [
    sOpsz,
    sTrack,
    pwLow(nCtrl, 3.0, 4.0, 6.0, 10.0),
    clip ? 0.0 : 100.0,
  ]);
  evidence.t12 = `E_opsz=${eOpsz.toFixed(3)} (${fvs}), tracking=${tEm.toFixed(4)}em, fold-1 body controls=${nCtrl}, console clipped at fold=${clip}`;

  // Enforce strict band-consistency invariant across all 12 checks
  const ptsMap: Record<CraftVerdict, number> = { PASS: 1.0, WARN: 0.5, FAIL: 0.0 };
  const allIds = Object.keys(verdicts) as CraftCheckId[];
  for (const cid of allIds) {
    const v = verdicts[cid];
    const sc = subscores[cid];
    const [lo, hi] = CRAFT_BAND_RANGES[v];
    if (sc < lo || sc > hi) {
      throw new Error(`Band invariant violated on ${cid}: verdict=${v}, subscore=${sc} not in [${lo}, ${hi}]`);
    }
    discretePoints[cid] = ptsMap[v];
  }

  // Category aggregation (weights: 25 / 30 / 20 / 25 = 100)
  const categories = {} as Record<CraftCategoryId, CraftCategorySummary>;
  let sDiscreteRaw = 0.0;
  let sContinuousRaw = 0.0;
  for (const [catName, { checks: ids, weight }] of Object.entries(CRAFT_CATEGORY_WEIGHTS) as Array<
    [CraftCategoryId, { checks: CraftCheckId[]; weight: number }]
  >) {
    const catDiscPct = (100.0 * ids.reduce((a, c) => a + discretePoints[c], 0)) / ids.length;
    const catContPct = ids.reduce((a, c) => a + subscores[c], 0) / ids.length;
    sDiscreteRaw += weight * (catDiscPct / 100.0);
    sContinuousRaw += weight * (catContPct / 100.0);
    categories[catName] = {
      weight,
      checks: ids,
      discretePct: round1(catDiscPct),
      continuousPct: round1(catContPct),
      weightedDiscretePts: round2(weight * (catDiscPct / 100.0)),
      weightedContinuousPts: round2(weight * (catContPct / 100.0)),
    };
  }

  const sCraftDiscrete = round1(sDiscreteRaw);
  const sCraftContinuous = round1(sContinuousRaw);
  const nPass = allIds.filter((c) => verdicts[c] === 'PASS').length;
  const nWarn = allIds.filter((c) => verdicts[c] === 'WARN').length;
  const nFail = allIds.filter((c) => verdicts[c] === 'FAIL').length;

  const capHygiene = contrastFail ? 65.0 : a11yPct < 60.0 ? 70.0 : hygieneFails > 0 ? 89.9 : 100.0;
  const compCont = computeDualAxisComposite(hygieneScore, sCraftContinuous, capHygiene, nFail);
  const compDisc = computeDualAxisComposite(hygieneScore, sCraftDiscrete, capHygiene, nFail);
  const alignmentGates = evaluateAlignmentGates(extraDark?.alignmentGates ?? null);

  return {
    counts: { PASS: nPass, WARN: nWarn, FAIL: nFail },
    verdicts,
    discretePoints,
    continuousSubscores: subscores,
    categories,
    S_craft_continuous: sCraftContinuous,
    grade_craft_continuous: gradeForCraftScore(sCraftContinuous),
    S_craft_discrete: sCraftDiscrete,
    grade_craft_discrete: gradeForCraftScore(sCraftDiscrete),
    composite: {
      S_hygiene: round1(hygieneScore),
      Cap_hygiene: capHygiene,
      Cap_craft_continuous: compCont.Cap_craft,
      Cap_craft_discrete: compDisc.Cap_craft,
      S_comp_continuous: compCont.S_comp,
      grade_comp_continuous: compCont.grade,
      S_comp_discrete: compDisc.S_comp,
      grade_comp_discrete: compDisc.grade,
    },
    alignmentGates,
    shipGatePass: Boolean(sCraftContinuous >= 90.0 && nFail === 0 && alignmentGates.pass),
    evidence,
  };
}
