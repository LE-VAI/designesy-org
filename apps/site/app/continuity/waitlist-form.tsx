'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';

type Status = 'idle' | 'loading' | 'ok' | 'error';

export function ContinuityWaitlistForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);

    const payload = {
      email: String(fd.get('email') || '').trim(),
      role: String(fd.get('role') || '').trim(),
      interest: String(fd.get('interest') || '').trim(),
      site: String(fd.get('site') || '').trim(),
      note: String(fd.get('note') || '').trim(),
      website: String(fd.get('website') || '').trim(),
    };

    if (!payload.email) {
      setStatus('error');
      setMessage('Add a valid work email to continue.');
      return;
    }

    setStatus('loading');
    setMessage('');

    try {
      const res = await fetch('/api/waitlist/continuity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setStatus('error');
        setMessage(
          data.error ||
            'Could not record signup. Email hello@designesy.org with subject “Continuity waitlist”.'
        );
        return;
      }

      setStatus('ok');
      setMessage(
        'You are on the list. We write when founding access opens, and only about Continuity.'
      );
      form.reset();
    } catch {
      setStatus('error');
      setMessage(
        'Network error. Try again, or email hello@designesy.org with subject “Continuity waitlist”.'
      );
    }
  }

  return (
    <form className="ct-form" onSubmit={onSubmit} noValidate>
      {/* Honeypot */}
      <div className="waitlist-hp" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="ct-field">
        <label htmlFor="email" className="wb-label ct-label">Work email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="ct-control"
          placeholder="you@studio.com"
          disabled={status === 'loading'}
        />
      </div>

      <div className="ct-field">
        <label htmlFor="role" className="wb-label ct-label">You are</label>
        <span className="ct-select">
          <select id="role" name="role" defaultValue="" className="ct-control" disabled={status === 'loading'}>
            <option value="">Choose one</option>
            <option value="solo">Solo builder / founder</option>
            <option value="designer">Product / brand designer</option>
            <option value="engineer">Engineer / agent operator</option>
            <option value="studio">Studio (2 to 10 people)</option>
            <option value="other">Other</option>
          </select>
          <svg
            className="ct-select-chevron"
            viewBox="0 0 16 16"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 6l4 4 4-4" />
          </svg>
        </span>
      </div>

      <div className="ct-field">
        <label htmlFor="interest" className="wb-label ct-label">Most useful first</label>
        <span className="ct-select">
          <select
            id="interest"
            name="interest"
            defaultValue=""
            className="ct-control"
            disabled={status === 'loading'}
          >
            <option value="">Choose one</option>
            <option value="continuity">Continuity ($29/mo for 5 sites, scans and alerts)</option>
            <option value="enterprise">Enterprise (private + on-prem)</option>
            <option value="unsure">Not sure yet</option>
          </select>
          <svg
            className="ct-select-chevron"
            viewBox="0 0 16 16"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 6l4 4 4-4" />
          </svg>
        </span>
      </div>

      <div className="ct-field">
        <label htmlFor="site" className="wb-label ct-label">Site or product URL <span className="ct-optional">Optional</span></label>
        <input
          id="site"
          name="site"
          type="url"
          inputMode="url"
          className="ct-control"
          placeholder="Like stripe.com"
          disabled={status === 'loading'}
        />
      </div>

      <div className="ct-field">
        <label htmlFor="note" className="wb-label ct-label">What should stay continuous? <span className="ct-optional">Optional</span></label>
        <textarea
          id="note"
          name="note"
          rows={4}
          className="ct-control ct-textarea"
          placeholder="e.g. marketing site score history, agent design-review gate, private contract for a product surface…"
          disabled={status === 'loading'}
        />
      </div>

      <div className="ct-form-actions">
        <button
          type="submit"
          className="wb-btn wb-btn--primary"
          disabled={status === 'loading'}
        >
          {status === 'loading' ? 'Sending…' : 'Request access'}
        </button>
        <p className="wb-note ct-trust">
          Your email is used only for Continuity access. See <Link href="/privacy" className="wb-link">Privacy</Link>.
        </p>
      </div>

      <p
        className={`ct-feedback${status === 'ok' ? ' is-ok' : status === 'error' ? ' is-error' : ''}`}
        role="status"
        aria-live="polite"
      >
        {message}
      </p>
    </form>
  );
}
