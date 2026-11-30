import { describe, expect, it } from "vitest";
import presetsJson from "../../../../public/data/presets.json";
import type { Preset, PresetsData } from "../../../lib/types";
import { buildPresetCsv, csvFilename, CSV_HEADERS, escapeCsvCell } from "../csv";
import { eraHighlights, eraInfoOf, eraKeyOf, rowCitations } from "../eras";
import { presetFacts } from "../labels";
import { formatBrl, formatCentavos, formatRate, formatRelativeChange, fromCentavos, toCentavos } from "../money";
import {
  AMOUNT_COLUMNS,
  amountDelta,
  cashDiffersFromHighlighted,
  clampYear,
  composition,
  findPreset,
  findRow,
  proofGaps,
  usesEstimatedRates,
  visibleColumns,
  yearsOf,
} from "../selectors";

const data = presetsJson as unknown as PresetsData;
const preset = (id: string): Preset => {
  const found = data.presets.find((item) => item.id === id);
  if (!found) throw new Error(`preset ${id} missing from presets.json`);
  return found;
};

describe("money", () => {
  it("round-trips every amount in the artifact without float drift", () => {
    for (const item of data.presets) {
      for (const row of item.rows) {
        for (const column of AMOUNT_COLUMNS) {
          const raw = row.answer[column.field];
          const cents = toCentavos(raw);
          expect(cents, `${item.id} ${row.year} ${column.field}`).not.toBeNull();
          expect(fromCentavos(cents as number)).toBe(raw);
        }
      }
    }
  });

  it("rejects malformed and sub-centavo values instead of rounding them", () => {
    expect(toCentavos("abc")).toBeNull();
    expect(toCentavos("1,50")).toBeNull();
    expect(toCentavos("1.505")).toBeNull();
    expect(toCentavos(undefined)).toBeNull();
    expect(toCentavos("1.500")).toBe(150);
    expect(toCentavos("-0.00")).toBe(0);
    expect(toCentavos("7")).toBe(700);
  });

  it("formats BRL, deltas and rates in pt-BR", () => {
    expect(formatCentavos(4748371)).toBe("R$\u00a047.483,71");
    expect(formatCentavos(-150, { signed: true })).toBe("−R$\u00a01,50");
    expect(formatCentavos(150, { signed: true })).toBe("+R$\u00a01,50");
    expect(formatCentavos(0, { signed: true })).toBe("R$\u00a00,00");
    expect(formatBrl("147483.71")).toBe("R$\u00a0147.483,71");
    expect(formatBrl("oops")).toBe("—");
    expect(formatRelativeChange(-50, 200)).toBe("−25,0%");
    expect(formatRelativeChange(1, 0)).toBeNull();
    expect(formatRelativeChange(0, 200)).toBe("0,0%");
    expect(formatRate("0.0925")).toBe("9,25%");
    expect(formatRate("0.162000")).toBe("16,2%");
    expect(formatRate("0.001000")).toBe("0,1%");
    expect(formatRate("0.000400")).toBe("0,04%");
    expect(formatRate("0.60")).toBe("60%");
    expect(formatRate("0.18")).toBe("18%");
    expect(formatRate("1")).toBe("100%");
    expect(formatRate({})).toBeNull();
  });
});

describe("eras", () => {
  it("maps every regime_era in the artifact to a known narrative", () => {
    for (const item of data.presets) {
      for (const row of item.rows) {
        expect(eraKeyOf(row.answer.regime_era), row.answer.regime_era).not.toBe("unknown");
      }
    }
  });

  it("degrades to an explicit unknown era", () => {
    expect(eraKeyOf("something_new_2040")).toBe("unknown");
    expect(eraKeyOf(undefined)).toBe("unknown");
    expect(eraInfoOf("something_new_2040").title).toMatch(/não mapeada/);
  });

  it("reads year-specific parameters from the proof steps", () => {
    const moveis = preset("industria-moveis");
    const y2029 = eraHighlights(findRow(moveis, 2029)!).map((h) => h.text);
    expect(y2029).toContain("Alíquota de ICMS/ISS reduzida de 18% para 16,2% em 2029.");
    expect(y2029).toContain("O IBS é calculado, por premissa do modelo, a 10% da alíquota de referência em 2029.");
    const y2026 = eraHighlights(findRow(moveis, 2026)!);
    expect(y2026.map((h) => h.ruleId)).toEqual(["LC214_ART348_2026_TEST_WAIVER"]);
    expect(eraHighlights(findRow(moveis, 2025)!)).toEqual([]);
    const bebida = eraHighlights(findRow(preset("bebida-acucarada"), 2027)!).map((h) => h.text);
    expect(bebida.some((text) => text.startsWith("Imposto Seletivo calculado a 5%"))).toBe(true);
  });

  it("lists one citation per proof rule", () => {
    for (const item of data.presets) {
      for (const row of item.rows) {
        const citations = rowCitations(row);
        expect(citations.length).toBe(new Set(row.proof_dag.map((step) => step.rule_id)).size);
        expect(citations.length).toBeGreaterThan(0);
      }
    }
  });
});

describe("selectors", () => {
  it("finds presets and rows, and clamps stale selections", () => {
    expect(findPreset(data, "exportacao")?.id).toBe("exportacao");
    expect(findPreset(data, "nope")?.id).toBe(data.presets[0].id);
    expect(yearsOf(data, data.presets[0])).toEqual(data.years);
    expect(clampYear(data.years, 2040)).toBe(2033);
    expect(clampYear(data.years, 1999)).toBe(2025);
    expect(clampYear(data.years, undefined)).toBe(2025);
    expect(clampYear([], 2026)).toBeUndefined();
  });

  it("computes deltas in centavos", () => {
    const moveis = preset("industria-moveis");
    const delta = amountDelta(findRow(moveis, 2033)!, findRow(moveis, 2025)!, "net_cash_payable_brl");
    expect(delta?.deltaCents).toBe(2650000 - 4748371);
  });

  it("composition shares sum to 1 and match the engine's highlighted total", () => {
    for (const item of data.presets) {
      for (const row of item.rows) {
        const slices = composition(row);
        const highlighted = toCentavos(row.answer.highlighted_tax_brl);
        if (highlighted === 0) {
          expect(slices).toEqual([]);
          continue;
        }
        expect(slices.reduce((sum, slice) => sum + slice.share, 0)).toBeCloseTo(1, 10);
        expect(slices.reduce((sum, slice) => sum + slice.cents, 0)).toBe(highlighted);
      }
    }
  });

  it("flags the 2026 waiver and the estimated-rate years from the data", () => {
    const moveis = preset("industria-moveis");
    expect(moveis.rows.filter(cashDiffersFromHighlighted).map((row) => row.year)).toEqual([2026]);
    expect(moveis.rows.filter(usesEstimatedRates).map((row) => row.year)).toEqual([
      2027, 2028, 2029, 2030, 2031, 2032, 2033,
    ]);
    const hidden = ["is_highlighted_brl", "recoverable_credit_brl", "pis_cofins_compensation_2026_brl"];
    expect(visibleColumns(moveis).map((column) => column.field)).toEqual(
      AMOUNT_COLUMNS.map((column) => column.field).filter((field) => !hidden.includes(field)),
    );
    expect(visibleColumns(preset("bebida-acucarada")).map((column) => column.field)).toContain("is_highlighted_brl");
  });

  it("reports a legacy proof gap only where the operation carries a tax the proof has no step for", () => {
    for (const item of data.presets) {
      const hasIpi = typeof item.facts.legacy_ipi_rate === "string" && Number(item.facts.legacy_ipi_rate) !== 0;
      for (const row of item.rows) {
        const gaps = proofGaps(item, row);
        expect(gaps.unprovenLegacyCents, `${item.id} ${row.year}`).not.toBeNull();
        expect(gaps.componentGapCents, `${item.id} ${row.year}`).not.toBeNull();
        // ISS and cumulative PIS/COFINS have amount steps; only IPI is left without one in this artifact.
        if (!hasIpi) expect(gaps.unprovenLegacyCents, `${item.id} ${row.year}`).toBe(0);
        expect(gaps.unprovenLegacyCents!, `${item.id} ${row.year}`).toBeGreaterThanOrEqual(0);
        expect(Math.abs(gaps.componentGapCents!), `${item.id} ${row.year}`).toBeLessThanOrEqual(1);
      }
    }
    const moveis2025 = proofGaps(preset("industria-moveis"), findRow(preset("industria-moveis"), 2025)!);
    expect(moveis2025.unprovenLegacyCents).toBeGreaterThan(0);
  });

  it("describes preset facts without inventing values", () => {
    const facts = presetFacts(preset("servico-tecnologia"));
    expect(facts).toContainEqual({ label: "ISS", value: "5%" });
    expect(facts.find((fact) => fact.label === "IPI")).toBeUndefined();
    expect(presetFacts(preset("exportacao"))).toContainEqual({ label: "Destino", value: "Exportação direta" });
  });
});

describe("csv", () => {
  it("exports one line per year with the engine's exact digits", () => {
    const moveis = preset("industria-moveis");
    const csv = buildPresetCsv(moveis, data, { dialect: "machine" });
    const lines = csv.trimEnd().split("\r\n");
    expect(lines).toHaveLength(moveis.rows.length + 1);
    expect(lines[0]).toBe(CSV_HEADERS.join(","));
    const header = lines[0].split(",");
    const first = lines[1];
    for (const amount of ["47483.71", "147483.71", "100000.00"]) expect(first).toContain(amount);
    expect(header.indexOf("total_da_nota_brl")).toBeGreaterThan(-1);
    expect(first).toContain(`${data.engine.repo}@${data.engine.commit}`);
    expect(first).toContain("pre_reform_2025");
  });

  it("uses semicolon, decimal comma and a BOM for pt-BR spreadsheets", () => {
    const csv = buildPresetCsv(preset("industria-moveis"), data);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const lines = csv.slice(1).trimEnd().split("\r\n");
    // Citations contain semicolons, so they must come out quoted.
    expect(lines[1]).toMatch(/"STF RE 574\.706 \(Tema 69\); /);
    expect(lines[1].replace(/"(?:[^"]|"")*"/g, "").split(";")).toHaveLength(CSV_HEADERS.length);
    expect(lines[1]).toContain(";47483,71;");
    expect(lines[1]).not.toContain("47483.71");
  });

  it("keeps the column count stable when cells contain the delimiter", () => {
    for (const item of data.presets) {
      const csv = buildPresetCsv(item, data, { dialect: "machine" });
      for (const line of csv.trimEnd().split("\r\n")) {
        // Strip quoted cells before counting separators.
        const bare = line.replace(/"(?:[^"]|"")*"/g, "");
        expect(bare.split(",")).toHaveLength(CSV_HEADERS.length);
      }
    }
  });

  it("is deterministic and filters years", () => {
    const moveis = preset("industria-moveis");
    expect(buildPresetCsv(moveis, data)).toBe(buildPresetCsv(moveis, data));
    const subset = buildPresetCsv(moveis, data, { years: [2025, 2033], dialect: "machine" });
    expect(subset.trimEnd().split("\r\n")).toHaveLength(3);
    expect(csvFilename(moveis)).toBe("somi-fiscal_industria-moveis_2025-2033.csv");
    expect(csvFilename(moveis, { years: [2027] })).toBe("somi-fiscal_industria-moveis_2027-2027.csv");
  });

  it("escapes quotes, newlines and spreadsheet formulas", () => {
    expect(escapeCsvCell('a "b"', ",")).toBe('"a ""b"""');
    expect(escapeCsvCell("a;b", ";")).toBe('"a;b"');
    expect(escapeCsvCell("line\nbreak", ",")).toBe('"line\nbreak"');
    expect(escapeCsvCell("=SUM(A1)", ",")).toBe("'=SUM(A1)");
    expect(escapeCsvCell("@cmd", ",")).toBe("'@cmd");
    expect(escapeCsvCell("-12.50", ",")).toBe("-12.50");
    expect(escapeCsvCell("-12,50", ";")).toBe("-12,50");
  });
});
