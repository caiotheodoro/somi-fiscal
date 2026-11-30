# Claims in the narration and where each one comes from

Every figure spoken or captioned was read from the production artifacts fetched at record time
(hashes in `evidence/record-log.json` → `data_responses`; they match `submission/FREEZE.md`) or from the
production page itself. "Checked" means checked by the video lane on the VM; nothing here is a human legal review.

| Beat | Claim | Source | Status |
|---|---|---|---|
| b01 | Calculation of the same operation changes year by year until 2033 | Production simulator, years 2025–2033; `data/presets.json` | Shown on screen. Post-2026 figures depend on estimated rates (said in b09) |
| b02, b14 | Engine computes; language model is only compared; duel is recorded, not live | Production duel section banner; `data/duel-replay.json` | Checked on screen |
| b03 | Production app, no login | `evidence/record-log.json`: HTTP 200, deployment `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7`, no auth step in the recording | Checked |
| b04 | Synthetic operation, furniture industry, R$ 100.000,00 before taxes | Preset `industria-moveis`, `valor_liquido_brl` 100000,00 in `evidence/exported-from-recording.csv` | Checked |
| b05 | 2025 gross debit without credits R$ 47.483,71 | CSV column `debito_bruto_sem_creditos_brl`, row 2025 | Checked |
| b06 | 2026: CBS and IBS appear on the invoice; gross debit unchanged | CSV row 2026 (CBS 900,00, IBS 100,00, debit 47483,71) | Checked |
| b07 | 2027: PIS/Cofins stop being charged, CBS in effect, R$ 30.751,22 | CSV row 2027; production year note | Checked. Amount uses estimated reference rates |
| b08 | 2033: only CBS and IBS remain, R$ 26.500,00 | CSV row 2033 | Checked. Amount uses estimated reference rates |
| b09 | Rates after 2026 are estimates, not rates fixed in law | Production note "Alíquotas de referência estimadas" | Checked on screen |
| b10 | Table compares nine years and exports CSV | Real click on "Exportar CSV" during recording; file captured, sha256 `55c3c5fd…a9725`, 9 data rows | Checked |
| b11 | Each row carries the engine's proof: rule, citation, formula, inputs, output | Production "Proof-DAG citável" panel | Checked on screen |
| b12 | 2025: part of the legacy total has no step of its own in the proof | Production note "Lacuna de prova legada: R$ 13.102,20 …" | Checked on screen |
| b16 | Example `dev_T6_0006`: without the statute the model is off by R$ 1.968,34; with it, matches the engine | `data/duel-replay.json` (engine 22.004,17; closed-book 23.972,51; statute-text 22.004,17) | Checked |
| b17 | Example `dev_T6_0000`: with the statute text the difference is still R$ 939,30 | `data/duel-replay.json` (engine 23.515,39; statute-text 24.454,69) | Checked |
| b18 | 10.000 vectors, Receita's open calculator accepted 9.897, zero discrepancies in compared fields | `data/evidence.json` (n_vectors 10000, n_compared 9897, rejected 103, fields vBC/vIS/vCBS/vIBS/pRedAliq) | Checked |
| b19 | Negative control with swapped rounding: 11 discrepancies in 986 cases | `data/evidence.json` | Checked |
| b20 | Receipt covers only CBS/IBS/IS arithmetic; not legacy taxes, credits, Simples, future rates | Production "Limite de cobertura" list | Checked on screen |
| b21 | Scores are pilot, not confirmatory; the on-screen accuracy column tolerates R$ 0,05; to the centavo accuracy is lower | `data/eval-scorecard.json`: closed-book `exact_accuracy` 0.5182 vs `centavo_accuracy` 0.4636; statute-text 0.8818 vs 0.7545. Tolerance: `contabench/src/contabench/eval/loss.py:375` `ACCURACY_TOLERANCE_BRL = Decimal("0.05")` | Checked |
| b22 | Some examples depend on a debatable credit hypothesis; runs have no recorded date | `swarm/wiki2/artifact-eval-upgrade.md` (facts 3 and 6) | Another lane's finding; not re-verified by the video lane |
| b23 | Scenario lab is hypothetical and off by default; split payment (arts. 31–35, LC 214/2025) depends on a joint act of the Comitê Gestor do IBS and the Receita | Production lab section; `validation/legal-credit-review.md` | UI checked. Legal reading is a machine review, not a professional sign-off (said in b25) |
| b24 | When on, it computes only cash-timing cost, not tax due | Production lab warning text | Checked on screen |
| b25 | Not fiscal, accounting or legal advice; legal content not reviewed by a tax professional | Production sign-off block; `validation/legal-credit-review.md` | Checked |
| b27 | Narration uses a synthetic voice | Piper `pt_BR-faber-medium` | Checked |

Not said anywhere in the video: that the Receita certified any row, that split payment is in force, that
post-2026 rates are law, that a model runs live, or any deadline or penalty.
