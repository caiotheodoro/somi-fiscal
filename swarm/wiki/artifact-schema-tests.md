# artifact-schema-tests

Lane: implementation. Owned file: `tests/unit/artifactSchemas.test.ts` (892 lines, 47 tests; sha256 `3eef42ea09dc59749304d4a95499bfff6528e42007cd7ba68d4b1dd05b402758`). This report is the only other file written.

## What the suite does

Reads `public/data/*.json` from disk (no `@/lib/*` import, so it needs no vitest alias config) and checks shape, additive identities, provenance hashes and honesty labels. It never recomputes tax — contabench stays the only engine.

| Block | Tests | Checks |
|---|---|---|
| `artifact-manifest.json` | 4 | five artifacts listed, SHA-256 of each matches bytes on disk; vendored engine files match recorded hashes; equals `engine/VENDORED_PROVENANCE.json` |
| engine identity | 2 | presets / evidence / manifest name `caiotheodoro/contabench` at one 40-hex commit; prefix-matches `contracts/release-contract.json` |
| `presets.json` | 10 | top-level keys; years 2025–2033; one row per year per preset; money strings `^\d+\.\d{2}$`; `highlighted = legacy + CBS + IBS + IS` exact; invoice total within 1 centavo; 2026 cash rule; proof DAG key set, legal citation, rule id present in vendored `registry.py`; rule→citation is 1:1; coverage labels; export presets zero-rated |
| `evidence.json` | 7 | RFB receipt `live_rfb`, strata sum to `n_compared`, 0 discrepancies, fields list, `not_covered` list, negative control > 0; floor arms present; CI brackets mean; source hashes vs sibling contabench (skipped if absent) |
| `eval-scorecard.json` | 8 | pilot status/warning; only `dev`/`val_cal`; exact 20-key rows; ranges; unique cells; artifact path encodes its own cell; arm0/arm1b paired; weak rows present; row hashes vs contabench (skipped if absent) |
| `duel-replay.json` | 9 | `real_recorded_replay_runs_not_live`; backed by one scorecard row per arm; key sets; prompt has as_of / `DADOS:` / `ALVO:` and no family label; CNPJs in `99.` block; ground-truth identities; proof DAG; `error_brl == |predicted − truth|`; unparseable side has null prediction; both arms show right and wrong cases |
| `scenario-vectors.json` | 4 | hypothetical-only warning; key sets; `withheld ≈ tax × pct`, costs `≈ withheld × rate × days` (±1 centavo), `total = settlement + credit` exact; zero-withholding control |
| forbidden claims | 3 | no `75%`, countdown, `intercep*`, "every centavo" in engine-authored text; "split payment" only inside the scenario disclaimer |

`ARTIFACT_DATA_DIR` env var points the suite at a copy of the data directory (used for the mutation checks below; default is `public/data`).

## Verified facts

Artifact hashes (`sha256sum public/data/*.json`, all equal to `public/data/artifact-manifest.json`):

| File | SHA-256 |
|---|---|
| `presets.json` | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` |
| `evidence.json` | `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64` |
| `eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` |
| `duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` |
| `scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |
| `artifact-manifest.json` (not self-listed) | `a795efbfe713e55187ddd8cb77b7c549792b02170eb05c89a2b8fe365b5ebcf7` |

- Engine commit in all artifacts is `9a708df74f5916ffdaad70efc75fec8c1f17c503`, equal to `git -C ../contabench rev-parse HEAD`.
- Vendored files match the manifest: `schema.py` `5ab394d0…05e7`, `rules/registry.py` `1f5bc005…d1ec`, `rules/transition.py` `bd5fdb93…aba0`.
- `evidence.json` source hashes match the sibling checkout: `contabench/MEASUREMENT_CARD.json` = `82e71949…a205`, `contabench/data/manifests/rfb_diff_fuzz_receipt.json` = `03c97650…0adc`.
- All 16 scorecard rows' `sha256` match their `contabench/results/llm_runs/*_summary.json`.
- `presets.json`: 5 presets × 9 years (2025–2033) = 45 rows; 13 distinct rule ids, all present in `engine/contabench_vendored/rules/registry.py`.
- `duel-replay.json`: 12 examples (10 `T6_transition_calc`, 2 `T7_temporal_trajectories`); 5 more rule ids, also in the registry. `dev_T6_0008.closed_book` is unparseable with null prediction.
- RFB receipt: 9,897 compared of 10,000 vectors (profile 5,000 + table 4,897), 0 discrepancies, tolerance `0.00`; negative control 11 discrepancies in 986.

## Measurements

- `npx --no-install vitest run tests/unit/artifactSchemas.test.ts`: 47 passed, 0 skipped, about 0.3 s.
- `npx --no-install tsc --noEmit -p .`: 0 diagnostics mentioning `artifactSchemas`. Errors in other lanes' files were not examined.
- Mutation checks on `/tmp` copies via `ARTIFACT_DATA_DIR` — 9 of 9 caught by a targeted test (plus the manifest hash test every time): dropped year row, blank citation, invented rule id, 1-centavo CBS change, 2033 rate label flipped to "estatutária", duel `error_brl` falsified, scorecard split set to `test`, duel status set to `live`, scenario total changed.

## Findings worth acting on

1. **1-centavo invoice mismatch in `presets.json`.** `bebida-acucarada` 2025 and 2026: `net_price_ex_tax_brl` 50000.00 + `highlighted_tax_brl` 17190.76 (17690.76) = 67190.76 (67690.76), but `total_invoice_brl` is `67190.75` (`67690.75`). The other 43 rows are exact. The test allows ±1 centavo for this identity. A UI that shows both columns will show a sum that is off by R$ 0,01 on those two rows.
2. **Rule id `LC214_ART47_SPLIT_PAYMENT_CREDIT`** appears in 7 of 12 duel proof DAGs (not in presets). Its formula text is about credit conditioned on prior-stage extinction, and it makes no interception claim, but the id itself will render "SPLIT_PAYMENT" in any proof panel that prints rule ids for 2027–2033 rows. Consider showing the citation (`LC 214/2025 art. 47 & arts. 31–35`) instead of the raw id in the duel UI.
3. **Duel prompts use a different rate table than presets.** Duel `prompt_pt` carries `"tabela": "cf_senate_28_0"` (CBS 0.093, a counterfactual schedule); presets use `mf_nota_tecnica_est_26_5` (CBS 0.088). Numbers from the two views are not comparable and neither is settled law.
4. **`src/lib/types.ts` is looser than the data.** `EvidenceData` omits `engine`, `schema_version`, both `source_path` fields, `pairs_by_stratum` and the receipt `seed`; `DuelReplay` omits `limit_per_family` and `schema_version`; `EvalScorecard` omits `schema_version`. Not a bug today because `data.ts` casts through `unknown`.

## Conjectures (unverified)

- The 1-centavo mismatch is probably the engine rounding the grossed-up total separately from the component taxes. I did not trace it in `transition.py`.
- The 2026 cash rule tested (`net_cash = highlighted − CBS − IBS`) holds for all 5 presets and both 2026 duel examples, all of which have `accessory_obligations_met: true`. Behaviour with `false` (offset against PIS/COFINS) is not represented in the artifacts and so is not tested.
- Scenario rounding mode looks like half-even (77.77 × 0.50 → `38.88`), but one vector is not proof; the test uses ±1 centavo instead of pinning a mode.

## Dead ends

- Importing through `@/lib/data`: there is no `vitest.config.*`, so the `@/` alias would not resolve under vitest. Used `fs` reads instead, which also gives exact bytes for hashing.
- Verifying duel `prompt_sha256` against prompt text: `prompt_pt` in the artifact is not the full prompt sent to the model (the two arms have different hashes for the same `prompt_pt`), so the hash can only be format-checked.
- Recomputing any tax number in TypeScript: deliberately not done (would be a second engine).

## Integration risks

- **Regenerating data requires no test edit only if shape is unchanged.** The suite pins exact key sets, status strings, the Portuguese coverage labels and `schema_version` `1.0.0`. Any change in `scripts/export_static_data.py` to those will fail here by design.
- **Cross-repo hash tests self-skip** when `../contabench/MEASUREMENT_CARD.json` is absent (Vercel/CI). In that environment 45 tests run and 2 skip; scorecard and evidence source hashes are then only format-checked.
- **The release-contract test returns early** if `contracts/release-contract.json` is missing.
- **`tsconfig.tsbuildinfo` now exists at the repo root** (timestamp 07:03:15 UTC, consistent with my `tsc --noEmit` run, though another lane may also have written it; `incremental: true` in `tsconfig.json`). It is not in `.gitignore`. I did not delete it (no-delete rule). The integrator should ignore or remove it.
- Whole `tests/` and `swarm/` directories are untracked in git; nothing was committed.
