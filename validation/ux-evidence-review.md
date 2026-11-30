# UX evidence review — Somi Fiscal

Lane: `ux-tax-product-research` (research only, no code). Date of inspection: 2026-11-30.
Scope: the simplest information hierarchy and mobile layout that lets a judge trust the 2025→2033 simulator in under three minutes, derived from the shipped artifacts rather than from taste.

Every number below was recomputed from the files listed in §1 during this review. Product copy must read them from the artifacts at runtime, not from this document.

## 1. Inputs inspected

| File | sha256 | Check |
|---|---|---|
| `public/data/presets.json` | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` | matches `public/data/artifact-manifest.json` |
| `public/data/evidence.json` | `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64` | matches manifest |
| `public/data/eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` | matches manifest |
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` | matches manifest |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` | matches manifest |
| `public/data/artifact-manifest.json` | `a795efbfe713e55187ddd8cb77b7c549792b02170eb05c89a2b8fe365b5ebcf7` | — |
| `contabench/data/manifests/rfb_diff_fuzz_receipt.json` | `03c97650333e5f53286f9cb25f922376cdd321af258a8bae17ec7aef55b50adc` | equals `evidence.json › rfb_receipt.sha256` |
| `contabench/MEASUREMENT_CARD.json` | `82e719491501d19f531c8a07c5be8e091c36c10cfdcd5bff543cad1b57fba205` | equals `evidence.json › baseline_measurement_card.sha256` |

Also read: `contracts/release-contract.json`, `docs/SHARPENED-BRIEF.md`, `README.md`, `PROVENANCE.md`, `src/lib/types.ts`, `src/lib/data.ts`, `scripts/export_static_data.py`, `contabench/DECISIONS.md` (D004).
`contabench` HEAD is `9a708df74f5916ffdaad70efc75fec8c1f17c503`; the three vendored engine files under `engine/contabench_vendored/` hash-match their upstream sources.
At inspection time `src/app/` and `src/components/` were empty, so nothing here was tested in a browser.

## 2. Findings that change the design

Ordered by how badly a judge could be misled. F1–F4 are data or wording issues the UI cannot paper over.

### F1. A row-level "Conferido com Receita" badge would overclaim

`presets.json` attaches `coverage.cbs_ibs_is_arithmetic = "Conferido com Receita"` to all 45 rows, including the 2025 rows (CBS, IBS and IS all `0.00`) and all 9 export rows (every tax `0.00`).
The Receita differential receipt covers only `vBC`, `vIS`, `vCBS`, `vIBS`, `pRedAliq` (`evidence.json › rfb_receipt.fields_compared`). Legacy tax is `"Modelo próprio"`.

Share of the displayed tax (`legacy_tax_brl / highlighted_tax_brl`) that is **not** covered by the Receita receipt:

| Preset | 2025 | 2026 | 2027–28 | 2029 | 2030 | 2031 | 2032 | 2033 |
|---|---|---|---|---|---|---|---|---|
| `industria-moveis` | 100.0% | 97.9% | 71.4% | 64.7% | 57.7% | 50.5% | 43.3% | 0.0% |
| `bebida-acucarada` | 100.0% | 97.2% | 60.7% | 54.6% | 48.4% | 42.1% | 35.8% | 0.0% |
| `servico-tecnologia` | 100.0% | 94.3% | 37.4% | 30.8% | 25.2% | 20.4% | 16.3% | 0.0% |
| `cesta-reducao` | 100.0% | 98.5% | 86.2% | 82.1% | 77.3% | 71.9% | 65.6% | 0.0% |

Consequences:
- The badge belongs on each component line (Legado / CBS / IBS / IS), never on the row total or the headline number.
- 2033 is the only year in which the whole displayed tax sits on the Receita-checked path.
- The 45 preset rows are not themselves among the receipt's vectors. The receipt is 9,897 seeded fuzz vectors run against a pinned local instance of the open-source calculator (`contabench` receipt: `regular_url` is `127.0.0.1`, `mode` is `live_rfb`). Wording should say the routine was checked, not that Receita checked this number. Suggested: "Aritmética CBS/IBS/IS: mesma rotina conferida contra a calculadora RTC da Receita". Avoid "validado pela Receita" and avoid implying a live government API.
- `README.md` line 5 ("cálculo determinístico conferido contra a calculadora da Receita") has the same overreach for the legacy portion. Outside this lane's ownership; flagged for legal/integrator.

### F2. `evidence.json` drops a coverage gap that affects every 2026 row

Upstream receipt `not_covered` lists **"art. 348 cash waiver"**. `evidence.json › rfb_receipt.not_covered` does not, and neither does `coverage.scope_note` in `presets.json`.
The 2026 rows are exactly where that matters: `highlighted_tax_brl ≠ net_cash_payable_brl` in the 2026 row of the four taxed presets (differences 1000.00, 500.00, 800.00, 100.00), driven by rule `LC214_ART348_2026_TEST_WAIVER` with `cash_waived: true`.
`evidence.json` also omits the receipt's 103 rejected vectors (`REG-011`: 69, `REG-013`: 34), the excluded `cClassTrib 620001`, and `engine_sha256`.
Action for the engine/export lane: carry these fields through. Until then the 2026 "caixa a recolher" line must be labelled "Modelo próprio".
Unverified: whether the receipt's `engine_sha256` still binds to the engine at `9a708df` (I did not run `contabench`'s `tests/test_rfb_receipt.py`).

### F3. A visible one-centavo mismatch in a product about centavos

`bebida-acucarada`, 2025 and 2026: `net_price_ex_tax_brl + highlighted_tax_brl` is `67190.76` / `67690.76`, but `total_invoice_brl` is `67190.75` / `67690.75`.
The other 43 rows satisfy the identity exactly, and all 45 satisfy `legacy + CBS + IBS + IS = highlighted`.
A judge who adds the two lines on screen will find it. Options, in order of preference: engine lane explains or fixes the rounding path; or the UI omits `total_invoice_brl` (it is not needed for the story). The UI must not recompute the total itself.
Until resolved, do not make `bebida-acucarada` the default preset.

### F4. Proof steps do not map one-to-one onto the answer lines

"Per-row proof citation" is a Layer 0 requirement, but `proof_dag` is a flat list with no pointer to the answer field it supports.
- 36 of 36 non-zero `highlighted_tax_brl` values, 32 of 32 `cbs_highlighted_brl` and 32 of 32 `ibs_highlighted_brl` have no step whose `output` equals them as a scalar (CBS/IBS sit inside dict outputs such as `{"cbs_brl": …, "ibs_brl": …}`).
- 8 of 32 non-zero `legacy_tax_brl` values have no matching step either (legacy is a sum of several steps).
- `output` is heterogeneous: BRL strings (`"24188.67"`), ratios (`"0.255850"`, `"0.40"`), and dicts with three different key spellings (`cbs_hl`, `cbs_cash`, `cbs_brl`). Formatting every output as currency would print "R$ 0,26" for a ratio.
- `formula` is English; `citation` is Portuguese.

Simplest honest presentation: one ordered "Como o motor chegou aqui" list per year, citation first, output rendered by type. Do not draw lines from a step to an answer field unless a `rule_id → field` table is added by the engine lane; a UI-side guess would be an unverified claim.

### F5. Credit rules in the duel carry a "SPLIT_PAYMENT" identifier

7 of 12 duel examples include `LC214_ART47_SPLIT_PAYMENT_CREDIT` or `LC214_ART57_PERSONAL_CONSUMPTION` in the ground-truth proof. The rule is a credit condition (citation "LC 214/2025 art. 47 & arts. 31–35"), not a statement that split payment is operating.
Shown raw next to a 2027 date it can read as "split payment is in force". Lead with the citation and a Portuguese gloss ("crédito condicionado à extinção do débito da etapa anterior — hipótese do benchmark"), and keep the raw `rule_id` secondary in monospace.
In 6 of 12 examples the target (`primary_tax_brl`) differs from `highlighted_tax_brl` because of credit; credit appropriation is outside the Receita receipt. The duel's reference answer must therefore be labelled "motor contabench", never "Receita".

### F6. The duel and the simulator use different rate schedules

Presets use `mf_nota_tecnica_est_26_5` (`official_baseline_est`; CBS 0.088, IBS UF 0.118, IBS Mun 0.059).
Duel prompts use `cf_senate_28_0` (6 examples), `cf_senate_24_5` (4) and `mf_nota_tecnica_est_26_5` (2).
This is by design upstream (rates are inputs, not law), and it is the best available demonstration of that rule. It only works if each duel card shows its schedule label; otherwise a judge comparing the two screens sees inconsistent CBS rates.

### F7. What the recorded model data supports saying

From `eval-scorecard.json` (`status: pilot_dev_val_only_not_test_frozen`, 16 rows, each `n_items = 110`):
- `abstain_rate` is `0.0` in all 16 rows.
- `opencode-go/deepseek-v4.1-flash`, six runs per arm: `exact_accuracy` 0.4727–0.5182 closed-book (`arm0_parametric`) and 0.8818–0.9091 with the statute supplied (`arm1b_oracle_statute`). Quote the range, not one run.
- `opencode-go/glm-5.3-flash` closed-book has 51 unparseable answers of 110, 50 of them truncated by token budget. Its 0.2455 mixes wrong answers with a budget artefact; show `n_unparseable` beside it or a judge will read it as pure capability.
- The other two models have one run per arm. No spread exists for them.

From `duel-replay.json` (12 recorded examples, `status: real_recorded_replay_runs_not_live`):
- Closed-book: 3 exact, 1 unparseable (`dev_T6_0008`: `predicted_tax_brl`, `error_brl` and `confidence` are `null`, `raw_text` is empty), 0 abstentions; 6 answers are wrong with stated confidence ≥ 0.85.
- With statute: 10 exact, 0 unparseable; misses are `dev_T6_0000` (939.30) and `dev_T6_0007` (0.01).
- The two `T7` examples are export cases where everything is `0.00` on both sides. They are honest but carry no information; do not open on them.

Do not chart `evidence.json › baseline_measurement_card` arms (n = 850, split `dev`) on the same axis as the scorecard rows (n = 110 subsets). `stale_law` exact accuracy is 0.5282 there, which sits inside the closed-book model range, but the populations differ; whether the comparison holds on equal items is unverified.

### F8. Fields that carry no information in the presets

`recoverable_credit_brl` and `pis_cofins_compensation_2026_brl` are `0.00` in all 45 rows. `is_highlighted_brl` is non-zero in 7 rows (one preset, 2027–2033). Hide the first two in the simulator; keep IS as a stable row so the layout does not jump between years.

## 3. Recommended information hierarchy

One page, one column, six blocks. Each block answers one question a judge asks, in the order they ask it.

| # | Block | Question answered | Source | Default state |
|---|---|---|---|---|
| 1 | Operação | "What am I looking at?" | `presets[].label`, `operation`, `facts` | preset chosen, facts collapsed |
| 2 | Linha do tempo | "What changes, and when?" | `rows[].answer` × 9 years | all 9 years visible |
| 3 | Resultado do ano | "How much, exactly, this year?" | `rows[y].answer`, `coverage` | open |
| 4 | Prova | "Says who?" | `rows[y].proof_dag` | first step open, rest collapsed |
| 5 | IA × motor | "Why not just ask a model?" | `duel-replay.json`, `eval-scorecard.json` | one example open |
| 6 | Evidência e limites | "How far can I trust this?" | `evidence.json`, manifest hashes | summary line open, detail collapsed |

Sign-off card and CSV export sit at the end of block 3, where the number is. Scenario Lab stays out of this hierarchy until its promotion bar passes (`release-contract.json › promotion_bar.layer1`); if promoted it goes after block 6 behind its own "cenário hipotético" heading, never inside the timeline.

### Block 1 — Operação
- Five presets. Labels run up to 35 characters, so use a native select or a vertical list on mobile, not a chip row.
- Default: `industria-moveis`. It has the largest absolute movement, no IS, and none of the F3 problem.
- `servico-tecnologia` is the preset whose displayed tax rises across the period while the other three taxed presets fall. If the UI shows a 2025→2033 delta, compute it from the artifact at render time and tag it "alíquota estimada"; 2027+ depends on `rate_schedule.label = official_baseline_est`.
- `exportacao` is labelled "Controle negativo" in the artifact. Keep that label; nine rows of `0.00` look like a bug without it.

### Block 2 — Linha do tempo (chart and year selector are the same control)
- Nine stacked bars (Legado, CBS, IBS, IS), one per year; tapping a bar selects the year. This removes a separate slider and keeps all nine years on screen, which is the whole point of the product.
- Under the bars, a phase band from `regime_era`: 2025 pré-reforma · 2026 ano-teste · 2027–28 CBS plena, IBS teste · 2029–32 transição dual · 2033 IVA dual pleno.
- Rate-status marker on the band: 2025–26 "estatutária", 2027–33 "estimada" (`coverage.post_2026_reference_rates`). Estimated years get a hatched or lighter fill so the uncertainty is visible without reading.
- No countdown, no "days until" element anywhere on the timeline.

### Block 3 — Resultado do ano
- Headline: `highlighted_tax_brl`, labelled "Tributos destacados na nota". It is the figure the four component lines sum to in all 45 rows, so the arithmetic on screen closes.
- Four component lines, always in the same order, each with its own badge:
  - Legado (ICMS/ISS, PIS/Cofins, IPI) — "Modelo próprio"
  - CBS, IBS, IS — "Conferido com Receita" for the arithmetic, plus "alíquota estimada" from 2027
- 2026 only: one extra line, "Caixa a recolher" = `net_cash_payable_brl`, with the art. 348 citation and "Modelo próprio" (F2). In every other preset row it equals the headline; do not show it twice.
- Omit `total_invoice_brl` until F3 is resolved.
- `coverage.scope_note` goes directly under the lines as plain text, not in a tooltip. On touch devices a tooltip is a hidden disclaimer.
- Sign-off card: states that a human accountant signs, that legacy lines and credit are not Receita-checked, and that 2027+ rates are estimates. Export CSV button beside it.

### Block 4 — Prova
- Ordered list, at most 5 steps per row in the presets (1–5 observed).
- Each step: citation as the title (Portuguese, up to 121 characters, must wrap), then formula, then inputs as a definition list, then output rendered by type (BRL, ratio, or key/value list).
- `rule_id` in small monospace with `overflow-wrap: anywhere` (up to 32 characters, no spaces).
- No graph drawing. The largest DAG is a five-item chain; a node-link diagram adds interaction cost and no information.

### Block 5 — IA × motor
- Replay first, labelled "execução gravada, não ao vivo" using the artifact's `status`.
- Open on an example where the lesson is visible in the numbers: `dev_T6_0002` (closed-book 3981.68 at confidence 0.88, reference 0.00, statute arm 0.00) or `dev_T6_0007` (closed-book off by 13326.61, statute arm off by 0.01). Both sides shown, including the statute arm's own misses.
- Three columns of meaning, stacked on mobile: Motor (reference), Modelo sem a lei, Modelo com a lei. Each shows value, error in BRL, stated confidence, and the rate schedule label (F6).
- Unparseable answer: show "sem resposta válida — contado como erro" and no number. Never print `R$ 0,00` or `NaN` for a null (`brl()` in `src/lib/data.ts` returns `R$ 0,00` for null today; see §6).
- Raw model text behind a disclosure (up to 1,190 characters), rendered as text, never as HTML.
- Under the example, the scorecard as a small table with the pilot warning string from the artifact as its caption, ranges for the model with six runs, `n_unparseable` as its own column.

### Block 6 — Evidência e limites
- One summary sentence built from `evidence.json`: vectors compared out of generated, discrepancies, tolerance, fields, calculator commit and DB version.
- Say "9.897 de 10.000 comparados", not "10.000 testados"; 103 were rejected by the calculator as inconsistent input.
- Show the negative control next to it (11 discrepancies in 986 when rounding is mutated). It is the only evidence on the page that the check can fail.
- "O que não foi conferido" as a visible list from `not_covered`, same visual weight as the pass line.
- Artifact hashes and engine commit in a collapsed block for anyone who wants to reproduce.

## 4. Mobile layout

Derived by arithmetic from artifact string lengths; not measured in a browser because no page exists yet.

- Single column, no horizontal page scroll at 320 CSS px (WCAG 2.2 SC 1.4.10 Reflow).
- Year bars: at 360 px viewport with 16 px side padding, 328 / 9 ≈ 36 px per bar; at 320 px, 32 px. Both clear the 24 × 24 px AA minimum (SC 2.5.8) but not the 44 × 44 px enhanced target (SC 2.5.5). Make the whole column the tap target (≥ 120 px tall), use two-digit labels ("25"…"33"), and add previous/next buttons of at least 44 px as an equivalent control.
- The year × component matrix does not fit: the longest formatted value is 13 characters ("R$ 147.483,71"), and five such columns exceed 328 px at any legible size. On mobile show one year as a label/value list; the bars carry the cross-year comparison. Offer the full matrix only at ≥ 768 px, or via CSV.
- Numbers: right-aligned, `font-variant-numeric: tabular-nums`, so digits do not shift when the year changes.
- Sticky header of one line: preset short name + selected year + headline value. A judge scrolling into the proof keeps the context without scrolling back.
- Badges are text, not colour alone. Three words maximum: "Conferido", "Modelo próprio", "Estimada".
- Duel: stack the three answers vertically; side-by-side columns fall below 110 px each at 360 px.
- Disclosures (`<details>`) for facts, proof steps beyond the first, raw model text, hashes. Nothing essential to trust is hover-only.
- Order on mobile equals order on desktop. At ≥ 1024 px, blocks 3 and 4 can sit side by side; nothing else moves.

## 5. Three-minute judge path

| Time | Action | What must be on screen |
|---|---|---|
| 0:00–0:20 | Lands, default preset | Nine bars, phase band, 2025 selected, headline value |
| 0:20–1:00 | Taps 2026, 2027, 2029, 2033 | Bars re-highlight; component lines change; "estimada" appears from 2027; 2026 shows the extra cash line |
| 1:00–1:40 | Opens proof | Citation-first steps for the selected year |
| 1:40–2:30 | Scrolls to IA × motor | One recorded example with a confident wrong answer, then the ranges |
| 2:30–3:00 | Reads limits, exports | Receipt sentence, not-covered list, CSV |

## 6. Integration risks for other lanes

| Risk | Where | Owner |
|---|---|---|
| `brl(null)` returns "R$ 0,00"; a null duel prediction would render as a zero prediction | `src/lib/data.ts` | integrator / duel |
| `brl()` goes through `Number()`; fine for display at these magnitudes, must not be used to sum or re-derive tax | `src/lib/data.ts` | all UI lanes |
| `ProofStep.output: unknown`; needs a type switch (BRL string, ratio string, dict) | `src/lib/types.ts`, proof panel | time-machine |
| `EvidenceData` type has no `rejected` or `engine_sha256`; `not_covered` lacks the art. 348 item | `scripts/export_static_data.py`, `public/data/evidence.json` | engine |
| 0.01 total mismatch in two rows | `public/data/presets.json` | engine |
| Row-level coverage label encourages a row-level badge | `scripts/export_static_data.py › coverage_for_year` | engine + time-machine |
| README hook overstates Receita coverage for legacy tax | `README.md` line 5 | legal / integrator |
| Duel proof shows `…SPLIT_PAYMENT_CREDIT` raw | duel module | duel + legal |
| Scenario arithmetic uses binary floats | `src/modules/scenario-lab/scenarioMath.ts` | scenario (must pass all five vectors before promotion) |

## 7. What this review does not establish

- No usability test was run; there are no users and no rendered page. The hierarchy is derived from the data's shape and the release contract, not observed behaviour.
- Pixel figures are arithmetic estimates.
- Legal accuracy of the citations in `proof_dag` was not reviewed here (legal lane).
- Whether the scorecard pattern holds on the frozen test split is unknown; the artifact itself says it is pilot data.
