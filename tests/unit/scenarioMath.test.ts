/**
 * Independent cross-check of Scenario Lab cash-timing arithmetic.
 *
 * Scope: HYPOTHETICAL cash-timing arithmetic only. Nothing here is statutory tax
 * calculation, and nothing here asserts that split payment is in force. contabench
 * remains the only tax engine; this file is a verification oracle, not an engine.
 *
 * Three implementations are compared:
 *   A. the Python `Decimal` generator (scripts/export_static_data.py), observed only
 *      through its frozen output public/data/scenario-vectors.json;
 *   B. the oracle below: exact BigInt rationals over the decimal *strings*, sharing
 *      no code and no number representation with A or C;
 *   C. production src/modules/scenario-lab/scenarioMath.ts (IEEE-754 doubles).
 *
 * Reference rounding is ROUND_HALF_EVEN, because A calls Decimal.quantize() with the
 * default context. See validation/scenario-crosscheck.md.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { calculateScenario } from "../../src/modules/scenario-lab/scenarioMath";

// ---------------------------------------------------------------------------
// Artifact loading (raw bytes, so the hash check covers exactly what we parse)
// ---------------------------------------------------------------------------

const dataPath = (name: string) => fileURLToPath(new URL(`../../public/data/${name}`, import.meta.url));

type VectorInput = {
  tax_due_brl: string;
  withholding_pct: string;
  settlement_lag_days: number;
  credit_recovery_lag_days: number;
  daily_carrying_cost_rate: string;
};
type VectorExpected = {
  withheld_brl: string;
  settlement_float_cost_brl: string;
  credit_recovery_cost_brl: string;
  total_timing_cost_brl: string;
};
type Vector = { id: string; input: VectorInput; expected: VectorExpected };
type VectorFile = { schema_version: string; warning: string; vectors: Vector[] };

const vectorBytes = readFileSync(dataPath("scenario-vectors.json"));
const vectorFile = JSON.parse(vectorBytes.toString("utf-8")) as VectorFile;
const vectors = vectorFile.vectors;

// ---------------------------------------------------------------------------
// Oracle B: exact rational arithmetic on decimal strings
// ---------------------------------------------------------------------------

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const TEN = BigInt(10);
const HUNDRED = BigInt(100);

/** Non-negative exact rational num/den, den > 0. */
type Rat = { num: bigint; den: bigint };

function parseDecimal(text: string): Rat {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(text);
  if (!m) throw new Error(`not a plain non-negative decimal: ${JSON.stringify(text)}`);
  const frac = m[2] ?? "";
  return { num: BigInt(m[1] + frac), den: TEN ** BigInt(frac.length) };
}

const mul = (a: Rat, b: Rat): Rat => ({ num: a.num * b.num, den: a.den * b.den });
const int = (n: number): Rat => {
  if (!Number.isInteger(n) || n < 0) throw new Error(`not a non-negative integer: ${n}`);
  return { num: BigInt(n), den: ONE };
};

type Rounding = "half_even" | "half_up" | "half_down" | "floor" | "ceil";

/** Round a non-negative rational to whole centavos. */
function toCents(x: Rat, mode: Rounding): bigint {
  const scaled = x.num * HUNDRED;
  const q = scaled / x.den;
  const r = scaled % x.den;
  if (r === ZERO) return q;
  const twice = r * TWO;
  switch (mode) {
    case "floor":
      return q;
    case "ceil":
      return q + ONE;
    case "half_up":
      return twice >= x.den ? q + ONE : q;
    case "half_down":
      return twice > x.den ? q + ONE : q;
    case "half_even":
      if (twice > x.den) return q + ONE;
      if (twice < x.den) return q;
      return q % TWO === ZERO ? q : q + ONE;
  }
}

const centsRat = (c: bigint): Rat => ({ num: c, den: HUNDRED });

function fmt(c: bigint): string {
  const whole = c / HUNDRED;
  const frac = (c % HUNDRED).toString().padStart(2, "0");
  return `${whole}.${frac}`;
}

function oracle(input: VectorInput, mode: Rounding = "half_even"): VectorExpected {
  const withheld = toCents(mul(parseDecimal(input.tax_due_brl), parseDecimal(input.withholding_pct)), mode);
  const daily = parseDecimal(input.daily_carrying_cost_rate);
  // Costs are computed from the *rounded* withheld amount, then each rounded once;
  // the total is the sum of the two rounded costs (never re-rounded).
  const settlement = toCents(mul(mul(centsRat(withheld), daily), int(input.settlement_lag_days)), mode);
  const recovery = toCents(mul(mul(centsRat(withheld), daily), int(input.credit_recovery_lag_days)), mode);
  return {
    withheld_brl: fmt(withheld),
    settlement_float_cost_brl: fmt(settlement),
    credit_recovery_cost_brl: fmt(recovery),
    total_timing_cost_brl: fmt(settlement + recovery),
  };
}

const FIELDS = [
  "withheld_brl",
  "settlement_float_cost_brl",
  "credit_recovery_cost_brl",
  "total_timing_cost_brl",
] as const;

/** Field-wise equality (independent of JSON key order). */
const same = (a: VectorExpected, b: VectorExpected) => FIELDS.every((f) => a[f] === b[f]);

/** Is tax*pct, or either cost, an exact half-centavo tie? (where rounding modes differ) */
function tieFields(input: VectorInput): string[] {
  const isTie = (x: Rat) => ((x.num * HUNDRED) % x.den) * TWO === x.den;
  const out: string[] = [];
  const product = mul(parseDecimal(input.tax_due_brl), parseDecimal(input.withholding_pct));
  if (isTie(product)) out.push("withheld_brl");
  const w = centsRat(toCents(product, "half_even"));
  const daily = parseDecimal(input.daily_carrying_cost_rate);
  if (isTie(mul(mul(w, daily), int(input.settlement_lag_days)))) out.push("settlement_float_cost_brl");
  if (isTie(mul(mul(w, daily), int(input.credit_recovery_lag_days)))) out.push("credit_recovery_cost_brl");
  return out;
}

// ---------------------------------------------------------------------------
// Adapter for production implementation C
// ---------------------------------------------------------------------------

function production(input: VectorInput): VectorExpected {
  const r = calculateScenario({
    taxDueBrl: Number(input.tax_due_brl),
    withholdingPct: Number(input.withholding_pct),
    settlementLagDays: input.settlement_lag_days,
    creditRecoveryLagDays: input.credit_recovery_lag_days,
    dailyCarryingCostRate: Number(input.daily_carrying_cost_rate),
  });
  return {
    withheld_brl: r.withheldBrl.toFixed(2),
    settlement_float_cost_brl: r.settlementFloatCostBrl.toFixed(2),
    credit_recovery_cost_brl: r.creditRecoveryCostBrl.toFixed(2),
    total_timing_cost_brl: r.totalTimingCostBrl.toFixed(2),
  };
}

/** Deterministic PRNG (mulberry32) so sweeps are reproducible without a seed flag. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInput(rand: () => number): VectorInput {
  const taxCents = Math.floor(rand() * 10_000_000); // 0.00 .. 99,999.99
  const pctHundredths = Math.floor(rand() * 101); // 0.00 .. 1.00
  return {
    tax_due_brl: `${Math.floor(taxCents / 100)}.${String(taxCents % 100).padStart(2, "0")}`,
    withholding_pct: `${Math.floor(pctHundredths / 100)}.${String(pctHundredths % 100).padStart(2, "0")}`,
    settlement_lag_days: Math.floor(rand() * 61),
    credit_recovery_lag_days: Math.floor(rand() * 121),
    daily_carrying_cost_rate: "0.0005",
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("scenario-vectors.json artifact integrity", () => {
  it("matches the sha256 recorded in artifact-manifest.json", () => {
    const manifest = JSON.parse(readFileSync(dataPath("artifact-manifest.json"), "utf-8")) as {
      artifacts: Record<string, { sha256: string }>;
    };
    const actual = createHash("sha256").update(vectorBytes).digest("hex");
    expect(actual).toBe(manifest.artifacts["scenario-vectors.json"].sha256);
  });

  it("has the expected shape: string money, integer day counts", () => {
    expect(vectorFile.schema_version).toBe("1.0.0");
    expect(vectors.length).toBeGreaterThanOrEqual(5);
    expect(new Set(vectors.map((v) => v.id)).size).toBe(vectors.length);
    const money = /^\d+\.\d{2}$/;
    for (const v of vectors) {
      expect(v.input.tax_due_brl, v.id).toMatch(money);
      expect(v.input.withholding_pct, v.id).toMatch(/^\d+\.\d+$/);
      expect(v.input.daily_carrying_cost_rate, v.id).toMatch(/^\d+\.\d+$/);
      expect(Number.isInteger(v.input.settlement_lag_days) && v.input.settlement_lag_days >= 0, v.id).toBe(true);
      expect(Number.isInteger(v.input.credit_recovery_lag_days) && v.input.credit_recovery_lag_days >= 0, v.id).toBe(true);
      for (const value of Object.values(v.expected)) expect(value, v.id).toMatch(money);
    }
  });

  it("is labelled hypothetical and does not assert split payment is in force", () => {
    expect(vectorFile.warning).toMatch(/hypothetical/i);
    expect(vectorFile.warning).toMatch(/not a statement that split payment is in force/i);
  });
});

describe("independent exact oracle (B) vs Python Decimal artifact (A)", () => {
  it.each(vectors.map((v) => [v.id, v] as const))("%s reproduces under ROUND_HALF_EVEN", (_id, v) => {
    expect(oracle(v.input, "half_even")).toEqual(v.expected);
  });

  it("total is the plain sum of the two rounded costs, in exact centavos", () => {
    for (const v of vectors) {
      const c = (s: string) => parseDecimal(s).num; // 2dp strings -> centavos
      expect(c(v.expected.settlement_float_cost_brl) + c(v.expected.credit_recovery_cost_brl), v.id).toBe(
        c(v.expected.total_timing_cost_brl),
      );
    }
  });

  it("respects boundary identities: 0% withholds nothing, 100% withholds the full amount", () => {
    for (const v of vectors) {
      const pct = parseDecimal(v.input.withholding_pct);
      if (pct.num === ZERO) {
        expect(v.expected, v.id).toEqual({
          withheld_brl: "0.00",
          settlement_float_cost_brl: "0.00",
          credit_recovery_cost_brl: "0.00",
          total_timing_cost_brl: "0.00",
        });
      }
      if (pct.num === pct.den) expect(v.expected.withheld_brl, v.id).toBe(v.input.tax_due_brl);
      expect(parseDecimal(v.expected.withheld_brl).num <= parseDecimal(v.input.tax_due_brl).num, v.id).toBe(true);
    }
  });

  it("pins what the vectors do and do not discriminate about rounding", () => {
    const failing = (mode: Rounding) => vectors.filter((v) => !same(oracle(v.input, mode), v.expected)).map((v) => v.id);

    // Truncation and ceiling are ruled out by the artifact.
    expect(failing("floor").length).toBeGreaterThan(0);
    expect(failing("ceil").length).toBeGreaterThan(0);
    // Half-up is ruled out, and only by the single half-centavo tie (77.77 x 0.50 = 38.885).
    expect(failing("half_up")).toEqual(["scenario-vector-4"]);
    expect(failing("half_even")).toEqual([]);
    // KNOWN COVERAGE GAP: the only tie rounds toward an even centavo that is also the lower one,
    // so the artifact cannot tell half-even from half-down. Generator source settles it (half-even).
    expect(failing("half_down")).toEqual([]);
    expect(vectors.flatMap((v) => tieFields(v.input).map((f) => `${v.id}:${f}`))).toEqual([
      "scenario-vector-4:withheld_brl",
    ]);
  });
});

describe("production scenarioMath.ts (C) vs artifact (A) and oracle (B)", () => {
  it.each(vectors.map((v) => [v.id, v] as const))("%s matches the artifact to the centavo", (_id, v) => {
    expect(production(v.input)).toEqual(v.expected);
  });

  it("agrees with the exact half-even oracle on a seeded sweep of 5000 two-decimal inputs", () => {
    const rand = mulberry32(20250116);
    const mismatches: string[] = [];
    const N = 5000;
    for (let i = 0; i < N; i++) {
      const input = randomInput(rand);
      const want = oracle(input, "half_even");
      const got = production(input);
      if (!same(want, got)) {
        mismatches.push(`${JSON.stringify(input)} want=${JSON.stringify(want)} got=${JSON.stringify(got)}`);
      }
    }
    expect(mismatches.slice(0, 5), `${mismatches.length}/${N} sweep inputs diverge`).toEqual([]);
  });

  it("agrees with the oracle on constructed half-centavo ties (odd centavos x 0.50)", () => {
    const mismatches: string[] = [];
    for (let cents = 1; cents <= 1999; cents += 2) {
      const input: VectorInput = {
        tax_due_brl: `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`,
        withholding_pct: "0.50",
        settlement_lag_days: 0,
        credit_recovery_lag_days: 0,
        daily_carrying_cost_rate: "0.0005",
      };
      const want = oracle(input, "half_even").withheld_brl;
      const got = production(input).withheld_brl;
      if (want !== got) mismatches.push(`${input.tax_due_brl} x 0.50: want ${want}, got ${got}`);
    }
    expect(mismatches.slice(0, 5), `${mismatches.length}/1000 tie inputs diverge`).toEqual([]);
  });
});
