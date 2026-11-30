import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  A11Y_FALLBACK_PAIRS,
  FOCUS_RING_TONES,
  auditContrast,
  bestRingContrast,
  blend,
  contrastRatio,
  meetsContrast,
  parseHex,
  relativeLuminance,
} from "../contrast";
import { clampIndex, nextRovingIndex } from "../roving";
import {
  FISCAL_GLOSSARY,
  brlMachineValue,
  formatBrlExact,
  formatIsoDatePt,
  isFiscalTerm,
  parseDecimalString,
  plural,
  yearValueText,
} from "../ptBR";

const here = dirname(fileURLToPath(import.meta.url));

describe("contrast", () => {
  it("matches the WCAG reference points", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
    expect(relativeLuminance("#fff")).toBeCloseTo(1, 5);
    // #767676 on white is the well-known AA boundary grey (4.54:1).
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
    expect(meetsContrast("#767676", "#ffffff", "AA")).toBe(true);
    expect(meetsContrast("#777777", "#ffffff", "AA")).toBe(false);
  });

  it("is symmetric and rejects unsupported colours", () => {
    expect(contrastRatio("#1d4ed8", "#fff")).toBe(contrastRatio("#fff", "#1d4ed8"));
    expect(() => parseHex("rgb(0,0,0)")).toThrow();
    expect(() => parseHex("#12345678")).toThrow();
  });

  it("blends translucent colours before measuring", () => {
    expect(blend("#000000", "#ffffff", 0.5)).toEqual({ r: 128, g: 128, b: 128 });
    expect(blend("#000000", "#ffffff", 2)).toEqual({ r: 0, g: 0, b: 0 });
  });

  it("every fallback pair used by a11y.css passes its level", () => {
    const findings = auditContrast(A11Y_FALLBACK_PAIRS);
    expect(findings.filter((f) => !f.pass)).toEqual([]);
  });

  it("two-tone focus ring reaches 3:1 on every background", () => {
    let worst = Infinity;
    for (let r = 0; r < 256; r += 15) {
      for (let g = 0; g < 256; g += 15) {
        for (let b = 0; b < 256; b += 15) worst = Math.min(worst, bestRingContrast({ r, g, b }));
      }
    }
    expect(worst).toBeGreaterThanOrEqual(3);
    const css = readFileSync(resolve(here, "../a11y.css"), "utf8").toLowerCase();
    for (const tone of FOCUS_RING_TONES) expect(css).toContain(tone);
  });

  it("every colour audited is actually declared in a11y.css", () => {
    const css = readFileSync(resolve(here, "../a11y.css"), "utf8").toLowerCase();
    for (const pair of A11Y_FALLBACK_PAIRS) {
      expect(css, pair.name).toContain(pair.foreground);
      expect(css, pair.name).toContain(pair.background);
    }
  });
});

describe("a11y.css guards", () => {
  const css = readFileSync(resolve(here, "../a11y.css"), "utf8");
  it("honours reduced motion and forced colours", () => {
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
  });
  it("never removes the focus outline from interactive elements", () => {
    const outlineNone = css.match(/[^{}]*\{[^{}]*outline:\s*none[^{}]*\}/g) ?? [];
    expect(outlineNone).toHaveLength(1);
    expect(outlineNone[0]).toContain('[tabindex="-1"]');
  });
});

describe("nextRovingIndex", () => {
  it("moves and wraps horizontally", () => {
    expect(nextRovingIndex("ArrowRight", 0, 3)).toBe(1);
    expect(nextRovingIndex("ArrowRight", 2, 3)).toBe(0);
    expect(nextRovingIndex("ArrowLeft", 0, 3)).toBe(2);
    expect(nextRovingIndex("Home", 2, 3)).toBe(0);
    expect(nextRovingIndex("End", 0, 3)).toBe(2);
  });
  it("returns null for keys it does not own, so defaults are preserved", () => {
    expect(nextRovingIndex("ArrowDown", 0, 3)).toBeNull();
    expect(nextRovingIndex("Tab", 0, 3)).toBeNull();
    expect(nextRovingIndex("a", 0, 3)).toBeNull();
    expect(nextRovingIndex("ArrowRight", 0, 3, { orientation: "vertical" })).toBeNull();
    expect(nextRovingIndex("ArrowDown", 0, 3, { orientation: "vertical" })).toBe(1);
  });
  it("does not wrap when loop is off", () => {
    expect(nextRovingIndex("ArrowRight", 2, 3, { loop: false })).toBe(2);
    expect(nextRovingIndex("ArrowLeft", 0, 3, { loop: false })).toBe(0);
  });
  it("skips disabled items and survives all-disabled", () => {
    const isDisabled = (i: number) => i === 1;
    expect(nextRovingIndex("ArrowRight", 0, 3, { isDisabled })).toBe(2);
    expect(nextRovingIndex("Home", 2, 3, { isDisabled: (i) => i === 0 })).toBe(1);
    expect(nextRovingIndex("ArrowRight", 0, 3, { isDisabled: () => true })).toBe(0);
    expect(nextRovingIndex("End", 0, 3, { isDisabled: () => true })).toBe(0);
  });
  it("swaps arrows in RTL and handles empty lists", () => {
    expect(nextRovingIndex("ArrowRight", 1, 3, { rtl: true })).toBe(0);
    expect(nextRovingIndex("ArrowRight", 0, 0)).toBe(0);
  });
  it("clampIndex never wraps", () => {
    expect(clampIndex(-1, 9)).toBe(0);
    expect(clampIndex(99, 9)).toBe(8);
    expect(clampIndex(3.7, 9)).toBe(3);
    expect(clampIndex(3, 0)).toBe(0);
  });
});

describe("pt-BR formatting", () => {
  it("re-punctuates decimal strings without floats", () => {
    expect(formatBrlExact("30751.22")).toBe("R$\u00a030.751,22");
    expect(formatBrlExact("0.00")).toBe("R$\u00a00,00");
    expect(formatBrlExact("100")).toBe("R$\u00a0100,00");
    expect(formatBrlExact("1234567.5")).toBe("R$\u00a01.234.567,50");
    expect(formatBrlExact("-8700.00")).toBe("-R$\u00a08.700,00");
    expect(formatBrlExact("-0.00")).toBe("R$\u00a00,00");
    // Beyond float precision: digits must survive untouched.
    expect(formatBrlExact("9007199254740993.07")).toBe("R$\u00a09.007.199.254.740.993,07");
    // Extra precision is shown, never rounded.
    expect(formatBrlExact("1.005")).toBe("R$\u00a01,005");
  });

  it("agrees with Intl pt-BR on every amount in presets.json", () => {
    const presets = JSON.parse(
      readFileSync(resolve(here, "../../../../public/data/presets.json"), "utf8"),
    ) as { presets: { rows: { answer: Record<string, string> }[] }[] };
    const intl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
    let n = 0;
    for (const preset of presets.presets) {
      for (const row of preset.rows) {
        for (const [key, value] of Object.entries(row.answer)) {
          if (!key.endsWith("_brl")) continue;
          expect(formatBrlExact(value), `${key}=${value}`).toBe(intl.format(Number(value)));
          n += 1;
        }
      }
    }
    expect(n).toBeGreaterThan(0);
  });

  it("never renders a missing value as zero", () => {
    expect(formatBrlExact(null)).toBe("—");
    expect(formatBrlExact(undefined)).toBe("—");
    expect(formatBrlExact("")).toBe("—");
    expect(formatBrlExact("n/a")).toBe("—");
    expect(formatBrlExact("1e5")).toBe("—");
    expect(formatBrlExact("1,00")).toBe("—");
    expect(parseDecimalString("12.3.4")).toBeNull();
    expect(brlMachineValue(null)).toBeUndefined();
    expect(brlMachineValue("007.5")).toBe("7.50");
  });

  it("formats dates, value text and plurals in Portuguese", () => {
    expect(formatIsoDatePt("2026-01-01")).toBe("1º de janeiro de 2026");
    expect(formatIsoDatePt("2027-03-15")).toBe("15 de março de 2027");
    expect(formatIsoDatePt("15/03/2027")).toBe("15/03/2027");
    expect(yearValueText(2027, 2, 9)).toBe("2027, ano 3 de 9");
    expect(yearValueText(2027, 2, 9, "Alíquota estimada")).toBe("2027, ano 3 de 9. Alíquota estimada");
    expect(plural(1, "passo", "passos")).toBe("1 passo");
    expect(plural(12, "passo", "passos")).toBe("12 passos");
  });

  it("glossary lookups are own-property only", () => {
    expect(isFiscalTerm("CBS")).toBe(true);
    expect(isFiscalTerm("toString")).toBe(false);
    expect(FISCAL_GLOSSARY["NF-e"]).toBe("Nota Fiscal Eletrônica");
    // Names only: the glossary must not smuggle rates, dates or percentages.
    for (const text of Object.values(FISCAL_GLOSSARY)) expect(text).not.toMatch(/\d|%/);
  });
});
