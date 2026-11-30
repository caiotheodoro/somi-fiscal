# Evidence audit — contabench provenance, vendored engine, generated artifacts

Lane: `contabench-evidence-auditor` (research, read-only except this file and its wiki report).
Audit time: 2026-11-30 ~07:00–07:05 UTC, on the shared VM.
Method: static inspection, `sha256sum`, and in-memory re-execution of the exporter's functions with the upstream contabench venv (`/home/ubuntu/repos/contabench/.venv`, bytecode writing disabled, output to `/tmp/evaudit` only). Nothing in `public/data`, `engine`, `scripts`, `src` or the contabench repo was modified.

Paths are relative to `/home/ubuntu/repos/somi-fiscal` unless prefixed `contabench/` (= `/home/ubuntu/repos/contabench`).

## 1. Verdict

| Question | Result |
|---|---|
| Do the vendored engine files equal upstream at the pinned commit? | **Yes**, byte-identical (3/3). |
| Do `public/data/*.json` hashes equal `artifact-manifest.json`? | **Yes** (5/5). |
| Are the artifacts reproducible from source? | **Yes**: all 5 regenerate byte-identically from `scripts/export_static_data.py` + contabench `9a708df`. |
| Do upstream evidence files match the hashes quoted in the artifacts? | **Yes**: receipt, measurement card, 16/16 run summaries. |
| Is the RFB receipt current for the engine? | **Yes**: receipt `engine_sha256` equals the recomputed fingerprint. |
| Does UI-visible evidence follow source everywhere? | **Mostly; 7 gaps below (G1–G7).** None is a fabricated number. G1 and G2 are wording/scope gaps that can become overclaims in the UI. |

## 2. Verified facts

### 2.1 Engine provenance

- contabench working tree: `HEAD = 9a708df74f5916ffdaad70efc75fec8c1f17c503` (2026-11-27 16:18:59 -0300), branch `main`, equal to local `origin/main`; only untracked file is `uv.lock`. Matches `engine/VENDORED_PROVENANCE.json`, `public/data/artifact-manifest.json`, `presets.json.engine.commit`, `evidence.json.engine.commit`, and the short form `9a708df` in `contracts/release-contract.json`.
- Vendored files: working copy, `git show 9a708df:<path>`, and the vendored copy all hash the same.

| Vendored file | Upstream source | sha256 |
|---|---|---|
| `engine/contabench_vendored/schema.py` | `src/contabench/schema.py` | `5ab394d0354a6927c5d3401ebbe6fbf029acb00d9212ccea64c2de4f5af305e7` |
| `engine/contabench_vendored/rules/registry.py` | `src/contabench/rules/registry.py` | `1f5bc00597b33592cdf9444106443474e76d61acd33cb05136cf2d40e247d1ec` |
| `engine/contabench_vendored/rules/transition.py` | `src/contabench/rules/transition.py` | `bd5fdb93aeaa8925d2014884ed7e424ac5eb988ee950a07684b73cfa9579aba0` |

- Two vendored files are **not** upstream copies and are not in the inventory: `engine/contabench_vendored/__init__.py` (`84098a45…`, a one-line docstring written by the exporter; upstream `e42d6947…`) and `engine/contabench_vendored/rules/__init__.py` (empty, `e3b0c442…`; upstream `d41bd00f…`).
- Closure test: with `contabench` aliased to `contabench_vendored` in `sys.modules`, the three vendored files alone reproduce all 45 preset rows (`answer` and `proof_dag`) and the `rate_schedule` in `presets.json`: 0 mismatches.
- `engine/VENDORED_PROVENANCE.json` sha256 `6545d39b873b02ea8b1fa78ea238280ac5e55735602c42340dda06d1dbaea584`; its content is embedded verbatim in the manifest's `vendored_engine`.

### 2.2 Artifact hashes (recomputed = manifest)

| Artifact | sha256 | In manifest | Regenerated from source |
|---|---|---|---|
| `public/data/presets.json` | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` | match | byte-identical |
| `public/data/evidence.json` | `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64` | match | byte-identical |
| `public/data/eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` | match | byte-identical |
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` | match | byte-identical |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` | match | byte-identical |
| `public/data/artifact-manifest.json` | `a795efbfe713e55187ddd8cb77b7c549792b02170eb05c89a2b8fe365b5ebcf7` | not self-listed | not regenerated (contains a timestamp) |

Generator: `scripts/export_static_data.py`, sha256 `b7de0f228aed624b9318884685e65e0d9cdda94cf5c26d33399c61dc5821dcf3`. Manifest `generated_at_utc` = `2026-11-30T06:54:49Z`.

### 2.3 Upstream evidence behind `evidence.json`

- `contabench/data/manifests/rfb_diff_fuzz_receipt.json` sha256 `03c97650333e5f53286f9cb25f922376cdd321af258a8bae17ec7aef55b50adc` = `evidence.json.rfb_receipt.sha256`. Git-tracked.
- `contabench/MEASUREMENT_CARD.json` sha256 `82e719491501d19f531c8a07c5be8e091c36c10cfdcd5bff543cad1b57fba205` = `evidence.json.baseline_measurement_card.sha256`. Git-tracked; upstream status `DEV_BASELINES_VERIFIED`, source `results/dev_baselines.json`.
- Receipt fields copied faithfully: `mode=live_rfb`, RFB repo `ReceitaFederal/calculadora-rtc-regime-regular` @ `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4`, DB `V0073` (2026-11-09), seed 11, `n_vectors=10000`, `n_compared=9897` (profile 5000 + table 4897), pairs 15 + 651, fields `vBC, vIS, vCBS, vIBS, pRedAliq`, tolerance `0.00`, discrepancies 0, negative control 11 discrepancies / 986 compared / 1000 vectors.
- Receipt freshness: receipt `engine_sha256` = `7ebabc4aef2cb7823206efe7bbe5a9826036347ceeec841884290008bcc8993b` = `engine_fingerprint()` recomputed now over `schema.py`, `rules/transition.py`, `rules/tables.py`, `validators/rfb_diff_fuzz.py`.
- Preset rows vs the receipt's arithmetic class: for the 4 non-export presets, `cbs_highlighted_brl`, `ibs_highlighted_brl`, `is_highlighted_brl` in all 36 rows equal what the engine returns for the fuzzer's own input shape (goods, lucro_real, legacy rate 0.00, same base/reduction/IS category). So legacy rate, regime, IPI and goods/service do not change those three fields, and those fields are of the kind the receipt compares.

### 2.4 `presets.json`

- 5 presets × 9 years (2025–2033, `as_of` = June 15) = 45 rows; schedule `mf_nota_tecnica_est_26_5` / label `official_baseline_est` (CBS 0.088, IBS-UF 0.118, IBS-Mun 0.059), i.e. an explicit estimate schedule, not hardcoded law.
- 13 distinct `rule_id`s in the proof DAGs; every one exists in the upstream registry, every citation string equals the registry citation, and every cited rule is active at the row's `as_of` (0 failures).
- `highlighted_tax_brl` = legacy + CBS + IBS + IS in 45/45 rows.

### 2.5 `eval-scorecard.json`

- 16 rows; each `sha256` equals the recomputed hash of the named `contabench/results/llm_runs/*_summary.json` (16/16). All are git-tracked upstream.
- Splits are `dev` (2 rows) and `val_cal` (14 rows); no `test_frozen` row. Every row is `n_items=110`, `limit_per_family=10` (pilot subset). File status `pilot_dev_val_only_not_test_frozen` with a warning string.
- Exact-match accuracy as recorded: deepseek closed-book 0.4727–0.5182, with statute 0.8818–0.9091; qwen 0.3455 / 0.7364; glm 0.2455 / 0.5545. The numbers in `submission/submission-draft.md` §"Model-vs-engine pilot runs" match the artifact.

### 2.6 `duel-replay.json`

- 12 examples (10 `T6_transition_calc`, 2 `T7_temporal_trajectories`): the first 12 T6/T7 items in generation order that have both recordings. Selection is positional, not outcome-based.
- Recordings are the last entry per `task_id` in the two upstream `…deepseek-v4.1-flash_{arm0_parametric,arm1b_oracle_statute}_dev_s0_p0_k10.jsonl` caches. For all 110 task ids in each cache, the last entry's `prompt_sha256` equals the hash of the prompt rebuilt today from the current generator (110/110, both arms), so the recorded answers were given to the same items whose ground truth is shown.
- Recorded outcomes in the 12: closed book is exact in 3, wrong in 8, unparseable in 1 (`dev_T6_0008`, empty `raw_text`, `error_brl: null`); with statute text it is exact in 10, off by R$ 0.01 in 1 (`dev_T6_0007`) and off by R$ 939.30 in 1 (`dev_T6_0000`).
- No `raw_text` is truncated by the exporter's 5000-char cap (longest upstream answer is 1398 chars).

### 2.7 `scenario-vectors.json`

- 5 vectors, regenerated byte-identically; carries the warning "Hypothetical cash-timing arithmetic only; not a statement that split payment is in force." Not engine output; not tax law.

## 3. Gaps where UI-visible evidence does not strictly follow source

**G1. `evidence.json.rfb_receipt.not_covered` is hand-written in the exporter, not copied from the receipt.**
`scripts/export_static_data.py` (`export_evidence`) hardcodes a 5-item list. The receipt's own list is: legacy ICMS/ISS/PIS/COFINS/IPI; Simples Nacional DAS; credit appropriation (arts. 47, 57); **art. 348 cash waiver**; ISS situs and withholding. The exported list drops "art. 348 cash waiver" and adds "post-2026 reference-rate correctness". The dropped item matters: every 2026 preset row's `net_cash_payable_brl` depends on the art. 348 waiver (e.g. `industria-moveis` 2026: highlighted 48483.71, cash 47483.71), and that step is outside the RFB comparison. `submission/submission-draft.md` repeats the edited list. The exporter also omits `rfb_rejected` (103 vectors rejected by RFB input validation: REG-011 ×69, REG-013 ×34), `excluded_not_implemented_by_rfb` (`["620001"]`), `passed`, `engine_sha256` and `vector_stream_sha256`.

**G2. The per-row coverage label "Conferido com Receita" is broader than the receipt.**
`coverage_for_year()` stamps `cbs_ibs_is_arithmetic: "Conferido com Receita"` on all 45 rows. The live fuzz only draws years 2026–2033, `is_export` is never set, and inputs are always goods / lucro_real / legacy rate 0.00. Therefore:
- the 5 rows for 2025 are outside the compared years (CBS/IBS/IS are all 0.00 there);
- the 9 `exportacao` rows go through the export-immunity branch (`EXPORT_IMMUNITY_ALL_REGIMES`), which the receipt never exercises;
- for the other 32 rows the label is accurate only for the CBS/IBS/IS fields, as a statement about the arithmetic class. No preset row was itself sent to the RFB calculator.
The `scope_note` in each row and `src/components/evidence/coverage.ts` already limit the claim to "campos e escopo do recibo"; the label on export and 2025 rows is the part that overreaches.

**G3. `total_invoice_brl` is not always the sum of displayed components.**
In `bebida-acucarada` 2025 and 2026, net + `highlighted_tax_brl` = 67190.76 / 67690.76 but `total_invoice_brl` = 67190.75 / 67690.75. The engine rounds the total from unrounded intermediates (`transition.py` line 391). This is engine behaviour, not an export defect, but a UI or CSV that sums columns will disagree with the engine by one centavo on 2 of 45 rows. Display the engine's field; do not recompute.

**G4. Duel replay metadata is easy to misread.**
- `seed: 0` is the model-sampling seed. The dev items come from the split's data seed 42 (`SPLIT_SEEDS`).
- 10 of 12 examples use synthetic counterfactual rate tables (`cf_senate_28_0` ×6, `cf_senate_24_5` ×4), only 2 the baseline estimate. The table is visible only inside `prompt_pt` (`DADOS.tabela_aliquotas`), not in `facts`. A UI that shows these next to the Time Machine must not imply the same rates.
- `prompt_pt` is the user prompt for the closed-book arm. The statute arm received additional statute text, and both received a system prompt; neither is in the artifact (only their hash is).
- `dev_T6_0008` closed-book has no answer and no error value; it must render as "sem resposta parseável", not as zero or as a numeric error.

**G5. Scorecard rows need their caveats attached.**
`n_unparseable` is 51/110 and 26/110 for the two glm rows (50 and 22 of those are token-budget truncations) and 3/110 for one deepseek row; strict parsing scores these as wrong. `citation_dag_f1` is null on some rows. Only the `audit_strict` profile is exported. Each row is one 110-item run; CIs are in the artifact and are wide (e.g. deepseek statute/dev EFL 41.48 bps, CI 11.54–84.95). Model identifiers are as recorded upstream; this audit did not verify them against any provider.

**G6. The vendored engine is a reference copy, not a runnable or build-time engine.**
`engine/contabench_vendored/rules/transition.py` lines 19–20 and `rules/registry.py` line 7 import `contabench.*`; with that package blocked, importing the vendored `transition` raises `ModuleNotFoundError: contabench`. The exporter imports from the absolute path `/home/ubuntu/repos/contabench/src`, not from the vendored tree, and `evidence.json`, `eval-scorecard.json` and `duel-replay.json` additionally need upstream files that are not vendored (`data/manifests/rfb_diff_fuzz_receipt.json`, `MEASUREMENT_CARD.json`, `results/llm_runs/*`, `generators/`). With contabench private, an outside reader can check the 3 vendored hashes and rerun the presets via an import alias, but cannot re-derive the other three artifacts or the RFB receipt.

**G7. Scenario TypeScript does not match the Python vectors on one case.**
Running the formula in `src/modules/scenario-lab/scenarioMath.ts` over the 5 vectors: `scenario-vector-4` gives `withheld_brl` 38.89 against the artifact's 38.88 (77.77 × 0.50 = 38.885; Python `Decimal.quantize` defaults to half-even, the TS `Math.round` rounds half up). The other 4 vectors agree on all fields. This is cash-timing arithmetic, not tax, and the scenario lane's `tests/unit/scenarioMath.test.ts` appears to target it already.

## 4. Repository-state risks

- **Nothing is committed.** `git ls-files` in somi-fiscal returns only `README.md`; `public/`, `engine/`, `scripts/`, `contracts/`, `PROVENANCE.md` are all untracked. Every hash above describes on-disk state at audit time.
- `PROVENANCE.md` (sha256 `88da1e67…`) still says final source hashes and copied-file inventory "must be updated before freeze". It contains none of the hashes in this report.
- The manifest does not hash itself or the generator script, and the receipt/card/run-summary hashes are spread across three artifacts rather than listed in one place.
- Stray `__pycache__` directories exist under `engine/contabench_vendored/` (cpython-310 and -312 bytecode, created 07:00–07:01 UTC by other processes). `.gitignore` excludes them; they should not be deployed.
- Re-running the exporter rewrites the vendored files, `VENDORED_PROVENANCE.json` and the manifest timestamp. If contabench moves off `9a708df`, every hash changes and `contracts/release-contract.json` goes stale.

## 5. Boundary check (snapshot; UI still being written by other lanes)

Checked `src/lib/*`, `src/modules/**`, `src/components/evidence/*`, `submission/submission-draft.md`, `docs/SHARPENED-BRIEF.md` as they existed at audit time. `src/app/` did not exist yet.

- Second tax engine: none found. `scenarioMath.ts` is labelled hypothetical cash timing; `src/lib/data.ts` only imports the JSON artifacts.
- Split-payment countdown, interception-as-fact, 75%-per-invoice: no occurrences in product copy (the only hits are a forbidden-term list in `src/modules/scenario-lab/scenarioLab.test.ts` and the boundary sentence in `docs/SHARPENED-BRIEF.md`).
- Future rates as settled: rows from 2027 carry `post_2026_reference_rates: "Alíquota estimada"`; the schedule is labelled `official_baseline_est`. The IS rate for sugary beverages (0.05) comes from the same estimate schedule and the preset label says "IS estimado".
- Evidence numbers in `submission/submission-draft.md` §1–2 (10,000 / 9,897; 11 in 986; accuracy ranges) match the artifacts.
- `src/components/evidence/format.ts` `receiptVerdict()` only reports agreement for `mode === "live_rfb"`, `n_compared > 0`, zero discrepancies — consistent with the receipt.

## 6. Not verified

- That the RFB calculator at `f1eebd7c` actually produced the receipt: the live fuzz was not re-run (needs the RFB jar on port 18080). Only receipt integrity and engine-fingerprint freshness were checked.
- The contabench test suite and `make validate`: not run (`pytest` is not installed in the upstream venv; no installs allowed in this lane).
- That `9a708df` exists on GitHub: only the local `origin/main` ref was compared; no fetch was done.
- That the LLM recordings came from the named models, and their cost figures. They are upstream files with matching hashes and nothing more.
- Legal correctness of any rule, citation or rate. Citations were checked against the contabench registry, not against statute text.
- Final UI pages (`src/app/**`), deployment, and CSV export output: not present or not final at audit time.

## 7. Recommendations (for owning lanes; none applied here)

1. Exporter (engine lane): copy `not_covered` from the receipt verbatim and append the product-specific item separately; also export `rfb_rejected`, `excluded_not_implemented_by_rfb`, `passed`, `engine_sha256`.
2. Exporter: make `coverage_for_year` row-aware — a neutral label for 2025 rows and export rows (e.g. "Fora do escopo da conferência"), keeping "Conferido com Receita" for 2026–2033 non-export rows. Until then, the UI should show the receipt scope next to the badge and never render the badge on 2025 or `exportacao` rows as a positive check.
3. UI: say "9.897 vetores comparados de 10.000 gerados", name the five fields, and show the art. 348 waiver as not covered.
4. UI/CSV: use `total_invoice_brl` and `highlighted_tax_brl` from the engine; never sum columns.
5. Duel UI: label the rate table per example, label seed 0 as sampling seed, render unparseable answers explicitly, and state that the statute arm saw extra text not shown.
6. Compliance lane: fill `PROVENANCE.md` from §2 of this file, add the manifest hash and generator hash, and commit artifacts before freeze; re-run this audit's hash check after the final exporter run.
7. Scenario lane: align rounding with the vectors (half-even on exact decimals) or regenerate vectors with a documented rounding rule.

## 8. Reproduce

```bash
cd /home/ubuntu/repos/somi-fiscal
sha256sum public/data/*.json engine/contabench_vendored/schema.py engine/contabench_vendored/rules/{registry,transition}.py
git -C /home/ubuntu/repos/contabench rev-parse HEAD
for f in schema.py rules/registry.py rules/transition.py; do
  git -C /home/ubuntu/repos/contabench show 9a708df:src/contabench/$f | sha256sum; done
sha256sum /home/ubuntu/repos/contabench/data/manifests/rfb_diff_fuzz_receipt.json /home/ubuntu/repos/contabench/MEASUREMENT_CARD.json
```

Regeneration check: load `scripts/export_static_data.py` as a module with the contabench venv, call each `export_*()` function, serialise with the script's own `dec` + `json.dumps(..., ensure_ascii=False, indent=2, sort_keys=True) + "\n"`, and compare sha256 with the file on disk (do not call `main()`, which rewrites the repo).
