# model-provenance-research — lane report

Deliverable: `evals/model-run-provenance.md` (new, about 30 kB). No other file changed. No model called, contabench untouched (read-only; scripts ran from `/tmp/mpr` with `PYTHONDONTWRITEBYTECODE=1` and the contabench venv python).

Inspected: contabench `9a708df74f5916ffdaad70efc75fec8c1f17c503`, somi-fiscal `9de366f454ebc58b65c4170b49d83fb0197d455a`.

## Verified facts

- 16 runs × 3 files in `contabench/results/llm_runs/`; 3 model ids (`opencode-go/deepseek-v4.1-flash` ×12, `glm-5.3-flash` ×2, `qwen3.8-flash` ×2); arms `arm0_parametric` and `arm1b_oracle_statute` only; splits `dev` (2 runs) and `val_cal` (14); no `test_frozen` run.
- No timestamp in any answer row, usage row or summary. The runner discards the provider's `id`, `created`, `model` (`src/contabench/harness/api_runner.py` l.289–298).
- Git bounds: commits touching `results/llm_runs/` run from `566300b` 2026-11-25T14:11:04-03:00 to `83c2998` 2026-11-27T16:13:06-03:00. Per-row first-containing-commit table is in the deliverable §2 and §7.
- `prompt_sha256 = SHA-256(SYSTEM_PROMPT + "\x00" + user_prompt)` (l.101–103). System prompt SHA-256 `9b2561a2…6cf0`.
- Rebuilding prompts at `9a708df` reproduces the recorded hash for 1,760 of 1,760 scored rows.
- 2,810 answer rows in total; 1,050 are superseded answers kept in the append-only files and excluded from scores.
- `exact_accuracy` is `|pred − truth| ≤ R$ 0.05` over all 110 items (`src/contabench/eval/loss.py` l.375, l.442–447); `centavo_accuracy` is strict equality. Both recomputed from raw rows match all 16 summaries. Centavo is lower in 15 of 16 runs; largest gap deepseek statute text `dev`: 97 vs 83 hits (0.8818 vs 0.7545).
- Finish reasons (scored calls): glm 50/110 closed-book and 22/110 statute-text `length`; deepseek 3, 1, 3 `length` in three closed-book runs, 0 elsewhere; qwen 0 `length` but 31 and 11 calls above 32,000 completion tokens (max 67,872) with `stop`.
- Reasoning tokens are 96.9–98.8% of completion tokens per run; reasoning text is not stored.
- Statute-text context is per family: T6/T7 context is 46,393 characters, SHA-256 `e6a38371daf72df5a6a3432993da0aed4d801017721c5b7ca50ae4a97a92cb6a`; corpus `data/statutes/corpus.json` SHA-256 `5b1781ca40f7ac25817e9119f7f95d396384134b302712de559f90154bff4f8a`.
- Shipped `public/data/duel-replay.json` (SHA-256 `ac18257d…6e3e`): for all 12 examples the closed-book hash equals `SHA-256(system + "\x00" + prompt_pt)`; the statute-text hash needs header + family context, which the artifact does not ship. Neither does it ship the system message.
- `dev_T6_0008` closed-book is `finish_reason = "length"`, 32,000 completion tokens, empty content. `dev_T6_0007` statute-text answer `107303.48` vs truth `107303.47`: hit within tolerance, miss to the centavo.
- All 16 summary SHA-256 values equal the `sha256` fields in `public/data/eval-scorecard.json` (`ac719566…54ab`).

## Inferences (not directly recorded)

- Lower bound of each collection window (previous commit touching the directory) assumes no uncommitted finished answers at that commit.
- `temperature = 0.0` and `max_tokens = 32000` for every scored row: these are the code default and the last-invocation summary value; rows do not carry request parameters.
- qwen's over-budget calls mean the gateway did not apply the cap to that model; the cause is unknown.

## Dead ends / unavailable

- Exact per-run or per-answer run times: do not exist in any inspected file. File mtimes are checkout times.
- Underlying model version behind each gateway alias; whether `seed` is honoured; `--workers` used.
- Corpus rebuild from planalto.gov.br: not attempted.
- `results/t1_real/` examined only for schema (also no timestamps).

## Measurements

- Cost of scored calls USD 13.4751; all logged calls USD 20.8505 (gateway list price, not an invoice).
- Prompt tokens: closed-book 485–1,290; statute text 6,119–45,945.

## Integration risks for artifact-eval-upgrade

1. Do not print a single "run date" per run. Supportable wording: collected 25–27 November 2026, per-answer times not recorded. If a per-row bound is wanted, use the first-commit table as "committed by".
2. Label `exact_accuracy` as "dentro de R$ 0,05" and show `centavo_accuracy` ("ao centavo") beside it. Both fields are already exported.
3. To make shipped hashes recomputable, the exporter must ship the system message, `ORACLE_HEADER`, and the family context once (about 46 kB uncompressed for T6/T7). Payload-budget effect not measured; that is another lane's file (`scripts/export_static_data.py`) and regenerating changes artifact hashes and the manifest.
4. `export_static_data.py` `export_replay` takes the last row per `task_id` without checking the hash against the current prompt. It is correct today (verified: all shipped hashes match rebuilt prompts) but would silently ship a stale answer if upstream prompts change without a re-collection.
5. Usage data (finish reason, token counts) is not in `duel-replay.json`; the `dev_T6_0008` cut-off can only be annotated if the exporter joins the `.usage.jsonl` sidecar on (`task_id`, `prompt_sha256`).
6. `evals/curation-notes.md`: truncation and over-budget figures agree with this lane's recount (50/22 glm, 31/11 qwen, five glm non-truncation parse failures = 1 + 4).
