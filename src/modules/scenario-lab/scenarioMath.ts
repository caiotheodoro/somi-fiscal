import type { ScenarioInput, ScenarioResult } from "@/lib/types";

/**
 * Hypothetical cash-timing arithmetic only. This is not statutory tax calculation.
 *
 * Exact integer arithmetic (BigInt), rounded ROUND_HALF_EVEN to the centavo, so results
 * match the Python `Decimal.quantize` reference that generates
 * public/data/scenario-vectors.json (scripts/export_static_data.py). The previous
 * float implementation rounded half-centavo ties up (77.77 × 0.50 → 38.89, reference 38.88).
 *
 * Input resolution: amount to the centavo, withholding share to 1e-6, daily rate to 1e-8,
 * lags to whole days. Finer inputs are quantised to that grid before computing.
 * Inputs must be finite and non-negative; anything else throws a RangeError.
 */

const PCT_SCALE = 1_000_000;
const RATE_SCALE = 100_000_000;

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

function scaled(name: string, value: number, scale: number): bigint {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite non-negative number, got ${value}`);
  }
  return BigInt(Math.round(value * scale));
}

/** num / den for non-negative operands, rounded half-to-even. */
function divHalfEven(num: bigint, den: bigint): bigint {
  const q = num / den;
  const twice = (num % den) * TWO;
  if (twice > den) return q + ONE;
  if (twice < den) return q;
  return q % TWO === ZERO ? q : q + ONE;
}

export function calculateScenario(input: ScenarioInput): ScenarioResult {
  const taxCents = scaled("taxDueBrl", input.taxDueBrl, 100);
  const pct = scaled("withholdingPct", input.withholdingPct, PCT_SCALE);
  const daily = scaled("dailyCarryingCostRate", input.dailyCarryingCostRate ?? 0.0005, RATE_SCALE);
  const settlementDays = scaled("settlementLagDays", input.settlementLagDays, 1);
  const recoveryDays = scaled("creditRecoveryLagDays", input.creditRecoveryLagDays, 1);

  // Costs use the already-rounded withheld amount; the total is the plain sum of rounded costs.
  const withheld = divHalfEven(taxCents * pct, BigInt(PCT_SCALE));
  const settlement = divHalfEven(withheld * daily * settlementDays, BigInt(RATE_SCALE));
  const recovery = divHalfEven(withheld * daily * recoveryDays, BigInt(RATE_SCALE));

  const brl = (cents: bigint) => Number(cents) / 100;
  return {
    withheldBrl: brl(withheld),
    settlementFloatCostBrl: brl(settlement),
    creditRecoveryCostBrl: brl(recovery),
    totalTimingCostBrl: brl(settlement + recovery),
  };
}
