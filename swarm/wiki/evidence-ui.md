# evidence-ui — reusable evidence / coverage components

Lane: implementation. Writable ownership: `src/components/evidence/**` (+ this file). Nothing else in the repo was touched.

## What exists now

All in `src/components/evidence/`, exported from `index.ts`:

| File | Exports | Purpose |
|---|---|---|
| `coverage.ts` | `coverageTone`, `coverageEntries`, `COVERAGE_DIMENSIONS`, `TONE_EXPLANATION`, `TONE_GLYPH` | Pure mapping from engine coverage labels to a tone. Unknown labels map to `unknown`, never to a stronger tone. |
| `format.ts` | `isSha256`, `isGitSha`, `shortHash`, `formatInt`, `readString`, `readNumber`, `receiptVerdict` | Pure helpers. `receiptVerdict` returns `agrees` only for `mode === "live_rfb"`, `n_compared > 0`, `n_discrepancies === 0`. |
| `CoverageBadge.tsx` | `CoverageBadge`, `CoverageSummary`, `CoverageLegend` | One badge; the three badges + scope note for a `Coverage`; a legend of the four tones. |
| `ArtifactHash.tsx` (`"use client"`) | `ArtifactHash` | Abbreviated sha256 / git sha with copy button; full value kept in `title` and `data-full-hash`; malformed values shown in full and flagged. |
| `ArtifactDetails.tsx` | `ArtifactDetails`, `githubCommitUrl` | Collapsible provenance block (path, hash, repo, commit, extra rows, optional verify command). |
| `RfbReceiptCard.tsx` | `RfbReceiptCard` | Summary of `evidence.json → rfb_receipt`: verdict, counts, fields, strata, calculator commit, DB version, negative control, not-covered list, receipt hash. |
| `CaveatCard.tsx` | `CaveatCard`, `PilotEvalCaveat`, `ReplayCaveat`, `ReferenceRateCaveat`, `ScenarioCaveat`, `BaselineCardCaveat` | Generic caveat note plus one preset per static artifact. |
| `evidence.module.css` | — | Styles. Themeable through `--somi-*` custom properties, each with a fallback. |
| `__tests__/evidence.test.ts` | — | 13 vitest tests (pure logic + `renderToStaticMarkup`). |

Usage (server or client component):

```tsx
import { evidenceData, evalScorecard, duelReplay, presetsData } from "@/lib/data";
import { CoverageSummary, RfbReceiptCard, PilotEvalCaveat, ReplayCaveat, ReferenceRateCaveat, ScenarioCaveat } from "@/components/evidence";

<CoverageSummary coverage={row.coverage} size="sm" />
<RfbReceiptCard receipt={evidenceData.rfb_receipt} engine={(evidenceData as any).engine} />
<PilotEvalCaveat scorecard={evalScorecard} />
<ReplayCaveat replay={duelReplay} />
<ReferenceRateCaveat rateSchedule={presetsData.rate_schedule} />
<ScenarioCaveat warning={scenarioVectors.warning} />
```

Design rules applied: every number rendered comes from props (no literals in components); artifact `status` / `warning` strings are quoted verbatim; tone is never colour-only (glyph + text); copy is pt-BR, artifact strings that are English are marked `lang="en"`.

Stable hooks for e2e: `data-testid` = `coverage-summary`, `coverage-legend`, `artifact-details`, `rfb-receipt-card`, `rfb-n-discrepancies`, `rfb-n-compared`, `rfb-n-vectors`, `rfb-uncompared`, `rfb-negative-control`, `rfb-not-covered`, `caveat-card`; attributes `data-coverage-tone`, `data-receipt-verdict`, `data-caveat-kind`, `data-hash-valid`, `data-full-hash`.

## Verified facts

Artifact hashes (`sha256sum public/data/*.json`, all match `public/data/artifact-manifest.json`):

- `evidence.json` `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64`
- `presets.json` `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a`
- `eval-scorecard.json` `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab`
- `duel-replay.json` `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e`
- `scenario-vectors.json` `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97`

Upstream cross-checks (run against `/home/ubuntu/repos/contabench`, HEAD `9a708df74f5916ffdaad70efc75fec8c1f17c503`, same as `evidence.json → engine.commit`):

- `sha256sum data/manifests/rfb_diff_fuzz_receipt.json` = `03c97650333e5f53286f9cb25f922376cdd321af258a8bae17ec7aef55b50adc` = `evidence.json → rfb_receipt.sha256`.
- `sha256sum MEASUREMENT_CARD.json` = `82e719491501d19f531c8a07c5be8e091c36c10cfdcd5bff543cad1b57fba205` = `evidence.json → baseline_measurement_card.sha256`.
- Receipt content: `mode: live_rfb`, `n_vectors` 10000, `n_compared` 9897 (profile 5000, table 4897), 0 discrepancies, tolerance `0.00`, fields `vBC vIS vCBS vIBS pRedAliq`, RFB repo `ReceitaFederal/calculadora-rtc-regime-regular` @ `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4`, DB `V0073`. Negative control: 11 discrepancies in 986 compared.
- The 103 uncompared vectors are RFB input rejections in the upstream receipt (`rfb_rejected`: `REG-011` 69 + `REG-013` 34). This field is **not** exported to `evidence.json`, so the card only says the reason is in the source receipt.
- The upstream receipt's `regular_url` is `http://127.0.0.1:18080`: the comparison ran against a local instance of the open-source calculator, not a government-hosted service. Card copy says "instância da calculadora open-source … não é certificação".

Coverage labels: all 45 preset rows (5 presets × 9 years) use exactly four strings, emitted at `scripts/export_static_data.py:61-68`: `Conferido com Receita`, `Modelo próprio`, `Alíquota estatutária` (2025–2026), `Alíquota estimada` (2027–2033). A test asserts every label in `presets.json` is recognised.

Scorecard: 16 rows, 3 models, 110 items each, splits `dev` and `val_cal` only, 5 rows with `n_unparseable > 0`; `status: pilot_dev_val_only_not_test_frozen`.

## Measurements

- `npx vitest run src/components/evidence` (repo default, no vitest config): 1 file, 13 tests passed.
- `npx tsc --noEmit --incremental false -p .`: no errors in `src/components/evidence/**`. The only error at the time was another lane's `src/app/page.tsx(1,24): TS2307 Cannot find module '@/components/core/ProductApp'`.
- Visual check: rendered all components to static HTML with the module CSS and screenshotted in headless Chrome at 800 px, light and dark backgrounds. Layout and contrast were fine in both. Scratch files are in `/tmp/evui/` only.

## Not verified

- `next build` was not run (shared VM, central install). The CSS module and the `"use client"` boundary are untested under the real Next compiler.
- The copy button (clipboard) was not exercised in a browser; only its server-rendered markup was tested.
- Narrow-viewport layout (< 480 px) has a media query but was not screenshotted.
- Legal wording of the pt-BR copy has not been reviewed by the legal lane.

## Integration risks

1. **`EvidenceData` type is narrower than `evidence.json`.** The JSON has `engine`, `rfb_receipt.source_path`, `rfb_receipt.seed`, `rfb_receipt.pairs_by_stratum`, `baseline_measurement_card.source_path`; `src/lib/types.ts` does not. Components read `source_path` / `seed` defensively, and `RfbReceiptCard` takes `engine` as a separate optional prop, so callers need a cast until the type is widened (owner of `src/lib`).
2. **`not_covered` differs from the upstream receipt.** `evidence.json` lists 5 items including "post-2026 reference-rate correctness"; the upstream receipt lists 5 items including "art. 348 cash waiver" and does not include the reference-rate item. The export script rewrites the list. The card renders what `evidence.json` says; whoever owns `scripts/export_static_data.py` should decide whether "art. 348 cash waiver" needs to be shown.
3. **2025 rows carry `cbs_ibs_is_arithmetic: "Conferido com Receita"`** although 2025 has no CBS/IBS. The badge renders the label as exported. If the time-machine lane shows the badge on 2025 rows it may read as an overclaim; a fix belongs in the export script, not here.
4. **`@/` alias is not configured for vitest.** There is no `vitest.config.*`; a test importing `@/lib/data` fails with "Failed to load url". My test uses a relative import for runtime modules; components use `@/lib/types` only in `import type`, which is erased. Other lanes' tests will hit this unless an alias config is added.
5. **JSX under vitest.** `tsconfig.json` has `jsx: preserve`; my `.tsx` files `import * as React` explicitly so they transform without a React plugin. Components from other lanes that rely on the automatic runtime may fail when imported in vitest.
6. `color-mix()` is used for tinted backgrounds; browsers without it get a transparent background (border and glyph still carry the tone).
7. Theme variables (`--somi-tone-checked`, `--somi-tone-statutory`, `--somi-tone-estimated`, `--somi-tone-own-model`, `--somi-tone-unknown`, `--somi-tone-bad`, `--somi-border`, `--somi-surface`, `--somi-focus`, `--somi-font-mono`) are my own names; `src/modules/design` was empty when I looked. On dark shells the default tone colours are dim and should be overridden.

## Dead ends

- Running vitest with a config file in `/tmp` that imports `vitest/config` fails (`ERR_MODULE_NOT_FOUND`); a plain-object config works.
- A test file outside the repo root cannot resolve `react` unless `node_modules` is symlinked next to it.

## Boundary check

No tax arithmetic in these components. No split-payment date or countdown, no interception claim, no penalty percentage, no rate values in copy (a test asserts `ReferenceRateCaveat` prints no percentage). `RfbReceiptCard` never shows "agreement" for an offline or failing receipt (tested).
