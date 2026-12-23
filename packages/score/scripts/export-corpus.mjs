#!/usr/bin/env node
/**
 * Export the calibration corpus as a machine-readable artifact.
 *
 * WHY: the corpus is only evidence if someone else can consume it. A fixture
 * file inside a test directory is browsable; a versioned JSON document with the
 * engine version, the observed verdicts, and a digest is citable. This writes
 * that document.
 *
 * The export records OBSERVED results alongside the pinned expectations, so a
 * reader can see both what we claim and what the engine actually returned. A
 * corpus that published only its expectations would be an assertion; publishing
 * both lets a third party diff them.
 *
 * Usage:
 *   node scripts/export-corpus.mjs            # writes corpus.json, prints summary
 *   node scripts/export-corpus.mjs --check    # fails if the file is stale
 *
 * Wired into CI via --check so the published artifact cannot drift from the
 * fixtures it describes.
 */
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { runCorpus } from '../test/fixtures/run.mjs';
import { FIXTURES } from '../test/fixtures/corpus.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', 'corpus.json');

/**
 * Version of the corpus itself — bump when fixtures are added, removed, or
 * re-pinned. Independent of the engine version: a corpus can grow while the
 * engine is unchanged, and conflating them would make it impossible to say
 * whether a verdict moved because the engine changed or the test did.
 *
 * 1.1.0 (2026-09-25) — added the font-family alias-resolution trio
 * (font-aliases-resolve-to-faces, -control-five-declared-directly,
 * -two-hop-chain), which pin the resolver defect that silently DROPPED every
 * aliased font declaration and PASSED pages whose typefaces were all reached
 * through tokens.
 *
 * 1.2.0 (2026-10-08): engine 1.1.0 fixtures. v05 opt-in motion gated behind
 * prefers-reduced-motion: no-preference (PASS) and an empty no-preference block
 * (WARN); v27 on pages with no field, a hidden field only, and a text field
 * (SKIP, SKIP, WARN); v14 and v18 absent under each scope (SKIP universal, WARN
 * contract).
 *
 * 1.3.0 (2026-10-09): engine 1.2.0 fixtures. v44 (status hue as text FAIL at
 * 3.51:1, the ink mix PASS at 5.76:1, a failing prefers-color-scheme dark
 * block, large text at 3:1) and v45 (a paused opacity-0 entrance FAIL, the
 * negative-delay override PASS, no pause scope SKIP).
 *
 * Engine 1.3.0 (2026-10-11) adds no fixture, so the corpus version stands;
 * four observed scores move under the no-A-with-a-FAIL rule and the v44
 * ceiling (broken-transition-all and broken-input-zoom 94.4 A to 89.9 B,
 * broken-status-hue-as-text 69.4 to 65, broken-status-hue-dark-scheme 70 C
 * to 65 D). No pinned verdict changes.
 *
 * Engine 1.3.1 (2026-10-12) adds no fixture either, and no fixture's verdict,
 * detail or score moves under it (v26, v27, v38 and v43 accuracy fixes).
 *
 * 1.4.0 (2026-10-13): engine 1.4.0 fixtures. v46 (type sizes from the scale):
 * broken-type-off-scale WARN (an 11px badge under the 12.8px floor, a 15px
 * paragraph between steps) and good-type-on-scale-fluid PASS (token sizes, an
 * on-step literal and a deliberate fluid clamp() title).
 *
 * Engine 1.4.1 (2026-10-13) adds no fixture, so the corpus version stands
 * (v27 scope fix and the v37 name; see the CHANGELOG entry).
 *
 * Engine 1.5.0 (2026-10-14) adds own-contract mode, which these fixtures do
 * not exercise (they send no contract); no fixture's verdict, detail or score
 * moves, so the corpus version stands.
 *
 * Engine 1.5.1 (2026-10-15) changes how the patterns run and leaves what they
 * find as it was; no fixture's verdict, detail or score moves, so the corpus
 * version stands.
 *
 * Engine 1.5.2 (2026-10-15) adds no fixture either: v46 reads the font
 * shorthand, pinned in test/engine-1-5-2.test.mjs, and no fixture uses the
 * shorthand under a type scale, so no verdict, detail or score moves.
 *
 * Engine 1.5.3 (2026-10-17) changed the site's own-contract f14 only, which
 * this package engine does not run, so the corpus stayed at 1.5.2. Engine
 * 1.5.4 (2026-10-24) changes the fetch layer (the href base, content decoding
 * and href-first links), pinned in test/engine-1-5-4.test.mjs; the corpus is
 * scored from parts and never fetches, so no verdict, detail or score moves.
 * Engine 1.5.5 (2026-12-19) changes REMEDIATION prose (v36, v37, v40) and
 * own-contract LINTER_VERSION (0.5.0) only; no verdict, detail or score moves.
 * Engine 2.0.0 (2026-12-23) changes what POST /api/score answers for a site
 * other than designesy.org without a contract (findings, no grade); no check
 * moves, and the corpus scores from parts, so no verdict, detail or score moves.
 */
const CORPUS_VERSION = '1.4.0';

/**
 * Engine version. Read from the server constant when reachable; the package
 * engine does not export one of its own yet, so this is pinned and asserted
 * against the fixtures' observed behavior. Kept explicit rather than omitted:
 * an unpinned version would make the artifact unattributable.
 */
const ENGINE_VERSION = '2.0.0';

async function build() {
  const rows = await runCorpus();

  const fixtures = rows.map(({ fixture, result, byId }) => ({
    name: fixture.name,
    referent: fixture.referent,
    scope: fixture.scope || 'universal',
    observed: {
      score: result.score,
      grade: result.grade,
      counts: {
        pass: result.pass,
        fail: result.fail,
        warn: result.warn,
        skip: result.skip,
        manual: result.manual,
        total: result.total,
      },
    },
    expectations: fixture.expect.map((e) => {
      const actual = byId.get(e.id);
      return {
        id: e.id,
        expected: e.status,
        observed: actual ? actual.status : null,
        matches: !!actual && actual.status === e.status,
        why: e.why,
      };
    }),
    scoreBetween: fixture.scoreBetween || null,
  }));

  // Digest over the observed verdict matrix only. Same construction as the
  // per-score receipt: verdicts, never timings. Two runs of the same corpus at
  // the same engine version must produce the same digest.
  const digest = createHash('sha256')
    .update(
      fixtures
        .map(
          (f) =>
            `${f.name}|${f.scope}|${f.observed.score}|` +
            f.expectations.map((e) => `${e.id}:${e.observed}`).join(','),
        )
        .join('\n'),
      'utf8',
    )
    .digest('hex');

  const totalChecks = fixtures.reduce((n, f) => n + f.expectations.length, 0);
  const matching = fixtures.reduce(
    (n, f) => n + f.expectations.filter((e) => e.matches).length,
    0,
  );

  return {
    corpus_version: CORPUS_VERSION,
    engine_version: ENGINE_VERSION,
    fixtures: fixtures.length,
    pinned_checks: totalChecks,
    pinned_checks_matching: matching,
    digest,
    note:
      'Known-answer fixtures for the Designesy scoring engine. Each fixture pins expected ' +
      'verdicts for named checks, and `observed` records what the engine actually returned. ' +
      'A mismatch between expected and observed means the engine changed behavior for a known ' +
      'input — either a regression, or an intentional change whose pin was not yet updated. ' +
      'Fixtures whose name starts with "broken-" are deliberately defective pages; they exist ' +
      'so the corpus can catch a check that stopped detecting something, which a corpus of ' +
      'well-formed pages alone cannot do.',
    fixtures_detail: fixtures,
  };
}

const checkMode = process.argv.includes('--check');
const doc = await build();
const serialized = JSON.stringify(doc, null, 2) + '\n';

if (checkMode) {
  if (!existsSync(OUT)) {
    console.error('corpus.json is missing — run: node scripts/export-corpus.mjs');
    process.exit(1);
  }
  // Compared with line endings normalized: a CRLF checkout (Windows,
  // core.autocrlf) holds the same document with different bytes.
  const current = readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n');
  if (current !== serialized) {
    console.error(
      'corpus.json is STALE — the fixtures changed but the published artifact did not.\n' +
        'Run: node scripts/export-corpus.mjs',
    );
    process.exit(1);
  }
  console.log(`corpus.json is current (${doc.fixtures} fixtures, digest ${doc.digest.slice(0, 16)}…)`);
  process.exit(0);
}

writeFileSync(OUT, serialized, 'utf8');
console.log(
  `wrote corpus.json — ${doc.fixtures} fixtures, ${doc.pinned_checks} pinned verdicts, ` +
    `${doc.pinned_checks_matching} matching, digest ${doc.digest.slice(0, 16)}…`,
);
if (doc.pinned_checks_matching !== doc.pinned_checks) {
  console.error(
    `WARNING: ${doc.pinned_checks - doc.pinned_checks_matching} pinned verdict(s) do not match — the corpus is not clean.`,
  );
  process.exit(1);
}
