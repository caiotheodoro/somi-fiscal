# time-machine-ui

Lane: implementation. Ownership: `src/modules/time-machine/**`. Nothing outside that directory was edited except this report.

**State:** the module is built, typechecks, and passes its own 24 tests and a real-browser check. It is **not wired into the app**: `src/components/core/ProductApp.tsx` (integrator-owned) still defines its own inline `TimeMachine` function at line 94 and imports nothing from this module.

## What was built

| File | Purpose |
|---|---|
| `TimeMachine.tsx` | Client component: preset picker, year scrubber, selected-year summary, era narrative, comparison table, CSV export, proof slot |
| `PresetPicker.tsx`, `YearScrubber.tsx` | Native radio groups (arrow keys, Home/End work without custom key handling) |
| `ComparisonTable.tsx` | Year-by-year table; row or year button selects the year |
| `CompositionBar.tsx` | Stacked bar of legacy / CBS / IBS / IS with a text legend |
| `EraNarrative.tsx` | Era copy, year-specific highlights, citations, coverage labels, scope note |
| `ProofPanel.tsx` | Default proof view (ordered steps) used when the host passes no `renderProof` |
| `eras.ts` | `regime_era` to narrative mapping; highlights read from proof steps |
| `selectors.ts` | Pure lookups, deltas, composition, column visibility |
| `money.ts` | Decimal string to integer centavos and pt-BR formatting, no floats |
| `labels.ts` | Preset facts as readable chips |
| `csv.ts` | `buildPresetCsv`, `csvFilename`, `downloadCsv`, `escapeCsvCell` |
| `TimeMachine.module.css` | Scoped styles |
| `index.ts` | Public exports |
| `__tests__/time-machine.test.ts`, `__tests__/render.test.ts` | 17 logic tests, 7 server-render tests |

`exportUtils.ts` in the same directory was written by the `export-utils` lane, not by this one (see Integration risks).

## Integration

```tsx
import { TimeMachine } from "@/modules/time-machine";
import { ProofDagExplorer } from "@/modules/proof-dag";

<TimeMachine
  hideHeader                      // if the page already has a heading
  initialPresetId="industria-moveis"
  initialYear={2029}
  renderProof={({ preset, row }) => (
    <ProofDagExplorer
      steps={row.proof_dag}
      coverage={row.coverage}
      contextLabel={`${preset.label} · ${row.year}`}
    />
  )}
  onSelectionChange={({ presetId, year, baselineYear }) => {}}
/>
```

- `renderProof` receives `{ preset, row, baselineRow, data }`. The `ProofDagExplorer` prop names above were read from `src/modules/proof-dag/ProofDagExplorer.tsx` lines 17–33; the combination was typechecked only in isolation, not rendered together.
- `data` defaults to `presetsData` from `src/lib/data.ts`.
- Theming: the module inherits text colour and background from the page and derives borders and surfaces from `currentColor`. Accent resolves `--tm-accent`, then `--sf-color-accent`, then the shell's `--accent`, then a blue fallback. Series colours resolve `--tm-legacy|cbs|ibs|is`, then `--sf-viz-*`. Accent is used only for borders, tints and focus rings, so no "on-accent" colour is needed.

## Verified facts

- Input artifact: `public/data/presets.json`, sha256 `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a`, matching `public/data/artifact-manifest.json`. Engine recorded in it: `caiotheodoro/contabench@9a708df74f5916ffdaad70efc75fec8c1f17c503`, `src/contabench/rules/transition.py`.
- The artifact has 5 presets × 9 years (2025–2033) = 45 rows, 18 distinct `regime_era` strings, 13 distinct proof rule ids. All 18 era strings map to a narrative (test: "maps every regime_era in the artifact").
- Every displayed amount is the engine's string, formatted only. The module contains no tax arithmetic. The only arithmetic is display subtraction (delta vs comparison year) and proportions for the bar, both on integer centavos.
- All 45 rows × 9 money fields round-trip through `toCentavos`/`fromCentavos` byte-for-byte.
- For all 45 rows, legacy + CBS + IBS + IS equals `highlighted_tax_brl` to the centavo, so the composition bar is consistent with the engine total.
- Cash differs from highlighted tax only in 2026 (4 non-export presets); the UI shows a note for exactly those rows.
- `coverage.post_2026_reference_rates` is "Alíquota estatutária" for 2025–2026 and "Alíquota estimada" for 2027–2033. The "estimated reference rates" note is driven by that label, and shows the rates and `schedule_id` (`mf_nota_tecnica_est_26_5`) from `rate_schedule` in the artifact.
- Era copy paraphrases the engine's own `formula` strings and the header comment of `engine/contabench_vendored/rules/transition.py` (lines 3–10; IPI zeroing at line 201). Year-specific numbers (step-down rate, IBS ramp, effective rates, IS rate, reduction) are read from each row's proof steps, not hardcoded.
- No rendered text for any of the 45 preset/year combinations contains "split payment", "multa", "intercept", "contagem regressiva", "cada centavo" or a bare "75%" (test: "makes none of the forbidden product claims").

## Measurements

| Check | Command | Result |
|---|---|---|
| Typecheck, module only | `tsc -p /tmp/tm-check/tsconfig.json` (extends repo tsconfig, `incremental: false`, includes `next-env.d.ts` + this module) | 0 errors |
| Module tests | `vitest run --config /tmp/tm-check/vitest.config.mjs` | 2 files, 24 tests passed |
| Repo tests (unchanged by this lane) | `vitest run` | 65 passed at the time of the run; this module's tests are not among them |
| Browser, Chrome via Playwright, esbuild bundle of the module | `/tmp/tm-check/shot.mjs` | 0 console errors, 0 page errors, horizontal page overflow 0 px at 1280 px and 390 px |
| Interaction in that browser | same script | row click selects 2033; preset switch keeps the year; ArrowLeft on the year radios moves to 2032; "Exportar CSV" downloads `somi-fiscal_exportacao_2025-2033.csv` and shows the status message |

Screenshots are in `/tmp/tm-check/` (`dark-desktop.png`, `light-desktop.png`, `dark-mobile.png`); they are not committed.

The browser check ran against a standalone esbuild bundle on a plain HTML page that imitates the shell's dark colours, not against the Next.js app. Behaviour inside `next build` is **unverified**.

## Conjectures (unverified)

- The `/** @jsxRuntime automatic @jsxImportSource react */` pragma on line 1 of each `.tsx`, above `"use client"`, is accepted by Next's SWC. `src/modules/proof-dag/ProofDagExplorer.tsx` uses the same pattern, but no Next build was run in this lane.
- `:has()` and `color-mix()` are used for selected states and tints. Both are in current evergreen browsers; older browsers were not tested and would lose the selected-card highlight, though the native radio state still works.
- Series colours were not tested for colour-blind separation. Every series is also labelled in text.

## Dead ends

- Sticky first table column: dropped. The module's backgrounds are translucent so it can follow any theme, and a sticky cell needs an opaque background the module cannot know.
- Filled accent buttons and year tabs: dropped. The shell's accent is a light green that fails contrast under white text; switching to border-plus-tint removed the need for an on-accent colour.
- Screenshot through Playwright's bundled Chromium: not installed on this VM. Used `/home/ubuntu/.local/bin/google-chrome` instead.

## Integration risks

1. **Not wired in.** `ProductApp.tsx` has its own inline Time Machine. The integrator has to replace it with the import above.
2. **Tests are not run by `npm test`.** `vitest.config.ts` includes only `tests/unit/**/*.test.ts`. This module's tests live in `src/modules/time-machine/__tests__/`. Either widen the include or copy them into `tests/unit` (they import by relative path, so the paths would need adjusting).
3. **Two CSV helpers in one directory.** `csv.ts` (this lane, used by the Export button) and `exportUtils.ts` (the `export-utils` lane, sha256 `a2ecd1d791f27a31d06e726936855c50f1f96c2a33870cdbd8ceff1de1c2c787`, not imported by anything in this module). Both use semicolon, decimal comma, BOM and CRLF by default, but the column sets differ. Pick one before release; `index.ts` deliberately does not re-export `exportUtils.ts` because `CsvDialect` and `downloadCsv` would collide.
4. **One-centavo gap in the artifact.** For `bebida-acucarada` 2025 and 2026, `total_invoice_brl` (67190.75, 67690.75) is one centavo below net price plus `highlighted_tax_brl` (67190.76, 67690.76). The UI shows the engine's values as they are and never adds them up, so nothing on screen contradicts itself, but a reader with a calculator can find it. This belongs to the engine lane.
5. **Proof formulas are English.** `proof_dag[].formula` is English in the artifact; the built-in `ProofPanel` shows it verbatim with `lang="en"` inside an otherwise pt-BR page.
6. **Element ids.** `EraNarrative` and `ProofPanel` use ids of the form `tm-era-<year>` and `tm-proof-<year>`. Two `TimeMachine` instances on one page showing the same year would duplicate them.
7. **Design system badges not used.** Coverage labels are plain neutral chips rather than `statusDisplay()` + `.sf-badge` from `src/modules/design`, because `src/app/layout.tsx` does not import the design CSS yet. Once it does, swapping them in `EraNarrative.tsx` is a small change.
