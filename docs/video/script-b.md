# Roteiro de vídeo — Variante B: "A IA explica; quem calcula é o motor"

| Campo | Valor |
|---|---|
| Duração | 2:59 (9 blocos) — corte curto de 2:21 indicado no fim |
| Idioma | Narração em português (pt-BR), voz única, tom sóbrio de produto |
| Formato | Gravação de tela do produto + cartelas de texto; sem trilha cômica, sem personagem |
| Tese | O modelo de linguagem serve para explicar; o valor do tributo vem de um motor determinístico, com prova por linha |
| Fonte dos números | Somente `public/data/*.json` (hashes na seção 4). Nenhum número deste roteiro foi digitado de memória |
| Estado | Roteiro pronto. **A interface ainda não existia quando ele foi escrito** — ver seção 5 antes de gravar |

Regra de leitura: quando a narração arredonda um valor ("cerca de 47,5 mil"), o valor exato **tem de estar legível na tela** no mesmo plano. Se a tela não mostrar o valor exato, a fala é cortada.

---

## 1. Roteiro com marcação de tempo

### B1 — 0:00–0:13 · Abertura

- **Tela:** página inicial do Somi Fiscal, sem login. Cursor parado. Aos 0:08 entra a cartela.
- **Cartela (0:08–0:13):** `A IA explica. Quem calcula é o motor.`
- **Narração:**
  > A reforma tributária muda o imposto de cada operação, ano a ano, até 2033. A regra do Somi Fiscal é simples: a IA explica; quem calcula é o motor.

### B2 — 0:13–0:28 · O que é lei, o que é estimativa

- **Tela:** linha do tempo 2025–2033 com os rótulos de cobertura visíveis (`Alíquota estatutária`, `Alíquota estimada`, `Conferido com Receita`, `Modelo próprio`).
- **Legenda fixa:** `Alíquotas de referência pós-2026: estimativa (tabela mf_nota_tecnica_est_26_5), não lei.`
- **Narração:**
  > Três coisas costumam se misturar: a lei já publicada, as alíquotas que ainda são estimativa e os cenários hipotéticos. Aqui, cada número traz o rótulo do que ele é, e a regra que o gerou.

### B3 — 0:28–1:04 · Máquina do tempo: um exemplo, nove anos

- **Tela:** selecionar o exemplo `Indústria de móveis — venda B2B`. Avançar o seletor de ano: 2025 → 2026 → 2027 → 2033, parando cerca de 6 s em cada um.
- **Valores que precisam estar legíveis (linha "a recolher"):**

  | Ano | A recolher | Destacado CBS | Destacado IBS | Tributos antigos |
  |---|---|---|---|---|
  | 2025 | R$ 47.483,71 | R$ 0,00 | R$ 0,00 | R$ 47.483,71 |
  | 2026 | R$ 47.483,71 | R$ 900,00 | R$ 100,00 | R$ 47.483,71 |
  | 2027 | R$ 30.751,22 | R$ 8.700,00 | R$ 100,00 | R$ 21.951,22 |
  | 2033 | R$ 26.500,00 | R$ 8.800,00 | R$ 17.700,00 | R$ 0,00 |

- **Legenda fixa:** `Simulação de uma operação, sem crédito de etapa anterior. 2027–2033 com alíquotas estimadas.`
- **Narração:**
  > Um exemplo pronto: indústria de móveis, venda de cem mil reais antes dos tributos. Em 2025, os tributos atuais somam cerca de 47,5 mil reais. Em 2026, CBS e IBS aparecem destacados na nota; com as obrigações acessórias cumpridas, o valor a recolher não muda. Em 2027, PIS e Cofins saem e a CBS entra. Em 2033, nesta simulação, restam CBS e IBS: 26,5 mil reais, com alíquotas estimadas, ainda não fixadas.

### B4 — 1:04–1:16 · O efeito depende da operação

- **Tela:** trocar para `Serviço de tecnologia — ISS`. Mostrar 2025 (R$ 13.294,46) e 2033 (R$ 21.200,00) lado a lado ou em sequência.
- **Narração:**
  > Num serviço de tecnologia, o sentido se inverte: de cerca de 13,3 mil para 21,2 mil reais. O efeito depende da operação.

### B5 — 1:16–1:36 · A prova por linha

- **Tela:** voltar a `Indústria de móveis`, ano **2027**, abrir o painel de prova. Dois passos visíveis:
  1. `LC87_ART13_ICMS_POR_DENTRO` — LC 87/1996 art. 13 § 1º, I — entrada 100000.00 × 0.18 — saída **21951.22**
  2. `LC214_2027_CBS_FULL_PIS_EXTINCT` — EC 132/2023 ADCT arts. 126–127; LC 214/2025 arts. 344 e 347 — saída CBS **8700.00**, IBS **100.00**
- **Realce:** 21.951,22 + 8.700,00 + 100,00 = **30.751,22**.
- **Narração:**
  > Cada linha abre a sua prova. Em 2027: ICMS por dentro, Lei Complementar 87. CBS e IBS, Emenda 132 e Lei Complementar 214. Entradas, fórmula e resultado, passo a passo, até fechar o total.

  Os artigos ficam na tela, não na fala. Gravar a prova **em 2027**, não em 2025 ou 2026 (motivo na seção 5, risco R2).

### B6 — 1:36–1:55 · Conferência com a calculadora da Receita

- **Tela:** cartão de evidência. Campos visíveis: `10.000 vetores gerados · 9.897 comparados · 0 divergências · tolerância R$ 0,00 · campos vBC, vIS, vCBS, vIBS, pRedAliq`. Abaixo, a lista "não coberto".
- **Legenda fixa:** `Não coberto pela conferência: ICMS/ISS/PIS/Cofins/IPI, local e retenção do ISS, apropriação de crédito, Simples Nacional, correção das alíquotas pós-2026.`
- **Narração:**
  > A aritmética de CBS, IBS e Imposto Seletivo foi confrontada com a calculadora pública da Receita Federal: 9.897 vetores comparados, zero divergências. O que essa conferência não cobre, como tributos antigos, créditos e Simples, está escrito na tela.

### B7 — 1:55–2:27 · A mesma pergunta para um modelo de linguagem

- **Tela:** aba de duelo, exemplo `dev_T6_0007` (data de referência 2027-06-15, preço líquido R$ 387.500,00, empresa sintética). Selo visível: `Execução real gravada — não é ao vivo`.
- **Três colunas, nesta ordem de revelação:**

  | Coluna | Resposta | Diferença para o motor |
  |---|---|---|
  | Modelo sem o texto da lei | R$ 120.630,08 (confiança declarada 0,92) | R$ 13.326,61 |
  | Modelo com o texto da lei | R$ 107.303,48 (confiança declarada 0,94) | R$ 0,01 |
  | Motor determinístico | R$ 107.303,47 | — |

- **Legenda (2:12–2:20):** `R$ 0,01: IBS do motor R$ 271,24 (parcelas estadual e municipal arredondadas em separado); IBS do modelo R$ 271,25. Dentro da tolerância de R$ 0,05 do benchmark.`
- **Narração:**
  > Agora, a mesma pergunta para um modelo de linguagem. Esta é uma execução real, gravada; não é ao vivo. Sem o texto da lei, o modelo responde com confiança declarada de 92 por cento e fica mais de 13 mil reais acima. Com o texto da lei em mãos, a diferença cai para um centavo, um arredondamento. A explicação do modelo é legível e ajuda. O número vem do motor, com a prova ao lado.

### B8 — 2:27–2:44 · Placar do piloto, sem recorte

- **Tela:** tabela do placar completa (16 linhas, três modelos), com o aviso do próprio artefato no topo. Realçar as duas linhas `deepseek-v4.1-flash`, divisão `dev`: 0,5182 e 0,8818. Deixar as linhas piores visíveis.
- **Legenda fixa:** `Piloto em dev/val — não é resultado confirmatório. Acerto = diferença de até R$ 0,05.`
- **Narração:**
  > No piloto, em 110 itens de desenvolvimento, esse modelo acertou 51,8 por cento sem o texto da lei e 88,2 com ele. É um piloto, nada confirmatório. Os números piores continuam na tabela.

### B9 — 2:44–2:59 · Fecho

- **Tela:** exportar CSV; mostrar o cartão de conferência humana. Cartela final aos 2:54.
- **Legenda fixa:** `Simulação com dados sintéticos. Não é orientação fiscal. Requer revisão de profissional habilitado.`
- **Cartela final (2:54–2:59):** `Somi Fiscal — A IA explica. Quem calcula é o motor.`
- **Narração:**
  > O resultado sai em CSV, com um cartão de conferência para o profissional responsável. O Somi Fiscal não substitui o contador: entrega a ele um número que se prova. A IA explica; quem calcula é o motor.

---

## 2. Cortes

- **Corte de 2:21:** remover B4 (12 s), B8 (17 s) e a segunda frase de B2 (9 s). Renumerar os tempos na edição; nenhuma fala restante depende dos blocos removidos.
- **Inserção opcional (só se o Laboratório de Cenários for promovido à camada visível):** até 12 s entre B6 e B7, com a frase abaixo e o aviso do artefato na tela. Sem isso, não mencionar split payment no vídeo.
  > O split payment está previsto na Lei Complementar 214, artigos 31 a 35, e depende de regulamentação. Aqui ele aparece só como cenário hipotético de caixa, com esse rótulo.

## 3. Frases proibidas na narração e nas cartelas

Vêm de `contracts/release-contract.json` (`forbidden_claims`) e do briefing do projeto.

| Não dizer | Dizer no lugar |
|---|---|
| Contagem regressiva para split payment em 1º de janeiro | "previsto nos arts. 31–35 da LC 214/2025; implantação gradual, depende de ato conjunto" |
| "O banco vai reter o imposto no Pix/cartão/boleto" como fato | "cenário hipotético de caixa" |
| "Multa de 75% por nota" | não citar multa por nota |
| "A alíquota em 2033 será 26,5%" | "alíquota de referência estimada" |
| "Conferido centavo a centavo com a Receita" (sem escopo) | "CBS, IBS e IS: 9.897 vetores comparados, zero divergências; o resto não é coberto" |
| "A IA erra X% das vezes" (geral) | "neste piloto, este modelo, nestes 110 itens" |
| "Ao vivo" no duelo | "execução real gravada" |
| "Substitui o contador", "garantido", "sem risco" | "requer revisão de profissional habilitado" |
| "A IA do Somi explica" (como recurso do produto) | "a explicação do modelo" — o que se vê é o texto gravado do modelo no duelo |

## 4. Rastreabilidade: fala → artefato

SHA-256 medidos com `sha256sum` em 2026-11-30 e iguais aos de `public/data/artifact-manifest.json`.

| Artefato | SHA-256 |
|---|---|
| `public/data/presets.json` | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` |
| `public/data/evidence.json` | `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64` |
| `public/data/eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` |
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |
| `public/data/artifact-manifest.json` | `a795efbfe713e55187ddd8cb77b7c549792b02170eb05c89a2b8fe365b5ebcf7` |

| Bloco | Afirmação | Caminho no artefato |
|---|---|---|
| B2 | Rótulos de cobertura; alíquotas pós-2026 são estimativa | `presets.json` → `presets[].rows[].coverage`; `rate_schedule.label = official_baseline_est`, `schedule_id = mf_nota_tecnica_est_26_5` |
| B3 | Móveis: preço líquido R$ 100.000,00 | `presets.json` → `presets[id=industria-moveis].facts.net_price_ex_tax_brl` |
| B3 | 47.483,71 / 47.483,71 / 30.751,22 / 26.500,00 | mesmo exemplo → `rows[year=2025,2026,2027,2033].answer.net_cash_payable_brl` |
| B3 | 2026: destaque de 900,00 + 100,00 e recolhimento inalterado | `rows[year=2026].answer.cbs_highlighted_brl`, `ibs_highlighted_brl`; passo `LC214_ART348_2026_TEST_WAIVER` com `cash_waived: true` |
| B3 | 2027: PIS/Cofins saem, CBS entra | `rows[year=2027].proof_dag` → `LC214_2027_CBS_FULL_PIS_EXTINCT` |
| B3/B4 | Sem crédito de etapa anterior | `answer.recoverable_credit_brl = 0.00` nas linhas usadas |
| B4 | Serviço: 13.294,46 → 21.200,00 | `presets[id=servico-tecnologia].rows[year=2025,2033].answer.net_cash_payable_brl` |
| B5 | Passos, citações e valores de 2027 | `presets[id=industria-moveis].rows[year=2027].proof_dag[0..1]` |
| B6 | 10.000 / 9.897 / 0 / tolerância 0,00 / campos / não coberto | `evidence.json` → `rfb_receipt.n_vectors`, `n_compared`, `n_discrepancies`, `tolerance_brl`, `fields_compared`, `not_covered` |
| B7 | Respostas, diferenças e confianças de `dev_T6_0007` | `duel-replay.json` → `examples[task_id=dev_T6_0007].closed_book`, `.oracle_statute`, `.ground_truth.primary_tax_brl` |
| B7 | "Execução real gravada, não ao vivo" | `duel-replay.json` → `status = real_recorded_replay_runs_not_live` |
| B7 | Origem do centavo | modelo: `oracle_statute.predicted_fields.breakdown.ibs_brl = 271.25`; motor: `ground_truth.ibs_highlighted_brl = 271.24`; arredondamento separado em `engine/contabench_vendored/rules/transition.py` (mesma lógica do upstream `src/contabench/rules/transition.py:260`) |
| B8 | 110 itens; 0,5182 e 0,8818 | `eval-scorecard.json` → linhas `deepseek-v4.1-flash`, `split=dev`, `arm0_parametric` e `arm1b_oracle_statute`, campos `n_items`, `exact_accuracy` |
| B8 | "Piloto, não confirmatório" | `eval-scorecard.json` → `status`, `warning` |
| B8 | Tolerância de R$ 0,05 | upstream `contabench/src/contabench/eval/loss.py:372-375` e `DECISIONS.md` D010 (não está em `public/data`) |

Se qualquer artefato for regenerado, conferir os hashes acima e reler os valores antes de gravar.

## 5. Conferência antes de gravar

Quando este roteiro foi escrito havia em `src/` apenas `src/lib/types.ts`, `src/lib/data.ts` e `src/modules/scenario-lab/scenarioMath.ts`. Todas as direções de tela descrevem a interface exigida pela camada 0 de `contracts/release-contract.json` e **não foram vistas em funcionamento**.

- [ ] A URL de produção abre sem login (B1).
- [ ] O seletor de ano e os rótulos de cobertura existem com os textos do artefato (B2, B3).
- [ ] Os valores da tabela de B3 e de B4 aparecem na tela iguais aos do artefato.
- [ ] O painel de prova de 2027 mostra os dois passos e as citações (B5).
- [ ] O cartão de evidência mostra a lista "não coberto" (B6).
- [ ] O duelo mostra `dev_T6_0007` com o selo de gravação (B7). Se o duelo ao vivo for usado, este bloco não vale: regravar com outro texto.
- [ ] O placar mostra as 16 linhas e o aviso (B8).
- [ ] Exportação CSV e cartão de conferência humana existem (B9). Se algum faltar, cortar a frase correspondente.
- [ ] Hashes de `public/data` iguais aos da seção 4.

Riscos conhecidos que afetam a gravação:

- **R1 — rótulo "Conferido com Receita".** O recibo cobre vetores de fuzz da aritmética de CBS/IBS/IS, não as linhas dos exemplos uma a uma. A narração de B6 fala só da aritmética; não dizer "esta nota foi conferida pela Receita".
- **R2 — prova incompleta em 2025/2026 no exemplo de móveis.** Nessas linhas os passos de prova somam ICMS 24.188,67 + PIS/Cofins 10.192,84 = 34.381,51, e o total é 47.483,71; os 13.102,20 restantes não têm passo no `proof_dag` (34.381,51 e 13.102,20 são somas e subtrações feitas para este roteiro, não campos do artefato; atribuir a diferença ao IPI é inferência a partir de `legacy_ipi_rate`). Por isso B5 abre a prova em 2027, onde os passos fecham o total.
- **R3 — exemplo `bebida-acucarada`, 2025 e 2026.** `total_invoice_brl` (67.190,75) fica um centavo abaixo de preço + tributos (50.000,00 + 17.190,76). Não usar esse exemplo no vídeo.
- **R4 — duelo com tabela contrafactual.** `dev_T6_0007` usa a tabela `cf_senate_24_5` do enunciado, diferente da tabela dos exemplos da máquina do tempo. Não comparar valores entre B3 e B7.
- **R5 — sem revisão profissional.** O `DECISIONS.md` do upstream (D009) registra que nenhum profissional tributário revisou o motor fora da aritmética de CBS/IBS. A legenda de B9 é obrigatória.
- **R6 — 103 vetores não comparados.** O artefato informa 10.000 gerados e 9.897 comparados, sem o motivo. Mostrar os dois números; não dizer "dez mil conferidos".

## 6. Notas de locução

- Ritmo estimado de 2,1 a 2,6 palavras por segundo (por bloco, cada número contado como quatro palavras). B3 é o mais denso; não acelerar, as paradas por ano dão a folga.
- Siglas: "cê-bê-ésse", "i-bê-ésse", "pis e cofins", "i-cê-ême-ésse". "LC 214" lê-se "Lei Complementar duzentos e catorze".
- Valores: ler os arredondados como escritos ("quarenta e sete e meio mil reais", "vinte e seis e meio mil reais"); o exato fica na tela.
- Sem perguntas retóricas, sem humor, sem adjetivos de venda. Pausa de meio segundo antes de "A IA explica; quem calcula é o motor" em B1 e B9.
