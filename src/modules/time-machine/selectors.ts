import type { Preset, PresetRow, PresetsData, TransitionAnswer } from "@/lib/types";
import { toCentavos } from "./money";

/** Money fields of an engine answer, in the order the comparison table shows them. */
export type AmountField = Exclude<keyof TransitionAnswer, "regime_era">;

export type AmountColumn = {
  field: AmountField;
  /** Column header. */
  label: string;
  /** One-line explanation for tooltips. */
  hint: string;
  /** Hide the column when every row of the preset is zero for this field. */
  hideWhenZero?: boolean;
};

/** Every money field of an engine answer, in table order. */
export const AMOUNT_COLUMNS: ReadonlyArray<AmountColumn> = [
  {
    field: "legacy_tax_brl",
    label: "Legados",
    hint: "ICMS ou ISS, PIS/COFINS e IPI somados",
  },
  { field: "cbs_highlighted_brl", label: "CBS", hint: "CBS destacada na nota" },
  { field: "ibs_highlighted_brl", label: "IBS", hint: "IBS destacado na nota" },
  {
    field: "is_highlighted_brl",
    label: "Seletivo",
    hint: "Imposto Seletivo destacado na nota",
    hideWhenZero: true,
  },
  {
    field: "highlighted_tax_brl",
    label: "Total destacado",
    hint: "Soma dos tributos destacados na nota",
  },
  {
    field: "net_cash_payable_brl",
    label: "Débito bruto (sem créditos)",
    hint: "Valor devido antes de créditos recuperáveis; créditos são zero em todas as linhas destes presets",
  },
  {
    field: "recoverable_credit_brl",
    label: "Crédito recuperável",
    hint: "Crédito de CBS/IBS que o motor considera recuperável",
    hideWhenZero: true,
  },
  {
    field: "pis_cofins_compensation_2026_brl",
    label: "Compensação 2026",
    hint: "CBS/IBS de 2026 compensados com PIS/COFINS",
    hideWhenZero: true,
  },
  { field: "total_invoice_brl", label: "Total da nota", hint: "Valor total do documento fiscal" },
];

/** The four components whose sum is the highlighted tax, used by the composition bar. */
export const COMPOSITION_FIELDS = [
  "legacy_tax_brl",
  "cbs_highlighted_brl",
  "ibs_highlighted_brl",
  "is_highlighted_brl",
] as const satisfies ReadonlyArray<AmountField>;

export type CompositionField = (typeof COMPOSITION_FIELDS)[number];

export function findPreset(data: PresetsData, presetId: string | null | undefined): Preset | undefined {
  return data.presets.find((preset) => preset.id === presetId) ?? data.presets[0];
}

export function findRow(preset: Preset | undefined, year: number | null | undefined): PresetRow | undefined {
  return preset?.rows.find((row) => row.year === year);
}

/** Years available for a preset, ascending. Falls back to the file-level list when a preset has no rows. */
export function yearsOf(data: PresetsData, preset: Preset | undefined): number[] {
  const years = preset?.rows.length ? preset.rows.map((row) => row.year) : data.years;
  return [...years].sort((a, b) => a - b);
}

/** Closest available year to the requested one, so a stale selection never renders an empty panel. */
export function clampYear(years: number[], requested: number | null | undefined): number | undefined {
  if (years.length === 0) return undefined;
  if (requested === null || requested === undefined) return years[0];
  if (years.includes(requested)) return requested;
  return years.reduce((best, year) => (Math.abs(year - requested) < Math.abs(best - requested) ? year : best));
}

export type AmountDelta = {
  field: AmountField;
  cents: number;
  baselineCents: number;
  deltaCents: number;
};

/** Difference between a row and the baseline row for one field; null if either value is malformed. */
export function amountDelta(row: PresetRow, baseline: PresetRow, field: AmountField): AmountDelta | null {
  const cents = toCentavos(row.answer[field]);
  const baselineCents = toCentavos(baseline.answer[field]);
  if (cents === null || baselineCents === null) return null;
  return { field, cents, baselineCents, deltaCents: cents - baselineCents };
}

export type CompositionSlice = {
  field: CompositionField;
  cents: number;
  /** Share of the four components' sum, 0–1. */
  share: number;
};

/** Split of the highlighted tax between legacy taxes, CBS, IBS and IS. Empty when everything is zero. */
export function composition(row: PresetRow): CompositionSlice[] {
  const parts = COMPOSITION_FIELDS.map((field) => ({
    field,
    cents: Math.max(0, toCentavos(row.answer[field]) ?? 0),
  }));
  const total = parts.reduce((sum, part) => sum + part.cents, 0);
  if (total === 0) return [];
  return parts.map((part) => ({ ...part, share: part.cents / total }));
}

/** Largest highlighted-tax total across a preset's rows, for scaling per-row bars against each other. */
export function maxHighlightedCents(preset: Preset): number {
  return preset.rows.reduce((max, row) => {
    const parts = COMPOSITION_FIELDS.reduce((sum, field) => sum + Math.max(0, toCentavos(row.answer[field]) ?? 0), 0);
    return Math.max(max, parts);
  }, 0);
}

/** Columns to show for a preset: all of them, minus the optional ones that are zero in every row. */
export function visibleColumns(preset: Preset): AmountColumn[] {
  return AMOUNT_COLUMNS.filter(
    (column) =>
      !column.hideWhenZero || preset.rows.some((row) => (toCentavos(row.answer[column.field]) ?? 0) !== 0),
  );
}

/** True when the engine reports a cash amount different from what the invoice highlights. */
export function cashDiffersFromHighlighted(row: PresetRow): boolean {
  const cash = toCentavos(row.answer.net_cash_payable_brl);
  const highlighted = toCentavos(row.answer.highlighted_tax_brl);
  return cash !== null && highlighted !== null && cash !== highlighted;
}

/** True when the row depends on reference rates that the engine labels as estimates rather than enacted rates. */
export function usesEstimatedRates(row: PresetRow): boolean {
  return /estimad/i.test(row.coverage?.post_2026_reference_rates ?? "");
}

export type TimeMachineSelection = {
  presetId: string;
  year: number;
  baselineYear: number;
};
