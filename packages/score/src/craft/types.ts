export type CraftVerdict = 'PASS' | 'WARN' | 'FAIL';

export type CraftCheckId =
  | 't01'
  | 't02'
  | 't03'
  | 't04'
  | 't05'
  | 't06'
  | 't07'
  | 't08'
  | 't09'
  | 't10'
  | 't11'
  | 't12';

export type CraftCategoryId =
  | 'box_entropy'
  | 'grid_rhythm'
  | 'color_purity'
  | 'type_cadence';

export interface BorderRadiusEntry {
  radius: string;
  count?: number;
}

export interface BorderColorEntry {
  key: string;
  count: number;
}

export interface StructuralXRail {
  anchorX: number;
  totalCount: number;
}

export interface GradientEntry {
  backgroundImage?: string;
  rect?: { w?: number; h?: number };
}

export interface BoxShadowEntry {
  boxShadow?: string;
}

export interface FoldInteractiveControl {
  rect: { top: number; left?: number; width?: number; height?: number };
}

export interface HeroH1Computed {
  fontSize?: string;
  fontVariationSettings?: string;
  letterSpacing?: string;
}

export interface DomMetricsInput {
  scrollHeight: number;
  viewportHeightsTotal: number;
  viewport?: { width?: number; height?: number };
  sections?: unknown[];
  boxSoup: {
    totalBoxedOrSurfaceContainers: number;
    foldBorderedHistogram: Record<string, number>;
    dividerRulesCount: number;
    maxBoxNestingDepth: number;
    deeplyNestedBoxesDepth3Plus?: unknown[];
    pillsAndBadgesCount: number;
    borderRadiiDistribution: BorderRadiusEntry[];
    clusteredStructuralXRailsCount: number;
    clusteredStructuralXRails?: StructuralXRail[];
    borderColorsDistribution: BorderColorEntry[];
  };
  typography: {
    fontFamilyElementCounts: Record<string, number>;
    characterCountsByFamily: Record<string, number>;
    monoShareOfAllTextElementsPct: number;
    monoUppercaseLabelsCount: number;
    displayToBodyRatio: number | null;
    distinctTypeCombosCount: number;
    textUnder12_8pxOutsideSvgCount: number;
    textUnder12_8pxCount: number;
    measureOver78chCount: number;
    heroH1Computed?: HeroH1Computed | null;
  };
  colorAndEffects: {
    gradients?: GradientEntry[];
    gradientsCount: number;
    backdropFiltersCount: number;
    boxShadows?: BoxShadowEntry[];
    bodyBackgroundColor?: string;
    yellowAmberLimeComputedCount: number;
  };
  motionAndOrientation: {
    fold1InteractiveControls?: FoldInteractiveControl[];
  };
  pseudoElements: {
    pseudoBordersCount: number;
    pseudoGradients?: GradientEntry[];
    pseudoBackdropFiltersCount: number;
  };
}

export interface AlignmentGatesInput {
  text_overlap_count?: number;
  topbar_center_y_spread_px?: number;
  verify_subgrid_row_skew_px?: number;
  verify_col_width_ratio?: number;
  card_edge_rail_drift_px?: number;
  hero_top_baseline_delta_px?: number;
  hero_top_delta_px?: number;
  hero_top_parity_checked?: boolean;
  text_overlaps?: unknown[];
  topbar_items?: unknown[];
  card_edge_checks?: unknown[];
}

export interface ExtraDomMetricsInput {
  sectionPaddingPx?: number[];
  innerGapsPx?: number[];
  ledgerRowBaselineSkewPx?: number[];
  gutterStdDevPx?: number[];
  modalBlursCount?: number;
  specimenContainersCount?: number;
  alignmentGates?: AlignmentGatesInput | null;
  rects?: {
    verdictConsole?: { y: number; bottom: number; x?: number; w?: number; h?: number } | null;
  };
}

export interface EvaluateCraftOptions {
  extraDark?: ExtraDomMetricsInput | null;
  lightMetrics?: DomMetricsInput | null;
  extraLight?: ExtraDomMetricsInput | null;
  carriedOffline?: Partial<Record<'t05' | 't06' | 't07', CraftVerdict>>;
  hygieneScore?: number;
  hygieneFails?: number;
  a11yPct?: number;
  contrastFail?: boolean;
  specimenSandboxAllowance?: boolean;
}

export interface CraftCategorySummary {
  weight: number;
  checks: CraftCheckId[];
  discretePct: number;
  continuousPct: number;
  weightedDiscretePts: number;
  weightedContinuousPts: number;
}

export interface DualAxisCompositeResult {
  S_hygiene: number;
  S_craft: number;
  Cap_hygiene: number;
  Cap_craft: number;
  S_comp: number;
  grade: string;
  craftFails: number;
}

export interface AlignmentGatesResult {
  pass: boolean;
  evaluated: boolean;
  text_overlap_count: number;
  topbar_center_y_spread_px: number;
  verify_subgrid_row_skew_px: number;
  verify_col_width_ratio: number;
  card_edge_rail_drift_px: number;
  hero_top_baseline_delta_px: number;
  hero_top_delta_px: number;
  hero_top_parity_checked: boolean;
  details?: AlignmentGatesInput;
}

export interface CraftEvaluationResult {
  counts: { PASS: number; WARN: number; FAIL: number };
  verdicts: Record<CraftCheckId, CraftVerdict>;
  discretePoints: Record<CraftCheckId, number>;
  continuousSubscores: Record<CraftCheckId, number>;
  categories: Record<CraftCategoryId, CraftCategorySummary>;
  S_craft_continuous: number;
  grade_craft_continuous: string;
  S_craft_discrete: number;
  grade_craft_discrete: string;
  composite: {
    S_hygiene: number;
    Cap_hygiene: number;
    Cap_craft_continuous: number;
    Cap_craft_discrete: number;
    S_comp_continuous: number;
    grade_comp_continuous: string;
    S_comp_discrete: number;
    grade_comp_discrete: string;
  };
  alignmentGates: AlignmentGatesResult;
  shipGatePass: boolean;
  evidence: Record<CraftCheckId, string>;
}
