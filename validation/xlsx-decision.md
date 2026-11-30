# XLSX export decision

Decision: **ship a dependency-free writer; do not add a spreadsheet library.**
The writer and its tests exist and pass. It is **not wired into the UI** (that file belongs to another lane) and it has **not been opened in Excel, LibreOffice, Google Sheets or Numbers**, because none is installed on the build VM. Treat the export as ready to integrate behind one manual open check, not as a shipped feature.

Baseline: branch `main`, HEAD `9de366f454ebc58b65c4170b49d83fb0197d455a`, `public/data/presets.json` sha256 `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15`, Node v22.12.0.

## What was written

| File | Lines | Bytes | sha256 |
|---|---|---|---|
| `src/modules/time-machine/xlsx.ts` | 452 | 19 822 | `797eb633eca81086d3d0c612a74903ac1e5ab9623ed378605362b90d9a943f7b` |
| `tests/unit/xlsx.test.ts` | 345 | 14 811 | `bfd1faf61df463a3f395b94dfff9d6a04e5024997abaaa7834bcd1708c31a55c` |

No change to `package.json`, `package-lock.json`, `csv.ts`, `index.ts` or `TimeMachine.tsx`. No `npm install`.

Public API of `xlsx.ts`: `buildPresetXlsx(preset, data, { years? }) -> Uint8Array`, `xlsxFilename`, `downloadXlsx`, `XLSX_MIME`, `XLSX_HEADERS`, and the generic `buildXlsx(sheets)`, `crc32`, `escapeXmlText`, `isExactSpreadsheetNumber`, `columnLetters`.

## Why not a library (verified with `npm view`, registry read only)

| Package | Version on npm | Licence | Unpacked | Runtime deps | Finding |
|---|---|---|---|---|---|
| `xlsx` (SheetJS CE) | 0.18.5 | Apache-2.0 | 7 499 035 B | 7 | npm copy is unmaintained. GitHub advisories [GHSA-4r6h-8v6p-xvw6](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6) (CVE-2023-30533, affected `< 0.19.3`) and [GHSA-5pgg-2g8v-p4x9](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9) (CVE-2024-22363, affected `< 0.20.2`) both list "Patched versions: None" on npm; fixes ship only from `cdn.sheetjs.com`. The first advisory says write-only workflows are unaffected, but `npm audit` would still flag it, and a tarball from a non-registry URL is a supply-chain change. |
| `exceljs` | 4.4.0 | MIT | 21 825 509 B | 9 (`jszip`, `archiver`, `unzipper`, `tmp`, …) | Last registry modification 2024-12-20. Heavy for one 9-row table. |
| `write-excel-file` | 4.1.1 | MIT | 1 812 264 B | 1 (`fflate`) | The reasonable library choice. Still a new dependency, and its output determinism was not measured. |
| `fflate` | 0.8.3 | MIT | 796 742 B | 0 | Only needed for compression, which this file does not need (see sizes). |

Not measured: the minified client-bundle cost of any of these. No bundler run was done for them because none was installed.

The export is one table of 9 rows × 23 columns plus a short provenance sheet. A stored ZIP of seven fixed XML parts covers it.

## Design

- **Container:** ZIP, method 0 (stored), fixed DOS timestamp 1980-01-01 00:00, fixed part order, no `docProps`, no shared strings, no compression. Nothing depends on the clock, the runtime's deflate, or randomness.
- **Parts:** `[Content_Types].xml`, `_rels/.rels`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels`, `xl/styles.xml`, `xl/worksheets/sheet1.xml` ("Comparação"), `xl/worksheets/sheet2.xml` ("Proveniência").
- **Sheet 1:** the same 23 headers, order and values as `buildPresetCsv` (`src/modules/time-machine/csv.ts`). Header row bold and frozen. `ano` is a number; the ten `*_brl` columns are numbers with built-in format 4 (`#,##0.00`, rendered with the reader's locale separators).
- **Sheet 2:** preset, engine `repo@commit`, engine source path, generator, schema version, rate schedule id and label, every distinct `coverage.scope_note`, and a note on numeric storage. The coverage and rate-scenario columns also travel on every row of sheet 1, so post-2026 rows are not read as settled law once the file leaves the app.
- **Money:** the engine's decimal string is copied verbatim into `<v>`. Nothing is parsed, rounded or recomputed in `xlsx.ts`; contabench stays the only engine. A value that is not a plain decimal, or has more than 15 significant digits, is written as text rather than as a number that could lose digits.
- **Formula injection:** all text is `t="inlineStr"`. The writer emits no `<f>`, hyperlink, defined name, external relationship, macro part, DOCTYPE or entity. A string cell is not evaluated, so no apostrophe prefix is needed (the CSV does need one).
- **XML safety:** `& < > "` escaped; characters XML 1.0 forbids and lone surrogates dropped; `\r\n` and `\r` become `\n`; a literal `_xHHHH_` is escaped as `_x005F_xHHHH_` so SpreadsheetML does not decode it.
- **Limits:** a text cell above 32 767 characters, an invalid or duplicate sheet name, or an empty workbook throws. `downloadXlsx` catches and returns `false`, so the UI can report failure. No silent truncation, no fallback.
- **Browser compatibility:** no regex lookbehind (older Safari fails to parse it), no `CompressionStream`, no Node API. Uses `TextEncoder`, `DataView`, `Blob`, `URL.createObjectURL`.

## Measurements (this VM, Node v22.12.0, 200 builds per preset)

| Preset file | xlsx bytes | CSV bytes (pt-BR dialect) | ms per build | sha256 |
|---|---|---|---|---|
| `somi-fiscal_industria-moveis_2025-2033.xlsx` | 25 030 | 5 350 | 0.30 | `1132392c4994e39ee37c64a9495364238bea40d22a559ffb883e3ecdaa4f5d8b` |
| `somi-fiscal_bebida-acucarada_2025-2033.xlsx` | 25 804 | 6 117 | 0.25 | `e24f5f0afe3c06715424fd5572ca64ed8c4bb55d44eb49968ca852addefad561` |
| `somi-fiscal_servico-tecnologia_2025-2033.xlsx` | 24 516 | 4 842 | 0.23 | `38d0d6bd84511b7a5cba64446ea32918157fb5f0f8a6e507b6e43faf2eef956d` |
| `somi-fiscal_cesta-reducao_2025-2033.xlsx` | 25 740 | 6 015 | 0.22 | `c8c8b46b38b7bbe44c023741beec217de9205b7bb94cba1f94a32d55bccc2ffa` |
| `somi-fiscal_exportacao_2025-2033.xlsx` | 24 420 | 4 731 | 0.20 | `def445317538c5d48e759ebcb3fac3c58a52129517a14eca0ffaf803928aff7e` |

Hashes were identical across two separate process runs. They are tied to the `presets.json` hash above and will change if the artifact is regenerated; the test suite therefore pins a synthetic golden workbook instead (4 185 bytes, sha256 `6219f266cca21a614892c69836df182a13fbb6b509f767780b56ae4100b7aa6f`).

Timings are single-machine wall-clock means, not a benchmark. Source size is 19 822 bytes (6 860 gzip, unminified). The minified bundle delta was not measured.

## Verification performed

1. `npx vitest run tests/unit/xlsx.test.ts` → 13 passed, 0 failed (Vitest v5.1.2 as currently installed).
   - CRC-32 against `node:zlib` and the standard check value `0xCBF43926`.
   - Independent ZIP reader in the test: signatures, sizes, offsets, CRCs, stored method, fixed timestamps, part order.
   - Byte-identical rebuilds for all 5 presets; pinned golden workbook.
   - Cell-for-cell parity with the "machine" CSV for all 5 presets × 10 rows × 23 columns, and `XLSX_HEADERS` equal to `CSV_HEADERS`. This fails if the two column lists drift.
   - 450 amount cells typed numeric, style 1, matching `^-?\d+\.\d{2}$`, and `Number(v).toFixed(2) === v`.
   - Hostile preset id/label/operation (`=cmd|…`, `@SUM(…)`, `+1+1\t-2`) round-trip as inert strings; no `<f>` anywhere.
   - Invalid sheet names, duplicates, empty workbook and oversize cells throw; `downloadXlsx` returns `false` outside a browser.
2. `npx tsc --noEmit` → 0 diagnostics mentioning `xlsx`. (The repo-wide run reported 25 errors in other lanes' files at the time; see risks.)
3. `unzip -tq` on all six generated files → "No errors detected".
4. Python stdlib `zipfile.testzip()` and `xml.dom.minidom` on every part → all well-formed.
5. `openpyxl` 3.1.5, installed in a throwaway venv at `/tmp/xlsxcheck/venv` (outside the repo, nothing added to the project): all 5 workbooks load with zero warnings; sheet names, frozen pane `A2`, bold header, `#,##0.00` format and string cells read back as expected; 405 engine amount cells compared against `presets.json` through `Decimal` at centavo scale, all equal; no formula cells.

## Not verified

- Opening in Microsoft Excel (desktop, web, mobile), LibreOffice Calc, Google Sheets or Apple Numbers. openpyxl is a tolerant reader; Excel is stricter about part order and required elements. The parts follow the minimal layout commonly produced by small writers, but that is an inference, not a test.
- The browser download path (`downloadXlsx` in Chrome, Safari, Firefox). It mirrors `downloadCsv` in `csv.ts`; only the non-browser branch is tested.
- Minified bundle size delta and any effect on first-load JS.
- Screen-reader or keyboard behaviour of a future export button (no UI was written).

## Known limits, stated plainly

- A spreadsheet stores numeric cells as IEEE-754 doubles. Every shipped amount has at most 15 significant digits and prints back to the same centavos, but sums done inside the spreadsheet are the spreadsheet's arithmetic, not contabench's. The exact decimal strings are in the CSV and `presets.json`; sheet 2 says so.
- Files are uncompressed (about 25 kB against about 5–6 kB for the CSV). Deliberate: determinism and zero dependencies over size.
- `COLUMNS` is duplicated from `csv.ts` because `csv.ts` does not export it and is outside this lane. The parity test is the guard. If a shipped cell ever starts with `=`, `+`, `-` or `@`, the CSV adds an apostrophe and the parity test will fail by design; adjust the test then, not the writer.
- Cell fonts name Calibri; a reader without it substitutes. No brand styling is attempted in the file.

## Integration (for the owner of `TimeMachine.tsx` and `index.ts`)

```ts
// src/modules/time-machine/index.ts
export { buildPresetXlsx, downloadXlsx, xlsxFilename, XLSX_HEADERS, XLSX_MIME } from "./xlsx";
export type { XlsxOptions } from "./xlsx";

// src/modules/time-machine/TimeMachine.tsx
const exportXlsx = useCallback(() => {
  if (!preset) return;
  let ok = false;
  try {
    ok = downloadXlsx(xlsxFilename(preset), buildPresetXlsx(preset, data));
  } catch {
    ok = false;
  }
  setExportStatus(ok ? "done" : "failed");
}, [preset, data]);
```

- `buildPresetXlsx` can throw (oversize cell); keep the `try`.
- The status line at `TimeMachine.tsx:270` prints `csvFilename(preset)`; it needs to name the file that was actually produced.
- Keep "Exportar CSV" as the single primary action; "Exportar XLSX" should be a secondary button, sentence case, no exclamation mark.
- Before any README, submission or video text says "xlsx", open one generated file in Excel and in LibreOffice and record the result here. Until then the public claim stays "CSV".

## If the manual open check fails

Cut it. Leave `xlsx.ts` unexported, keep CSV as the only export, and record the failure here. Do not add a library to rescue it: the CSV already opens correctly in pt-BR Excel and carries the same 23 columns.
