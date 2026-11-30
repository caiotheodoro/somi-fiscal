# Legal credit review — LC 214/2025 arts. 31–35, 47–48, pooling, export and zero-value rows in the duel

Status: machine review against primary text, 2026-11-30 UTC. **Not legal advice and not a human sign-off.** No lawyer or accountant has reviewed this file. Section 7 lists what a human still has to decide.

Scope: the 12 recorded examples in `public/data/duel-replay.json` (sha256 `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e`, repo HEAD `9de366f454ebc58b65c4170b49d83fb0197d455a`) and the engine code that produced their gold values. This lane changed no artifact, engine or UI file.

## 1. Sources and how they were read

| Source | Fetch | Bytes | SHA-256 |
|---|---|---|---|
| LC 214/2025 compiled, `https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm` | 2026-11-30T13:32Z, HTTP 200 | 5,403,923 | `c7d909968fd4e6f70b0a2da0b1df7e236ac302e25f55d3a338d8dcafbe6f74ab` |
| LC 227/2026 own text, `https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp227.htm` | same session, HTTP 200 | 1,334,008 | `487c4eca782e69e2238520a81a00ff79e5d8bf836eaf9dec0873569db5b74955` |
| contabench statute corpus `../contabench/data/statutes/corpus.json` | committed, contabench HEAD `9a708df74f5916ffdaad70efc75fec8c1f17c503` | — | `5b1781ca40f7ac25817e9119f7f95d396384134b302712de559f90154bff4f8a` |

Text in force was extracted with contabench's parser (`../contabench/scripts/statute_text.py`, struck-through wording removed). Raw pages and extracts sit in `/tmp/lcr/`, outside the repo, and are not committed artifacts.

The page hash differs on every fetch seen so far at an identical byte count (corpus record `51e3e224…749db` on 2026-11-25; earlier lane `0ebf272e…ae86f7`; this lane `c7d90996…f74ab`). The **article-level** hashes are stable: this lane's extracts of arts. 27, 31–36, 48 and 471-D are byte-identical to those recorded in `docs/legal/split-payment.md` §6, and art. 27 equals the corpus excerpt (`78440aa4…b73471`). The cause of the page-level difference was not investigated.

SHA-256 of each article extract (UTF-8, whitespace-stripped, this fetch):

| Art. | SHA-256 | Art. | SHA-256 |
|---|---|---|---|
| 27 | `78440aa4a33b99322f9921a25c465ef2d6a2dcf2c1574d43064258531db73471` | 49 | `f58600ebffc5a1487f993228f3dbe4d7124785f70a6415bf15991626e62e715b` |
| 31 | `39c35ca2fdc1bf662d04953675959145237e8b03937c294b12bad4ddeb3a099e` | 51 | `844d1bbec0d18dea8bb5e28cd3dd9684b7b898550ce756b1acf9789db1c5209c` |
| 32 | `0ad3ee1557acb88ffd44ec7ff852b32d9e56443f1b4d529bcfb02ad76b86e99b` | 52 | `765a3c75df1a4f15a45e9dd0abd2ed39207430254ba3883b80664f084aea03ec` |
| 33 | `c6e3b3d58c2af83c18b8ec10f074d5bd67026ea51a78995aeb6d9ae517210f6e` | 79 | `7a1c21fdd163aead1fa7c5e485cc77a9e928f1d03f7ec16abb7761f1c82fb430` (includes the section heading that follows it on the page) |
| 34 | `ee16b961baf5c09683f87edd6ec1cc2f4e0bf5feccf67249be94a2625e2aacab` | 343 | `737d62b246d2cb1f0f3af6ecdff74562394a02d82c2e8ab4a038ecdc58837b2c` |
| 35 | `ba3095055625eec8dd8c76d2ec8ed16623397c91e3432f7f67ef12e24e16b76b` | 344 | `16ac76d9e9dd30bcd402a17e2e87c2491d645c1b8a1d5d79e39b96d03b3dcf89` |
| 36 | `2845b51d01ae18dd25b5010934da9281208f8e3c0cc6be7ba5cc9e442a59d160` | 347 | `c2dad6802d5c857a6872b70d0621d48427a160f6eb9429290e9cc843c9106df3` |
| 39 | `75d07214852d43cb70a18837faee2489b99a714fef23781dbe2c1a3734c60f55` | 348 | `f73767757ab5979f716844eb9fc9c3c6ed593e02bef17e41287bad69cd483574` |
| 45 | `aafb1634591eb3f53825b1928eef087d8e911c2c6bc5d914f256e0e008ffb84b` | 410 | `473f1dac7eb7061206fceebe7f69dd2e6014f45b2d8ae47ca8bb802063906d0b` |
| 47 | `460fb60eedc93a81f28bccceab6ae0bf2206645f59e98b332d3ba64deb2e25e2` | 471-D | `cefb2ca13ef03d3ddbd4cf1fb86f53542c9d65497fc60c89da21d966c6127560` |
| 48 | `5c1168b2eb786dadfeccbbf90fc3e8b0287562cfedf994145b2bcce8c9973a77` | 53 | `e3dac72527868741ad9362b8f82aa49af23d40048bdd64133c19c99848d4708d` |

Limits of the source: the Planalto compilation is not the DOU publication ("Este texto não substitui o publicado no DOU"). Arts. 31–36, 39, 45, 48–55 are not in contabench's corpus; quotations rest on this fetch. No regulation (RIBS/RCBS), joint act, court decision or doctrine was read.

## 2. What the statute says (verified in the text above)

Split payment, arts. 31–35 (unchanged from `docs/legal/split-payment.md`; restated only where the duel depends on it):

- Art. 27, III and IV: split payment (arts. 31–35) and collection by the purchaser (art. 36) are two of five ways a debit is extinguished. Parágrafo único, II: these two are tied to the specific operation.
- Art. 31, caput and § 2º: providers "deverão segregar e recolher"; joint acts of CGIBS and RFB "disciplinarão o disposto nesta Subseção".
- Art. 32, § 3º: the standard procedure segregates the positive difference between debits highlighted on the e-invoice and the parts already extinguished.
- Art. 33, caput and § 7º, II (LC 227/2026): the simplified procedure is optional and "não gera direito ao adquirente contribuinte do IBS e da CBS no regime regular à apropriação de crédito pelo valor segregado e recolhido".
- Art. 34, IV: the taxpayer stays liable for any balance.
- Art. 35, § 2º: a joint act "estabelecerá a implementação gradual do split payment" and "poderá prever hipóteses em que a adoção do split payment será facultativa". No start date in arts. 31–35.
- Art. 544, II and VI: art. 35 produces effects from 2025-01-01; arts. 31–34, 47 and 48 from 2026-01-01 (residual clause). These are dates of legal effect, not of operation.

Credits, arts. 47–48 and neighbours:

- Art. 47, caput: a regular-regime taxpayer "poderá apropriar créditos do IBS e da CBS quando ocorrer a extinção por qualquer das modalidades previstas no art. 27 dos débitos relativos às operações em que seja adquirente", except personal use (art. 57) and other cases in the law.
- Art. 47, § 1º, I: appropriation is "de forma segregada para o IBS e para a CBS, vedadas, em qualquer hipótese, a compensação de créditos de IBS com valores devidos de CBS e a compensação de créditos de CBS com valores devidos de IBS".
- Art. 47, § 2º, I: the credit equals the IBS and CBS debits "destacados no documento fiscal de aquisição e extintos".
- Art. 47, § 9º, II: for a Simples supplier that did not opt for the regular regime, the credit is "em montante equivalente ao devido por meio desse regime".
- Art. 48, caput: the extinguishment requirement "ficará dispensado … exclusivamente, se não houver sido implementada nenhuma das seguintes modalidades de extinção": I split payment under arts. 31 and 32; II collection by the purchaser under art. 36. Parágrafo único: in that case the credit is conditioned on "destaque dos valores corretos do IBS e da CBS no documento fiscal eletrônico".
- Art. 48 carries no LC 227/2026 annotation in the compiled text, and the LC 227/2026 page mentions LC 214 art. 47 but shows no rewording of art. 48 (text search only).
- Art. 45, caput and § 3º: IBS and CBS balances are computed **separately** per period; a negative result is "saldo a recuperar que poderá ser utilizado para ressarcimento ou compensação".
- Art. 53: appropriated credits are used, in order, against overdue IBS/CBS balances, IBS/CBS debits of the same period, and "respectivamente" IBS and CBS debits of later periods; § 1º allows a refund request instead. Art. 39: refund of the balance, with 30/60/180-day review periods. Art. 54: the right to use credits lapses after 5 years.
- Art. 49: immune, exempt, zero-rated, deferred or suspended operations give the **purchaser** no credit. Art. 51: immunity and exemption annul prior credits, **except** exports (§ 2º, I). Art. 52: zero-rated operations keep prior credits.
- Art. 410: the Imposto Seletivo is levied once, "vedado qualquer tipo de aproveitamento de crédito do imposto com operações anteriores ou geração de créditos para operações posteriores".

Transition:

- Art. 343: IBS 0.1% in 2026. Art. 346: CBS 0.9% in 2026. Art. 348, I: amounts paid are offset against PIS/COFINS of the same period; § 1º: payment is waived for those who meet the accessory obligations; § 2º: they still owe PIS/COFINS in full.
- Art. 344: IBS 0.05% + 0.05% in 2027–2028. Art. 347: CBS at the art. 14 rate less 0.1 pp in 2027–2028.
- Nothing read in arts. 343–348 lets an IBS or CBS credit be offset against ICMS, ISS, IPI or the Imposto Seletivo. Arts. 349 onward and the ADCT transition articles were **not** read in full, so absence there is not asserted.

Exports:

- Art. 8º: exports of goods and services are immune from IBS and CBS. Art. 79: the exporter is assured "a apropriação e a utilização dos créditos" on its purchases, subject to arts. 49, 51, 47 and 52–57.
- Art. 80: a service export requires supply to a non-resident **and** consumption abroad, with listed extensions. Art. 82: supply to a trading company for export is a **suspension** that converts to zero rate after export, not an immunity at the time of sale.
- Art. 544, VI: arts. 8º and 79 produce effects from 2026-01-01, so they are not the legal basis of a 2025 export.

## 3. What the engine does

`engine/contabench_vendored/rules/transition.py` (sha256 `bd5fdb93aeaa8925d2014884ed7e424ac5eb988ee950a07684b73cfa9579aba0`, byte-identical to upstream at `9a708df`):

| Lines | Behaviour | Legal reading |
|---|---|---|
| 124–136 | `is_export` true returns every field `0.00` under one rule, `EXPORT_IMMUNITY_ALL_REGIMES` | Result consistent with the cited immunities for a **direct** export of goods. Credit maintenance (art. 79) and the art. 80/82 conditions are not modelled. |
| 342–347 | Reads one scalar `prior_stage_tax_paid_brl`, described in the prompt as "tributo destacado no documento fiscal de aquisição", with no split by tax | The amount is not identified as IBS, CBS, ICMS or PIS/COFINS. |
| 360–366 | From 2027, credit = full scalar if `prior_stage_extinguished`, `0.00` if not, capped at the DAS slice for a Simples supplier | Matches art. 47 caput, § 2º I and § 9º II **only if** art. 48 does not apply. No art. 48 branch exists. |
| 380–382 | Until 2026, credit = full scalar for `lucro_real`, zero otherwise | Declared in the prompt as a benchmark hypothesis. It is not a statement of the ICMS or PIS/COFINS credit rules. |
| 385–390 | `net_cash_payable = max(0, legacy + CBS + IBS − 2026 compensation + IS − credit)` | **One pool.** The single credit is netted against ICMS or ISS, PIS/COFINS, IPI, CBS, IBS and the Imposto Seletivo together, and any excess is discarded by the floor. |

`registry.py:266` labels the rule `LC214_ART47_SPLIT_PAYMENT_CREDIT`, citation "LC 214/2025 art. 47 & arts. 31–35". The corpus backs it with art. 47 (caput, §§ 1, 2, 3, 9) and art. 27 only.

### Three gaps between engine and statute

**G1 — art. 48 is missing.** A zero credit for `prior_stage_extinguished = false` is the statutory result only once split payment (arts. 31–32) or art. 36 "houver sido implementada". Whether either has been implemented, and whether "implementada" is assessed globally, per payment instrument or per operation, is not settled by the text read here and no implementing act was found (section 6).

**G2 — pooled credit.** The engine nets one undifferentiated credit against all taxes. The statute keeps IBS and CBS apart (art. 47 § 1º I, art. 45), lists only IBS/CBS debits and refund as uses of the credit (arts. 53, 39), and bars any credit against the Imposto Seletivo (art. 410). This lane found no provision allowing an IBS/CBS credit to reduce ICMS, ISS, IPI or IS. The prompt declares the pooled formula in `ALVO` ("menos o crédito apropriável da etapa anterior (mínimo zero)"), so the gold is correct **for the question as asked**; it is not the amount a taxpayer would owe tax by tax.

**G3 — floor at zero hides a credit balance.** Where credit exceeds the taxes it can offset, the statute produces a "saldo a recuperar" to carry forward or refund (art. 45 § 3º II, art. 53, art. 39). The engine reports `0.00` and drops the balance.

G1–G3 are properties of the upstream benchmark target. They are not changed here (contabench is read-only for this lane, and it remains the only engine). The remedy inside Somi Fiscal is annotation.

## 4. Per-example findings

Measured from `public/data/duel-replay.json`. "Line" is the `task_id` line in that file. Six examples carry the art. 47 proof step (1, 2, 3, 5, 8, 9); the baseline regrade counted five.

| # | task_id (line) | as_of | Gold primary | Credit | CBS + IBS | Legacy + IS | Credit beyond CBS + IBS | Closed-book | Statute-text | Issue |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | dev_T6_0000 (143) | 2026-06-15 | 23515.39 | 0.00 | 885.00 (waived) | 23515.39 | — | 25339.69 | 24454.69 | none in scope; art. 348 § 1º waiver applied |
| 1 | dev_T6_0001 (283) | 2027-06-15 | 212.50 | 59.20 | 72.26 (CBS 71.48, IBS 0.78) | 199.44 | 0.00 | 224.17 | 212.50 | G2, composition unknown |
| 2 | dev_T6_0002 (436) | 2029-06-15 | 0.00 | 6760.00 | 0.00 | 3981.68 (ISS) | 6760.00 | 3981.68 | 0.00 | **G2 + G3, contestable gold** |
| 3 | dev_T6_0003 (581) | 2030-06-15 | 61.32 | 55.60 | 0.00 | 116.92 (ICMS) | 55.60 | 61.32 | 61.32 | G2, citation mismatch |
| 4 | dev_T6_0004 (727) | 2032-06-15 | 76.51 | 0.00 | 64.60 | 11.91 | — | 128.58 | 76.51 | none in scope (art. 57, no prior tax) |
| 5 | dev_T6_0005 (857) | 2033-06-15 | 0.00 | 2840.00 | 0.00 | 0.00 | 2840.00 | 2485.00 | 0.00 | G3, zero-value |
| 6 | dev_T6_0006 (994) | 2026-06-15 | 22004.17 | 0.00 | 640.00 (waived) | 22004.17 | — | 23972.51 | 22004.17 | none in scope |
| 7 | dev_T6_0007 (1154) | 2027-06-15 | 107303.47 | 0.00 | 22242.49 | 85060.98 | — | 120630.08 | 107303.48 | none in scope |
| 8 | dev_T6_0008 (1289) | 2029-06-15 | 10400.76 | 0.00 | 6489.77 | 3910.99 | — | unparseable | 10400.76 | **G1**; closed-book empty |
| 9 | dev_T6_0009 (1443) | 2030-06-15 | 164.25 | 73.20 | 83.52 (CBS 59.57, IBS 23.95) | 153.93 | 0.00 | 398.18 | 164.25 | G2, composition unknown |
| 10 | dev_TRAJ_0000_2025 (1531) | 2025-06-15 | 0.00 | 0.00 | 0.00 | 0.00 | — | 0.00 | 0.00 | export, zero-value |
| 11 | dev_TRAJ_0000_2026 (1616) | 2026-06-15 | 0.00 | 0.00 | 0.00 | 0.00 | — | 0.00 | 0.00 | export, zero-value |

Notes on the rows that matter:

- **#2 dev_T6_0002.** The only tax charged is ISS, R$ 3.981,68 (CBS and IBS are zero-rated by `lc214_reduction_pct = 1.00`). The gold reaches `0.00` by netting a R$ 6.760,00 credit, cited to art. 47, against ISS. This lane found no provision that lets an IBS/CBS credit reduce ISS. Under separate computation the result would be ISS R$ 3.981,68 payable and an IBS/CBS balance to recover (art. 52 keeps the credit for a zero-rated sale; arts. 45, 53, 39). The closed-book answer was exactly `3981.68` and is scored as wrong. **Displaying this row as "model wrong, engine right" without annotation is the largest legal exposure in the duel.** Whether ISS admits any offset was not checked against LC 116/2003 in full; a lawyer must confirm.
- **#3 dev_T6_0003.** CBS and IBS are zero; the credit of R$ 55,60 reduces ICMS. That is plausible only if the R$ 55,60 is ICMS highlighted on the purchase (LC 87/1996 credit rules, not read here), yet the proof step cites LC 214 art. 47. Both model arms match the gold, so no scoring harm; the citation on the step is the issue.
- **#5 dev_T6_0005.** No tax is charged in 2033 (zero rate), so `0.00` payable is right as a payable amount, and the R$ 2.840,00 credit is silently dropped (G3). Low teaching value: the result is zero regardless of the credit rule.
- **#8 dev_T6_0008.** The only row with `prior_stage_extinguished = false` (line 1182). The zero credit assumes art. 48 does not apply in 2029. The closed-book record is empty (`parsed_ok: false`, `raw_text: ""`), so the row shows a parsing failure, not a legal disagreement.
- **#1 and #9.** The credit does not exceed CBS + IBS in total, so the gold equals a segregated computation **if** the credit splits between CBS and IBS within each tax's debit (#1: at most R$ 0,78 of IBS credit usable; #9: credit R$ 73,20 exceeds CBS R$ 59,57, so at least R$ 13,63 must be IBS credit). The facts do not give the split.
- **#10 and #11.** Direct export of goods by a `lucro_presumido` seller, no prior tax. Both arms answer `0.00`. For 2025 the basis is the legacy immunities only; LC 214 arts. 8º and 79 take effect in 2026. The rule cites Lei 10.637/2002 art. 5º and Lei 10.833/2003 art. 6º, which belong to the non-cumulative PIS/COFINS statutes; whether they are the right basis for a `lucro_presumido` (cumulative) exporter was **not verified** here. The zero result is not in doubt on that account in this lane's reading, only the citation fit.

## 5. Annotation language (pt-BR, ready to paste)

Rules for use: sentence case, no exclamation marks, article numbers kept. Do not shorten in a way that removes the conditional. `{…}` are values read from the artifact at runtime, never typed.

### 5.1 General notes for the duel panel

**Nota do painel (sempre visível)**
> Os valores de referência deste duelo seguem a definição de alvo do benchmark, declarada no enunciado de cada exemplo. Em alguns exemplos essa definição simplifica a apuração prevista em lei. As notas abaixo indicam onde. Nada aqui é orientação fiscal, contábil ou jurídica, e o texto não foi revisado por advogado ou contador.

**Crédito condicionado à extinção do débito (rótulo no lugar do ID `LC214_ART47_SPLIT_PAYMENT_CREDIT`)**
> Crédito condicionado à extinção do débito da etapa anterior (LC 214/2025, art. 47)

**Sobre o art. 48**
> O art. 47 da LC 214/2025 condiciona o crédito de IBS e de CBS à extinção do débito da etapa anterior. O art. 48 dispensa essa condição enquanto não houver sido implementado o split payment (arts. 31 e 32) nem o recolhimento pelo adquirente (art. 36); nesse caso, o crédito depende do destaque correto no documento fiscal. O motor não modela o art. 48. Neste exemplo, "débito anterior extinto" é um dado do cenário, não uma constatação sobre operação real, e o exemplo não afirma que o split payment esteja em operação.

**Sobre o crédito único (pooling)**
> O benchmark trata o crédito da etapa anterior como um valor único, abatido da soma de todos os tributos da operação, com piso em zero. A LC 214/2025 determina apuração segregada de IBS e de CBS, sem compensação entre os dois (art. 47, § 1º, I, e art. 45), e veda crédito de Imposto Seletivo (art. 410). Esta revisão não localizou previsão de uso de crédito de IBS ou de CBS para reduzir ICMS, ISS ou IPI. O valor de referência responde à pergunta do benchmark; não é a apuração tributo a tributo.

**Sobre saldo credor**
> Quando o crédito supera o débito, a lei prevê saldo a recuperar, que pode ser compensado em períodos seguintes ou ter o ressarcimento solicitado (LC 214/2025, arts. 45, § 3º, II, 53 e 39). O benchmark registra apenas "a recolher: R$ 0,00" e não mostra esse saldo.

**Sobre exportação**
> As exportações são imunes ao IBS e à CBS, com manutenção dos créditos das aquisições (LC 214/2025, arts. 8º e 79, com efeitos a partir de 2026). O exemplo supõe exportação direta de bens. Não trata de venda a comercial exportadora (art. 82), de exportação de serviços (art. 80) nem do ressarcimento de créditos.

**Sobre alíquotas após 2026**
> As alíquotas de referência usadas de 2027 em diante são hipóteses do benchmark, informadas no enunciado. Não são alíquotas fixadas em lei.

### 5.2 Per-example annotations

**dev_T6_0001** — etiqueta: `hipótese de crédito`
> O crédito de R$ {recoverable_credit_brl} é abatido do total de ICMS, Imposto Seletivo, CBS e IBS. O resultado coincide com a apuração segregada apenas se esse crédito for de CBS e de IBS em valores que não superem o débito de cada um (CBS R$ {cbs_highlighted_brl}, IBS R$ {ibs_highlighted_brl}). O enunciado não informa essa composição.

**dev_T6_0002** — etiqueta: `gabarito contestável`
> Exemplo contestável. O único tributo cobrado é o ISS, de R$ {legacy_tax_brl}; CBS e IBS estão com alíquota zero. O valor de referência chega a R$ 0,00 porque o benchmark abate desse ISS um crédito de R$ {recoverable_credit_brl} atribuído ao art. 47 da LC 214/2025. Esta revisão não localizou previsão legal para usar crédito de IBS ou de CBS contra o ISS. Em apuração tributo a tributo, o ISS seria devido e o crédito de IBS e de CBS formaria saldo a recuperar (arts. 45, 52 e 53). A resposta do modelo sem o texto legal, R$ {closed_book.predicted_tax_brl}, é igual ao ISS e foi contada como erro pela regra do benchmark. Não use este exemplo como evidência de erro do modelo. Ponto pendente de revisão por advogado.

**dev_T6_0003** — etiqueta: `hipótese de crédito`
> CBS e IBS estão com alíquota zero; o crédito de R$ {recoverable_credit_brl} reduz o ICMS. Isso só é coerente se o valor for ICMS destacado na aquisição, regido pela legislação do ICMS, e não crédito de IBS ou de CBS. O passo de prova cita o art. 47 da LC 214/2025, que trata de IBS e de CBS. Os dois modos do modelo coincidem com o valor de referência.

**dev_T6_0005** — etiqueta: `resultado zero, baixo valor didático`
> Não há tributo a recolher porque a operação está com alíquota zero em 2033. O crédito de R$ {recoverable_credit_brl} não altera o resultado e não aparece como saldo a recuperar, embora a lei mantenha o crédito em operações com alíquota zero (art. 52) e preveja compensação futura ou ressarcimento (arts. 53 e 39). O exemplo mostra pouco sobre a regra de crédito.

**dev_T6_0008** — etiqueta: `depende do art. 48` e `resposta sem leitura`
> O crédito é zero porque o cenário informa que o débito da etapa anterior não foi extinto (art. 47). O motor não aplica a dispensa do art. 48, válida enquanto o split payment e o recolhimento pelo adquirente não estiverem implementados. Se a dispensa valesse na data do exemplo, o crédito dependeria apenas do destaque correto no documento fiscal e o valor a recolher seria outro. Esta revisão não confirmou se alguma dessas modalidades foi implementada.
>
> A resposta do modelo sem o texto legal não pôde ser lida (saída vazia ou cortada) e foi contada como erro. É uma falha de formato, não uma divergência jurídica.

**dev_T6_0009** — etiqueta: `hipótese de crédito`
> O crédito de R$ {recoverable_credit_brl} supera a CBS da operação (R$ {cbs_highlighted_brl}). O resultado coincide com a apuração segregada apenas se parte do crédito for de IBS, dentro do débito de IBS (R$ {ibs_highlighted_brl}). O enunciado não informa essa composição.

**dev_TRAJ_0000_2025** — etiqueta: `resultado zero, baixo valor didático`
> Exportação direta de bens em 2025: nenhum tributo sobre o consumo é exigido e os dois modos do modelo respondem R$ 0,00. Em 2025 o fundamento é a legislação anterior à reforma; os arts. 8º e 79 da LC 214/2025 produzem efeitos a partir de 2026. O exemplo não distingue os modos do modelo e não trata dos créditos do exportador.

**dev_TRAJ_0000_2026** — etiqueta: `resultado zero, baixo valor didático`
> Exportação direta de bens em 2026: imune ao IBS e à CBS (LC 214/2025, arts. 8º e 79) e sem tributo anterior no cenário. Os dois modos do modelo respondem R$ 0,00. O exemplo não distingue os modos do modelo e não trata da manutenção nem do ressarcimento dos créditos do exportador.

Examples 0, 4, 6 and 7 need no credit, export or zero-value annotation from this lane. They still fall under the general note on post-2026 rates where applicable (4 and 7).

### 5.3 Wording to avoid

| Avoid | Why | Use |
|---|---|---|
| "Sem split payment, sem crédito" | Art. 48 says the opposite while the modes are not implemented | The art. 48 note |
| "O modelo errou o crédito" on dev_T6_0002 | The gold itself rests on a pooled credit this lane could not ground in the statute | "Diverge do valor de referência do benchmark" |
| "Crédito de IBS/CBS abate o ISS/ICMS" | Not found in the text read | The pooling note |
| "Imposto zero" for a credit-covered or zero-rated row | Hides a balance to recover | "A recolher: R$ 0,00" plus the credit-balance note |
| "Exportação isenta" | The statute says "imunes" (arts. 8º, 79) | "Imune" |
| "Em vigor" / "ainda não em vigor" for split payment | Legal effect (art. 544) differs from operation, which is unverified | "Previsto em lei; implantação gradual por ato conjunto" |
| "Regra do split payment" as a label for the art. 47 step | The step models the credit condition, not the mechanism | "Crédito condicionado à extinção do débito (art. 47)" |

## 6. Dead ends and unverified points

- No CGIBS/RFB joint act implementing split payment (art. 31 § 2º, art. 35 § 2º) or art. 36 was found or ruled out. `cgibs.gov.br/` returned HTTP 200 with no "split payment" or "ato conjunto" string in the landing page; `cgibs.gov.br/legislacao` and one guessed RFB reform page returned 404; the RFB norms search is a JavaScript application and returned no results to `curl`; a DuckDuckGo HTML query returned HTTP 202 without usable results. **Whether either mode "foi implementada" at any date is unknown.**
- `webfetch` could not open the Planalto pages; `curl` with a browser user-agent worked.
- The regulations of IBS and CBS were not located or read.
- LC 116/2003, LC 87/1996, Lei 10.637/2002 and Lei 10.833/2003 were not re-read in this lane. Statements about ISS having no credit mechanism, ICMS credits, and the PIS/COFINS export basis for cumulative-regime sellers are **inferences or recollection, not verified here**.
- The Federal Constitution (art. 156-A and ADCT arts. 125–133 as amended by EC 132/2023) was not read in this lane.
- LC 214 arts. 349 onward (reference-rate setting, ICMS credit balances in transition) were not read.
- The 2026 gold values for examples 0 and 6 (PIS/COFINS arithmetic, art. 348 compensation) were not legally reviewed beyond confirming that the waiver of art. 348 § 1º is what the engine applied.

## 7. What a human lawyer still has to review

1. **Art. 48 trigger.** Is "implementada" assessed nationally, per payment arrangement, per taxpayer group or per operation? Does a partial or optional rollout under art. 35 § 2º end the waiver for everyone? What is the status on the date the copy is published?
2. **Existence and content of joint acts and regulations** on arts. 31–36, including any schedule, and whether art. 33 § 7º II (no credit under the simplified procedure) interacts with art. 48.
3. **dev_T6_0002.** Confirm that no rule allows an IBS/CBS credit against ISS, and decide whether the row may be shown at all, shown only with the "gabarito contestável" note, or removed. This lane recommends not presenting it as a model error.
4. **Pooling in general.** Confirm the reading of art. 47 § 1º I, art. 45 and art. 53 against the regulations, and whether any transition rule (LC 214 arts. 349 onward, ADCT) creates cross-tax offsets not seen here.
5. **Pre-2027 credit hypothesis.** The benchmark gives `lucro_real` a full credit and `lucro_presumido` none until 2026. No duel row uses it with a non-zero amount, but presets or other screens may; it needs a professional's wording.
6. **Export rows.** Citation fit for a cumulative-regime exporter in 2025; whether "direct export" should be stated on screen; treatment of IS on exports (arts. 426–427 were only skimmed).
7. **Zero-rate versus immunity versus exemption** in the annotations (arts. 49, 51, 52): confirm that `lc214_reduction_pct = 1.00` is always "alíquota zero" in the sense of art. 52.
8. **Liability wording.** Whether "não é orientação fiscal, contábil ou jurídica" is sufficient for a public tool aimed at accountants, and whether CFC or OAB rules require anything further.
9. **The Portuguese text in section 5** as a whole. It was written by a machine from the statute and has had no professional review.

## 8. Integration notes

- The annotations need per-example placement. `public/data/duel-replay.json` is owned by the artifact lane and `src/modules/duel/**` by the duel UI lane; this lane wrote neither. If annotations are embedded in the artifact, its hash and `artifact-manifest.json` change.
- If curation drops rows, drop by a rule stated in advance (for example "exclude rows whose gold depends on G2 with credit beyond CBS + IBS") and say so; removing only rows where the model looks good or bad would be selection.
- The upstream fix for G1–G3 is a contabench decision (split the credit by tax, add an art. 48 input, report the balance to recover, add arts. 45, 48, 52, 53 to the corpus). It would change gold values and invalidate recorded answers. Not attempted here.
- `docs/legal/split-payment.md` stays valid; its "Sobre o crédito" paragraph is superseded by the longer art. 48 note in 5.1 only where space allows.

## 9. Addendum — artifact regenerated during this review

While this file was being written another lane regenerated `public/data/duel-replay.json` in the working tree (uncommitted; sha256 `7ad8a1d986216e996c5d20637f3956357d78c95a1b50e41efd8bb75af14efdd6` when read). Sections 3–5 were measured on the committed version (`ac18257d…2a6e3e`, HEAD `9de366f`). Checked against the new file:

- 16 examples. The ten `dev_T6_*` rows and `dev_TRAJ_0000_2025` have identical `facts` and `ground_truth`, so the findings and annotations for them stand. Line numbers in section 4 refer to the committed file only.
- `dev_TRAJ_0000_2026` is no longer shown; its annotation in 5.2 is unused.
- Five new rows `dev_TRAJ_0001_{2025,2026,2027,2030,2033}`: domestic service, `lucro_presumido`, no prior-stage tax, not an export, no art. 47 step. They raise no credit, pooling, export or zero-value issue. Their legal content was **not otherwise reviewed** here.
- Each example now carries `curation.tier`, `curation.flags` and `curation.notes_pt`. The flags agree with this review: the same six rows are `contestable_premise`, and `credit_exceeds_ibs_cbs_debit` marks the same three rows (0002, 0003, 0005).

Four points in the new `notes_pt` need a change or an addition:

| Where | Current text | Problem | Replacement |
|---|---|---|---|
| All six art. 47 rows | "O split payment não está em operação; o exemplo não depende de ele estar em vigor…" | States as fact something no lane verified (section 6). | "Esta revisão não confirmou se o split payment está em operação. O exemplo não depende disso, apenas do dado hipotético de extinção do débito." |
| `dev_T6_0008` | "O crédito informado … foi negado porque o enunciado marca o débito do fornecedor como não extinto…" | Omits art. 48, the provision that makes the denial conditional. | Append the `dev_T6_0008` annotation of 5.2 (first paragraph). |
| `dev_T6_0002` | "…a diferença reduz tributos legados ou é descartada no piso zero. O produto não afirma que a lei permite essa compensação." | Does not say that the closed-book answer equals the ISS charged and is counted as an error. | Append: "A resposta do modelo sem o texto legal é igual ao ISS da operação e foi contada como erro pela regra do benchmark. Não use este exemplo como evidência de erro do modelo." |
| All notes with amounts | "R$ 6760.00" | Not pt-BR money format. | Format at render time as "R$ 6.760,00". |

The remaining notes ("hipótese do benchmark declarada no ALVO", "o art. 47, § 1º, I … exige apropriação segregada", the export control note) are consistent with the text read here.
