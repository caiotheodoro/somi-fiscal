# video-script-b — lane report

Lane: implementation · Output: `docs/video/script-b.md` · Date (UTC): 2026-11-30

## What was delivered

A 2:59, nine-beat Portuguese video script for variant B ("A IA explica; quem calcula é o motor"), with exact timestamps, screen directions, on-screen captions, a 2:21 cut, a forbidden-phrase table, a line-to-artifact trace table, and a pre-recording checklist. Nothing else in the repository was touched.

| Beat | Time | Content | Artifact |
|---|---|---|---|
| B1 | 0:00–0:13 | Thesis | — |
| B2 | 0:13–0:28 | Law vs estimate vs hypothetical; coverage labels | `presets.json` |
| B3 | 0:28–1:04 | Time machine, `industria-moveis`, 2025/2026/2027/2033 | `presets.json` |
| B4 | 1:04–1:16 | Contrast with `servico-tecnologia` (tax rises) | `presets.json` |
| B5 | 1:16–1:36 | Proof panel on the 2027 row | `presets.json` |
| B6 | 1:36–1:55 | RFB differential receipt and its exclusions | `evidence.json` |
| B7 | 1:55–2:27 | Recorded duel, `dev_T6_0007` | `duel-replay.json` |
| B8 | 2:27–2:44 | Pilot scorecard, weak rows left visible | `eval-scorecard.json` |
| B9 | 2:44–2:59 | CSV export, human sign-off, tagline | contract layer 0 |

## Verified facts

Artifact hashes (`sha256sum`, all five equal to `public/data/artifact-manifest.json`):

- `presets.json` `3fafe4eb…756a`, `evidence.json` `87087283…0c64`, `eval-scorecard.json` `ac719566…a54ab`, `duel-replay.json` `ac18257d…6e3e`, `scenario-vectors.json` `b6c820e9…e97`, manifest `a795efbf…ebf7`.
- Upstream `contabench` HEAD is `9a708df74f5916ffdaad70efc75fec8c1f17c503`, as the manifest says. `MEASUREMENT_CARD.json` (`82e71949…a205`) and `data/manifests/rfb_diff_fuzz_receipt.json` (`03c97650…0adc`) hash to the values in `evidence.json`.
- `engine/contabench_vendored/rules/transition.py` is byte-identical to upstream (`bd5fdb93…aba0`).
- The two dev summary files behind the B8 figures hash to the values in `eval-scorecard.json` (`dda12edf…f00b`, `96168cea…9c9c`).

Numbers used in the script, read from the artifacts:

- `industria-moveis`, net price 100000.00: `net_cash_payable_brl` 47483.71 (2025), 47483.71 (2026, CBS 900.00 + IBS 100.00 highlighted, `cash_waived: true`), 30751.22 (2027), 26500.00 (2033).
- `servico-tecnologia`: 13294.46 (2025), 21200.00 (2033).
- 2027 proof steps for `industria-moveis`: 21951.22 + 8700.00 + 100.00 = 30751.22, so the proof closes the total on that row.
- RFB receipt: 10000 vectors, 9897 compared, 0 discrepancies, tolerance 0.00, fields vBC/vIS/vCBS/vIBS/pRedAliq, mode `live_rfb`; negative control 11 discrepancies in 986 compared.
- Duel `dev_T6_0007`: engine 107303.47; closed-book 120630.08 (error 13326.61, confidence 0.92); with statute 107303.48 (error 0.01, confidence 0.94). `status = real_recorded_replay_runs_not_live`.
- Scorecard, `deepseek-v4.1-flash`, `dev`, n=110: `exact_accuracy` 0.5182 closed-book, 0.8818 with statute (`centavo_accuracy` 0.4636 and 0.7545). `status = pilot_dev_val_only_not_test_frozen`.
- The one-centavo gap in the duel is a rounding-order difference: upstream `transition.py:260` rounds IBS state and municipal parts separately half-even (135.625 → 135.62 each, 271.24); the model reported 271.25. Recomputed with `Decimal`.
- "Correct" in `exact_accuracy` means within R$ 0.05 (`contabench/src/contabench/eval/loss.py:372-375`, `DECISIONS.md` D010).

Mechanical checks on the script:

- All 31 money values in it were searched in the four artifacts. 29 appear verbatim; the other 2 (34.381,51 and 13.102,20) are a sum and a subtraction made for a risk note, labelled as such, and never shown on screen.
- Beat timestamps are contiguous, 0:00 to 2:59.
- Narration density is 2.16–2.53 words/s per beat, counting each number as four words. This is an estimate, not a read-through with a voice.

## Measurements

| Beat | Seconds | Estimated spoken words | Words/s |
|---|---|---|---|
| B1 | 13 | 32 | 2.46 |
| B2 | 15 | 35 | 2.33 |
| B3 | 36 | 90 | 2.50 |
| B4 | 12 | 28 | 2.33 |
| B5 | 20 | 46 | 2.30 |
| B6 | 19 | 41 | 2.16 |
| B7 | 32 | 81 | 2.53 |
| B8 | 17 | 42 | 2.47 |
| B9 | 15 | 37 | 2.47 |

## Conjectures (not verified)

- Every screen direction. `src/` held only `src/lib/types.ts`, `src/lib/data.ts` and `src/modules/scenario-lab/scenarioMath.ts` when the script was written; the directions follow `layer0_required` in `contracts/release-contract.json`, not a running UI.
- That CSV export and the human sign-off card will ship (B9), and that the duel UI will expose `dev_T6_0007` with a "recorded" badge (B7).
- That the 13102.20 not explained by the 2025/2026 proof steps of `industria-moveis` is IPI. It is inferred from `legacy_ipi_rate = 0.0975`; no proof step says so.
- Why 103 of the 10000 RFB vectors were not compared. The artifact gives no reason.
- Legal citations are repeated from the artifacts' `citation` fields. I did not check them against Planalto text.

## Dead ends

- Opening the proof panel on 2025 for `industria-moveis`: its steps sum to 34381.51 against a 47483.71 total, so the script would have shown a proof that does not close. Moved to 2027.
- Using `bebida-acucarada` for the Imposto Seletivo beat: its 2025 and 2026 rows have `total_invoice_brl` one centavo below net price plus tax. Dropped.
- Calling the with-statute duel answer an "error": it is inside the benchmark's R$ 0.05 tolerance and D005 notes half-up is legally acceptable. The script says "diferença".
- A product feature where an AI explains the calculation: no such module exists. The script only shows the recorded model's own text in the duel replay and bans "a IA do Somi explica" as a feature claim.
- Re-running `scripts/export_static_data.py` to test byte reproducibility: it writes to `public/data/`, outside this lane. Not run.

## Integration risks

1. **Proof DAG gap (engine/exporter lane).** `presets.json` → `industria-moveis` rows 2025 and 2026 have no proof step for 13102.20 of `legacy_tax_brl`. A "per-row proof" claim is false on those rows until a step is added.
2. **One-centavo inconsistency (engine/exporter lane).** `bebida-acucarada` 2025: `total_invoice_brl` 67190.75 vs 50000.00 + 17190.76; 2026: 67690.75 vs 50000.00 + 17690.76.
3. **"Conferido com Receita" label.** It sits on every preset row, including 2025 rows with no CBS/IBS, while the receipt covers fuzz vectors of CBS/IBS/IS arithmetic. UI copy should scope it; the script does.
4. **Two rate tables.** Presets use `mf_nota_tecnica_est_26_5`; `dev_T6_0007` uses the counterfactual `cf_senate_24_5`. Values from the time machine and the duel must not be compared on screen.
5. **No professional review.** Upstream `DECISIONS.md` D009 states no tax professional has reviewed the engine beyond CBS/IBS arithmetic. The B9 caption is mandatory.
6. **Three scripts.** Variants A and C are written by other lanes; I did not read them. Someone has to pick one and check that the shared numbers agree.
7. **Hash drift.** If any `public/data` file is regenerated, section 4 of the script and every quoted value must be rechecked.

## Commands run

Read-only: `git status`, `ls`, `find`, `cat`, `sed -n`, `grep`, `sha256sum`, and inline `python3` to read JSON, recompute the duel arithmetic with `Decimal`, count narration words and check money values against artifacts. Writes: `docs/video/script-b.md` and this file only.
