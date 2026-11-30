import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { auditContrast, contrastRatio, parseTokens } from "./contrast";
import { KNOWN_STATUS, UI_STATUS, VIZ_SERIES, statusDisplay } from "./status";

const here = dirname(fileURLToPath(import.meta.url));
const read = (name: string) => readFileSync(join(here, name), "utf8");
const tokensCss = read("tokens.css");
const tokens = parseTokens(tokensCss);

describe("contrast helpers", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
    expect(contrastRatio("#123456", "#123456")).toBe(1);
  });
});

describe("tokens.css", () => {
  it("meets every promised contrast ratio in light and dark", () => {
    const failures = auditContrast(tokensCss)
      .filter((r) => !r.pass)
      .map((r) => `${r.theme}: ${r.fg} on ${r.bg} = ${r.ratio.toFixed(2)} < ${r.min}`);
    expect(failures).toEqual([]);
  });

  it("keeps the explicit and OS-driven dark blocks identical", () => {
    expect(tokens.autoDark).toEqual(tokens.dark);
  });

  it("only overrides tokens that the light theme defines", () => {
    const missing = Object.keys(tokens.dark).filter((k) => !(k in tokens.light));
    expect(missing).toEqual([]);
  });

  it("overrides every colour token in dark", () => {
    const colourKeys = Object.keys(tokens.light).filter((k) =>
      /^sf-(color|tone|viz|shadow)-/.test(k),
    );
    const notOverridden = colourKeys.filter((k) => !(k in tokens.dark));
    expect(notOverridden).toEqual([]);
  });

  it("prefixes every custom property with --sf-", () => {
    const names = [...tokensCss.matchAll(/(?<![\w-])--([a-z0-9-]+)\s*:/gi)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((n) => !n.startsWith("sf-"))).toEqual([]);
  });
});

describe("stylesheets", () => {
  const sheets = readdirSync(here).filter((f) => f.endsWith(".css"));

  it("reference only tokens that exist", () => {
    // Component-local variables are declared inside components.css itself.
    const local = new Set(
      [...read("components.css").matchAll(/(?<![\w-])--([a-z0-9-]+)\s*:/gi)].map((m) => m[1]),
    );
    const unknown: string[] = [];
    for (const sheet of sheets) {
      for (const m of read(sheet).matchAll(/var\(\s*--([a-z0-9-]+)/gi)) {
        const name = m[1];
        const optional = name === "sf-grid-min"; // documented override with a fallback
        if (!(name in tokens.light) && !local.has(name) && !optional) {
          unknown.push(`${sheet}: --${name}`);
        }
      }
    }
    expect(unknown).toEqual([]);
  });

  it("load no remote resources and never style html or body", () => {
    for (const sheet of sheets) {
      const css = read(sheet).replace(/\/\*[\s\S]*?\*\//g, "");
      expect(css, sheet).not.toMatch(/https?:|url\(|@font-face/i);
      expect(css, sheet).not.toMatch(/(^|[\s,}])(html|body)\s*[{,]/m);
    }
  });

  it("keep hard-coded colours out of base.css and components.css", () => {
    for (const sheet of ["base.css", "components.css"]) {
      const css = read(sheet).replace(/\/\*[\s\S]*?\*\//g, "");
      expect(css, sheet).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i);
    }
  });

  it("have a badge rule and tokens for every tone in use", () => {
    const components = read("components.css");
    const tones = new Set(
      [...Object.values(KNOWN_STATUS), ...Object.values(UI_STATUS)].map((s) => s.tone),
    );
    for (const tone of tones) {
      expect(tokens.light, tone).toHaveProperty(`sf-tone-${tone}-fg`);
      if (tone !== "neutral") {
        expect(components).toContain(`.sf-badge[data-tone="${tone}"]`);
      }
    }
    for (const series of Object.keys(VIZ_SERIES)) {
      expect(tokens.light).toHaveProperty(`sf-viz-${series}`);
      expect(components).toContain(`[data-series="${series}"]`);
    }
  });
});

describe("bridge.css", () => {
  it("defines only --somi-* aliases, each pointing at one token", () => {
    const css = read("bridge.css").replace(/\/\*[\s\S]*?\*\//g, "");
    const decls = [...css.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)];
    expect(decls.length).toBeGreaterThan(0);
    for (const [, name, value] of decls) {
      expect(name).toMatch(/^somi-/);
      expect(value.trim()).toMatch(/^var\(--sf-[a-z0-9-]+\)$/);
    }
  });
});

describe("generated artifacts", () => {
  const dataDir = join(here, "..", "..", "..", "public", "data");
  const load = (name: string) => JSON.parse(readFileSync(join(dataDir, name), "utf8"));

  it("have a known display for every status string they carry", () => {
    const presets = load("presets.json");
    const seen = new Set<string>();
    for (const preset of presets.presets) {
      for (const row of preset.rows) {
        for (const [key, value] of Object.entries(row.coverage as Record<string, string>)) {
          if (key !== "scope_note") seen.add(value);
        }
      }
    }
    seen.add(presets.rate_schedule.label);
    seen.add(load("evidence.json").rfb_receipt.mode);
    seen.add(load("duel-replay.json").status);
    seen.add(load("eval-scorecard.json").status);
    expect(seen.size).toBeGreaterThan(0);
    expect([...seen].filter((s) => !(s in KNOWN_STATUS))).toEqual([]);
  });
});

describe("statusDisplay", () => {
  it("never presents an unknown status as verified", () => {
    for (const raw of ["verified", "ok", "", "toString", "__proto__", "Conferido"]) {
      const shown = statusDisplay(raw);
      expect(shown.tone).toBe("neutral");
      expect(shown.label).toBe(raw);
    }
  });

  it("reserves the positive tone for the Receita comparison", () => {
    const positive = Object.entries(KNOWN_STATUS)
      .filter(([, v]) => v.tone === "positive")
      .map(([k]) => k)
      .sort();
    expect(positive).toEqual(["Método comparado com Receita", "live_rfb"]);
    expect(Object.values(UI_STATUS).some((v) => v.tone === "positive")).toBe(false);
  });

  it("marks estimates, pilots and replays as something other than verified", () => {
    expect(statusDisplay("Alíquota estimada").tone).toBe("caution");
    expect(statusDisplay("official_baseline_est").tone).toBe("caution");
    expect(statusDisplay("pilot_dev_val_only_not_test_frozen").tone).toBe("caution");
    expect(statusDisplay("real_recorded_replay_runs_not_live").tone).toBe("info");
    expect(UI_STATUS.hypothetical.tone).toBe("speculative");
  });
});
