// Baseline check metadata, copied from apps/site/app/lib/check-definitions.ts.
// The site registry is the source of truth; packages/score/test/contract-source.test.mjs
// compares these eighteen entries with the site file so they cannot drift.

export const CONTRACT_VERSION = 'v0.4.10';
export const ENGINE_VERSION = '2.0.0';

export interface BaselineCheckDef {
  id: string;
  item: string;
  category: string;
  type: 'auto' | 'manual';
  ceiling: number | null;
  contractTitle: string;
}

/** The eighteen baseline checks, in the site registry's order. */
export const BASELINE_DEFS: BaselineCheckDef[] = [
  { id: "v02", item: "Routes render without horizontal overflow at 375px, 720px, 860px, 1080px+", category: "responsive", type: 'manual', ceiling: 70, contractTitle: "Pages render without horizontal overflow" },
  { id: "v03", item: "Primary interactive elements show focus-visible rings", category: "interaction", type: 'auto', ceiling: null, contractTitle: "Interactive elements show focus-visible rings" },
  { id: "v09", item: "Poise keyboard-path verification remains published and current", category: "poise", type: 'auto', ceiling: null, contractTitle: "Keyboard affordances are present" },
  { id: "v05", item: "prefers-reduced-motion disables entrance and wordmark breath", category: "motion", type: 'auto', ceiling: null, contractTitle: "Reduced motion is honored" },
  { id: "v11", item: "No transition:all in the live stylesheet", category: "motion", type: 'auto', ceiling: null, contractTitle: "No transition: all in the stylesheet" },
  { id: "v12", item: "will-change restricted to transform and opacity only", category: "motion", type: 'auto', ceiling: null, contractTitle: "will-change stays on transform and opacity" },
  { id: "v45", item: "Pausing motion keeps content visible", category: "motion", type: 'auto', ceiling: null, contractTitle: "Pausing motion keeps content visible" },
  { id: "v21", item: "Core Web Vitals plausible: LCP < 2.5s, INP < 200ms, CLS < 0.1", category: "performance", type: 'manual', ceiling: null, contractTitle: "Core Web Vitals are in range" },
  { id: "v25", item: "Heading hierarchy: single h1, no skipped levels", category: "accessibility", type: 'auto', ceiling: 75, contractTitle: "One h1 and no skipped heading levels" },
  { id: "v27", item: "Input font-size ≥16px (prevents iOS Safari auto-zoom)", category: "accessibility", type: 'auto', ceiling: null, contractTitle: "Form fields are at least 16px" },
  { id: "v35", item: "Forced-colors readiness: @media (forced-colors: active) block present", category: "accessibility", type: 'auto', ceiling: null, contractTitle: "Forced-colors mode is handled" },
  { id: "v44", item: "Status colors used as text meet contrast in every declared theme", category: "accessibility", type: 'auto', ceiling: 65, contractTitle: "Status colors used as text meet contrast" },
  { id: "v07", item: "Semantic HTML foundation: single h1, title, meta description, landmark", category: "identity", type: 'auto', ceiling: null, contractTitle: "Semantic HTML: h1, title, description, landmark" },
  { id: "v34", item: "AI-Disclosure Readiness (EU AI Act Art 50, effective 2026-08-02)", category: "identity", type: 'auto', ceiling: null, contractTitle: "AI surfaces carry a disclosure" },
  { id: "v36", item: "Unicode Security: no UTS #39 confusable characters in token names or CSS identifiers", category: "security", type: 'auto', ceiling: null, contractTitle: "No confusable Unicode in CSS identifiers" },
  { id: "v38", item: "Button text is a verb phrase or recognized command (not a bare noun)", category: "copywriting", type: 'auto', ceiling: null, contractTitle: "Button text is a verb phrase" },
  { id: "v39", item: "No trailing period on button text, labels, or tab text", category: "copywriting", type: 'auto', ceiling: null, contractTitle: "No trailing period on buttons and labels" },
  { id: "v40", item: "Link text is descriptive (not bare \"click here\", \"learn more\", \"here\")", category: "copywriting", type: 'auto', ceiling: null, contractTitle: "Link text says where it goes" },
];

/** The CHECKS shape baseline.ts reads: the eighteen baseline checks. */
export const CHECKS: BaselineCheckDef[] = BASELINE_DEFS;
