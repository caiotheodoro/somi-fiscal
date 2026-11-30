/**
 * WCAG 2.x contrast helpers and the list of colour pairs the design system
 * promises to keep accessible. contrast.test.ts reads tokens.css and checks
 * every pair in both themes, so the ratios quoted in README.md are measured,
 * not asserted by hand.
 */

export type ThemeName = "light" | "dark";
export type TokenMap = Record<string, string>;

export type ContrastPair = {
  /** Foreground token name, without the leading "--". */
  fg: string;
  /** Background token name, without the leading "--". */
  bg: string;
  /** Minimum ratio: 4.5 for body text, 3 for UI boundaries and graphics. */
  min: number;
};

const HEX = /^#([0-9a-f]{6})$/i;

export function parseHex(hex: string): [number, number, number] {
  const match = HEX.exec(hex.trim());
  if (!match) {
    throw new Error(`Expected a 6-digit hex colour, got "${hex}"`);
  }
  const value = parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

function declarations(block: string): TokenMap {
  const out: TokenMap = {};
  const re = /--([a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(block)) !== null) {
    out[m[1]] = m[2].replace(/\s+/g, " ").trim();
  }
  return out;
}

function blockAfter(css: string, selector: string, from = 0): string {
  const start = css.indexOf(selector, from);
  if (start < 0) {
    throw new Error(`Selector not found in tokens.css: ${selector}`);
  }
  const open = css.indexOf("{", start);
  const close = css.indexOf("}", open);
  return css.slice(open + 1, close);
}

/**
 * Splits tokens.css into its three declaration blocks. The parser relies on
 * the file's flat shape (no nested braces inside a token block).
 */
export function parseTokens(css: string): {
  light: TokenMap;
  dark: TokenMap;
  autoDark: TokenMap;
} {
  const light = declarations(blockAfter(css, ":root {"));
  const dark = declarations(blockAfter(css, '[data-theme="dark"] {'));
  const autoDark = declarations(blockAfter(css, ':root[data-theme="auto"] {'));
  return { light, dark, autoDark };
}

/** Light values overlaid with the dark overrides, as the cascade resolves. */
export function resolveTheme(
  tokens: { light: TokenMap; dark: TokenMap },
  theme: ThemeName,
): TokenMap {
  return theme === "light" ? tokens.light : { ...tokens.light, ...tokens.dark };
}

const SURFACES = [
  "sf-color-bg",
  "sf-color-surface",
  "sf-color-surface-sunken",
  "sf-color-surface-raised",
];

const TONES = [
  "positive",
  "caution",
  "info",
  "speculative",
  "critical",
  "neutral",
];

const VIZ = ["legacy", "cbs", "ibs", "is", "credit"];

function buildPairs(): ContrastPair[] {
  const pairs: ContrastPair[] = [];
  for (const bg of SURFACES) {
    pairs.push({ fg: "sf-color-text", bg, min: 7 });
    pairs.push({ fg: "sf-color-text-muted", bg, min: 4.5 });
    pairs.push({ fg: "sf-color-text-subtle", bg, min: 4.5 });
    pairs.push({ fg: "sf-color-accent", bg, min: 4.5 });
    pairs.push({ fg: "sf-color-border-strong", bg, min: 3 });
    pairs.push({ fg: "sf-color-focus", bg, min: 3 });
    for (const tone of TONES) {
      pairs.push({ fg: `sf-tone-${tone}-fg`, bg, min: 4.5 });
    }
    for (const series of VIZ) {
      pairs.push({ fg: `sf-viz-${series}`, bg, min: 3 });
    }
  }
  pairs.push({ fg: "sf-color-on-accent", bg: "sf-color-accent", min: 4.5 });
  pairs.push({ fg: "sf-color-on-accent", bg: "sf-color-accent-hover", min: 4.5 });
  pairs.push({ fg: "sf-color-accent", bg: "sf-color-accent-soft", min: 4.5 });
  pairs.push({ fg: "sf-color-text", bg: "sf-color-accent-soft", min: 7 });
  for (const tone of TONES) {
    pairs.push({ fg: `sf-tone-${tone}-fg`, bg: `sf-tone-${tone}-bg`, min: 4.5 });
    pairs.push({ fg: "sf-color-text", bg: `sf-tone-${tone}-bg`, min: 7 });
  }
  return pairs;
}

export const CONTRAST_PAIRS: ContrastPair[] = buildPairs();

export type ContrastResult = ContrastPair & {
  theme: ThemeName;
  ratio: number;
  pass: boolean;
};

export function auditContrast(css: string): ContrastResult[] {
  const tokens = parseTokens(css);
  const results: ContrastResult[] = [];
  for (const theme of ["light", "dark"] as ThemeName[]) {
    const map = resolveTheme(tokens, theme);
    for (const pair of CONTRAST_PAIRS) {
      const fg = map[pair.fg];
      const bg = map[pair.bg];
      if (fg === undefined || bg === undefined) {
        throw new Error(`Missing token for pair ${pair.fg} on ${pair.bg}`);
      }
      const ratio = contrastRatio(fg, bg);
      results.push({ ...pair, theme, ratio, pass: ratio >= pair.min });
    }
  }
  return results;
}
