# conf-architecture — integration design and exact fixes

Conference lane. Read all 30 lane reports, then checked each claim against the working tree, because most reports describe a tree that no longer exists.
Inspected 2026-11-30 07:20–07:35 UTC, HEAD `09378c7`, with uncommitted integrator edits arriving while I worked.
Only this file was written in the repo. Scratch files are in `/tmp/conf-arch-*`.

## Bottom line

The shell is already integrated and the non-browser gates are green. Two things still fail in a browser, both in the chaos suite:

- **A real layout defect:** the page scrolled horizontally at 320 px and 360 px. The integrator added a fix while I was measuring; it is not yet verified on a rebuilt `out/`.
- **A test/UI mismatch:** `hammerControls` clicks visually hidden radios without `force`, which burns about 28 s and timed out 14 tests at the 30 s limit.

Everything else on the list is a truthfulness or hygiene fix in `ProductApp.tsx`, or a decision about dead code.

## Simplest integration design (keep what is mounted)

`src/app/page.tsx` → `src/components/core/ProductApp.tsx` (client) → static JSON via `src/lib/data.ts`. No API, no runtime fetch, `output: "export"`.

| Section | Mounted module | Leave unmounted |
|---|---|---|
| Simulador | `@/modules/time-machine` `TimeMachine`, with `renderProof` → `@/modules/proof-dag` `ProofDagExplorer` | `time-machine/ProofPanel` (default only) |
| CSV | `time-machine/csv.ts` (wired to the Export button) | `time-machine/exportUtils.ts` (zero importers) |
| NF-e | `@/modules/nfe` `NfeUpload` + `draftOracleFacts` | — |
| Duelo | `@/modules/duel` `DuelReplayPanel` | `evidence/ReplayCaveat` (would duplicate the panel's caveat) |
| Evidência | inline cards in `ProductApp.tsx` | `@/components/evidence` (zero importers) |
| Cenários | `@/modules/scenario-lab` `ScenarioLab` (off by default) | — |
| Styling | `src/app/globals.css` + CSS modules | `@/modules/design`, `@/components/a11y` (zero importers) |

Do not adopt the design system or the a11y stylesheet now. Both are opt-in and restyle the page; the gain does not justify re-running every visual check before freeze. Take individual a11y fixes by hand (F6).

## Verified facts (this session, current tree)

- `npx tsc --noEmit --incremental false`: exit 0.
- `npx vitest run`: 14 files, 559 tests, all pass. This includes all module-local suites, because the working-tree `vitest.config.ts` now includes `src/**/*.test.ts(x)` and sets the `@` alias.
- `python3 scripts/compliance/run_all.py`: PASS in dev mode, 0 errors, 102 warnings.
- `python3 scripts/compliance/static_fallback_check.py`: 14 pass, 2 warn, 0 fail.
- `ProductApp.tsx` (289 lines) imports `TimeMachine`, `ProofDagExplorer`, `DuelReplayPanel`, `ScenarioLab`, `NfeUpload` and `draftOracleFacts`. The "not mounted" statements in the time-machine, proof-dag, duel, scenario-lab and nfe-parser reports are stale.
- The null-as-zero duel bug (accessibility V4, duel risk 1, ux risk 1) is gone with the inline duel. `money()` survives and still maps null to "R$ 0,00" in one place (F3).
- `out/` was built at 07:21, after the last `ProductApp.tsx` edit at 07:10. `out/index.html` matched what `127.0.0.1:4173` served.
- `.gitignore` now covers `tsconfig.tsbuildinfo`, `out/`, `test-results/`.
- The scenario rounding defect reported by four lanes is fixed: `scenarioMath.ts` is BigInt half-even and `tests/unit/scenarioMath.test.ts` passes 18/18.

## Measurements

Playwright against the `out/` export on port 4173, 07:25–07:30 UTC, 30 s test timeout at the time.

| Run | Result |
|---|---|
| Both specs, 4 workers | 16 passed, 17 failed, 2 skipped (2.2 min) |
| `chaos.spec.ts` alone, 2 workers | 7 passed, 15 failed, 2 skipped (4.0 min) |
| `golden-path.spec.ts` | not isolated; the 17 failures listed were all in `chaos.spec.ts`, so by subtraction all 11 passed |

Breakdown of the 15 chaos failures (2-worker run):

- **14 are timeouts inside `hammerControls`** (`tests/e2e/chaos.spec.ts:129-139`). A probe on the real page found 36 matching toggles; 14 of the first 16 `click({ timeout: 2000 })` calls timed out, 28.2 s in total. The target is `input.TimeMachine_srOnly__…`, a visually hidden native radio that Playwright scrolls to but cannot click. With `force: true`, 0 of 16 failed in 0.5 s.
- **1 is a real overflow:** at 320 px `scrollWidth` was 374 against a 320 px viewport. My probe isolated one unclipped offender, the NF-e file `<input>` (347 px wide, right edge 374). It also overflowed at 360 px and was clean at 390 px. The suite's own run reported 391 px with `div.card` as an offender.
- The chaos passes included the hostile NF-e upload test (7.7 s), cold-load hygiene, the 404 route and "failure states never invent numbers".
- The 2 skips are by design: there is no NF-e paste textarea and no free-form input.

## Fixes for the integrator, in priority order

**F1. Chaos suite timeouts** — `tests/e2e/chaos.spec.ts:135` and `:139`.
Change both to `click({ timeout: 2_000, force: true })`. The working-tree `playwright.config.ts` now has `timeout: 60_000`, which probably hides this, but each affected test still wastes about 28 s and stays fragile under load.

**F2. Mobile overflow** — `src/app/globals.css`.
The working tree now adds `min-width: 0` to `.hero-card, .card` and relaxes the era chip in `TimeMachine.module.css`. I could not verify this: it needs a rebuild, and the Playwright config changed under me. If 320 px still fails after rebuild, also:
- change line ~177 to `grid-template-columns: minmax(0, 1fr)`;
- add `input[type="file"] { min-width: 0; max-width: 100%; }`.

Acceptance: `chaos.spec.ts:534` passes at 320x568.

**F3. Fabricated zero in the NF-e summary** — `ProductApp.tsx:93`.
`money(vNFTot ?? vNF)` prints "R$ 0,00" when both are null (`nfe/types.ts:187,191` allow null). Render "não informado" for null. Also delete the unused `n()` helper at lines 13–16.

**F4. NF-e warnings are dropped** — `ProductApp.tsx` `NfeSection`.
`result.warnings` (`nfe/types.ts:224`) is never rendered. The parser lane says these warnings (`SIGNATURE_NOT_VERIFIED`, `NO_PROTOCOL`, `NOT_AUTHORIZED_STATUS`, `HOMOLOGATION`, `TOTAL_MISMATCH`) are how the module states what it cannot vouch for. Add a list under the summary table; check the `NfeWarning` field names before writing it.

**F5. Evidence section** — `ProductApp.tsx:137-200`.
- Row key `${row.arm}-${row.split}` is safe today only because the filter leaves 2 rows. Use `row.artifact`.
- `row.efl_bps_mean?.toFixed(2)` renders an empty cell for null; print "n/a".
- `(r.negative_control as any)?.discrepancies` shows 11 with no denominator. The artifact has `n_compared: 986`; show "11 de 986".
- The "vetores enviados" card shows 10,000. Say explicitly that 9,897 were compared and 103 were not. The reason (RFB input rejection) is not in `evidence.json`, so do not state it as artifact fact.
- `not_covered` items are English strings in a pt-BR page; add `lang="en"`.
- Add a "falhas / truncados" column from `n_unparseable` and `n_truncated_by_token_budget` (eval-curator risk 1). The filter already excludes the glm rows.

**F6. Landmarks** — `ProductApp.tsx:240-287`.
`<header>` and `<footer>` are inside `<main>`, and there is no skip link. Wrap in a fragment, move both out, give `<main>` an id and `tabIndex={-1}`, and add one skip link styled in `globals.css`. `globals.css:98` still has `outline: none` with no `:focus-visible` rule; add one.

**F7. Coverage label overclaim** — artifact level, integrator decision.
`scripts/export_static_data.py:59-68` stamps `cbs_ibs_is_arithmetic: "Conferido com Receita"` on all 45 rows. Three lanes (rfb-receipt-verifier, evidence-auditor, adversarial) show that 2025 rows (5) and `exportacao` rows (9) are outside what the receipt covers. `ProofDagExplorer` prints the label verbatim.
- *Option A (correct, wide):* emit a different label for those rows, regenerate artifacts and manifest. This breaks pinned-label tests in `tests/unit/artifactSchemas.test.ts`, `src/modules/design/status.ts` and its test, `src/components/evidence/coverage.ts` and its test, and `static_fallback_check.py`, and it invalidates the hashes in `docs/`, `submission/` and `validation/`.
- *Option B (small, recommended before freeze):* keep the artifact. In `SimulatorSection`'s `renderProof`, add a visible note when `row.year === 2025` or `preset.id === "exportacao"`: "Nesta linha não há CBS/IBS/IS conferido: o recibo cobre aritmética CBS/IBS/IS de 2026–2033 em operações tributadas." Record the artifact defect in `PROVENANCE.md`.

**F8. Raw rule id in the duel.**
`LC214_ART47_SPLIT_PAYMENT_CREDIT` appears in 7 of 12 duel proof DAGs and is shown as a raw id. Two legal lanes flag that it reads as "split payment operating". Fix in `src/modules/duel/copy.ts` or the panel: show the citation first and a human label ("crédito condicionado à extinção do débito, art. 47"), with the id as secondary monospace text.

**F9. README line 5.**
"conferido contra a calculadora da Receita" has no scope limit, and "A IA explica" names a feature that does not exist. Mirror the hero wording ("no escopo medido", CBS/IBS/IS arithmetic) and use the duel heading's sentence, or drop it. Add a licence mention (compliance warning `license.readme-reference`).

**F10. Release gates.**
- `PROVENANCE.md` has 13 release-mode errors: engine commit, RFB commit `f1eebd7c…`, artifact list, vendored inventory, two placeholder lines, and the upstream engine has no LICENSE file. `scripts/compliance/gen_provenance.py` output closes the document gaps. The licence question needs the owner.
- `package.json` `validate` does not run `scripts/compliance/test_gates.py`. Add it to `compliance`, or run it at freeze.

**F11. False-positive warning** — `scripts/compliance/static_fallback_check.py:329`.
The scan flags `src/modules/nfe/__tests__/nfe.test.ts:502` for the string `XMLHttpRequest`. Exclude `__tests__/` and `*.test.*` from the runtime-network scan so the warning means something.

**F12. Contract paths that match nothing** — `contracts/release-contract.json`, integrator-only.
- `legal: docs/legal-review.md` does not exist; the files are `docs/legal/{claim-matrix,lc214-primary,split-payment}.md`. `src/modules/scenario-lab/copy.ts:6` cites the missing path in a comment.
- `public/data/proofs.json`, `public/data/arena*` and `api/oracle/**` do not exist.
- `human_signoff_card` has no owning lane (it is inline in `ProductApp.tsx:220-234`).

Do not edit the frozen contract; note the mapping in `PROVENANCE.md` or a decisions entry.

## Decisions the integrator must make

1. **NF-e and Scenario Lab are Layer 1** (`promotion_bar.layer1`: hidden unless independent verification passes). Both are mounted and visible.
   - Scenario Lab: independent arithmetic cross-check passes; no legal review of the copy. It is off by default and every state carries the disclaimer.
   - NF-e: an independent adversarial suite exists (288 tests, 8 are `it.fails` for 5 known gaps: namespace not checked, 10-digit phones and a second e-mail domain survive scrubbing, lone surrogate, `parseNfeBytes(null)` throws). The browser upload chaos test passes. There is no engine behind it; it stops at a draft.
   - The adversarial lane says delete NF-e and hide the lab. If kept, F3 and F4 are required and the gaps belong in the README limits.
2. **Dead code.** `exportUtils.ts`, `components/evidence`, `components/a11y`, `modules/design` and `time-machine/ProofPanel` are not bundled, since nothing imports them, but the 63 tests of the evidence, a11y and design kits run in `npm test`. Keep them as tested, unused libraries and say so in the README, or remove them at freeze. Do not half-wire them.
3. **Client bundle.** `ProductApp.tsx` is `"use client"` and imports `@/lib/data`, so all five JSON files (236 kB raw, 23 kB gzip) ship in the page chunk. Acceptable; no action.

## Stale report claims (do not act on these)

| Claim | Current state |
|---|---|
| "Nothing committed; `git ls-files` = README only" | 3 commits; product tracked at `be3fe99` |
| "`next.config.ts` is `output: "standalone"`" | `output: "export"` with `BASE_PATH` |
| "No vitest or Playwright config; vitest will collect e2e specs" | both exist; vitest include is explicit |
| "`npm test` is red on scenario rounding" | fixed |
| "tsc fails on proof-dag / page.tsx" | exit 0 |
| "Chaos suite never run on the real app" | run here; results above |
| "Inline duel shows R$ 0,00 for null" | inline duel removed |

## Conjectures (unverified)

- F2 as applied by the integrator clears the 320 px overflow.
- With the 60 s timeout the hammer tests pass without F1. Likely (about 34 s), not run.
- CI: the working-tree `ci.yml` adds `npx playwright install chromium ffmpeg` and `npm run test:e2e`. `validate` builds `out/` first, so the web server should have content. Never run on a GitHub runner.
- CI: the two cross-repo hash tests self-skip without `../contabench`, and `compliance` needs only the stdlib. Read from the reports, not exercised.
- GitHub Pages build with `BASE_PATH=/somi-fiscal`: I found no absolute `/data/` or `/icon` reference in `src/`, but did not build with the base path.

## Dead ends

- Verifying the overflow fix: the integrator removed the hard-coded `executablePath` from `playwright.config.ts` mid-session, and my probe config inherited it. No Playwright Chromium is installed locally (`~/.cache/ms-playwright` holds only ffmpeg). Local runs now need `PLAYWRIGHT_CHROME_PATH=/home/ubuntu/.local/bin/google-chrome`.
- Golden-path spec was not run in isolation after the config change.
- No `next build` from this lane (shared state).

## Integration risks

- The tree is moving. Four more tracked files became modified between my first and last `git status` (4 → 8). Re-run `npm run validate` and both e2e specs on a fresh `out/` before committing.
- `python3 -m http.server 4173` (pid 56624) is long-lived and `reuseExistingServer: true`. It serves `out/` by path, so a run started during `next build` sees 404s.
- My e2e runs wrote failure screenshots and traces into `test-results/` (gitignored). The second run went to `/tmp/conf-arch-pw`.
- Any artifact regeneration (F7 option A) invalidates every hash quoted in `docs/`, `submission/`, `validation/` and the wiki.
- The reports restate the same receipt 30 times. It is one piece of evidence: 9,897 of 10,000 vectors compared, 0 discrepancies, CBS/IBS/IS arithmetic only, with our own rates supplied for 2027 onward.
