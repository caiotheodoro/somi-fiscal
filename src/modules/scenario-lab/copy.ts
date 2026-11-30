/**
 * Exact user-facing copy for the Scenario Lab.
 *
 * These strings are the legal/product boundary of the module. Render them verbatim;
 * do not paraphrase them in the app shell. Changing them requires legal-copy review
 * (docs/legal-review.md lane).
 */

/** Primary disclaimer (pt-BR). Always visible, whether the lab is on or off. */
export const SCENARIO_DISCLAIMER_PT =
  "Cenário hipotético. Este laboratório simula apenas o efeito de prazo no caixa (custo de carregamento) " +
  "a partir de parâmetros que você escolhe: percentual retido, prazo de liquidação e prazo de recuperação " +
  "de crédito. Não calcula imposto devido, não altera os valores do motor fiscal e não afirma que o split " +
  "payment esteja em vigor para qualquer operação, data ou meio de pagamento. Não é orientação fiscal, " +
  "contábil ou jurídica.";

/** Primary disclaimer (en). Same content as the pt-BR text. */
export const SCENARIO_DISCLAIMER_EN =
  "Hypothetical scenario. This lab simulates cash timing only (carrying cost) from parameters you choose: " +
  "withholding percentage, settlement lag and credit recovery lag. It does not compute legal tax owed, does " +
  "not change the tax engine's figures, and does not state that split payment is in force for any " +
  "transaction, date or payment method. It is not tax, accounting or legal advice.";

/** One-line version for the collapsed (default-off) state and for result captions. */
export const SCENARIO_SHORT_DISCLAIMER_PT =
  "Hipotético — efeito de prazo no caixa, não imposto devido.";

export const SCENARIO_SHORT_DISCLAIMER_EN =
  "Hypothetical — cash timing, not legal tax owed.";

/** Caption under the results; states what the total is and is not. */
export const SCENARIO_RESULT_CAPTION_PT =
  "Custo de prazo hipotético. Não é tributo, multa, juros legais nem valor a recolher; " +
  "o imposto apurado pelo motor fiscal permanece o mesmo.";

/** Caption for the carrying-cost assumption. */
export const SCENARIO_RATE_NOTE_PT =
  "Taxa de carregamento é uma premissa sua (custo de capital por dia), não uma taxa legal ou oficial.";

export const SCENARIO_COPY = {
  title: "Laboratório de cenários",
  subtitle: "Efeito de prazo no caixa",
  badge: "Hipotético",
  toggleOn: "Simulação ligada",
  toggleOff: "Simulação desligada",
  toggleLabel: "Ativar simulação hipotética de prazo no caixa",
  offHint:
    "Desligado por padrão. Ative para explorar um cenário hipotético; nenhum valor do motor fiscal é alterado.",
  baseLabel: "Valor-base do cenário",
  baseIllustrative: "Valor ilustrativo digitado por você — não vem do motor fiscal.",
  baseFromEngine: "Valor informado pela tela de origem; aqui ele é apenas a base do cenário.",
  baseZero: "Valor-base igual a zero: não há efeito de prazo a simular nesta linha.",
  withholding: "Percentual retido na liquidação",
  withholdingHelp: "Parcela hipotética do valor-base retida no momento do pagamento.",
  settlementLag: "Prazo de liquidação",
  settlementLagHelp: "Dias hipotéticos entre a retenção e a liquidação financeira.",
  recoveryLag: "Prazo de recuperação de crédito",
  recoveryLagHelp: "Dias hipotéticos até o crédito correspondente voltar ao caixa.",
  carryingRate: "Taxa de carregamento ao dia",
  days: "dias",
  day: "dia",
  withheld: "Valor retido (hipotético)",
  settlementCost: "Custo de prazo — liquidação",
  recoveryCost: "Custo de prazo — recuperação de crédito",
  total: "Custo total de prazo (hipotético)",
  shareOfBase: "do valor-base",
  reset: "Restaurar padrões",
  formulaSummary: "Como é calculado",
} as const;
