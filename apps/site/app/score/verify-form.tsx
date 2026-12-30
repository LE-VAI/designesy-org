// Unified Verification Dashboard — the /score power surface.
//
// Fires /api/report (score + drift + readiness in parallel, combined score)
// AND /api/guardrails (6-check emitter + bundle) in parallel — one URL,
// four engines, one combined score, one tabbed cockpit.
//
// The report API stores the full score JSON (slop, originality, categoryScores)
// via `await scoreResp.value.json()` — even though its SubEngineResult type
// only declares a subset. We type the score result as a superset to access
// the rich score data through the report response without a separate fetch.
//
// Reuses the class-driven CSS vocabulary from ScoreForm: .score-input-*,
// .score-hero-card, .score-metrics-grid, .score-filter-segmented,
// .score-cards-feed, .score-signals-card, .score-history-panel.
// No new CSS classes needed — all exist in globals.css.
//
// A11y upgrades over ScoreForm:
// - role="tablist" / role="tab" / aria-selected on the engine switcher
//   (the codebase had zero ARIA tablists before this)
// - onKeyDown Enter/Space handler on .score-card-item (ScoreForm had
//   tabIndex=0 with no key handler — a latent a11y gap)

'use client';

import { useState, useRef, useMemo, useEffect } from 'react';
import { BrandIcon } from '../lib/brand-icons';
import { CopyPrompt } from '../lib/copy-prompt';
import { EngineBar } from '../lib/engine/command-bar';
import { useSegmentIndicator } from '../lib/engine/use-segment-indicator';
import { Instrument, GradeScale, type EngineBlock } from '../lib/engine/instrument';
import { isCalm } from '../lib/engine/ignition';
import { toOutcomes, type Phase, type RegistryView } from '../lib/engine/types';
import { CONTRACT_VERSION } from '../lib/design-system-contract';
import { ENGINE_CHECK_COUNT } from '../lib/check-definitions';
import { ReviewPrompt } from '../lib/review-prompt';
import { bringIntoView } from '../lib/engine/bring-into-view';
import {
  readEvidence,
  categoryLabel,
  fmtScore,
  statusCount,
  STATUS_LABEL,
  STATUS_GROUP,
  RUN_UNREACHABLE,
  runStopped,
} from './verdict';

// ── Types ─────────────────────────────────────────────────────────────────────

type Status = 'idle' | 'loading' | 'ok' | 'error';
type Engine = 'score' | 'drift' | 'readiness' | 'guardrails';
type FilterStatus = 'ALL' | 'PASS' | 'FAIL' | 'WARN' | 'SKIP' | 'MANUAL';

type CheckResult = {
  id: string;
  item: string;
  status: 'PASS' | 'FAIL' | 'WARN' | 'SKIP' | 'MANUAL';
  detail: string;
  category?: string;
  remediation?: string;
};

type CategoryScore = {
  score: number | null;
  weight: number;
  pass: number;
  fail: number;
  warn: number;
  skip: number;
  manual?: number;
};

type SlopFinding = {
  id: string;
  label: string;
  severity: number;
  instances: number;
  evidence: string[];
  deduction: number;
};

type SlopResult = {
  total: number;
  findings: SlopFinding[];
  convergences: string | null;
};

type OriginalitySignal = {
  id: string;
  label: string;
  points: number;
  evidence: string;
};

type OriginalityResult = {
  points: number;
  signals: OriginalitySignal[];
  summary: string | null;
  slopGateApplied: boolean;
};

type SubEngineResult = {
  ok: boolean;
  score?: number;
  grade?: string;
  pass?: number;
  warn?: number;
  fail?: number;
  total?: number;
  checks?: CheckResult[];
  error?: string;
};

// The report API stores the full score JSON (via await scoreResp.value.json()),
// even though its SubEngineResult type only declares a subset. We type the
// score result as a superset to access slop/originality/categoryScores.
type ScoreEngineResult = SubEngineResult & {
  categoryScores?: Record<string, CategoryScore>;
  slop?: SlopResult;
  originality?: OriginalityResult;
  tokensExtracted?: number;
  a11yFloorApplied?: boolean;
  hardFailCeilingApplied?: boolean;
  hardFailCeilingReason?: string | null;
};

type ReportResponse = {
  ok: boolean;
  url?: string;
  unreachable?: boolean;
  compositeScore?: number;
  compositeGrade?: string;
  score?: ScoreEngineResult;
  drift?: SubEngineResult;
  readiness?: SubEngineResult;
  totalChecks?: number;
  totalPass?: number;
  totalWarn?: number;
  totalFail?: number;
  totalSkip?: number;
  totalManual?: number;
  synthesis?: CheckResult[];
  error?: string;
};

type GuardrailsBundle = {
  tokens: object;
  lintConfig: object;
  agentRules: string;
  componentContract: object;
  antiPatterns: object;
  designMd?: string;
};

type GuardrailsResponse = {
  ok: boolean;
  url?: string;
  score?: number;
  grade?: string;
  pass?: number;
  warn?: number;
  fail?: number;
  total?: number;
  tokensExtracted?: number;
  bundle?: GuardrailsBundle;
  checks?: CheckResult[];
  error?: string;
};

// ── Constants ─────────────────────────────────────────────────────────────────

const STATUS_ORDER: Record<string, number> = { FAIL: 0, WARN: 1, MANUAL: 2, SKIP: 3, PASS: 4 };

// ── Helpers ───────────────────────────────────────────────────────────────────

function normalizeInput(input: string): string {
  let clean = input.trim();
  if (!clean) return '';
  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean}`;
  }
  return clean;
}

function verdictLine(
  combined: number,
  totalPass: number,
  totalFail: number,
  totalWarn: number,
  total: number,
): string {
  if (totalFail === 0 && totalWarn <= Math.max(1, Math.floor(total * 0.15))) {
    return 'Strong conformance. The design holds to its contract across all four engines.';
  }
  if (totalFail > 0) {
    return `${totalFail} failed ${totalFail === 1 ? 'check' : 'checks'} across 4 engines.`;
  }
  return `No failed checks across 4 engines. ${statusCount('WARN', totalWarn)}.`;
}

// ── History (lightweight localStorage, separate namespace from score-form) ───

type VerifyHistoryEntry = {
  url: string;
  score: number;
  grade: string;
  scoredAt: string;
  prevScore?: number;
};

const HISTORY_KEY = 'designesy.verify.history.v1';
const HISTORY_MAX = 5;
const HISTORY_RETENTION = 90 * 24 * 60 * 60 * 1000; // 90 days

function readHistory(): VerifyHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as VerifyHistoryEntry[];
    if (!Array.isArray(parsed)) return [];
    const cutoff = Date.now() - HISTORY_RETENTION;
    return parsed.filter(
      (e) => Number.isFinite(Date.parse(e.scoredAt)) && Date.parse(e.scoredAt) >= cutoff,
    );
  } catch {
    return [];
  }
}

function saveHistory(url: string, score: number, grade: string): VerifyHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  const entry: VerifyHistoryEntry = {
    url,
    score: Math.round(score * 10) / 10,
    grade,
    scoredAt: new Date().toISOString(),
  };
  const current = readHistory();
  const prior = current.find((e) => e.url === url);
  if (prior && prior.score !== entry.score) entry.prevScore = prior.score;
  const withoutDupes = current.filter((e) => e.url !== url);
  const next = [entry, ...withoutDupes].slice(0, HISTORY_MAX);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    /* quota exceeded or storage disabled — silent no-op */
  }
  return next;
}

function clearHistoryFn(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    /* noop */
  }
}

function relativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '';
  const diffMs = Date.now() - ts;
  if (diffMs < 0) return 'just now';
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  const wk = Math.floor(day / 7);
  if (wk < 8) return `${wk}w ago`;
  return `${Math.floor(day / 30)}mo ago`;
}

function truncateUrl(url: string, maxLen = 48): string {
  const clean = url.replace(/^https?:\/\//i, '');
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 1) + '…';
}

// ── EngineTile (clickable engine summary — doubles as a tab) ──────────────────
//
// Replaces the old EngineCard that hijacked .score-filter-tab (a pill class)
// with inline column overrides. This uses the new .score-engine-tile class —
// a proper left-aligned tile with a 2px top accent bar (not left-border, which
// is the #1 AI-tell per the 2026 design research).

function EngineTile({
  label,
  checkCount,
  result,
  active,
  onClick,
}: {
  label: string;
  checkCount: string;
  result: SubEngineResult | null;
  active: boolean;
  onClick: () => void;
}) {
  const ok = result?.ok && typeof result.score === 'number';
  const score = ok ? result.score! : 0;
  const grade = ok ? result.grade || 'F' : '–';
  const warn = result?.warn || 0;
  const fail = result?.fail || 0;
  // What needs attention, as the category lines say it; "All passed" if nothing.
  const attention = [fail ? statusCount('FAIL', fail) : '', warn ? statusCount('WARN', warn) : ''].filter(Boolean).join(' · ') || 'All passed';

  return (
    <button
      type="button"
      className={`score-engine-tile ${active ? 'is-active' : ''}`}
      onClick={onClick}
      aria-selected={active}
      role="tab"
      data-grade={ok ? grade.toLowerCase() : undefined}
      // Named by what it shows (WCAG 2.5.3, Label in Name): an aria-label that
      // read "grade D, 67.9 out of 100" beside the tile's "D 67.9/100" fails
      // axe-core 4.14 once a run lands. Chrome puts a space between the
      // tile's flex items, so the name reads "Contract score (45) D 67.9/100
      // 7 failed · 18 need work".
    >
      <span className="score-engine-tile-head">
        <span className="score-engine-tile-label">{label}</span>
        <span className="score-engine-tile-count">{checkCount}</span>
      </span>
      {ok ? (
        <>
          <span className="score-engine-tile-grade">
            {grade}
            <span className="score-engine-tile-score">
              {` ${fmtScore(score)}`}
              <small>/100</small>
            </span>
          </span>
          <span className="score-engine-tile-pwf">{attention}</span>
        </>
      ) : (
        <span className="score-engine-tile-grade is-empty">
          {result?.error ? 'Failed' : <><span aria-hidden="true">–</span><span className="sr-only">Not measured</span></>}
        </span>
      )}
    </button>
  );
}

// ── VerifyForm ────────────────────────────────────────────────────────────────

export function VerifyForm({
  initialUrl = '',
  view,
  blocks,
}: {
  initialUrl?: string;
  view: RegistryView;
  blocks: EngineBlock[];
}) {
  const [status, setStatus] = useState<Status>('idle');
  const [url, setUrl] = useState(initialUrl);
  const [reportResult, setReportResult] = useState<ReportResponse | null>(null);
  const [guardrailsResult, setGuardrailsResult] =
    useState<GuardrailsResponse | null>(null);
  const [scoredUrl, setScoredUrl] = useState('');
  const [activeEngine, setActiveEngine] = useState<Engine>('score');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [history, setHistory] = useState<VerifyHistoryEntry[]>([]);
  const [historyCleared, setHistoryCleared] = useState(false);
  const [delta, setDelta] = useState<number | null>(null);
  const [activeBundleTab, setActiveBundleTab] = useState('tokens');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  // The status filter and the guardrails bundle tabs are segmented strips;
  // the pill behind the selected one is measured as on the score form.
  const filterSegmentedRef = useRef<HTMLDivElement>(null);
  const bundleTabsRef = useRef<HTMLDivElement>(null);
  // The URL of the last run, for "Try again" on a failure.
  const lastTarget = useRef('');
  // The failure notice under the URL bar, and its reason, which takes focus.
  const noticeRef = useRef<HTMLDivElement>(null);
  const noticeMsgRef = useRef<HTMLParagraphElement>(null);

  // Load history on mount (client-only, SSR-safe).
  useEffect(() => {
    setHistory(readHistory());
  }, []);

  // Auto-run on mount when deep-linked via ?url=.
  //
  // Two sources for the deep-link URL:
  //   1. `initialUrl` prop — passed by the homepage ScoreForm (which gets it
  //      from its own searchParams, since the homepage is a separate route).
  //   2. `window.location.search` — the /score route's own ?url= param. The
  //      /score page is now fully static (prerendered at CDN edge), so it
  //      can't pass searchParams to this component at render time. Instead
  //      we read the URL bar on mount. This is the same pattern the component
  //      already used — the useEffect fires on mount either way.
  useEffect(() => {
    let deepLink = initialUrl;
    if (!deepLink && typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      deepLink = params.get('url') || '';
    }
    const clean = normalizeInput(deepLink);
    if (clean) {
      setUrl(deepLink);
      void runVerify(clean);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A failed run is said where the visitor is looking. The notice sits under
  // the URL bar; under the instrument it was 1,100px below the fold on a
  // phone (live audit 2026-10-11, V04; R19 of 2026-10-10). It comes into view
  // (smoothly unless reduced motion is asked for) and its reason takes focus,
  // so a keyboard or screen-reader visitor lands on it; the instrument's
  // polite line still announces the stop with the same reason.
  // Focus moves only while it is still in the form or on the page body: a
  // visitor who went elsewhere (the palette, the menu) is left there.
  useEffect(() => {
    if (status !== 'error') return;
    const active = document.activeElement;
    const stillHere = !active || active === document.body || !!active.closest('.score-form');
    if (!stillHere) return;
    // Moves the page only when the notice is not wholly on screen under the
    // sticky bar: on a wide screen, or a phone opened on a shared link, it
    // already is, and the page stays where it was.
    const land = () => {
      const el = noticeRef.current;
      if (!el) return;
      const clear = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const r = el.getBoundingClientRect();
      if (r.top >= clear - 1 && r.bottom <= window.innerHeight) return;
      bringIntoView(el);
    };
    const frame = requestAnimationFrame(() => {
      land();
      noticeMsgRef.current?.focus({ preventScroll: true });
    });
    // A run's start brings the instrument into view on a phone; a scroll still
    // moving can carry the notice past the top, so look once more after it.
    const settle = window.setTimeout(land, 700);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
    };
  }, [status]);

  async function runVerify(targetUrl: string) {
    if (status === 'loading') return;
    if (!targetUrl) return;

    setStatus('loading');
    lastTarget.current = targetUrl;
    setReportResult(null);
    setGuardrailsResult(null);
    setExpandedId(null);
    setFilterStatus('ALL');
    setSearchQuery('');
    setActiveEngine('score');
    setDelta(null);

    // Fire both APIs in parallel — report synthesizes score+drift+readiness,
    // guardrails is the 4th engine. Each can independently succeed or fail.
    const [reportResp, guardrailsResp] = await Promise.allSettled([
      fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
      }),
      fetch('/api/guardrails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
      }),
    ]);

    let report: ReportResponse | null = null;
    let guardrails: GuardrailsResponse | null = null;

    // A request that never connected, or an answer that is not the engine's
    // JSON (a server error page), is said in plain words (verdict.ts); an
    // engine's own reason, when it gives one, is kept as it is.
    if (reportResp.status === 'fulfilled') {
      try {
        report = (await reportResp.value.json()) as ReportResponse;
      } catch {
        report = { ok: false, error: runStopped(reportResp.value.status) };
      }
    } else {
      report = { ok: false, error: RUN_UNREACHABLE };
    }

    if (guardrailsResp.status === 'fulfilled') {
      try {
        guardrails = (await guardrailsResp.value.json()) as GuardrailsResponse;
      } catch {
        guardrails = { ok: false, error: runStopped(guardrailsResp.value.status) };
      }
    } else {
      guardrails = { ok: false, error: RUN_UNREACHABLE };
    }

    // Both failed, or the page itself could not be read → error state. An
    // unreachable page is never graded, not even from the guardrails engine
    // alone: the notice carries the reason instead.
    if (report?.unreachable || (!report?.ok && !guardrails?.ok)) {
      setStatus('error');
      setReportResult(report);
      setGuardrailsResult(guardrails);
      return;
    }

    setStatus('ok');
    setScoredUrl(targetUrl);
    setReportResult(report);
    setGuardrailsResult(guardrails);

    // Save to history using the combined score (or guardrails score if
    // report failed but guardrails succeeded).
    const compositeScore = report?.ok
      ? report.compositeScore
      : guardrails?.score;
    const compositeGrade = report?.ok
      ? report.compositeGrade
      : guardrails?.grade;
    if (typeof compositeScore === 'number' && typeof compositeGrade === 'string') {
      const next = saveHistory(targetUrl, compositeScore, compositeGrade);
      setHistory(next);
      setHistoryCleared(false);
      const mine = next.find((e) => e.url === targetUrl);
      if (mine && typeof mine.prevScore === 'number') {
        setDelta(
          Math.round((compositeScore - mine.prevScore) * 10) / 10,
        );
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await runVerify(normalizeInput(url));
  }

  // Get the checks for the active engine.
  const activeChecks = useMemo(() => {
    if (activeEngine === 'score') return reportResult?.score?.checks || [];
    if (activeEngine === 'drift') return reportResult?.drift?.checks || [];
    if (activeEngine === 'readiness')
      return reportResult?.readiness?.checks || [];
    if (activeEngine === 'guardrails') return guardrailsResult?.checks || [];
    return [];
  }, [activeEngine, reportResult, guardrailsResult]);

  useSegmentIndicator(filterSegmentedRef, filterStatus, activeChecks);
  useSegmentIndicator(bundleTabsRef, activeBundleTab, guardrailsResult);

  const filteredChecks = useMemo(() => {
    return activeChecks
      .filter((c) => {
        if (filterStatus !== 'ALL' && c.status !== filterStatus) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          if (
            !c.id.toLowerCase().includes(q) &&
            !c.item.toLowerCase().includes(q) &&
            !c.detail.toLowerCase().includes(q)
          )
            return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Fail-first sort only when on "ALL" — surface what to fix first.
        if (filterStatus !== 'ALL') return 0;
        return (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
      });
  }, [activeChecks, filterStatus, searchQuery]);

  // Group filtered checks by status — FAIL / WARN / MANUAL / SKIP / PASS sections.
  // Each group is collapsible. FAIL is expanded by default (you need to see
  // what broke); PASS is collapsed by default (it's noise when you're fixing).
  // MANUAL is expanded by default (actionable — run the audit to resolve).
  // SKIP (N/A) is collapsed by default (nothing to do — convention not met).
  const groupedChecks = useMemo(() => {
    const groups: { status: FilterStatus; checks: CheckResult[] }[] = [];
    const order: FilterStatus[] = ['FAIL', 'WARN', 'MANUAL', 'SKIP', 'PASS'];
    for (const s of order) {
      const checks = filteredChecks.filter((c) => c.status === s);
      if (checks.length > 0) groups.push({ status: s, checks });
    }
    return groups;
  }, [filteredChecks]);

  function isGroupCollapsed(status: FilterStatus): boolean {
    // PASS and SKIP (N/A) collapse by default — PASS is confirmation noise,
    // N/A means "convention not met, nothing to do." Everything else is
    // expanded by default so you see what needs attention.
    const key = `${activeEngine}:${status}`;
    if (key in collapsedGroups) return collapsedGroups[key];
    return status === 'PASS' || status === 'SKIP';
  }

  function toggleGroup(status: FilterStatus) {
    const key = `${activeEngine}:${status}`;
    setCollapsedGroups((prev) => ({
      ...prev,
      [key]: !isGroupCollapsed(status),
    }));
  }

  // Active engine result (for the note line below the feed).
  const activeEngineResult: SubEngineResult | null = useMemo(() => {
    if (activeEngine === 'score') return reportResult?.score || null;
    if (activeEngine === 'drift') return reportResult?.drift || null;
    if (activeEngine === 'readiness')
      return reportResult?.readiness || null;
    if (activeEngine === 'guardrails') return guardrailsResult || null;
    return null;
  }, [activeEngine, reportResult, guardrailsResult]);

  // Score engine's slop/originality (only when score tab is active).
  const scoreData = reportResult?.score as ScoreEngineResult | undefined;

  function copyReceipt() {
    if (!reportResult && !guardrailsResult) return;
    const lines = [
      `# Designesy Unified Verification Receipt`,
      `Site: ${scoredUrl}`,
      `Assessed: ${new Date().toISOString()}`,
    ];
    if (reportResult?.ok) {
      lines.push(
        ``,
        `## Combined score`,
        `Grade: ${reportResult.compositeGrade}, ${typeof reportResult.compositeScore === 'number' ? fmtScore(reportResult.compositeScore) : '–'} /100`,
        `Formula: contract score × 0.5 + drift × 0.3 + readiness × 0.2`,
        `Totals: ${[
          statusCount('PASS', reportResult.totalPass || 0),
          statusCount('WARN', reportResult.totalWarn || 0),
          statusCount('FAIL', reportResult.totalFail || 0),
          statusCount('MANUAL', reportResult.totalManual || 0),
          statusCount('SKIP', reportResult.totalSkip || 0),
        ].join(' · ')}, of ${reportResult.totalChecks || 0} checks`,
      );
    }
    const engines: [string, SubEngineResult | null | undefined][] = [
      [`Contract score (${ENGINE_CHECK_COUNT} checks)`, reportResult?.score],
      ['Drift (12 checks)', reportResult?.drift],
      ['Readiness (10 checks)', reportResult?.readiness],
      ['Guardrails (6 checks)', guardrailsResult],
    ];
    for (const [label, res] of engines) {
      if (res?.ok && typeof res.score === 'number') {
        lines.push(
          ``,
          `## ${label}`,
          `Grade: ${res.grade}, ${fmtScore(res.score)} /100 · ${statusCount('PASS', res.pass || 0)} · ${statusCount('WARN', res.warn || 0)} · ${statusCount('FAIL', res.fail || 0)}`,
        );
      }
    }
    if (activeChecks.length > 0) {
      lines.push(``, `## ${activeEngine} checks`);
      for (const c of activeChecks) {
        lines.push(`[${c.status}] ${c.id}: ${c.item}: ${c.detail}`);
      }
    }
    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const shareUrl =
    typeof window !== 'undefined' && scoredUrl
      ? `${window.location.origin}/score?url=${encodeURIComponent(scoredUrl)}`
      : '';

  function copyShareLink() {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2500);
  }

  function handleClearHistory() {
    clearHistoryFn();
    setHistory([]);
    setHistoryCleared(true);
    setTimeout(() => setHistoryCleared(false), 2500);
  }

  // Bundle tab content for guardrails.
  const bundle = guardrailsResult?.bundle;
  function getBundleContent(tab: string): string {
    if (!bundle) return '';
    switch (tab) {
      case 'tokens':
        return JSON.stringify(bundle.tokens, null, 2);
      case 'lintConfig':
        return JSON.stringify(bundle.lintConfig, null, 2);
      case 'agentRules':
        return bundle.agentRules || '';
      case 'componentContract':
        return JSON.stringify(bundle.componentContract, null, 2);
      case 'antiPatterns':
        return JSON.stringify(bundle.antiPatterns, null, 2);
      case 'designMd':
        return bundle.designMd || '';
      default:
        return '';
    }
  }

  const bundleTabs = [
    { id: 'tokens', label: 'Tokens (DTCG)' },
    { id: 'lintConfig', label: 'Stylelint' },
    { id: 'agentRules', label: 'Agent Rules' },
    { id: 'componentContract', label: 'Components' },
    { id: 'antiPatterns', label: 'Anti-Patterns' },
    ...(bundle?.designMd ? [{ id: 'designMd', label: 'DESIGN.md' }] : []),
  ];

  // The instrument: four engines' registries as cells, lit by this run.
  const phase: Phase =
    status === 'loading' ? 'running' : status === 'ok' ? 'done' : status === 'error' ? 'error' : 'idle';
  // Why a run stopped: drawn in the notice card, and read by the instrument's
  // live line, which already announces the stop.
  const failure =
    reportResult?.error ||
    guardrailsResult?.error ||
    'All engines failed. Check that the URL is correct and publicly accessible.';
  const outcomes = toOutcomes([
    ...(reportResult?.score?.checks ?? []),
    ...(reportResult?.drift?.checks ?? []),
    ...(reportResult?.readiness?.checks ?? []),
    ...(guardrailsResult?.checks ?? []),
  ]);
  // What each engine asks, read under its own register in the face (it was a
  // list in the side pane, apart from the rows it described).
  const asks: Record<string, string> = {
    score: `Does the page keep the ${CONTRACT_VERSION} contract: tokens, type, motion, color, access, identity?`,
    drift: 'Do its tokens resolve, and do its values still cluster on a scale?',
    readiness: 'What can an agent read about the system before it builds?',
    guardrails: 'Can its tokens become a build contract an agent follows?',
  };
  const liveBlocks = blocks.map((b) => ({
    ...b,
    asks: asks[b.key],
    score:
      b.key === 'guardrails'
        ? guardrailsResult?.score
        : (reportResult?.[b.key as 'score' | 'drift' | 'readiness'] as SubEngineResult | undefined)?.score,
  }));

  // A cell opens its check: switch to that engine, clear filters, open the
  // card's group and the card, then bring it into view.
  function openCheck(id: string) {
    const owner = blocks.find((b) => b.ids.includes(id));
    if (!owner) return;
    const engine = owner.key as Engine;
    const st = outcomes[id]?.status;
    setActiveEngine(engine);
    setFilterStatus('ALL');
    setSearchQuery('');
    if (st) setCollapsedGroups((prev) => ({ ...prev, [`${engine}:${st}`]: false }));
    setExpandedId(id);
    window.setTimeout(() => {
      document.getElementById(`vf-${id}`)?.scrollIntoView({
        block: 'center',
        behavior: isCalm() ? 'auto' : 'smooth',
      });
    }, 80);
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="score-form eg-bench eg-dash">
      <EngineBar
        fields={[{ value: url, onChange: setUrl, label: 'Site URL to verify', placeholder: 'Any URL, like stripe.com' }]}
        onSubmit={() => runVerify(normalizeInput(url))}
        busy={status === 'loading'}
        go="Run all four"
        goBusy="Running"
        buoyant
        hideArrow
        starters={['stripe.com', 'linear.app', 'designesy.org']}
        note="No login. The four engines fire in parallel and each fetches the page itself."
      />

      {/* Error state, directly under the URL bar at every width. Not a live
          region: the instrument's live line, mounted since the page loaded,
          announces the stop with this reason, so a role here would read the
          failure twice (WCAG 4.1.3). Its reason takes focus (the effect
          above), which reads it to a screen reader where focus lands. */}
      {status === 'error' && (
        <div className="score-error-card" ref={noticeRef}>
          <span className="score-error-icon" aria-hidden="true">
            {/* v2.1 error: its point a neutral hub dot, the colour from .score-error-icon. */}
            <BrandIcon name="error" size={20} />
          </span>
          <div className="score-error-body">
            <div>
              <p className="score-error-title">No result</p>
              <p className="score-error-msg" tabIndex={-1} ref={noticeMsgRef}>
                {failure}
              </p>
            </div>
            <button
              type="button"
              className="score-action-btn score-error-retry"
              onClick={() => void runVerify(lastTarget.current || normalizeInput(url))}
              data-cuelume-press="tick"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      <Instrument
        name="Four engines"
        registry={view}
        face="engines"
        engines={liveBlocks}
        ignite
        phase={phase}
        target={(status === 'loading' ? normalizeInput(url) : scoredUrl).replace(/^https?:\/\//i, '').replace(/\/$/, '')}
        outcomes={outcomes}
        verdict={
          status === 'ok' && reportResult?.ok && typeof reportResult.compositeScore === 'number'
            ? {
                score: reportResult.compositeScore,
                grade: reportResult.compositeGrade || 'F',
                pass: reportResult.totalPass || 0,
                warn: reportResult.totalWarn || 0,
                fail: reportResult.totalFail || 0,
                skip: reportResult.totalSkip || 0,
                manual: reportResult.totalManual || 0,
                total: reportResult.totalChecks || 0,
              }
            : status === 'ok' && guardrailsResult?.ok
              ? {
                  score: guardrailsResult.score || 0,
                  grade: guardrailsResult.grade || 'F',
                  pass: guardrailsResult.pass || 0,
                  warn: guardrailsResult.warn || 0,
                  fail: guardrailsResult.fail || 0,
                  total: guardrailsResult.total || 0,
                }
              : null
        }
        error={
          <>
            <p><b>No engine returned a result.</b></p>
            <p>{reportResult?.error || guardrailsResult?.error || 'Check the URL and run it again.'}</p>
          </>
        }
        errorText={failure}
        scoring="four engines in parallel · guardrails reports apart"
        verdictLabel="Combined score"
        verdictNote="Contract, drift and readiness together; guardrails reports beside it."
        restNote="Run a URL and all four engines light at once. Point at any cell to read the check behind it."
        restSide={
          <>
            <span className="eg-label">Ready to verify</span>
            <p className="eg-ready-title">
              Enter any public URL above or pick a live site to light all {view.checks.length} checks across four engines.
            </p>
            <GradeScale />
            <div className="eg-ready-starters" role="group" aria-label="Sample sites to score">
              {(['stripe.com', 'linear.app', 'designesy.org'] as const).map((host) => (
                <button
                  key={host}
                  type="button"
                  className="eg-ready-chip"
                  disabled={status === 'loading'}
                  onClick={() => {
                    setUrl(host);
                    void runVerify(normalizeInput(host));
                  }}
                  data-cuelume-hover="tick"
                  data-cuelume-press="tick"
                >
                  <span className="sr-only">Score </span>
                  {host}
                </button>
              ))}
            </div>
            <div className="eg-ref">
              <span className="eg-label">What the combined score weighs</span>
              <dl className="eg-ref-rows">
                <div><dt>Contract score</dt><dd>50%</dd></div>
                <div><dt>Drift radar</dt><dd>30%</dd></div>
                <div><dt>AI readiness</dt><dd>20%</dd></div>
                <div><dt>Guardrails</dt><dd>reports on its own</dd></div>
              </dl>
            </div>
          </>
        }
        onOpen={openCheck}
      />

      {/* OK state — the unified dashboard */}
      {status === 'ok' && (reportResult?.ok || guardrailsResult?.ok) && (
        <div className="score-results">
          {/* Combined score card: grade, combined score, formula, totals */}
          {reportResult?.ok &&
            typeof reportResult.compositeScore === 'number' && (
              <div
                className={`score-hero-card is-${reportResult.compositeGrade?.toLowerCase()}`}
              >
                <p className="score-verdict-line">
                  {verdictLine(
                    reportResult.compositeScore,
                    reportResult.totalPass || 0,
                    reportResult.totalFail || 0,
                    reportResult.totalWarn || 0,
                    reportResult.totalChecks || 0,
                  )}
                </p>

                <div className="score-hero-meta">
                  {delta !== null && delta !== 0 && (
                    <span
                      className={`score-delta-chip ${delta > 0 ? 'is-up' : 'is-down'}`}
                      title="Change against your previous combined score for this site"
                    >
                      {delta > 0 ? '▲' : '▼'} {delta > 0 ? '+' : ''}
                      {delta} since your last run
                    </span>
                  )}
                  <div className="score-site-url">
                    <span className="score-url-dot" />
                    <a
                      href={scoredUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="score-url-link"
                      title={`Open ${scoredUrl} in a new tab`}
                    >
                      {scoredUrl.replace(/^https?:\/\//i, '')}
                    </a>
                    <span className="score-url-time">
                      {new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC
                    </span>
                  </div>
                </div>

                {/* Actions — ordered by natural next-step priority.
                    Open site is first (most common desire after scoring),
                    then copy receipt, then share/deep-link actions. */}
                <div className="score-hero-actions">
                  <a
                    href={scoredUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="score-action-btn score-open-site-btn"
                    data-cuelume-press="tick"
                    title={`Open ${scoredUrl} in a new tab`}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                    Open site
                  </a>
                  <button
                    type="button"
                    onClick={() => runVerify(scoredUrl)}
                    className="score-action-btn"
                    data-cuelume-press="tick"
                    title="Re-run all 4 engines against this URL"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="23 4 23 10 17 10" />
                      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                    </svg>
                    Re-run
                  </button>
                  <button
                    type="button"
                    onClick={copyReceipt}
                    className="score-action-btn"
                    data-cuelume-press="tick"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                    {copied ? 'Receipt copied' : 'Copy receipt'}
                  </button>
                  <a
                    href={`/report?url=${encodeURIComponent(scoredUrl)}`}
                    className="score-action-btn"
                    data-cuelume-press="tick"
                    title="Open the full synthesis report: 8 synthesis checks, MCP App, export."
                  >
                    Open /report →
                  </a>
                  <button
                    type="button"
                    onClick={copyShareLink}
                    className="score-action-btn score-share-btn"
                    data-cuelume-press="tick"
                    disabled={!shareUrl}
                    title="Copy the shareable link"
                  >
                    <BrandIcon name="share" size={14} />
                    {linkCopied ? 'Link copied' : 'Copy link'}
                  </button>
                  {shareUrl && (
                    <a
                      href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                        `Designesy combined score: Grade ${reportResult.compositeGrade}, ${fmtScore(reportResult.compositeScore)} /100 for ${scoredUrl}`,
                      )}&url=${encodeURIComponent(shareUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="score-action-btn score-share-btn"
                      data-cuelume-press="tick"
                      title="Share on X"
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                      Share on X
                    </a>
                  )}
                </div>
              </div>
            )}

          {/* Engine tiles row — 4 clickable tiles that double as the tablist.
              ARIA tablist: the first proper tablist in the codebase.
              Uses a responsive grid (not a flex row) so tiles wrap cleanly. */}
          <div
            className="score-engine-grid"
            role="tablist"
            aria-label="Verification engines"
          >
            <EngineTile
              label="Contract score"
              checkCount={`(${ENGINE_CHECK_COUNT})`}
              result={reportResult?.score || null}
              active={activeEngine === 'score'}
              onClick={() => {
                setActiveEngine('score');
                setExpandedId(null);
                setCollapsedGroups({});
              }}
            />
            <EngineTile
              label="Drift"
              checkCount="(12)"
              result={reportResult?.drift || null}
              active={activeEngine === 'drift'}
              onClick={() => {
                setActiveEngine('drift');
                setExpandedId(null);
                setCollapsedGroups({});
              }}
            />
            <EngineTile
              label="Readiness"
              checkCount="(10)"
              result={reportResult?.readiness || null}
              active={activeEngine === 'readiness'}
              onClick={() => {
                setActiveEngine('readiness');
                setExpandedId(null);
                setCollapsedGroups({});
              }}
            />
            <EngineTile
              label="Guardrails"
              checkCount="(6)"
              result={guardrailsResult || null}
              active={activeEngine === 'guardrails'}
              onClick={() => {
                setActiveEngine('guardrails');
                setExpandedId(null);
                setCollapsedGroups({});
              }}
            />
          </div>

          {/* Score tab extras — slop + originality signals.
              The report API carries the full score JSON (slop, originality,
              categoryScores) through the score sub-engine result. */}
          {activeEngine === 'score' &&
            scoreData &&
            ((scoreData.originality &&
              scoreData.originality.signals.length > 0) ||
              (scoreData.slop && scoreData.slop.findings.length > 0)) && (
              <div className="score-signals-card">
                <div className="score-signals-head">
                  <span className="score-signals-eyebrow">
                    Craft signals &amp; anti-slop audit
                  </span>
                  <span className="score-signals-net">
                    {scoreData.originality &&
                      scoreData.originality.points > 0 && (
                        <span className="score-signals-net-pos">
                          +{scoreData.originality.points}
                        </span>
                      )}
                    {scoreData.slop && scoreData.slop.total > 0 && (
                      <span className="score-signals-net-neg">
                        −{scoreData.slop.total}
                      </span>
                    )}
                  </span>
                </div>

                {scoreData.originality &&
                  scoreData.originality.signals.length > 0 && (
                    <div className="score-signals-group">
                      <p className="score-signals-group-title is-originality">
                        Originality: positive craft signals
                        <span className="score-signals-group-chip">
                          +{scoreData.originality.points}pt
                          {scoreData.originality.points !== 1 ? 's' : ''}
                          {scoreData.originality.slopGateApplied
                            ? ' · slop-gated ×0.5'
                            : ''}
                        </span>
                      </p>
                      <ul className="score-signals-list">
                        {scoreData.originality.signals.map((s) => (
                          <li
                            key={s.id}
                            className="score-signal-row is-originality"
                          >
                            <span className="score-signal-points">
                              +{s.points}
                            </span>
                            <span className="score-signal-body">
                              <span className="score-signal-label">
                                {s.label}
                              </span>
                              <span className="score-signal-evidence">
                                {s.evidence}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                {scoreData.slop && scoreData.slop.findings.length > 0 && (
                  <div className="score-signals-group">
                    <p className="score-signals-group-title is-slop">
                      Anti-slop: generic/template patterns
                      <span className="score-signals-group-chip is-neg">
                        −{scoreData.slop.total}pt
                        {scoreData.slop.total !== 1 ? 's' : ''}
                      </span>
                    </p>
                    <ul className="score-signals-list">
                      {scoreData.slop.findings.map((f) => {
                        // As on the score form: names and values read as they
                        // are; a declaration block from minified CSS is said
                        // in words, the block itself one disclosure away.
                        const ev = readEvidence((f.evidence || []).slice(0, 3));
                        return (
                          <li key={f.id} className="score-signal-row is-slop">
                            <span className="score-signal-points is-neg">−{f.deduction}</span>
                            <div className="score-signal-body">
                              <span className="score-signal-label">{f.label}</span>
                              {ev.plain.length > 0 && (
                                <span className="score-signal-evidence">{ev.plain.join(' · ')}</span>
                              )}
                              {ev.raw.length > 0 && (
                                <>
                                  <span className="score-signal-evidence">{ev.summary}</span>
                                  <details className="score-signal-raw">
                                    <summary>{ev.raw.length === 1 ? 'Show the CSS rule' : `Show the ${ev.raw.length} CSS rules`}</summary>
                                    {ev.raw.map((block, i) => (
                                      <code key={i} className="score-signal-code">{block}</code>
                                    ))}
                                  </details>
                                </>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}

          {/* Guardrails tab extras — bundle output (tabbed code block).
              Rendered below the checks feed, not above — checks come first
              (consistent with other tabs), bundle is the bonus section. */}
          {activeEngine === 'guardrails' &&
            guardrailsResult?.ok &&
            bundle && (
              <div className="score-controls-card">
                <div
                  className="score-filter-segmented"
                  ref={bundleTabsRef}
                  role="tablist"
                  aria-label="Guardrails bundle sections"
                >
                  {bundleTabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`score-filter-tab ${activeBundleTab === tab.id ? 'is-active' : ''}`}
                      onClick={() => setActiveBundleTab(tab.id)}
                      aria-selected={activeBundleTab === tab.id}
                      role="tab"
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <CopyPrompt label={`${activeBundleTab} bundle`}>
                  {getBundleContent(activeBundleTab)}
                </CopyPrompt>
              </div>
            )}

          {/* Filter + search controls */}
          <div className="score-controls-card">
            <div
              className="score-filter-segmented"
              ref={filterSegmentedRef}
              role="group"
              aria-label="Filter checks by status"
            >
              <button
                type="button"
                className={`score-filter-tab ${filterStatus === 'ALL' ? 'is-active' : ''}`}
                onClick={() => setFilterStatus('ALL')}
                aria-pressed={filterStatus === 'ALL'}
              >
                All <span className="score-tab-count">{activeChecks.length}</span>
              </button>
              <button
                type="button"
                className={`score-filter-tab is-pass ${filterStatus === 'PASS' ? 'is-active' : ''}`}
                onClick={() => setFilterStatus('PASS')}
                aria-pressed={filterStatus === 'PASS'}
              >
                {`${STATUS_LABEL.PASS} `}
                <span className="score-tab-count">
                  {activeChecks.filter((c) => c.status === 'PASS').length}
                </span>
              </button>
              {activeChecks.some((c) => c.status === 'FAIL') && (
                <button
                  type="button"
                  className={`score-filter-tab is-fail ${filterStatus === 'FAIL' ? 'is-active' : ''}`}
                  onClick={() => setFilterStatus('FAIL')}
                  aria-pressed={filterStatus === 'FAIL'}
                >
                  {`${STATUS_LABEL.FAIL} `}
                  <span className="score-tab-count">
                    {activeChecks.filter((c) => c.status === 'FAIL').length}
                  </span>
                </button>
              )}
              {activeChecks.some((c) => c.status === 'WARN') && (
                <button
                  type="button"
                  className={`score-filter-tab is-warn ${filterStatus === 'WARN' ? 'is-active' : ''}`}
                  onClick={() => setFilterStatus('WARN')}
                  aria-pressed={filterStatus === 'WARN'}
                >
                  {`${STATUS_LABEL.WARN} `}
                  <span className="score-tab-count">
                    {activeChecks.filter((c) => c.status === 'WARN').length}
                  </span>
                </button>
              )}
              {activeChecks.some((c) => c.status === 'MANUAL') && (
                <button
                  type="button"
                  className={`score-filter-tab is-manual ${filterStatus === 'MANUAL' ? 'is-active' : ''}`}
                  onClick={() => setFilterStatus('MANUAL')}
                  aria-pressed={filterStatus === 'MANUAL'}
                >
                  {`${STATUS_LABEL.MANUAL} `}
                  <span className="score-tab-count">
                    {activeChecks.filter((c) => c.status === 'MANUAL').length}
                  </span>
                </button>
              )}
              {activeChecks.some((c) => c.status === 'SKIP') && (
                <button
                  type="button"
                  className={`score-filter-tab is-skip ${filterStatus === 'SKIP' ? 'is-active' : ''}`}
                  onClick={() => setFilterStatus('SKIP')}
                  aria-pressed={filterStatus === 'SKIP'}
                >
                  {`${STATUS_LABEL.SKIP} `}
                  <span className="score-tab-count">
                    {activeChecks.filter((c) => c.status === 'SKIP').length}
                  </span>
                </button>
              )}
            </div>

            <div className="score-search-wrapper">
              <span className="score-search-icon">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <input
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="score-search-input"
                placeholder={`Search ${activeChecks.length} ${activeEngine} checks…`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Check cards feed — grouped by status (FAIL/WARN/SKIP/PASS),
              each group collapsible. FAIL expanded by default; PASS collapsed.
              This mirrors Lighthouse's Passed/Failed/Manual/NA bucketing. */}
          <div className="score-cards-feed">
            {/* The list's own heading, so each card's title (an h3) sits one
                level under it on every page that shows a result: on the
                platform pages an auto-run put h4 titles straight under the h1. */}
            <h2 className="sr-only">Checks</h2>
            {filteredChecks.length === 0 ? (
              <div className="score-empty-feed">
                <p className="score-empty-title">No matching checks</p>
                <p className="score-empty-desc">
                  Try adjusting your search query or status filter.
                </p>
                <button
                  type="button"
                  className="score-action-btn"
                  onClick={() => {
                    setFilterStatus('ALL');
                    setSearchQuery('');
                  }}
                >
                  Reset filters
                </button>
              </div>
            ) : (
              groupedChecks.map((group) => {
                const collapsed = isGroupCollapsed(group.status);
                const statusLower = group.status.toLowerCase();
                return (
                  <div
                    key={group.status}
                    className={`score-check-group is-${statusLower}`}
                  >
                    <button
                      type="button"
                      className="score-check-group-header"
                      onClick={() => toggleGroup(group.status)}
                      aria-expanded={!collapsed}
                      aria-controls={`group-${activeEngine}-${group.status}`}
                    >
                      <span
                        className={`score-check-group-dot is-${statusLower}`}
                        aria-hidden="true"
                      />
                      <span className="score-check-group-label">
                        {STATUS_GROUP[group.status]}
                      </span>
                      <span className="score-check-group-count">
                        {group.checks.length}
                      </span>
                      {/* v2.1 chevron (drawn pointing right): right when collapsed, down when open. */}
                      <BrandIcon
                        name="chevron"
                        size={14}
                        className="score-check-group-chevron"
                        style={{
                          transform: collapsed ? 'rotate(0deg)' : 'rotate(90deg)',
                          transition: 'transform 0.2s var(--ease-out)',
                        }}
                      />
                    </button>
                    {!collapsed && (
                      <div
                        id={`group-${activeEngine}-${group.status}`}
                        className="score-check-group-body"
                      >
                        {group.checks.map((check, idx) => {
                          const isExpanded = expandedId === check.id;
                          // A disclosure, as in score-form.tsx: the title is the
                          // button, named by the title alone, with aria-expanded
                          // and the drawer it controls; the whole row opens it.
                          const cardId = `vf-${check.id}`;
                          return (
                            <div
                              key={check.id}
                              id={cardId}
                              className={`score-card-item ${isExpanded ? 'is-expanded' : ''}`}
                              style={{ animationDelay: `${Math.min(idx * 40, 600)}ms` }}
                            >
                              <div className="score-card-main">
                                <div className="score-card-badge-group" id={`${cardId}-meta`}>
                                  <span
                                    className={`score-card-status-pill is-${check.status.toLowerCase()}`}
                                  >
                                    {STATUS_LABEL[check.status] || check.status}
                                  </span>
                                  <span className="score-card-id">{check.id}</span>
                                  {check.category && (
                                    <span className="score-card-cat">
                                      {categoryLabel(check.category)}
                                    </span>
                                  )}
                                </div>
                                <h3 className="score-card-title">
                                  <button
                                    type="button"
                                    className="score-card-toggle"
                                    aria-expanded={isExpanded}
                                    aria-controls={`${cardId}-body`}
                                    aria-describedby={`${cardId}-meta`}
                                    onClick={() => setExpandedId(isExpanded ? null : check.id)}
                                  >
                                    {check.item}
                                  </button>
                                </h3>
                              </div>

                              <span className="score-card-right" aria-hidden="true">
                                {/* v2.1 chevron (drawn pointing right): down, up when expanded. */}
                                <BrandIcon
                                  name="chevron"
                                  size={14}
                                  style={{
                                    transform: isExpanded ? 'rotate(270deg)' : 'rotate(90deg)',
                                    transition: 'transform 0.2s',
                                  }}
                                />
                              </span>

                              <div className="score-card-drawer" id={`${cardId}-body`} hidden={!isExpanded}>
                                <p className="score-drawer-heading">
                                  Technical finding
                                </p>
                                <p className="score-drawer-detail">{check.detail}</p>
                                {check.remediation &&
                                  (check.status === 'FAIL' ||
                                    check.status === 'WARN') && (
                                    <>
                                      <p className="score-drawer-heading score-drawer-remediation-heading">
                                        How to fix this
                                      </p>
                                      <p className="score-drawer-detail score-drawer-remediation">
                                        {check.remediation}
                                      </p>
                                    </>
                                  )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Note line */}
          <p className="score-note">
            {activeChecks.length} {activeEngine} checks ·{' '}
            {activeEngineResult?.ok
              ? `${activeEngineResult.grade} ${fmtScore(activeEngineResult.score ?? 0)} /100`
              : 'engine failed'}{' '}
            · Designesy design system contract {CONTRACT_VERSION}
            {scoreData?.a11yFloorApplied && (
              <span className="score-a11y-floor-notice">
                {' '}
                · Accessibility floor applied: score capped at C (70).
              </span>
            )}
            {scoreData?.hardFailCeilingApplied && (
              <span className="score-a11y-floor-notice">
                {' '}
                · Hard-fail ceiling:{' '}
                {scoreData.hardFailCeilingReason ||
                  'A critical check failed, capping the score.'}
              </span>
            )}
          </p>

          {/* The one quiet line after a free result: a person can go further. */}
          <ReviewPrompt />
        </div>
      )}

      {/* History — separate namespace from score-form's history */}
      {history.length > 0 && (
        <section
          className="score-history-panel"
          aria-label="Recent verifications"
        >
          <div className="score-history-head">
            <p className="score-history-title">Recent verifications</p>
            <button
              type="button"
              className="score-history-clear"
              onClick={handleClearHistory}
              data-cuelume-press="tick"
              aria-label="Clear recent verifications"
            >
              {historyCleared ? 'Cleared' : 'Clear'}
            </button>
          </div>
          <ul className="score-history-list">
            {history.map((entry) => (
              <li
                key={`${entry.url}-${entry.scoredAt}`}
                className={`score-history-item is-${entry.grade.toLowerCase()}`}
              >
                <div
                  className={`score-history-emblem is-${entry.grade.toLowerCase()}`}
                >
                  {entry.grade}
                </div>
                <div className="score-history-body">
                  <span
                    className="score-history-url"
                    title={entry.url}
                  >
                    {truncateUrl(entry.url)}
                  </span>
                  <span className="score-history-meta">
                    {fmtScore(entry.score)} /100 · {relativeTime(entry.scoredAt)}
                  </span>
                </div>
                <button
                  type="button"
                  className="score-history-rerun"
                  onClick={() => {
                    setUrl(entry.url);
                    void runVerify(entry.url);
                  }}
                  data-cuelume-hover="tick"
                  aria-label={`Re-verify ${truncateUrl(entry.url)}`}
                >
                  Re-verify
                </button>
              </li>
            ))}
          </ul>
          <p className="score-history-foot">
            Free tier keeps your last 5 verifications in this browser.{' '}
            <a href="/pricing" className="text-link">
              Continuity
            </a>{' '}
            adds 30-day server-side history + drift alerts.
          </p>
        </section>
      )}
    </div>
  );
}