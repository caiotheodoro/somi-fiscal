# Final demo script — Somi Fiscal

Target length: 2:30–3:00. Language: Portuguese. Record only against https://somi-fiscal.vercel.app after the production freeze. This supersedes exploratory variants A/B/C, which were written before the UI existed and retain stale wording.

## Required framing

- Say “aritmética CBS/IBS/IS do motor comparada com a calculadora open-source da Receita”; never say Receita certified individual rows.
- Say “débito bruto sem créditos”, not net tax burden or net liability.
- Say rates after 2026 are estimated engine inputs, not settled law.
- Say the duel is a recorded replay, not live inference.
- Say split payment is hypothetical and depends on a joint CGIBS/Receita act.
- Do not mention countdowns, payment interception as fact, per-invoice penalties, or “every centavo verified”.

## Script

### 0:00–0:12 — Opening

**Screen:** production home page, zero login, hero visible.

**Narration:**
> A reforma tributária muda a resposta da mesma operação ano a ano até 2033. O Somi Fiscal mostra essa transição com uma regra simples: quem calcula é o motor; o modelo de linguagem é só comparado com ele.

### 0:12–0:38 — Time machine

**Screen:** select `Indústria de móveis — venda B2B`; sweep 2025, 2026, 2027, 2029 and 2033. Keep values legible.

**Narration:**
> Sem login, escolhemos uma operação sintética de cem mil reais antes dos tributos. Em 2025, o débito bruto é R$ 47.483,71. Em 2026, CBS e IBS aparecem destacados, mas o caixa do ano de teste permanece R$ 47.483,71 no cenário do motor. Em 2027, PIS e Cofins saem e o débito bruto passa a R$ 30.751,22. Em 2033, restam CBS e IBS estimados: R$ 26.500,00. Esses valores futuros usam alíquotas de referência estimadas, não alíquotas fixadas em lei.

### 0:38–1:00 — Proof and limits

**Screen:** open proof panel on 2025 or 2027. Scroll citations, formulas and coverage chips. Show the proof-coverage note.

**Narration:**
> Cada linha mostra os passos de prova que o motor produziu: regra, citação, fórmula, entradas e saída. Quando há lacuna, a interface diz isso. Em 2025 e 2026, por exemplo, parte do IPI aparece no total do motor sem um nó específico no DAG. O rótulo de cobertura também separa o que foi comparado com a Receita, o que é modelo próprio e o que está fora da conferência.

### 1:00–1:30 — Receita evidence

**Screen:** evidence section; scroll receipt counts and not-covered list.

**Narration:**
> A evidência externa é estreita e declarada. Dez mil vetores foram gerados; a calculadora da Receita aceitou 9.897. Nos campos vBC, vIS, vCBS, vIBS e pRedAliq, com tolerância zero, houve zero discrepâncias. Um controle negativo com arredondamento errado produziu 11 discrepâncias em 986 casos — a verificação consegue falhar. O recibo não cobre tributos legados, créditos, Simples, situs do ISS, nem a correção das alíquotas futuras.

### 1:30–2:05 — Recorded model duel

**Screen:** duel section; show model answer, statute-conditioned answer and engine reference. Emphasize recorded replay badge and error in reais.

**Narration:**
> O duelo não chama modelo ao vivo. Ele mostra execuções reais gravadas. A mesma tarefa aparece em duas condições: sem a lei e com o texto legal fornecido. Ao lado, a referência determinística do motor e o erro em reais. O scorecard é piloto, somente em splits de desenvolvimento e calibração; não é apresentado como benchmark confirmatório.

### 2:05–2:25 — Hypothetical Scenario Lab

**Screen:** open Scenario Lab collapsed/off state; show hypothetical warning. Do not present as rule in force.

**Narration:**
> O laboratório de cenários é apenas hipotético. Split payment está nos artigos 31 a 35 da Lei Complementar 214, mas depende de implementação gradual e de ato conjunto do CGIBS e da Receita. Aqui, ele só calcula efeito de caixa e tempo sob parâmetros escolhidos pelo usuário.

### 2:25–2:45 — Close

**Screen:** export CSV, human sign-off card, footer/provenance link.

**Narration:**
> O resultado pode ser exportado para conferência humana. Não é parecer fiscal, contábil ou jurídico. A proposta é tornar visível a diferença entre cálculo determinístico, evidência externa, estimativa e hipótese — ano por ano, com os limites na tela.

## Exact artifact values used

All values above are in `public/data/presets.json` for `industria-moveis` and were current at artifact hash `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15`. The evidence numbers are in `public/data/evidence.json` at hash `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e`. If artifacts are regenerated, update this script before recording.
