import type { DuelExample, DuelReplay, DuelSide } from "@/lib/types";

/**
 * Display-only helpers for the recorded model-vs-engine duel.
 *
 * Nothing here computes tax. Engine truth and model predictions are read from
 * the generated replay artifact (public/data/duel-replay.json); the only
 * arithmetic is an exact integer-centavo subtraction used to cross-check the
 * recorded `error_brl` and to format money without binary floats.
 */

export type ArmKey = "closed_book" | "oracle_statute";

export const ARM_KEYS: readonly ArmKey[] = ["closed_book", "oracle_statute"];

/** Status string the exporter writes for recorded (non-live) runs. */
export const RECORDED_REPLAY_STATUS = "real_recorded_replay_runs_not_live";

/**
 * `exact` is the strict metric: zero centavos of error. `within_tolerance` is a
 * non-zero error no larger than the tolerance the artifact declares; it only
 * exists when the artifact carries a tolerance. It is never folded into `exact`.
 */
export type Verdict = "exact" | "within_tolerance" | "off" | "abstained" | "unparseable" | "no_prediction";

const DECIMAL_RE = /^([+-]?)(\d+)(?:\.(\d{1,2}))?$/;

/**
 * Parse a decimal string ("1234.5", "-0.01") into integer centavos.
 * Returns null when the value is absent, malformed, has more than two decimal
 * places, or would not be an exactly representable integer.
 */
export function parseCentavos(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const m = DECIMAL_RE.exec(value.trim());
  if (!m) return null;
  const cents = Number(m[2]) * 100 + Number((m[3] ?? "").padEnd(2, "0"));
  if (!Number.isSafeInteger(cents)) return null;
  return m[1] === "-" && cents !== 0 ? -cents : cents;
}

/** Format integer centavos as pt-BR currency without Intl or floats. */
export function formatCentavos(cents: number, opts: { signed?: boolean } = {}): string {
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const frac = (abs % 100).toString().padStart(2, "0");
  const sign = cents < 0 ? "\u2212" : opts.signed && cents > 0 ? "+" : "";
  return `${sign}R$\u00a0${whole},${frac}`;
}

/** Format a decimal string as BRL; falls back to the raw string if it is not centavo-exact. */
export function formatBrl(value: unknown, opts: { signed?: boolean } = {}): string {
  const cents = parseCentavos(value);
  if (cents !== null) return formatCentavos(cents, opts);
  if (value === null || value === undefined || value === "") return "\u2014";
  return String(value);
}

/**
 * The scalar the duel is scored on. Mirrors scripts/export_static_data.py:
 * `primary_tax_brl`, falling back to `net_cash_payable_brl`.
 */
export function truthTaxBrl(example: Pick<DuelExample, "ground_truth">): string | null {
  const gt = example.ground_truth ?? {};
  for (const key of ["primary_tax_brl", "net_cash_payable_brl"] as const) {
    const v = gt[key];
    if (typeof v === "string" && v !== "") return v;
  }
  return null;
}

export type SideResult = {
  verdict: Verdict;
  /** Signed error (prediction minus engine truth) in centavos, from the recorded `error_brl`. */
  errorCentavos: number | null;
  /** Same quantity recomputed from prediction and truth; null if either is missing. */
  recomputedErrorCentavos: number | null;
  /** False when the recorded error and the recomputed one disagree (artifact inconsistency). */
  consistent: boolean;
};

export function evaluateSide(
  side: DuelSide,
  truth: string | null,
  toleranceCentavos: number | null = null,
): SideResult {
  const predicted = parseCentavos(side.predicted_tax_brl);
  const truthCents = parseCentavos(truth);
  const recorded = parseCentavos(side.error_brl);
  const recomputed = predicted !== null && truthCents !== null ? predicted - truthCents : null;
  const errorCentavos = recorded ?? recomputed;
  const consistent = recorded === null || recomputed === null || recorded === recomputed;

  let verdict: Verdict;
  if (!side.parsed_ok) verdict = "unparseable";
  else if (side.abstained) verdict = "abstained";
  else if (errorCentavos === null) verdict = "no_prediction";
  else if (errorCentavos === 0) verdict = "exact";
  else if (toleranceCentavos !== null && toleranceCentavos > 0 && Math.abs(errorCentavos) <= toleranceCentavos)
    verdict = "within_tolerance";
  else verdict = "off";

  return { verdict, errorCentavos, recomputedErrorCentavos: recomputed, consistent };
}

export type ArmTally = Record<Verdict, number>;

export type ReplayTally = { n: number } & Record<ArmKey, ArmTally>;

const emptyTally = (): ArmTally => ({
  exact: 0,
  within_tolerance: 0,
  off: 0,
  abstained: 0,
  unparseable: 0,
  no_prediction: 0,
});

/**
 * Counts over the replayed examples only. This is not a benchmark score.
 * Without a tolerance, `within_tolerance` stays 0 and only the strict count is meaningful.
 */
export function tallyReplay(
  replay: Pick<DuelReplay, "examples">,
  toleranceCentavos: number | null = null,
): ReplayTally {
  const out: ReplayTally = { n: replay.examples.length, closed_book: emptyTally(), oracle_statute: emptyTally() };
  for (const ex of replay.examples) {
    const truth = truthTaxBrl(ex);
    for (const arm of ARM_KEYS) out[arm][evaluateSide(ex[arm], truth, toleranceCentavos).verdict] += 1;
  }
  return out;
}

/** Strict count: zero centavos of error. */
export const strictCount = (t: ArmTally): number => t.exact;

/** Tolerance count: strict hits plus non-zero errors inside the declared tolerance. */
export const toleranceCount = (t: ArmTally): number => t.exact + t.within_tolerance;

export function shortHash(hash: string | null | undefined, head = 10): string {
  if (!hash) return "\u2014";
  return hash.length > head + 1 ? `${hash.slice(0, head)}\u2026` : hash;
}

/** Stable, human-readable rendering of an arbitrary artifact value. */
export function displayValue(value: unknown): string {
  if (value === null || value === undefined) return "\u2014";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/** Pretty-print raw model text when it is valid JSON; otherwise return it untouched. Never repairs. */
export function prettyRaw(raw: string): { text: string; isJson: boolean } {
  if (!raw) return { text: "", isJson: false };
  try {
    return { text: JSON.stringify(JSON.parse(raw), null, 2), isJson: true };
  } catch {
    return { text: raw, isJson: false };
  }
}
