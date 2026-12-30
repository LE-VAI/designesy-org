'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * The Copy action for one embed snippet, as a real button in the snippet's
 * header row. Keeps `.badge-snippet-copy` for check-focus-visibility.js.
 */
export function SnippetCopy({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  }, [text]);

  return (
    <>
      <button
        type="button"
        className={`wb-btn wb-btn--secondary badge-snippet-copy${copied ? ' is-copied' : ''}`}
        onClick={copy}
        data-cuelume-press="tick"
      >
        <span aria-hidden="true">{copied ? 'Copied' : 'Copy'}</span>
        <span className="sr-only">{`Copy ${label}`}</span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? `${label} copied` : ''}
      </span>
    </>
  );
}
