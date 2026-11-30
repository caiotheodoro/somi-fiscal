# ux-tax-product-research

Lane kind: research. Output: `validation/ux-evidence-review.md` (full detail, tables, layout spec). No code, no other files touched.

## Verified facts (recomputed from artifacts this session)

- All five `public/data/*.json` hashes match `public/data/artifact-manifest.json` (sha256 `a795efbf…cebf7`). Presets `3fafe4eb…756a`, evidence `87087283…0c64`, scorecard `ac719566…a54ab`, duel `ac18257d…6e3e`, scenario vectors `b6c820e9…e97`.
- `evidence.json` receipt hash `03c97650…0adc` and measurement-card hash `82e71949…a205` equal the sha256 of the upstream files in `contabench` at HEAD `9a708df74f59…c503`. Vendored engine files hash-match upstream.
- `presets.json`: 5 presets × 9 years = 45 rows. `legacy + CBS + IBS + IS = highlighted_tax_brl` holds in 45/45.
- `net_price + highlighted_tax = total_invoice_brl` fails by 0.01 in 2 rows: `bebida-acucarada` 2025 and 2026.
- `highlighted_tax_brl ≠ net_cash_payable_brl` only in the 2026 row of the four taxed presets (art. 348 waiver).
- Legacy share of displayed tax (not Receita-checked): 100% in 2025, 94.3–98.5% in 2026, 16.3–86.2% across 2027–2032, 0% in 2033.
- `coverage.cbs_ibs_is_arithmetic = "Conferido com Receita"` is on all 45 rows, including rows where CBS/IBS/IS are all zero.
- Upstream receipt `not_covered` includes "art. 348 cash waiver"; `evidence.json` and `coverage.scope_note` omit it. `evidence.json` also omits 103 rejected vectors and `engine_sha256`.
- `proof_dag`: 1–5 steps per preset row, 13 distinct rule ids, `output` is a BRL string, a ratio string, or a dict; no step-to-answer-field pointer. No scalar step output equals any non-zero `highlighted`, `cbs` or `ibs` value.
- `eval-scorecard.json`: 16 rows, n = 110 each, `abstain_rate` 0.0 in all. deepseek exact accuracy 0.4727–0.5182 closed-book, 0.8818–0.9091 with statute (6 runs each). glm closed-book: 51/110 unparseable.
- `duel-replay.json`: 12 examples; closed-book 3 exact, 1 unparseable with null fields (`dev_T6_0008`), 6 wrong at confidence ≥ 0.85; statute arm 10 exact. Three rate schedules appear in prompts (`cf_senate_28_0` ×6, `cf_senate_24_5` ×4, `mf_nota_tecnica_est_26_5` ×2); presets use only the last.
- 7/12 duel proofs contain `LC214_ART47_SPLIT_PAYMENT_CREDIT` or `LC214_ART57_PERSONAL_CONSUMPTION`.
- `recoverable_credit_brl` and `pis_cofins_compensation_2026_brl` are 0.00 in 45/45 preset rows.
- WCAG 2.2 SC 2.5.8 (24×24 px, AA), SC 2.5.5 (44×44 px) and SC 1.4.10 (320 px reflow, data tables excepted) confirmed against w3.org Understanding pages.

## Recommendation (short form)

One page, one column, six blocks in this order: Operação → Linha do tempo → Resultado do ano → Prova → IA × motor → Evidência e limites.
- The nine stacked bars are the year selector. No separate slider.
- Headline is `highlighted_tax_brl`; badges go on component lines, not on the total.
- 2026 gets one extra "Caixa a recolher" line; no other year does.
- Proof is a citation-first ordered list, no graph.
- Duel is replay-first, opens on `dev_T6_0002` or `dev_T6_0007`, shows the schedule label and the statute arm's misses.
- "Not covered" list has the same weight as the pass line; negative control shown.

## Measurements

| Quantity | Value | Basis |
|---|---|---|
| Year bar width at 360 px / 320 px viewport | ≈36 px / 32 px | (viewport − 32) / 9, arithmetic |
| Longest formatted BRL value | 13 chars | `presets.json` |
| Longest citation / rule id / preset label | 121 / 32 / 35 chars | `presets.json` |
| Longest raw model text | 1,190 chars | `duel-replay.json` |

## Conjectures (not tested)

- Bars-as-selector will be understood without instruction. No user test, no rendered page.
- Opening the duel on a confident wrong answer communicates the product thesis faster than the scorecard table.
- The 0.01 mismatch comes from summing unrounded components upstream. I did not trace it in `transition.py`.

## Dead ends

- Browser measurement: `src/app/` and `src/components/` were empty at inspection, so nothing could be rendered.
- Tried to map each proof step to an answer field by value equality; it does not work (see verified facts), so a per-line citation link cannot be derived UI-side.
- Comparing floor baselines (n = 850) with model rows (n = 110): populations differ; left as "do not chart together".

## Integration risks

1. `brl(null)` in `src/lib/data.ts` returns "R$ 0,00"; the null duel prediction would display as a zero.
2. Row-level coverage label invites a row-level "Conferido com Receita" badge (overclaim; forbidden-claim adjacent: `every_centavo_verified_outside_actual_rfb_receipt`).
3. `evidence.json` under-reports the receipt's exclusions (art. 348 waiver, 103 rejections).
4. One-centavo total mismatch is visible if `total_invoice_brl` is shown.
5. Raw `…SPLIT_PAYMENT_CREDIT` id beside a 2027+ date can read as split payment in force.
6. `README.md` line 5 says the calculation is checked against Receita without limiting it to CBS/IBS/IS.
7. `src/modules/scenario-lab/scenarioMath.ts` uses binary floats; must pass all five vectors before promotion.

## Not verified

- Whether the receipt's `engine_sha256` still binds at `9a708df` (upstream test not run).
- Legal accuracy of citations.
- Anything about rendered appearance.
