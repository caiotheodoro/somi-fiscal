import { describe, expect, it } from "vitest";
import replayJson from "../../../public/data/duel-replay.json";
import manifestJson from "../../../public/data/artifact-manifest.json";
import type { DuelReplay } from "../../lib/types";
import {
  ARM_KEYS,
  RECORDED_REPLAY_STATUS,
  evaluateSide,
  formatBrl,
  formatCentavos,
  parseCentavos,
  prettyRaw,
  shortHash,
  tallyReplay,
  truthTaxBrl,
} from "./duelMath";

const replay = replayJson as unknown as DuelReplay;

describe("parseCentavos", () => {
  it("parses centavo-exact decimal strings", () => {
    expect(parseCentavos("23515.39")).toBe(2351539);
    expect(parseCentavos("0.00")).toBe(0);
    expect(parseCentavos("-0.00")).toBe(0);
    expect(parseCentavos("12")).toBe(1200);
    expect(parseCentavos("12.3")).toBe(1230);
    expect(parseCentavos("-0.01")).toBe(-1);
    // 0.1 + 0.2 style float traps do not apply: digits are read, not multiplied
    expect(parseCentavos("1.15")).toBe(115);
    expect(parseCentavos("4.35")).toBe(435);
  });
  it("rejects anything that is not centavo-exact", () => {
    for (const bad of [null, undefined, "", "abc", "1.234", "1e3", "1,00", 12.5, "R$ 1.00", "99999999999999999999.00"]) {
      expect(parseCentavos(bad)).toBeNull();
    }
  });
});

describe("formatting", () => {
  it("formats pt-BR currency without floats", () => {
    expect(formatCentavos(2351539)).toBe("R$\u00a023.515,39");
    expect(formatCentavos(0)).toBe("R$\u00a00,00");
    expect(formatCentavos(1, { signed: true })).toBe("+R$\u00a00,01");
    expect(formatCentavos(-182430, { signed: true })).toBe("\u2212R$\u00a01.824,30");
    expect(formatCentavos(0, { signed: true })).toBe("R$\u00a00,00");
    expect(formatBrl("107303.47")).toBe("R$\u00a0107.303,47");
    expect(formatBrl(null)).toBe("\u2014");
    expect(formatBrl("1.234")).toBe("1.234");
  });
  it("shortens hashes and leaves raw text unrepaired", () => {
    expect(shortHash("529f429e76f216fd")).toBe("529f429e76\u2026");
    expect(shortHash(null)).toBe("\u2014");
    expect(prettyRaw('{"a":1}')).toEqual({ text: '{\n  "a": 1\n}', isJson: true });
    expect(prettyRaw('{"a":1')).toEqual({ text: '{"a":1', isJson: false });
    expect(prettyRaw("")).toEqual({ text: "", isJson: false });
  });
});

describe("evaluateSide", () => {
  const base = {
    parsed_ok: true,
    abstained: false,
    predicted_fields: {},
    cited_rule_ids: [],
    confidence: null,
    raw_text: "",
    prompt_sha256: "x",
  };
  it("classifies each outcome", () => {
    expect(evaluateSide({ ...base, predicted_tax_brl: "10.00", error_brl: "0.00" }, "10.00").verdict).toBe("exact");
    const off = evaluateSide({ ...base, predicted_tax_brl: "10.01", error_brl: "0.01" }, "10.00");
    expect(off).toMatchObject({ verdict: "off", errorCentavos: 1, consistent: true });
    const under = evaluateSide({ ...base, predicted_tax_brl: "9.00", error_brl: "-1.00" }, "10.00");
    expect(under).toMatchObject({ verdict: "off", errorCentavos: -100, consistent: true });
    expect(
      evaluateSide({ ...base, parsed_ok: false, predicted_tax_brl: null, error_brl: null }, "10.00").verdict,
    ).toBe("unparseable");
    expect(evaluateSide({ ...base, abstained: true, predicted_tax_brl: null, error_brl: null }, "10.00").verdict).toBe(
      "abstained",
    );
    expect(evaluateSide({ ...base, predicted_tax_brl: null, error_brl: null }, "10.00").verdict).toBe("no_prediction");
  });
  it("flags a recorded error that disagrees with prediction minus truth", () => {
    const r = evaluateSide({ ...base, predicted_tax_brl: "12.00", error_brl: "1.00" }, "10.00");
    expect(r.consistent).toBe(false);
    expect(r.errorCentavos).toBe(100);
    expect(r.recomputedErrorCentavos).toBe(200);
  });
});

describe("committed replay artifact", () => {
  it("is the recorded, non-live dev replay the caveat describes", () => {
    expect(replay.status).toBe(RECORDED_REPLAY_STATUS);
    expect(replay.split).toBe("dev");
    expect(replay.examples.length).toBeGreaterThan(0);
    expect(manifestJson.artifacts["duel-replay.json"].sha256).toMatch(/^[0-9a-f]{64}$/);
  });
  it("has a centavo-exact engine truth and a prompt hash for every example and arm", () => {
    for (const ex of replay.examples) {
      expect(parseCentavos(truthTaxBrl(ex)), ex.task_id).not.toBeNull();
      for (const arm of ARM_KEYS) {
        expect(ex[arm].prompt_sha256, `${ex.task_id}/${arm}`).toMatch(/^[0-9a-f]{64}$/);
        expect(typeof ex[arm].raw_text).toBe("string");
      }
    }
  });
  it("records errors equal to prediction minus engine truth, to the centavo", () => {
    for (const ex of replay.examples) {
      const truth = truthTaxBrl(ex);
      for (const arm of ARM_KEYS) {
        const r = evaluateSide(ex[arm], truth);
        expect(r.consistent, `${ex.task_id}/${arm}`).toBe(true);
        if (ex[arm].predicted_tax_brl !== null) {
          expect(r.errorCentavos, `${ex.task_id}/${arm}`).toBe(r.recomputedErrorCentavos);
        }
      }
    }
  });
  it("tallies every example exactly once per arm", () => {
    const t = tallyReplay(replay);
    expect(t.n).toBe(replay.examples.length);
    for (const arm of ARM_KEYS) {
      expect(Object.values(t[arm]).reduce((a, b) => a + b, 0)).toBe(t.n);
    }
  });
});
