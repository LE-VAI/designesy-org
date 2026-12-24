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
import { driftNoContractAnnouncement } from '../lib/drift-copy';
import { DriftNoContractSide } from './drift-no-contract';

type DriftResponse = {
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
  skip?: number;
  total?: number;
  tokensExtracted?: number;
  checks?: { id: string; item: string; status: string; detail: string }[];
  contract?: { name?: string | null; format?: string; source?: string; url?: string; digest?: string };
  unreachable?: boolean;
  unreachableDetail?: string;
  error?: string;
};

export function DriftForm({ initialUrl, registry }: { initialUrl: string; registry: RegistryView }) {
  const [url, setUrl] = useState(initialUrl);
  const [draft, setDraft] = useState<ContractDraft>(EMPTY_CONTRACT_DRAFT);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const { phase, result, scanned, error, when, run } = useEngineRun<DriftResponse>('/api/drift', 'drift engine');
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
  const noContract = !!result && phase === 'done' && isNoContract(result);
  const modeLabel = noContract ? 'No grade' : 'Strict rules';

  return (
    <div className="eg-bench">
      <EngineBar
        fields={[{ value: url, onChange: setUrl, label: 'URL to scan for drift', placeholder: 'A public URL, like example.com' }]}
        onSubmit={() => start(url)}
        busy={phase === 'running'}
        go="Scan for drift"
        goBusy="Scanning"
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
        note="Reads the page, every stylesheet it links, and its inline styles. No login. Contract mode runs the Strict checks and a grade; with no contract the checks come back as findings."
      />
      <Instrument
        name="Drift radar"
        registry={registry}
        face="tiles"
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
                skip: result.skip ?? 0,
                total: result.total ?? registry.checks.length,
              }
            : null
        }
        verdictNode={
          noContract && result
            ? <DriftNoContractSide url={scanned} result={result} />
            : undefined
        }
        doneAnnouncement={noContract && result ? driftNoContractAnnouncement(result) : undefined}
        error={
          <>
            <p><b>{host || 'This URL'}</b> could not be scanned.</p>
            <p>{error}</p>
          </>
        }
        errorText={error}
        scoring="pass 1 · warn 0.5 · fail 0 · skipped checks leave the count"
        restNote="Scan a URL against its contract and the grade lands on this scale. Without a contract the checks come back as findings."
        groupNotes={{
          resolve: <><b>Token fabrication</b>, d02 d11 d12: names that look like tokens and resolve to nothing.</>,
          cluster: <><b>Drift within a session</b>, d03 to d10: one role, several raw values, in the same build.</>,
        }}
        restCard={
          <div className="eg-ref">
            <span className="eg-label">What one scan cannot see</span>
            <dl>
              <div>
                <dt>Amnesia between sessions <span className="eg-ref-where">monitor</span></dt>
                <dd>Values worked out again from scratch, landing somewhere else.</dd>
              </div>
              <div>
                <dt>Silent breaking changes <span className="eg-ref-where">monitor</span></dt>
                <dd>Token values changed with no version bump.</dd>
              </div>
            </dl>
            <p className="eg-ref-note">A scan catches the two failure modes named under the cells. These two need history, which Monitor keeps.</p>
          </div>
        }
        onOpen={(id) => findings.current?.open(id)}
        sideExtra={
          phase === 'done' && scanned ? (
            <EngineShare path={`/drift?url=${encodeURIComponent(scanned)}`} text={`Designesy drift radar: ${host}`} label="Share this result" />
          ) : null
        }
      />
      {phase === 'done' && result && (
        <Findings
          ref={findings}
          registry={registry}
          outcomes={outcomes}
          sub={[
            `${result.total ?? registry.checks.length} checks on ${host}`,
            modeLabel,
            typeof result.tokensExtracted === 'number' ? `${result.tokensExtracted} custom properties read` : '',
            stamp(when),
          ].filter(Boolean).join(' · ')}
        />
      )}
    </div>
  );
}
