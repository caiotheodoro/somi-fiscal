# submission-narrative

Lane: implementation. Output: `submission/submission-draft.md`. No other production file touched. Static inspection only; no npm, no git writes.

## Verified facts (recomputed 2026-11-30)

- sha256 of all five `public/data` artifacts match `public/data/artifact-manifest.json` (manifest itself: `a795efbf…ebcf7`).
- The three files in `engine/contabench_vendored/` match the manifest hashes and are byte-identical to `contabench/src/contabench/{schema.py,rules/registry.py,rules/transition.py}`. `contabench` HEAD = `9a708df74f5916ffdaad70efc75fec8c1f17c503` (only `uv.lock` untracked).
- `evidence.json` hashes match upstream: `contabench/MEASUREMENT_CARD.json` = `82e71949…ba205`; `contabench/data/manifests/rfb_diff_fuzz_receipt.json` = `03c97650…b50adc`.
- All 16 `eval-scorecard.json` rows: upstream summary file exists under `contabench/results/llm_runs/` and its sha256 matches the row.
- RFB receipt (from `evidence.json`): 10,000 vectors, 9,897 compared, 0 discrepancies, tolerance 0.00, fields vBC/vIS/vCBS/vIBS/pRedAliq, RFB commit `f1eebd7c…`, DB V0073; negative control 11 discrepancies / 986.
- Scorecard status `pilot_dev_val_only_not_test_frozen`; 3 models; n=110 per row. Exact-match ranges: deepseek arm0 0.4727–0.5182, arm1b 0.8818–0.9091; qwen 0.3455 / 0.7364; glm 0.2455 / 0.5545 (51 and 26 unparseable).
- `presets.json`: 5 presets × 9 years (2025–2033); schedule `mf_nota_tecnica_est_26_5` / `official_baseline_est`; each row has `answer`, `coverage`, `proof_dag`. 13 distinct rule IDs across presets.
- `duel-replay.json`: 12 examples (10 T6, 2 T7), one model (deepseek), status `real_recorded_replay_runs_not_live`.
- `LICENSE` is Apache-2.0. Remote is `caiotheodoro/somi-fiscal`.

## Measurements

None made by this lane. Every number in the draft is copied from the artifacts above.

## Conjectures (flagged in the draft as UNVERIFIED)

- That the Layer-0 features in `contracts/release-contract.json` will ship. At inspection time `src/app/`, `src/components/`, `src/modules/{duel,nfe,proof-dag,time-machine,design}`, `tests/`, `validation/`, `docs/video/` were empty.
- That the GitHub repository is public (PROVENANCE.md says so; not checked).
- The `stale_law` 0.5282 vs closed-book comparison is across different item sets (850 vs 110); the draft labels it illustrative.

## Dead ends

- Hackathon name, tracks, judging criteria: not present anywhere in the repo. Track fit is written as three generic angles under a placeholder.
- Production URL, deployment SHA, video link: none exist yet.
- `docs/legal-review.md` does not exist yet, so legal wording was checked only against `forbidden_claims` in the release contract.

## Integration risks

- The hash table in the draft goes stale if any lane regenerates `public/data/*`. Re-hash at freeze.
- README line "Em 1º de janeiro de 2027, a CBS substitui PIS/Cofins" and "A IA explica" imply an AI explanation feature; the draft does not claim one beyond the recorded duel. Align at freeze.
- Model IDs (`opencode-go/deepseek-v4.1-flash` etc.) are quoted verbatim from the artifact; the operator should confirm they are the names to show judges.
- The GLM rows are dominated by parse failures; presenting them without that note would misstate what was measured.
- `PROVENANCE.md` is still marked as needing final hashes and copied-file inventory.
- Engine predates the repository; check event rules on pre-existing code.
