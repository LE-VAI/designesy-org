'use client';

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { checkUrl } from '../lib/engine/command-bar';
import { TARGET_EVENT } from '../lib/engine/engine-next';
import { normalizeUrl, stamp, useAutoRun, useEngineRun } from '../lib/engine/use-engine-run';
import { display, hostOf, toOutcomes, type Outcomes, type Phase, type RegistryView } from '../lib/engine/types';
import { STATUS_LABEL, fmtScore, isNoContract, statusCountWords } from '../score/verdict';
import { ContractAttach, EMPTY_CONTRACT_DRAFT, attachedOf, contractPayload, type ContractDraft } from '../score/contract-attach';
import { compareNoContractAnnouncement } from '../lib/compare-copy';
import { CompareNoContractSide } from './compare-no-contract';

type TokenDiffEntry = { token: string; valueA?: string; valueB?: string };
type RenameCandidate = { from: string; to: string; distance: number; valueA: string; valueB: string };
type ContrastDriftEntry = { token: string; valueA: string; valueB: string; contrastA: number; contrastB: number; drift: number };

type CompareResponse = {
  ok: boolean;
  urlA?: string;
  urlB?: string;
  mode?: 'no-contract';
  scope?: 'contract' | 'no-contract';
  score?: number | null;
  grade?: string | null;
  nullReason?: { code: string; detail: string };
  designMd?: { url: string; found: boolean; usable: boolean; bytes: number | null; detail?: string } | null;
  designMdB?: { url: string; found: boolean; usable: boolean; bytes: number | null; detail?: string } | null;
  contract?: { name?: string | null; format?: string; source?: string; url?: string; digest?: string };
  pass?: number;
  warn?: number;
  fail?: number;
  skip?: number;
  total?: number;
  tokensA?: number;
  tokensB?: number;
  added?: TokenDiffEntry[];
  removed?: TokenDiffEntry[];
  renamed?: RenameCandidate[];
  valueChanged?: TokenDiffEntry[];
  scaleDiff?: {
    spacing: { a: number; b: number; delta: number };
    radius: { a: number; b: number; delta: number };
    colors: { a: number; b: number; delta: number };
  };
  structureDelta?: {
    countA: number;
    countB: number;
    countDelta: number;
    categoriesA: Record<string, number>;
    categoriesB: Record<string, number>;
  };
  contrastDrift?: ContrastDriftEntry[];
  scoreDelta?: { scoreA: number; scoreB: number; delta: number; gradeA: string; gradeB: string } | null;
  checks?: { id: string; item: string; status: string; detail: string }[];
  error?: string;
};

type View = 'added' | 'removed' | 'renamed' | 'changed' | 'contrast';
type CheckFilter = 'all' | 'work' | 'passed';

/** Only a value that parses as a color gets a swatch: a remote site's CSS
    value never reaches a style that could load a url(). */
const COLOR = /^(#[0-9a-f]{3,8}|(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\([^()]*\))$/i;

function Swatch({ value }: { value?: string }) {
  if (!value || !COLOR.test(value.trim())) return null;
  return <span className="cmp-swatch" style={{ background: value.trim() }} aria-hidden="true" />;
}

/** Scores arrive as floats (66.9, and deltas like -13.399999); one decimal at most. */
function num(n: number) {
  return String(Math.round(n * 10) / 10);
}

function signed(n: number) {
  return n > 0 ? `+${num(n)}` : num(n);
}

function CompareShare({ path, text }: { path: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const shareUrl = `${origin}${path}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard refused: external share links below remain usable */
    }
  };

  return (
    <div className="wb-actions">
      <button
        type="button"
        className="wb-btn wb-btn--secondary"
        onClick={copy}
        data-cuelume-press="tick"
      >
        <span aria-hidden="true">{copied ? 'Link copied' : 'Copy link'}</span>
        <span className="sr-only">Copy link to this comparison</span>
      </button>
      <a
        className="wb-btn wb-btn--ghost"
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        data-cuelume-press="tick"
      >
        Share on X
      </a>
      <a
        className="wb-btn wb-btn--ghost"
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        data-cuelume-press="tick"
      >
        Share on LinkedIn
      </a>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? 'Comparison link copied to clipboard.' : ''}
      </span>
    </div>
  );
}

function CompareReadout({
  name,
  registry,
  phase,
  target,
  hostA,
  hostB,
  outcomes,
  verdictNode,
  doneAnnouncement,
  diffValues,
  counts,
  view,
  onViewChange,
  diffTable,
  diffSub,
  checksSub,
  error,
  errorText,
  sharePath,
  shareText,
  contractName,
  gradedSummary,
}: {
  name: string;
  registry: RegistryView;
  phase: Phase;
  target: string;
  hostA: string;
  hostB: string;
  outcomes: Outcomes;
  verdictNode?: ReactNode;
  doneAnnouncement?: string;
  diffValues: Record<string, { a?: ReactNode; b?: ReactNode }>;
  counts: Record<View, number>;
  view: View;
  onViewChange: (next: View) => void;
  diffTable: ReactNode;
  diffSub: string;
  checksSub: string;
  error: ReactNode;
  errorText: string;
  sharePath: string;
  shareText: string;
  contractName?: string | null;
  gradedSummary?: { grade: string; score: number; pass?: number; warn?: number; fail?: number } | null;
}) {
  const [filter, setFilter] = useState<CheckFilter>('all');

  const groupLabelOf = new Map(registry.groups.map((g) => [g.id, g.label]));

  const checkCounts = registry.checks.reduce(
    (acc, c) => {
      const outcome = outcomes[c.id];
      if (!outcome) return acc;
      acc.all += 1;
      if (outcome.status === 'FAIL' || outcome.status === 'WARN') acc.work += 1;
      else if (outcome.status === 'PASS') acc.passed += 1;
      return acc;
    },
    { all: 0, work: 0, passed: 0 },
  );

  const visibleChecks = registry.checks.filter((c) => {
    if (phase !== 'done' || filter === 'all') return true;
    const outcome = outcomes[c.id]?.status;
    if (filter === 'work') return outcome === 'FAIL' || outcome === 'WARN';
    return outcome === 'PASS';
  });

  const announce =
    phase === 'done' && doneAnnouncement
      ? `${name}: ${doneAnnouncement}`
      : phase === 'done' && gradedSummary
        ? `${name}: grade ${gradedSummary.grade}, ${fmtScore(gradedSummary.score)} out of 100. ${gradedSummary.pass ?? 0} ${statusCountWords('PASS', gradedSummary.pass ?? 0)}, ${gradedSummary.warn ?? 0} ${statusCountWords('WARN', gradedSummary.warn ?? 0)}, ${gradedSummary.fail ?? 0} ${statusCountWords('FAIL', gradedSummary.fail ?? 0)}.`
        : phase === 'error'
          ? `${name} stopped without a result.${errorText ? ` ${errorText}` : ''}`
          : '';

  const outcomeLabel = (checkId: string) => {
    if (phase === 'running') return 'Checking';
    if (phase === 'done' && outcomes[checkId]) return STATUS_LABEL[outcomes[checkId].status] ?? outcomes[checkId].status;
    return 'Ready';
  };

  const diffOptions: { value: View; label: string }[] = [
    { value: 'changed', label: `Changed (${counts.changed})` },
    { value: 'added', label: `Only A (${counts.added})` },
    { value: 'removed', label: `Only B (${counts.removed})` },
    { value: 'renamed', label: `Renamed (${counts.renamed})` },
    { value: 'contrast', label: `Contrast (${counts.contrast})` },
  ];

  const activeDiffCount = counts[view];

  return (
    <div className="cmp-inst eg-inst">
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      <div className="cmp-readout wb-grid-2">
        <div className="wb-cell">
          {phase === 'running' ? (
            <>
              <p className="wb-label">Checking</p>
              <h3 className="wb-h3">{`Running ${registry.checks.length} checks on ${target}`}</h3>
              <p className="wb-prose">
                Fetching both URLs in parallel, extracting every custom property, and diffing each dimension.
              </p>
            </>
          ) : phase === 'error' ? (
            <>
              <p className="wb-label">No result</p>
              <h3 className="wb-h3">Comparison stopped</h3>
              <div className="wb-prose cmp-error-text">{error}</div>
            </>
          ) : phase === 'done' && verdictNode ? (
            verdictNode
          ) : (
            <>
              <p className="wb-label">Verdict</p>
              <h3 className="wb-h3">Waiting for two URLs</h3>
              <p className="wb-prose">
                Name two sites and each dimension fills with both answers, A on the left and B on the right.
              </p>
              <p className="wb-note">
                The diff is the result. With a contract, completeness grade counts pass 1, warn 0.5, fail 0.
              </p>
            </>
          )}
        </div>

        <div className="wb-cell wb-wall">
          {phase === 'done' && target ? (
            <>
              <p className="wb-label">Run record</p>
              <h3 className="wb-h3">{target}</h3>
              <p className="wb-note">{diffSub}</p>
              {contractName && (
                <p className="wb-note">{`Contract: ${contractName}`}</p>
              )}
              {sharePath && <CompareShare path={sharePath} text={shareText} />}
            </>
          ) : (
            <>
              <p className="wb-label">How to read it</p>
              <dl className="cmp-ref-list">
                <div className="cmp-ref-item">
                  <dt>Only on A, only on B</dt>
                  <dd className="wb-note">A token one site declares and the other lacks.</dd>
                </div>
                <div className="cmp-ref-item">
                  <dt>Value changed</dt>
                  <dd className="wb-note">Same name, different value: the core of drift between two systems.</dd>
                </div>
                <div className="cmp-ref-item">
                  <dt>Renamed</dt>
                  <dd className="wb-note">Names two edits apart or closer, flagged as a likely rename.</dd>
                </div>
                <div className="cmp-ref-item">
                  <dt>Scale stops</dt>
                  <dd className="wb-note">Steps of spacing, radius and color, counted on each side.</dd>
                </div>
              </dl>
              <p className="wb-note">
                With a contract, the grade says whether every dimension could be computed. The diff is the answer.
              </p>
            </>
          )}
        </div>
      </div>

      {phase === 'done' && (
        <div className="cmp-block cmp-subband">
          <div className="wb-sec-head">
            <h3 className="wb-h2" id="cmp-diff-h">The diff</h3>
            <p className="wb-note">{diffSub}</p>
          </div>
          <div className="wb-toolbar">
            <div className="wb-filter-group" role="group" aria-label="Token diff views">
              {diffOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="wb-tab"
                  aria-pressed={view === opt.value}
                  onClick={() => onViewChange(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="wb-label" role="status" aria-live="polite">
              {`Showing ${activeDiffCount} ${activeDiffCount === 1 ? 'entry' : 'entries'} in ${view}.`}
            </p>
          </div>
          {diffTable}
        </div>
      )}

      <div className="cmp-block cmp-subband">
        <div className="wb-sec-head">
          <h3 className="wb-h2" id="cmp-checks-h">Checks</h3>
          <p className="wb-note">{checksSub}</p>
        </div>

        {phase === 'done' && (
          <div className="wb-toolbar">
            <div className="wb-filter-group" role="group" aria-label="Filter compare checks">
              <button
                type="button"
                className="wb-tab"
                aria-pressed={filter === 'all'}
                onClick={() => setFilter('all')}
              >
                {`All (${checkCounts.all})`}
              </button>
              <button
                type="button"
                className="wb-tab"
                aria-pressed={filter === 'work'}
                onClick={() => setFilter('work')}
              >
                {`Needs work (${checkCounts.work})`}
              </button>
              <button
                type="button"
                className="wb-tab"
                aria-pressed={filter === 'passed'}
                onClick={() => setFilter('passed')}
              >
                {`Passed (${checkCounts.passed})`}
              </button>
            </div>
            <p className="wb-label" role="status" aria-live="polite">
              {`Showing ${visibleChecks.length} of ${registry.checks.length} checks.`}
            </p>
          </div>
        )}

        <div className="wb-table-wrap" data-scroll-region="Compare dimension checks">
          <table className="wb-table">
            <caption className="sr-only">
              Eight deterministic compare dimensions read from both live URLs.
            </caption>
            <thead>
              <tr>
                <th scope="col">Check</th>
                <th scope="col">Group</th>
                <th scope="col">{hostA || 'Site A'}</th>
                <th scope="col">{hostB || 'Site B'}</th>
                <th scope="col">Criterion and finding</th>
                <th scope="col">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {visibleChecks.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    {filter === 'work' ? 'Nothing here needs work.' : 'No checks in this view.'}
                  </td>
                </tr>
              ) : (
                visibleChecks.map((c) => {
                  const outcome = phase === 'done' ? outcomes[c.id] : undefined;
                  const state = phase === 'done' && outcome ? outcome.status : undefined;
                  const vals = phase === 'done' ? diffValues[c.id] : undefined;
                  return (
                    <tr key={c.id}>
                      <th scope="row">
                        <div className="cmp-check-cell">
                          <span className="wb-mono">{c.id}</span>
                          <span>{c.label}</span>
                        </div>
                      </th>
                      <td>{groupLabelOf.get(c.group) ?? c.group}</td>
                      <td>{vals?.a ?? (phase === 'done' ? 'None' : 'Pending')}</td>
                      <td>{vals?.b ?? (phase === 'done' ? 'None' : 'Pending')}</td>
                      <td>
                        <div className="cmp-detail-stack">
                          <span>{outcome?.detail ? display(outcome.detail) : c.item}</span>
                          <span className="wb-note">{`Passes when: ${c.pass}`}</span>
                          {outcome && (
                            <span className="wb-mono">{`${registry.machine} · ${c.id}`}</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="cmp-outcome" data-outcome={state}>
                          <span className="cmp-dot" data-outcome={state} aria-hidden="true" />
                          <span>{outcomeLabel(c.id)}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function CompareForm({ initialA, initialB, registry }: { initialA: string; initialB: string; registry: RegistryView }) {
  const inputAId = useId();
  const inputBId = useId();
  const helperId = useId();
  const inputARef = useRef<HTMLInputElement | null>(null);
  const inputBRef = useRef<HTMLInputElement | null>(null);

  const [urlA, setUrlA] = useState(initialA);
  const [urlB, setUrlB] = useState(initialB);
  const [activeField, setActiveField] = useState<'a' | 'b'>('a');
  const [refused, setRefused] = useState<{ field: 'a' | 'b'; message: string } | null>(null);
  const [view, setView] = useState<View>('changed');
  const [draft, setDraft] = useState<ContractDraft>(EMPTY_CONTRACT_DRAFT);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const { phase, result, error, when, run } = useEngineRun<CompareResponse>('/api/compare', 'compare engine');
  const [pair, setPair] = useState({ a: '', b: '' });

  const start = (a: string, b: string) => {
    const na = normalizeUrl(a);
    const nb = normalizeUrl(b);
    if (!na || !nb) return;
    let body: Record<string, unknown> = { urlA: na, urlB: nb };
    if (attachedOf(draft).kind !== 'none') {
      const payload = contractPayload(draft);
      if (!payload.ok) {
        setAttachError(payload.error);
        setAttachOpen(true);
        return;
      }
      body = { urlA: na, urlB: nb, contract: payload.contract };
    }
    setAttachError(null);
    setPair({ a: na, b: nb });
    run(`${na} ${nb}`, body).then((data) => {
      // Open on the first view that has rows, in order of how much each says.
      if (!data) return;
      // No contract, no grade: when site A publishes a usable /DESIGN.md,
      // fill it in as a linked contract so one click runs contract mode.
      if (isNoContract(data) && data.designMd?.usable) {
        setDraft((d) => (attachedOf(d).kind === 'none' ? { ...d, source: 'link', link: data.designMd!.url } : d));
      }
      const order: [View, number][] = [
        ['changed', data.valueChanged?.length ?? 0],
        ['renamed', data.renamed?.length ?? 0],
        ['contrast', data.contrastDrift?.length ?? 0],
        ['added', data.added?.length ?? 0],
        ['removed', data.removed?.length ?? 0],
      ];
      setView((order.find(([, n]) => n > 0) ?? order[0])[0]);
    });
  };
  // A shared link opens on its comparison only when it names both sides.
  useAutoRun(initialA && initialB ? `${initialA} ${initialB}` : '', () => start(initialA, initialB));

  const onSubmit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (phase === 'running') return;
    const fields: { key: 'a' | 'b'; value: string; ref: HTMLInputElement | null }[] = [
      { key: 'a', value: urlA, ref: inputARef.current },
      { key: 'b', value: urlB, ref: inputBRef.current },
    ];
    for (const f of fields) {
      if (!f.value.trim()) {
        setActiveField(f.key);
        setRefused({ field: f.key, message: 'Add a URL first, like example.com.' });
        f.ref?.focus();
        return;
      }
      const checked = checkUrl(f.value, 'page');
      if (checked && !checked.ok) {
        setActiveField(f.key);
        setRefused({ field: f.key, message: checked.plain });
        f.ref?.focus();
        return;
      }
    }
    setRefused(null);
    start(urlA, urlB);
  };

  const outcomes = toOutcomes(result?.checks);
  const hostA = pair.a ? hostOf(pair.a) : '';
  const hostB = pair.b ? hostOf(pair.b) : '';
  const r = result;
  const noContract = !!r && phase === 'done' && isNoContract(r);
  const modeLabel = noContract ? 'No grade' : 'Strict rules';
  const busy = phase === 'running';
  const activeVal = activeField === 'a' ? urlA : urlB;
  const live = !refused ? checkUrl(activeVal, 'page') : null;

  const diffValues: Record<string, { a?: ReactNode; b?: ReactNode }> = r
    ? {
        c01: { a: 'fetched', b: 'fetched' },
        c02: { a: `${r.tokensA ?? 0} tokens`, b: `${r.tokensB ?? 0} tokens` },
        c03: {
          a: `${r.added?.length ?? 0} only here`,
          b: `${r.removed?.length ?? 0} only here`,
        },
        c04: { a: `${r.renamed?.length ?? 0} pairs`, b: `${r.renamed?.length ?? 0} pairs` },
        c05: r.scaleDiff
          ? {
              a: `spacing ${r.scaleDiff.spacing.a} · radius ${r.scaleDiff.radius.a} · color ${r.scaleDiff.colors.a}`,
              b: `spacing ${r.scaleDiff.spacing.b} · radius ${r.scaleDiff.radius.b} · color ${r.scaleDiff.colors.b}`,
            }
          : {},
        c06: r.structureDelta ? { a: `${r.structureDelta.countA}`, b: `${r.structureDelta.countB}` } : {},
        c07: { a: `${r.contrastDrift?.length ?? 0} pairs`, b: `${r.contrastDrift?.length ?? 0} pairs` },
        c08: r.scoreDelta
          ? { a: `${r.scoreDelta.gradeA} ${num(r.scoreDelta.scoreA)}`, b: `${r.scoreDelta.gradeB} ${num(r.scoreDelta.scoreB)}` }
          : noContract
            ? { a: 'no contract', b: 'no contract' }
            : { a: 'not run', b: 'not run' },
      }
    : {};

  const counts: Record<View, number> = {
    added: r?.added?.length ?? 0,
    removed: r?.removed?.length ?? 0,
    renamed: r?.renamed?.length ?? 0,
    changed: r?.valueChanged?.length ?? 0,
    contrast: r?.contrastDrift?.length ?? 0,
  };

  let table: ReactNode = null;
  if (r) {
    if (view === 'added' || view === 'removed') {
      const rows = (view === 'added' ? r.added : r.removed) ?? [];
      const host = view === 'added' ? hostA : hostB;
      table = rows.length ? (
        <div className="wb-table-wrap" data-scroll-region={`Tokens only on ${host}`}>
          <table className="wb-table">
            <caption className="sr-only">{`Tokens declared only on ${host}.`}</caption>
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">{`Value on ${host}`}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e, i) => (
                <tr key={`${e.token}-${i}`}>
                  <th scope="row" className="wb-mono">{e.token}</th>
                  <td>
                    <span className="cmp-val">
                      <Swatch value={e.valueA || e.valueB} />
                      <span>{e.valueA || e.valueB || ''}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="wb-prose">{`Every token on ${host} also exists on the other site.`}</p>
      );
    } else if (view === 'renamed') {
      const rows = r.renamed ?? [];
      table = rows.length ? (
        <div className="wb-table-wrap" data-scroll-region="Likely renamed tokens">
          <table className="wb-table">
            <caption className="sr-only">Token pairs flagged as likely renames within two edits.</caption>
            <thead>
              <tr>
                <th scope="col">{`On ${hostA}`}</th>
                <th scope="col">{`On ${hostB}`}</th>
                <th scope="col" className="is-num">Edit distance</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e, i) => (
                <tr key={`${e.from}-${e.to}-${i}`}>
                  <td>
                    <div className="cmp-check-cell">
                      <span className="wb-mono">{e.from}</span>
                      <span className="cmp-val">
                        <Swatch value={e.valueA} />
                        <span>{e.valueA}</span>
                      </span>
                    </div>
                  </td>
                  <td>
                    <div className="cmp-check-cell">
                      <code className="wb-mono">{e.to}</code>
                      <span className="cmp-val">
                        <Swatch value={e.valueB} />
                        <span>{e.valueB}</span>
                      </span>
                    </div>
                  </td>
                  <td className="is-num">{e.distance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="wb-prose">No two token names are close enough to read as a rename.</p>
      );
    } else if (view === 'changed') {
      const rows = r.valueChanged ?? [];
      table = rows.length ? (
        <div className="wb-table-wrap" data-scroll-region="Tokens with changed values">
          <table className="wb-table">
            <caption className="sr-only">{`Shared tokens whose values differ between ${hostA} and ${hostB}.`}</caption>
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">{hostA}</th>
                <th scope="col">{hostB}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e, i) => (
                <tr key={`${e.token}-${i}`}>
                  <th scope="row" className="wb-mono">{e.token}</th>
                  <td>
                    <span className="cmp-val">
                      <Swatch value={e.valueA} />
                      <span>{e.valueA ?? ''}</span>
                    </span>
                  </td>
                  <td>
                    <span className="cmp-val">
                      <Swatch value={e.valueB} />
                      <span>{e.valueB ?? ''}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="wb-prose">Every token the two sites share has the same value on both.</p>
      );
    } else {
      const rows = r.contrastDrift ?? [];
      table = rows.length ? (
        <div className="wb-table-wrap" data-scroll-region="Color contrast drift">
          <table className="wb-table">
            <caption className="sr-only">{`Shared color tokens whose WCAG contrast ratio changed between ${hostA} and ${hostB}.`}</caption>
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">{hostA}</th>
                <th scope="col">{hostB}</th>
                <th scope="col" className="is-num">Change</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e, i) => (
                <tr key={`${e.token}-${i}`}>
                  <th scope="row" className="wb-mono">{e.token}</th>
                  <td>
                    <span className="cmp-val">
                      <Swatch value={e.valueA} />
                      <span>{`${e.valueA} (${e.contrastA}:1)`}</span>
                    </span>
                  </td>
                  <td>
                    <span className="cmp-val">
                      <Swatch value={e.valueB} />
                      <span>{`${e.valueB} (${e.contrastB}:1)`}</span>
                    </span>
                  </td>
                  <td className={`is-num${e.drift > 0 ? ' cmp-delta-up' : e.drift < 0 ? ' cmp-delta-down' : ''}`}>
                    {signed(e.drift)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="wb-prose">No color the two sites share changed its contrast.</p>
      );
    }
  }

  const gradedSummary =
    r && !noContract && typeof r.grade === 'string' && typeof r.score === 'number'
      ? { grade: r.grade, score: r.score, pass: r.pass, warn: r.warn, fail: r.fail }
      : null;

  const verdictNode = r ? (
    noContract ? (
      <CompareNoContractSide url={pair.a} result={r} />
    ) : (
      <>
        <p className="wb-label">The diff</p>
        {gradedSummary && (
          <div className="cmp-grade-row">
            <span
              className="cmp-grade-letter"
              style={{ color: `var(--grade-${gradedSummary.grade.toLowerCase()}-ink)` }}
            >
              {gradedSummary.grade}
            </span>
            <p className="wb-figure">{`${fmtScore(gradedSummary.score)} /100`}</p>
          </div>
        )}
        <dl className="cmp-figs">
          <div className="cmp-fig-item">
            <dt>Only on A</dt>
            <dd>{counts.added}</dd>
          </div>
          <div className="cmp-fig-item">
            <dt>Only on B</dt>
            <dd>{counts.removed}</dd>
          </div>
          <div className="cmp-fig-item">
            <dt>Value changed</dt>
            <dd>{counts.changed}</dd>
          </div>
          <div className="cmp-fig-item">
            <dt>Renamed</dt>
            <dd>{counts.renamed}</dd>
          </div>
          {r.scoreDelta && (
            <div className="cmp-fig-item">
              <dt>Contract score</dt>
              <dd>{`${num(r.scoreDelta.scoreA)} vs ${num(r.scoreDelta.scoreB)}`}</dd>
            </div>
          )}
          {r.scoreDelta && (
            <div className="cmp-fig-item">
              <dt>B against A</dt>
              <dd className={r.scoreDelta.delta > 0 ? 'cmp-delta-up' : r.scoreDelta.delta < 0 ? 'cmp-delta-down' : undefined}>
                {signed(r.scoreDelta.delta)}
              </dd>
            </div>
          )}
        </dl>
        {gradedSummary && (
          <p className="wb-note">
            {`Diff completeness ${gradedSummary.grade} ${fmtScore(gradedSummary.score)} /100 · ${gradedSummary.pass ?? 0} pass · ${gradedSummary.warn ?? 0} warn · ${gradedSummary.fail ?? 0} fail`}
          </p>
        )}
      </>
    )
  ) : null;

  const targetLabel = hostA && hostB ? `${hostA} and ${hostB}` : '';
  const diffSub = r
    ? [
        `${hostA} against ${hostB}`,
        `${r.tokensA ?? 0} and ${r.tokensB ?? 0} tokens`,
        stamp(when),
      ].filter(Boolean).join(' · ')
    : `${registry.checks.length} dimensions · ready`;
  const checksSub = r
    ? [`${r.total ?? registry.checks.length} checks on the diff`, modeLabel, stamp(when)].filter(Boolean).join(' · ')
    : `${registry.checks.length} checks · two read both sites, six diff the token sets`;

  return (
    <div className="cmp-bench">
      <form className="cmp-form eg-bar" onSubmit={onSubmit} noValidate aria-busy={busy}>
        <div className="wb-grid-2">
          <div className="wb-cell">
            <label htmlFor={inputAId} className="wb-label">
              First URL, site A
            </label>
            <div className="cmp-input-well eg-bar-field" data-invalid={refused?.field === 'a' ? '' : undefined}>
              <input
                ref={inputARef}
                id={inputAId}
                className="wb-input cmp-input eg-bar-input"
                type="text"
                inputMode="url"
                enterKeyHint="go"
                autoComplete="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={urlA}
                onFocus={() => setActiveField('a')}
                onChange={(ev) => {
                  setActiveField('a');
                  if (refused?.field === 'a') setRefused(null);
                  setUrlA(ev.target.value);
                }}
                placeholder="Your site, like stripe.com"
                readOnly={busy}
                aria-invalid={refused?.field === 'a' ? true : undefined}
                aria-describedby={helperId}
              />
            </div>
          </div>
          <div className="wb-cell wb-wall">
            <label htmlFor={inputBId} className="wb-label">
              Second URL, site B
            </label>
            <div className="cmp-input-well eg-bar-field" data-invalid={refused?.field === 'b' ? '' : undefined}>
              <input
                ref={inputBRef}
                id={inputBId}
                className="wb-input cmp-input eg-bar-input"
                type="text"
                inputMode="url"
                enterKeyHint="go"
                autoComplete="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={urlB}
                onFocus={() => setActiveField('b')}
                onChange={(ev) => {
                  setActiveField('b');
                  if (refused?.field === 'b') setRefused(null);
                  setUrlB(ev.target.value);
                }}
                placeholder="A reference, like adyen.com"
                readOnly={busy}
                aria-invalid={refused?.field === 'b' ? true : undefined}
                aria-describedby={helperId}
              />
            </div>
          </div>
        </div>

        <div className="wb-actions cmp-actions">
          <button type="submit" className="wb-btn wb-btn--primary" aria-busy={busy} data-cuelume-press="sparkle">
            {busy ? 'Comparing' : 'Compare'}
          </button>
          <ContractAttach
            draft={draft}
            onChange={(next) => {
              setAttachError(null);
              setDraft(next);
            }}
            open={attachOpen}
            onToggle={setAttachOpen}
            disabled={busy}
            error={attachError}
          />
        </div>

        <p id={helperId} className={`wb-note${refused ? ' cmp-error-text' : ''}`}>
          {refused
            ? refused.message
            : live
              ? `${activeField === 'a' ? 'Site A' : 'Site B'}: ${live.plain}`
              : 'Each side is fetched fresh, then diffed token by token. Contract mode grades the diff and runs the score delta; with no contract the checks come back as findings.'}
        </p>
        <span className="sr-only" role="status">
          {refused ? refused.message : ''}
        </span>
      </form>

      <CompareReadout
        name="Compare"
        registry={registry}
        phase={phase}
        target={targetLabel}
        hostA={hostA}
        hostB={hostB}
        outcomes={outcomes}
        verdictNode={verdictNode}
        doneAnnouncement={noContract && r ? compareNoContractAnnouncement(r) : undefined}
        diffValues={diffValues}
        counts={counts}
        view={view}
        onViewChange={setView}
        diffTable={table}
        diffSub={diffSub}
        checksSub={checksSub}
        error={
          <>
            <p>
              <strong>{targetLabel || 'These URLs'}</strong> could not be compared.
            </p>
            <p>{error}</p>
          </>
        }
        errorText={error}
        sharePath={pair.a && pair.b ? `/compare?a=${encodeURIComponent(pair.a)}&b=${encodeURIComponent(pair.b)}` : ''}
        shareText={`Designesy compare: ${hostA} and ${hostB}`}
        contractName={r?.contract?.name ?? null}
        gradedSummary={gradedSummary}
      />
    </div>
  );
}

export function CompareNextSteps({
  engineCheckCount,
  contractVersion,
  contractStatus,
}: {
  engineCheckCount: number;
  contractVersion: string;
  contractStatus: string;
}) {
  const [target, setTarget] = useState('');

  useEffect(() => {
    const on = (e: Event) => {
      const raw = String((e as CustomEvent).detail || '');
      setTarget(raw.split(/\s+/)[0] || '');
    };
    window.addEventListener(TARGET_EVENT, on);
    return () => window.removeEventListener(TARGET_EVENT, on);
  }, []);

  const withUrl = (route: string) => (target ? `${route}?url=${encodeURIComponent(target)}` : route);

  const items = [
    {
      href: withUrl('/monitor'),
      route: '/monitor',
      title: 'Watch one of them',
      desc: 'Monitor re-runs the drift checks on a site and flags tokens that change between runs.',
    },
    {
      href: withUrl('/score'),
      route: '/score',
      title: 'Score one of them',
      desc: `The ${engineCheckCount}-check contract score, drift and AI readiness on one URL, with one combined score.`,
    },
    {
      href: withUrl('/guardrails'),
      route: '/guardrails',
      title: 'Freeze the one you trust',
      desc: "Guardrails turns a site's tokens into a build contract for AI coding agents.",
    },
    {
      href: '/contracts/compare',
      route: '/contracts/compare',
      title: 'Read the compare contract',
      desc: `Contract ${contractVersion} (${contractStatus}): the eight diff dimensions and completeness rules behind this tool.`,
    },
  ];

  return (
    <div className="wb-grid-4">
      {items.map((item, idx) => (
        <div key={item.route} className={`wb-cell${idx > 0 ? ' wb-wall' : ''}`}>
          <p className="wb-mono cmp-path">{item.route}</p>
          <h3 className="wb-h3">
            <Link href={item.href} className="wb-link">
              {item.title}
            </Link>
          </h3>
          <p className="wb-note">{item.desc}</p>
        </div>
      ))}
    </div>
  );
}
