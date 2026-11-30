# EC 132/2023 and LC 214/2025 — primary-source verification

Scope: the transition calendar 2026–2033, CBS replacing PIS/Cofins, the 2026 test year, and what is and is not fixed about rates after 2026. This is a reading of the compiled statute text, not legal advice.

Verified on 2026-11-30 (UTC) against the compiled texts on `planalto.gov.br/ccivil_03`, which carry the amendments of LC 227/2026. Planalto pages state "Este texto não substitui o publicado no DOU"; the DOU itself was not read.

## 1. Sources and hashes

| Act | URL path under `planalto.gov.br/ccivil_03/` | Bytes (body) | SHA-256 of body | Same as `contabench` pin? |
|---|---|---|---|---|
| EC 132, 20 Dec 2023 | `constituicao/emendas/emc/emc132.htm` | 508,840 | `25714a77f8bf52731668cd1cf49442ec24f7a60e6a88664c247216e0178e1f8f` | Yes, identical |
| LC 214, 16 Jan 2025 | `leis/lcp/lcp214.htm` | 5,402,364 | `63ab295a401de723fe336083b979f703264e0f3df5cd4b5a451a417077814ed5` | No (see note) |
| LC 227, 13 Jan 2026 | `leis/lcp/lcp227.htm` | 1,332,449 | `4175167fdfa317c29b622f9c766602625f620fa621318f15cfeab3a2bc31b81c` | Not pinned there |

"Body" is the response up to, and excluding, the trailing `<script id="f5_cspm">` block (1,559 bytes) that Planalto's load balancer appends with a different token on each request. Hashing the full response gives a different digest every time.

Note on LC 214: `contabench/data/statutes/corpus.json` pins `51e3e22407e80555…` over 5,403,923 bytes, which is the full response including that script, so the pin cannot be reproduced by a new download. The content was checked another way: all 30 LC 214 and EC 132 excerpts in the corpus were found, paragraph by paragraph, in the text downloaded today, and each excerpt's own SHA-256 matches the value stored in the corpus.

Local evidence used:

- `contabench/data/statutes/corpus.json`, SHA-256 `5b1781ca40f7ac25817e9119f7f95d396384134b302712de559f90154bff4f8a`, at `contabench` commit `9a708df74f5916ffdaad70efc75fec8c1f17c503`.
- `contabench/src/contabench/rules/transition.py`, SHA-256 `bd5fdb93aeaa8925d2014884ed7e424ac5eb988ee950a07684b73cfa9579aba0`.
- `contabench/src/contabench/schema.py`, SHA-256 `5ab394d0354a6927c5d3401ebbe6fbf029acb00d9212ccea64c2de4f5af305e7`.
- `public/data/presets.json`, SHA-256 `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a`.
- Text extraction used `contabench/scripts/statute_text.py` (drops struck-through wording), SHA-256 `655f489588e13d89b5fe2f661d2795f66664866faa3fd3cfc7a1274d83643823`.

## 2. Verified claims

Each row was read in the text downloaded today. "ADCT" means the Ato das Disposições Constitucionais Transitórias as amended by EC 132.

### 2.1 Calendar

| Year | What the text says | Where |
|---|---|---|
| 2026 | IBS charged at a state rate of 0.1%; CBS at 0.9% | ADCT art. 125; LC 214 arts. 343, 346 |
| 2026 | Amounts paid are offset against the contributions of CF art. 195, I, "b" and IV (Cofins and the importer's contribution) and PIS (art. 239) due in the same period; any excess can be offset against other federal taxes or refunded within 60 days on request | ADCT art. 125 §§ 1–2; LC 214 art. 348, I–II |
| 2026 | Taxpayers who meet the accessory obligations are released from paying IBS and CBS, and still owe PIS/Cofins in full | ADCT art. 125 § 4; LC 214 art. 348 §§ 1–2 |
| 2026 | The 2026 rates do not apply to Simples Nacional taxpayers, nor to the fuels regime of arts. 172–180 | LC 214 art. 348, III, "b" and "c" |
| 2026 | If an accessory-obligation infraction is assessed, the taxpayer has 60 days to cure it, and curing extinguishes the penalty | LC 214 art. 348 §§ 3–4 (added by LC 227/2026) |
| 2027 onward | CBS and Imposto Seletivo are charged; the contributions of CF art. 195, I, "b" and IV and PIS (art. 239) are extinguished, "desde que instituída" the CBS | ADCT art. 126, I–II |
| 2027 onward | IPI rates go to zero except for products with incentivised production in the Manaus Free Trade Zone | ADCT art. 126, III |
| 2027–2028 | IBS at 0.05% state plus 0.05% municipal; CBS rate reduced by 0.1 percentage point | ADCT art. 127; LC 214 arts. 344, 347 |
| 2029–2032 | ICMS and ISS rates set at 9/10, 8/10, 7/10 and 6/10 of the legislated rates; benefits reduced in the same proportion | ADCT art. 128 |
| 2033 | ICMS and ISS are extinguished | ADCT art. 129 |

### 2.2 CBS replacing PIS/Cofins

- The constitutional rule is ADCT art. 126, II: extinction from 2027, conditional on CBS having been instituted. LC 214 instituted it.
- LC 214 art. 542 revokes the core PIS/Cofins legislation "a partir de 1º de janeiro de 2027", including Lei 9.718/1998 arts. 2–8-B, Lei 10.637/2002 arts. 1–5-A and Lei 10.833/2003 arts. 1–16. Art. 544, III gives art. 542 effect from 1 January 2027.
- PIS/Cofins therefore remain fully due through 31 December 2026, including for taxpayers released from paying the 2026 IBS/CBS (art. 348 § 2).
- ICMS, ISS, PIS and Cofins are outside the IBS/CBS base from 1 January 2026 to 31 December 2032; IPI and the IBS/CBS themselves are also outside it (LC 214 art. 12 § 2, I, II and V).

### 2.3 Effective dates

- EC 132 art. 23: in force on publication, except arts. 3 and 11 (2027) and arts. 4 and 5 (2033).
- LC 214 art. 544: in force on publication; the default date of effect is 1 January 2026 (item VI), with listed exceptions for 2025, 2027, 2029 and 2033.
- LC 214 art. 543 revokes LC 87/1996 and LC 116/2003 from 1 January 2033.

### 2.4 Rates after 2026 are not fixed in the statute

- CBS and IBS rates are set by a specific law of each government. Without one, the reference rate applies (LC 214 art. 14, caput and § 3).
- Reference rates are fixed by Senate resolution: CBS for 2027–2035 and IBS for 2029–2035 (ADCT art. 130; LC 214 arts. 18, 349).
- They are fixed in the year before they apply, from calculations by the Tribunal de Contas da União. The TCU deadline is 15 September and the Senate deadline is 31 October (art. 349 § 1). For 2026 only, both are extended by 45 days (art. 353 § 2).
- If the Senate has not acted, the TCU-calculated rates are used until it does (art. 349 § 2).
- Reference rates are rounded to the nearest tenth of a percentage point (art. 349 § 14).
- The 2027 CBS reference rate is defined by a revenue-equivalence formula over base years 2024 and 2025 against the 2012–2021 average (art. 353). The statute contains no percentage.
- IBS reference rates for 2029 to 2033 are each computed from revenue estimates (arts. 361–365). The statute does not say the IBS is 10%, 20%, 30% and 40% of a final rate in 2029–2032.
- The CBS reference rate is cut in 2030 if 2027–2028 federal revenue exceeds a ceiling, and both are cut in 2035 if 2029–2033 revenue does (ADCT art. 130 §§ 4–5; LC 214 arts. 368–369).
- 26.5% is not a cap or a rate. If the reference rates estimated for 2033 in the first five-year review (2030 data) add up to more than 26.5%, the federal Executive must send Congress a bill to bring them down (LC 214 art. 475 §§ 9–11).
- Imposto Seletivo rates are left to ordinary law (LC 214 arts. 419, 421, 422). The only number in LC 214 is a 0.25% maximum for extracted minerals (art. 422 § 2).

### 2.5 Split payment

- Split payment is one of five ways an IBS/CBS debit is extinguished (LC 214 art. 27, III).
- LC 214 sets no start date. A joint act of the CGIBS and RFB "estabelecerá a implementação gradual" and may make it optional in some cases (art. 35 § 2). It must start simultaneously, for the main retail payment instruments, in sales to buyers who are not regular-regime taxpayers (art. 35 §§ 1 and 3).
- The simplified procedure is optional and uses a preset percentage that "não guardará relação" with the tax actually due on the operation (art. 33, caput and § 2, III).
- The supplier stays liable for any balance; payment providers are not tax-liable for the IBS/CBS on the operations they settle (art. 34, IV and V, "b").
- The amount segregated under the standard procedure is the debit on the invoice less what was already extinguished (art. 32 § 3). Excess collected is returned to the supplier within 3 business days (art. 32 § 4, II, "b"; art. 33 § 4).

### 2.6 The 75% penalty

LC 214 art. 341-F (added by LC 227/2026) sets a 75% penalty "nos casos de lançamento de ofício", on the tax not declared or under-declared and not paid, or on an improperly used credit. It rises to 100% for fraud and 150% for repeat fraud (§ 1). Art. 341-H allows reductions of 20% to 50% of the penalty for payment or instalment before enrolment as overdue debt, and 30% to 60% for taxpayers in the conformity programme or with a good record. The base is the tax, the trigger is an ex officio assessment, and it is not a charge per invoice.

## 3. How the engine constants compare

`contabench/src/contabench/rules/transition.py` and `schema.py`, against the text above.

| Engine value | Status | Basis |
|---|---|---|
| CBS 0.9% and IBS 0.1% (state) in 2026 | Statutory | ADCT art. 125; LC 214 arts. 343, 346 |
| IBS 0.05% + 0.05% in 2027–2028 | Statutory | ADCT art. 127; LC 214 art. 344 |
| CBS = reference − 0.1 pp in 2027–2028 | Statutory structure; the reference rate is an input | ADCT art. 127, sole paragraph; LC 214 art. 347 |
| ICMS/ISS factor 0.90, 0.80, 0.70, 0.60 in 2029–2032, zero from 2033 | Statutory | ADCT arts. 128–129 |
| PIS/Cofins zero from 2027 | Statutory | ADCT art. 126, II; LC 214 art. 542 |
| IPI zero from 2027 unless ZFM-protected | Statutory | ADCT art. 126, III |
| 2026 waiver when accessory obligations are met, otherwise offset against PIS/Cofins | Statutory | LC 214 art. 348, I and § 1 |
| CBS 8.8%, IBS 11.8% state + 5.9% municipal (`mf_nota_tecnica_est_26_5`) | Not statutory. An estimate passed in as a `RateSchedule` | No percentage appears in EC 132 or LC 214. The Ministry of Finance note the id refers to was not located or read here: unverified |
| IBS at 10%, 20%, 30%, 40% of the full reference rate in 2029–2032 (`_ibs_ramp_factor`) | Not statutory. A modelling assumption | LC 214 arts. 361–364 compute each year's rate from revenue; no fractions are given |
| Imposto Seletivo 5%, 15%, 35%, 8% | Not statutory | LC 214 leaves these to ordinary law. Whether such a law exists was not verified |
| Imposto Seletivo 0.25% on mineral extraction | A statutory maximum, not a fixed rate | LC 214 art. 422 § 2 |

`public/data/presets.json` labels the 2025 and 2026 rows "Alíquota estatutária" and the 2027–2033 rows "Alíquota estimada". That matches this table.

## 4. Unverified

- Whether the Senate has already fixed the 2027 CBS reference rate. By arts. 349 § 1 and 353 § 2 the 2026 deadlines fall around 30 October (TCU) and 15 December (Senate). Searches from this machine returned nothing usable.
- Whether a federal law has set a CBS rate different from the reference rate, or an ordinary law has set Imposto Seletivo rates.
- Whether a CGIBS/RFB joint act has set a split-payment timetable.
- The origin of the 8.8% / 17.7% estimate.
- Whether IBS/CBS enter the ICMS or ISS base during 2029–2032 (LC 214 arts. 501 and 508 were not read in full).
- The DOU publications. Only the compiled Planalto texts were read.

## 5. Wording the product can and cannot use

Supported by the text:

- "2026 is a test year: CBS 0.9% and IBS 0.1% are shown on the invoice; a taxpayer who meets the accessory obligations pays neither and pays PIS/Cofins as before."
- "From 2027 CBS replaces PIS/Cofins."
- "ICMS and ISS step down to 90%, 80%, 70% and 60% of their rates in 2029–2032 and end in 2033."
- "Rates from 2027 are estimates. The Senate fixes reference rates each year, and each government may set its own."

Not supported:

- Any specific CBS or IBS percentage for 2027 onward stated as law.
- "26.5% cap" or "the rate will be 26.5%".
- A split-payment start date, a countdown, or a statement that every payment will be intercepted.
- "75% penalty per invoice".
- The 10/20/30/40% IBS ramp described as statutory.
- Imposto Seletivo percentages described as enacted.
