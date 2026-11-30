# Roteiro de vídeo — Variante A: "Clareza da transição"

**Produto:** Somi Fiscal · **Duração-alvo:** 2:58 (178 s) · **Idioma da narração:** português (Brasil)
**Tese única do vídeo:** a mesma operação, ano a ano de 2025 a 2033, com cálculo determinístico, citação legal em cada linha e limites declarados. *A IA explica; quem calcula é o motor.*

> **Status do roteiro:** pronto para gravação **condicionado** à tela existir. Na data em que foi escrito, `src/app/` estava vazio; toda direção de tela descreve o comportamento exigido por `contracts/release-contract.json` (`layer0_required`) e os valores de `public/data/*.json`. Rótulos de botões/abas marcados `[UI-TBD]` precisam ser conferidos contra a interface real antes de gravar. Revisão jurídica/contábil humana da narração continua pendente (o brief deixa a narração final com o operador humano).

---

## 0. Regras de gravação (não negociáveis)

1. **Todo número falado ou exibido vem de um artefato.** A tabela da seção 5 liga cada número ao arquivo e ao campo. Se o artefato for regenerado e o hash mudar, os números do roteiro devem ser reconferidos antes de gravar.
2. **Valor exato na tela, valor arredondado na voz.** Quando a narração diz "cerca de" ou "pouco mais de", a tela mostra o valor exato com centavos no mesmo instante.
3. **De 2027 em diante, sempre dizer "alíquota estimada" ou "estimativa".** A tabela usada é `rate_schedule.label = official_baseline_est` (`schedule_id = mf_nota_tecnica_est_26_5`), não alíquota fixada em lei.
4. **"Conferido com a Receita" refere-se à aritmética de CBS/IBS/IS do motor em vetores de teste**, nunca ao valor de um preset específico, nunca aos tributos antigos, nunca à alíquota futura.
5. **Não gravar o segmento opcional S9 (cenário de split payment)** se o Scenario Lab não estiver visível em produção.
6. Dados 100 % sintéticos: CNPJs do duelo estão no bloco reservado `99.xxx.xxx`. Não exibir nota fiscal real.

### Frases proibidas (não usar na voz, na tela, no título nem na descrição)

| Proibido | Por quê |
|---|---|
| "Faltam N dias para o split payment" / qualquer contagem regressiva universal para 1º de janeiro | `forbidden_claims: universal_jan_1_split_payment_countdown` |
| "O imposto será retido automaticamente no Pix/cartão/boleto" como fato | `automatic_pix_card_boleto_interception_as_fact` |
| "Multa de 75 % por nota" / exposição de 75 % por documento | `75_percent_penalty_exposure_per_invoice` |
| "A alíquota da CBS será 8,8 %" / "o IVA será 26,5 %" como lei definida | `exact_future_rates_as_settled_law` |
| "Cada centavo verificado pela Receita" / "validado pela Receita" / "homologado" | `every_centavo_verified_outside_actual_rfb_receipt` |
| "A IA erra X % das vezes" como resultado de benchmark; qualquer latência | `fabricated_llm_errors_or_latency_numbers`; o scorecard é piloto |
| "Sua carga tributária vai cair/subir" | o motor mostra imposto destacado numa operação, sem créditos (`recoverable_credit_brl = 0.00`) |
| "Substitui o contador" / "consultoria tributária" | o produto exige conferência humana (`human_signoff_card`) |

---

## 1. Roteiro principal (2:58)

Ritmo de locução: ~2,4 palavras/s (anos e siglas contam como uma palavra na medição, mas levam mais tempo na fala; S1, S6 e S8 têm folga para isso). A contagem de palavras por segmento está na seção 6 (medida por script, não estimada).
Preset principal: **`industria-moveis`** ("Indústria de móveis — venda B2B"; preço líquido R$ 100.000,00; ICMS 18 %; IPI 9,75 %; lucro real).

### S1 · 0:00–0:10 · Abertura

- **Tela:** cartão de título T1 em fundo liso (2 s). Corte para a página inicial do produto em produção, URL visível na barra, sem tela de login.
- **Legenda fixa (rodapé, o vídeo inteiro):** `Dados sintéticos · Simulação educacional · Não é consultoria tributária`
- **Narração:**
  > A reforma tributária não acontece em um dia. Ela vem em etapas, até 2033. O Somi Fiscal mostra a mesma operação atravessando cada uma delas.

### S2 · 0:10–0:24 · O que é

- **Tela:** cursor abre o seletor de presets `[UI-TBD]` e escolhe **"Indústria de móveis — venda B2B"**. Aparecem os fatos da operação: `Preço líquido R$ 100.000,00 · ICMS 18 % · IPI 9,75 % · Lucro real`.
- **Cartão sobreposto (3 s):** T2.
- **Narração:**
  > Sem login. Você escolhe uma operação pronta — aqui, uma indústria de móveis vendendo cem mil reais — e percorre os anos. O cálculo é determinístico. A inteligência artificial explica; quem calcula é o motor.

### S3 · 0:24–0:40 · 2025 — ponto de partida

- **Tela:** controle de ano em **2025**. Destacar a linha: `Tributos atuais R$ 47.483,71 · CBS R$ 0,00 · IBS R$ 0,00 · Total da nota R$ 147.483,71`. Abrir o painel de prova e deixar visíveis as três citações: `LC 87/1996 art. 13 § 1º, I` · `Lei 10.637/2002 art. 2º; Lei 10.833/2003 art. 2º` · `STF RE 574.706 (Tema 69)`.
- **Legenda de ênfase:** `2025 · R$ 47.483,71 · ICMS + PIS/Cofins + IPI`
- **Narração:**
  > Em 2025, valem as regras de hoje: ICMS, PIS, Cofins e IPI somam pouco mais de quarenta e sete mil reais nesta nota. Cada linha traz a lei que a sustenta.

### S4 · 0:40–0:58 · 2026 — ano de teste

- **Tela:** ano em **2026**. Animar a entrada de duas linhas novas: `CBS destacada R$ 900,00` e `IBS destacado R$ 100,00`. Em seguida destacar que `Valor a recolher` continua `R$ 47.483,71` enquanto `Tributos destacados` vai a `R$ 48.483,71`. Painel de prova: `EC 132/2023 ADCT art. 125; LC 214/2025 arts. 343, 346 & 348`, com a entrada `accessory_obligations_met: true`.
- **Legenda de ênfase:** `2026 · destaque de CBS 0,9 % + IBS 0,1 % · recolhimento dispensado se cumpridas as obrigações acessórias (LC 214/2025, art. 348)`
- **Narração:**
  > Em 2026 começa o teste. A nota passa a destacar CBS de zero vírgula nove por cento e IBS de zero vírgula um. Neste exemplo, com as obrigações acessórias cumpridas, o valor a recolher não muda. Aparece na nota; não sai do caixa.

### S5 · 0:58–1:18 · 2027 — CBS no lugar de PIS/Cofins

- **Tela:** ano em **2027**. A linha de PIS/Cofins some do painel de prova; entra `CBS R$ 8.700,00` e `IBS R$ 100,00`; `Tributos atuais` cai para `R$ 21.951,22`; `Valor a recolher R$ 30.751,22`. Zoom no selo **"Alíquota estimada"** e na citação `EC 132/2023 ADCT arts. 126–127; LC 214/2025 arts. 344 & 347`.
- **Legenda de ênfase:** `2027 · PIS/Cofins extintos · CBS R$ 8.700,00 com ALÍQUOTA ESTIMADA (referência 8,8 % − 0,1 p.p.)`
- **Narração:**
  > Em 2027, PIS e Cofins saem e a CBS entra por inteiro. Atenção ao selo: alíquota estimada. A alíquota de referência ainda não está fixada; o simulador usa a estimativa oficial e avisa isso em cada linha. A regra é lei. O percentual, por enquanto, é estimativa.

### S6 · 1:18–1:38 · 2029–2033 — a troca gradual

- **Tela:** arrastar o controle devagar por **2029 → 2030 → 2031 → 2032**, ~3 s por ano. Manter visíveis duas colunas lado a lado: `Tributos atuais` (R$ 19.331,74 → 16.822,43 → 14.416,48 → 12.107,62) e `IBS` (R$ 1.770,00 → 3.540,00 → 5.310,00 → 7.080,00). Parar em **2033**: `Tributos atuais R$ 0,00 · CBS R$ 8.800,00 · IBS R$ 17.700,00 · Valor a recolher R$ 26.500,00`. Citações: `EC 132/2023 ADCT art. 128` e `ADCT art. 129`.
- **Legenda de ênfase:** `2029–2032 · ICMS a 90 %, 80 %, 70 %, 60 % · IBS a 10 %, 20 %, 30 %, 40 % da referência estimada` → `2033 · ICMS zerado · CBS + IBS (estimados)`
- **Narração:**
  > De 2029 a 2032, o ICMS desce um degrau por ano enquanto o IBS sobe. Em 2033, o ICMS chega a zero e ficam só CBS e IBS. Com as alíquotas estimadas, esta nota destaca vinte e seis mil e quinhentos reais.

### S7 · 1:38–1:54 · Não é igual para todo mundo

- **Tela:** trocar o preset para **"Serviço de tecnologia — ISS"** (R$ 80.000,00; ISS 5 %). Mostrar lado a lado, ou alternando 2025 ↔ 2033: `2025 · R$ 13.294,46` e `2033 · R$ 21.200,00`. Selo "Alíquota estimada" visível em 2033.
- **Legenda de ênfase:** `Imposto destacado na operação · antes de créditos · alíquotas estimadas`
- **Narração:**
  > Troque a operação e o desenho muda. Num serviço de tecnologia, o imposto destacado sobe de treze para vinte e um mil reais. É o imposto da nota, antes de créditos, com alíquota estimada. Não é previsão de carga tributária.

### S8 · 1:54–2:16 · Em que se pode confiar — e em que não

- **Tela:** abrir o painel de cobertura/evidência `[UI-TBD]`. Três selos em sequência, um por frase: **"Conferido com Receita"** → **"Modelo próprio"** → **"Alíquota estimada"**. Depois o cartão do recibo: `10.000 vetores gerados · 9.897 comparados · 0 divergências · tolerância R$ 0,00 · campos vBC, vIS, vCBS, vIBS, pRedAliq`, com o commit `f1eebd7c…` da calculadora e a linha "Não coberto: ICMS/ISS/PIS/Cofins/IPI, créditos, Simples, alíquotas futuras".
- **Cartão sobreposto (4 s):** T4.
- **Narração:**
  > Cada número tem um selo. A aritmética de CBS, IBS e Imposto Seletivo foi comparada com a calculadora aberta da Receita Federal: nove mil oitocentos e noventa e sete vetores, zero divergência. Os tributos antigos são modelo próprio, sem essa conferência. E a alíquota futura é estimativa. O produto mostra os três, sem misturar.

### S9 · (opcional, +0:14) · Cenário hipotético de caixa

> **Gravar somente se o Scenario Lab estiver visível em produção** (o contrato o mantém oculto até a verificação independente passar). Se gravado, inserir entre S8 e S10 **e cortar o S7 (16 s)** para a duração total ficar em 2:56; sem o corte ela passaria a 3:12, acima do limite de três minutos.

- **Tela:** Scenario Lab com a faixa de aviso sempre visível: `Cenário hipotético — não é regra em vigor`. Usar o vetor `scenario-vector-0`: imposto R$ 1.000,00 · retenção 20 % · 5 dias de liquidação · 30 dias para recuperar crédito → `Custo de prazo R$ 3,50`.
- **Legenda de ênfase:** `HIPÓTESE · split payment previsto na LC 214/2025, arts. 31–35 · implementação gradual, depende de regulamentação`
- **Narração:**
  > Há também um laboratório de cenários. O split payment está previsto em lei, mas a implementação é gradual e depende de regulamentação. Aqui tudo é hipótese: você escolhe as premissas e vê o efeito no caixa.

### S10 · 2:16–2:42 · Duelo: modelo de linguagem × motor

- **Tela:** aba do duelo `[UI-TBD]`, com o rótulo **"Replay de execuções reais gravadas — não é ao vivo"** visível. Abrir o caso `dev_T6_0007` (data de referência 2027-06-15, operação sintética de R$ 387.500,00). Três colunas:
  - `Motor: R$ 107.303,47`
  - `Modelo sem o texto da lei: R$ 120.630,08 · erro R$ 13.326,61`
  - `Modelo com o texto da lei: R$ 107.303,48 · erro R$ 0,01`
  
  Depois (4 s) o placar piloto do mesmo modelo no split `dev`: `acerto exato 0,5182 → 0,8818 · 110 itens · piloto, não confirmatório`.
- **Legenda de ênfase:** `Execução gravada · modelo opencode-go/deepseek-v4.1-flash · tabela de alíquotas contrafactual do benchmark · resultado piloto`
- **Narração:**
  > E um modelo de linguagem? Isto é um replay de execuções reais, gravadas. Sem o texto da lei, o modelo errou este caso em mais de treze mil reais. Com o texto, errou por um centavo. No piloto, o acerto exato foi de cerca de cinquenta e dois para oitenta e oito por cento. Melhora, mas não fecha. O número final vem do motor.

### S11 · 2:42–2:52 · Humano no fim

- **Tela:** cartão de conferência humana `[UI-TBD]` e clique em **Exportar CSV**; o arquivo baixado aparece na barra do navegador.
- **Legenda de ênfase:** `Exportação CSV · conferência por profissional habilitado antes de qualquer decisão`
- **Narração:**
  > No fim, você exporta a planilha e um profissional confere. O Somi Fiscal não substitui o contador: entrega a conta aberta, com a fonte ao lado.

### S12 · 2:52–2:58 · Fecho

- **Tela:** cartão T6 (URL do produto + repositório).
- **Narração:**
  > Somi Fiscal. A transição, ano a ano. A IA explica; quem calcula é o motor.

---

## 2. Versão curta (0:45) para redes / pitch

| Tempo | Tela | Narração |
|---|---|---|
| 0:00–0:07 | T1, corte para o produto | A reforma tributária acontece em etapas, de 2026 a 2033. |
| 0:07–0:20 | Preset móveis, controle de ano 2025 → 2026 → 2027; selo "Alíquota estimada" em 2027 | O Somi Fiscal mostra a mesma operação em cada ano: o teste de 2026, a entrada da CBS em 2027 — com alíquota ainda estimada — |
| 0:20–0:30 | 2029 → 2033 | — e a troca gradual de ICMS por IBS até 2033. |
| 0:30–0:39 | Painel de prova + cartão do recibo | Cada linha cita a lei. A aritmética de CBS e IBS foi comparada com a calculadora aberta da Receita, sem divergência nos vetores testados. |
| 0:39–0:45 | T6 | A IA explica; quem calcula é o motor. |

---

## 3. Cartões de título

| ID | Quando | Texto principal | Subtexto |
|---|---|---|---|
| T1 | 0:00 | **Somi Fiscal** | A transição tributária, ano a ano. 2025 → 2033. |
| T2 | 0:12 | **A IA explica. Quem calcula é o motor.** | Cálculo determinístico · lei citada em cada linha |
| T3 | 0:58 (opcional, 2 s) | **2027: sai PIS/Cofins, entra a CBS** | A regra é lei. A alíquota de referência ainda é estimativa. |
| T4 | 1:58 | **Três selos, três níveis de confiança** | Conferido com Receita · Modelo próprio · Alíquota estimada |
| T5 | 2:16 (opcional, 2 s) | **Modelo de linguagem × motor** | Replay de execuções reais gravadas. Não é ao vivo. Resultado piloto. |
| T6 | 2:52 | **Somi Fiscal** | `<URL de produção — preencher>` · `github.com/caiotheodoro/somi-fiscal` · Dados sintéticos. Não é consultoria tributária. |

Cartão de aviso para o S9, se gravado: **Cenário hipotético** — *Split payment: previsto na LC 214/2025 (arts. 31–35); implementação gradual, dependente de regulamentação. Nada aqui é regra em vigor.*

> A URL de produção não foi verificada por esta faixa; preencher só depois do deploy confirmado.

---

## 4. Legendas (closed captions, pt-BR)

Formato SRT. Tempos alinhados aos segmentos; ajustar ±0,3 s na edição conforme a locução real.

```srt
1
00:00:00,000 --> 00:00:04,500
A reforma tributária
não acontece em um dia.

2
00:00:04,500 --> 00:00:10,000
Ela vem em etapas, até 2033. O Somi Fiscal
mostra a mesma operação atravessando cada uma delas.

3
00:00:10,000 --> 00:00:17,000
Sem login. Você escolhe uma operação pronta — uma indústria
de móveis vendendo R$ 100 mil — e percorre os anos.

4
00:00:17,000 --> 00:00:24,000
O cálculo é determinístico.
A IA explica; quem calcula é o motor.

5
00:00:24,000 --> 00:00:33,000
Em 2025, valem as regras de hoje: ICMS, PIS, Cofins e IPI
somam R$ 47.483,71 nesta nota.

6
00:00:33,000 --> 00:00:40,000
Cada linha traz a lei que a sustenta.

7
00:00:40,000 --> 00:00:49,000
Em 2026 começa o teste. A nota passa a destacar
CBS de 0,9% e IBS de 0,1%.

8
00:00:49,000 --> 00:00:58,000
Neste exemplo, com as obrigações acessórias cumpridas,
o valor a recolher não muda.

9
00:00:58,000 --> 00:01:05,000
Em 2027, PIS e Cofins saem
e a CBS entra por inteiro.

10
00:01:05,000 --> 00:01:13,000
Atenção ao selo: alíquota estimada. A alíquota de
referência ainda não está fixada.

11
00:01:13,000 --> 00:01:18,000
A regra é lei.
O percentual, por enquanto, é estimativa.

12
00:01:18,000 --> 00:01:27,000
De 2029 a 2032, o ICMS desce um degrau por ano
enquanto o IBS sobe.

13
00:01:27,000 --> 00:01:38,000
Em 2033, o ICMS chega a zero. Com as alíquotas estimadas,
esta nota destaca R$ 26.500,00 de CBS e IBS.

14
00:01:38,000 --> 00:01:47,000
Troque a operação e o desenho muda. Num serviço de tecnologia,
o imposto destacado vai de R$ 13.294,46 a R$ 21.200,00.

15
00:01:47,000 --> 00:01:54,000
É o imposto da nota, antes de créditos, com alíquota estimada.
Não é previsão de carga tributária.

16
00:01:54,000 --> 00:02:05,000
A aritmética de CBS, IBS e Imposto Seletivo foi comparada com
a calculadora aberta da Receita: 9.897 vetores, 0 divergência.

17
00:02:05,000 --> 00:02:16,000
Os tributos antigos são modelo próprio, sem essa conferência.
A alíquota futura é estimativa.

18
00:02:16,000 --> 00:02:23,000
E um modelo de linguagem?
Este é um replay de execuções reais, gravadas.

19
00:02:23,000 --> 00:02:32,000
Sem o texto da lei, o modelo errou este caso em R$ 13.326,61.
Com o texto, errou por R$ 0,01.

20
00:02:32,000 --> 00:02:42,000
No piloto (110 itens), o acerto exato foi de 0,5182 para 0,8818.
Melhora, mas não fecha. O número final vem do motor.

21
00:02:42,000 --> 00:02:52,000
Você exporta a planilha e um profissional confere.
O Somi Fiscal não substitui o contador.

22
00:02:52,000 --> 00:02:58,000
Somi Fiscal. A transição, ano a ano.
A IA explica; quem calcula é o motor.
```

**Texto de descrição do vídeo (YouTube/Devpost):**

> Somi Fiscal é um simulador determinístico da transição tributária brasileira (CBS/IBS/Imposto Seletivo), de 2025 a 2033. Escolha uma operação pronta, percorra os anos e veja o imposto destacado, a citação legal de cada linha e o que foi — e o que não foi — conferido contra a calculadora aberta da Receita Federal. Alíquotas de 2027 em diante são estimativas, não lei definida. Dados sintéticos. Simulação educacional; não é consultoria tributária nem substitui profissional habilitado.

**Títulos sugeridos (escolher um):**

1. Somi Fiscal — a reforma tributária, ano a ano, de 2025 a 2033
2. A mesma nota fiscal em 2025, 2027 e 2033: o que muda com CBS e IBS
3. A IA explica; quem calcula é o motor — simulador da transição CBS/IBS

---

## 5. Matriz afirmação → evidência

Hashes SHA-256 dos artefatos no momento da escrita (conferidos com `sha256sum` e idênticos a `public/data/artifact-manifest.json`):

| Artefato | SHA-256 |
|---|---|
| `public/data/presets.json` | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` |
| `public/data/evidence.json` | `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64` |
| `public/data/eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` |
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |
| `contabench/data/manifests/rfb_diff_fuzz_receipt.json` (upstream, commit `9a708df7…`) | `03c97650333e5f53286f9cb25f922376cdd321af258a8bae17ec7aef55b50adc` |

| Seg. | Afirmação (voz ou tela) | Fonte e campo | Tipo |
|---|---|---|---|
| S2 | Preço líquido R$ 100.000,00; ICMS 18 %; IPI 9,75 %; lucro real | `presets.json` → `presets[id=industria-moveis].facts` | artefato |
| S3 | 2025: tributos atuais R$ 47.483,71; total R$ 147.483,71 | idem → `rows[year=2025].answer.legacy_tax_brl`, `total_invoice_brl` | artefato |
| S3 | Citações LC 87/1996 art. 13; Leis 10.637/10.833 art. 2º; STF Tema 69 | idem → `rows[2025].proof_dag[*].citation` | artefato (citação gerada pelo motor) |
| S4 | 2026: CBS destacada R$ 900,00; IBS R$ 100,00; a recolher R$ 47.483,71; destacado R$ 48.483,71 | `rows[2026].answer.cbs_highlighted_brl`, `ibs_highlighted_brl`, `net_cash_payable_brl`, `highlighted_tax_brl` | artefato |
| S4 | CBS 0,9 % + IBS 0,1 %; dispensa se cumpridas obrigações acessórias | `rows[2026].proof_dag[rule_id=LC214_ART348_2026_TEST_WAIVER]` (`citation`, `formula`, `inputs.accessory_obligations_met=true`, `output.cash_waived=true`) | artefato; **dispensa não coberta pelo recibo da Receita** (ver risco R2) |
| S5 | 2027: PIS/Cofins extintos; CBS R$ 8.700,00; IBS R$ 100,00; tributos atuais R$ 21.951,22; a recolher R$ 30.751,22 | `rows[2027].answer.*`; `proof_dag[rule_id=LC214_2027_CBS_FULL_PIS_EXTINCT]` (`cbs_eff 0.087000`) | artefato |
| S5 | "Alíquota estimada"; referência 8,8 % − 0,1 p.p. | `rows[2027].coverage.post_2026_reference_rates = "Alíquota estimada"`; `rate_schedule.cbs_reference_rate = 0.088`, `label = official_baseline_est` | artefato; estimativa, **não lei** |
| S6 | Tributos atuais 19.331,74 / 16.822,43 / 14.416,48 / 12.107,62; IBS 1.770,00 / 3.540,00 / 5.310,00 / 7.080,00 | `rows[2029..2032].answer.legacy_tax_brl`, `ibs_highlighted_brl` | artefato |
| S6 | ICMS a 90/80/70/60 %; IBS a 10/20/30/40 % | `proof_dag[EC132_ADCT128_STEPDOWN_2029_2032].formula`; `proof_dag[LC214_ART12_POR_FORA].inputs.ibs_ramp` | artefato |
| S6 | 2033: tributos atuais R$ 0,00; CBS R$ 8.800,00; IBS R$ 17.700,00; R$ 26.500,00 | `rows[2033].answer.*` | artefato; alíquotas estimadas |
| S7 | Serviço de tecnologia: 2025 R$ 13.294,46 → 2033 R$ 21.200,00 | `presets[id=servico-tecnologia].rows[2025|2033].answer.highlighted_tax_brl` | artefato |
| S7 | "Antes de créditos" | `answer.recoverable_credit_brl = "0.00"` em todas as linhas; `coverage.scope_note` | artefato |
| S8 | 10.000 vetores; 9.897 comparados; 0 divergências; tolerância 0,00; campos vBC, vIS, vCBS, vIBS, pRedAliq | `evidence.json` → `rfb_receipt.n_vectors`, `n_compared`, `n_discrepancies`, `tolerance_brl`, `fields_compared` | artefato; conferido também no recibo upstream |
| S8 | Calculadora aberta da Receita, commit `f1eebd7c…` | `rfb_receipt.rfb_repo = ReceitaFederal/calculadora-rtc-regime-regular`, `rfb_commit_sha` | artefato |
| S8 | Tributos antigos não cobertos; alíquota futura não coberta | `rfb_receipt.not_covered`; `rows[*].coverage.legacy_tax_arithmetic = "Modelo próprio"` | artefato |
| S9 | R$ 1.000,00 · 20 % · 5 d · 30 d → R$ 3,50; "hipotético" | `scenario-vectors.json` → `vectors[id=scenario-vector-0]`, `warning` | artefato; hipótese |
| S9 | Split payment previsto nos arts. 31–35 da LC 214/2025; implementação gradual | `README.md` (linha "Split-payment framing") | **não verificado por esta faixa contra o texto da lei** |
| S10 | Caso `dev_T6_0007`: motor R$ 107.303,47; sem lei R$ 120.630,08 (erro 13.326,61); com lei R$ 107.303,48 (erro 0,01) | `duel-replay.json` → `examples[task_id=dev_T6_0007].ground_truth.primary_tax_brl`, `closed_book.*`, `oracle_statute.*` | artefato |
| S10 | "Replay de execuções reais gravadas, não ao vivo"; modelo `opencode-go/deepseek-v4.1-flash` | `duel-replay.json` → `status = real_recorded_replay_runs_not_live`, `model_id` | artefato |
| S10 | Acerto exato 0,5182 → 0,8818; 110 itens; piloto | `eval-scorecard.json` → linhas `model_id=opencode-go/deepseek-v4.1-flash, split=dev`, `arm0_parametric.exact_accuracy` (sha `dda12edf…`) e `arm1b_oracle_statute.exact_accuracy` (sha `96168cea…`); `n_items`; `status = pilot_dev_val_only_not_test_frozen` | artefato; **piloto, não confirmatório** |
| S11 | Exportação CSV; cartão de conferência humana | `contracts/release-contract.json` → `layer0_required: csv_export, human_signoff_card` | requisito de contrato; **UI não verificada** |

---

## 6. Medição de ritmo

Contagem por script sobre o texto das narrações deste arquivo (numerais já escritos por extenso na narração). Reproduzir com o comando registrado em `swarm/wiki/video-script-a.md`.

| Seg. | Título | Duração (s) | Palavras | Palavras/s |
|---|---|---|---|---|
| S1 | Abertura | 10 | 25 | 2.50 |
| S2 | O que é | 14 | 33 | 2.36 |
| S3 | 2025 — ponto de partida | 16 | 31 | 1.94 |
| S4 | 2026 — ano de teste | 18 | 43 | 2.39 |
| S5 | 2027 — CBS no lugar de PIS/Cofins | 20 | 47 | 2.35 |
| S6 | 2029–2033 — a troca gradual | 20 | 42 | 2.10 |
| S7 | Não é igual para todo mundo | 16 | 40 | 2.50 |
| S8 | Em que se pode confiar — e em que não | 22 | 54 | 2.45 |
| S9 | Cenário hipotético de caixa | 14 | 36 | 2.57 |
| S10 | Duelo: modelo de linguagem × motor | 26 | 64 | 2.46 |
| S11 | Humano no fim | 10 | 26 | 2.60 |
| S12 | Fecho | 6 | 15 | 2.50 |
| **Total sem S9** | | **178** | **420** | **2.36** |

Limite adotado: ≤ 2,6 palavras/s por segmento. Segmentos acima disso devem ser regravados com corte de texto, não com fala acelerada.

---

## 7. Checklist antes de gravar

- [ ] `sha256sum public/data/*.json` bate com a tabela da seção 5 (se não bater, reconferir todos os números).
- [ ] Todos os rótulos `[UI-TBD]` foram trocados pelos rótulos reais da interface.
- [ ] Selo "Alíquota estimada" aparece em toda linha de 2027 em diante que entra em quadro.
- [ ] Rótulo de replay ("não é ao vivo") está em quadro durante todo o S10.
- [ ] S9 só foi gravado se o Scenario Lab está visível em produção, com a faixa "Cenário hipotético".
- [ ] Nenhuma frase da lista proibida (seção 0) aparece em voz, tela, título, descrição ou miniatura.
- [ ] Nenhum dado real de cliente, CNPJ real ou nota real em quadro.
- [ ] Narração revisada por profissional contábil/jurídico humano (pendente).
