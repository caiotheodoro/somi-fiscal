# legal-split-payment — lane report

Lane: research. Output: `docs/legal/split-payment.md` (claim table, allowed/forbidden claims, pt-BR and en copy, engine mapping, provenance). No other file touched.

**Headline:** the existing README framing is supported by the statute, but the engine's art. 47 credit rule has no art. 48 waiver, so any "credit = 0 because prior stage not extinguished" row needs a caveat.

## Verified facts

Source: compiled LC 214/2025 from planalto.gov.br, fetched 2026-11-30 UTC to `/tmp/lcp214_lsp.htm` (5,403,923 bytes, SHA-256 `0ebf272e93ed9e7d228903542206c3f0f63cbe875098b4f4254d63cf58ae86f7`), parsed with `../contabench/scripts/statute_text.py`. Extract saved at `/tmp/lc214_arts_lsp.txt` (SHA-256 `ca2867e9…db6f0d02`), outside the repo.

- Art. 27 III lists split payment as one of five debit-extinguishment modes "nos termos dos arts. 31 a 35". Extract is byte-identical to the committed corpus excerpt (`../contabench/data/statutes/corpus.json`, excerpt SHA-256 `78440aa4…b73471`).
- Art. 31 caput: payment providers "deverão segregar e recolher" IBS/CBS at settlement. § 2º: joint acts of CGIBS and RFB regulate the subsection.
- Art. 32 § 3º: standard procedure segregates the positive difference between highlighted debits and parts already extinguished. § 4º: fallback with refund of excess in 3 business days.
- Art. 33: simplified procedure is optional, uses a pre-set percentage unrelated to the actual debit; § 7º II gives the regular-regime purchaser no credit for it.
- Art. 34 IV: taxpayer remains liable for the balance. V b: providers are not tax-liable.
- Art. 35 § 1º: simultaneous start only for sales to non-regular-regime purchasers on main retail instruments. § 2º: joint act "estabelecerá a implementação gradual" and may make adoption optional.
- Arts. 31–35 contain no go-live date and name no payment instrument (no Pix, card or boleto).
- Art. 48: extinguishment requirement for credits is waived while neither split payment (arts. 31–32) nor art. 36 has been implemented.
- Art. 471-D (LC 227/2026): split-payment penalties are non-tax administrative penalties on payment providers (0.1 UPF/transaction, 3%/month, 0.001 UPF/transaction/day). No 75% figure.
- Art. 544 II and VI: art. 35 produces effects from 1 Jan 2025; arts. 31–34 from 1 Jan 2026 (residual clause).
- The compiled text carries LC 227/2026 amendments in arts. 31, 32, 33, 34, 47 and 471-D.
- `README.md:7` framing ("implementação é gradual e depende de ato conjunto do CGIBS e da Receita") matches art. 31 § 2º and art. 35 § 2º.
- Vendored engine equals upstream: `engine/contabench_vendored/rules/transition.py` and `../contabench/src/contabench/rules/transition.py` both SHA-256 `bd5fdb93…a9579aba0`; `registry.py` both `1f5bc005…7d1ec`. contabench HEAD `9a708df`.
- Engine models only the credit condition: `engine/contabench_vendored/rules/registry.py:266` (`LC214_ART47_SPLIT_PAYMENT_CREDIT`, valid_from 2027-01-01) and `transition.py:343,361` (credit `0.00` from 2027 when `prior_stage_extinguished` is false). No art. 48 branch.
- Corpus excerpts for that rule are art. 47 (caput, §1, §2, §3, §9) and art. 27 only. Arts. 31–36 and 48 are not in the corpus.
- `public/data/duel-replay.json` (SHA-256 `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e`) has one example with `prior_stage_extinguished: false` (`examples[8].facts`, line 1182) and 11 with `true`. `public/data/presets.json` has none.
- `public/data/scenario-vectors.json` (SHA-256 `b6c820e9…cf71e97`) has 5 vectors and the warning "Hypothetical cash-timing arithmetic only; not a statement that split payment is in force."
- `src/modules/scenario-lab/copy.ts:10-22` already disclaims in both languages that split payment is in force; consistent with this lane's copy.

## Conjectures

- The art. 471-D § 3º I reference to "24 months from 1 January 2027" suggests the legislator expects operation around 2027. This is inference; the text is a penalty tolerance ceiling, not a start date. Not to be used in copy.
- The Planalto page hash differs from the corpus record (`51e3e224…749db`, fetched 2026-11-25) at identical byte count. Possibly a small in-place edit or a different response variant. Not investigated beyond art. 27 matching.

## Dead ends

- `webfetch` on the Planalto URL failed; `curl` with a browser user-agent returned HTTP 200.
- Landing pages of `cgibs.gov.br` and RFB's "reforma tributária do consumo" page returned 200 but contained no "split payment" string. No joint act on split payment was found or ruled out.
- contabench's raw statute cache (`data/statutes/raw/`) is not committed, so the corpus's page hash could not be reproduced locally.

## Measurements

None beyond hashes and counts above. No tests were run; nothing in this lane is executable.

## Unverified

- Existence and content of any CGIBS/RFB joint act implementing split payment.
- Whether split payment operates today for any instrument.
- RIBS/RCBS regulation text.
- Lei 9.430/1996 art. 44 (75%) text. Not read here.
- LC 227/2026 own text; read only via Planalto's compiled annotations.

## Integration risks

1. **Art. 48 gap in the engine.** From 2027 the engine zeroes the credit when `prior_stage_extinguished` is false, with no art. 48 waiver. If the UI presents that zero as the legal result, it overstates the law for any period in which the modes are not implemented. Engine cannot be changed in this lane. Mitigation: show the "Sobre o crédito / On credits" copy next to that proof row and treat the flag as a scenario input. Upstream fix would be a contabench decision (new input such as "collection mode implemented", plus art. 48 locator in `scripts/build_statute_corpus.py`).
2. **Rule ID wording.** `LC214_ART47_SPLIT_PAYMENT_CREDIT` shown raw implies split payment is operating. Use a human label.
3. **Rule citation.** The registry cites "art. 47 & arts. 31–35" but the corpus backs only arts. 47 and 27. A per-row citation panel that promises statute text for arts. 31–35 will have none.
4. **Ownership mismatch.** `contracts/release-contract.json` assigns legal to `docs/legal-review.md`, and `src/modules/scenario-lab/copy.ts` points there. This lane's file is `docs/legal/split-payment.md`. Integrator should link or merge.
5. **Date wording.** "Em vigor" is ambiguous: arts. 31–34 produce effects from 2026-01-01 under art. 544 VI, yet operation is unverified. Copy should say "previsto em lei" rather than "em vigor" or "ainda não em vigor".

## Commands run

Read-only `grep`, `sed`, `sha256sum`, `git rev-parse`, `git status`, Python one-offs; `curl` of three public pages to `/tmp`. Wrote two files, created directory `docs/legal/`. No installs, commits or process changes.
