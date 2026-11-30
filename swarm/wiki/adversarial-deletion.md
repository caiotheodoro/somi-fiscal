# adversarial-deletion

Lane: research. Files written: `validation/adversarial-deletion.md` (full argument, evidence, cut list) and this page. Nothing else touched; no commits, installs, or artifact regeneration. Inspection ~06:59–07:10 UTC, 2026-11-30.

## Bottom line

The plan survives as a static, labelled 5-preset × 9-year transition table with citations and a recorded model replay. NF-e upload has no engine behind it and should be deleted; Scenario Lab should stay hidden. Three claims in the current copy and artifacts do not hold as written: the per-row "Conferido com Receita" label, "engine truth" in the duel where credits are involved, and "A IA explica".

## Verified facts (file or command in this session)

- Artifact hashes match `public/data/artifact-manifest.json` (5/5): presets `3fafe4eb…756a`, evidence `87087283…0c64`, eval-scorecard `ac719566…54ab`, duel-replay `ac18257d…6e3e`, scenario-vectors `b6c820e9…e97`.
- Vendored `schema.py` `5ab394d0…`, `rules/registry.py` `1f5bc005…`, `rules/transition.py` `bd5fdb93…` are byte-identical to `contabench` at HEAD `9a708df74f5916ffdaad70efc75fec8c1f17c503`. They import `contabench.*` and need `pydantic`; they do not run from `engine/contabench_vendored/`.
- Receipt `rfb_diff_fuzz_receipt.json` `03c97650…b50adc`: 10,000 vectors, 9,897 compared, 0 discrepancies, 103 rejected by RFB input rules (REG-011: 69, REG-013: 34).
- All fuzz vectors are goods, `lucro_real`, legacy rate 0.00, years 2026–2033; for 2027+ the fuzzer sends our rates to RFB (`rfb_diff_fuzz.py` L162, L288–341).
- `export_static_data.py` stamps "Conferido com Receita" on 45/45 preset rows; 13 of them are 2025 or export rows that the receipt cannot cover; no preset has an NCM, so none was compared.
- `evidence.json → rfb_receipt.not_covered` is hand-typed in the exporter; it omits the receipt's "art. 348 cash waiver".
- Engine nets one pooled credit against legacy + CBS + IBS + IS (`transition.py`, `net_cash_payable`). The repo corpus (`data/statutes/corpus.json` `5b1781ca…`, LC 214 art. 47 § 1º I and art. 27 I) says IBS and CBS credits are segregated.
- Duel `dev_T6_0002`: ISS 3981.68, CBS/IBS 0.00, credit 6760.00, truth 0.00; closed-book answer 3981.68 scored wrong. `dev_T6_0005` has the same shape.
- Duel `dev_T6_0008` closed-book is a cut-off (`finish_reason: length`, 32,000 reasoning tokens in the upstream usage file); the replay artifact shows only `parsed_ok: false` and empty text.
- `src/lib/data.ts` `brl(null)` returns "R$ 0,00"; 4 of 12 replay items have truth 0.00.
- Recorded `prompt_sha256` covers system prompt + arm prompt; SHA-256 of shipped `prompt_pt` matches neither side (0/4). The statute-arm prompt is not in the artifact.
- Scorecard: n = 110 per row across all benchmark families; `exact_accuracy` has a R$ 0.05 tolerance; `list_cost_usd` sums 292 usage rows for 110 items; glm rows have 51 and 26 unparseable (50 and 22 token-budget).
- `industria-moveis` 2025/2026: IPI is inside `legacy_tax_brl` with no proof step or citation. `bebida-acucarada` 2025: net + highlighted = 67,190.76, `total_invoice_brl` = 67,190.75.
- IS rates and the 26.5% schedule (`mf_nota_tecnica_est_26_5`) are typed in `schema.py` L104–128 with no entry in `DATA_SOURCES.md`. `DECISIONS.md` D009 calls the IBS 2029–2032 factors a benchmark assumption; `presets.json` shows them under an LC 214 citation.
- `recoverable_credit_brl` is 0.00 in all 45 preset rows, so `net_cash_payable_brl` is a gross debit.
- `git ls-files` = `README.md` only. Contract `frozen_at` (09:55 UTC) is later than the review clock (07:03 UTC).
- No `vitest.config.*`, no `playwright.config.*`, no `api/`; `scripts/compliance` is not in `npm run validate`. `tests/e2e/chaos.spec.ts` has `test.skip` at L450, L469, L637.

## Measurements

- Original float `scenarioMath.ts` vs exact half-even: 533 / 400,000 seeded inputs differ by one centavo; two counterexamples confirmed with Python `Decimal` (e.g. 19703.04 × 0.2492, 55 days: 135.03 vs 135.02). The file was replaced during the review (now `bd0c0449…`, BigInt half-even); I did not re-measure the new one.
- JSONL duplication: up to 5 records per task; last-record unparseable count equals the summary in 16/16 run files.
- Replay tally: closed-book 3 exact / 8 wrong / 1 cut-off; with statute 10 exact / 1 off by 0.01 / 1 off by 939.30 (a legacy-tax convention).

## Conjectures (unverified)

- "Cesta" is a zero-rate regime and 60% is a separate list, so the preset label fuses two regimes (memory of LC 214 arts. 125/135).
- A Senate resolution for the 2027 CBS reference rate may already exist; the Ministry's later estimates exceeded 26.5%.
- LC 227/2026 may have amended cited LC 214 articles.
- ISS offers no credit mechanism for an IBS/CBS credit to offset.
- vitest's default glob will collect the Playwright spec files and fail them.
- Event rules may restrict the pre-existing engine (commits dated ≤ 2026-11-27 vs "post-event-origin" in `PROVENANCE.md`).

## Dead ends

- Live RFB fuzz not re-run; `engine_sha256` `7ebabc4a…` not recomputed (system Python has no `pydantic`).
- Exporter not re-run: it writes `public/data`, outside ownership. Byte-identical regeneration is untested.
- No primary-source legal fetch in this lane.
- `npm run validate` not run while other lanes were writing.

## Integration risks

- Thirty lanes restating the receipt is one piece of evidence, not thirty. Conferences read reports, not code.
- Scenario Lab cross-check now passes; that verifies multiplication, not the premise. Keep it hidden.
- `human_signoff_card` (Layer 0) has no lane. Contract ownership paths (`docs/legal-review.md`, `public/data/proofs.json`, `api/oracle/**`) match no lane. `docs/video` and `scripts/compliance` each have two writers.
- `tsconfig.json` includes `**/*.ts`: one lane's type error reddens the whole gate.
- Proof edges are inferred by value equality (`src/modules/proof-dag/model.ts`); keep them off by default.

## Cut list (detail in `validation/adversarial-deletion.md` §1)

1. Delete NF-e upload. 2. Hide Scenario Lab. 3. Drop or annotate duel items 0002, 0005, 0008, TRAJ×2. 4. Move "Conferido com Receita" from rows to one method card with the receipt's own `not_covered`. 5. Hide the Imposto Seletivo preset. 6. Relabel the cash column as a debit without credits. 7. Hide the baseline measurement card. 8. Hide cost/EFL/ECE columns; rename "exact". 9. Say "passos da prova". 10. Rewrite the README tagline. 11. One video script. 12. Call the vendored engine a reference copy.
