# contabench-evidence-auditor

Lane: research. Output: `validation/evidence-audit.md` (full detail, tables, reproduce steps). Audit time 2026-11-30 ~07:00–07:05 UTC. No production file other than that report was touched; scratch scripts live in `/tmp/evaudit`.

## Verified facts

- contabench `HEAD` = `9a708df74f5916ffdaad70efc75fec8c1f17c503`, clean except untracked `uv.lock`; matches every commit reference in `engine/VENDORED_PROVENANCE.json`, `public/data/*.json`, `contracts/release-contract.json`.
- Vendored files are byte-identical to upstream at that commit:
  - `engine/contabench_vendored/schema.py` `5ab394d0354a6927c5d3401ebbe6fbf029acb00d9212ccea64c2de4f5af305e7`
  - `engine/contabench_vendored/rules/registry.py` `1f5bc00597b33592cdf9444106443474e76d61acd33cb05136cf2d40e247d1ec`
  - `engine/contabench_vendored/rules/transition.py` `bd5fdb93aeaa8925d2014884ed7e424ac5eb988ee950a07684b73cfa9579aba0`
- All 5 artifacts match `public/data/artifact-manifest.json` and regenerate byte-identically from `scripts/export_static_data.py`:
  - `presets.json` `3fafe4eb…521756a`, `evidence.json` `87087283…1b0c64`, `eval-scorecard.json` `ac719566…a54ab`, `duel-replay.json` `ac18257d…2a6e3e`, `scenario-vectors.json` `b6c820e9…cf71e97` (full hashes in the audit file).
- Upstream evidence hashes match what the artifacts quote: RFB receipt `03c97650…b50adc`, measurement card `82e71949…fba205`, 16/16 LLM run summaries.
- RFB receipt is current for the engine: `engine_sha256` `7ebabc4a…c8993b` equals the recomputed fingerprint.
- The 3 vendored files alone (with an import alias) reproduce all 45 preset rows and proof DAGs.
- All 13 proof-DAG rule ids exist in the registry with identical citations and are active at each row's `as_of`.
- Duel replay: recorded answers belong to the items shown (prompt hashes rebuild 110/110 per arm); the 12 examples are chosen by position, not by outcome.

## Measurements

| Check | Result |
|---|---|
| Vendored files vs `git show 9a708df:` | 3/3 identical |
| Artifact hash vs manifest | 5/5 |
| Artifact regenerated vs on disk | 5/5 byte-identical |
| Scorecard row hash vs upstream summary | 16/16 |
| Preset rows reproduced from vendored code | 45/45 |
| Proof citations vs registry / active at `as_of` | 0 mismatches / 0 inactive |
| CBS/IBS/IS of non-export rows equal the fuzz input shape | 36/36 |
| `total_invoice_brl` = net + highlighted | 43/45 (2 rows off by R$ 0.01) |
| Duel 12 examples, closed book | 3 exact, 8 wrong, 1 unparseable |
| Duel 12 examples, with statute | 10 exact, 1 off by 0.01, 1 off by 939.30 |
| Duel examples on counterfactual rate tables | 10/12 |
| `scenarioMath.ts` formula vs 5 Python vectors | 4 agree; vector-4 `withheld_brl` 38.89 vs 38.88 |

## Integration risks (details G1–G7 in the audit file)

1. `evidence.json.rfb_receipt.not_covered` is hardcoded in the exporter and drops the receipt's "art. 348 cash waiver" item, which drives every 2026 `net_cash_payable_brl`. It also omits the 103 RFB-rejected vectors and the excluded cClassTrib `620001`.
2. The row label "Conferido com Receita" is stamped on all 45 rows, including 2025 rows (outside fuzz years 2026–2033) and the 9 export rows (branch never exercised by the fuzz). No preset row was itself sent to RFB.
3. Summing columns in UI/CSV disagrees with `total_invoice_brl` by one centavo on `bebida-acucarada` 2025 and 2026.
4. Duel: `seed: 0` is the sampling seed (data seed is 42); rate tables differ per example and from the Time Machine; `dev_T6_0008` closed-book has no parseable answer.
5. Scorecard: glm rows have 51 and 26 unparseable of 110, mostly token-budget truncation; all rows are 110-item pilot runs on dev/val_cal.
6. Vendored engine cannot be imported without the `contabench` package (imports `contabench.*`); exporter reads the absolute upstream path. Three of five artifacts need upstream files that are not vendored.
7. Nothing in somi-fiscal is committed (`git ls-files` = `README.md`); `PROVENANCE.md` still lacks final hashes.

## Conjectures

- The scenario lane already knows about the vector-4 rounding mismatch (its test file documents half-even as the reference). Not confirmed with that lane.
- The stray `__pycache__` under `engine/contabench_vendored/` came from other lanes' Python 3.10/3.12 runs; this lane ran Python 3.15 with bytecode writing disabled.

## Dead ends

- `pytest` is not installed in the contabench venv, so `tests/test_rfb_receipt.py` could not be run; the fingerprint assertion was reproduced by calling `engine_fingerprint()` directly.
- Live RFB fuzz not re-run (needs the RFB calculator service on port 18080).
- First prompt-hash comparison failed because the hash covers system prompt + arm prompt, not `prompt_pt`; resolved by rebuilding prompts with `build_arm_prompt`.
- Upstream `.jsonl` caches hold 292 and 332 lines for 110 ids (superseded entries); only the last entry per id is current.

## Not verified

Live agreement with RFB beyond receipt integrity; contabench `make validate`; remote existence of `9a708df`; identity and cost of the recorded models; legal correctness of rules and rates; final `src/app/**` pages and deployment.
