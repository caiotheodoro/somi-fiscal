# Somi Fiscal — Hack Brasil 2026 Submission

Updated state: 2026-11-30 (pre-freeze working integration).

## Event, team and eligibility

| Field | Value |
|---|---|
| Event & Track | **Hack Brasil 2026 — Trilha 05 (Pagamentos & Finanças)** |
| Team | **Caio Theodoro & Matheus Theodoro** |
| Production URL (zero login) | https://somi-fiscal.vercel.app |
| Primary Repository (web + proofs) | https://github.com/caiotheodoro/somi-fiscal (`Apache-2.0`) |
| Engine Repository (deterministic math) | https://github.com/caiotheodoro/contabench (`Apache-2.0`, commit `381ad9e3edddf52f209a601eeb0f5e05b8ed5da2`) |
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

1. **Simulador 2025 → 2033 sem login:** cinco operações sintéticas brasileiras, gráfico interativo de nove anos, contraste direto Indústria vs. Serviços, árvore de prova com regra, artigo de lei, fórmula, entradas e saídas, rótulos de cobertura por linha e exportação CSV.
2. **Prova contra a Receita Federal + Controle Negativo:** `9.897` de `10.000` vetores fuzzed comparados contra a calculadora open-source da Receita (`ReceitaFederal/calculadora-rtc-regime-regular`, DB `V0073`, commit `f1eebd7ce315`) com **0 divergências** a R$ 0,00 em `vBC`, `vIS`, `vCBS`, `vIBS` e `pRedAliq` (`103` recusados por regra de entrada). Um controle negativo (mutando o arredondamento de `half-even` para `half-up`) acusou **11 divergências em 986 casos**, comprovando que a verificação detecta bugs reais.
3. **Evidência empírica em dois domínios fiscais brasileiros:**
   - *Reforma Tributária (`contabench` — código submetido):* em execuções reais gravadas piloto (`dev`/`val_cal`, `n = 110`, 3 modelos: `deepseek-v4.1-flash`, `qwen3.8-flash`, `glm-5.3-flash`), mesmo com o texto integral da lei no prompt (`arm1b`), os modelos ainda erram ao centavo (`75,5%` de acerto ao centavo em `dev` para `deepseek-v4.1-flash`, contra `46,4%` sem lei; erros concretos de `+R$ 13.326,61` sem lei em `dev_T6_0007` e `+R$ 939,30` **com** lei em `dev_T6_0000`).
   - *Auditoria SPED (preprint complementar aberto dos autores, `DOI 10.5281/zenodo.24697525`, fora do código submetido):* em mundos sintéticos de ECD e EFD-Contribuições sob a Lei 8.218/1991, art. 12, automação determinística superou todos os agentes medidos, e um modelo usado uma única vez como transcritor sem loop para regras determinísticas venceu o agente híbrido em **54 de 54 mundos sem empate** (**0 derrotas**) *(preprint exploratório, não revisado por pares)*.
4. **Rigor regulatório em Split Payment:** o laboratório de cenários vem desligado por padrão e simula apenas prazo e custo financeiro hipotético sobre a operação selecionada, deixando explícito que o split payment (LC 214/2025, arts. 31–35) depende de ato conjunto do CGIBS e da Receita.

---

## Technical Architecture & Verification

| Check | Verified Result |
|---|---|
| Engine commit (single source of truth) | `caiotheodoro/contabench` @ `381ad9e3edddf52f209a601eeb0f5e05b8ed5da2` (`Apache-2.0`) |
| Receita Federal reference | `ReceitaFederal/calculadora-rtc-regime-regular` @ `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4`, DB `V0073` |
| TypeScript & static build | PASS (`/` `68.8 kB`, First Load JS `172 kB`) |
| Unit tests | `617` passed across `16` files |
| End-to-end & WCAG AA contrast suite | `41` passed, `4` intentionally skipped (`10/10` a11y checks passed, `0px` horizontal overflow at `1440px` and `390px`) |
| Release compliance (`--release --upstream ../contabench`) | PASS — `0` errors (`[single-engine]` `0` errors / `0` warnings; `[provenance]` `0` errors, `0` upstream-license warnings) |
| Static fallback checks | `14` pass, `2` warnings, `0` failures |
| Production artifact verification | `python3 submission/verify_hashes.py` → PASS across all `7` artifacts |

---

## Artifact hashes (`contabench@381ad9e3eddd`)

| Artifact | SHA-256 |
|---|---|
| `artifact-manifest.json` | `0d25876ebd71f8862a0b838e2347574a88d2da13064452595ffde8cb304df4b0` |
| `duel-replay.json` | `b342e37acffa732449b77cef9b5a68ac6f8d4542cf272efbee1fa28f5abb82a8` |
| `eval-scorecard.json` | `de4262c00006c26c942d7f9283cb823f4ac99197c8a57bb4f5e03ccece89c38e` |
| `evidence.json` | `0f5ae1be6a717e0d9e25682de3c3514b7b23d492b639547f4e189e33f395f32f` |
| `presets.json` | `ac81fe842981ae19921922df79e716e1e32ca1e1307ef43bde686c1c385af765` |
| `scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |
| `prompt-materials.json` | `354ff2d346c02c787ac5ef89fc9c24fa6bb36c3edd3330061a6e235020b196e5` |

---

## Explicit Limitations

- Simulation only with five synthetic operations (Lucro Real/Presumido); **Simples Nacional is not covered**. Not tax, accounting, or legal advice.
- Post-2026 reference rates, the 2029–2032 IBS ramp, and Imposto Seletivo preset rates are estimated engine inputs, not settled statutory law.
- `net_cash_payable_brl` is gross debit without credits.
- Duel evidence is real recorded pilot replay (`dev`/`val_cal`), not live inference and not a confirmatory benchmark.
- Companion Zenodo preprint (`10.5281/zenodo.24697525`) is exploratory, not peer reviewed, and outside the submitted Hack Brasil codebase.
- NF-e XML upload remains hidden in production because no arbitrary-invoice engine path is shipped here.
