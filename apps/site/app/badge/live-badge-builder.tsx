'use client';

// The /badge page's lead embed builder: type a site, see its live badge, copy
// the embed. The preview and snippets change on submit, never per keystroke.

import { useId, useRef, useState, type FormEvent } from 'react';
import { endsInANumber, isOtherNumericForm, typedHost, withoutTrailingDots } from '../lib/typed-host';
import { SnippetCopy } from './snippet-copy';

const ORIGIN = 'https://www.designesy.org';

type Ground = 'dark' | 'light';

const GROUNDS: { value: Ground; label: string; hint: string }[] = [
  { value: 'dark', label: 'Dark', hint: 'The badge on ink, for light pages. The default.' },
  { value: 'light', label: 'Light', hint: 'The badge on white, for dark pages: adds theme=light.' },
];

// The paper each specimen sits on: the host page the ground is made for.
const PAPER: Record<Ground, string> = { dark: '#f3f4f6', light: '#0a0a0a' };

const REST_NOTE =
  'Draws the site’s live badge and writes its embed code: a contract score for designesy.org, and “No contract” for any other site.';

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

function isPrivateHost(host: string): boolean {
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  if (host.startsWith('[')) return true;
  if (!IPV4.test(host)) return false;
  const [a, b] = host.split('.').map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

type SiteCheck =
  | { ok: true; target: string; host: string; plain: string }
  | { ok: false; plain: string };

function checkSiteUrl(raw: string): SiteCheck | null {
  const v = raw.trim();
  if (!v) return null;
  if (/\s/.test(v)) return { ok: false, plain: 'A web address has no spaces. Paste one URL.' };
  const typedUrl = /^[a-z][a-z0-9+.-]*:\/\//i.test(v) ? v : `https://${v}`;
  let u: URL;
  try {
    u = new URL(typedUrl);
  } catch {
    return { ok: false, plain: 'That is not a web address yet.' };
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') {
    return { ok: false, plain: 'Only http and https addresses can be read.' };
  }
  const host = u.hostname.toLowerCase();
  if (isPrivateHost(endsInANumber(host) ? withoutTrailingDots(host) : host)) {
    return {
      ok: false,
      plain: 'The engine reads public sites. Local and private addresses are out of its reach.',
    };
  }
  const typed = typedHost(typedUrl);
  if (typed === null) return { ok: false, plain: 'That is not a web address yet.' };
  if (isOtherNumericForm(typed)) {
    return { ok: false, plain: 'Write an IP address as four numbers with dots between them.' };
  }
  if (!host.includes('.')) {
    return { ok: false, plain: `Add the domain ending, like ${host}.com.` };
  }
  const target = `${u.origin}/`;
  return { ok: true, target, host: u.host.toLowerCase(), plain: `Reads ${target}` };
}

function embed(host: string, ground: Ground) {
  const query = `url=${encodeURIComponent(host)}${ground === 'light' ? '&theme=light' : ''}`;
  const src = `${ORIGIN}/api/badge?${query}`;
  const href = `${ORIGIN}/score?url=${encodeURIComponent(host)}`;
  const alt = `Designesy live badge for ${host}`;
  return {
    preview: `/api/badge?${query}`,
    alt,
    snippets: [
      {
        id: 'html',
        label: 'HTML',
        code: `<a href="${href}" target="_blank" rel="noopener">
  <img src="${src.replace(/&/g, '&amp;')}"
       alt="${alt}"
       height="44" />
</a>`,
      },
      { id: 'markdown', label: 'Markdown', code: `[![${alt}](${src})](${href})` },
    ],
  };
}

export function LiveBadgeBuilder({ initial }: { initial: string }) {
  const inputId = useId();
  const groundId = useId();
  const statusId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [value, setValue] = useState(initial);
  const [host, setHost] = useState(initial);
  const [ground, setGround] = useState<Ground>('dark');
  const [refused, setRefused] = useState<string | null>(null);
  const [said, setSaid] = useState('');

  const live = checkSiteUrl(value);
  const groundHint = GROUNDS.find((g) => g.value === ground)?.hint ?? '';
  const e = embed(host, ground);

  const onSubmit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (!value.trim()) {
      const msg = 'Add a URL first, like example.com.';
      setRefused(msg);
      setSaid(msg);
      inputRef.current?.focus();
      return;
    }
    const check = checkSiteUrl(value);
    if (!check || !check.ok) {
      const msg = check?.plain ?? 'That is not a web address yet.';
      setRefused(msg);
      setSaid(msg);
      inputRef.current?.focus();
      return;
    }
    setRefused(null);
    setHost(check.host);
    setSaid(`Showing live badge for ${check.host}.`);
  };

  const showLiveLine = !refused && live !== null && (!live.ok || live.host !== host);
  const primaryLine = refused ?? (showLiveLine ? live.plain : REST_NOTE);

  return (
    <div className="bdg-builder-wrap">
      <form className="bdg-builder" onSubmit={onSubmit} noValidate>
        <div className="bdg-controls">
          <div className="bdg-field bdg-field--grow">
            <label htmlFor={inputId} className="wb-label">
              Site to draw the live badge for
            </label>
            <div className="bdg-input-row">
              <input
                ref={inputRef}
                id={inputId}
                className="wb-input bdg-input"
                type="text"
                inputMode="url"
                enterKeyHint="go"
                autoComplete="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={value}
                onChange={(ev) => {
                  if (refused) setRefused(null);
                  setValue(ev.target.value);
                }}
                placeholder="Your site, like example.com"
                aria-invalid={refused ? true : undefined}
                aria-describedby={statusId}
              />
              <button type="submit" className="wb-btn wb-btn--primary" data-cuelume-press="tick">
                Show badge
              </button>
            </div>
          </div>

          <div className="bdg-field">
            <span className="wb-label" id={groundId}>
              Ground
            </span>
            <div className="wb-filter-group" role="group" aria-labelledby={groundId}>
              {GROUNDS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  className="wb-tab"
                  aria-pressed={ground === g.value}
                  onClick={() => setGround(g.value)}
                  data-cuelume-hover="tick"
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p
          id={statusId}
          className={`wb-note bdg-status${refused ? ' is-error' : ''}`}
        >
          {primaryLine} {groundHint}
        </p>
        <span className="sr-only" role="status" aria-live="polite">
          {said}
        </span>
      </form>

      <div className="bdg-list">
        {e.snippets.map((s) => (
          <div key={s.id} className="wb-grid-2 bdg-snippet-row">
            <div className="wb-cell">
              <div className="bdg-head">
                <h3 className="wb-h3">{s.label}</h3>
                <SnippetCopy text={s.code} label={`${s.label} live badge snippet`} />
              </div>
              <pre className="wb-pre">
                <code data-scroll-region={`${s.label} live badge snippet`}>{s.code}</code>
              </pre>
            </div>
            <figure className="wb-cell wb-wall bdg-figure">
              <figcaption className="bdg-head">
                <span className="wb-label">Renders as</span>
                <span className="wb-label bdg-tabular">{host}</span>
              </figcaption>
              <div className="bdg-specimen" style={{ background: PAPER[ground] }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={e.preview}
                  className="bdg-live-img"
                  src={e.preview}
                  alt={e.alt}
                  height={44}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </figure>
          </div>
        ))}
      </div>
    </div>
  );
}
