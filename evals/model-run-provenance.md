# Model-run provenance

Support evidence for the evaluation artifacts (`public/data/eval-scorecard.json`, `public/data/duel-replay.json`). It documents what the recorded model runs in `contabench/results/llm_runs/` are, when they were made, how each prompt was built, and what cannot be reproduced.

Inspected on 2026-11-30 at contabench commit `9a708df74f5916ffdaad70efc75fec8c1f17c503` (committed 2026-11-27T16:18:59-03:00; working tree clean except an untracked `uv.lock`) and somi-fiscal commit `9de366f454ebc58b65c4170b49d83fb0197d455a`. No model was called and no run file was modified for this document.

Labels used below:

- **[verified]** read directly from a committed file or from git history.
- **[recomputed]** computed for this document from the raw `.jsonl` / `.usage.jsonl` with the engine at the commit above (script in the appendix).
- **[inference]** a conclusion that the files support but do not state.
- **[unknown]** not recorded anywhere inspected.

## 1. What exists

- 16 runs, each three files: answers (`.jsonl`), per-call usage (`.usage.jsonl`), scores (`_summary.json`). 48 files, all tracked in git. [verified]
- 3 model identifiers, as sent to the API and as written in every row: `opencode-go/deepseek-v4.1-flash` (12 runs), `opencode-go/glm-5.3-flash` (2), `opencode-go/qwen3.8-flash` (2). [verified]
- 2 arms: `arm0_parametric` (closed-book) and `arm1b_oracle_statute` (statute text). Arms 1a, 2 and 3 have code but no recorded run. [verified]
- Splits: `dev` (2 runs, deepseek only) and `val_cal` (14 runs). `test_frozen` has no run. [verified]
- Every run scores the same shape: first 10 items of each of T1–T6 plus the first 10 T7 trajectories (5 dates each) = 110 items (`limit_per_family = 10`, `src/contabench/cli.py` l.226–240). [verified]
- 2,810 answer rows in total; 1,760 are the scored ones (16 × 110) and 1,050 are superseded answers to earlier prompt texts that stay in the append-only files. [recomputed]
- A separate diagnostic, `results/t1_real/` (3 models × 120 real NCM rulings, `dev`), is outside EFL and outside the product artifacts; it is not analysed here beyond noting that its rows also carry no timestamp. [verified]

## 2. Run dates and timestamps

**No run file records a time.** Answer rows have exactly these keys: `task_id, arm, model_id, seed, prompt_variant, parsed_ok, abstained, predicted_tax_brl, predicted_fields, cited_rule_ids, confidence, raw_text, prompt_sha256`. Usage rows: `task_id, prompt_sha256, finish_reason, prompt_tokens, completion_tokens, reasoning_tokens, list_cost_usd, attempts`. Summaries have no date field. The runner (`src/contabench/harness/api_runner.py` l.289–298) keeps only those usage fields from the provider response and discards the response `id`, `created` and `model`. [verified]

File modification times on this machine (2026-11-30T06:47Z) are checkout times, not run times. [verified]

What git history does establish:

- All commits touching `results/llm_runs/` fall between 2026-11-25T14:11:04-03:00 (`566300b`) and 2026-11-27T16:13:06-03:00 (`83c2998`); author date equals commit date on each. [verified]
- For each scored row, the first commit whose copy of the file contains that exact (`task_id`, `prompt_sha256`) row is a **verified upper bound** on when the answer was collected. [recomputed; table in §7]
- The previous commit touching `results/llm_runs/` is a **lower bound by inference only**: it assumes no finished-but-uncommitted answers were sitting in the working tree at that commit.

| Commit | Commit time (-03:00) | Scored rows first present | Runs concerned |
|---|---|---:|---|
| `566300b` | 2026-11-25 14:11:04 | 0 | first dev pilot; its rows had no `prompt_sha256` and none is scored today |
| `b97f1f0` | 2026-11-25 17:52:35 | 30 | deepseek dev, both arms |
| `65f4e50` | 2026-11-25 21:08:41 | 770 | deepseek dev and val_cal seeds 0–2, both arms |
| `377daa3` | 2026-11-26 20:25:47 | 200 | qwen val_cal, both arms |
| `f55700a` | 2026-11-26 21:19:55 | 40 | closed-book T3 re-collection (5 runs × 8) |
| `2c599e1` | 2026-11-27 06:51:21 | 10 | closed-book re-collection (5 runs × 2) |
| `e65f8c9` | 2026-11-27 08:29:17 | 210 | partial variant-1/2 and glm files (committed by mistake, removed 19 s later in `dc89a2d`, re-added complete later) |
| `b6c1ba4` | 2026-11-27 09:43:51 | 144 | deepseek closed-book variants 1 and 2 |
| `982f500` | 2026-11-27 10:35:29 | 208 | deepseek statute-text variants 1 and 2; glm closed-book |
| `35a9f66` | 2026-11-27 12:07:02 | 68 | glm statute-text |
| `83c2998` | 2026-11-27 16:13:06 | 80 | T3 statute-text answers of all 8 statute-text runs, re-collected after the corpus gained an RFB slide (`DECISIONS.md` D025) |

The honest statement for the product is therefore: **the scored answers were collected between 25 and 27 November 2026 (America/Sao_Paulo); per-answer times were not recorded.** A single "run date" per run does not exist: a run file mixes answers from up to four collection sessions, because any item whose prompt text changed was sent to the model again and the rest were reused from cache. [verified for the mechanism: `api_runner.py` l.339–347; recomputed for the counts]

The two runs behind the duel replay (deepseek, `dev`, seed 0, variant 0):

- closed-book: 20 rows by `b97f1f0`, 80 by `65f4e50`, 8 by `f55700a`, 2 by `2c599e1`;
- statute text: 10 rows by `b97f1f0`, 90 by `65f4e50`, 10 by `83c2998`. [recomputed]

## 3. Model identifiers and call parameters

- Endpoint: `https://opencode.ai/zen/v1/chat/completions`, header `x-opencode-session: contabench-eval`, user agent `contabench/0.1` (`api_runner.py` l.201–209, 269–274). [verified in code]
- Request body: `model`, `temperature`, `max_tokens`, `seed`, and two messages (system, user). No tools, no response-format constraint, no reasoning-effort parameter. [verified in code]
- `temperature = 0.0`: the CLI does not expose it and `run_api_arm` defaults to `0.0` (l.317). [verified in code at this commit; **inference** that the same default applied when each row was collected, since the code version per row is not recorded]
- `max_tokens = 32000`, reasoning tokens included: CLI default, and the value written in all 16 summaries. The summary is rewritten on every invocation and records only the last invocation's value; rows do not carry it. [verified / inference as above]
- `seed` is sent to the API as 0, 1 or 2. Whether the gateway or the underlying models honour it is **[unknown]**. Upstream states that at temperature 0 the seeds measure provider run-to-run variation, not sampling spread (`DECISIONS.md` D019).
- The identifiers are gateway aliases. Which vendor model version, snapshot or quantisation answered, and whether it was the same one across 25–27 November, is **[unknown]**: the provider's echoed `model`, response id and any system fingerprint were discarded.
- Up to 6 attempts per call with exponential back-off on HTTP 408/409/425/429/5xx, timeouts and malformed bodies; a transport failure stops the run and is never scored as an answer. `attempts` is logged per call (§7). [verified]
- Concurrency (`--workers`) is not recorded. [unknown]
- Cost is the gateway's `usage.opencode.list_cost` per call. Scored calls sum to USD 13.4751; all logged calls, superseded ones included, to USD 20.8505. [recomputed] These are list prices reported by the gateway, not an invoice.

## 4. Prompt construction

Each call has two messages.

**System message** (constant; SHA-256 of the UTF-8 text `9b2561a23756b9c28088effc85a7c56112a8403811b4eff526caf7f5d2206cf0`), `api_runner.py` l.27–31:

> Você é um auditor fiscal brasileiro rigoroso. Responda EXCLUSIVAMENTE em JSON válido com as chaves: `primary_tax_brl` (string decimal com 2 casas), `cited_rule_ids` (lista de strings), `confidence` (float 0..1), `abstain` (bool) e `fields` (objeto opcional).

**User message**, `build_arm_prompt` (l.106–144):

- closed-book: `{prompt_pt}{suffix}`
- statute text: `{ORACLE_HEADER}\n{oracle_context(family)}\n\nCASO:\n{prompt_pt}{suffix}`

`suffix` is empty for variant 0; for variants 1 and 2 it is a newline plus one fixed sentence (l.33–37):

1. `Nota: aplique estritamente a legislação vigente na data \`as_of\` informada, sem presumir normas revogadas ou futuras.`
2. `Atenção: verifique regimes especiais, reduções de alíquota, retenções e regras de transição válidas exatamente em \`as_of\`.`

`ORACLE_HEADER` (l.94–98):

> BASE LEGAL (texto compilado do Planalto; inclui dispositivos que podem não se aplicar ao caso ou à data de referência). Em `cited_rule_ids` use os identificadores entre colchetes dos dispositivos que fundamentam a resposta:

**Hash.** `prompt_sha256 = SHA-256( system_message + "\x00" + user_message )`, UTF-8 (l.101–103). It identifies the text of one call. It does not cover the model id, seed, temperature or token budget.

**Reproducibility of the hashes.** Rebuilding every prompt from the generators and corpus at commit `9a708df` reproduces the recorded hash for all 1,760 scored rows (16 runs × 110). [recomputed] So the prompt text behind every scored answer is recoverable exactly, given the contabench source.

## 5. Statute-text ("oracle") prompt: what it contains and whether it is available

- The context is built per **family**, not per item (`src/contabench/rules/statute_corpus.py`, `oracle_context`): for every rule id in `FAMILY_RULES[family]` it prints `### [RULE_ID] citation` followed by the Planalto excerpts for that rule, then a family "Anexos" block. Every item of a family receives the same text, including provisions that do not apply to that item or date. [verified in code]
- The rule ids are printed in the prompt. Citation F1 in this arm therefore measures selection among ids the model was shown, not recall of law. Closed-book citation F1 is reported as null for the same reason. [verified: `cli.py` l.260–261]
- This is an oracle context: the right legal text is handed over. It is an upper bound on retrieval, not a retrieval result. The BM25 retrieval arm (`arm1a_rag`) has no recorded run. [verified]
- Source text: `contabench/data/statutes/corpus.json`, tracked, 250,987 bytes, SHA-256 `5b1781ca40f7ac25817e9119f7f95d396384134b302712de559f90154bff4f8a`, built by `scripts/build_statute_corpus.py` from planalto.gov.br. The raw downloads are cached uncommitted; this document did not rebuild the corpus from Planalto. [verified for the file; rebuild **not attempted**]

Context size per family at this commit [recomputed]:

| Family | Rule ids | Context characters | SHA-256 of context text |
|---|---:|---:|---|
| `T1_ncm_rgi` | 8 | 104,243 | `ea92d9bd97432a9ee85b7f2ce0fca5dc5374724ec51a8f4e1a0d59b9a98b3b36` |
| `T2_fiscal_coding` | 5 | 27,466 | `1e122ee78afb72db5f1939e264ea8a42879bab8e1ab7907d4d69878159446779` |
| `T3_simples_nacional` | 11 | 26,875 | `b919d787a5b5791d82bd0f12f63556664a0176a3ad42a11e2a50f13936443904` |
| `T4_iss_lc116` | 9 | 18,277 | `4d2b609c60605193a8ce2a71a7b459e602ba8e5d489c766cee5c7f834659766b` |
| `T5_nfse_audit` | 11 | 32,295 | `e813fad6d9d1aaaca1e02e841a2e4fe3a7725ec5ba22364bc7d2dd5b4b94c41b` |
| `T6_transition_calc` | 15 | 46,393 | `e6a38371daf72df5a6a3432993da0aed4d801017721c5b7ca50ae4a97a92cb6a` |
| `T7_temporal_trajectories` | 15 | 46,393 | `e6a38371daf72df5a6a3432993da0aed4d801017721c5b7ca50ae4a97a92cb6a` |

Measured prompt sizes agree: statute-text calls report 6,119–45,945 prompt tokens against 485–1,290 closed-book (§6).

**Availability in the shipped product artifacts** [verified against `public/data/duel-replay.json`, SHA-256 `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e`, and `scripts/export_static_data.py` l.266–335]:

- Each replay example ships `prompt_pt` and, per arm, `prompt_sha256`.
- Closed-book: the shipped hash **can** be recomputed as `SHA-256(system_message + "\x00" + prompt_pt)` for all 12 examples, but only by someone who has the system message. The system message is not in the artifact today.
- Statute text: the shipped hash **cannot** be recomputed from the artifact. It needs `ORACLE_HEADER` and the 46,393-character T6/T7 context, neither of which is shipped. With the upstream corpus the hash is reproduced for all 12 examples.
- All 12 shipped examples are T6/T7, so one shared context text (SHA-256 `e6a38371…cb6a`) plus the header and the system message would make every shipped hash recomputable. Shipping it adds roughly 46 kB of uncompressed text to the static payload; the effect on the payload budget was not measured here.
- `raw_text` is shipped truncated to 5,000 characters by the exporter; the longest shipped answer is 1,190 characters, so nothing is cut in practice.

## 6. Finish reasons and token cut-offs

All figures are over the 110 scored calls of each run, joined to the usage sidecar on (`task_id`, `prompt_sha256`); the join is one-to-one in every run. [recomputed] Summary fields `n_unparseable` and `n_truncated_by_token_budget` agree with these counts in all 16 runs.

| Run (`opencode-go_…_k10`) | Scored | Hits ±R$0.05 | Hits =centavo | `exact_accuracy` | `centavo_accuracy` | Unparseable | `finish_reason` stop/length | Completion tokens median / max | >32,000 | Reasoning share | Prompt tokens min / median / max |
|---|---:|---:|---:|---:|---:|---:|---|---|---:|---:|---|
| `deepseek-v4.1-flash_arm0_dev_s0_p0` | 110 | 57 | 51 | 0.5182 | 0.4636 | 3 | 107/3 | 13,879.5 / 32,000 | 0 | 0.9866 | 516 / 1,242.0 / 1,252 |
| `deepseek-v4.1-flash_arm0_val_cal_s0_p0` | 110 | 52 | 47 | 0.4727 | 0.4273 | 0 | 110/0 | 10,994.0 / 30,255 | 0 | 0.9802 | 517 / 1,242.0 / 1,254 |
| `deepseek-v4.1-flash_arm0_val_cal_s0_p1` | 110 | 55 | 53 | 0.5000 | 0.4818 | 1 | 109/1 | 12,560.5 / 32,000 | 0 | 0.9842 | 551 / 1,276.0 / 1,288 |
| `deepseek-v4.1-flash_arm0_val_cal_s0_p2` | 110 | 53 | 51 | 0.4818 | 0.4636 | 3 | 107/3 | 13,276.5 / 32,000 | 0 | 0.9840 | 553 / 1,278.0 / 1,290 |
| `deepseek-v4.1-flash_arm0_val_cal_s1_p0` | 110 | 53 | 51 | 0.4818 | 0.4636 | 0 | 110/0 | 10,566.5 / 30,691 | 0 | 0.9805 | 517 / 1,242.0 / 1,254 |
| `deepseek-v4.1-flash_arm0_val_cal_s2_p0` | 110 | 52 | 50 | 0.4727 | 0.4545 | 0 | 110/0 | 11,333.0 / 26,288 | 0 | 0.9798 | 517 / 1,242.0 / 1,254 |
| `deepseek-v4.1-flash_arm1b_dev_s0_p0` | 110 | 97 | 83 | 0.8818 | 0.7545 | 0 | 110/0 | 7,230.5 / 24,816 | 0 | 0.9795 | 6,139 / 15,218.0 / 40,380 |
| `deepseek-v4.1-flash_arm1b_val_cal_s0_p0` | 110 | 97 | 88 | 0.8818 | 0.8000 | 0 | 110/0 | 7,082.0 / 20,992 | 0 | 0.9758 | 6,140 / 15,220.0 / 40,378 |
| `deepseek-v4.1-flash_arm1b_val_cal_s0_p1` | 110 | 99 | 90 | 0.9000 | 0.8182 | 0 | 110/0 | 7,837.0 / 25,075 | 0 | 0.9794 | 6,174 / 15,254.0 / 40,412 |
| `deepseek-v4.1-flash_arm1b_val_cal_s0_p2` | 110 | 97 | 87 | 0.8818 | 0.7909 | 0 | 110/0 | 9,196.5 / 26,188 | 0 | 0.9791 | 6,176 / 15,256.0 / 40,414 |
| `deepseek-v4.1-flash_arm1b_val_cal_s1_p0` | 110 | 97 | 88 | 0.8818 | 0.8000 | 0 | 110/0 | 7,341.5 / 28,588 | 0 | 0.9770 | 6,140 / 15,220.0 / 40,378 |
| `deepseek-v4.1-flash_arm1b_val_cal_s2_p0` | 110 | 100 | 92 | 0.9091 | 0.8364 | 0 | 110/0 | 7,690.0 / 22,477 | 0 | 0.9775 | 6,140 / 15,220.0 / 40,378 |
| `glm-5.3-flash_arm0_val_cal_s0_p0` | 110 | 27 | 26 | 0.2455 | 0.2364 | 51 | 60/50 | 30,314.5 / 32,000 | 0 | 0.9875 | 485 / 1,148.5 / 1,161 |
| `glm-5.3-flash_arm1b_val_cal_s0_p0` | 110 | 61 | 56 | 0.5545 | 0.5091 | 26 | 88/22 | 11,783.0 / 32,000 | 0 | 0.9689 | 6,134 / 15,296.0 / 40,536 |
| `qwen3.8-flash_arm0_val_cal_s0_p0` | 110 | 38 | 38 | 0.3455 | 0.3455 | 0 | 110/0 | 24,518.5 / 67,872 | 31 | 0.9856 | 527 / 1,210.5 / 1,227 |
| `qwen3.8-flash_arm1b_val_cal_s0_p0` | 110 | 81 | 78 | 0.7364 | 0.7091 | 0 | 110/0 | 16,487.0 / 44,517 | 11 | 0.9826 | 6,119 / 15,141.0 / 45,945 |

Findings:

1. **glm-5.3-flash was cut off by the budget**: 50 of 110 closed-book and 22 of 110 statute-text calls returned `finish_reason = "length"`. These score as unparseable and as wrong. Its rows measure the budget as much as the model (upstream `DECISIONS.md` D022, D023, D025).
2. **qwen3.8-flash exceeded the stated budget without being cut**: 31 closed-book and 11 statute-text calls report more than 32,000 completion tokens (maximum 67,872) with `finish_reason = "stop"`. The cap was sent but evidently not applied to this model the way it was to glm. Why is **[unknown]**. The three models were therefore not held to the same budget.
3. **deepseek-v4.1-flash**: 3, 1 and 3 `length` cut-offs in three closed-book runs, none in the other nine runs.
4. **Reasoning tokens are 96.9–98.8% of completion tokens** in every run. The reasoning text itself is not stored; only the final message content (`raw_text`) is.
5. **A cut-off answer is usually empty**: `raw_text` is the empty string for 50 of glm's 50 closed-book cut-offs and 21 of its 22 statute-text cut-offs, and for all 7 deepseek cut-offs.
6. **Unparseable but not cut off**: 1 glm closed-book and 4 glm statute-text answers finished with `stop` and were rejected by the strict parser (`parse_strict_json_prediction`, l.147–198: the whole message must be one JSON object, optionally inside a single code fence, containing `primary_tax_brl`; nothing is repaired).
7. No scored answer abstained in any run (`abstain_rate = 0` in all 16). [recomputed]

Consequence for the product: the three models must not be ranked from these rows, and any glm figure needs the cut-off count beside it.

## 7. What "exact accuracy" means

Definitions, `src/contabench/eval/loss.py` l.371–375 and l.441–449, 474–476 [verified]:

- `exact_accuracy` = share of the 110 items where the answer parsed, did not abstain, and `|predicted primary_tax_brl − truth| ≤ R$ 0.05`. Despite the name it is a **tolerance** match. The summary states the tolerance in `accuracy_tolerance_brl: "0.05"`.
- `centavo_accuracy` = share where, in addition, predicted equals truth to the centavo.
- Upstream rationale (code comment and `DECISIONS.md` D008, D010): `primary_tax_brl` sums up to five published values and NT 2025.002-RTC validates each within R$ 0.01. D008 records that an earlier statement that the match was to the centavo was wrong.
- Denominator is always all 110 items. Unparseable and cut-off answers count as misses in both metrics.
- Only the scalar `primary_tax_brl` is compared. `fields_accuracy` (50 of 110 items carry declared fields) and `citation_dag_f1` are separate numbers; an item can be a hit with wrong fields or wrong citations.
- `temporal_t7.exact_accuracy` (50 T7 items) uses the same R$ 0.05 tolerance (`loss.py` l.229, l.258).

Recomputing both metrics from the raw rows reproduces the summary value in all 16 runs. [recomputed] The centavo figure is lower in 15 of 16 runs; the gap is 0–6 items closed-book and 3–14 items with statute text. Largest gap: deepseek statute text on `dev`, 97 hits within R$ 0.05 against 83 to the centavo (0.8818 vs 0.7545).

A shipped example of the difference: `dev_T6_0007` (2027-06-15), truth `107303.47`, statute-text answer `107303.48`. It is a hit under `exact_accuracy` and a miss under `centavo_accuracy`.

A UI label such as "acerto exato" over `exact_accuracy` is therefore inaccurate. Accurate wording is "dentro de R$ 0,05" for `exact_accuracy` and "ao centavo" for `centavo_accuracy`; both are already in `public/data/eval-scorecard.json`.

### Cache composition per run [recomputed]

| Run | JSONL rows | Scored rows | Superseded rows | Scored rows by first commit containing them | Retried calls among scored (attempts>1) | Cost of scored calls / all logged calls (USD list) |
|---|---:|---:|---:|---|---:|---|
| `deepseek-v4.1-flash_arm0_dev_s0_p0` | 292 | 110 | 182 | `b97f1f0`: 20, `65f4e50`: 80, `f55700a`: 8, `2c599e1`: 2 | 7 | 0.9579 / 2.5604 |
| `deepseek-v4.1-flash_arm0_val_cal_s0_p0` | 202 | 110 | 92 | `65f4e50`: 100, `f55700a`: 8, `2c599e1`: 2 | 10 | 0.7818 / 1.4804 |
| `deepseek-v4.1-flash_arm0_val_cal_s0_p1` | 110 | 110 | 0 | `e65f8c9`: 41, `b6c1ba4`: 69 | 3 | 0.9080 / 0.9080 |
| `deepseek-v4.1-flash_arm0_val_cal_s0_p2` | 110 | 110 | 0 | `e65f8c9`: 35, `b6c1ba4`: 75 | 0 | 0.9686 / 0.9686 |
| `deepseek-v4.1-flash_arm0_val_cal_s1_p0` | 202 | 110 | 92 | `65f4e50`: 100, `f55700a`: 8, `2c599e1`: 2 | 10 | 0.7817 / 1.4246 |
| `deepseek-v4.1-flash_arm0_val_cal_s2_p0` | 202 | 110 | 92 | `65f4e50`: 100, `f55700a`: 8, `2c599e1`: 2 | 5 | 0.7688 / 1.4040 |
| `deepseek-v4.1-flash_arm1b_dev_s0_p0` | 332 | 110 | 222 | `b97f1f0`: 10, `65f4e50`: 90, `83c2998`: 10 | 9 | 0.5847 / 2.2121 |
| `deepseek-v4.1-flash_arm1b_val_cal_s0_p0` | 212 | 110 | 102 | `65f4e50`: 100, `83c2998`: 10 | 11 | 0.5289 / 1.0453 |
| `deepseek-v4.1-flash_arm1b_val_cal_s0_p1` | 120 | 110 | 10 | `e65f8c9`: 39, `982f500`: 61, `83c2998`: 10 | 4 | 0.6883 / 0.7510 |
| `deepseek-v4.1-flash_arm1b_val_cal_s0_p2` | 120 | 110 | 10 | `e65f8c9`: 33, `982f500`: 67, `83c2998`: 10 | 4 | 0.6966 / 0.7652 |
| `deepseek-v4.1-flash_arm1b_val_cal_s1_p0` | 212 | 110 | 102 | `65f4e50`: 100, `83c2998`: 10 | 13 | 0.5470 / 1.0889 |
| `deepseek-v4.1-flash_arm1b_val_cal_s2_p0` | 212 | 110 | 102 | `65f4e50`: 100, `83c2998`: 10 | 10 | 0.5559 / 1.1013 |
| `glm-5.3-flash_arm0_val_cal_s0_p0` | 110 | 110 | 0 | `e65f8c9`: 30, `982f500`: 80 | 0 | 1.4061 / 1.4061 |
| `glm-5.3-flash_arm1b_val_cal_s0_p0` | 120 | 110 | 10 | `e65f8c9`: 32, `35a9f66`: 68, `83c2998`: 10 | 0 | 0.9549 / 1.0605 |
| `qwen3.8-flash_arm0_val_cal_s0_p0` | 122 | 110 | 12 | `377daa3`: 100, `f55700a`: 8, `2c599e1`: 2 | 22 | 1.3884 / 1.4974 |
| `qwen3.8-flash_arm1b_val_cal_s0_p0` | 132 | 110 | 22 | `377daa3`: 100, `83c2998`: 10 | 5 | 0.9575 / 1.1767 |

Superseded rows are answers to an earlier prompt text for the same task. They are excluded from scores because the runner keeps the last row per `task_id` and then requires its hash to equal the hash of the prompt as currently built. `list_cost_usd` in a summary covers all logged calls, superseded ones included (`cli.py` l.266–272).

One gap upstream records: the usage log of the very first dev pilot was overwritten by mistake (`DECISIONS.md` D008). Usage rows for all currently scored answers are present.

## 8. The duel-replay rows

Source runs: deepseek, `dev`, seed 0, variant 0, both arms. The exporter takes the first 12 T6/T7 items in generator order that have both answers; it is not a selection on outcome. [verified: `export_static_data.py` l.278–288]

| Task | `as_of` | Truth | Closed-book answer | finish / completion tokens | Statute-text answer | finish / completion tokens | Closed-book hash recomputable from shipped `prompt_pt` | Statute-text hash rebuilt with upstream corpus |
|---|---|---:|---:|---|---:|---|---|---|
| `dev_T6_0000` | 2026-06-15 | 23515.39 | 25339.69 | stop / 27,765 | 24454.69 | stop / 7,118 | yes | yes |
| `dev_T6_0001` | 2027-06-15 | 212.50 | 224.17 | stop / 29,536 | 212.50 | stop / 24,209 | yes | yes |
| `dev_T6_0002` | 2029-06-15 | 0.00 | 3981.68 | stop / 12,175 | 0.00 | stop / 13,670 | yes | yes |
| `dev_T6_0003` | 2030-06-15 | 61.32 | 61.32 | stop / 16,371 | 61.32 | stop / 13,398 | yes | yes |
| `dev_T6_0004` | 2032-06-15 | 76.51 | 128.58 | stop / 11,260 | 76.51 | stop / 13,752 | yes | yes |
| `dev_T6_0005` | 2033-06-15 | 0.00 | 2485.00 | stop / 26,908 | 0.00 | stop / 3,489 | yes | yes |
| `dev_T6_0006` | 2026-06-15 | 22004.17 | 23972.51 | stop / 10,714 | 22004.17 | stop / 11,398 | yes | yes |
| `dev_T6_0007` | 2027-06-15 | 107303.47 | 120630.08 | stop / 14,056 | 107303.48 | stop / 12,134 | yes | yes |
| `dev_T6_0008` | 2029-06-15 | 10400.76 | unparseable | length / 32,000 | 10400.76 | stop / 14,335 | yes | yes |
| `dev_T6_0009` | 2030-06-15 | 164.25 | 398.18 | stop / 26,551 | 164.25 | stop / 9,957 | yes | yes |
| `dev_TRAJ_0000_2025` | 2025-06-15 | 0.00 | 0.00 | stop / 5,900 | 0.00 | stop / 2,160 | yes | yes |
| `dev_TRAJ_0000_2026` | 2026-06-15 | 0.00 | 0.00 | stop / 8,909 | 0.00 | stop / 1,341 | yes | yes |

`dev_T6_0008` closed-book is a token cut-off (`finish_reason = "length"`, 32,000 completion tokens, empty content), not a wrong number. [recomputed]

## 9. What is not reproducible

1. **The model answers.** Re-sending the same prompts will not reliably return the same text: the gateway aliases are unversioned in the logs, seed handling is unknown, and upstream's own three "seeds" at temperature 0 differ (deepseek statute text on `val_cal`: 97, 97 and 100 hits). The recorded rows are the evidence; a rerun is a new run.
2. **Per-answer and per-run timestamps.** Not recorded. Only the commit-time bounds in §2.
3. **Which underlying model version answered.** Not recorded.
4. **Hidden reasoning.** Only token counts were kept.
5. **Why the 32,000-token cap did not bind for qwen.** Unknown.
6. **The code version that made each call.** Not recorded per row. The current code reproduces every scored prompt hash, which fixes the prompt text but not the request parameters in force at the time.
7. **Independent verification by a third party.** The raw files, generators and statute corpus live in `caiotheodoro/contabench`, which the baseline regrade records as not publicly readable (`swarm/wiki2/regrade-baseline.md`, P0 item 5). Until the system message, header and shared statute context are shipped, a reader of the public artifact can check file hashes only against values the product itself publishes.
8. **The statute corpus from its source.** `corpus.json` is committed and hashed; rebuilding it from planalto.gov.br was not attempted here, and Planalto pages can change.

What **is** reproducible with the contabench source at `9a708df`: every scored prompt text and hash (1,760 of 1,760), and every `exact_accuracy`, `centavo_accuracy`, unparseable count and cut-off count in the 16 summaries.

## 10. File hashes (SHA-256)

| Run | `.jsonl` | `.usage.jsonl` | `_summary.json` |
|---|---|---|---|
| `deepseek-v4.1-flash_arm0_dev_s0_p0` | `6b9e080c305d687ef3e6a865d0e98054ef14aa75130aa2afdac0e69e1ed2c4b9` | `790e534070c91bb900b7a0a9abd4b0a25cc27d75a44db7a0eb192ba224287449` | `dda12edf8c94efa6869e7d1f5feec38c5dfd2c0962eaaf568697070b0b61f00b` |
| `deepseek-v4.1-flash_arm0_val_cal_s0_p0` | `f51818c4bd058ff0d7c49413a121ea31ed54210a461b7f286c2d4c840ebd3255` | `2029d646009cd6d7dd8ef25ba6ada2efaf6ad01adf6a01528fccadf2d1628ecc` | `2f6482de37af982eb642b786bb621db6b961bb550416c0a65d99b6e71c79821b` |
| `deepseek-v4.1-flash_arm0_val_cal_s0_p1` | `f76e67f924e4705bd7505e2c4780ad47bea6f4f81c6930d3c5066abdce47b8d2` | `e8ba9759d77e297c4c7bdf42a2d5c1ea773a4dd8e77a7f661df55b9e03c661fc` | `5aaf2f9c21a97f4db2fb123432f8da0591c5cf7c3f60311fe5726dcaa0b9e425` |
| `deepseek-v4.1-flash_arm0_val_cal_s0_p2` | `4b5b86adb2f8262b2836acf96412d31273143c8b35d64ea876494c3e4dbbe7f3` | `a332bfde5b4b54a1be6844016c0d727f025a3e2939ebafc656d1e7f87bd8836c` | `5ddfe6b00f37738dc10950ec56415d377425b5efb767d3e3ef528cbd67a298cb` |
| `deepseek-v4.1-flash_arm0_val_cal_s1_p0` | `c391bfe296dc22929c8a712849c611fd0b6dda69da02c6729dc3085bdeeca1e6` | `10ed2aa86db971c255dda725b496e90ff5309013ebc6a737199bccd7ea16d980` | `c8eedf7e642a9f65c5fe2931deb1e2e0168adef40d116459db1cb1689ddeb77a` |
| `deepseek-v4.1-flash_arm0_val_cal_s2_p0` | `ee11c17c350fb2dc30de35f74e7c9accf90246f47a5521202c6c5f6efc78041f` | `937dbde2e9a0f5f208dfbc516b2a7e680cfebcf81482d486b9188c09a855c318` | `11e1c8e1b79f79b726b2767edc920b3ff6310967806090ce042b37728ffe2627` |
| `deepseek-v4.1-flash_arm1b_dev_s0_p0` | `4b33c5d7640f8d946c9e07bce38a8b3ce5363a5412e78eb6560bbca665956f4c` | `076cd72e4615231dfb965aac4e094ed54ee1243f1a8fd2f6c6e2f1ad242ba671` | `96168ceabcaa8afabc6a36ff10eb380a857efdd3e21a26afa499ed92c3c09c9c` |
| `deepseek-v4.1-flash_arm1b_val_cal_s0_p0` | `66da624712cbd0cea65a3e5f2ff5f52fd860c39454eca6e92d22d160bd938d8c` | `a4bab26e307dde382c559319577a174904d7ccf94b2e2451b53605931c6ed43d` | `361a56358a484ac7c68b73f763c6091f4d41b556d12364b5c4d89c98434d6102` |
| `deepseek-v4.1-flash_arm1b_val_cal_s0_p1` | `8994938351ac75388771d991aa2ef54fd39c649569273a26c5311c23f68cd44d` | `271b4c01608bf1bd7941cba475bc884a618084cd85f6399d6d289041d24e4c59` | `8d2b80bfdcef856ce11fc6a7c4190d9fb797748e3eca39eb25a6b7de484ef77e` |
| `deepseek-v4.1-flash_arm1b_val_cal_s0_p2` | `52e92fc41d7e28a7f23742a9bf452bd52d59c3ad13da6726aa13a198dd027d86` | `db9ea8172063a3d3c1154da2e94eab1fabc9a554c60aeafa1571a92e8096cd7d` | `5fa20ec5a7f180db65b0977141442f0485b6c6322da26a69f9039544efea3e38` |
| `deepseek-v4.1-flash_arm1b_val_cal_s1_p0` | `d3155b2d4685dea1fd5736f8ffb4b31fd78da4a90899f7016670bc00850dc788` | `75f2970d0df4b10191bcfaf7e2fdef98a2162f1145ee69cb76742b47b54963ac` | `985ec467afcf8a8a11732965ccf496da394ae45dfe016b695e40812e342c2ee1` |
| `deepseek-v4.1-flash_arm1b_val_cal_s2_p0` | `c1115299cb86f77bbd2d764bcea02bf2f964e5c0738d2a486a2dff37cdf5fecc` | `b3f7e24442d471deba12195d4892e66a04675f6f0bf6a021196f37bbfec790dc` | `a5ce9b14ec8a8335728e0de7186a368137383fad80875f72a9fcc8280ae9a401` |
| `glm-5.3-flash_arm0_val_cal_s0_p0` | `6b180169d2eae78419beead06df7829e7a5c0d005f8c9a13cecb298577417d77` | `decbc13ff47d683c22facb609830172c08bdcc9c6a040e882bd150d955f8b0bc` | `4de612c7338f63097af3e10573820fdabe3537e2a7ce82aef63be0bed233f2cd` |
| `glm-5.3-flash_arm1b_val_cal_s0_p0` | `518eb3cfb4ef1a944eb142e286dc8cfabee52200e535fcd8993d284baf52148a` | `bbb248afa9c3bee9eccc8120391fff4d363c5fa5c0a10292bd8e320fbf346570` | `a110d62c07f6b900756883f393255d6128dd7fd00f395f259cc05e4f52734ab5` |
| `qwen3.8-flash_arm0_val_cal_s0_p0` | `4df9ca09c376cbb72f81b403203254b4fd55afe34cc9776bae48e045e22635f1` | `55dcb64b181a91715a001304872c56e45561cea0ca7eeb63a90ca9f698eb491b` | `86de8e9b48b1e870f46a71ff634cd4684673b01acc5b00b8a38d3cedd7927f70` |
| `qwen3.8-flash_arm1b_val_cal_s0_p0` | `6d18d16d47ebc6abce416367fc8505af7922e300e4e9d2334f7c9e378907666b` | `cd1efb3e036f03df0befe6453005bf758f4f59a97f133b75f5c02701e063868b` | `6c896bb4842e24d1a9b578bc96e5562ccb96b49aade803328e0fe5d1490594f5` |

All 16 `_summary.json` hashes equal the `sha256` values of the 16 rows in `public/data/eval-scorecard.json` (artifact SHA-256 `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab`). [recomputed]

## Appendix: how the recomputed figures were produced

Read-only scripts run with `/home/ubuntu/repos/contabench/.venv/bin/python` and `PYTHONDONTWRITEBYTECODE=1`, outside both repositories. They (a) regenerate each split with `generate_full_split(split, n_per_family=100)` and apply the CLI's first-10 subset; (b) rebuild each prompt with `build_arm_prompt` and hash it with `prompt_sha256`; (c) take the last row per `task_id` in each `.jsonl`, join the usage row with the same (`task_id`, `prompt_sha256`); (d) recount hits with `ACCURACY_TOLERANCE_BRL`; (e) for each commit touching a run file, read that commit's copy with `git show` and note the first commit containing each scored row. The scripts are not committed (they sit outside this lane's writable files); the procedure above is sufficient to rewrite them.
