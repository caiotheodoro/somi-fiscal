# time-machine-rebrand (lane report)

Scope: `src/modules/time-machine/**` only. No build, no commit, no artifact regeneration, no dependency change.

## What changed

| File | Change |
|---|---|
| `TimeMachine.module.css` | Rewritten (827 → 976 lines). Warm retinted Lime tokens from `swarm/brand/guide/lp-system/01-design-system-and-tokens.md` §1.4 as defaults; solid colours instead of stacked `color-mix(currentColor …)`; sentence-case labels (no uppercase eyebrows); pills, stat tiles, numbered circles and 999px buttons removed; hairline rows; `lining-nums tabular-nums` on the whole module; sticky year column; mobile rules. |
| `TimeMachine.tsx` | Stat tiles replaced by a three-row value list (label, amount, delta vs comparison year); data-base shown beside the title; coverage moved directly under the values; Export CSV is a plain outline button; the in-file `ProofCoverageNotes` and its rule allowlist removed (now `proofGaps` + `CoverageSummary`). |
| `CoverageSummary.tsx` (new) | Coverage labels as a key/value list, the engine's scope note, and the two declared gaps (legacy amount without a proof step; net + highlighted ≠ invoice total). |
| `EraNarrative.tsx` | Coverage block moved out; citations as hairline rows titled "Base legal citada pelo motor em {ano}"; closing line "Resumo das regras que o motor aplica nesta linha. Não substitui a leitura da legislação citada." |
| `ComparisonTable.tsx` | Column "Caixa vs {ano}" renamed "Débito vs {ano}" (it is the delta of `net_cash_payable_brl`, labelled "Débito bruto (sem créditos)" elsewhere); caption reworded; year cell wrapper for the mobile layout. |
| `selectors.ts` | New `LEGACY_AMOUNT_RULES`, `proofGaps()`; one column hint reworded. |
| `eras.ts` | Export era body reworded as engine behaviour, not as a statement of law. |
| `PresetPicker.tsx`, `YearScrubber.tsx`, `CompositionBar.tsx`, `ProofPanel.tsx`, `index.ts` | Legends "Operação" / "Ano"; heading class changes; new exports `CoverageSummary`, `proofGaps`, `ProofGaps`. |
| `__tests__/*.ts` | +2 tests (proof-gap selector, proof-gap rendering). |

`xlsx.ts` (xlsx-decision lane) was not touched: sha256 prefix `797eb633eca81086`, same as that lane's report.

## Verified facts

- **Wrong copy fixed (pre-existing bug).** The old allowlist had only `LC87_ART13_ICMS_POR_DENTRO` and `LEI10637_10833_PIS_COFINS_NC`. On `servico-tecnologia` (2025–2032) and `cesta-reducao` (2025–2026) it reported the ISS amount (`LC116_ART7_ISS_BASE`, e.g. R$ 4.664,72) or the cumulative PIS/COFINS amount (`LEI9718_9715_PIS_COFINS_CUM`, R$ 947,07) as "sem nó específico no DAG (principalmente IPI)". Both presets have `legacy_ipi_rate` `0.00` and both steps are in the row's proof. Checked by script against `public/data/presets.json` (sha256 prefix `82d9d7c6c24a902e`).
- With the four-rule list the legacy gap is non-zero only on `industria-moveis` 2025 and 2026 (R$ 13.102,20 each; `legacy_ipi_rate` `0.0975`, no IPI step in the proof). IPI is now named only when the preset's own `legacy_ipi_rate` is non-zero.
- Net + highlighted − invoice total is non-zero only on `bebida-acucarada` 2025 and 2026 (R$ 0,01). The note states the difference and no longer names a cause.
- `npx vitest run src/modules/time-machine tests/unit/xlsx.test.ts`: 39 passed (18 + 8 + 13). `src/modules/proof-dag` also passes (16).
- `npx tsc --noEmit`: 0 errors outside `swarm/brand/somi-lp/**` at the time of the run; 0 in this module.
- Rendered check through an out-of-repo Vite bundle of the module (`/tmp/tm-preview`, headless Chrome via the repo's Playwright), 5 presets × 4 years × 2 widths (1280, 360), with the host `--tm-*` values from the current `src/app/globals.css`:
  - 9 084 text nodes measured, 0 under 4.5:1; lowest ratio 5.44:1 (`.ruleId` on the caution tint).
  - 0 buttons, selects or labels under 24 × 24 CSS px.
  - 0 pages with horizontal document scroll; the table scrolls inside its own focusable region (`tabindex=0`, `role=region`).
  - Arrow key on the year radios moves selection and focus; clicking a table row selects the year and sets `aria-pressed`.
  - Table fits without scroll at 1280 px for all presets (scrollWidth = clientWidth); scrolls at 1024 px and below with the year column pinned.
- Token contrast against page / surface / surface-2 / surface-3: fg-3 `#62635a` 6.05 / 5.68 / 5.29 / 4.86; module default legacy mark `#7a7b70` 4.26 / 4.01 / 3.73 / 3.43; warn text `#875814` on warn tint `#fdf1d9` 5.46.
- Red `#ff3333` is not used in the module. No gradients, shadows-as-decoration, icon tiles or animations other than 120–200 ms colour/width transitions (disabled under `prefers-reduced-motion`).

## Inferences

- The host shell (`src/app/globals.css`, core lane, modified during this run) sets `--tm-line`, `--tm-line-strong`, `--tm-surface`, `--tm-focus`, `--tm-font-mono`, `--tm-legacy #84857a`, `--tm-cbs #1d2521`, `--tm-ibs #2f5a7d`, `--tm-is #875814`. The module honours them. With host `--tm-legacy #84857a` the bar segment is 3.25:1 on the bar track (surface-2) and 2.99:1 against surface-3 (selected row backdrop behind the track; the segment sits on the track, not on the row). Not a text contrast issue; flagged only for completeness.
- Font: the module inherits the host font (`--tm-font` overrides). Satoshi is not loaded here; the previews used the system sans. Font licensing is not this lane's call.

## Dead ends / not done

- No `next build`, no e2e (`golden-path`, `chaos`, `accessibility`) run: shared working tree with other lanes mid-edit, and build output is shared. The measurements above come from an isolated bundle of the module, not from the integrated page.
- xlsx export not wired: `validation/xlsx-decision.md` says no real spreadsheet application has opened the file.
- No legal review of the era copy. The bodies in `eras.ts` paraphrase the formulas and citations the engine emits; only the export body and the estimate sentence ("podem mudar") were softened.

## Integration risks

1. Host tokens no longer read: `--tm-accent`, `--tm-muted`, `--tm-surface-strong`, `--tm-radius`, `--sf-*`, `--accent`. Harmless if left in `globals.css`. New optional ones: `--tm-page`, `--tm-surface-2`, `--tm-surface-3`, `--tm-fg`, `--tm-fg-2`, `--tm-fg-3`, `--tm-ink`, `--tm-warn-tint`, `--tm-warn-text`, `--tm-font`, `--tm-frame-padding`, `--tm-frame-border`, `--tm-frame-radius`.
2. The module now sets its own `background` (`#fffff5`) and `color`. It has no frame of its own by default (padding 0, border 0) because `ProductApp.tsx` wraps it in `.card`.
3. `ProofDagExplorer` (host proof view) also prints the coverage labels and scope note, so they appear twice on the page: under the values and in the proof header. Intentional here (limits next to the numbers); the core or proof lane can drop one.
4. Visible strings changed: legends "Operação" and "Ano" (were "1. Escolha a operação", "2. Avance no tempo"), table header "Débito vs {ano}", sub-headings, table footnote. `tests/e2e/*` grep showed no dependency on the old strings; not run.
5. The e2e contrast and target-size tests are palette-sensitive; rerun them on the integrated build.
6. The legacy gap note keeps the lead-in "Lacuna de prova legada." because `docs/video/final-assets/pipeline/script.json:237` and `shot-list.md:18` select on that text; the amount on `industria-moveis` 2025 is still R$ 13.102,20. The rest of the sentence changed, and the note moved from above the proof to under the values (inside the summary panel). The second note now starts "Soma dos campos." instead of "Nota de arredondamento do motor".
