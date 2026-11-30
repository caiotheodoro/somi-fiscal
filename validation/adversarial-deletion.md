# Adversarial deletion review — Somi Fiscal

Lane `adversarial-deletion`. Inspection at 2026-11-30 ~07:05 UTC. Static inspection plus two read-only scripts; nothing in `public/data`, `src`, `contracts` or `contabench` was modified.
Labels: **[V]** verified here from a file or a command; **[M]** measured here; **[U]** unverified (memory or inference, needs a primary source or a rerun).

## 0. Verdict

The plan survives only as a narrow product: **a static, labelled 2025–2033 transition table for five preset operations, with citations, plus a recorded model replay**. Everything beyond that either has no engine behind it, no primary source behind it, or contradicts the repo's own evidence. The three findings that matter most:

1. **The duel's "engine truth" is not Receita-checked truth, and in two of the twelve replay items it is legally contestable.** The engine subtracts one pooled IBS/CBS credit from legacy ICMS/ISS. The repo's own statute corpus says credits are segregated. (§2.1)
2. **"Conferido com Receita" is printed on all 45 preset rows, including rows the receipt cannot cover** (2025, exports), and no preset row was itself compared. The receipt checks `base × rate` rounding with rates we hand to the calculator. (§2.2)
3. **The thesis "AI explains; the engine calculates" is weaker than the copy implies.** With the statute in context the recorded model is within R$ 0.05 on 88–91% of items, and the product ships no AI explanation feature at all. (§2.4)

## 1. Delete or hide first (ordered by risk removed per unit of work)

| # | Cut | Action | Why (evidence in §2–§4) |
|---|---|---|---|
| 1 | NF-e upload (`src/modules/nfe`, `tests/unit/nfe.test.ts`, NF-e parts of `tests/e2e/chaos.spec.ts`) | **Delete from the release** | Nothing can compute an uploaded invoice. The only engine is Python (`pydantic`, `contabench.*` imports); there is no `api/` directory; the static floor is 45 rows. Parsed fields have nowhere to go except a TypeScript re-implementation, which is the forbidden second engine. [V] |
| 2 | Scenario Lab (`src/modules/scenario-lab`) | **Hide** (Layer 1 stays off) | Every parameter is invented (`0.0005`/day, withholding share, lags). Arts. 31–35 text is not in the local corpus. Correct arithmetic on an unsourced premise adds legal exposure and no evidence. [V] |
| 3 | Duel items `dev_T6_0002`, `dev_T6_0005`, `dev_T6_0008`, `dev_TRAJ_0000_2025`, `dev_TRAJ_0000_2026` | **Drop or annotate** | 0002/0005: truth depends on credit pooling (§2.1). 0008: closed-book side is a token-budget cut-off, not an answer (§2.3). TRAJ×2: exports, truth 0.00, both sides right, teach nothing. [V] |
| 4 | Row label "Conferido com Receita" | **Move from the row to the method** | See §2.2. Per-row badge on 2025 and export rows is false as written. [V] |
| 5 | Preset `bebida-acucarada` | **Hide, or relabel "alíquota hipotética"** | The 5% Imposto Seletivo rate is a default typed in `schema.py` L104–116 with no source in `DATA_SOURCES.md`. "IS estimado" names no estimator. [V] |
| 6 | Column `net_cash_payable_brl` under any "líquido a recolher" label | **Relabel "débito da operação, sem créditos"** | All five presets carry no input credit (`recoverable_credit_brl` is 0.00 in all 45 rows). For `lucro_real` the 2025 figure is a gross non-cumulative PIS/COFINS debit. Year-over-year "your tax falls/rises X%" is an artefact of that. [V] |
| 7 | `evidence.json → baseline_measurement_card` in the UI | **Hide** | `oracle_engine` = 1.0 is circular (it defines truth). The other arms are on 850 items, the model rows on 110; side-by-side display invites an invalid comparison. [V] |
| 8 | Scorecard columns `list_cost_usd`, `efl_bps_*`, `adaptive_ece_15`; name "exact" | **Hide columns; rename** | Cost sums 292 usage rows for 110 items (stale-prompt reruns included). "exact_accuracy" has `accuracy_tolerance_brl: "0.05"`; the centavo-exact figure is `centavo_accuracy`. [V] |
| 9 | "Proof-DAG" wording and inferred edges | **Call it "passos da prova"; edges off by default** | The engine emits a flat ordered list. `src/modules/proof-dag/model.ts` infers edges by value equality and says so; a judge will still read a drawn edge as engine output. [V] |
| 10 | README tagline | **Rewrite** | "A IA explica" has no feature behind it. "conferido contra a calculadora da Receita e a lei citada em cada linha" is unscoped, and IPI has no citation in any row (§2.5). [V] |
| 11 | Two of the three video scripts | **Pick one** | Three scripts each restating 9,897/0 is one fact said three times. |
| 12 | `engine/contabench_vendored/` as "runnable" | **Describe as a reference copy, or make it run** | Files import `contabench.schema` / `contabench.rules.registry`; the directory is named `contabench_vendored`, so it does not import as shipped. `PROVENANCE.md` says the files are what is "needed to run and audit the product". [V] |

## 2. Strongest factual risks

### 2.1 The engine nets IBS/CBS credit against legacy tax — and the duel scores the model on it
- `contabench/src/contabench/rules/transition.py` (sha256 `bd5fdb93…579aba0`), end of `evaluate_transition`: `net_cash_payable = max(0, legacy_tax_brl + cbs_cash + ibs_cash − compensation_2026 + is_brl − recoverable_credit)`. One pooled credit offsets ICMS/ISS, CBS, IBS and IS together. [V]
- The repo's own corpus, `contabench/data/statutes/corpus.json` (sha256 `5b1781ca…bff4f8a`), excerpt `LC214_ART47_SPLIT_PAYMENT_CREDIT`, LC 214 art. 47 § 1º I: credits are appropriated "de forma segregada para o IBS e para a CBS, vedadas, em qualquer hipótese, a compensação de créditos de IBS com valores devidos de CBS" and vice versa. Art. 27 I in the same corpus: "compensação com créditos, respectivamente, de IBS e de CBS". [V]
- `public/data/duel-replay.json` (sha256 `ac18257d…a54ab`), `dev_T6_0002` (service, 2029, 100% reduction): ISS 3981.68, CBS 0.00, IBS 0.00, credit 6760.00, **truth 0.00**. The closed-book model answered 3981.68 and is scored wrong by 3981.68. `dev_T6_0005` (2033): credit 2840.00, truth 0.00, model 2485.00. [V]
- The benchmark prompt defines the target (`ALVO`) and declares the credit rules "hipóteses deste benchmark", so the benchmark is internally consistent. The product does not carry that disclaimer next to "engine truth". [V]
- That ISS has no credit mechanism against which an IBS/CBS credit could be used: [U] here (not in the local corpus), but a tax-literate judge will raise it.
- Receipt `not_covered` lists "credit appropriation (arts. 47, 57)". This part of the truth has no external check. [V]

**Consequence:** on stage, the item where the model is "wrong by R$ 3.981,68" is the item where the engine is hardest to defend. Drop both items or show them with the hypothesis text.

### 2.2 What the Receita receipt covers, and what the labels claim
- Receipt: `contabench/data/manifests/rfb_diff_fuzz_receipt.json`, sha256 `03c97650…b50adc`; 10,000 vectors, 9,897 compared, 0 discrepancies, 103 rejected by RFB input validation (`REG-011`: 69, `REG-013`: 34); seed 11; RFB commit `f1eebd7c…`; DB V0073. [V] (hash recomputed; the live fuzz was **not** re-run here.)
- Every fuzz vector is `operation_kind: goods`, `regime: lucro_real`, `legacy_icms_or_iss_rate: 0.00`, years 2026–2033 (`LIVE_YEARS`), base ≤ R$ 500,000 (`rfb_diff_fuzz.py` L162, L212–220, L288–306). [V]
- For 2027+ the fuzzer **sends our rates to RFB** (`aliquotasNominais`, L328–341). Agreement means "same rounding of base × supplied rate", not "same rate". [V]
- `scripts/export_static_data.py` `coverage_for_year` stamps `cbs_ibs_is_arithmetic: "Conferido com Receita"` on every row. That includes 5 rows for 2025 (outside `LIVE_YEARS`) and 9 export rows (early return; no RFB comparison of exports exists). No preset has an NCM/cClassTrib, so no preset row could have been sent to RFB. [V]
- `evidence.json → rfb_receipt.not_covered` is **hand-typed in the exporter**, not copied from the receipt. It omits the receipt's "art. 348 cash waiver" and adds "post-2026 reference-rate correctness". The 2026 rows' `net_cash_payable_brl` depends on that waiver. [V]
- The receipt's `engine_sha256` (`7ebabc4a…`) covers `schema.py`, `rules/transition.py`, `rules/tables.py`, `validators/rfb_diff_fuzz.py`. I could not recompute it (system Python lacks `pydantic`; did not touch the uv environment). [U]

### 2.3 Duel replay: three ways it can mislead
- **Cut-off shown as failure.** `dev_T6_0008` closed-book: `parsed_ok: false`, `raw_text: ""`. Upstream usage row: `finish_reason: "length"`, 32,000 reasoning tokens (`…arm0_parametric_dev_s0_p0_k10.usage.jsonl`, third record for the task). The replay artifact does not carry `finish_reason`. [V]
- **Null rendered as zero.** `src/lib/data.ts` `brl(null)` returns "R$ 0,00". Four replay items have truth 0.00. Any component that formats a null prediction through `brl` shows a correct-looking answer. [V] for the helper; whether a component does it is [U].
- **Prompt hash not reproducible from the artifact.** `prompt_sha256` = SHA-256 of system prompt + NUL + arm prompt (`harness/api_runner.py` L101–103). SHA-256 of the shipped `prompt_pt` matches neither side (checked on 4 items). The oracle-statute prompt, with its statute block, is not in the artifact. Showing the hash beside `prompt_pt` implies a check the judge cannot do. [V]
- Run files are append-only: 292 lines for 110 tasks in the closed-book dev file, up to 5 records per task in the statute file. The exporter keeps the last record per task without checking the prompt hash against the current prompt. Unparseable counts by last-record match the summaries in all 16 files, so no divergence was observed. [M]
- Selection is the first 10 T6 + first 2 T7 in generation order. Not cherry-picked. The comment "include wrong and right cases" is not enforced by code. [V]
- Tally of the 12 as shipped: closed-book 3 exact, 8 wrong, 1 cut-off; with statute 10 exact, 1 off by R$ 0.01, 1 off by R$ 939.30. The R$ 939.30 miss (`dev_T6_0000`) is a legacy-tax convention (Tema 69 base in the gross-up), i.e. "Modelo próprio", not a Receita-checked quantity. [V]

### 2.4 The scorecard does not support a strong "models cannot do this" claim
From `public/data/eval-scorecard.json` (sha256 `ac719566…54ab`), all rows n = 110, status `pilot_dev_val_only_not_test_frozen`: [V]

| Model | Closed-book, within R$ 0.05 | With statute, within R$ 0.05 | Unparseable (closed / statute) |
|---|---|---|---|
| deepseek-v4.1-flash (6 runs each) | 0.4727–0.5182 | 0.8818–0.9091 | 0–3 / 0 |
| qwen3.8-flash | 0.3455 | 0.7364 | 0 / 0 |
| glm-5.3-flash | 0.2455 | 0.5545 | **51 / 26** (50 / 22 token-budget) |

- The 110 items span every benchmark family (10 per family), not only transition calculations. The summaries carry no per-family split, so "models get the transition wrong N% of the time" cannot be stated from this artifact. [V]
- The glm rows measure the token budget more than the model. [V]
- Honest reading: giving the model the law cuts the miss rate to between about a fifth and three-fifths of the closed-book rate, depending on the model; the best model still misses about one item in ten. In the replay, the two statute-side misses carry stated confidence 0.95 and 0.94. That supports "check the model against a deterministic calculation", not "AI cannot calculate".

### 2.5 Preset table defects a judge can find with a calculator
- **Uncited IPI.** `industria-moveis` 2025: `legacy_tax_brl` 47,483.71; the proof steps output ICMS and PIS/COFINS only. IPI (9.75%, typed in the exporter) has no proof step and no citation, and its disappearance in 2027 has none either. The largest year-over-year move in the lead preset is unexplained by the "per-row proof". [V]
- **One-centavo sum mismatch.** `bebida-acucarada` 2025: net 50,000.00 + highlighted 17,190.76 = 67,190.76; `total_invoice_brl` is 67,190.75. Components are rounded separately. Legacy side, so not a Receita issue, but it is visible in a product that sells centavo exactness. [V]
- **"Cesta/essencial — redução de 60%".** The Cesta Básica Nacional is a zero-rate regime; 60% is a different list. The label fuses two regimes. [U] (from memory of LC 214 arts. 125 and 135; legal lane to confirm.) Rename to "Alimento com redução de 60%".
- **IBS 10/20/30/40% ramp shown as law.** `DECISIONS.md` (D009 text, L62) calls the 2029–2032 factors "a benchmark assumption: the law leaves each year's reference rate to a Senate resolution". In `presets.json` the ramp appears as input `ibs_ramp` under citation "LC 214/2025 art. 12 § 2º" with no hypothesis flag. [V]
- **"Estimativa oficial" has no source file.** `schedule_id: mf_nota_tecnica_est_26_5` occurs only in `schema.py` L124; `DATA_SOURCES.md` has no entry or hash for it. [V] The Ministry's later published estimates were higher than 26.5%. [U] A Senate resolution fixing the 2027 CBS reference rate may already exist at this date; if so the 2027 row is no longer an estimate and may be wrong. [U] — operator must check before any copy says "ainda não fixada".
- **Citations name LC 214/2025 without amendments.** `registry.py` L222 mentions LC 227/2026 and `DECISIONS.md` L65 notes an annex shown as revoked by it. Whether any cited article changed is [U].
- Rule id `LC214_ART47_SPLIT_PAYMENT_CREDIT` (citation "art. 47 & arts. 31–35") appears in duel proof steps. Shown raw, it presents split payment as an operating mechanism in 2027–2033 items. Display the citation, not the id. [V]

### 2.6 Provenance and reproducibility
- `git ls-files` returns only `README.md`. Everything else is untracked. Manifest hashes describe files on disk, not a commit. [V]
- `contracts/release-contract.json` `frozen_at: 2026-11-30T06:55:00-03:00` is 09:55 UTC; the file was written at 06:52 UTC and the clock read 07:03 UTC during this review. The "frozen" timestamp is in the future. [V]
- `PROVENANCE.md`: "contamination-sensitive benchmark development data … remain outside this submission". `duel-replay.json` ships 12 dev-split prompts with ground truth and proofs. `CONTRACTS.md` §5 marks `dev` unrestricted, so this is a wording contradiction, not a leak. [V]
- `contabench` has `license = Apache-2.0` in `pyproject.toml` and no `LICENSE` file; it is private. Vendored files carry no licence header. [V]
- Engine commits are dated 2026-11-27 and earlier; `PROVENANCE.md` calls the submission "post-event-origin". Event rules on pre-existing code are not in the repo. [U]
- The exporter hardcodes `/home/ubuntu/repos/contabench` and needs the private repo. No judge can regenerate `public/data`. Byte-identical regeneration was not tested here (it would overwrite `public/data`). [U]

## 3. Where swarm output can fabricate confidence

1. **One receipt, thirty echoes.** Lanes "verify" 9,897/0 by re-hashing `evidence.json` or the receipt. That confirms the file is the file. No lane is tasked to re-run the live fuzz. Count it as one piece of evidence dated by the receipt, however many reports repeat it.
2. **Self-reported `verified_facts`.** The workflow (`swarm/somi_swarm_workflow.py`) feeds wiki reports to three conferences that read reports, not code. Only `final-verifier` is asked to check outputs. A claim repeated in three reports will look triangulated.
3. **Tests written against a UI that did not exist.** `tests/e2e/chaos.spec.ts` (29,829 bytes) was written when `src/app/page.tsx` was 5 lines. It contains `test.skip` on absent NF-e inputs (L450, L469, L637). A skipped test reads as green. Report executed/skipped counts, never "e2e passing".
4. **Gates that do not gate.** `npm run validate` = typecheck + vitest + build. There is no `vitest.config.*`, so vitest's default glob will also collect `tests/e2e/*.spec.ts` (Playwright files) [U until run]; there is no `playwright.config.*`; `next lint` is not in `validate` and no ESLint is installed; `scripts/compliance/**` is not wired into `validate`. `tsconfig.json` includes `**/*.ts`, so one lane's type error turns the whole gate red — and a red gate invites someone to narrow it.
5. **Layer-0 items with no owner.** `human_signoff_card` and `production_url_zero_login` are required by the contract; no lane's mandate mentions the sign-off card. Contract ownership names paths no lane has (`docs/legal-review.md`, `public/data/proofs.json`, `public/data/arena*`, `api/oracle/**`). `video-script-c` owns `docs/video`, which contains scripts A and B. `performance-static-fallback` may write into `scripts/compliance`, owned by `compliance-gates`.
6. **Fixed defects that validate a premise.** The Scenario Lab float bug is real (below) and was fixed during this review. "Cross-check passes" will now be read as "Scenario Lab is verified". It verifies multiplication.
7. **Inferred structure.** Proof edges inferred by value equality; duel "error" computed in the exporter from `primary_tax_brl` with a silent fallback to `net_cash_payable_brl`.
8. **Speed.** Lanes with a 45-minute budget reported within 3–10 minutes. Treat any lane report that lists no command output as a reading of files, not a test.

## 4. Measurements made in this lane

| What | Result | How |
|---|---|---|
| Artifact hashes vs `artifact-manifest.json` | 5/5 match | `sha256sum public/data/*.json` |
| Vendored files vs upstream at `9a708df…` | 3/3 byte-identical | `sha256sum` both sides |
| Receipt and measurement-card hashes vs `evidence.json` | match | `sha256sum` |
| Original float `scenarioMath.ts` (as inspected at 06:59 UTC, `Math.round((n+EPSILON)*100)/100`) vs half-even exact arithmetic | **533 / 400,000** random inputs differ by one centavo (0.13%); e.g. tax 19703.04, share 0.2492, 55 days → 135.03 vs Python `Decimal` 135.02 | throwaway Node script (seeded LCG); two counterexamples re-checked with Python `Decimal` |
| Current `scenarioMath.ts` (sha256 `bd0c0449…429cce`, BigInt half-even) | not re-measured by me | — |
| JSONL records per task | up to 5; last-record unparseable count = summary count in 16/16 files | Python over `contabench/results/llm_runs/*_k10.jsonl` |
| `prompt_pt` SHA-256 vs recorded `prompt_sha256` | 0/4 match on either side | Python |
| Preset rows labelled "Conferido com Receita" | 45/45, of which 5 are 2025 and 9 are exports (1 overlap; 13 distinct rows) | Python over `presets.json` |

## 5. Not done / dead ends

- Live RFB fuzz not re-run; `engine_sha256` not recomputed (no `pydantic` in system Python).
- `scripts/export_static_data.py` not re-run (would overwrite `public/data`, outside ownership).
- No primary-source legal fetch: arts. 31–35, art. 125/135, LC 227/2026 changes, Senate reference-rate resolution status and the Ministry estimate are all [U] here.
- `npm run validate` not run (shared `node_modules`, other lanes mid-write).

## 6. If only five things get done

1. Remove NF-e upload and keep Scenario Lab hidden.
2. Replace the per-row "Conferido com Receita" badge with one method card that states: what was compared, with whose rates, and the receipt's own `not_covered` list copied verbatim.
3. Drop duel items `dev_T6_0002`, `dev_T6_0005`, `dev_T6_0008` and the two TRAJ items, or annotate each; carry `finish_reason` into the artifact; never format a null prediction as currency.
4. Relabel the cash column as a debit without credits; add the IPI proof step and citation upstream or hide the IPI preset; hide the Imposto Seletivo preset.
5. Operator checks before freeze: Senate reference-rate resolution for 2027; LC 227/2026 amendments to cited articles; event rule on pre-existing code; commit the tree so the hashes mean something.
