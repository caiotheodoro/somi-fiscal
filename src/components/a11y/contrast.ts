/**
 * WCAG 2.x contrast math. Use it in tests to gate design tokens:
 *
 *   expect(meetsContrast("#475569", "#ffffff", "AA")).toBe(true)
 *
 * This is display math only (binary floats are fine here; no money involved).
 */

export type Rgb = { r: number; g: number; b: number };
export type ContrastLevel = "AA" | "AA-large" | "AAA" | "AAA-large" | "ui";

/** Minimum ratios: SC 1.4.3 (AA), 1.4.6 (AAA), 1.4.11 (non-text UI / focus ring). */
export const CONTRAST_MINIMUM: Record<ContrastLevel, number> = {
  AA: 4.5,
  "AA-large": 3,
  AAA: 7,
  "AAA-large": 4.5,
  ui: 3,
};

/** Parses #rgb, #rrggbb (alpha is rejected: blend first with `blend`). */
export function parseHex(hex: string): Rgb {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`contrast: unsupported colour "${hex}" (expected #rgb or #rrggbb)`);
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(color: string | Rgb): number {
  const { r, g, b } = typeof color === "string" ? parseHex(color) : color;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Ratio in [1, 21]; argument order does not matter. */
export function contrastRatio(a: string | Rgb, b: string | Rgb): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

export function meetsContrast(
  foreground: string | Rgb,
  background: string | Rgb,
  level: ContrastLevel = "AA",
): boolean {
  return contrastRatio(foreground, background) >= CONTRAST_MINIMUM[level];
}

/** Composite a translucent foreground over an opaque background (alpha 0..1). */
export function blend(foreground: string | Rgb, background: string | Rgb, alpha: number): Rgb {
  const f = typeof foreground === "string" ? parseHex(foreground) : foreground;
  const b = typeof background === "string" ? parseHex(background) : background;
  const a = Math.min(1, Math.max(0, alpha));
  const mix = (x: number, y: number) => Math.round(x * a + y * (1 - a));
  return { r: mix(f.r, b.r), g: mix(f.g, b.g), b: mix(f.b, b.b) };
}

export type ContrastPair = {
  name: string;
  foreground: string;
  background: string;
  level: ContrastLevel;
};

export type ContrastFinding = ContrastPair & { ratio: number; required: number; pass: boolean };

/** Audit a token table; ratios are rounded DOWN to 2 decimals (never flatter). */
export function auditContrast(pairs: readonly ContrastPair[]): ContrastFinding[] {
  return pairs.map((p) => {
    const raw = contrastRatio(p.foreground, p.background);
    const required = CONTRAST_MINIMUM[p.level];
    return { ...p, ratio: Math.floor(raw * 100) / 100, required, pass: raw >= required };
  });
}

/** Focus ring tones declared in a11y.css (outline + halo). */
export const FOCUS_RING_TONES = ["#1e3a8a", "#ffffff"] as const;

/**
 * Best contrast any ring tone achieves against `background`. A two-tone ring
 * is sufficient when this is >= 3 for every background it can sit on.
 */
export function bestRingContrast(
  background: string | Rgb,
  tones: readonly string[] = FOCUS_RING_TONES,
): number {
  return Math.max(...tones.map((tone) => contrastRatio(tone, background)));
}

/** The literal values declared in a11y.css, as used by the a11y components. */
export const A11Y_LIGHT_PAIRS: readonly ContrastPair[] = [
  { name: "text on surface", foreground: "#0f172a", background: "#ffffff", level: "AAA" },
  { name: "muted text on surface", foreground: "#475569", background: "#ffffff", level: "AA" },
  { name: "control border on surface", foreground: "#64748b", background: "#ffffff", level: "ui" },
  { name: "skip link text", foreground: "#ffffff", background: "#0f172a", level: "AAA" },
  { name: "status ok", foreground: "#166534", background: "#ffffff", level: "AA" },
  { name: "status warn", foreground: "#92400e", background: "#ffffff", level: "AA" },
  { name: "status danger", foreground: "#991b1b", background: "#ffffff", level: "AA" },
  { name: "status info", foreground: "#1e40af", background: "#ffffff", level: "AA" },
];

export const A11Y_DARK_PAIRS: readonly ContrastPair[] = [
  { name: "text on surface (dark)", foreground: "#edf7f2", background: "#10221f", level: "AAA" },
  { name: "muted text on surface (dark)", foreground: "#9fb8af", background: "#10221f", level: "AA" },
  { name: "control border on surface (dark)", foreground: "#7d978d", background: "#10221f", level: "ui" },
  { name: "status ok (dark)", foreground: "#5ee5a7", background: "#10221f", level: "AA" },
  { name: "status warn (dark)", foreground: "#ffc857", background: "#10221f", level: "AA" },
  { name: "status danger (dark)", foreground: "#ff8a8a", background: "#10221f", level: "AA" },
  { name: "status info (dark)", foreground: "#75b8ff", background: "#10221f", level: "AA" },
];

export const A11Y_FALLBACK_PAIRS: readonly ContrastPair[] = [...A11Y_LIGHT_PAIRS, ...A11Y_DARK_PAIRS];
