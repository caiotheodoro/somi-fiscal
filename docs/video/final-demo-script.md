# Final demo script — Somi Fiscal (2:40 PT-BR, voz humana)

Target length: **2:40** (margem segura abaixo do limite de 3:00 do regulamento).  
Language: **Português (voz humana — sem narração sintética)**.  
Capture target: **https://somi-fiscal.vercel.app** em 1080p60, janela limpa sem login, barra de endereço visível.

## Regras de rigor (zero claims proibidos)

- Dizer **"calculadora open-source da Receita Federal"** (nunca insinuar certificação da Receita por linha).
- Dizer **"débito bruto sem créditos"** para `net_cash_payable_brl`.
- Dizer que alíquotas pós-2026 são **estimativas do motor**, não alíquotas fixadas em lei.
- Dizer que o duelo reproduz **execuções reais gravadas** (piloto em `dev`/`val_cal`, não benchmark confirmatório).
- Ao citar o preprint do Zenodo (`DOI 10.5281/zenodo.24697525`), deixar explícito: **pesquisa complementar exploratória, não revisada por pares, fora do código submetido**.
- Nunca falar em multas por nota, retenção automática obrigatória em janeiro ou "cada centavo verificado" sem escopo.

---

## Roteiro cena a cena

### 0:00–0:15 — Abertura e tese
**Tela:** Home em https://somi-fiscal.vercel.app (zero login). Hero visível: *"O imposto muda todo ano. A conta não pode chutar."* + gráfico 2025–2033 já aberto abaixo da dobra.

> Em 1º de janeiro de 2027, PIS e Cofins acabam e a CBS entra no caixa das empresas brasileiras — abrindo uma transição tributária de nove anos até 2033. Nenhuma empresa pode confiar a própria nota fiscal a um palpite de IA. O Somi Fiscal calcula no motor determinístico `contabench` e prova, em dados reais, por que isso importa.

### 0:15–0:52 — Choque setorial 2025 → 2033 (Indústria vs. Serviços)
**Tela:** No `#simulador` (`Indústria de móveis`), clicar nas barras `2025` (`R$ 47.483,71`), `2026` (destacado `R$ 48.483,71`, a recolher `R$ 47.483,71`), `2027` (`R$ 30.751,22`) e `2033` (`R$ 26.500,00`). Em seguida, clicar no botão **`Contrastar: Serviço de tecnologia (+59,5%) →`** abaixo do gráfico e alternar `2025` (`R$ 13.294,46`) → `2033` (`R$ 21.200,00`).

> Sem login, na aplicação em produção, percorremos cinco operações sintéticas de 2025 a 2033. Numa venda B2B da indústria de móveis de cem mil reais, o débito bruto sem créditos sai de R$ 47.483,71 em 2025; em 2026, CBS e IBS de teste aparecem destacados com o caixa preservado na dispensa do artigo 348; em 2027 cai para R$ 30.751,22 e chega a R$ 26.500,00 em 2033 — queda de `44,2%`. Com um clique, contrastamos serviço de tecnologia: o mesmo calendário leva o débito bruto de R$ 13.294,46 para R$ 21.200,00 — alta de `59,5%`. Todos os valores pós-2026 usam alíquotas de referência estimadas do motor, sinalizadas na tela.

### 0:52–1:12 — Árvore de prova e cobertura
**Tela:** Voltar para `Indústria de móveis`, clicar em `2027` (`R$ 30.751,22`) e abrir **`Ver prova e artigos de lei`**. Mostrar os nós `LC87_ART13_ICMS_POR_DENTRO` (`R$ 21.951,22`) e `LC214_2027_CBS_FULL_PIS_EXTINCT` (CBS `R$ 8.700,00`, IBS `R$ 100,00`) e o badge `Método comparado com Receita`.

> Cada cálculo vem com sua árvore de prova: regra, artigo de lei, fórmula, entradas e saída — aqui em 2027, ICMS por dentro pela LC 87 e CBS plena pela LC 214 somam exatamente os R$ 30.751,22 do motor. E cada linha declara abertamente o que foi conferido com a Receita e o que é modelo próprio ou estimativa.

### 1:12–1:48 — Duelo gravado: por que LLMs erram mesmo com a lei no prompt
**Tela:** Rolar até `#duelo`. Caso padrão **`dev_T6_0007`** (2027): destacar Motor (`R$ 107.303,47`), Sem lei (`+R$ 13.326,61`) e Com texto integral da lei (`+R$ 0,01`, dentro de `±R$ 0,05` mas errado ao centavo). Clicar em **`dev_T6_0000`** (2026): mostrar erro de `+R$ 939,30` **mesmo com a lei vigente de 2026**.

> Para ser 100% reproduzível — sem teatro de live demo — o duelo reproduz execuções reais gravadas com hash SHA-256 e prompt publicado. Neste caso de 2027, o motor apura R$ 107.303,47. Sem a lei, o modelo erra por R$ 13.326,61; com a lei inteira no prompt, ainda erra por um centavo — erro que uma tolerância frouxa de cinco centavos esconderia. Já em 2026, sob lei vigente, erra por R$ 939,30 mesmo recebendo o texto legal. No piloto em `dev`, o acerto ao centavo sobe de `46,4%` para `75,5%` com a lei — quase um em quatro casos ainda falha ao centavo.

### 1:48–2:18 — Paridade Receita Federal + Controle Negativo + Preprint Zenodo (SPED)
**Tela:** Rolar até `#evidencia`. Mostrar os 3 cards Bento (`9.897 / 10.000`, `11 de 986`, `75,4% vs 46,4%`) e o card **`PESQUISA COMPLEMENTAR · PREPRINT ABERTO NO ZENODO`** (`54 / 54 mundos sem empate`). Abrir rapidamente a gaveta de auditoria mostrando os 3 modelos avaliados e a lista `O que fica fora do recibo`.

> Nossa prova tem três camadas. Primeiro: `9.897` de `10.000` vetores comparados contra a calculadora open-source da Receita Federal na base `V0073`, com zero divergências a R$ 0,00 em `vBC`, `vIS`, `vCBS`, `vIBS` e `pRedAliq` — e com os limites fora do recibo declarados na mesma tela. Segundo: um controle negativo trocando o arredondamento para `half-up` acusou 11 falhas em 986 casos, provando que o teste falha quando a conta está errada. E terceiro: no preprint complementar aberto que publicamos hoje no Zenodo sobre auditoria SPED — fora do código submetido, exploratório e não revisado por pares — um modelo usado uma única vez como leitor para regras determinísticas venceu o agente híbrido em 54 de 54 mundos, com zero derrotas.

### 2:18–2:32 — Rigor regulatório em Split Payment
**Tela:** Rolar até `#cenarios`. Mostrar o laboratório desligado por padrão, ligar rapidamente para mostrar o impacto hipotético no caixa da operação ativa e apontar o aviso da LC 214/2025 arts. 31–35.

> Split payment está previsto nos artigos 31 a 35 da LC 214, mas depende de ato conjunto do CGIBS e da Receita. Por isso o laboratório vem desligado por padrão e mede, como hipótese, o efeito de prazo no caixa sem tocar no imposto apurado.

### 2:32–2:42 — Fechamento
**Tela:** Clicar rapidamente em `Exportar CSV` (mostrando o download) e encerrar no rodapé com `contabench` commit + `artifact-manifest.json` + link do preprint Zenodo.

> Tudo roda sem login, em código Apache-2.0 auditável com exportação CSV para conferência humana — simulação sintética, não parecer fiscal ou jurídico. Porque na reforma tributária, o imposto muda ano a ano. A prova precisa continuar.

---

## Hashes dos artefatos usados (`contabench@381ad9e3eddd`)

- `public/data/presets.json`: `ac81fe842981ae19921922df79e716e1e32ca1e1307ef43bde686c1c385af765`
- `public/data/evidence.json`: `0f5ae1be6a717e0d9e25682de3c3514b7b23d492b639547f4e189e33f395f32f`
- `public/data/eval-scorecard.json`: `de4262c00006c26c942d7f9283cb823f4ac99197c8a57bb4f5e03ccece89c38e`
- `public/data/duel-replay.json`: `b342e37acffa732449b77cef9b5a68ac6f8d4542cf272efbee1fa28f5abb82a8`
- `public/data/artifact-manifest.json`: `0d25876ebd71f8862a0b838e2347574a88d2da13064452595ffde8cb304df4b0`
