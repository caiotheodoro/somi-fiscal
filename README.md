<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/mark-dark.svg">
    <img src="docs/assets/mark-light.svg" alt="" width="72" height="72" align="absmiddle">
  </picture>
  &nbsp;somi-fiscal
</h1>

<p align="center"><strong>Simulador determinístico da transição CBS/IBS. A IA explica; quem calcula é o motor.</strong></p>

<p align="center"><a href="https://somi-fiscal.vercel.app"><strong>Demo</strong></a> · <a href="#evidência-medida-dois-domínios-fiscais-brasileiros">Evidência</a> · <a href="#verificar-localmente-reprodutibilidade">Verificar</a> · <a href="#limites-explícitos-e-fronteira-de-evidência">Limites</a></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.svg">
    <img src="docs/assets/hero-light.svg" alt="Calendário de 2025 a 2033 em pontos, dez por ano, no cronograma do motor: na faixa de cima a CBS ocupa o lugar de PIS/Cofins a partir de 2027; na de baixo o IBS ocupa o de ICMS/ISS aos poucos, de 2029 a 2033." width="880">
  </picture>
</p>

**Hack Brasil 2026 · Trilha 05 (Pagamentos & Finanças)** — Simulador determinístico da transição tributária brasileira (2025–2033) com prova legal artigo por artigo, paridade verificada contra a calculadora open-source da Receita Federal e duelo gravado modelo vs. motor.

> **Em 1º de janeiro de 2027, a CBS substitui PIS e Cofins e redesenha a carga tributária de cada setor até 2033.** O Somi Fiscal calcula no motor determinístico `contabench`, expõe a árvore de prova com artigos de lei e limites de cobertura na mesma tela, e prova empiricamente por que modelos de linguagem não podem calcular tributo. **A IA explica; quem calcula é o motor.**

- **Apresentação + simulador (zero login):** https://somi-fiscal.vercel.app
- **Plataforma interativa / Workspace (zero login):** https://somi-fiscal.vercel.app/app/
- **Motor determinístico (público, Apache-2.0):** [`caiotheodoro/contabench`](https://github.com/caiotheodoro/contabench) (`00efd98e2237`, criado em 2026-11-25)
- **Preprint complementar (SPED, acesso aberto):** https://doi.org/10.5281/zenodo.24697525
- **Vídeo de demonstração (PT-BR, ≤ 3 min):** _[adicionar URL pública do YouTube antes do envio final]_

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/somi-fiscal-preview-dark.png">
    <img src="docs/assets/somi-fiscal-preview.png" alt="Tela do Somi Fiscal, simulador 2025–2033" width="880">
  </picture>
</p>

## Evidência medida (dois domínios fiscais brasileiros)

Em vez de repetir "IA não faz conta" como slogan, o Somi Fiscal apoia sua arquitetura em evidência medida no código submetido (`contabench` + `somi-fiscal`) e em pesquisa complementar aberta publicada pelos autores:

| Evidência | Escopo | Medição verificada | Artefato / Fonte |
|---|---|---|---|
| **Paridade Receita Federal** | Aritmética CBS/IBS/IS (`vBC`, `vIS`, `vCBS`, `vIBS`, `pRedAliq`), DB `V0073` | **9.897 de 10.000** vetores comparados, **0 divergências** a R$ 0,00 (103 recusados por regra de entrada) | `public/data/evidence.json` (`f1eebd7ce315`) |
| **Controle negativo** | Mutação intencional de arredondamento (`half-even` → `half-up`) | **11 divergências em 986** vetores comparados (prova que a checagem detecta falhas reais) | `public/data/evidence.json` |
| **Choque setorial 2025 → 2033** | `Indústria de móveis` vs. `Serviço de tecnologia` (débito bruto sem créditos) | Indústria: R$ 47.483,71 → R$ 26.500,00 (`-44,2%`) · Serviço TI: R$ 13.294,46 → R$ 21.200,00 (`+59,5%`) | `public/data/presets.json` |
| **Duelo LLM vs. motor (piloto)** | `deepseek-v4.1-flash`, `qwen3.8-flash`, `glm-5.3-flash` em `dev`/`val_cal` (`n = 110`) | Em `dev`: `46,4%` sem lei → `75,5%` com texto integral da lei ao centavo (`88,2%` em ±R$ 0,05 mascara `12,7 p.p.`); erros concretos de `+R$ 13.326,61` sem lei (`dev_T6_0007`) e `+R$ 939,30` **com** lei (`dev_T6_0000`) | `public/data/eval-scorecard.json`, `public/data/duel-replay.json` |
| **Pesquisa complementar (SPED)** | Preprint aberto *Priced, not passed* (ECD + EFD-Contribuições, Lei 8.218/1991, art. 12) — **fora do código submetido** | Leitor sem loop + regras determinísticas venceu o agente híbrido em **54 de 54** mundos sem empate (**0 derrotas**); agente híbrido saiu mais caro em **45 de 54** mundos *(exploratório, não revisado por pares)* | https://doi.org/10.5281/zenodo.24697525 |

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/fig-scorecard-dark.svg">
    <img src="docs/assets/fig-scorecard-light.svg" alt="Acerto ao centavo por execução do piloto: cada modelo sem lei e com a lei no prompt, com o motor como linha de referência." width="760">
  </picture>
</p>

Acerto ao centavo por execução do piloto (`dev` e `val_cal`; `test_frozen` não foi medido), lido de `public/data/eval-scorecard.json`. Não serve para ranquear modelos. Para regenerar: `python3 scripts/make_readme_figure.py`.

## Verificar localmente (reprodutibilidade)

### 1. Interface, testes, compliance e build estático (`somi-fiscal`)

```bash
npm ci
npm run validate
npm run test:e2e
python3 submission/verify_hashes.py
```

`npm run validate` executa verificação de tipos (`tsc --noEmit`), suíte unitária (`vitest`), gates de compliance (`check_forbidden_claims.py`, `check_numbers.py`, `check_single_engine.py`, `check_provenance.py`), checagens de fallback estático e `next build`. `npm run test:e2e` valida jornada de ponta a ponta, caos e contraste WCAG AA contra o `out/` gerado (use `PLAYWRIGHT_CHROME_PATH` para apontar um Chrome/Chromium local). `python3 submission/verify_hashes.py` verifica os 7 artefatos publicados em https://somi-fiscal.vercel.app contra `public/data/artifact-manifest.json`.

### 2. Motor determinístico (`contabench`)

```bash
git clone https://github.com/caiotheodoro/contabench.git
cd contabench
make validate
```

`make validate` roda offline `ruff`, `pytest`, `leak-probe`, `diff-fuzz-offline`, `privacy-gate` e `check-no-tbd` sem chaves de API.

## Limites explícitos e fronteira de evidência

- **Não é parecer fiscal, contábil ou jurídico:** simulação com cinco operações sintéticas para empresas no Lucro Real/Presumido; **Simples Nacional não é coberto**.
- **Alíquotas pós-2026 são estimativas do motor:** a rampa IBS 2029–2032 e as alíquotas de Imposto Seletivo dos presets são premissas de simulação, não alíquotas fixadas em lei.
- **Escopo do recibo da Receita:** valida aritmética CBS/IBS/IS dadas as alíquotas de entrada; **não** valida tributos legados (ICMS/ISS/PIS/Cofins/IPI), créditos (arts. 47 e 57), Simples Nacional, situs/retenção de ISS, exportação ou dispensa do art. 348.
- **Duelo gravado e piloto:** não chama modelo ao vivo; scorecard refere-se exclusivamente aos splits `dev` e `val_cal` (`test_frozen` intocado) e não é benchmark confirmatório.
- **Upload de NF-e:** permanece oculto em produção porque não há caminho de motor para notas arbitrárias nesta entrega.
- **Roteiro de vídeo:** `docs/video/final-demo-script.md` é o único roteiro vigente.

## O que o produto entrega

<details>
<summary>As quatro seções do produto: simulador, duelo gravado, evidência e cenários</summary>

1. **Linha do tempo interativa 2025 → 2033 (`#simulador`):** cinco operações sintéticas brasileiras (`Indústria de móveis`, `Bebida açucarada`, `Serviço de tecnologia`, `Alimentos`, `Exportação direta`), gráfico interativo de nove anos, sensibilidade contrafactual de alíquota de referência do Senado (`24,5%`, `26,5%` base e `28,0%` calculadas offline pelo `contabench`), contraste rápido Indústria vs. Serviços, árvore de prova artigo por artigo (`proof_dag`), rótulos explícitos de cobertura por linha e exportação CSV + XLSX determinístico (sem dependências externas).
2. **Duelo gravado modelo vs. motor (`#duelo`):** 16 exemplos gravados (com hash SHA-256 e materiais de prompt publicados em `public/data/prompt-materials.json`) comparando resposta sem lei, resposta com texto legal e referência determinística, com barra de decisão humana (`Aprovar referência` / `Escalar para contador`) e cópia local do registro de revisão.
3. **Prova RFB, Scorecard & Verificador SHA-256 no navegador (`#evidencia`):** cards de paridade (`9.897 / 10.000`), controle negativo (`11 de 986`), piloto de modelos, card da pesquisa complementar no Zenodo, verificador criptográfico Web Crypto SHA-256 em 1 clique no navegador (conferindo os `7` arquivos servidos em `/data/` contra o manifesto) e gaveta de auditoria com recibo completo, lista `not_covered` e tabela dos 3 modelos avaliados.
4. **Laboratório hipotético de Split Payment (`#cenarios`):** desligado por padrão, conectado à operação e ao ano selecionados; mede apenas prazo e custo financeiro hipotético no caixa, deixando explícito que split payment (LC 214/2025, arts. 31–35) depende de ato conjunto do CGIBS e da Receita.

</details>

## Motor, proveniência e elegibilidade (Regulamento Hack Brasil)

- **Autoria pós-abertura:** ambos os repositórios submetidos foram criados após a abertura do Hack Brasil 2026 (2026-11-04 21:00 BRT): `caiotheodoro/contabench` em **2026-11-25** e `caiotheodoro/somi-fiscal` em **2026-11-30**.
- **Motor único:** `contabench` (`00efd98e223757e196ea96254436aa2b0affb2eb`, público, Apache-2.0) é o único motor tributário. O navegador não recalcula imposto estatutário em TypeScript. Três arquivos do motor são espelhados em `engine/contabench_vendored/` e conferidos por SHA-256 em `PROVENANCE.md` e `public/data/artifact-manifest.json`.
- **Pesquisa complementar:** o preprint aberto no Zenodo (`10.5281/zenodo.24697525`, primeira versão 2026-11-25, revisão 2026-11-30) investiga auditoria SPED (ECD/EFD) em estudo independente e **não** faz parte do código submetido nem é necessário para executar ou auditar o Somi Fiscal.

## Licença

Apache-2.0 (`LICENSE`). Consulte `PROVENANCE.md` para o inventário completo de hashes e licenças.
