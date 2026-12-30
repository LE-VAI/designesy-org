// v2026-07-25-clean-rewrite — no inline styles, CSS-class driven
// v2026-07-25-history — free-tier local score history (5 most-recent per browser)
'use client';

import { useState, useRef, useMemo, useEffect, type ReactNode, type RefObject } from 'react';
import {
  readScoreHistory,
  saveScore,
  clearScoreHistory,
  relativeTime,
  truncateUrl,
  type ScoreHistoryEntry,
} from '../lib/score-history';
import { ENGINE_CHECK_COUNT } from '../lib/check-definitions';
import { BASELINE_IDS } from '../lib/own-contract/baseline';
import { FIDELITY_DEFS } from '../lib/own-contract/formula';
import { EngineBar } from '../lib/engine/command-bar';
import { bringIntoView, userJustActed } from '../lib/engine/bring-into-view';
import { useSegmentIndicator } from '../lib/engine/use-segment-indicator';
import { playGradeReveal, playExtended } from '../lib/cuelume-extend';
import { ScoreSparkline } from '../lib/score-sparkline';
import { CONTRACT_VERSION } from '../lib/design-system-contract';
import {
  categoryChips,
  categoryOrder,
  categoryLabel,
  verdictLine,
  isEmptyRun,
  emptyRunReason,
  readEvidence,
  fmtScore,
  fmtCategory,
  scopeLabel,
  statusCount,
  statusCountWords,
  STATUS_LABEL,
  STATUS_GROUP,
  isNoContract,
  runStopped,
} from './verdict';
import { requestError, type ContractProblem } from './contract/copy';
import { ContractAttach, EMPTY_CONTRACT_DRAFT, attachedOf, contractPayload, type ContractDraft } from './contract-attach';
import { NoContractResult } from './no-contract-result';
import { SAMPLE_CONTRACT, SAMPLE_CONTRACT_URL } from './sample-contract';
import { ResultReadout, ResultScale, CategoryList } from './result-parts';
import { ScoreEmptyRun } from './score-empty-run';
import { ReviewPrompt } from '../lib/review-prompt';
import { BrandIcon } from '../lib/brand-icons';
import { useIgnition, isCalm } from '../lib/engine/ignition';
import type { Phase } from '../lib/engine/types';

// Sound: every cue this form plays from its own code goes through
// lib/cuelume-extend, which plays nothing while the site's sound switch is
// off (its buttons' press ticks are cuelume's, through the binder). The
// form keeps no reading of the preference of its own, so it follows the
// same switch as the rest of the site, reduced motion included: off by
// default, on when the visitor turns sound on.

type Status = 'idle' | 'loading' | 'ok' | 'error';

type CheckResult = {
  id: string;
  item: string;
  category: string;
  status: 'PASS' | 'FAIL' | 'WARN' | 'SKIP' | 'MANUAL';
  detail: string;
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

/** One layer of a contract run (fidelity or baseline): api.ts 143-195. */
type ContractLayer = {
  score: number | null;
  grade: string | null;
  scored: number;
  total: number;
  ceilingApplied?: boolean;
  ceilingReason?: string | null;
  uncappedScore?: number | null;
  nullReason?: { code: string; detail?: string } | null;
};

type ScoreResponse = {
  ok: boolean;
  /** Engine 2.0.0: 'no-contract' (baseline findings, no grade), 'own-contract' (the visitor's contract). */
  mode?: string;
  score?: number | null;
  grade?: string | null;
  pass?: number;
  fail?: number;
  warn?: number;
  skip?: number;
  manual?: number;
  total?: number;
  scope?: 'contract' | 'universal' | 'no-contract' | 'own-contract';
  /** No-contract answer: the page note, the site's /DESIGN.md, the no-grade reason. */
  pageNote?: { code: string; detail: string } | null;
  designMd?: { url: string; found: boolean; usable: boolean; bytes: number | null; detail: string } | null;
  nullReason?: { code: string; detail?: string } | null;
  /** Own-contract answer: the two layers, the contract, the receipt. */
  fidelity?: ContractLayer;
  baseline?: ContractLayer;
  ownContract?: { name?: string | null; format?: string; source?: 'inline' | 'url'; url?: string; digest?: string; tokens?: Record<string, number> };
  coverage?: unknown;
  unreachableReason?: string;
  /** 422 / 413 / 400 failures. */
  code?: string;
  problems?: ContractProblem[];
  warnings?: ContractProblem[];
  hint?: string;
  a11yFloorApplied?: boolean;
  hardFailCeilingApplied?: boolean;
  hardFailCeilingReason?: string | null;
  categoryScores?: Record<string, CategoryScore>;
  checks?: CheckResult[];
  tokensExtracted?: number;
  slop?: SlopResult;
  originality?: OriginalityResult;
  error?: string;
  /** The site could not be fetched: ok, with total 0 and score/grade null. */
  unreachable?: boolean;
  unreachableDetail?: string;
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

type AuditResponse = {
  ok: boolean;
  mode?: 'no-contract' | string;
  scope?: 'contract' | 'no-contract' | string;
  url?: string;
  score?: number | null;
  grade?: string | null;
  nullReason?: { code: string; detail?: string } | null;
  designMd?: { url: string; found: boolean; usable: boolean; bytes: number | null; detail: string } | null;
  checks?: CheckResult[];
  contract?: { name?: string | null; format?: string; source?: string; url?: string; digest?: string };
  error?: string;
};

/** /api/score/rescore: the run scored again by the engine with the audit's verdicts. */
type RescoreResponse = Pick<
  ScoreResponse,
  'ok' | 'score' | 'grade' | 'pass' | 'fail' | 'warn' | 'skip' | 'manual' | 'total' | 'scope'
  | 'a11yFloorApplied' | 'hardFailCeilingApplied' | 'hardFailCeilingReason' | 'categoryScores' | 'checks' | 'error'
> & { url?: string };

type FilterStatus = 'ALL' | 'PASS' | 'FAIL' | 'WARN' | 'SKIP' | 'MANUAL';

// Words, formats and the verdict live in ./verdict, with the empty-run
// guard, so a script can test them without a browser. The readout and the
// category list are ./result-parts, which replaced the ring.

// Sort order for check cards — failures and warnings first, passes/skips last.
// This surfaces "what to fix first" without a separate quick-wins block, per
// the Lighthouse pattern (Opportunities/Diagnostics before Passed checks).
const STATUS_ORDER: Record<string, number> = { FAIL: 0, WARN: 1, MANUAL: 2, SKIP: 3, PASS: 4 };

function normalizeInput(input: string): string {
  let clean = input.trim();
  if (!clean) return '';
  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean}`;
  }
  return clean;
}

/** The two starter chips (C1 plan 3.2): designesy.org stays; stripe.com and
    linear.app are gone (named third parties with no contract on file); the
    "Sample contract" chip runs a bundled example DESIGN.md against the
    existing /score/contract page (Commander ruling D187). */
const STARTERS = [
  { label: 'designesy.org', host: 'designesy.org' },
  { label: 'Sample contract', sample: true },
] as const;

/** A compact own-contract result in the score bar: the two numbers, never
    blended, with a link to the full bench (W5 option b). The lists and the
    receipt stay on /score/contract, which owns the full contract result. */
function ContractRunCard({
  result,
  url,
  titleRef,
}: {
  result: ScoreResponse;
  url: string;
  titleRef: RefObject<HTMLParagraphElement | null>;
}) {
  const f = result.fidelity;
  const b = result.baseline;
  const linked = result.ownContract?.source === 'url' && result.ownContract.url;
  const bench = `/score/contract?url=${encodeURIComponent(url)}${linked ? `&contract=${encodeURIComponent(result.ownContract!.url!)}` : ''}`;
  const name = result.ownContract?.name || 'your contract';
  const num = (label: string, l: ContractLayer | undefined) => (
    <div className="sf-pair-cell">
      <p className="sf-pair-label">{label}</p>
      {l && typeof l.score === 'number' && l.grade ? (
        <p className="sf-pair-num">
          {fmtScore(l.score)} <span>/100</span> <span className={`sf-pair-grade is-${l.grade.toLowerCase()}`}>{l.grade}</span>
        </p>
      ) : (
        <p className="sf-pair-num is-none">No score</p>
      )}
      {l && (
        <p className="sf-pair-count">
          {l.scored} of {l.total} checks scored
        </p>
      )}
    </div>
  );
  return (
    <div className="score-hero-card sf-contract-card">
      <p className="score-empty-run-eyebrow">Your contract</p>
      <p className="score-verdict-line" tabIndex={-1} ref={titleRef}>
        Read against {name}: fidelity reads your contract, baseline reads none, and the two are never blended.
      </p>
      <div className="sf-pair">
        {num('Contract fidelity', f)}
        {num('Baseline', b)}
      </div>
      <div className="score-hero-actions">
        <a className="score-action-btn" href={bench} data-cuelume-press="tick">
          Open the full contract bench →
        </a>
      </div>
      <p className="score-note">Contract runs are not cached and the contract is discarded after the run.</p>
    </div>
  );
}

/**
 * initialUrl is a deep link (/score?url=stripe.com): the form scores it once on
 * mount. prefillUrl only fills the field, and nothing runs until the visitor
 * presses Score. The platform landings (/score/bolt, /score/lovable, /score/v0)
 * use prefillUrl: they used to pass their example as initialUrl, so every visit
 * spent an engine run on a site the visitor had not asked about, under copy
 * that called the example "prefilled".
 *
 * noteAfter is a clause the page adds to the bar's resting note, after "No
 * login. N checks, a grade in seconds.": the home page puts its contract line
 * there, so the version line sits under the form as plain text
 * instead of in a pill above the headline.
 */
export function ScoreForm({
  initialUrl = '',
  prefillUrl = '',
  noteAfter,
  hero = false,
  compactSecondary = false,
}: { initialUrl?: string; prefillUrl?: string; noteAfter?: ReactNode; hero?: boolean; compactSecondary?: boolean } = {}) {
  const [status, setStatus] = useState<Status>('idle');
  const [url, setUrl] = useState(initialUrl || prefillUrl);
  const [draft, setDraft] = useState<ContractDraft>(EMPTY_CONTRACT_DRAFT);
  const [attachOpen, setAttachOpen] = useState(false);
  const [secondaryOpen, setSecondaryOpen] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [result, setResult] = useState<ScoreResponse | null>(null);
  const [scoredUrl, setScoredUrl] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [badgeCopied, setBadgeCopied] = useState(false);
  const [history, setHistory] = useState<ScoreHistoryEntry[]>([]);
  const [historyCleared, setHistoryCleared] = useState(false);
  const [auditStatus, setAuditStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [auditError, setAuditError] = useState<string | null>(null);
  const [animatedScore, setAnimatedScore] = useState(0);
  const [animatedCatScores, setAnimatedCatScores] = useState<Record<string, number>>({});
  const [animatedCounts, setAnimatedCounts] = useState({ pass: 0, fail: 0, warn: 0, manual: 0, skip: 0, total: 0, origPoints: 0, slopTotal: 0 });
  const [delta, setDelta] = useState<number | null>(null);
  // A run the visitor started lands in view: on a phone the results open
  // under the bar, below the fold, and the key's spinner was all that moved.
  // Only if they are still where they started it (they may have scrolled on).
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const verdictRef = useRef<HTMLParagraphElement | null>(null);
  const landRun = useRef<{ y: number } | null>(null);
  // The loading ignition: the run line's lone dot breathes while
  // the run is out and lights when a scored result lands (lib/engine/ignition).
  const lampDot = useRef<HTMLElement | null>(null);
  const lampHalo = useRef<HTMLElement | null>(null);
  const runLineRef = useRef<HTMLParagraphElement | null>(null);
  // The URL of the last run, for "Try again" on a failure.
  const lastTarget = useRef('');
  const [rubricOpen, setRubricOpen] = useState(false);
  const filterSegmentedRef = useRef<HTMLDivElement>(null);

  // Sliding indicator behind the active filter tab (lib/engine/use-segment-indicator.ts).
  useSegmentIndicator(filterSegmentedRef, filterStatus, result);

  // Load history on mount (client-only). SSR-safe via the guards inside
  // readScoreHistory.
  useEffect(() => {
    setHistory(readScoreHistory());
  }, []);

  // Animate the score gauge + progress bar when results arrive.
  // The "snazzy" detail Lighthouse reviewers loved — an animated fill from 0
  // to the final score turns a static verdict into a moment. Uses requestAnimationFrame
  // with an ease-out curve over 800ms. Reduced-motion: jumps to final value instantly.
  useEffect(() => {
    if (!result?.score || result.score === 0) {
      setAnimatedScore(0);
      setAnimatedCatScores({});
      setAnimatedCounts({ pass: 0, fail: 0, warn: 0, manual: 0, skip: 0, total: 0, origPoints: 0, slopTotal: 0 });
      return;
    }
    // Build target integer counts for simultaneous count-up
    const countTargets = {
      pass: result.pass || 0,
      fail: result.fail || 0,
      warn: result.warn || 0,
      manual: result.manual || 0,
      skip: result.skip || 0,
      total: result.total || 0,
      origPoints: result.originality?.points || 0,
      slopTotal: result.slop?.total || 0,
    };
    // Reduced motion or the site's Pause: skip the animation, show final values.
    // Read once, as the count starts; a Pause pressed mid-count lets it finish.
    if (typeof window !== 'undefined' && isCalm()) {
      setAnimatedScore(result.score);
      const finalCats: Record<string, number> = {};
      if (result.categoryScores) {
        for (const [k, v] of Object.entries(result.categoryScores)) {
          if (v.score !== null) finalCats[k] = v.score;
        }
      }
      setAnimatedCatScores(finalCats);
      setAnimatedCounts(countTargets);
      // No count-up, so no check ticks; the grade reveal plays as the
      // final values land, if the sound switch is on.
      if (result.grade) playGradeReveal(result.grade);
      return;
    }
    const target = result.score;
    // Build target category scores for simultaneous count-up
    const catTargets: Record<string, number> = {};
    if (result.categoryScores) {
      for (const [k, v] of Object.entries(result.categoryScores)) {
        if (v.score !== null) catTargets[k] = v.score;
      }
    }
    const duration = 1200; // Lighthouse PR 17045 "earned" window — long enough to watch the arc fill
    const start = performance.now();
    let rafId: number;
    // Track previous pass/fail counts so we can fire check-pass/check-fail
    // micro-ticks as each check "lands" during the count-up animation.
    let prevPass = 0;
    let prevFail = 0;
    const animate = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      setAnimatedScore(target * eased);
      // Animate category scores in sync
      const cats: Record<string, number> = {};
      for (const [k, v] of Object.entries(catTargets)) {
        cats[k] = v * eased;
      }
      setAnimatedCatScores(cats);
      // Animate integer counts in sync — Math.floor so they tick up, not float
      const curPass = Math.floor(countTargets.pass * eased);
      const curFail = Math.floor(countTargets.fail * eased);
      // Fire micro-tick cues as each check lands (silent while sound is off).
      // These are intentionally very quiet (gain 0.03, 40-60ms) — they sit
      // beneath the processing loop as texture, not compete with it.
      if (curPass > prevPass) {
        playExtended('check-pass');
        prevPass = curPass;
      }
      if (curFail > prevFail) {
        playExtended('check-fail');
        prevFail = curFail;
      }
      setAnimatedCounts({
        pass: curPass,
        fail: curFail,
        warn: Math.floor(countTargets.warn * eased),
        manual: Math.floor(countTargets.manual * eased),
        skip: Math.floor(countTargets.skip * eased),
        total: Math.floor(countTargets.total * eased),
        origPoints: Math.floor(countTargets.origPoints * eased),
        slopTotal: Math.floor(countTargets.slopTotal * eased),
      });
      if (t < 1) {
        rafId = requestAnimationFrame(animate);
      } else {
        setAnimatedScore(target);
        setAnimatedCatScores(catTargets);
        setAnimatedCounts(countTargets);
        // Grade-reveal arpeggio — the hero acoustic moment.
        // Fires when the score animation reaches its final value, and
        // plays nothing while the sound switch is off.
        if (result?.grade) {
          playGradeReveal(result.grade);
        }
      }
    };
    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [result?.score]);

  // Auto-run the score once on mount when an initialUrl is provided via a
  // deep link (e.g. /score?url=stripe.com). Normalizes and fires runScore.
  // Runs once on mount only — intentional empty dependency array.
  useEffect(() => {
    const clean = normalizeInput(initialUrl);
    if (clean) {
      setUrl(initialUrl);
      void runScore(clean);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (status !== 'ok' || !landRun.current) return;
    const { y } = landRun.current;
    landRun.current = null;
    if (Math.abs(window.scrollY - y) > 48) return;
    // The loading log's live region leaves with the run, so the result itself
    // was never announced: focus goes to the verdict line, which opens with
    // the grade and score, if the visitor's focus is still in the form.
    const active = document.activeElement;
    const stillHere = !active || active === document.body || !!active.closest('.score-form');
    requestAnimationFrame(() => {
      // The run line stands over the result and carries the lit dot, so it
      // lands in view with it (under the sticky bar, not behind it).
      bringIntoView(runLineRef.current ?? resultsRef.current);
      if (stillHere) verdictRef.current?.focus({ preventScroll: true });
    });
  }, [status]);

  async function runScore(targetUrl: string, attachedOverride?: ContractDraft) {
    if (status === 'loading') return;
    if (!targetUrl) return;

    // The contract goes in the POST body only, never in the URL or storage.
    // No `scope` key is ever sent: Standard is retired, and scope "contract"
    // with a visitor's own contract is a 400 (scope_conflict).
    const attachedDraft = attachedOverride ?? draft;
    let requestBody: { url: string; contract?: { content?: string; url?: string; format: 'auto'; tokenMap?: Record<string, string> } } = { url: targetUrl };
    if (attachedOf(attachedDraft).kind !== 'none') {
      const payload = contractPayload(attachedDraft);
      if (!payload.ok) {
        setAttachError(payload.error);
        setAttachOpen(true);
        return;
      }
      requestBody = { url: targetUrl, contract: payload.contract };
    }
    setAttachError(null);

    setStatus('loading');
    lastTarget.current = targetUrl;
    landRun.current = userJustActed() ? { y: window.scrollY } : null;
    setResult(null);
    setExpandedId(null);
    setCollapsedGroups({});
    setFilterStatus('ALL');
    setSelectedCategory('ALL');
    setSearchQuery('');
    setAuditStatus('idle');
    setAuditError(null);
    setDelta(null);

    // Start the processing sound loop — a gentle pulse while checks run.
    // It does not start while the sound switch is off, and a mute stops it.
    playExtended('processing-start');

    try {
      const resp = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });
      let data: ScoreResponse;
      try {
        data = (await resp.json()) as ScoreResponse;
      } catch {
        data = { ok: false, error: runStopped(resp.status) };
      }
      // Stop the processing loop regardless of outcome.
      playExtended('processing-stop');
      const httpOk = resp.ok !== false;
      if (!httpOk || !data.ok) {
        // 422 rejected contract, 413 too large, 429 rate limited, 400 bad
        // request or 502: one plain title and message from contract/copy.ts.
        const errMsg = typeof data.error === 'string' ? data.error : '';
        const status = typeof resp.status === 'number'
          ? resp.status
          : /rate limit|access|forbidden/i.test(errMsg) ? 429 : httpOk ? 400 : 502;
        const retryHeader = resp.headers && typeof resp.headers.get === 'function' ? resp.headers.get('retry-after') : null;
        const retryAfter = Number(retryHeader) || undefined;
        const req = requestError(
          { status, code: data.code, retryAfter, error: data.error },
          targetUrl.replace(/^https?:\/\//i, '').replace(/\/$/, ''),
        );
        const problems = data.problems ?? [];
        const message = problems.length
          ? `${req.title}. ${problems.slice(0, 3).map((p) => p.message).join(' ')}${problems.length > 3 ? ` And ${problems.length - 3} more.` : ''}`
          : `${req.title}. ${req.message}`;
        if (status === 422 || status === 413) setAttachOpen(true);
        setStatus('error');
        setResult({ ...data, ok: false, error: message });
        if (status === 429 || /rate limit|access|forbidden/i.test(errMsg)) playExtended('blocked');
        else if (status === 502 || status === 0 || /could not reach|fetch|timeout/i.test(errMsg)) playExtended('retry');
        else playExtended('warning');
        return;
      }
      setStatus('ok');
      setScoredUrl(targetUrl);
      setResult(data);
      // No contract, no grade: the baseline findings answer the run. When the
      // site publishes a usable /DESIGN.md, the form fills it in as a linked
      // contract; the visitor runs against it in one click (no second POST).
      if (isNoContract(data)) {
        if (data.designMd?.usable) {
          setDraft((d) => ({ ...d, source: 'link', link: data.designMd!.url }));
        }
        return;
      }
      // A run that read nothing is answered, not scored: no history entry
      // (an F at 0% would sit in Recent scores as if it were a grade), and
      // the retry cue the fetch-failure path uses.
      if (isEmptyRun(data)) {
        playExtended('retry');
        return;
      }
      // An own-contract run is answered by the two readouts; it is not a
      // graded self-host run and never enters the graded history.
      if (data.mode === 'own-contract') return;
      // Persist to free-tier local history. saveScore is SSR-safe and
      // dedupes by URL (most-recent wins), caps at 5 entries. The entry
      // carries prevScore so we can show a delta chip ("▲ +3.8 since last").
      if (typeof data.score === 'number' && typeof data.grade === 'string') {
        const next = saveScore(targetUrl, { ...data, score: data.score, grade: data.grade });
        setHistory(next);
        setHistoryCleared(false);
        const mine = next.find((e) => e.url === targetUrl);
        if (mine && typeof mine.prevScore === 'number') {
          setDelta(Math.round((data.score - mine.prevScore) * 10) / 10);
        }
      }
    } catch {
      playExtended('processing-stop');
      playExtended('error');
      setStatus('error');
      setResult({ ok: false, error: 'Network error: could not reach the scoring server.' });
    }
  }

  const checks = useMemo(() => result?.checks || [], [result]);

  const filteredChecks = useMemo(() => {
    return checks
      .filter((c) => {
        if (filterStatus !== 'ALL' && c.status !== filterStatus) return false;
        if (selectedCategory !== 'ALL' && c.category !== selectedCategory) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchId = c.id.toLowerCase().includes(q);
          const matchItem = c.item.toLowerCase().includes(q);
          const matchDetail = c.detail.toLowerCase().includes(q);
          const matchCategory = c.category.toLowerCase().includes(q);
          if (!matchId && !matchItem && !matchDetail && !matchCategory) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Fail-first sort: FAIL → WARN → SKIP → PASS. When the user picks a
        // specific status filter the sort is stable within that status (preserves
        // the engine's check order). Only "ALL" re-orders to surface failures.
        if (filterStatus !== 'ALL') return 0;
        const orderDiff = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
        if (orderDiff !== 0) return orderDiff;
        return 0;
      });
  }, [checks, filterStatus, selectedCategory, searchQuery]);

  // Collapsible status groups — same pattern as verify-form. FAIL is expanded
  // by default (you need to see what broke); PASS is collapsed by default (it's
  // confirmation noise when you're fixing); MANUAL is expanded (actionable —
  // run the audit to resolve); SKIP (N/A) is collapsed (nothing to do —
  // convention not met). This keeps the feed scannable instead of a wall of 40
  // cards, following the Lighthouse "fail-first, pass-last" pattern.
  const groupedChecks = useMemo(() => {
    const groups: { status: FilterStatus; checks: CheckResult[] }[] = [];
    const order: FilterStatus[] = ['FAIL', 'WARN', 'MANUAL', 'SKIP', 'PASS'];
    for (const s of order) {
      const groupChecks = filteredChecks.filter((c) => c.status === s);
      if (groupChecks.length > 0) groups.push({ status: s, checks: groupChecks });
    }
    return groups;
  }, [filteredChecks]);

  function isGroupCollapsed(status: FilterStatus): boolean {
    // PASS and SKIP (N/A) collapse by default — PASS is confirmation noise,
    // N/A means "convention not met, nothing to do." Everything else is
    // expanded by default so you see what needs attention.
    const key = status;
    if (key in collapsedGroups) return collapsedGroups[key];
    return status === 'PASS' || status === 'SKIP';
  }

  function toggleGroup(status: FilterStatus) {
    const key = status;
    setCollapsedGroups((prev) => ({
      ...prev,
      [key]: !isGroupCollapsed(status),
    }));
  }

  function copyReceipt() {
    if (!result || !scoredUrl) return;
    const lines = [
      `# Designesy Verification Receipt`,
      `Site: ${scoredUrl}`,
      `Rules: ${scopeLabel(result.scope)}`,
      `Verdict: ${verdictLine(result)}`,
      `Grade: ${result.grade}, ${typeof result.score === 'number' ? fmtScore(result.score) : '–'} /100`,
      ...(delta !== null ? [`Change: ${delta > 0 ? '+' : ''}${fmtScore(delta)} against the previous score`] : []),
      `Assessed: ${new Date().toISOString()}`,
      `Checks: ${[
        statusCount('PASS', result.pass || 0),
        statusCount('FAIL', result.fail || 0),
        statusCount('WARN', result.warn || 0),
        statusCount('MANUAL', result.manual || 0),
        statusCount('SKIP', result.skip || 0),
      ].join(' · ')}`,
      `Tokens Extracted: ${result.tokensExtracted || 0}`,
      `Contract: Designesy Design System Contract ${CONTRACT_VERSION}`,
      `Scoring: weighted per category (pass 1.0, needs work 0.5, fail 0; checks that need a browser run or do not apply are left out), weights below; accessibility under 60 caps the grade at C.`,
    ];
    const cats = result.categoryScores || {};
    const catKeys = categoryOrder(cats);
    if (catKeys.length > 0) {
      lines.push(``, `## Category Breakdown`);
      for (const k of catKeys) {
        const v = cats[k];
        const label = categoryLabel(k);
        lines.push(`${label} (weight ${v.weight}): ${v.score === null ? 'unscored' : fmtCategory(v.score)} · ${v.pass}p/${v.fail}f/${v.warn}w/${v.manual || 0}m/${v.skip}s`);
      }
    }
    lines.push(``, `## Check Summary`);
    for (const c of checks) {
      lines.push(`[${c.status}] ${c.id}: ${c.item}: ${c.detail}`);
    }
    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  // Deep link to this score result — the shareable URL.
  const shareUrl = typeof window !== 'undefined' && scoredUrl
    ? `${window.location.origin}/score?url=${encodeURIComponent(scoredUrl)}`
    : '';
  // Share text: lead with the Designesy score. The scored URL is intentionally
  // omitted from the text — the shareable link (shareUrl) already carries it as
  // the url param in the X/LinkedIn intent URLs. Including the bare scored URL
  // in the text causes X's crawler to attach a card for the scored brand instead
  // of the Designesy grade card.
  const shareText = result?.grade && typeof result.score === 'number'
    ? `Designesy contract score: Grade ${result.grade}, ${fmtScore(result.score)} /100. See the full design-system audit`
    : result && isNoContract(result)
      ? 'Designesy baseline findings for this site: no contract on file, so no grade'
      : result?.mode === 'own-contract' && result.fidelity && result.baseline
        ? `Designesy contract check: fidelity ${result.fidelity.score !== null ? `${fmtScore(result.fidelity.score)} /100` : 'no score'}, baseline ${result.baseline.score !== null ? `${fmtScore(result.baseline.score)} /100` : 'no score'}`
        : 'Check a live page against your own design contract';

  function copyShareLink() {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2500);
  }

  // Copy the embeddable badge snippet — an <a><img></a> block ready to paste
  // into a README, docs page, or site footer. Each embed is a backlink to
  // designesy.org and draws the live badge (/api/badge, "Scored by Designesy"):
  // the site's cached grade, score and the date of its run.
  const badgeSrc = typeof window !== 'undefined' && scoredUrl
    ? `${window.location.origin}/api/badge?url=${encodeURIComponent(scoredUrl)}`
    : '';
  const badgeEmbed = badgeSrc
    ? `<a href="${shareUrl}" target="_blank" rel="noopener noreferrer"><img src="${badgeSrc}" alt="Scored by Designesy: live score for ${scoredUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '')}" height="44" /></a>`
    : '';

  function copyBadgeEmbed() {
    if (!badgeEmbed) return;
    navigator.clipboard.writeText(badgeEmbed);
    setBadgeCopied(true);
    setTimeout(() => setBadgeCopied(false), 2500);
  }

  function handleClearHistory() {
    clearScoreHistory();
    setHistory([]);
    setHistoryCleared(true);
    setTimeout(() => setHistoryCleared(false), 2500);
  }

  // Run the full browser audit: calls /api/score/audit which hits PageSpeed
  // Insights for Core Web Vitals (v21) and — when Playwright is enabled on
  // the deployment — viewport overflow (v02) + sound toggle (v04). The audit
  // returns those three verdicts only; /api/score/rescore then scores the run
  // again on the server, with the engine's own arithmetic (scoreArithmetic in
  // api/score/route.ts). The form keeps no copy of the math: the copy it used
  // to carry left out the anti-slop deduction and the originality lift, so an
  // audit that changed nothing moved stripe.com from D 67.9 to C 70.
  // scripts/check-audit-rescore.mjs holds the line.
  async function handleRunAudit() {
    if (auditStatus === 'loading' || !scoredUrl || !result) return;
    setAuditStatus('loading');
    setAuditError(null);
    // A no-contract result has findings, never a score or a grade: the audit
    // sends no scope and merges its verdicts into the findings in place, with
    // no rescore. A graded self-host run (scope contract) keeps the audit and
    // rescore path. Contract-mode results have no rescore path in this API.
    const noContractRun = isNoContract(result);
    const scope = 'contract';
    try {
      const resp = await fetch('/api/score/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(noContractRun ? { url: scoredUrl } : { url: scoredUrl, scope }),
      });
      const data: AuditResponse = await resp.json();
      if (!data.ok || !data.checks) {
        setAuditStatus('error');
        setAuditError(data.error || 'Audit failed.');
        return;
      }
      if (noContractRun || data.mode === 'no-contract') {
        // No contract, no grade: replace only the checks the findings already
        // list, keep the counts exact, and never add a score or a grade.
        const verdicts = new Map(data.checks.map((c) => [c.id, c]));
        const merged = (result.checks || []).map((c) => {
          const v = verdicts.get(c.id);
          return v ? { ...c, status: v.status, detail: v.detail } : c;
        });
        const count = (s: CheckResult['status']) => merged.filter((c) => c.status === s).length;
        setResult((prev) => (prev ? {
          ...prev,
          checks: merged,
          pass: count('PASS'),
          fail: count('FAIL'),
          warn: count('WARN'),
          skip: count('SKIP'),
          manual: count('MANUAL'),
          total: merged.length,
          ...(data.designMd ? { designMd: data.designMd } : {}),
        } : prev));
        setAuditStatus('ok');
        return;
      }
      const rescoreResp = await fetch('/api/score/rescore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: scoredUrl, scope, checks: data.checks }),
      });
      const rescored: RescoreResponse = await rescoreResp.json();
      if (!rescored.ok) {
        setAuditStatus('error');
        setAuditError(rescored.error || 'The browser audit finished, but the score could not be updated with it.');
        return;
      }
      setResult((prev) => (prev ? { ...prev, ...rescored } : prev));
      setAuditStatus('ok');
    } catch {
      setAuditStatus('error');
      setAuditError('Network error: could not reach the audit server.');
    }
  }

  const landed = status === 'ok' && !!result?.ok && !isEmptyRun(result);
  const runPhase: Phase = status === 'loading' ? 'running' : status === 'ok' ? 'done' : status === 'error' ? 'error' : 'idle';
  useIgnition(lampDot, lampHalo, runPhase, landed, true);
  const runHost = (status === 'loading' ? normalizeInput(url) : scoredUrl).replace(/^https?:\/\//i, '').replace(/\/$/, '');
  const checkedNotScored = !!result && (isNoContract(result) || result.mode === 'own-contract');
  const runVerb = status === 'loading' ? 'Scoring' : checkedNotScored ? 'Checked' : 'Scored';

  function runSample() {
    if (status === 'loading') return;
    const sampleDraft: ContractDraft = { ...EMPTY_CONTRACT_DRAFT, source: 'paste', text: SAMPLE_CONTRACT };
    setUrl(SAMPLE_CONTRACT_URL);
    setDraft(sampleDraft);
    setAttachOpen(false);
    void runScore(SAMPLE_CONTRACT_URL, sampleDraft);
  }

  const heroInputRef = useRef<HTMLInputElement | null>(null);

  function handleHeroSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status === 'loading') return;
    const clean = normalizeInput(url);
    if (!clean) {
      heroInputRef.current?.focus();
      return;
    }
    void runScore(clean);
  }

  return (
    <div className="score-form">
      {hero ? (
        <>
          <form
            className="home-cmd"
            onSubmit={handleHeroSubmit}
            noValidate
            role="search"
            aria-label="Score a page against a contract"
            aria-busy={status === 'loading'}
          >
            <label className="sr-only" htmlFor="hero-score-url">
              Site URL to score
            </label>
            <input
              ref={heroInputRef}
              id="hero-score-url"
              name="url"
              type="url"
              inputMode="url"
              autoComplete="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="home-cmd-input"
              placeholder="https://your.site"
              value={url}
              readOnly={status === 'loading'}
              onChange={(e) => setUrl(e.target.value)}
            />
            <button
              type="submit"
              className="home-cmd-btn"
              aria-busy={status === 'loading'}
              data-cuelume-press="tick"
            >
              {status === 'loading' ? 'Scoring…' : 'Score against my contract'}
            </button>
          </form>
          <p className="home-cmd-note">
            Attach a DESIGN.md or DTCG tokens file on the next step.{' '}
            {noteAfter}
          </p>
        </>
      ) : (
        <EngineBar
          fields={[{ value: url, onChange: setUrl, label: 'Site URL to score', placeholder: 'A public page, like example.com' }]}
          onSubmit={() => void runScore(normalizeInput(url))}
          busy={status === 'loading'}
          go="Score it"
          goBusy="Scoring"
          buoyant={false}
          hideArrow={false}
          starters={STARTERS}
          onSample={runSample}
          secondaryDisclosure={
            compactSecondary
              ? {
                  label: 'Add your contract or try an example',
                  open: secondaryOpen || attachOpen || attachedOf(draft).kind !== 'none',
                  onToggle: setSecondaryOpen,
                }
              : undefined
          }
          extra={
            <ContractAttach
              draft={draft}
              onChange={(next) => {
                setAttachError(null);
                setDraft(next);
              }}
              open={attachOpen}
              onToggle={setAttachOpen}
              disabled={status === 'loading'}
              error={attachError}
            />
          }
          note={
            <>
              No login. Checked against your contract: {FIDELITY_DEFS.length} fidelity checks and {BASELINE_IDS.length} web baseline checks.
              {noteAfter && (
                <>
                  {' '}
                  <span aria-hidden="true">·</span> {noteAfter}
                </>
              )}
            </>
          }
        />
      )}

      {/* A failed run is the answer to the visitor's request, and nothing else
          says so: the loading log's live region leaves with the run. The card
          is inserted on failure and removed when the next run starts, so the
          alert inside it reads once per failure, a repeated one included
          (WCAG 4.1.3). The alert holds only the notice; "Try again" sits
          beside it in the card, so its name is not read as part of the alert. */}
      {status === 'error' && result?.error && (
        <div className="score-error-card">
          <span className="score-error-icon" aria-hidden="true">
            {/* v2.1 error: its point a neutral hub dot, the colour from .score-error-icon. */}
            <BrandIcon name="error" size={20} />
          </span>
          <div className="score-error-body">
            <div role="alert">
              <p className="score-error-title">Verification notice</p>
              <p className="score-error-msg">{result.error}</p>
            </div>
            <button
              type="button"
              className="score-action-btn score-error-retry"
              onClick={() => void runScore(lastTarget.current || normalizeInput(url))}
              data-cuelume-press="tick"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* One element from the run's start to its result, so the dot that
          breathed is the dot that lights. Drawn only: the loading card keeps
          the same words for screen readers, and the result is announced by
          focus on the verdict line. A failed or empty run drops it with the
          loader, as before. */}
      {(status === 'loading' || landed) && (
        <p className="score-run-line" aria-hidden="true" ref={runLineRef}>
          <span className="score-lamp" data-ignite="" data-phase={runPhase}>
            <i className="ig-halo" ref={lampHalo} />
            <i className="ig-dot" ref={lampDot} />
          </span>
          {runVerb} {runHost}
        </p>
      )}

      {status === 'loading' && (
        <div className="score-verify-log" role="status" aria-live="polite" aria-label="Verification in progress">
          <p className="score-verify-log-title sr-only">Scoring {normalizeInput(url).replace(/^https?:\/\//i, '').replace(/\/$/, '')}</p>
          <ol className="score-verify-log-list">
            {['Fetching live CSS + tokens', 'Evaluating contract checks', 'Weighting 14 categories', 'Composing verdict'].map((step, i) => (
              <li key={step} className="score-verify-log-step" style={{ animationDelay: `${i * 900}ms` }}>
                <span className="score-verify-dot" aria-hidden="true" />
                {step}
              </li>
            ))}
          </ol>
          <div className="score-skeleton-feed" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="score-skeleton-row" />
            ))}
          </div>
        </div>
      )}

      {/* Engine 2.0.0: a site with no contract gets the baseline findings and
          no grade, never a ring, a letter or /100. Placed before the empty-run
          card (an unreachable no-contract body has total 0 and falls through
          to it) and before the graded card. */}
      {status === 'ok' && result && result.ok && isNoContract(result) && !isEmptyRun(result) && (
        <div className="score-results fade-up" ref={resultsRef}>
          <NoContractResult
            url={scoredUrl}
            result={result}
            titleRef={verdictRef}
            onAudit={() => void handleRunAudit()}
            auditStatus={auditStatus}
            auditError={auditError}
          />
        </div>
      )}

      {/* Nothing ran: the empty-run card stands in for the whole result, so
          no ring, no 0%, no counts, no signals, no filters and no list. */}
      {status === 'ok' && result && result.ok && isEmptyRun(result) && (
        <div className="score-results fade-up" ref={resultsRef}>
          <ScoreEmptyRun
            url={scoredUrl}
            reason={emptyRunReason(result, scoredUrl)}
            onRetry={() => void runScore(scoredUrl)}
            titleRef={verdictRef}
          />
        </div>
      )}

      {/* The visitor's own contract: two readouts, never blended, and the
          link to the full contract bench for the lists and the receipt. */}
      {status === 'ok' && result && result.ok && result.mode === 'own-contract' && !isEmptyRun(result) && (
        <div className="score-results fade-up" ref={resultsRef}>
          <ContractRunCard result={result} url={scoredUrl} titleRef={verdictRef} />
        </div>
      )}

      {status === 'ok' && result && result.ok && !isEmptyRun(result) && !isNoContract(result) && result.mode !== 'own-contract' && (
        <div className="score-results fade-up" ref={resultsRef}>
          {/* Score Dashboard Card */}
          <div className={`score-hero-card is-${result.grade?.toLowerCase()}`}>
            {/* The result: the readout and the grade scale,
                the verdict, the meta line, then one category list. It replaced
                the ring, whose eleven nodes had no names and repeated the bars
                below, and the second readout (the same figure with a percent sign). */}
            <div className="rs">
              <div className="rs-layout">
                <div className="rs-side">
                  <div className="rs-head">
                    <ResultReadout grade={result.grade || 'F'} score={result.score ?? 0} display={animatedScore} />
                    <ResultScale score={result.score ?? 0} />
                  </div>

                  {/* Verdict line. Focus lands here when a run the visitor
                      started finishes, so it opens with the grade and score. */}
                  <p className="score-verdict-line" tabIndex={-1} ref={verdictRef}>
                    <span className="sr-only">Grade {result.grade}, {fmtScore(result.score ?? 0)} out of 100. </span>
                    {verdictLine(result)}
                  </p>

                  <div className="score-site-url">
                    <span className="score-url-dot" />
                    <span className="score-url-text">{scoredUrl}</span>
                    <span className="score-url-time">{new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC</span>
                    {result.scope === 'contract' && (
                      <span className="score-scope-badge" title={`Strict rules: all ${ENGINE_CHECK_COUNT} checks count an absence against the site. Designesy's own patterns are required.`}>
                        {scopeLabel(result.scope)}
                      </span>
                    )}
                  </div>
                  <p className="score-scored-line">
                    {(result.pass || 0) + (result.warn || 0) + (result.fail || 0)} of {result.total} checks scored{' '}
                    {(() => {
                      // History points for this URL only — sparkline needs >=2 points
                      const sameUrl = history.filter((h) => h.url === scoredUrl).map((h) => h.score);
                      const showSparkline = sameUrl.length >= 2;
                      if (delta === null && !showSparkline) return null;
                      return (
                        <span className="score-delta-group">
                          {showSparkline && <ScoreSparkline points={sameUrl} />}
                          {delta !== null && delta !== 0 && (
                            <span className={`score-delta-chip ${delta > 0 ? 'is-up' : 'is-down'}`} title="Change against your previous score for this site (this browser)">
                              {delta > 0 ? '▲' : '▼'} {delta > 0 ? '+' : ''}{fmtScore(delta)}
                            </span>
                          )}
                        </span>
                      );
                    })()}
                  </p>
                </div>

                {/* One category list. A row filters the checks below to its
                    category, as the chips do. */}
                {result.categoryScores && (
                  <CategoryList
                    scores={result.categoryScores}
                    selected={selectedCategory}
                    onSelect={(k) => setSelectedCategory(selectedCategory === k ? 'ALL' : k)}
                    drawn={animatedCatScores}
                  />
                )}
              </div>
            </div>

            {/* Scoring rubric — Socket.dev published-math pattern. The exact
                weight function is visible on the same page as the number so
                the score can never read as arbitrary. */}
            <div className="score-rubric">
              <button
                type="button"
                className="score-rubric-toggle"
                onClick={() => setRubricOpen((v) => !v)}
                aria-expanded={rubricOpen}
                aria-controls="score-rubric-body"
                data-cuelume-press="tick"
              >
                {/* v2.1 chevron (drawn pointing right): down when closed, up when open. */}
                <BrandIcon
                  name="chevron"
                  size={14}
                  style={{ transform: rubricOpen ? 'rotate(270deg)' : 'rotate(90deg)', transition: 'transform var(--duration-fast) var(--ease-out)' }}
                />
                How this is scored
              </button>
              {rubricOpen && (
                <div className="score-rubric-body" id="score-rubric-body">
                  <p className="score-rubric-formula">
                    score = Σ (category<sub>earned</sub> /
                    category<sub>weight</sub>) × 100. Pass 1.0 · Needs work 0.5 · Fail
                    0; checks that need a browser run or do not apply are left out.
                    Each category contributes its full contract weight, split evenly
                    across its checks. Accessibility under 60 caps the grade at C.
                  </p>
                  <ol className="score-rubric-weights">
                    {categoryOrder(result.categoryScores).map((k) => {
                      const cat = result.categoryScores?.[k];
                      const label = categoryLabel(k);
                      const w = cat?.weight ?? 5;
                      return (
                        <li key={k} className="score-rubric-weight-row">
                          <span className="score-rubric-weight-label">{label}</span>
                          <span className="score-rubric-weight-bar" aria-hidden="true">
                            <span className="score-rubric-weight-fill" style={{ width: `${(w / 18) * 100}%` }} />
                          </span>
                          <span className="score-rubric-weight-num">{w}</span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
            </div>

            {/* Count tiles, one per status, in the shared status words */}
            <div className="score-metrics-grid">
              <div className="score-metric-tile is-pass">
                <span className="score-metric-val">{animatedCounts.pass}</span>
                <span className="score-metric-lbl">{statusCountWords('PASS', result.pass || 0)}</span>
              </div>
              <div className="score-metric-tile is-fail">
                <span className="score-metric-val">{animatedCounts.fail}</span>
                <span className="score-metric-lbl">{statusCountWords('FAIL', result.fail || 0)}</span>
              </div>
              <div className="score-metric-tile is-warn">
                <span className="score-metric-val">{animatedCounts.warn}</span>
                <span className="score-metric-lbl">{statusCountWords('WARN', result.warn || 0)}</span>
              </div>
              <div className="score-metric-tile is-manual">
                <span className="score-metric-val">{animatedCounts.manual}</span>
                <span className="score-metric-lbl">{statusCountWords('MANUAL', result.manual || 0)}</span>
              </div>
              <div className="score-metric-tile is-skip">
                <span className="score-metric-val">{animatedCounts.skip}</span>
                <span className="score-metric-lbl">{statusCountWords('SKIP', result.skip || 0)}</span>
              </div>
            </div>

            {/* Action Bar */}
            <div className="score-hero-actions">
              <button
                type="button"
                onClick={copyReceipt}
                className="score-action-btn"
                data-cuelume-press="tick"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                {copied ? 'Receipt copied' : 'Copy verification receipt'}
              </button>

              {result.scope === 'contract' && (
              <button
                type="button"
                onClick={handleRunAudit}
                disabled={auditStatus === 'loading' || !scoredUrl}
                className="score-action-btn score-audit-btn"
                data-cuelume-press="tick"
                title="Run the full browser audit: Core Web Vitals (LCP/INP/CLS) via PageSpeed Insights, plus responsive overflow + sound toggle when browser audit is enabled."
              >
                {auditStatus === 'loading' ? (
                  <span className="score-loading-state">
                    <span className="audit-dots" aria-hidden="true">
                      <span className="audit-dot" />
                      <span className="audit-dot" />
                      <span className="audit-dot" />
                    </span>
                    Running browser audit…
                  </span>
                ) : auditStatus === 'ok' ? (
                  'Audit complete'
                ) : auditStatus === 'error' ? (
                  'Audit failed · retry'
                ) : (
                  'Run full browser audit'
                )}
              </button>
              )}

              <a
                href={`/score/report?url=${encodeURIComponent(scoredUrl)}`}
                className="score-action-btn"
                data-cuelume-press="tick"
                title="Open the full verification report: shareable URL, print-friendly."
              >
                View full report →
              </a>

              <button
                type="button"
                onClick={copyShareLink}
                className="score-action-btn score-share-btn"
                data-cuelume-press="tick"
                disabled={!shareUrl}
                title="Copy the shareable link to this score result"
              >
                <BrandIcon name="share" size={14} />
                {linkCopied ? 'Link copied' : 'Copy link'}
              </button>

              {shareUrl && (
                <>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="score-action-btn score-share-btn"
                    data-cuelume-press="tick"
                    title="Share this score on X"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                    Share on X
                  </a>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="score-action-btn score-share-btn"
                    data-cuelume-press="tick"
                    title="Share this score on LinkedIn"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                    </svg>
                    Share on LinkedIn
                  </a>
                  {result.scope === 'contract' && (
                  <button
                    type="button"
                    onClick={copyBadgeEmbed}
                    className="score-action-btn score-share-btn"
                    data-cuelume-press="tick"
                    disabled={!badgeEmbed}
                    title="Copy an embeddable <img> badge for your README or site footer"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="6" width="18" height="12" rx="2" />
                      <path d="M9 10h6M9 14h4" />
                    </svg>
                    {badgeCopied ? 'Badge copied' : 'Copy badge'}
                  </button>
                  )}
                </>
              )}

              <span className="score-tokens-badge">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
                {result.tokensExtracted || 0} CSS tokens extracted
              </span>
            </div>

            {auditStatus === 'loading' && (
              <div className="audit-progress-panel" role="status" aria-live="polite" aria-label="Browser audit in progress">
                <p className="audit-progress-title">Browser audit running</p>
                <ol className="audit-progress-list">
                  {[
                    'Fetching live CSS + computed styles',
                    'Probing Core Web Vitals (LCP · INP · CLS)',
                    'Testing responsive overflow at 375 / 720 / 860 / 1080px',
                    'Merging audit checks into score',
                  ].map((step, i) => (
                    <li key={step} className="audit-progress-step" style={{ animationDelay: `${i * 700}ms` }}>
                      <span className="audit-progress-dot" aria-hidden="true" />
                      {step}
                    </li>
                  ))}
                </ol>
                <div className="audit-progress-bar" aria-hidden="true">
                  <div className="audit-progress-bar-fill" />
                </div>
              </div>
            )}

            {/* The audit's progress region leaves with the audit, and the
                button's new label is not announced. The line is inserted only
                on failure, into a flex column whose gap an always-mounted
                empty region would widen, so it is an alert (WCAG 4.1.3). */}
            {auditStatus === 'error' && auditError && (
              <p className="score-audit-error" role="alert">{auditError}</p>
            )}
          </div>

          {/* Signals panel — the taste-separation audit. Two independent layers
              that sit AROUND the weighted compliance score: the slop detector
              (docks points for generic/template patterns) and the originality
              detector (lifts points for bespoke craft signals). Surfacing both
              with evidence makes the composite auditable — "compliant" and
              "distinctive" are scored separately, never conflated. */}
          {((result.originality && result.originality.signals.length > 0) || (result.slop && result.slop.findings.length > 0)) && (
            <div className="score-signals-card">
              <div className="score-signals-head">
                <span className="score-signals-eyebrow">Craft signals & anti-slop audit</span>
                <span className="score-signals-net">
                  {result.originality && result.originality.points > 0 && (
                    <span className="score-signals-net-pos">+{animatedCounts.origPoints}</span>
                  )}
                  {result.slop && result.slop.total > 0 && (
                    <span className="score-signals-net-neg">−{animatedCounts.slopTotal}</span>
                  )}
                </span>
              </div>

              {result.originality && result.originality.signals.length > 0 && (
                <div className="score-signals-group">
                  <p className="score-signals-group-title is-originality">
                    Originality: positive craft signals
                    <span className="score-signals-group-chip">+{animatedCounts.origPoints}pt{result.originality.points !== 1 ? 's' : ''}{result.originality.slopGateApplied ? ' · slop-gated ×0.5' : ''}</span>
                  </p>
                  <ul className="score-signals-list">
                    {result.originality.signals.map((s) => (
                      <li key={s.id} className="score-signal-row is-originality">
                        <span className="score-signal-points">+{s.points}</span>
                        <span className="score-signal-body">
                          <span className="score-signal-label">{s.label}</span>
                          <span className="score-signal-evidence">{s.evidence}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.slop && result.slop.findings.length > 0 && (
                <div className="score-signals-group">
                  <p className="score-signals-group-title is-slop">
                    Anti-slop: generic/template patterns
                    <span className="score-signals-group-chip is-neg">−{animatedCounts.slopTotal}pt{result.slop.total !== 1 ? 's' : ''}</span>
                  </p>
                  <ul className="score-signals-list">
                    {result.slop.findings.map((f) => {
                      // Names, values and counts read as they are; a
                      // declaration block from minified CSS is said in words,
                      // with the block itself one disclosure away.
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

          {/* Interactive Filter & Search Controls */}
          <div className="score-controls-card">
            <div className="score-filter-segmented" ref={filterSegmentedRef} role="group" aria-label="Filter checks by status">
              <button
                type="button"
                className={`score-filter-tab ${filterStatus === 'ALL' ? 'is-active' : ''}`}
                onClick={() => setFilterStatus('ALL')}
                aria-pressed={filterStatus === 'ALL'}
              >
                All <span className="score-tab-count">{animatedCounts.total}</span>
              </button>
              <button
                type="button"
                className={`score-filter-tab is-pass ${filterStatus === 'PASS' ? 'is-active' : ''}`}
                onClick={() => setFilterStatus('PASS')}
                aria-pressed={filterStatus === 'PASS'}
              >
                {`${STATUS_LABEL.PASS} `}<span className="score-tab-count">{animatedCounts.pass}</span>
              </button>
              {result.fail! > 0 && (
                <button
                  type="button"
                  className={`score-filter-tab is-fail ${filterStatus === 'FAIL' ? 'is-active' : ''}`}
                  onClick={() => setFilterStatus('FAIL')}
                  aria-pressed={filterStatus === 'FAIL'}
                >
                  {`${STATUS_LABEL.FAIL} `}<span className="score-tab-count">{animatedCounts.fail}</span>
                </button>
              )}
              {result.warn! > 0 && (
                <button
                  type="button"
                  className={`score-filter-tab is-warn ${filterStatus === 'WARN' ? 'is-active' : ''}`}
                  onClick={() => setFilterStatus('WARN')}
                  aria-pressed={filterStatus === 'WARN'}
                >
                  {`${STATUS_LABEL.WARN} `}<span className="score-tab-count">{animatedCounts.warn}</span>
                </button>
              )}
              {(result.manual || 0) > 0 && (
                <button
                  type="button"
                  className={`score-filter-tab is-manual ${filterStatus === 'MANUAL' ? 'is-active' : ''}`}
                  onClick={() => setFilterStatus('MANUAL')}
                  aria-pressed={filterStatus === 'MANUAL'}
                >
                  {`${STATUS_LABEL.MANUAL} `}<span className="score-tab-count">{result.manual}</span>
                </button>
              )}
              {/* Shown when some check does not apply, as on /score and as the
                  other status tabs are; it was drawn with a 0 here. */}
              {(result.skip || 0) > 0 && (
                <button
                  type="button"
                  className={`score-filter-tab is-skip ${filterStatus === 'SKIP' ? 'is-active' : ''}`}
                  onClick={() => setFilterStatus('SKIP')}
                  aria-pressed={filterStatus === 'SKIP'}
                >
                  {`${STATUS_LABEL.SKIP} `}<span className="score-tab-count">{result.skip}</span>
                </button>
              )}
            </div>

            <div className="score-search-wrapper">
              <span className="score-search-icon">
                <BrandIcon name="search" size={16} />
              </span>
              <input
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="score-search-input"
                placeholder={`Search ${ENGINE_CHECK_COUNT} verification checks…`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="score-category-chips" role="group" aria-label="Filter checks by category">
              <button
                type="button"
                className={`score-category-chip ${selectedCategory === 'ALL' ? 'is-active' : ''}`}
                onClick={() => setSelectedCategory('ALL')}
                aria-pressed={selectedCategory === 'ALL'}
              >
                All categories
              </button>
              {categoryChips(checks).map((cat) => {
                const count = cat.count;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    className={`score-category-chip ${selectedCategory === cat.key ? 'is-active' : ''}`}
                    onClick={() => setSelectedCategory(cat.key)}
                    aria-pressed={selectedCategory === cat.key}
                  >
                    {cat.label}
                    <span className="score-chip-num">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Check Cards Feed — collapsible by status group, same pattern as
              the /score verify dashboard. FAIL expands by default (what to
              fix), PASS + N/A collapse by default (noise / nothing to do). */}
          <div className="score-cards-feed">
            {/* The list's own heading, so each card's title (an h3) sits one
                level under it on every page that shows a result: on the
                platform pages an auto-run put h4 titles straight under the h1. */}
            <h2 className="sr-only">Checks</h2>
            {filteredChecks.length === 0 ? (
              <div className="score-empty-feed">
                <p className="score-empty-title">No matching verification checks</p>
                <p className="score-empty-desc">Try adjusting your search query or status filter.</p>
                <button
                  type="button"
                  className="score-action-btn"
                  onClick={() => {
                    setFilterStatus('ALL');
                    setSelectedCategory('ALL');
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
                      aria-controls={`group-${group.status}`}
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
                        id={`group-${group.status}`}
                        className="score-check-group-body"
                      >
                        {group.checks.map((check, idx) => {
                          const isExpanded = expandedId === check.id;
                          // A disclosure: the title is a real button inside the
                          // row's heading, named by the title alone, that says
                          // whether it is open and which region it opens. The
                          // whole row still opens it (.score-card-toggle::after).
                          // It used to be a div role="button" around the drawer,
                          // so an open row's name was the full finding and fix
                          // (600 characters) and its state was never exposed.
                          const cardId = `sf-${check.id}`;
                          return (
                            <div
                              key={check.id}
                              className={`score-card-item ${isExpanded ? 'is-expanded' : ''}`}
                              data-category={check.category}
                              data-status={check.status.toLowerCase()}
                              style={{ animationDelay: `${Math.min(idx * 40, 600)}ms` }}
                            >
                              <div className="score-card-main">
                                <div className="score-card-badge-group" id={`${cardId}-meta`}>
                                  <span className={`score-card-status-pill is-${check.status.toLowerCase()}`}>
                                    {STATUS_LABEL[check.status] || check.status}
                                  </span>
                                  <span className="score-card-id">{check.id}</span>
                                  <span className="score-card-cat">{categoryLabel(check.category)}</span>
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
                                  style={{ transform: isExpanded ? 'rotate(270deg)' : 'rotate(90deg)', transition: 'transform 0.2s' }}
                                />
                              </span>

                              <div className="score-card-drawer" id={`${cardId}-body`} hidden={!isExpanded}>
                                <p className="score-drawer-heading">Technical finding</p>
                                <p className="score-drawer-detail">{check.detail}</p>
                                {check.remediation && (check.status === 'FAIL' || check.status === 'WARN') && (
                                  <>
                                    <p className="score-drawer-heading score-drawer-remediation-heading">How to fix this</p>
                                    <p className="score-drawer-detail score-drawer-remediation">{check.remediation}</p>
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

          <p className="score-note">
            {animatedCounts.total} checks evaluated against Designesy design system contract {CONTRACT_VERSION}.
            {result.a11yFloorApplied && (
              <span className="score-a11y-floor-notice"> · Accessibility floor applied: score capped at C (70) because accessibility &lt; 60%.</span>
            )}
            {result.hardFailCeilingApplied && (
              <span className="score-a11y-floor-notice"> · Hard-fail ceiling applied: {result.hardFailCeilingReason || 'A critical check failed, capping the overall score.'}</span>
            )}
            {result.slop && result.slop.total > 0 && (
              <span className="score-a11y-floor-notice"> · Anti-slop: −{result.slop.total}pt{result.slop.total !== 1 ? 's' : ''} ({result.slop.findings.length} pattern{result.slop.findings.length !== 1 ? 's' : ''} detected)</span>
            )}
            {result.originality && result.originality.points > 0 && (
              <span className="score-originality-notice"> · Originality: {result.originality.summary}</span>
            )}
          </p>

          {/* The one quiet line after a free result: a person can go further. */}
          <ReviewPrompt />
        </div>
      )}

      {status === 'idle' && (
        <div className="score-welcome-card">
          <p className="score-welcome-title">Score against a contract</p>
          <p className="score-hint">
            Enter a public page URL above (no https:// needed), and add your contract: a DESIGN.md or DTCG
            tokens file, pasted, uploaded or linked. The run returns {FIDELITY_DEFS.length} fidelity checks
            against your contract and {BASELINE_IDS.length} baseline checks that read no contract. A page
            without a contract gets the baseline findings and no grade. No login required.
          </p>
        </div>
      )}

      {history.length > 0 && (
        <section className="score-history-panel fade-up" aria-label="Recent scores">
          <div className="score-history-head">
            <p className="score-history-title">Recent scores</p>
            <button
              type="button"
              className="score-history-clear"
              onClick={handleClearHistory}
              data-cuelume-press="tick"
              aria-label="Clear recent scores"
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
                <div className={`score-history-emblem is-${entry.grade.toLowerCase()}`}>
                  {entry.grade}
                </div>
                <div className="score-history-body">
                  <span className="score-history-url" title={entry.url}>
                    {truncateUrl(entry.url)}
                  </span>
                  <span className="score-history-meta">
                    {fmtScore(entry.score)} /100 · {statusCount('PASS', entry.pass)} · {statusCount('FAIL', entry.fail)} · {relativeTime(entry.scoredAt)}
                  </span>
                </div>
                <button
                  type="button"
                  className="score-history-rerun"
                  onClick={() => {
                    setUrl(entry.url);
                    void runScore(entry.url);
                  }}
                  data-cuelume-hover="tick"
                  aria-label={`Re-score ${truncateUrl(entry.url)}`}
                >
                  Re-score
                </button>
              </li>
            ))}
          </ul>
          <p className="score-history-foot">
            Free tier keeps your last 5 scores in this browser.{' '}
            <a href="/pricing" className="text-link">Continuity</a> adds 30-day server-side history + drift alerts.
          </p>
        </section>
      )}
    </div>
  );
}