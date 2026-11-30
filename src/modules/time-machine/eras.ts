import type { PresetRow, ProofStep } from "@/lib/types";
import { formatRate } from "./money";

/**
 * Statutory era narrative.
 *
 * The engine labels every row with `regime_era` (e.g. `dual_transition_2030`).
 * The copy below paraphrases the formulas and citations the engine itself emits
 * in `proof_dag`; it adds no rate, date or rule of its own. Year-specific
 * parameters (step-down, IBS ramp, waiver) are read from the proof steps of the
 * selected row, never hardcoded here.
 */

export type EraKey =
  | "pre_reform"
  | "test_year"
  | "cbs_full_ibs_test"
  | "dual_transition"
  | "full_dual_vat"
  | "export"
  | "unknown";

export type EraInfo = {
  key: EraKey;
  /** Label for chips and legends. */
  label: string;
  /** Shorter label for table cells. */
  short: string;
  /** Years the engine assigns to this era, as display text. */
  span: string;
  title: string;
  body: string;
};

const ERAS: Record<EraKey, EraInfo> = {
  pre_reform: {
    key: "pre_reform",
    label: "Pré-reforma",
    short: "Pré-reforma",
    span: "2025",
    title: "Antes da reforma: só tributos legados",
    body: "A operação carrega apenas os tributos do sistema atual: ICMS ou ISS calculado por dentro, PIS/COFINS sobre a receita com o ICMS fora da base, e IPI quando informado. Não há destaque de CBS, IBS nem Imposto Seletivo.",
  },
  test_year: {
    key: "test_year",
    label: "Ano-teste",
    short: "Ano-teste",
    span: "2026",
    title: "Ano-teste: CBS e IBS aparecem na nota",
    body: "Os tributos legados seguem integrais. A nota passa a destacar CBS de 0,9% e IBS de 0,1%. Com as obrigações acessórias cumpridas, esses valores não são recolhidos; caso contrário, são compensados com PIS/COFINS. Por isso o total destacado e o valor a recolher calculado pelo motor divergem neste ano.",
  },
  cbs_full_ibs_test: {
    key: "cbs_full_ibs_test",
    label: "CBS plena, IBS em teste",
    short: "CBS plena",
    span: "2027–2028",
    title: "CBS substitui PIS/COFINS; IBS segue em teste",
    body: "PIS/COFINS deixam de ser cobrados e a CBS passa a valer pela alíquota de referência, reduzida em 0,1 ponto percentual. O IBS é cobrado a 0,1% (0,05% estadual mais 0,05% municipal). O Imposto Seletivo começa a incidir sobre as categorias sujeitas, e o IPI deixa de entrar no cálculo do motor, salvo itens protegidos da Zona Franca de Manaus. ICMS ou ISS continuam com a alíquota cheia.",
  },
  dual_transition: {
    key: "dual_transition",
    label: "Transição dual",
    short: "Transição",
    span: "2029–2032",
    title: "Transição: ICMS/ISS encolhem, IBS cresce",
    body: "A cada ano a alíquota de ICMS ou ISS é reduzida e a parcela cobrada do IBS aumenta. CBS e IBS são calculados por fora, e o ICMS/ISS por dentro fica excluído da base desses dois tributos.",
  },
  full_dual_vat: {
    key: "full_dual_vat",
    label: "IVA dual pleno",
    short: "IVA dual",
    span: "2033",
    title: "IVA dual pleno: ICMS e ISS extintos",
    body: "ICMS e ISS deixam de existir. CBS e IBS incidem por fora, pelas alíquotas de referência integrais, sobre o valor líquido da operação somado ao Imposto Seletivo quando houver.",
  },
  export: {
    key: "export",
    label: "Exportação imune",
    short: "Imune",
    span: "2025–2033",
    title: "Exportação direta: zero em todos os anos",
    body: "O motor trata a exportação direta como imune ou sujeita a alíquota zero em todos os anos e devolve zero em todos os campos de tributo. Créditos do exportador não são calculados nesta linha. O preset funciona como controle negativo: qualquer tributo diferente de zero indicaria erro.",
  },
  unknown: {
    key: "unknown",
    label: "Era não mapeada",
    short: "Não mapeada",
    span: "",
    title: "Era não mapeada nesta interface",
    body: "O motor devolveu um rótulo de era que esta tela ainda não descreve. Os valores e as citações abaixo continuam vindo do motor.",
  },
};

const ERA_PREFIXES: ReadonlyArray<[string, EraKey]> = [
  ["pre_reform", "pre_reform"],
  ["test_year", "test_year"],
  ["cbs_full_ibs_test", "cbs_full_ibs_test"],
  ["dual_transition", "dual_transition"],
  ["full_dual_vat", "full_dual_vat"],
  ["export", "export"],
];

/** Map the engine's `regime_era` ("dual_transition_2030") to a narrative era. */
export function eraKeyOf(regimeEra: string | null | undefined): EraKey {
  if (!regimeEra) return "unknown";
  for (const [prefix, key] of ERA_PREFIXES) {
    if (regimeEra === prefix || regimeEra.startsWith(`${prefix}_`)) return key;
  }
  return "unknown";
}

export function eraInfoOf(regimeEra: string | null | undefined): EraInfo {
  return ERAS[eraKeyOf(regimeEra)];
}

export type EraHighlight = {
  /** Proof step the statement was read from. */
  ruleId: string;
  text: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function findStep(steps: ProofStep[], ruleId: string): ProofStep | undefined {
  return steps.find((step) => step.rule_id === ruleId);
}

/**
 * Year-specific statements read from the selected row's proof steps.
 * Unknown rule ids are ignored, so a new engine rule degrades to "no highlight"
 * instead of a wrong sentence.
 */
export function eraHighlights(row: PresetRow): EraHighlight[] {
  const steps = row.proof_dag ?? [];
  const highlights: EraHighlight[] = [];

  const waiver = findStep(steps, "LC214_ART348_2026_TEST_WAIVER");
  if (waiver && isRecord(waiver.output) && typeof waiver.output.cash_waived === "boolean") {
    highlights.push({
      ruleId: waiver.rule_id,
      text: waiver.output.cash_waived
        ? "Neste cenário as obrigações acessórias foram cumpridas: CBS e IBS são destacados, mas não recolhidos."
        : "Neste cenário as obrigações acessórias não foram cumpridas: CBS e IBS são compensados com PIS/COFINS.",
    });
  }

  const cbsFull = findStep(steps, "LC214_2027_CBS_FULL_PIS_EXTINCT");
  if (cbsFull) {
    const cbs = formatRate(cbsFull.inputs?.cbs_eff);
    const ibs = formatRate(cbsFull.inputs?.ibs_eff);
    if (cbs && ibs) {
      highlights.push({
        ruleId: cbsFull.rule_id,
        text: `Alíquotas efetivas aplicadas nesta operação: CBS ${cbs} e IBS ${ibs}.`,
      });
    }
  }

  const stepDown = findStep(steps, "EC132_ADCT128_STEPDOWN_2029_2032");
  if (stepDown) {
    const base = formatRate(stepDown.inputs?.base_rate);
    const reduced = formatRate(stepDown.output);
    if (base && reduced) {
      highlights.push({
        ruleId: stepDown.rule_id,
        text: `Alíquota de ICMS/ISS reduzida de ${base} para ${reduced} em ${row.year}.`,
      });
    }
  }

  const porFora = findStep(steps, "LC214_ART12_POR_FORA");
  if (porFora) {
    const ramp = formatRate(porFora.inputs?.ibs_ramp);
    if (ramp) {
      highlights.push({
        ruleId: porFora.rule_id,
        text: `O IBS é calculado, por premissa do modelo, a ${ramp} da alíquota de referência em ${row.year}.`,
      });
    }
  }

  const selective = findStep(steps, "LC214_ART409_IMPOSTO_SELETIVO");
  if (selective) {
    const rate = formatRate(selective.inputs?.rate);
    if (rate) {
      highlights.push({
        ruleId: selective.rule_id,
        text: `Imposto Seletivo calculado a ${rate} sobre o valor da venda, alíquota do cenário de estimativa; o valor entra na base de CBS e IBS.`,
      });
    }
  }

  const reduction = findStep(steps, "LC214_REDUCED_RATES_ANNEXES");
  if (reduction) {
    const pct = formatRate(reduction.inputs?.reduction_pct);
    if (pct) {
      highlights.push({
        ruleId: reduction.rule_id,
        text: `Redução de ${pct} aplicada às alíquotas de CBS e IBS.`,
      });
    }
  }

  return highlights;
}

/** Distinct citations of a row, in proof order. */
export function rowCitations(row: PresetRow): Array<{ ruleId: string; citation: string }> {
  const seen = new Set<string>();
  const citations: Array<{ ruleId: string; citation: string }> = [];
  for (const step of row.proof_dag ?? []) {
    if (!step.citation || seen.has(step.rule_id)) continue;
    seen.add(step.rule_id);
    citations.push({ ruleId: step.rule_id, citation: step.citation });
  }
  return citations;
}
