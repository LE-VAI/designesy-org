'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

export function HandoffCopyButton({
  text,
  label,
  copiedLabel,
}: {
  text: string;
  label: string;
  copiedLabel?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const copy = useCallback(async () => {
    if (!text) return;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  }, [text]);

  return (
    <span className="ho-copy-wrap">
      <button
        type="button"
        className="wb-btn wb-btn--secondary"
        onClick={copy}
        data-cuelume-press="tick"
      >
        {copied ? (copiedLabel ?? 'Copied') : label}
      </button>
      <span className="sr-only" role="status" data-pagefind-ignore="">
        {copied ? `${copiedLabel ?? label}` : ''}
      </span>
    </span>
  );
}
