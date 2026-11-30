import type { Preset, PresetRow, PresetsData, TransitionAnswer } from "@/lib/types";

/**
 * XLSX export of one preset's 2025–2033 comparison, with no dependency.
 *
 * The file is a stored (uncompressed) ZIP holding seven fixed SpreadsheetML
 * parts. There is no timestamp, no random id and no compression, so the same
 * input yields byte-identical output in every runtime.
 *
 * Amounts are numeric cells whose `<v>` is the engine's decimal string, copied
 * verbatim: nothing is parsed, rounded or recomputed here. A spreadsheet
 * application stores a numeric cell as a binary double once it opens the file;
 * the exact decimal strings remain in the CSV export and in presets.json.
 * Text is written as inline strings, which a spreadsheet never evaluates as a
 * formula, and this writer emits no formula, link or external reference.
 */

export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export type XlsxOptions = {
  /** Restrict the export to these years (the preset's row order is preserved). */
  years?: number[];
};

/** `amount`: two-decimal money. `integer`: plain number. `text`: inline string. */
export type XlsxCellKind = "text" | "amount" | "integer";
export type XlsxCell = { kind: XlsxCellKind; value: string; bold?: boolean };
export type XlsxSheet = {
  name: string;
  /** Column widths in character units, left to right. */
  widths?: ReadonlyArray<number>;
  /** Freeze the first row. */
  freezeHeader?: boolean;
  rows: ReadonlyArray<ReadonlyArray<XlsxCell>>;
};

/* ------------------------------------------------------------------ */
/* Cells                                                                */
/* ------------------------------------------------------------------ */

const PLAIN_DECIMAL_RE = /^-?\d+(?:\.\d+)?$/;
const PLAIN_INTEGER_RE = /^-?\d+$/;
/** Excel's hard limit for the text of one cell. */
const MAX_CELL_TEXT = 32767;
/** Sheet names: 1–31 characters, none of []:*?/\ and no apostrophe at either end. */
const SHEET_NAME_RE = /^[^\[\]:*?/\\]{1,31}$/;

function isValidSheetName(name: string): boolean {
  return SHEET_NAME_RE.test(name) && !name.startsWith("'") && !name.endsWith("'");
}

/**
 * True when a decimal string survives a spreadsheet's binary double exactly at
 * its own scale: at most 15 significant digits. Anything longer is written as
 * text rather than silently losing digits.
 */
export function isExactSpreadsheetNumber(value: string): boolean {
  if (!PLAIN_DECIMAL_RE.test(value)) return false;
  const digits = value.replace(/^-/, "").replace(".", "").replace(/^0+/, "");
  return digits.length <= 15;
}

/** Escape text for an XML 1.0 text node or attribute, as SpreadsheetML expects it. */
export function escapeXmlText(value: string): string {
  return (
    value
      .replace(/\r\n?/g, "\n")
      // Characters XML 1.0 forbids: C0 controls except tab/LF, U+FFFE/U+FFFF.
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
      // Lone surrogates; a well-formed pair is kept. (No lookbehind: older Safari cannot parse it.)
      .replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]/g, (match) => (match.length === 2 ? match : ""))
      // SpreadsheetML reads a literal "_x0041_" as an escape; escape its leading underscore.
      .replace(/_(?=x[0-9A-Fa-f]{4}_)/g, "_x005F_")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  );
}

/** 0 -> "A", 25 -> "Z", 26 -> "AA". */
export function columnLetters(index: number): string {
  let n = index;
  let out = "";
  do {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
}

// cellXfs indexes in styles.xml below.
const STYLE_AMOUNT = 1;
const STYLE_BOLD = 2;

function cellXml(cell: XlsxCell, ref: string): string {
  const { kind, value } = cell;
  if (value === "") return "";
  if (kind === "amount" && isExactSpreadsheetNumber(value)) {
    return `<c r="${ref}" s="${STYLE_AMOUNT}"><v>${value}</v></c>`;
  }
  if (kind === "integer" && PLAIN_INTEGER_RE.test(value) && isExactSpreadsheetNumber(value)) {
    return `<c r="${ref}"><v>${value}</v></c>`;
  }
  if (value.length > MAX_CELL_TEXT) {
    throw new Error(`xlsx: cell ${ref} has ${value.length} characters; the format allows ${MAX_CELL_TEXT}`);
  }
  const style = cell.bold ? ` s="${STYLE_BOLD}"` : "";
  return `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${escapeXmlText(value)}</t></is></c>`;
}

/* ------------------------------------------------------------------ */
/* Workbook parts                                                       */
/* ------------------------------------------------------------------ */

const XML_DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const NS_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const NS_PKG_REL = "http://schemas.openxmlformats.org/package/2006/relationships";
const CT = "application/vnd.openxmlformats-officedocument.spreadsheetml";

// Fonts: 0 regular, 1 bold. cellXfs: 0 general, 1 money (built-in format 4, "#,##0.00"), 2 bold text.
const STYLES_XML =
  `${XML_DECL}<styleSheet xmlns="${NS_MAIN}">` +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="3">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  "</cellXfs>" +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  "</styleSheet>";

function sheetXml(sheet: XlsxSheet): string {
  const columnCount = sheet.rows.reduce((max, row) => Math.max(max, row.length), 0);
  const lastRef = `${columnLetters(Math.max(columnCount, 1) - 1)}${Math.max(sheet.rows.length, 1)}`;
  const pane = sheet.freezeHeader
    ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>'
    : "";
  const cols = sheet.widths?.length
    ? `<cols>${sheet.widths
        .map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`)
        .join("")}</cols>`
    : "";
  const rows = sheet.rows
    .map((row, r) => {
      const cells = row.map((cell, c) => cellXml(cell, `${columnLetters(c)}${r + 1}`)).join("");
      return `<row r="${r + 1}">${cells}</row>`;
    })
    .join("");
  return (
    `${XML_DECL}<worksheet xmlns="${NS_MAIN}">` +
    `<dimension ref="A1:${lastRef}"/>` +
    `<sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews>` +
    '<sheetFormatPr defaultRowHeight="15"/>' +
    cols +
    `<sheetData>${rows}</sheetData>` +
    "</worksheet>"
  );
}

/** Serialize sheets to the bytes of an .xlsx file. Pure: same input, byte-identical output. */
export function buildXlsx(sheets: ReadonlyArray<XlsxSheet>): Uint8Array {
  if (sheets.length === 0) throw new Error("xlsx: a workbook needs at least one sheet");
  const seen = new Set<string>();
  for (const sheet of sheets) {
    if (!isValidSheetName(sheet.name)) throw new Error(`xlsx: invalid sheet name ${JSON.stringify(sheet.name)}`);
    const key = sheet.name.toLowerCase();
    if (seen.has(key)) throw new Error(`xlsx: duplicate sheet name ${JSON.stringify(sheet.name)}`);
    seen.add(key);
  }

  const contentTypes =
    `${XML_DECL}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    `<Override PartName="/xl/workbook.xml" ContentType="${CT}.sheet.main+xml"/>` +
    `<Override PartName="/xl/styles.xml" ContentType="${CT}.styles+xml"/>` +
    sheets
      .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${CT}.worksheet+xml"/>`)
      .join("") +
    "</Types>";

  const rootRels =
    `${XML_DECL}<Relationships xmlns="${NS_PKG_REL}">` +
    `<Relationship Id="rId1" Type="${NS_REL}/officeDocument" Target="xl/workbook.xml"/>` +
    "</Relationships>";

  const workbook =
    `${XML_DECL}<workbook xmlns="${NS_MAIN}" xmlns:r="${NS_REL}">` +
    "<bookViews><workbookView/></bookViews>" +
    `<sheets>${sheets
      .map((sheet, i) => `<sheet name="${escapeXmlText(sheet.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
      .join("")}</sheets>` +
    "</workbook>";

  const workbookRels =
    `${XML_DECL}<Relationships xmlns="${NS_PKG_REL}">` +
    sheets
      .map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS_REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
      .join("") +
    `<Relationship Id="rId${sheets.length + 1}" Type="${NS_REL}/styles" Target="styles.xml"/>` +
    "</Relationships>";

  return zipStore([
    ["[Content_Types].xml", contentTypes],
    ["_rels/.rels", rootRels],
    ["xl/workbook.xml", workbook],
    ["xl/_rels/workbook.xml.rels", workbookRels],
    ["xl/styles.xml", STYLES_XML],
    ...sheets.map((sheet, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(sheet)]),
  ]);
}

/* ------------------------------------------------------------------ */
/* ZIP container (method 0, stored)                                     */
/* ------------------------------------------------------------------ */

let crcTable: Uint32Array | undefined;

/** CRC-32 (IEEE 802.3, reflected, polynomial 0xEDB88320), as ZIP requires. */
export function crc32(bytes: Uint8Array): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

// Fixed DOS timestamp 1980-01-01 00:00:00, the earliest the format can express.
const DOS_TIME = 0;
const DOS_DATE = 0x0021;

/** Pack entries, in the given order, into an uncompressed ZIP. Entry names must be ASCII. */
function zipStore(entries: ReadonlyArray<[name: string, content: string]>): Uint8Array {
  const encoder = new TextEncoder();
  const files = entries.map(([name, content]) => {
    const data = encoder.encode(content);
    return { name: encoder.encode(name), data, crc: crc32(data) };
  });

  const localSize = files.reduce((sum, f) => sum + 30 + f.name.length + f.data.length, 0);
  const centralSize = files.reduce((sum, f) => sum + 46 + f.name.length, 0);
  const out = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(out.buffer);
  const offsets: number[] = [];
  let p = 0;

  for (const f of files) {
    offsets.push(p);
    view.setUint32(p, 0x04034b50, true); // local file header
    view.setUint16(p + 4, 20, true); // version needed: 2.0
    view.setUint16(p + 6, 0, true); // flags
    view.setUint16(p + 8, 0, true); // method: stored
    view.setUint16(p + 10, DOS_TIME, true);
    view.setUint16(p + 12, DOS_DATE, true);
    view.setUint32(p + 14, f.crc, true);
    view.setUint32(p + 18, f.data.length, true);
    view.setUint32(p + 22, f.data.length, true);
    view.setUint16(p + 26, f.name.length, true);
    view.setUint16(p + 28, 0, true); // extra length
    out.set(f.name, p + 30);
    out.set(f.data, p + 30 + f.name.length);
    p += 30 + f.name.length + f.data.length;
  }

  const centralStart = p;
  files.forEach((f, i) => {
    view.setUint32(p, 0x02014b50, true); // central directory header
    view.setUint16(p + 4, 20, true); // version made by: 2.0, MS-DOS attributes
    view.setUint16(p + 6, 20, true); // version needed
    view.setUint16(p + 8, 0, true);
    view.setUint16(p + 10, 0, true);
    view.setUint16(p + 12, DOS_TIME, true);
    view.setUint16(p + 14, DOS_DATE, true);
    view.setUint32(p + 16, f.crc, true);
    view.setUint32(p + 20, f.data.length, true);
    view.setUint32(p + 24, f.data.length, true);
    view.setUint16(p + 28, f.name.length, true);
    // extra, comment, disk number, internal and external attributes stay zero
    view.setUint32(p + 42, offsets[i], true);
    out.set(f.name, p + 46);
    p += 46 + f.name.length;
  });

  view.setUint32(p, 0x06054b50, true); // end of central directory
  view.setUint16(p + 8, files.length, true);
  view.setUint16(p + 10, files.length, true);
  view.setUint32(p + 12, centralSize, true);
  view.setUint32(p + 16, centralStart, true);
  return out;
}

/* ------------------------------------------------------------------ */
/* Time Machine export                                                  */
/* ------------------------------------------------------------------ */

type Column = {
  header: string;
  kind: XlsxCellKind;
  width: number;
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

// Same headers, order and values as the CSV export (./csv.ts); tests/unit/xlsx.test.ts fails if they drift.
const COLUMNS: ReadonlyArray<Column> = [
  { header: "preset_id", kind: "text", width: 22, value: (_row, preset) => preset.id },
  { header: "preset", kind: "text", width: 34, value: (_row, preset) => preset.label },
  { header: "operacao", kind: "text", width: 38, value: (_row, preset) => preset.operation },
  { header: "ano", kind: "integer", width: 8, value: (row) => String(row.year) },
  { header: "data_base", kind: "text", width: 12, value: (row) => row.as_of },
  { header: "era", kind: "text", width: 28, value: (row) => row.answer.regime_era },
  {
    header: "valor_liquido_brl",
    kind: "amount",
    width: 18,
    value: (_row, preset) => scalar(preset.facts.net_price_ex_tax_brl),
  },
  ...AMOUNT_FIELDS.map(
    ([header, field]): Column => ({ header, kind: "amount", width: 18, value: (row) => row.answer[field] }),
  ),
  {
    header: "regras_aplicadas",
    kind: "text",
    width: 48,
    value: (row) => row.proof_dag.map((step) => step.rule_id).join(" | "),
  },
  {
    header: "citacoes",
    kind: "text",
    width: 60,
    value: (row) => row.proof_dag.map((step) => step.citation).join(" | "),
  },
  { header: "cobertura_cbs_ibs_is", kind: "text", width: 30, value: (row) => row.coverage.cbs_ibs_is_arithmetic },
  { header: "cobertura_tributos_legados", kind: "text", width: 26, value: (row) => row.coverage.legacy_tax_arithmetic },
  { header: "aliquotas_de_referencia", kind: "text", width: 24, value: (row) => row.coverage.post_2026_reference_rates },
  {
    header: "cenario_de_aliquotas",
    kind: "text",
    width: 28,
    value: (_row, _preset, data) => scalar(data.rate_schedule.schedule_id),
  },
  { header: "motor", kind: "text", width: 70, value: (_row, _preset, data) => `${data.engine.repo}@${data.engine.commit}` },
];

export const XLSX_HEADERS: ReadonlyArray<string> = COLUMNS.map((column) => column.header);

const NUMBERS_NOTE =
  "As células de valor trazem os dígitos do motor, sem recálculo. Planilhas guardam números em ponto flutuante binário; a cadeia decimal exata do motor está no CSV e em presets.json.";

function selectedRows(preset: Preset, options: XlsxOptions): PresetRow[] {
  return options.years ? preset.rows.filter((row) => options.years?.includes(row.year)) : preset.rows;
}

function provenanceRows(preset: Preset, rows: ReadonlyArray<PresetRow>, data: PresetsData): XlsxCell[][] {
  const scopeNotes = [...new Set(rows.map((row) => row.coverage.scope_note))];
  const pairs: Array<[string, string]> = [
    ["preset_id", preset.id],
    ["preset", preset.label],
    ["operacao", preset.operation],
    ["motor", `${data.engine.repo}@${data.engine.commit}`],
    ["fonte_do_motor", data.engine.source_path],
    ["gerado_por", data.generated_by],
    ["versao_do_esquema", data.schema_version],
    ["cenario_de_aliquotas", scalar(data.rate_schedule.schedule_id)],
    ["rotulo_do_cenario", scalar(data.rate_schedule.label)],
    ...scopeNotes.map((note): [string, string] => ["nota_de_escopo", note]),
    ["valores_numericos", NUMBERS_NOTE],
  ];
  return [
    [
      { kind: "text", value: "campo", bold: true },
      { kind: "text", value: "valor", bold: true },
    ],
    ...pairs.map(([key, value]): XlsxCell[] => [
      { kind: "text", value: key },
      { kind: "text", value },
    ]),
  ];
}

/** Build the .xlsx bytes for one preset. Pure: same input, byte-identical output. */
export function buildPresetXlsx(preset: Preset, data: PresetsData, options: XlsxOptions = {}): Uint8Array {
  const rows = selectedRows(preset, options);
  const comparison: XlsxCell[][] = [
    COLUMNS.map((column): XlsxCell => ({ kind: "text", value: column.header, bold: true })),
    ...rows.map((row) =>
      COLUMNS.map((column): XlsxCell => ({ kind: column.kind, value: column.value(row, preset, data) ?? "" })),
    ),
  ];
  return buildXlsx([
    { name: "Comparação", widths: COLUMNS.map((column) => column.width), freezeHeader: true, rows: comparison },
    { name: "Proveniência", widths: [24, 120], freezeHeader: true, rows: provenanceRows(preset, rows, data) },
  ]);
}

/** "somi-fiscal_industria-moveis_2025-2033.xlsx" */
export function xlsxFilename(preset: Preset, options: XlsxOptions = {}): string {
  const years = selectedRows(preset, options).map((row) => row.year);
  const slug = preset.id.replace(/[^a-z0-9-]+/gi, "-").replace(/^-+|-+$/g, "") || "preset";
  const span = years.length ? `_${Math.min(...years)}-${Math.max(...years)}` : "";
  return `somi-fiscal_${slug}${span}.xlsx`;
}

/** Trigger a browser download. Returns false outside the browser or when the download could not start. */
export function downloadXlsx(filename: string, bytes: Uint8Array): boolean {
  if (typeof document === "undefined" || typeof URL === "undefined" || typeof Blob === "undefined") return false;
  try {
    // Copy into a fresh ArrayBuffer so the Blob never aliases a larger or shared buffer.
    const buffer = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buffer).set(bytes);
    const url = URL.createObjectURL(new Blob([buffer], { type: XLSX_MIME }));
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
