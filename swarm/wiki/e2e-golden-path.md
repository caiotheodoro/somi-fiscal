# e2e-golden-path — Playwright golden-path suite

Lane: implementation. Owned file: `tests/e2e/golden-path.spec.ts` (786 lines, sha256 `af526fb43c261f84fe66767cad36e47c9f07aaa0d356d91d556928de4562f36a`).
No other repository file was touched except this report.

**Status: 11/11 pass against a snapshot of the real static export (`out/`), and two mutated copies of that export fail for the intended reasons.**
Not run against `next dev`, `next start`, a deployed URL, Firefox or WebKit.

A 730-line version of the spec already existed when this lane started (written 07:09 UTC, before the shell used the lane modules). It passed as found, but several assertions were satisfiable by the wrong part of the page. This lane's change is the scoping described under "What changed".

## What the suite covers (11 tests)

| Test | What is asserted |
|---|---|
| artifact sanity | `presets.json` has presets, every preset has a row for every year, duel has examples, engine repo matches `contabench`. |
| zero-login load | Document < 400, same origin, no auth-like path, an `h1`, no password field, no sign-in button, every preset label attached, a 2025–2033 year visible, no 401/403, no uncaught exception. |
| static artifacts | `data/artifact-manifest.json` is served; every artifact it lists is served and its sha256 equals the manifest entry. |
| preset selection | Each of the 5 presets at 2029: total and net cash on screen, and net cash + highlighted tax inside the selected-year summary; the control reflects the choice. |
| year control | Second preset, 2025 → 2033 → 2025: same checks per year. Keyboard bound checks run only if a real slider exists (it does not; see below). |
| proof visibility | First preset at 2025, 2026, 2033: every proof step (rule id or citation), at least one citation as text, and the three coverage labels, all inside the proof region of that row. A rule that exists only in 2033 must be absent from the 2025 proof. |
| duel replay | Model id shown; labelled recorded/replay; one wrong closed-book example (truth, prediction, exact error), one exact oracle-statute example, one unparseable example flagged as such. |
| export control | Click downloads a `.csv`; one line per year carrying net cash, highlighted tax, legacy, CBS, IBS and IS amounts from `presets.json`; no `NaN`/`undefined`; on-screen state unchanged. |
| scenario lab (if shipped) | Skips if absent. Otherwise: hypothetical wording visible while off, no inputs until opt-in, disclaimer still visible after opt-in, engine figures unchanged. |
| claim boundaries | No `role=timer`, no day-countdown copy, no "75% per invoice" wording, no unformatted values. Regex-level only. |
| judge journey | Preset → 2025 → 2033 → proof → duel → export in one page session with no uncaught exception. |

Every expected amount, rule id, citation, label and hash is read at run time from `public/data/*.json` (or `SOMI_DATA_DIR`). The spec contains no tax numbers.

## What changed in this lane

The real shell (`src/components/core/ProductApp.tsx` → `TimeMachine`) renders an all-years comparison table, a static hero card for preset 0 at 2027, and an evidence section that repeats the coverage wording. Page-wide text checks were therefore weak:

- Any year's total is on screen in the comparison table regardless of the selected year.
- "Conferido com Receita", "Modelo próprio" and "Alíquota estimada" appear in the hero badge and the evidence section regardless of the selected row.

Changes:

1. `summaryScope()` finds the region for the selected preset-year only (`data-testid="selected-row"`/`"year-summary"`, else the innermost section whose heading names the preset and the year). `expectRowShown()` now also requires net cash and highlighted tax inside it. `choose()` calls it every time.
2. `proofScope()` finds the proof region (`data-testid="proof-panel"`/`"proof-dag"`, else the first innermost section with a proof heading that contains the row's first rule id). Proof steps, citation text and coverage labels are asserted inside it.
3. The "proof follows the year" negative check no longer depends on a test id that the shell does not have.
4. Both scopes fall back to page-wide checks if the region is not found, and the mode is written to an `assertion-scope` annotation so a silent downgrade is visible in the report.

## Measurements

Config: `/tmp/golden-lane/pw.config.ts` (1 worker, `executablePath` = `/opt/.devin/chrome/chrome/linux-156.0.8078.47/chrome-linux64/chrome`), `@playwright/test` 1.65.1. Target: a copy of `out/` taken at about 07:13 UTC and served by `python3 -m http.server`.

Snapshot identity: `out/index.html` sha256 `67aa35cf11b51afe2313e65ccdcd1e4b03e0e95881b45cd5dae22afb26f9e72f`; `out/data/*` byte-identical to `public/data/*`.

| Target | Result | Wall time |
|---|---|---|
| Real export, spec as found | 11 passed | 15.0 s |
| Real export, spec after scoping | 11 passed | 16.2 s |
| Mutation 1: `5889.94` → `5889.95` in the page chunk and in served `presets.json` (cesta-reducao 2029) | 3 failed, 8 passed | 55.0 s |
| Mutation 2: "Alíquota estatutária" → "Alíquota estimada" in the page chunk | 1 failed, 10 passed | 21.0 s |

- Mutation 1 failures: static artifacts (served hash ≠ manifest), preset selection (`cesta-reducao @ 2029`), export control. The export test failed in `choose()` before the download, so the CSV content assertions have only been exercised in the passing direction.
- Mutation 2 failure: proof visibility at 2025, on the coverage label inside the proof region. This is the check that was vacuous before scoping.

Annotations from the passing run:

- `assertion-scope`: `proof=proof-region,row=selected-year-region` (strong mode on the current shell).
- `year-control`: `radio`.
- `proof-follows-year`: `checked EC132_2033_FULL_DUAL_VAT absent at 2025`.
- `duel-examples`: `wrong=dev_T6_0000 exact=dev_T6_0001 unparseable=dev_T6_0008`; `duel-prompt-hash-visible`: `true`.
- `export`: `somi-fiscal_cesta-reducao_2025-2033.csv`, 5888 bytes, sha256 `b0f65ea259194bb55e4a72f93a878ac5a938f4403c400585544886fd3bfd997d`.
- `scenario-disclaimer`: first matching element reads `HIPOTÉTICO`.
- `html-lang`: `pt-BR`.

Artifact hashes at run time (recomputed with `sha256sum`, equal to the manifest):

| File | sha256 |
|---|---|
| `public/data/presets.json` | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` |
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` |
| `public/data/eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` |
| `public/data/evidence.json` | `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64` |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |
| `public/data/artifact-manifest.json` | `a795efbfe713e55187ddd8cb77b7c549792b02170eb05c89a2b8fe365b5ebcf7` |

## Verified facts

- `node_modules/.bin/tsc --noEmit -p .` printed 0 lines (whole repo, including this spec) at about 07:25 UTC.
- `vitest.config.ts` includes only `tests/unit/**/*.test.ts`, so Vitest does not collect this spec.
- There is no `playwright.config.*` in the repo root, and no Playwright-managed browser (`~/.cache/ms-playwright` absent).
- The year control in the shipped shell is a radio group (`src/modules/time-machine/YearScrubber.tsx`), not a range slider. The suite drives it through the radio labels.
- The preset control is a radio group (`src/modules/time-machine/PresetPicker.tsx`).
- The export control is the "Exportar CSV" button in `src/modules/time-machine/TimeMachine.tsx`; the file is semicolon-separated with decimal commas (`src/modules/time-machine/csv.ts`).
- Scenario Lab is rendered on the page (`ScenarioSection` in `ProductApp.tsx`), is off by default, and has a switch with `data-testid="scenario-lab-toggle"`.

## Integration risks (need the integrator; outside my ownership)

1. **`npm run test:e2e` does not work yet.** It needs a `playwright.config.ts` with `testDir: "tests/e2e"`, a `baseURL`, a `webServer` serving `out/`, and either `npx playwright install chromium` or `launchOptions.executablePath`. `/tmp/golden-lane/pw.config.ts` is a working throwaway.
2. **Scenario Lab is visible, but the release contract says Layer 1 is hidden unless independent verification passes.** `contracts/release-contract.json` `promotion_bar.layer1`; `swarm/wiki/scenario-independent-check.md` line 32 says the cross-check does not pass. I did not verify that claim. My scenario test passes when the lab is shown and skips when it is hidden, so it does not enforce the promotion bar either way.
3. **Mandate says "year slider"; the shell ships year radios.** The slider-specific keyboard bound checks (Home/End/arrow clamp) are skipped on the current shell. If a slider is required, that is an app change.
4. **Selector fallbacks can downgrade silently to page-wide checks** if the summary heading stops naming preset and year, or the proof heading stops matching `prova|proof|base legal|...`. Check the `assertion-scope` annotation, or add `data-testid="year-summary"` and `data-testid="proof-panel"` to make it a contract.
5. **Hash test compares served bytes to the served manifest.** A host that rewrites JSON (minify, BOM, line endings) will fail it. Compression is fine.
6. **Tests share one worker and one module-level `scopeModes` set**; the annotation in one test can include modes recorded by earlier tests in the same worker.

## Conjectures (unverified)

- The suite should behave the same under `next start` and under a `BASE_PATH` prefix; `target()` resolves routes relative to the base URL, but no prefixed deployment was tested.
- Hydration timing on a slow host: `choose()` retries selection for up to 20 s, which should cover it.

## Dead ends

- None that blocked. `channel: "chrome"` was not tried; `e2e-chaos` reports it fails on this VM, so `executablePath` was used directly.
- A "year control does not react" mutation could not be produced by editing the compiled bundle, so stale-year detection is argued from the scoped assertions and Mutation 1, not demonstrated on its own.

## Not covered

NF-e upload (chaos lane), evidence section numbers, accessibility, mobile viewports, cold offline load, legal copy beyond three regexes, non-Chromium browsers.

## Process note

Three `python3 -m http.server` processes were started under `timeout` on 127.0.0.1:38611–38613 and exit on their own (longest: 50 min from about 07:13 UTC). Nothing was killed. Scratch files are under `/tmp/golden-lane/` (`site/`, `site-mut/`, `site-mut2/`, `report.json`, `spec.before.ts`).

## How to run

```bash
# serve the static export, then:
GL_BASE=http://127.0.0.1:<port> \
GL_CHROME=/opt/.devin/chrome/chrome/linux-156.0.8078.47/chrome-linux64/chrome \
node_modules/.bin/playwright test -c /tmp/golden-lane/pw.config.ts
# once a repo config exists:
SOMI_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/golden-path.spec.ts
```
