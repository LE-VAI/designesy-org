# Changelog

All notable changes to `designesy-score` are documented here.
Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

**v38 reads "Switch ..." as a verb phrase.** The copywriting check flagged
labelled controls like the theme button's aria-label "Switch to light theme"
because `switch` sat outside the recognized command set (the bare word is a
toggle's name). v38 now reads `switch` as a verb when it leads a multi-word
label, in both `engine.ts` and `route.ts`, while the single word "Switch"
still reads as a noun (WARN). Pinned in
`packages/score/test/engine-2-0-1.test.mjs`.

**Admin purge covers guardrails.** `/api/admin/purge` now clears the
`guardrails` Data Cache tag as well as `score`, so after a token or contract
change deploys, `/api/guardrails` and `/DESIGN.md` re-extract on the next
request instead of serving the previous extraction for up to 24 hours. The
existing `CRON_SECRET` bearer check is unchanged; the response names both tags.

**C1 follow-up cleanups**. Three coherence gaps left by the per-instrument
stage 1 and stage 2 PRs are closed. `POST /api/score/rescore` now follows the
same no-grade-without-a-contract rule as `/api/score`: an outside host without
a contract gets the no-contract answer (the 18 baseline checks as findings with
the audit's verdicts folded in, `mode` and `scope` "no-contract", `score` and
`grade` null, `nullReason.code` "no_contract", fresh and
`Cache-Control: no-store`), a `contract` field runs contract mode through the
own-contract engine with the audit's verdicts merged into its baseline layer,
designesy.org keeps its Strict graded path unchanged, and `scope: "universal"`
is retired (deprecation headers until 2027-01-22, then 400 `scope_retired`).
The MCP tool descriptions on the hosted endpoint, the PyPI stdio server, the
`/docs/mcp` registry page and the OpenAPI spec now state the rule for
`designesy_drift_score`, `designesy_readiness_score`, `designesy_guardrails`,
`designesy_monitor_score`, `designesy_compare` and `designesy_report`; the five
whose engine routes accept a contract also accept an optional `contract`
argument and forward it, while `designesy_report` takes no contract because
`/api/report` accepts only a URL. `/report` tolerates the no-contract drift and
readiness sub-results: `/api/report` treats them as answered findings runs
(synthesis `rp03` and `rp04` SKIP instead of FAIL, no composite score or grade,
`noContract: true`), the report page shows findings only with no letter grade,
no `/100` and no scale marker, the report MCP App withholds the dial, and the
report's synthesis and headline state that a combined score and grade appear
only when a contract is present. Contract-mode spec 23, OpenAPI and
`scripts/check-c1-cleanup.mjs` state and pin the three cleanups.

**Guardrails (C1 stage 2)**. The no-grade-without-a-contract rule reaches
Guardrails, the sixth and last stage 2 instrument. `POST /api/guardrails`
without a `contract` answers any host other than designesy.org with the six
files still written and the six emission checks (`g01` to `g06`) as findings,
`score` and `grade` null, `mode: "no-contract"`, `scope: "no-contract"` and
`nullReason.code: "no_contract"`, plus the site's own `/DESIGN.md` when it
publishes one (`designMd`), fresh and `Cache-Control: no-store`. Unlike the
other five instruments, Guardrails is the emitter and grades emission
completeness (files written of six), not conformance to a contract: the bundle
is still emitted for every host, and the grade is withheld only where no
contract rule applies. designesy.org keeps Strict rules, the cached
`emitGuardrails` wrapper and its response shape unchanged. A `contract` field
(the same DESIGN.md or DTCG shape and intake as `/api/score`) runs contract
mode: the six files and six checks with a score and grade, and the contract's
name, format, source and digest reported; the contract's presence switches the
grade on without changing what the six checks read. `scope: "universal"` is
retired on guardrails too: the no-contract answer with `Deprecation`, `Sunset`
and `Link` headers until 2027-01-22, then 400 `scope_retired`; `scope:
"contract"` for an outside host without a contract gets the no-contract answer
with a hint. Request bodies are read capped at 512 KB and contract errors match
`/api/score` (400 `contract_shape`/`scope_conflict`, 422
`contract_not_scoreable`, 413 `body_too_large`/`contract_too_large`). The
`/guardrails` page adds "Add your contract" and draws a no-contract side column
with no grade, no `/100` and no scale marker, while the bundle viewer and
findings remain. Contract-mode spec 22, OpenAPI and
`scripts/check-guardrails-no-contract.mjs` state and pin the rule.

**Monitor (C1 stage 2)**. The no-grade-without-a-contract rule reaches the drift
monitor, the fifth stage 2 instrument. `POST /api/monitor` without a `contract`
answers any host other than designesy.org with the 10 monitor checks (`m01` to
`m10`) and the 12 drift checks (`d01` to `d12`) as findings, `score` and `grade`
null, `mode: "no-contract"` and `nullReason.code: "no_contract"`, no
`currentSnapshot`, and the three score-based monitor checks skipped (`m03`, `m04`
and `m07`, each with `skipped: no contract: ... runs in contract mode`), plus the
site's own `/DESIGN.md` when it publishes one (`designMd`), fresh and
`Cache-Control: no-store`. designesy.org keeps Strict rules, the cached
`scoreMonitor` wrapper and its response shape unchanged. A `contract` field (the
same DESIGN.md or DTCG shape and intake as `/api/score`) runs contract mode: the
strict checks with a score and grade, `currentSnapshot`, and the contract's name,
format, source and digest reported. `scope: "universal"` is retired on the
monitor too: the no-contract answer with `Deprecation`, `Sunset` and `Link`
headers until 2027-01-22, then 400 `scope_retired`; `scope: "contract"` for an
outside host without a contract gets the no-contract answer with a hint. The
`/monitor` page adds "Add your contract" and draws a no-contract side column
with no grade, no `/100` and no scale marker, hides the score trend and the
stored-runs grade table for a no-contract result, and never stores a no-contract
run as history. Contract-mode spec 21, OpenAPI and
`scripts/check-monitor-no-contract.mjs` state and pin the rule.

**Compare (C1 stage 2)**. The no-grade-without-a-contract rule reaches Compare,
the fourth stage 2 instrument. `POST /api/compare` without a `contract` answers
any pair where at least one URL is a host other than designesy.org with the 8
compare checks (`c01` to `c08`) as findings on the token diff, `score` and
`grade` null, `mode: "no-contract"` and `nullReason.code: "no_contract"`,
`scoreDelta: null`, `c08` skipped (`skipped: no contract: score delta runs in
contract mode`), plus the site's own `/DESIGN.md` on each side when it
publishes one (`designMd`, `designMdB`), fresh and `Cache-Control: no-store`.
designesy.org on both sides keeps Strict rules, the cached `scoreCompare`
wrapper and its response shape unchanged. A `contract` field (the same DESIGN.md
or DTCG shape and intake as `/api/score`) runs contract mode: the graded diff
with a completeness score and grade, the contract's name, format, source and
digest reported, and the score delta on both URLs scored against the supplied
contract. `scope: "universal"` is retired on compare too: the no-contract
answer with `Deprecation`, `Sunset` and `Link` headers until 2027-01-22, then
400 `scope_retired`; `scope: "contract"` for a pair with an outside host without
a contract gets the no-contract answer with a hint. The `/compare` page adds
"Add your contract" and draws a no-contract side column with no grade, no
`/100` and no scale marker. Contract-mode spec 20, OpenAPI and
`scripts/check-compare-no-contract.mjs` state and pin the rule.

**Readiness (C1 stage 2)**. The no-grade-without-a-contract rule reaches AI
readiness, the third stage 2 instrument. `POST /api/readiness` without a
`contract` answers any host other than designesy.org with the 10 readiness
checks (`r01` to `r10`) as findings, `score` and `grade` null,
`mode: "no-contract"` and `nullReason.code: "no_contract"`, plus the site's own
`/DESIGN.md` when it publishes one (`designMd`), fresh and
`Cache-Control: no-store`. designesy.org keeps Strict rules, the cached
wrapper and its response shape unchanged. A `contract` field (the same
DESIGN.md or DTCG shape and intake as `/api/score`) runs contract mode: the
10 checks with a score, a grade and the contract's name, format, source and
digest reported. `scope: "universal"` is retired on readiness too: the
no-contract answer with `Deprecation`, `Sunset` and `Link` headers until
2027-01-22, then 400 `scope_retired`; `scope: "contract"` for an outside host
without a contract gets the no-contract answer with a hint. The `/readiness`
page adds "Add your contract" and draws a no-contract side column with no
grade, no `/100` and no scale marker. Contract-mode spec §19, OpenAPI and
`scripts/check-readiness-no-contract.mjs` state and pin the rule.

**Browser audit (C1 stage 2)**. The no-grade-without-a-contract rule reaches
the browser audit, the second stage 2 instrument. `POST /api/score/audit`
without a `contract` answers any host other than designesy.org with the three
live-page checks (`v02` overflow, `v04` sound control, `v21` Core Web Vitals)
as findings, `score` and `grade` null, `mode: "no-contract"` and
`nullReason.code: "no_contract"`, plus the site's own `/DESIGN.md` when it
publishes one (`designMd`), fresh and `Cache-Control: no-store`. designesy.org
keeps Strict rules and its response shape unchanged. A `contract` field (the
same DESIGN.md or DTCG shape and intake as `/api/score`) runs contract mode:
the Strict checks with the contract's name, format, source and digest reported.
`scope: "universal"` is retired on the audit too: the no-contract answer with
`Deprecation`, `Sunset` and `Link` headers until 2027-01-22, then 400
`scope_retired`; `scope: "contract"` for an outside host without a contract
gets the no-contract answer with a hint. The score form's no-contract card
keeps no grade, no score and no scale marker, and its browser-audit control
merges the findings in place without a rescore. Contract-mode spec §18,
OpenAPI and `scripts/check-audit-no-contract.mjs` state and pin the rule.

**Drift Radar (C1 stage 2)**. The no-grade-without-a-contract rule reaches the
first stage 2 instrument. `POST /api/drift` without a `contract` answers any
host other than designesy.org with the 12 drift checks as findings, `score` and
`grade` null, `mode: "no-contract"` and `nullReason.code: "no_contract"`, plus
the site's own `/DESIGN.md` when it publishes one (`designMd`), fresh and
`Cache-Control: no-store`. designesy.org keeps Strict rules and its cached
graded answer. A `contract` field (the same DESIGN.md or DTCG shape and intake
as `/api/score`) runs contract mode: the Strict drift checks, graded, with the
contract's name, format, source and digest reported. `scope: "universal"` is
retired on `/api/drift` too: the no-contract answer with `Deprecation`,
`Sunset` and `Link` headers until 2027-01-22, then 400 `scope_retired`;
`scope: "contract"` for an outside host without a contract gets the no-contract
answer with a hint. The `/drift` page drops the scope control, adds "Add your
contract", and shows the no-contract side column and findings with no grade,
no score and no scale marker. Contract-mode spec §17 and
`scripts/check-drift-no-contract.mjs` state and pin the rule.

**@designesy/score 0.10.0, designesy-mcp 1.15.0 and Designesy Contract Check v2**
(C1 stage 1, PR 4; versions bumped here, the release and tags are a separate
step). The no-grade-without-a-contract rule reaches the packages and the
Action.

- **@designesy/score 0.10.0 (engine 2.0.0).** `scoreUrl` / the CLI without a
  contract return the 18 baseline checks as findings with `score` and `grade`
  null for any host other than designesy.org; designesy.org keeps Strict rules;
  `scope: "universal"` is retired (no-contract answer with the deprecation
  notice). New `--contract <path>` CLI option and `scoreUrl(url, { contract })`
  library option run contract mode locally: 14 fidelity checks against a
  DESIGN.md or DTCG file and 18 baseline checks, with a receipt. The
  contract-mode code is vendored from `apps/site/app/lib/own-contract` (no
  Next.js imports) and `yaml` 2.9.1 becomes a required dependency; the
  raw 45-check evaluators stay exported as `scoreRawUrl` / `scoreRawFromParts`.
- **designesy-mcp 1.15.0 (1.14.0 stays reserved for #277).** `designesy_score`
  (hosted and PyPI) gains an optional `contract` argument (content or url,
  optional format and tokenMap) passed to `/api/score`; the reshape carries
  fidelity, baseline, receipt, mode and nullReason. The offline engine never
  grades without a contract: without one it returns the 9 baseline checks it
  runs as findings with score and grade null; contract mode needs the live
  engine and is a clear error from the offline fallback.
- **Designesy Contract Check v2.** New `contract` input (a path in the repo to
  a DESIGN.md or DTCG file): with it the gate runs 14 fidelity + 18 baseline
  checks and applies `min-score`/`min-grade` to the contract fidelity layer;
  without it the gate reports the 18 baseline findings with no grade and fails
  when any baseline check is FAIL. `scope` is deprecated and empty by default;
  the Action sends `designesy-contract-check/2`. v2 is a new major so pipelines
  pinned to v1 do not change under them.

**Engine 2.0.0** (the site; `@designesy/score` stays 0.9.4 and `designesy-mcp`
stays 1.13.11 until the next package publish). A site is graded against a
contract only. `POST /api/score` without a `contract`, for any site other than
designesy.org, answers the 18 baseline checks as findings with `score` and
`grade` null (`mode: "no-contract"`, `nullReason.code: "no_contract"`) and
reports the site's own `/DESIGN.md` when it publishes one (`designMd`), so a
client can offer to score the page against it. Every format answers the same
way (`canonical` with verdict `not-scored`, `review` with no score line).
`scope: "universal"` is retired: until 2027-01-22 it is ignored and the answer
carries `Deprecation`, `Sunset` and `Link` headers; from then on it is refused
with 400 `scope_retired`. `scope: "contract"` (Strict rules) applies to
designesy.org only. The v1 GitHub Action and `designesy-mcp` 1.13.11 and older,
which read every answer as a grade, get 400 `contract_required` with a sentence
instead of an answer they cannot read. designesy.org's own score, contract
mode, and every check, threshold, weight and ceiling are unchanged. The score
form, `/score/report`, `/api/compare`, `/api/report`, the badge, the packages
and the Action follow in later PRs of the same release. Contract-mode spec §16
states the rules.

**Engine 1.5.5** (the site and the package sources; `@designesy/score` stays
0.9.4 and `designesy-mcp` stays 1.13.11 until the next package publish).
Updates `REMEDIATION` prose on three checks (`v36` drops an unbacked
superlative, `v37` names `@google/design.md` `v0.5.0` to match the installed
dependency, and `v40` replaces the withdrawn leaderboard link example with
`"Read the methodology"`) and aligns `LINTER_VERSION` in own-contract receipts
to `'0.5.0'`. No check, rule, weight, ceiling or verdict changed; legacy and
contract-page fixtures are re-recorded offline.

**@designesy/cli 0.3.3** (npm), released on its own (`cli-v0.3.3`). It
depends on `@designesy/score` ^0.9.4, so `designesy score` runs engine 1.5.4
against contract v0.4.10 with the score package's URL and address guards.
The commands, options and output formats are those of 0.3.2.

## [1.13.11] — 2026-12-17

**Release: designesy-mcp 1.13.11 and @designesy/score 0.9.4.** Both
packages ship what has merged since designesy-mcp 1.13.10 and
@designesy/score 0.9.3. @designesy/cli 0.3.3 follows once 0.9.4 is on npm,
because its lockfile must resolve it.

- **@designesy/score 0.9.4.** The engine connects directly and ignores proxy
  settings (#458), checks one address rule for URL hosts and every lookup
  answer (#457), and bounds a run's time (#358). Engine 1.5.4 reads the page
  the site served, decoded (#389). The contract it scores against moves from
  v0.4.6 to v0.4.10 (#494, #508, #526); no check, weight or verdict changed.
- **designesy-mcp 1.13.11.** Every offline fetch hop is checked for host and
  address (#430); offline reads and error bodies stop at 16 MiB (#438); a 308
  is followed on Python 3.10 and offline page reads end at 8 s (#439);
  stylesheet hrefs resolve as `new URL` does (#454). The offline engine mirror
  moves from engine 1.5.3 and contract v0.4.7 to engine 1.5.4 and contract
  v0.4.10. Monitor alert email is retired (#385, #388), the guardrails file
  emits DTCG 2025.10 `{ value, unit }` dimensions (#395), and the public
  leaderboard is withdrawn (#387).
- **Version notes in the entries below.** Entries written between releases
  say "designesy-mcp stays 1.13.10": each meant that change did not move the
  version number. Every server change in this section ships in 1.13.11.
- **Dependency overrides.** The zod and minimatch overrides (#431) apply when
  this repository installs; npm does not apply a package's overrides for the
  people who install it.

**Site changes since 2026-12-02** (no package version moves).

- **Contract v0.4.8, v0.4.9 and v0.4.10.** The studio mineral light ladder
  (#494), the Obsidian dark ground restored with redundant micro-effects
  quieted (#508), and the identity v1 status and grade colours (#526): pass
  takes Azure with grade A, a warning is an Activated Orange ring, fail takes
  grade F's red, and grades run Azure, Light Azure, grey, rose and red. The
  live badge recolours for every site that embeds it. Status words are ink
  with the colour on the mark, warning marks and bars are Orange outlines,
  one verdict reads in one tone, and the labs live count is an ink dot (#527,
  #529).
- **Token export.** /export/dtcg names the activation colour
  `color.activation.orange`, keeping `color.activation.yellow` as a
  deprecated alias for contract 0.4.10, and `color.signal.access` exports
  Azure instead of black (#530).
- **Pages and features.** Agent plugin bundle, SKILL.md, OpenAPI 3.1 and MCP
  onboarding (#495); the /benchmarks/slop-off audit and its JSON export
  (#496), whose provenance now names the contract its engine shipped; the
  hero console runs once and holds its verdict, with the /brand sting (#509);
  the Orb's glow pinned at 0, stopped under Pause and labelled third-party
  (#525); the IndexNow key served from the repository (#512).
- **Small phones.** Menu labels stay apart (#491); stacked data tables keep
  numeric cells apart, with a visual-floor guard (#497, #502); long paths,
  check names, rationales, bars, rails, notes and pills wrap (#514 to #520);
  the pricing comparison scrolls by keyboard (#521); links, breadcrumbs and
  the /docs/mcp artifact links get 44px targets (#522, #523); the inspect
  progress rail fades out with step 4 (#510).
- **Dependencies.** cross-spawn 7.1.2, minimatch 11.0.13, css-what 8.1.0, and
  semver 6.3.2 and 7.8.6 in the site (#492, #493, #511, #524).
- **Gates.** A guardrails drift check compares the live /api/guardrails and
  /DESIGN.md with a snapshot (#528); the retired-literal gates block the
  status and grade colours contract v0.4.10 replaced (#531).
- **Release.** The npm publish skips tests that read the live site, as CI
  does.

**The score bars have room at phone widths** (the site; no version
moves). Each row of a score result names a category, draws its score
as a bar, and prints the number. On a phone the bar got what the name
and the number left: none at all below viewport width 313 on the score
form (/ and /score/lovable), 8px at 320, and none at any phone width
up to 390 with the text set to 20px.

### Fixed (results list)

- **On a narrow list the bar takes its own line under the name**
  (`.rs-row` and `.rs-bar` in `app/globals.css`, under a list width of
  19.5rem, read from the list itself, `.rs-listwrap`): the name and the
  number share the first line, the bar runs the row's width under them,
  and the count line stays last. The name column takes its full 11rem
  before the bar gets any room, which is what emptied it.

### Not changed (results list)

- From a list width of 19.5rem the row is unchanged, and its bar is
  64px or more. Every desktop layout keeps its place, the narrowest
  being the home page's list at 1130 (317.6px wide).
- The legend, the count lines and the numbers are where they were.

Caveats: measured in headless Chromium 153 on Windows 11 as a phone
(device pixel ratio 2, touch), dark theme, with the results gate's own
mocked result; Safari, Firefox and real devices were not measured.

**The engine's name and state never collide at phone widths** (the
site; no version moves). Each engine page's instrument has a title bar
with the engine's name on the left and its state on the right ("73
checks · ready", "24 of 24 answered"). On a phone the name touched or
ran into the state: up to viewport width 321 on /score, 320 on
/readiness and /monitor, and 329 on /maturity once its count reads "24
of 24 answered", where the name's last letter printed over the count.

### Fixed (instrument title bar)

- **On a narrow bench the bar is a flex row that wraps** (`.eg-inst-bar`
  in `app/engine.css`, under the bench's 36rem container width): the
  name and the state share the row where both fit with a 12px gap, and
  the state takes the line under the name, at its right end, where not.
  As two grid columns the name, which never wraps, ran past its column
  into the state.

### Not changed (instrument title bar)

- At every viewport width from 280 to 620 where the live name and state
  did not touch, they are in the same place and the bar is the same
  height, on /score, /readiness, /monitor, /drift, /report, /compare,
  /guardrails, /maturity and /score/contract. The exceptions are one
  width each on /guardrails (305) and /maturity before any answer
  (329), where the live name was within 12px of the state; the state
  moves to its own line there.
- Above a 36rem bench nothing changes (checked to 1440).

Caveats: measured in headless Chromium 153 on Windows 11 as a phone
(device pixel ratio 2, touch), dark theme; /maturity's count was set to
"0 of 24 answered" and "24 of 24 answered" in the page rather than by
answering. Safari, Firefox and real devices were not measured.

**The scope choices are whole at phone widths** (the site; no version
moves). On the home page, /score/<site> and /drift, the scope control's
one-word choices ("Standard", "Universal", "Contract") were cut at
viewport widths 280 to 397: "Standard" lost 26px of its width at 320
(it read "Standa") and 13px at 360.

### Fixed (scope control)

- **On a phone-width slab the choices sit beside their label where the
  track's own width fits there, and take the row under it where not**
  (`.eg-seg` in `app/lib/engine/command-bar.css`, under the slab's 30rem
  container width). As a grid with the label always beside them, each of
  the three equal segments got a third of what the label left, and a
  one-word choice cannot wrap, so the segment hid its end. The choices'
  side padding is 4px there, where it was 8px. The bridge's head keeps
  its own layout.

### Not changed (scope control)

- At every viewport width from 280 to 620 where the live control was
  whole, the label, the track and every choice are in the same place at
  the same size, on the home page, /score/lovable, /drift and /m3-bridge.
- Above a 30rem slab nothing changes.

Caveats: at viewport widths 280 to 316 three equal segments still cannot
hold "Standard" in the slab, so it is still cut there; widths in that
range are rare (a folded phone's cover screen). Measured in headless
Chromium 153 on Windows 11 as a phone (device pixel ratio 2, touch),
dark theme. Safari, Firefox and real devices were not measured.

**The home page's contract card reads its version at phone widths** (the
site; no version moves). The featured contract card shows three facts:
the version, the principles and the checks. At viewport widths 280 to
328 the version's figure ran into the principles figure beside it, so
the card read "v0.4.79".

### Fixed (home contract card)

- **The facts are a flex row that wraps** (`.home-contract-facts` in
  `app/home.css`), where they were a three-column grid of equal thirds.
  Each fact is at least as wide as its own figure. Where each third holds
  its figure the facts are equal thirds, as before. Where a third is too
  narrow for "v0.4.7" (viewport 280 to 351, and on wider layouts 721 to
  723 and 1024 to 1069, where the card is narrow), the version keeps its
  width and the other two share the rest. Where even that does not fit,
  as at 200% text, a fact moves to the next row.

### Not changed (home contract card)

- At each of the 1033 widths from 280 to 1440 where the grid held every
  figure inside its third, the facts' offsets and widths and the card's
  height are the same (largest difference 0.05px). Eight widths at the
  edges of the bands above move by up to 0.41px, where the figure was
  already up to half a pixel past its third.
- The facts' type, colours, labels and copy, and every other rule on the
  home page.

Caveats: measured in headless Chromium 153 on Windows 11, as a phone
(device pixel ratio 2, touch), dark theme, at every viewport width from
280 to 1440, and again with the root text at 200%. Safari, Firefox and
real devices were not measured.

**The engine pages' formula plate wraps whole** (the site; no version
moves). Under each engine page's method a plate shows the formula, on
most pages the letter scale or a second formula beside it, and a note.
Between a tablet's width and a small laptop's that second item was
squeezed beside the formula: it broke over two lines on /readiness,
/drift, /monitor and /compare and over up to five on /score and /report,
and on /report its last grade ran up to 24px past the plate's right edge
at viewport widths 767 to 790. It now sits beside the formula where both
fit on one line and takes a row of its own where they do not.

### Fixed (formula plate)

- **The plate is a flex row that wraps** (`.eg-formula` in
  `app/engine.css`), where it was a two-column grid with one 44rem
  threshold for every page. The pages' formulas differ in length, so one
  threshold could not fit them all: main held the second item on two to
  five lines at viewport widths 767 (/readiness), 767 to 855 (/drift),
  767 to 894 (/monitor), 767 to 898 (/compare), 767 to 1014 (/score) and
  767 to 1069 (/report). No width in the sheet describes the copy now, so
  a longer formula, wider tracking or a wider operator glyph only moves
  the width at which the second item drops to its own row.
- **The note always takes a full row**, and each item may shrink to the
  plate and wrap inside it, so a formula longer than the plate stays
  inside the edge.
- **/score/contract loses its own threshold for the plate**
  (`app/score/contract/contract.css`, 78.5rem). It set the grid's
  columns, which does nothing on a flex row.

### Not changed (formula plate)

- Wherever the plate was a clean row or stacked, it is the same: at each
  of the 6909 route widths from 320 to 1100 where main's second item was
  on one line, the items' offsets, line counts and the plate's height
  equal main's. Under a 44rem method every item is still a row.
- One exception, on /score/contract at viewport widths 1587 to 1591: the
  scale now sits beside the formula, where the deleted threshold held it
  under although the row fits.
- The plate's material, rim, type and colours, the pages' copy and
  markup, and every other rule on the engine pages.
- No check, scoring rule, weight, score or version moves, and no contract
  text changes.

Caveats: measured in headless Chromium 153 on Windows 11 at every viewport
width from 320 to 1100 on all ten routes (to 1920 on /score/contract),
as built, with body letter-spacing set to 0, and with the operator glyph
set in Consolas and in Courier New; at 1440 and 1920 in both themes.
Safari, Firefox, the iPad's own mono faces (SF Mono, Menlo) and real
devices were not measured. Headless Chromium has no classic scrollbar,
and no width was measured with one.

### Gates (formula plate)

- `check-formula-plate.js` is new, in CI's Visual gates part 1 after
  Edge contract. It loads every route whose page passes a formula to
  `EngineMethod` at 15 widths from 320 to 1920 and fails when an item
  ends past the plate's edge, when an item beside another is on more than
  one line, or when the note does not start under the formula. Against
  main before this change it exits 1 on six routes and names /report's
  overflow at 767, 768, 771 and 780; `--break` puts the grid back and
  must exit 1; `--letter-spacing 0` passes here and fails on main for
  /readiness at 768. About 10 s.

**Speed Insights reports no soft navigations** (the site; no version
moves). Vercel's changelog entry "Speed Insights now measures soft
navigations" turned soft-navigation measurement on by default for every
project: in a Chromium-based browser that supports it, a client-side
navigation can send measurements of its own. The site's one
`<SpeedInsights>` now passes `softNavs={false}`, so a move between pages
inside the site sends none, and a full page load is measured as before.

### Changed (Speed Insights soft navigations)

- **`<SpeedInsights>` passes `softNavs={false}`**
  (`app/lib/site-analytics.tsx`). @vercel/speed-insights 2.1.0, the
  version the site installs since #436, writes it on the script tag it
  adds as `data-soft-navs="false"`, and Vercel's hosted script then
  observes no soft navigation. With the prop left out, as before, no
  attribute is written and the hosted script's own default decides: the
  script served on 2026-11-24 reports soft navigations unless the
  attribute says `"false"`. A `softNavs` value in the settings Vercel
  inlines at build time cannot turn it back on, since the package lets
  the element's own props win.
- **The redaction hook's comment names @vercel/speed-insights 2.1.0**
  (`app/lib/analytics-url.ts`), the version in `package-lock.json` since
  #436, where it named 2.0.0.

### Not changed (Speed Insights soft navigations)

- What a full page load reports: time to first byte, first and largest
  contentful paint, layout shift and interaction to next paint. Every
  measurement passes the same `beforeSend` hook, which cuts its address
  at the first `?` or `#`.
- Web Analytics, the hosted script's address, the vitals endpoint and the
  content security policy.
- No check, scoring rule, weight, score or version moves, and no contract
  text changes.

Caveats: no browser was run for this change. That the hosted script
sends no soft-navigation measurement with the attribute set is read from
its code as served on 2026-11-24, and Vercel can change that script
without a change here. Soft navigations are measured only in
Chromium-based browsers, so other browsers sent none before this change
either.

### Gates (Speed Insights soft navigations)

- `check-analytics-redaction.js`, in `npm run build` and CI's Build site
  job, gains a third clause: every `<SpeedInsights>` element under `app/`
  passes `softNavs={false}` and spreads no props, read from
  comment-stripped source one opening tag at a time, as the `beforeSend`
  clause reads it. Against main before this change the gate reports one
  finding, and it fails with the prop deleted, set to `true` or joined by
  a spread. The address cases and the `beforeSend` wiring pass as before.

**v04 finds the sound control a visitor would use, and judges it on any
site** (the site; no version moves). With the browser audit on, v04
clicked the first element in the page with `aria-pressed` or
`data-sound-toggle`. On designesy.org that is the Motion row of the senses
menu, hidden until the menu opens, so v04 waited 30 s for it and came back
MANUAL, "browser launch failed". On any other site it also required
designesy.org's own stored preference to change, so a sound toggle that
works failed: the Mute button of the W3C ARIA Authoring Practices button
example is one.

### Fixed (v04 sound control)

- **The sound control is found by its mark, then by its name.** v04 takes
  an element marked `data-sound-toggle` first: on designesy.org, the
  senses menu's Sound row and the labs' sound switches. Otherwise it takes
  a button or a switch (a `<button>` with no role, `role="button"` or
  `role="switch"`) with `aria-pressed` or `aria-checked` whose accessible
  name or text says sound, audio or mute, in any case, a visible one
  first. A pressed control that is neither marked nor named for sound,
  such as a Bold toggle, is never taken for the sound control or judged.
  A marked control with neither `aria-pressed` nor `aria-checked` is FAIL
  at once, hidden or not, and is not clicked.
- **A hidden control is opened as a visitor opens it.** v04 first clicks a
  visible element with `aria-expanded="false"` whose `aria-controls` names
  the control or an element that holds it, as the senses menu's trigger
  names its panel, whatever that element's own pressed state. A hidden
  control with a pressed or checked state that nothing opens is MANUAL
  and is not clicked. Each click, on the element that opens the control
  and on the control, waits at most 3 s, where it waited 30 s.
- **The stored preference is judged only with scope `contract`.** A
  designesy.org address gets that scope by default. The pressed or checked
  state must change on every site; `designesy:sound` must change as well
  only with scope `contract`, and with scope `universal` it is not read.
- **v04 judges what holds.** It waits up to 2 s for the state to move and,
  with scope `contract`, as long again for `designesy:sound` to follow.
  It then reads the state once more, 500 ms after those waits, and with
  scope `contract` reads `designesy:sound` at the same moment, and judges
  that reading, where it read both once, 500 ms after the click. A toggle
  that goes back before that reading, as an optimistic toggle that rolls
  back at once does, is FAIL; one that goes back later passes.
- **A failure says where it happened.** Every error read "browser launch
  failed", with Playwright's call log after it. v04 now says the browser
  could not open a page, the page did not load, or the check stopped, with
  the error's first line. A browser that does not launch is the route's
  502, as before.
- **The senses menu marks its Sound row** with `data-sound-toggle`
  (`app/lib/senses-menu.tsx`). By name alone, a visible checklist row that
  mentions sound, on /contracts, would come first.

### Results that can move (v04 sound control)

Only with the browser audit on (`ENABLE_BROWSER_AUDIT`):

- designesy.org: v04 opens the senses menu, clicks the Sound row and is
  PASS when its `aria-pressed` and `designesy:sound` change and hold,
  where it was MANUAL after 30 s.
- A site whose sound toggle is marked `data-sound-toggle`, or is named for
  sound, audio or mute, and changes its pressed or checked state within
  2 s of the click and keeps it is PASS, where it was FAIL, or MANUAL
  after 30 s when a hidden pressed control came first.
- A site whose only pressed or checked controls are not named for sound is
  SKIP with scope `universal` and WARN with scope `contract`, where its
  first pressed control was clicked and judged, most often FAIL.
- A sound switch with `aria-checked` and no `aria-pressed` is judged on
  `aria-checked`, where v04 clicked the page's first pressed control
  instead, or, on a page with none, was SKIP or WARN, or FAIL when the
  switch was a `<button>` whose text said sound.
- A sound control with a pressed or checked state that is hidden with
  nothing to open it, whose opener does not take a click, or that does
  not take a click itself, is MANUAL within 3 s, where it waited 30 s.
- A control marked `data-sound-toggle` that has neither `aria-pressed`
  nor `aria-checked` is FAIL at once, hidden or not, where a hidden one
  that came first was MANUAL after 30 s.
- Every v04 detail is new text. The score after an audit
  (`/api/score/rescore`) takes v04's verdict as before, so it can move
  with it.

### Not changed (v04 sound control)

- The contract and its v04 item, "Sound toggle flips aria-pressed and
  applies the audio preference", word for word.
- v02 and v21, the route's one browser, its URL and browser guards, the
  rate limit and the answer's shape.
- The score without an audit. No scoring rule, weight or version moves.

Caveats: v04 has not run against designesy.org with this change. The
gate's pages stand in for the site and for other sites, and its case for
designesy.org renders the senses menu's markup, with a script of its own
in place of the menu's client code. v04 reads the state once more 500 ms
after its waits, so a toggle that goes back later than that passes. A
sound control named for none of sound, audio or mute, such as "Volume",
one named in another language, or one with no name, is not found unless
it is marked `data-sound-toggle`: SKIP with scope `universal`, and WARN
with scope `contract`, as is a page whose pressed controls are none of
them sound controls. A pressed control whose name or text says sound,
audio or mute but that is not a sound control, such as a checklist row
about sound or a "Mute thread" toggle, is taken for the sound control and
judged, unless the page marks its sound control `data-sound-toggle`. A
hidden control is opened only by a visible element with
`aria-expanded="false"` whose `aria-controls` names the control or an
element that holds it; behind any other opener it is MANUAL.

### Gates (v04 sound control)

- `check-v04-sound-toggle.mjs`, new, in `npm run build` and CI's Build
  site job. The real route, loaded through `scripts/lib/route-harness.js`,
  answers 45 cases on the gate's own pages, and each v04 status and detail
  must match exactly: designesy.org's senses menu, the W3C example's
  pattern written for the gate, a page whose only pressed controls are not
  named for sound, a page with none, toggles that do not move and ones
  that move back, a pressed control that opens the sound control's
  panel, a panel that sets its control's state as it opens, a page that
  watches its storage, storage that throws, pages slow to load, and
  hidden, disabled, late and failing controls, openers and pages. Each
  answer's item and category must be the check registry's. The browser
  is a stand-in with no browser process, on whose clock each case's
  waiting time must match too; `--channel` or `--chromium` runs the same
  cases in Chrome, with the same 45 results. Against main before this
  change, 43 of the 45 cases fail. Of 412 single edits to the new code,
  every two neighbouring statements swapped among them, 353 fail at least
  one case, and the 59 others change nothing v04 reports; the gate's
  header lists all of them, with the reasons.
- `check-audit-ssrf.js` passes unchanged.

**The reference-format code sample holds the label size on every screen, and
the Takt and Cadence labs, their field checks and their records name rules
the shipped CSS does not meet** (the site; no version moves). Three changes,
each its own pull request (#459, #460, #462). The code sample was sized to
fit its box, so on a phone it shrank under the 12.8px floor for text, to
8.4px on a 320px screen. The Takt and Cadence lab pages said their rules
were verified on the live site, and a read of the shipped CSS and the
rendered pages against their Verification rows found rows that do not hold.
Once those rows were rewritten, the two field checks, dated 2026-07-13, and
the two lab records still gave the July readings. No check, scoring rule,
weight or score moves, and the design contract, its version and its lock are
unchanged. The code sample bullet in the entry for #448 to #452, below,
describes the sample before #459.

### Fixed (code sample, lab pages, field checks)

- **The reference-format code sample on `/acoustic-tokens` and
  `/labs/acoustics` is 12.8px on every screen at the default text size**
  (#459). The fit that sized it to its box took it to 8.4px on a 320px
  screen and 11.1px at 390px. On a screen under about 400px wide the longest
  line, 37 characters, now wraps between its key and its value. A code box
  that scrolls sideways gets a keyboard stop from the site's scroll helper.
  The card is one button, and a stop inside a button fails WCAG 4.1.2, so
  the sample wraps. At every width measured, from 320px to 1440px, and at
  four larger text sizes on 320px and 360px screens, the box does not scroll
  sideways and takes no stop. The copied text is the same JSON at every
  width measured. The size is the label step, 0.8rem, so a reader who raises
  the text size gets larger code and more wrapped lines, and from a 24px
  root size on a 320px screen, keys break inside a word. The wrap reverses a
  decision recorded in `token-format.css`, that the sample never wraps. At
  the default text size both pages are taller on small phones,
  `/acoustic-tokens` by up to 98px, and nothing changes from 480px up.
- **The Takt and Cadence lab pages mark rules the site does not meet**
  (#460). The rewritten rows of their Verification grids are readings of the
  shipped CSS. On `/labs/takt` three rows read fail: press scale, skip
  animation on page load and `will-change`. On `/labs/cadence` the measure
  row (line length) reads fail, and the font smoothing and line-height rows
  read pass with notes. The CSS behind the rows that now read fail is the
  same as before. Each lab's header note said the rules were verified on
  designesy.org, and it now points to the lab's Verification section. Each
  lab's meta description and its card on `/labs` drop the same claim. The
  "Live artifact" paragraph on `/labs/takt` describes what the page does on
  load, and the demo paragraph on `/labs/cadence` names the three faces the
  site ships.
- **The stagger demo on `/labs/takt` rises 100ms apart** (#460). A more
  specific rule in `globals.css` sets the whole `animation` shorthand, which
  put every bar's delay back to 0s, so the four bars rose together. Three
  rules in `app/labs/takt/takt.css` restate the delays of the second, third
  and fourth bars: 100, 200 and 300ms. The Takt stagger row now describes
  these four bars. Under reduced motion the four bars fade in together, as
  before.
- **The meta description of `/maturity` and its catalog entry describe the
  result as a stage matrix with a result link**, which is what the page
  draws (#460). The command palette's keywords say "stage matrix" where they
  named a radar chart, and one answer in the questionnaire reads "APCA"
  where it read "APC".
- **The Takt and Cadence field checks each name the rules the review
  confirmed and the lab page now marks fail** (#462). `/review/takt` and
  `/review/cadence` each gain one section, "Lab page checked again", dated
  2026-11-20. Its one paragraph names those rules: three on Takt (press
  scale, skip animation on page load and `will-change`) and one on Cadence
  (the measure). The new paragraph on `/review/cadence` also says the site
  ships three self-hosted faces and sets its text settings on `body`, where
  the review describes a system font stack and `:root`. The closing note on
  `/review/takt` gives the review's date, 2026-07-13, where it said with no
  date that the live CSS confirms every verifiable rule, and both closing
  notes gain a sentence that says the lab page was checked again. Each
  review's findings and Summary stay as its dated record. The Markdown
  copies of both reviews carry the new section.
- **The lab records list what passes and what fails** (#462). In
  `/labs/takt.json` and `/labs/cadence.json`, `verified_against` lists what
  passes, what passes with notes (Cadence only) and what fails on each lab
  page. `unverified` carries a row for each failed rule, since no key was
  added for failures. The Cadence record's font rule takes the contract's
  current wording, which names three faces.
- **On `/labs/cadence`, two Verification rows and three lines of the
  copyable prompt say what the CSS holds about logical properties** (#462):
  block-axis properties partly migrated, `border-inline-start` used once,
  and `inset-inline` used in places. They said not yet migrated, unused and
  not yet used. Both rows stay fail, because physical properties are still
  the large majority.

### Removed (code sample, lab pages, field checks)

- **The spoken abstract for the Maturity assessment on `/open`, with its
  play button** (#460). The recording read the package's previous
  description aloud. `public/audio/open/designesy.maturity.opus` is deleted
  and its row is out of `app/lib/open-audio.ts`, which left 21 of the 23
  package rows on `/open` with a play button. `app/lib/open-audio.ts` is
  generated by `scripts/build_open_audio.py`, and the row was taken out by
  hand. If the script is run for this package again, it records the
  description that is live at that time and puts the row back. The sentence
  above the list now says a row with a play button carries a spoken
  abstract.

### Not changed (code sample, lab pages, field checks)

- The CSS behind the rows that read fail or pass with notes. #460 adds three
  rules for the stagger demo's delays and changes no other style, and #462
  changes no CSS. Bringing the site in line with each failed rule is work of
  its own.
- On `/labs/cadence`, the letter-spacing and `user-select` rows, which #460
  lists as not measured and #462 leaves as they were. Both still read pass.
  Body text is tracked at -0.003em where the tracking rule says zero for
  body, and no row or record line says so.
- The design system contract (`app/lib/design-system-contract.ts`). It still
  carries the July readings for both labs and the older logical-property
  wording in `open_tensions`, so `/labs/takt.json` and `/labs/cadence.json`
  differ from the contract's JSON export, `/contracts/design-system.json`,
  on `verified_against` and `unverified`.
- `/contracts` and `/graph` (with `/graph.json`). Three lines of the open
  tensions list written in `app/contracts/page.tsx` and one example in
  `app/lib/graph.ts` keep the older logical-property wording.
- The Takt and Cadence sections of `/contracts/design-system`, which still
  say the rules were verified on live CSS.
- The catalog entries for the two reviews and their spoken abstracts on
  `/open`. When these three merged, they still said the live CSS confirms
  the rules.
- On `/review/cadence`, the Summary, one tension and the closing note, among
  other places, still treat block-axis logical properties as not migrated,
  and the new paragraph says nothing about logical properties.
- In the lab records: every key, each `field_check`, each outcome, the lab
  versions and the count of rules (8 and 11).
- The Markdown copies `/labs/takt.md` and `/labs/cadence.md` leave out the
  Verification grids, as they did before. The rows that read fail are on the
  pages, and the failed rules are also in the two lab records.
- The text of the code sample, and both code-sample pages from 480px up at
  the default text size.
- Every colour, size, space and radius token.

### Gates (code sample, lab pages, field checks)

- No gate was added or changed, and `app/critical-css.manifest.json` is as
  it was.
- No script binds the lab rows, the field-check paragraphs or the records'
  lists to a measurement, so a later CSS change can make any of them stale
  again. No gate loads the two code-sample pages under 390px wide except
  `check-dock-clearance.js`, so the sample's size and the absence of a
  keyboard stop rest on the measurements in #459.

**zod and minimatch move past their advisories in this repository's
installs** (the lockfiles of the site, @designesy/score and
@designesy/cli, and the `overrides` in their package.json files; no
version moves). The flagged copies are indirect dependencies, so npm
overrides move them, and two engine files gain one type-only cast
each. What the DESIGN.md linter runs and what it finds do not change.

### Security (zod and minimatch)

- **zod moves from 3.25.76 to 4.6.7 under @google/design.md.** GitHub's
  advisory database lists GHSA-mrhx-c7xc-m3w5 (high) for zod below
  4.6.6. @google/design.md 0.4.0, its latest release as of 2026-11-20
  (published 2026-07-27), asks for zod ^3.24.0, so npm installed zod
  3.25.76 for it in apps/site, packages/score and packages/cli. Each of
  their package.json files now overrides the zod @google/design.md gets:
  to the site's own zod (`$zod`, ^4.6.7) in apps/site, and to ^4.6.7 in
  packages/score and packages/cli. Each lockfile now holds zod 4.6.7 and
  no other zod.
- **minimatch moves from 10.2.6 to 11.0.8 in the site's development
  install.** GHSA-g3hv-75wg-m249 (moderate) covers minimatch from 7.0.0
  to below 11.0.1. @typescript-eslint/typescript-estree 8.71.2, the
  version the site's lockfile holds, asks for ^10.2.2. apps/site now
  overrides that to ^11.0.1, which its lockfile resolves to 11.0.8, with
  minimatch's new dependency @isaacs/nonrecursive-glob-match 1.1.0.
  typescript-estree 8.73.0, which typescript-eslint 8.73.0 pins, asks
  for ^11.0.1 itself, so the override has nothing left to do once the
  lockfile moves typescript-eslint to 8.73.0. The minimatch 3.1.5 that
  eslint and its plugins use is below the advisory's range and stays.
- **One cast in each engine.** @google/design.md declares its types
  against zod 3. Under zod 4 those declarations type a finding's
  severity as a union that also includes a number and functions, so
  `tsc` rejected `lintDesignMd = mod.lint` (TS2322) in
  `apps/site/app/api/score/route.ts` and `packages/score/src/engine.ts`.
  Each casts the linter through `unknown` at that one assignment, with a
  comment saying why. Apart from that comment, the JavaScript both files
  emit does not change.

### Not changed (zod and minimatch)

- What the linter runs. Its built file does not import the zod
  package: it bundles its own copy of zod 3.25.76's code, which the
  overrides do not reach and which it uses only to check its own
  spec-config.yaml when it loads, never on the DESIGN.md it lints. The
  file is byte for byte the same in the installs before and after this
  change, and on this repository's DESIGN.md it reports 0 errors and 1
  warning in each of them.
- No package of this repository changes version, and nothing is
  published. npm reads `overrides` only from the root package.json of
  the project it installs, so a project that installs @designesy/score
  or @designesy/cli from npm still resolves the zod @google/design.md
  asks for.

### Gates (zod and minimatch)

- After a fresh install, `npm ls zod minimatch --all` lists no zod below
  4.6.6 and no minimatch from 7.0.0 to below 11.0.1 in apps/site,
  packages/score or packages/cli. Before this change it listed zod
  3.25.76 in all three and minimatch 10.2.6 in apps/site.
- With the cast's line put back to `lintDesignMd = mod.lint;`,
  `npx tsc --noEmit` in apps/site and `npm run build` in packages/score
  each report one error, TS2322, on that line.

**Sound is off until a visitor turns it on** (the site; no version moves).
With nothing stored, or with storage that cannot be read, sound now starts
off, under reduced motion or not, so "Sound is opt-in", as the labs and
reviews say, holds for every visitor. A stored on or off decides, as
before. The sound switch entry below describes the default before this
change.

### Changed (sound off by default)

- **Sound starts off.** `soundPreference()` (`app/lib/use-sound.tsx`) says
  on only for a stored `"true"`, and no longer reads reduced motion, which
  can no longer change the answer. The sound controls, the extended cues
  and the score form read it, so for a visitor who has not turned sound
  on, a first click of the sound switch turns it on and stores `"true"`.
- **The first render says off.** The sound preference hook starts from
  off, so the senses menu's Sound row is off in the page as served, where
  it said on until the hook had read storage.

### Fixed (sound off by default)

- **cuelume's own cues start from the switch where no sound control has
  mounted.** cuelume's switch starts on, and only the hook turned it off,
  so on a page with no sound control, the error page loaded directly for
  one, cuelume's cues could sound for a visitor who had turned sound off.
  The binder (`app/lib/cuelume-binder.tsx`) now sets cuelume's switch to
  the site's when it mounts.
- **The audio unlock waits while sound is off, on every page.** cuelume's
  `unlock()` starts audio whether or not sound is on, and the binder
  skipped it only while `html[data-audio]` said off, so on a page with no
  sound control it started audio at a gesture for a visitor who had not
  turned sound on. It now skips the unlock while the site's sound switch
  is off, the check the extended cues make (`soundSwitchOn()` in
  `app/lib/cuelume-extend.ts`), so the binder starts no audio while sound
  is off. The acoustic token document's mapping rule 8 says the binder
  skips the unlock while sound is off; that now holds on every page, and
  its text does not change.

### Not changed (sound off by default)

- A stored `"true"` or `"false"` and its key, so a visitor who turned
  sound on keeps it on.
- The cues, their recipes and which event plays each one.
- No check, scoring rule, weight, score or version moves, and no contract
  text changes.

Caveats: none of this was listened to in a browser. The gates stand in
for Web Audio and the page; they run cuelume's own engine only to read
how its switch starts and in one audio unlock case.

### Gates (sound off by default)

- `check-sound-switch.mjs`: nothing stored and storage that throws now
  read off (cases 4 and 8), and the hook's first render must say off. A
  score form case with a stored `"true"` and no reduced motion keeps the
  check ticks measured, and a new case mounts the binder with no
  `html[data-audio]`: a touch press is heard only for a stored `"true"`,
  with cuelume's switch starting as the installed cuelume starts it. 10
  cases pass; against main before this change, cases 4, 8 and 10 fail.
- `check-audio-unlock.mjs`: the five cases where the unlock has to run on
  a page with no sound control start from a stored `"true"`, and its
  stand-in for cuelume gains the `setEnabled()` the binder now calls. A
  new case 12 mounts the binder with cuelume's own engine on such a page
  with nothing stored: a touch tap on a press control, a pen tap and a
  mouse click call `unlock()` 0 times and make or resume no AudioContext.
  12 cases pass; against main before this change, case 12 fails.
- `check-sound-mute.mjs` starts each page from a stored `"true"`, since a
  mute starts from on.

**The npm engine's address check: one check reads a URL's host and every
address its lookup gets for a name** (npm `@designesy/score`, from its
next release; the hosted engine is not changed and no version moves).
The engine refuses an address in any range that is not public: every
range ipaddr.js 2.5.0 names in its IPv4 and IPv6 SpecialRanges, and
::/96, the IPv4-compatible addresses. The ranges are written out in
`packages/score/src/engine.ts`, so the check adds no dependency.

### Fixed (npm address checks)

- **One check for a host and for every answer.** `isValidUrl`, for a URL
  whose host is an IPv4 address, the lookup's path for an IPv4 host, and
  each address the lookup's resolver answers, IPv4 and IPv6, all go
  through `isPublicAddress`. An answer is judged by its address,
  whatever family it is labelled with, and one answer that is not public
  refuses the name, whether the lookup is asked for every address or for
  one.
- **Every form node:dns writes is read.** The check reads dotted IPv4,
  and IPv6 hex groups compressed or in full, in either case, with an
  IPv4 address in place of the last two groups or with a zone id, which
  it drops. That covers every form node:dns writes. A string it cannot
  read as an IP address is refused.
- **An IPv4-mapped answer is refused whatever IPv4 address it holds**,
  and so is an answer in ::/96.
- **Carrier-grade NAT is 100.64.0.0/10.** The engine refused every
  address from 100.64.0.0 to 100.255.255.255. 100.128.0.0 to
  100.255.255.255 are public, and a URL at one of them is now read.
- **An IPv6 answer whose first group is written with two or three digits
  and starts with fc or fd** (00fc, 00fd, and 0fc0 to 0fdf in full) is
  in no range of the table, and ipaddr.js 2.5.0 calls it unicast, so it
  is now accepted. The engine read it as unique local, which is
  fc00::/7.
- The IPv4 ranges: "this network" (0.0.0.0/8), private, carrier-grade
  NAT, loopback, link-local, the reserved and documentation ranges
  (192.0.0.0/24, 192.0.2.0/24, 192.88.99.0/24, 198.18.0.0/15,
  198.51.100.0/24, 203.0.113.0/24, and 240.0.0.0/4, which holds the
  broadcast address), AS112, AMT and multicast. The IPv6 ranges: ::/96,
  IPv4-mapped, IPv4-translated, NAT64 (64:ff9b::/96 and 64:ff9b:1::/48),
  discard, 2001::/23 (which holds Teredo, benchmarking, AMT, AS112,
  ORCHID and drone remote ID), the documentation ranges, 6to4, AS112,
  segment routing, unique local, link-local, site-local and multicast.
- The package README's SSRF section lists what the check refuses.
- **Every request connects directly.** The engine sends every request
  (the page and its other candidate URLs, each redirect, each stylesheet
  and `/DESIGN.md`) on one connection agent of its own, which has no
  proxy. It ignores proxy settings in the environment (`HTTPS_PROXY`,
  `HTTP_PROXY`, `ALL_PROXY`, `NO_PROXY`, `NODE_USE_ENV_PROXY=1` and
  `--use-env-proxy`) and a proxy set on `https.globalAgent`, so the
  address check applies to every request. The agent is made when the
  engine loads, so an `Agent` class put in place of `node:https`'s after
  that is not used. Code in the same process that replaces
  `node:https`'s request functions, or its `Agent` class before the
  engine loads, is outside this.

### Results that can move (npm address checks)

- A URL whose host is an IPv4 address from 100.128.0.0 to
  100.255.255.255 is read and scored, where it was reported unreachable
  with no request made. A stylesheet or `/DESIGN.md` at such a host is
  read, and a redirect to one is followed.
- A URL whose host is an IPv4 address in a range that is not public, or
  whose name the engine's lookup resolves to an address in one, is not
  requested. The engine still tries the page's other candidate URLs, and
  when none of them can be read the page is reported unreachable
  (`network`). Such a stylesheet is left out of the CSS read, v37 is
  SKIP for such a `/DESIGN.md`, and a redirect to such a URL is not
  followed.
- A host name of four dot-separated labels that each start with digits
  could be refused as if it were the IPv4 address those digits spell. It
  is now resolved and judged by its answers, like any other name.
- A NAT64 answer (64:ff9b::/96) is refused, and one refused answer
  refuses the name. On a network whose resolver adds NAT64 answers
  (DNS64) for a site with only IPv4 addresses, that site is reported
  unreachable.
- On a seeded corpus of 3,406 addresses (every range edge, the address
  on either side and the middle of each range ipaddr.js 2.5.0 names, and
  seeded random addresses, the IPv6 ones written as node:dns writes
  them), the engine's verdict now matches the reference (ipaddr.js 2.5.0
  range() other than `unicast`, or ::/96) for all 6,768 checks of a URL
  host, a lookup host and a lookup answer.
- A page that is read is scored as before, and no check, rule, weight or
  grade boundary changes.
- With the environment proxy on and `HTTPS_PROXY` set, or with a proxy
  on `https.globalAgent`, the engine's requests went through that proxy,
  which resolved each name itself. They now connect directly, and the
  address check judges each name. On a network that allows traffic out
  only through a proxy, every page is now reported unreachable
  (`network`), where it was read through the proxy: such a network
  cannot score pages with the npm engine.
- Other settings given to `https.globalAgent` (a CA,
  `rejectUnauthorized` or `maxSockets`, or an agent that replaced it) no
  longer apply to the engine's requests. `NODE_EXTRA_CA_CERTS` still
  applies.

### Not changed (npm address checks)

- The hosted engine and its URL guard. The site does not import the npm
  engine.
- `@designesy/cli`. It depends on `@designesy/score` ^0.9.2 from the npm
  registry, so it picks the check up at the next 0.9.x release of
  `@designesy/score`; a 0.10.0 release would need its dependency raised.
  Its source is not changed.
- The source of the repo's own CLI, `cli/designesy-score.mjs`
  (`npm run score`). It imports the engine built in `packages/score`, so
  it runs the check once that is built from this commit.
- The rest of `isValidUrl`: the protocol, a host with no dot, any IPv6
  host, and the numeric, octal and hex label rules, which read the host
  after the URL parser has rewritten it.
- Redirects (at most 3), the read limits and the timeouts.
- The calibration corpus, the offline engine's golden, and every verdict
  for a page that is read.
- Versions. `@designesy/score` stays 0.9.3 and `ENGINE_VERSION` stays
  1.5.4, and nothing is published.

### Gates (npm address checks)

- `packages/score/test/ssrf.test.mjs` holds 52 new cases, 68 in all.
  Each range above is refused at its first and last address and one
  inside it, as a URL host (IPv4) and as a lookup answer, and each
  address just outside it that no listed range holds is accepted. More
  cases cover IPv4-mapped answers, ::/96 answers in the form node:dns
  writes them, upper case, zone ids, full and zero-padded groups and an
  IPv4 tail, strings that are not an address (a malformed IPv4 tail
  among them), an answer labelled with the other family, a list with one
  answer that is not public, a lookup asked for one address, an IPv4
  host handed to the lookup (judged with no lookup made), and a page, a
  stylesheet (listed before or after a public one), a `/DESIGN.md` and a
  redirect (the first, second or third hop of a chain) at an IPv4 host.
  The cases replace node:https get and node:dns/promises lookup, so they
  open no socket and resolve no name. On the engine before this change
  36 fail, and the 16 marked control pass on both.
- 133 single-edit mutants of the built engine, each run against the
  file: each range dropped, each prefix one bit shorter and one bit
  longer, 24 edits of the parser and the lookup, the check removed
  before each kind of request (a candidate URL, a stylesheet, the
  `/DESIGN.md` and a redirect target), and the check run on a redirect
  target only at the first hop or the first two, or on a stylesheet only
  while no CSS is held. 128 fail 1 to 31 cases. The other 5 give the
  same verdict for every address: 224.0.0.0/3 in place of 224.0.0.0/4 or
  240.0.0.0/4, and fe80::/9 in place of fe80::/10 or fec0::/10, each the
  union of two listed ranges; and an IPv4 tail with its two groups
  swapped, since no IPv6 range in the table is longer than /96.
- The source-drift baseline lists `NON_PUBLIC_RANGES`, `addressBytes`
  and `isPublicAddress` as engine-only, in place of `isPrivateIPv4`.
- `packages/score/test/direct-connect.test.mjs` holds 16 cases. Each
  scores a page in a child process, and a loopback proxy records what it
  is sent. They check that no request of the engine reaches the proxy
  and that the engine's lookup is asked for each name: the page and its
  `www.` candidate under each way to switch the environment proxy on,
  each of the 3 redirects the engine follows, a stylesheet,
  `/DESIGN.md`, an agent that tunnels through the proxy set as
  `https.globalAgent` before and after the engine loads (and the one
  `http.setGlobalProxyFromEnv` sets, where Node has it), such an agent's
  class put in place of `node:https`'s `Agent` after it loads, and
  `HTTP_PROXY` alone, `ALL_PROXY` or `all_proxy` with the environment
  proxy on. Two cases check that no request is sent again: one gives the
  page and its other candidate URLs a connection error (refused, timed
  out, reset, or an unreachable network or host; the test fails one real
  connection of the engine's agent with `ENETUNREACH`), and the other
  gives the page, its other candidate URLs, a stylesheet and
  `/DESIGN.md` a timeout or a 403, 407, 429, 502 or 503 answer. One case
  scores through the package's CLI. One checks that with no proxy
  settings every request goes on one agent that is not
  `https.globalAgent`, with keep-alive. Two serve pages from loopback
  TLS sites whose CAs the test makes. In one, the site closes each
  connection: the host is looked up again for each new one, and the
  engine's lookup refuses an answer that turns private. In the other, a
  CA given in `NODE_EXTRA_CA_CERTS` is trusted, a site whose certificate
  no trusted CA vouches for is refused, for the page and for a
  stylesheet, and so is one whose certificate is for another name. Every
  case checks that `https.globalAgent` and `http.globalAgent` stay the
  same objects while the engine loads and scores, that the proxy
  settings in the environment stay as they were, that nothing calls
  `fetch`, and that each connection the engine opens to a host name
  carries the engine's lookup. Every case but the CLI's also checks that
  the global agents still send through the proxy after the engine loads
  and after it scores, when they did before. On a Node that does not
  send requests through the environment proxy, the first case is
  skipped, and nine others run with no proxy settings where they would
  switch it on. On the engine before this change, 13 fail on a Node that
  sends requests through the environment proxy, and 8 fail on one that
  does not. The control, with the environment proxy off, and the cases
  for the `Agent` class and for `HTTP_PROXY` or `ALL_PROXY` pass on
  both. The source-drift baseline lists `DIRECT_AGENT` as engine-only.
- `packages/score/test/direct-connect-source.test.mjs` reads the
  engine's source and its build with the TypeScript compiler: each
  identifier, and each string written as a property key (in `x['key']`,
  as a computed key, or as a key in an object literal, a destructuring
  pattern, a class or an enum), outside type positions, a class's
  `extends` clause included. It does not read a string used any other
  way or a name built at run time. It checks that the engine imports
  nothing that can open a connection but `Agent` and `get` from
  `node:https`, each taken once, names none of the ways on its lists to
  send a request (a socket and a request's own writers among them) or to
  reach code built at run time, calls `get` in one place, with the `url`
  parameter of its function, which that function never writes to or
  declares again, `agent: DIRECT_AGENT` and `lookup: safeLookup`, names
  `agent` only there, and makes `DIRECT_AGENT` once, with its stated
  options, for that call alone, and that the package's CLI imports only
  the engine. A way to send a request that no name on its lists reaches
  is not seen. Its checks are tested first on a small source of the
  engine's shape.
- In `packages/score` on Node 24.15.0, `npm run build`,
  `node scripts/export-corpus.mjs --check` (34 fixtures, the digest as
  on main) and `node scripts/export-offline-golden.mjs --check` (152
  cases) exit 0. `npm test` passes 510 of 510 with no connection allowed
  past loopback and 13 tests left out, which reach a live host or
  resolve a name under `.invalid`. With no network, 10 of those 13 fail,
  the same 10 as on main.

**Twelve more share cards carry a plate, descriptions people read are set at
the reading size, and two link boxes meet the target floor** (the site; no
version moves). Five visual changes, each its own pull request (#448, #449,
#450, #451, #452). Twelve share cards had no picture. On five lists the
row's description ran as a paragraph at the caption size, 12.8px, and on
four of them in the dim grey. On `/pricing` each tier's description was at
the smallest size in its card. The source links on `/docs/mcp` and the crumb
link in the eyebrow of 17 pages had boxes 17px and 15px tall, under the 24px
target floor. No check, scoring rule, weight or score moves, and the design
contract, its version and its lock are unchanged.

### Changed (share cards, row and pricing descriptions, floors)

- **Twelve more share cards carry a plate in the tile's place, each drawn
  from the module its page reads**: the category weights on `/methodology`,
  the checks by group on `/drift`, the probed paths on `/readiness`, the six
  files on `/guardrails`, the diff checks on `/compare`, the 17 tool names
  on `/docs/mcp`, the chain's stages on `/graph`, the required fields on
  `/specs`, the price on `/pricing/review`, the current contract and engine
  versions on `/changelog`, the three tiers with their prices on `/pricing`,
  and the assessment's six axes by four stages on `/maturity`. The tiers
  moved from the pricing page to `app/pricing/tiers.ts`, and the axes and
  stage names from the maturity form to `app/maturity/axes.ts`, unchanged,
  so each page and its card read one list.
- **Row descriptions that run as paragraphs are set as reading text.** On
  five lists the description takes the body size (16px), the reading grey
  and the body leading, through a new `.row-meta--prose` form: the packages
  on `/open`, the tools on `/docs/mcp`, what may be collected on `/privacy`,
  the suggested thread on `/open/handoff`, and the article list on `/learn`.
  At 390px wide, 50 of their 53 descriptions ran three lines or more. Every
  other list keeps the row contract's one-line caption form. The five pages
  are 2.5% to 13.2% taller.
- **The `/docs/mcp` override this replaces is removed.** `docs.css` raised
  the colour of the tool descriptions and left their size on the label step.
  The prose form covers both, in one place.
- **On `/pricing`, each tier's description is set at the body size** with a
  66ch cap on its width. At 768px wide, where the tiers stack, two of the
  descriptions ran one line of about 110 characters; every description now
  runs two lines there, the first of about 84 to 92 characters. The Review
  card's description uses the same class and changes with it. The tiers'
  shared rows hold: the first bullets sit at one height across the three
  tiers from 860px up.

### Fixed (share cards, row and pricing descriptions, floors)

- **The source path links on `/docs/mcp` have a 25px box**; it was 17px.
  Each sits on a data line of its row and outside any sentence, so the 24px
  target floor applies. Block padding on an inline box grows the box and
  leaves the line as it is, so no row height changes.
- **The crumb link in the eyebrow of 17 pages has a 25px box**; it was 15px.
  The eyebrow's height is unchanged, and the crumb's hover underline stays
  1px under the word.
- **The reference-format code sample's ceiling is the label step, 12.8px**;
  it was 12px, under the step the type scale calls the floor for all text.
  The sample reaches it from a screen about 440px wide. This change leaves
  the fit that sizes it on narrower screens as it was. `/acoustic-tokens`
  and `/labs/acoustics` are 9px to 10px taller at 430px wide and 14px to
  15px taller from 440px; widths from 413px to 429px were not measured.

### Not changed (share cards, row and pricing descriptions, floors)

- Each share card's title, lede and `alt` text. `/benchmarks` is the one
  share card still without a picture.
- The wording of every page: #450, #451 and #452 change class names and
  stylesheet rules only, and the Markdown exports of the five list pages and
  `/pricing.md` are as they were.
- Every other row list, and the path lines under the package rows on
  `/open`, keep the caption form.
- On `/pricing`, the price, its suffix, the tier name, the list and the
  buttons.
- Outside the two code-sample pages, the floors change no page height, and
  the eyebrow stays 19.8px tall.
- Every colour, size, space and radius token.

### Gates (share cards, row and pricing descriptions, floors)

- No gate was added or changed. `app/critical-css.manifest.json` gained one
  key, the `.row-meta--prose` rule, which `check-critical-css` requires for
  any rule a page uses.

**The report page draws what it is given as text, and only its host
drives it** (the site; no version moves). The page at `/api/report/app`,
which the MCP server also serves as `ui://designesy/report-app`, starts a
report on the address it is given and draws the result. It now writes
that address into its script so it reads back as exactly the text given,
draws every value a report carries as text, and acts only on messages
from the window that embeds it.

### Fixed (report page)

- **The address reads back as the text given**, whatever characters it
  holds. It is written into the page's script as a JSON string.
- **A report's values are drawn as text.** An engine's error, a grade, a
  check's ID and a status are escaped before they are drawn. Scores and
  totals are drawn as numbers, and as 0 when a value is not a number. A
  status is styled only when it is PASS, FAIL, WARN, SKIP or MANUAL; any
  other status is drawn as escaped text.
- **Only the embedding host drives the page.** A report or a report
  request sent with `postMessage` is acted on only when it comes from the
  page's parent window, the check the MCP Apps SDK's own transport makes
  for a view. A page opened on its own has no parent and acts on none.

### Not changed (report page)

- The report API the page calls, the page's layout and styles, and
  `buildReportAppHtml(targetUrl, baseUrl)`. A report whose strings hold
  no markup shows as before.
- The headers the site sends with the page.

### Gates (report page)

- `check-report-app-html.js` (new, in the build and in CI after the MCP
  protocol errors gate) loads the real route offline and runs the page's
  own script in a `node:vm` context against a stand-in DOM. For each of
  14 addresses it checks that the page is unchanged but for the one line
  that sets the address, and that the script reads back exactly the
  address given. It checks that a report from the API or from the host
  is drawn as text, and that only the host's messages are acted on.

**designesy-mcp, next release: the offline engine resolves each stylesheet
href as the npm engine does** (PyPI and the MCP registry; not yet released,
and designesy-mcp stays 1.13.10). The npm engine resolves a stylesheet's
href with `new URL(href, pageUrl)`, the URL Standard's parser. The Python
server resolved it with urllib's `urljoin`, which follows RFC 3986, and for
some hrefs the two give different URLs, or a URL where `new URL` gives none.
The offline engine now resolves each href with a port of the URL Standard's
parser, written with the standard library only. It asks for a page's sheets
at the URLs the npm engine asks for, and two hrefs it reads as one sheet
take one of its 60 places. Each sheet is read at the URL the parser gives,
through the offline URL checks on every hop, as the page is, and a sheet
they refuse is left out, as a sheet that fails to load always was. A page's
hrefs are resolved until 60 distinct sheets are found or the hrefs resolved
would pass 64 KiB, each counted as the longer of its own bytes and the URL
it gives, or as its own bytes and what its host grew by as far as the parser
built it when it is rejected once that host has gone through UTS #46. No
more of a host is built once it can no longer fit what is left, and the scan
for links reads no further than the first `rel=stylesheet` or `href="`
65,536 characters or more past where they stop, or the page's end when there
is none, so the time they take is bounded.

### Fixed (designesy-mcp, next release: href resolution)

- **An href resolves to the URL `new URL` gives.** `urljoin` kept a host's
  case and a default port (`https://CDN.example:443/a.css`), read a
  backslash as part of a path segment (`..\css\a.css` on `/blog/post` gave
  `/blog/..\css\a.css`, where `new URL` gives `/css/a.css`), and kept dot
  segments in an absolute href (`https://cdn.example/x/../a.css`). It kept a
  scheme written in capitals on a page of the other scheme as it was, so
  `HTTP://cdn.example/a.css` on an https page went into the page's CSS as a
  line of text and was not read. It kept a space at an href's end, and on
  Python 3.10.9 at its start too (`" /css/a.css "` on `/blog/post` gave
  `/blog/ /css/a.css ` there). Each now resolves as `new URL` resolves it:
  the scheme and host in lowercase, no default port, a backslash read as a
  slash, dot segments removed, and spaces and control characters at the
  ends dropped.
- **A space or a character outside ASCII in a path is percent-encoded.**
  `urljoin` kept them, and urllib then refused to send the request: a space
  failed with "URL can't contain control characters", and a character
  outside ASCII with a UnicodeEncodeError, so the sheet was left out.
  `/css/a b.css` now reads `/css/a%20b.css`, and an e with an acute accent
  in a path reads `%C3%A9`, as in the npm engine.
- **An href `new URL` rejects is left out, and takes none of the 60
  places.** Among them: a host holding a space, `<`, `>`, `^` or `|`, as
  typed or percent-encoded, or a `%` left once its percent-escapes are
  decoded (`https://exa mple.com/b.css`); a port above 65535 or with a
  letter in it; a host whose last label is a number but which is no IPv4
  address; and a malformed IPv6 address. `urljoin` kept each as a URL,
  which took one of the 60 places, and the engine tried to read it.
- **Two hrefs that `new URL` reads as one sheet take one place.** The
  offline engine keeps the first 60 distinct sheet URLs in document order,
  and distinct now means distinct as `new URL` writes them. On a page at
  `https://h.example/`, `/a.css`, `https://h.example:443/a.css` and
  `https://H.example/a.css` are one sheet, read once, and a sheet linked
  again in another spelling no longer takes a place a later sheet needs.

### Results that can move (designesy-mcp, next release: href resolution)

- A page that links a sheet in one of these spellings can score differently
  offline. A sheet is read where it was left out (a space or a character
  outside ASCII in its path, a backslash, a scheme in capitals, or a host
  typed with a character outside Latin-1 that `new URL` writes in ASCII),
  a sheet linked in two spellings is read once where it was read twice and
  its text was in the CSS twice, and a sheet past what were the first 60
  URLs can be read where a second spelling took its place. Measured on one
  page whose only stylesheet declares 17 custom properties and is linked as
  `/css/site tokens.css`, in universal scope, with urllib's opener replaced
  by a stand-in that serves the sheet at `/css/site%20tokens.css`, on Python
  3.14.6 and 3.10.9: 56.2% (F) with no tokens before, and 86.4% (B) with 17
  tokens now.
- The offline URL checks see each sheet at the URL the parser gives, which
  is not always the URL `urljoin` gave. A sheet whose href `new URL` reads
  as a URL on another host is checked on that host, and read when it
  passes. A sheet whose host is typed as a number in a form other than
  four decimal parts is still refused, public or not, as such a host is
  refused in the page URL and in a redirect's `Location`: the engine keeps
  that host as typed in the URL it asks for (below).
- A page whose host holds ß is read, as before, and its relative sheets
  are now asked for at the host `new URL` gives, `xn--strae-oqa`, where
  `urljoin` kept the page's host as written. A page whose host is typed
  with a character outside Latin-1, such as ς, a ZWJ or a ZWNJ, is not
  read, before this change or after it: urllib writes the Host header in
  Latin-1 and cannot send the request. Given in its `xn--` form, such a
  page is read, and its sheets resolve on that host. A sheet whose host is
  typed with such a character is now read at the `xn--` form `new URL`
  gives (`xn--mxa8a` for ας), where it was left out. Measured end to end,
  with the real opener and the offline URL checks, on Python 3.14.6 and
  3.10.9.
- A page whose URL the parser rejects, the second parse below included, has
  its linked sheets left out, and its inline styles are read. `urljoin`
  resolved its hrefs against the URL as written. `new URL` rejects most such
  page URLs too, so the npm engine reads no page there; the exceptions are
  named below.
- A sheet whose href `new URL` rejects is no longer asked for.
- A page's hrefs are resolved in document order only until 60 distinct sheet
  URLs are found, the most the engine reads, or until the next href would
  take the hrefs resolved past 64 KiB, room for 60 hrefs that count 1,092
  bytes each. Each href counts the longer of its own bytes in UTF-8 and the
  URL it resolves to, so a short relative href on a page read at a long URL
  counts that URL. An href whose own bytes would pass the budget is not
  resolved, and one whose URL or count would pass it is left out once that
  is known. An href rejected once its host has gone through UTS #46 counts
  its own bytes and what its host, its percent-escapes decoded, grew by as
  far as the parser built it, when that is more than nothing: while it was
  mapping, the code points mapped as mapped; once it was mapped, the full
  stops, the labels given their ASCII form in that form and the others as
  mapped. The rest of the href counts as written, where an href that
  resolves counts its URL, so the two can count far apart. On 10 labels of
  an e with an acute accent and a path of 20,000 spaces, an href rejected
  for its port counts 20,099 bytes, where with port 65535 it resolves to a
  URL of 60,099; on 1,334 such labels and a path of 25,000 `./`, it counts
  60,691 where with that port it counts 54,021. With a forbidden code point,
  `|`, `<` or `^`, typed in a label of left-to-right letters outside ASCII,
  which the parser finds only once that label is in its `xn--` form, all 84
  such hrefs tried count 1 or 2 bytes further from the same href without it
  than the bytes by which the two differ; the 21 tried with U+FF5C, which
  maps to `|`, do not. Counted so, on a host of about 4,000 bytes of CJK
  compatibility squares, 10 hrefs rejected once it is built reach the
  parser, as for the href that resolves, where their own bytes alone would
  let 16 in, and on 1,334 labels of one two-byte letter, 16 rejected at the
  first label reach it where 6 resolve. The parser builds no more of a host
  once the full stops, the labels in their ASCII form and, for each other
  label, the fewer of its bytes as mapped and four more than its code points
  after NFC, or its bytes when it holds more than 252 code points, pass what
  is left, or the host once built does. Neither the URL nor the count of
  such an href can be less than that, so it is left out and ends the hrefs
  read, as it would be once either were known, and the sheets a page reads
  do not change. One href of 65,515 bytes on 1,417 labels of compatibility
  squares, whose URL is 141,955 characters, took 1.37 to 1.45 s to be left
  out on Python 3.10.9 held to the slow cores of one Windows 11 machine, and
  now takes 0.12 to 0.14 s. The sheets a page reads are its first 60
  distinct ones, as before, while the budget lasts: a page whose hrefs up to
  its 60th distinct sheet count 65,536 bytes or less between them reads the
  sheets it would read with no budget, and a page whose hrefs pass 64 KiB
  before its 60th sheet reads only the sheets before that point. So one href
  of more than 64 KiB, such as a `data:` URL that holds a whole sheet, ends
  the hrefs read, and the sheets linked after it are left out. An href past
  either bound is not resolved, so one that is not http no longer goes into
  the CSS as text. The page is scanned for links no further than the first
  `rel=stylesheet` or `href="` 65,536 characters or more past the last link
  the parse reads, or to its end when there is none.
- An href with a scheme other than http or https still goes into the CSS as
  a line of text, as in the npm engine, and the text is now the one
  `new URL` writes: `DATA:text/css,a%7B%7D` is `data:text/css,a%7B%7D`.
- An href that `urljoin` and `new URL` resolve alike is read as before.
- The time an href takes to resolve grows with its length, and is longer
  than `urljoin`'s. On one Windows 11 machine, best of three, with other
  test runs going on, an href of 1,000,000 characters in its path, query,
  fragment, userinfo, opaque path or host took at most 2.430 s on Python
  3.14.6, 3.13.2, 3.12.4 and 3.10.9, where `urljoin` took at most 0.0046 s
  and `new URL` on Node 24.15.0 at most 2.36 ms. An href of 99,989
  characters whose host is 1,562 labels of 63 CJK code points took at most
  3.247 s, where `new URL` took 13.56 ms. The parse runs after the page is
  read and before its sheets are, under no read deadline of its own, so the
  bound above holds a page's time. Pages at the 16 MiB read cap of `<link>`,
  `<link href="a">` or `<linkhref=">` tags, then a budget's worth of links
  whose hosts are labels of 63 CJK code points, of 63 Arabic letters, of 63
  other two-byte letters, of CJK compatibility squares or of combining
  marks, the Arabic letters and the squares also rejected once built or at
  the last label, or one href of such labels whose own bytes fill the
  budget, were timed in turn with the code before this change, in fresh
  processes at several times in one day, on that machine with no other test
  run going on, and so were the slowest pages a search of other tags and
  links found on its slow cores on Python 3.10.9, and one with Syriac
  letters tried later. Held to its slow cores, the slowest, `<linkhref='>`
  tags then links whose hosts are labels of 63 Arabic or Syriac letters and
  marks in turn, took 6.78 to 7.58 s on Python 3.10.9, where the code before
  this change took 5.90 to 6.48 s; held to its fast cores, no page of the
  kinds above took more than 4.16 s there, and on Python 3.14.6 none more
  than 3.39 s on the fast cores and 6.02 s on the slow ones. The scan for
  links reads such a page to the cap, as the code before this change did:
  alone, `<linkhref=">` tags took 5.85 to 6.36 s on the slow cores of
  3.10.9, and 5.63 to 5.88 s before this change. Under load, a page can take
  more than 8 s on a slow core: with one other busy process held to the same
  slow cores, `<linkhref=">` tags then Arabic letters with a number as the
  last label took 8.06 and 9.06 s on Python 3.10.9 in fresh processes, where
  the code before this change took 7.51 to 7.96 s; with eight processes that
  each keep a core busy, it took 13.81 and 14.68 s, and 12.22 to 14.18 s
  before this change. In one run on each of the four Pythons at each of two
  times, held to the fast cores and then to the slow ones, pages at the cap
  of links of those kinds, of hrefs of 300,000 characters and of short links
  took at most 0.4 s and 0.8 s, but 2.5 to 3.3 s and 4.0 to 6.0 s where tags
  with an href and no rel, which the scan reads whole, came first; the code
  before this change took at most 3.2 s and 6.7 s. With no bound, the page
  of 56 links whose hosts are 1,562 labels of 63 CJK code points took 65.7 s
  on Python 3.14.6 and 63.2 s on 3.10.9.
- On Python 3.10 to 3.13, NFC and NFKC take time that grows with the square
  of a run of combining marks they must put in order, in one call that no
  deadline cuts short; 3.14 does not. `urljoin`'s own check of a host
  outside ASCII runs NFKC on it, so before this change one href whose host
  is such a run took from 0.583 to 0.679 s to resolve on those Pythons at
  65,535 bytes, which fills the budget, and from 2.338 to 2.506 s at 131,071
  bytes, in fresh processes with no other test run going on, and was kept.
  The engine runs NFC on one label at a time, and rejects a label that goes
  through punycode and holds more than four times 63 code points before NFC
  runs, as a character's canonical decomposition holds at most four: such a
  label holds more than 63 after NFC. The href of 65,535 bytes is left out
  in 0.066 to 0.081 s on each Python, the one of 131,071 bytes is past the
  budget and not resolved, and a page at the read cap of links whose first
  fills the budget with such a host resolves in 0.1 s in one run on each
  Python, and in up to 0.2 s held to the slow cores of Python 3.10.9, where
  nine runs of it alone took 0.143 to 0.158 s.

### Not changed (designesy-mcp, next release: href resolution)

- designesy-mcp stays 1.13.10, the offline engine still mirrors engine
  1.5.4, and nothing is published. No check, rule, weight or score
  arithmetic moves. The hosted route and the npm engine do not change.
- Only a stylesheet href is resolved this way. The URL given to
  `designesy_score`, a token file's URL and a Lottie file's URL are read as
  before, through the same checks. A redirect's `Location` is resolved by
  urllib, as before, and a page's sheets resolve against the URL urllib
  landed on.
- The offline URL checks, the read cap and the read deadline do not change.
  Each sheet still has a deadline of its own.
- An href the parser raises `ValueError` on is left out, and the page's
  other sheets are read, as an href `urljoin` raised `ValueError` on was. A
  port or an IPv4 number written with thousands of digits, leading zeros
  and all, is read as `new URL` reads it, where `int()` of a decimal string
  of more than 4,300 digits raises `ValueError` (CPython 3.10.7 and later).
- `_extract_css_parts` keeps its signature and its order: inline `<style>`
  text first, then each href in document order, up to the bound above.

### Where the engine and `new URL` still differ (designesy-mcp, next release: href resolution)

- **A host label too long for DNS.** A label that goes through punycode (one
  with a character outside ASCII, or one written as `xn--`) and holds more
  than 63 code points is rejected, so its href is left out. Its ASCII form
  is longer than the 63 octets DNS allows in a label, so no engine can read
  a sheet there; `new URL` accepts it, and the npm engine asks for its
  sheet. Python's punycode codec takes time that grows with a label's length
  times its distinct code points, and the label is rejected before the codec
  runs. With the limit lifted, one label of 1,024 distinct CJK code points
  took at most 0.325 s on Python 3.14.6, 3.13.2, 3.12.4 and 3.10.9, and one
  of 4,096 at most 5.412 s, about 15 to 17 times as long for four times the
  length, best of three with other test runs going on. With it, a label of
  20,000 is rejected in at most 0.130 s, where `new URL` took 570.56 ms to
  accept it.
- **Unicode data.** A host with a character outside ASCII goes through
  UTS #46, which the standard library does not carry. The engine maps it
  with `unicodedata` (Unicode 13.0 on Python 3.10, 15.0 on 3.12, 15.1 on
  3.13 and 16.0 on 3.14) and the exceptions Node's parser makes, where Node
  24.15.0 has tables of its own. For a host with one such character, tried
  at each code point in `a<c>b.example` and `<c>.example` (2,224,128
  hrefs), the two agree on every code point Unicode 13.0 assigns. They
  differ on 15,927 code points on Python 3.10.9, 10,822 on 3.12.4,
  10,200 on 3.13.2 and 5,132 on 3.14.6, none of them assigned in Unicode
  13.0, and on each the engine rejects the host and Node accepts it.
- **RTL labels from Python 3.12 on.** For each code point the running
  Python assigns above U+007F, after U+05D0 and between two U+0627, 0 hrefs
  differ on Python 3.10.9, 509 on 3.12.4 and on 3.13.2, and 1,427 on
  3.14.6. Of those, Node rejects 507, 507 and 1,423 that the engine
  accepts, none of their code points assigned in Unicode 13.0, and the
  engine rejects 2, 2 and 4 that Node accepts, over U+1734 (bidi class NSM
  in Unicode 13.0, L from Python 3.12) and, on 3.14.6, U+1171E (NSM before
  Python 3.14, L on it).
- **A ZWNJ in an href's host.** One that is not right after a virama is
  rejected. Node accepts one with a dual-joining or left-joining letter
  before it and a dual-joining or right-joining letter after it, and the
  standard library has no joining types.
- **A page URL the engine's own checks reject.** Its sheets are still read
  when it fails only for want of Unicode data Node has: the engine parses it
  again, taking a code point that the running Python's `unicodedata` does
  not assign as itself, and a ZWNJ that is not right after a virama as
  valid. U+0C5C, which Node 24.15.0 accepts, is unassigned on every Python
  from 3.10 to 3.14, and U+0897 on each before 3.14. The case set holds 10
  cases that need the second parse on Python 3.10.9, 3.12.4 and 3.13.2, and
  8 on 3.14.6, and each resolves as `new URL` resolves it. The second parse
  also reads some page URLs Node rejects: one with a code point that neither
  the running Python nor Node assigns, such as a host `xn--0x7f` (U+190EA),
  and one with a ZWNJ between letters that do not join, such as `a` ZWNJ
  `b`. As Node does with a ZWNJ it finds valid, the second parse checks
  nothing after such a ZWNJ in its label. Such a page's sheets are read, as
  they were with `urljoin`, on the host the parser gives. On Python 3.12 and
  later a page URL with an RTL code point newer than Unicode 13.0 after a
  Latin letter (`a` U+0870 `b`), which Node accepts, still leaves its sheets
  out.
- **A sheet host typed as a number in another form.** `new URL` writes a
  host typed as a number in a form other than four decimal parts as four
  decimal parts. The engine keeps such a host as typed in the URL it asks
  for, so the offline URL checks refuse the sheet, public or not, as they
  refuse such a host in the page URL and in a redirect's `Location`. The
  sheet still takes its place among the 60, and `_resolve_href` gives
  `new URL`'s URL. The 14 cases of the case set that type a host this way
  hold both URLs. How the hosted route reads such a host is not changed
  here.
- **Where Node and the URL Standard differ, the engine follows Node:** a
  label is held to the bidi rule only when it holds an R, AL or AN
  character, and one that starts with an L character only before its last
  character; a joiner right after a virama ends a label's checks; a label
  that is `xn--` followed by `xn--` is rejected; and an `xn--` label that
  decodes and passes is kept as written, in lowercase, where Python's
  punycode codec writes some labels another way (`xn---uvw53efr` is
  `xn--uvw53efr` to the codec). On a `file:` URL whose first path segment
  starts with a drive letter, the engine follows the standard. Such an
  href is not http, and only its text goes into the CSS.

### Gates (designesy-mcp, next release: href resolution)

- `packages/designesy-mcp/test/fixtures/href-resolution.json` (new): 263
  stylesheet hrefs in 29 groups, each with the URL of the page that links
  it and what `new URL` gives on Node 24.15.0 (null where it throws, in 57
  of them). They cover controls, host and scheme case, default ports, ports
  and hosts `new URL` rejects and accepts, numbers of thousands of digits
  in a port and in an IPv4 address, backslashes, slashes, spaces and
  control characters at the ends, tabs and newlines inside, spaces and
  other characters in a path, queries and fragments, dot segments,
  userinfo, IPv4, IPv6, hosts outside ASCII, `xn--` labels, a label of 63
  code points outside ASCII, schemes other than http, and 19 page URLs
  besides the default one: the site root, a port, a page URL in another
  spelling, a host outside ASCII, an IPv6 address, a quote in a query, and
  13 for the second parse. `node test/fixtures/href-resolution.mjs` in
  packages/designesy-mcp checks each against the Node it runs on (0 of 263
  differ on Node 24.15.0), and `--write` writes them. CI does not run it.
- `packages/designesy-mcp/test/test_offline_href_resolution.py` (new, 334
  tests): each of the 263 cases through `_extract_css_parts`; one test that
  requires the offline URL checks to refuse each URL the 14 cases with a
  host typed as a number in another form give; one test that runs them all
  through `_resolve_href`, which has no handler for what the parser raises;
  four pairs of spellings of one sheet that take one place, and a host `new
  URL` rejects that takes none; an href and a page URL the parser raises on;
  a line count; a timing test; an allocation count; a label of 64 code
  points through punycode, CJK or `xn--`, left out; three tests of NFC; four
  cases through `_fetch_page_parts` with urllib's opener replaced by a
  stand-in; forty-nine tests of the bound; and two through
  `_fetch_page_parts` with the real opener, against a server on 127.0.0.1
  read through a name that resolves to a public address. The line count
  reads ten hrefs, each with one long part, at n = 500 and at 4n: the path,
  query, fragment, userinfo before and after a colon, opaque path, host, an
  `@` in every other character, an `xn--` label and a label of distinct code
  points outside ASCII. It counts the lines of Python the parser runs, with
  `sys.settrace`, and fails when the second count is more than six times the
  first, where it stops counting; on the four Pythons on Windows and on
  Python 3.12.3 on Linux the ratios were from 3.2 to 3.9, and Python 3.12
  counted the same lines for each href on both. The timing test times eleven
  hrefs, each with one long part, at a length n and at 4n: the path, query,
  fragment, userinfo before and after a colon, opaque path, host and an `@`
  in every other character at n = 150,000, and a label of distinct code
  points outside ASCII, labels of 63 of them and an `xn--` label at n =
  2,500, 10,000 and 25,000. It times the two lengths in turn, best of three
  each, and fails when the second time is more than eight times the first,
  plus 50 ms, on two tries in a row. The allocation count reads ten of those
  hrefs at n and at 4n (n = 4,000, and 500 for the label of distinct code
  points outside ASCII) and counts the bytes the parser allocates, with
  tracemalloc at each call and return: the most memory held since the last
  one, above what was held then. It fails when the second count is more than
  six times the first; on the four Pythons the ratios were from 3.2 to 4.0,
  and on Linux from 3.9 to 4.0. Neither count reads a clock, so a machine's
  load moves neither. A part read again from its start at each code point in
  lines of Python runs lines that grow with the square of its length, and a
  part copied whole at each code point allocates bytes that do, so the two
  counts catch both. A part searched again at each code point by one call
  into C that allocates nothing, such as `in` or `str.find`, runs no more
  lines and allocates no more bytes, and work that grows that way inside one
  such call, as NFC of a run of combining marks does on Python 3.10 to 3.13,
  does neither: both show only to the timed tests. The tests of NFC: NFC is
  given no label longer than four times 63 code points, on an href of more
  than 32,000 combining marks at the budget, resolved alone and on a page,
  where the bound counts each label's floor; NFC of a domain is NFC of its
  labels, and no code point decomposes into more than four, over every code
  point of the running Python; and a label NFC brings to 63 code points
  resolves as its composed form, while one it brings to 64 is left out. The
  tests of the bound: the parse stops at the href that would pass the
  budget, to the byte, for an href that is its own URL, a relative one that
  counts its URL and one of two-byte characters that counts its own bytes;
  an href on a page read at a URL of 700 path segments counts that URL; an
  href rejected once a host of compatibility squares is mapped, for a port
  past 65535, a number, a forbidden code point (in an http and in a `file:`
  URL) or an invalid label at its end, an invalid label in the middle or a
  code point disallowed at the end, lets no more hrefs reach the parser than
  an href on the same host that resolves; an href rejected for its port lets
  as many reach it as its twin that resolves, on two-byte letters whose
  `xn--` form is longer than their bytes, on CJK code points whose `xn--`
  form is shorter, and on 1,000 labels of one square each; an href rejected
  at its last label, on one label and on 24 of 63 two-byte letters, for a
  combining mark at its start, 64 code points or a `|` at its end, and one
  rejected at the first label or at U+FFFD on 1,334 labels of one such
  letter, count the labels not yet in their ASCII form as mapped and let
  more reach the parser than their twins; and one rejected before a code
  point of its host is mapped counts its own bytes, all counted with no
  clock; a host that can no longer fit what is left has none of its labels
  checked, before a path, a port or in a `file:` URL, labels get their
  `xn--` form only while they fit, the path after a whole host that does not
  fit is not encoded, and four hrefs that fit what is left, one to the byte,
  one only in its `xn--` form, one rejected at its first label and one to
  the byte whose last label NFC shortens, are read or counted as before,
  counted with no clock too; the scan for links makes no match past the 60th
  distinct sheet or past the href that does not fit, and asks where
  `rel=stylesheet` starts only in a tag with an href; the scan, in runs as
  short as 0, 1 and 7 characters, gives each match of its pattern on 2,000
  strings made at random for each, and the first k when k are taken; a
  shorter href after the one that does not fit is not resolved and its sheet
  not asked for; the parse stops at the 60th distinct sheet, where a repeat,
  an href `new URL` rejects and a `data:` URL do not count, and nothing
  after it is resolved; a page of 70 sheets reads its first 60 in order, as
  the code before this change did; and pages at the 16 MiB read cap of hosts
  of 21 and of 1,562 labels of 63 CJK code points, of one-byte hrefs on a
  page read at a URL of 700 path segments, of hosts of 21 such labels until
  the budget is spent and then the shortest link tag, and of hosts of
  combining marks, one of which fills the budget, resolve within the 8 s
  read deadline. With the stand-in, a page with 9 links in 9 spellings asks
  for its 6 sheets once each and never for the link `new URL` rejects; a
  page whose second link spells its first sheet another way, among 61
  distinct sheets, reads the 60th and leaves the 61st out; a page's sheets
  on internal addresses written in five other forms are refused before a
  request; and a page whose links hold a port of 4,301 digits and a host of
  5,000 reads its other sheets. With the real opener, a sheet whose href
  `new URL` reads as a URL on a host that resolves to 127.0.0.1 is refused
  at its lookup, a sheet that redirects there is refused before the redirect
  is followed, and a sheet on a public address whose host is typed as one
  number is refused, as a page URL and a redirect target typed that way are,
  while the same address typed as four decimal parts is read.
- Run on the package this change starts from, no control case fails, and of
  the other 254 cases from 171 (Python 3.14.6) to 182 (3.10.9) fail there,
  as `urljoin` differs by Python. Of the 71 tests outside the case set, 67
  fail there: 14 call `_resolve_href` or replace `_parse_url`, neither of
  which exists there; 24 call `_url_idna_map`, 11 read the budget, 3 set
  `_LINK_SCAN_AHEAD`, 1 calls `_stylesheet_links`, 1 replaces the module's
  `unicodedata` and 1 reads `_URL_IDNA_MAX_COMPOSED`, none of which exists
  there either; and 12 fail on what they check. The 4 that pass are the case
  of sheets on internal addresses written in other forms, the two that
  require a host typed as a number in another form to be refused (the
  offline URL checks refuse each as `urljoin` left it), and the page of 70
  sheets. All 334 pass on this change.
- Mutants, 147 of them, each a change to the parser, its rules, its limits,
  its second parse, its time, its label limit, its NFC, the opener a sheet
  is read through, the host it keeps as typed, the bound, the link scan, the
  charge for an href rejected once its host is built or the bound on how far
  a host is built, each run against the new test file on Python 3.14.6,
  3.13.2, 3.12.4 and 3.10.9 with other test runs going on: each fails at
  least one test on each of them. The timing test is meant to catch eleven:
  the seven that build a part by making a new string for each code point,
  three that let a long label reach the punycode codec, and one that
  searches the query read so far for a `#` at each code point with one call
  into C. In these runs, with sixteen test processes at once, it failed each
  of them on each Python. It reads a clock: run as the only test against
  each of the 147 mutants on Python 3.14.6 and 3.10.9, the two at once, four
  at a time on each, it failed those eleven, passed the other 134 on 3.10.9
  and 133 on 3.14.6, where it failed one of the parser's rules once and
  passed it in three runs of its own after, and held the two below past 20
  minutes, when their runs were stopped. Two more mutants read a part again
  from its start at each code point in lines of Python; the line count fails
  them, and their runs stop there. Run with the timing test left out, these
  thirteen and the five that change NFC give, on each of the four Pythons
  and on Python 3.12.3 on Linux, seventeen that fail and one that passes
  every other test: the search with one call into C, which runs no more
  lines of Python and allocates no more bytes. On each Python there, the
  allocation count fails the seven and the three label mutants, the line
  count the two that read a part again and the two label mutants that let a
  label outside ASCII through, the label limit's own test the three label
  mutants, and the tests of NFC the five NFC mutants, one of which runs NFC
  on a label of any length to count its floor. Nineteen mutants change the
  bound and the scan: a budget not charged, its boundary moved by a byte
  either way, counted in code points, read with a strict UTF-8 encoder,
  passed by skipping one href, or sixteen times as large; an href charged
  its own bytes alone, its URL's charge not checked against what is left, or
  that check's boundary moved by a byte; the stop at 60 left out, moved to
  59 or 61, or counting every part or every repeat; and the scan run over
  the whole page first, its href starts found only up to where a tag starts,
  its rel starts found in one run alone, or asked for in every tag. Eleven
  change the charge for an href rejected once its host is built: the charge
  left out; its floor at the href's own bytes left out; the full stops
  between built labels not counted; the record of how far the host was built
  not given to UTS #46, or not passed by the host parser's call before a
  port, after a host or for a `file:` host; nothing charged for a host
  rejected while it is mapped; the labels not yet in their ASCII form not
  charged; the labels not recorded; and an invalid label given its ASCII
  form once its check fails, so counted in that form. Each of the eleven
  fails one or more of the twenty tests that count the hrefs given to the
  parser. Twelve change the bound on how far a host is built: what is left
  not passed to the parser, by the host parser's call before a port, after a
  host or for a `file:` host, or to UTS #46; the sum not raised as labels
  are built, or checked only before the first label; the host once built not
  checked; and a label's floor taken as its bytes as mapped, or as four more
  than its code points after NFC, rather than the fewer, counted from its
  code points before NFC, or taken as its bytes for a label of more than 63
  code points rather than 252. Each of the twelve fails one or more of the
  nine tests that count the labels checked.
- Hrefs made at random by a script, each resolved by the engine and by
  `new URL` on Node 24.15.0, with the same counts on Python 3.14.6, 3.13.2,
  3.12.4 and 3.10.9 unless one is given for each. From tokens, three seeds
  of 300,000: 1, 6 and 1 differ, 7 of them page URLs Node rejects that the
  second parse reads and 1 the `file:` drive letter href. Hosts of 1 to 4
  characters from 10 bidi classes, 22,220: 0 differ. Hosts from characters
  outside ASCII, two seeds of 200,000: 8 and 11 on 3.14.6, each a ZWNJ the
  engine rejects and Node accepts, and 12 and 17 on the other three, those
  and 4 and 6 with a code point Unicode 13.0 does not assign. `xn--`
  labels, 240,000: 206 on 3.14.6 (182 the engine rejects, 24 Node
  rejects), 348 on 3.13.2 (326 and 22), 362 on 3.12.4 (340 and 22) and
  540 on 3.10.9 (each the engine rejects), and each decodes to a code
  point Unicode 13.0 does not assign.
- `python -m pytest -o addopts= -q` in packages/designesy-mcp: 1648 passed
  on Python 3.14.6, 3.13.2, 3.12.4 and 3.10.9 on Windows 11 and on Python
  3.12.3 on Linux, each in a fresh venv with pytest 9.2.0 and no plugin;
  1314 on the package this change starts from. `test_offline_url_checks.py`
  and `test/conftest.py`, whose guard fails a test that looks a name up or
  connects past 127.0.0.1, are unchanged.

**The URL guard's address checks match the ranges they name, and a host
that ends in a number must be typed as four decimal parts** (the site
and the npm engine's source-drift baseline; no version moves).
Three of the hosted URL guard's checks
(`app/lib/url-guard.ts`) did not match the ranges they name, and the
guard now reads a host that ends in a number as it was typed. Every
route that reads a URL, and the browser audit
(`app/lib/browser-guard.ts`), runs these checks, so all of them change
together. What can move: a URL whose host is typed as four decimal parts
from 100.128.0.0 to 100.255.255.255, a name with an octal- or
hex-looking label before its last one, such as `007.example.com`, and a
name of four labels that begin with digits spelling an address in that
range, such as `100.200.1.2a`, are read where they were refused as
invalid URLs. No audit check, scoring rule or weight moves. A page that
links a stylesheet by a host typed as a number in another form is scored
without that stylesheet, as it is when the stylesheet's host is private,
and the link still counts as a linked stylesheet.

### Fixed (URL guard ranges)

- **Carrier-grade NAT is 100.64.0.0/10.** A literal IPv4 host was
  refused as carrier-grade NAT from 100.64.0.0 up to 100.255.255.255. It
  is now refused from 100.64.0.0 to 100.127.255.255, the range the check
  of resolver answers already used and the URL bar's hint already
  showed. A host from 100.128.0.0 to 100.255.255.255 is public and is
  read.
- **The numeric-form checks apply only to a host that ends in a
  number.** The guard refused any host with a label that looked octal or
  hex, so a name such as `007.example.com` or `0x1.example.com` could
  not be read, while the URL bar said it would be. These checks now
  apply only to a host whose last label, once every trailing dot is
  dropped, is a number. The guard refuses such a host when it is not
  typed as four decimal parts (below), and checks it as the address it
  names and refuses it when that is private. Any other host is a name. A
  name of four labels that begin with digits, with no dot after them, is
  still refused when those digits spell a private address, and every
  name is then checked by the addresses it resolves to.
- **A host that ends in a number must be typed as four decimal parts.**
  The URL parser can write such a host as four decimal parts before any
  check of the hostname runs. The guard reads the host as it was typed
  (`app/lib/typed-host.ts`), the way the URL parser reads it:
  percent-escapes decoded, IDNA mapping applied (fullwidth digits,
  ideographic full stops), and userinfo and port left out. A host typed
  as a number in any other form (one number, a hex or octal part, a
  leading zero, or fewer parts) is refused, whatever address it names.
  Every trailing dot is dropped first: four decimal parts and dots are
  read as the address they name, and refused when it is private. The
  host is read this way wherever a URL comes in: `isValidUrl`, and
  through it `isPublicUrl` and `safeFetch`; `normalizeInputUrl`, which
  leaves such a URL as typed so that `isValidUrl` refuses it;
  `resolveAndValidateHost`; the browser audit's `createUrlVerdict`, for
  the URL it is given; each redirect `safeFetch` follows and each
  stylesheet link of a page (`resolveAsTyped`, which keeps such a host
  as typed in the URL it gives, so that a link is still read as a link);
  and the URL bar's hint, which asks for an IP address as four numbers
  with dots between them. A URL whose host cannot be read as typed is
  refused: `isValidUrl` refuses it, and `resolveAsTyped` gives a URL
  that `isValidUrl` refuses for a redirect or a link whose host it
  cannot read, unless it names the scheme, host and port of the page it
  came from.
- **A host typed outside ASCII with an empty label is refused.** The
  typed-host read gives nothing for a host typed with a character
  outside ASCII, or a percent-escape of one, when the host the URL
  parser reads from it has an empty label other than one at its end. The
  URL parser reads such a host, and a strict IDNA reading refuses the
  empty label, so readers differ on it. Each place that reads the host
  as typed refuses it, unless a redirect or a link names the scheme,
  host and port of the page it came from. The URL bar's hint says it is
  not a web address yet.
- **`resolveAndValidateHost` reads a hostname before any lookup.** It
  refuses a hostname the typed-host read cannot give, one typed as a
  number in another form, and four decimal parts that name a private
  address, with or without trailing dots. It refuses a hostname that
  holds a C0 control or a space before it reads it: the read removes
  tabs and newlines, as the URL parser does, and the lookup is given the
  hostname as it came. Every caller in the site passes it the hostname
  of a URL the URL parser has read, which holds none.
- **An IPv4-compatible IPv6 answer is not public.** A resolver answer in
  `::/96`, however it is written, is not public: the check before each
  request refuses the name, and the lookup the connection is pinned to
  drops the answer. ipaddr.js does not name that range, so the guard
  names it itself. The two checks now run one function,
  `isPrivateAddress`.

### Not changed (URL guard ranges)

- Every IPv6 literal host is refused, and every other private, loopback,
  link-local, multicast and reserved range is refused as before, for
  literal hosts and for resolver answers.
- The redirect limit, the DNS cache, how the connection is pinned, the
  body limits, and the wording of every error message the guard and the
  routes give.
- The npm engine (`packages/score`) reads URLs on the user's own machine
  with URL checks of its own. This entry does not change them.
- A request the audited page itself makes reaches the browser audit's
  check as the browser wrote its URL. The browser can write a host typed
  as a number as four decimal parts, so that request is checked by the
  address it names.

### Gates (URL guard ranges)

- `check-url-guard-hosts.js` (new, in the build and in CI after the
  audit SSRF gate) loads the real URL guard, browser guard, URL bar and
  routes with stubbed DNS, which answers a lookup in the shape and with
  the families it asks for and refuses an option it does not model or an
  `all` option that is not a boolean, and local servers on 127.0.0.1,
  which a socket reaches only when the guard's pinned lookup answers in
  the shape it asked for, each address with its own family. It runs 550
  checks: literal hosts on both sides of each 100.64.0.0/10 edge and
  after other first parts, names whose other labels look octal or hex or
  whose last label only starts like a number, names whose four digit-led
  labels spell a public or a private address, `::/96` answers alone and
  next to a public one in several spellings, IPv4-mapped answers with a
  private or a public address inside, private answers next to public
  ones, of the same family or not, three, four and five answers with a
  private one among them, link-local, multicast, broadcast, reserved,
  unspecified, 6to4, Teredo and 64:ff9b::/96 answers, a lookup that
  fails with a temporary error, every time or at the first lookup alone,
  a second check of a name whose answers are read from the cache or
  whose lookup failed, a name read from the cache 59 s after its lookup,
  and 10 s after it once 501 other names were checked, a name not public
  at its first lookup checked again from the cache, a name, of one
  answer or two, asked about again once its answer is older than the
  cache keeps one, whether or not it was read from the cache in between,
  and when its new lookup fails or finds no answer, answers that are not
  public at the pinned connection, alone or next to public ones among up
  to five answers, first, last or in the middle, one of them or more,
  when the socket asks for every address, which is handed each public
  one as the lookup gave them, and when it asks for one, a lookup that
  fails at the connection, the browser audit's verdict for the same
  URLs, and hosts typed as a number in other forms or with trailing
  dots, or typed with a character outside ASCII with an empty label,
  with four decimal parts and names typed the same ways, with
  percent-escapes, backslashes, userinfo, a port, spaces and controls
  around the URL, tabs and newlines inside it, and inputs of up to about
  5,000 characters, at the places a URL comes in, each place given the
  ways its rows hold, each route that reads one among them, the compare
  route's second URL too, and the URL bar as it reads a page, a site and
  an origin, hostnames of up to 269 characters that hold a control
  character at their start, inside or at their end, which
  `resolveAndValidateHost` refuses with no lookup, as it refuses
  hostnames the typed-host read gives nothing for, one typed as a number
  in another form, and private addresses typed in fullwidth digits,
  stylesheet links written with backslashes, a trailing space, or a
  space or control character that the URL parser keeps, and Locations
  written with such a character, read as the URL parser reads them,
  redirects of the five statuses that carry a Location, a redirect to a
  name the DNS check refuses, a `data:` URL, which the browser audit's
  check passes, a redirect and a link with no scheme and three slashes,
  a redirect and a link from a page whose own host is the address they
  name, a second redirect, read as typed, and a redirect of only a
  query, each resolved against the URL that answered with it, a page
  whose one stylesheet is linked that way, read and scored as the same
  page with none, a link the URL parser reads as a path on its own page,
  which the score route reads there, and, with the typed-host read made
  to give nothing for eighteen inputs, a URL, a route's input, the
  browser audit's check, the URL bar, a link and a redirect whose host
  it cannot read, a redirect to another host whose name ends with its
  page's, a redirect and a link to a host under its page's and to its
  page's parent domain, a redirect to its page's host under www or with
  a dot after it, a link to its page's host on another port, a redirect
  and a link from a page on another port to its host on the default
  port, and a redirect and a link to its page's host on the other
  scheme. Its checks of resolver answers, of the DNS cache, of the
  pinned lookup and of the browser audit's verdict are named by case
  number, apart from the one that counts the lookups of the pinned
  cases, a failing check of what the pinned lookup handed names no
  address, and a check that names a typed input gives a long run of one
  character by its length. The gate runs offline. It refuses every DNS
  lookup or query, socket connection and fetch past loopback, and its
  last check fails if it refused any. Against the site before this
  change, 316 of the 550 fail, each a case the gate marks new, and the
  other 234 pass.
- `check-own-contract.mjs` loads the real URL guard through the route
  harness, so the module the guard now imports loads with it.
- The source-drift baseline of the npm engine (`packages/score`)
  records the difference in `extractCssLinks` between its copy and the
  site's as intentional. The site's copy resolves each stylesheet link
  with `resolveAsTyped`, so `safeFetch` refuses a link whose host is
  typed as a number in a form the guard refuses, and an http or https
  link to another origin whose host `resolveAsTyped` cannot read, which
  gets a host the guard refuses; the npm engine's copy resolves it with
  `new URL` and checks it with its own guard.
- The URL guard before and after this change, run side by side on
  1,225,762 seeded inputs, give the same result on every input outside
  the three results above that are now read and the hosts and answers
  the checks above refuse. The inputs: 300,768 literal IPv4 hosts,
  120,000 numeric forms of 20,000 addresses and the same 120,000 forms
  with two trailing dots, 100,000 names, 19,994 names of four labels
  that begin with digits, 85,000 resolver answers in many spellings,
  20,000 hosts typed in several spellings, 210,000 hosts typed as four
  decimal parts or as the six other numeric forms with one, two or three
  trailing dots, and 10,000 hosts, nearly all typed with a character
  outside ASCII, with one, two or three full stops at their end or an
  empty label inside, each of the last three sets read as a URL and as a
  route reads what a visitor typed (40,000, 420,000 and 20,000). Outside
  the three results above that are now read, no input the guard refused
  before is read. For each second part b from 0 to 255, `100.b.0.1` is
  refused exactly when ipaddr.js 2.5.0 calls it carrier-grade NAT. On
  200,000 seeded URLs, 103,243 of which the URL parser reads with a
  network scheme, the guard's reading of the typed host and the URL
  parser's reading of the whole URL give the same host every time, and
  no URL a redirect or a link gives came from a read that gave nothing.
  On 20,000 more seeded URLs whose host is typed with a character
  outside ASCII and has an empty label other than one at its end, the
  read gives nothing for each one the URL parser reads, and the guard
  accepts none of them.
- Of 257 edits tried to a check or to the typed-host read, each of these
  255 fails at least one check: the carrier-grade NAT bound moved by one
  either way or dropped, or its first part loosened either way; `::/96`
  dropped from either check, from both, or for cached answers, narrowed,
  replaced, answered public in whole or in part, or let through next to
  a public answer; the last-label rule inverted, dropped, unanchored, or
  read from the first or any label, or its hex form dropped, or its
  trailing-dot rule dropped, narrowed to one dot or to three, or a last
  label of more than ten digits, of 0x and more than eight hex digits,
  or of more than 63 characters, or a host of more than 253 characters,
  read as a name; a name read as an address only when it is four decimal
  parts or only when it ends in a number; the private ranges of a host
  that ends in a number read with its trailing dots, by the guard or by
  the URL bar, or those of every host read without them; an IPv4-mapped
  answer judged by the address inside it; an answer in 64:ff9b::/96, an
  IPv4 link-local, loopback, unspecified, multicast or broadcast answer,
  or an IPv6 link-local, multicast, 6to4 or Teredo answer counted as
  public, or an IPv4 answer judged by the test for a literal host, at
  both checks or at the pinned lookup alone; at the DNS check, only its
  first two answers read, a private answer let through next to a public
  one of its family, a cached answer kept past its lifetime, always or
  by each read of it, or checked for `::/96` only, a lookup that failed
  cached as no answers, a lookup that fails with a code other than
  ENOTFOUND read as public, a cached answer used, however old, when its
  new lookup fails, or the check skipped at a redirect; at the pinned
  lookup, its answer of one address left unfiltered or picked by the
  range test alone, one `::/96` answer let through, every IPv6 answer
  kept, every IPv4 answer kept, always or when every answer is IPv4, a
  private IPv4 answer kept next to a public one, an IPv6 loopback or
  link-local answer kept, an answer between the first and the last kept
  unchecked, only the first answer that is not public taken out, the
  first answer judged alone, its lookup made to ask for one answer when
  the socket does, for a family given by name, or with an `all` option
  that is not a boolean, a list handed to a socket that asks for one
  address, a socket that names no `all` option read as one that asks for
  every address, a socket that asks for every address refused when its
  first answer is not public, or handed the answers of one family only,
  the addresses it hands given the family of another answer, the one
  address it hands a socket given family 4, the last public answer
  handed to a socket that asks for one address, or its first answer when
  none is public, the public answers handed in another order, or the
  socket answered by the `node:dns` callback `lookup` when its own
  lookup fails; the four-decimal-parts refusal dropped, two or three
  parts read as four, five or more parts read as four, a last part from
  256 to 299, or from 1000 to 1999, read as a decimal part, a part from
  256 to 259 before the last, or an empty one, read as a decimal part, a
  leading zero let in before the last part or in a last part of two
  digits, or the four-decimal-parts test not anchored at its start, or
  made to drop at most two trailing dots; at `resolveAndValidateHost`, a
  hostname read as given, or as the host of a URL made from it, a
  hostname that holds a C0 control or a space let through to the read,
  in any place, only at its start, only at its end, past its 64th or its
  253rd character, or when it ends in a number, the private ranges of
  every hostname read, a number refused before its lookup only when it
  is not four parts, a hostname looked up when the read gives nothing,
  four decimal parts of a private address looked up, read with their
  trailing dots, or read from the hostname as given, its lookup made to
  ask for IPv4 answers only, for one answer, with the ADDRCONFIG hint,
  with an `all` option that is not a boolean, or for a family given by
  name, or only its IPv6 answers read when it has any; the typed host
  read without decoding and mapping, from only the first 4096 characters
  typed, by NFKC in place of the URL parser, given as typed when the URL
  parser refuses it, read although it holds a character that ends a
  host, any of them, or only an `@`, a slash or a backslash, or a
  question mark or a number sign, with its userinfo or part of it, with
  its port, past a backslash, a question mark or a number sign, after at
  most two or three slashes, with at most 64 slashes skipped, with its
  authority ended at a space, with its tabs or the spaces around the
  URL, with only tabs removed, or only the first tab or newline, with a
  vertical tab and a form feed removed with them, with the spaces
  outside ASCII that trim drops removed at its ends, with the controls
  at its end kept, or only the spaces there, with only spaces dropped at
  its start, with the spaces after its scheme's colon skipped, with the
  scheme read in lower case only or compared as typed, or read in a link
  or a redirect only when its scheme is typed in lower case, without ws
  and wss, read where a relative redirect names no host, one with one
  slash among them, or not read where a redirect of another network
  scheme with no slashes names one, read only after two forward slashes
  in a redirect of the same scheme or in a link or a redirect with no
  scheme, read after two slashes alone, or not read after three, in a
  link or a redirect with no scheme, with four decimal parts and a dot
  refused, given as typed in a link or a redirect, kept in a URL past an
  `@` that is not the userinfo's, kept in a URL without its port, given
  as `new URL` gives it when it has userinfo or when the read gives
  nothing, written with `invalid` over the first copy of its host when
  the read gives nothing, or with that path skipped for an empty
  reference, or when the read gives nothing for the page's host on
  another port or on the other scheme, for another host whose name ends
  with the page's, for a host under the page's, for the page's host
  under www or with a dot after it, for the page's parent domain, or for
  the page's host on the default port from a page on another port, or
  whenever a link or a redirect names its page's scheme, host and port,
  or when the host has one trailing dot and the URL parser wrote it as a
  public address, a second redirect resolved against the first URL of
  the call, a redirect or a link trimmed before it is resolved, a
  redirect resolved against the origin of the URL that answered, or read
  as typed only at the first redirect, let through when the read gives
  nothing by `normalizeInputUrl`, the browser audit or the URL bar, read
  by the browser audit from the URL as `new URL` writes it when it
  starts with a control or a space, only when the URL has no userinfo,
  or before its pass for `data:`, `blob:` and `about:` URLs, read by the
  URL bar only as it reads a page, or only when it has no userinfo or
  names no port, or with a value that has a scheme and no slashes taken
  as a URL, read by `isValidUrl` from only the first 2048 characters of
  a URL, kept as typed by `normalizeInputUrl` only up to 2048
  characters, read as `new URL` writes it from a redirect or a URL for
  the browser audit of more than 2048 characters, a link of more than
  512 or a value of the URL bar of more than 253, the URL bar's hint for
  another numeric form given only for a host of at most 63 characters,
  or not read at one of the places a URL comes in; and the read of a
  host typed outside ASCII with an empty label dropped, skipped for a
  percent-escape, or for one of a two-byte character, made to find an
  empty label only at the end, made to refuse one empty label at the
  end, made to skip an empty first label, made to skip the last
  character typed, made to miss a code point outside the BMP, or applied
  to every host; and 40 more, written in later rounds, which passed
  every check the gate then had and now fail at least one: they change
  how the typed-host read takes some inputs, how a route, the browser
  audit, the URL bar or a link reads a host, how
  `resolveAndValidateHost` refuses a control character, how a Location
  is resolved at a redirect of another status, which answers the DNS
  check and the pinned lookup read, which public answers the pinned
  lookup hands, how the `::/96` test reads an answer, how the DNS check
  takes a lookup that fails, and how the DNS cache keeps an answer. Two
  edits pass every check, and each refuses more and no less: widening
  `::/96` to `::/95`, which adds only addresses in the reserved `::/8`,
  and reading an empty last label as a number, which adds only a host
  made of dots alone. These figures are for the edits named here, which
  are not every edit: other small edits, to the typed-host read, the
  redirect handling, the DNS check and its cache, the pinned lookup and
  other parts of the guard, pass every check, and independent rounds of
  edits kept finding new ones.

**The articles are set as reading, the easing curves show their shape, and
the prices take the figure voice** (the site; no version moves). Three
visual changes, each its own pull request (#443, #445, #446). The four
`/learn` articles ran their text in the muted grey, past 80 characters a
line, down the left 58% of the page. The Easing curves demo on `/contracts`
was four identical rows whenever motion was reduced or paused. The prices
on `/pricing` were the interface sans at a card title's size, on a site
whose other leading figures are the display face. No check, scoring rule,
weight or score moves, and the design contract, its version and its lock
are unchanged.

### Changed (learn articles, easing plots, pricing figures)

- **The four `/learn` articles are set as reading.** Running text is ink at
  the reading leading on a 28rem column: 55 to 65 characters a line at
  desktop widths. From 72rem wide each section's name sits in an 18rem
  margin column on the h3 step, 25px, with its content beside it. Narrower
  than that the name stays above its section, on the step #440 gave it.
  The rules are a new `app/learn/learn.css` that only the four articles
  import.
- **The Easing curves demo on `/contracts` draws each timing function
  beside its token**: a 24px plot built from the contract's own
  cubic-bezier numbers, so the four curves can be told apart when motion is
  reduced or paused. A contract value that is anything other than a
  cubic-bezier of four numbers fails the build. The plots are decorative:
  hidden from assistive technology and left out of the Markdown export, so
  `/contracts.md` is unchanged.
- **The four tracks in that demo are one length.** The label column was
  5.5rem, narrower than the two long token names, so two tracks started
  15px further right and ran 15px shorter, under a note that reads "same
  distance, different feel". The column is now 13 characters of mono, the
  length of the longest token. The plot and its gap take 52px from each
  track at desktop width.
- **The prices on `/pricing` are the display face at 700 on the h1 step**,
  39px, and on the h2 step, 31px, at 720px and narrower. That is the voice
  the score and case-study readouts already use; the prices were the
  interface sans on the h2 step. The gap between a price and its unit is
  6px where it was 2.4px.

### Not changed (learn articles, easing plots, pricing figures)

- The cards and one-sentence definition boxes inside the articles, each
  article's hero, and each article's Markdown export. The `/learn` index is
  as it was.
- The three tiers on `/pricing` stay equal columns with their heads, first
  bullets and buttons on shared rows. Each tier card is 8px taller at
  desktop width, and `/pricing.md` is unchanged.
- Every colour, size, space and radius token.

### Gates (learn articles, easing plots, pricing figures)

- No gate was added or changed, and `app/critical-css.manifest.json` is
  untouched: the three pull requests change nine files between them, under
  `app/learn/`, `app/contracts/` and `app/pricing/`.

**The document pages read in one order, and the labs show what they
measure** (the site; no version moves). Three visual changes, each its own
pull request (#440, #441, #442). Section headings on the document pages
were 20px Schibsted under a 65px title, with no step between. The four
cards on `/labs` were the same box four times. 21 share cards were text
only, the labs among them, because the icon family has no icon that means
a lab. No check, scoring rule, weight or score moves, and the design
contract, its version and its lock are unchanged.

### Changed (section headings, lab plates, share cards)

- **Section headings on the document pages are Fraunces on the contract's
  h2 step** (contracts, learn, labs, kits, work, docs, review, open): 31.25px,
  and the h3 step, 25px, at 720px and narrower. Card titles keep the sans,
  so a page reads title, section, card. 318 headings in 52 files take the
  one rule, `.doctrine-heading` in `globals.css`. This reverses an older
  comment there ("the serif belongs to the page title"); the engine pages
  had already set their second level in Fraunces, and the site had both
  systems live.
- **Each card on `/labs` opens with a specimen plate** that shows what the
  lab measures: the wordmark for Poise, a dimensioned corner for Takt
  (outer radius 12 = inner radius 6 + padding 6), a tracking ladder for
  Cadence and the 19 cue names for Acoustics, read from
  `app/lib/acoustic-tokens.ts`. The plates are decorative: hidden from
  assistive technology and left out of search and the Markdown export, so
  `/labs.md` is unchanged.
- **The share cards for `/labs`, the four labs and `/acoustic-tokens`
  carry a plate** in the tile's place, drawn from the same values
  (`app/lib/og-lab-plates.tsx`). `/continuity` and `/spring-validator`
  take the continuity and motion icons the family already has.
- **Three lab share cards are titled by name.** `Takt · Lab Two`,
  `Cadence · Lab Three` and `Acoustics · Lab Four` wrapped beside a plate,
  so the lab number moves to the label above the title and the badge reads
  `Live`, as on the Poise card. The Poise card's second sentence drops
  `Restrained interaction:` so it fits two lines, and the `/labs` badge
  reads `Four labs` where it said `Poise + Takt`. Each card's `alt` text
  is unchanged.

### Not changed (section headings, lab plates, share cards)

- 13 share cards had no picture when these three merged: `/benchmarks`,
  `/changelog`, `/compare`, `/docs/mcp`, `/drift`, `/graph`, `/guardrails`,
  `/maturity`, `/methodology`, `/pricing`, `/pricing/review`, `/readiness`
  and `/specs`. The icon family has no icon that means what those pages are,
  and the card code does not borrow one that means something else. Twelve of
  them have since gained a plate drawn from their page's data (#448 and
  #449, above); `/benchmarks` is the one still without.
- The `/score` share card, every page's markup outside `/labs`, and every
  colour, size, space and radius token.

### Gates (section headings, lab plates, share cards)

- No gate was added or changed. `app/critical-css.manifest.json` gained
  one key, the 720px `.doctrine-heading` rule, which `check-critical-css`
  requires for any rule a page uses.

**designesy-mcp, next release: the offline engine follows a 308 on Python
3.10, and each page and stylesheet read it makes ends 8 seconds after its
request** (PyPI and the MCP registry; not yet released, and designesy-mcp
stays 1.13.10). The Python server reads URLs with urllib, which follows a
308 only from Python 3.11, and the package supports 3.10: there a page,
token file or Lottie file behind a 308 failed with "HTTP Error 308:
Permanent Redirect", and a stylesheet behind one was left out. The server's
reads had no overall deadline. The socket's 15 s timeout bounds each wait on
its own, so a server that sent a byte before each 15 s passed kept a page
read open for as long as it went on sending. The hosted route ends each page
and stylesheet read 8 s after it starts, and the offline engine's page and
stylesheet reads now end at 8 s too. Every hop of these reads, a 308 on
Python 3.10 included, still goes through the address checks (below).

### Fixed (designesy-mcp, next release: 308 and read deadline)

- **A 308 is followed on Python 3.10.** The server's redirect handler passes
  a 308 to urllib's own redirect code as a 307, which urllib treats the same
  way from Python 3.11. The address checks run on a 308 before it is
  followed, as on any other redirect, and a read of a page, a stylesheet,
  a token or Lottie file or a designesy.org document still follows at most
  5 redirects. From Python 3.11 nothing changes.
- **A page or stylesheet read ends 8 seconds after its request.** The 8
  seconds cover the lookup, the connection, the TLS handshake, the headers,
  every redirect and the body. A page not read by then fails
  `designesy_score`'s offline fallback with "Tool execution failed: the read
  did not finish within 8 seconds, the most this server waits for one read
  of a page or a stylesheet". A stylesheet not read by then is left out, as
  a stylesheet that fails always was. Each stylesheet has 8 seconds of its
  own.
- **A read past its deadline is cut off, and caches nothing.** The read runs
  on a thread of its own. At the deadline the call returns, and the read's
  sockets are shut down, so the server sees the connection end. This holds
  during a TLS handshake, and while an HTTPS read through a proxy waits for
  the proxy to open its tunnel. A connection the read makes after the
  deadline is shut down as it opens. What the read returns after the
  deadline is dropped, and none of it is cached. A read that is already
  storing what it read when the deadline comes is not cut, and the call
  returns that result.

### Corrected (designesy-mcp, next release: read cap)

- The read cap entry below says that which redirect statuses are followed
  is urllib's choice: 301, 302, 303 and 307, and 308 from Python 3.11.
  With this change a 308 is followed on Python 3.10 too.
- The same entry says that a read still has no overall deadline. With this
  change each page and stylesheet read of the offline engine has one, of 8
  seconds. The other reads that entry names still have none.

### Results that can move (designesy-mcp, next release: 308 and read deadline)

- On Python 3.10, a page, token file or Lottie file behind a 308 is read
  where the tool failed with "Failed to fetch URL: HTTP Error 308: Permanent
  Redirect", and a stylesheet behind one is read where it was left out.
  Against a server on 127.0.0.1, read through a name that resolves to a
  public address, on Python 3.10.9, one run: a page behind a 308 failed in
  0.00 s and is now scored (65.0, D).
- A page whose read takes longer than 8 seconds in all is a tool error that
  names the deadline. One run each on Python 3.14.6 and 3.10.9 on Windows,
  against a server on 127.0.0.1: a 20-byte page sent one byte a second was
  scored (50.0, F) after 20.0 s on each, and now fails after 8.0 s. A
  server that answered nothing for 20 s failed the tool with "Tool
  execution failed: timed out" after 15.0 s, the socket's timeout, and now
  fails after 8.0 s with the error that names the deadline.
- A page read whose lookup, TCP connection or TLS handshake has not
  finished at 8 seconds now fails then, with "Tool execution failed:" and
  the error that names the deadline. Before, the read waited for that step
  to end: when it then failed, the tool gave that step's own error, and
  when it then finished, the page was read. In the same runs, a TLS
  handshake that a listener never answered failed after 15.0 s with
  `Failed to fetch URL: <urlopen error _ssl.c:1064: The handshake operation timed out>`
  (`_ssl.c:980` on 3.10.9), and the listener saw the connection end at
  15.0 s. Now the call fails after 8.0 s on each, and the listener sees the
  end then.
- A stylesheet whose read takes longer than 8 seconds is left out where it
  was read, so a page's score can move when one of its stylesheets is that
  slow.
- A page or stylesheet whose read finishes within 8 seconds is read as
  before.

### Not changed (designesy-mcp, next release: 308 and read deadline)

- designesy-mcp stays 1.13.10, the offline engine still mirrors engine
  1.5.4, and nothing is published. No check, rule, weight or score
  arithmetic moves.
- The address checks. Every hop of a page or stylesheet read goes through
  them as before, a 308 on Python 3.10 too, and they refuse the same hosts
  and addresses. A read of a page, a stylesheet, a token or Lottie file or
  a designesy.org document follows at most 5 redirects.
- A token or Lottie file read, a designesy.org document read and the
  DevTools endpoint's answer have no overall deadline. Each wait in them is
  bounded by a timeout of its own (15 s, and 2 s for the DevTools endpoint),
  as before. The DevTools endpoint stays outside the address checks, and on
  Python 3.10 it follows a 308 too.
- The stylesheets are still read one after another, each with 8 seconds of
  its own, so a call whose 60 stylesheets each run to the deadline can take
  up to about 488 seconds: under 8 for the page, whose read fails the call
  when it runs to its deadline, and 8 for each sheet. The hosted route
  reads them at the same time and gives the whole stylesheet phase 20
  seconds: when a sheet is still being read at 20 seconds, it scores the
  page with none of the stylesheets the page links.
- The offline engine reads no `/DESIGN.md` (v37 does not run offline), so
  the hosted route's 5 s deadline for it has no counterpart here.
- A lookup, or a TCP connection still being made, cannot be stopped: the
  call returns at the deadline, and the read's thread ends when the lookup
  returns or the connection is made or fails. On Windows a wait already
  under way when a socket is shut down goes on until the server closes the
  connection or the socket's 15 s timeout ends it. With a server that held
  the connection open, a cut read's thread ended after 15.0 s on Windows
  (Python 3.14.6 and 3.10.9), where the call returned after 8.0 s. On
  Linux (Python 3.12.3, three runs) the call returned, and the thread
  ended, after 8.1 s, 8.0 s and 8.0 s.
- The hosted engine and the npm engine do not change.

### Gates (designesy-mcp, next release: 308 and read deadline)

- `packages/designesy-mcp/test/test_offline_redirect_deadline.py` (new): 42
  cases run `_fetch`, a page's stylesheets and `designesy_score`'s offline
  fallback against a server on 127.0.0.1 that answers each request with a
  script of bytes and pauses, each pause shorter than the socket's 15 s
  timeout. They read the server through a name that resolves to a public
  address, so every hop passes the address checks, and the fixture clears
  the proxy variables. Three cases run a real TLS handshake, or a proxy's
  `CONNECT`, to a listener that never answers it. Four more give the
  handshake a stand-in that raises an SSL error, a connection reset, a
  timeout or an error that is not an `OSError`. Most deadline cases set the
  deadline to 2 s; one keeps the real 8 s and checks the tool's error text
  and that the call took at least 7.9 s and under 9.5 s. Run on Windows
  against the code before this change on Python 3.14.6, 3.13.2 and 3.12.4,
  23 fail: the 17 deadline rule cases, and the 6 cases with a 308 that load
  the server with Python 3.10's redirect handling. The 2 deadline controls,
  the case of a read caching its page as the deadline comes (nothing cuts
  that read there) and the other 16 redirect cases pass. On 3.10.9 the 6
  other cases with a 308 fail too, 29 in all.
- The 308 cases: a page behind a 308, whose stylesheet resolves against the
  URL it landed on; a stylesheet behind a 308; 5 redirects followed, and a
  sixth refused with "Blocked: more than 5 redirects"; a redirect back to
  itself failing as a loop; and a `Location` with the file scheme refused.
  The last four run for a 302 as well, and a 308 gives the same result.
  Six more load a fresh copy of the server while urllib's redirect handler
  is as Python 3.10 has it (no `http_error_308`, and a 308 refused), so
  they need the server's own 308 handling on every Python, Python 3.12 in
  CI included: a 308 is followed; a 308 to 127.0.0.1, and to a name that
  resolves to it, is refused with "Blocked: " before the internal path is
  asked for; a page, and a page's stylesheet, whose 308 leads to that name
  are read through `_fetch_page_parts`, so through the deadline's handlers:
  the name is looked up, the page is refused and the sheet left out, and
  the internal path is never asked for; and a sixth 308 is refused. A 302
  beside each is a control.
- The deadline rule cases: a server that answers nothing; a body, and
  headers, sent a byte at a time; three redirects of 0.6 s, 0.6 s and 1.5 s,
  the third asked for at about 1.2 s; a stylesheet that answers nothing,
  left out, while a later one read in 1.6 s is kept; a read cut at the
  deadline, and a read that ends after it, both caching nothing; a slow
  lookup, after which no request reaches the server; a real TLS handshake
  that is never answered; the TLS socket of a handshake cut at the deadline,
  closed and not left for the garbage collector; the TLS socket of a
  handshake that raises an SSL error, a connection reset, a timeout or an
  error that is not an `OSError`, closed whichever it raises, with a
  stand-in context; an HTTPS read through a proxy that never answers its
  `CONNECT`; an HTTPS body sent a byte at a time after a stand-in handshake
  that detaches the TCP socket as ssl does; and the real 8 s. Every case
  that starts a read checks that its threads have ended. The controls: a
  page read in about 1.1 s through a redirect, and a JSON file read by
  `_fetch` alone, as a token file is, over about 3 s, past the 2 s deadline,
  which such a read does not have. One more case makes the cache's store
  take 2.5 s, so a read is storing its page when the 2 s deadline comes: the
  call returns the page, and the cache holds it.
- `test_offline_url_checks.py`: four cases expected or allowed a 308 not
  to be followed on Python 3.10. Three expected urllib's `HTTPError` there
  and now expect on every Python what they expected on 3.11 and later: a
  redirect to `ftp://` refused for its scheme, five 308s followed, and a
  sixth refused. The fourth, a 308 to an internal name, allowed any
  `ValueError`, or an `HTTPError` on 3.10, and now requires the address
  checks' refusal, which names the address. On the code before this
  change the four fail on 3.10.9 and pass on the other Pythons. No other
  case changes, and `test/conftest.py` is unchanged: every case in the
  package runs under its network guard.
- `test_offline_read_cap.py` runs its redirect case for a 308 on every
  Python, so it has 50 cases on 3.10.9 too; that case fails on 3.10.9
  before this change.
- 24 mutants, each one edit of the server, ran on Windows on Python
  3.14.6 and 3.10.9 against the new file, `test_offline_read_cap.py` and
  `test_offline_url_checks.py` (415 cases, all passing unmutated). Each
  fails at least one case on both:
  - the TLS socket of a failed handshake left open: the close case and the
    4 stand-in cases; closed only on an SSL error: the close case, as a
    cut handshake raises an `OSError` on Windows, and the 3 stand-in cases
    that raise something else; closed only on an `OSError`: the stand-in
    case that raises another error. On Linux (Python 3.12.3) these three
    ran too, and fail 5 cases, 3 and 1: there a cut handshake raises an SSL
    error, so only the stand-in cases catch the second;
  - the TCP socket of an HTTPS connection not given to the watch: the
    proxy case;
  - a cut that does not leave alone a read storing its result, or a read
    that never says it is storing one: the store case;
  - a 308 handled only where urllib has a handler for it: the 6 cases with
    Python 3.10's redirect handling on 3.14.6, and 17 cases on 3.10.9; a
    308 not passed on as a 307: 5 and 14;
  - the redirect checks skipped for a 308: the cases for a sixth 308 and
    for a 308 to `ftp://`, 4 in all (a 308 to an internal host is still
    refused, when its connection is made);
  - the redirect limit at 6: 9 cases, 5 of them the address checks';
  - no socket given to the watch on plain http, or on https: 7 and 3
    cases; the watch given the connection class outside the checks, on
    http or on https: 124 cases, 118 of them the address checks', and 21,
    all theirs; the deadline path's connection made to the name, past the
    address checks: 6 cases, the 4 with a redirect to an internal name on
    the deadline path and 2 of the address checks';
  - no deadline on the page, or none on the stylesheets: 12 cases and the
    stylesheet case; the deadline at 9 s or 7 s: the 8 s case;
  - no socket shut down at the deadline: 9 cases; a socket opened after
    the deadline kept open: the slow lookup case; the TLS socket not given
    to the watch: the 2 TLS cases; the handshake run before it is given:
    the handshake case; a read that ends after its deadline caching what
    it read: that case.
- `python -m pytest` in packages/designesy-mcp: 1314 passed on Python
  3.14.6, 3.13.2, 3.12.4 and 3.10.9 on Windows and on Python 3.12.3 on
  Linux (1272 before this change, 1271 on 3.10.9).
  `test_offline_engine_parity.py` passes 369 of 369.

**designesy-mcp, next release: every body the offline engine reads stops at
16 MiB** (PyPI and the MCP registry; not yet released, and designesy-mcp
stays 1.13.10). The Python server read each body it fetched for itself
whole, with `resp.read()`, before it looked at its size, and held to 16 MiB
only what a compressed body decoded to. A body sent with no content coding
(a page, a stylesheet, a token file or a Lottie file), and any redirect's
body, was read for as long as the server sent it, into memory. Every such
read now stops at 16 MiB, as sent and decoded, and on these reads a
redirect's body is not read. The error body of a failed `designesy_score`
call to designesy.org's engine, which was read whole too, now stops at
16 MiB as well. Every read of a caller's URL still goes through the
address checks (below) on each hop.

### Security (designesy-mcp, next release: read cap)

- **A body with no content coding stops at 16 MiB.** At most 16,777,217
  bytes of it are read. A body of 16,777,217 bytes or more fails with "the
  response body is over 16 MiB, the most this server reads from one body"
  and its connection is closed, so nothing more is read. A body of
  16,777,216 bytes is read. This holds with a `Content-Length`, chunked, and
  with neither.
- **A compressed body's bytes as sent stop at 16 MiB too.** Only what it
  decoded to was counted, after the whole body had been read. A gzip or
  deflate body is now read as it arrives. Past 16 MiB as sent it fails ("the
  response body as sent is over 16 MiB"), within one 64 KiB read of the
  limit. Past 16 MiB decoded it fails with "the response body decodes to
  over 16 MiB", where the message gave "16777216 bytes". A gzip body made of
  empty deflate blocks decodes to nothing: it was read until the server
  stopped sending, and then failed as truncated.
- **When a compressed stream ends, nothing more is read.** The response was
  read to its end first. A gzip page sent with no `Content-Length` on a
  connection the server then held open failed with `TimeoutError` after
  about 15 s, the read's idle timeout; it is now read at once (on Python
  3.14.6 and 3.10.9, against a local server).
- **On the offline engine's reads a redirect's body is not read.** urllib
  reads a redirect's body whole before it follows the redirect, for as
  long as the server sends it. The server now closes it unread once the
  `Location` is known. Each redirect is still checked before it is
  followed, and a read still follows at most 5 of them (address checks,
  below). Which statuses are followed is urllib's choice, as before: 301,
  302, 303 and 307, and 308 from Python 3.11.
- **A coding the server does not decode fails before its body is read**
  (br, zstd and the other registered codings, or more than one coding). The
  body was read whole first.
- **A page's stylesheets share the 16 MiB budget, compressed or not.** A
  sheet with no content coding is charged its bytes as sent; it was charged
  nothing. A sheet past what is left is left out, and a sheet that fails is
  charged nothing.
- **The browser probe stops reading its answer once it passes 16 MiB.** With
  `DESIGNESY_CDP_URL` set, the check that the DevTools endpoint answers read
  its `/json/version` reply whole, redirects included. An answer past 16 MiB
  now counts as no browser, and v02 and v21 read MANUAL. The endpoint is
  still opened outside the address checks, as before.
- **A failed score call's error body stops at 16 MiB.** When designesy.org's
  score engine answers `designesy_score` with an error status, the server
  reads the error body to quote the engine's error text. It read the body
  whole, for as long as the engine sent it. It now reads at most 16,777,217
  bytes of it, as sent, and closes it once read. Past 16 MiB the error gives
  the status and its reason phrase and names the limit, for example "HTTP
  502: Bad Gateway; the response body is over 16 MiB, the most this server
  reads from one body". An error body of up to 16 MiB still gives the
  engine's error text. This holds in every format, with a `Content-Length`,
  chunked, and with neither.
- An error status on a body the offline engine reads still fails at once
  with its status: urllib raises it before the body, and nothing reads that
  body.

### Results that can move (designesy-mcp, next release: read cap)

- A page over 16 MiB, in `designesy_score`'s offline fallback (the network
  failed before the request reached the engine), is a tool error, "Tool
  execution failed: the response body is over 16 MiB, the most this server
  reads from one body", where it was scored. A test page of 16,777,217
  bytes scored 56.2 (F) before this change, on Python 3.14.6 and 3.10.9.
- `designesy_tokens_score` and `designesy_motion_score` fail the same way on
  a file over 16 MiB at the `url` given, where they read and scored it. The
  hosted MCP route holds a token file to 4 MiB and a Lottie file to 16 MiB
  (Read limits, below); this server holds both to 16 MiB.
- A gzip page on a connection held open after its stream ends is read,
  where it failed after 15 s.
- A gzip or deflate body whose stream is whole is read when the connection
  closes before its `Content-Length` is reached, where it raised
  `IncompleteRead`. Before this change, a test page whose `Content-Length`
  gave 100 bytes more than its gzip stream raised it on Python 3.14.6 and
  3.10.9.
- A redirect is followed however its body ends. A redirect whose body ended
  before its `Content-Length` raised `IncompleteRead`, and one whose body
  never ends was read for as long as the server sent it.
- A compressed body that decoded past 16 MiB already failed; its message
  now names 16 MiB. A compressed body of more than 16 MiB as sent fails
  even when it decodes to less. Only a body larger compressed than plain can
  do that.
- A stylesheet with no content coding that would take a page's stylesheets
  past 16 MiB between them is left out, where it was read. A compressed
  sheet after sheets with no content coding gets only what they left.
- The `url` parameter descriptions of `designesy_tokens_score` and
  `designesy_motion_score` now say that the tool reads a file of up to
  16 MiB, and that a longer file fails with an error that names the limit.
- A `designesy_score` call whose engine error body is over 16 MiB ends in an
  error that names the limit, where it quoted the body once all of it had
  been read. Against a local server on Python 3.14.6 and 3.10.9, a 502
  whose body was 16,777,217 bytes of text, with 1 MiB more held back for
  3 s, returned before this change only once the held megabyte had come,
  with all 17,825,793 bytes of the body quoted in its error. It now
  returns in well under a second with an error that names the limit and
  quotes none of the body, and closes the socket before the held megabyte
  is sent. Such times move from run to run.
- A body of at most 16 MiB, and stylesheets of at most 16 MiB between them,
  counted both as sent and decoded, read as before. A body with no content
  coding, or a compressed body whose stream is cut short, that ends before
  its `Content-Length` still raises `IncompleteRead`.

### Corrected (engine 1.5.4)

- The engine 1.5.4 entry below says "The npm engine and the Python offline
  engine fail a body past 16 MiB decoded". In the Python offline engine
  that held only for what a compressed body decoded to, once the whole body
  had been read. It now holds for every body the offline engine reads.
- The same entry says that when a coded stream ends before its response
  does, "the decoded body is read and the connection is closed". The Python
  offline engine read the response to its end first, and a connection held
  open ended in a timeout. It now stops at the stream's end.

### Not changed (designesy-mcp, next release: read cap)

- designesy-mcp stays 1.13.10 and the offline engine still mirrors engine
  1.5.4; nothing is published. No check, rule, weight or score arithmetic
  moves.
- The address checks. Every hop of a read of a caller's URL, or of one of
  designesy.org's documents, goes through them as before, and they refuse
  the same hosts and addresses; a redirect they let through now has its
  body closed unread. The browser probe's endpoint and the calls to
  designesy.org's engines stay outside them, as before.
- A read still has no overall deadline. A server that sends a byte before
  each 15 s idle timeout keeps a read open, but the read now stops once it
  passes 16 MiB.
- Calls to designesy.org's own engines still read the whole reply when its
  status is not an error. They are not reads of a page the offline engine
  scores. A failed call to the other engines does not read its error body.
- A failed score call's error body of up to 16 MiB is still read whole, and
  is not decoded: the call asks for identity, and its reply is not decoded
  either. When the body is a JSON object with an `error` field that is not
  empty, as the engine's error replies are, only that field is quoted in
  the error text; any other body of up to 16 MiB is quoted whole. Its read
  has no overall deadline: each wait in it is bounded by the call's 20 s
  timeout.
- br is still not decoded.
- The hosted engine and the npm engine do not change.

### Gates (designesy-mcp, next release: read cap)

- `packages/designesy-mcp/test/test_offline_read_cap.py` (new): 50 cases on
  Python 3.14.6, 3.13.2 and 3.12.4 (49 on 3.10.9, which follows no 308) run
  `_fetch`, a page's stylesheets, `designesy_score`'s offline fallback,
  `designesy_tokens_score`, `designesy_motion_score`, the browser probe and
  `designesy_score`'s call to the engine in each format against a server on
  127.0.0.1, with bodies built at run time to an exact length. `_fetch`
  reads the server through a name that the cases resolve to a public
  address, so each hop goes through the address checks and passes them;
  the browser probe and the engine read it on 127.0.0.1. A route can hold
  back the end of its body until the socket closes or a set time passes
  (3 s; 1.5 s for the browser probe, which waits 2 s for a quiet socket;
  20 s for the connection held open), and a case that holds one checks that
  the socket closed before any of it was sent. Run against the code before
  this change, the 30 rule cases fail on Python 3.14.6, 3.13.2 and 3.12.4
  (29 on 3.10.9) and the 20 controls pass.
- Controls: a body of exactly 16 MiB with a `Content-Length`, chunked and
  with neither; gzip, deflate and raw deflate bodies that decode to exactly
  16 MiB; a gzip body of exactly 16 MiB as sent; a token file and a Lottie
  file of exactly 16 MiB, each scored; a compressed body cut short, which
  fails as truncated with no `Content-Length` and as `IncompleteRead` with
  one; a body that ends before its `Content-Length` (`IncompleteRead`); a
  404, which fails at once with its status; four stylesheets of 4 MiB, all
  read; a small DevTools answer; a score error body of exactly 16 MiB with
  a `Content-Length`, chunked and with neither, whose error text is given;
  the score call asking for identity; and a score error with no response,
  which gives its status, both as urllib builds one now and as CPython
  3.10.0 to 3.10.9 and 3.11.0 to 3.11.1 built one, whose `close()` raises
  `KeyError`.
- Each bound fails a case when it moves by one byte either way: with the
  bound on a body with no content coding, on a compressed body's bytes as
  sent or on its decoded bytes changed to `>=`, a control fails; with any of
  them one byte higher, a rule case fails. With a sheet with no content
  coding charged nothing, both budget cases fail; with a failed sheet ending
  the page's sheets, the case of a later sheet that still fits fails. With
  the redirect handler that checks each hop built on urllib's own handler,
  or with a redirect's body read before it is closed, the six redirect cases
  fail; with the `IncompleteRead` check removed, two controls fail; with the
  read going on after the stream ends, the three stream-end cases fail; with
  the coding checked after the body is read, or the probe reading its answer
  whole, the case for it fails. With the probe's call in `_cdp_available`
  opened through the address checks' `_urlopen`, its two cases here fail,
  and so does one in `test_server.py`, which stands in for `_probe_urlopen`
  by name; with `_probe_urlopen` itself opening through `_urlopen`, its two
  cases here fail. With a failed score call's error body read whole, or
  giving only the reason phrase past 16 MiB, the six cases past the limit
  fail (three framings in the default format, and canonical, review and
  google); with urllib's own error text in canonical and google, their two
  cases fail, and in review too, all three; with the error response left
  open once read, the case that closes it fails; with an error that has no
  response closed too, the no-response control fails; with the score call
  asking for gzip, the identity control fails. Each of these was run on
  Python 3.14.6 on Windows, against the new cases, the parity file's
  fetch-layer cases, three classes in `test_server.py` and the address
  checks' cases. No case fails when the error body's `Content-Encoding` is
  undone: the call asks for identity.
- The address checks stay in force. With the opener's redirect handler
  left unchecked, 12 of the address checks' cases fail, and with the
  opener that does no checks at all, 160 of them (Python 3.14.6, Windows).
  `test/conftest.py` and `test/test_offline_url_checks.py` are unchanged,
  and every case in the package still runs under the network guard.
- Two cases in `test_server.py` run the real `_urlopen`, its opener and the
  HTTPS connection against a server on 127.0.0.1, read through a name that
  resolves to a public address, with each context's TLS handshake replaced
  by a stand-in that records it. The first handshake runs on the verified
  context and its certificate failure is raised, and with
  `DESIGNESY_INSECURE_TLS=1` the retry runs on the unverified context and
  the answer is read. Both pass before this change. Both fail when
  `_urlopen` drops the context it is given, or always reads unverified, as
  two of the address checks' cases do.
- The fetch-layer stand-ins in `test_offline_engine_parity.py` answer
  `read1()` as well as `read()`, and the browser probe's cases in
  `test_server.py` stand in for `_probe_urlopen`, the opener the probe now
  uses. The case with `DESIGNESY_CDP_URL` unset stands in for urllib's own
  opener as well, and requires that neither is called: with a default
  endpoint opened through urllib when the variable is unset, it fails.
- `python -m pytest` in packages/designesy-mcp: 1272 passed on Python
  3.14.6, 3.13.2 and 3.12.4, and 1271 on 3.10.9, on Windows, and 1272 on
  Python 3.12.3 on Linux (1220 before this change on each).
  `test_offline_engine_parity.py` passes 369 of 369.

**Own-contract formula 1.0.3: f02's line counts every color outside your
palette** (the site; the engine stays 1.5.4, and nothing is published to
npm or PyPI). f02's one-line result says how many shipped colors are in
the palette. It took that count from the outside colors it lists, and the
list stops at 20. With more than 20 shipped colors outside the palette,
the line said more colors were in the palette than were. The status was
already right, because it reads the full count. Only the sentence moves.

### Fixed (formula 1.0.3)

- **f02's count comes from every outside color.** The line took the
  shipped colors minus the 20 it lists. A page with 1 color in the palette
  and 33 outside read "14 of 34 shipped colors are in your palette"; it now
  reads "1 of 34 shipped colors is in your palette". The line still names
  20 colors and ends "and 13 more".

### Not changed (formula 1.0.3)

- No threshold, weight, ceiling, status or verdict moves, so no score,
  grade or verdict digest moves. A line with 20 or fewer outside colors
  reads as before, and requests without a contract are untouched.
- The `/score/contract` page builds f02's row and first finding from the
  counts, so it already showed the right number. The fix reaches f02's
  `detail` in the `POST /api/score` response: API callers read it, and
  the page's Download JSON saves it.
- The npm engine and the PyPI server do not run the own-contract checks.
- The recorded page fixture `landed.json` still holds the old line. The
  page gate replays it and compares a row with the engine's own line only
  when the list is not cut, so the old line does not fail it. Recording it
  again is left to a later change.

### Gates (formula 1.0.3)

- `check-own-contract.mjs` gains a check: 1 color in the palette and 33
  outside must read "1 of 34 ... and 13 more". It fails on main's engine,
  which writes "14 of 34", and passes with this change.

**designesy-mcp, next release: the offline engine checks the host and the
address of every hop** (PyPI and the MCP registry; not yet released, and
designesy-mcp stays 1.13.10). The Python server reads a caller's URL from
the user's machine in three places: the page and its stylesheets in
`designesy_score`'s offline fallback, the `url` of `designesy_tokens_score`
and the `url` of `designesy_motion_score`. Its URL check looked at the host
of the first URL as written, against six names and the IP addresses
Python's `ipaddress` called private, loopback, link-local or reserved. It
looked no name up, and it did not run on the redirects urllib followed.
Each hop is now checked the way the hosted fetch checks it
(`apps/site/app/lib/url-guard.ts`): the host as the connection uses it,
then every address the name resolves to, and the socket connects only to
an address that passed.

### Security (designesy-mcp, next release: address checks)

- **The host is read as the connection reads it.** Percent-escapes in the
  host are decoded first, as urllib decodes them, and a name with
  characters outside ASCII is mapped to ASCII the way the lookup maps it.
- **Some hosts are refused before any lookup:** the six names refused
  before, now with or without a trailing dot; any IPv6 address, as the
  hosted fetch refuses every one; a name of one label; a numeric host
  written in any form other than four decimal parts; and an IPv4 address
  in a range that is not public.
- **The URL around the host must read one way.** A URL with credentials
  before the host, a port that is not a number, or a host holding a
  character no host name holds (the URL Standard's forbidden domain code
  points) is refused before any lookup: a URL parser that follows
  RFC 3986, such as a proxy's, can read each one another way. Two host
  forms still read another way there: a name between percent-escaped
  brackets (`%5Bx.example.com%5D`), and a name with a percent-escaped
  colon and a port after it (`x.example.com%3A80`). Each is checked as
  the name http.client connects to on a direct request, and in an http
  URL a proxy is sent it as written, as before.
- **Every address a name resolves to must be public.** The name is looked
  up once. When any one of its addresses is in a range that is not public,
  the host is refused and no connection is made. The blocked ranges
  include every range ipaddr.js 2.5.0 names, which the hosted fetch
  refuses: unspecified, private, loopback, link-local (the cloud metadata
  address among them), carrier-grade NAT, multicast, broadcast, the
  reserved and documentation ranges, AS112 and AMT, and for IPv6 the
  IPv4-mapped and translated forms, NAT64, 6to4, Teredo, unique local,
  site-local and the reserved blocks. They also include the
  IPv4-compatible form `::/96`, which ipaddr.js does not name. The list
  is written out in the server, so every Python refuses the same
  addresses: what Python's `ipaddress` calls private differs between
  Python releases.
- **The socket connects to an address that was checked.** It takes the
  address from that one lookup, so a second lookup cannot answer
  differently.
- **Every redirect is checked before it is followed**, in the same two
  steps, and a read follows at most 5 redirects, the hosted fetch's limit.
  A redirect to a scheme other than http or https is refused; urllib
  followed one to `ftp://`.
- **Through a proxy**, the URL's host is checked and looked up on this
  machine before the proxy is asked. It is refused when any address is not
  public or when the name does not resolve here. This covers a proxy set in
  the environment and, on Windows and macOS, one in the system settings,
  which urllib reads too.
- The second read that `DESIGNESY_INSECURE_TLS=1` allows after a failed
  certificate goes through the same checks.

### Results that can move (designesy-mcp, next release: address checks)

- A page, token file or Lottie file whose host is refused is a tool error
  that starts "Tool execution failed: Blocked: " and gives the reason,
  where it was read. A refused stylesheet is left out, as a stylesheet that
  fails to load always was, and the page is scored without it. These were
  read until now, or failed with another message:
  - a host that resolves to an address that is not public: "host
    '`<name>`' resolves to private/reserved IP '`<address>`'";
  - a numeric host written as one number, in hex or octal, in fewer or
    more than four parts, with a part above 255 or with leading zeros,
    even one that names a public address: "numeric host '`<host>`' not
    written as four decimal parts". The hosted fetch's URL parser rewrites
    such a host as four decimal parts and then checks that address, or
    refuses the URL when the host names no address;
  - an IPv6 address as the host, a public one too, or a host that still
    holds a colon once the port is split off: "IPv6 address host
    '`<host>`'";
  - a name of one label, such as a machine on the local network:
    "single-label host '`<host>`'";
  - a host in a range the old check let through, such as carrier-grade NAT
    or multicast, an IPv4 address in any blocked range written with a
    trailing dot, and one of the six names with a trailing dot or written
    with percent-escapes: "private/reserved IP" or "internal host", the
    wording the check used before;
  - a host written with percent-escapes or with characters outside ASCII,
    which is now read as it decodes and refused for the reason its decoded
    form gets;
  - a name with characters outside ASCII that the idna codec cannot map,
    or a host holding a character no host name holds: "host '`<host>`' is
    not a valid name". Before, a direct read passed some such hosts to
    the lookup, such as `a^b.example.com`, and sometimes refused the URL
    or failed on it before any lookup: for example, http.client refused
    `http://a%20b.example.com/` for the space in its host;
  - a URL with credentials before the host: "credentials in URL". urllib
    kept them as part of the host. Before, a direct read sometimes
    looked the whole text up as one name, as it did for an http URL with
    `user@` before `x.example.com`, and sometimes refused the URL or
    failed on it before any lookup: for example, http.client refused an
    http URL with `user:pw@` before `x.example.com` ("nonnumeric port");
  - a port that is not a number: "port '`<port>`' is not a number".
    Before, a direct read sometimes refused such a URL before any
    lookup: for example, http.client refused `http://x.example.com:x/`
    with "nonnumeric port".
- A sixth redirect: "more than 5 redirects". urllib followed redirects to
  up to 10 different URLs.
- A redirect to `ftp://`: "non-http(s) scheme 'ftp'".
- Through a proxy, a host that resolves on this machine to an address that
  is not public, and a name this machine cannot resolve ("Failed to fetch
  URL: "), are refused before the proxy is asked. A URL with credentials,
  a port that is not a number or a host holding a character no host name
  holds is refused before the proxy is asked too. Before, the proxy was
  asked for some of these, such as `http://a^b.example.com/` and an
  https URL with `user@` before `x.example.com`, and the code before
  refused others or failed on them before it sent anything. For example,
  the old check refused `http://user@localhost/`, as it read the host
  after the `@`, and http.client refused `https://x.example.com:x/` with
  "nonnumeric port" and `http://a b.example.com/`, whose host holds a
  space, with "URL can't contain control characters".
- On a network where only the proxy resolves names, every read of a URL
  whose host is a name now fails before the proxy is asked, the reads of
  designesy.org's own documents among them. There the catalog, contract,
  design review, skill, agent.json and llms tools fail with "Failed to
  fetch URL: ", and so do the tokens, accessibility and motion scorers,
  which read their contract first; a `designesy://` resource fails with
  "Failed to read resource: ". Before this change the proxy was asked for
  each of those reads. A URL whose host is a public IPv4 address in four
  decimal parts is still sent to the proxy, and the calls to
  designesy.org's engines still go through it.
- On a network whose resolver makes up IPv6 addresses for IPv4-only sites
  (NAT64 with DNS64, `64:ff9b::/96`), every read of such a site now fails
  with "resolves to private/reserved IP": one of the addresses its name
  resolves to is in a blocked range. The hosted fetch refuses the same
  answer. `www.designesy.org` has no IPv6 address of its own as this is
  written, so on such a network the tools and resources named above fail
  the same way.

### Not changed (designesy-mcp, next release: address checks)

- A URL whose host is a public name of two labels or more that resolves
  only to public addresses, or a public IPv4 address written as four
  decimal parts, with no credentials and a port that is a number when it
  has one, is read as before: the same request, the certificate checked
  against the same name, the same proxy, and up to 5 redirects. A name
  that does not resolve fails as before, with "Failed to fetch URL: ".
- The calls to designesy.org's engines. Their URL is built from the site's
  own address. The reads of designesy.org's documents go through the new
  checks, and pass them wherever this machine resolves `www.designesy.org`
  to public addresses alone; the two networks above are the exception.
- The browser probe. With `DESIGNESY_CDP_URL` set, the server checks that
  its endpoint answers, as before, and the browser it drives loads the page
  and follows its redirects itself, outside these checks.
- The hosted MCP route and the hosted fetch. designesy-mcp stays 1.13.10.

Caveats: through a proxy, the proxy looks the name up again and makes the
connection, so its address is checked only as this machine resolves the
name, and it is not pinned. A name with a numeric label is read as a name
when its last label is not numeric (`007.example.com`), and its addresses
are checked as any name's are. The tests stand a table in for the system
resolver, which reads a numeric host as glibc's `inet_aton` does; they do
not show how each system's resolver reads one, and the check refuses every
such form so that it does not depend on that. The hosted fetch reads a
URL with credentials from the host after the `@` and drops them; urllib
cannot, so the offline engine refuses such a URL.

### Gates (designesy-mcp, next release: address checks)

- `test/test_offline_url_checks.py` (new), 323 cases, against a test
  network: a name table stands in for the resolver and honours the
  address family, socket type, protocol and flags a lookup asks with, and
  every connection that does not go to the test server on 127.0.0.1 is
  refused before it is made and recorded. The cases cover hosts refused
  as written, names that resolve to addresses across the blocked ranges,
  each blocked range at its first address and at its last, the redirect
  limit and a redirect to another scheme for every redirect status urllib
  follows, direct HTTPS and the TLS context the opener is given, the read
  timeout on its way to the socket, the arguments the lookup asks with,
  the source address the socket binds, the checked socket's cleanup, a
  proxy plain and tunnelled, the retry that `DESIGNESY_INSECURE_TLS=1`
  allows, the page, stylesheet, token file and Lottie file reads, and the
  reads of designesy.org's own documents on the two networks above.
  Against the code before the change, 285 of the 324 (these and the guard
  test below) fail on Python 3.14.6, 3.13.2 and 3.12.4, and 282 on
  3.10.9. The 39 that pass there are 32 controls (among them two refusals
  the code before gave in the same words, and the arguments the lookup
  asks with, which the code before asked with too), the non-http scheme
  case, the lookup-once case (the code before made one lookup too), the
  read-timeout case (the code before read with that timeout too), the
  case that the certificate is checked with the server's TLS context, and
  three proxy cases with credentials, which the code before refused as
  well. On 3.10.9 three 308 cases pass too, since urllib there does not
  follow a 308. All 324 pass after it.
- `test/conftest.py` (new): every test in the package runs with name
  lookups, reverse lookups and connections past loopback refused, and a
  test that tries one fails, so a change that opens a URL by a path the
  tests do not stand in for fails the suite and sends nothing.
- `test_server.py`: the test that pinned the old check letting a
  carrier-grade NAT address and `http://[fec0::1]/` through now requires
  both to be refused. The tests that stood in for `urllib.request.urlopen`
  on the `_fetch` path stand in for `_urlopen`, the opener `_fetch` now
  uses, and so do seven in `test_offline_engine_parity.py`.
- 104 named single-edit mutants of the change (each check dropped or
  loosened, a range removed or made narrower, a connection made by name,
  the TLS context, the timeout, the socket type or the source address
  dropped, the lookup's address family, protocol or flags narrowed, a
  socket or response left open, the redirect limit off by one, one
  redirect status let past the limit or the check, the retry opened
  without the checks): each fails at least one test on Python 3.14.6,
  3.13.2, 3.12.4 and 3.10.9. Other single edits of the checks pass
  every test: some change no result, and reviews of this change kept
  finding others that do.
- The package suite: 1220 passed on Python 3.14.6, 3.13.2, 3.12.4 and
  3.10.9; the code before passes 897. Run once more with every name
  lookup, every reverse lookup and every connection past 127.0.0.1
  refused and counted, it made none.

**Find's search gate tests itself and reads two more things** (the site;
no version moves). The entry below gave Find's scripts and engine an id
read from the files. Its reviews found that the gate computes that id with
the same helper the post-build step uses, so a helper that skipped some
bytes would pass both, and named two faults no check caught and a palette
fallback that could load an earlier build's script. No scoring rule,
weight or score moves.

### Fixed (search gate)

- **A self-test runs first.** Before it reads the build,
  `check-search-coverage.js` runs one and prints
  `search-coverage: self-test OK (119 cases)`, so a build log shows it
  ran. It fails the gate when a case fails, or when it checked another
  number of cases than `SELF_TEST_CASES`, so an emptied or shortened
  self-test fails too; `--self-test` runs it alone. It builds small
  Pagefind-shaped indexes in a temporary directory, with the engines,
  fragment, index chunk and meta file gzip-encoded as Pagefind writes
  them, and a UI script with its style sheet. The helper's 48 cases
  (`lib/pagefind-index-id.js`, which `node` can also run on its own) check
  that a changed byte in any served file changes the id, in the middle, at
  the end or added; that an added file and a new `SCHEME` change it; that
  `pagefind-version.json` does not; that stamping round-trips; and that
  the worker-only and three-address patch sets give two ids. Two known
  answers pin the scheme itself: six small files and the fixture index,
  each computed by the helper and again by a separate implementation. The
  six names make a walk that does not sort the whole path list give
  another id on NTFS, which lists a directory in its own order, and on
  Linux, where Node returns each directory already sorted: `sub-d` comes
  before `sub/c` as a whole path and after it in a walk that sorts each
  directory on its own. A change to the scheme raises `SCHEME` and
  replaces both. `ID_FORMAT` must refuse near misses: 19 or 21 hex digits,
  upper-case or non-hex digits, a build id, a space before or a newline
  after.
- **The gate's own 71 cases.** A correct index must pass with every
  address counted and both loaders parsing, and each of these must fail: a
  changed fragment or engine under the old id (the hash); a build id or
  the placeholder as the id (the format pin), and an index without
  `pagefind-version.json`; in each of `pagefind.js`, `pagefind-worker.js`
  and `pagefind-ui.js`, an engine address left with the placeholder or
  followed after its closing quote by `.replace`, `?.replace`, `[0]`, or
  white space and `.replace`, and strings ending in `.pagefind` that are
  not the template, before a backtick, a double quote, a single quote and
  a query; a worker address left with the placeholder or followed by the
  same four; a language written as a literal inside the template, a
  `pagefind.js` or `pagefind-worker.js` whose engine address is not
  written as the template, a second worker address without the id, a
  missing `pagefind.js` or `pagefind-worker.js`, and a `pagefind.js` that
  does not name the worker (the address reading); a `pagefind.js` or
  `pagefind-worker.js` that does not parse, and a `pagefind-worker.js`
  that uses `import.meta`, which only a module may; a fixed name in
  `fragment/`, `index/` or `filter/`, a subdirectory in `index/`, an
  unknown top-level file and two top-level names that only begin as the
  meta file and an engine do; and an `index-files-known` fix that is the
  same for a top-level name and a name inside `fragment/`. `check()`'s
  findings for the index directories are now a function,
  `indexDirFindings`, and the self-test runs `check()` itself on small
  `.next` directories holding the index and a deployment adapter's copy. A
  correct pair raises nothing; a copy without `pagefind.js` raises
  `index-deployed`; a changed engine in the copy raises
  `engine-address-build-id` for the copy, and unknown names in the written
  index raise `index-files-known`. Four pairs with one fault each must
  raise that one finding for that directory alone: a worker address left
  with the placeholder, a `pagefind.js` that does not parse and one
  unknown name, each in the copy, and a changed engine in the written
  index. Last, the self-test writes ten small sites, each with the gate,
  the helper, an `app/` and a small whole build, and one fault in each,
  and runs the gate in each as the build and CI run it, with no flag, so
  it reads that site's own `.next` and `app/`. Each gate must exit 1 with
  its one finding: an engine address without the index id, no index, a
  client chunk that hands `pagefind.js` to a webpack module call, client
  chunks that never build its address, a fragment cut short, a trace
  manifest, a page that is no route, a route indexed twice, a `page_count`
  above the ratio, and a page Find cannot reach. A gate still running
  after 60 s is stopped and started again, since a node process here now
  and then did not exit after printing everything; one stopped three times
  fails its case, so a gate that hangs fails the build instead of hanging
  it.
- **The gate sets its exit code and returns.** `main()` sets
  `process.exitCode` and lets node exit once nothing is left to run,
  instead of calling `process.exit()`. Under load on Linux, node 24 now
  and then stayed alive after a gate that called `process.exit()` after
  the self-test had printed everything, its threads all waiting, while the
  gate on main did not, and the build runs the gate with no time limit. In
  runs made on Linux, gates started as the self-test starts them, on a
  copy of this change's build, stayed alive in 5 of 6,000 runs that called
  `process.exit()` and in 0 of 6,000 that did not.
- **An address changed after its closing quote fails.** A `.`, a `[` or an
  optional chain (`?.` not followed by a digit) after the string an engine
  or worker address is written in means the script changes the address
  before it asks for it. Only what comes first past any white space is
  read, so a concatenation, or a comment before a call, is not seen.
  Pagefind 1.5.2 and 1.6.0 end each address with `;`.
- **Names inside `fragment/`, `index/` and `filter/` must carry a hash.**
  A file there with a fixed name, or a subdirectory, fails
  `index-files-known`, as an unknown name at the top level already did.
  For a name inside those directories the finding's fix points to
  `INDEX_DIR_PATTERNS`, since `INDEX_FILES` is read only at the top level.
- **The palette's fallback address is used once.** When
  `pagefind-version.json` does not answer, the palette asked for
  `pagefind.js?v=noversion`, and a copy kept under that address could come
  from any earlier build. It now asks for
  `pagefind.js?v=noversion-<time>`, an address no other page load uses, so
  the browser fetches this build's `pagefind.js`, whose worker and engine
  addresses carry this build's id.

### Gates (search gate)

- Each of 95 single-edit changes to a copy of `scripts/` makes the
  self-test exit 1, on Windows and on Linux, nineteen to the helper and
  seventy-six to the gate. They include the nine that the second review of
  the entry below found passing every check while making the id or its
  addresses wrong (five to the helper, four to the gate), and every other
  edit to the helper or the gate it found passing but one, which replaces
  the placeholder with itself and so changes no byte. On Linux one of
  those, hashing the files unsorted, passed until the sixth known file was
  added. Fifteen more are edits the first review of this change found
  passing the self-test: two to the worker address checks, four to other
  address checks, three in `check()`, three to the parse check, one each
  to the `index/` and `filter/` patterns, and an empty result in place of
  the self-test. Eight more are edits the second review of this change
  found passing once those cases were in, each letting a build with the
  matching fault through the gate: dropping the directory findings in
  `check()` or replacing them with none, turning off
  `worker-address-build-id` or `loaders-parse`, parsing the loaders or
  reading the names of the written index only, reading only the deployed
  copy, and reading only a `.` after the worker address. Nine more are
  edits the third review of this change found passing after that: the
  template check run for `pagefind-worker.js` only, a `.pagefind` string
  before a query left unread, any expression let into the engine template,
  the top-level meta and engine name patterns loosened, only the two
  loaders read for addresses, only the first worker address read,
  `index-files-known` raised only for two or more names, and the check for
  an index with no id turned off. With each of the first eight, a build
  with the matching fault passed the gate; with the ninth, a build without
  `pagefind-version.json` still fails, on the format pin. Thirteen more
  are edits the fourth review of this change found passing after that:
  `main()` exiting 0 whatever it found, or only on two or more findings;
  `check()` dropping every finding at its last return; the engine id check
  and the change after the closing quote each skipping `pagefind.js`; the
  stray `.pagefind` strings read in `pagefind.js` only, or in every script
  but `pagefind-worker.js`; a `.pagefind` string before a double or single
  quote left unread; `pagefind-worker.js` parsed as a module; `index/` and
  `fragment/` names let through without a hex hash; and the helper leaving
  out gzip-encoded files or style sheets. With each, a build with the
  matching fault passed the gate. Three more are edits earlier reviews
  found passing and judged harmless: one lets a `[` after an address
  through, and two, in different ways, miss a `.` that follows white space
  there. With each, a build with the matching fault passed the gate too.
  Three more were written for the new cases: the change after the closing
  quote and the stray strings read in the two loaders only, and a missing
  `pagefind.js` not reported. Thirteen more are edits the fifth review of
  this change found passing after that, or written for its cases: `main()`
  exiting 0 when run without `--next`; the findings dropped where
  `index-present` returns early; `index-present`, `index-readable`,
  `no-trace-manifests`, `page-count-ratio` and `routes-findable` turned
  off; `native-pagefind-import` turned off for a loader or for client
  chunks that never build the address, or loosened to let a loader with no
  native import through; `fragments-are-routes` turned off for a page that
  is no route or for a route indexed twice; and a gate that never exits
  after its self-test. With each of the first twelve but the one to
  `index-present`, a build with the matching fault passed the gate run as
  the build runs it; with that one the gate stops with an error on a build
  with no index, and with the last the self-test itself did not finish.
  The other ten cover what this entry adds and five checks that were
  already there. Two edits to `postbuild-pagefind.js` that the second
  review of the entry below found passing are not covered: the self-test
  does not run that script.
- A returning Chrome profile whose request for `pagefind-version.json`
  fails (the harness of the entry below, answering 503 for that file on
  both visits). It searched on the build of the engine-address entry
  further down (Pagefind 1.5.2) and then on main: it took
  `pagefind.js?v=noversion` and the 1.5.2 engine from its cache, logged
  `Pagefind: WASM Error (No pointer)`, and showed full-text rows for 0 of
  40 searches, 29 ending on "Nothing matches". It searched on that build
  and then on this change: it asked for `pagefind.js?v=noversion-<time>`
  and the 1.6.0 engine over the network and matched a fresh profile on 40
  of 40 searches.

**Find's scripts and engine get an id that changes with the index** (the
site; no version moves). The entry below gave Find's engine file the
`?v=<id>` its worker address already had, with the id read from
`.next/BUILD_ID`. When a deployment id is set, Next writes the same build id
on every build (`getBuildId` in `next/dist/build/index.js` returns
`build-TfctsWXpff2fKS`), and Vercel sets one through `NEXT_DEPLOYMENT_ID`
for skew protection. Measured on production on 2026-11-11,
`pagefind-version.json` held `build-TfctsWXpff2fKS` after the build with
Pagefind 1.5.2 and again after the build with 1.6.0, and both builds asked
for `wasm.${language}.pagefind?v=build-TfctsWXpff2fKS`. So the addresses did
not change: a browser that had searched before the 1.6.0 build kept the
1.5.2 `pagefind.js` and engine under the same addresses and ran them on the
1.6.0 index, which they cannot read. Find then shows the curated rows and no
full-text rows, and most searches end on "Nothing matches". No check,
scoring rule, weight or score moves.

### Fixed (Find index id)

- **The id is read from the files as served.** The post-build step clears
  Pagefind's output directory before Pagefind runs, patches the worker
  address and the two engine addresses with a fixed placeholder, and then
  computes the id: `pf-` and the first 20 hex digits of a SHA-256 over a
  scheme number and each file's path and content, with
  `pagefind-version.json` left out
  (`apps/site/scripts/lib/pagefind-index-id.js`). It writes the id where
  the placeholder was and into `pagefind-version.json` under the same
  `buildId` key, which the palette fetches with `cache: 'no-store'`. On its
  next search a returning browser reads the new id and asks for
  `pagefind.js`, the worker and the engine at addresses it has not seen. A
  change to what Pagefind writes or to the patching gives a new id, and
  the id stays the same while the served files do. A response header is
  not in the hash: a change only to a header these files carry, such as
  the worker's Content-Security-Policy, keeps the id unless the scheme
  number is raised by hand, and nothing checks that it is.
- **The gate computes the id again.** `engine-address-build-id` fails when
  `pagefind-version.json` does not hold `pf-` and 20 hex digits, or holds
  the placeholder. Otherwise it reads each `?v=<id>` in the emitted files
  as the placeholder, hashes them the same way, and fails when the result
  is not that id, in the index and in its deployed copy. It no longer
  compares the id with `.next/BUILD_ID`. On the emitted files of main
  built with a deployment id set, it fails.

### Not changed (Find index id)

- Pagefind stays at 1.6.0, and what it writes is the same apart from the
  id in the three addresses and in `pagefind-version.json`.
- The palette's code. One comment in `app/lib/command-palette.tsx` now
  says where the id comes from.

### Gates (Find index id)

- Real Chrome with its HTTP cache on disk, `next start` on `127.0.0.1`,
  every build made with `NEXT_DEPLOYMENT_ID` set so Next writes its
  constant build id as on Vercel, 40 searches per visit. A profile that
  searched on the build of the entry below (Pagefind 1.5.2) and then on
  main (1.6.0) took `pagefind.js` and the 72,206-byte 1.5.2 engine from its
  cache, logged `Pagefind: WASM Error (No pointer)`, and showed full-text
  rows for 0 of 40 searches, where a fresh profile showed them for 39; 29
  of the 40 ended on "Nothing matches". A profile that searched on the
  1.5.2 build and then met this change asked for both at new addresses
  over the network and matched a fresh profile on 40 of 40 searches, and
  so did one that searched on main and then met this change. Each sequence
  started with an empty profile.
- `engine-address-build-id` fails on main's emitted files built with a
  deployment id set, and passes on this change's. Main's Pagefind files,
  read as served, hash to this change's id, so a build that leaves the
  index as it was keeps the id. The id depends on the platform that builds
  the site: Pagefind's Linux and Windows builds write engine files of
  different sizes.

**Find's engine file gets an address that changes with every build** (the
site; no version moves). The command palette's full-text search runs on
Pagefind. A post-build step (`apps/site/scripts/postbuild-pagefind.js`)
writes its index under `/_next/static`, where every file is served with
`Cache-Control: public, max-age=31536000, immutable`. The two scripts Find
loads from there, `pagefind.js` and `pagefind-worker.js`, ask for two files
at an address with no hash in the name and no query, as Pagefind writes
them: the worker script and the WebAssembly engine
(`wasm.<language>.pagefind`). The step gave the worker's address
`?v=<build id>`, and its comment said the engine's address had the same. It
had none, so a browser that had searched once could keep its engine file
for a year and run it on the index of every later build. Measured on
production on 2026-11-10,
`/_next/static/chunks/app/pagefind/wasm.en.pagefind` answers 200 with the
same three directives. An engine from Pagefind 1.5.2 cannot read an index
written by 1.6.0: it logs `Pagefind: WASM Error (No pointer)`, every search
finishes with no full-text rows, and the curated rows still show. The
first Pagefind upgrade would have left returning visitors whose browsers
still held the engine file without Find's full-text rows, and a browser
with an empty cache would have shown nothing wrong. Pagefind stays at
1.5.2 in this change, so nothing a visitor sees changes. No check, scoring
rule, weight or score moves.

### Fixed (Find engine address)

- **Every engine address carries the build id.** `pagefind.js` and
  `pagefind-worker.js` each build the engine's address from one template,
  `wasm.${language}.pagefind`, for every engine file the build writes
  (`wasm.en.pagefind` and `wasm.unknown.pagefind` today). The post-build
  step now appends `?v=<build id>` to that template in both scripts, as it
  does to the worker's address in `pagefind.js`. A returning browser whose
  loader reads this build's id from `pagefind-version.json` asks for the
  engine at an address it has not seen, and gets the engine written with
  the index it is about to read.
- **A string that is not found is an error.** Each of the three addresses is
  replaced exactly as Pagefind 1.5.2 and 1.6.0 write it, and must occur
  exactly once in its file. When one does not, that address is left as
  Pagefind wrote it (the others are still patched), the build log carries an
  `ERROR` line that names the file and the string, and the search gate fails
  the build. Until now the worker's address was replaced wherever its name
  first appeared, and the log said it was patched whether or not it was
  found.
- **The deployed copy carries the addresses.** They are patched before the
  index is copied into a deployment adapter's output
  (`.next/output/static`), and the gate reads that copy too.

### Not changed (Find engine address)

- Pagefind is 1.5.2, and what it writes is the same. Of the 84 files in the
  emitted directory, 81 are byte for byte those of a build of the commit
  before. `pagefind.js`, `pagefind-worker.js` and `pagefind-version.json`
  differ only in the build id and in the two added `?v=<build id>` strings.
- The loader (`app/lib/command-palette.tsx`) still reads the build id from
  `pagefind-version.json` and imports `pagefind.js?v=<build id>`.
- The index files need no query. Each is named by a hash, and Pagefind
  fetches `pagefind-entry.json`, which leads to them, with a timestamp.
- Pagefind's own UI scripts, which the build writes and the site does not
  load, hold no engine address and are left as written.

Caveats: a returning visitor who searches now downloads the engine once
after each build (72,206 bytes for `wasm.en.pagefind` in a local build), as
they already download `pagefind.js` and the worker script. The engine file a
browser kept from before this change stays in its cache until it expires.
One path stays open, and it can still ask for that file. When
`pagefind-version.json` does not answer, the loader imports
`pagefind.js?v=noversion`, an address that never changes, and a browser may
keep that copy for a year like anything else under `/_next/static`. If the
file fails again for that browser on a later build, the kept copy starts the
worker and asks for the engine at the older build's addresses. A copy kept
from before this change asks for it at its old address, with no query. In
Chrome 156, with the file answering 503 on a build with Pagefind 1.5.2 and
again on a build with 1.6.0, both with this change, the second visit took
`pagefind.js` and the engine from its cache, logged the WASM error, and
showed full-text rows for 0 of 40 searches. It did the same when the first
build was one of the commit before, with that build's engine at its old
address. With the file failing on one of the two visits only, the rows were
those of a fresh profile. The loader is not changed here. None of this was
measured on a deployment: the browser runs here were served by `next start`
on a local address.

### Gates (Find engine address)

- `check-search-coverage.js`, which already runs in the build and in CI
  right after the post-build step, gains four findings.
  `engine-address-build-id` fails when an emitted script's engine address
  does not end `?v=<build id>`, when `pagefind.js` or `pagefind-worker.js`
  holds no engine address written as the template, when a string ending in
  `.pagefind` is written any other way (a literal `wasm.en.pagefind` is
  one), or when `pagefind-version.json` does not name this build
  (`.next/BUILD_ID`). `worker-address-build-id` fails when the worker's
  address in `pagefind.js` does not end the same way. `loaders-parse` fails
  when `pagefind.js` no longer parses as a module or `pagefind-worker.js` as
  a classic script, so a patch that breaks a script cannot pass on
  addresses that still read right. `index-files-known` fails when the top
  level of the index holds a file or directory that is not on the gate's
  list, so a file a later Pagefind adds there under a fixed name stops the
  build until someone has read how it is asked for. All four read the index
  and, when a deployment adapter's output is present, the deployed copy.
  The gate reads each address as it is written in the script, up to its
  closing quote, and runs nothing. Gate parity still counts 37 gates.
- On the commit that adds the first two findings without the fix, the gate
  fails the build with `engine-address-build-id`, naming `pagefind.js` and
  `pagefind-worker.js`. With the fix it passes, on Pagefind 1.5.2 and with
  1.6.0 installed. Against a real build, 30 seeded faults each fail the
  gate: 13 in the post-build step (an address left out, a constant or an
  empty id, the query on the wrong string, the deployed copy made before the
  patch, a string Pagefind no longer writes, a lost backtick, one language's
  code in place of the template) and 17 in the emitted files (an address
  built by concatenation, no address at all, a literal file name, a longer
  query, a lost worker query, another build's id, a missing script, a script
  that no longer parses, a stale deployed copy, a new file or directory the
  gate does not know). Five more seeded faults pass the gate and mark what
  it does not read: a patch that appends the query and cuts it off again in
  the emitted code, a second engine address built with no `.pagefind`
  literal, a new file with a fixed name inside `index/` that the worker
  script asks for with no query, one inside `fragment/` that no script
  names, and the engine file `wasm.en.pagefind` missing from disk.
- In Chrome 156 with its HTTP cache on disk, against `next start` on a local
  address, 40 searches per visit. A profile that searched on a build of the
  commit before and then met a build with Pagefind 1.6.0 and no fix took
  `wasm.en.pagefind` from its cache, logged the WASM error, and showed
  full-text rows for 0 of 40 searches, where a fresh profile showed them for
  39 of 40. With the fix, a returning profile asked for
  `wasm.en.pagefind?v=<build id>` over the network and showed the same rows
  as a fresh profile for 40 of 40 searches, in each of three orders: the
  commit before then this change, this change then this change with 1.6.0,
  and the commit before then this change with 1.6.0.
- In apps/site on Node 24.15.0, before and after: `npm run build:win` and
  every other node step of the build script exit 0, `npx tsc --noEmit` exits
  0, and `npx eslint app` exits 0 with the same 55 warnings. Neither of
  those two reads the changed scripts, and ESLint run on them by name
  reports nothing.

**The site type-checks against the types cuelume ships** (the site; no
version moves). `apps/site/cuelume.d.ts` declared the cuelume module
itself, so TypeScript read it in place of the types cuelume 0.2.8 ships
for `cuelume` (imports from `cuelume/themes` used the package's own).
The file is removed. Only types change: no code the site runs, no cue,
and no check, scoring rule, weight or score moves. The audio unlock entry
below describes the file before this change. The `unlock()` and the
`bind()` return type it says the file gained come from cuelume's own
types.

### Removed (cuelume types)

- **`apps/site/cuelume.d.ts`.** It named ten cues, eight of them v0.2
  names that cuelume 0.2.8 keeps as deprecated aliases until 1.0. It gave
  `play()` no options and left out `press()`, `release()`, `setTheme()`,
  `setVolume()` and the `PlayOptions` type, among others, so an import of
  any of them failed with TS2305. A comment in it said `error` comes from
  `app/lib/cuelume-extend.ts` and is missing from cuelume, and asked for
  it to be listed so `data-cuelume-*="error"` would type-check. The file
  never listed it, cuelume 0.2.8 ships an `error` cue of its own, and
  TypeScript checks no `data-*` value against these names.

### Not changed (cuelume types)

- The binder (`app/lib/cuelume-binder.tsx`) still plays the v0.2 names
  its markup asks for, such as `tick`, `bloom` and `chime`, and cuelume
  plays each as the cue that replaced it, as before. The binder casts the
  cue it passes to `play()` to `Parameters<typeof play>[0]`, which
  TypeScript reads from the last of `play()`'s two signatures: the one
  cuelume marks deprecated, which lists the v0.2 names only. So editors
  now strike the call through, where they did not while the file
  declared `play()`. `tsc` and ESLint report nothing new. Moving the
  binder and its markup to the current names is left for a later change.

### Gates (cuelume types)

- In apps/site, before and after: `npx tsc --noEmit` exits 0, and
  `npx eslint app` exits 0 with the same 55 warnings. A file that imports
  `setVolume`, `press` and `PlayOptions` from cuelume fails with TS2305
  for each while `cuelume.d.ts` is in place, and type-checks without it.
  TypeScript's language service reports 16 deprecation hints across the
  site, up from 15. The new one is the binder's cast `play()` call.

**The extended cues and the score form follow the sound switch** (the site;
no version moves). The extended cues (`app/lib/cuelume-extend.ts`: error,
warning, info, blocked, retry, the check ticks, the processing loop and the
grade reveal) synthesize on an AudioContext of their own, so cuelume's
`setEnabled()` never reached them, and nothing on the copy button's or the
binder's path checked the sound preference before they played. The copy
button's cues and the `error` cue the binder plays on the 404 and error
pages could sound while sound was off (the gap the audio unlock entry below
names), and a processing loop kept pulsing after a mute. The score form
(`app/score/score-form.tsx`) kept a reading of the preference of its own,
which said off under reduced motion even after the visitor had turned sound
on, and off whenever storage could not be read. No check, scoring rule,
weight or score moves.

### Fixed (sound switch)

- **The extended cues play nothing while the sound switch is off.** Each one
  checks the switch before it touches audio. Where a sound control has
  mounted, that is `html[data-audio]`, which the sound preference hook
  (`app/lib/use-sound.tsx`) writes when a control mounts and in each click
  of the switch, so it holds what the last control to mount or be clicked
  set. While it says off, no extended cue plays, and no AudioContext is
  made or resumed for one. The switch reaches the extended cues at the mute
  click itself, so no extended cue starts after it, though cuelume stays on
  until its toggle cue has played. A cue asked for while sound is on, whose
  AudioContext starts only after a mute, plays nothing.
- **On a page with no sound control, the extended cues read the preference
  as a sound control would.** Such a page, the error page loaded directly
  for one, has no `html[data-audio]`. There a stored `"true"` or `"false"`
  decides, and with neither, or with storage that cannot be read, sound is
  on unless reduced motion is set. The hook and the extended cues work this
  out in one function, `soundPreference()`, which the hook now exports with
  its storage key.
- **A processing loop stops at a mute.** Each pulse checks the switch, so a
  mute stops the loop at its next pulse, at most 500 ms later, and only a
  pulse already sounding plays on, falling silent within 80 ms. The loop
  does not start while sound is off, and `processing-stop` ends it whatever
  the switch says. A `processing-stop` that comes while the loop's
  AudioContext is still waiting to start ends that run too, so the loop
  does not begin once the AudioContext starts.
- **The score form follows the same switch.** It keeps no reading of its
  own, and every cue the form plays from its own code goes through the
  extended cues. A visitor who turns sound on under reduced motion now
  hears the score form, as they hear the rest of the site, and so does a
  visitor whose browser blocks storage, unless reduced motion is set. Under
  reduced motion the form skips the count-up, at whose end the grade reveal
  played, so the grade reveal now plays when the result lands.

### Not changed (sound switch)

- cuelume's own cues. The hook still turns cuelume off once the toggle cue
  has played (the sound mute cue entry below).
- The extended cues' recipes, and which event plays each one, except the
  grade reveal under reduced motion (above).
- Under reduced motion the score form still skips the count-up, and with it
  the check ticks.
- The sound preference hook reads the preference as before: a stored
  `"true"` or `"false"` wins, else sound is on unless reduced motion is set.

Caveats: an extended cue already sounding at a mute plays to its end,
since the extended cues have no fade of their own. Sound turned back on
while a score runs does not start its processing loop again; the next
run's processing-start does. Each tab follows its own switch: turning
sound on or off in one tab changes the stored preference, which another
tab with a sound control reads only when a sound control mounts there
again, on its next page. A tab with no sound control reads the stored
preference at each cue. None of this was listened to in a browser, and the
gate stands in for Web Audio.

### Gates (sound switch)

- `check-sound-switch.mjs` (new, in the build and in CI after Audio unlock)
  loads the real extended cues, the sound preference hook and the score form
  with the AudioContext, the page, storage and React stood in for, 8 cases.
  With `html[data-audio]` on, every extended cue (the grade reveal at each
  of its six grades) and the processing loop are heard, and with it off none
  is and no AudioContext is made, the stored preference set the other way
  each time. A processing loop muted at 1200 ms is not heard again, one
  started while sound is off is never heard, one stopped while sound is off
  stays stopped, and one stopped before its AudioContext has started is not
  heard once that AudioContext starts. A cue whose AudioContext starts after
  a mute is not heard. On a page with no sound control, the info and error
  cues (the copy button's) are heard exactly when the real hook, mounted
  there, says on, in six combinations of stored preference, blocked storage
  and reduced motion. The score form, scoring a URL on mount, plays its
  processing pulse, grade reveal and blocked cue (and its check ticks
  without reduced motion) with the switch on under reduced motion, with no
  switch and a stored `"true"` under reduced motion, and with no switch and
  storage that throws, and plays nothing with the switch off. Against the
  code before this change all 8 cases fail.
- `check-audio-unlock.mjs` hands the harness cuelume's recipes
  (`cuelume/themes`, imported, since cuelume's exports map offers it to
  `import` only), which the binder now loads through the extended cues and
  the hook.
- `scripts/lib/route-harness.js` loads a relative stylesheet import as an
  empty module, so a gate can load a component whose imports bring one in,
  as two of the score form's do. No gate loaded one before.

**@vai/motion's CSS layer: the CSS waveform draw stops under reduced motion,
and the CSS stagger starts its children as `settleAll` starts its blocks**
(`packages/vai-motion/styles/vai-motion.css`; `@vai/motion` stays 0.1.0 and
is not published). Two defects in the stylesheet, which the earlier
`@vai/motion` timing fixes left as they were. No ease, duration or stagger
step changes.

### Fixed (vai-motion CSS layer)

- **`.vai-waveform--css` stops under reduced motion.** The draw animation
  sat on the element itself, and its `::after` line took it with
  `animation: inherit`. The reduced-motion block removed it from the line
  only, so for a user who asks for less motion the element, its content
  included, still scaled on x from 0 to 1 about its centre over 600 ms:
  `scaleX(0.872893)` at 300 ms in Chromium 153 and in Firefox 135. The
  animation is now on the line alone. Under reduced motion nothing on the
  element moves, and the line is drawn at once, as before.
- **At full motion only the line draws.** This follows from the fix above.
  The line runs `EASE.default` over 600 ms, as `waveformTrace.drawLine`
  does, and the element and its content stay still. Before, the element
  scaled with the line, so the line's length on screen was the square of
  its eased progress: at most 0.25 of the element's width short of the
  declared curve, at 120 ms. An element with `vai-waveform--css` and not
  `vai-waveform` has no line, and now does not move.
- **The CSS stagger matches `settleAll`.** Child n started at n × 80 ms, so
  the first child waited 80 ms, and children 9 and later had no delay and
  started first, at 0 ms. Child n now starts at (n - 1) × 80 ms, as
  `settleAll` starts block n - 1, from `calc((sibling-index() - 1) * 0.08s)`.
  A browser without `sibling-index()` (Chrome before 138, Safari before
  26.2, Firefox before 154) drops that declaration and takes `:nth-child`
  steps instead: the same delays up to child 9, at 640 ms, and 640 ms for
  every later child, so no child starts before one ahead of it.

### Not changed (vai-motion CSS layer)

- Every ease and duration. The line draws in 600 ms at
  `cubic-bezier(0.22, 0.61, 0.36, 1)`, the blocks settle in 600 ms at
  `cubic-bezier(0.23, 1, 0.32, 1)`, the stagger step is 80 ms, and under
  reduced motion the blocks settle in 200 ms with no delay.
- The JS layer (`src/`), and the field-breath, mark-settle and grain-shift
  rules.
- The stagger step cannot be set from CSS: there is no custom property for
  it, as before.
- The package version. `@vai/motion` stays 0.1.0, and nothing is published.

### Gates (vai-motion CSS layer)

- `test/css.test.js` (new, 11 tests) reads `styles/vai-motion.css` with a
  small cascade reader written in the test, in four settings: full and
  reduced motion, each with and without `sibling-index()`. The reader throws
  on a selector or `@supports` condition it does not know, on a property it
  neither reads nor lists as one no test reads, and on a value of a property
  it reads whose form it does not know. The values of the listed properties
  no test reads, such as `position` and `inset`, are not checked. Three of
  the tests check the reader on small sheets of its own, and one reads every
  rule and declaration of the stylesheet with it. On main's stylesheet 5 of
  the 11 fail: the two waveform tests, and the three stagger tests on delays
  and order. The other 6 pass there too.
- `npm test` in `packages/vai-motion`: 69 of 69 pass on Node 24.15.0 (11
  CSS, 19 easing, 39 timing).
- In a real browser, through Playwright, with 12 children: Chromium 153
  (with `sibling-index()`) starts them at 0 to 880 ms in 80 ms steps, and
  Chromium 134 and Firefox 135 (without it) at 0 to 640 ms, then 640 ms for
  children 10 to 12. Main's stylesheet starts them at 80 to 640 ms and then
  0 ms in all three. Under reduced motion every child starts at 0 ms and
  runs 200 ms on both stylesheets.

**The sound switch plays its whole cue when it mutes** (the site; no
version moves). Turning sound off plays cuelume's toggle cue and then turns
cuelume off. From cuelume 0.2.6, `setEnabled(false)` fades whatever is
still sounding within 15 ms, and the sound preference hook
(`app/lib/use-sound.tsx`) called it in the same click, so on cuelume 0.2.8
the cue that confirms a mute was cut to a click. No check, scoring rule,
weight or score moves.

### Fixed (sound mute cue)

- **A mute waits for the toggle cue before it turns cuelume off.** The wait
  is read from the recipe cuelume ships (its `cuelume/themes` export): each
  layer of the default theme's toggle cue starts at its offset, swells over
  its attack and falls 60 dB over its decay. The wait ends with the longest
  layer in that recipe, 38.5 ms at its recipe length, rounded up to 39 ms.
  That layer plays only at strong emphasis. The cue as the site plays it,
  at normal emphasis, lasts 34.9 ms (29.8 ms at subtle emphasis). Strong
  emphasis also makes every layer's decay 1.2 times longer, so a strong
  play would last 46.0 ms and be cut at 39 ms. The site plays none.
- **Sound turned back on inside the wait stays on.** Turning sound on
  cancels a mute that is still waiting, so cuelume and the switch agree.
  The switch, `html[data-audio]` and the stored preference change in the
  click, as before.
- **A second sound control leaves a waiting mute to finish.** Each page
  with the top bar renders its own senses menu, so the menu mounts again
  when the page changes, and the Acoustics and Poise lab pages add a sound
  switch. Each keeps its own state. One that mounts within 39 ms of a
  mute, such as the next page's menu after a quick navigation, reads the
  stored "off" and leaves the waiting mute in place, so the cue is not
  cut.

### Not changed (sound mute cue)

- Turning sound on: cuelume is turned on before the cue plays, as before.
- A mute made before the page's audio has started. cuelume starts audio
  and then plays the cue. The wait counts from the click, so a start that
  takes longer than 39 ms leaves the cue unheard, as before this change,
  and a quicker one shortens it.
- cuelume stays 0.2.8, and the mute wait leaves the binder alone. The
  binder no longer plays `tick` to start audio: see the audio unlock entry
  below.

Caveats: for the 39 ms after a mute, cuelume is still on for every cue. A
cue that starts inside them still sounds while the switch says off, such as
the hover cue of the next row in the senses menu when the pointer gets there
that fast. A cue already sounding at the click, such as the hover cue the
binder plays for the tap on the sound row itself on a touch screen, plays
on for up to 39 ms. Before this change the first did not play at all and the second
faded within 15 ms of the click. The 15 ms fade and the length of the cue
were read from cuelume's source, and the wait was checked with a stand-in
for cuelume. Neither was listened to in a browser.

### Gates (sound mute cue)

- `check-sound-mute.mjs` (new, in the build and in CI after Results
  language) loads the real hook with cuelume, React and the clock stood in
  for, 4 cases. A mute turns cuelume off no earlier than the end of the
  34.9 ms cue and no later than 39 ms after the click, and sound turned on
  a second later plays its cue. Sound turned back on 10 ms into the cue
  stays on, and cuelume is never told to turn off. A second control that
  mounts 10 ms into the cue says off and leaves the cue uncut. With every
  layer of the toggle cue ringing twice as long in the recipe the hook
  loads, the wait grows to 76 ms for a 68.8 ms cue, so a fixed wait fails.
  Against the hook before this change all 4 cases fail, because cuelume is
  turned off 0 ms into the cue.

**Audio starts without a cue** (the site; no version moves). Browsers start
Web Audio only after a user gesture. The site's cuelume binder
(`app/lib/cuelume-binder.tsx`) starts cuelume's shared AudioContext during
one, so that a cue played later from an event that is not a gesture, such
as a hover or a timer, can sound. It did that with `play('tick')` on the
first pointerdown: a cue of its own. With sound on, the tick played alone,
or on a press control together with the press cue of the same pointerdown,
since both waited on the same resume of the AudioContext. The binder now
calls cuelume's `unlock()`, added in cuelume 0.2.6, which resumes the
AudioContext and plays nothing. No check, scoring rule, weight or score
moves.

### Fixed (audio unlock)

- **Starting audio plays nothing.** The first pointerdown plays only the
  cues of the control it lands on.
- **The binder starts no cuelume audio while sound is off.** `unlock()`
  starts audio whether or not sound is on, where `play()` did nothing
  while cuelume was off. So the binder skips it while `html[data-audio]`
  is `"off"`, which the sound preference hook (`app/lib/use-sound.tsx`)
  writes when a sound control mounts and in each click of the switch.
- **The unlock is used up only when it works.** The binder counts it as
  done once `unlock()` resolves true, and until then the next attempt tries
  again. Before, the first pointerdown used it up even when `play()` did
  nothing: with sound off, or on a first touch, which the browser does not
  yet count as a user gesture.
- **A touch or a pen also tries at its pointerup.** A mouse pointerdown is
  a user gesture, and a touch or a pen first becomes one at its pointerup
  (the HTML standard's activation-triggering input events), so the binder
  also calls `unlock()` on the pointerup of any pointer that is not a
  mouse.
- **`cuelume.d.ts` gains `unlock()`, and `bind()` returns the function that
  unbinds.** `apps/site/cuelume.d.ts` declares the cuelume module itself, so
  TypeScript reads it in place of the types cuelume ships. Both came in
  cuelume 0.2.6.
- **Acoustic mapping rule 8 now describes `unlock()`.** It said audio
  unlocks on the first real cue. It now says the binder resumes the
  AudioContext during a gesture with `unlock()`, which plays nothing, and
  skips it while sound is off. The rule reads so on `/acoustic-tokens`,
  in `/acoustic-tokens.json`, on `/labs/acoustics` and in
  `docs/acoustic-tokens.md`. The acoustic token document stays 0.2.0.

### Not changed (audio unlock)

- Every cue a control plays, and the event that plays it.
- The extended cues (`app/lib/cuelume-extend.ts`). They keep an
  AudioContext of their own, which neither `play('tick')` nor `unlock()`
  starts, and this change does not touch them. They play with no check of
  the sound preference, so the `error` cue the binder plays on the 404 and
  error pages, and the cues of the copy button, can sound while sound is
  off. That gap predates this change and is not fixed here: see the sound
  switch entry above.

Caveats: none of this was listened to on a device, and the gate stands in
for cuelume and the browser. Where the browser cannot report a gesture,
`unlock()` may wait for a later one in place of resolving false, and the
binder keeps trying until it resolves true. Only a sound control writes
`html[data-audio]`, so on a page that has none, such as the error page
loaded directly, the binder starts audio whatever the stored preference
says, where it played the tick before.

### Gates (audio unlock)

- `check-audio-unlock.mjs` (new, in the build and in CI after Sound mute
  cue) loads the real binder with cuelume, React and the page stood in for,
  and checks that a pointerdown, and the pointerup of a touch or a pen,
  call `unlock()` and add no cue, never while `html[data-audio]` says off,
  and only until a call resolves true.

**Requests and deadlines: a POST through the URL guard carries its body,
so readiness r04 sends its tools/list request, and a quiet server no longer
ends a read before its deadline** (the site: its URL guard, page-fetch, the
readiness route, the hosted MCP route and six route caches; no version
moves). No check is added, and no rule, weight or grade boundary moves. The
Read limits and Fetch bounds entries below describe these reads before this
change: the URL guard sent no request body, and a read given a deadline
also had an idle timeout, on which the URL guard ended it: 15 s for the
MCP route's reads, and for every other the idle timeout Node's agent gives
its socket (5 s, and less on a connection kept alive, below).

### Fixed (requests and deadlines)

- **A POST carries its body.** The URL guard ended each request without
  writing the body its caller passed. Readiness r04 is the only caller that
  passes one, so its tools/list POST reached every endpoint empty, with
  `Content-Length: 0`. An endpoint that reads its request answers that with
  an error: one built with mcp-handler 2.3.0, the version this site's
  lockfile installs for its own MCP route, answers 400, and r04 reported
  `Endpoint exists but did not respond with a tool list (HTTP 400)` (WARN)
  for an endpoint that lists its tools. The guard now sends a string body
  as UTF-8, or a byte body, with its length in bytes. It refuses any other
  kind of body, and a body on a GET or HEAD as fetch does, with a
  TypeError, before it checks the URL or looks up its host, so the error is
  the same for every URL. r04's request, 46 bytes, reaches the endpoint.
- **A 301, 302, 303, 307 or 308 is followed with the method and body fetch
  would use.** A 303 to any method but GET or HEAD, and a 301 or 302 to a
  POST, become a GET with no body and none of the headers that describe one
  (Content-Type, Content-Encoding, Content-Language and Content-Location
  among them), and a 307 or 308 after that repeats the GET. A 307 or 308,
  and a 301 or 302 to any other method, send the request again, its body
  included. Before, every hop repeated the caller's method with no body.
  Each hop's URL and DNS answer are checked as the first hop's are, as
  before, so a body is never sent to a host the guard refuses. Two things
  still differ from fetch. Any other 3xx that carries a Location (300, 304,
  305, 306, or 309 to 399) is followed, as before, where fetch returns it,
  and the request is repeated, now with its body. Every header the caller
  passes is sent on every hop, to another origin too, as before, where
  fetch drops Authorization, Proxy-Authorization and Cookie. No caller of
  the guard sends any of those three.
- **A quiet server no longer ends a read before its deadline.** With a
  signal, the URL guard set no timeout of its own, so the socket kept the
  idle timeout that Node's global agent, whose requests the guard makes,
  gives it: 5 s, and on a connection kept alive from an earlier answer that
  gave a Keep-Alive timeout of 2 to 5 s, 1 s less than that timeout, so
  4 s for 5 s, which Node's own HTTP server gives by default, and 1 s for
  2 s (measured on Node 24.15.0; an answer that gives 1 s is not kept
  alive). For a socket a read is using, the agent only sets that timeout;
  it ends a socket itself only while the socket waits unused in its pool,
  kept alive for a later request. When it fires on a read's socket, the
  request emits a `timeout` event, and the URL guard's handler for that
  event ended the read with `SSRF guard: fetch timeout`, an error no caller
  reads as its own timeout. So a server that went quiet that long, before
  it answered or partway through its body, ended the read early. Against a
  server that sends its headers and then nothing for 9 s, on Node 24.15.0:
  a request through the agent with no handler for that event sees it fire
  at 5.01 s and still reads the body, after 9.01 s; the URL guard as it was
  before this change, given a 12 s signal, fails at 5.00 s; and the same
  guard with only that handler taken out reads the body after 9.01 s. A
  socket left unused in the agent's pool with a 5 s idle timeout is closed
  by the agent 5 s after its answer ends. For a read given a signal, the
  guard now sets the socket's idle timeout to 0, which turns it off, so the
  event does not fire and the signal is the read's only deadline. A read
  whose server is quiet for between the agent's timeout and its deadline
  now completes, and one whose server stays quiet ends at its deadline, as
  a timeout. A read given no signal still has a 15 s idle timeout, and the
  handler still ends it after 15 s of quiet; no route makes one. The MCP
  route's reads no longer pass the URL guard an idle timeout of their own
  (below).
- **page-fetch reads a page's stylesheets for at most 20 s in all.** The
  drift, guardrails, monitor and compare routes read a page's stylesheets
  through page-fetch, one after another, each with an 8 s deadline, and
  nothing bounded the whole. Once a quiet sheet lasted its full 8 s, a page
  that answers at once and links 8 stylesheets whose server sends its
  headers and then nothing held the drift route for 64.04 s, asking for
  all 8 sheets 8 s apart, past the 60 s each of those routes may run (this
  change with its 20 s bound raised to 1,000 s, through the route
  harness); before this change it took 40.23 s, the 8 sheets 5 s apart.
  page-fetch now asks for no stylesheet once 20 s have passed since it
  asked for the first, as the score route's stylesheet phase ends at 20 s,
  and the end of those 20 s also ends the sheet being read. One timer,
  started as the first sheet is asked for, marks that end, and no sheet is
  asked for once it has fired. A sheet not read by then is left out, as
  one that cannot be read is. The same drift run now takes 20.10 s, and
  asks for 3 of the 8 sheets, at 0.00, 8.00 and 16.00 s after the first. A
  page-fetch read now ends within 36 s: two candidate page URLs of 8 s
  each, then the sheets.
- **A result cached before this change is not served.** The readiness,
  report, drift, guardrails, monitor and compare routes keep each result for
  24 h, and this change moves results each of them keeps (below; a report
  holds a score result, a readiness result and a drift result). Their keys
  gain the part `request-body-deadline`, so each URL is scanned again on its
  first request after the deploy. It comes after `read-limit-4mib` in the
  readiness and report keys, and after `dtcg-objects-1`, the part the
  Guardrails entry below gives it, in the guardrails key. None of the six
  cached functions is edited by this change, so the function's source, which
  Next.js 16.4.2 puts in the key, would not have kept an older result out.
  The score route's cache is keyed by the deployment's commit, as before,
  so a deploy starts it clean; the gate now checks that part too.

### Results that can move (requests and deadlines)

Each figure below was measured on Node 24.15.0 on Windows, through the
route harness, against a server on the same machine, on this change's
tree and on the tree before it. "The agent's timeout" is the idle timeout
above, on which the URL guard ended a read: 5 s, or on a connection kept
alive from an earlier answer that gave a Keep-Alive timeout of 2 to 5 s,
1 s less than that one.

- **Readiness r04, for an endpoint that reads its request.** On an endpoint
  built with mcp-handler 2.3.0 that lists one tool, r04 moves from WARN
  (HTTP 400) to PASS (`MCP endpoint at /api/mcp responds to tools/list with
  1 tool(s)`), which raises the readiness score by 5 (a WARN counts half of
  one of the ten checks). Reached through a 307 or 308 redirect, the same
  endpoint moves from WARN (HTTP 400) to PASS too. Reached through a 301,
  302 or 303, it now receives a GET, which it answers 405, so r04 stays
  WARN, with `HTTP 405` in its detail where it said `HTTP 400`. An endpoint
  that answers without reading the request answers as before. This site's
  own r04 is answered in-process, as before.
- **Readiness checks, for a file whose server is quiet for between the
  agent's timeout and 8 s.** Every probe has an 8 s deadline: the page
  scanned, the token file paths of r01 and r06, llms.txt, agent.json,
  DESIGN.md, the component schema paths and r07's fallback to `/open.json`
  and agent.json, sitemap.xml and robots.txt, and r04's read of the
  tools/list answer. Each probe reads from the host scanned, so every probe
  after the first can go over a connection kept alive from an earlier
  answer. Such a file is now read and judged, where its check reported it
  as not found (FAIL, and for r04 `No MCP endpoint detected at /api/mcp`)
  or, for a check that tries several paths, went on to the next path. A
  page scanned whose server does so is now read, where the scan failed
  (HTTP 502, `Could not fetch the target URL`). A scan whose llms.txt has a
  server quiet for 6 s before it answers gives r02 PASS after 6.01 s, where
  it gave r02 FAIL after 5.02 s. A file whose server stays quiet past 8 s
  is reported as before.
- **Score results, for a page, stylesheet or contract whose server is quiet
  for between the agent's timeout and 8 s.** The score route reads each
  candidate page URL (the URL given, its www. host and its http:// address,
  one after another), each stylesheet, and in contract mode the contract
  URL, with an 8 s deadline each. Such a page is now scored, where the URL
  was unreachable with `the request failed at the network level`: a page
  quiet for 6 s before it answers scores 68.4 (D) after 6.03 s, where it
  was unreachable after 10.01 s. When the URL given is quiet that long and
  a later candidate answers, the page scored is now the URL given's, where
  it was the later candidate's, so the score can move either way: with the
  URL given quiet for 6 s before it answers one page and its www. host
  answering another at once, the score was the www. page's 78.5 (C) after
  5.03 s, and is now the URL given's 58.1 (F) after 6.02 s. Such a
  stylesheet is now part of the CSS the score reads, where it was left out,
  so the score can move either way: a page whose one stylesheet is quiet
  for 6 s before it answers scored 68.4 (D) after 5.03 s, without that
  sheet, and now scores 80 (B) after 6.02 s. Such a contract is now read
  (after 6.00 s for one quiet for 6 s), where it was
  `CONTRACT_URL_UNREACHABLE` with why `network` (after 5.00 s).
- **Score results, for a server that stays quiet past 8 s.** The page, sheet
  or contract still fails, now as a timeout. A page at a www. URL that sends
  its headers and then nothing on both of its candidate URLs (that URL and
  its http:// address) is unreachable with `the request timed out` after
  16.00 s, where it said `the request failed at the network level` after
  10.01 s. A contract URL that does so is `CONTRACT_URL_UNREACHABLE` with
  why `timeout` after 8.00 s, where it was why `network` after 5.00 s.
- **The score route's `/DESIGN.md` (v37), on a connection kept alive.** Its
  own deadline is 5 s, as long as the agent's timeout on a new connection,
  so a server quiet for 5 s still ends it, and v37 is SKIP (`could not
  fetch /DESIGN.md`), as before. It is read from the host of the URL given
  once the page and its stylesheets have been read, so it can go over a
  connection kept alive from one of their answers, where the agent's
  timeout was shorter. That holds only while the connection is still kept:
  the agent ends a connection left unused in its pool once that same
  shorter timeout has passed since its last answer, and `/DESIGN.md` asked
  for later opens a new one, whose timeout is the 5 s again. On a kept
  connection, a quiet start between that timeout and 5 s is now waited
  out, and v37 judges the file where it was SKIP. Through the URL guard
  alone with a 5 s deadline, on the connection an earlier answer kept:
  after an answer that gave a 5 s Keep-Alive timeout, a server quiet for
  4.5 s is read after 4.50 s, where the read failed after 4.00 s; after one
  that gave 2 s, a server quiet for 1.5 s is read after 1.50 s, where it
  failed after 1.00 s. The score route's own `/DESIGN.md` read on such a
  connection was not run.
- **The drift, guardrails, monitor and compare routes.** They read the page
  (the URL given, then its www. host) and each stylesheet through
  page-fetch, with an 8 s deadline each. Such a page whose server is quiet
  for between the agent's timeout and 8 s is now read, where the route
  answered `Could not fetch the target URL` (compare: `Could not fetch URL
  A` or `B`, or either), and such a stylesheet is now part of the CSS read.
  page-fetch reads a page quiet for 6 s before it answers after 6.00 s,
  where it read nothing after 5.01 s. When the URL given is quiet that long
  and its www. host answers, page-fetch now reads the URL given's page
  (after 6.02 s in the case above), where it read the www. page (after
  5.02 s), so the result can move either way. A page whose stylesheets take
  more than 20 s in all now has those not read by then left out, where
  they were read however long they took.
- **A report, and what passes these results along.** When all three engines
  return a score, a report's composite is its score times 0.5, plus its
  drift score times 0.3, plus its readiness score times 0.2, rounded, so the
  composite, its grade and the report's rp checks move with the results
  above. r04 moving from WARN to PASS, which raises the readiness score by
  5, then raises the composite by 1, or by 2 where floating point puts the
  sum before the move just under a half, so that it rounds down: 52 of the
  2,022,020 combinations of a score from 0 to 100 in steps of 0.1, a drift
  score from 0 to 100 and a readiness score from 0 to 95 in steps of 5. When
  an engine returns no score, the route weighs the others again, and the
  same move raises the composite by 1 or 2 (score 0.7 and readiness 0.3), by
  2 (drift 0.6 and readiness 0.4) or by 5 (readiness alone). A report whose
  page the score route could not read gives no grade, and now gives one
  where the score route reads that page: for the late site in the next item,
  the report was HTTP 502 after 15.1 s and is now composite 66 (D) after
  42.1 s. The hosted MCP route's tools that call these routes, the published
  designesy-mcp package's (next item) and the live badge, which shows the
  score route's result, pass the same results along.
- **How long a run lasts against a server that is quiet, slow or late, and
  what the published designesy-mcp package returns for it.** designesy-mcp
  1.13.10 waits 20 s for `/api/score` and 30 s for each of the readiness,
  drift, guardrails, monitor, compare and report routes. Past that, its
  `designesy_score` returns `the call failed after the request was sent:
  TimeoutError: timed out`, and its other six tools that call these routes
  return `Tool execution failed: timed out`. That was measured with the
  package's server file as released in 1.13.10, on Python 3.10.9, for all
  seven tools, against a local server that answered after 21 s and after
  31 s; an answer after 19 s and after 29 s was returned as the route gave
  it. Each figure below is the mean of 3 runs on this change's tree and of
  2 on the tree before it, through the route harness. The runs of one
  route on one tree agreed within 0.02 s; an earlier set of runs, on a
  machine busier with other work, spread by up to 0.49 s. For drift,
  guardrails and monitor the figure is drift's, and the other two were
  within 0.01 s of it. For
  quiet and slow, the server answers at once the page a route needs, and
  for every other request it is quiet (it sends its headers and then
  nothing) or sends one byte a second. For late, it answers every request
  7 s after it arrives (4.5 s for `/DESIGN.md`), the page included, and
  each other file as 404, so a check tries each of its paths. Each answer
  closes its connection.
  - Readiness, with the page at the URL given: quiet 25.2 s, now 40.1 s;
    slow 40.1 s, as before; late 5.0 s (HTTP 502), now 42.1 s.
  - Score, with the URL given and its www. host quiet, slow or late (404)
    and the page, with one stylesheet, at its http:// address: quiet
    20.1 s, now 29.0 s; slow 29.0 s, as before; late 15.1 s (unreachable),
    now 32.6 s (68.2, D).
  - Drift, guardrails and monitor, with the URL given quiet, slow or late
    (404) and the page, with 8 stylesheets, at its www. host: quiet 45.1 s,
    now 28.0 s; slow 72.0 s, past their 60 s limit, now 28.0 s; late
    10.1 s (HTTP 502), now 34.1 s.
  - Compare, which reads two such sites and then scores each through the
    score route: quiet 60.1 s, now 49.0 s; slow 93.1 s, now 49.1 s; late
    10.1 s (HTTP 502), now 59.6 s. With the URL given quiet and every
    other request late, it was 10.1 s (HTTP 502) and is now 61.6 s, past
    its 60 s limit.
  - Report, which runs score, drift and readiness at once, with the page,
    with 8 stylesheets, at the URL given: quiet 40.2 s before and 40.1 s
    now; slow 64.1 s, past its 60 s limit, now 40.1 s; late 15.1 s
    (HTTP 502), now 42.1 s.

  So against such a server, the package's `designesy_readiness_score`,
  `designesy_score` and `designesy_report` can now return its timeout
  error where they returned the route's answer (readiness, quiet: 40.1 s
  for its 30 s; score, late: 32.6 s for its 20 s). Its drift, guardrails
  and monitor tools can return the route's answer where they timed out
  (quiet: 28.0 s, where it was 45.1 s), and a late server now outlasts the
  wait of all seven. Against a server that sends one byte a second, the
  readiness, score, compare and report runs outlasted the package's wait
  before this change too. Nothing in the package is edited. The hosted MCP
  route's tools set no timeout of their own on these calls.

### Not changed (requests and deadlines)

- The MCP route's reads. Their deadline is 15 s, and they passed the URL
  guard an idle timeout of the same 15 s (Fetch bounds, below), which is
  gone: the deadline's timer starts before the request and the idle timer
  only once the socket is quiet, so with both at 15 s the deadline ended
  every quiet read first. Against a server that sends its headers and then
  nothing, a `designesy_tokens_score` read ends at 15.00 s with `Fetch
  timed out after 15 s`, as it did, and a token file whose server is quiet
  for 8 s is still read, after 8.08 to 8.10 s (the gate's two cases, in
  each of 3 runs on this change's tree).
- What a GET carries: every read of the MCP route and of the score, drift,
  guardrails, monitor and compare routes, and every readiness probe but
  r04's, sends the request it sent before.
- The longest a read lasts. Each still ends at its deadline at the latest,
  which a server sending one byte a second already reached. A read whose
  server stays quiet now lasts until its deadline, where it ended at the
  agent's timeout, so a readiness or score run against such a server takes
  longer, and a run against a server that answers late now completes
  (Results that can move, above). The reads of a readiness run end within
  48 s (the page's 8 s, then r07's five paths of 8 s, one after another)
  and those of a score run within 37 s, or 40 s with a linked contract, as
  before. Those of a drift, guardrails or monitor run end within 36 s (two
  candidate page URLs of 8 s, then 20 s of stylesheets), where nothing
  bounded them short of the routes' 60 s limit. A compare run reads its two
  sites at once and then scores each through the score route, so it can
  still reach its 60 s limit, as it could before.
- Package versions. `@designesy/score` stays 0.9.3 and designesy-mcp
  1.13.10, the hosted `/api/mcp` still reports 1.13.10, and nothing is
  published.

### Gates (requests and deadlines)

- `check-fetch-bounds.mjs` runs 66 cases (53 before this change), in 24.10
  to 24.30 s over 3 runs in a fresh clone of this change's tree, with a peak
  of 735 to 745 MiB of memory (maxRSS at exit), on Node 24.15.0 on Windows.
  Both move from run to run and with other work on the machine. A POST
  through the guard carries its 46-byte body with `Content-Length: 46`;
  after a 307 or 308 the URL it lands on receives the same POST, and after
  a 301, 302 or 303 a GET with no body and none of the headers that
  describe one (Content-Encoding among them), while a header that describes
  no body is kept; a 307 after a 303 repeats that GET; a PUT is repeated
  after a 302 and becomes a GET after a 303; and a HEAD stays a HEAD through
  a 303. Each hop is checked as the first is: a POST sent through a 307 or
  a 308 to a host whose DNS answer is 127.0.0.1 is refused at that hop's DNS
  check, and one sent to `http://169.254.169.254/` at its URL check, before
  any lookup, and neither target is asked. A string of 3 characters and 9
  bytes arrives as 9 bytes with `Content-Length: 9`, a view of part of a
  buffer as only the bytes it views, and a body whose caller passed a wrong
  Content-Length with the true one, sent once; URLSearchParams, and a body
  on a GET, a HEAD or a request that names no method, are refused with a
  TypeError, with no DNS query and no request. Readiness r04 on an
  endpoint built with mcp-handler is PASS with its one tool, also through a
  307, and WARN with HTTP 405 through a 302; the same endpoint answers a
  tools/list POST with no body with 400.
  A server that sends nothing for 6 s partway through its body is read whole
  by a caller whose deadline is 12 s; on a connection kept alive from an
  answer that gave a 5 s Keep-Alive timeout, one quiet for 4.5 s is read by
  a caller whose deadline is 5 s, and after one that gave 2 s, one quiet for
  1.5 s. Readiness r02, the score route and page-fetch each read a server
  quiet for 6 s before it answers, the score route reports a page that sends
  its headers and then nothing as unreachable because the request timed out,
  and `designesy_tokens_score` on a server that does so ends at 15 s with
  `Fetch timed out after 15 s`. A read given no signal fails once its server
  has sent nothing for 15 s since its headers arrived; the case times it
  from their arrival, since with the other cases running at once they can
  take more than a second to arrive. Every read a route makes through the
  guard (seven calls) passes a signal that a timer fires. page-fetch, on a
  page quiet for 2 s before it answers, whose first stylesheet answers at
  once, whose next three send their headers and then nothing and whose fifth
  answers at once, asks for the three quiet ones about 0, 8 and 16 s after
  it asked for the first, ends 20 s after that with the first sheet's CSS,
  and never asks for the fifth, and page-fetch's STYLESHEET_DEADLINE_MS is
  20 s, which the times alone hold only to within their margins. On a page
  whose second stylesheet does so and whose others answer at once, it ends
  that sheet at 8 s and reads the four others. The cache key case also
  asserts `request-body-deadline` in all six keys, lists the guardrails
  key's `dtcg-objects-1` part, and asserts that the score route's key holds
  the deployment's commit (`VERCEL_GIT_COMMIT_SHA`).
- On the tree before this change, 56 of the 66 cases pass, in each of
  2 runs. Nine of the 13 new cases fail: each URL receives a POST with 0
  body bytes; in the body kinds case the string, the ArrayBuffer and the
  view arrive with `Content-Length: 0`, the body whose caller passed a
  wrong Content-Length is sent with that header and no body and fails at
  the 15 s idle timeout, and URLSearchParams and the GET, HEAD and
  no-method bodies are sent; r04 is WARN with HTTP 400 (directly and
  through the 307 and the 302); the 6 s read ends at about 5 s with
  `SSRF guard: fetch timeout`, and the kept-alive ones at 4 s and 1 s;
  r02 is FAIL, the score route reports
  the quiet page unreachable and page-fetch reads nothing; the silent page
  is unreachable because the request failed at the network level; page-fetch
  asks for the fifth stylesheet about 15 s after the first and reads it; and
  the quiet sheet of the one quiet sheet case ends at about 5 s. The cache
  key case fails too, naming all six keys. The `designesy_tokens_score` case
  holds there, because that tree's MCP route passed its 15 s deadline as an
  idle timeout too; with that taken out, it fails at about 5 s, and so does
  the 8 s token-file case. The no-signal, call-site and hop cases hold
  there: they pin what was already true for a later change, and each fails
  against a change made to break it. A URL guard that runs the DNS check,
  the URL check, or both on the first hop only fails the hop case, and
  passes the gate as it was before that case.
- A page-fetch whose stylesheets have no 8 s deadline of their own, only the
  20 s of the phase, fails both stylesheet cases: it never asks for the
  third sheet of the first, and reads none of the sheets after the quiet one
  in the second. One that times the phase from before the page read, one
  whose phase does not end the sheet being read, and one that asks for
  sheets once the phase is over each fail the first, and so does one whose
  phase is 21.8 s or 19.6 s, on its STYLESHEET_DEADLINE_MS alone. A URL
  guard that makes a HEAD a GET after a 303 fails the POST case, and so do
  one that keeps Content-Encoding on the GET and one that works out each
  hop's request from the caller's, not from the hop before. One that reads
  a request with no method as a POST fails the body kinds case. A score
  route whose cache key holds no commit fails the cache key case.
- Against main at #396, from before the read limits, 36 of the 66 cases
  fail, in each of 2 runs, and every control holds: the 27 the read limits
  make fail there (24 rule cases and 3 source cases, the cache key case
  among them) and the nine new cases that fail on the tree before this
  change.

**Read limits: each URL the MCP route reads for itself, and each URL the
readiness route reads, has a byte limit of its own, 16 MiB for a Lottie
file and 4 MiB for everything else; an ok response past it is reported as
too large, and no body past it is read in part** (the site: the hosted MCP
route, the readiness route and the report route's cache; no version moves).
Each read passes its limit to the URL guard, which holds at most one byte
past it, counted after decoding when it decodes the body, and ends the
request there. An error or redirect body is held to the same limit. No
check is added, and no rule, weight or grade boundary moves. A result
changes only for a file past its limit, and for a gzip, deflate or br
Lottie file that decodes to more than 4 MiB and at most 16 MiB, which
failed before and is now read and scored. The Fetch bounds entry below
describes these reads before the limits: the byte limits it lists as not
changed are the ones this entry sets.

### Fixed (read limits)

- **The MCP route holds each URL it reads for itself to a byte limit.**
  The `url` of `designesy_motion_score` is held to 16 MiB. Two public
  Lottie files measured 8,873,709 bytes (lottie-ios
  `Tests/Samples/Issues/issue_1403.json`, which embeds images) and
  4,713,147 bytes (lottie-web `test/animations/monster.json`, vector only).
  The `url` of `designesy_tokens_score`, and the seven documents the
  read-only tools read from this site (the catalog, the contract, the
  design review kit, SKILL.md, agent.json, llms.txt and llms-full.txt), are
  held to 4 MiB. The largest token files measured are 1,674,878 bytes
  (`@primer/primitives` 11.10.0,
  `dist/styleLint/functional/themes/light.json`) and 1,039,520 bytes
  (`@adobe/spectrum-tokens` 15.6.0, `dist/json/variables.json`), and the
  largest of the seven documents measured 100,907 bytes
  (`/contracts/design-system.json`; the other six 6,821 to 34,049 bytes).
  Each size was measured with no content coding on 2026-10-25. An ok
  response past its limit fails the tool, in its existing error shape,
  with `Fetch failed: the response is over the 16 MiB read limit` (`4 MiB`
  for the others). The status is checked first, so a 404 with a large body
  still fails with `Fetch failed: 404 Not Found` (followed by `for <url>`
  in the read-only tools). Before, the route set no limit: a body sent
  with no content coding was held whole however long it was (a 17 MiB
  Lottie file and a 5 MiB token file were read and scored), and a gzip,
  deflate or br body that decoded past the URL guard's 4 MiB default
  failed with `content decoding failed (gzip): the decoded body is over
  4194304 bytes`, which names no limit. A gzip, deflate or br Lottie file
  that decodes to more than 4 MiB and at most 16 MiB is now read and
  scored.
- **Each readiness probe holds 4 MiB.** Every probe (the page scanned, the
  token file paths, llms.txt, agent.json, DESIGN.md, the component schema
  paths and r07's fallback to `/open.json` and agent.json, sitemap.xml and
  robots.txt) and r04's read of a tools/list answer are held to 4 MiB, for
  the token files and documents measured above. A scan of this site reads
  its home page too. Measured with no content coding at 16:41 -04:00 on
  2026-10-25, after #396 was deployed and before this entry was, the home
  page held 392,045 bytes, and the largest of the 94 pages in the sitemap,
  `/changelog`, 466,664 bytes; a deploy can change both sizes. A file past
  the limit is not read: its check reports WARN, with the detail `<file> is
  larger than the 4 MiB read limit and was not read`. The file is named as
  `Token file at <url>` (r01 and r06), `llms.txt at <url>` (r02),
  `agent.json at <url>` (r03), `The tools/list answer from /api/mcp` (r04),
  `DESIGN.md at <url>` (r05), `Component schema at <url>` or the fallback's
  URL (r07), `Sitemap at <url>` (r08), `robots.txt at <url>` (r09) and `The
  page at <url>` (r10). A check that tries several paths stops at the first
  one that answers ok past the limit. A 404 is still not found: the checks
  that need an ok response test it first, and r04 still reports the status
  of a response that is not ok. r10 reads the page's body whatever its
  status, as before, so a page past the limit is WARN for any status.
  Before, a body sent with no content coding was read whole and judged (a
  5 MiB llms.txt, sitemap.xml, home page and tools/list answer each passed),
  and a gzip, deflate or br body that decoded past 4 MiB failed its read:
  r02 and r08 reported FAIL as not found, r04 reported FAIL (`No MCP
  endpoint detected at /api/mcp`), and a page scanned that did so failed the
  whole scan (HTTP 502, `Could not fetch the target URL`).
- **An error or redirect body is held to the same limit.** The URL guard
  keeps a 3xx, 4xx or 5xx body raw, undecoded, up to the read's limit and
  one byte past it, then ends the request. Before, these reads passed no
  limit, so such a body was received whole: a 500 whose body is 20 MiB
  arrived in full (20,971,520 bytes) before its status was reported, and a
  302's 20 MiB body before the next hop was requested. Now at most one 64
  KiB socket read past the read's limit arrives, the request is destroyed,
  and the next hop follows. Of such a 20 MiB body, a read with a 4 MiB
  limit received 4,259,833 bytes, and `designesy_motion_score`, whose limit
  is 16 MiB, received 16,842,745 of a 500 (Node 24.15.0 on Windows). The
  MCP tools' errors are as before: `designesy_tokens_score` and
  `designesy_motion_score` still fail with `Fetch failed: 500 Internal
  Server Error`. So are the readiness checks that need an ok response: r02
  still reports an llms.txt that answers 500 as not found. The 302 is still
  followed to the file it names. r10, which reads the page scanned whatever
  its status, is now WARN for an error page past the limit, which it read
  whole and judged before.
- **A body is read once, and decoded as before.** Each read takes the
  body's chunks as the URL guard hands them over, with no copy, compares
  their length with its limit, and gives a body within it to a Response,
  whose `text()` decodes it. In the MCP route and the readiness route the
  text is the one `res.text()` gave for the same bytes, so `JSON.parse` of
  it gives what `res.json()` gave, its error message included, and a token
  file that starts with two UTF-8 byte order marks is read as before (on
  Node 24.15.0, `res.text()` drops both). A body within its limit is held
  as two copies of its bytes while its text is made, and the text is held
  besides them, as with `res.text()`. Measured on Node 24.15.0 with a
  16 MiB body in a Response built as the URL guard builds one, with this
  read and with `res.text()` alike: ArrayBuffer memory went from 16 MiB to
  32 MiB as the text was read, and the 16 MiB text was held outside it.
- **A readiness result cached before this change is not served.** The
  readiness route keeps each result for 24 h, keyed by
  `designesy-readiness` and the URL. A result cached before could be wrong
  for a site with a file past the limit: a compressed file that decoded
  past 4 MiB was reported as not found, and a file sent with no content
  coding was judged from a body past the limit. The key gains a second
  part, `read-limit-4mib`, so each URL is scanned again on its first
  request after the deploy. Next.js 16.4.2 also puts the cached function's
  source in the key, and this change edits that function, so on that
  version no result cached before would be read under the old key either;
  the new part keeps that true whatever the framework does with the source.
- **A report cached before this change is not served.** `/api/report`
  keeps each report for 24 h, keyed by `designesy-report` and the URL, and
  a report holds the readiness result it was made with: its readiness
  part, the readiness checks among its checks, and the composite score.
  The function it caches is unchanged, so its source in the key did not
  keep an older report from being served: for a site with a file past the
  limit, its readiness part would have shown the verdicts from before the
  limit until 24 h after it was cached, and once more, to the request that
  starts the new run. The key gains the same second part,
  `read-limit-4mib`, so each URL is reported again on its first request
  after the deploy.

### Not changed (read limits)

- The seven tools that call the site's own API (score, drift, readiness,
  guardrails, monitor, compare and report). Those calls are not made
  through the URL guard and have no byte limit of their own, as before.
  `designesy_readiness_score` and `designesy_report` return the readiness
  and report routes' results, so for a site with a file past the limit
  they show its WARN.
- How a request is sent and how long a quiet server is waited for. The URL
  guard still sends no request body, so r04's tools/list POST reaches an
  endpoint with an empty body, as before. The MCP route's reads still pass
  a 15 s idle timeout. Every other read that passes a signal of its own
  still gets no idle timeout from the URL guard: Node's agent gives its
  socket a 5 s idle timeout, and the URL guard ends the read when that
  fires, as before.
- The MCP route's 5-minute cache. It keeps a document only once it has
  been read whole, and the seven documents measured 100,907 bytes or less,
  so nothing it holds is past a limit.
- Every result for a file within its limit, except a gzip, deflate or br
  Lottie file that decodes to more than 4 MiB and at most 16 MiB (above).
  A file of exactly the limit is read whole, and the ten readiness checks
  of a small site, and of a site with none of the files, match those from
  before the limit, detail for detail.
- The score, drift, guardrails, monitor and compare routes and their caps
  (8 MiB of HTML, 4 MiB of one stylesheet and 16 MiB of stylesheets in
  all; the score route also 16 MiB of a `/DESIGN.md`).
- The PyPI server's `designesy_tokens_score` and `designesy_motion_score`,
  which read the URL themselves.
- The readiness contract (0.1.1), its weights (PASS 1, WARN 0.5, FAIL 0)
  and its grade boundaries. Its check list gives no WARN for r02, r03, r05
  and r08. r02, r05 and r08 can now WARN, for a file past the limit only;
  r03, which already could for missing fields, can also for a file past
  the limit.
- Package versions. `@designesy/score` stays 0.9.3 and designesy-mcp
  1.13.10, the hosted `/api/mcp` still reports 1.13.10, and nothing is
  published.

### Gates (read limits)

- `check-fetch-bounds.mjs` runs 53 cases (14 before these limits), in 20.13
  to 25.13 s over 7 runs, with other work keeping the CPU busy (sampled at
  100%; the gate as it was with 48 cases took 20.31 to 21.08 s over 3 runs
  there), in the build and in CI after Fetch layer as before.
  `designesy_tokens_score` and `designesy_llms_txt` (4 MiB) and
  `designesy_motion_score` (16 MiB) each fail on a body 1 MiB past the limit
  with the message above, sent with no content coding (with and without a
  content-length) and as gzip that decodes past it. For each body sent with
  no content coding, at most one 64 KiB socket read past the limit reached
  the client (4,259,833 and 4,259,840 of 5,242,880 bytes; 16,842,745 and
  16,842,752 of 17,825,792), the request was destroyed and the server had
  not finished sending. A token file reached through a 302 and 1 MiB past
  the limit fails the same way, and its read stops at the limit on the URL
  it lands on (4,259,833 of 5,242,880 bytes). A deflate (zlib-wrapped and
  raw) or br token file that decodes to one byte past 4 MiB fails naming the
  limit. `designesy_motion_score` reads a gzip Lottie file that decodes to
  exactly 16 MiB, also through a 302, and a deflate one and a br one that
  each decode to exactly 16 MiB, and fails on a br one that decodes to one
  byte past it. Each limit counts bytes: a token file and an llms.txt of
  three-byte UTF-8 characters, 1 MiB past the 4 MiB limit, whose text holds
  about a third as many characters as they have bytes (1,747,768 for the
  5,242,880 byte token file), fail in `designesy_tokens_score` and
  `designesy_llms_txt` naming the limit, and an llms.txt (r02) and a
  tools/list answer (r04) of such characters are WARN with the detail above;
  each read stops at the limit. An llms.txt (r02), a sitemap.xml (r08) and a
  home page (r10), each 1 MiB past the limit with no content coding and as
  gzip, a home page that answers 404 with such a body, a tools/list answer
  past the limit (r04, both ways), and an llms.txt reached through a 302 and
  past the limit, whose read stops at the limit on the URL it lands on
  (4,259,833 bytes), are WARN with the detail above. On a site where every
  file is past the limit, all ten checks are WARN (score 50, F), and an
  `/open.json` past the limit is r07 WARN. A file past the limit at a later
  path of a check's list, with each path before it answering 404, is WARN
  naming that path: the second path of each list (r01, r02, r03, r05, r06
  and r07), the third (r01, r06 and r07), the fourth (r01 and r06) and the
  second path of r07's fallback; for each such file that one check reads,
  4,259,833 of 5,242,880 bytes reached the client. Two source cases require
  each `safeFetch` call's limit, in the MCP route and in the readiness
  route.
- Error and redirect bodies: `designesy_tokens_score` on a 500 whose body
  is 20 MiB fails with `Fetch failed: 500 Internal Server Error`, and
  readiness r02 on an llms.txt that answers 500 with such a body is not
  found; in each, 4,259,833 of 20,971,520 bytes reached the client and the
  server had not finished. `designesy_motion_score` on such a 500 fails
  the same way, and 16,842,745 of its 20,971,520 bytes reached the client,
  for its 16 MiB limit. A 302 whose body is 20 MiB, read by
  `designesy_tokens_score` and by readiness r02, leads to the next hop
  once 4,259,833 bytes of it have reached the client (the server had
  written 4,521,984 and had not finished as the next request arrived), and
  the file it lands on is read. A source case requires `read-limit-4mib`
  in the readiness and report cache keys.
- Controls: a file of exactly each limit is read whole, and so are a gzip
  llms.txt that decodes to exactly 4 MiB, a deflate (both kinds) or br token
  file that decodes to exactly 4 MiB, and a token file and an llms.txt of
  three-byte characters of exactly 4 MiB (r02 PASS, giving the length of its
  text, 1,398,134 characters); a 404 whose body is past the limit still
  fails as `Fetch failed: 404` in the three tools, and in readiness r02, r08
  and r09 are FAIL and r04 is WARN with HTTP 404, as before; a 302 with no
  Location whose body is a token file or a Lottie file still fails as `Fetch
  failed: 302 Found` in `designesy_tokens_score` and
  `designesy_motion_score`; a body that is not JSON fails with JSON.parse's
  own message; a token file that starts with two UTF-8 byte order marks is
  read as `res.json()` reads it, and readiness reads an llms.txt that starts
  with two and holds bytes that are not UTF-8 as `resp.text()` reads it; a
  small site and a site with none of the files score as before, detail for
  detail.
- Run against the site from before the read limits (main at #396, e7d27b52),
  27 of the 53 cases fail (24 rule cases and the three source cases) and
  every control holds. With the URL guard changed to drop the limit after a
  redirect's first hop, the three redirect cases fail; with it changed to
  hold only a 2xx body to the limit, the five error and redirect body cases
  and the r10 case fail. With the MCP route's read changed to compare the
  length of its text with the limit, in place of the bytes held, the MCP
  three-byte case fails: the token file fails with JSON.parse's message for
  the cut body, and `designesy_llms_txt` returns the cut document. With the
  readiness route's two reads changed the same way, the readiness three-byte
  case fails: r02 is PASS, judged from the cut body, and r04 is WARN as an
  endpoint that gave no tool list. With the MCP route's read changed to
  report the status only for a 4xx or 5xx, the 302 control fails: each tool
  scores the file the 302 carries. With the readiness route changed so that
  a check stops only at the first path of its list, the later-path case
  fails; with r09 changed to report a robots.txt past the limit whatever its
  status, the 404 control fails. Measured on Node 24.15.0 on Windows, with a
  peak of about 0.5 to 0.6 GiB of memory (maxRSS at exit; it moves from run
  to run). CI runs Node 22 on Linux, where the byte counts and times above
  were not measured.
- The gate exits 1 and prints the error when it throws before its first
  case runs (a module that cannot be loaded, say). Before, it printed
  nothing and exited 0.

**fast-uri 3.1.9 in the stylelint plugin's development install** (the
plugin's lockfile and the `overrides` pin in its package.json, and an
unused fast-uri pin in the site's package.json; no version moves). The plugin's published code does not change. Of the files it
publishes, only package.json changes, in its `overrides` field. npm reads
that field only from the root package.json of the project it installs, so
the pin applies to the plugin's own development install and to no project
that installs the plugin.

### Security (fast-uri 3.1.9)

- **fast-uri moves from 3.1.8 to 3.1.9.** The plugin's development install
  pulls it in through stylelint 16.26.1, table 6.9.0 and ajv 8.20.0, which
  asks for `^3.0.1`. GitHub's advisory database lists 3.1.9 as the first
  3.x release that fixes GHSA-w74x-v6f9-j3xg and GHSA-wjr9-j795-jxcr
  (moderate) and GHSA-xhq7-xmqj-769h and GHSA-333x-w4r6-6crp (low). For
  three of them the affected 3.x range starts at 3.0.0, and for
  GHSA-wjr9-j795-jxcr it starts at 3.1.3. All four include 3.1.8.
- **The `overrides` pin moves with the lockfile.** The plugin's package.json
  pins fast-uri to an exact version, and `npm ci` refuses a lockfile that
  holds 3.1.9 while the pin says 3.1.8, with the error
  `Missing: fast-uri@3.1.8 from lock file`. In the lockfile only fast-uri's
  version, resolved URL and integrity change. No other package moves.
- The lockfile serves the plugin's own development install and its CI job.
  The published package declares no dependencies, and a project that
  installs it resolves stylelint's dependencies through its own lockfile.
- **The site's unused fast-uri pin is removed.** apps/site/package.json
  pinned fast-uri to 3.1.6, which is inside the affected range of all four
  advisories, while nothing the site installs depends on fast-uri:
  apps/site/package-lock.json has no fast-uri entry. Without the pin,
  `npm install --package-lock-only --ignore-scripts` leaves that lockfile
  byte for byte the same. The pin installed nothing, and would have
  brought in 3.1.6 if a later dependency asked for fast-uri.

### Gates (fast-uri 3.1.9)

- In packages/stylelint-plugin-dtcg-tokens with npm 11.12.1 on Node
  24.15.0, on main and on this branch: `npm ci` installs 120 packages on
  both. `npm audit` reports 2 moderate vulnerabilities on main (fast-uri,
  and ajv through it) and 0 on this branch. `npm test` passes 68 of 68
  tests on both.
- In apps/site on this branch: `npm ci` exits 0 and `npm ls fast-uri`
  lists nothing.

**Fetch bounds: a finished read lets go of its signal, every URL the MCP
route reads for itself ends at 15 s, and the URL guard copies a body fewer
times** (the site: its URL guard and the hosted MCP route; no version
moves). Three changes to how the site's server reads a URL, a new gate that
runs them against a local server, and stricter status cases in the
fetch-layer gate. No check is added, and no rule, weight, ceiling or score
moves.

### Fixed (fetch bounds)

- **A read removes its abort listener once it settles.** The URL guard added
  a listener to the caller's signal for each hop of a read and left it there
  once the read had resolved or failed. Node keeps an `AbortSignal.timeout`
  that has a listener alive until its timer fires, so the listener kept the
  read's request and the body it read in memory until then. Readiness r04
  (an 8 s `AbortSignal.timeout`) and the MCP route's reads (below) pass such
  a signal. A read now removes the listener as it resolves, as it fails, and
  when its request errors. An abort ends a read as before.
- **Every URL the MCP route reads for itself ends at 15 s.** The `url` of
  `designesy_tokens_score` and `designesy_motion_score`, and the designesy.org
  documents the seven read-only tools serve, were read with no signal. The
  URL guard's own 15 s timeout fires only when the socket goes quiet, so a
  server sending one byte a second kept a call open with nothing to end it
  before the function's 300 s limit (`maxDuration` in `vercel.json`). Each
  read now ends 15 s after it starts, DNS checks and redirects included,
  with the error `Fetch timed out after 15 s`, and a read that takes longer
  in all fails even while its server keeps sending. A timeout is told by the
  read's own signal or the abort's name, never by the words of an error.
  With a signal and no idle timeout of its own, the read's socket keeps the
  idle timeout Node's global agent gives it, 5 s on Node 24.15.0, and the
  URL guard ends the read with `SSRF guard: fetch timeout` once that fires,
  so these reads also pass the URL guard a 15 s idle timeout: a server that
  pauses, or stops answering, is waited for as long as before. Each tool
  keeps its result and error shapes.
- **The URL guard copies a body fewer times.** The guard joined a body's
  chunks with `Buffer.concat` and built the Response from those bytes, and a
  Response copies bytes it is given: in Node 24, one built from an 8 MiB
  Buffer holds 16 MiB after a GC. The guard now joins the chunks once, into
  a buffer of the body's own size, and gives the Response a byte stream
  that hands a reader that buffer itself. Measured on Node 24.15.0 with one
  identity read whose cap is the body's size, the peak with the score
  route's reader falls from 16 to 8 MiB for a 4 MiB body and from 32 to
  16 MiB for an 8 MiB body, and with an `arrayBuffer()` read from 16 to
  12 MiB and from 32 to 24 MiB. A caller that keeps the Response after the
  score route's reader has read it no longer holds a copy of the body
  beside the text. Once the caller lets the Response go, both versions hold
  only the text. A reader sees the Response as before: `clone()` and
  `tee()` give each branch its own chunk, and a BYOB reader works.

### Not changed (fetch bounds)

- The engine, its checks, their rules, weights and ceilings, and every score.
- Byte limits. The MCP and readiness reads still set none of their own, so
  a 2xx body sent without a content coding is read whole within the
  deadline and a 2xx gzip, deflate or brotli body is refused past engine
  1.5.4's 4 MiB decoded. An error body is held whole and undecoded, and a
  redirect's body is received in full before the next hop is requested.
- The seven tools that call the site's own API (score, drift, readiness,
  guardrails, monitor, compare and report). Those calls are not made through
  the URL guard and have no deadline of their own, as before.
- Every other read that passes a signal of its own still sets no idle
  timeout in the URL guard, so its socket keeps the agent's 5 s idle
  timeout, and the URL guard ends the read once its server has been quiet
  that long, as before.
- Package versions. `@designesy/score` stays 0.9.3 and designesy-mcp
  1.13.10, the hosted `/api/mcp` still reports 1.13.10, and nothing is
  published.

### Gates (fetch bounds)

- `check-fetch-bounds.mjs` (new, in the build and in CI after Fetch layer)
  runs the real URL guard and MCP route against a local server, 14 cases in
  about 16 s. A 10 MiB body read with `maxBodyBytes` 1 MiB comes back as its
  first 1 MiB + 1 bytes, with the request destroyed before the server has
  sent it all, and a body of exactly the cap comes back whole. A reader's
  chunk holds only its own bytes. A caller's 3 s signal ends a read of a
  server sending one byte a second. No listener is left on the signal after
  eight kinds of read: whole, cut at the cap, redirected, failed, a 999
  status, gzip, corrupt gzip, and cut by a shared budget. Against a server
  sending one byte a second, `designesy_tokens_score`,
  `designesy_motion_score` and `designesy_llms_txt` each end at 15 s. The
  route's only `safeFetch` call is the one that passes the deadline, two
  tools still read a server that answers, and `designesy_tokens_score`
  still reads a token file whose server is quiet for 8 s before it answers.
  The last case fails on any uncaught exception or unhandled rejection.
- `check-fetch-layer.mjs`: the 204, 205 and 304 cases also require a null
  body within 1 s. A new case sends a 999 status and holds the connection
  open: the read must reject with `InvalidStatusError` within 2 s, before
  its 5 s signal, and the connection must close. An unhandled rejection is
  recorded against the case that is running, under any
  `--unhandled-rejections` mode. Before, a case that left one passed under
  `warn`, `warn-with-error-code` or `none`. The gate has 54 cases. Run
  against main before engine 1.5.4 with `--flip`, the 48 rule cases fail and
  the six controls hold; one rule case fails there only because
  `app/lib/page-fetch.ts` does not exist yet.
- `check-own-contract.mjs` checks the message for a 257 KB contract read
  whole ("This contract is 257 KB. Scoring reads contracts up to 256 KB.
  Remove unused tokens or score part of it."), where it checked only the
  413.

**`designesy_guardrails` writes dimensions in the DTCG 2025.10 form** (the
hosted `/api/guardrails`, which the hosted and the PyPI `designesy_guardrails`
both call; no engine, npm or PyPI release). The token file it emits wrote
each dimension, and each shadow's four lengths, as a string (`"4px"`,
`"0px"`). A 2025.10 dimension is `{ value, unit }` with `px` or `rem` (Format
Module 8.2), so the format's JSON Schema rejected those tokens. Tokens
contract 0.1.3 WARNs on the dimension tokens in t08 and t10; it does not read
a shadow's lengths, so strings there did not lower the score.

Caveat: `@designesy/stylelint-plugin-dtcg-tokens` 0.2.2, the version on
npm, reads a `{ value, unit }` dimension as no CSS value, so with this
token file its `no-magic-number` rule still flags a length such as `8px`
but neither fixes it nor names a token. The plugin's source in this
repository now reads the object form (its CHANGELOG, Unreleased); npm
users get that from the first plugin release after 0.2.2.

Caveat: the plugin matches a CSS length to a token by its text, and this
token file writes each number as JavaScript prints it (`1.50` as `1.5`,
`.75` as `0.75`). Where a site's `:root` and its rules both write
`1.50rem`, `4.0px` or `010px`, the plugin mapped those spellings with the
string form; with this file and the plugin's source here it maps `1.5rem`,
`4px` and `10px` instead (and `0.75rem` to a token written `.75rem`). Two
tokens that hold one length in different spellings, such as `1rem` and
`1.0rem`, now read the same. Where both are in the group a property
expects (two `--space-*` tokens for `padding`), `no-magic-number` reports
`1rem` as ambiguous and leaves it as written, where it used to fix it to
the token that held `1rem`; where only one of them is, `1rem` maps to that
one. All 88 dimension strings the previous emitter wrote for the pages
www.designesy.org served on 2026-10-21 were already written as JavaScript
prints their numbers.

### Fixed (guardrails)

- **Dimensions and shadow lengths are `{ value, unit }`.** `"4px"` is now
  `{ "value": 4, "unit": "px" }`, a unitless `0` on a length name is
  `{ "value": 0, "unit": "px" }`, and a shadow's `offsetX`, `offsetY`, `blur`
  and `spread` take the same form. A length in any other unit (`em`, `%`,
  `vw`, `pt`) is not converted and stays verbatim in
  `$extensions.designesy.css`, as before. A relative unit's size depends on an
  element, a font or a viewport the file does not describe. Of the absolute
  units, `in` and `pc` convert to px exactly, but `pt`, `cm`, `mm` and `Q`
  mostly do not (`1pt` is 1.333...px); all of them are kept as written, so
  every unit other than px and rem follows one rule.
- On the test site in `apps/site/scripts/fixtures/mcp-accuracy.json` the
  emitted file scores 100 (A) on both servers, where it scored 89 (B). Checked
  against the official 2025.10 JSON Schema, 1 of its 23 tokens fails, where 8
  did: `{muted.$root}`, an alias to a group's `$root` token, which the format
  allows and the schema's reference pattern rejects
  ([design-tokens/community-group#448](https://github.com/design-tokens/community-group/issues/448)).
- On the pages www.designesy.org served on 2026-10-21 the emitted file
  scores 100, where it scored 89: t08 reported 89 of 89 dimension tokens not
  in `{ value, unit }` form (88 legacy strings, and `grid.gutter`, an alias,
  `{space.16}`, to one of them), and t10 counted the 88 strings. The full
  result, as the tool returns it, grows from 122,763 to 133,479 characters.
- `/export/dtcg` takes the shadow objects from the shared parser
  (`apps/site/app/lib/dtcg.ts`) as they are. Its output is unchanged, byte for
  byte.
- **A result cached before the deploy is not served.** The hosted route keeps
  each URL's result for 24 hours (`unstable_cache`, `revalidate: 86400`). Its
  cache key now has a second part naming the result's format,
  `dtcg-objects-1`, so the first request for each URL after the deploy
  computes a new result. The rest of the key, the name
  `designesy-guardrails` and the cached function's source text, need not
  change when only the token file does, and `/api/admin/purge` clears the
  `score` tag only; without the new part, a result cached in the string form
  could have been served until it was 24 hours old, and after that until a
  background refresh replaced it.

### Gates (guardrails)

- `scripts/check-mcp-accuracy.js` (guardrails-dtcg) fails on a dimension or a
  shadow length that is not `{ value, unit }` in px or rem, and on any WARN
  from the tokens validator, where it failed only on a FAIL. It also probes
  what the test site does not hold: a unitless 0 on a length name must
  become 0px, and a unitless 4 there must stay a number; lengths in em, %,
  vw and pt on their own, and a shadow with an em length, must stay CSS;
  and `parseDimension` must not type `2em`, `50%`, `10vw`, `12pt` or a
  unitless `1`. Run against the previous emitter, guardrails-dtcg reports 6
  findings.
- `guardrails-emitted.json` and its golden row are regenerated, and
  `test/test_tokens_score.py` scores that file itself and expects no WARN and
  no FAIL, where it read the golden for no FAIL.

**Engine 1.5.4: the engine reads the page the site served, decoded** (the
site; npm `@designesy/score` 0.9.3 runs engine 1.5.2 until its next release,
and the PyPI offline engine follows in the next designesy-mcp release). Three
defects in how a page and its stylesheets were fetched are fixed in every copy
of the fetch code: the score route (universal and own-contract mode), the
drift, guardrails, monitor and compare routes, the npm engine and the Python
offline engine. No check is added, and no rule, weight or ceiling moves. A
score moves only for a page reached through a redirect or a fallback address,
served compressed, or linking a stylesheet with its href first; in the npm
engine, also for a page linking a stylesheet that answers with an error; in
the drift, guardrails, monitor and compare routes, also for a page past the
score route's byte caps.

### Fixed (engine 1.5.4)

- **A stylesheet href resolves against the URL that answered.** It resolved
  against the URL the engine was asked to score. A page reached through a
  redirect, or through the `www.` or `http://` candidate when the address
  given did not answer, had a relative href such as `/assets/site.css`
  fetched from the host it was not served from, which can answer with an
  HTML page that was then read as CSS. The base is now the URL of the
  response that was read, after every redirect, as a browser resolves it.
- **A compressed body is decoded.** A body sent with `Content-Encoding`
  gzip (or x-gzip), deflate (zlib-wrapped or raw) or br was read as its
  compressed bytes, whether the request asked for it or not, so its CSS or
  HTML never reached the checks. It is now decoded before it is read. The
  hosted routes and the npm engine ask for the page, its stylesheets and,
  where they read it, `/DESIGN.md` with `Accept-Encoding: gzip, deflate,
  br`: with no
  `Accept-Encoding` a server may choose any coding (RFC 9110 section
  12.5.3), including ones the engine cannot decode. The Python offline
  engine still asks for identity and decodes gzip and deflate with the
  standard library. A label no registry defines (`none`, `utf-8`) leaves
  a body as it was sent, as identity does and as a browser reads it.
- **Decoding is bounded, for one read and for a page.** What a read holds
  is counted as it arrives, decoded or not, so neither one body a few
  kilobytes long on the wire nor many of them can expand past what the
  engine reads. In the score route a read is held to its own byte cap
  (8 MiB of HTML, 4 MiB of one stylesheet, 16 MiB of a `/DESIGN.md`), and a
  page's stylesheets, asked for at once, share one 16 MiB budget and decode
  at most eight at a time (a br decoder keeps a window of up to 16 MiB
  however little it emits); a read that reaches a cap still says so
  (`DOCUMENT_CAP:` in contract mode). The drift, guardrails, monitor and
  compare routes read a page with the same caps and budget, and ask for no
  more stylesheets once it is spent. A
  linked contract is decoded at most one byte past its 256 KB limit, and a
  larger one is `contract_too_large` (413) however it was sent. A read
  that sets no cap of its own fails past 4 MiB decoded (the readiness reads
  and the URLs the MCP route reads for itself set none until Read limits,
  above). The npm engine and the Python offline engine fail a body past
  16 MiB decoded, and a page's stylesheets decode no more than 16 MiB
  between them: a compressed sheet past what is left is left out.
- **A body that does not decode is not read.** A corrupt or truncated
  stream, a registered coding the engine does not decode (zstd or
  compress, say), or more than one coding is a failed read: a page that
  does not decode is unreachable with reason `network`, and a stylesheet
  that does not decode is left out and not counted as fetched. The hosted
  transport decodes only a 2xx body, and the npm engine only a body below
  status 400 (the bodies it reads), so an error page keeps its status: a
  404 stays `http_error`. br is not decoded by the Python offline engine,
  whose standard library has no br decoder, and a coding sent on two
  header lines counts as two codings there, as in the other copies. When a
  coded stream ends before its response does (bytes after it, or a
  connection held open), the decoded body is read and the connection is
  closed.
- **A `<link>` with its href before `rel=stylesheet` is read.**
  `<link href="/a.css" rel="stylesheet">` was skipped, because the pattern
  needed rel first. A tag that writes rel first is read exactly as before.
- **The npm engine leaves out a stylesheet that answers with an error.** A
  404 or 500 sheet's body (an HTML page, or compressed bytes it does not
  decode) was added to the CSS. It is left out, as the hosted route leaves
  it out.
- The drift, guardrails, monitor and compare routes held four identical
  copies of the page fetch. They now share one, `app/lib/page-fetch.ts`,
  with the score route's scanners.
- A 204, 205 or 304 answer made the hosted transport throw an uncaught
  error inside its socket handler (a `Response` with a non-null body), and
  the read stayed open until its timeout. It now resolves with no body. A
  status a `Response` cannot carry (outside 200 to 599, such as 999) threw
  the same way; it is now an `http_error` with that status at once, and a
  stylesheet that answers with one is left out without holding the others.
- A read that times out is told from one that fails by the read's own
  abort, never by the words of an error, which can carry text the server
  sent.

### Not changed (engine 1.5.4)

- The subject of a score is the URL given: scope detection, the result's
  URL and the `/DESIGN.md` probe use it, not the URL a redirect led to.
- `<base href>` and unquoted hrefs are still not read.
- The checks, their rules, weights and ceilings, and the response shapes.
- Package versions. `@designesy/score` stays 0.9.3 and designesy-mcp
  1.13.10; nothing is published.

### Gates (engine 1.5.4)

- `check-fetch-layer.mjs` (new, in the build and in CI after Score read
  bounds) runs the real routes and URL guard against a local server on
  `*.example.test` hosts with bodies built at run time: the transport (each
  coding, the caps, a shared budget and its decoders, a decompression bomb,
  each refusal, an unregistered label, a stream that ends before its
  response, a 999 status, the null-body statuses), `POST /api/score` in
  universal and own-contract mode (60 compressed stylesheets at once, with
  the bytes the decoders produce and the decoders open at once counted),
  the four other routes, and the shared link scanner. Run
  against main's source with `--flip`, every rule case fails and every
  control holds.
- `packages/score/test/engine-1-5-4.test.mjs`: 12 rule tests that fail on
  main's package engine (1.5.2 in `@designesy/score` 0.9.3) and 5 controls
  that pass on both.
- `linear-scan` (TypeScript and Python) holds the link scanner to the
  pattern with both orders, on 10,000 generated inputs, and, on every
  fixture page, to the 1.5.1 pattern: no fixture page writes href first.
  The Python offline engine gains 15 fetch-layer tests.
- The corpus, the offline golden and the contract-page records change only
  in their version fields (and `retrieved_at`).

**Monitor contract 0.1.5: monitor alert email is retired, and scores move.**
`/api/monitor` sends no email under any setting; alerts come back in the result
(`alerts[]`), as `/monitor` shows them. m10 is no longer scored, so a stable
site moves from 90 (A) to 89 (B) on its third run or later.

### Removed

- **Monitor alert email.** The send code, `app/lib/monitor-email.ts`, the `resend`
  import and the `resend` dependency are gone from apps/site, so no setting can
  make `/api/monitor` send mail, `MONITOR_EMAIL_ENABLED=true` included. Nothing
  in the site reads that variable now. The Continuity waitlist still sends its
  notices through Resend's HTTP API with `RESEND_API_KEY`, unchanged.
- `emailAlert` is gone from the monitor result, and with it the one-hour
  cooldown and the address check.

### Changed

- **m10 is N/A on every run and is not scored.** Its detail says alerts are
  returned in the response and email delivery was retired; the ids m01 to m10
  stay. m10 passed on every run unless a send was tried and failed, so leaving
  it out takes a PASS out of the score: a stable site moves from 90 (A) to 89
  (B) on its third run or later and from 95 to 94 on its second; a first run
  stays at 100.
- **An `email` field is accepted and ignored.** An address, `5` or `null` returns
  200, and no address appears in the result. designesy-mcp 1.13.10 and earlier
  forward `email` when given; the field has no effect, so they keep working.
- **`/monitor` has no email field.** It sends no address, and on load it removes
  an address an earlier version saved in the browser (`designesy:monitor-email`).
  Its formula reads `÷ scored checks` (it said `÷ 10`, which a SKIP made wrong),
  m10 is labelled "Alert email", and the engine bar has no email field type.
  When the engine refuses the runs the browser stored for a URL (a 400 naming
  `history`, or a 413), the error offers "Clear this history", since every
  later run of that URL would send the same runs.
- **The hosted `designesy_monitor_score` is read-only.** `readOnlyHint` and
  `idempotentHint` are true, and its title is "Monitor drift over time". The
  handler forwards no `email`; the parameter is described as deprecated and
  ignored. Its `history` argument takes the route's schema, so a SKIP check is
  accepted, the same bounds apply, and a run needs only the fields the checks
  read (it required every field). Its description listed m01 as "schedule
  registered" (m01's name until 0.1.2) and said results are cached ~24h per
  URL; it now says "history supplied" and that the cache is per URL and history.
- The monitor contract (0.1.5) rewrites `alert_delivery`, the m10 row, the
  scoring line and the email open question; `/changelog` has the entry, and
  `/docs/mcp`, `/contracts/monitor`, `/monitor` and both READMEs follow. The repo
  README says all 17 tools are read-only.
- `apps/site/.env.example` drops `MONITOR_EMAIL_ENABLED` and says the Resend key
  is for waitlist notices only.

### Fixed

- **A malformed request is a 400 that names the field.** `app/lib/monitor-history.ts`
  holds one bounds-only schema, which the route and the hosted tool share: types,
  a score from 0 to 100, a grade from A to F, drift check ids d01 to d12, PASS,
  FAIL, WARN or SKIP, string lengths, at most 12 checks a run and at most 1000
  runs. It does not recompute a run's score from its checks, so runs stored by an
  earlier engine stay valid. Only what a check reads is required: each run's
  `score`, `tokensExtracted` and `checks`, and each check's `id` and `status`.
  The `timestamp`, `grade`, `item`, `category` and `detail` are checked when
  present, so a run trimmed to the required fields is still answered. Each
  array's length is checked before its elements, and parsing stops at the
  first run that fails, so a refused body carries the issues of one run at
  most. A body over 512 KB is a 413 and is never held whole: a Content-Length
  past the limit is refused before the body is read, and any other body stops
  being read at the first chunk past it. Before, an `email` such as `5`, a
  `url` such as `5`, a body of `null` and `history: [{}]` crashed the route,
  and a non-numeric `score` such as `"x"` made the m03, m04 and m07 deltas
  NaN. A `history` that is a string, a number, a boolean or an object was read
  as no history; it is now a 400. `null` still means no history.

### Tests

- `check-mcp-accuracy`'s `monitor-no-mail` replaces `monitor-mail-off`: with
  `MONITOR_EMAIL_ENABLED="true"`, a Resend key set and Resend's API answered
  inside the harness, a run that raises an alert sends nothing; an `email` given
  as an address, `5` or `null` returns 200 with no address in the result; m10 is
  SKIP and the score leaves it out; the hosted handler posts no `email`, is
  annotated read-only and takes the route's history schema; each malformed
  request is a 400 naming its field, and the schema builds at most 64 issues
  for it, among them a run of 30,000 empty checks and a 512 KB history of empty
  runs; a run trimmed to the fields the checks read and a `null` history
  return 200; and a 600 KB body, or a Content-Length past 512 KB, is a 413. The
  route harness no longer stubs the `resend` module.

**designesy-mcp, next release: `designesy_monitor_score` is read-only** (PyPI
and the MCP registry; not yet released). Until then, designesy-mcp 1.13.10
forwards `email` to `/api/monitor`, which ignores it.

### Changed (designesy-mcp, next release)

- `designesy_monitor_score` forwards no `email`; the parameter stays in the
  schema, described as deprecated and ignored, so older callers keep working.
  `readOnlyHint` and `idempotentHint` are true, as on the hosted endpoint, and
  the title is "Monitor drift over time".
- Its description says alerts come back in `alerts[]` and no email is sent,
  lists m01 as "history supplied", drops `emailAlert`, and says the cache is per
  URL and history. Its history schema accepts SKIP, caps the array at 1000
  runs and a run's checks at 12, and marks as required what the engine
  requires: each run's `score`, `tokensExtracted` and `checks`, and each
  check's `id` and `status`.
- The SAFETY docstring, the annotation notes, and the README summary and
  Safety section say every tool is read-only; the README tools table and the
  pyproject summary drop their email clauses.
- `test_tool_annotations.py` asserts that every tool is read-only, that the
  monitor forwards no `email` (an address or `5`), that its description
  names no Resend key and lists m01 as "history supplied", and that the README
  offers no email alert and names neither Resend nor `MONITOR_EMAIL_ENABLED`.

**Monitor contract 0.1.4: drift-alert email is off unless the server
switches it on.** `/api/monitor` and the hosted `designesy_monitor_score`
mailed an alert to whatever address a request named, and nothing confirmed
that the address's owner had asked for it.
Superseded by 0.1.5 above: the switch, the escaping, `monitor-mail-off`, the
per-request m10 and the `/monitor` email field went with the sending, and m10
is N/A (SKIP) on every run. The entries below record 0.1.4 as it was built.

### Security

- **No alert email without `MONITOR_EMAIL_ENABLED=true`.** A server sends
  monitor alert mail only when that variable is exactly `true` and
  `RESEND_API_KEY` is set. It is off unless set to exactly `true`. With it
  off, a request that names an email and raises an alert gets
  `emailAlert.off: true` and no mail, and the per-hour cooldown is not
  touched. Setting the switch alone brought back the old sending, with the
  HTML escaped; 0.1.5 removes the sending, so no setting does now.
- **Every value the alert email's HTML interpolates is escaped.** The host,
  the grade, both scores, the alert texts and the URL pass through
  `escapeHtml`.
  A previous score that is not a finite number shows as "no score recorded".
- **`check-mcp-accuracy` holds both.** Its new `monitor-mail-off` check runs
  the route with Resend stubbed. With the switch unset, `""`, `"1"`, `"TRUE"`
  or `"yes"`, a run that names an email and raises an alert sends nothing.
  With `"true"` it sends one email, in which a previous score that is not a
  number shows as missing. It also checks that `escapeHtml` turns `<`, `>`,
  `"`, `'` and `&` into entities.

### Changed

- m10 is rebuilt on every request, so when an alert fires it reports whether
  email alerts are on. With them off it says the alert was surfaced in-UI and
  that email alerts are off on this server, adding "so no email was sent" when
  an email was given. It stays PASS. A request whose send would have failed
  (m10 WARN) now sends nothing (PASS).
- `/monitor` shows no email field, and sends no saved address, while email
  alerts are off. Its method step and its descriptions no longer offer an
  email alert.
- The monitor contract (0.1.4) names the switch in `alert_delivery`, m10 and
  its open questions. Its m10 row now matches the engine: it passes when an
  alert is delivered, held back by the cooldown or surfaced in-UI, warns when
  a send fails, and never fails (it said in-UI only was a WARN). The
  `designesy_monitor_score` description, its `email` parameter, `/docs/mcp`
  and the designesy-mcp README's Safety section named the switch until 0.1.5.
- `/contracts/monitor` no longer offers an email alert in its description.

### Not changed

- The PyPI server's text named only `RESEND_API_KEY`. It is rewritten here,
  and reaches PyPI with the next designesy-mcp release.

**The public leaderboard is withdrawn** (the site; decided 2026-10-23). With
this change, the site's pages and APIs publish no ranked list of sites and no
stored grade, score or rank for any other site. A URL scored on demand still
gets its own result (Not changed, below). designesy.org's own score stays as
a dated reference (measured 2026-10-19), with no rank.

### Removed (leaderboard withdrawal)

- The leaderboard page and its submit form, the framework evaluation pages,
  the state-of-compliance report, the `/blog` routes (they redirected to four
  posts on dev.to, which are not part of this change), and one third-party
  case study under `/work`, with their social images. Their URLs redirect
  (308): `/leaderboard`, `/frameworks`, `/state-of-compliance` and `/blog`,
  and every path under them, to `/methodology`, and the case study to
  `/work`. Their `.md` twins redirect to `/methodology.md` and `/work.md`.
- `/api/leaderboard/submit` and `/api/cron/rescore`.
- The scheduled re-score. `rescore-leaderboard.yml` runs only when started by
  hand, the Vercel cron is gone, and the daily freshness workflow is deleted.
- Every row but designesy.org's from the seed, the batch data and the
  snapshot.
- From the home page: the cohort strip (other sites' scores and the lowest
  score) and "rescored weekly".
- From `/methodology`: the cohort figure, the site counts under each grade
  band, the rank-bounds study, the per-site version-diff table and its named
  largest rise and fall, the rank-move counts in the sensitivity study, the
  names of sites a study left out, the data exports and the leaderboard
  button.
- The framework evaluations entry in `/open`, `open.json`, `llms.txt`,
  `llms-full.txt` and `/.well-known/agent.json`, and its spoken abstract.
- The Proof pane on one platform score landing, which showed a third-party
  case study's grade.
- `leaderboard-findings.gif`, which no page linked.

### Changed (leaderboard withdrawal)

- `/api/leaderboard` and `/api/leaderboard.csv` answer `410 Gone`. The reply
  says the leaderboard has been withdrawn and points to
  `/api/badge?site=designesy.org`. CORS is unchanged.
- `/api/badge?site=` answers for designesy.org only. Any other host gets the
  reply an unknown host got before, whose message now reads "not listed" (it
  said "not on the leaderboard").
- The `/brand` data specimen shows designesy.org's own reading, labelled
  self-scored.
- `/docs` prints the date of designesy.org's own reading beside it.
- One `/changelog` entry said, in the present tense, that the leaderboard
  shows new scores from its next re-score. It now says it showed them.
- `/benchmarks`, `/maturity` and `/score` link to `/score` or `/methodology`
  where they linked to the leaderboard. The independence firewall on
  `/pricing` and `/pricing/review` no longer mentions leaderboard placement.
- The note under the pair on `/score/contract` compares the baseline with the
  URL score at `/score`, and so does the published formula's baseline note.
- The README badges read `/api/badge?site=designesy.org` and link to the
  score report for designesy.org.

### Not changed (leaderboard withdrawal)

- Scoring any URL on demand: `/score`, `/score/report`, `/api/score`,
  `/api/badge?url=`, `/compare` and the MCP tools.
- The engine, the contract and every check. No score moves.
- The earlier entries in this changelog, which record the leaderboard as it
  was.

## [1.13.10] — 2026-10-21

**Tokens contract 0.1.3: `designesy_tokens_score` reads a file the way the
DTCG 2025.10 Format Module does** (the hosted `/api/mcp`, and the PyPI server
from designesy-mcp 1.13.10, below). Scores move for files that
type their groups, reference with a JSON Pointer `$ref`, hold a `$ref` that
leads nowhere, leave out `$schema`, keep a top-level group named `tokens`, or
write dimensions as strings.

An installed PyPI server still on 1.13.9 keeps the 0.1.2 checks
but names them from the contract it fetches from this site, so its results
say `contract_version` 0.1.3 and put the 0.1.3 names beside 0.1.2 verdicts.
A file with no `$schema` FAILs t01 under a name that calls `$schema` a
Designesy policy, and t08 passes `"4px"` under a name that asks for
`{ value, unit }`. 1.13.10, published to PyPI and the MCP registry as
`v1.13.10`, closes the gap.

### Fixed (tokens contract 0.1.3)

- **A token takes the type of its group.** Both servers counted only a
  `$type` written on the token. The Format Module gives a token with no
  `$type` the type of the token it references, else the closest `$type` on
  the groups above it (5.2.2), and a group that `$extends` another takes that
  group's type (6.7.3). So a conformant file that typed its groups failed t03
  and t06, and t05 and t08 never saw its colours and dimensions. Of the 93
  valid (positive) files in the DTCG 2025.10 test suite, 13 failed t03 and 12
  failed t06, scoring 50 to 71; `group/type-inheritance.json` scored 71 (C) on
  both servers. Now none fails t03 or t06: 92 score 100, and the 93rd, a file
  holding only an empty group, scores 60. With no tokens t03 is SKIP, as t06
  already was.
- **A `{ $type, $ref }` token is a token, and a JSON Pointer `$ref` is not a
  deprecated pattern.** An object with a `$ref` and no `$value` was read as a
  group, so the two `$ref` tokens in the format's own JSON Pointer example
  were not counted, and a `$ref` beside a `$value` was reported in t10 as
  "deprecated $ref syntax". Tools must support JSON Pointer `$ref` (7.1.2).
  t10 now reports a `$ref` that is not a pointer (`#/...`), such as a dot
  path.
- **t04 checks that each token has one value.** It counts a token with one
  `$value` or `$ref`. It FAILs a token that has both, which the 2025.10 token
  schema does not allow, and a JSON Pointer that names no location in the
  file or loops back: tools must validate reference targets and detect loops
  (7.5.1, 7.2.3). A pointer reads array items by index, and where it reads
  the `$value` of a `$ref` token it follows that `$ref` (7.2.2). Until now
  t04 failed only a file with no tokens.
- **The whole file is scored.** A file with a top-level group named `tokens`
  (or a `$tokens` key) was scored on that group alone, and every other group
  was ignored. Neither name means anything in DTCG: `tokens` is now a group
  like any other, and `$tokens`, like every `$` key, holds no tokens.
- **A missing `$schema` is a WARN, named as Designesy policy.** t01 failed a
  file without `$schema` and said "DTCG 2025.10 requires $schema". The
  Format Module does not define `$schema`, and the official 2025.10 JSON
  Schema notes that it is not part of the specification. The contract's
  `schema_property`, which said DTCG marks it SHOULD, now says so.
- **t08 expects the 2025.10 dimension form.** A dimension is
  `{ value, unit }` with `px` or `rem` (8.2). t08 passed any string ending in a
  CSS unit (`"16px"`, `"2em"`) and the object form with any CSS unit. It now
  passes `{ value, unit }` in px or rem, reports a string with a CSS unit as
  the legacy form (a WARN, also listed in t10), and FAILs only when no
  dimension value is usable. t10's advice leads to a t08 PASS: a `px` or
  `rem` string is told to write `{ value, unit }`, a string in another unit
  that a 2025.10 dimension takes px or rem, and a bare number, which was told
  to include a unit string, to write `{ value, unit }` in px or rem.
- **A chain of references is followed once.** t08 walked the whole chain of
  each dimension alias, so 5,000 chained aliases took 3.7 to 5.4 seconds to
  score in the hosted port and 12 to 16 in the PyPI port (several runs, one
  machine). Each chain of aliases, JSON
  Pointers or `$extends` is now followed once per file, in a loop: the same
  file scores in 10 to 14 ms in the hosted port and 34 to 48 ms in the PyPI
  port, and
  every 5,000-long chain of aliases, pointers, dimension aliases or
  `$extends` in under 100 ms.
- **The tool description no longer says `$description` is checked.** No
  check reads it. Both servers' descriptions now name what the checks read.

### Changed (tokens contract 0.1.3)

- Tokens contract 0.1.2 to 0.1.3. t01, t04, t08 and t10 are named for what
  they check, and t01 has no FAIL; `schema_property` and the open item on
  references are rewritten, and the scoring note says how a type is found.
  Every result carries the new check names.

### Scores that move (tokens contract 0.1.3)

Measured with both servers on the shared fixtures in
`packages/designesy-mcp/test/fixtures/tokens/` (the two agree on every file):

| File | Before | After | Why |
|---|---|---|---|
| `type-inheritance.json` (new) | 71 C | 100 A | group types, `$extends` and untyped aliases |
| `json-pointer-ref.json` (new) | 71 C | 94 A | four `$ref` tokens counted; t10 WARNs on a dot-path `$ref` |
| `legacy-dimensions.json` (new) | 71 C | 88 B | group-typed; t08 and t10 WARN on `"16px"` |
| `tokens-group.json` (new) | 100 A | 83 B | the ignored group's bare-number dimension is now read |
| `empty-group.json` (new) | 50 F | 60 D | t03 SKIP with no tokens |
| `guardrails-emitted.json` | 100 A | 89 B | five string dimensions (`"4px"`, `"1rem"`) WARN in t08 and t10 |
| `bare-hex-ref.json` | 81 B | 69 D | its one token has both `$value` and `$ref`: t04 FAIL |
| `js-key-order.json` | 65 D | 55 F | one token has both `$value` and `$ref`: t04 FAIL |
| `empty.json`, `schema-host-apex.json` | 33 F | 40 F | t03 SKIP with no tokens |
| the three other `schema-host-*.json` | 25 F | 30 F | t03 SKIP with no tokens |

`site-export.json` (the site's `/export/dtcg`) stays at 100, and the other
five fixtures keep their scores.

- `designesy_guardrails` still writes dimensions as strings, so the token
  file it emits now scores 89 with no FAIL. The emitter is not changed here.
- On the 127 invalid (negative) files of the same suite, 7 scores drop and
  10 rise. The drops are files now caught: `dimension-wrong-unit.json` by t08
  (100 to 88), and by t04 a token with both `$value` and `$ref` (94 to 88)
  and five pointers that name nothing (100 to 86 or 88). Main scored nine of
  the rises 50, having read each `$ref` token as a group: they now score 86
  or 93, with t04 or t10 naming the `$ref`. The tenth, whose only token has
  a name that starts with `$`, scores 60 (t03 SKIP with no tokens). None
  reaches 100.

### Gates (tokens contract 0.1.3)

- The shared golden gains the five new fixtures. `valid.json`, `invalid.json`
  and `bare-hex-ref.json` lose their `$tokens` wrapper, which only the removed
  shortcut read; `valid.json`, `nine-pass-one-skip.json` and `aliases.json`
  write dimensions as `{ value, unit }`; `contract.json` is regenerated from
  the site.
- `test/test_tokens_score.py` and `test/test_server.py` add or rename 29
  tests (the five new golden rows among them); 28 fail against the previous
  main's server module, and the 29th guards that an `$extends` loop ends,
  which main's also does. The token fixtures in `test/test_server.py` follow
  the format.
- The three token fixtures of `scripts/check-mcp-accuracy.js` write
  dimensions as `{ value, unit }`, so each still tests the rule it names.
- The sibling contract lock records tokens 0.1.3.

**designesy-mcp 1.13.10: the stdio server fails closed** (PyPI and the MCP
registry `v1.13.10`). Apart from the tokens scoring
above, nothing changes in the hosted `/api/mcp` except the version it
reports. It is the first designesy-mcp release since 1.13.9, so it also
ships the offline engine merged since then: it mirrors engine 1.5.3 and
contract v0.4.7 (1.13.9 mirrored 1.4.0 and v0.4.6), and it scores tokens
files by contract 0.1.3, above.

### Fixed (designesy-mcp 1.13.10)

- **Every certificate is verified.** `_fetch` and `_post_api` retried with
  `CERT_NONE` after a failed verification, after any raw `ssl.SSLError`, and
  after any error whose text said "certificate" (an HTTP error with such a
  reason phrase included). That covered the POSTs to designesy.org's
  engines, the monitor email among them. A failed verification is now a tool
  error that names the reason, and `designesy_score` no longer scores offline
  when the engine's own certificate fails (1.13.9 did, without saying why).
  To read a site with a bad certificate anyway, set
  `DESIGNESY_INSECURE_TLS=1`: a URL the caller passes (never one on
  designesy.org) whose verification fails is then read without it, and the
  result carries `tls_verified: false`.
- **An engine error is not scored offline.** `designesy_score` fell back to
  the offline engine whenever the engine returned no score, so a URL the
  engine refused (HTTP 400 for `http://100.100.100.200/` and
  `http://[fec0::1]/`, both of which the server's own URL check lets
  through) was fetched from the user's machine instead. It now falls back
  only when the network fails before the request is sent (no DNS, no route,
  a refused connection). An HTTP error (a refused URL, a rate limit, a page
  the engine could not reach), `ok: false`, a reply that is not a JSON
  object, a failure after the request was sent (a reset, a read timeout),
  or a certificate that fails verification is returned as an error. 1.13.9
  scored the read timeout offline too, and the engine can spend longer on a
  page than the call waits, so a page that answered the engine slowly could
  have itself fetched from the user's machine.
- **No browser unless the operator names one.** The offline engine opened
  the URL in a new tab of any Chrome answering on `127.0.0.1:9222` to measure
  v02 and v21. It now does so only when `DESIGNESY_CDP_URL` names a Chrome
  DevTools endpoint, and both Node probes connect to that endpoint;
  otherwise both checks read MANUAL. The `designesy_score` description says
  so. Neither probe uses a tab it did not open: when `/json/new` failed, the
  viewport probe measured in a tab already open on the same host and then
  closed it.
- **No line ends the session.** An array, a bare string, a number, or
  `params: null` raised AttributeError and stopped the server, and so did a
  byte that is not UTF-8 wherever stdin was decoded strictly (CPython's
  default on a UTF-8 Linux locale). Each line is now decoded as UTF-8,
  whatever the locale. A line that is not UTF-8 or not JSON gets -32700, a
  message that is not an object gets -32600 (the 2024-11-05 revision has no
  batches), and a handler that raises gets -32603; the server reads on.
  On Windows, where stdin was read as cp1252, a non-ASCII request now
  arrives intact (a tool name `café` arrived as `cafÃ©`).
- **Notifications get no reply.** `notifications/cancelled` got a -32601
  error frame back.
- **Error codes follow the 2024-11-05 revision.** An unknown tool is -32602
  and an unknown resource -32002 (both were -32601). `params` or `arguments`
  of null read as `{}`, and any other non-object is -32602. A tool that runs
  and fails (a fetch error, a blocked URL) returns an `isError` result with
  the same text, instead of a JSON-RPC -32000 error.

### Not changed (designesy-mcp 1.13.10)

- The tool list, the schemas, the titles and the annotations:
  `designesy_score` stays `readOnlyHint: true`. The offline engine's checks
  and verdicts. The tokens checks change as described above.
- The hosted endpoint, which has no offline engine or browser probe.

**Engine 1.5.3: f14 counts what a `var()` resolves to, and line-height
ratios** (the site; not on npm, where `@designesy/score` 0.9.3 runs engine
1.5.2). A measurement fix to the own-contract score: no check is added, and
no weight or ceiling moves.

### Fixed (engine 1.5.3)

- f14 (own contract) read a `var()`'s raw custom-property text, so a token
  whose value is a chain of `var()`s was never counted. It now counts the
  value the chain resolves to.
- f14 had no line-height case. A unitless line-height that equals one of
  the contract's typography ratios (within 0.01, as the other kinds use)
  now counts. Own-contract formula 1.0.2.
- On the recorded contract-page fixtures, `landed-capped` and
  `landed-drift` move f14 from WARN to PASS: their tokens category rises (75
  to 100, and 25 to 50) and their uncapped fidelity score with it (84.7 to
  88.6, and 76.7 to 80.7). No reported score or grade moves.
- designesy-mcp 1.13.10's offline engine reports engine 1.5.3. The Python
  port has no f14 code, so its verdicts do not change.

**Contract v0.4.7: the contract declares what the site ships** (the site;
no engine, npm or PyPI release). Tints, radii, fluid type sizes and line
heights that the stylesheets wrote inline become named `:root` tokens and
contract entries, and the rules read them. The only things that change on
screen are marked below. No check is added, and no weight, ceiling or verdict
moves. The engine stays 1.5.2.

### Added (contract v0.4.7)

- **Eleven tints of contract tokens**, each on `:root` and in the contract's
  colors. Each one holds the same `color-mix()` its rules wrote inline, so it
  follows its source tokens into the light theme:
  - chip text: `--ok-chip`, `--warn-chip`, `--error-chip`
  - chip edges: `--ok-rim`, `--warn-rim`, `--error-rim`
  - the Azure washes and their edge: `--signal-wash`, `--signal-wash-raised`,
    `--signal-rim`
  - two surface states: `--surface-selected`, `--surface-raised-hover`

  The pass, warn and fail chips (`.row-side-chip`, `.definition-side
  .row-side-chip`, `.check-cell-status`), the featured home card, the copied
  button, the segmented control's selected tile and the hover on an avoided
  check cell all read them. So do `.status-badge--warn` (text and edge) and
  the two warn hints on the spring validator, which wrote the same mix
  inline.
- **Two radii.** `--radius-xs` is 2px: the legend swatches, the track
  segments and the reticle use it, and so do the seven 2px corners on the
  contracts, Orb, Poise and Takt pages. `--radius-full` is 9999px: the 18 `999px`
  pills, `.report-count`'s `99px` and the two 3px scrollbar thumbs use it.
  Any radius past half the box draws the same round end, so none of these
  changes on screen.
- **`typography.fluid`, 29 roles.** Each role's `--text-<role>` token holds
  the exact `clamp()` it ships, with its narrow and wide ends and the rules
  that read it. The 33 declarations that wrote those clamps inline now read
  the tokens. A custom property is substituted where it is read, so the
  viewport and container units still resolve on the element.
- **`typography.leading`, 22 roles.** Each `--leading-<role>` token holds a
  bare ratio, from `--leading-fidelity` (0.92) to `--leading-reading`
  (1.65), with `--leading-heading` (1.08) and `--leading-body` (1.55) among
  them. `--leading-reading` sets the long prose on the brand, data and
  engine pages, `--leading-figure-tight` (1.05) the prices, the type
  specimen and the empty contract readout, and `--leading-fidelity` the
  contract fidelity numeral. The 230 plain `line-height` declarations that
  wrote one of those ratios now read the tokens.
- **Role text and a role field on every fluid size.** Each leading role and
  each of the 29 fluid roles says what it sets; the rules that read a fluid
  size stay in their own `selectors` field.

### Changed (contract v0.4.7)

These change pixels:

- **The copied button's edge** (`.copy-prompt-btn.is-copied`) reads
  `--signal-rim`, the same edge as the featured card. In the dark theme that
  is 45% Azure instead of 40%, which is not visible. In the light theme it is
  Deep Azure (`--signal-access`) instead of Azure, a stronger non-text edge.
- **Five 3px corners read `--radius-sm` (4px):** `.status-badge`,
  `.score-card-cat`, `.report-check-status`, `.eg-minicell::before` and
  `.mt-cell`. Where the box's short side is 6px or less, both radii are past
  half the box and the shape does not change; on a larger box the corner is
  1px rounder.

This changes text only:

- **`typography.hero_wordmark` states the clamp the site ships**,
  `clamp(3.2rem, 3.2rem + 2.5vw, 5.5rem)`, and names `--text-wordmark-hero`.
  It said `clamp(3.2rem, 9vw, 5.5rem)`, which the site has not shipped
  (brand decision D76).

### Removed (contract v0.4.7)

- **`--live` is retired** (#22c55e, the "is-live status dot indicator"),
  following brand decision D57 of 2026-10-11, which retired the green live
  token. No stylesheet declared or read `--live`, and no `is-live` class
  exists in the app.

### Not changed

- The engine (1.5.2), the checks, the weights and the ceilings, and the MCP
  tools and their descriptions. `CONTRACT_VERSION` in the npm engine source
  moves to v0.4.7, because its test reads the site's contract. Nothing is
  published to npm or PyPI with it. Until designesy-mcp 1.13.10, the PyPI
  server's offline engine reported contract v0.4.6.
- The eleven 16px label lines (`line-height: 1rem` on the 12.8px label step)
  stay lengths. At 1.25, Chrome lays the line out at 15.984375px, and the
  1/64px it loses moves the text below it by a device pixel on some pages.
  The own-contract check f05 already counts each one as the declared 1.25,
  since it reads a length over its own rule's font size.
- `line-height: 0` stays literal; it is no declared role.
- Three spring validator mixes stay inline, because no token holds them
  byte for byte: the two ok hints write `var(--ok) 70%` over ink, where
  `--ok-chip` is 72%, and the error hint writes `var(--error) 70%`, where
  `--error-chip` is 82%.

### Gates (contract v0.4.7)

- `check-warn-ink.js` measures the three chip text tokens in both themes, on
  all four surfaces. Until now it measured the nine inline chip mixes that
  those tokens replace.
- `check-own-contract.mjs` section 19 writes the live contract version back
  as the version its legacy snapshot was recorded under, `v0.4.6`, before
  comparing. It treats the engine version the same way. A contract bump alone
  no longer moves the 82 legacy responses, and any other change to them still
  fails. Under v0.4.7 all 82 match.
- The MCP token-score fixtures are regenerated from the site
  (`contract.json`, `site-export.json`, and the golden `expected.json`).
  The DTCG export gains the two radii (51 to 53 tokens), and its tokens score
  is unchanged.

### Measured (contract v0.4.7)

- **Computed styles, main against this branch.** The run covered 40 pages in
  both themes at 1440 and 390px: 13,272 rendered elements and their first 25
  descendants, 440,776 property readings, and each element's box to
  0.001px. Only these differ:
  - the marked changes: the copied button's edge and the 3px corners now at
    4px;
  - the `999px` and `99px` radii, which now read `9999px` (every element
    involved is under 1998px on its short side, so the used radius is the
    same);
  - the width of the home card line that prints the contract version.

  The 2px corners, the three new leadings and the warn tints read the same
  computed values and boxes as before. Every new token, set in a probe
  element, computes the same value as the inline expression it replaced, in
  both themes and at both widths. Each 3px corner was measured on its own:
  every rendered instance has a short side over 6px (6.72px to 24.6px), so
  its used radius grows, to 4px, or to 3.36px on the 6.72px maturity legend
  cell, whose pixels do not change.
- **Own-contract score of /DESIGN.md against the home page.** The DESIGN.md
  is the one built by the pending front-matter change, with that change's
  generator extended for these tokens. Engine 1.5.2:
  - 43.6 F with the v0.4.6 contract on production CSS;
  - 90.7 A with this contract on main's CSS;
  - 100 A with this contract on this branch's CSS.

  The baseline is 100 A throughout. On this branch's CSS every check that
  runs passes: f01 142 of 142, f02 33 of 33, f03 32 of 32, f04 3 of 3
  families, f05 20 of 20, f07 7 of 7 (no 3px radius ships any more), f08 49
  of 52, f13 11 of 11 and f14 0.804. f06, f09, f10, f11 and f12 skip, as
  before.

**Engine 1.5.2 and @designesy/score 0.9.3: v46 reads the `font` shorthand**
(the hosted API and npm `score-v0.9.3`). No check is added, no
weight or ceiling moves, and contract v0.4.6 is unchanged. The PyPI server's
offline engine does not run v46 (listed as not ported), so it mirrors 1.5.2
unchanged.

### Fixed (engine 1.5.2)

- **v46 reads the `font` shorthand.** Through 1.5.1 v46 read only `font-size`,
  so a size written as `font: 500 0.66rem/1 var(--mono)` was never judged.
  designesy.org's own hero console sat at 8.8 to 12.5px under its 12.8px floor
  that way; measuring the rendered page found it, and v46 never saw it. The
  size is the first token that is a length, a size keyword or a size function,
  ahead of the line-height slash and the family; a weight (`500`) has no unit
  and a family is no length, so neither is taken. System font keywords
  (`caption`, `menu`…) and CSS-wide keywords (`inherit`) carry no measurable
  size and are skipped, as is a whole-shorthand `var()` the `:root` tokens
  cannot resolve. A `font:` whose value holds a `{`, such as an
  `@supports (font: …)` condition, declares nothing and swallows no rule after
  it, and a `font:` written inside a shorthand's own value (in a comment, say)
  is read as that value's text. `font-size` is read exactly as in 1.5.1,
  custom properties such as `--chip-font-size` included; `font-family`,
  `font-weight` and `--icon-font` are not the shorthand.
- **v46 reads a sheet in linear time.** The shorthand scan, the size test and
  the selector of each finding's rule each read the sheet once. Written as
  patterns, the scan re-read a value once for every `font:` inside it, and the
  size test could split a run of digits between two quantifiers in as many
  ways as the run was long. The selector was already a cost in 1.5.1: each
  finding read back toward the start of a sheet with few braces or
  semicolons, so 256 KB of off-scale `font-size` declarations under a type
  scale took about a second to score, 13 times as long as 64 KB. The sheet's
  braces and semicolons are now listed once, each finding is answered by
  binary search, and the findings of one rule share one reading of its
  selector, which comes out as before.

### Not changed (engine 1.5.2)

- The MCP tools, their names and descriptions, and the PyPI package version.
- `@designesy/score` 0.9.3 changes nothing but the engine: the API, the
  options and the output formats are those of 0.9.2. `@designesy/cli` 0.3.2
  asks for ^0.9.2, so a fresh install of the CLI runs engine 1.5.2 too.

### Measured (engine 1.5.2)

- The calibration corpus (34 fixtures, 47 pinned verdicts) and the offline
  golden (152 cases, 297 runs) regenerate with only `engine_version` changed:
  no fixture uses the shorthand under a type scale.
- `packages/score/test/engine-1-5-2.test.mjs`: 5 rule tests fail on the 1.5.1
  build, and 6 controls pass on both.
- `packages/score/test/linear-scan.test.mjs` holds the three new helpers to
  the patterns and reads they stand for, with identical results on the repo's
  fixture pages, on 10,000 generated inputs each, and on every UTF-16 code
  unit for the case folding, the lookbehind and the size test. On 100 KB
  inputs built to stress each one, the helpers take 1 to 3 ms, where the
  patterns took up to 5.1 seconds (the size test on a run of digits). Four
  mutants of the helpers each fail the test, and a fifth that gives the same
  answers in quadratic time fails its 50 ms budget.
- The leaderboard cohort, re-scored with 1.5.1 and 1.5.2 on the same recorded
  bytes (30 sites, 27 reachable) through the hosted route and the npm engine:
  **no score or grade moves**, and every check other than v46 returns the same
  result. v46 keeps its status on every site. It measures more sizes on three
  sites and fewer on none:

  | Site | Sizes measured | Under the floor | Off the scale |
  |---|---|---|---|
  | www.designesy.org | 348 → 405 | 0 → 2 | 7 → 10 |
  | cohort site A | 518 → 527 | 3 → 4 | 75 → 75 |
  | cohort site B | 233 → 234 | 1 → 1 | 36 → 36 |

  designesy.org's five new findings were real, and the site has since moved
  them onto the scale: two console numerals off the scale (1.2rem, 1.5rem),
  a 3.25rem readout, and an 11.52px inspector label and a 10px log pin under
  the floor. Cohort site A's new finding is an 11px keycap under its floor.
- The whole engine, scored at 64 KB and at 256 KB of CSS under a type scale
  on twelve inputs built for v46, takes at most 5.6 times as long on the input
  four times the size (1.5.1 took up to 13.2 times as long on its `font-size`
  inputs), and at most 0.3 seconds at 1 MB.

**@designesy/cli 0.3.2** (npm), released on its own (`cli-v0.3.2`). It depends
on `@designesy/score` ^0.9.2. 0.3.1 asked for ^0.5.0, which on a 0.x version
means 0.5.x only, so `designesy score` kept running the 0.5 engine; it now runs
engine 1.5.1. Installs also bring score's optional DESIGN.md linter
(`@google/design.md`), as installing `@designesy/score` itself does.

**Engine 1.5.1 and @designesy/score 0.9.2: linear-time matching and capped
document reads** (the hosted API and npm `score-v0.9.2`; the PyPI server's
offline engine carries the same change in its next release). Scoring time now
grows in step with the page. No check
is added, no weight or ceiling moves, and contract v0.4.6 is unchanged. On a
well-formed page no verdict, detail or score moves.

### Fixed (engine 1.5.1)

- **Each pattern that reads a page reads each run of text once.** Some of the
  patterns that read a page's CSS and HTML retried from every place a match
  could start, or tried every way to split a run of characters between two
  quantifiers, so their cost grew with the square of a long run of the right
  characters (one with the cube). A page built for it could hold a scoring
  request for many seconds. Each of those patterns is now a scan that returns
  exactly what the pattern returned: the same matches at the same positions,
  the same text after the same replacement, the same yes or no. The hosted
  route and the npm engine change together (source-drift OK), and so do the
  error-text copy the hosted MCP tools share (mcp-tool-parity OK) and the
  Python offline engine in the MCP server.
- **v27 finds the rule each font-size declaration sits in from one index of
  the sheet.** It read backwards from each declaration to that rule's
  selector, and on some sheets each read went back toward the start of the
  sheet, so the check's cost grew with the square of the sheet's length. The
  sheet's braces and semicolons are now listed once and each declaration is
  answered by binary search, with the same rule and selector as before; the
  declarations of one rule share one reading of its selector. All three
  engines change together.
- **The CSS rule parser has two bounds.** A brace that would open a block more
  than 16 levels deep is read as text of the block it sits in, and at the end
  of a sheet at most 4 blocks left open are closed and read, innermost first.
  The leaderboard cohort nests at most 6 levels deep and leaves at most 1 block
  open at the end of a page's CSS, so the bounds change a result only for a
  malformed or hostile sheet. v44, v45 and S2 read through this parser.
- **The hosted engine reads a capped number of bytes.** A page's HTML is read
  up to 8 MiB, one stylesheet up to 4 MiB, a page's stylesheets together up to
  16 MiB, and a /DESIGN.md up to 16 MiB; a longer body is read up to its cap.
  Each cap is four or more times the largest in the cohort (1.8 MB of HTML,
  0.87 MB for one stylesheet, 3.3 MB of CSS for one page, 2.6 MB for a
  /DESIGN.md). A contract-mode run that reached a cap says so in its coverage
  notes (`DOCUMENT_CAP:`).

### Fixed (@designesy/score 0.9.2)

- **The review table escapes backslashes before pipes.** A cell carries text
  read from the scored page, and a backslash written before a pipe escaped the
  table's own escape, which left a live cell separator. `--format review`
  output now keeps every cell whole.
- **Published from this repository's release workflow through npm trusted
  publishing,** with provenance, and with no stored npm token.

### Not changed (engine 1.5.1)

- The MCP tools, their names and descriptions, and the PyPI package version.
- Response shapes. A universal-mode response carries no field for a capped
  read; contract mode reports it in its coverage notes.

### Measured (engine 1.5.1)

- The calibration corpus (34 fixtures, 47 pinned verdicts) and the offline
  golden (152 cases, 297 runs) regenerate with only `engine_version` changed.
- Every rewritten pattern runs beside the pattern it replaced, on the repo's
  fixture pages and on 10,000 generated inputs per call site, with identical
  results: 87 call sites in `packages/score/test/linear-scan.test.mjs` and 37
  in `packages/designesy-mcp/test/test_linear_scan.py`.
- The leaderboard cohort, re-scored on the same recorded bytes before and
  after: 30 sites, 27 reachable; every hosted result, npm result and assembled
  page is identical, and every Python offline result is identical apart from
  the engine version it reports.
- Of 64 TypeScript patterns timed before and after on 100 KB inputs built
  to stress each one, 44 took more than a second and 22 more than 10
  seconds; each new helper takes tens of milliseconds at most. v27 on a
  1.6 MB sheet built for it took 20 to 27 seconds and now takes about 0.1
  seconds.
- The whole engine, scored at 64 KB and at 256 KB on every input unit of
  that stress table (1,974 runs, as CSS and as HTML), takes at most 4.8 times
  as long on the input four times the size.

**Engine 1.5.0: score a page against your own contract** (the hosted API;
npm and PyPI unchanged). `POST /api/score` takes an optional `contract`
field: a DESIGN.md or DTCG 2025.10 token file, pasted (`contract.content`)
or linked (`contract.url`), with an optional `tokenMap`. The answer is two
numbers that are never blended: **contract fidelity**, how closely the page
follows the caller's contract, and a **baseline** of universal web checks that
read no contract. Requests without `contract` are unchanged: no legacy
verdict, detail or score moves.

### Added (engine 1.5.0)

- **Contract intake.** One normalized model from either format. A contract
  below the minimum (3 colors that resolve, 1 text style with a family and a
  size) or one that does not parse answers 422 `contract_not_scoreable` with
  a `problems` list: each problem has a `code`, the `path` and `line` where
  they apply, and at most 80 characters of the offending value.
  `ALIAS_CYCLE` carries the loop as an ordered `chain` of token paths;
  `TOKEN_DROPPED` (a declared token the DESIGN.md format linter left out of
  its model) carries a `reason` from a closed list: `alias_unresolved`,
  `alias_cycle`, `alias_wrong_type`, `value_not_scalar`, `value_invalid`,
  `unit_unsupported`, `unknown`. `CONFUSABLE_NAME` warnings carry the
  character, its script, its code point, its 1-based position and the Latin
  letter expected. A contract with CRLF or CR line endings reads exactly as
  the same file with LF. Problems are returned, never logged.
- **Fidelity, f01 to f14.** Mapped tokens ship their declared values; shipped
  colors, font sizes, families, line heights, radii and spacing sit in the
  contract; declared font features ship; declared text and background pairs,
  and the primary action pair, meet contrast on shipped values; durations and
  easings (DTCG); interactive target sizes; aliases ship as `var()`
  references; styles use the contract's tokens. Weights: contrast 20,
  typography 18, color 16, tokens 14, spacing 12, shape 8, motion 6, targets
  6. A failing declared pair caps fidelity at 65, a failing primary action
  pair at 70; `uncappedScore` carries the score before the cap. Fewer than 3
  scored checks is "no score" (`nullReason.code: too_few_checks`).
- **Baseline.** The universal checks that read no contract: v02, v03, v05, v07,
  v09, v11, v12, v21, v25, v27, v34, v35, v36, v38, v39, v40, v44 and v45,
  under the accessibility, keyboard, motion, copywriting, identity and
  security groups (static maximum 57), with the accessibility floor, no A
  while any baseline check fails (89.9, as the URL score caps), and the v25
  and v44 ceilings. Each carries a customer-facing `contractTitle` in the
  check registry; legacy surfaces keep `item`.
- **Coverage.** Every declared token located by the token map, by CSS variable
  name, or by value, with counts per group and a hint when under 20% is found.
- **Receipt.** `receipt.own_contract.digest` is a sha256 of the contract as
  read (prose, names and key order do not move it); `receipt.digest` covers
  the fidelity verdicts, then the baseline's.
- **Published formula** at `GET /api/score/checks/own-contract` (version 1.0.1,
  2026-10-14): every check, threshold, weight, ceiling, baseline group and
  null rule. In 1.0.1 a linter problem carries the DESIGN.md linter's sentence
  whole in `linterMessage` (`value` is the offending value), a rejected
  DESIGN.md carries the linter's totals (`linter`), and a problem that
  absorbed a linter finding says so (`linterFinding`). No threshold, weight or
  verdict moved.
- **Limits.** 300 KB per request, 256 KB per contract, linked contracts only
  through the SSRF guard with an 8 s abort, 20 runs a minute and 300 a day per
  IP (failing open, as the edge limiter does). Nothing is cached or stored; a
  contract run counts once under `score-contract:<client>`.

### Not changed

- The npm engine, the CLI and the MCP tools (the MCP keeps its schema; its
  offline engine reports 1.5.0 because legacy verdicts are the same).
- `format=review`, `google` and `canonical` answer 400 `format_unsupported`
  when a `contract` is sent; this mode answers in `format=designesy`.

### Measured (engine 1.5.0)

The calibration corpus (34 fixtures, 47 pinned verdicts) and the offline
golden regenerate with only `engine_version` changed. 86 legacy requests (the
34 corpus pages, one recorded real page and five site fixtures, both scopes,
every format) answer identically under 1.4.1 and 1.5.0, apart from timestamps
and the engine version.

**Engine 1.4.1 and @designesy/score 0.9.1** (npm, published 2026-10-13 as
`score-v0.9.1`). One
check stops failing pages on a word it read in the wrong rule, and one check
is renamed. No check is added, no weight or ceiling moves, and contract v0.4.6
is unchanged. The hosted /score page and API change when the site deploys; the
PyPI server's offline engine carries the v27 change with the next
designesy-mcp release.

**Which grades can move.** v27 can only lose a FAIL or a floor it read from
another rule, so a page moves up where its only sub-16px "field" was in a rule
that styles no field, and down only where its 16px floor was read the same
way (none in the cohort, below).

### Fixed (engine 1.4.1)

- **v27 reads a field keyword only in the rule it is scoring.** The literal
  scan found `input`, `textarea`, `select` or `.field` and then the next rule
  body, and its `[^{]*` ran across a closing brace. So the word "select" in
  `.chip { user-select: none }` carried into `.chip-label { font-size: 12px }`
  and FAILed the page ("1 input(s) below 16px floor: 12px (12px)"), whose
  only field was 16px; now PASS. A keyword in a declaration value carried the
  same way (`--x: var(--selecta)` into `.kicker { font-size: 11px }`), and so
  did the 16px floor test (`--fields: input, textarea` into `.b { font-size:
  1rem }`). Each candidate is now judged by the selector of the rule its
  `font-size` sits in, read back from that rule's opening brace. Class names
  that name a field still count, as before (`.search-input`, `.form-select`,
  `.editableTextarea`): many sites style their fields that way.
  `select { font-size: 14px }` and a real `.number input[type=number]` field
  at 0.875rem still FAIL.
- **v37 is named "DESIGN.md spec-layer validation (DESIGN.md format lint)"**,
  where it read "(Google @google/design.md lint)". Its remediation says "The
  DESIGN.md format's linter (v0.4.0, Apache-2.0) validates the file". Every
  `npm install -g @google/design.md` and `npx @google/design.md` command is
  unchanged. The id stays v37; no stored leaderboard, history or snapshot
  keys on the name.

### Not changed

- **v27's test for a field rule is not narrowed to `isFieldSelector`**, the
  subject test 1.3.1 uses before resolving a `var()` size. Measured on the
  same bytes, that test also dropped real fields that cohort sites style
  through class names: one site's 16px floor on its search box and
  another's 14px textarea, both named only by class.

### Measured (engine 1.4.1)

The calibration corpus (34 fixtures, 47 pinned verdicts) and every existing
input of the offline golden give the same verdict, detail and score under
1.4.0 and 1.4.1, apart from v37's name; the golden gains eight v27 inputs. The
30 leaderboard URLs, each fetched once on 2026-10-13 and scored by both builds
of the npm engine on the same bytes (scope auto-detected; 27 fetched,
three did not answer). Scores move on two sites:

| Cohort site | 1.4.0 | 1.4.1 | Why |
|---|---|---|---|
| cohort site 1 | C | B (+16.1) | v27 FAIL to SKIP: an 11px caption rule was reached from a keyword in the rule before; the page has no field, and the FAIL had pulled accessibility under 60%, which caps a score at 70 |
| cohort site 2 | D | D (+2.8) | v27 FAIL to PASS: a 12px placeholder rule was reached from `user-select` in the rule before; its search field's floor now reads |

designesy.org stays 100 A. A site with a real 14px number field keeps its v27
FAIL, and a site whose v27 FAIL is real keeps it with one fewer size listed.
The other 24 are unchanged. Third-party sites are not named here: the
leaderboard publishes their scores, with dates, at its weekly re-score.

Reproduce: score the URLs in `apps/site/app/leaderboard/seed.ts` with both
builds of `packages/score` (`scoreUrl`, scope auto-detected), fetching each
page once and passing the same bytes to both.

## [1.13.9] — 2026-10-13

**Engine 1.4.0, @designesy/score 0.9.0, @designesy/cli 0.3.1, designesy-mcp 1.13.9,
contract v0.4.6** (npm `score-v0.9.0` and `cli-v0.3.1`; PyPI and the MCP registry
`v1.13.9`). One check is added; no weight, ceiling or existing verdict
moves. The hosted /score page and API change when the site deploys.

### Added (engine 1.4.0)

- **v46, type sizes come from the scale (cadence, WARN only).** v16 asks for
  rem and cannot tell a rem on the scale from one between steps. v46 reads the
  scale from the page's own `:root` type tokens (a name such as `--text-*`,
  `--font-size-*`, `--fs-*` or `--type-*` whose value resolves to a static rem
  or px length; a colour token such as `--text-muted` never counts), takes the
  token values plus their median ratio, and judges every static rem or px
  `font-size`: off the scale beyond 2.5% from every step, under the floor below
  the smallest type token. A `clamp()`, `min()` or `max()` that moves with a
  viewport or container unit is deliberate fluid type and is accepted as
  written; only its lower bound is held to the floor. Relative sizes (em, %,
  keywords) are not judged. Fewer than three type tokens: SKIP. Findings come
  as structured evidence (selector, value, px, issue, nearest step), one per
  rule.
- **Measured on designesy.org:** WARN, 7 sizes under the 12.8px floor and 7
  between steps, of 322 static and 26 fluid sizes; the fluid section titles
  pass. Score unchanged at 100 A.
- The registry grows from 44 to 45 checks, 42 scored. Every "44 checks" claim
  in the READMEs, manifests, Action and MCP descriptions moves to 45.
- designesy-mcp 1.13.9: the offline engine lists v46 as not ported, with its
  reason, and mirrors engine 1.4.0 and contract v0.4.6.

**Engine 1.3.1 and @designesy/score 0.8.1** (npm, published 2026-10-12 as `score-v0.8.1`). Four
checks stop warning on pages that are right, and the npm engine stops
following a redirect loop. No check is added, no weight or ceiling moves, and
contract v0.4.5 is unchanged. The hosted /score page and API change when the
site deploys; the PyPI server's offline engine carries the v27 change with the
next designesy-mcp release.

**Which grades can move.** v26, v27, v38 and v43 move WARN to PASS where the
page was right, so scores move up or not at all, with one exception: v27 now
reads a field whose font size comes from a token, so a field set to a token
under 16px FAILs where it read WARN (carbondesignsystem.com, below). The
redirect limit can only turn a site that redirects more than three times into
"could not read".

### Fixed (engine 1.3.1)

- **v26 skips any face named with the word "fallback"**, not only a name that
  ends in it. A metric-matched stand-in drawn until the real face loads is not
  a typeface choice. designesy.org's "Fraunces Fallback Tuned" (Times New
  Roman under `size-adjust`) was counted: before, "4 families (recommended
  ≤3): fraunces fallback tuned, fraunces, schibsted grotesk, atkinson
  hyperlegible mono" (WARN); after, "3 family/families: fraunces, schibsted
  grotesk, atkinson hyperlegible mono" (PASS). The match is on the whole word,
  so a family called "Fallbackish" still counts.
- **v27 reads `font-size: var(--token)` in a rule that styles a field** through
  the `:root` tokens, before both the below-16px scan and the 16px floor test.
  Before, `input, textarea, select { font-size: var(--text-body) }` with
  `--text-body: 1rem` read WARN ("no explicit input font-size ≥16px
  detected"), though it renders at 16px; after, PASS. A `0.875rem` token
  FAILs ("0.875rem (14px)"). A `var()` that does not resolve reads as before.
  Only rules whose selector styles the field itself are resolved (an `input`,
  `textarea` or `select` element, or the exact class `.input` or `.field`, as
  the subject; not a pseudo-element). Resolving every rule would have read
  designesy.org's card caption `.field-card-meta { font-size:
  var(--text-label) }` (12.8px) as an input below 16px, because v27's literal
  scan matches `.field` anywhere in a selector; that literal scan is
  unchanged.
- **v38 reads keycaps from the markup.** The text of `<kbd>` elements
  (keyboard input, by the HTML definition) is dropped before the verb check,
  as `aria-hidden` content already was, with any "+" left between them.
  designesy.org's flip button, `<kbd>ctrl</kbd> <span
  aria-hidden="true">+</span> <kbd>i</kbd>` after a hidden "Flip to the
  flame:", WARNed as "Flip to the flame: ctrl  i"; it now reads "Flip to the
  flame:" and PASSes. A button whose only text is keycaps is judged as an
  icon-only button is: by its aria-label, or not at all. In plain text, a
  "+key" hint is now stripped in any case ("ctrl+k", "Save ctrl+s"), when the
  modifier stands as its own word. Text is not otherwise read as keycaps:
  "Shift A", "Alt text" and "Option 2" are labels, as in 1.3.0, and "Find⌘K",
  "FindCtrlK" and "Save Ctrl+S" read as before.
- **v38 knows get, set and try.** The check's own comment said "Get X", "Set
  X" and "Try X" were allowed, but none of the three was in the verb list, so
  "Get started" and "Try it free" WARNed on every site. Added with them, each
  justified in the source as a verb when it leads a button label: flip, learn,
  sign (in, up, out), join, expand, select, read. Left out because they are
  common nouns too: switch, watch. explore, collapse, toggle, choose and
  compare already passed by their ending. v38 stays a WARN-only heuristic.
- **v43 counts `--destructive` as the error role**, the name shadcn/ui gives
  it. Before, a shadcn theme with `--success`, `--warning`, `--destructive`
  and `--info` found 3/4 families and reported error missing; after, 4/4.
- **The npm engine follows at most three redirects.** `httpsFetch` re-checked
  each redirect target against the SSRF guard but counted nothing, though its
  comment said "Follow up to 3 redirects", so a redirect loop recursed without
  end. A fourth redirect now fails closed, as a refused target does, and a
  response reached through a redirect reports `redirected: true` with the last
  hop's URL. The hosted route fetches through `safeFetch`, which already
  stopped at five.

### Not changed

- **v42 is unchanged.** Tailwind CSS v4 writes only the theme variables a
  project uses ("only used CSS variables will be generated in the final CSS
  output", tailwindcss.com/docs/theme), so the 226 hue-named colour tokens
  x.com ships are tokens its stylesheet uses, and v42's WARN on it is right.

### Measured (engine 1.3.1)

The calibration corpus (32 fixtures), the recorded parity page and every
existing input of the offline golden give the same verdict, detail and score
under 1.3.0 and 1.3.1; the golden gains eleven v27 inputs. The 30 leaderboard
URLs, each fetched once on 2026-10-12 and scored by both builds on the same
bytes (scope auto-detected; 26 fetched, nytimes.com, getdesy.com,
awwwards.com and cssdesignawards.com did not answer). Scores move on two sites:

| Site | 1.3.0 | 1.3.1 | Why |
|---|---|---|---|
| wikipedia.org | 83.8 B | 84.7 B | v38 WARN to PASS: "Read Wikipedia in your language" leads with a verb |
| carbondesignsystem.com | 82.8 B | 81.8 B | v27 WARN to FAIL: `.cds--number input[type=text]` takes `var(--cds-body-compact-01-font-size)`, 0.875rem in its `:root`, and the page's search field is 14px too |

www.designesy.org stays 100 A (it was already at the clamp); its v26, v27 and
v38 move WARN to PASS. v38's detail lists fewer flagged labels on linear.app
(38 to 37), zeroheight.com (7 to 4), radix-ui.com (2 to 1, "Sign in") and
github.com (11 to 9), with the verdict still WARN. The other 19 are unchanged.

---

**Engine 1.3.0 and @designesy/score 0.8.0** (npm, published 2026-10-12 as `score-v0.8.0`). A page
with a failing check can no longer score an A. The hosted MCP tools and
/api/monitor change when the site deploys; the PyPI server's own code (the
offline engine, the accessibility kit's Python twin) ships with the next
designesy-mcp release. Contract v0.4.4 is unchanged.

**Grades: any FAIL now caps at B.** If a CI gate of yours requires an A and
needs time to adjust, pin the previous engine while you fix the failing
checks: `npx @designesy/score@0.7.2 <url>` on the command line, or
`engine-version: 0.7.2` in designesy/score-action (v1.2.0 or later). The
hosted /score page and API always run the current engine.

### Changed (engine 1.3.0)

- **No A while any check FAILs** (decided 2026-10-11). Any FAIL caps
  the score at 89.9, a B at most, and `hardFailCeilingReason` says which
  checks failed ("A FAIL caps the grade at B: v11 fails, ..."). The specific
  ceilings stay lower and win where they apply. Every cap runs after the
  originality lift, so the lift can carry a score up to a cap and never past
  one. Before, a page could score 100 / A beside its own FAIL verdicts, and
  the review printed **Block** and **Grade A** together.
- **v44 caps at 65**, as v06 does: both are measured WCAG contrast failures
  on text. The status-text page the core-logic audit built (status word
  `#b07d04` on white at 3.63:1) scored 100 / A; it scores 65 / D.
- **v34 FAILs only a positively identified AI chat surface**: a container or
  input that names itself a chatbot or an AI assistant, or a chatbot,
  AI-widget or Dialogflow script, with no disclosure. Live-chat vendors
  (Intercom, Drift, Zendesk, LiveChat, Tawk, Crisp), a generic chat container
  or "assistant" script, and page text about AI WARN "possible AI surface:
  review". The word "gpt" no longer counts, so Google Publisher Tag
  (`gpt.js`, an ad tag) is not an AI surface. The detail says Article 50(1)
  "may require" a disclosure and names the duty as the AI system provider's.
- **v06 and v22 read CSS Color 4**, through the parser v44 already used:
  `oklch()`, `oklab()`, space-syntax `rgb()` and `hsl()`, hex of 4 and 8
  digits, `color-mix()`, `light-dark()` (light side) and `var()` fallbacks.
  Translucent text is composited over the paper under it. Before, a sheet
  written in `oklch()` SKIPped both checks, and a page with text at 1.58:1
  scored 100 / A. Where a sheet declares `--muted-foreground`, v06 measures
  it as the muted text: in the shadcn convention `--muted` is a surface.
- **Tokens declared as `:root, :host { }`** (the block Tailwind v4 writes its
  theme into) are extracted. Before, such a sheet extracted no tokens.
- **v42 and v43 follow `var()` aliases**, and a palette that role tokens alias
  is not a hue vocabulary. `--error: var(--red-700)` counts as a role-named
  colour token (it was dropped, which inverted the verdict for the structure
  v42's own remediation recommends). Hue-named primitives that a role token
  reaches through its aliases are the palette layer and leave v42's role
  share; a hue-named token no role token references still counts against it.
  This is the two-tier structure DTCG 2025.10 (§3.8 aliases), Spectrum
  (primitive tokens "are typically used indirectly through semantic tokens as
  an alias") and Primer (base tokens "are generally used as a reference for
  functional tokens") describe.

### Fixed (engine 1.3.0)

- **v34 citations.** California's bot-disclosure law is SB 1001 (Bus. & Prof.
  Code §§17940-17943); AB 2659 (2023-24), cited before, is a salvageable
  personal property bill. Colorado SB 24-205 was repealed and re-enacted by
  SB 26-189 (signed 2026-05-14, obligations from 2027-01-01), which governs
  automated decision-making in consequential decisions; "Colorado AI Act (Feb
  2026)" was stale. EU AI Act Article 50 applies from 2026-08-02.
- **A colour value named like an Object.prototype key** (`constructor`,
  `toString`) threw inside the colour parser and failed the whole score; it
  now reads as unresolvable.

### MCP tools and the offline engine

- **The offline engine grades on the live bands**, A 90, B 80, C 70, D 60
  (it used 95, 85, 75, 60: 92% read B), applies the 89.9 cap on a FAIL, and
  reads colour and `:root, :host` tokens as the live engine does.
- **`designesy_a11y_score`** (hosted and PyPI): the generated Playwright
  script runs `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`; `wcag22aa`
  alone selected one axe-core rule (`target-size`). A page where no rule
  applied is "not scored" instead of grade F. With a `config` the script
  threw "axe is not defined"; it now passes axe-core's source with the
  `axe.configure()` call to AxeBuilder as `axeSource`. The accessibility
  contract moves to 0.1.2 (a01 and the ruleset text).
  The `url` argument is written into the script as a string literal; a quote
  in it used to end the literal and turn the rest into code.
- **`designesy_monitor_score`**: m01 is "History supplied" (PASS with at
  least one earlier run, SKIP on a first run, which is then not scored)
  instead of an unconditional PASS; the alert email no longer says the URL
  was registered. The monitor contract moves to 0.1.2.

### Measured (engine 1.3.0)

The 30 leaderboard URLs, each fetched once on 2026-10-11 and scored by the
1.2.0 build and this one on the same bytes (scope auto-detected; 27 fetched,
nytimes.com, getdesy.com and cssdesignawards.com did not answer). Grades move
on four sites, scores on eight:

| Site | 1.2.0 | 1.3.0 | Why |
|---|---|---|---|
| primer.style | 90.4 A | 89.9 B | v11 and v13 FAIL: the 89.9 cap |
| github.com | 70 C | 65 D | v44 FAIL (status text): the new 65 ceiling |
| x.com | 90.2 A | 86.7 B | its theme is a `:root, :host` block, read for the first time: v42 finds 5 role-named against 226 hue-named colour tokens, and no role token aliases any of them (197 are referenced straight from the stylesheet's rules); v43 finds no ok/warn/error/info |
| stripe.com | 67.9 D | 70 C | v42 WARN to PASS: with aliases followed it counts 226 role-named against 59 hue-named colour tokens; 39 hue primitives that role tokens alias are the palette layer |
| vercel.com | 84.6 B | 81.1 B | as x.com: 1 role-named against 12 hue-named, v43 no status families |
| designesy.ai.studio | 77.5 C | 74.5 C | its 25 Tailwind hue tokens are read, no role token aliases them, all 25 are used straight from its rules |
| carbondesignsystem.com | 81.6 B | 82.8 B | v06 and v22 SKIP to PASS: its `oklch()` tokens are measured (`--muted-foreground` 4.73:1) |
| fwa.org | 51.5 F | 54.6 F | v42 SKIP to PASS: 13 role tokens that alias colours now count |

The other 19 scores are unchanged. No v34 status changes on any of the 27.

---

**@designesy/score 0.7.2** (npm), released on its own (`score-v0.7.2`). The
engine reports design contract v0.4.4, the version designesy.org serves; 0.7.1
reports v0.4.3. Engine 1.2.0 and its 44 checks keep their number.

### Changed

- **The engine reports contract v0.4.4.** `contractVersion` in the default
  output and `tool.version` in `--format canonical` read `v0.4.4`. v0.4.4 is
  the identity v1 colour system: Azure `#0A94FF` as `--signal`, Deep Azure
  `#016ABB` for light-theme text, links and focus, and ink `#010102` on an
  Azure fill; a new `--paper-white` (`#FFFFFF`, both themes) for every use
  that means white; the instrument pass gradient and inspection head
  (`--lv-pass-a` `#36A7FF`, `--lv-pass-b` `#0A94FF`, `--lv-head` `#36A7FF`
  dark and `#0A94FF` light) in the Azure family; grade D in rose, with light
  `--grade-d-ink` `#BE1F67`. The contract changes token values only: no
  check, weight or verdict.
- **v22 measures a declared primary action pair.** Merged with identity v1
  and first published here: a contract that declares both `--action` (the
  fill) and `--on-action` (the label) is measured on that pair, the one the
  button paints, so a better-contrast token elsewhere cannot stand in for a
  label that fails. Without both tokens v22 keeps the 0.7.1 reading, the
  better of `--paper` or `--ink` on `--signal`, so a site that declares
  neither scores as before. The site engine has run the same rule since the
  identity v1 merge; the engine version stays 1.2.0. For designesy.org the
  packed 0.7.2 and the published 0.7.1 agree on every verdict: v22 PASS at
  6.65:1 (now read as `--on-action` on `--action`), 40 PASS, 1 WARN, 3 MANUAL.

## [1.13.8] — 2026-10-11

**designesy-mcp 1.13.8** (PyPI, MCP registry, hosted `/api/mcp`): `designesy_tokens_score` counts a warning the way every other Designesy score does and reads DTCG aliases as references, and the site's own `/export/dtcg` holds DTCG values only.

### Changed

- **`designesy_tokens_score` counts a WARN as half a point.** It counted 0,
  while `designesy_motion_score`, the score engine and the npm
  `@designesy/tokens` validator count 0.5, so one file graded differently
  depending on which tool read it. The rule is now PASS=1, WARN=0.5, FAIL=0,
  SKIP not scored, stated in the result's `scoring`, the tool description and
  the tokens contract, which moves to 0.1.2 because its published rule
  changed. A file with 8 PASS, 1 WARN and 1 SKIP scores 94 (it scored 89).

### Fixed

- **Aliases are references, not values.** The validator read a DTCG alias
  such as `{space.16}` on a dimension token as a literal with no unit, so a
  file that aliased its dimensions got a WARN in t08 and another in t10. t08
  now checks the value an alias resolves to (through chains, `$root`
  included); an alias that resolves to nothing, loops, or names a token of
  another type is reported as such in t08, and an alias is never a deprecated
  pattern in t10. On www.designesy.org the token file `designesy_guardrails`
  emits goes from 78 (t08 and t10 WARN on `grid.gutter = {space.16}`) to 100.
- **`$root` tokens are checked.** The validator skipped every `$`-key, so a
  group's `$root` token (the 2025.10 name for a group's own value) was never
  counted. It is now a token at `group.$root`; the guardrails file for the
  test site counts 23 tokens where it counted 18.
- **The 2025.10 dimension form is read.** A dimension written
  `{ "value": 16, "unit": "px" }` was not looked at by t08; it is now, and
  its unit is checked.
- **`/export/dtcg` holds DTCG values only.** Seven `$value`s were CSS `var()`
  (the three interaction colors, such as `focus_ring = var(--signal-light)`,
  and the four font stacks), the five radii were strings such as `"6px"`, and
  each shadow held a CSS color string and lengths such as `"0"`. A var() that
  names a token the file exports is now the alias to it
  (`{color.signal.light}`, `{fontFamily.serif}`); font stacks are arrays of
  family names, with `var(--font-*)` replaced by the face next/font loads
  under it (checked against the contract's role text); dimensions and shadow
  lengths are `{ value, unit }`; shadow colors are structured. A contract
  value with no DTCG form now fails the build instead of shipping. The export
  still scores 100 (9 PASS, 0 WARN, 0 FAIL, t07 SKIP). Contract data the
  format cannot type stays verbatim in `$extensions.designesy`, as before.
- **Design-system contract header.** The comment named v0.4.2 and `updated`
  read 2026-10-04, before the 0.4.3 entry of 2026-10-09; both now match 0.4.3.
  Neither is hashed by the contract lock, and no contract value changed.

### Gates

- `scripts/check-mcp-accuracy.js` adds `tokens-warn-half`, `tokens-alias`
  and `export-dtcg`; on the previous main they report 20 findings.
- The shared tokens golden gains `aliases.json` and `alias-unresolved.json`,
  and `site-export.json` and `contract.json` are regenerated from the site.

## [1.13.7] — 2026-10-10

**designesy-mcp 1.13.7** (PyPI, MCP registry, hosted `/api/mcp`): six tools now return what their descriptions promise, and two tools no longer disagree about one page. Found by a tool-by-tool re-test of 1.13.6.

### Fixed

- **`designesy_a11y_score` checks carry their names.** The description
  promises `checks[{id, name, status}]`; the hosted tool returned
  `{id, status}`, because it read `name` from contract rows that keep the
  name under `item`. Each check is now `{id, name, status}` with the a11y
  contract's own name for its id. The hosted tool reads the contract module
  this deployment serves, typed, so a field the rows lack no longer compiles.
  The PyPI server already returned the names.
- **`designesy_guardrails` and `designesy_drift_score` use one definition of
  a fabricated token.** On www.designesy.org guardrails documented 158
  fabricated tokens while drift's d02 found none. Guardrails counted every
  `var()` name missing from a `:root` block, so references with a fallback,
  properties declared on a component and properties set in `style`
  attributes all counted. Both tools now call one function in the drift
  module: a property is fabricated when it is referenced with no fallback and
  declared nowhere. On www.designesy.org guardrails now documents 0, and its
  g05 total falls from 557 to 399.
- **`designesy_tokens_score` leaves SKIP out of the score.** A clean file
  whose t07 had no custom types to check scored 90, because the score was
  PASS / all ten checks x 100. It is now PASS / scored checks x 100 (WARN and
  FAIL still count 0), the result adds `skip_count` and a `scoring`
  statement, and the description states the rule, as `designesy_motion_score`
  does. The site's own `/export/dtcg` scores 100 (it scored 90). The tokens
  contract (0.1.1) states the new rule. The ten checks moved into
  `apps/site/app/lib/tokens-score.ts` with a line-for-line port in the PyPI
  server, and both produce one golden: the PyPI server now names each check
  with the contract's name (it used short names of its own) and writes the
  hosted server's detail text.
- **`designesy_guardrails` emits a valid DTCG 2025.10 token file in the
  site export's form.** It carried a `$schema` the export does not use,
  aliases written as CSS variables (`{--muted-dim}`), bare hex colors, the
  non-DTCG types `spacing` and `string`, and a `$meta` root key, and it
  dropped a property whenever another one needed its name as a group. It now
  uses the export's `$schema`, `{colorSpace, components, alpha}` colors,
  `{group.token}` aliases that resolve, `$root` for a property that is also a
  group, and DTCG types only; values the format cannot type are kept verbatim
  in `$extensions.designesy.css`. On www.designesy.org: bare hex 27 to 0,
  CSS-variable aliases 26 to 0, non-DTCG types 112 to 0, dropped properties
  24 to 0, and the server's own tokens validator 60 with a t05 FAIL to 78
  with no FAIL (t08 and t10 WARN on one dimension alias, `{space.16}`, which
  the validator reads as a value with no unit). On the 22 reachable leaderboard sites that declare `:root`
  tokens, the emitted file failed that validator on 19 and now fails it on
  none. Structured values make the result larger (designesy.org 89,963 to
  108,942 characters; 26 sites measured, about 7 KB to about 530 KB), and
  the descriptions state the new sizes. The export and guardrails share the
  schema URL and the color parser (`apps/site/app/lib/dtcg.ts`); the export's
  output is unchanged.
- **`designesy_monitor_score` m09 reports the design contract version.** It
  read the scanned site's `agent.json` version, which on www.designesy.org is
  the catalog's (0.1.7), while `designesy_score` reported v0.4.3. m09 now
  reports the version `/api/score` reads from the contract module. The
  monitor contract (0.1.1) describes m09 that way.
- **`designesy_compare` rounds its score delta.** It printed
  `15.400000000000006` for scores of 100 and 84.6. The delta and both scores
  are rounded to two decimals, as the tool's contrast figures already were.
- **The acoustic-tokens version reads from its module.** The catalog's
  machine-export line and the export's download name said v0.1.1 while
  `acoustic-tokens.ts` and `/acoustic-tokens.json` serve 0.2.0 (its version
  history ends at 0.2.0, the extended cues). Both now read the module's
  version, as do the catalog lines for the tokens, a11y, motion and
  components contracts.

### Added

- **`scripts/check-mcp-accuracy.js`** (build and CI): runs the real route
  modules offline on a made-up site and holds the six tools above to their
  descriptions and to each other. `--measure <url>` prints what guardrails
  and drift report about one live page. Its loader,
  `scripts/lib/route-harness.js`, transpiles the site's TypeScript and stubs
  only the network, so the same check can run against another checkout.
- **`check-catalog-version-binding.js` reads the machine-export lines.** A
  line that states a version must state the one its export serves.

## [1.13.6] — 2026-10-10

**designesy-mcp 1.13.6** (PyPI, MCP registry, hosted `/api/mcp`): `designesy_motion_score` reports each verdict under its own check, `designesy_report` and `designesy_guardrails` take an option that returns less, and the drift engine stops counting fallbacks and style-attribute declarations as fabricated tokens (Anthropic Software Directory Policy 2B, 5B).

### Fixed

- **`designesy_motion_score` verdicts sit under the right check (policy 2B).**
  The tool computed ten checks of its own (required fields, version, frame
  rate, dimensions, layers, in/out points, markers, deprecated layers, a §16
  placeholder, schema) and named them with the motion contract's m01-m10 by
  array position. The contract's checks are different, so every verdict sat
  under another check's name: on a file with zero layers, no markers and no
  meta, "meta object present" FAILed with "layers: 0", "markers array present"
  PASSed with "w: 100, h: 100", and m09 listed the ten standards as ", , , ,"
  because it read fields the contract does not have. Both servers now run the
  contract's ten checks, each under its own id and the contract's name for it:
  m01 the schema's top-level animation object, m02 the required fields, m03 no
  4.x Bodymovin version, m04 a markers array, m05 a meta object, m06 a
  reduced-motion path (a marker or slot named for it, or a meta note of an
  external wrapper), m07 keyframe easing (linear, ease and ease-in fail), m08
  duration within 300 ms, and m09 and m10, which concern the page that embeds
  the file. A check a file cannot settle returns SKIP with the reason, never a
  PASS: m01 does not validate layer contents, so a clean file is SKIP, and m09
  and m10 cite their standard by number and rule from the contract. The score
  now follows the contract (WARN counts 0.5, SKIP is not scored), the result
  adds `skip_count` and `scoring`, and `validator_note` points at the schema
  URL that exists (the old one was a 404). The hosted tool reads the contract
  this deployment serves instead of fetching it from production.
- **The drift engine's d02 and d12 stop failing on properties nobody
  fabricated.** On www.designesy.org d02 (No fabricated tokens) and d12 (Token
  alias chains resolve) FAILed on 13 properties. Of the 29 undeclared names on
  the home page, 24 are always referenced with a fallback, `var(--x, 4px)`,
  and 5 are declared in `style` attributes by React style objects; none is
  referenced bare and declared nowhere. d02 now counts a property as
  fabricated only when it is referenced with no fallback and declared nowhere:
  not in a stylesheet, a `<style>` block or a `style` attribute. d12 reads
  each chain whole, so one that ends in a fallback (`var(--x, var(--y, 4px))`)
  resolves and one that ends in an undeclared property still dangles; it also
  no longer reads a reference inside another `var()`'s fallback as a chain of
  its own. d11 counts a property set in a `style` attribute as declared. A
  property referenced bare and declared nowhere still FAILs. `/api/drift` and
  `/api/monitor` read the attributes through one shared function and pass them
  to `runDriftChecks`, so the two engines agree. On the leaderboard cohort
  (27 of 30 sites reachable), drift and monitor scores move on 5 sites and no
  others: www.designesy.org 83 to 100, atlassian.design 67 to 88,
  designesy.ai.studio 75 to 83, stitch.withgoogle.com 63 to 67, linear.app 42
  to 46. The leaderboard ranks by `/api/score` alone and does not move; the
  report composite moves by 0.3 of the drift change.

### Added

- **`designesy_report` takes `detail` (policy 5B).** The full result is about
  75 to 100 KB of JSON on the ten sites measured (designesy.org 100,166
  characters), because it carries each engine's whole result beside the merged
  check list. `detail: "summary"` returns the same keys with fewer rows: the
  composite, the totals, each engine's score, grade and counts, and only the
  checks and synthesis entries that did not PASS, plus `omitted` counting what
  was left out (designesy.org 3,773 characters; 4 to 31 KB across the ten
  sites). `"full"`, the default, returns what the tool always returned.
- **`designesy_guardrails` takes `parts` (policy 5B).** The full bundle grows
  with a site's token count: about 10 KB to about 500 KB on the ten sites
  measured (designesy.org 89,963 characters). `parts`, a list of bundle file
  names (`tokens`, `lintConfig`, `agentRules`, `componentContract`,
  `antiPatterns`, `designMd`), returns only those files and keeps the score,
  grade, counts and checks. An unknown name, an empty list or a value that is
  not a list of strings returns an error (`isError: true`) listing the valid
  parts, before the engine runs, as `designesy_contract`'s `sections` does.
- **The two servers' motion checks and trimming are gated.** The PyPI suite
  (`test_motion_score.py`, `test_trim.py`) and `check-mcp-tool-parity.js` run
  their own implementation on the same Lottie fixtures and captured results
  and compare with one golden file each; the gate also checks that the
  fixtures' contract is the one the site serves.
- **d02 and d12 are checked on fixture pages.** `check-d02-coverage.js` runs
  ten pages through the shared drift checks, assembled the way `/api/drift`
  assembles them, including true positives that must still FAIL.

## [1.13.5] — 2026-10-10

**designesy-mcp 1.13.5** (PyPI, MCP registry): no result or error the PyPI server returns carries a local file path.

### Fixed

- **The PyPI server scrubs local paths from what it returns.** A caught
  error's text could carry the file system of the machine running the server:
  the browser-probe errors (v02, v21), a failed `/api/score` call and the
  JSON-RPC error messages quoted the exception as raised, path included.
  `_scrub_local_paths` replaces absolute paths (a drive letter, a UNC share, a
  POSIX home, temp or system root), `file://` URLs and npm cache segments with
  "a local path", "a local file" or "the npm cache", keeps the clause that
  says what failed, and runs on every offline check detail too. It mirrors
  `sanitizeErrorText` in the TypeScript engines, and
  `test/test_error_text.py` shares their cases.

### Also merged since 1.13.4

**@designesy/score 0.7.1** (npm), released on its own (`score-v0.7.1`).
Engine 1.2.0, unchanged: no check, verdict or weight changes. Under `npx`, v37
now runs the way it already runs on designesy.org, and no result carries a
local file path.

- **v37 runs under `npx @designesy/score`.** The engine lints a site's
  `/DESIGN.md` with Google's `@google/design.md` linter, but 0.7.0 did not
  declare the package, so under `npx` the import failed and v37 reported
  MANUAL for every site that serves a DESIGN.md. 0.7.1 declares
  `@google/design.md` 0.4.0 (Apache-2.0), the version the hosted engine runs,
  as an optional dependency, which npm installs by default. For designesy.org
  the CLI now returns what the site returns: 41 PASS and 3 MANUAL (v02, v04 and
  v21, which need a browser), where 0.7.0 returned 40 PASS and 4 MANUAL. An
  install that omits optional dependencies keeps the 0.7.0 behaviour for v37
  (MANUAL, weight 0). The package's README and description no longer say
  "zero dependencies": the engine needs none, and this one is optional.
- **No result carries a local file path.** 0.7.0's v37 detail quoted Node's
  error verbatim, including the absolute path of the npm cache it ran from,
  and with it the name of the account that ran the CLI. Both engine copies now
  pass every check detail, and the site's 502 error text, through one shared
  `sanitizeErrorText`: absolute paths (a drive letter, a UNC share, a POSIX
  home, temp or system root), `file://` URLs and npm cache segments become "a
  local path", "a local file" or "the npm cache", and the clause that says
  what failed stays ("Cannot find package '@google/design.md' imported from a
  local path"). The source-drift gate compares the function and the
  orchestrators' call to it. `test/error-text.test.mjs` pins the cases, each
  failing with the sanitiser removed.

## [1.13.4] — 2026-10-10

**designesy-mcp 1.13.4** (PyPI, MCP registry, hosted `/api/mcp`): tool output reads as reference data, `designesy_contract` returns only the sections you ask for, and every description matches what its tool returns (Anthropic Software Directory Policy 2B, 2F, 5B).

### Changed

- **The document tools return labeled reference data, never an agent prompt
  (policy 2F).** `designesy_llms_txt`, `designesy_llms_full_txt`,
  `designesy_agent_json` and `designesy_skill_md` now return JSON:
  `{ kind: "published_document", source_url, media_type, note, ... }`, with
  the published text in `content` (or the published object in `document`).
  Any part written as steps or a prompt for an AI agent is left out and named:
  a markdown section keeps its heading and its body becomes a one-line marker
  (listed in `omitted_sections`), and a JSON field is removed (listed in
  `omitted_fields`). Today that is the ingest steps of `/llms.txt`, the ingest
  protocol, the "Agents:" usage line and the paste-ready agent prompt of
  `/llms-full.txt`, and `ingest.steps` of `/.well-known/agent.json`. The
  published files are unchanged; only what the tools return changed. Until
  now a tool result could carry "You are working with Designesy..." and "If
  machine_url is present, fetch it for structured rules", which, inside a
  conversation, read as instructions to the assistant.
- **`designesy_design_review` returns the rubric without the kit's agent
  prompt.** The result is `{ kind: "review_rubric", source_url, note, kit,
  when_to_use, required_inputs, dimensions[8], output_format,
  verification_checklist, anti_patterns, rationalizations, kit_prompt_url,
  kit_prompt_note, omitted_fields }`, plus `inputs` when artifact, purpose,
  context or rules are passed. The prompt told its reader to fetch the machine
  kit and contract "for structured rules"; everything a review needs from it
  is already a field here, and a person can still copy it from
  `kit_prompt_url`. This also fixes the hosted tool's filled form, which mapped
  each dimension to fields the kit does not have (`name`, `question`,
  `weight`) and returned eight empty objects, and the PyPI tool's, which
  replaced placeholders the prompt does not contain and defaulted `rules` to
  contract v0.3.0.

### Added

- **`designesy_contract` takes `sections` (policy 5B).** The full contract is
  about 100 KB of JSON (roughly 25k tokens) and the only way to trim it was one
  named section. `sections`, a list of top-level keys, returns `id`, `version`
  and only those keys. The default is still the full contract, and `section`
  still returns `{ section, data }`. An unknown name, an empty list, or a value
  that is not a list of strings returns an error (`isError: true`) naming the
  unknown keys and listing every valid one; the PyPI server's unknown-section
  reply used to be a success.
- **The two servers' reference-data output is gated.** The PyPI suite
  (`test_reference_data.py`) and `check-mcp-tool-parity.js` run their own
  implementation on the same published-document fixtures and compare with one
  golden file, and both check that the two directive patterns are the same.

### Fixed

- **Descriptions match what the tools return (policy 2B).** `designesy_llms_txt`
  said "~500 tokens" for a brief of about 6,900 characters (about 1,700
  tokens), and `designesy_llms_full_txt` "~3000" for about 16,000 characters.
  Both now state ranges that hold ("a few thousand characters", "over ten
  thousand"). `designesy_contract` said "cached ~24h server-side" while the
  servers cache it for 5 minutes; the hosted description now derives the
  contract's size and key list from the contract it serves.
  `designesy_agent_json` named keys the document does not have
  (`ingest_protocol`, `package_index`, `permission_policy`,
  `citation_templates`). `designesy_tokens_score` and `designesy_motion_score`
  promised a `valid` field neither returns and left SKIP out of the statuses.
- The docs page (`/docs/mcp`) and both READMEs describe the new output.

## [1.13.3] — 2026-10-09

Released together: **engine 1.2.0** (designesy.org, `/api/score`, the MCP
endpoint), **@designesy/score 0.7.0** (npm), and **designesy-mcp 1.13.3** (PyPI,
MCP registry). Headlines: two checks found on this site, v44 and v45, join every score; the S2 and S8 anti-slop rules stop
firing on components and prose; the npm engine's accessibility floor matches
the site's. Contract mode moves to engine 1.3.0.

### Added

- **Engine 1.2.0: v44 and v45, two defects this site shipped and fixed.**
  `ENGINE_VERSION` is now `1.2.0`. Both engine copies carry the identical change
  and the source-drift gate reports them in agreement.

  - **v44 (accessibility): status colors used as text meet contrast in every
    declared theme.** A color picked to mark a state (a dot or a bar, where 3:1
    is enough) gets reused to write the word for that state, which needs 4.5:1.
    On designesy.org the light `--warn` #b07d04 painted status words at 3.51:1
    on #fbfbfc; mixed toward the ink, `color-mix(in oklab, var(--warn) 70%,
    var(--ink))`, it paints #7f5e21 at 5.76:1. The check measures every
    `color` that reads a status color (directly, through one alias, or at
    reduced alpha) in every theme the stylesheet declares (`:root`,
    `[data-theme]` and `.dark`/`.light` blocks, including attribute
    combinations, and `prefers-color-scheme` blocks). A theme named by part of
    a compound theme selector also reads that compound's tokens before the
    root's: primer.style declares its dark `--fgColor-danger` only under
    `[data-color-mode=dark][data-dark-theme=dark]`. It resolves `var()`
    chains, `color-mix()` in srgb, oklab and oklch (rounded to the 8-bit color
    a browser paints), `light-dark()` and relative color syntax.
    It measures on a surface the stylesheet attests: the rule's own background,
    another rule's for the same element, or the nearest ancestor compound's in
    the same selector (a `:hover` ancestor's own fill, else its fill without the
    state), with translucent fills composited over the next surface out, else
    the theme's page background. When an ancestor in an interactive state
    (hover, active, focus, checked, expanded, selected, open) paints no fill
    the stylesheet declares, the surface is unresolved and the finding WARNs at
    most: v44 never FAILs a pairing it cannot attest. Text needs 4.5:1, large
    text (24px, or 18.66px bold) 3:1. A non-text use is a graphic under WCAG
    1.4.11 and needs 3:1: an svg subject, a class whose role word is icon,
    octicon, glyph, spinner or indicator (or an `icon-`/`octicon-` prefix), a
    progress or meter bar, a color named for an icon (`--button-danger-iconColor`),
    or an element that paints its own background with `currentColor`. Only a
    color named as a status (ok, success, warn, warning, error, danger, fail,
    destructive, info, grade-a to grade-f) can FAIL, and only where it
    resolves to a hue (Oklch chroma 0.06 or more). White, grey or near-grey
    text under a status name (a counter or a keyboard hint on a danger button)
    WARNs at most, with its ratio kept: it is a general text-contrast miss, not
    a status color. A hue that counts only
    because the stylesheet also paints it as a fill or border WARNs at most,
    because its real surface is often a fill on an ancestor that a static
    reading cannot see. Disabled states are exempt, as WCAG 1.4.3 exempts
    inactive controls. SKIP when no status color is used as text. Results carry
    `evidence`: up to 20 measured uses (selector, token, theme, color,
    background, ratio, threshold) and a count of the rest. A ratio that misses
    its threshold by less than a rounding step is shown rounded down (4.49, not
    4.50, against 4.5).
  - **v45 (motion): pausing motion keeps content visible.** A site-level pause
    (`animation-play-state: paused` on every element, under an attribute or
    class on the document or inside `prefers-reduced-motion: reduce`) holds
    each animation on its current frame. An entrance whose first keyframe is
    opacity 0 is then held invisible; on designesy.org a paused visitor got
    empty pages. Each one-shot entrance that the pause holds must end or be
    removed under it: `animation: none`, `animation-play-state: running`, or a
    negative `animation-delay` at least as long as the animation (the site uses
    -3600s). FAIL without one, WARN when the override's selector or scope does
    not clearly match, SKIP when no rule pauses every element.

  **Legacy scores gain both checks.** A request without a
  contract returns what engine 1.1.0 returned except for v44 and v45. The
  registry grows from 42 to 44 checks, and 39 to 41 of them are scored.
  Category weights are unchanged (accessibility 15, motion 10, of 117), so each
  accessibility check now carries 15/7 = 2.14 points where it carried 2.5, and
  each motion check 2.0 where it carried 2.5. A SKIP leaves a score where it
  was.

### Fixed

- **S2 and S8 stopped deducting for components and prose.** designesy.org lost
  10 points to them, every one a false positive.
  - **S2, "Full-page gradient background"**, counted `inset: 0` as full-bleed,
    but `inset: 0` fills the nearest positioned ancestor. All three hits on
    designesy.org were components: a 1px window sheen, a cell fill and a heatmap
    bar. A gradient now needs viewport evidence: it is painted on `html`, `body`
    or `:root`, or the rule is `position: fixed` and pinned to all four edges,
    or it is sized in viewport units. `border-radius: inherit` marks a
    component, and a gradient sized to 1px by `background-size` is a hairline.
  - **S8, "AI-pill badge text"**, matched the whole HTML with no word boundary,
    so "Generate" matched "generates" and "AI-generated", and it read the
    framework's `<script>` payload, counting each sentence twice. It now strips
    `<script>`, `<style>`, `<template>` and comments, matches whole words, and
    counts only the text of a pill: an element whose class or role names a
    badge, pill, chip, tag or CTA, a button, or a link, holding 40 characters
    or fewer. A real "AI-powered" badge still counts.
- **The npm engine's accessibility floor matches the site's.** The site caps a
  score at 70 when the accessibility category is under 60% (WARN counts half),
  as /methodology documents. `@designesy/score` capped at 70 on any
  accessibility FAIL, so the CLI scored some pages lower than the site (with
  v44, primer.style 70 in the CLI against 89.8 on the site). The score
  arithmetic is now one function, `scoreArithmetic`, in both copies, and the
  source-drift gate compares it and each orchestrator's call to it; a test
  re-introduces the old floor in one copy and requires a finding.
- **Scores carry one decimal, without float noise.** The shared score
  arithmetic subtracted a fractional slop total and added the originality lift
  without rounding, so a page weighted 72.6 with 20 points of slop and a +4
  lift scored 56.599999999999994 in both engines. It now rounds to one
  decimal, the precision scores are shown at, after both steps. No cohort
  score moves by more than that noise.
- **`@designesy/score` reports the current contract.** `CONTRACT_VERSION` read
  `v0.4.1` in 0.6.0 while the site served v0.4.3. It reads `v0.4.3`, and a
  test now compares it with the site's contract source.

### Changed

- **`@designesy/score` 0.7.0 (npm)** ships engine 1.2.0. The package exports
  one new type, `CheckEvidence`, and `CheckResult` gains an optional `evidence`
  field (additive). The v24 hard-fail ceiling
  reason now matches the site's wording.
- **`designesy-score` (npm) stays retired.** It is not republished; its
  deprecation notice now points to `@designesy/score` with 44 checks and
  contract v0.4.3.
- **designesy-mcp 1.13.3 (PyPI).** The offline fallback mirrors engine 1.2.0
  and contract v0.4.3. v44 and v45 are listed in `engine.not_run` with a reason,
  so 27 of the 44 checks run offline. The tool descriptions state 44 checks,
  and the remote-score note reads the check count from the engine's reply. The
  offline engine's golden covers 118 cases and 229 runs.
- **The four engines' check grid on /score follows the check count.** Its
  lattice was written into the stylesheet for 42 cells (3 x 14 wide, 7 x 6
  narrow) and left a last row of two at 44. It is derived from the contract
  score's count: 4 x 11 wide and 11 x 4 narrow at 44.
- **Calibration corpus 1.3.0**: seven fixtures for v44 and v45 (32 in all).
  `test/engine-1-2-0.test.mjs` pins each rule's edges and both slop fixes.

**Leaderboard impact, measured.** The HTML and CSS of the 30 seed sites were
fetched once on 2026-10-09 with GET requests, one site at a time, and scored
by engine 1.1.0 and engine 1.2.0 on the same bytes. The scores below use the
site's arithmetic. The DESIGN.md probe (v37) was off in both runs, so a site
that serves a DESIGN.md can differ from its live score by that check. 26 of 30
sites were reachable; nytimes.com and cssdesignawards.com returned 403,
getdesy.com refused the connection and awwwards.com timed out. v44: 1 FAIL,
9 WARN, 4 PASS, 12 SKIP. v45: 1 PASS (designesy.org), 25 SKIP. The new checks
alone move 8 sites by -1.8 to +1.2 (mean -0.02); the slop fixes alone move 11
by 0 to +13 (mean +2.49); together 14 sites move, by 0 to +12.3 (mean +2.2),
and six change grade. The live leaderboard keeps its current scores until the
re-score that runs on release.

  | Site | v44 | v45 | S2, S8 findings | Score: 1.1.0 → 1.2.0 | v44/v45 | S2/S8 | Delta | Grade |
  |---|---|---|---|---|---|---|---|---|
  | linear.app | WARN | SKIP | S2 21 → 0; S8 9 → 0 | 70.0 → 70.0 | 0 | 0 | 0 | C |
  | vercel.com | SKIP | SKIP | S2 1 → 0 | 81.0 → 86.0 | 0 | +5 | +5 | B |
  | stripe.com | WARN | SKIP | S2 1 → 0; S8 12 → 0 | 66.9 → 67.9 | 0 | +1 | +1 | D |
  | apple.com | SKIP | SKIP | no change | 83.1 → 83.1 | 0 | 0 | 0 | B |
  | nytimes.com | not reached | | | | | | | |
  | mozaika.design | SKIP | SKIP | no change | 65.1 → 65.1 | 0 | 0 | 0 | D |
  | www.designesy.org | PASS | PASS | S2 3 → 0; S8 6 → 0 | 98.0 → 100.0 | 0 | +2 | +2 | A |
  | designesy.ai.studio | PASS | SKIP | no change | 77.7 → 78.5 | +0.8 | 0 | +0.8 | C |
  | getdesy.com | not reached | | | | | | | |
  | stitch.withgoogle.com | SKIP | SKIP | S8 4 → 0 | 64.4 → 69.4 | 0 | +5 | +5 | D |
  | zeroheight.com | WARN | SKIP | S8 3 → 0 | 70.0 → 70.0 | 0 | 0 | 0 | C |
  | roastbyai.com | SKIP | SKIP | S8 4 → 0 | 74.7 → 82.7 | 0 | +8 | +8 | C → B |
  | atlassian.design | PASS | SKIP | no change | 91.9 → 93.1 | +1.2 | 0 | +1.2 | A |
  | primer.style | WARN | SKIP | S2 2 → 0; S8 1 → 0 | 85.4 → 91.6 | -1.8 | +8 | +6.2 | B → A |
  | carbondesignsystem.com | WARN | SKIP | S2 3 → 0; S8 2 → 0 | 69.3 → 81.6 | -0.7 | +13 | +12.3 | D → B |
  | spectrum.adobe.com | SKIP | SKIP | no change | 69.1 → 69.1 | 0 | 0 | 0 | D |
  | m3.material.io | WARN | SKIP | no change | 66.4 → 66.4 | 0 | 0 | 0 | D |
  | radix-ui.com | WARN | SKIP | S2 2 → 0 | 65.2 → 70.0 | +0.4 | +4.8 | +4.8 | D → C |
  | geist.dev | SKIP | SKIP | no change | 64.4 → 64.4 | 0 | 0 | 0 | D |
  | plex.ibm.com | SKIP | SKIP | no change | 57.1 → 57.1 | 0 | 0 | 0 | F |
  | awwwards.com | not reached | | | | | | | |
  | fwa.org | WARN | SKIP | S8 1 → 0 | 47.9 → 51.5 | +0.6 | +3 | +3.6 | F |
  | cssdesignawards.com | not reached | | | | | | | |
  | pentagram.com | SKIP | SKIP | S8 4 → 0 | 56.6 → 56.6 | 0 | 0 | 0 | F |
  | vam.ac.uk | SKIP | SKIP | S2 7 → 0 | 70.0 → 70.0 | 0 | 0 | 0 | C |
  | github.com | FAIL | SKIP | S2 5 → 0; S8 6 → 0 | 68.5 → 70.0 | -1.8 | +10 | +1.5 | D → C |
  | notion.so | WARN | SKIP | S2 2 → 1 | 65.5 → 65.5 | 0 | 0 | 0 | D |
  | figma.com | SKIP | SKIP | S8 250 → 0 | 79.4 → 84.4 | 0 | +5 | +5 | C → B |
  | x.com | SKIP | SKIP | no change | 90.2 → 90.2 | 0 | 0 | 0 | A |
  | wikipedia.org | PASS | SKIP | no change | 83.0 → 83.8 | +0.8 | 0 | +0.8 | B |

  A WARN carries half credit, so whether it raises or lowers a score depends on
  where the accessibility category already stands; on this cohort the v44 WARNs
  move scores by -1.8 to +0.6. A score that holds at 70 (linear.app,
  zeroheight.com, vam.ac.uk) is held by the accessibility floor. pentagram.com
  stays at 56.6 because its slop deduction is still at the 20-point cap without
  S8.

  **The one v44 FAIL, read by hand**, each finding against the stylesheet it
  came from. carbondesignsystem.com WARNs: its progress bar and status icon
  (`--cds-support-success`, 3.05:1) are graphics and clear 3:1, and a
  ghost-button color it also paints as a mark stays a WARN. primer.style WARNs:
  its two misses are neutral text under a danger name, the danger button's
  counter on hover (white on 20% white over #cf222e, #d94e58, 4.05:1) and its
  keyboard hint in the dark theme (#9198a1 on #2a313c, 4.497:1). github.com
  FAILs on 83 hues, in five groups. 43 are in the Dark Dimmed theme, with both
  values from its `dark_dimmed` theme file: `--fgColor-danger` #e5534b on
  #212830 (4.02:1) 33 times, and 10 danger labels and buttons on that theme's
  surfaces (3.30 to 4.36:1). 4 are Primer Brand's dark red #fa383d on the Dark
  Dimmed canvas (4.04:1). 27 are Primer Brand colors when the appearance
  follows the system and a dark theme fills the day slot
  (`[data-color-mode=auto][data-light-theme=dark]` and its dimmed and
  high-contrast variants): the brand declares only `[data-color-mode=light]`
  and `[data-color-mode=dark]`, so it keeps its light palette on the dark
  canvas (2.78 to 4.41:1). The cascade produces that as written; only a
  signed-in visitor with those settings reaches it. 8 are
  `--brand-color-success-emphasis` as text, 2.46:1 on white and 2.13 to
  2.94:1 in the dark themes, under 3:1 even as a graphic. 1 is an alert
  counter in the light colorblind theme, #bc4c00 on #f0f1f2 (4.45:1). Its 12
  neutral counters and keyboard hints WARN.

## [1.13.2] — 2026-10-09

**designesy-mcp 1.13.2** (PyPI, MCP registry): every tool declares a title and the four MCP annotation hints.

### Added

- **MCP tool titles and annotations.** Each of the 17 tools on the hosted
  endpoint (`/api/mcp`) and in the PyPI stdio server now declares a `title`
  (as `Tool.title` and `annotations.title`) and all four MCP 2025-06-18 hints:
  `readOnlyHint`, `destructiveHint`, `idempotentHint` and `openWorldHint`.
  Every value was read from the handler and the API route it calls. Sixteen
  tools are read-only. `designesy_monitor_score` is marked `readOnlyHint:
  false`, `destructiveHint: false` and `idempotentHint: false`, because
  `/api/monitor` sends a drift-alert email through Resend when the caller
  passes `email`, an alert fires and the server has a Resend key.
  `designesy_a11y_score` and the seven document tools are closed world; the
  tools that fetch a caller's URL are open world.
- **The annotations are gated.** `check-mcp-tool-parity.js` fails when a tool
  lacks a title or one of the four hints, when the route does not apply a
  tool's own entry, or when the PyPI server's titles and hints differ from the
  hosted endpoint's. The Python suite (`test_tool_annotations.py`) asserts the
  same from the package side, against the served `tools/list`.

### Fixed

- **The PyPI summary and README no longer call the server read-only.** Both
  said it never writes anywhere, while `designesy_monitor_score` can send
  email. The summary now reads "Read-only except monitor alerts, which can send
  email when configured", and the README's Safety section states when the email
  goes out.

## [1.13.1] — 2026-10-08

**designesy-mcp 1.13.1** (PyPI, MCP registry): the offline fallback mirrors engine 1.1.0 under a drift gate.

### Changed

- **PyPI MCP server: the offline fallback mirrors engine 1.1.0, under a drift
  gate.** When the live engine is unreachable, `designesy_score` (format
  `designesy`) falls back to a Python engine in `packages/designesy-mcp`.
  Nothing compared it with the live engine. Measured against the new golden, it
  disagreed with the live engine's status on at least one run for 23 of its 26
  checks (only v03, v07 and v09 agreed everywhere), and it raised `ValueError`
  on `scale(0.9.5)`.

  - Its 26 checks are now ports of the TypeScript checks, with the same item,
    category, status and detail, the same token inference, and the same scope
    filter. v05, v14 and v18 carry their 1.1.0 behaviour, and v27 is added with
    its 1.1.0 behaviour, so 27 of the 42 checks run offline.
  - `scope` now applies offline, requested or auto-detected from the URL as the
    live engine does. It used to be dropped with a `scope_note`.
  - v02, v04 and v21 read MANUAL without a browser, as in the live engine
    (all three read SKIP before).
  - The result names itself: `engine.kind` is `offline`,
    `engine.mirrors_engine_version` is `1.1.0`, `engine.not_run` lists the 15
    checks it does not run (each with a reason in the source), and `scope` is
    reported. Its score stays an unweighted pass rate over the checks it runs,
    and its note says that this is not the live engine's score.
  - It collects CSS the way the live route does (inline first, then each
    distinct stylesheet linked with `rel` before `href`, at most 60), and no
    longer fetches the contract from designesy.org, which only the old v01 used.

  **Drift gate.** `packages/score/scripts/export-offline-golden.mjs` scores the
  25 offline corpus fixtures, the recorded parity page, 77 edge inputs and 8
  scope auto-detection cases with the built TypeScript engine, under both scopes
  (215 runs), and writes `packages/designesy-mcp/test/fixtures/offline-engine-golden.json`.
  `test_offline_engine_parity.py` requires the Python engine to match every run,
  check by check, and requires its ported and listed checks to be exactly the
  live engine's 42. CI runs the exporter with `--check`. No version is bumped.


## [1.13.0] — 2026-10-08

Released together: **designesy-mcp 1.13.0** (PyPI, MCP registry) and
**@designesy/score 0.6.0** (npm). The entries below were merged since 1.12.2.
Headlines: engine 1.1.0 (v05, v27, v14/v18 tiering, the 13-type DTCG list) now
ships in the npm CLI's bundled engine; the PyPI `designesy_score` tool passes
`format` and `scope` through to the engine and identifies itself as
`designesy-mcp/1.13.0`.

### Changed

- **`@designesy/score` 0.5.0 — the standalone engine is converged with the site
  engine; no known debt remains.** The two hand-maintained copies of the 42-check
  engine had 13 unported fixes, so the CLI and the site could score the same page
  differently. All 13 are ported (#169) and the drift baseline is down from 15
  divergences to 4 — all genuine transport splits (`route.ts` attaches a receipt
  and takes a `Date`; the package fetches via an SSRF-guarded `httpsFetch`).
  Behaviour that changes for CLI users:

  - **v38** — `aria-hidden` subtrees are stripped before text extraction (tag
    removal used to FUSE neighbouring text into strings nobody wrote), a 1–2
    character label falls back to its `aria-label`, and selection controls
    (`aria-pressed`, `role="radio"`, `<button name= value=>`) are no longer read
    as non-verb commands. Icon-only buttons and radio groups stop failing.
  - **v37** — returning `PASS` when the `@google/design.md` linter was not
    installed **asserted validation that never ran**. It now returns `WARN`, and
    distinguishes "linter missing" from "linter threw", which need different fixes.
  - **v26, S2, S8, S9, S11, S12** — font-family and slop checks now match the
    site: the grid-pattern exemption accepts `color-mix()`/`var()`/hex stops in
    either order (a hairline-grid background was flagged at severity 5), and the
    slop checks are suppressed on a page that *documents* the rules, which
    previously cost points for publishing one's own rule registry.
  - **Alias resolution** — an alias resolving to an empty string no longer stops
    the search, so a later alias with a real value is still used.
  - **`emitReview`** — an all-`SKIP` result printed **"Approve"** for a page
    nothing had evaluated. It now reads "Not scored".

  **Public API (additive):** `deriveVerdict` and `statusToSeverity` are exported.
  The verdict rule is now shared by every emission format so they cannot disagree
  about the same result. Nothing was removed.

  **Guard added:** the source-drift gate also pins the package's exported
  surface. Its body comparison drops the `export` keyword by design (a route and
  a package legitimately differ on it), which made an accidental API change
  invisible — verified directly, then covered by a test with its own control.

### Fixed

- **Engine 1.1.0 (2026-10-08): four baseline defects fixed; 21 of the 30
  leaderboard sites change at least one verdict.** `ENGINE_VERSION` is now
  `1.1.0`, so every result and receipt scored from here on names the build that
  produced it. Both engine copies (`apps/site/app/api/score/route.ts` and
  `packages/score/src/engine.ts`) carry the identical change; the source-drift
  gate reports them in agreement.

  - **v05: motion gated behind `prefers-reduced-motion: no-preference` passes.**
    Declaring motion only inside a `no-preference` block is a recommended way to
    honour reduced motion, because a user who asked for less never receives it.
    Engine 1.0.0 accepted only a `reduce` block and WARNed this pattern. The block
    has to opt into motion: an animation, a transition, smooth scrolling or a view
    transition. An empty block still WARNs, and so does a block that only switches
    motion off (the `reduce` kill switch filed under the wrong query, which stills
    motion for users with no preference and leaves it running for users who asked
    for less). The existing regression fixture `broken-reduced-motion-inverted`
    pins that last case and still reads WARN.
  - **v27: a page with no field to zoom into reads SKIP.** When the CSS shows
    neither a sub-16px input rule nor a 16px floor, a page whose HTML carries no
    text input, textarea or select now reads SKIP, as v38 already does for a page
    with no buttons. It used to read WARN. Inputs that take no typed text (hidden,
    checkbox, radio, submit, button, reset, image, file, range, color) do not
    count as fields. A sub-16px input rule still FAILs and a declared floor still
    PASSes, on any page.
  - **v14 and v18 move to Tier 2.** Both encode Designesy Cadence taste (the
    Cadence umbrella rule set, and `text-wrap: balance` plus `pretty`) yet sat in
    Tier 1, so `scope=universal` WARNed external sites for not adopting them.
    Their absence now reads SKIP under `scope=universal`, the treatment v15, v19,
    v20 and x01 to x03 already receive. `scope=contract`, which designesy.org is
    scored under, is unchanged.
  - **MCP DTCG validator (t06, t07): the type list is the 13 types DTCG 2025.10
    defines.** `cubicBezier` was missing, so a conformant easing token WARNed on
    t06 and t07. Seven names the format does not define (`string`, `boolean`,
    `link`, `borderStyle`, `borderWeight`, `radius`, `spacing`) were accepted as
    standard. Fixed in the hosted endpoint (`apps/site/app/api/mcp/route.ts`) and
    in the Python package, whose tests now assert that the two lists are equal.
    This tool is separate from the site score, so no leaderboard verdict moves
    with it. `packages/tokens` keeps its own 15-type list (it also accepts
    `string` and `boolean`) and is untouched by this release.

  **Leaderboard impact, measured.** The HTML and CSS of every seed site in
  `apps/site/app/leaderboard/seed.ts` were fetched once on 2026-10-08 through the
  package engine's fetch path, then scored by engine 1.0.0 and engine 1.1.0 on
  the same bytes, with the live DESIGN.md probe (v37) enabled. 27 of 30 sites
  were reachable; nytimes.com, getdesy.com and cssdesignawards.com were not,
  which matches their held-over flags in `seed.ts`. 21 sites change at least one
  verdict: v14 on 19 sites, v18 on 17, v27 on 10 and v05 on 1. No other check
  moves. Six sites move nothing: linear.app, vercel.com (a), stripe.com,
  www.designesy.org, github.com and x.com (a). The live leaderboard keeps its
  1.0.0 scores until its next weekly re-score.

  | Site | Check: 1.0.0 → 1.1.0 | Score: 1.0.0 → 1.1.0 | Delta | Grade |
  |---|---|---|---|---|
  | apple.com | v14 WARN → SKIP; v18 WARN → SKIP | 82.1 → 83.1 | +1.0 | B |
  | mozaika.design | v14 WARN → SKIP; v18 WARN → SKIP; v27 WARN → SKIP | 62.8 → 64.3 | +1.5 | D |
  | designesy.ai.studio | v14 WARN → SKIP; v18 WARN → SKIP; v27 WARN → SKIP | 74.8 → 76.8 | +2.0 | C |
  | stitch.withgoogle.com | v14 WARN → SKIP; v18 WARN → SKIP; v27 WARN → SKIP | 61.2 → 63.5 | +2.3 | D |
  | zeroheight.com | v18 WARN → SKIP | 70 → 70 | 0 | C |
  | roastbyai.com (a) | v14 WARN → SKIP; v18 WARN → SKIP | 72.2 → 74.7 | +2.5 | C |
  | atlassian.design (a) | v14 WARN → SKIP; v18 WARN → SKIP; v27 WARN → SKIP | 89.1 → 91.9 | +2.8 | B → A (b) |
  | primer.style | v27 WARN → SKIP | 82.4 → 84.1 | +1.7 | B |
  | carbondesignsystem.com | v14 WARN → SKIP; v18 WARN → SKIP | 67.8 → 69.3 | +1.5 | D |
  | spectrum.adobe.com | v14 WARN → SKIP; v18 WARN → SKIP; v27 WARN → SKIP | 63.5 → 65.1 | +1.6 | D |
  | m3.material.io | v14 WARN → SKIP; v18 WARN → SKIP; v27 WARN → SKIP | 67.6 → 66.4 | -1.2 | D |
  | radix-ui.com | v05 WARN → PASS; v14 WARN → SKIP | 63.2 → 65.2 | +2.0 | D |
  | geist.dev | v14 WARN → SKIP; v18 WARN → SKIP; v27 WARN → SKIP | 62.0 → 64.4 | +2.4 | D |
  | plex.ibm.com | v14 WARN → SKIP; v18 WARN → SKIP | 58.3 → 56.8 | -1.5 | F |
  | awwwards.com (a) | v14 WARN → SKIP; v18 WARN → SKIP | 70 → 70 | 0 | C |
  | fwa.org | v14 WARN → SKIP; v18 WARN → SKIP; v27 WARN → SKIP | 48.0 → 47.9 | -0.1 | F |
  | pentagram.com | v14 WARN → SKIP | 56.3 → 56.6 | +0.3 | F |
  | vam.ac.uk | v14 WARN → SKIP; v18 WARN → SKIP | 70 → 70 | 0 | C |
  | notion.so | v14 WARN → SKIP | 65.0 → 65.5 | +0.5 | D |
  | figma.com | v14 WARN → SKIP; v18 WARN → SKIP; v27 WARN → SKIP | 76.6 → 79.4 | +2.8 | C |
  | wikipedia.org | v14 WARN → SKIP; v18 WARN → SKIP | 80.7 → 83.0 | +2.3 | B |

  (a) On the captured bytes, engine 1.0.0 does not reproduce this site's live
  2026-10-08 score (live: vercel.com 79.6, roastbyai.com 71.2, atlassian.design
  86.1, awwwards.com 70.3, x.com 87.8), so the page or the fetch differed from the
  weekly run. The verdict moves and deltas in these rows hold for the captured
  bytes; the live values are not measured. The other 22 reachable sites reproduce
  their live 1.0.0 score exactly. www.designesy.org shows one PASS fewer than
  live at the same score, because the package engine reports v37 as MANUAL where
  the hosted engine runs the DESIGN.md linter.
  (b) The grade change rests on a 1.0.0 score of 89.1 that the live run did not
  reproduce: live, atlassian.design scored 86.1 with one more FAIL. Whether its
  live grade moves is not measured.

  Scores can fall. Removing a WARN (half credit) from a category that averages
  below half credit lowers that category, which is why m3.material.io,
  plex.ibm.com and fwa.org drop. A score that holds at 70 (zeroheight.com,
  awwwards.com, vam.ac.uk) is held by the accessibility floor, which caps any
  site whose accessibility category is below 60% at 70.

  The calibration corpus grows from 18 fixtures to 25 (corpus 1.2.0): fixtures
  that held each old wrong verdict, plus controls that keep the verdicts the
  fixes must not move. Fourteen existing fixtures change their counts: thirteen
  universal-scope fixtures because v14 and v18 now SKIP on them, and
  `edge-empty-page` because it has no field and v27 now SKIPs. Every pinned
  verdict still holds. `packages/score/test/engine-1-1-0.test.mjs` pins the edges
  of each rule.

- **`designesy-score` 1.0.5 (npm CLI): the v07 label no longer names an internal
  project.** 1.0.4 was built from a branch that never merged and printed a
  control-plane name in the v07 `item` on every run. 1.0.5 is built from `main`,
  where v07 reads `Semantic HTML foundation: single h1, title, meta description,
  landmark`, and the check function is renamed to `checkSemanticHtmlFoundation`
  in both engine copies so the shipped `engine.js` carries no trace of it. The
  CLI banner now reads its version from `package.json` (it said v1.0.0 through
  1.0.4) and counts 42 checks, not 40. The package stays deprecated in favour of
  `@designesy/score`.

- **Standalone `@designesy/score` engine re-synced to the site engine** (v0.3.0).
  37 of 40 check functions had drifted from the canonical `apps/site` engine —
  5 wrong category assignments (v03 accessibility→interaction, v05
  accessibility→motion, v20/v26 identity→cadence, v27 responsive→
  accessibility) and 32 stale check implementations (v10 takt, v34 AI
  disclosure, v38 button-verb, v39 trailing-period, v11/v19 semantics, and
  more). Before: the CLI scored designesy.org 88.5 B while the site engine
  scored it 93 A. After: identical scores and per-check statuses verified on
  three URLs (designesy.org 93 A, linear.app 67.7 D, example.com 63.3 D
  universal) — 0 diffs across all 42 checks on each. The v37 DESIGN.md check
  keeps its deliberate npm-runtime adaptations (SSRF-safe httpsFetch,
  optional-linter fallback).

## [1.12.2] — 2026-09-28

### Fixed

- **The published package now names the org, not a person.** `pyproject.toml`
  declared a personal name in `authors`, and PyPI renders that as
  `author_email` on the project page. The npm packages moved to
  `Designesy <hello@designesy.org>` in the same change, so the artifacts now
  agree. Registry metadata is immutable per published version, which is why this
  needs a release rather than an edit: 1.12.1 still carries the old field.
- **The sdist LICENSE now reads `Copyright (c) 2026 LE-VAI`**, matching the
  licence holder used across the other packages. The bundled copy had drifted.

## [1.12.0] — 2026-08-30

### Added

- **Semantic category wired: v42 + v43.** The `semantic` category carried a
  reserved weight (12) since v0.3.0 with zero checks returning it — dead
  weight in the engine's category table. Two deterministic checks now score
  it:
  - **v42 — Semantic color vocabulary:** classifies every color-valued token
    in :root as role-named (ink, paper, surface, danger, success, accent…)
    vs hue-named (blue, slate, amber, -500 scales…). PASS at ≥60% role share
    with ≥3 distinct roles. Grounded in the contract's own role-named
    palette (--ink, --paper, --surface, --signal, --ok/--warn/--error) and
    role-based naming best practice (zeroheight naming guide, Material 3).
  - **v43 — Semantic status colors:** checks status-state coverage
    (ok/success, warn/warning, error/danger, info/notice) among color token
    names. PASS at ≥3 of 4 families.
  Both checks are WARN-only (style craft, not user harm) per the engine's
  calibration precedent, self-SKIP when a site has no color tokens, and are
  site-agnostic (no scope-tier registration needed). Wired identically in
  the standalone `@designesy/score` engine to keep CLI/site parity.
- **Engine grows 40 → 42 checks.** The semantic category's weight 12 now
  enters the weighted denominator (6 per check). The methodology page's
  reserved-weight note is replaced with the live category description, and
  all engine-count copy is true-upped to 42 (READMEs, MCP tool descriptions,
  leaderboard, pricing, badge, CLI packages); historical surfaces (blog
  studies, dated compliance reports, changelog entries for past releases)
  intentionally keep their original counts.

### Fixed

- **The weekly-leaderboard write path was rotted three ways** (all fixed
  2026-08-30): rescore workflow died on a missing `leaderboard` label before
  opening its PR (labels now created idempotently in-workflow); the seed
  writer regenerated seed.ts from a stale template, stripping
  `liveScoreUrl`/`coiDisclosure` fields added after the last successful run
  (rewritten as a surgical field-preserving editor); and branch protection
  required status contexts in `CI / <job>` form that never matched the bare
  check-run names GitHub Actions reports (corrected to bare names). First
  fully-working weekly cycle lands with this release.

## [1.11.1] — 2026-08-30

### Added

- **/DESIGN.md served at site root** (Google DESIGN.md convention). The score
  engine's v37 spec-layer check now validates the live file with Google's
  @google/design.md linter (0 errors, 0 warnings) instead of SKIPping.
- **/DESIGN.md added to sitemap** and the post-deploy smoke assertions.

### Fixed

- **v37 serverless regression: @google/design.md linter ENOENT at Lambda
  runtime.** Next's bundler inlined build-machine absolute paths into the
  server bundle, so the dynamic import failed in production. The package is
  now externalized (serverExternalPackages) and traced into the /api/score
  Lambda zip (outputFileTracingIncludes).
- **Vercel alias flip missed on the 3845983 build** (integration glitch) —
  production briefly kept serving the prior build until a manual promote.

### Changed

- **Accuracy true-up (primary-source verified):** v24 target-size citation
  corrected to WCAG 2.5.5 Target Size (Enhanced) with the 2.5.8 24px AA
  minimum stated alongside; APCA Lc role mapping corrected (Lc 75 body
  minimum, Lc 90 body preferred, Lc 60 non-body); 84% token-adoption stat
  attributed to zeroheight Design Systems Report 2025; axe-core pinned
  4.12.1 → 4.13.0 across 17 pins; Belitsoft citation named exactly
  (State of React Development 2026).
- **Count true-up:** 23 packages, 17 MCP tools, 10 machine exports, 40
  checks across READMEs, open.json.cache, and the single-source check
  registry (lib/check-definitions.ts).
- **Live self-score: 93 A** (37 pass / 0 fail / 0 warn / 0 skip / 3 manual).

## [1.0.4] — 2026-08-15

### Fixed

- **v13 check: false FAILs from decorative animations.** The press-scale check
  extracted ALL `scale()` values from the entire CSS and used `:active` only as a
  boolean gate. Decorative `@keyframes` animations (`scale(0.3)` for checkmark
  pop-in, `scale(0.001)` for ripple start, `scale(0.85)` for spinner pulse) were
  incorrectly flagged as press-feedback failures. The check now extracts `scale()`
  values only from inside `:active` rule bodies, eliminating 9 false positives.
- **v27 check: false FAILs from unit blindness and substring matching.** The
  input font-size check dropped the CSS unit (`1rem` became `1`, compared against
  `16` as px) and matched "input" as a substring inside class names (`.cmdk-input`,
  `.score-url-input-inner`). The check now captures and converts units (rem/em × 16
  = px) and requires element selectors at selector boundaries. Eliminates 6 false
  positives.

### Changed

- **Real CSS fix: `.score-search-input` font-size raised from 0.8rem to 1rem.**
  The score page check search input was at 12.8px, which triggers iOS Safari
  auto-zoom on focus. Now at 16px (1rem), the WCAG 2.5.8 floor.
- **Dependabot ignore blocks added** for `next`, `eslint`, `eslint-config-next`,
  and `typescript` major version bumps. These require migration work (Next 16
  removes `next lint`, TS 6 requires CSS module declarations) and will be handled
  in a dedicated session. Minor/patch updates still flow.

## [1.0.3] — 2026-08-15

### Fixed

- **Critical: safeLookup did not honor `options.all` (Node v24 regression).**
  Node v24's `net` layer passes `{ all: true }` to the custom `lookup` function,
  expecting the callback to receive an array of `{ address, family }` objects.
  The previous `safeLookup` always returned a single `(address, family)` tuple,
  causing `ERR_INVALID_IP_ADDRESS: Invalid IP address: undefined` on every fetch.
  This made every `httpsFetch` fail silently, returning empty HTML/CSS, which
  caused all CSS-text and token-based checks to report false FAILs/WARNs against
  empty input (0 tokens extracted, no `<h1>` found, no `:focus-visible` found,
  no `prefers-reduced-motion` found, no duration tokens found).
  The fix: `safeLookup` now checks `options.all` and returns an array when true.
  Impact: designesy.org contract score went from 59.4 F (0 tokens) to 78.1 C
  (146 tokens extracted) with the same source CSS — the engine was blind, not
  the site.

## [1.0.2] — 2026-08-14

### Security

- **DNS rebinding SSRF mitigation (TOCTOU-safe).** The SSRF guard now validates
  resolved IP addresses *inside the connection path* via a custom `lookup`
  function (`safeLookup`). This eliminates the time-of-check/time-of-use race
  (CWE-367) that made the previous resolve-then-fetch approach vulnerable to
  DNS rebinding attacks. A hostname like `localtest.me` (which resolves to
  `127.0.0.1`) is now blocked before the socket connects. References: OWASP
  SSRF Prevention Cheat Sheet (DNS pinning), CVE-2026-27826.

### Added

- **`node:test` automated test suite (36 tests, zero dependencies).** Three
  test files covering SSRF guard unit tests (12), scoring engine contract
  tests (8), CLI integration tests (8), and engine parity tests (4). Uses
  `node --test` discovery with `node:assert/strict`. Run via `npm test` in
  `packages/score`.
- **Engine parity test.** Compares the npm engine output against the live
  `designesy.org/api/score` endpoint — catches structural drift (check IDs,
  check count, grade) and score drift (> 5 points triggers a sync warning).

### Changed

- **`@designesy/cli` path resolution refactored.** Replaced the 6-candidate
  filesystem path heuristic with `createRequire(import.meta.url).resolve()`,
  which uses Node's built-in module resolution. Handles npm flat-hoisting,
  pnpm virtual stores, and yarn PnP correctly. Bumped to 0.2.0.
- **`@designesy/score` bumped to 0.2.0.** Includes the safeLookup fix and
  test suite.

## [1.0.1] — 2026-08-14

### Fixed

- **SSRF redirect bypass (critical).** The SSRF guard now re-validates every HTTP
  redirect target with `isValidUrl()` before following it. Previously, only the
  initial URL was validated — an attacker could redirect from a safe URL to
  `http://169.254.169.254/` (AWS IMDS) and the engine would follow it. The
  CHANGELOG previously claimed "SSRF guard runs on every fetch, including
  redirect hops" — this is now actually true.
- **CHANGELOG links fixed.** Version comparison links now point to the correct
  monorepo tag names (`designesy-score@1.0.0` instead of `v1.0.0`).

### Added

- **Runtime deprecation warning.** Using `--api` or `$SCORE_API` now emits a
  `DeprecationWarning` to stderr, directing users to the local engine.
- **MIGRATION.md shipped in tarball.** The migration guide is now included in the
  npm package so users who install via npm can read it without visiting GitHub.

## [1.0.0] — 2026-08-14

### ⚠️ BREAKING CHANGES

- **Local engine by default.** The CLI now runs the full 40-check scoring engine
  locally — no server required. In 0.x, the CLI POSTed to `https://www.designesy.org/api/score`.
  In 1.0.0, it fetches the target URL, extracts CSS + `:root` tokens, and runs
  all 40 checks in-process. Zero dependencies (Node built-ins only).

- **`--api` is now a remote fallback.** The `--api <url>` flag and `$SCORE_API` env var
  still work, but they now opt INTO the old remote API client mode instead of being
  the default. If you relied on the remote server, add `--api https://www.designesy.org`
  or set `SCORE_API=https://www.designesy.org` to restore the pre-1.0.0 behavior.

- **New `--scope` flag.** `--scope contract` (strict — all checks penalize absence,
  default for designesy.org) or `--scope universal` (fair to external sites — optional
  features SKIP on absence). Default is `auto` (detects whether the site declares
  Designesy tokens). [NEW in 1.0.0]

- **Report includes anti-slop + originality.** The formatted report now shows
  anti-slop deductions (12 patterns) and originality lifts (7 craft signals) that
  affect the final score. These were always part of the engine but not displayed
  in the 0.x CLI report.

- **`verify` subcommand runs locally.** The `verify <url>` subcommand (DESIGN.md
  spec-layer check) now runs the v37 check from the local engine instead of
  POSTing to the server. Use `--api` to fall back to remote mode.

### Added

- Local 40-check scoring engine (zero dependencies, `node:https` + pure-JS SSRF guard)
- `--scope` flag for contract vs universal scoring
- Anti-slop deductions (S1-S12) and originality lifts (O1-O7) in the formatted report
- `--scope`, `--format`, `--min-score`, `--min-grade`, `--json`, `--quiet` all work
  in both local and remote mode
- `MANUAL` check status icon (for checks that need a live browser to verify)

### Changed

- Default mode: local engine (was: remote API call to designesy.org)
- `--api` and `$SCORE_API`: now opt-in remote fallback (was: default behavior)
- Engine fetch: `node:https` with zero-dep SSRF guard (was: `fetch()` + `ipaddr.js`)
- Report: shows anti-slop + originality lines (was: score + categories + findings only)

### Deprecated

- `--api <url>` remote fallback mode — will be removed in 2.0.0. The local engine
  is strictly better (works offline, no rate limits, no server dependency).
- `$SCORE_API` env var — same as `--api`, deprecated in favor of local mode.

### Fixed

- Windows libuv crash: replaced `fetch()`/undici with `node:https` to avoid the
  `Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)` crash on process exit
- SSRF guard: replaced `ipaddr.js` dependency with pure-JS private-range checks
  (10.x, 127.x, 169.254.x, 172.16-31.x, 192.168.x, 100.64+, all IPv6, encoded IPs)

### Security

- Zero runtime dependencies (was: ipaddr.js)
- SSRF guard runs on every fetch, including redirect hops

---

## [0.4.2] — 2026-08-11

- API client CLI: POSTs to designesy.org/api/score, formats the response
- Flags: `--format`, `--api`, `--min-score`, `--min-grade`, `--json`, `--quiet`
- Subcommand: `verify <url>` (DESIGN.md spec-layer check via remote API)
- Zero dependencies

## [0.3.0] — 2026-07-30

- Initial API client release
- 40-check engine running server-side at designesy.org

[1.0.4]: https://github.com/LE-VAI/designesy-org/releases/tag/designesy-score%401.0.4
[1.0.3]: https://github.com/LE-VAI/designesy-org/releases/tag/designesy-score%401.0.3
[1.0.2]: https://github.com/LE-VAI/designesy-org/releases/tag/designesy-score%401.0.2
[1.0.1]: https://github.com/LE-VAI/designesy-org/compare/designesy-score%401.0.0...1adacfb8c1ff92173104161e5a18ebc2732ee106
[1.0.0]: https://github.com/LE-VAI/designesy-org/releases/tag/designesy-score%401.0.0
[0.4.2]: https://github.com/LE-VAI/designesy-org/compare/v0.4.0...designesy-score%401.0.0