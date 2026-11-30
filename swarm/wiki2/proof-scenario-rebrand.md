# proof-scenario-rebrand

Lane: implementation. Ownership: `src/modules/proof-dag/**`, `src/modules/scenario-lab/**` and this file. Nothing else in the repo was written. Scratch files (vitest configs, HTML renders, screenshots) are in `/tmp/proof-scenario-rebrand/`.

Starting point: `scenario-rounding` had already finished in `src/modules/scenario-lab/**` (file hashes on arrival equal the ones in `swarm/wiki2/scenario-rounding.md`). This lane built on that work and did not touch `scenarioMath.ts`, `scenarioModel.ts` or `index.ts`.

## What changed

| File | Change | sha256 (first 12) |
|---|---|---|
| `src/modules/proof-dag/ProofDagExplorer.module.css` | Rewritten. Blue / green / amber / violet defaults removed; every colour derives from `currentColor`. Hairline structure, mono identifiers, 12 / 8 / 4 / 999 px radii | `5e4c41146cbd` |
| `src/modules/proof-dag/ProofDagExplorer.tsx` | `data-testid="proof-dag"`, `data-proof-steps`, `data-proof-estimated-rates` on the root; estimated-rate caveat; footnote replaced by a "Como ler esta prova" list; step numbers shown as `01`, `02` | `475d3dc4feec` |
| `src/modules/proof-dag/model.ts` | `toneOf` only (display tone of a coverage badge). See verified fact 1 | `1d098f89d823` |
| `src/modules/proof-dag/proof-dag.test.tsx` | 3 new tests (16 in the file) | `295e410eb52e` |
| `src/modules/scenario-lab/ScenarioLab.tsx` | Limits grouped in one block (`data-testid="scenario-lab-notes"`); column headings for controls and results | `5215afec88f4` |
| `src/modules/scenario-lab/ScenarioLab.module.css` | Notes grid (pt-BR beside English from 46rem container width); results column loses its tinted card and becomes ruled; total reduced from 1.25rem / 700 to 1.125rem / 600 | `16ad7de8c49c` |
| `src/modules/scenario-lab/copy.ts` | `controlsTitle` "Premissas escolhidas por você", `resultsTitle` "Resultado hipotético" | `160cc5f83a29` |
| `src/modules/scenario-lab/scenarioLab.test.ts` | 4 assertions added to existing tests (20 tests, unchanged count) | `40f482c59f18` |

Unchanged: `proof-dag/index.ts` `d8fa7bbefc08`, `scenario-lab/index.ts` `5fab54541a3d`, `scenarioMath.ts` `d78bbbc85e72`, `scenarioModel.ts` `92a37bb4789b`. No artifact was regenerated; `public/data/presets.json` and `scenario-vectors.json` still hash to their manifest entries.

### Proof explorer, as rendered

- Header: title, context, then a ruled strip with the three row coverage labels (verbatim), then the scope note.
- When the row's own label for post-2026 reference rates is the estimated one, a note with an ink rule reads: "Esta linha usa alíquotas de referência estimadas para depois de 2026. São estimativas, não alíquotas fixadas em lei. Os passos mostram a conta feita com elas; se as alíquotas definitivas forem outras, os valores mudam." It is driven by the coverage label only, never by year or rule id, and is absent when no coverage object is passed.
- Step list: ruled index with mono `01`-style numbers; the active step has a 2 px ink left rule and bold number. The old filled blue circle and the rail are gone.
- Coverage badges separate by shape: solid dot (compared with Receita), solid square (statutory), dashed border with hollow dot (estimate, own model), dotted border with hollow dot (out of scope or unknown). A host can add hue through `--pd-ok`, `--pd-warn`, `--pd-info`; without them everything is ink.
- "Como ler esta prova" states three things: values are the engine's strings with the engine's decimal places and the interface does not sum, round or recalculate; links between steps are inferred from equal values and equal values can coincide without dependence; the engine labels coverage per row and the per-step label is an interface mapping. A fourth line appears if malformed steps were dropped.

### Scenario Lab, as rendered

- The two limits (hypothetical scope, rounding) and their English versions are one block, closed by a hairline. On wide containers pt-BR is on the left at full weight and English on the right in small muted type; on narrow ones they stack in the same order.
- Controls sit under "Premissas escolhidas por você", results under "Resultado hipotético". Both headings exist only while the lab is on.
- Results are a ruled column. The total is bracketed by strong hairlines.
- All copy constants from `scenario-rounding` are rendered unchanged.

## Verified facts

1. Before this lane `toneOf` returned `verified` only for a label containing "conferido". The labels in `public/data/presets.json` are "Método comparado com Receita" (24 rows) and "Fora da conferência RFB" (21 rows), so the tone was `neutral` for all 45 rows and the two labels looked identical. Now "comparado" or "conferido" gives the solid marker and any label containing "fora" stays neutral. Label text is still verbatim. A test pins the five (field, label) → tone pairs present in the artifacts.
2. Coverage counts in `presets.json` (45 rows): post-2026 reference rates "Alíquota estimada" 35, "Alíquota estatutária" 10. The estimated-rate note renders on exactly the 35 and on none of the 10 (test iterates all 45 rows).
3. Decimal places in proof-step values across `presets.json`: 243 values with 2 places, 76 with 6, 14 with 4. This is why the reading note says the decimal places are the engine's and does not name a fixed precision.
4. Tests, run with a scratch config that adds `oxc.jsx` (see integration risk 1): `tests/unit/scenarioMath.test.ts`, `src/modules/scenario-lab/scenarioLab.test.ts`, `src/modules/proof-dag/proof-dag.test.tsx` → 3 files, 54 tests, 54 pass. Before this lane's edits the same command gave 51 of 51.
5. `npx tsc --noEmit`: 0 errors under `src/modules/proof-dag/` and `src/modules/scenario-lab/`. The run reports 22 error lines elsewhere in the working tree; they belong to other lanes' in-flight edits and were not investigated.
6. `scripts/compliance/static_fallback_check.py`: 14 pass, 3 warn, 0 fail. None of the warnings is in this lane's files.
7. `scripts/compliance/run_all.py --json`: for this lane's files, only `info` entries. One is new: `claim.future-rate-as-settled`, classified "negated/conditional mention", on the estimated-rate note in `ProofDagExplorer.tsx` line 41.
8. Selectors: `scenario-lab`, `scenario-lab-toggle`, `scenario-lab-disclaimer`, `scenario-lab-rounding-note`, `scenario-lab-results`, `scenario-lab-base`, `scenario-rounding`, `scenario-tie-mark`, `scenario-base-snapped`, `scenario-withheld`, `-settlement-cost`, `-recovery-cost`, `-total` are all kept. New: `proof-dag`, `proof-estimate-note`, `proof-reading-notes`, `scenario-lab-notes`.
9. `scenarioMath.ts` and `scenarioModel.ts` are byte-identical to their state on arrival, so no Scenario Lab number changed. `buildProofGraph`, `graphToText`, `scopeOf` and `stepBadges` in `model.ts` are untouched.

## Measurements

Contrast ratios computed from the CSS mixes (WCAG relative luminance, by script, not by a browser tool):

| Element | Mix | Paper `#fffff5` / `#18201c` | Dark shell `#07100f` / `#edf7f2` |
|---|---|---|---|
| Body text | 100% | 16.54 | 17.60 |
| Proof muted text | 72% | 6.56 (5.72 on the active-step wash) | 9.29 |
| Scenario Lab muted text (unchanged from `scenario-rounding`) | 68% | 5.72 | 8.37 |
| Strong hairline, control borders | 52% | 3.45 (3.00 on the active-step wash) | 5.29 |

The scope tag border inside the active step sits at 3.00:1 on paper, which is the 3:1 minimum for non-text contrast with nothing to spare.

Screenshots of the static markup with each module's CSS, at 948 px and 390 px wide, on paper and on the current dark shell colours: `/tmp/proof-scenario-rebrand/*.png`. Inspected by eye. Typeface in those renders is the system fallback, not Satoshi.

## Inferences

- A solid marker on "Método comparado com Receita" could be read as "this row was checked". The scope note directly below says the individual row was not sent to the Receita calculator, and the label text is unchanged, so the marker should not mislead; this was not tested with a reader.
- The explorer inherits font and text colour from the host, so it will follow the paper palette and Satoshi once `core-rebrand` sets them. Not verified against that lane's output, which had not landed in `src/app/globals.css` when this lane read it (still the dark palette).

## Dead ends

- No Playwright run and no `next build`: other lanes' edits are in flight in the working tree and this lane may not start or restart servers. The e2e effect of `data-testid="proof-dag"` is therefore reasoned, not run (integration risk 2).
- A rendered check inside the real `ProductApp` was not possible for the same reason; the screenshots are of the two components alone.
- Scoped CSS could not be exercised: the screenshot harness uses unscoped class names. In that harness the two modules' `.header` and `.notes` collided when both stylesheets were on one page; the proof class was renamed `.readingNotes` anyway and the pages were re-rendered with one stylesheet each. CSS Modules scoping in the Next build prevents the collision in production.

## Integration risks

1. Repo-wide, same as reported by `scenario-rounding`: `vitest.config.ts` has no JSX transform setting, so `.tsx`-importing tests fail to load under vitest 5.1.2 with the repo config. This lane's results come from `/tmp/proof-scenario-rebrand/vitest.config.mjs`, which adds `oxc: { jsx: { runtime: "automatic", importSource: "react" } }`. Owner: `dependency-upgrade`.
2. `data-testid="proof-dag"` is now on the explorer root. `tests/e2e/golden-path.spec.ts` `proofScope()` (lines 369–376) prefers that test id over its heading heuristic, so proof assertions become scoped to the explorer. Rule ids, citations (step list) and the three coverage labels (header strip) are all inside the root, so the assertions at lines 379–388 and 563–590 should hold. Needs one e2e run to confirm.
3. `src/components/core/ProductApp.tsx` was being edited by another lane while this one ran (its scenario-section heading changed between two reads). How the host section heading reads next to the lab title and the "Hipotético" badge was not checked.
4. `--pd-accent`, `--pd-ok`, `--pd-warn`, `--pd-info` now default to `currentColor`. No file in `src/` sets them (grep), so nothing depended on the old blue. A host that wants status hue must set them.
5. The estimated-rate note and the three reading notes are new user-facing pt-BR copy. They restate the coverage label and the module's own documented behaviour and add no rate, date or legal claim, but no human has reviewed them.
6. The results region is still `aria-live="polite"`; the new "Resultado hipotético" heading is inside it. Not tested with a screen reader.
