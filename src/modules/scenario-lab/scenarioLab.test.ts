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
  SCENARIO_ROUNDING_ENGINE_PT,
  SCENARIO_ROUNDING_NOTE_EN,
  SCENARIO_ROUNDING_NOTE_PT,
  SCENARIO_ROUNDING_STEPS_PT,
  SCENARIO_SHORT_DISCLAIMER_EN,
  SCENARIO_SHORT_DISCLAIMER_PT,
} from "./copy";
import * as copy from "./copy";
import { analyzeScenarioRounding, calculateScenario } from "./scenarioMath";
import {
  SCENARIO_BOUNDS,
  SCENARIO_DEFAULTS,
  SCENARIO_DEFAULT_ENABLED,
  clampControls,
  evaluateScenario,
  evaluateScenarioRounding,
  formatBrl,
  formatBrlHalfCentavo,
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

/**
 * Independent re-derivation for the rounding report. Shares no code with scenarioMath.ts:
 * works on integer strings scaled by hand, with its own rounding switch.
 */
type Mode = "even" | "up";
function refRound(num: bigint, den: bigint, mode: Mode): bigint {
  const q = num / den;
  const r2 = (num - q * den) * BigInt(2);
  if (r2 < den) return q;
  if (r2 > den) return q + BigInt(1);
  if (mode === "up") return q + BigInt(1);
  return q % BigInt(2) === BigInt(0) ? q : q + BigInt(1);
}
/** cents, pct in 1/100, rate in 1/10000, whole days -> [withheld, settlement, recovery, total] in cents. */
function ref(cents: number, pct100: number, rate1e4: number, sd: number, rd: number, mode: Mode) {
  const w = refRound(BigInt(cents) * BigInt(pct100), BigInt(100), mode);
  const s = refRound(w * BigInt(rate1e4) * BigInt(sd), BigInt(10000), mode);
  const r = refRound(w * BigInt(rate1e4) * BigInt(rd), BigInt(10000), mode);
  return [w, s, r, s + r].map(Number);
}
const cents = (r: { withheldBrl: number; settlementFloatCostBrl: number; creditRecoveryCostBrl: number; totalTimingCostBrl: number }) =>
  [r.withheldBrl, r.settlementFloatCostBrl, r.creditRecoveryCostBrl, r.totalTimingCostBrl].map((x) =>
    Math.round(x * 100),
  );
const input = (c: number, pct100: number, rate1e4: number, sd: number, rd: number) => ({
  taxDueBrl: c / 100,
  withholdingPct: pct100 / 100,
  settlementLagDays: sd,
  creditRecoveryLagDays: rd,
  dailyCarryingCostRate: rate1e4 / 10000,
});

describe("rounding disclosure", () => {
  it("reports the committed tie: 77.77 x 0.50 = 38.885 -> 38.88 half-even, 38.89 half-up", () => {
    const v = vectors.find((x) => x.id === "scenario-vector-4")!;
    const rep = analyzeScenarioRounding({
      taxDueBrl: Number(v.input.tax_due_brl),
      withholdingPct: Number(v.input.withholding_pct),
      settlementLagDays: v.input.settlement_lag_days,
      creditRecoveryLagDays: v.input.credit_recovery_lag_days,
      dailyCarryingCostRate: Number(v.input.daily_carrying_cost_rate),
    });
    expect(rep.mode).toBe("half_even");
    expect(rep.ties).toEqual([{ field: "withheldBrl", floorBrl: 38.88, halfEvenBrl: 38.88, halfUpBrl: 38.89 }]);
    expect(rep.halfUp.withheldBrl).toBe(38.89);
    expect(rep.differs).toBe(true);
    expect(rep.maxDiffCents).toBe(1);
    expect(rep.baseSnapped).toBe(false);
    expect(formatBrlHalfCentavo(rep.ties[0].floorBrl)).toBe("R$ 38,885");
  });

  it("flags exactly one committed vector as a tie, and no other vector differs under half-up", () => {
    const flagged = vectors.filter((v) => {
      const rep = analyzeScenarioRounding({
        taxDueBrl: Number(v.input.tax_due_brl),
        withholdingPct: Number(v.input.withholding_pct),
        settlementLagDays: v.input.settlement_lag_days,
        creditRecoveryLagDays: v.input.credit_recovery_lag_days,
        dailyCarryingCostRate: Number(v.input.daily_carrying_cost_rate),
      });
      expect(rep.ties.length > 0 || !rep.differs, v.id).toBe(true);
      return rep.differs;
    });
    expect(flagged.map((v) => v.id)).toEqual(["scenario-vector-4"]);
  });

  it("a tie that already sits on an odd centavo is reported but does not differ", () => {
    // 0.15 x 0.50 = 0.075 -> 0.08 under both conventions.
    const rep = analyzeScenarioRounding(input(15, 50, 0, 0, 0));
    expect(rep.ties).toEqual([{ field: "withheldBrl", floorBrl: 0.07, halfEvenBrl: 0.08, halfUpBrl: 0.08 }]);
    expect(rep.differs).toBe(false);
    expect(rep.maxDiffCents).toBe(0);
  });

  it("detects ties in the cost lines", () => {
    // Base 1.00 at 100% -> withheld 1.00. 1.00 x 0.0005 x 10 days = 0.005 and x 30 days = 0.015: both ties.
    const rep = analyzeScenarioRounding(input(100, 100, 5, 10, 30));
    expect(rep.ties.map((t) => t.field)).toEqual(["settlementFloatCostBrl", "creditRecoveryCostBrl"]);
    expect(rep.ties[0]).toEqual({ field: "settlementFloatCostBrl", floorBrl: 0, halfEvenBrl: 0, halfUpBrl: 0.01 });
    expect(rep.ties[1]).toEqual({ field: "creditRecoveryCostBrl", floorBrl: 0.01, halfEvenBrl: 0.02, halfUpBrl: 0.02 });
    expect(cents(rep.halfUp)).toEqual(ref(100, 100, 5, 10, 30, "up"));
  });

  it("agrees with an independent reference under both conventions, and the stated bounds hold inside the control limits", () => {
    const B = SCENARIO_BOUNDS;
    let seed = 20261130;
    const rnd = (n: number) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed % n;
    };
    const maxPct = Math.round(B.withholdingPct.max * 100);
    const maxRate = Math.round(B.dailyCarryingCostRate.max * 10000);
    let differing = 0;
    let withTie = 0;
    let maxLine = 0;
    let maxTotal = 0;
    const N = 60000;
    for (let i = 0; i < N; i++) {
      const args = [
        rnd(10_000_000),
        rnd(maxPct + 1),
        rnd(maxRate + 1),
        rnd(B.settlementLagDays.max + 1),
        rnd(B.creditRecoveryLagDays.max + 1),
      ] as const;
      const inp = input(...args);
      const even = ref(...args, "even");
      const up = ref(...args, "up");
      const rep = analyzeScenarioRounding(inp);
      expect(cents(calculateScenario(inp)), JSON.stringify(args)).toEqual(even);
      expect(cents(rep.halfUp), JSON.stringify(args)).toEqual(up);
      const diffs = even.map((e, k) => up[k] - e);
      expect(Math.min(...diffs), JSON.stringify(args)).toBeGreaterThanOrEqual(0);
      expect(rep.maxDiffCents).toBe(Math.max(...diffs));
      expect(rep.differs).toBe(Math.max(...diffs) > 0);
      // No tie anywhere means the two conventions cannot disagree.
      if (rep.ties.length === 0) expect(rep.differs, JSON.stringify(args)).toBe(false);
      if (rep.differs) differing++;
      if (rep.ties.length) withTie++;
      maxLine = Math.max(maxLine, diffs[0], diffs[1], diffs[2]);
      maxTotal = Math.max(maxTotal, diffs[3]);
    }
    // Bounds quoted in SCENARIO_ROUNDING_NOTE_PT / _EN.
    expect(maxLine).toBeLessThanOrEqual(1);
    expect(maxTotal).toBeLessThanOrEqual(2);
    expect(differing).toBeGreaterThan(0);
    console.info(
      `[scenario-rounding] N=${N} with_tie=${withTie} differing=${differing} max_line_diff_cents=${maxLine} max_total_diff_cents=${maxTotal}`,
    );
  });

  it("reaches the 2-centavo total bound on a constructed case", () => {
    // The 2-centavo total needs both cost lines to differ at once. Search the grid for such a case
    // with the independent reference instead of assuming one, then check the report agrees.
    let found: number[] | null = null;
    outer: for (let c = 1; c <= 400 && !found; c++) {
      for (let sd = 0; sd <= 60; sd++) {
        for (let rd = 0; rd <= 180; rd++) {
          const e = ref(c * 100, 100, 5, sd, rd, "even");
          const u = ref(c * 100, 100, 5, sd, rd, "up");
          if (u[3] - e[3] === 2) {
            found = [c * 100, 100, 5, sd, rd];
            break outer;
          }
        }
      }
    }
    expect(found).not.toBeNull();
    const [c, p, r, sd, rd] = found!;
    expect(analyzeScenarioRounding(input(c, p, r, sd, rd)).maxDiffCents).toBe(2);
  });

  it("reports a sub-centavo base as snapped and says which amount was used", () => {
    const rep = evaluateScenarioRounding(true, 10.005, SCENARIO_DEFAULTS)!;
    expect(rep.baseSnapped).toBe(true);
    expect([10, 10.01]).toContain(rep.baseUsedBrl);
    expect(evaluateScenarioRounding(true, 10.01, SCENARIO_DEFAULTS)!.baseSnapped).toBe(false);
  });

  it("reports nothing while off or with an invalid base", () => {
    expect(evaluateScenarioRounding(false, 77.77, SCENARIO_DEFAULTS)).toBeNull();
    expect(evaluateScenarioRounding(true, null, SCENARIO_DEFAULTS)).toBeNull();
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
    expect(html).not.toContain(copy.SCENARIO_COPY.resultsTitle);
    expect(html).not.toContain("R$");
    // The rounding limitation is stated before opting in; diagnostics are not.
    expect(html).toContain(SCENARIO_ROUNDING_NOTE_PT);
    expect(html).toContain(SCENARIO_ROUNDING_NOTE_EN);
    expect(html).not.toContain("scenario-rounding\"");
    expect(html).not.toContain("scenario-tie-mark");
  });

  it("renders vector 1 when a host opts in", () => {
    const html = render({ taxDueBrl: "1000.00", defaultEnabled: true, baseSourceLabel: "Teste" });
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain(SCENARIO_DISCLAIMER_PT);
    expect(html).toContain(SCENARIO_RESULT_CAPTION_PT);
    expect(html).toContain(copy.SCENARIO_COPY.controlsTitle);
    expect(html).toContain(copy.SCENARIO_COPY.resultsTitle);
    expect(html).toContain('data-testid="scenario-lab-notes"');
    expect(html.match(/type="range"/g)).toHaveLength(4);
    expect(html).toContain(`data-testid="scenario-withheld">${formatBrl(200)}<`);
    expect(html).toContain(`data-testid="scenario-settlement-cost">${formatBrl(0.5)}<`);
    expect(html).toContain(`data-testid="scenario-recovery-cost">${formatBrl(3)}<`);
    expect(html).toContain(`data-testid="scenario-total">${formatBrl(3.5)}<`);
    // No tie here: the panel says so and shows no comparison table.
    expect(html).toContain(SCENARIO_ROUNDING_NOTE_PT);
    expect(html).toContain(SCENARIO_ROUNDING_STEPS_PT);
    expect(html).toContain(SCENARIO_ROUNDING_ENGINE_PT);
    expect(html).toContain('data-rounding-differs="false"');
    expect(html).toContain('data-rounding-ties="0"');
    expect(html).toContain(copy.SCENARIO_COPY.roundingSame);
    expect(html).not.toContain("<table");
    expect(html).not.toContain("scenario-tie-mark");
  });

  it("shows both conventions when the scenario hits a half-centavo tie", () => {
    // Static markup can only use the default controls (20%, 5 and 30 days, 0.0005 a day).
    // Base 15.00 -> withheld 3.00 (exact) -> settlement 0.0075 (no tie) -> recovery 0.045 (tie):
    // 0.04 half-even, 0.05 half-up. Total 0.05 against 0.06.
    const html = render({ taxDueBrl: "15.00", defaultEnabled: true });
    expect(html).toContain('data-rounding-differs="true"');
    expect(html).toContain('data-rounding-ties="1"');
    expect(html.match(/scenario-tie-mark/g)).toHaveLength(1);
    expect(html).toContain("Empate de meio centavo em custo de recuperação: valor exato R$ 0,045.");
    expect(html).toContain("Meio para o par: R$ 0,04.");
    expect(html).toContain("cima: R$ 0,05.");
    expect(html).toContain(`data-testid="scenario-recovery-cost">${formatBrl(0.04)}<`);
    expect(html).toContain("<table");
    expect(html).toContain(copy.SCENARIO_COPY.roundingNeither);
    expect(html).toContain("Maior diferença entre as duas convenções: 1 centavo.");
  });

  it("says which base was used when the host passes a sub-centavo amount", () => {
    const html = render({ taxDueBrl: "100.004", defaultEnabled: true });
    expect(html).toContain("scenario-base-snapped");
    expect(html).toContain("O cálculo usa R$ 100,00, ajustado ao centavo antes de qualquer conta.");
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

  it("states the rounding limits without calling either convention law", () => {
    expect(SCENARIO_ROUNDING_NOTE_PT).toContain("half-even");
    expect(SCENARIO_ROUNDING_NOTE_PT).toContain("half-up");
    expect(SCENARIO_ROUNDING_NOTE_PT).toContain("não uma regra legal de arredondamento");
    expect(SCENARIO_ROUNDING_NOTE_PT).toContain("até 1 centavo por linha e até 2 centavos no total");
    expect(SCENARIO_ROUNDING_NOTE_EN).toContain("not a legal rounding rule");
    expect(SCENARIO_ROUNDING_NOTE_EN).toContain("up to 1 centavo per line and up to 2 centavos in the total");
    expect(SCENARIO_ROUNDING_ENGINE_PT).toContain("não serve para conferir centavos de imposto");
    expect(all).not.toContain("!");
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
