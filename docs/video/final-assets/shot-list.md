# Roteiro de planos (shot list)

Um plano contínuo da aplicação real em produção, 1920×1080, 30 fps, 2:59.3. Sem cortes, sem zoom, sem música, sem cartelas. Cada linha é uma fala; as ações são as que o gravador executa (seletores do DOM de produção).

| Cena | Fala | Entrada | Saída | Ações na tela (tempo relativo à entrada) | O que precisa estar visível |
|---|---|---|---|---|---|
| S1 Abertura | b01 | 0:00.0 | 0:05.8 | — | Topo da página, título e painel de 2027 |
| S1 Abertura | b02 | 0:05.8 | 0:11.4 | 0.3s apontar para `a “abrir simulador”` | Ponteiro sobre “abrir simulador” (sem clicar) |
| S1 Abertura | b03 | 0:11.4 | 0:14.2 | — | Topo da página |
| S2 Simulador | b04 | 0:14.2 | 0:20.4 | 0.0s rolar até `#simulador`; 1.4s clicar em `input[value="industria-moveis"]` | Simulador; operação “Indústria de móveis” selecionada; preço líquido R$ 100.000,00 |
| S2 Simulador | b05 | 0:20.4 | 0:29.2 | 0.0s rolar até `input[value="2025"]`; 1.0s clicar em `input[value="2025"]` | Ano 2025; débito bruto R$ 47.483,71 |
| S2 Simulador | b06 | 0:29.2 | 0:35.7 | 0.0s clicar em `input[value="2026"]` | Ano 2026; total destacado R$ 48.483,71 e débito bruto R$ 47.483,71 |
| S2 Simulador | b07 | 0:35.7 | 0:45.4 | 0.0s clicar em `input[value="2027"]` | Ano 2027; R$ 30.751,22 |
| S2 Simulador | b08 | 0:45.4 | 0:51.5 | 0.0s clicar em `input[value="2033"]` | Ano 2033; R$ 26.500,00 |
| S2 Simulador | b09 | 0:51.5 | 0:57.3 | 0.0s rolar até `strong “Alíquotas de referência estimadas”`; 1.0s apontar para `strong “Alíquotas de referência estimadas”` | Aviso “Alíquotas de referência estimadas” |
| S3 Tabela e CSV | b10 | 0:57.3 | 1:02.3 | 0.0s rolar até `h3 “Comparação ano a ano”`; 2.0s clicar em `button “Exportar CSV”` | Tabela “Comparação ano a ano”; clique em “Exportar CSV” |
| S4 Prova | b11 | 1:02.3 | 1:09.3 | 0.0s clicar em `table button “2025”`; 1.0s rolar até `h3 “Proof-DAG citável”`; 4.6s clicar em `button “Próximo passo”` | Proof-DAG da linha 2025; avanço de um passo |
| S4 Prova | b12 | 1:09.3 | 1:16.6 | 0.0s apontar para `strong,b,p “Lacuna de prova legada”` | Aviso “Lacuna de prova legada” (R$ 13.102,20) |
| S5 Duelo gravado | b14 | 1:16.6 | 1:22.2 | 0.0s rolar até `#duelo` | Seção do duelo com o aviso de replay gravado |
| S5 Duelo gravado | b16 | 1:22.2 | 1:32.6 | 0.0s rolar até `button “dev_T6_0006”`; 1.0s clicar em `button “dev_T6_0006”` | dev_T6_0006: motor 22.004,17; sem consulta 23.972,51; com texto legal 22.004,17 |
| S5 Duelo gravado | b17 | 1:32.6 | 1:40.8 | 0.0s clicar em `button “dev_T6_0000”` | dev_T6_0000: motor 23.515,39; 25.339,69; 24.454,69 |
| S6 Evidência | b18 | 1:40.8 | 1:52.0 | 0.0s rolar até `#evidencia` | Seção de evidência; cartão 10.000 vetores |
| S6 Evidência | b19 | 1:52.0 | 2:00.2 | 0.0s apontar para `#evidencia * “11 de 986”` | Cartão “11 de 986” |
| S6 Evidência | b20 | 2:00.2 | 2:10.7 | 0.0s rolar até `#evidencia * “VETORES DO RECIBO”`; 1.2s apontar para `h3 “Limite de cobertura”` | Cartões do recibo, scorecard e “Limite de cobertura” |
| S6 Evidência | b21 | 2:10.7 | 2:19.0 | 0.0s apontar para `h3 “Scorecard real de pilotos”` | Tabela “Scorecard real de pilotos” (51,8% / 88,2%) |
| S6 Evidência | b22 | 2:19.0 | 2:25.0 | — | Mesmo enquadramento |
| S7 Cenário hipotético | b23 | 2:25.0 | 2:37.9 | 0.0s rolar até `#cenarios` | Seção do laboratório, interruptor desligado |
| S7 Cenário hipotético | b24 | 2:37.9 | 2:44.0 | 0.0s clicar em `[data-testid=scenario-lab-toggle]`; 1.1s rolar até `h2 “Laboratório de cenários”` | Interruptor ligado; aviso “Cenário hipotético”; custo de prazo |
| S8 Fecho | b25 | 2:44.0 | 2:50.9 | 0.0s rolar até `#signoff` | Bloco “Human sign-off” e rodapé |
| S8 Fecho | b26 | 2:50.9 | 2:56.0 | — | Mesmo enquadramento |
| S8 Fecho | b27 | 2:56.0 | 2:59.3 | — | Mesmo enquadramento |

Contato visual de todas as falas (quadro exibido 0,3 s antes do fim de cada fala, na ordem b01…b27, 5 por linha): `evidence/contact-sheet.jpg`.
