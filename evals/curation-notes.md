# Eval curation notes — how to read the model rows

Scope: the 16 pilot LLM runs in `contabench/results/llm_runs/` (engine commit `9a708df74f5916ffdaad70efc75fec8c1f17c503`) that feed `public/data/eval-scorecard.json` (sha256 `ac719566…54ab`, per `public/data/artifact-manifest.json`). Curated 2026-11-30 from the raw `*.jsonl`, `*.usage.jsonl` and `*_summary.json` files. Nothing here is a new measurement of a model; numbers marked **[summary]** are copied from a committed summary, numbers marked **[recomputed]** were re-derived from the raw JSONL with contabench's own scorer and are not committed upstream.

## One-paragraph reading for judges

These are **pilot / pipeline-shakedown rows on `dev` and `val_cal`, not confirmatory results**: 110 items per run (first 10 per family T1–T6 + first 10 five-date T7 trajectories), temperature 0, and `test_frozen` has never been scored. Upstream states that prompts and gold answers were revised after reading these very answers (`contabench/README.md` l.36, `DECISIONS.md` D009–D017), so neither split is untouched. The one robust pattern is **within a model**: giving the model the statute text (`arm1b_oracle_statute`) roughly doubles exact accuracy versus closed-book (`arm0_parametric`) for all three models. **Differences between models are not interpretable**, because the 32,000-token completion budget was applied unevenly (see "Token budget"). The deterministic engine, not any model, is what Somi Fiscal uses to compute tax; these rows show why.

## The rows (audit_strict profile) [summary]

EFL = expected fiscal loss in basis points of transaction value, lower is better; CI is a cluster bootstrap. `unp` = unparseable answers (scored as wrong), `trunc` = answers that hit the token budget.

| Model (`opencode-go/…`) | Arm | Split | seed/variant | Exact acc. | EFL bps [95% CI] | unp | trunc | Summary sha256 (first 16) |
|---|---|---|---|---|---|---|---|---|
| deepseek-v4.1-flash | closed-book | dev | 0/0 | 0.5182 | 303.47 [192.31, 440.80] | 3 | 3 | `dda12edf8c94efa6` |
| deepseek-v4.1-flash | closed-book | val_cal | 0/0 | 0.4727 | 259.85 [178.89, 351.87] | 0 | 0 | `2f6482de37af982e` |
| deepseek-v4.1-flash | closed-book | val_cal | 1/0 | 0.4818 | 231.83 [149.57, 317.21] | 0 | 0 | `c8eedf7e642a9f65` |
| deepseek-v4.1-flash | closed-book | val_cal | 2/0 | 0.4727 | 285.34 [184.96, 411.61] | 0 | 0 | `11e1c8e1b79f79b7` |
| deepseek-v4.1-flash | closed-book | val_cal | 0/1 | 0.5000 | 208.95 [121.73, 320.55] | 1 | 1 | `5aaf2f9c21a97f4d` |
| deepseek-v4.1-flash | closed-book | val_cal | 0/2 | 0.4818 | 267.51 [138.97, 466.32] | 3 | 3 | `5ddfe6b00f37738d` |
| deepseek-v4.1-flash | statute text | dev | 0/0 | 0.8818 | 41.48 [11.54, 84.95] | 0 | 0 | `96168ceabcaa8afa` |
| deepseek-v4.1-flash | statute text | val_cal | 0/0 | 0.8818 | 64.35 [27.59, 111.81] | 0 | 0 | `361a56358a484ac7` |
| deepseek-v4.1-flash | statute text | val_cal | 1/0 | 0.8818 | 49.77 [17.60, 86.54] | 0 | 0 | `985ec467afcf8a8a` |
| deepseek-v4.1-flash | statute text | val_cal | 2/0 | 0.9091 | 38.17 [13.00, 75.00] | 0 | 0 | `a5ce9b14ec8a8335` |
| deepseek-v4.1-flash | statute text | val_cal | 0/1 | 0.9000 | 59.78 [18.74, 113.32] | 0 | 0 | `8d2b80bfdcef856c` |
| deepseek-v4.1-flash | statute text | val_cal | 0/2 | 0.8818 | 59.32 [27.98, 100.87] | 0 | 0 | `5fa20ec5a7f180db` |
| glm-5.3-flash | closed-book | val_cal | 0/0 | 0.2455 | 1080.40 [766.85, 1444.03] | 51 | 50 | `4de612c7338f6309` |
| glm-5.3-flash | statute text | val_cal | 0/0 | 0.5545 | 463.92 [290.86, 686.62] | 26 | 22 | `a110d62c07f6b900` |
| qwen3.8-flash | closed-book | val_cal | 0/0 | 0.3455 | 629.95 [411.86, 836.99] | 0 | 0 | `86de8e9b48b1e870` |
| qwen3.8-flash | statute text | val_cal | 0/0 | 0.7364 | 87.36 [49.21, 136.43] | 0 | 0 | `6c896bb4842e24d1` |

File names follow `contabench/results/llm_runs/opencode-go_<model>_<arm>_<split>_s<seed>_p<variant>_k10_summary.json`. All 16 rows in `public/data/eval-scorecard.json` were checked against these files: sha256 and 12 copied fields match on every row (0 mismatches).

## Strong rows — and what they do not show

- **deepseek-v4.1-flash with statute text: 0.8818–0.9091 exact accuracy, EFL 38.17–64.35 bps across six runs** (two splits, three seeds, three prompt paraphrases), zero truncations, zero unparseable. This is the cleanest evidence in the set.
- It is still **not zero loss**: 10–13 of 110 answers are wrong, and the model reported high confidence on them (the three worst misses per run carry stated confidence 0.75–0.99) [recomputed]. No run ever abstained (`abstain_rate` 0.0 in all 16), so the abstention machinery is untested.
- EFL is driven by a handful of items: in the statute-text runs the five worst answers account for 64–85% of total loss [recomputed]. Upstream notes same-item runs differ by a factor of 1.69 in EFL while accuracy barely moves. Read accuracy as the stable number and EFL as indicative.
- The arm is an **oracle** context: the relevant statute excerpts and rule ids are handed to the model. It is an upper bound on what retrieval could deliver, not a retrieval result. Citation F1 (0.72–0.76) measures selection among ids printed in the prompt.
- The three "seeds" are at temperature 0 and measure provider run-to-run variation on the same items, not sampling or item variance. No margin is claimed from them.

## Weak rows — kept on purpose

- **Closed-book is poor for every model**: 0.4727–0.5182 (deepseek), 0.3455 (qwen), 0.2455 (glm). Upstream's own reading is that no model is clearly better closed-book than the `stale_law` floor (370.84 bps on all 850 dev items at seed 42, `contabench/MEASUREMENT_CARD.json` sha256 `82e71949…a205`); that floor is on a different, larger item set, so the comparison is rough.
- Closed-book calibration is bad: adaptive ECE 0.38–0.44 with mean stated confidence around 0.9 for deepseek at ~0.5 accuracy; Brier skill score is negative in every closed-book run.
- **glm-5.3-flash rows are budget-limited, not capability estimates** (next section). They stay in the table because dropping a run after seeing it would be selection (`DECISIONS.md` D022).
- **qwen3.8-flash with statute text (0.7364)** is a genuine mid result with no truncation; its T7 trajectory accuracy is 0.70 versus 0.92–0.96 for deepseek.

## Token budget — the caveat that matters most

Every run was launched with `max_tokens = 32000`, reasoning tokens included. Reasoning tokens are 97–99% of all completion tokens in every usage log [recomputed], so the budget is almost entirely spent on hidden reasoning.

1. **glm-5.3-flash was cut off.** 50 of 110 closed-book and 22 of 110 statute-text answers ended with `finish_reason = "length"` and are scored as unparseable [summary]. Its median completion length closed-book is 30,409 tokens [recomputed]. Among answers that did parse, 27/59 (closed-book) and 61/84 (statute text) are correct [recomputed] — but that conditional figure is biased upward (the truncated items are plausibly the harder ones) and must not be quoted as the model's accuracy.
2. **qwen3.8-flash was not held to the same budget.** 31 of its 110 scored closed-book answers and 11 of 110 statute-text answers report `completion_tokens` above 32,000 (maximum 67,872) with `finish_reason = "stop"` [recomputed from the `.usage.jsonl` sidecars]. The cap was therefore not enforced for this model while it was for glm. Only 3 of those over-budget answers were correct in each arm, so a strict cap would have moved qwen by at most about 3 points; the point is that the budgets were not matched. Why the gateway behaved this way is **unverified**.
3. **deepseek-v4.1-flash mostly fits**: 0–3 truncations per closed-book run, none with statute text; median 7–14k completion tokens.
4. Five glm failures are not truncations: the model emitted a JSON block followed by prose, and the strict parser rejects it (malformed output is never repaired, by design) [recomputed].

Consequence: **do not rank the three models from this table.** A rerun with a larger budget would be a new row; these stay (`DECISIONS.md` D022, `ISSUES.md` l.55).

## Where the gain comes from, by task family [recomputed]

Correct answers out of 10 per family (T7 out of 50). Re-scored from raw JSONL with contabench's generator and `fiscal_loss_brl`; the re-score reproduces every summary's exact accuracy and EFL mean to four decimals.

| Run (val_cal, seed 0, variant 0) | T1 NCM | T2 coding | T3 Simples | T4 ISS | T5 NFS-e audit | T6 transition | T7 trajectories |
|---|---|---|---|---|---|---|---|
| deepseek closed-book | 6 | 7 | 3 | 7 | 2 | 3 | 24 |
| deepseek statute text | 7 | 7 | 10 | 10 | 7 | 8 | 48 |
| qwen closed-book | 7 | 4 | 0 | 6 | 4 | 0 | 17 |
| qwen statute text | 7 | 7 | 8 | 10 | 8 | 6 | 35 |
| glm closed-book (unparseable: 5/5/8/5/4/5/19) | 2 | 4 | 0 | 3 | 1 | 1 | 16 |
| glm statute text (unparseable: 2/7/3/0/8/1/5) | 5 | 3 | 6 | 10 | 2 | 5 | 30 |

- The reform-specific families (T3 Simples Nacional, T6 CBS/IBS transition arithmetic, T7 2025–2033 trajectories) are where closed-book models fail and statute text helps most.
- **T1 (NCM classification) does not improve with statute text** (5–7 of 10 in both arms for deepseek across all runs): classification is not fixed by quoting the law. With 10 items per family these are counts, not rates with intervals.
- T4 (ISS, LC 116) is 10/10 with statute text for all three models, including glm.
- The temporal failure the benchmark was designed to catch — answering a post-2025 date with the 2025 answer (SLP) — was **observed zero times** in all 16 runs [summary]. Temporal errors were classified instead as other error types (`sef_count` 20–25 of 50 closed-book). The headline "models apply stale law" is therefore *not* supported by these pilots.

## Cost [summary + recomputed]

Each summary's `list_cost_usd` sums **every** call in the usage sidecar, including answers later superseded when a prompt changed (`n_usage_rows` is 110–332 for 110 scored items). Across the 16 runs: 2,810 logged calls, US$ 20.85 at list price. Cost of only the 110 scored answers per run is lower, e.g. deepseek dev closed-book US$ 0.96 scored vs US$ 2.56 logged. These are gateway list prices, not invoices.

## Wording that is safe / unsafe in the product

Safe:
- "In a 110-item pilot, giving one model the statute text raised exact accuracy from about 0.47–0.52 to about 0.88–0.91."
- "Closed-book, no pilot model was clearly better than a stale-law baseline."
- "One model lost 50 of 110 answers to the token budget; its row measures the budget as much as the model."

Unsafe (not supported by the artifacts):
- Any ranking of deepseek vs qwen vs glm.
- "Models hallucinate 2025 law for 2027" (SLP count is 0).
- Any reference to `test_frozen` or confirmatory results; any accuracy for Somi Fiscal itself — the product computes with the engine, and the engine's agreement evidence is the RFB differential receipt (`contabench/data/manifests/rfb_diff_fuzz_receipt.json`, sha256 `03c97650…0adc`), which covers CBS/IBS/IS arithmetic only.
- Converting EFL bps into a per-invoice penalty figure. EFL is a scoring loss built from statutory profiles, not a prediction of fines.

## Reproduce

Hash check: `sha256sum contabench/results/llm_runs/*_summary.json` against the `sha256` field of each row in `public/data/eval-scorecard.json`. Re-score: generate the split with `generate_full_split(split, n_per_family=100)`, apply the first-10-per-family subset from `contabench/src/contabench/cli.py` l.226–240, take the last JSONL row per `task_id` whose `prompt_sha256` matches the rebuilt prompt, and score with `contabench.eval.loss`. All 1,760 scored answers matched their current prompt hash (0 stale).
