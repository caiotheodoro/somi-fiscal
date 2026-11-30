# Video script — variant C: "Don't trust the narrator. Check the receipt."

Angle: deterministic oracle → proof-DAG → Receita Federal differential receipt → recorded replay.
Target length: 2:50 (hard cap 3:00). Narration ≈ 420 words at ~150 wpm.
Narration language: English; on-screen product strings stay in PT-BR exactly as they appear in the artifacts.
Shot list and capture instructions: `docs/video/storyboard.md`.
Mechanical check of every number below: `python3 docs/video/check_script_c_claims.py` (stdlib only, read-only).

## Rules for whoever records this

1. Every number spoken or shown comes from the claim ledger at the bottom. If an artifact is regenerated and a hash changes, rerun the checker and re-record the affected line; never patch a number by hand.
2. Do not say or show: a split-payment start date or countdown; payment interception as something that happens today; a 75% penalty per invoice; any 2027+ rate as "the rate"; "every centavo verified"; any latency or accuracy figure not in the ledger.
3. Post-2026 amounts are always introduced with "under the estimated schedule". The on-screen label is `Alíquota estimada`.
4. "Checked against Receita" always means the CBS/IBS/IS arithmetic of the engine on the fuzz vectors in the receipt, not the legacy taxes and not the preset rows themselves.
5. The UI did not exist when this script was written (`src/app/` was empty). Every UI beat has a terminal fallback in the storyboard that shows the same data straight from `public/data/*.json`.

## Script

| # | Time | Narration (VO) | On screen |
|---|------|----------------|-----------|
| C1 | 0:00–0:14 | "Brazil is replacing five consumption taxes with two, in steps, from 2026 to 2033. Ask a language model what one invoice owes in 2029 and you get a confident number. This video is about how you would know whether it is right." | Title card. Then the replay card for `dev_T6_0006` with the model's closed-book answer and confidence `0.88` visible, engine answer still hidden. |
| C2 | 0:14–0:34 | "Somi Fiscal does not ask a model. The amounts come from one deterministic engine, contabench, pinned at commit 9a708df. Same facts, same date, same rate table: same output. We re-ran the engine over all forty-five preset rows and got the committed artifact back, value for value, proof for proof." | Preset `Indústria de móveis — venda B2B`, R$ 100.000,00. Year slider 2025→2033. Footer chip: `contabench @ 9a708df`. Cut to terminal: replay check printing `rows 45 mismatch 0`. |
| C3 | 0:34–1:02 | "Stop on 2029. Every amount is a node in a proof graph, and every node carries its citation. ADCT article 128 steps ICMS down from eighteen to sixteen point two percent. Complementary Law 87 puts ICMS inside its own base: R$ 19,331.74. Complementary Law 214, article 12, puts CBS and IBS outside it: R$ 8,800.00 and R$ 1,770.00 under the estimated schedule. Three nodes, R$ 29,901.74. Nothing on this row is unexplained." | 2029 row. Proof panel opens; nodes light in order: `EC132_ADCT128_STEPDOWN_2029_2032` → `LC87_ART13_ICMS_POR_DENTRO` → `LC214_ART12_POR_FORA`. Sum line: 19.331,74 + 8.800,00 + 1.770,00 = 29.901,74. |
| C4 | 1:02–1:18 | "The rates after 2026 are not law yet. They are an official estimate, passed into the engine as data and labeled as an estimate on every row. Change the table and the proof changes with it." | Coverage chips on the row: `Conferido com Receita` · `Modelo próprio` · `Alíquota estimada`. Rate-schedule drawer: `mf_nota_tecnica_est_26_5`, label `official_baseline_est`. |
| C5 | 1:18–1:50 | "Why believe the arithmetic? Receita Federal publishes its own calculator. We ran ten thousand seeded operations through both. Receita accepted 9,897. On five published fields, at zero tolerance, the two disagreed zero times. Then we broke our own engine on purpose, rounding half-up instead of half-even, and the same harness caught it eleven times in 986. A check that cannot fail is not a check." | Evidence card from `evidence.json`: `live_rfb`, RFB commit `f1eebd7c…`, DB `V0073`, seed 11, 10 000 → 9 897 → 0. Fields: vBC, vIS, vCBS, vIBS, pRedAliq. Then negative control: 1 000 → 986 → 11. Receipt sha256 prefix `03c97650…`. |
| C6 | 1:50–2:04 | "What that receipt does not cover is on screen too: the legacy taxes, ISS place of supply, credits, Simples, and whether the estimated rates turn out to be right. Those rows say 'own model', not 'checked'." | `not_covered` list from `evidence.json`, full, unabridged. Scope note from the row coverage. |
| C7 | 2:04–2:36 | "Now the model. These are recorded runs, not live calls. Same invoice, 2026. The engine says R$ 22,004.17. Closed book, the model says R$ 23,972.51. Hand it the statute text and it lands on the centavo. Not always: on the next card it has the statute, reports ninety-five percent confidence, and is off by R$ 939.30. On another, its closed-book answer does not parse, and we score that as wrong rather than repair it. Across twelve recorded cards: three exact closed book, ten exact with the statute." | Replay banner: `real_recorded_replay_runs_not_live`, model `opencode-go/deepseek-v4.1-flash`. Card `dev_T6_0006` three columns: motor / sem lei / com lei. Then `dev_T6_0000` (erro 939,30; confiança 0,95). Then `dev_T6_0008` (`parsed_ok: false`). Tally strip 3/12 · 10/12. |
| C8 | 2:36–2:50 | "These are pilot rows on development data, not a confirmed benchmark, and the weak rows are published next to the strong ones. The model explains. The engine calculates. And the hash of every file you just saw is in the manifest." | Scorecard table with status `pilot_dev_val_only_not_test_frozen` and the warning line. End card: `public/data/artifact-manifest.json` with the five sha256 prefixes. |

## Optional 12-second insert (only if the Scenario Lab ships)

Place between C6 and C7; drop C8's first sentence to hold 3:00.

- VO: "One more surface is a what-if, and it says so. Split payment is in the law, articles 31 to 35, but it depends on a joint act that sets how and when. So this panel only does cash-timing arithmetic on inputs you choose."
- On screen: the `warning` string from `public/data/scenario-vectors.json`, verbatim, above the inputs. No dates, no countdown, no claim about how payments are processed today.

## Cut-downs

- 90 s: C1, C3, C5, C7 (drop the `dev_T6_0008` sentence), last two sentences of C8.
- 60 s: C3 (from "Every amount"), C5 (through "zero times"), C7 (through "on the centavo"), "The model explains. The engine calculates."

## Lines that were considered and rejected

| Rejected line | Why |
|---|---|
| "Every centavo verified against Receita." | Forbidden by `contracts/release-contract.json`; the receipt covers five CBS/IBS/IS fields on fuzz vectors and excludes legacy taxes. |
| "The engine is 100% accurate." | `oracle_engine` scores 1.0 in `evidence.json` because it defines the ground truth. Circular; not evidence. |
| "Models get it wrong half the time." | The dev closed-book row is 0.5182 exact on n=110, one model, one seed, pilot status. Shown on screen in C8 with its status; not generalized in VO. |
| Using the 2025 or 2026 `industria-moveis` row for the proof walk-through | The three proof nodes on those rows sum to 34,381.51 against a legacy total of 47,483.71. The 13,102.20 remainder is IPI, computed in `transition.py` line 202 with no proof node. Saying "every number has a node" over that row would be false. |
| Using `dev_T6_0002` as the hero replay card (largest visible gap) | Its proof graph shows the rule id `LC214_ART47_SPLIT_PAYMENT_CREDIT`. A rule id with "split payment" in it, on screen without context, invites the reading we are barred from. |
| "In 2027 CBS is 8.7%." | Estimated schedule, not settled law. |

## Claim ledger

All paths are relative to `/home/ubuntu/repos/somi-fiscal` unless prefixed `contabench/`. Hashes are sha256 of the file as inspected on the orchestrator VM; the manifest at `public/data/artifact-manifest.json` (sha256 `a795efbf…5ebcf7`, `generated_at_utc` 2026-11-30T06:54:49Z) lists the same five artifact hashes.

| Beat | Claim | Source | Field |
|---|---|---|---|
| C2 | Engine commit `9a708df74f5916ffdaad70efc75fec8c1f17c503` | `public/data/presets.json` sha256 `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` | `engine.commit`; equals `git rev-parse HEAD` in `contabench/` |
| C2 | 45 rows (5 presets × 9 years) reproduce from the engine | same file | Re-ran `evaluate_transition(facts, date(year,6,15), OFFICIAL_BASELINE_SCHEDULE)` and compared `answer` and `proof_dag` for every row: 45 rows, 0 mismatches, two processes, same digest |
| C3 | 2029 row: 0.18 → 0.162000; 19,331.74; 8,800.00; 1,770.00; 29,901.74 | same file | `presets[id=industria-moveis].rows[year=2029].proof_dag[*]` and `.answer.{legacy_tax_brl,cbs_highlighted_brl,ibs_highlighted_brl,highlighted_tax_brl}` |
| C3 | Citations: EC 132/2023 ADCT art. 128; LC 87/1996 art. 13 § 1º, I; LC 214/2025 art. 12 § 2º | same file | `proof_dag[*].citation` |
| C4 | Labels and schedule id | same file | `rows[*].coverage`, `rate_schedule.{schedule_id,label}` |
| C5 | 10,000 / 9,897 / 0; tolerance 0.00; seed 11; five fields; RFB commit `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4`; DB V0073 | `public/data/evidence.json` sha256 `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64` | `rfb_receipt.*` |
| C5 | Negative control 1,000 / 986 / 11, half-up vs half-even | same file | `rfb_receipt.negative_control` |
| C5 | Receipt hash `03c97650333e5f53286f9cb25f922376cdd321af258a8bae17ec7aef55b50adc` | same file | `rfb_receipt.sha256`; equals sha256 of `contabench/data/manifests/rfb_diff_fuzz_receipt.json` |
| C6 | Not-covered list | same file | `rfb_receipt.not_covered` (see the report: the upstream receipt also lists the art. 348 cash waiver, which this list omits) |
| C5 | "Receita accepted 9,897" (103 rejected as inconsistent input: 69 REG-011 + 34 REG-013) | `contabench/data/manifests/rfb_diff_fuzz_receipt.json` sha256 `03c97650…50adc` | `rfb_rejected`; not carried into `evidence.json`, so show only 10 000 → 9 897 on screen |
| C5 | Receipt belongs to the current engine | same upstream file | `engine_sha256` `7ebabc4a…993b` equals `engine_fingerprint()` recomputed from `contabench/` at `9a708df` |
| C1 | "five consumption taxes with two … 2026 to 2033" | none | Background statement, not artifact-backed. Operator confirms or cuts to "Brazil's consumption taxes change in steps through 2033." |
| C7 | Recorded, not live; model id | `public/data/duel-replay.json` sha256 `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` | `status`, `model_id` |
| C7 | `dev_T6_0006`: 22,004.17 / 23,972.51 / 22,004.17; closed-book confidence 0.88 | same file | `examples[task_id=dev_T6_0006].{ground_truth.primary_tax_brl, closed_book.predicted_tax_brl, oracle_statute.predicted_tax_brl, closed_book.confidence}` |
| C7 | `dev_T6_0000`: with statute, error 939.30, confidence 0.95 | same file | `examples[task_id=dev_T6_0000].oracle_statute.{error_brl,confidence}` |
| C7 | `dev_T6_0008`: closed book unparseable | same file | `examples[task_id=dev_T6_0008].closed_book.parsed_ok == false` |
| C7 | 3 of 12 exact closed book; 10 of 12 exact with statute | same file | count of `error_brl == "0.00"` per arm over `examples` |
| C8 | Pilot status and warning text; 16 rows | `public/data/eval-scorecard.json` sha256 `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` | `status`, `warning`, `rows`; each row's `sha256` matches its `contabench/results/llm_runs/*_summary.json` (16 of 16) |
| Insert | Warning string | `public/data/scenario-vectors.json` sha256 `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` | `warning` |
| Insert | "arts. 31–35 … depends on a joint act" | `README.md` split-payment framing paragraph | Legal wording is the repo's own; not independently checked against the statute text in this lane |

Unverified in this lane: any UI label, layout, route or selector (no UI existed); the legal correctness of the citations themselves; whether the 12 replay cards are representative of the 110-item run (they are the first 12 T6/T7 items in generation order, per `scripts/export_static_data.py` `export_replay`, not a random sample).
