'use client';

// The dimension filter of the /changelog log.
//
// The server renders each control as a link to its dimension's newest entry
// (#dim-<name>), so the row works with no JavaScript and every entry stays in
// the static HTML for search. Once the page hydrates, the same controls
// become pressed buttons in a labelled group: choosing one hides the entries
// of every other dimension at once, with no motion (a filter is used often
// and from the keyboard), and the visible status line under the row, a polite
// live region from the first paint, says how many entries show.
//
// A /changelog#dim-<name> link opens on its filter, and pressing a filter
// writes that hash back with history.replaceState, so a filtered view can be
// shared without adding a history step per press.

import { useCallback, useEffect, useState } from 'react';

export type FilterTab = { dim: string; label: string; count: number };

const rows = () => document.querySelectorAll<HTMLElement>('#changelog-log .cl-entry[data-dimension]');

function statusFor(tab: FilterTab, total: number): string {
  const noun = tab.count === 1 ? 'entry' : 'entries';
  return tab.dim === 'all'
    ? `Showing all ${total} entries, newest first.`
    : `Showing ${tab.count} ${tab.label} ${noun} of ${total}, newest first.`;
}

export function ChangelogFilters({ tabs }: { tabs: FilterTab[] }) {
  const total = tabs.find((t) => t.dim === 'all')?.count ?? 0;
  const [live, setLive] = useState(false);
  const [dim, setDim] = useState('all');
  const [status, setStatus] = useState(statusFor(tabs[0], total));

  const choose = useCallback(
    (next: string) => {
      const tab = tabs.find((t) => t.dim === next) ?? tabs[0];
      for (const row of rows()) row.hidden = tab.dim !== 'all' && row.dataset.dimension !== tab.dim;
      setDim(tab.dim);
      setStatus(statusFor(tab, total));
      return tab;
    },
    [tabs, total],
  );

  const press = (next: string) => {
    const tab = choose(next);
    const { pathname, search } = window.location;
    window.history.replaceState(null, '', tab.dim === 'all' ? pathname + search : `#dim-${tab.dim}`);
  };

  // After hydration the links become buttons, and a #dim-<name> hash (on
  // load or from a link elsewhere on the page) opens on its filter.
  useEffect(() => {
    setLive(true);
    const fromHash = () => {
      const named = /^#dim-([a-z]+)$/.exec(window.location.hash)?.[1];
      if (named && tabs.some((t) => t.dim === named)) {
        choose(named);
        document.getElementById('changelog-log')?.scrollIntoView();
      }
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [choose, tabs]);

  return (
    <div className="cl-filters">
      <div
        id="changelog-tabs"
        className="wb-filter-group cl-tabs"
        role={live ? 'group' : undefined}
        aria-label={live ? 'Filter the log by dimension' : undefined}
      >
        {tabs.map((t) =>
          live ? (
            <button
              key={t.dim}
              type="button"
              className="wb-tab changelog-tab"
              data-dimension={t.dim}
              aria-pressed={dim === t.dim}
              onClick={() => press(t.dim)}
            >
              {`${t.label} `}
              <span className="cl-tab-count">{t.count}</span>
            </button>
          ) : (
            <a
              key={t.dim}
              href={t.dim === 'all' ? '#changelog-log' : `#dim-${t.dim}`}
              className="wb-tab changelog-tab"
              data-dimension={t.dim}
            >
              {`${t.label} `}
              <span className="cl-tab-count">{t.count}</span>
            </a>
          ),
        )}
      </div>
      <p className="wb-note cl-status" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
