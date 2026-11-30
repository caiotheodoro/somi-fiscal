# legal-credit-review — lane report

Lane: research. Output: `validation/legal-credit-review.md` (222 lines). No other repo file touched. No commit, no artifact regeneration, no engine change.

**Headline:** the duel gold values rest on a pooled credit that the statute text does not support tax by tax. One row (`dev_T6_0002`) scores a closed-book answer of R$ 3.981,68 as wrong when that figure equals the ISS charged and the gold reaches R$ 0,00 only by netting an art. 47 IBS/CBS credit against ISS. That row should not be shown as a model error.

## Verified facts

- LC 214/2025 compiled text fetched from planalto.gov.br 2026-11-30T13:32Z: 5,403,923 bytes, SHA-256 `c7d90996…f74ab`. LC 227/2026 own text: 1,334,008 bytes, SHA-256 `487c4eca…74955`. Both in `/tmp/lcr/`, outside the repo.
- Article extracts for arts. 27, 31–36, 48, 471-D are byte-identical to the hashes in `docs/legal/split-payment.md` §6; art. 27 equals the contabench corpus excerpt. The page-level hash has now differed on three fetches at the same byte count.
- Art. 47 § 1º I: IBS and CBS credits are appropriated separately; cross-offset between them is barred "em qualquer hipótese".
- Art. 45: IBS and CBS balances are computed separately; a negative balance is a "saldo a recuperar". Arts. 53 and 39: credits are used against IBS/CBS debits or refunded. Art. 52: zero-rated sales keep prior credits. Art. 410: no credit of any kind for the Imposto Seletivo.
- Art. 48: the extinguishment requirement is waived "exclusivamente, se não houver sido implementada nenhuma" of split payment (arts. 31–32) or collection by the purchaser (art. 36); the credit then depends on correct highlighting. No LC 227/2026 annotation on art. 48.
- Art. 544 VI: arts. 8º, 79, 47, 48 and 31–34 produce effects from 2026-01-01; art. 35 from 2025-01-01 (II).
- Engine (`engine/contabench_vendored/rules/transition.py`, sha256 `bd5fdb93…579aba0`, identical to upstream `9a708df`): lines 342–366 take one scalar prior-stage tax and grant or deny it whole; lines 385–390 net it against legacy taxes + CBS + IBS + IS with a floor at zero. No art. 48 branch.
- `public/data/duel-replay.json` (sha256 `ac18257d…2a6e3e`): 6 of 12 examples carry the `LC214_ART47_SPLIT_PAYMENT_CREDIT` step (indices 1, 2, 3, 5, 8, 9), not 5 as the baseline says.
- Credit beyond the row's CBS + IBS: `dev_T6_0002` R$ 6.760,00 (against ISS 3.981,68), `dev_T6_0003` R$ 55,60 (against ICMS 116,92), `dev_T6_0005` R$ 2.840,00 (nothing to offset). In `dev_T6_0001` and `dev_T6_0009` the credit fits inside CBS + IBS in total, but `dev_T6_0009`'s credit (73,20) exceeds its CBS (59,57).
- `dev_T6_0002`: closed-book `3981.68`, gold `0.00`, statute-text arm `0.00`.
- `dev_T6_0008` is the only row with `prior_stage_extinguished: false` (line 1182); its closed-book record is empty and unparsed.
- Export rows (`dev_TRAJ_0000_2025`, `_2026`): all fields `0.00`, both arms `0.00`, no prior tax.
- `python3 scripts/compliance/check_forbidden_claims.py` reports no finding in the new file (262 files scanned).

## Inferences

- The gold is correct for the benchmark's declared `ALVO` (pooled, floored) and is not the amount due tax by tax. This follows from the articles above, but no regulation or professional opinion was consulted.
- ISS has no credit mechanism that an IBS/CBS credit could feed. LC 116/2003 was not re-read; this is recollection plus absence in the LC 214 text read.
- `dev_T6_0003` is coherent only if the prior-stage amount is ICMS; the proof step's art. 47 citation would then be the wrong basis.
- Lei 10.637/2002 art. 5º and Lei 10.833/2003 art. 6º may be the wrong citation for a `lucro_presumido` exporter. Not verified.

## Dead ends

- No CGIBS/RFB joint act on split payment or art. 36 found or ruled out: `cgibs.gov.br/` 200 with no matching string, `cgibs.gov.br/legislacao` 404, guessed RFB page 404, RFB norms search needs JavaScript, DuckDuckGo HTML returned 202 with nothing usable.
- `webfetch` fails on Planalto; `curl` with a browser user-agent works.
- IBS/CBS regulations not located.

## Measurements

Counts and sums in the per-example table of the report, computed from the artifact with `Decimal`. No tests, builds or model runs.

## Unverified

- Whether split payment or art. 36 has been implemented at any date, and how "implementada" in art. 48 is to be assessed.
- LC 116/2003, LC 87/1996, Lei 10.637/2002, Lei 10.833/2003, the Constitution/ADCT and LC 214 arts. 349 onward were not read in this lane.
- 2026 gold arithmetic for examples 0 and 6 beyond the art. 348 § 1º waiver.
- The Portuguese annotation text has had no human legal review.

## Integration risks

1. `dev_T6_0002` shown unannotated presents a legally defensible model answer as an error. Use the "gabarito contestável" note or remove the row under a pre-stated rule.
2. Annotations need a home in `public/data/duel-replay.json` (artifact lane) or `src/modules/duel/**` (duel UI lane). Embedding them changes the artifact hash and manifest.
3. Dropping rows after seeing outcomes is selection; state the exclusion rule.
4. The raw rule ID `LC214_ART47_SPLIT_PAYMENT_CREDIT` and its citation "art. 47 & arts. 31–35" still appear in proof steps; use the human label from §5.1.
5. Upstream fix (split credit by tax, art. 48 input, balance to recover, corpus locators for arts. 45, 48, 52, 53) is a contabench decision that changes gold values and invalidates recorded answers.
6. The baseline's "five items" count should read six.

## Commands run

Read-only `git status`, `grep`, `sed`, `sha256sum`, Python one-offs; `curl` of Planalto and six public pages to `/tmp/lcr/`; one read-only run of `scripts/compliance/check_forbidden_claims.py`. Wrote `validation/legal-credit-review.md` and this file.

## Late finding — artifact changed under review

`public/data/duel-replay.json` was regenerated by another lane during this review (working-tree sha256 `7ad8a1d9…4efdd6`, 16 examples, per-example `curation`). The ten `dev_T6_*` rows and `dev_TRAJ_0000_2025` are unchanged in facts and gold, so the findings hold; `dev_TRAJ_0000_2026` is gone; five new `dev_TRAJ_0001_*` rows carry no credit or export issue and were not otherwise reviewed. The new curation flags match this review. Four fixes for the artifact lane are in `validation/legal-credit-review.md` §9; the one that matters most: every art. 47 note says "O split payment não está em operação", which no lane verified.
