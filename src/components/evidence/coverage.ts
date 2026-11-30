import type { Coverage } from "@/lib/types";

/**
 * Coverage tones. A label is only ever promoted to a "strong" tone when it
 * matches a known engine-exported label exactly (accent/case-insensitive).
 * Anything else falls back to "unknown" — we never upgrade an unrecognised
 * label to "verified".
 */
export type CoverageTone = "rfb_checked" | "statutory" | "estimated" | "own_model" | "unknown";

export type CoverageDimension = keyof Omit<Coverage, "scope_note">;

export const COVERAGE_DIMENSIONS: readonly CoverageDimension[] = [
  "cbs_ibs_is_arithmetic",
  "legacy_tax_arithmetic",
  "post_2026_reference_rates",
] as const;

export const COVERAGE_DIMENSION_LABEL: Record<CoverageDimension, string> = {
  cbs_ibs_is_arithmetic: "Aritmética CBS/IBS/IS",
  legacy_tax_arithmetic: "Tributos legados",
  post_2026_reference_rates: "Alíquotas de referência",
};

export function normalizeLabel(label: string): string {
  return label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/** Labels emitted by scripts/export_static_data.py (lines 61-66). */
const TONE_BY_LABEL: Record<string, CoverageTone> = {
  "metodo comparado com receita": "rfb_checked",
  "fora da conferencia rfb": "own_model",
  "aliquota estatutaria": "statutory",
  "aliquota estimada": "estimated",
  "modelo proprio": "own_model",
};

export function coverageTone(label: string | null | undefined): CoverageTone {
  if (!label) return "unknown";
  return TONE_BY_LABEL[normalizeLabel(label)] ?? "unknown";
}

export const TONE_GLYPH: Record<CoverageTone, string> = {
  rfb_checked: "✓",
  statutory: "§",
  estimated: "≈",
  own_model: "◇",
  unknown: "?",
};

/** Plain-language meaning of each tone. Deliberately scoped; no certification claims. */
export const TONE_EXPLANATION: Record<CoverageTone, string> = {
  rfb_checked:
    "A aritmética do motor foi comparada por fuzzing diferencial com a calculadora open-source da Receita Federal (regime regular). Vale apenas para os campos e o escopo do recibo; a linha individual não foi enviada e isto não é certificação da Receita.",
  statutory: "Alíquota fixada em lei para este ano.",
  estimated:
    "Alíquota de referência estimada, passada como parâmetro versionado. Não é lei definitiva e pode mudar.",
  own_model:
    "Calculado pelo modelo próprio do contabench. Fora do escopo da conferência com a calculadora da Receita.",
  unknown: "Rótulo de cobertura não reconhecido; trate como não verificado.",
};

export type CoverageEntry = {
  dimension: CoverageDimension;
  dimensionLabel: string;
  label: string;
  tone: CoverageTone;
};

export function coverageEntries(coverage: Coverage): CoverageEntry[] {
  return COVERAGE_DIMENSIONS.map((dimension) => {
    const label = coverage[dimension];
    return {
      dimension,
      dimensionLabel: COVERAGE_DIMENSION_LABEL[dimension],
      label,
      tone: coverageTone(label),
    };
  });
}
