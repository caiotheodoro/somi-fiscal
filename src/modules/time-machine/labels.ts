import type { Preset } from "@/lib/types";
import { formatBrl, formatRate } from "./money";

/** Human-readable facts of a preset. Unknown keys and values are skipped or shown as the engine emitted them. */

const REGIME_LABELS: Record<string, string> = {
  lucro_real: "Lucro Real",
  lucro_presumido: "Lucro Presumido",
  simples_nacional: "Simples Nacional",
};

const OPERATION_LABELS: Record<string, string> = {
  goods: "Mercadoria",
  service: "Serviço",
};

const SELECTIVE_LABELS: Record<string, string> = {
  sugary_beverage: "Bebida açucarada",
  alcoholic_beverage: "Bebida alcoólica",
  tobacco: "Fumo",
  polluting_vehicle: "Veículo poluente",
  mineral_extraction: "Extração mineral",
};

export type PresetFact = { label: string; value: string };

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function isNonZeroRate(value: unknown): boolean {
  const raw = text(value);
  return raw !== null && Number(raw) !== 0;
}

export function presetFacts(preset: Preset): PresetFact[] {
  const { facts } = preset;
  const out: PresetFact[] = [];

  const netPrice = text(facts.net_price_ex_tax_brl);
  if (netPrice) out.push({ label: "Valor líquido", value: formatBrl(netPrice) });

  const operation = text(facts.operation_kind);
  if (operation) out.push({ label: "Tipo", value: OPERATION_LABELS[operation] ?? operation });

  const regime = text(facts.regime);
  if (regime) out.push({ label: "Regime", value: REGIME_LABELS[regime] ?? regime });

  if (facts.is_export === true) out.push({ label: "Destino", value: "Exportação direta" });

  const legacyRate = formatRate(facts.legacy_icms_or_iss_rate);
  if (legacyRate) out.push({ label: operation === "service" ? "ISS" : "ICMS", value: legacyRate });

  if (isNonZeroRate(facts.legacy_ipi_rate)) {
    const ipi = formatRate(facts.legacy_ipi_rate);
    if (ipi) out.push({ label: "IPI", value: ipi });
  }

  if (isNonZeroRate(facts.lc214_reduction_pct)) {
    const reduction = formatRate(facts.lc214_reduction_pct);
    if (reduction) out.push({ label: "Redução de alíquota", value: reduction });
  }

  const selective = text(facts.selective_tax_category);
  if (selective && selective !== "none") {
    out.push({ label: "Imposto Seletivo", value: SELECTIVE_LABELS[selective] ?? selective });
  }

  return out;
}

/** Short labels for the four parts of the highlighted tax. */
export const COMPOSITION_LABELS = {
  legacy_tax_brl: "Legados",
  cbs_highlighted_brl: "CBS",
  ibs_highlighted_brl: "IBS",
  is_highlighted_brl: "Seletivo",
} as const;
