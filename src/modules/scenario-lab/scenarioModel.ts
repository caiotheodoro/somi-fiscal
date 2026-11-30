import type { ScenarioInput, ScenarioResult } from "@/lib/types";
import {
  analyzeScenarioRounding,
  calculateScenario,
  type ScenarioRoundingReport,
} from "./scenarioMath";

/**
 * UI state model for the Scenario Lab. No tax rule lives here: the only arithmetic is
 * delegated to `calculateScenario` (hypothetical cash timing). Helpers below only
 * parse, clamp and format user-chosen parameters.
 */

export type ScenarioControls = {
  /** 0..1 share of the base amount hypothetically withheld at payment. */
  withholdingPct: number;
  /** Whole days. */
  settlementLagDays: number;
  /** Whole days. */
  creditRecoveryLagDays: number;
  /** Daily carrying-cost rate as a fraction (0.0005 = 0,05% a.d.). User assumption. */
  dailyCarryingCostRate: number;
};

export const SCENARIO_BOUNDS = {
  withholdingPct: { min: 0, max: 1, step: 0.01 },
  settlementLagDays: { min: 0, max: 60, step: 1 },
  creditRecoveryLagDays: { min: 0, max: 180, step: 1 },
  dailyCarryingCostRate: { min: 0, max: 0.002, step: 0.0001 },
} as const;

/**
 * Neutral starting point shown only after the user turns the lab on.
 * The carrying-cost default mirrors `calculateScenario`'s own default (0.0005).
 * These are illustrative slider positions, not estimates of any real regime.
 */
export const SCENARIO_DEFAULTS: ScenarioControls = {
  withholdingPct: 0.2,
  settlementLagDays: 5,
  creditRecoveryLagDays: 30,
  dailyCarryingCostRate: 0.0005,
};

/** The lab is off unless the host explicitly opts in. */
export const SCENARIO_DEFAULT_ENABLED = false;

/** Base amount used when the host passes none; clearly labelled illustrative in the UI. */
export const SCENARIO_ILLUSTRATIVE_BASE_BRL = 1000;

const ZERO_RESULT: ScenarioResult = {
  withheldBrl: 0,
  settlementFloatCostBrl: 0,
  creditRecoveryCostBrl: 0,
  totalTimingCostBrl: 0,
};

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function clampControls(c: ScenarioControls): ScenarioControls {
  const b = SCENARIO_BOUNDS;
  return {
    withholdingPct:
      Math.round(clamp(c.withholdingPct, b.withholdingPct.min, b.withholdingPct.max) * 100) / 100,
    settlementLagDays: Math.round(
      clamp(c.settlementLagDays, b.settlementLagDays.min, b.settlementLagDays.max),
    ),
    creditRecoveryLagDays: Math.round(
      clamp(c.creditRecoveryLagDays, b.creditRecoveryLagDays.min, b.creditRecoveryLagDays.max),
    ),
    dailyCarryingCostRate:
      Math.round(
        clamp(c.dailyCarryingCostRate, b.dailyCarryingCostRate.min, b.dailyCarryingCostRate.max) *
          10000,
      ) / 10000,
  };
}

/**
 * Parse a BRL amount. Accepts numbers, engine decimal strings ("12345.67") and
 * pt-BR typed input ("12.345,67", "R$ 1.000,00"). Returns null when not a
 * finite non-negative amount — never guesses.
 */
export function parseBrlAmount(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) && value >= 0 ? value : null;
  let s = value.trim().replace(/^R\$\s*/i, "").replace(/\s/g, "");
  if (s === "") return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function toScenarioInput(baseBrl: number, controls: ScenarioControls): ScenarioInput {
  const c = clampControls(controls);
  return {
    taxDueBrl: baseBrl,
    withholdingPct: c.withholdingPct,
    settlementLagDays: c.settlementLagDays,
    creditRecoveryLagDays: c.creditRecoveryLagDays,
    dailyCarryingCostRate: c.dailyCarryingCostRate,
  };
}

/**
 * Result for the current UI state. Returns null when the lab is off, so a disabled
 * lab can never leak a number into the page. Invalid base amounts yield zeros.
 */
export function evaluateScenario(
  enabled: boolean,
  baseBrl: number | null,
  controls: ScenarioControls,
): ScenarioResult | null {
  if (!enabled) return null;
  if (baseBrl === null || !Number.isFinite(baseBrl) || baseBrl < 0) return { ...ZERO_RESULT };
  return calculateScenario(toScenarioInput(baseBrl, controls));
}

/**
 * Rounding diagnostics for the current UI state: half-centavo ties, the same scenario under
 * half-up, and whether the base was snapped to the centavo grid. Null when the lab is off
 * or the base is not a valid amount, so nothing is reported for a scenario that is not shown.
 */
export function evaluateScenarioRounding(
  enabled: boolean,
  baseBrl: number | null,
  controls: ScenarioControls,
): ScenarioRoundingReport | null {
  if (!enabled) return null;
  if (baseBrl === null || !Number.isFinite(baseBrl) || baseBrl < 0) return null;
  return analyzeScenarioRounding(toScenarioInput(baseBrl, controls));
}

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBrl(n: number): string {
  // Normalise the non-breaking space so text matching is stable across ICU versions.
  return BRL.format(n).replace(/\u00a0/g, " ");
}

/** A value exactly half a centavo above `floorBrl`, with three decimals: 38.88 -> "R$ 38,885". */
export function formatBrlHalfCentavo(floorBrl: number): string {
  return `${formatBrl(floorBrl)}5`;
}

export function formatCentavos(n: number): string {
  return `${n} ${n === 1 ? "centavo" : "centavos"}`;
}

export function formatPct(fraction: number, digits = 0): string {
  return `${(fraction * 100).toFixed(digits).replace(".", ",")}%`;
}

export function formatDays(n: number): string {
  return `${n} ${n === 1 ? "dia" : "dias"}`;
}

/** Share of the base amount represented by the total timing cost; null when base is 0. */
export function shareOfBase(result: ScenarioResult, baseBrl: number | null): number | null {
  if (!baseBrl || baseBrl <= 0) return null;
  return result.totalTimingCostBrl / baseBrl;
}
