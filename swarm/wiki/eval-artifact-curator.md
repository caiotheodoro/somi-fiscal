# eval-artifact-curator — wiki report

Lane: research. Date: 2026-11-30 (UTC). Engine repo `contabench` at commit `9a708df74f5916ffdaad70efc75fec8c1f17c503`.

## Output

- `evals/curation-notes.md` (written; judge-facing interpretation, row table, token-budget caveats, safe/unsafe wording).
- `swarm/wiki/eval-artifact-curator.md` (this file).
- **`evals/README.md` was NOT written.** The mandate names it, but the lane's writable ownership lists only `evals/curation-notes.md`, and the completion rule says to stay strictly inside ownership. `evals/` contained no other file when this lane finished. Whoever owns `evals/README.md` can link to or lift from `curation-notes.md`; its first two sections are written to stand alone.
- Scratch (outside both repos, not deliverables): `/tmp/eval_curator/rescore.py`, `rescore.json`, `qwen_over.py`, `jsonl_sha.txt`.

No repo file other than the two above was created or modified. Nothing was committed. contabench was read only; scoring used its existing `.venv/bin/python` directly with `PYTHONDONTWRITEBYTECODE=1` (no `uv` call). `contabench/uv.lock` shows as untracked there with mtime 06:49:33 UTC, before this lane's first command; not created by this lane.

## Verified facts

Inputs: 16 runs in `contabench/results/llm_runs/`, each a triple `<stem>.jsonl` (answers), `<stem>.usage.jsonl` (per-call tokens/cost/finish reason), `<stem>_summary.json`. All are git-tracked and clean.

1. **Scorecard fidelity.** `public/data/eval-scorecard.json` (sha256 `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` per `public/data/artifact-manifest.json`) has 16 rows; for every row the `sha256` equals the sha256 of the cited `*_summary.json`, and 12 fields (exact/centavo/fields accuracy, EFL mean and CI bounds, unparseable, truncated, cost, citation F1, ECE, abstain rate) equal the summary's `audit_strict` values. 0 mismatches. Top-level keys: `rows`, `schema_version`, `status` (`pilot_dev_val_only_not_test_frozen`), `warning`.
2. **Independent re-score.** Regenerating items with `generate_full_split(split, n_per_family=100)` + the k=10 subset (`src/contabench/cli.py` l.226–240) and scoring the last JSONL row per `task_id` with `contabench.eval.loss.fiscal_loss_brl` reproduces `exact_accuracy` and `efl_bps.mean` of all 16 summaries to 4 decimals. All 1,760 scored answers carry the `prompt_sha256` of the currently built prompt (0 stale).
3. **JSONL is an append-only cache, not one row per item.** Row counts are 110–332 for 110 unique `task_id`s (e.g. deepseek dev closed-book 292, dev statute 332). Earlier rows are answers to superseded prompts. Anything that counts lines in these files over-counts. Selection logic: `src/contabench/harness/api_runner.py` l.325–347.
4. **Summary counters cover different populations** (`cli.py` l.262–271): `n_unparseable` and `n_truncated_by_token_budget` cover the 110 scored answers; `n_usage_rows` and `list_cost_usd` cover every logged call. Example: deepseek dev closed-book has 6 `length` rows in the raw usage log but 3 among scored answers; glm statute-text has 24 raw / 22 scored.
5. **Token budget.** `max_tokens` is 32000 in all 16 summaries. Reasoning tokens are 97.0–98.7% of completion tokens per run.
   - glm-5.3-flash: 50/110 (closed-book) and 22/110 (statute) scored answers have `finish_reason = "length"`; scored median completion length 30,409 and 11,787 tokens.
   - qwen3.8-flash: 31/110 (closed-book) and 11/110 (statute) scored answers report `completion_tokens > 32000` with `finish_reason = "stop"`, max 67,872 (`val_cal_T4_0004`). 3 of the 31 and 3 of the 11 are correct. No deepseek or glm row exceeds 32,000.
   - deepseek-v4.1-flash: 0–3 truncations per closed-book run, 0 with statute text; scored medians 10.6k–14.0k closed-book, 7.2k–9.2k statute.
6. **Non-truncation parse failures (glm only):** 1 closed-book (`val_cal_T5_0000`) and 4 statute-text (`val_cal_T3_0002`, `T3_0005`, `T5_0004`, `T5_0005`) answers are a fenced JSON object followed by prose; they fail `json.loads` with "Extra data" even after the fence is stripped. Fenced JSON alone is accepted (40 and 78 fenced answers parsed in those two runs).
7. **Abstention:** `abstain_rate` 0.0 and 0 `abstained` rows in all 16 runs.
8. **Temporal decomposition:** `slp_count` and `rfl_count` are 0 in all 16 runs. `ffo_count` is 3 (glm closed-book) and 1 (qwen closed-book), 0 elsewhere. `sef_count` 20–25 of 50 closed-book, 1–2 for deepseek statute, 13 glm statute, 9 qwen statute.
9. **Cost:** usage sidecars total 2,810 rows and US$ 20.8507; the three `results/t1_real/*_summary.json` add 0.6609 + 0.9263 + 0.5612.
10. Upstream caveats confirmed in text: `contabench/README.md` l.36 (pilot before freeze; prompts revised after reading answers; neither split untouched), l.57–69 (seed/paraphrase ranges, per-run truncation statements), l.72–80 (wrong gold found repeatedly, EFL unstable ×1.69, SLP 0, no cross-model claim); `DECISIONS.md` D022/D023/D025; `ISSUES.md` l.55.

## Measurements (re-derived by this lane, not committed upstream)

Correct / 10 per family, T7 / 50. Order: T1 NCM, T2 coding, T3 Simples, T4 ISS, T5 NFS-e audit, T6 transition, T7.

| Run | T1 | T2 | T3 | T4 | T5 | T6 | T7 | top-5 share of EFL |
|---|---|---|---|---|---|---|---|---|
| deepseek arm0 dev s0p0 | 6 | 10 | 2 | 8 | 4 | 1 | 26 | 0.334 |
| deepseek arm0 val_cal s0p0 | 6 | 7 | 3 | 7 | 2 | 3 | 24 | 0.329 |
| deepseek arm0 val_cal s1p0 | 6 | 7 | 4 | 8 | 2 | 3 | 23 | 0.347 |
| deepseek arm0 val_cal s2p0 | 7 | 7 | 2 | 7 | 2 | 1 | 26 | 0.311 |
| deepseek arm0 val_cal s0p1 | 6 | 8 | 3 | 8 | 3 | 4 | 23 | 0.438 |
| deepseek arm0 val_cal s0p2 | 6 | 7 | 3 | 9 | 3 | 4 | 21 | 0.486 |
| deepseek arm1b dev s0p0 | 5 | 8 | 9 | 10 | 9 | 9 | 47 | 0.806 |
| deepseek arm1b val_cal s0p0 | 7 | 7 | 10 | 10 | 7 | 8 | 48 | 0.652 |
| deepseek arm1b val_cal s1p0 | 7 | 9 | 10 | 10 | 6 | 9 | 46 | 0.769 |
| deepseek arm1b val_cal s2p0 | 6 | 9 | 10 | 10 | 9 | 8 | 48 | 0.808 |
| deepseek arm1b val_cal s0p1 | 7 | 9 | 9 | 10 | 7 | 9 | 48 | 0.853 |
| deepseek arm1b val_cal s0p2 | 7 | 7 | 10 | 10 | 8 | 8 | 47 | 0.644 |
| glm arm0 val_cal | 2 | 4 | 0 | 3 | 1 | 1 | 16 | 0.277 |
| glm arm1b val_cal | 5 | 3 | 6 | 10 | 2 | 5 | 30 | 0.433 |
| qwen arm0 val_cal | 7 | 4 | 0 | 6 | 4 | 0 | 17 | 0.218 |
| qwen arm1b val_cal | 7 | 7 | 8 | 10 | 8 | 6 | 35 | 0.452 |

glm unparseable per family: closed-book 5/5/8/5/4/5/19; statute 2/7/3/0/8/1/5. glm correct among parsed: 27/59 closed-book, 61/84 statute (conditional, biased; not an accuracy).

Scored-only cost (110 answers) vs logged cost, deepseek dev closed-book: US$ 0.9579 vs 2.5604.

Summary sha256 (full) — `contabench/results/llm_runs/opencode-go_<stem>_summary.json`:

```
dda12edf8c94efa6869e7d1f5feec38c5dfd2c0962eaaf568697070b0b61f00b  deepseek-v4.1-flash_arm0_parametric_dev_s0_p0_k10
2f6482de37af982eb642b786bb621db6b961bb550416c0a65d99b6e71c79821b  deepseek-v4.1-flash_arm0_parametric_val_cal_s0_p0_k10
5aaf2f9c21a97f4db2fb123432f8da0591c5cf7c3f60311fe5726dcaa0b9e425  deepseek-v4.1-flash_arm0_parametric_val_cal_s0_p1_k10
5ddfe6b00f37738dc10950ec56415d377425b5efb767d3e3ef528cbd67a298cb  deepseek-v4.1-flash_arm0_parametric_val_cal_s0_p2_k10
c8eedf7e642a9f65c5fe2931deb1e2e0168adef40d116459db1cb1689ddeb77a  deepseek-v4.1-flash_arm0_parametric_val_cal_s1_p0_k10
11e1c8e1b79f79b726b2767edc920b3ff6310967806090ce042b37728ffe2627  deepseek-v4.1-flash_arm0_parametric_val_cal_s2_p0_k10
96168ceabcaa8afabc6a36ff10eb380a857efdd3e21a26afa499ed92c3c09c9c  deepseek-v4.1-flash_arm1b_oracle_statute_dev_s0_p0_k10
361a56358a484ac7c68b73f763c6091f4d41b556d12364b5c4d89c98434d6102  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s0_p0_k10
8d2b80bfdcef856ce11fc6a7c4190d9fb797748e3eca39eb25a6b7de484ef77e  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s0_p1_k10
5fa20ec5a7f180db65b0977141442f0485b6c6322da26a69f9039544efea3e38  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s0_p2_k10
985ec467afcf8a8a11732965ccf496da394ae45dfe016b695e40812e342c2ee1  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s1_p0_k10
a5ce9b14ec8a8335728e0de7186a368137383fad80875f72a9fcc8280ae9a401  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s2_p0_k10
4de612c7338f63097af3e10573820fdabe3537e2a7ce82aef63be0bed233f2cd  glm-5.3-flash_arm0_parametric_val_cal_s0_p0_k10
a110d62c07f6b900756883f393255d6128dd7fd00f395f259cc05e4f52734ab5  glm-5.3-flash_arm1b_oracle_statute_val_cal_s0_p0_k10
86de8e9b48b1e870f46a71ff634cd4684673b01acc5b00b8a38d3cedd7927f70  qwen3.8-flash_arm0_parametric_val_cal_s0_p0_k10
6c896bb4842e24d1a9b578bc96e5562ccb96b49aade803328e0fe5d1490594f5  qwen3.8-flash_arm1b_oracle_statute_val_cal_s0_p0_k10
```

Raw file sha256 — same directory, `opencode-go_<name>`:

```
6b9e080c305d687ef3e6a865d0e98054ef14aa75130aa2afdac0e69e1ed2c4b9  deepseek-v4.1-flash_arm0_parametric_dev_s0_p0_k10.jsonl
790e534070c91bb900b7a0a9abd4b0a25cc27d75a44db7a0eb192ba224287449  deepseek-v4.1-flash_arm0_parametric_dev_s0_p0_k10.usage.jsonl
f51818c4bd058ff0d7c49413a121ea31ed54210a461b7f286c2d4c840ebd3255  deepseek-v4.1-flash_arm0_parametric_val_cal_s0_p0_k10.jsonl
2029d646009cd6d7dd8ef25ba6ada2efaf6ad01adf6a01528fccadf2d1628ecc  deepseek-v4.1-flash_arm0_parametric_val_cal_s0_p0_k10.usage.jsonl
f76e67f924e4705bd7505e2c4780ad47bea6f4f81c6930d3c5066abdce47b8d2  deepseek-v4.1-flash_arm0_parametric_val_cal_s0_p1_k10.jsonl
e8ba9759d77e297c4c7bdf42a2d5c1ea773a4dd8e77a7f661df55b9e03c661fc  deepseek-v4.1-flash_arm0_parametric_val_cal_s0_p1_k10.usage.jsonl
4b5b86adb2f8262b2836acf96412d31273143c8b35d64ea876494c3e4dbbe7f3  deepseek-v4.1-flash_arm0_parametric_val_cal_s0_p2_k10.jsonl
a332bfde5b4b54a1be6844016c0d727f025a3e2939ebafc656d1e7f87bd8836c  deepseek-v4.1-flash_arm0_parametric_val_cal_s0_p2_k10.usage.jsonl
c391bfe296dc22929c8a712849c611fd0b6dda69da02c6729dc3085bdeeca1e6  deepseek-v4.1-flash_arm0_parametric_val_cal_s1_p0_k10.jsonl
10ed2aa86db971c255dda725b496e90ff5309013ebc6a737199bccd7ea16d980  deepseek-v4.1-flash_arm0_parametric_val_cal_s1_p0_k10.usage.jsonl
ee11c17c350fb2dc30de35f74e7c9accf90246f47a5521202c6c5f6efc78041f  deepseek-v4.1-flash_arm0_parametric_val_cal_s2_p0_k10.jsonl
937dbde2e9a0f5f208dfbc516b2a7e680cfebcf81482d486b9188c09a855c318  deepseek-v4.1-flash_arm0_parametric_val_cal_s2_p0_k10.usage.jsonl
4b33c5d7640f8d946c9e07bce38a8b3ce5363a5412e78eb6560bbca665956f4c  deepseek-v4.1-flash_arm1b_oracle_statute_dev_s0_p0_k10.jsonl
076cd72e4615231dfb965aac4e094ed54ee1243f1a8fd2f6c6e2f1ad242ba671  deepseek-v4.1-flash_arm1b_oracle_statute_dev_s0_p0_k10.usage.jsonl
66da624712cbd0cea65a3e5f2ff5f52fd860c39454eca6e92d22d160bd938d8c  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s0_p0_k10.jsonl
a4bab26e307dde382c559319577a174904d7ccf94b2e2451b53605931c6ed43d  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s0_p0_k10.usage.jsonl
8994938351ac75388771d991aa2ef54fd39c649569273a26c5311c23f68cd44d  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s0_p1_k10.jsonl
271b4c01608bf1bd7941cba475bc884a618084cd85f6399d6d289041d24e4c59  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s0_p1_k10.usage.jsonl
52e92fc41d7e28a7f23742a9bf452bd52d59c3ad13da6726aa13a198dd027d86  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s0_p2_k10.jsonl
db9ea8172063a3d3c1154da2e94eab1fabc9a554c60aeafa1571a92e8096cd7d  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s0_p2_k10.usage.jsonl
d3155b2d4685dea1fd5736f8ffb4b31fd78da4a90899f7016670bc00850dc788  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s1_p0_k10.jsonl
75f2970d0df4b10191bcfaf7e2fdef98a2162f1145ee69cb76742b47b54963ac  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s1_p0_k10.usage.jsonl
c1115299cb86f77bbd2d764bcea02bf2f964e5c0738d2a486a2dff37cdf5fecc  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s2_p0_k10.jsonl
b3f7e24442d471deba12195d4892e66a04675f6f0bf6a021196f37bbfec790dc  deepseek-v4.1-flash_arm1b_oracle_statute_val_cal_s2_p0_k10.usage.jsonl
6b180169d2eae78419beead06df7829e7a5c0d005f8c9a13cecb298577417d77  glm-5.3-flash_arm0_parametric_val_cal_s0_p0_k10.jsonl
decbc13ff47d683c22facb609830172c08bdcc9c6a040e882bd150d955f8b0bc  glm-5.3-flash_arm0_parametric_val_cal_s0_p0_k10.usage.jsonl
518eb3cfb4ef1a944eb142e286dc8cfabee52200e535fcd8993d284baf52148a  glm-5.3-flash_arm1b_oracle_statute_val_cal_s0_p0_k10.jsonl
bbb248afa9c3bee9eccc8120391fff4d363c5fa5c0a10292bd8e320fbf346570  glm-5.3-flash_arm1b_oracle_statute_val_cal_s0_p0_k10.usage.jsonl
4df9ca09c376cbb72f81b403203254b4fd55afe34cc9776bae48e045e22635f1  qwen3.8-flash_arm0_parametric_val_cal_s0_p0_k10.jsonl
55dcb64b181a91715a001304872c56e45561cea0ca7eeb63a90ca9f698eb491b  qwen3.8-flash_arm0_parametric_val_cal_s0_p0_k10.usage.jsonl
6d18d16d47ebc6abce416367fc8505af7922e300e4e9d2334f7c9e378907666b  qwen3.8-flash_arm1b_oracle_statute_val_cal_s0_p0_k10.jsonl
cd1efb3e036f03df0befe6453005bf758f4f59a97f133b75f5c02701e063868b  qwen3.8-flash_arm1b_oracle_statute_val_cal_s0_p0_k10.usage.jsonl
```

Other artifacts read: `contabench/MEASUREMENT_CARD.json` `82e719491501d19f531c8a07c5be8e091c36c10cfdcd5bff543cad1b57fba205`; `contabench/README.md` `3e49e04cc6e153c97245fbecc102b8cbc1f22fe0d17c3dc9f006382b5298f6cc`; `DECISIONS.md` `b1e7c71cc7da71df89851e23d0fa7bb142efcb74a253b4f3c49962847f529da2`; `ISSUES.md` `b1470c48bba8848c93ec3ab9bd0ce9ca25da6345c4ed7de82be36964d0875698`; T1-Real summaries deepseek `bb7acd988c8b32f0…`, glm `22c29c13891d14d0…`, qwen `656cb9463a50df49…`.

## Conjectures (not verified)

- Why qwen exceeded the nominal cap: the gateway or provider may not count reasoning tokens against `max_tokens` for that model. Only the token counts and finish reasons are in evidence.
- glm's truncated items are probably the harder ones, so its conditional accuracy overstates it. Not tested.
- `contabench/README.md` l.80 says "2810 calls at a list cost of US$ 23.00". 2,810 equals the `llm_runs` usage rows alone, while 20.8507 + 2.1484 (T1-Real) = 22.9991. So the dollar figure appears to include T1-Real and the call count not (T1-Real has 360 more answers). The script that produces that sentence was not located; upstream text was not edited.
- T1 (NCM) not improving with statute text suggests classification, not law recall, is the bottleneck there. n = 10 per run; the same 10 items recur across the val_cal runs, so the six runs are not six samples.
- Direction of error: closed-book deepseek T7 misses are almost all over-statements (20–28 over vs 0–3 under); with statute text, glm and qwen T7 misses are mostly under-statements (13 under vs 2 over each). Counted, not analysed.

## Dead ends

- Per-family numbers are not in any summary or in `eval-scorecard.json`; they had to be re-derived. There is no committed per-item scored file.
- The usage sidecars have no per-attempt records: `attempts` is a count on the final successful call, so retried calls' tokens/cost are invisible.
- The first dev run's usage log was overwritten upstream (`DECISIONS.md` l.57), so the cost of that early collection cannot be reconstructed.
- No run exists for arms 1a, 2 or 3, for any `test_frozen` item, or for a second model on `dev` in `llm_runs`; nothing to curate there.

## Integration risks

1. **Scorecard rows omit the fields needed to read them honestly**: no `max_tokens`, no over-budget count, no `temporal_t7`, no `n_usage_rows`. A UI that sorts rows by accuracy will present a model ranking the data cannot support. Minimum: show `n_truncated_by_token_budget` and `n_unparseable` beside every accuracy, and badge both glm rows as budget-limited. The qwen over-budget fact exists only in the raw usage sidecars.
2. `list_cost_usd` in the scorecard is logged cost including superseded calls; labelling it "cost per 110 items" would overstate by up to 2.7× (deepseek dev closed-book).
3. `citation_dag_f1` is `null` for closed-book rows by design; render as "n/a", never 0.
4. The `stale_law` floor (370.84 bps) in `public/data/evidence.json` is on 850 dev items at seed 42; the model rows are 110-item subsets at the split's default seed. Plotting them on one axis needs that note.
5. Product copy must not say models "apply 2025 law to later years": SLP count is 0 in all runs.
6. `evals/README.md` is unwritten by this lane (ownership), so any link to it from the app or submission will 404 unless another lane supplies it.
