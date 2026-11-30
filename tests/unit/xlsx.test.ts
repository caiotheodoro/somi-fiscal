/**
 * XLSX export: container integrity, determinism, CSV parity and injection safety.
 *
 * The ZIP reader and the CRC check below share no code with the writer
 * (node:zlib's crc32), so a container bug cannot hide behind its own mirror.
 * Whether Excel or LibreOffice opens the file is not tested here; see
 * validation/xlsx-decision.md for what was and was not verified.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { crc32 as zlibCrc32 } from "node:zlib";
import { describe, expect, it } from "vitest";

import type { Preset, PresetsData } from "../../src/lib/types";
import { buildPresetCsv, CSV_HEADERS } from "../../src/modules/time-machine/csv";
import {
  buildPresetXlsx,
  buildXlsx,
  columnLetters,
  crc32,
  downloadXlsx,
  escapeXmlText,
  isExactSpreadsheetNumber,
  XLSX_HEADERS,
  xlsxFilename,
} from "../../src/modules/time-machine/xlsx";

const data = JSON.parse(
  readFileSync(fileURLToPath(new URL("../../public/data/presets.json", import.meta.url)), "utf8"),
) as PresetsData;

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

/** Independent reader for stored ZIPs: walks the central directory and checks every CRC. */
function unzipStored(bytes: Uint8Array): Map<string, string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = bytes.length - 22;
  expect(view.getUint32(eocd, true)).toBe(0x06054b50);
  const count = view.getUint16(eocd + 10, true);
  const centralSize = view.getUint32(eocd + 12, true);
  let p = view.getUint32(eocd + 16, true);
  expect(p + centralSize).toBe(eocd);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const out = new Map<string, string>();
  for (let i = 0; i < count; i += 1) {
    expect(view.getUint32(p, true)).toBe(0x02014b50);
    expect(view.getUint16(p + 10, true)).toBe(0); // stored
    expect(view.getUint16(p + 12, true)).toBe(0); // fixed time
    expect(view.getUint16(p + 14, true)).toBe(0x0021); // fixed date 1980-01-01
    const crc = view.getUint32(p + 16, true);
    const size = view.getUint32(p + 20, true);
    expect(view.getUint32(p + 24, true)).toBe(size);
    const nameLength = view.getUint16(p + 28, true);
    const local = view.getUint32(p + 42, true);
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLength));
    expect(view.getUint32(local, true)).toBe(0x04034b50);
    expect(view.getUint32(local + 14, true)).toBe(crc);
    expect(view.getUint32(local + 18, true)).toBe(size);
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const content = bytes.subarray(start, start + size);
    expect(zlibCrc32(content)).toBe(crc);
    out.set(name, decoder.decode(content));
    p += 46 + nameLength;
  }
  expect(p).toBe(eocd);
  return out;
}

const unescapeXml = (text: string) =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/_x005F_/g, "_");

type ParsedCell = { type: "n" | "s"; style: string | undefined; value: string };

/** Sheet XML -> rows of cells keyed by column letters. Understands only what the writer emits. */
function parseSheet(xml: string): Array<Map<string, ParsedCell>> {
  const rows: Array<Map<string, ParsedCell>> = [];
  for (const rowMatch of xml.matchAll(/<row r="(\d+)">([\s\S]*?)<\/row>/g)) {
    const cells = new Map<string, ParsedCell>();
    for (const c of rowMatch[2].matchAll(/<c r="([A-Z]+)(\d+)"((?: [a-z]+="[^"]*")*)>([\s\S]*?)<\/c>/g)) {
      expect(c[2]).toBe(rowMatch[1]);
      const style = / s="(\d+)"/.exec(c[3])?.[1];
      const inline = /^<is><t xml:space="preserve">([\s\S]*)<\/t><\/is>$/.exec(c[4]);
      const numeric = /^<v>([\s\S]*)<\/v>$/.exec(c[4]);
      if (c[3].includes('t="inlineStr"')) {
        expect(inline).not.toBeNull();
        cells.set(c[1], { type: "s", style, value: unescapeXml(inline?.[1] ?? "") });
      } else {
        expect(numeric).not.toBeNull();
        cells.set(c[1], { type: "n", style, value: numeric?.[1] ?? "" });
      }
    }
    rows.push(cells);
  }
  return rows;
}

/** RFC 4180 reader for the "machine" CSV dialect. */
function parseCsv(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < csv.length; i += 1) {
    const ch = csv[i];
    if (quoted) {
      if (ch === '"' && csv[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" && csv[i + 1] === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i += 1;
    } else field += ch;
  }
  return rows;
}

describe("xlsx container", () => {
  it("matches node:zlib crc32", () => {
    const samples = ["", "a", "123456789", "Comparação ano a ano — R$ 1.234,56"];
    for (const sample of samples) {
      const bytes = new TextEncoder().encode(sample);
      expect(crc32(bytes)).toBe(zlibCrc32(bytes));
    }
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("writes the seven parts in a fixed order, stored, with valid CRCs and no timestamps", () => {
    const parts = unzipStored(buildPresetXlsx(data.presets[0], data));
    expect([...parts.keys()]).toEqual([
      "[Content_Types].xml",
      "_rels/.rels",
      "xl/workbook.xml",
      "xl/_rels/workbook.xml.rels",
      "xl/styles.xml",
      "xl/worksheets/sheet1.xml",
      "xl/worksheets/sheet2.xml",
    ]);
    expect(parts.get("xl/workbook.xml")).toContain('<sheet name="Comparação" sheetId="1" r:id="rId1"/>');
    expect(parts.get("xl/workbook.xml")).toContain('<sheet name="Proveniência" sheetId="2" r:id="rId2"/>');
  });

  it("emits no formula, link, external reference, macro or document property", () => {
    for (const preset of data.presets) {
      const parts = unzipStored(buildPresetXlsx(preset, data));
      for (const [name, xml] of parts) {
        expect(name).not.toMatch(/docProps|vba|externalLink|drawing|sharedStrings/i);
        expect(xml).not.toMatch(/<f[ >/]|<hyperlink|<definedName|<oleObject|TargetMode="External"|<!DOCTYPE|<!ENTITY/);
      }
    }
  });

  it("is byte-identical across builds and pins a golden workbook", () => {
    for (const preset of data.presets) {
      expect(sha256(buildPresetXlsx(preset, data))).toBe(sha256(buildPresetXlsx(preset, data)));
    }
    const golden = buildXlsx([
      {
        name: "Teste",
        widths: [10, 12],
        freezeHeader: true,
        rows: [
          [
            { kind: "text", value: "campo", bold: true },
            { kind: "text", value: "valor", bold: true },
          ],
          [
            { kind: "text", value: "ação & <b>" },
            { kind: "amount", value: "47483.71" },
          ],
          [
            { kind: "integer", value: "2027" },
            { kind: "amount", value: "-0.05" },
          ],
        ],
      },
    ]);
    expect(golden.length).toBe(GOLDEN_SIZE);
    expect(sha256(golden)).toBe(GOLDEN_SHA256);
  });

  it("rejects workbooks a spreadsheet would refuse", () => {
    const row = [[{ kind: "text" as const, value: "x" }]];
    expect(() => buildXlsx([])).toThrow();
    expect(() => buildXlsx([{ name: "a/b", rows: row }])).toThrow(/sheet name/);
    expect(() => buildXlsx([{ name: "x".repeat(32), rows: row }])).toThrow(/sheet name/);
    expect(() => buildXlsx([{ name: "'aspas", rows: row }])).toThrow(/sheet name/);
    expect(() => buildXlsx([{ name: "", rows: row }])).toThrow(/sheet name/);
    expect(() =>
      buildXlsx([
        { name: "Um", rows: row },
        { name: "um", rows: row },
      ]),
    ).toThrow(/duplicate/);
    expect(() => buildXlsx([{ name: "Um", rows: [[{ kind: "text", value: "x".repeat(32768) }]] }])).toThrow(/32767/);
  });
});

// Filled in from the first measured run; any change to the writer's bytes must be deliberate.
const GOLDEN_SIZE = 4185;
const GOLDEN_SHA256 = "6219f266cca21a614892c69836df182a13fbb6b509f767780b56ae4100b7aa6f";

describe("xlsx cells", () => {
  it("escapes XML and SpreadsheetML escapes, and drops characters XML forbids", () => {
    expect(escapeXmlText('a & b < c > d "e"')).toBe("a &amp; b &lt; c &gt; d &quot;e&quot;");
    expect(escapeXmlText("a\u0000b\u0008c\u001fd\ufffe")).toBe("abcd");
    expect(escapeXmlText("l1\r\nl2\rl3\tx")).toBe("l1\nl2\nl3\tx");
    expect(escapeXmlText("_x0041_ _x41_")).toBe("_x005F_x0041_ _x41_");
    expect(escapeXmlText("ok \ud83d\ude00 \ud83d lone")).toBe("ok \ud83d\ude00  lone");
  });

  it("writes only exactly representable decimals as numbers", () => {
    expect(isExactSpreadsheetNumber("100000.00")).toBe(true);
    expect(isExactSpreadsheetNumber("-0.05")).toBe(true);
    expect(isExactSpreadsheetNumber("9999999999999.99")).toBe(true); // 15 significant digits
    expect(isExactSpreadsheetNumber("99999999999999.99")).toBe(false); // 16
    for (const bad of ["", "1e5", "1,5", "+1", ".5", "1.", "NaN", "=1+1", " 1"]) {
      expect(isExactSpreadsheetNumber(bad)).toBe(false);
    }
    const sheet = unzipStored(
      buildXlsx([
        {
          name: "S",
          rows: [
            [
              { kind: "amount", value: "99999999999999.99" },
              { kind: "amount", value: "n/d" },
              { kind: "integer", value: "20.5" },
              { kind: "text", value: "" },
              { kind: "amount", value: "12.30" },
            ],
          ],
        },
      ]),
    ).get("xl/worksheets/sheet1.xml") as string;
    const [cells] = parseSheet(sheet);
    expect(cells.get("A")).toEqual({ type: "s", style: undefined, value: "99999999999999.99" });
    expect(cells.get("B")?.type).toBe("s");
    expect(cells.get("C")?.type).toBe("s");
    expect(cells.has("D")).toBe(false);
    expect(cells.get("E")).toEqual({ type: "n", style: "1", value: "12.30" });
  });

  it("keeps formula-looking text as an inert inline string", () => {
    const hostile: Preset = {
      ...data.presets[0],
      id: "=cmd|' /C calc'!A0",
      label: '@SUM(1+1)*cmd|\' /C calc\'!A0 <x> & "q"',
      operation: "+1+1\t-2",
    };
    const parts = unzipStored(buildPresetXlsx(hostile, data));
    const rows = parseSheet(parts.get("xl/worksheets/sheet1.xml") as string);
    expect(rows[1].get("A")).toEqual({ type: "s", style: undefined, value: hostile.id });
    expect(rows[1].get("B")).toEqual({ type: "s", style: undefined, value: hostile.label });
    expect(rows[1].get("C")).toEqual({ type: "s", style: undefined, value: hostile.operation });
    for (const xml of parts.values()) expect(xml).not.toMatch(/<f[ >/]/);
  });

  it("names columns like a spreadsheet", () => {
    expect([0, 25, 26, 27, 51, 52, 701, 702].map(columnLetters)).toEqual(["A", "Z", "AA", "AB", "AZ", "BA", "ZZ", "AAA"]);
  });
});

describe("xlsx preset export", () => {
  it("carries the same headers and values as the machine CSV, cell for cell", () => {
    expect(XLSX_HEADERS).toEqual(CSV_HEADERS);
    for (const preset of data.presets) {
      const csv = parseCsv(buildPresetCsv(preset, data, { dialect: "machine" }));
      const sheet = parseSheet(unzipStored(buildPresetXlsx(preset, data)).get("xl/worksheets/sheet1.xml") as string);
      expect(sheet.length).toBe(csv.length);
      expect(sheet.length).toBe(preset.rows.length + 1);
      csv.forEach((csvRow, r) => {
        expect(csvRow.length).toBe(XLSX_HEADERS.length);
        csvRow.forEach((expected, c) => {
          const cell = sheet[r].get(columnLetters(c));
          // The CSV prefixes formula-looking text with an apostrophe; no shipped cell needs it.
          expect(cell?.value ?? "").toBe(expected);
        });
      });
    }
  });

  it("types every amount as a two-decimal number holding the engine's own digits", () => {
    const amountColumns = XLSX_HEADERS.map((header, i) => (header.endsWith("_brl") ? columnLetters(i) : "")).filter(Boolean);
    expect(amountColumns.length).toBe(10);
    let checked = 0;
    for (const preset of data.presets) {
      const sheet = parseSheet(unzipStored(buildPresetXlsx(preset, data)).get("xl/worksheets/sheet1.xml") as string);
      preset.rows.forEach((row, r) => {
        const cells = sheet[r + 1];
        expect(cells.get("D")).toEqual({ type: "n", style: undefined, value: String(row.year) });
        expect(cells.get(columnLetters(XLSX_HEADERS.indexOf("total_da_nota_brl")))?.value).toBe(row.answer.total_invoice_brl);
        for (const column of amountColumns) {
          const cell = cells.get(column);
          expect(cell?.type).toBe("n");
          expect(cell?.style).toBe("1");
          expect(cell?.value).toMatch(/^-?\d+\.\d{2}$/);
          // What a spreadsheet will hold: the double nearest the string, which prints back to the same centavos.
          expect(Number(cell?.value).toFixed(2)).toBe(cell?.value);
          checked += 1;
        }
      });
      expect(sheet[0].get("A")).toEqual({ type: "s", style: "2", value: "preset_id" });
    }
    expect(checked).toBe(data.presets.reduce((sum, preset) => sum + preset.rows.length, 0) * 10);
  });

  it("ships engine, rate scenario and scope notes on the provenance sheet", () => {
    const preset = data.presets[0];
    const rows = parseSheet(unzipStored(buildPresetXlsx(preset, data)).get("xl/worksheets/sheet2.xml") as string);
    const pairs = rows.map((cells) => [cells.get("A")?.value, cells.get("B")?.value]);
    expect(pairs[0]).toEqual(["campo", "valor"]);
    expect(pairs).toContainEqual(["motor", `${data.engine.repo}@${data.engine.commit}`]);
    expect(pairs).toContainEqual(["cenario_de_aliquotas", String(data.rate_schedule.schedule_id)]);
    for (const note of new Set(preset.rows.map((row) => row.coverage.scope_note))) {
      expect(pairs).toContainEqual(["nota_de_escopo", note]);
    }
    expect(pairs.some(([key, value]) => key === "valores_numericos" && value?.includes("ponto flutuante"))).toBe(true);
  });

  it("filters years, names the file and stays inert outside a browser", () => {
    const preset = data.presets[0];
    const subset = parseSheet(
      unzipStored(buildPresetXlsx(preset, data, { years: [2025, 2033] })).get("xl/worksheets/sheet1.xml") as string,
    );
    expect(subset.slice(1).map((cells) => cells.get("D")?.value)).toEqual(["2025", "2033"]);
    expect(xlsxFilename(preset)).toBe(`somi-fiscal_${preset.id}_2025-2033.xlsx`);
    expect(xlsxFilename(preset, { years: [2027] })).toBe(`somi-fiscal_${preset.id}_2027-2027.xlsx`);
    expect(downloadXlsx("x.xlsx", new Uint8Array(4))).toBe(false);
  });
});
