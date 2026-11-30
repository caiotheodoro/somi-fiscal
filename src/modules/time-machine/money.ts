/**
 * Display-side helpers for the engine's decimal strings.
 *
 * Nothing here computes tax. The engine emits money as decimal strings exact to
 * the centavo; these helpers only convert them to integer centavos so the UI can
 * show differences and proportions without binary-float drift.
 */

const DECIMAL_RE = /^(-?)(\d+)(?:\.(\d+))?$/;

/** Parse an engine decimal string ("47483.71") into integer centavos. Returns null when malformed. */
export function toCentavos(value: string | null | undefined): number | null {
  if (typeof value !== "string") return null;
  const match = DECIMAL_RE.exec(value.trim());
  if (!match) return null;
  const [, sign, whole, fraction = ""] = match;
  // More than two fractional digits would need a rounding policy; that belongs to the engine.
  if (fraction.length > 2 && /[1-9]/.test(fraction.slice(2))) return null;
  const cents = Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
  if (!Number.isSafeInteger(cents)) return null;
  return sign === "-" && cents !== 0 ? -cents : cents;
}

/** Integer centavos back to an engine-style decimal string ("-1234.50"). */
export function fromCentavos(cents: number): string {
  const abs = Math.abs(Math.trunc(cents));
  const whole = Math.floor(abs / 100);
  const fraction = String(abs % 100).padStart(2, "0");
  return `${cents < 0 ? "-" : ""}${whole}.${fraction}`;
}

/** "R$ 47.483,71" from integer centavos, formatted without going through a float. */
export function formatCentavos(cents: number, options: { signed?: boolean } = {}): string {
  const abs = Math.abs(Math.trunc(cents));
  const whole = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const fraction = String(abs % 100).padStart(2, "0");
  const sign = cents < 0 ? "−" : options.signed && cents > 0 ? "+" : "";
  return `${sign}R$\u00a0${whole},${fraction}`;
}

/** Format an engine decimal string as BRL; falls back to an em dash when the value is malformed. */
export function formatBrl(value: string | null | undefined, options: { signed?: boolean } = {}): string {
  const cents = toCentavos(value);
  return cents === null ? "—" : formatCentavos(cents, options);
}

/** Relative change as "+12,3%"; null when the base is zero (no meaningful ratio). */
export function formatRelativeChange(deltaCents: number, baseCents: number, digits = 1): string | null {
  if (baseCents === 0) return null;
  const ratio = (deltaCents / Math.abs(baseCents)) * 100;
  const rounded = ratio.toFixed(digits);
  const isZero = Number(rounded) === 0;
  const sign = isZero ? "" : ratio > 0 ? "+" : "−";
  return `${sign}${Math.abs(Number(rounded)).toFixed(digits).replace(".", ",")}%`;
}

/** Engine rate string ("0.088") as a percentage ("8,8%"), trimming trailing zeros. */
export function formatRate(rate: unknown): string | null {
  if (typeof rate !== "string" && typeof rate !== "number") return null;
  const text = String(rate).trim();
  const match = /^(\d+)(?:\.(\d+))?$/.exec(text);
  if (!match) return null;
  // Shift the decimal point two places on the string itself: "0.0925" -> "9.25".
  const digits = match[1] + ((match[2] ?? "") + "00").slice(0, 2);
  const rest = (match[2] ?? "").slice(2).replace(/0+$/, "");
  const whole = digits.replace(/^0+(?=\d)/, "");
  return `${whole}${rest ? `,${rest}` : ""}%`;
}
