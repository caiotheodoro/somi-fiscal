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
 *
 * Rounding limits (disclosed in the UI, see copy.ts):
 *  - half-even is this lab's convention, chosen to match the committed vectors. It is not
 *    presented as a legal rounding rule. `analyzeScenarioRounding` recomputes the same
 *    pipeline under half-up so the UI can show where the two disagree.
 *  - each line is rounded once; costs start from the already-rounded withheld amount and the
 *    total is the sum of rounded costs, so it can differ from a single rounding of the
 *    unrounded sum.
 *  - a base amount finer than one centavo is snapped to the centavo grid by `Math.round`
 *    on a double before any exact arithmetic; that snap is not half-even.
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

/** num / den for non-negative operands, rounded half-up (ties away from zero). */
function divHalfUp(num: bigint, den: bigint): bigint {
  const q = num / den;
  return (num % den) * TWO >= den ? q + ONE : q;
}

const isHalfTie = (num: bigint, den: bigint) => (num % den) * TWO === den;

type Grid = {
  taxCents: bigint;
  pct: bigint;
  daily: bigint;
  settlementDays: bigint;
  recoveryDays: bigint;
};

function toGrid(input: ScenarioInput): Grid {
  return {
    taxCents: scaled("taxDueBrl", input.taxDueBrl, 100),
    pct: scaled("withholdingPct", input.withholdingPct, PCT_SCALE),
    daily: scaled("dailyCarryingCostRate", input.dailyCarryingCostRate ?? 0.0005, RATE_SCALE),
    settlementDays: scaled("settlementLagDays", input.settlementLagDays, 1),
    recoveryDays: scaled("creditRecoveryLagDays", input.creditRecoveryLagDays, 1),
  };
}

type Cents = { withheld: bigint; settlement: bigint; recovery: bigint; total: bigint };

function pipeline(g: Grid, div: (num: bigint, den: bigint) => bigint): Cents {
  // Costs use the already-rounded withheld amount; the total is the plain sum of rounded costs.
  const withheld = div(g.taxCents * g.pct, BigInt(PCT_SCALE));
  const settlement = div(withheld * g.daily * g.settlementDays, BigInt(RATE_SCALE));
  const recovery = div(withheld * g.daily * g.recoveryDays, BigInt(RATE_SCALE));
  return { withheld, settlement, recovery, total: settlement + recovery };
}

const brl = (cents: bigint) => Number(cents) / 100;

const toResult = (c: Cents): ScenarioResult => ({
  withheldBrl: brl(c.withheld),
  settlementFloatCostBrl: brl(c.settlement),
  creditRecoveryCostBrl: brl(c.recovery),
  totalTimingCostBrl: brl(c.total),
});

export function calculateScenario(input: ScenarioInput): ScenarioResult {
  return toResult(pipeline(toGrid(input), divHalfEven));
}

export type ScenarioRoundedField = "withheldBrl" | "settlementFloatCostBrl" | "creditRecoveryCostBrl";

/** One exact half-centavo tie met by the half-even pipeline. */
export type ScenarioRoundingTie = {
  field: ScenarioRoundedField;
  /** Whole centavos below the tie, in BRL: the exact value is this plus half a centavo. */
  floorBrl: number;
  halfEvenBrl: number;
  /** Half-up rounding of the same exact value (always floorBrl + 0.01). */
  halfUpBrl: number;
};

export type ScenarioRoundingReport = {
  /** Convention used by `calculateScenario`. */
  mode: "half_even";
  /** Exact half-centavo ties in the half-even pipeline, in computation order. */
  ties: ScenarioRoundingTie[];
  /** The whole pipeline recomputed with half-up at every step (not only at the ties). */
  halfUp: ScenarioResult;
  /** Whether any of the four amounts differs between the two conventions. */
  differs: boolean;
  /** Largest absolute difference, in whole centavos, across the four amounts. */
  maxDiffCents: number;
  /** Base amount actually used, after snapping to the centavo grid. */
  baseUsedBrl: number;
  /** True when the base passed in was not already a whole number of centavos. */
  baseSnapped: boolean;
};

/**
 * Rounding diagnostics for one scenario. Same inputs, same grid and same exact integer
 * arithmetic as `calculateScenario`; nothing here is a tax rule or a legal rounding rule.
 */
export function analyzeScenarioRounding(input: ScenarioInput): ScenarioRoundingReport {
  const g = toGrid(input);
  const even = pipeline(g, divHalfEven);
  const up = pipeline(g, divHalfUp);

  const ties: ScenarioRoundingTie[] = [];
  const check = (field: ScenarioRoundedField, num: bigint, den: bigint, rounded: bigint) => {
    if (!isHalfTie(num, den)) return;
    const floor = num / den;
    ties.push({ field, floorBrl: brl(floor), halfEvenBrl: brl(rounded), halfUpBrl: brl(floor + ONE) });
  };
  check("withheldBrl", g.taxCents * g.pct, BigInt(PCT_SCALE), even.withheld);
  check("settlementFloatCostBrl", even.withheld * g.daily * g.settlementDays, BigInt(RATE_SCALE), even.settlement);
  check("creditRecoveryCostBrl", even.withheld * g.daily * g.recoveryDays, BigInt(RATE_SCALE), even.recovery);

  const abs = (n: bigint) => (n < ZERO ? -n : n);
  let max = ZERO;
  for (const k of ["withheld", "settlement", "recovery", "total"] as const) {
    const d = abs(up[k] - even[k]);
    if (d > max) max = d;
  }

  const baseUsedBrl = brl(g.taxCents);
  return {
    mode: "half_even",
    ties,
    halfUp: toResult(up),
    differs: max > ZERO,
    maxDiffCents: Number(max),
    baseUsedBrl,
    baseSnapped: baseUsedBrl !== input.taxDueBrl,
  };
}
