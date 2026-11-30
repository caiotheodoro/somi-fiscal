import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ScenarioLab from "./ScenarioLab";
import {
  SCENARIO_DISCLAIMER_EN,
  SCENARIO_DISCLAIMER_PT,
  SCENARIO_RESULT_CAPTION_PT,
  SCENARIO_SHORT_DISCLAIMER_EN,
  SCENARIO_SHORT_DISCLAIMER_PT,
} from "./copy";
import * as copy from "./copy";
import { calculateScenario } from "./scenarioMath";
import {
  SCENARIO_DEFAULTS,
  SCENARIO_DEFAULT_ENABLED,
  clampControls,
  evaluateScenario,
  formatBrl,
  parseBrlAmount,
  toScenarioInput,
} from "./scenarioModel";

type Vector = {
  id: string;
  input: {
    tax_due_brl: string;
    withholding_pct: string;
    settlement_lag_days: number;
    credit_recovery_lag_days: number;
    daily_carrying_cost_rate: string;
  };
  expected: {
    withheld_brl: string;
    settlement_float_cost_brl: string;
    credit_recovery_cost_brl: string;
    total_timing_cost_brl: string;
  };
};

const vectors: Vector[] = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/data/scenario-vectors.json"), "utf8"),
).vectors;

const render = (props: Record<string, unknown> = {}) =>
  renderToStaticMarkup(createElement(ScenarioLab, props))
    .replace(/\u00a0/g, " ")
    .replace(/&#x27;/g, "'");

describe("scenario model", () => {
  it("is off by default and yields no result while off", () => {
    expect(SCENARIO_DEFAULT_ENABLED).toBe(false);
    expect(evaluateScenario(false, 1000, SCENARIO_DEFAULTS)).toBeNull();
  });

  it("matches every committed scenario vector through the UI path", () => {
    expect(vectors.length).toBeGreaterThan(0);
    for (const v of vectors) {
      const controls = {
        withholdingPct: Number(v.input.withholding_pct),
        settlementLagDays: v.input.settlement_lag_days,
        creditRecoveryLagDays: v.input.credit_recovery_lag_days,
        dailyCarryingCostRate: Number(v.input.daily_carrying_cost_rate),
      };
      const r = evaluateScenario(true, parseBrlAmount(v.input.tax_due_brl), controls);
      expect(r, v.id).not.toBeNull();
      expect(r!.withheldBrl.toFixed(2), v.id).toBe(v.expected.withheld_brl);
      expect(r!.settlementFloatCostBrl.toFixed(2), v.id).toBe(v.expected.settlement_float_cost_brl);
      expect(r!.creditRecoveryCostBrl.toFixed(2), v.id).toBe(v.expected.credit_recovery_cost_brl);
      expect(r!.totalTimingCostBrl.toFixed(2), v.id).toBe(v.expected.total_timing_cost_brl);
    }
  });

  it("delegates arithmetic to calculateScenario", () => {
    const r = evaluateScenario(true, 1234.56, SCENARIO_DEFAULTS);
    expect(r).toEqual(calculateScenario(toScenarioInput(1234.56, SCENARIO_DEFAULTS)));
  });

  it("clamps out-of-range and non-finite controls", () => {
    expect(
      clampControls({
        withholdingPct: 3,
        settlementLagDays: -4,
        creditRecoveryLagDays: 9999,
        dailyCarryingCostRate: Number.NaN,
      }),
    ).toEqual({
      withholdingPct: 1,
      settlementLagDays: 0,
      creditRecoveryLagDays: 180,
      dailyCarryingCostRate: 0,
    });
  });

  it("parses engine and pt-BR amounts and rejects junk", () => {
    expect(parseBrlAmount("12345.67")).toBe(12345.67);
    expect(parseBrlAmount("12.345,67")).toBe(12345.67);
    expect(parseBrlAmount("R$ 1.000,00")).toBe(1000);
    expect(parseBrlAmount(0)).toBe(0);
    for (const bad of ["", "abc", "-5", "1e3", "1,2,3", null, undefined, -1, Number.NaN]) {
      expect(parseBrlAmount(bad as never), String(bad)).toBeNull();
    }
    expect(evaluateScenario(true, null, SCENARIO_DEFAULTS)!.totalTimingCostBrl).toBe(0);
  });
});

describe("ScenarioLab markup", () => {
  it("renders off by default: disclaimer present, no controls, no amounts", () => {
    const html = render({ taxDueBrl: "12345.67" });
    expect(html).toContain('data-scenario-enabled="false"');
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain(SCENARIO_DISCLAIMER_PT);
    expect(html).toContain(SCENARIO_DISCLAIMER_EN);
    expect(html).toContain(SCENARIO_SHORT_DISCLAIMER_PT);
    expect(html).not.toContain('type="range"');
    expect(html).not.toContain("scenario-lab-results");
    expect(html).not.toContain("R$");
  });

  it("renders vector 1 when a host opts in", () => {
    const html = render({ taxDueBrl: "1000.00", defaultEnabled: true, baseSourceLabel: "Teste" });
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain(SCENARIO_DISCLAIMER_PT);
    expect(html).toContain(SCENARIO_RESULT_CAPTION_PT);
    expect(html.match(/type="range"/g)).toHaveLength(4);
    expect(html).toContain(`data-testid="scenario-withheld">${formatBrl(200)}<`);
    expect(html).toContain(`data-testid="scenario-settlement-cost">${formatBrl(0.5)}<`);
    expect(html).toContain(`data-testid="scenario-recovery-cost">${formatBrl(3)}<`);
    expect(html).toContain(`data-testid="scenario-total">${formatBrl(3.5)}<`);
  });
});

describe("copy boundaries", () => {
  const all = Object.values(copy)
    .flatMap((v) => (typeof v === "string" ? [v] : Object.values(v as Record<string, string>)))
    .join("\n")
    .toLowerCase();

  it("states the required limits", () => {
    expect(SCENARIO_DISCLAIMER_PT).toMatch(/^Cenário hipotético\./);
    expect(SCENARIO_DISCLAIMER_PT).toContain("Não calcula imposto devido");
    expect(SCENARIO_DISCLAIMER_PT).toContain("não afirma que o split payment esteja em vigor");
    expect(SCENARIO_DISCLAIMER_EN).toContain("cash timing only");
    expect(SCENARIO_DISCLAIMER_EN).toContain("does not compute legal tax owed");
    expect(SCENARIO_SHORT_DISCLAIMER_EN).toBe("Hypothetical — cash timing, not legal tax owed.");
  });

  it("contains no forbidden claims", () => {
    for (const banned of [
      "75%",
      "1º de janeiro",
      "jan 1",
      "january",
      "contagem regressiva",
      "countdown",
      "intercept",
      "pix",
      "boleto",
      "cartão",
      "penalidade",
      "penalty",
      "alíquota de",
    ]) {
      expect(all, banned).not.toContain(banned);
    }
  });
});
