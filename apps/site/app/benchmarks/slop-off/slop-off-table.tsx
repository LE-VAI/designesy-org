'use client';

import { useMemo, useState } from 'react';
import { NotMeasured } from '../../lib/data/figure';
import type { ModelKey, PageKind } from '../../lib/data/slop-off-audit';

export interface SlopOffPageRow {
  id: string;
  kind: PageKind;
  model: ModelKey;
  baseline_fails: string[];
  axe_violation_nodes: number;
  overflow_375_px: number | null;
}

const MODEL_LABELS: Record<ModelKey, string> = {
  juice: 'Juice-1',
  astra: 'Astra',
  opus: 'Opus',
  gemini: 'Gemini',
  muse: 'Muse',
};

const KIND_LABELS: Record<PageKind, string> = {
  landing: 'Landing',
  'web-app': 'Web app',
  ios: 'iOS',
};

const PAGE_SIZE = 15;

export function SlopOffPagesTable({ pages }: { pages: SlopOffPageRow[] }) {
  const [modelFilter, setModelFilter] = useState<'all' | ModelKey>('all');
  const [kindFilter, setKindFilter] = useState<'all' | PageKind>('all');
  const [pageIndex, setPageIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    return pages.filter((p) => {
      if (modelFilter !== 'all' && p.model !== modelFilter) return false;
      if (kindFilter !== 'all' && p.kind !== kindFilter) return false;
      return true;
    });
  }, [pages, modelFilter, kindFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(pageIndex, totalPages - 1);
  const start = showAll ? 0 : safePage * PAGE_SIZE;
  const visible = showAll ? filtered : filtered.slice(start, start + PAGE_SIZE);

  const selectModel = (m: 'all' | ModelKey) => {
    setModelFilter(m);
    setPageIndex(0);
  };

  const selectKind = (k: 'all' | PageKind) => {
    setKindFilter(k);
    setPageIndex(0);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-20)' }}>
      <div className="wb-toolbar">
        <div className="wb-filter-group" role="group" aria-label="Filter pages by model">
          <button
            type="button"
            className="wb-tab"
            aria-pressed={modelFilter === 'all'}
            onClick={() => selectModel('all')}
          >
            All models ({pages.length})
          </button>
          {(['juice', 'astra', 'opus', 'gemini', 'muse'] as const).map((k) => (
            <button
              key={k}
              type="button"
              className="wb-tab"
              aria-pressed={modelFilter === k}
              onClick={() => selectModel(k)}
            >
              {MODEL_LABELS[k]}
            </button>
          ))}
        </div>

        <div className="wb-filter-group" role="group" aria-label="Filter pages by surface type">
          <button
            type="button"
            className="wb-tab"
            aria-pressed={kindFilter === 'all'}
            onClick={() => selectKind('all')}
          >
            All types
          </button>
          {(['landing', 'web-app', 'ios'] as const).map((k) => (
            <button
              key={k}
              type="button"
              className="wb-tab"
              aria-pressed={kindFilter === k}
              onClick={() => selectKind(k)}
            >
              {KIND_LABELS[k]}
            </button>
          ))}
        </div>
      </div>

      <div className="wb-toolbar">
        <p className="wb-label" role="status" aria-live="polite">
          {filtered.length === 0
            ? 'No pages match the selected filters.'
            : showAll
              ? `Showing all ${filtered.length} matching pages.`
              : `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length} pages (page ${safePage + 1} of ${totalPages}).`}
        </p>

        <div className="wb-filter-group">
          {!showAll && totalPages > 1 && (
            <>
              <button
                type="button"
                className="wb-tab"
                disabled={safePage === 0}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="wb-tab"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
              >
                Next
              </button>
            </>
          )}
          <button
            type="button"
            className="wb-tab"
            aria-pressed={showAll}
            onClick={() => setShowAll((v) => !v)}
          >
            {showAll ? `Paginate (${PAGE_SIZE}/page)` : `Show all ${filtered.length}`}
          </button>
        </div>
      </div>

      <div className="wb-table-wrap" data-scroll-region="Per-page baseline results">
        <table className="wb-table">
          <caption className="sr-only">
            Per-page baseline FAIL ids, axe-core violation nodes, and 375px overflow for all 115 pages.
          </caption>
          <thead>
            <tr>
              <th scope="col">Page</th>
              <th scope="col">Model</th>
              <th scope="col">Type</th>
              <th scope="col">Baseline FAILs</th>
              <th scope="col" className="is-num">axe nodes</th>
              <th scope="col" className="is-num">375px overflow</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <tr key={`${p.id}-${p.model}`}>
                <th scope="row">{p.id}</th>
                <td>{MODEL_LABELS[p.model] ?? p.model}</td>
                <td>{KIND_LABELS[p.kind] ?? p.kind}</td>
                <td>{p.baseline_fails.length ? p.baseline_fails.join(', ') : 'none'}</td>
                <td className="is-num">{p.axe_violation_nodes}</td>
                <td className="is-num">
                  {p.overflow_375_px === null ? <NotMeasured /> : `${p.overflow_375_px}px`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
