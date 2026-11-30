# artifact-eval-upgrade — report

Lane: implementation. Wrote only `scripts/export_static_data.py`, `public/data/*.json`, this file.
Engine: `caiotheodoro/contabench@9a708df74f5916ffdaad70efc75fec8c1f17c503` (unchanged, read-only).
Regenerated with `/home/ubuntu/repos/contabench/.venv/bin/python scripts/export_static_data.py` (run twice; all data files byte-identical, only the manifest timestamp differs).

## Artifact hashes (sha256, after regeneration)

| File | sha256 | raw B | gzip-9 B | Changed |
|---|---|---:|---:|---|
| `public/data/duel-replay.json` | `7ad8a1d986216e996c5d20637f3956357d78c95a1b50e41efd8bb75af14efdd6` | 182631 | 21215 | yes (was `ac18257d…`) |
| `public/data/eval-scorecard.json` | `de4262c00006c26c942d7f9283cb823f4ac99197c8a57bb4f5e03ccece89c38e` | 30738 | 5273 | yes (was `ac719566…`) |
| `public/data/prompt-materials.json` | `64dba5c283f201d80b24598ad648bcd718ee2263075a249a82c942d6d71faee8` | 51739 | 13873 | new |
| `public/data/evidence.json` | `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e` | 3841 | 1398 | no |
| `public/data/presets.json` | `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15` | 104434 | 5497 | no |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` | 2425 | 487 | no |
| `public/data/artifact-manifest.json` | `195f85e8f27c1c0d86233532822a5c99c3729c3359ab87a32de59c6205ecad84` | — | — | yes (timestamp-dependent; changes on every export) |

Five first-paint artifacts: gzip total 33870 B by my measure / 34687 B by `static_fallback_check.py` (budget 40000; per-file 25000 — duel-replay at 21215 has ~3.8 kB headroom). `engine/` is untouched (`git status engine` clean). These hashes differ from production; production must be redeployed and `submission/` hash lists refreshed.

## Verified facts

1. **`exact_accuracy` is not centavo-exact.** `contabench/src/contabench/eval/loss.py`: `ACCURACY_TOLERANCE_BRL = Decimal("0.05")` (l.375); hit = `abs(pred - truth) <= 0.05` (l.446); `centavo_hits` requires equality. Every one of the 16 summaries carries `audit_strict.accuracy_tolerance_brl == "0.05"` (exporter now aborts otherwise). Duel run: dev closed-book centavo 0.4636 vs tolerance 0.5182; dev statute-text 0.7545 vs 0.8818.
2. **Prompt hashes are reproducible.** `api_runner.py` l.101: `sha256(SYSTEM_PROMPT + "\x00" + user_prompt)`; arm1b user prompt = `ORACLE_HEADER + "\n" + oracle_context(family) + "\n\nCASO:\n" + prompt_pt` (l.117–121). With `generate_full_split("dev", n_per_family=100)` all 110/110 scored answers per arm match their rebuilt hash. T6 and T7 share one oracle context (46393 chars, 48346 UTF-8 bytes). An independent stdlib-only recompute from the two shipped JSON files matched 32/32 displayed hashes.
3. **No run timestamps exist upstream.** Answer rows have keys task_id, arm, model_id, seed, prompt_variant, parsed_ok, abstained, predicted_*, cited_rule_ids, confidence, raw_text, prompt_sha256; usage rows have task_id, prompt_sha256, finish_reason, prompt/completion/reasoning tokens, list_cost_usd, attempts. No date anywhere. File mtimes are checkout time. Only git author dates of the raw files are recoverable (duel closed-book file: first commit 2026-11-25T14:11:04-03:00, last 2026-11-27T06:51:21-03:00; statute-text: last 2026-11-27T16:13:06-03:00). `DECISIONS.md` D021 says answers were resumed across days.
4. **Answer files are append-only caches**: 292 / 332 rows for 110 scored items (dev closed-book / statute-text); last row per task is the scored one and matches the current prompt hash.
5. **`dev_T6_0008` closed-book**: `finish_reason = "length"`, `completion_tokens = 32000` (= `max_tokens`), empty `raw_text`, unparseable. Its statute-text side is centavo-exact.
6. **Credit hypothesis in the engine** (`rules/transition.py` l.341–390): net cash = legacy + CBS + IBS + IS − `recoverable_credit`, floored at zero, per single operation; the credit is one unsegregated amount from the prompt fact `prior_stage_tax_paid_brl`. The prompt's ALVO states this as a benchmark hypothesis. The oracle corpus's own art. 47 § 1º I text requires segregated IBS/CBS appropriation. `dev_T6_0002`: IBS/CBS 0.00, legacy 3981.68, credit 6760.00 → engine 0.00 (credit consumes legacy tax, excess dropped). `dev_T6_0005`: every component 0.00 before credit. `dev_T6_0003`: credit 55.60 against IBS/CBS 0.00.
7. Upstream itself labels export trajectories `is_null_flip_control` (15 of the 50 pilot T7 items).

## What changed

### `scripts/export_static_data.py`
- `export_eval_scorecard`: schema 1.1.0. New top-level `primary_metric: "centavo_accuracy"`, `metric_definitions` (centavo = primary; `exact_accuracy` = "secondary_looser_tolerance", R$ 0.05, with upstream rationale), `run_dates`, `caveats`. New row fields: `accuracy_within_tolerance` (same value as `exact_accuracy`, honest name), `accuracy_tolerance_brl`, `max_tokens`, `limit_per_family`, `n_usage_rows`, `raw_artifact`/`raw_sha256`, `usage_artifact`/`usage_sha256`, `run_date: null`, `run_date_status: "not_recorded_upstream"`, `raw_git_first_commit(_at)`, `raw_git_last_commit(_at)`, `raw_git_n_commits`. All previous keys kept.
- `export_replay`: schema 1.1.0. Outcome-independent display rule: all 10 pilot T6 items + all five dates of the first non-control trajectory (`dev_TRAJ_0001`) + first date of the first null-flip control (`dev_TRAJ_0000_2025`) = 16 examples (was: first 12 positional, incl. two zero export rows). Per example `curation {tier, flags, notes_pt, reviewed_by_tax_professional:false, upstream_subtask, upstream_cluster_id}`. Per side: `arm`, `centavo_exact`, `within_tolerance`, `finish_reason`, `prompt_tokens`, `completion_tokens`, `reasoning_tokens`, `attempts`, `usage_row_found`, `raw_text_truncated_for_display`. Top level: `primary_metric`, `metric_note`, `accuracy_tolerance_brl`, `run_dates`, `source_runs` (raw/usage/summary paths + sha256 + git bounds + max_tokens), `prompt_reproduction`, `curation` (rule, tier/flag definitions, full-pool tally over all 60 T6/T7 pilot items, displayed tally, tally by tier, disclaimer).
- New `prompt-materials.json`: system prompt, oracle header, the oracle statute context keyed by its sha256, family→context map, hash recipe, statute corpus sha256, limits. Pinned under manifest key `supplementary_artifacts` (not `artifacts`).
- Hard gates, no fallback: export aborts if tolerance ≠ 0.05, if centavo > tolerance accuracy, if a pool item lacks a recorded answer, or if any displayed `prompt_sha256` cannot be rebuilt from the shipped materials alone.
- `error_brl` stays signed (prediction − engine), as before.

### Displayed examples (16)

| Tier | n | Items | closed-book centavo-exact / wrong / unparseable | statute-text centavo-exact / within R$0.05 only / wrong |
|---|---:|---|---|---|
| primary | 9 | T6_0000, 0004, 0006, 0007; TRAJ_0001 ×5 | 1 / 8 / 0 | 7 / 1 (T6_0007, +0.01) / 1 (T6_0000, +939.30) |
| contestable_premise | 6 | T6_0001, 0002, 0003, 0005, 0008, 0009 | 1 / 4 / 1 | 6 / 0 / 0 |
| low_information | 1 | TRAJ_0000_2025 | 1 / 0 / 0 | 1 / 0 / 0 |

Full pool (60 items, not displayed in full): closed-book 22 centavo-exact, 5 within tolerance only, 31 wrong, 2 unparseable; statute-text 43 / 13 / 4 / 0.

## Inferences (not verified)

- The "contestable" label is a mechanical reading (credit netted per operation, unsegregated, sometimes larger than IBS+CBS). Whether the benchmark hypothesis is legally defensible was not assessed here; `reviewed_by_tax_professional` is false everywhere. Defer to the legal-credit-review lane.
- Git commit dates bound collection from above; the true call times may be earlier by hours or days.

## Dead ends

- Run dates: no timestamp in any raw, usage or summary file; nothing to recover beyond git bounds. `run_date` is null by design.
- Embedding the 48 kB statute context inside `duel-replay.json` would break the 25 kB per-file gzip budget; it lives in the separate file instead.
- Hash reproduction for scorecard rows other than the duel run (val_cal, variants 1–2, other models) is not shipped: no per-item prompts for those in the product.

## Integration risks / actions for the orchestrator

1. **`tests/unit/artifactSchemas.test.ts` now fails 5 tests (52 pass)** — outside my ownership. Needed edits:
   - `EVAL_ROW_KEYS`, scorecard top-level key list, and `schema_version` `"1.0.0"` → `"1.1.0"` for scorecard and duel ("is labelled as a non-confirmatory pilot", "rows have the exact key set…", "is labelled as a recorded replay…").
   - Duel example key list (+`curation`) and `DUEL_SIDE_KEYS` (+ the 10 new side fields).
   - "both sides are recorded verbatim…": the test asserts `error_brl >= 0` and `== |predicted − truth|`, but the artifact has always been signed (and `src/modules/duel/duelMath.ts` requires signed). `dev_TRAJ_0001_2025` closed-book is now `-12.37`. Fix the test to compare signed values.
   - Suggested additions: assert `primary_metric`, `centavo_accuracy <= exact_accuracy`, `supplementary_artifacts` hash, and a hash-recompute test from `prompt-materials.json`.
2. `scripts/compliance/static_fallback_check.py` emits one new WARN `manifest.unlisted: ['prompt-materials.json']` because it only reads `artifacts`; teach it `supplementary_artifacts` or accept the warning. Putting the file under `artifacts` instead would break the "exactly five" test.
3. `src/lib/types.ts` (`EvalRow`, `DuelSide`, `DuelExample`, `DuelReplay`, `EvalScorecard`) does not declare the new fields; additions are a superset, so existing code compiles.
4. `src/components/core/ProductApp.tsx` l.105 still renders `pct(row.exact_accuracy)` as the pilot hit rate. It must switch to `centavo_accuracy` and label `exact_accuracy` as "tolerância de R$ 0,05".
5. `src/components/evidence/CaveatCard.tsx` l.107 prints the example count (now 16). `tests/e2e/golden-path.spec.ts` l.608–624 strips a leading `-` from `error_brl`, so signed values should be fine; e2e was not run by this lane.
6. `prompt-materials.json` publishes the system prompt, oracle header and 48 kB of compiled statute context from the private contabench repo. Statute text is public law; the prompt scaffolding is the owner's. Confirm the owner grant covers it (PROVENANCE.md is not mine to edit).
7. Docs that quote old hashes, "12 examples", or accuracy figures (`evals/curation-notes.md`, `validation/evidence-audit.md`, `submission/*`, `submission/verify_hashes.py`) need refreshing; the manifest hash changes on every export.
8. Not run by this lane: `npm run validate`, build, e2e. Run: targeted vitest (57 tests, 5 failing as listed) and `static_fallback_check.py` (0 FAIL).

## Unchanged caveats that must stay visible

RFB receipt scope and `not_covered` list (`evidence.json` untouched); pilot/dev/val_cal only; `test_frozen` never scored; token budget not matched across models; replay is recorded, not live; post-2026 rates are estimates; split payment is not presented as in force (the art. 47 notes say so explicitly).
