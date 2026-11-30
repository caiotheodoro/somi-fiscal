const SHA256_RE = /^[0-9a-f]{64}$/;
const GIT_SHA_RE = /^[0-9a-f]{7,40}$/;

export function isSha256(value: unknown): value is string {
  return typeof value === "string" && SHA256_RE.test(value);
}

export function isGitSha(value: unknown): value is string {
  return typeof value === "string" && GIT_SHA_RE.test(value);
}

/** Head…tail abbreviation; returns the input untouched when already short. */
export function shortHash(value: string, head = 8, tail = 6): string {
  if (value.length <= head + tail + 1) return value;
  return tail > 0 ? `${value.slice(0, head)}…${value.slice(-tail)}` : value.slice(0, head);
}

export function formatInt(n: number): string {
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(n);
}

/** Reads an optional string field that may exist in the JSON but not in the TS type. */
export function readString(obj: unknown, key: string): string | undefined {
  if (obj && typeof obj === "object" && key in obj) {
    const v = (obj as Record<string, unknown>)[key];
    if (typeof v === "string" && v.length > 0) return v;
  }
  return undefined;
}

export function readNumber(obj: unknown, key: string): number | undefined {
  if (obj && typeof obj === "object" && key in obj) {
    const v = (obj as Record<string, unknown>)[key];
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return undefined;
}

export type ReceiptVerdict = "agrees" | "discrepancies" | "not_live" | "empty";

/**
 * Verdict for an RFB differential receipt. Only a live run with at least one
 * compared vector and zero discrepancies counts as agreement; an offline run
 * checks internal invariants only and is never shown as agreement with RFB.
 */
export function receiptVerdict(r: { mode: string; n_compared: number; n_discrepancies: number }): ReceiptVerdict {
  if (r.mode !== "live_rfb") return "not_live";
  if (!(r.n_compared > 0)) return "empty";
  return r.n_discrepancies === 0 ? "agrees" : "discrepancies";
}
