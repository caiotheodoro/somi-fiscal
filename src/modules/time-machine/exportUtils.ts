/**
 * CSV export + browser download utilities for the Time Machine.
 *
 * Zero dependencies. This file does NO tax arithmetic: it only serializes rows
 * that contabench already produced (public/data/presets.json). Decimal strings
 * from the engine are re-punctuated by string manipulation only and are never
 * routed through a binary float.
 *
 * Defaults target Excel pt-BR: UTF-8 BOM, ";" delimiter, "," decimal mark,
 * CRLF line endings. Output is deterministic: same input -> same bytes
 * (no timestamps, no locale lookups, object keys sorted when embedded as JSON).
 */
import type { Preset, PresetRow, PresetsData, TransitionAnswer } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Generic CSV layer                                                    */
/* ------------------------------------------------------------------ */

export const UTF8_BOM = "\uFEFF";
export const CSV_MIME = "text/csv;charset=utf-8";

export type CsvDialect = {
  /** Field delimiter. Excel pt-BR expects ";" because "," is the decimal mark. */
  delimiter: string;
  /** Decimal mark written for `decimal` columns. */
  decimalMark: "," | ".";
  /** Record terminator. RFC 4180 and Excel use CRLF. */
  eol: "\r\n" | "\n";
  /** Prepend a UTF-8 BOM so Excel does not decode accents as Windows-1252. */
  bom: boolean;
  /** Prefix text cells starting with = + - @ TAB CR with "'" (CSV/formula injection). */
  neutralizeFormulas: boolean;
};

/** Excel pt-BR (default). */
export const EXCEL_PT_BR: Readonly<CsvDialect> = Object.freeze({
  delimiter: ";",
  decimalMark: ",",
  eol: "\r\n",
  bom: true,
  neutralizeFormulas: true,
});

/** RFC 4180-style, machine-readable: "," delimiter, "." decimals, no BOM. */
export const RFC4180: Readonly<CsvDialect> = Object.freeze({
  delimiter: ",",
  decimalMark: ".",
  eol: "\r\n",
  bom: false,
  neutralizeFormulas: true,
});

export type CsvCell = string | number | boolean | null | undefined;

export type CsvColumn<Row> = {
  header: string;
  /**
   * `decimal`: value is a plain decimal (engine string like "47483.71", or a
   * finite number); only the decimal mark is localized. Anything that is not a
   * plain decimal falls back to text handling.
   * `text` (default): written verbatim, escaped, formula-neutralized.
   */
  kind?: "text" | "decimal";
  value: (row: Row, index: number) => CsvCell;
};

const PLAIN_DECIMAL = /^-?\d+(?:\.\d+)?$/;
const FORMULA_LEAD = /^[=+\-@\t\r]/;

/** True for strings like "0", "-12.50", "100000.00" (no exponent, no grouping). */
export function isPlainDecimal(value: string): boolean {
  return PLAIN_DECIMAL.test(value);
}

/**
 * Re-punctuate a plain decimal string for the target decimal mark.
 * Pure string operation: digits are never parsed, rounded or re-scaled.
 * Returns the input unchanged if it is not a plain decimal.
 */
export function localizeDecimal(value: string, decimalMark: "," | "." = ","): string {
  if (!PLAIN_DECIMAL.test(value)) return value;
  return decimalMark === "." ? value : value.replace(".", decimalMark);
}

/** Prefix cells a spreadsheet would evaluate as a formula. */
export function neutralizeFormula(value: string): string {
  return FORMULA_LEAD.test(value) ? `'${value}` : value;
}

/** Quote a field when it contains the delimiter, a quote, CR/LF, or edge whitespace. */
export function escapeCsvField(value: string, delimiter: string = EXCEL_PT_BR.delimiter): string {
  const needsQuotes =
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes("\n") ||
    value.includes("\r") ||
    (value.length > 0 && (value[0] === " " || value[value.length - 1] === " "));
  return needsQuotes ? `"${value.replace(/"/g, '""')}"` : value;
}

function resolveDialect(dialect?: Partial<CsvDialect>): CsvDialect {
  const d = { ...EXCEL_PT_BR, ...dialect };
  if (d.delimiter.length !== 1 || d.delimiter === '"' || d.delimiter === "\r" || d.delimiter === "\n") {
    throw new Error(`exportUtils: invalid CSV delimiter ${JSON.stringify(d.delimiter)}`);
  }
  if (d.delimiter === d.decimalMark) {
    // Legal (fields get quoted) but Excel would not read the numbers back as numbers.
    throw new Error("exportUtils: delimiter and decimalMark must differ");
  }
  return d;
}

function renderCell(cell: CsvCell, kind: "text" | "decimal", d: CsvDialect): string {
  if (cell === null || cell === undefined) return "";
  if (typeof cell === "boolean") return cell ? "true" : "false";
  let raw: string;
  if (typeof cell === "number") {
    if (!Number.isFinite(cell)) return "";
    raw = String(cell);
  } else {
    raw = cell;
  }
  if (kind === "decimal" && PLAIN_DECIMAL.test(raw)) {
    return escapeCsvField(localizeDecimal(raw, d.decimalMark), d.delimiter);
  }
  // Numbers in text columns (year, step index) are data, not formulas, but a
  // negative number string in a text column is still neutralized on purpose:
  // declare the column `decimal` if it is numeric.
  const safe = d.neutralizeFormulas && typeof cell !== "number" ? neutralizeFormula(raw) : raw;
  return escapeCsvField(safe, d.delimiter);
}

/**
 * Serialize rows to CSV. Column order is the order of `columns`; row order is
 * the order of `rows`. Every record, including the last, ends with `eol`.
 */
export function serializeCsv<Row>(
  columns: ReadonlyArray<CsvColumn<Row>>,
  rows: ReadonlyArray<Row>,
  dialect?: Partial<CsvDialect>,
): string {
  const d = resolveDialect(dialect);
  const lines: string[] = [];
  lines.push(
    columns
      .map((c) => escapeCsvField(d.neutralizeFormulas ? neutralizeFormula(c.header) : c.header, d.delimiter))
      .join(d.delimiter),
  );
  rows.forEach((row, i) => {
    lines.push(columns.map((c) => renderCell(c.value(row, i), c.kind ?? "text", d)).join(d.delimiter));
  });
  return (d.bom ? UTF8_BOM : "") + lines.join(d.eol) + d.eol;
}

/** JSON with recursively sorted object keys, so embedded objects serialize identically everywhere. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === "object") {
    const src = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(src).sort()) out[key] = sortKeys(src[key]);
    return out;
  }
  return value;
}

/** Scalar -> string as-is; object/array -> canonical JSON; null/undefined -> "". */
export function scalarOrJson(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return canonicalJson(value);
}

function isStructured(value: unknown): boolean {
  return value !== null && typeof value === "object";
}

/** ASCII, lowercase, dash-separated file stem (accents folded, no path separators). */
export function safeFileStem(input: string, fallback = "export"): string {
  const stem = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return stem || fallback;
}

/* ------------------------------------------------------------------ */
/* Browser download                                                     */
/* ------------------------------------------------------------------ */

/** UTF-8 bytes of a CSV string (a leading U+FEFF becomes EF BB BF). */
export function csvBytes(csv: string): Uint8Array {
  return new TextEncoder().encode(csv);
}

/**
 * Trigger a client-side download. Returns false (and does nothing) outside a
 * browser, so it is safe to import from server components / SSR.
 * Call from a user gesture (click handler).
 */
export function downloadTextFile(filename: string, content: string, mime: string = CSV_MIME): boolean {
  if (typeof document === "undefined" || typeof URL === "undefined" || typeof Blob === "undefined") return false;
  if (typeof URL.createObjectURL !== "function") return false;
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Revoke after the click has been dispatched; revoking synchronously cancels the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 0);
  return true;
}

export function downloadCsv(filename: string, csv: string): boolean {
  return downloadTextFile(filename.toLowerCase().endsWith(".csv") ? filename : `${filename}.csv`, csv, CSV_MIME);
}

/* ------------------------------------------------------------------ */
/* Time Machine exports (shape: src/lib/types.ts, public/data/presets.json) */
/* ------------------------------------------------------------------ */

/** Provenance stamped on every row so a detached CSV still says where its numbers came from. */
export type ExportProvenance = {
  engine_repo: string;
  engine_commit: string;
  rate_schedule_id: string;
  rate_schedule_label: string;
};

export function provenanceOf(data: Pick<PresetsData, "engine" | "rate_schedule">): ExportProvenance {
  return {
    engine_repo: data.engine.repo,
    engine_commit: data.engine.commit,
    rate_schedule_id: scalarOrJson(data.rate_schedule["schedule_id"]),
    rate_schedule_label: scalarOrJson(data.rate_schedule["label"]),
  };
}

/** Fixed column order for the engine answer; mirrors `TransitionAnswer`. */
export const ANSWER_MONEY_FIELDS: ReadonlyArray<Exclude<keyof TransitionAnswer, "regime_era">> = [
  "legacy_tax_brl",
  "cbs_highlighted_brl",
  "ibs_highlighted_brl",
  "is_highlighted_brl",
  "highlighted_tax_brl",
  "net_cash_payable_brl",
  "recoverable_credit_brl",
  "pis_cofins_compensation_2026_brl",
  "total_invoice_brl",
];

type TimelineRow = { preset: Preset; row: PresetRow };

function provenanceColumns<R>(p: ExportProvenance | undefined): CsvColumn<R>[] {
  if (!p) return [];
  return [
    { header: "engine_repo", value: () => p.engine_repo },
    { header: "engine_commit", value: () => p.engine_commit },
    { header: "rate_schedule_id", value: () => p.rate_schedule_id },
    { header: "rate_schedule_label", value: () => p.rate_schedule_label },
  ];
}

/**
 * One row per (preset, year): the engine's answer plus its coverage labels.
 * The coverage and rate-schedule columns travel with the numbers so post-2026
 * rows are not read as settled law once the file leaves the app.
 */
export function timelineCsv(
  presets: ReadonlyArray<Preset>,
  provenance?: ExportProvenance,
  dialect?: Partial<CsvDialect>,
): string {
  const rows: TimelineRow[] = [];
  for (const preset of presets) for (const row of preset.rows) rows.push({ preset, row });
  const columns: CsvColumn<TimelineRow>[] = [
    { header: "preset_id", value: (r) => r.preset.id },
    { header: "preset_label", value: (r) => r.preset.label },
    { header: "operation", value: (r) => r.preset.operation },
    { header: "year", value: (r) => r.row.year },
    { header: "as_of", value: (r) => r.row.as_of },
    { header: "regime_era", value: (r) => r.row.answer.regime_era },
    ...ANSWER_MONEY_FIELDS.map(
      (field): CsvColumn<TimelineRow> => ({ header: field, kind: "decimal", value: (r) => r.row.answer[field] }),
    ),
    { header: "coverage_cbs_ibs_is_arithmetic", value: (r) => r.row.coverage.cbs_ibs_is_arithmetic },
    { header: "coverage_legacy_tax_arithmetic", value: (r) => r.row.coverage.legacy_tax_arithmetic },
    { header: "coverage_post_2026_reference_rates", value: (r) => r.row.coverage.post_2026_reference_rates },
    { header: "coverage_scope_note", value: (r) => r.row.coverage.scope_note },
    ...provenanceColumns<TimelineRow>(provenance),
  ];
  return serializeCsv(columns, rows, dialect);
}

type ProofRow = { preset: Preset; row: PresetRow; stepIndex: number };

/** One row per Proof-DAG step, in engine order. `inputs_json` / `output_json` are canonical JSON (engine "." decimals kept). */
export function proofDagCsv(
  presets: ReadonlyArray<Preset>,
  provenance?: ExportProvenance,
  dialect?: Partial<CsvDialect>,
): string {
  const rows: ProofRow[] = [];
  for (const preset of presets)
    for (const row of preset.rows) row.proof_dag.forEach((_, stepIndex) => rows.push({ preset, row, stepIndex }));
  const step = (r: ProofRow) => r.row.proof_dag[r.stepIndex];
  const columns: CsvColumn<ProofRow>[] = [
    { header: "preset_id", value: (r) => r.preset.id },
    { header: "year", value: (r) => r.row.year },
    { header: "as_of", value: (r) => r.row.as_of },
    { header: "step", value: (r) => r.stepIndex + 1 },
    { header: "rule_id", value: (r) => step(r).rule_id },
    { header: "citation", value: (r) => step(r).citation },
    { header: "formula", value: (r) => step(r).formula },
    { header: "inputs_json", value: (r) => canonicalJson(step(r).inputs) },
    // Scalar outputs are localized decimals; structured outputs go to their own
    // column so one column never mixes "0,25" with JSON that carries "." decimals.
    { header: "output", kind: "decimal", value: (r) => (isStructured(step(r).output) ? "" : scalarOrJson(step(r).output)) },
    { header: "output_json", value: (r) => (isStructured(step(r).output) ? canonicalJson(step(r).output) : "") },
    ...provenanceColumns<ProofRow>(provenance),
  ];
  return serializeCsv(columns, rows, dialect);
}

type FactRow = { preset: Preset; key: string };

/** Long-format scenario facts: one row per (preset, fact key), keys sorted. */
export function factsCsv(presets: ReadonlyArray<Preset>, dialect?: Partial<CsvDialect>): string {
  const rows: FactRow[] = [];
  for (const preset of presets) for (const key of Object.keys(preset.facts).sort()) rows.push({ preset, key });
  const columns: CsvColumn<FactRow>[] = [
    { header: "preset_id", value: (r) => r.preset.id },
    { header: "fact", value: (r) => r.key },
    { header: "value", kind: "decimal", value: (r) => scalarOrJson(r.preset.facts[r.key]) },
  ];
  return serializeCsv(columns, rows, dialect);
}

/** Deterministic filename, e.g. `somi-fiscal-timeline-industria-moveis-9a708df7.csv`. */
export function exportFilename(kind: "timeline" | "proof-dag" | "facts", scope: string, engineCommit?: string): string {
  const parts = ["somi-fiscal", kind, safeFileStem(scope, "all")];
  const short = engineCommit ? safeFileStem(engineCommit.slice(0, 8), "") : "";
  if (short) parts.push(short);
  return `${parts.join("-")}.csv`;
}
