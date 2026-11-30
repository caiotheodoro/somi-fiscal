# conf-legal-evidence — conference result

Conference lane, 2026-11-30 ~07:22–07:30 UTC. Read all 30 wiki reports (legal, RFB, evidence and eval ones in full; UI, test and infra ones for their claim-relevant lines). This file is the only file written. No commits, installs, test runs or artifact regeneration.

**Outcome:** the lanes agree on the substance. Five items in the tree today break the rules below, and three artifact defects feed them. The fixes are in files this lane does not own (section 5).

## 1. What this conference re-checked itself

Everything else in this file is taken from lane reports and is attributed.

- `sha256sum public/data/*.json` matches `artifact-manifest.json` for all five artifacts (presets `3fafe4eb…756a`, evidence `87087283…0c64`, scorecard `ac719566…54ab`, duel `ac18257d…6e3e`, scenario vectors `b6c820e9…1e97`).
- `presets.json`: 45 rows; `cbs_ibs_is_arithmetic = "Conferido com Receita"` on 45 of 45; "Alíquota estimada" on 35, "Alíquota estatutária" on 10; `rate_schedule.label = official_baseline_est`, `schedule_id = mf_nota_tecnica_est_26_5`; fourth preset label is "Cesta/essencial — redução de 60%".
- `evidence.json → rfb_receipt.not_covered` has 5 items and differs from the upstream receipt (`contabench/data/manifests/rfb_diff_fuzz_receipt.json`): it drops "art. 348 cash waiver" and adds "post-2026 reference-rate correctness". It also omits `rfb_rejected` (REG-011: 69, REG-013: 34) and `excluded_not_implemented_by_rfb` (`620001`).
- `contracts/release-contract.json → forbidden_claims` has six entries: universal Jan 1 split-payment countdown; Pix/card/boleto interception as fact; 75% penalty exposure per invoice; exact future rates as settled law; every centavo verified outside the actual RFB receipt; fabricated LLM errors or latency numbers.
- Current copy lines listed in section 5 (grep of `src/` and `README.md`).
- `git ls-files | wc -l` = 187 at HEAD `09378c7`. Reports saying "only `README.md` is tracked" are out of date.

## 2. Reconciliation of conflicting or overlapping lane statements

| Topic | Lanes | Conflict | Resolution |
|---|---|---|---|
| Statute checked against primary text? | `legal-copy-matrix` (Planalto unreachable) vs `legal-lc214-primary`, `legal-split-payment` (fetched with a browser user agent) | One says unverified, two say verified | Verified. The two primary lanes read the compiled Planalto text on 2026-11-30; 30 of 30 corpus excerpts found. Limit: compiled text, not the DOU; LC 227/2026 read only through annotations. |
| Split payment "depends on joint act" | `legal-copy-matrix` (conjecture) vs `legal-split-payment` (art. 31 § 2º, art. 35 § 2º) | Conjecture vs verified | Verified. README line 7 framing stands. |
| Is split payment operating today? | all legal lanes | None found a joint act; none ruled one out | Unknown. Copy says "previsto em lei", never "em vigor" or "ainda não em vigor". |
| 75% | Contract and `legal-split-payment` (no 75% in arts. 31–35 or 471-D) vs `legal-lc214-primary` (LC 214 art. 341-F, added by LC 227/2026, 75% in ex officio assessment) vs contabench (Lei 9.430 art. 44 as loss profile) | Looks like three different sources | Not a conflict. 75% is an assessment penalty on unpaid tax or misused credit, with reductions (art. 341-H). It is unrelated to split payment and is not per invoice. No lane read Lei 9.430 art. 44; it is only encoded in `eval/loss.py`. |
| Cesta preset | `legal-copy-matrix` (art. 125 zero rate, art. 128 60%; from corpus) vs `adversarial-deletion` (arts. 125/135 from memory) | Article number for 60% | Use arts. 125 and 128 (corpus-backed). The label is wrong under either reading. |
| Was the RFB fuzz re-run? | `contabench-evidence-auditor`, `adversarial-deletion` (not re-run) vs `rfb-receipt-verifier` (re-run from a fresh build) | — | Re-run by one lane: every receipt field reproduced except `regular_url`. This is one lane's evidence; the other lanes that quote the receipt only re-hashed or read it. |
| Do the presets agree with RFB? | `legal-copy-matrix`, `evidence-auditor` ("no preset row was sent to RFB") vs `rfb-receipt-verifier` (32 of 32 rows match via goods-NCM proxy items, four presets, 2026–2033) | — | Both true. The committed receipt covers no preset row. The 32-row match is an exploratory, uncommitted measurement through proxy items; it cannot back a row badge. Export rows (9) and 2025 rows (5) are uncovered either way; `servico-tecnologia` is arithmetic-only (fuzz vectors are all goods). |
| Scenario rounding | `scenario-independent-check` (production fails 3 tests) vs `adversarial-deletion` (file replaced with BigInt half-even, "now passes") | Stale vs later | Not re-run here. Treat as unresolved until the owner runs `tests/unit/scenarioMath.test.ts`. No copy depends on it while Scenario Lab stays gated. |
| LC 214 page hash | `legal-split-payment` (differs from corpus pin, cause unknown) vs `legal-lc214-primary` (per-request script block; body hash stable) | — | Explained. Do not publish the `51e3e224…` pin as a hash of the law. Use excerpt hashes or the body hash. |
| Meaning of "engine truth" in the duel | `duel-ui`, video scripts vs `adversarial-deletion`, `legal-split-payment` | UI calls the engine value "Verdade do motor" | Engine output is the reference answer, not legal truth, where credits are involved: no art. 48 branch; one pooled credit netted against legacy + CBS + IBS + IS while art. 47 § 1º segregates IBS and CBS credits. Affects duel items `dev_T6_0002`, `dev_T6_0005` and the one `prior_stage_extinguished: false` example. Presets are unaffected (credit is 0.00 in 45 of 45 rows). |
| "A IA explica" | README, `ProductApp.tsx:126` vs `legal-copy-matrix`, `video-script-b`, `adversarial-deletion` | Tagline vs no such feature | No explanation feature exists in `src/`. Forbidden as a feature claim. |

## 3. Agreed evidence base (what copy may rest on)

**Statutory (verified against compiled text by `legal-lc214-primary` / `legal-split-payment`):**
- 2026: CBS 0.9%, IBS 0.1%; offset against PIS/Cofins; payment waived if accessory obligations are met; PIS/Cofins, ICMS, ISS, IPI unchanged. Not for Simples Nacional. ADCT art. 125; LC 214 arts. 343, 346, 348.
- 2027: CBS and Imposto Seletivo charged; PIS/Cofins extinguished; IPI zeroed except ZFM. ADCT art. 126; LC 214 arts. 542, 544 III.
- 2027–2028: IBS 0.05% + 0.05%; CBS reduced by 0.1 pp. ADCT art. 127; LC 214 arts. 344, 347.
- 2029–2032: ICMS/ISS at 9/10, 8/10, 7/10, 6/10. 2033: extinguished. ADCT arts. 128, 129.
- Reference rates from 2027 are set by Senate resolution; no percentage is in EC 132 or LC 214. 26.5% is a review trigger (art. 475 §§ 9–11), not a rate or cap.
- Split payment: arts. 31–35; no start date, no named instrument; gradual, by CGIBS/RFB joint act, may be optional. Art. 48 waives the art. 47 extinguishment condition until the collection modes are implemented. Art. 471-D penalties fall on payment providers.

**Not statutory (engine inputs or models):** 8.8% / 11.8% / 5.9% reference rates; the 10/20/30/40% IBS ramp for 2029–2032 (DECISIONS D009 calls it a benchmark assumption; arts. 361–364 have the Senate fix a rate each year); Imposto Seletivo percentages (schema defaults; only the 0.25% mineral maximum is in LC 214); the source of `mf_nota_tecnica_est_26_5` (no URL or hash anywhere).

**RFB receipt:** pinned calculator `f1eebd7c…` DB V0073; 10,000 vectors, 9,897 compared, 103 rejected by RFB input rules, 0 discrepancies at tolerance 0.00 on vBC, vIS, vCBS, vIBS, pRedAliq; negative control 11 of 986. Vectors are goods, `lucro_real`, 2026–2033. For 2027+ the fuzzer supplies our rates to the calculator (8,672 of 9,897 compared are `CALCULO_SIMULADO`), so the receipt confirms arithmetic given rates, not the rates. Not covered: legacy taxes, Simples, credits, art. 348 cash waiver, ISS situs/withholding, exports, cClassTrib `620001`. Upstream RFB has since moved to 1.7.3.

**Eval:** 16 pilot runs, n = 110 each, splits `dev` and `val_cal` only; prompts were revised after reading answers; not `test_frozen`. "Exact" means within R$ 0.05. deepseek exact 0.4727–0.5182 closed-book, 0.8818–0.9091 with statute; the six val_cal runs reuse the same items. glm: 51 and 26 unparseable (50 and 22 token-budget cut-offs). qwen: 31 and 11 answers exceeded the nominal 32,000-token cap. SLP count 0 in all runs. `list_cost_usd` includes superseded calls (up to 2.7× the scored cost). `oracle_engine` accuracy 1.0 is definitional. Duel: 12 recorded examples chosen by position, one model; closed-book 3 exact / 8 wrong / 1 cut-off; with statute 10 exact / 1 off by 0.01 / 1 off by 939.30.

## 4. Final copy rules

### 4.1 Forbidden (any surface: UI, README, video, submission, alt text, CSV headers)

| # | Forbidden | Why |
|---|---|---|
| F1 | Any date, countdown, timer or "a partir de" for split payment; "obrigatório em 2027"; "para todos" | No statutory start date (art. 35 § 2º). |
| F2 | "Em vigor" or "ainda não em vigor" for split payment | Operation status unverified. |
| F3 | Pix, cartão or boleto named as intercepted; "vai reter", "reterá", "o banco retém" as fact | Arts. 31–35 name no instrument. |
| F4 | Any taxpayer fine tied to split payment; "75% por nota / sobre cada nota / per invoice" | Art. 471-D targets providers; 75% is an assessment penalty with reductions. |
| F5 | 75% anywhere in product UI | Only allowed in eval method text as a scoring profile (A9). |
| F6 | "Sem split payment você perde o crédito"; a zero credit shown as the legal result | Art. 48 waiver is not in the engine. |
| F7 | Reference rates 8.8 / 17.7 / 26.5% as law, "alíquota oficial", "estimativa oficial", "do Ministério da Fazenda" | No pinned source; the Senate fixes the rates. |
| F8 | IBS 2029–2032 ramp or Imposto Seletivo percentages shown under an LC 214 citation without "premissa do modelo" / "estimada" | Not in the statute. |
| F9 | "Validado / homologado / aprovado / certificado pela Receita"; "calculadora oficial em produção" | Receipt is our comparison against a pinned open-source release. |
| F10 | "Conferido com Receita" on a row, a preset, a total, a 2025 value, an export value, a legacy tax, a credit or the 2026 cash waiver | Receipt covers fuzz vectors, not rows; these branches are outside it. |
| F11 | "Cada centavo conferido", "100% conferido", "10.000 vetores conferidos" | 9,897 compared, 103 rejected. |
| F12 | "Receita confirma as alíquotas" or anything implying rate confirmation for 2027+ | Rates were supplied by us. |
| F13 | "Sem imposto em 2026", "2026 é isento" | Legacy taxes are due in full; waiver is conditional. |
| F14 | "Cesta básica — redução de 60%" | Cesta Básica Nacional is zero rate (art. 125); 60% is art. 128. |
| F15 | "A IA explica", "a IA do Somi", "ao vivo", "live duel" | No such feature; runs are recorded. |
| F16 | Model ranking, "melhor modelo", "X é mais preciso que Y", "benchmark result", "accuracy" without n, split and pilot label | Pilot, n = 110, unequal truncation. |
| F17 | glm or qwen accuracy without the unparseable / over-budget counts beside it | Budget-limited runs. |
| F18 | "Modelos aplicam a lei de 2025 a anos futuros" | SLP count is 0. |
| F19 | "Custo por 110 itens" for `list_cost_usd`; latency figures of any kind | Cost includes superseded calls; no latency artifact exists. |
| F20 | "Verdade", "ground truth", "resposta correta segundo a lei" for the engine value on duel items with credits | Engine credit model departs from arts. 47–48. |
| F21 | "Na sua operação", "sua nota", "seu imposto" for preset output | Five synthetic presets. |
| F22 | "Lei citada em cada linha" if IPI rows stay without a proof step | `industria-moveis` 2025/2026 IPI has no citation. |
| F23 | "Valor a recolher", "caixa líquido" for `net_cash_payable_brl` without "sem créditos" | Credit is 0.00 in all 45 rows. |
| F24 | Raw rule id `LC214_ART47_SPLIT_PAYMENT_CREDIT` on screen | Reads as split payment applied. |
| F25 | "Nunca enviado", "processado só no seu navegador" for NF-e | Unproven until the network test passes on the production build. |
| F26 | "Orientação fiscal", "pronto para apuração", "substitui seu contador" | Simulator with estimated inputs. |

### 4.2 Allowed (with the stated condition)

| # | Allowed wording | Condition |
|---|---|---|
| A1 | "Em 1º de janeiro de 2027, a CBS passa a ser cobrada e PIS/Cofins são extintos (ADCT art. 126)." | Keep the citation. |
| A2 | "Em 2026, CBS de 0,9% e IBS de 0,1% são destacados; o recolhimento é dispensado para quem cumpre as obrigações acessórias. PIS/Cofins, ICMS, ISS e IPI continuam devidos." | Both sentences together. |
| A3 | "ICMS e ISS caem para 9/10, 8/10, 7/10 e 6/10 entre 2029 e 2032 e são extintos em 2033." | — |
| A4 | "Alíquotas de referência estimadas, usadas pelo motor. As definitivas serão fixadas por resolução do Senado; os valores mudam se forem outras." | On every 2027–2033 figure or its row. Render `official_baseline_est` as "Estimativa de referência do motor". |
| A5 | "Rampa do IBS 2029–2032: premissa do modelo." / "Imposto Seletivo: alíquota ilustrativa, ainda sem lei que a fixe." | Next to the affected figure. |
| A6 | "A aritmética de CBS, IBS e Imposto Seletivo do motor foi comparada com uma versão fixada da calculadora de código aberto da Receita Federal: 9.897 vetores comparados, 0 divergências; 103 vetores recusados pela calculadora por regra de entrada." | One method card, with commit `f1eebd7c…`, DB V0073 and the receipt's own `not_covered` list including the art. 348 waiver. |
| A7 | "De 2027 em diante a comparação usa as alíquotas que nós informamos; ela confere a conta, não a alíquota." | Same card as A6. |
| A8 | "Tributos atuais (ICMS, ISS, PIS/Cofins, IPI): modelo próprio, não comparado com a Receita." | On legacy figures. |
| A9 | "O benchmark pontua erros com o perfil de multa de ofício de 75% sobre a diferença de imposto, supondo fiscalização certa. É uma regra de pontuação, não uma previsão de multa." | Eval method text only. |
| A10 | "O split payment está previsto nos arts. 31 a 35 da LC 214/2025. A implementação é gradual e depende de ato conjunto do CGIBS e da Receita Federal." | — |
| A11 | Scenario Lab disclaimer as in `src/modules/scenario-lab/copy.ts:10-22`; "Cenário hipotético" on every result. | Lab stays gated until its cross-check is green. |
| A12 | "O art. 47 condiciona o crédito à extinção do débito anterior; o art. 48 dispensa essa condição enquanto o split payment e o recolhimento pelo adquirente não estiverem implementados. Aqui, 'débito anterior extinto' é uma premissa do cenário." | Beside any duel row with a credit step. |
| A13 | "Execuções gravadas de um piloto de desenvolvimento (n = 110 por execução, splits dev e val_cal). Não é resultado confirmatório." | On scorecard and duel. |
| A14 | "Neste piloto, o deepseek acertou 0,47–0,52 sem a lei e 0,88–0,91 com o texto da lei (tolerância de R$ 0,05)." | Numbers read from `eval-scorecard.json` at build time; single model; no cross-model comparison. |
| A15 | "Resultado do motor" / "Referência do motor"; "Igual ao motor neste exemplo". | Replaces "Verdade do motor". |
| A16 | "Resposta cortada pelo limite de tokens" for `dev_T6_0008` closed-book; null shown as "sem resposta", never "R$ 0,00". | — |
| A17 | "Cinco operações de exemplo, sintéticas." "Débito sem créditos." | For presets and the cash column. |
| A18 | "Alimentos com redução de 60% (LC 214 art. 128)". | Replaces the Cesta label. |
| A19 | "Quem calcula é o motor; o modelo é só comparado com ele." | Replaces "A IA explica". |
| A20 | "Simulação. Não é orientação fiscal, contábil ou jurídica." | Footer on every page and export. |

### 4.3 Number rule

Every figure on screen or in a script is read from `public/data/*.json` or a committed upstream receipt. Derived sums (for example 34.381,51 or 13.102,20 in `docs/video/script-b.md` and `script-c.md`) are not in any artifact and need either removal or a stated derivation. The lexical gate in `scripts/compliance` does not catch paraphrases and traces numbers by value only (`compliance-gates` limits), so it does not replace a read-through.

## 5. Violations in the tree now

| Where | Text | Rule | Owner |
|---|---|---|---|
| `README.md:5` | "quanto imposto incide na sua operação … conferido contra a calculadora da Receita … lei citada em cada linha. A IA explica" | F21, F10, F22, F15 | README owner |
| `src/components/core/ProductApp.tsx:126` | "A IA explica. Quem calcula é o motor." | F15 → A19 | app lane |
| `src/components/core/ProductApp.tsx:253` | "a lei citada em cada linha" | F22 | app lane |
| `src/modules/time-machine/TimeMachine.tsx:199` | "usa uma estimativa oficial" | F7 → A4 | time-machine |
| `src/modules/design/status.ts:50` | "Estimativa oficial de referência" | F7 → A4 | design-system |
| `src/modules/duel/copy.ts:21,52` | "Verdade do motor" | F20 → A15 | duel |
| `scripts/export_static_data.py` → `presets.json` | "Conferido com Receita" on 45 of 45 rows | F10 | exporter |
| same | "Cesta/essencial — redução de 60%" | F14 → A18 | exporter |
| same → `evidence.json` | `not_covered` hand-written; no rejected count, no `620001` | A6 condition | exporter |

`ProductApp.tsx:263` ("Conferido com Receita no escopo CBS/IBS/IS") and `:253` ("no escopo medido") are scoped and acceptable once the badge is a method badge and not repeated per row.

If the exporter cannot be changed before freeze, the UI fallback is: suppress the row badge when `as_of` year is 2025, when the preset is `exportacao`, and on any non-CBS/IBS/IS figure; render the remaining badge as "Aritmética CBS/IBS/IS: método comparado com a Receita" linking to the method card; build the `not_covered` list in the card from the upstream receipt values hard-listed in A6.

## 6. Conjectures (unverified, do not use in copy)

- A Senate resolution for the 2027 CBS reference rate may exist or be imminent (statutory deadlines fall near 15 December 2026). If one is published, every "estimada" label for CBS 2027 is out of date and the schedule needs a new `RateSchedule` block upstream.
- Art. 471-D's "24 months from 1 January 2027" suggests split payment is expected around 2027. It is a penalty tolerance ceiling, not a start date.
- The Ministry of Finance note behind the 26.5% schedule exists. Only the schedule id says so.
- Whether IBS/CBS enter the ICMS/ISS base in 2029–2032 (arts. 501, 508 not read).

## 7. Dead ends

- No lane found or ruled out a CGIBS/RFB joint act on split payment, a Senate rate resolution, or an Imposto Seletivo rates law. Searches returned nothing usable.
- Lei 9.430/1996 art. 44 text was read by no lane.
- IBS/CBS/IS element names in the NF-e parser were written from memory, not from the XSD.
- This conference did not re-run the RFB fuzz, the exporter, or any test suite.

## 8. Integration risks

1. The three exporter defects (row badge, Cesta label, `not_covered`) reach the UI verbatim through `proof-dag/model.ts`, `CoverageBadge.tsx` and `design/status.ts`, which map "Conferido com Receita" to the green tone. Regenerating artifacts changes all hashes quoted in `docs/legal/claim-matrix.md`, `submission/submission-draft.md` and the video scripts.
2. Many lanes restate the receipt. Only `rfb-receipt-verifier` reproduced it. It is one piece of evidence.
3. The receipt has no timestamp, jar hash or DB hash, and its fingerprint omits `rules/registry.py`. Say "versão fixada", not "atual".
4. `PROVENANCE.md` is incomplete (13 release-mode gate errors) and `contabench@9a708df` has no LICENSE file for the vendored engine files.
5. Legal content sits in `docs/legal/{claim-matrix,lc214-primary,split-payment}.md`, while the contract and `scenario-lab/copy.ts` point to `docs/legal-review.md`, which does not exist. `evals/README.md` does not exist either.
6. All statute reading was done by agents on a compiled web text. No human legal review has happened; the contract's `human_signoff_card` has no lane.
