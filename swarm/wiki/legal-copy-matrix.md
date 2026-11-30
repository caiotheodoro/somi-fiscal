# legal-copy-matrix

Lane: research. Output: `docs/legal/claim-matrix.md` (53 claims, sections A–G). No other production file touched. Static inspection only; no npm, no git writes.

## Verified facts

- sha256 of the five `public/data` artifacts match `public/data/artifact-manifest.json` (manifest `a795efbf…ebcf7`).
- `evidence.json` hashes match upstream: receipt `03c97650…b50adc`, measurement card `82e71949…ba205`. `contabench` HEAD `9a708df74f5916ffdaad70efc75fec8c1f17c503`.
- Receipt `engine_sha256` `7ebabc4a…8993b` equals the fingerprint I recomputed over upstream `schema.py`, `rules/transition.py`, `rules/tables.py`, `validators/rfb_diff_fuzz.py`. Receipt is current for `9a708df`.
- Vendored engine files are byte-identical to upstream (hashes in the matrix).
- All 16 scorecard row hashes match files in `contabench/results/llm_runs/`.
- Statute text in `contabench/data/statutes/corpus.json` supports: ADCT arts. 125–129; LC 214 arts. 12, 27 III (split payment "nos termos dos arts. 31 a 35"), 125, 128, 343, 344, 346, 347, 348, 409.
- All 45 preset rows have a non-empty proof DAG with a citation on every step.
- `src/modules/scenario-lab/copy.ts` and `src/modules/duel/copy.ts` contain no forbidden claim. Grep of `src/` for 75%, countdown, interception, "cada centavo", "homologado" found nothing.

## Defects found (evidence contradicts current copy or artifact)

1. **Preset "Cesta/essencial — redução de 60%"** (`scripts/export_static_data.py`, `presets.json`). LC 214 art. 125 sets the Cesta Básica Nacional at zero rate; 60% is art. 128. Label is legally wrong.
2. **`evidence.json` `not_covered` is hand-written** in `export_static_data.py` and differs from the receipt: drops "art. 348 cash waiver" and the cClassTrib `620001` exclusion. Every preset's 2026 `net_cash_payable_brl` depends on that waiver.
3. **Imposto Seletivo rates** (5% sugary beverage, etc.) are schema defaults in `contabench/src/contabench/schema.py` lines 105–114 with no cited source. The preset calls them "IS estimado"; shown as 2.500,00 on 50.000,00 from 2027.
4. **"Conferido com Receita" is stamped on all 45 rows**, including 2025 rows (no CBS/IBS; fuzz `LIVE_YEARS` is 2026–2033). No preset row was itself sent to the RFB calculator.
5. **README blockquote** overclaims in three places: Receita check not scoped to CBS/IBS/IS; "na sua operação" with only 5 presets; "A IA explica" with no such feature in `src/`.

## Measurements

None made. Numbers in the matrix are read from the artifacts. Counts I derived by script from those artifacts: 45 rows, 13 rule IDs, duel 3/12 closed-book and 10/12 oracle-statute with `error_brl` "0.00", 1 unparseable closed-book output, GLM 51 and 26 unparseable of 110.

## Conjectures

- README's "depende de ato conjunto do CGIBS e da Receita" for split payment matches my recollection of LC 214 arts. 31–35. Those articles are not in the corpus, so this is unverified.
- The 26,5% schedule is presumably the Ministry of Finance estimate its ID names. No source is pinned in `contabench/DATA_SOURCES.md`.
- The vendored `transition.py` probably does not import standalone (it imports `contabench.*`; `rules/tables.py` not vendored). Not tested.

## Dead ends

- planalto.gov.br unreachable (two attempts). No statute checked against the live primary text. `DATA_SOURCES.md` S1–S6 also say "Pending primary download".
- Lei 9.430 art. 44 text is not in the corpus; only its encoding in `eval/loss.py`.
- Could not import contabench with system python (no pydantic); recomputed the fingerprint with hashlib instead. Did not run `uv` to avoid mutating shared state.
- `src/app/**` did not exist, so final rendered UI copy was not reviewable. Re-run the grep at freeze.

## Integration risks

- For 2027+, the RFB fuzz injects contabench's own rates into the calculator (`rfb_diff_fuzz.py` lines 328–341). Any copy implying Receita confirms the rates is false.
- `proof-dag/model.ts` renders coverage labels verbatim, so defect 4 reaches the UI unless the engine lane changes the artifact or the UI suppresses the badge for 2025.
- Artifact label `official_baseline_est` may be rendered as "oficial" by export or UI code (`time-machine/exportUtils.ts` exports `rate_schedule_label`).
- Contract names the legal file `docs/legal-review.md`; this lane was assigned `docs/legal/claim-matrix.md`. `scenario-lab/copy.ts` references the former.
- Regenerating `public/data/*` invalidates the hash table in the matrix.
