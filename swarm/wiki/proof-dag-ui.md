# proof-dag-ui — Proof-DAG explorer

Lane: implementation · Ownership: `src/modules/proof-dag/**` · Status: **implemented, tested in isolation, not yet mounted by the app shell**.

## What was built

| File | Purpose |
|---|---|
| `src/modules/proof-dag/model.ts` | Pure helpers: `buildProofGraph(steps, coverage)`, `rowBadges`, `scopeOf`, `graphToText`. No tax arithmetic. |
| `src/modules/proof-dag/ProofDagExplorer.tsx` | `"use client"` React component (named + default export). |
| `src/modules/proof-dag/ProofDagExplorer.module.css` | Scoped styles; container-query responsive; theme-agnostic. |
| `src/modules/proof-dag/index.ts` | Barrel. |
| `src/modules/proof-dag/proof-dag.test.tsx` | 13 vitest cases, fixtures read from `public/data/*.json`. |

### Integration (for the shell / time-machine / duel lanes)

```tsx
import { ProofDagExplorer } from "@/modules/proof-dag";

<ProofDagExplorer
  steps={row.proof_dag}          // ProofStep[] from PresetRow or DuelExample
  coverage={row.coverage}        // optional; DuelExample has none -> omit
  contextLabel={`${preset.label} · ${row.year}`}
  headingLevel={3}               // 2 | 3 | 4, default 2
/>
```

Other props: `title` (default "Prova do cálculo"), `initialStep`, `defaultExpandAll`, `className`.
Theming hooks (all optional CSS custom properties set on any ancestor): `--pd-accent`, `--pd-ok`, `--pd-warn`, `--pd-info`, `--pd-line`, `--pd-soft`, `--pd-muted`, `--pd-radius`, `--pd-mono`, `--pd-surface`, `--pd-surface-text`. On a dark shell set `--pd-surface`/`--pd-surface-text` (the step-number dot otherwise falls back to system `Canvas`/`CanvasText`).

### Behaviour

- Ordered step list (`<nav><ol>`), selected step marked `aria-current="step"`; ArrowUp/ArrowDown/Home/End move between steps; detail panel shows citation, formula, inputs table, output table, links.
- "Expandir todos" (`aria-pressed`) renders every step as an `<article>`; "Copiar prova" copies a plain-text proof (status announced via `role="status"`).
- Row coverage labels and `scope_note` are printed verbatim in the header. Estimate / own-model badges differ by shape (dashed border, hollow dot), not colour alone.
- Empty input -> "A engine não emitiu passos de prova para esta linha." Malformed steps are dropped and counted, never repaired.
- All values are the engine's strings, unformatted (no rounding, no locale conversion).

## Verified facts

- Input artifacts (sha256 recomputed, equal to `public/data/artifact-manifest.json`):
  - `public/data/presets.json` `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a`
  - `public/data/duel-replay.json` `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e`
  - The test suite re-asserts both hashes against the manifest.
- Step shape in both artifacts is exactly `{rule_id, citation, formula, inputs, output}` (matches `ProofStep` in `src/lib/types.ts` and `contabench/src/contabench/schema.py:85`). **There are no edge / parent fields.**
- `presets.json`: 5 presets × 9 years = 45 rows; DAG length distribution 1:11, 2:7, 3:16, 4:10, 5:1; 13 distinct rule_ids. `duel-replay.json`: 12 examples, 15 distinct rule_ids (adds `LC214_ART47_SPLIT_PAYMENT_CREDIT`, `LC214_ART57_PERSONAL_CONSUMPTION`).
- `output` is a string (scalar) or a flat dict; input values are string / boolean / integer. No nested structures observed.
- Coverage is per row, not per step. Only two label combinations exist: `Conferido com Receita` / `Modelo próprio` / `Alíquota estatutária` (10 rows) or `Alíquota estimada` (35 rows); a single `scope_note` string.
- `vitest run src/modules/proof-dag`: 13/13 pass. `tsc --noEmit`: 0 diagnostics in `src/modules/proof-dag` (the only repo error at the time was `src/app/page.tsx` missing `@/components/core/ProductApp`, another lane).
- Next's bundled SWC (`next/dist/build/swc`) transforms `ProofDagExplorer.tsx` to the automatic JSX runtime with the leading pragma comment + `"use client"`.
- Browser check (headless Chrome via playwright-core, component bundled by Vite into `/tmp/pd_demo`, nothing written to the repo): no console/page errors; keyboard navigation, link jump (focus lands on the panel), expand-all all behave as described; at 360 px width horizontal overflow = 0 px; smallest step button height 81.5 px.

## Measurements

- Inferred value links found: 18 in `presets.json` (16 × `EC132_ADCT128_STEPDOWN_2029_2032` -> ICMS/ISS `rate`, 2 × `LC214_ART409_IMPOSTO_SELETIVO` -> `is_brl`), 6 in `duel-replay.json`. All inspected by hand; none coincidental.
- Demo bundle CSS: 8.12 kB (2.28 kB gzip).

## Design decisions that are interpretation, not engine output

1. **Dependency links are inferred by the UI.** The engine emits order only. A link is drawn when a later step's input is a non-zero numeric string identical to an earlier step's output (nearest earlier step wins). Every link is flagged `inferred: true` and the footnote says so on screen. Zero values are excluded to avoid coincidental matches.
2. **Per-step coverage scope is a presentation table** (`RULE_SCOPE` in `model.ts`), not engine data. CBS/IBS/IS rules show the row's `cbs_ibs_is_arithmetic` + `post_2026_reference_rates` labels; legacy rules show `legacy_tax_arithmetic`; the two credit rules show no badge and a sentence pointing to the scope note; any unknown rule_id (today: `EXPORT_IMMUNITY_ALL_REGIMES`) shows no per-step badge. A test asserts that non-CBS/IBS/IS steps never get the "Conferido com Receita" badge.

## Conjectures / unverified

- Not verified inside the real Next build or app shell (shell was not buildable and is outside ownership). CSS Modules and `@/lib/types` resolution are standard Next behaviour but unexercised here.
- Whether the RFB receipt actually exercises every rule tagged `cbs_ibs_is` (e.g. the 2026 `cash_waived` flag, which is not one of the receipt's compared fields) is unverified; the step badge repeats the row label and should be read with the scope note. Legal/evidence lanes may want to tighten `RULE_SCOPE`.
- No screen-reader pass with real assistive tech; no automated axe run (axe not installed). Colour contrast of badges not measured.
- `color-mix()` and container queries need a 2023+ browser; no fallback written.

## Dead ends

- JSX under vitest: repo `tsconfig.json` has `jsx: "preserve"` and there is no `vitest.config`, so esbuild used the classic runtime (`React is not defined`). Solved inside ownership with a `/** @jsxRuntime automatic @jsxImportSource react */` pragma at the top of the component instead of touching shared config.
- Playwright's own browsers are not installed (`~/.cache/ms-playwright` missing); used `/home/ubuntu/.local/bin/google-chrome` as executable instead.

## Integration risks

- If a lane adds a `vitest.config` with `include` limited to `tests/**`, `src/modules/proof-dag/proof-dag.test.tsx` stops being collected; either widen the include or move the file to `tests/unit/` (it only needs its relative imports adjusted).
- The component is client-side; importing it from a server component is fine, but `steps`/`coverage` props must be serialisable (they are plain JSON).
- UI copy is pt-BR; engine `formula` strings are English and shown verbatim, labelled "Fórmula (texto da engine)".
- If the engine later emits explicit edges, replace the inference in `buildProofGraph` and drop the "inferidos" footnote.
- New rule_ids fall back to "Sem classificação por passo" until added to `RULE_SCOPE`; the test `classifies every rule present in the preset artifact` will fail on regenerated presets with new unclassified rules, by design.
