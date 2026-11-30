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

/**
 * Rounding limitation (pt-BR). Always visible, whether the lab is on or off.
 * The 1 / 2 centavo bounds hold only inside SCENARIO_BOUNDS (rate x days <= 0.36);
 * scenarioLab.test.ts checks them. Do not reuse this sentence for other ranges.
 */
export const SCENARIO_ROUNDING_NOTE_PT =
  "Arredondamento: cada linha é arredondada ao centavo, com meio centavo indo para o centavo par " +
  "(half-even), a mesma convenção dos vetores de teste publicados. É uma escolha deste laboratório, " +
  "não uma regra legal de arredondamento. Com meio centavo para cima (half-up), o resultado pode diferir " +
  "em até 1 centavo por linha e até 2 centavos no total, dentro dos limites destes controles.";

/** Rounding limitation (en). Same content as the pt-BR text. */
export const SCENARIO_ROUNDING_NOTE_EN =
  "Rounding: each line is rounded to the centavo, with half a centavo going to the even centavo " +
  "(half-even), the same convention as the published test vectors. It is a choice of this lab, " +
  "not a legal rounding rule. With half a centavo rounded up (half-up), the result can differ by up to " +
  "1 centavo per line and up to 2 centavos in the total, within the limits of these controls.";

/** How rounding compounds across lines; shown with the formulas. */
export const SCENARIO_ROUNDING_STEPS_PT =
  "Os dois custos partem do valor retido já arredondado. O total é a soma dos custos arredondados, " +
  "sem novo arredondamento, e por isso pode diferir em centavos de uma conta feita com mais casas decimais.";

/** Boundary with the tax engine; shown with the formulas. */
export const SCENARIO_ROUNDING_ENGINE_PT =
  "O motor fiscal tem políticas de arredondamento próprias. Este laboratório não as reproduz, " +
  "não as altera e não serve para conferir centavos de imposto.";

export const SCENARIO_COPY = {
  title: "Laboratório de cenários",
  subtitle: "Efeito de prazo no caixa",
  badge: "Hipotético",
  toggleOn: "Simulação ligada",
  toggleOff: "Simulação desligada",
  toggleLabel: "Ativar simulação hipotética de prazo no caixa",
  offHint:
    "Desligado por padrão. Ative para explorar um cenário hipotético; nenhum valor do motor fiscal é alterado.",
  controlsTitle: "Premissas escolhidas por você",
  resultsTitle: "Resultado hipotético",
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
  roundingTitle: "Arredondamento neste cenário",
  roundingSame: "Meio para o par e meio para cima dão os mesmos centavos neste cenário.",
  roundingDiffers: "Meio para o par e meio para cima dão centavos diferentes neste cenário.",
  roundingMaxDiff: "Maior diferença entre as duas convenções",
  roundingColLine: "Linha",
  roundingColEven: "Meio para o par (exibido)",
  roundingColUp: "Meio para cima",
  roundingTie: "Empate de meio centavo",
  roundingTieExact: "valor exato",
  roundingTieMark: "empate",
  roundingNeither: "Nenhuma das duas colunas é valor de imposto.",
  rowWithheld: "Valor retido",
  rowSettlement: "Custo de liquidação",
  rowRecovery: "Custo de recuperação",
  rowTotal: "Custo total",
  baseSnapped: "Valor-base com fração de centavo. O cálculo usa",
  baseSnappedTail: "ajustado ao centavo antes de qualquer conta.",
} as const;
