# Somi Fiscal — Hack Brasil 2026 Submission

Updated state: 2026-11-30 (pre-freeze working integration).

## Event, team and eligibility

| Field | Value |
|---|---|
| Event & Track | **Hack Brasil 2026 — Trilha 05 (Pagamentos & Finanças)** |
| Team | **Caio Theodoro & Matheus Theodoro** |
| Production URL (zero login) | https://somi-fiscal.vercel.app (landing) · https://somi-fiscal.vercel.app/app/ (plataforma interativa) |
| Primary Repository (web + proofs) | https://github.com/caiotheodoro/somi-fiscal (`Apache-2.0`) |
| Engine Repository (deterministic math) | https://github.com/caiotheodoro/contabench (`PUBLIC`, `Apache-2.0`, commit `00efd98e223757e196ea96254436aa2b0affb2eb`) |
| Companion Open-Access Paper (outside submitted code) | https://doi.org/10.5281/zenodo.24697525 (*Priced, not passed*, SPED audit study, CC-BY-4.0) |
| Public Demo Video (PT-BR, ≤ 3 min) | **[INSERIR LINK PÚBLICO DO YOUTUBE ANTES DO ENVIO]** |
| Post-opening eligibility (Regulamento `§6.1` / `§6.2`) | Autoria integral após a abertura do Hack Brasil em 2026-11-04 21:00 BRT: `contabench` criado em **2026-11-25**, `somi-fiscal` criado em **2026-11-30**. Preprint complementar no Zenodo (primeira versão 2026-11-25, revisão 2026-11-30) citado apenas como pesquisa exploratória independente fora do código submetido. |
| Human tax/legal reviewer | None — simulation only, not tax, accounting, or legal advice. |

---

## Submission Form Copy (PT-BR — Ready to Paste)

### One-liner (Título / Resumo curto)
> **Somi Fiscal** — Simulador determinístico da Reforma Tributária brasileira (2025–2033) com paridade verificada em 9.897/10.000 vetores contra a calculadora open-source da Receita Federal, prova artigo por artigo e evidência empírica de por que LLMs não podem calcular tributo.

### Descrição do projeto (Problema, Solução, Evidência e Impacto)
Em 1º de janeiro de 2027, a CBS substitui PIS e Cofins e inicia uma transição de nove anos até 2033 que redistribui drasticamente a carga entre setores — reduzindo o débito bruto em `Indústria de móveis` (`R$ 47.483,71 → R$ 26.500,00`, `-44,2%`) enquanto eleva `Serviço de tecnologia` (`R$ 13.294,46 → R$ 21.200,00`, `+59,5%`). Empresas no Lucro Real e Presumido precisam projetar essa virada sem depender de palpites de modelos de linguagem.

O **Somi Fiscal** separa estritamente explicação e cálculo usando um único motor determinístico em `Decimal` (`caiotheodoro/contabench`, Apache-2.0), com zero cálculo tributário no navegador:

1. **Simulador 2025 → 2033 sem login:** cinco operações sintéticas brasileiras, gráfico interativo de nove anos, sensibilidade contrafactual de alíquota do Senado (`24,5%`, `26,5%` base e `28,0%` calculadas offline pelo `contabench`), contraste direto Indústria vs. Serviços, árvore de prova com regra, artigo de lei, fórmula, entradas e saídas, rótulos de cobertura por linha e exportação CSV + XLSX determinístico.
2. **Prova contra a Receita Federal + Controle Negativo + Web Crypto SHA-256:** `9.897` de `10.000` vetores fuzzed comparados contra a calculadora open-source da Receita (`ReceitaFederal/calculadora-rtc-regime-regular`, DB `V0073`, commit `f1eebd7ce315`) com **0 divergências** a R$ 0,00 em `vBC`, `vIS`, `vCBS`, `vIBS` e `pRedAliq` (`103` recusados por regra de entrada). Um controle negativo (mutando o arredondamento de `half-even` para `half-up`) acusou **11 divergências em 986 casos**, e um verificador Web Crypto SHA-256 em 1 clique permite ao avaliador recomputar o hash de todos os `7` arquivos servidos em `/data/` direto no navegador.
3. **Evidência empírica em dois domínios fiscais brasileiros + Validação Humana:**
   - *Reforma Tributária (`contabench` — código submetido):* em execuções reais gravadas piloto (`dev`/`val_cal`, `n = 110`, 3 modelos: `deepseek-v4.1-flash`, `qwen3.8-flash`, `glm-5.3-flash`), mesmo com o texto integral da lei no prompt (`arm1b`), os modelos ainda erram ao centavo (`75,5%` de acerto ao centavo em `dev` para `deepseek-v4.1-flash`, contra `46,4%` sem lei; erros concretos de `+R$ 13.326,61` sem lei em `dev_T6_0007` e `+R$ 939,30` **com** lei em `dev_T6_0000`), com barra de decisão humana (`Aprovar referência` / `Escalar para contador`) e registro copiável.
   - *Auditoria SPED (preprint complementar aberto dos autores, `DOI 10.5281/zenodo.24697525`, fora do código submetido):* em mundos sintéticos de ECD e EFD-Contribuições sob a Lei 8.218/1991, art. 12, automação determinística superou todos os agentes medidos, e um modelo usado uma única vez como transcritor sem loop para regras determinísticas venceu o agente híbrido em **54 de 54 mundos sem empate** (**0 derrotas**) *(preprint exploratório, não revisado por pares)*.
4. **Rigor regulatório em Split Payment:** o laboratório de cenários vem desligado por padrão e simula apenas prazo e custo financeiro hipotético sobre a operação selecionada, deixando explícito que o split payment (LC 214/2025, arts. 31–35) depende de ato conjunto do CGIBS e da Receita.

---

## Technical Architecture & Verification

| Check | Verified Result |
|---|---|
| Engine commit (single source of truth) | `caiotheodoro/contabench` @ `00efd98e223757e196ea96254436aa2b0affb2eb` (`PUBLIC`, `Apache-2.0`) |
| Receita Federal reference | `ReceitaFederal/calculadora-rtc-regime-regular` @ `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4`, DB `V0073` |
| TypeScript & static build | PASS (`/` `81.9 kB`, First Load JS `185 kB`) |
| Unit tests | `617` passed across `16` files |
| End-to-end & WCAG AA contrast suite | `41` passed, `4` intentionally skipped (`10/10` a11y checks passed, `0px` horizontal overflow at `1440px` and `390px`) |
| Release compliance (`--release --upstream ../contabench`) | PASS — `0` errors (`[single-engine]` `0` errors / `0` warnings; `[provenance]` `0` errors, `0` upstream-license warnings) |
| Static fallback checks | `14` pass, `2` warnings, `0` failures |
| Production artifact verification | `python3 submission/verify_hashes.py` + live Web Crypto SHA-256 → PASS across all `8` files (`artifact-manifest.json` + `7` data artifacts) |

---

## Artifact hashes (`contabench@00efd98e2237`)

| Artifact | SHA-256 |
|---|---|
| `artifact-manifest.json` | `101966836479814c0a11e6a4ee44bbb60b853a8ad5d96040861befd55439c7f9` |
| `duel-replay.json` | `b342e37acffa732449b77cef9b5a68ac6f8d4542cf272efbee1fa28f5abb82a8` |
| `eval-scorecard.json` | `de4262c00006c26c942d7f9283cb823f4ac99197c8a57bb4f5e03ccece89c38e` |
| `evidence.json` | `97dda6e4ac746e052d962b6b40b396d1e3995616666438153acf21530b5e8e47` |
| `presets.json` | `29cd71a88463f3f0b92f4a4358e90c0081a2913cc323daab44a43c481baed52f` |
| `scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |
| `prompt-materials.json` | `675d6b3da6ea7f83b6e6050aadf79fc9a1b0733503e95e81020ce790036adc6f` |
| `rate-sensitivity.json` | `205babdde18fc9d301c44a4275182949864120436c064f54013153c53031393a` |

---

## Explicit Limitations

- Simulation only with five synthetic operations (Lucro Real/Presumido); **Simples Nacional is not covered**. Not tax, accounting, or legal advice.
- Post-2026 reference rates, the 2029–2032 IBS ramp, and Imposto Seletivo preset rates are estimated engine inputs, not settled statutory law.
- `net_cash_payable_brl` is gross debit without credits.
- Duel evidence is real recorded pilot replay (`dev`/`val_cal`), not live inference and not a confirmatory benchmark.
- Companion Zenodo preprint (`10.5281/zenodo.24697525`) is exploratory, not peer reviewed, and outside the submitted Hack Brasil codebase.
- NF-e XML upload remains hidden in production because no arbitrary-invoice engine path is shipped here.
