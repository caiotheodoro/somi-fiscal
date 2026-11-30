# legal-lc214-primary — wiki report

Lane: research. Output: `docs/legal/lc214-primary.md` (detail, article citations, wording guidance). Date: 2026-11-30 UTC.

## Result

The transition calendar, the CBS-for-PIS/Cofins substitution and the 2026 test-year rules in the engine match the compiled Planalto text downloaded today. Three engine inputs are not statutory and must stay labelled as estimates: the 8.8% / 11.8% / 5.9% reference rates, the 10/20/30/40% IBS ramp for 2029–2032, and the Imposto Seletivo percentages.

## Verified facts

Sources read: EC 132/2023, LC 214/2025 and LC 227/2026 compiled texts from `planalto.gov.br/ccivil_03`.

- 2026: IBS 0.1% (state) and CBS 0.9%; offset against PIS/Cofins; released from payment if accessory obligations are met; PIS/Cofins still due in full. ADCT art. 125; LC 214 arts. 343, 346, 348.
- 2026 rates do not apply to Simples Nacional taxpayers. LC 214 art. 348, III, "c".
- 2027: CBS and Imposto Seletivo charged; PIS/Cofins extinguished; IPI zeroed except ZFM-incentivised products. ADCT art. 126. LC 214 art. 542 revokes the PIS/Cofins laws from 1 January 2027 (art. 544, III).
- 2027–2028: IBS 0.05% + 0.05%; CBS reduced by 0.1 pp. ADCT art. 127; LC 214 arts. 344, 347.
- 2029–2032: ICMS/ISS at 9/10, 8/10, 7/10, 6/10. ADCT art. 128. 2033: extinguished. ADCT art. 129.
- Reference rates are fixed by Senate resolution in the prior year from TCU calculations; no percentage for 2027 onward appears in EC 132 or LC 214. ADCT art. 130; LC 214 arts. 14, 18, 349, 353.
- 26.5% is a trigger for a bill after the first five-year review, not a cap or a rate. LC 214 art. 475 §§ 9–11.
- Split payment has no statutory start date; rollout is gradual, by CGIBS/RFB joint act, and may be optional. LC 214 art. 35 § 2.
- 75% is a penalty on unpaid tax or misused credit in an ex officio assessment, with reductions. LC 214 arts. 341-F, 341-H (added by LC 227/2026).
- All 30 LC 214 and EC 132 excerpts in `contabench/data/statutes/corpus.json` are present paragraph by paragraph in today's text, and each excerpt's stored SHA-256 matches.

## Measurements

| Item | Value |
|---|---|
| EC 132 body SHA-256 (508,840 bytes) | `25714a77f8bf52731668cd1cf49442ec24f7a60e6a88664c247216e0178e1f8f`, equal to the `contabench` pin |
| LC 214 body SHA-256 (5,402,364 bytes) | `63ab295a401de723fe336083b979f703264e0f3df5cd4b5a451a417077814ed5` |
| LC 227 body SHA-256 (1,332,449 bytes) | `4175167fdfa317c29b622f9c766602625f620fa621318f15cfeab3a2bc31b81c` |
| `contabench/data/statutes/corpus.json` SHA-256 | `5b1781ca40f7ac25817e9119f7f95d396384134b302712de559f90154bff4f8a` |
| `public/data/presets.json` SHA-256 | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` |
| `contabench` commit | `9a708df74f5916ffdaad70efc75fec8c1f17c503` |
| Corpus excerpts checked against today's text | 30 of 30 found |

"Body" excludes the 1,559-byte `<script id="f5_cspm">` block Planalto appends with a per-request token.

## Integration risks

1. **The LC 214 hash pinned in `contabench` cannot be reproduced.** `corpus.json` pins `51e3e224…` over 5,403,923 bytes, which includes the per-request script. Three downloads today (two mine, one by another lane at `/tmp/lcp214_lsp.htm`) gave three different full-file digests and one identical body digest. Do not present the `51e3e224…` pin as a verifiable hash of the law; use the body hash above, or the excerpt hashes. The EC 132 pin is fine (it was taken without the script).
2. **The IBS ramp is a model, not law.** `transition.py` `_ibs_ramp_factor` multiplies the estimated IBS rate by 0.10–0.40 in 2029–2032. LC 214 arts. 361–364 instead have the Senate fix a rate each year from revenue estimates. The preset rows cite `LC214_ART12_POR_FORA` (art. 12 § 2) with input `ibs_ramp`; art. 12 supports the base, not the ramp. The "Alíquota estimada" label on 2027–2033 rows covers this only if the UI shows it next to the IBS figure.
3. **Imposto Seletivo percentages are not in LC 214.** The `bebida-acucarada` preset uses 5% from `rate_schedule.selective_tax_rates`. LC 214 leaves these rates to ordinary law; only the 0.25% mineral maximum is in the text. Treat as estimated or synthetic.
4. **`mf_nota_tecnica_est_26_5` has no pinned source.** The id names a Ministry of Finance note that is not in `contabench/DATA_SOURCES.md` and was not found here. `docs/legal/claim-matrix.md` (another lane) reaches the same conclusion.
5. **2026 copy must not say "no tax in 2026".** PIS/Cofins, ICMS, ISS and IPI are unchanged in 2026; only the IBS/CBS payment is waived, and only when accessory obligations are met.

## Conjectures

- The Senate resolution for the 2027 CBS reference rate is probably imminent or just issued: arts. 349 § 1 and 353 § 2 put the 2026 deadlines near 30 October (TCU) and 15 December (Senate). Not confirmed.

## Dead ends

- `curl` to Planalto with a plain or "research client" user agent was reset by the server; a full Chrome user-agent string worked. The `webfetch` tool failed on Planalto.
- DuckDuckGo HTML and Bing searches for the Senate resolution, TCU calculation and an Imposto Seletivo rates law returned no usable results. The Senate news search returned only unrelated headlines.
- The DOU publications were not read.

## Unverified

- Whether a Senate resolution, a federal CBS-rate law, an Imposto Seletivo rates law, or a split-payment joint act exists as of today.
- Whether IBS/CBS enter the ICMS/ISS base in 2029–2032 (LC 214 arts. 501, 508 not read in full).

## Files and commands

- Written: `docs/legal/lc214-primary.md`, `swarm/wiki/legal-lc214-primary.md`. Nothing else in either repo was modified.
- Downloads and extracted text are in `/tmp/lc214lane/` (`lcp214.htm`, `emc132.htm`, `lcp227.htm`, `*.txt`); they are not committed and will not survive the VM.
- Extraction reused `contabench/scripts/statute_text.py` read-only.
