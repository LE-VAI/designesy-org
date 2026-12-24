'use client';

import { useRef, useState } from 'react';
import { EngineBar } from '../lib/engine/command-bar';
import { Instrument } from '../lib/engine/instrument';
import { Findings, type FindingsHandle } from '../lib/engine/findings';
import { EngineShare } from '../lib/engine/engine-share';
import { normalizeUrl, stamp, useAutoRun, useEngineRun } from '../lib/engine/use-engine-run';
import { hostOf, toOutcomes, type RegistryView } from '../lib/engine/types';
import { isNoContract } from '../score/verdict';
import { ContractAttach, EMPTY_CONTRACT_DRAFT, attachedOf, contractPayload, type ContractDraft } from '../score/contract-attach';
import { readinessNoContractAnnouncement } from '../lib/readiness-copy';
import { ReadinessNoContractSide } from './readiness-no-contract';

type ReadinessResponse = {
  ok: boolean;
  mode?: 'no-contract';
  url?: string;
  scope?: 'contract' | 'no-contract';
  score?: number | null;
  grade?: string | null;
  nullReason?: { code: string; detail: string };
  designMd?: { url: string; found: boolean; usable: boolean; bytes: number | null; detail?: string } | null;
  pass?: number;
  warn?: number;
  fail?: number;
  total?: number;
  checks?: { id: string; item: string; status: string; detail: string }[];
  contract?: { name?: string | null; format?: string; source?: string; url?: string; digest?: string };
  unreachable?: boolean;
  unreachableDetail?: string;
  error?: string;
};

export function ReadinessForm({ initialUrl, registry }: { initialUrl: string; registry: RegistryView }) {
  const [url, setUrl] = useState(initialUrl);
  const [draft, setDraft] = useState<ContractDraft>(EMPTY_CONTRACT_DRAFT);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const { phase, result, scanned, error, when, run } = useEngineRun<ReadinessResponse>('/api/readiness', 'readiness engine');
  const findings = useRef<FindingsHandle>(null);

  const start = (target: string) => {
    const u = normalizeUrl(target);
    if (!u) return;
    let body: Record<string, unknown> = { url: u };
    if (attachedOf(draft).kind !== 'none') {
      const payload = contractPayload(draft);
      if (!payload.ok) {
        setAttachError(payload.error);
        setAttachOpen(true);
        return;
      }
      body = { url: u, contract: payload.contract };
    }
    setAttachError(null);
    void run(u, body).then((data) => {
      // No contract, no grade: when the site publishes a usable /DESIGN.md,
      // fill it in as a linked contract so one click runs contract mode.
      if (data && isNoContract(data) && data.designMd?.usable) {
        setDraft((d) => (attachedOf(d).kind === 'none' ? { ...d, source: 'link', link: data.designMd!.url } : d));
      }
    });
  };
  useAutoRun(initialUrl, start);

  const outcomes = toOutcomes(result?.checks);
  const host = scanned ? hostOf(scanned) : '';
  const origin = scanned ? (() => { try { return new URL(scanned).origin.replace(/^https?:\/\//, ''); } catch { return host; } })() : '';
  const noContract = !!result && phase === 'done' && isNoContract(result);
  const modeLabel = noContract ? 'No grade' : 'Strict rules';

  return (
    <div className="eg-bench">
      <EngineBar
        fields={[{ value: url, onChange: setUrl, label: 'URL to probe for AI readiness', placeholder: 'Any public URL, like vercel.com', reads: 'origin' }]}
        onSubmit={() => start(url)}
        busy={phase === 'running'}
        go="Probe readiness"
        goBusy="Probing"
        extra={
          <ContractAttach
            draft={draft}
            onChange={(next) => {
              setAttachError(null);
              setDraft(next);
            }}
            open={attachOpen}
            onToggle={setAttachOpen}
            disabled={phase === 'running'}
            error={attachError}
          />
        }
        note="Probes the site's origin, so a deep link checks the same files as its homepage. Contract mode runs the checks with a score and a grade; with no contract the checks come back as findings."
      />
      <Instrument
        name="AI readiness"
        registry={registry}
        face="paths"
        origin={origin}
        phase={phase}
        target={host}
        outcomes={outcomes}
        verdict={
          result && phase === 'done' && !noContract
            ? {
                score: result.score ?? 0,
                grade: result.grade ?? 'F',
                pass: result.pass ?? 0,
                warn: result.warn ?? 0,
                fail: result.fail ?? 0,
                total: result.total ?? registry.checks.length,
              }
            : null
        }
        verdictNode={
          noContract && result
            ? <ReadinessNoContractSide url={scanned} result={result} />
            : undefined
        }
        doneAnnouncement={noContract && result ? readinessNoContractAnnouncement(result) : undefined}
        error={
          <>
            <p><b>{host || 'This URL'}</b> could not be probed.</p>
            <p>{error}</p>
          </>
        }
        errorText={error}
        scoring="found 1 · partial 0.5 · missing 0 · over 10 checks"
        restNote="Probe a URL against its contract and the grade lands on this scale. Without a contract each location lights as found, partial or missing, and the checks come back as findings. Point at a row to read what it checks."
        restCard={
          <div className="eg-ref">
            <span className="eg-label">How a probe reads</span>
            <dl>
              <div>
                <dt>Found <span className="eg-ref-where">pass</span></dt>
                <dd>The file answers at a known path, in a format an agent parses.</dd>
              </div>
              <div>
                <dt>Partial <span className="eg-ref-where">warn</span></dt>
                <dd>It answers, but in a shape an agent reads poorly, or it is larger than the 4 MiB read limit and is not read.</dd>
              </div>
              <div>
                <dt>Missing <span className="eg-ref-where">fail</span></dt>
                <dd>Nothing at any of the paths tried.</dd>
              </div>
            </dl>
            <p className="eg-ref-note">
              GET and HEAD requests from our server; nothing is rendered in a browser. Readiness is the sixth axis in
              zeroheight&apos;s 2026 maturity model.
            </p>
          </div>
        }
        onOpen={(id) => findings.current?.open(id)}
        sideExtra={
          phase === 'done' && scanned ? (
            <EngineShare path={`/readiness?url=${encodeURIComponent(scanned)}`} text={`Designesy AI readiness: ${host}`} label="Share this result" />
          ) : null
        }
      />
      {phase === 'done' && result && (
        <Findings
          ref={findings}
          registry={registry}
          outcomes={outcomes}
          sub={[`${result.total ?? registry.checks.length} checks on ${origin || host}`, modeLabel, stamp(when)].filter(Boolean).join(' · ')}
        />
      )}
    </div>
  );
}
