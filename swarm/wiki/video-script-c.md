# video-script-c — lane report

Lane: implementation, writable `docs/video/**` + this file. Angle: deterministic oracle / proof / RFB evidence / replay.

## Files written

| Path | What |
|---|---|
| `docs/video/script-c.md` | 8-beat script (2:50, 428 narration words), optional 12 s Scenario Lab insert, 90 s and 60 s cut-downs, rejected-lines table, claim ledger with paths, fields and hashes |
| `docs/video/storyboard.md` | 17-shot list, a terminal fallback per UI shot (`jq`, read-only), the replay-check command, framing rules, pre-record checklist |
| `docs/video/check_script_c_claims.py` | stdlib, read-only checker: 52 assertions tying every number in the script to `public/data/*.json` and the manifest. Exit 1 on drift |
| `swarm/wiki/video-script-c.md` | this report |

No other file in the repo was touched. Scratch files only in `/tmp` (`vsc_replay.py`, `vsc_block.sh`). No commits, no installs.

## Verified facts (each one checked by a command in this lane)

1. `sha256sum public/data/*.json` equals the five entries in `public/data/artifact-manifest.json` (manifest sha256 `a795efbfe713e55187ddd8cb77b7c549792b02170eb05c89a2b8fe365b5ebcf7`).
   - `presets.json` `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a`
   - `evidence.json` `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64`
   - `duel-replay.json` `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e`
   - `eval-scorecard.json` `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab`
   - `scenario-vectors.json` `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97`
2. `contabench` HEAD is `9a708df74f5916ffdaad70efc75fec8c1f17c503`, the commit recorded in `presets.json` and `evidence.json`. Working tree clean apart from untracked `uv.lock`.
3. `evidence.json` → `rfb_receipt.sha256` `03c97650333e5f53286f9cb25f922376cdd321af258a8bae17ec7aef55b50adc` equals sha256 of `contabench/data/manifests/rfb_diff_fuzz_receipt.json`, both on disk and at `git show 9a708df:`. Same for `baseline_measurement_card.sha256` `82e719491501d19f531c8a07c5be8e091c36c10cfdcd5bff543cad1b57fba205` vs `contabench/MEASUREMENT_CARD.json`.
4. The receipt's `engine_sha256` `7ebabc4aef2cb7823206efe7bbe5a9826036347ceeec841884290008bcc8993b` equals `contabench.validators.rfb_diff_fuzz.engine_fingerprint()` recomputed now. The receipt belongs to the engine at HEAD.
5. The three vendored files under `engine/contabench_vendored/` are byte-identical to their `contabench/src/contabench/` sources (hashes in `engine/VENDORED_PROVENANCE.json` match both sides).
6. Deterministic replay: `evaluate_transition(facts, date(year,6,15), OFFICIAL_BASELINE_SCHEDULE)` re-run for all 5 presets × 9 years reproduces `answer` and `proof_dag` in `presets.json` exactly: 45 rows, 0 mismatches, three process runs, same digest `8662277b918b7dce4d00fe2c476ebc402aa465cb9706fadfd9f8c21ed2a3bbf0`. Command is in `docs/video/storyboard.md` ("Replay check").
7. All 16 `eval-scorecard.json` rows carry a `sha256` equal to the hash of their `contabench/results/llm_runs/*_summary.json`.
8. Replay source JSONL: `…arm0_parametric_dev_s0_p0_k10.jsonl` `6b9e080c305d687ef3e6a865d0e98054ef14aa75130aa2afdac0e69e1ed2c4b9`; `…arm1b_oracle_statute_dev_s0_p0_k10.jsonl` `4b33c5d7640f8d946c9e07bce38a8b3ce5363a5412e78eb6560bbca665956f4c`. These hashes are not in `duel-replay.json`.
9. `scenario-vectors.json`: all 5 vectors reproduce under `withheld = q(tax × pct)`, `cost = q(withheld × rate × days)` with half-even rounding; half-up reproduces only 4 of 5. Formula inferred from the vectors, not read from the generator.
10. `python3 docs/video/check_script_c_claims.py` → `52 passed, 0 failed`. Every `jq` fallback sampled in the storyboard returns the values the script quotes.

## Measurements

| Quantity | Value | Source |
|---|---|---|
| RFB differential: vectors / compared / discrepancies | 10,000 / 9,897 / 0 at tolerance 0.00, seed 11 | `evidence.json` `rfb_receipt` |
| RFB rejected inputs | 103 (69 REG-011, 34 REG-013) | upstream receipt `rfb_rejected` only |
| Negative control (half-up mutation) | 1,000 / 986 / 11 | `evidence.json` `rfb_receipt.negative_control` |
| Replay cards exact to the centavo | closed book 3 of 12; with statute 10 of 12; 1 closed-book answer unparseable | `duel-replay.json` |
| Preset rows reproduced | 45 of 45 | this lane |
| Narration | 428 words over 170 s | `script-c.md` |

## Integration risks found (none fixed; all outside this lane's ownership)

1. **IPI has no proof node.** `industria-moveis` 2025 and 2026: proof nodes give 24,188.67 + 10,192.84 = 34,381.51, `legacy_tax_brl` is 47,483.71. The 13,102.20 difference is IPI (`engine/contabench_vendored/rules/transition.py` lines 200–203), which emits no node. A "per-row proof" panel on those rows does not add up to the total. The script avoids those rows; the product does not. Owner: engine / time-machine.
2. **`not_covered` in `evidence.json` is rewritten, not copied.** `scripts/export_static_data.py` lines 211–217 hardcode five items. The upstream receipt lists "art. 348 cash waiver" as not covered; the product list drops it and adds "post-2026 reference-rate correctness". Every 2026 preset row depends on the art. 348 waiver node (`LC214_ART348_2026_TEST_WAIVER`). Owner: engine.
3. **`Conferido com Receita` is stamped on every row**, including 2025 rows and export rows where CBS/IBS/IS are all 0.00 (`coverage_for_year`, same script lines 59–70). The receipt covers engine arithmetic on fuzz vectors; it does not cover these 45 rows individually. Copy should say the method was checked, not the row. Owner: legal / time-machine.
4. **Rule id `LC214_ART47_SPLIT_PAYMENT_CREDIT`** appears in the proof graphs of 6 of 12 replay cards (`dev_T6_0001/0002/0003/0005/0008/0009`). Displayed raw, it puts "split payment" on screen as an applied rule. Suggest a display label keyed on the citation rather than the id. Owner: duel.
5. **Vendored engine is not standalone.** `engine/contabench_vendored/rules/transition.py` lines 19–20 import `contabench.rules.registry` and `contabench.schema`, not the vendored siblings. It runs only where the `contabench` package is importable. Relevant to any serverless oracle and to the "run it yourself" claim. Owner: engine.
6. **Replay cards use a different rate table from the presets.** Card prompts carry `tabela: cf_senate_28_0` (e.g. CBS reference 0.093); presets use `mf_nota_tecnica_est_26_5` (0.088). Correct by design (rates are inputs), but a viewer comparing a card to a preset will see different rates with no explanation unless the duel UI shows the table id.
7. **The 12 replay cards are the first 12 T6/T7 items in generation order** (`export_replay`, lines 269–290), not a sample. 3/12 and 10/12 must not be presented as rates; the script calls them "twelve recorded cards".
8. **`oracle_engine` exact accuracy 1.0** in `evidence.json` is definitional. Do not surface it as an accuracy result.
9. `artifact-manifest.json` `generated_at_utc` makes the manifest non-reproducible byte-for-byte across regenerations; the five data files are unaffected.

## Conjectures (not verified)

- The eventual UI will expose coverage chips, a proof panel and a three-column replay card as `src/lib/types.ts` implies. No UI existed (`src/app/` empty), so no label, route or selector in the storyboard is confirmed. Hence the terminal fallbacks.
- C1's opening sentence ("five consumption taxes with two … 2026 to 2033") is general background, not backed by an artifact. Flagged in the ledger for the operator to confirm or swap for the safer wording given there.
- The README's "arts. 31–35 … ato conjunto" wording used in the optional insert was not checked against the statute text here.
- Legal correctness of the citations in the proof nodes was not reviewed; the script only asserts that the citation is attached to the node.

## Dead ends

- First replay comparison reported 45 of 45 mismatches. Cause: my serializer differed from `dec()` in `export_static_data.py` (nested output types), not the engine. Reusing the exporter's `dec()` gave 0 mismatches.
- "Vendored" replay mode was meant to prove the vendored copy runs on its own. It cannot: it resolves imports to the installed upstream package (risk 5), so that run is not independent evidence.
- Looked for a hero replay card with the largest gap (`dev_T6_0002`: engine 0.00 vs closed book 3,981.68). Rejected because of risk 4. `dev_T6_0006` chosen instead: clean proof graph, R$ 1,968.34 closed-book error, exact with statute.
- Considered opening the proof walk-through on 2026 (statutory rates, strongest legal footing). Rejected because of risk 1.

## For the parent / integrator

- If any `public/data/*.json` is regenerated, `check_script_c_claims.py` will fail on the hash first; update `EXPECTED_SHA` and re-verify the numbers before re-recording.
- Risks 1–3 affect on-screen truthfulness of the product itself, not only the video. Risk 1 is the one most likely to be noticed by a judge who adds the column.
- S04 (terminal replay) needs the `contabench` checkout; the storyboard gives a lower-third substitute.
