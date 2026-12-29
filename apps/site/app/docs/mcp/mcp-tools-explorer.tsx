'use client';

import { useMemo, useState } from 'react';

export interface McpToolItem {
  name: string;
  kind: string;
  desc: string;
  args: string;
  source: string;
}

export interface McpClientConfig {
  client: string;
  file: string;
  deeplink?: string;
  deeplinkLabel?: string;
  config: string;
  note: string;
}

type ToolFilter = 'all' | 'executable' | 'readonly';

function isReadOnly(kind: string): boolean {
  return kind.toLowerCase().includes('read-only');
}

export function McpToolsExplorer({ tools }: { tools: McpToolItem[] }) {
  const [filter, setFilter] = useState<ToolFilter>('executable');
  const [query, setQuery] = useState('');
  const [expandAll, setExpandAll] = useState(false);

  const counts = useMemo(() => {
    const readonly = tools.filter((t) => isReadOnly(t.kind)).length;
    return {
      all: tools.length,
      executable: tools.length - readonly,
      readonly,
    };
  }, [tools]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools
      .map((tool, index) => ({ tool, index }))
      .filter(({ tool }) => {
        if (q) {
          return (
            tool.name.toLowerCase().includes(q) ||
            tool.desc.toLowerCase().includes(q) ||
            tool.args.toLowerCase().includes(q) ||
            tool.kind.toLowerCase().includes(q)
          );
        }
        if (filter === 'readonly') return isReadOnly(tool.kind);
        if (filter === 'executable') return !isReadOnly(tool.kind);
        return true;
      });
  }, [tools, filter, query]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-24)' }}>
      <div className="wb-toolbar">
        <div className="wb-filter-group" role="group" aria-label="Filter MCP tools by category">
          <button
            type="button"
            className="wb-tab"
            aria-pressed={filter === 'executable' && !query.trim()}
            onClick={() => {
              setQuery('');
              setFilter('executable');
            }}
          >
            Executable &amp; framework ({counts.executable})
          </button>
          <button
            type="button"
            className="wb-tab"
            aria-pressed={filter === 'readonly' && !query.trim()}
            onClick={() => {
              setQuery('');
              setFilter('readonly');
            }}
          >
            Read-only ({counts.readonly})
          </button>
          <button
            type="button"
            className="wb-tab"
            aria-pressed={filter === 'all' && !query.trim()}
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
          >
            All ({counts.all})
          </button>
        </div>

        <div className="wb-filter-group">
          <label htmlFor="mcp-tool-search" className="sr-only">
            Search 17 MCP tools
          </label>
          <input
            id="mcp-tool-search"
            type="search"
            className="wb-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tools by name or arg"
          />
          <button
            type="button"
            className="wb-tab"
            aria-pressed={expandAll}
            onClick={() => setExpandAll((v) => !v)}
          >
            {expandAll ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      </div>

      <p className="wb-label" role="status" aria-live="polite">
        Showing {visible.length} of {tools.length} tools. Select any tool to inspect its schema, arguments, and source route.
      </p>

      <div className="wb-grid-2">
        {visible.map(({ tool, index }) => (
          <details
            key={`${tool.name}-${expandAll ? 'open' : 'closed'}`}
            className="wb-details"
            open={expandAll || Boolean(query.trim())}
          >
            <summary className="wb-summary">
              <span>
                <span className="wb-mono" style={{ marginInlineEnd: 'var(--space-12)' }}>
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>{tool.name}</span>
                <span
                  style={{
                    marginInlineStart: 'var(--space-12)',
                    fontSize: 'var(--text-label)',
                    fontWeight: 400,
                    color: 'var(--muted)',
                  }}
                >
                  {tool.kind}
                </span>
              </span>
            </summary>
            <div className="wb-details-body">
              <p className="wb-prose">{tool.desc}</p>
              <p className="wb-mono" style={{ margin: 0, overflowWrap: 'anywhere' }}>
                args: {tool.args}
              </p>
              <p className="wb-mono" style={{ margin: 0, overflowWrap: 'anywhere' }}>
                source:{' '}
                {tool.source.split(' + ').map((path, j) => (
                  <span key={path}>
                    {j > 0 && ' + '}
                    <a href={path} className="wb-link">
                      {path}
                    </a>
                  </span>
                ))}
              </p>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

export function McpClientConfigs({ configs }: { configs: McpClientConfig[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const shown = showAll ? configs : [configs[activeIndex]];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-24)' }}>
      <div className="wb-toolbar">
        <div className="wb-filter-group" role="group" aria-label="Select MCP client">
          {configs.map((cfg, idx) => (
            <button
              key={cfg.client}
              type="button"
              className="wb-tab"
              aria-pressed={!showAll && activeIndex === idx}
              onClick={() => {
                setShowAll(false);
                setActiveIndex(idx);
              }}
            >
              {cfg.client.split(' (')[0]}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="wb-tab"
          aria-pressed={showAll}
          onClick={() => setShowAll((v) => !v)}
        >
          {showAll ? 'Single client view' : `Show all ${configs.length}`}
        </button>
      </div>

      <div className={showAll ? 'wb-grid-2' : 'wb-grid-2'}>
        {shown.map((cfg) => (
          <div key={cfg.client} className="wb-cell">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-12)' }}>
              <h3 className="wb-h3">{cfg.client}</h3>
              {cfg.deeplink && (
                <a href={cfg.deeplink} className="wb-btn wb-btn--secondary">
                  {cfg.deeplinkLabel ?? 'Install'}
                </a>
              )}
            </div>
            <p className="wb-mono" style={{ margin: 0, overflowWrap: 'anywhere' }}>
              {cfg.file.split('\n').join(' · ')}
            </p>
            <pre className="wb-pre">
              <code data-scroll-region={`${cfg.client} config`}>{cfg.config}</code>
            </pre>
            <p className="wb-prose">{cfg.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
