import type { Preset, PresetRow, PresetsData, TransitionAnswer } from "@/lib/types";

/**
 * CSV export of one preset's 2025–2033 comparison.
 *
 * Every amount is the engine's own decimal string; nothing is recomputed here.
 * The default dialect (semicolon, decimal comma, CRLF, UTF-8 BOM) opens
 * correctly in pt-BR Excel and LibreOffice. Use `dialect: "machine"` for a
 * comma-separated, dot-decimal file aimed at scripts.
 */

export type CsvDialect = "excel-pt-br" | "machine";

export type CsvOptions = {
  dialect?: CsvDialect;
  /** Restrict the export to these years (ascending order is preserved from the preset). */
  years?: number[];
};

type Column = {
  header: string;
  kind: "text" | "amount";
  value: (row: PresetRow, preset: Preset, data: PresetsData) => string;
};

const AMOUNT_FIELDS: ReadonlyArray<[header: string, field: Exclude<keyof TransitionAnswer, "regime_era">]> = [
  ["tributos_legados_brl", "legacy_tax_brl"],
  ["cbs_destacada_brl", "cbs_highlighted_brl"],
  ["ibs_destacado_brl", "ibs_highlighted_brl"],
  ["imposto_seletivo_destacado_brl", "is_highlighted_brl"],
  ["total_destacado_brl", "highlighted_tax_brl"],
  ["debito_bruto_sem_creditos_brl", "net_cash_payable_brl"],
  ["credito_recuperavel_brl", "recoverable_credit_brl"],
  ["compensacao_pis_cofins_2026_brl", "pis_cofins_compensation_2026_brl"],
  ["total_da_nota_brl", "total_invoice_brl"],
];

function scalar(value: unknown): string {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : "";
}

const COLUMNS: ReadonlyArray<Column> = [
  { header: "preset_id", kind: "text", value: (_row, preset) => preset.id },
  { header: "preset", kind: "text", value: (_row, preset) => preset.label },
  { header: "operacao", kind: "text", value: (_row, preset) => preset.operation },
  { header: "ano", kind: "text", value: (row) => String(row.year) },
  { header: "data_base", kind: "text", value: (row) => row.as_of },
  { header: "era", kind: "text", value: (row) => row.answer.regime_era },
  {
    header: "valor_liquido_brl",
    kind: "amount",
    value: (_row, preset) => scalar(preset.facts.net_price_ex_tax_brl),
  },
  ...AMOUNT_FIELDS.map(
    ([header, field]): Column => ({ header, kind: "amount", value: (row) => row.answer[field] }),
  ),
  {
    header: "regras_aplicadas",
    kind: "text",
    value: (row) => row.proof_dag.map((step) => step.rule_id).join(" | "),
  },
  {
    header: "citacoes",
    kind: "text",
    value: (row) => row.proof_dag.map((step) => step.citation).join(" | "),
  },
  { header: "cobertura_cbs_ibs_is", kind: "text", value: (row) => row.coverage.cbs_ibs_is_arithmetic },
  { header: "cobertura_tributos_legados", kind: "text", value: (row) => row.coverage.legacy_tax_arithmetic },
  { header: "aliquotas_de_referencia", kind: "text", value: (row) => row.coverage.post_2026_reference_rates },
  { header: "cenario_de_aliquotas", kind: "text", value: (_row, _preset, data) => scalar(data.rate_schedule.schedule_id) },
  { header: "motor", kind: "text", value: (_row, _preset, data) => `${data.engine.repo}@${data.engine.commit}` },
];

export const CSV_HEADERS: ReadonlyArray<string> = COLUMNS.map((column) => column.header);

const NUMERIC_RE = /^-?\d+(?:\.\d+)?$/;
/** A plain number in either dialect; a leading minus on these is a sign, not a formula. */
const NUMERIC_CELL_RE = /^-?\d+(?:[.,]\d+)?$/;

/** Quote a cell when needed and defuse spreadsheet formula injection in text cells. */
export function escapeCsvCell(value: string, delimiter: string): string {
  let cell = value;
  // A leading =, +, -, @, tab or CR makes Excel/Sheets evaluate the cell as a formula.
  if (/^[=+\-@\t\r]/.test(cell) && !NUMERIC_CELL_RE.test(cell)) cell = `'${cell}`;
  if (cell.includes('"') || cell.includes(delimiter) || /[\r\n]/.test(cell)) {
    cell = `"${cell.replace(/"/g, '""')}"`;
  }
  return cell;
}

/** Build the CSV text for one preset. Pure: same input, byte-identical output. */
export function buildPresetCsv(preset: Preset, data: PresetsData, options: CsvOptions = {}): string {
  const dialect = options.dialect ?? "excel-pt-br";
  const delimiter = dialect === "excel-pt-br" ? ";" : ",";
  const rows = options.years ? preset.rows.filter((row) => options.years?.includes(row.year)) : preset.rows;

  const formatAmount = (value: string): string =>
    // String substitution only: the engine's digits are never passed through a float.
    dialect === "excel-pt-br" && NUMERIC_RE.test(value) ? value.replace(".", ",") : value;

  const lines = [
    CSV_HEADERS.map((header) => escapeCsvCell(header, delimiter)).join(delimiter),
    ...rows.map((row) =>
      COLUMNS.map((column) => {
        const raw = column.value(row, preset, data) ?? "";
        return escapeCsvCell(column.kind === "amount" ? formatAmount(raw) : raw, delimiter);
      }).join(delimiter),
    ),
  ];

  const body = `${lines.join("\r\n")}\r\n`;
  return dialect === "excel-pt-br" ? `\ufeff${body}` : body;
}

/** "somi-fiscal_industria-moveis_2025-2033.csv" */
export function csvFilename(preset: Preset, options: CsvOptions = {}): string {
  const years = (options.years ? preset.rows.filter((row) => options.years?.includes(row.year)) : preset.rows).map(
    (row) => row.year,
  );
  const slug = preset.id.replace(/[^a-z0-9-]+/gi, "-").replace(/^-+|-+$/g, "") || "preset";
  const span = years.length ? `_${Math.min(...years)}-${Math.max(...years)}` : "";
  return `somi-fiscal_${slug}${span}.csv`;
}

/** Trigger a browser download. Returns false outside the browser or when the download could not start. */
export function downloadCsv(filename: string, csv: string): boolean {
  if (typeof document === "undefined" || typeof URL === "undefined" || typeof Blob === "undefined") return false;
  try {
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.rel = "noopener";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revoke on a later tick; Safari cancels the download if the URL is revoked synchronously.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}
