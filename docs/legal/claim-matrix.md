# Claim / evidence matrix — Somi Fiscal

Scope: every legal or numeric claim present or planned in `README.md`, UI copy modules, and the static artifacts that the UI renders verbatim.
Inspected 2026-11-30 (UTC) by static inspection only. Not legal advice; the human operator signs off legal wording.

## How to read this

| Status | Meaning |
|---|---|
| **OK** | Supported as worded by a committed artifact or by statute text in `contabench/data/statutes/corpus.json`. |
| **SCOPE** | True only with the stated qualifier. Without the qualifier it is an overclaim. |
| **UNVERIFIED** | No committed artifact or pinned primary text in either repo supports it. Do not ship as fact. |
| **FORBIDDEN** | Barred by `contracts/release-contract.json` `forbidden_claims` or contradicted by evidence. |

Rule for new copy: a number may appear only if it is read at runtime from `public/data/*.json`, or is a statutory rate/date quoted with its article (`PROVENANCE.md`, "Claim policy").

## Evidence anchors (sha256 recomputed in this pass)

| Artifact | sha256 | Check |
|---|---|---|
| `public/data/presets.json` | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` | matches `artifact-manifest.json` |
| `public/data/evidence.json` | `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64` | matches manifest |
| `public/data/eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` | matches manifest |
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` | matches manifest |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` | matches manifest |
| `public/data/artifact-manifest.json` | `a795efbfe713e55187ddd8cb77b7c549792b02170eb05c89a2b8fe365b5ebcf7` | — |
| `contabench/data/manifests/rfb_diff_fuzz_receipt.json` | `03c97650333e5f53286f9cb25f922376cdd321af258a8bae17ec7aef55b50adc` | matches `evidence.json` |
| `contabench/MEASUREMENT_CARD.json` | `82e719491501d19f531c8a07c5be8e091c36c10cfdcd5bff543cad1b57fba205` | matches `evidence.json` |
| `engine/contabench_vendored/schema.py` | `5ab394d0354a6927c5d3401ebbe6fbf029acb00d9212ccea64c2de4f5af305e7` | byte-identical to upstream |
| `engine/contabench_vendored/rules/registry.py` | `1f5bc00597b33592cdf9444106443474e76d61acd33cb05136cf2d40e247d1ec` | byte-identical to upstream |
| `engine/contabench_vendored/rules/transition.py` | `bd5fdb93aeaa8925d2014884ed7e424ac5eb988ee950a07684b73cfa9579aba0` | byte-identical to upstream |

- `contabench` HEAD is `9a708df74f5916ffdaad70efc75fec8c1f17c503`; only `uv.lock` is untracked.
- The receipt's `engine_sha256` (`7ebabc4a…8993b`) equals the fingerprint recomputed from the current upstream `schema.py`, `rules/transition.py`, `rules/tables.py`, `validators/rfb_diff_fuzz.py`. The receipt is not stale against the engine at `9a708df`.
- All 16 `eval-scorecard.json` rows carry a sha256 that matches the named file under `contabench/results/llm_runs/`.
- Statute text below is quoted from `contabench/data/statutes/corpus.json`. `contabench/DATA_SOURCES.md` rows S1–S6 still say "Pending primary download outside sandbox" for the Planalto sources, and planalto.gov.br was unreachable from this VM, so no statute was re-checked against the live primary source in this pass.

## A. Transition law claims

| # | Claim (where) | Status | Evidence | Required wording / action |
|---|---|---|---|---|
| A1 | "Em 1º de janeiro de 2027, a CBS substitui PIS/Cofins" (`README.md` blockquote) | SCOPE | ADCT art. 126 (EC 132/2023) in corpus: "A partir de 2027: I - serão cobrados: a) a contribuição prevista no art. 195, V … II - serão extintas as contribuições … desde que instituída a contribuição". Rule `LC214_2027_CBS_FULL_PIS_EXTINCT`. | Acceptable. The sentence hides that CBS is already charged at 0,9% in 2026 (A2). Suggested: "A partir de 2027 a CBS é cobrada e PIS/Cofins são extintos (ADCT art. 126)". |
| A2 | 2026: CBS 0,9% + IBS 0,1% | OK | LC 214/2025 arts. 343 and 346, ADCT art. 125, all in corpus. | Quote with article. |
| A3 | 2026: no cash payment if accessory obligations are met | SCOPE | LC 214 art. 348 in corpus; rule `LC214_ART348_2026_TEST_WAIVER`, `accessory_obligations_met: true` in every preset row. | Always state the condition. The art. 348 waiver is **not** covered by the RFB receipt (receipt `not_covered`), see C4. |
| A4 | 2027–2028: IBS 0,05% + 0,05%; CBS reduced by 0,1 p.p. | OK | ADCT art. 127; LC 214 arts. 344 and 347 in corpus. | The 0,1 p.p. cut is statutory. The CBS rate it is cut from is an estimate (B1). |
| A5 | 2029–2032: ICMS/ISS at 9/10, 8/10, 7/10, 6/10 | OK | ADCT art. 128 in corpus; rule `EC132_ADCT128_STEPDOWN_2029_2032`. | — |
| A6 | 2033: ICMS and ISS extinct | OK | ADCT art. 129 in corpus. | Proof citation reads "EC 132/2023 ADCT art. 129; LC 214/2025" with no LC article. Cosmetic; do not expand by hand. |
| A7 | IS charged from 2027 | OK | ADCT art. 126, I, "b"; LC 214 art. 409 in corpus. | See B3 for the rates. |
| A8 | IBS/CBS "por fora"; ICMS/ISS excluded from the base in 2029–2032 | OK | LC 214 art. 12 (caput, §1, §2) in corpus; rule `LC214_ART12_POR_FORA`. | — |
| A9 | "ano a ano até 2033" | OK | `presets.json` `years` = 2025…2033; 5 presets × 9 rows = 45 rows. | — |
| A10 | "a lei citada em cada linha" | OK | All 45 rows have a non-empty `proof_dag`, every step has a non-empty `citation`. 13 distinct rule IDs. | A citation is a locator, not a legal opinion. Do not write "juridicamente validado". |
| A11 | Preset label "Cesta/essencial — redução de 60%" (`presets.json`, `scripts/export_static_data.py`) | **FORBIDDEN as worded** | LC 214 art. 125 in corpus: Cesta Básica Nacional (Anexo I) has rates "reduzidas a zero". The 60% cut is art. 128 (alimentos destinados ao consumo humano, saúde, educação…). The preset uses `lc214_reduction_pct` 0.60. | Rename to e.g. "Alimento com redução de 60% (art. 128)". Owner: engine lane. The row cites "LC 214/2025 arts. 125–148 & Anexos I–XV", which is a range, not the applicable article. |
| A12 | Preset "Operação com redução presumida de alíquota" | SCOPE | The reduction is an **input fact**, not derived from an NCM. | UI must say the reduction is assumed for the preset. |
| A13 | Preset "Indústria de móveis", IPI 9,75% | UNVERIFIED | Rate is a preset input (`legacy_ipi_rate` 0.0975). Not checked against TIPI in this pass. | Keep the existing wording "IPI informado". Do not call it the TIPI rate for furniture. |
| A14 | Export preset shows zero tax in all years | OK | Rule `EXPORT_IMMUNITY_ALL_REGIMES`; all 9 rows are 0.00. | Label as a negative control, as the artifact does. |

## B. Rates

| # | Claim | Status | Evidence | Required wording / action |
|---|---|---|---|---|
| B1 | CBS 8,8% + IBS 17,7% (11,8% UF + 5,9% Mun) = 26,5% from 2027 on | **FORBIDDEN as settled law**; SCOPE as estimate | `presets.json` `rate_schedule`: `label` `official_baseline_est`, `schedule_id` `mf_nota_tecnica_est_26_5`. `contabench/src/contabench/schema.py` lines 96–128: "Provisional post-2026 rates are never hardcoded as law". Coverage label for years ≥ 2027 is "Alíquota estimada". | Every 2027+ figure must show "alíquota estimada". Never "a alíquota será 26,5%". |
| B2 | The 26,5% estimate comes from a Ministry of Finance technical note | UNVERIFIED | Only the schedule ID string says so. `contabench/DATA_SOURCES.md` has no row for the note, no URL, no hash. The 8,8 / 11,8 / 5,9 split has no cited source either. | Say "estimativa de referência usada pelo motor". Do not write "estimativa oficial do Ministério da Fazenda" until a source is pinned. The artifact label `official_baseline_est` should not be rendered as "oficial". |
| B3 | Imposto Seletivo rates: sugary beverage 5%, alcohol 15%, tobacco 35%, vehicle 8%, mineral 0,25% | **FORBIDDEN as law**; UNVERIFIED as estimate | Defaults in `RateSchedule.selective_tax_rates` (`schema.py` lines 105–114). No statute or source cited anywhere. The "bebida-acucarada" preset shows IS 2.500,00 on 50.000,00 from 2027. | Label as "alíquota de IS hipotética". The preset text "IS estimado" overstates it: no estimate source exists. Only the sugary-beverage rate is used by a preset; do not surface the other four. |
| B4 | Counterfactual schedules 24,5% and 28,0% | SCOPE | `schema.py` `COUNTERFACTUAL_SENATE_LOW/HIGH`, label `counterfactual_senate`. Not in `public/data`. | If ever shown, label "contrafactual sintético". |
| B5 | Coverage label "Alíquota estatutária" on 2025 and 2026 rows | SCOPE | 2026 rates are statutory (A2). In 2025 there is no CBS/IBS. Legacy ICMS/ISS/IPI rates in every row are preset inputs. | Fine for 2026. For 2025 prefer "não se aplica". |

## C. Receita Federal verification

Source for every number: `evidence.json` → `rfb_receipt`, copied from the receipt at the hash above.

| # | Claim | Status | Evidence | Required wording / action |
|---|---|---|---|---|
| C1 | "cálculo determinístico conferido contra a calculadora da Receita" (`README.md`) | SCOPE | Receipt compares `vBC`, `vIS`, `vCBS`, `vIBS`, `pRedAliq` only. | Must read "a aritmética de CBS/IBS/IS". The README sentence as written covers the whole "quanto imposto incide", which includes legacy taxes that were not compared. |
| C2 | 10.000 vectors, 9.897 compared, 0 discrepancies, tolerance R$ 0,00 | OK | `n_vectors` 10000, `n_compared` 9897, `n_discrepancies` 0, `tolerance_brl` "0.00", `mode` `live_rfb`, seed 11. | Always give both 10.000 and 9.897. 103 vectors were rejected by the RFB calculator as inconsistent input (REG-011: 69, REG-013: 34; receipt only, not in `evidence.json`). |
| C3 | Pinned calculator version | OK | `ReceitaFederal/calculadora-rtc-regime-regular` @ `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4`, DB `V0073` dated 2026-11-09. | Say "versão fixada". Not "a calculadora oficial em produção". |
| C4 | Not covered by the receipt | SCOPE | Receipt `not_covered`: legacy ICMS/ISS/PIS/COFINS/IPI; Simples DAS; credit appropriation (arts. 47, 57); **art. 348 cash waiver**; ISS situs and withholding. Also `excluded_not_implemented_by_rfb`: cClassTrib `620001`. | **Defect:** `evidence.json` `not_covered` is a hand-written list in `scripts/export_static_data.py`; it drops "art. 348 cash waiver" and the `620001` exclusion and adds "post-2026 reference-rate correctness". The 2026 `net_cash_payable_brl` of every preset depends on the art. 348 waiver. Engine lane should copy the receipt list verbatim and append its own item. |
| C5 | Receita confirms the 2027–2033 rates | **FORBIDDEN** | `rfb_diff_fuzz.py` lines 328–341: "Reference rates exist in RFB data only for 2026; later years take explicit rates". The fuzzer injects contabench's schedule into the RFB calculator as `aliquotasNominais`. | For 2027+ the receipt shows agreement on arithmetic given the same input rates. It says nothing about the rates. |
| C6 | Preset rows are "Conferido com Receita" (`coverage.cbs_ibs_is_arithmetic` on all 45 rows) | SCOPE | The 45 preset rows were not themselves submitted to the RFB calculator. The receipt covers random vectors through the same `evaluate_transition` for years 2026–2033 (`LIVE_YEARS`). 2025 is outside the fuzz. | Tooltip: "mesmo motor conferido por fuzz diferencial; esta linha não foi enviada individualmente". For 2025 rows the badge should not appear (no CBS/IBS/IS exists). |
| C7 | "every centavo verified" / "cada centavo conferido" | **FORBIDDEN** | `forbidden_claims`: `every_centavo_verified_outside_actual_rfb_receipt`. Legacy arithmetic is labelled "Modelo próprio". | Never apply to totals, `legacy_tax_brl`, `net_cash_payable_brl` or `total_invoice_brl`. |
| C8 | Negative control proves the fuzz is sensitive | SCOPE | `negative_control`: half-up instead of half-even rounding gave 11 discrepancies in 986 compared (1.000 vectors). | State the numbers. It shows the comparison can fail; 11/986 is a small detection rate, so do not call it "proof of sensitivity". |
| C9 | "Receita-approved", "homologado", "certificado" | **FORBIDDEN** | No such artifact. The RFB repo is MIT open source; nothing was endorsed by RFB. | Use "conferido contra". |

## D. Split payment and scenario lab

| # | Claim | Status | Evidence | Required wording / action |
|---|---|---|---|---|
| D1 | "split payment está previsto nos arts. 31–35 da LC 214/2025" (`README.md`) | OK | LC 214 art. 27, III in corpus: "recolhimento na liquidação financeira da operação (split payment), nos termos dos arts. 31 a 35". | — |
| D2 | "implementação é gradual e depende de ato conjunto do CGIBS e da Receita" (`README.md`) | UNVERIFIED | Arts. 31–35 are not in `corpus.json`; Planalto unreachable. Consistent with this reviewer's recollection of the statute, which is not evidence. | Operator must check arts. 31–35 text before freeze, or soften to "depende de regulamentação". |
| D3 | Any date on which split payment becomes mandatory; countdown to 1 January | **FORBIDDEN** | `forbidden_claims`: `universal_jan_1_split_payment_countdown`. No artifact carries a date. | None found in `src/` at inspection. |
| D4 | Tax is withheld automatically from Pix, card or boleto | **FORBIDDEN** | `forbidden_claims`: `automatic_pix_card_boleto_interception_as_fact`. | `src/modules/scenario-lab/copy.ts` complies: "não afirma que o split payment esteja em vigor para qualquer operação, data ou meio de pagamento". |
| D5 | Scenario Lab outputs (withheld amount, timing cost) | SCOPE | `scenario-vectors.json` `warning`: "Hypothetical cash-timing arithmetic only". Daily rate 0.0005 is a default assumption, not a legal or market rate. 5 vectors. | Keep disclaimers verbatim. Never label the output "imposto", "multa" or "juros". `scenarioMath.ts` uses binary floats; acceptable only because it is not tax arithmetic. |
| D6 | "Scenario arithmetic independently verified" | UNVERIFIED | `validation/` is empty. `tests/unit/scenarioMath.test.ts` exists; not run in this pass. | Do not claim until a result file is committed. |

## E. Penalties

| # | Claim | Status | Evidence | Required wording / action |
|---|---|---|---|---|
| E1 | "75% penalty per invoice" / "cada nota errada custa 75%" | **FORBIDDEN** | `forbidden_claims`: `75_percent_penalty_exposure_per_invoice`. | — |
| E2 | Lei 9.430/1996 art. 44, I sets a 75% multa de ofício | SCOPE | Encoded in `contabench/src/contabench/eval/loss.py` (`audit_strict`, "p_audit=1.0"). The article text is not in `corpus.json`. | Only as the scoring profile of the benchmark: 75% of the tax difference in an ex-officio assessment, assuming audit probability 1. Not a forecast of a user's exposure. Whether this penalty applies to IBS/CBS as amended by LC 227/2026 was not checked. |
| E3 | EFL in bps (`efl_bps_*`) is a fine the user will pay | **FORBIDDEN** | It is a benchmark loss metric under `audit_strict`. | Call it "perda fiscal esperada do benchmark (bps)". |

## F. Model evaluation

Source: `eval-scorecard.json` (16 rows, `status` `pilot_dev_val_only_not_test_frozen`) and `duel-replay.json` (`status` `real_recorded_replay_runs_not_live`).

| # | Claim | Status | Evidence | Required wording / action |
|---|---|---|---|---|
| F1 | Closed-book exact accuracy, deepseek-v4.1-flash: 0.4727–0.5182 | SCOPE | 6 rows `arm0_parametric`, n = 110 each, dev and val_cal. | Give n = 110, split and the range. Label "piloto". |
| F2 | With statute text, same model: 0.8818–0.9091 | SCOPE | 6 rows `arm1b_oracle_statute`, n = 110. | Same. Centavo accuracy is lower (0.7545–0.8364); do not swap the two metrics. |
| F3 | qwen3.8-flash 0.3455 → 0.7364; glm-5.3-flash 0.2455 → 0.5545 | SCOPE | One row each per arm, val_cal, seed 0. | GLM rows have 51 and 26 unparseable outputs of 110. Showing GLM accuracy without that is misleading. |
| F4 | "LLMs get Brazilian tax wrong X% of the time" (general) | **FORBIDDEN** | Artifact `warning`: "Pilot pipeline shakedown rows; not confirmatory benchmark results". 3 models, dev/val only. | Speak only about these recorded runs. |
| F5 | "The engine is 100% accurate" | **FORBIDDEN as a result** | `oracle_engine` exact_accuracy 1.0 in `MEASUREMENT_CARD.json` is true by construction: the engine generates the ground truth. | Say "o motor é a referência", not a measured accuracy. |
| F6 | Duel tallies | SCOPE | 12 examples (10 T6, 2 T7), one model. `error_brl` = "0.00" in 3 closed-book and 10 oracle-statute examples; 1 closed-book output unparseable. | `src/modules/duel/copy.ts` complies ("a handful of replayed examples is not a benchmark score"). Compute tallies from the artifact at runtime. |
| F7 | Live inference; latency numbers | **FORBIDDEN** unless measured | `forbidden_claims`: `fabricated_llm_errors_or_latency_numbers`. No latency artifact exists. | — |
| F8 | "A IA explica; quem calcula é o motor" (`README.md`) | SCOPE | Second half supported: `export_static_data.py` calls `evaluate_transition`. First half: no AI-explanation feature found in `src/` at inspection. | Drop "A IA explica" unless such a feature ships. |
| F9 | Floor baselines (`stale_law` 0.5282 etc.) next to model rows | SCOPE | Floors: n_items 850, dev, seed 42. Model rows: n = 110. | Different item sets. Do not present as a head-to-head. |
| F10 | `list_cost_usd` per run | SCOPE | Present per row (0.751–2.5604). | List-price estimate, not billed cost. |

## G. Product and provenance

| # | Claim | Status | Evidence | Required wording / action |
|---|---|---|---|---|
| G1 | "contabench is the only tax engine" | OK | `presets.json` `generated_by` `scripts/export_static_data.py`; vendored files byte-identical to `9a708df`. | Note: the vendored `transition.py` imports `contabench.rules.registry` and `contabench.schema`, and `rules/tables.py` is not vendored. The vendored copy is an audit copy; whether it runs standalone was not tested. |
| G2 | "quanto imposto incide **na sua operação**" (`README.md`) | SCOPE | Only 5 synthetic presets exist. `src/modules/nfe/` was absent at inspection. | "em operações de exemplo" unless NF-e upload ships. |
| G3 | "Deterministic" | SCOPE | Supported upstream by design (`contabench/tests/test_determinism.py`); not re-run here. `artifact-manifest.json` has a `generated_at_utc` timestamp, so the manifest itself is not byte-reproducible. | — |
| G4 | "Synthetic data only" | OK | Duel example CNPJ `99.064.200/0001-75` is in the reserved `99.xxx.xxx` block. | — |
| G5 | Tax, accounting or legal advice | **FORBIDDEN** | — | Keep "não é orientação fiscal, contábil ou jurídica" and the human sign-off card. |
| G6 | Simples Nacional, credits, ISS situs supported | **FORBIDDEN in product copy** | All presets are `lucro_real` or `lucro_presumido`; `recoverable_credit_brl` is 0.00 in all sampled rows; these areas are outside the receipt. | Do not list as features. |

## Open items for the operator

1. Fix or relabel A11 (cesta 60%), B3 (IS rates), C4 (`not_covered` list). All three are in the engine lane's files.
2. Pin a source for the 26,5% schedule (B2) or stop calling it official.
3. Read LC 214 arts. 31–35 against the README sentence (D2).
4. README blockquote needs three edits: scope the Receita claim to CBS/IBS/IS (C1), "na sua operação" (G2), "A IA explica" (F8).
5. `contracts/release-contract.json` assigns the legal lane `docs/legal-review.md`; this file is `docs/legal/claim-matrix.md`. `scenario-lab/copy.ts` points reviewers at the former, which does not exist.
