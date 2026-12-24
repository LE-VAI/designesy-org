'use client';

// "Add your contract" inside the score bar (C1 plan 3.2): paste, upload or
// link a DESIGN.md or DTCG tokens file, with an optional token map. Collapsed
// to one line when empty and to a one-line summary once attached, so the hero
// stays above the fold. Validation and wording are the bench's own
// (contract/copy.ts); this component owns no scoring and no storage.
//
// The contract's text stays in component memory: it never enters a URL,
// localStorage or analytics. Only a linked contract's https address is
// deep-linked, and only through the bench at /score/contract.

import { useId, useRef, useState, type DragEvent } from 'react';
import { Segmented } from '../lib/engine/command-bar';
import {
  FIELD_ERROR,
  PASTE_PLACEHOLDER,
  SOURCE_HINT,
  TOKEN_MAP_PLACEHOLDER,
  fileTooLarge,
  kb,
  looksLikeContractUrl,
  overLimit,
  readAs,
  utf8Bytes,
  type Source,
} from './contract/copy';

export type ContractDraft = {
  source: Source;
  text: string;
  fileName?: string;
  uploaded?: boolean;
  link: string;
  mapText: string;
};

export const EMPTY_CONTRACT_DRAFT: ContractDraft = { source: 'paste', text: '', link: '', mapText: '' };

export type AttachedContract =
  | { kind: 'none' }
  | { kind: 'text'; text: string; how: 'pasted' | 'uploaded'; name?: string }
  | { kind: 'link'; url: string };

const SOURCES: { value: Source; label: string }[] = [
  { value: 'paste', label: 'Paste' },
  { value: 'upload', label: 'Upload' },
  { value: 'link', label: 'Link' },
];

/** What is attached right now, for the summary line and the request body. */
export function attachedOf(d: ContractDraft): AttachedContract {
  if (d.source === 'link') return d.link.trim() ? { kind: 'link', url: d.link.trim() } : { kind: 'none' };
  if (!d.text.trim()) return { kind: 'none' };
  return { kind: 'text', text: d.text, how: d.uploaded ? 'uploaded' : 'pasted', name: d.fileName };
}

/** The map as a plain object, or null when empty; throws when it is not valid JSON. */
export function tokenMapOf(d: ContractDraft): Record<string, string> | null {
  const raw = d.mapText.trim();
  if (!raw) return null;
  const v = JSON.parse(raw) as unknown;
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('not an object');
  return v as Record<string, string>;
}

/** What the request sends as `contract`, or the first field error. Never a `scope`. */
export function contractPayload(d: ContractDraft):
  | { ok: true; contract: { content?: string; url?: string; format: 'auto'; tokenMap?: Record<string, string> } }
  | { ok: false; error: string } {
  if (d.source === 'link') {
    if (!d.link.trim()) return { ok: false, error: FIELD_ERROR.contractEmpty };
    if (!looksLikeContractUrl(d.link)) return { ok: false, error: FIELD_ERROR.linkInvalid };
  } else {
    if (!d.text.trim()) return { ok: false, error: FIELD_ERROR.contractEmpty };
    const bytes = utf8Bytes(d.text);
    if (overLimit(bytes)) return { ok: false, error: fileTooLarge(bytes) };
  }
  let map: Record<string, string> | null;
  try {
    map = tokenMapOf(d);
  } catch {
    return { ok: false, error: FIELD_ERROR.mapNotJson };
  }
  return {
    ok: true,
    contract: {
      ...(d.source === 'link' ? { url: d.link.trim() } : { content: d.text }),
      format: 'auto',
      ...(map ? { tokenMap: map } : {}),
    },
  };
}

/** The one-line summary once a contract is attached. */
export function draftSummary(d: ContractDraft): string | null {
  const a = attachedOf(d);
  if (a.kind === 'none') return null;
  if (a.kind === 'link') return `Linked contract · ${a.url}`;
  const r = readAs(a.text);
  const bytes = utf8Bytes(a.text);
  return `${r?.label ?? 'Contract'} · ${kb(bytes)} · ${a.how}`;
}

function looksLikeContractLinkInput(raw: string): boolean {
  return looksLikeContractUrl(raw);
}

export function ContractAttach({
  draft,
  onChange,
  open,
  onToggle,
  disabled = false,
  error,
}: {
  draft: ContractDraft;
  onChange: (next: ContractDraft) => void;
  open: boolean;
  onToggle: (open: boolean) => void;
  disabled?: boolean;
  error?: string | null;
}) {
  const id = useId();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const attached = attachedOf(draft);
  const summary = draftSummary(draft);
  const shownError = fileError ?? error ?? null;

  const acceptFile = (f: File | undefined) => {
    if (!f) return;
    if (!/\.(md|json)$/i.test(f.name)) {
      setFileError(FIELD_ERROR.fileType);
      return;
    }
    if (overLimit(f.size)) {
      setFileError(fileTooLarge(f.size));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setFileError(null);
      onChange({ ...draft, source: 'upload', text: String(reader.result ?? ''), fileName: f.name, uploaded: true });
    };
    reader.readAsText(f);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDrag(false);
    if (!disabled) acceptFile(e.dataTransfer.files?.[0]);
  };

  if (!open) {
    return (
      <div className="eg-attach" data-attached={attached.kind !== 'none' || undefined}>
        {attached.kind === 'none' ? (
          <button
            type="button"
            className="eg-attach-toggle"
            onClick={() => {
              onToggle(true);
              window.setTimeout(() => {
                if (draft.source === 'link') linkRef.current?.focus();
                else if (draft.source === 'upload') fileRef.current?.focus();
                else textRef.current?.focus();
              }, 0);
            }}
            disabled={disabled}
            aria-expanded={false}
            data-cuelume-press="tick"
          >
            Add your contract
          </button>
        ) : (
          <>
            <span className="eg-attach-summary">
              <span className="eg-attach-dot" aria-hidden="true" />
              {summary}
            </span>
            <button type="button" className="eg-attach-link" onClick={() => onToggle(true)} disabled={disabled}>
              Edit
            </button>
            <button
              type="button"
              className="eg-attach-link"
              onClick={() => onChange(EMPTY_CONTRACT_DRAFT)}
              disabled={disabled}
            >
              Remove
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div
      className={`eg-attach is-open${drag ? ' is-drag' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
    >
      <div className="eg-attach-head">
        <Segmented<Source>
          label="Contract source"
          value={draft.source}
          onChange={(source) => {
            setFileError(null);
            onChange({ ...draft, source });
          }}
          options={SOURCES}
          disabled={disabled}
          compact
          hideHint
        />
        <span className="eg-attach-hint">{SOURCE_HINT[draft.source]}</span>
        <button type="button" className="eg-attach-link" onClick={() => onToggle(false)} data-cuelume-press="tick">
          Done
        </button>
      </div>
      {draft.source === 'paste' && (
        <label className="eg-attach-field">
          <span className="sr-only">Paste your contract (DESIGN.md or DTCG tokens)</span>
          <textarea
            ref={textRef}
            className="eg-attach-text"
            rows={5}
            spellCheck={false}
            placeholder={PASTE_PLACEHOLDER}
            value={draft.text}
            onChange={(e) => {
              setFileError(null);
              onChange({ ...draft, text: e.target.value, uploaded: false });
            }}
            readOnly={disabled}
          />
        </label>
      )}
      {draft.source === 'upload' && (
        <div className="eg-attach-upload">
          <input
            ref={fileRef}
            id={`${id}-file`}
            className="sr-only"
            type="file"
            accept=".md,.json"
            onChange={(e) => acceptFile(e.target.files?.[0])}
            disabled={disabled}
          />
          <label htmlFor={`${id}-file`} className="eg-attach-link">
            Choose a .md or .json file
          </label>
          <span className="eg-attach-hint">
            {draft.fileName && draft.uploaded ? `${draft.fileName} · ${kb(utf8Bytes(draft.text))}` : 'Or drop the file here.'}
          </span>
        </div>
      )}
      {draft.source === 'link' && (
        <label className="eg-attach-field">
          <span className="sr-only">Link to your contract (https address)</span>
          <input
            ref={linkRef}
            className="eg-attach-text eg-attach-link-input"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://example.com/DESIGN.md"
            value={draft.link}
            onChange={(e) => onChange({ ...draft, link: e.target.value })}
            readOnly={disabled}
            aria-invalid={draft.link.trim() !== '' && !looksLikeContractLinkInput(draft.link) ? true : undefined}
          />
        </label>
      )}
      <details className="eg-attach-map">
        <summary>Token map (optional)</summary>
        <label className="eg-attach-field">
          <span className="sr-only">Token map as JSON</span>
          <textarea
            className="eg-attach-text"
            rows={2}
            spellCheck={false}
            placeholder={TOKEN_MAP_PLACEHOLDER}
            value={draft.mapText}
            onChange={(e) => onChange({ ...draft, mapText: e.target.value })}
            readOnly={disabled}
          />
        </label>
      </details>
      {shownError && (
        <p className="eg-attach-error" role="alert">
          {shownError}
        </p>
      )}
    </div>
  );
}
