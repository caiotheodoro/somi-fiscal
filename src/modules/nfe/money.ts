/**
 * Exact decimal-string helpers. No binary floats touch money or rates here.
 * These only validate, add and re-scale values DECLARED in the document; they
 * never apply a tax rate to a base.
 */

/** Integer part capped at 13 digits, the widest amount type of the NF-e layout (13v2). */
const MONEY = /^[0-9]{1,13}(?:\.[0-9]{1,2})?$/;
const DECIMAL = /^[0-9]{1,13}(?:\.[0-9]{1,10})?$/;

export function isDecimal(v: string): boolean {
  return DECIMAL.test(v);
}

/** Decimal string with at most 2 fraction digits → integer centavos, else null. */
export function toCentavos(v: string | null | undefined): bigint | null {
  if (v === null || v === undefined || !MONEY.test(v)) return null;
  const [int, frac = ""] = v.split(".");
  return BigInt(int) * BigInt(100) + BigInt((frac + "00").slice(0, 2));
}

export function fromCentavos(c: bigint): string {
  const neg = c < BigInt(0);
  const abs = (neg ? -c : c).toString().padStart(3, "0");
  return `${neg ? "-" : ""}${abs.slice(0, -2)}.${abs.slice(-2)}`;
}

/** Sums centavo values; null when any addend is missing or not a 2-decimal amount. */
export function sumCentavos(values: (string | null | undefined)[]): bigint | null {
  let total = BigInt(0);
  for (const v of values) {
    const c = toCentavos(v);
    if (c === null) return null;
    total += c;
  }
  return total;
}

/**
 * Percent as declared ("18.00", "9.75", "1.65") → exact fraction string
 * ("0.18", "0.0975", "0.0165"). Pure decimal-point shift; at least 2 decimals kept.
 */
export function percentToFraction(pct: string | null | undefined): string | null {
  if (pct === null || pct === undefined || !DECIMAL.test(pct)) return null;
  const [int, frac = ""] = pct.split(".");
  const digits = int.padStart(3, "0") + frac;
  const point = digits.length - (2 + frac.length);
  const intPart = digits.slice(0, point).replace(/^0+(?=[0-9])/, "");
  let fracPart = digits.slice(point).replace(/0+$/, "");
  if (fracPart.length < 2) fracPart = fracPart.padEnd(2, "0");
  return `${intPart}.${fracPart}`;
}
