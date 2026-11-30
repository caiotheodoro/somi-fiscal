# Split payment (LC 214/2025, arts. 31–35) — claim-safe framing

Status: research note for product copy. Not legal advice. Review by a Brazilian tax lawyer is still required before publication.

Text basis: compiled LC 214/2025 on planalto.gov.br (`https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm`), fetched 2026-11-30 UTC, 5,403,923 bytes, page SHA-256 `0ebf272e…ae86f7`. The compiled text already carries the amendments of LC 227/2026. Articles were extracted with contabench's own parser (`../contabench/scripts/statute_text.py`, struck-through wording removed). See "Provenance and limits" at the end.

## 1. What the statute says

| # | Statement | Where |
|---|---|---|
| 1 | Split payment is one of five ways an IBS/CBS debit is extinguished: offset with credits, payment by the taxpayer, collection at financial settlement (split payment), collection by the purchaser, payment by a responsible party. | art. 27, I–V |
| 2 | In payment transactions for goods or services, payment service providers and payment-system operators "deverão segregar e recolher" IBS and CBS to the CGIBS and RFB at financial settlement. | art. 31, caput |
| 3 | There are two procedures: standard (art. 32) and simplified (art. 33). | art. 31, § 1º (LC 227/2026) |
| 4 | Joint acts of the CGIBS and RFB regulate the whole subsection, taking into account each payment arrangement. | art. 31, § 2º |
| 5 | Scope covers open and closed, public and private arrangements, including those not regulated by the Central Bank. | art. 31, § 3º |
| 6 | Standard procedure: the originator of the payment sends data linking the operation to the payment and identifying the IBS/CBS amounts. Before funds reach the supplier, the provider queries a CGIBS/RFB system. The amount segregated is the **positive difference** between the debits highlighted on the e-invoice and the part already extinguished by any art. 27 mode. | art. 32, §§ 1º–3º |
| 7 | If the query cannot be made, the provider segregates the debit amount from the data received; CGIBS/RFB recompute and return any excess to the supplier within 3 business days. | art. 32, § 4º |
| 8 | Simplified procedure is **optional**, uses a pre-set percentage of the operation value, set by CGIBS (IBS) and RFB (CBS), which may vary by sector or taxpayer and "não guardará relação" with the debit actually due. | art. 33, caput, §§ 1º–2º |
| 9 | Originating a payment without identifying the IBS/CBS amounts implies choosing the simplified procedure. | art. 33, § 2º-A (LC 227/2026) |
| 10 | Unused simplified-procedure amounts go back to the supplier within 3 business days of the close of the assessment period. | art. 33, § 4º |
| 11 | A joint act **may** impose the simplified procedure for sales to purchasers outside the regular regime while the standard procedure is not working adequately. | art. 33, § 6º |
| 12 | Amounts collected under the simplified procedure give the regular-regime purchaser **no credit** for the segregated amount. | art. 33, § 7º, II (LC 227/2026) |
| 13 | Segregation happens on the settlement date; instalment sales are split proportionally per instalment; early settlement of receivables does not change this. | art. 34, I–III |
| 14 | The taxpayer stays liable for any balance of IBS/CBS, by the tax event and due date. | art. 34, IV |
| 15 | Payment providers must segregate and collect but are **not** tax-liable parties for the IBS/CBS of the operations they settle. | art. 34, V, a–b |
| 16 | The federal Executive and CGIBS must approve a budget to develop, implement, operate and maintain the system. | art. 35, caput |
| 17 | Split payment must start **simultaneously**, in operations with purchasers who are not regular-regime taxpayers, for the main electronic payment instruments used in those operations (those predominantly used in retail). | art. 35, §§ 1º and 3º |
| 18 | A joint act of CGIBS and RFB "estabelecerá a implementação gradual do split payment" and "poderá prever hipóteses em que a adoção do split payment será facultativa". | art. 35, § 2º, I–II |
| 19 | While neither split payment (arts. 31–32) nor collection by the purchaser (art. 36) has been implemented, the extinguishment requirement for taking credits is **waived**; the credit then depends on the correct IBS/CBS amounts being highlighted on the e-invoice. | art. 48, caput and parágrafo único |
| 20 | Penalties tied to split payment are non-tax administrative penalties on **payment providers**: 0.1 UPF per transaction (failure to segregate), 3% per month on amounts not remitted, 0.001 UPF per transaction per day (late reporting), with a tolerance band set by joint act. | art. 471-D (LC 227/2026) |
| 21 | Effects: art. 35 from 1 Jan 2025; arts. 31–34 fall in the residual clause, 1 Jan 2026. | art. 544, II and VI |

### What the statute does not say

- **No go-live date.** Arts. 31–35 contain no date on which split payment starts operating. Art. 544 gives dates from which the provisions produce legal effects, not a date on which the system works.
- **No single switch-on for all operations.** Art. 35 § 2º I mandates gradual implementation. The only simultaneity rule (art. 35 § 1º) concerns sales to non-regular-regime purchasers on the main retail payment instruments.
- **No list of payment instruments.** Pix, card and boleto are not named in arts. 31–35. "Main instruments" is defined only as those predominantly used in retail (art. 35 § 3º).
- **No rule that the full tax is taken from every payment.** Under the standard procedure the amount is a positive difference and can be zero (art. 32 § 3º). Under the simplified procedure it is a pre-set percentage unrelated to the actual debit (art. 33 § 2º III).
- **No taxpayer fine in arts. 31–35.** Art. 471-D penalises payment providers, not sellers or buyers, and none of its figures is 75%.

The mention of "24 months from 1 January 2027" in art. 471-D § 3º I sets a ceiling for the tolerance band of provider penalties. It is not a start date for split payment and must not be presented as one.

### Unverified

- Whether any CGIBS/RFB joint act under art. 31 § 2º or art. 35 § 2º has been published, and what schedule it sets. The only joint acts in contabench's corpus are Atos Conjuntos RFB/CGIBS 4/2026 and 7/2026, cited there for e-invoice obligation dates. Nothing in this lane confirms or rules out a split-payment act.
- Whether split payment is operating for any instrument or taxpayer group today.
- The IBS/CBS regulations (RIBS/RCBS) on this topic. Not read.
- The 75% figure of Lei 9.430/1996 art. 44. Not read in this lane; it is used by contabench as a loss profile and is unrelated to arts. 31–35.

## 2. Allowed and forbidden claims

| Forbidden | Why | Safe replacement |
|---|---|---|
| "Split payment starts on 1 January 20XX" / countdown timers | No date in arts. 31–35; schedule delegated to joint act (art. 35 § 2º I) | "Split payment is provided for in law; the rollout is gradual and set by joint act of CGIBS and RFB." |
| "Every Pix/card/boleto payment will have the tax withheld" | Instruments not named; optional hypotheses allowed (art. 35 § 2º II); art. 36 covers instruments that cannot segregate | "The law provides for IBS/CBS to be segregated at settlement by payment providers, under procedures still to be detailed by joint act." |
| "X% of your invoice will be intercepted" as fact | Standard = positive difference; simplified = percentage not yet verified by us | "Hypothetical scenario: if R$ X were segregated at settlement…" |
| "75% fine per invoice" | Not in arts. 31–35 or 471-D | Do not associate any taxpayer fine with split payment. |
| "Without split payment you lose your credit" | Art. 48 waives the extinguishment condition while the modes are not implemented | "Once the collection modes are implemented, credit depends on the prior-stage debit being extinguished (art. 47). Until then art. 48 applies." |
| "Split payment is in force" (unqualified) | Legal effect ≠ operation; operation unverified | "Provided for in LC 214/2025; operation depends on implementation." |
| "Your bank becomes liable for your tax" | Art. 34 V b | "Payment providers segregate and remit; they are not tax-liable for the operation." |

## 3. Copy — Português

**Título curto**
Split payment: previsto em lei, implantação gradual.

**Uma linha (rótulo/tooltip)**
O split payment está previsto nos arts. 31 a 35 da LC 214/2025. A implantação é gradual e depende de ato conjunto do Comitê Gestor do IBS e da Receita Federal.

**Parágrafo explicativo**
A LC 214/2025 prevê que, nas transações de pagamento, o IBS e a CBS sejam segregados e recolhidos no momento da liquidação financeira (art. 31). A lei descreve um procedimento padrão (art. 32) e um procedimento simplificado, opcional (art. 33). Ela não fixa a data em que o mecanismo começa a operar: cabe a ato conjunto do Comitê Gestor do IBS e da Receita Federal estabelecer a implantação gradual e indicar os casos em que a adoção será facultativa (art. 35, § 2º). O Somi Fiscal não informa se o split payment já se aplica à sua operação, ao seu meio de pagamento ou a uma data específica.

**Aviso de cenário (laboratório de caixa)**
Cenário hipotético. Os valores retidos e os prazos são parâmetros escolhidos por você, não regras em vigor. O cálculo mostra apenas o efeito de prazo no caixa; não altera o imposto calculado pelo motor.

**Sobre o crédito (linha do art. 47)**
O art. 47 condiciona o crédito de IBS e CBS à extinção do débito da etapa anterior. O art. 48 dispensa essa condição enquanto não estiverem implementados o split payment (arts. 31 e 32) e o recolhimento pelo adquirente (art. 36); nesse caso, o crédito depende do destaque correto no documento fiscal. Neste simulador, "débito anterior extinto" é um dado informado no cenário, não uma constatação sobre a sua operação.

**Sobre responsabilidade**
O contribuinte continua responsável por eventual saldo de IBS e CBS (art. 34, IV). Os prestadores de serviços de pagamento segregam e recolhem os valores, mas não são responsáveis tributários pela operação (art. 34, V).

**Rodapé**
Texto informativo com base na LC 214/2025, com as alterações da LC 227/2026, consultada em planalto.gov.br em 30/11/2026. Não é orientação fiscal, contábil ou jurídica.

## 4. Copy — English

**Short title**
Split payment: in the statute, rolled out gradually.

**One line (label/tooltip)**
Split payment is provided for in arts. 31–35 of LC 214/2025. Rollout is gradual and depends on a joint act of the IBS Management Committee (CGIBS) and the Federal Revenue (RFB).

**Explainer paragraph**
LC 214/2025 provides that, in payment transactions, IBS and CBS are to be segregated and remitted at financial settlement (art. 31). The statute describes a standard procedure (art. 32) and an optional simplified procedure (art. 33). It sets no date on which the mechanism starts operating: a joint act of CGIBS and RFB is to establish the gradual implementation and may make adoption optional in some cases (art. 35, § 2º). Somi Fiscal does not tell you whether split payment already applies to your transaction, payment method or any specific date.

**Scenario warning (cash lab)**
Hypothetical scenario. Withheld amounts and lags are parameters you choose, not rules in force. The result shows cash-timing effect only; it does not change the tax computed by the engine.

**On credits (art. 47 row)**
Art. 47 conditions IBS/CBS credit on the prior-stage debit being extinguished. Art. 48 waives that condition while split payment (arts. 31–32) and collection by the purchaser (art. 36) have not been implemented; the credit then depends on the correct amounts being highlighted on the e-invoice. In this simulator, "prior-stage debit extinguished" is a scenario input, not a finding about your transaction.

**On liability**
The taxpayer remains liable for any IBS/CBS balance (art. 34, IV). Payment service providers segregate and remit the amounts but are not tax-liable for the operation (art. 34, V).

**Footer**
Informational text based on LC 214/2025 as amended by LC 227/2026, consulted on planalto.gov.br on 2026-11-30. Not tax, accounting or legal advice.

## 5. How this maps to the engine

- contabench is the only tax engine. It does not model the split-payment mechanism of arts. 31–35. It models only the credit condition, as rule `LC214_ART47_SPLIT_PAYMENT_CREDIT` (`engine/contabench_vendored/rules/registry.py:266`, citation "LC 214/2025 art. 47 & arts. 31–35").
- `engine/contabench_vendored/rules/transition.py:343,361` sets the recoverable credit to `0.00` from 2027 whenever the input `prior_stage_extinguished` is false. There is no art. 48 branch. A zero credit from that path is therefore correct only under the assumption that one of the art. 48 modes has been implemented for that operation. Art. 48 is also absent from `../contabench/data/statutes/corpus.json`.
- One recorded example carries this input: `public/data/duel-replay.json`, `examples[8].facts.prior_stage_extinguished = false` (line 1182). Wherever that row is shown, pair it with the "On credits" copy above.
- `public/data/scenario-vectors.json` carries the warning "Hypothetical cash-timing arithmetic only; not a statement that split payment is in force." Keep it visible.
- The rule ID contains `SPLIT_PAYMENT`. Do not render the raw ID as a user-facing label; use "Crédito condicionado à extinção do débito (art. 47)" / "Credit conditioned on extinguishment (art. 47)".

## 6. Provenance and limits

| Item | Value |
|---|---|
| Source page | `https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm` |
| This fetch | 2026-11-30 UTC, 5,403,923 bytes, SHA-256 `0ebf272e93ed9e7d228903542206c3f0f63cbe875098b4f4254d63cf58ae86f7` |
| contabench corpus record of the same page | fetched 2026-11-25, 5,403,923 bytes, SHA-256 `51e3e22407e805553c35ea6bc25792ac535140d917858b00799d8612091749db` (`../contabench/data/statutes/corpus.json`, file SHA-256 `5b1781ca…bff4f8a`) |
| Cross-check | Art. 27 extracted from this fetch is byte-identical to the corpus excerpt (SHA-256 `78440aa4a33b99322f9921a25c465ef2d6a2dcf2c1574d43064258531db73471`) |

The page hash differs from the corpus record although the byte count is the same. The cause was not investigated; only art. 27 was compared.

Extracted-article SHA-256 (UTF-8 text from the parser, this fetch; these are **not** committed artifacts):

| Article | SHA-256 |
|---|---|
| 31 | `39c35ca2fdc1bf662d04953675959145237e8b03937c294b12bad4ddeb3a099e` |
| 32 | `0ad3ee1557acb88ffd44ec7ff852b32d9e56443f1b4d529bcfb02ad76b86e99b` |
| 33 | `c6e3b3d58c2af83c18b8ec10f074d5bd67026ea51a78995aeb6d9ae517210f6e` |
| 34 | `ee16b961baf5c09683f87edd6ec1cc2f4e0bf5feccf67249be94a2625e2aacab` |
| 35 | `ba3095055625eec8dd8c76d2ec8ed16623397c91e3432f7f67ef12e24e16b76b` |
| 36 | `2845b51d01ae18dd25b5010934da9281208f8e3c0cc6be7ba5cc9e442a59d160` |
| 48 | `5c1168b2eb786dadfeccbbf90fc3e8b0287562cfedf994145b2bcce8c9973a77` |
| 471-D | `cefb2ca13ef03d3ddbd4cf1fb86f53542c9d65497fc60c89da21d966c6127560` |

The art. 35 and 36 extracts include the trailing subsection heading that follows them on the page, so their hashes cover that heading too.

Limits: the Planalto compiled text is not the official DOU publication. Arts. 31–36, 48 and 471-D are not in contabench's committed corpus, so the quotations here rest on this lane's fetch alone. LC 227/2026 was read only through the compiled annotations, not from its own text.
